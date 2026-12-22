// file: src/core/score.ts
import { CASES } from '../data/cases';
import { LINES } from '../data/lines';
import {
  ERRAND_REWARD, ITEM_ORDER, PANEL_BUTTON, PANEL_RECT, STREAK_BONUS, STREAK_BONUS_MAX, WIN_POINTS,
} from './config';
// Import circle with contacts.ts: harmless, nothing is called while the modules load.
import { fillText, findMismatches } from './contacts';
import type {
  Contact, GameEvent, InsideJob, Outcome, PanelButtonId, PanelModel, Rect, RunState, SimState,
  Source,
} from './types';

/** Points, Streak, stats; for 'LEGIT' also ERRAND_REWARD. Returns the points of this Win. */
export function applyWin(s: SimState, kind: 'LEGIT' | 'SCAM', out: GameEvent[]): number {
  const r = s.run;
  const points = WIN_POINTS + Math.min(STREAK_BONUS * r.streak, STREAK_BONUS_MAX);
  r.points += points;
  r.streak++;
  r.bestStreak = Math.max(r.bestStreak, r.streak);
  r.stats.wins++;
  if (kind === 'LEGIT') changeMoney(s, ERRAND_REWARD, out);
  return points;
}

export function breakStreak(run: RunState): void {
  run.streak = 0;
}

/** Clamps the Jar at 0. Emits MONEY_CHANGED if it changed. */
export function changeMoney(s: SimState, delta: number, out: GameEvent[]): void {
  const total = Math.max(0, s.run.money + delta);
  const real = total - s.run.money;
  if (real === 0) return;
  s.run.money = total;
  out.push({ type: 'MONEY_CHANGED', delta: real, total });
}

/** Jar at 0 or all 4 Leaks. The caller checks that no Golden Window is open. */
export function isCleanedOut(run: RunState): boolean {
  return run.money <= 0 || ITEM_ORDER.every((i) => run.leaks[i]);
}

export function addContactRow(s: SimState, c: Contact, outcome: Outcome): void {
  const { def, truth, tag, leakUsed } = c.secret;
  s.recap.push({
    who: c.name,
    source: { kind: 'CONTACT', contactId: c.id },
    truth,
    type: def.type,
    outcome,
    mismatches: truth === 'SCAM' ? findMismatches(c.name, tag, s.sheet) : [],
    tell: 'tell' in def ? def.tell : def.proof,
    leakUsed,
  });
}

export function addInsideRow(s: SimState, job: InsideJob, outcome: Outcome): void {
  s.recap.push({
    who: job.def.title ?? recapHeader(s).title,
    source: { kind: 'INSIDE_JOB' },
    truth: 'SCAM',
    type: 'INSIDE_JOB',
    outcome,
    mismatches: [],
    tell: job.def.tell,
    leakUsed: null,
  });
}

/** GOT_PAST becomes RESCUED in the row of this source. */
export function markRescued(s: SimState, source: Source): void {
  for (const r of s.recap) {
    const same = r.source.kind === 'CONTACT'
      ? source.kind === 'CONTACT' && source.contactId === r.source.contactId
      : source.kind === 'INSIDE_JOB';
    if (same && r.outcome === 'GOT_PAST') r.outcome = 'RESCUED';
  }
}

export function recapHeader(s: SimState): { title: string; subtitle: string } {
  const scam = s.headlines.map((h) => CASES[h].title).join(' + ');
  return {
    title: fillText(LINES.recapTitle, { day: String(s.run.day) }),
    subtitle: scam ? fillText(LINES.recapSubtitle, { scam }) : '',
  };
}

function panel(p: Pick<PanelModel, 'title' | 'subtitle'> & Partial<PanelModel>, buttons: PanelButtonId[]): PanelModel {
  return {
    body: [], rows: [], dropHint: null, reveal: 'NONE', t: 0, holding: null, ...p,
    buttons: buttons.map((id) => ({ id, label: LINES.buttons[id] })),
  };
}

export function buildIntroPanel(run: RunState, intro: readonly string[]): PanelModel {
  return panel({
    title: fillText(LINES.introTitle, { day: String(run.day) }),
    subtitle: '',
    body: run.practice ? [...intro, LINES.promise] : intro,
  }, ['START_DAY']);
}

export function buildRecapPanel(s: SimState): PanelModel {
  return panel({ ...recapHeader(s), rows: s.recap }, ['NEXT_DAY']);
}

export function buildEndPanel(s: SimState, reason: 'CLEANED_OUT' | 'DAILY_DONE'): PanelModel {
  return panel({
    title: reason === 'CLEANED_OUT' ? LINES.cleanedOutTitle : LINES.dailyDoneTitle,
    subtitle: `Days survived: ${s.run.daysSurvived}   Points: ${s.run.points}`,
    body: [LINES.recoveryNote],
    rows: s.recap,
  }, ['PLAY_AGAIN', 'SHARE', 'CASE_FILES']);
}

export function buildInsidePanel(s: SimState, job: InsideJob): PanelModel {
  const values = { thing: job.want.kind === 'ITEM' ? LINES.itemWords[job.want.item] : 'code' };
  const head = job.def.title === null ? recapHeader(s) : { title: job.def.title, subtitle: '' };
  return panel({
    ...head,
    body: job.def.body.map((b) => fillText(b, values)),
    dropHint: fillText(job.def.dropHint, values),
  }, []);
}

/** Centered row, same order as `buttons`. Shared by hit testing and panels.ts. */
export function panelButtonRects(buttons: PanelModel['buttons']): Rect[] {
  const { w, h, gap, bottomY } = PANEL_BUTTON;
  const x = PANEL_RECT.x + (PANEL_RECT.w - buttons.length * (w + gap) + gap) / 2;
  return buttons.map((_, i) => ({ x: x + i * (w + gap), y: bottomY, w, h }));
}
