// file: src/core/contacts.ts
import { LINES } from '../data/lines';
import {
  ALERT_GUARD, ANSWER_HOLD, ARRIVE_TIME, CARD_LAST4, DECIDE_TIME, DECIDE_TIME_LAPTOP_BONUS,
  DECIDE_TIME_MIN, DECIDE_TIME_STEP, DEVICE_GAP, EPS, ERRAND_MISS_COST, FALSE_ALERT_COST,
  HAND_CURVES, HAND_CURVE_SAMPLES, HAND_HEAD_START, INSPECT_TIME, JAM_TIME, LEAVE_TIME, LENT_TIME,
  LINE_FIRST, LINE_GAP, LOSS_JAR, REACH_WARNING_AT, SLIP_HOME, SLIP_HOME_2,
} from './config';
import { addContactRow, applyWin, breakStreak, changeMoney } from './score';
import { openTheft } from './theft';
import type {
  Channel, CheckSheetRow, Contact, Device, DragThing, GameEvent, IdTag, Mismatch, Outcome,
  PlannedContact, SimState, StolenThing, TagField, Target, Truth, Vec2, Want,
} from './types';

// ---------- Pure rules ----------
export function deviceOf(channel: Channel): Device {
  return channel === 'SMS' || channel === 'CALL' ? 'PHONE' : 'LAPTOP';
}

export function decideTimeFor(day: number, channel: Channel): number {
  return Math.max(DECIDE_TIME_MIN, DECIDE_TIME - DECIDE_TIME_STEP * (day - 1))
    + (deviceOf(channel) === 'LAPTOP' ? DECIDE_TIME_LAPTOP_BONUS : 0);
}

/** THE truth rule. LEGIT only if a Row has this name and all three fields are equal. */
export function deriveTruth(name: string, tag: IdTag, sheet: readonly CheckSheetRow[]): Truth {
  return findMismatches(name, tag, sheet).length === 0 ? 'LEGIT' : 'SCAM';
}

/** Wrong fields in the order from, ref, asks. All three with real '' if the name has no Row. */
export function findMismatches(name: string, tag: IdTag, sheet: readonly CheckSheetRow[]): Mismatch[] {
  const row = sheet.find((r) => r.name === name);
  const r: Mismatch[] = [];
  if (!row || tag.from !== row.from) r.push({ field: 'from', claimed: tag.from, real: row?.from ?? '' });
  if (!row || tag.ref !== row.ref) r.push({ field: 'ref', claimed: tag.ref, real: row?.ref ?? '' });
  if (!row || !row.mayAsk.includes(tag.asks)) {
    r.push({ field: 'asks', claimed: tag.asks, real: row?.mayAsk.join(' or ') ?? '' });
  }
  return r;
}

/** Replaces {key}. Unknown keys stay as they are. */
export function fillText(template: string, values: Readonly<Record<string, string>>): string {
  return template.replace(/\{(\w+)\}/g, (all, key: string) => values[key] ?? all);
}

export function isActive(c: Pick<Contact, 'phase'>): boolean {
  return c.phase === 'ARRIVING' || c.phase === 'REACHING';
}

/** Points of HAND_CURVES for this Device and want. slipHome replaces the end point of a Slip curve. */
export function handPath(device: Device, want: Want, slipHome: Vec2 | null): Vec2[] {
  const [a, b, c, end] = HAND_CURVES[device][want.kind === 'ITEM' ? want.item : want.kind];
  const d = want.kind === 'SLIP' && slipHome ? slipHome : end;
  return Array.from({ length: HAND_CURVE_SAMPLES }, (_, i) => {
    const t = i / (HAND_CURVE_SAMPLES - 1);
    const u = 1 - t;
    const at = (k: 'x' | 'y') =>
      u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k];
    return { x: at('x'), y: at('y') };
  });
}

// ---------- Helpers ----------
/** "₹50,000", Indian grouping. */
function balanceText(s: SimState): string {
  return '₹' + s.run.money.toLocaleString('en-IN');
}

function isGone(s: SimState, want: Want): boolean {
  if (want.kind !== 'ITEM') return false;
  const st = s.items[want.item].status;
  return st === 'STOLEN' || st === 'LOST';
}

/** The wanted thing is gone: this Scam wants the Jar now (text, ASKS and goal). */
function wantJar(s: SimState, c: Contact): void {
  const def = c.secret.def;
  const jar = ('jar' in def ? def.jar : null) ?? LINES.jarFallback;
  const ref = s.sheet.find((r) => r.name === c.name)?.ref ?? c.secret.tag.ref;
  c.want = { kind: 'JAR', amount: LOSS_JAR };
  c.lines[c.lines.length - 1] = fillText(jar.ask, { ref, last4: CARD_LAST4, balance: balanceText(s) });
  const tag = { ...c.secret.tag, asks: jar.asks };
  // At least one Mismatch must remain.
  if (deriveTruth(c.name, tag, s.sheet) === 'SCAM') {
    c.secret.tag = tag;
    if (c.tag) c.tag = { ...tag };
  }
  c.path = [{ ...HAND_CURVES[c.device].JAR[3] }];
}

function showLines(c: Contact, age: number, out: GameEvent[]): void {
  while (c.linesShown < c.lines.length && age >= LINE_FIRST + c.linesShown * LINE_GAP - EPS) {
    out.push({ type: 'LINE_SHOWN', contactId: c.id, index: c.linesShown++ });
  }
}

const dist = (a: Vec2, b: Vec2) => Math.hypot(a.x - b.x, a.y - b.y);

function lengthFrom(tip: Vec2, points: readonly Vec2[]): number {
  let sum = 0;
  let from = tip;
  for (const p of points) {
    sum += dist(from, p);
    from = p;
  }
  return sum;
}

function towards(from: Vec2, to: Vec2, k: number): Vec2 {
  return { x: from.x + (to.x - from.x) * k, y: from.y + (to.y - from.y) * k };
}

/** Moves the Hand px along its path. Passed points go into the trail, the goal stays in the path. */
function advance(c: Contact, px: number): void {
  let d = px;
  while (c.path.length > 0) {
    const p = c.path[0];
    const seg = dist(c.tip, p);
    if (d < seg) {
      c.tip = towards(c.tip, p, d / seg);
      return;
    }
    c.tip = { ...p };
    if (c.path.length === 1) return;
    d -= seg;
    c.trail.push(p);
    c.path.shift();
  }
}

/** Moves the Hand px back along its trail. */
function retreat(c: Contact, px: number): void {
  let d = px;
  while (c.trail.length > 0) {
    const p = c.trail[c.trail.length - 1];
    const seg = dist(c.tip, p);
    if (d < seg) {
      c.tip = towards(c.tip, p, d / seg);
      return;
    }
    c.tip = { ...p };
    if (c.trail.length === 1) return;
    d -= seg;
    c.trail.pop();
  }
}

/** Share of the way for one step, r = time left before this step. */
const share = (dt: number, r: number) => (r <= dt + EPS ? 1 : dt / r);

function leave(c: Contact): void {
  c.phase = 'LEAVING';
  c.phaseT = 0;
  c.path = [];
}

function setMark(s: SimState, name: string, mark: CheckSheetRow['mark']): void {
  const row = s.sheet.find((r) => r.name === name);
  if (row) row.mark = mark;
}

function answer(
  s: SimState, c: Contact, outcome: Outcome, points: number, holding: StolenThing | null, out: GameEvent[],
): void {
  c.exposed = c.secret.truth;
  c.outcome = outcome;
  c.holding = holding;
  if (c.tag === null) c.inspectT = null;
  if (outcome === 'VOID' || outcome === 'WITHDREW') leave(c);
  else {
    c.phase = 'ANSWERED';
    c.phaseT = 0;
  }
  if (outcome === 'ERRAND_DONE') setMark(s, c.name, 'DONE');
  if (outcome === 'ERRAND_MISSED' || outcome === 'FALSE_ALERT') setMark(s, c.name, 'MISSED');
  for (const slip of s.slips.filter((x) => x.contactId === c.id)) removeSlip(s, slip.id, out);
  if (s.highlight?.contactId === c.id) s.highlight = null;
  if (s.zoomContactId === c.id) s.zoomContactId = null;
  addContactRow(s, c, outcome);
  out.push({
    type: 'ANSWERED', contactId: c.id, device: c.device, truth: c.secret.truth, outcome,
    tip: { ...c.tip }, points,
  });
}

function gotPast(s: SimState, c: Contact, thing: StolenThing, out: GameEvent[]): void {
  openTheft(s, { kind: 'CONTACT', contactId: c.id }, thing, out);
  answer(s, c, 'GOT_PAST', 0, thing, out);
  reconcileWants(s, out);
}

function timeOver(s: SimState, c: Contact, out: GameEvent[]): void {
  if (c.secret.truth === 'SCAM') {
    gotPast(s, c, c.want.kind === 'ITEM' ? { kind: 'ITEM', item: c.want.item } : { kind: c.want.kind }, out);
    return;
  }
  breakStreak(s.run);
  s.run.stats.missed++;
  changeMoney(s, -ERRAND_MISS_COST, out);
  answer(s, c, 'ERRAND_MISSED', 0, null, out);
}

// ---------- Steps, called by sim.ts ----------
export function spawnContact(s: SimState, p: PlannedContact, out: GameEvent[]): void {
  const def = p.def;
  const balance = balanceText(s);
  const c: Contact = {
    id: s.secret.nextContactId++,
    device: p.device,
    channel: def.channel,
    sleeve: def.sleeve,
    name: p.name,
    lines: p.lines.map((l) => fillText(l, { balance })),
    linesShown: 0,
    inspectT: null,
    tag: null,
    want: { ...def.want },
    phase: 'ARRIVING',
    phaseT: 0,
    decideTime: p.decideTime,
    reachT: 0,
    trail: [],
    tip: { x: 0, y: 0 },
    path: [],
    warned: false,
    exposed: null,
    outcome: null,
    holding: null,
    secret: {
      truth: deriveTruth(p.name, p.tag, s.sheet),
      tag: { ...p.tag },
      def,
      leakUsed: p.leakUsed,
      pressesLeft: 'presses' in def ? def.presses : 1,
    },
  };
  s.contacts.push(c);
  out.push({ type: 'CONTACT_ARRIVED', contactId: c.id, device: c.device, channel: c.channel });
  if (isGone(s, c.want)) wantJar(s, c);
  if (c.want.kind === 'SLIP') {
    const ref = s.sheet.find((r) => r.name === c.name)?.ref ?? p.tag.ref;
    const note = fillText(def.slip?.note ?? '', { balance, code: p.code, ref, last4: CARD_LAST4 });
    printSlip(s, c.id, { title: def.slip?.title ?? '', code: p.code, note }, out);
  }
  const [start, ...path] = handPath(c.device, c.want, s.slips.find((x) => x.contactId === c.id)?.home ?? null);
  c.trail = [start];
  c.tip = { ...start };
  c.path = path;
  showLines(c, 0, out);
}

export function stepContacts(s: SimState, dt: number, out: GameEvent[]): void {
  for (const c of [...s.contacts]) {
    c.phaseT += dt;
    if (isActive(c)) {
      if (c.inspectT !== null && c.tag === null) {
        c.inspectT += dt;
        if (c.inspectT >= INSPECT_TIME - EPS) {
          c.inspectT = INSPECT_TIME;
          c.tag = { ...c.secret.tag };
          out.push({ type: 'INSPECT_DONE', contactId: c.id });
        }
      }
      showLines(c, c.phase === 'ARRIVING' ? c.phaseT : ARRIVE_TIME + c.phaseT, out);
    }
    if (c.phase === 'ARRIVING') {
      advance(c, (HAND_HEAD_START * dt) / ARRIVE_TIME);
      if (c.phaseT >= ARRIVE_TIME - EPS) {
        c.phase = 'REACHING';
        c.phaseT = 0;
      }
    } else if (c.phase === 'REACHING') {
      const k = share(dt, c.decideTime - c.reachT);
      advance(c, k === 1 ? Infinity : lengthFrom(c.tip, c.path) * k);
      c.reachT = Math.min(c.decideTime, c.reachT + dt);
      const left = c.decideTime - c.reachT;
      if (!c.warned && left <= REACH_WARNING_AT + EPS) {
        c.warned = true;
        out.push({ type: 'REACH_WARNING', contactId: c.id, device: c.device });
      }
      if (left <= EPS) timeOver(s, c, out);
    } else if (c.phase === 'ANSWERED') {
      if (c.phaseT >= ANSWER_HOLD - EPS) leave(c);
    } else {
      const k = share(dt, LEAVE_TIME - (c.phaseT - dt));
      retreat(c, k === 1 ? Infinity : lengthFrom(c.tip, [...c.trail].reverse()) * k);
      if (c.phaseT >= LEAVE_TIME - EPS) {
        s.contacts = s.contacts.filter((x) => x !== c);
        s.deviceFreeAt[c.device] = s.clock + DEVICE_GAP;
        out.push({ type: 'CONTACT_GONE', contactId: c.id, device: c.device });
      }
    }
  }
}

/** After an Item was stolen: Legit leaves (VOID), Scam switches to the Jar, Rows turn grey. */
export function reconcileWants(s: SimState, out: GameEvent[]): void {
  for (const c of [...s.contacts]) {
    if (!isActive(c)) continue;
    // A Slip of this Contact that was given to somebody else counts as gone too.
    const slipGone = c.want.kind === 'SLIP' && !s.slips.some((x) => x.contactId === c.id);
    if (!slipGone && !isGone(s, c.want)) continue;
    if (c.secret.truth === 'SCAM') {
      wantJar(s, c);
      out.push({ type: 'WANT_CHANGED', contactId: c.id });
    } else {
      greyRow(s, c.name, out);
      answer(s, c, 'VOID', 0, null, out);
    }
  }
}

/** Also used by sim.ts for a planned Legit Contact that cannot come. */
export function greyRow(s: SimState, name: string, out: GameEvent[]): void {
  const row = s.sheet.find((r) => r.name === name);
  if (!row || row.greyed) return;
  row.greyed = true;
  out.push({ type: 'ROW_GREYED', rowId: row.id });
}

/** DAY_TIME reached: all active Contacts leave with WITHDREW. */
export function withdrawAll(s: SimState, out: GameEvent[]): void {
  for (const c of s.contacts) if (isActive(c)) answer(s, c, 'WITHDREW', 0, null, out);
}

// ---------- Player actions ----------
function activeById(s: SimState, id: number): Contact | null {
  return s.contacts.find((c) => c.id === id && isActive(c)) ?? null;
}

export function startInspect(s: SimState, contactId: number, out: GameEvent[]): void {
  const c = activeById(s, contactId);
  if (!c || c.tag !== null || c.inspectT !== null) return;
  c.inspectT = 0;
  out.push({ type: 'INSPECT_STARTED', contactId });
}

export function highlightField(s: SimState, contactId: number, field: TagField, out: GameEvent[]): void {
  if (!activeById(s, contactId)?.tag) return;
  const same = s.highlight?.contactId === contactId && s.highlight.field === field;
  s.highlight = same ? null : { contactId, field };
  out.push({ type: 'FIELD_HIGHLIGHTED', contactId, field });
}

function sameTarget(a: Target, b: Target): boolean {
  if (a === null || b === null) return a === b;
  if (a.kind === 'CONTACT' && b.kind === 'CONTACT') return a.contactId === b.contactId;
  return a.kind === b.kind;
}

function candidates(s: SimState): NonNullable<Target>[] {
  const list: NonNullable<Target>[] = s.contacts.filter(isActive).map((c) => c.id)
    .sort((a, b) => a - b).map((contactId) => ({ kind: 'CONTACT', contactId }));
  if (s.secret.inside?.phase === 'OPEN') list.push({ kind: 'INSIDE_JOB' });
  return list;
}

export function setTarget(s: SimState, target: Target, by: 'PLAYER' | 'AUTO', out: GameEvent[]): void {
  if (sameTarget(s.target, target)) return;
  s.target = target;
  const c = target?.kind === 'CONTACT' ? activeById(s, target.contactId) : null;
  const def = c?.secret.def;
  s.button.pressesLeft = c && def && 'presses' in def && c.secret.pressesLeft < def.presses
    ? c.secret.pressesLeft : null;
  out.push({ type: 'TARGET_CHANGED', target, by });
}

export function switchTarget(s: SimState, out: GameEvent[]): void {
  const list = candidates(s);
  if (list.length === 0) return;
  const i = list.findIndex((t) => sameTarget(t, s.target));
  setTarget(s, list[(i + 1) % list.length], 'PLAYER', out);
}

/** Repairs an invalid Target. Called at the end of every step. */
export function autoTarget(s: SimState, out: GameEvent[]): void {
  const list = candidates(s);
  if (s.target !== null && list.some((t) => sameTarget(t, s.target))) return;
  const next = list.find((t) => t.kind === 'INSIDE_JOB') ?? list[0] ?? null;
  if (s.target !== null && next?.kind === 'CONTACT') s.button.guardLeft = ALERT_GUARD;
  setTarget(s, next, 'AUTO', out);
}

/** One accepted button press on this Contact. Jam, guard and panels are handled by sim.ts. */
export function alertContact(s: SimState, c: Contact, out: GameEvent[]): void {
  if (!isActive(c)) return;
  const left = --c.secret.pressesLeft;
  out.push({ type: 'ALERT_PRESSED', pressesLeft: left });
  if (left > 0) {
    s.button.pressesLeft = left;
    return;
  }
  s.button.pressesLeft = null;
  s.button.guardLeft = ALERT_GUARD;
  if (c.secret.truth === 'SCAM') {
    answer(s, c, 'CAUGHT', applyWin(s, 'SCAM', out), null, out);
    return;
  }
  breakStreak(s.run);
  s.run.stats.falseAlerts++;
  changeMoney(s, -FALSE_ALERT_COST, out);
  s.button.mode = 'JAMMED';
  s.button.jamLeft = JAM_TIME;
  answer(s, c, 'FALSE_ALERT', 0, null, out);
}

/** false: a Legit Hand refused the thing. */
export function handOver(s: SimState, c: Contact, thing: DragThing, out: GameEvent[]): boolean {
  if (!isActive(c)) return false;
  const given: StolenThing = thing.kind === 'ITEM' ? { kind: 'ITEM', item: thing.item }
    : { kind: thing.kind === 'SLIP' ? 'SLIP' : 'JAR' };
  if (c.secret.truth === 'SCAM') {
    if (thing.kind === 'SLIP') removeSlip(s, thing.slipId, out);
    gotPast(s, c, given, out);
    return true;
  }
  const w = c.want;
  const wanted = thing.kind === 'ITEM' ? w.kind === 'ITEM' && w.item === thing.item
    : thing.kind === 'COINS' ? w.kind === 'JAR'
      : w.kind === 'SLIP' && s.slips.some((x) => x.id === thing.slipId && x.contactId === c.id);
  if (!wanted) return false;
  if (thing.kind === 'ITEM') {
    const it = s.items[thing.item];
    it.status = 'LENT';
    it.lentLeft = LENT_TIME;
    it.glideLeft = 0;
    it.pos = { ...c.tip };
  }
  answer(s, c, 'ERRAND_DONE', applyWin(s, 'LEGIT', out), given, out);
  return true;
}

// ---------- Slips ----------
/** contactId null: for an Inside Job. */
export function printSlip(
  s: SimState, contactId: number | null, slip: { title: string; code: string; note: string }, out: GameEvent[],
): void {
  const home = s.slips.some((x) => x.home.y === SLIP_HOME.y) ? SLIP_HOME_2 : SLIP_HOME;
  const id = s.secret.nextSlipId++;
  s.slips.push({
    id, contactId, home: { ...home }, pos: { ...home }, glideLeft: 0, dragged: false, ...slip,
  });
  out.push({ type: 'SLIP_PRINTED', slipId: id });
}

export function removeSlip(s: SimState, slipId: number, out: GameEvent[]): void {
  const slip = s.slips.find((x) => x.id === slipId);
  if (!slip) return;
  s.slips = s.slips.filter((x) => x !== slip);
  if (s.drag?.thing.kind === 'SLIP' && s.drag.thing.slipId === slipId) s.drag = null;
  out.push({ type: 'SLIP_GONE', slipId, at: { ...slip.pos } });
}
