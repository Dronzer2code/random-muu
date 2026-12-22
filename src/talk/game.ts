// Rules of the game. No drawing, no sound, no clock: one caller at a time, for as long as the player likes.
import { createRng, type Rng } from '../core/rng';
import type { ScamType } from '../core/types';
import { FACTS, fact, type FactId } from './facts';
import { PEOPLE, person, type FakeSide, type Person } from './people';

export const START_MONEY = 50_000;
export const FALSE_ALERT_COST = 3_000;
export const RESCUE_SHARE = 0.6;
export const CHECK_CALLS = 2;
export const POINTS = 100;

/** What a caller says about one fact: the value a or b, or a dodge. */
export type Claim = 'a' | 'b' | 'dodge';
export interface Visit {
  kind: 'CALLER';
  who: string;
  /** null: real. Otherwise the index in person.fakes. */
  fake: number | null;
  claims: Partial<Record<FactId, Claim>>;
  /** The number shown is the official one. */
  goodNumber: boolean;
}
/** The game's own window asks for a card. */
export interface InsideVisit { kind: 'INSIDE' }
export type AnyVisit = Visit | InsideVisit;

export type Question = FactId | 'WANT' | 'BACK';
export type Verdict = 'CAUGHT' | 'HELPED' | 'FOOLED' | 'FALSE_ALERT';
export interface Mismatch {
  label: string; said: string; yours: string;
  /** false: the player never asked for this detail, so they could not see it. */
  seen: boolean;
}
export interface Row {
  title: string; scam: boolean; verdict: Verdict; type: ScamType | null;
  mismatches: Mismatch[]; lesson: string; lost: number; rescued: number;
}
export interface Note { q: Question; label: string; said: string; claim: Claim | null }

export type Phase = 'RINGING' | 'TALKING' | 'DECIDED' | 'REPORT' | 'BROKE';
export interface Game {
  seed: string;
  day: number;
  /** Which value is on the player's papers. */
  truth: Record<FactId, 'a' | 'b'>;
  visits: AnyVisit[];
  index: number;
  phase: Phase;
  notes: Note[];
  /** Questions asked to this caller. */
  asked: number;
  checksLeft: number;
  /** Result of the check call for this caller. */
  checked: boolean | null;
  verdict: Verdict | null;
  /** Money that 1930 can still bring back. */
  atRisk: number;
  money: number;
  points: number;
  streak: number;
  caught: number;
  rows: Row[];
  cases: ScamType[];
}

type Plan = readonly { who: string; fake?: number; bad?: Partial<Record<FactId, Claim>>; goodNumber?: boolean }[];
/** The first four Days are written by hand. bad: 'b' means the other value, whatever is on the papers. */
export const DAYS: readonly Plan[] = [
  [
    { who: 'COURIER' },
    { who: 'BANK', fake: 0, bad: { branchCode: 'dodge', branch: 'b', cardEnd: 'dodge' }, goodNumber: false },
    { who: 'POWER' },
    { who: 'AIR', fake: 0, bad: { airFrom: 'b', airItem: 'dodge' }, goodNumber: true },
  ],
  [
    { who: 'SHOP', fake: 0, bad: { retItem: 'b', retOrder: 'dodge' }, goodNumber: false },
    { who: 'NET' },
    { who: 'BUYER', fake: 0, bad: { adPrice: 'dodge', adDay: 'dodge' }, goodNumber: false },
    { who: 'SIM' },
    { who: 'BANK' },
  ],
  [
    { who: 'POLICE', fake: 0, bad: { repNo: 'dodge', repItem: 'dodge', repPlace: 'dodge' }, goodNumber: false },
    { who: 'CLAIM' },
    { who: 'COURIER', fake: 0, bad: { lampItem: 'b', lampPaid: 'b' }, goodNumber: true },
    { who: 'JOB' },
    { who: 'POWER', fake: 0, bad: { powerSum: 'b' }, goodNumber: true },
  ],
  [
    { who: 'MAA', fake: 0, bad: { famCode: 'dodge', famCat: 'b' }, goodNumber: false },
    { who: 'AIR' },
    { who: 'SIM', fake: 0, bad: { simReq: 'b' }, goodNumber: true },
    { who: 'POLICE' },
    { who: 'BOSS', fake: 0, bad: { workJob: 'b', workNo: 'dodge' }, goodNumber: false },
    { who: 'MAA' },
  ],
];

const factIds = Object.keys(FACTS) as FactId[];
const other = (v: 'a' | 'b'): 'a' | 'b' => (v === 'a' ? 'b' : 'a');

export function makeTruth(seed: string, first: boolean): Game['truth'] {
  const rng = createRng(seed + '#papers');
  return Object.fromEntries(factIds.map((id) => [id, first || fact(id).fixed || rng.chance(0.5) ? 'a' : 'b'])) as Game['truth'];
}

function visitFor(p: Person, fake: number | null, bad: Partial<Record<FactId, Claim>>, goodNumber: boolean, truth: Game['truth']): Visit {
  const claims: Visit['claims'] = {};
  for (const { fact: id } of p.asks) {
    const wrong = fake === null ? undefined : bad[id];
    claims[id] = wrong === undefined ? truth[id] : wrong === 'dodge' ? 'dodge' : other(truth[id]);
  }
  return { kind: 'CALLER', who: p.id, fake, claims, goodNumber };
}

function randomDay(day: number, truth: Game['truth'], rng: Rng): AnyVisit[] {
  const people = rng.shuffle(PEOPLE).slice(0, 6);
  // Two, three or four scammers, so that counting does not help.
  const scams = rng.int(2, 4);
  const isFake = rng.shuffle(people.map((_, i) => i < scams));
  const visits: AnyVisit[] = people.map((p, i) => {
    if (!isFake[i]) return visitFor(p, null, {}, true, truth);
    // Later Days: fewer wrong details, more look-alikes, more copied numbers.
    const wrong = rng.int(1, day < 7 ? 2 : 1);
    const bad: Partial<Record<FactId, Claim>> = {};
    for (const a of rng.shuffle(p.asks).slice(0, wrong)) bad[a.fact] = rng.chance(day < 7 ? 0.35 : 0.15) ? 'dodge' : 'b';
    return visitFor(p, rng.int(0, p.fakes.length - 1), bad, rng.chance(0.65), truth);
  });
  if (rng.chance(0.35)) visits.push({ kind: 'INSIDE' });
  return visits;
}

export function planDay(seed: string, day: number, truth: Game['truth']): AnyVisit[] {
  const plan = DAYS[day - 1];
  if (!plan) return randomDay(day, truth, createRng(`${seed}#day${day}`));
  const visits: AnyVisit[] = plan.map((v) => visitFor(person(v.who), v.fake ?? null, v.bad ?? {}, v.goodNumber ?? true, truth));
  if (day === 1) visits.push({ kind: 'INSIDE' });
  return visits;
}

export function newGame(seed: string, first: boolean, day = 1): Game {
  const truth = makeTruth(seed, first);
  return {
    seed, day, truth, visits: planDay(seed, day, truth), index: 0, phase: 'RINGING', notes: [], asked: 0,
    checksLeft: CHECK_CALLS, checked: null, verdict: null, atRisk: 0, money: START_MONEY, points: 0,
    streak: 0, caught: 0, rows: [], cases: [],
  };
}

export const current = (g: Game): AnyVisit => g.visits[g.index]!;
export const papers = (g: Game, id: FactId): string => fact(id)[g.truth[id]];
export const sideOf = (v: Visit): FakeSide | null => (v.fake === null ? null : person(v.who).fakes[v.fake]!);
export const isScam = (v: AnyVisit): boolean => v.kind === 'INSIDE' || v.fake !== null;

/** The spoken answer. */
export function answerTo(v: Visit, q: Question): string {
  const p = person(v.who);
  const side = sideOf(v) ?? p.real;
  if (q === 'WANT') return side.want;
  if (q === 'BACK') return side.back;
  const ask = p.asks.find((a) => a.fact === q);
  if (!ask) throw new Error(`${v.who} is never asked ${q}`);
  return ask[v.claims[q] ?? 'dodge'];
}

export function questionsFor(v: Visit): Question[] {
  return [...person(v.who).asks.map((a) => a.fact), 'WANT', 'BACK'];
}

export function pickUp(g: Game): void {
  if (g.phase === 'RINGING') g.phase = 'TALKING';
}

export function ask(g: Game, q: Question): string | null {
  const v = current(g);
  if (g.phase !== 'TALKING' || v.kind !== 'CALLER') return null;
  if (!g.notes.some((n) => n.q === q)) {
    g.asked++;
    if (q !== 'WANT' && q !== 'BACK') {
      const claim = v.claims[q] ?? 'dodge';
      g.notes.push({ q, label: fact(q).label, said: claim === 'dodge' ? 'no answer' : fact(q)[claim], claim });
    } else g.notes.push({ q, label: q === 'WANT' ? 'Wants' : 'Call back', said: '', claim: null });
  }
  return answerTo(v, q);
}

/** Calls the official number while the caller waits. */
export function checkOfficial(g: Game): boolean | null {
  const v = current(g);
  if (g.phase !== 'TALKING' || v.kind !== 'CALLER' || g.checksLeft <= 0 || g.checked !== null) return null;
  g.checksLeft--;
  g.checked = !isScam(v);
  return g.checked;
}

export function mismatchesOf(g: Game, v: Visit): Mismatch[] {
  const p = person(v.who);
  const out: Mismatch[] = [];
  if (!v.goodNumber) out.push({ label: 'Number', said: p.oddNumber, yours: p.number, seen: true });
  for (const { fact: id } of p.asks) {
    const claim = v.claims[id]!;
    if (claim !== g.truth[id]) out.push({ label: fact(id).label, said: claim === 'dodge' ? 'no answer' : fact(id)[claim], yours: papers(g, id), seen: g.notes.some((n) => n.q === id) });
  }
  // What the player could see comes first.
  return out.sort((a, b) => Number(b.seen) - Number(a.seen));
}

/** Details the player could still ask this caller for. */
export function notAsked(g: Game): FactId[] {
  const v = current(g);
  return v.kind === 'CALLER' ? person(v.who).asks.map((a) => a.fact).filter((id) => !g.notes.some((n) => n.q === id)) : [];
}

export function decide(g: Game, alert: boolean): Verdict | null {
  if (g.phase !== 'TALKING') return null;
  const v = current(g);
  const scam = isScam(v);
  const verdict: Verdict = scam ? (alert ? 'CAUGHT' : 'FOOLED') : alert ? 'FALSE_ALERT' : 'HELPED';
  const side = v.kind === 'CALLER' ? sideOf(v) : null;
  let lost = 0;
  if (verdict === 'FOOLED') { lost = Math.min(g.money, side?.loss ?? 6_000); g.atRisk = lost; }
  if (verdict === 'FALSE_ALERT') lost = Math.min(g.money, FALSE_ALERT_COST);
  g.money -= lost;
  if (verdict === 'CAUGHT' || verdict === 'HELPED') {
    g.streak++;
    g.points += POINTS + Math.min(g.streak - 1, 5) * 20;
    if (verdict === 'CAUGHT') g.caught++;
  } else g.streak = 0;
  const type: ScamType | null = v.kind === 'INSIDE' ? 'INSIDE_JOB' : side?.type ?? null;
  if (type && !g.cases.includes(type)) g.cases.push(type);
  g.rows.push({
    title: v.kind === 'INSIDE' ? 'The game itself' : person(v.who).org === person(v.who).name ? person(v.who).name : `${person(v.who).name}, ${person(v.who).org}`,
    scam, verdict, type, lost, rescued: 0,
    mismatches: v.kind === 'CALLER' ? mismatchesOf(g, v) : [],
    lesson: v.kind === 'INSIDE' ? 'A familiar look is not proof. The game promised never to ask for anything on your desk.'
      : side ? side.lesson : 'Every detail matched your papers.',
  });
  g.verdict = verdict;
  g.phase = 'DECIDED';
  return verdict;
}

/** The player dialed 1930 after a theft. Returns the money that came back. */
export function rescue(g: Game): number {
  if (g.atRisk <= 0) return 0;
  const back = Math.round((g.atRisk * RESCUE_SHARE) / 100) * 100;
  g.money += back;
  g.atRisk = 0;
  const row = g.rows[g.rows.length - 1];
  if (row) row.rescued = back;
  return back;
}

export function next(g: Game): void {
  if (g.phase !== 'DECIDED') return;
  g.atRisk = 0;
  g.notes = [];
  g.asked = 0;
  g.checked = null;
  g.verdict = null;
  if (g.money <= 0) { g.phase = 'BROKE'; return; }
  if (g.index + 1 >= g.visits.length) { g.phase = 'REPORT'; return; }
  g.index++;
  g.phase = 'RINGING';
}

export function nextDay(g: Game): void {
  if (g.phase !== 'REPORT') return;
  g.day++;
  g.visits = planDay(g.seed, g.day, g.truth);
  g.index = 0;
  g.rows = [];
  g.checksLeft = CHECK_CALLS;
  g.phase = 'RINGING';
}

export function grade(rows: readonly Row[]): 'S' | 'A' | 'B' | 'C' | 'D' {
  const wrong = rows.filter((r) => r.verdict === 'FOOLED' || r.verdict === 'FALSE_ALERT').length;
  return (['S', 'A', 'B', 'C'] as const)[wrong] ?? 'D';
}
