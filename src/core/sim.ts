// file: src/core/sim.ts
import { LINES } from '../data/lines';
import {
  ALERT_GUARD, ARRIVE_TIME, BUTTON_CENTER, BUTTON_RADIUS, CARD_BACK_TIME, CLOCK_LOW_FROM,
  DAILY_DAYS, DAY_END_DELAY, DAY_TIME, DRAG_MIN_DIST, EPS, GLIDE_TIME, GRAB_PAD, HAND_DROP_RADIUS,
  HAND_TAP_RADIUS, INSIDE_HOLD, INSIDE_MIN_OPEN, ITEM_HOME, ITEM_ORDER, ITEM_SIZE, JAR_HOME,
  JAR_SIZE, LAPTOP_BASE, LAPTOP_SCREEN, MESSAGE_RECT, PANEL_CLOSE, PANEL_INPUT_DELAY, PANEL_RECT,
  PHONE_RECT, SLIP_SIZE, START_MONEY, TAG_FIELDS, TAG_FIELD_RECT, TAG_RECT, ZOOM_RECT,
} from './config';
import {
  alertContact, autoTarget, decideTimeFor, greyRow, handOver, highlightField, isActive, printSlip,
  reconcileWants, removeSlip, setTarget, spawnContact, startInspect, stepContacts, switchTarget,
  withdrawAll,
} from './contacts';
import {
  addInsideRow, applyWin, buildEndPanel, buildInsidePanel, buildIntroPanel, buildRecapPanel,
  isCleanedOut, panelButtonRects,
} from './score';
import { digitAt, openTheft, openThefts, pressDigit, stepDial, stepThefts } from './theft';
import type {
  Contact, DayPlan, Device, DragThing, EndReason, GameEvent, GoalId, Hit, InputAction, InputFrame,
  ItemId, ItemState, Leaks, Rect, RunMode, RunState, ScamType, SimState, StepResult, StolenThing,
  Vec2, ViewContact, ViewState,
} from './types';

export const EMPTY_INPUT: InputFrame = { actions: [], hover: null, compact: false };
const DEVICES: readonly Device[] = ['PHONE', 'LAPTOP'];

// ---------- Run ----------
export function newRun(o: {
  mode: RunMode; seed: string; practice: boolean; goal: GoalId; day?: number; leaks?: readonly ItemId[];
}): RunState {
  const leaks: Leaks = { CARD: false, PASSBOOK: false, IDCARD: false, CONTACTS: false };
  for (const i of o.leaks ?? []) leaks[i] = true;
  return {
    mode: o.mode, seed: o.seed, practice: o.practice, goal: o.goal, day: o.day ?? 1, leaks,
    daysSurvived: 0, money: START_MONEY, points: 0, streak: 0, bestStreak: 0,
    stats: { wins: 0, falseAlerts: 0, gotPast: 0, rescued: 0, missed: 0 },
  };
}

function copyRun(run: RunState): RunState {
  return { ...run, leaks: { ...run.leaks }, stats: { ...run.stats } };
}

/** Day + 1 of the same Run. Money, points, Streak and Leaks carry over. */
export function nextDay(run: RunState): RunState {
  return { ...copyRun(run), day: run.day + 1 };
}

/** status INTRO, clock 0, DAY_INTRO panel open. */
export function createSim(run: RunState, plan: DayPlan): SimState {
  const r = copyRun(run);
  const item = (id: ItemId): ItemState => ({
    status: r.leaks[id] ? 'LOST' : 'HOME', pos: { ...ITEM_HOME[id] }, glideLeft: 0, lentLeft: 0,
  });
  return {
    run: r, status: 'INTRO', clock: 0, headlines: plan.headlines, endReason: null, endingLeft: 0,
    sheet: plan.sheet.map((x) => ({ ...x })), highlight: null, zoomContactId: null, contacts: [],
    deviceFreeAt: { PHONE: 0, LAPTOP: 0 }, target: null,
    button: { mode: 'READY', jamLeft: 0, guardLeft: 0, pressesLeft: null },
    items: { CARD: item('CARD'), PASSBOOK: item('PASSBOOK'), IDCARD: item('IDCARD'), CONTACTS: item('CONTACTS') },
    slips: [], drag: null, thefts: [], dial: { buffer: '', idleT: 0 },
    panel: buildIntroPanel(r, plan.intro), cardBack: false, cardBackLeft: 0, recap: [],
    secret: {
      queue: [...plan.contacts].sort((a, b) => a.arriveAt - b.arriveAt),
      inside: plan.insideJob && { ...plan.insideJob, phase: 'WAITING', phaseT: 0, want: { kind: 'SLIP' } },
      nextContactId: 1, nextSlipId: 1, nextTheftId: 1,
    },
  };
}

// ---------- Geometry ----------
export function inRect(p: Vec2, r: Rect): boolean {
  return p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
}

/** Rect around a center point. */
export function rectAt(center: Vec2, size: { w: number; h: number }): Rect {
  return { x: center.x - size.w / 2, y: center.y - size.h / 2, w: size.w, h: size.h };
}

const dist = (a: Vec2, b: Vec2) => Math.hypot(a.x - b.x, a.y - b.y);

function grabArea(center: Vec2, size: { w: number; h: number }): Rect {
  return rectAt(center, { w: size.w + 2 * GRAB_PAD, h: size.h + 2 * GRAB_PAD });
}

function segmentDist(p: Vec2, a: Vec2, b: Vec2): number {
  const len2 = (b.x - a.x) ** 2 + (b.y - a.y) ** 2;
  const t = len2 === 0 ? 0
    : Math.max(0, Math.min(1, ((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / len2));
  return dist(p, { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
}

function hitArm(c: ViewContact, p: Vec2): boolean {
  return c.trail.some((a, i) => segmentDist(p, a, c.trail[i + 1] ?? c.tip) <= HAND_TAP_RADIUS);
}

function hitTag(active: readonly ViewContact[], device: Device, p: Vec2): Hit | null {
  const c = active.find((x) => x.device === device);
  if (!c || !inRect(p, TAG_RECT[device])) return null;
  const field = c.tag && TAG_FIELDS.find((f) => inRect(p, TAG_FIELD_RECT[device][f]));
  return field ? { kind: 'TAG_FIELD', contactId: c.id, field } : { kind: 'TAG', contactId: c.id };
}

/** Topmost thing under p. Also used by renderer.ts for the mouse cursor. */
export function hitTest(s: ViewState, p: Vec2): Hit {
  if (s.zoomContactId !== null && inRect(p, ZOOM_RECT)) return { kind: 'ZOOM' };
  const active = s.contacts.filter(isActive);
  const phoneTag = hitTag(active, 'PHONE', p);
  if (phoneTag) return phoneTag;
  if (s.panel) {
    if (inRect(p, PANEL_CLOSE)) return { kind: 'PANEL_CLOSE' };
    const i = panelButtonRects(s.panel.buttons).findIndex((r) => inRect(p, r));
    if (i >= 0) return { kind: 'PANEL_BUTTON', id: s.panel.buttons[i].id };
    if (inRect(p, PANEL_RECT)) return { kind: 'PANEL' };
  }
  if (dist(p, BUTTON_CENTER) <= BUTTON_RADIUS) return { kind: 'ALERT_BUTTON' };
  const digit = digitAt(p, openThefts(s as Pick<SimState, 'thefts'>).length > 0);
  if (digit !== null) return { kind: 'KEYPAD', digit };
  for (const x of s.slips) {
    if (!x.dragged && inRect(p, grabArea(x.pos, SLIP_SIZE))) return { kind: 'SLIP', slipId: x.id };
  }
  for (const item of ITEM_ORDER) {
    const it = s.items[item];
    if (it.status === 'HOME' && inRect(p, grabArea(it.pos, ITEM_SIZE[item]))) return { kind: 'ITEM', item };
  }
  if (s.run.money > 0 && inRect(p, grabArea(JAR_HOME, JAR_SIZE))) return { kind: 'JAR' };
  const laptopTag = hitTag(active, 'LAPTOP', p);
  if (laptopTag) return laptopTag;
  const arm = active.find((c) => hitArm(c, p));
  if (arm) return { kind: 'HAND', contactId: arm.id };
  if (inRect(p, PHONE_RECT) || inRect(p, MESSAGE_RECT.PHONE)) return { kind: 'DEVICE', device: 'PHONE' };
  if (inRect(p, LAPTOP_SCREEN) || inRect(p, LAPTOP_BASE)) return { kind: 'DEVICE', device: 'LAPTOP' };
  return { kind: 'NONE' };
}

// ---------- Input ----------
function applyAction(s: SimState, a: InputAction, compact: boolean, out: GameEvent[]): void {
  if (s.status === 'INTRO') {
    if (a.type === 'DOWN' || a.type === 'ALERT' || a.type === 'CONFIRM' || a.type === 'CLOSE_PANEL') {
      s.status = 'RUNNING';
      s.panel = null;
      out.push({ type: 'DAY_STARTED', day: s.run.day });
    }
    return;
  }
  if (s.status === 'ENDING' && a.type !== 'MOVE' && a.type !== 'UP' && a.type !== 'CANCEL') return;
  switch (a.type) {
    case 'DOWN': pointerDown(s, a.pointerId, a.at, compact, out); break;
    case 'MOVE': moveDrag(s, a.pointerId, a.at); break;
    case 'UP':
      if (s.drag?.pointerId === a.pointerId) {
        moveDrag(s, a.pointerId, a.at);
        drop(s, out);
      }
      break;
    case 'CANCEL': cancelDrag(s, out); break;
    case 'ALERT': pressAlert(s, out); break;
    case 'SWITCH_TARGET': if (s.status === 'RUNNING') switchTarget(s, out); break;
    case 'DIGIT': pressDigit(s, a.digit, out); break;
    case 'CLOSE_PANEL': closePanel(s, out); break;
    case 'CONFIRM': break;
  }
}

function pointerDown(s: SimState, pointerId: number, at: Vec2, compact: boolean, out: GameEvent[]): void {
  const hit = hitTest(s, at);
  s.zoomContactId = null;
  const target = (contactId: number) => setTarget(s, { kind: 'CONTACT', contactId }, 'PLAYER', out);
  switch (hit.kind) {
    case 'PANEL_CLOSE': closePanel(s, out); break;
    case 'PANEL_BUTTON':
      if (panelReady(s)) out.push({ type: 'PANEL_BUTTON', id: hit.id });
      break;
    case 'PANEL':
      if (s.secret.inside?.phase === 'OPEN') setTarget(s, { kind: 'INSIDE_JOB' }, 'PLAYER', out);
      break;
    case 'ALERT_BUTTON': pressAlert(s, out); break;
    case 'KEYPAD': pressDigit(s, hit.digit, out); break;
    case 'SLIP': startDrag(s, pointerId, at, { kind: 'SLIP', slipId: hit.slipId }, out); break;
    case 'ITEM': startDrag(s, pointerId, at, { kind: 'ITEM', item: hit.item }, out); break;
    case 'JAR': startDrag(s, pointerId, at, { kind: 'COINS' }, out); break;
    case 'TAG': {
      target(hit.contactId);
      const open = s.contacts.some((c) => c.id === hit.contactId && c.tag !== null);
      if (!open) startInspect(s, hit.contactId, out);
      else if (compact) s.zoomContactId = hit.contactId;
      break;
    }
    case 'TAG_FIELD':
      target(hit.contactId);
      highlightField(s, hit.contactId, hit.field, out);
      if (compact) s.zoomContactId = hit.contactId;
      break;
    case 'HAND': target(hit.contactId); break;
    case 'DEVICE': {
      const c = s.contacts.find((x) => x.device === hit.device && isActive(x));
      if (c) target(c.id);
      break;
    }
    case 'ZOOM': case 'NONE': break;
  }
}

function pressAlert(s: SimState, out: GameEvent[]): void {
  if (s.status === 'ENDED') {
    out.push({ type: 'REAL_PANEL_ALERTED' });
    return;
  }
  if (s.status !== 'RUNNING') return;
  if (s.button.mode === 'JAMMED') {
    out.push({ type: 'ALERT_JAMMED' });
    return;
  }
  if (s.button.guardLeft > EPS) return;
  const t = s.target;
  if (t === null) {
    out.push({ type: 'ALERT_NO_TARGET' });
    return;
  }
  if (t.kind === 'CONTACT') {
    const c = s.contacts.find((x) => x.id === t.contactId);
    if (c) alertContact(s, c, out);
    return;
  }
  const job = s.secret.inside;
  if (job?.phase !== 'OPEN') return;
  const points = applyWin(s, 'SCAM', out);
  addInsideRow(s, job, 'CAUGHT');
  job.phase = 'BUSTED';
  job.phaseT = 0;
  s.button.guardLeft = ALERT_GUARD;
  if (s.panel) {
    s.panel.reveal = 'BUSTED';
    s.panel.t = 0;
  }
  out.push({ type: 'INSIDE_BUSTED', points });
}

/** Recap and end panel ignore input right after they open. */
function panelReady(s: SimState): boolean {
  return s.status === 'ENDED' && s.panel !== null && s.panel.t >= PANEL_INPUT_DELAY - EPS;
}

/** The X of a panel, or key X. */
function closePanel(s: SimState, out: GameEvent[]): void {
  if (panelReady(s)) out.push({ type: 'PANEL_BUTTON', id: s.endReason === 'DAY_DONE' ? 'NEXT_DAY' : 'TITLE' });
  else if (s.status === 'RUNNING' && s.secret.inside?.phase === 'OPEN') endInside(s, out);
}

// ---------- Drag and drop ----------
function startDrag(s: SimState, pointerId: number, at: Vec2, thing: DragThing, out: GameEvent[]): void {
  if (s.status !== 'RUNNING' || s.drag) return;
  let pos = JAR_HOME;
  if (thing.kind === 'ITEM') {
    const it = s.items[thing.item];
    it.status = 'DRAGGED';
    it.glideLeft = 0;
    pos = it.pos;
  } else if (thing.kind === 'SLIP') {
    const slip = s.slips.find((x) => x.id === thing.slipId);
    if (!slip) return;
    slip.dragged = true;
    slip.glideLeft = 0;
    pos = slip.pos;
  }
  s.drag = {
    pointerId, thing, pointer: { ...at }, origin: { ...at }, travel: 0,
    grab: { x: pos.x - at.x, y: pos.y - at.y },
  };
  out.push({ type: 'DRAG_STARTED', thing });
}

function moveDrag(s: SimState, pointerId: number, at: Vec2): void {
  const d = s.drag;
  if (!d || d.pointerId !== pointerId) return;
  d.pointer = { ...at };
  d.travel = Math.max(d.travel, dist(at, d.origin));
  const pos = { x: at.x + d.grab.x, y: at.y + d.grab.y };
  const thing = d.thing;
  if (thing.kind === 'ITEM') s.items[thing.item].pos = pos;
  else if (thing.kind === 'SLIP') {
    const slip = s.slips.find((x) => x.id === thing.slipId);
    if (slip) slip.pos = pos;
  }
}

/** Ends the drag, the thing glides home. */
function release(s: SimState): void {
  const thing = s.drag?.thing;
  s.drag = null;
  if (thing?.kind === 'ITEM') {
    s.items[thing.item].status = 'HOME';
    s.items[thing.item].glideLeft = GLIDE_TIME;
  } else if (thing?.kind === 'SLIP') {
    const slip = s.slips.find((x) => x.id === thing.slipId);
    if (slip) {
      slip.dragged = false;
      slip.glideLeft = GLIDE_TIME;
    }
  }
}

function cancelDrag(s: SimState, out: GameEvent[]): void {
  if (!s.drag) return;
  const { thing, pointer } = s.drag;
  release(s);
  out.push({ type: 'DROP_RETURNED', thing, from: pointer, reason: 'CANCELLED' });
}

function drop(s: SimState, out: GameEvent[]): void {
  const d = s.drag;
  if (!d) return;
  const { thing, pointer: from } = d;
  if (d.travel < DRAG_MIN_DIST) {
    if (thing.kind === 'ITEM' && thing.item === 'CARD') s.cardBackLeft = CARD_BACK_TIME;
    release(s);
    return;
  }
  const back = (reason: 'NO_HIT' | 'REFUSED' | 'REAL_PANEL') => {
    release(s);
    out.push({ type: 'DROP_RETURNED', thing, from, reason });
  };
  if (s.panel && inRect(from, PANEL_RECT)) {
    if (s.secret.inside?.phase === 'OPEN') feedInside(s, thing, out);
    else back(s.panel.dropHint === null ? 'REAL_PANEL' : 'NO_HIT');
    return;
  }
  const isTarget = (c: Contact) => s.target?.kind === 'CONTACT' && s.target.contactId === c.id;
  const near = s.contacts.filter((c) => isActive(c) && dist(from, c.tip) <= HAND_DROP_RADIUS)
    .sort((a, b) => dist(from, a.tip) - dist(from, b.tip)
      || Number(isTarget(b)) - Number(isTarget(a)) || a.id - b.id)[0];
  if (!near) back('NO_HIT');
  else if (handOver(s, near, thing, out)) s.drag = null;
  else back('REFUSED');
}

// ---------- Inside Job ----------
/** Anything dropped on the open Inside Job panel is taken. */
function feedInside(s: SimState, thing: DragThing, out: GameEvent[]): void {
  const job = s.secret.inside;
  if (!job) return;
  if (thing.kind === 'SLIP') removeSlip(s, thing.slipId, out);
  const given: StolenThing = thing.kind === 'ITEM' ? thing : { kind: thing.kind === 'SLIP' ? 'SLIP' : 'JAR' };
  openTheft(s, { kind: 'INSIDE_JOB' }, given, out);
  s.drag = null;
  addInsideRow(s, job, 'GOT_PAST');
  job.phase = 'TAKEN';
  job.phaseT = 0;
  if (s.panel) {
    s.panel.reveal = 'BURST';
    s.panel.holding = given;
    s.panel.t = 0;
  }
  out.push({ type: 'INSIDE_BURST', thing: given });
  reconcileWants(s, out);
}

/** Closes the Inside Job in any phase. Still open: IGNORED. Never shown: nothing in the Recap. */
function endInside(s: SimState, out: GameEvent[]): void {
  const job = s.secret.inside;
  if (!job || job.phase === 'DONE') return;
  if (job.phase === 'OPEN') addInsideRow(s, job, 'IGNORED');
  const shown = job.phase !== 'WAITING';
  job.phase = 'DONE';
  if (!shown) return;
  s.panel = null;
  for (const x of s.slips.filter((y) => y.contactId === null)) removeSlip(s, x.id, out);
  out.push({ type: 'PANEL_CLOSED' });
}

function stepInside(s: SimState, dt: number, out: GameEvent[]): void {
  const job = s.secret.inside;
  if (!job || job.phase === 'DONE') return;
  if (job.phase === 'WAITING') {
    if (s.clock < job.at - EPS) return;
    if (DAY_TIME - s.clock < INSIDE_MIN_OPEN - EPS) job.phase = 'DONE';
    else if (openThefts(s).length === 0 && !s.contacts.some((c) => c.device === 'LAPTOP')) openInside(s, out);
    return;
  }
  job.phaseT += dt;
  const limit = job.phase === 'OPEN' ? decideTimeFor(s.run.day, 'SMS') : INSIDE_HOLD;
  if (job.phaseT >= limit - EPS) endInside(s, out);
}

function itemGone(s: SimState, item: ItemId): boolean {
  return s.items[item].status === 'STOLEN' || s.items[item].status === 'LOST';
}

function openInside(s: SimState, out: GameEvent[]): void {
  const job = s.secret.inside;
  if (!job) return;
  const first = job.def.item === null ? -1 : ITEM_ORDER.indexOf(job.def.item);
  const item = first < 0 ? undefined
    : [...ITEM_ORDER.slice(first), ...ITEM_ORDER.slice(0, first)].find((i) => !itemGone(s, i));
  if (item) job.want = { kind: 'ITEM', item };
  else {
    job.want = { kind: 'SLIP' };
    printSlip(s, null, { ...LINES.insideSlip, code: job.code }, out);
  }
  job.phase = 'OPEN';
  job.phaseT = 0;
  s.panel = buildInsidePanel(s, job);
  s.zoomContactId = null;
  out.push({ type: 'PANEL_OPENED' });
  setTarget(s, { kind: 'INSIDE_JOB' }, 'AUTO', out);
}

/** Open, busted or taken: the panel is on the LAPTOP. */
function insideShown(s: SimState): boolean {
  const phase = s.secret.inside?.phase;
  return phase === 'OPEN' || phase === 'BUSTED' || phase === 'TAKEN';
}

// ---------- Time ----------
function glide(o: { pos: Vec2; glideLeft: number }, home: Vec2, dt: number): void {
  if (o.glideLeft <= 0) return;
  const k = Math.min(1, dt / o.glideLeft);
  o.pos = { x: o.pos.x + (home.x - o.pos.x) * k, y: o.pos.y + (home.y - o.pos.y) * k };
  o.glideLeft -= dt;
  if (o.glideLeft <= EPS) {
    o.glideLeft = 0;
    o.pos = { ...home };
  }
}

function stepTimers(s: SimState, dt: number, out: GameEvent[]): void {
  const b = s.button;
  if (b.mode === 'JAMMED') {
    b.jamLeft -= dt;
    if (b.jamLeft <= EPS) {
      b.jamLeft = 0;
      b.mode = 'READY';
      out.push({ type: 'BUTTON_READY' });
    }
  }
  b.guardLeft = Math.max(0, b.guardLeft - dt);
  stepDial(s, dt, out);
  for (const id of ITEM_ORDER) {
    const it = s.items[id];
    if (it.status === 'LENT') {
      it.lentLeft -= dt;
      if (it.lentLeft <= EPS) {
        it.lentLeft = 0;
        it.status = 'HOME';
        it.glideLeft = GLIDE_TIME;
        for (const c of s.contacts) if (c.holding?.kind === 'ITEM' && c.holding.item === id) c.holding = null;
      }
    } else if (it.status === 'HOME') glide(it, ITEM_HOME[id], dt);
  }
  for (const x of s.slips) if (!x.dragged) glide(x, x.home, dt);
  s.cardBackLeft = Math.max(0, s.cardBackLeft - dt);
  if (s.panel) s.panel.t += dt;
}

function stepArrivals(s: SimState, out: GameEvent[]): void {
  for (const device of DEVICES) {
    const p = s.secret.queue.find((x) => x.device === device);
    if (!p || p.arriveAt > s.clock + EPS) continue;
    const late = s.clock + ARRIVE_TIME + p.decideTime > DAY_TIME + EPS;
    const busy = s.contacts.some((c) => c.device === device) || s.clock < s.deviceFreeAt[device] - EPS
      || (device === 'LAPTOP' && insideShown(s)) || s.run.money <= 0;
    if (busy && !late) continue;
    s.secret.queue = s.secret.queue.filter((x) => x !== p);
    if (late) continue;
    const want = p.def.want;
    // 'proof' only exists on a LegitDef: it does not come. A Scam arrives and wants the Jar.
    if (want.kind === 'ITEM' && itemGone(s, want.item) && 'proof' in p.def) greyRow(s, p.name, out);
    else spawnContact(s, p, out);
  }
}

// ---------- End of the Day ----------
function beginEnding(s: SimState, reason: EndReason): void {
  s.status = 'ENDING';
  s.endReason = reason;
  s.endingLeft = DAY_END_DELAY;
}

function checkEnd(s: SimState, dt: number, out: GameEvent[]): void {
  if (s.status === 'ENDING') {
    s.endingLeft -= dt;
    if (s.endingLeft <= EPS && s.contacts.length === 0) finishDay(s, out);
    return;
  }
  if (openThefts(s).length > 0) return;
  if (isCleanedOut(s.run)) {
    withdrawAll(s, out);
    endInside(s, out);
    beginEnding(s, 'CLEANED_OUT');
    return;
  }
  if (s.clock < DAY_TIME - EPS || s.contacts.length > 0 || insideShown(s)) return;
  beginEnding(s, s.run.mode === 'DAILY' && s.run.day >= DAILY_DAYS ? 'DAILY_DONE' : 'DAY_DONE');
}

function finishDay(s: SimState, out: GameEvent[]): void {
  const reason = s.endReason ?? 'DAY_DONE';
  s.status = 'ENDED';
  if (reason !== 'CLEANED_OUT') s.run.daysSurvived++;
  cancelDrag(s, out);
  s.button = { mode: 'READY', jamLeft: 0, guardLeft: 0, pressesLeft: null };
  setTarget(s, null, 'AUTO', out);
  s.highlight = null;
  s.zoomContactId = null;
  s.panel = reason === 'DAY_DONE' ? buildRecapPanel(s) : buildEndPanel(s, reason);
  const types = new Set<ScamType>();
  for (const r of s.recap) if (r.truth === 'SCAM') types.add(r.type as ScamType);
  out.push({ type: 'PANEL_OPENED' }, { type: 'CASES_UNLOCKED', types: [...types] }, { type: 'DAY_ENDED', reason });
}

export function stepSim(s: SimState, input: InputFrame, dt: number): StepResult {
  const events: GameEvent[] = [];
  for (const a of input.actions) applyAction(s, a, input.compact, events);
  if (s.status === 'INTRO') {
    if (s.panel) s.panel.t += dt;
    return { state: s, events };
  }
  if (s.status === 'RUNNING') {
    const before = Math.ceil(DAY_TIME - s.clock - EPS);
    s.clock += dt;
    const left = Math.ceil(DAY_TIME - s.clock - EPS);
    if (left < before && left <= CLOCK_LOW_FROM && left > 0) events.push({ type: 'CLOCK_LOW', secondsLeft: left });
    if (s.clock >= DAY_TIME - EPS) {
      withdrawAll(s, events);
      const phase = s.secret.inside?.phase;
      if (phase === 'OPEN' || phase === 'WAITING') endInside(s, events);
      s.secret.queue = [];
    }
  }
  stepTimers(s, dt, events);
  if (s.status === 'RUNNING') stepThefts(s, dt, events);
  if (s.status !== 'ENDED') {
    stepContacts(s, dt, events);
    reconcileWants(s, events);
  }
  if (s.status === 'RUNNING') {
    stepInside(s, dt, events);
    stepArrivals(s, events);
    autoTarget(s, events);
  }
  if (s.status !== 'ENDED') checkEnd(s, dt, events);
  s.cardBack = s.cardBackLeft > 0
    || (input.hover !== null && s.drag === null && s.status === 'RUNNING' && s.items.CARD.status === 'HOME'
      && inRect(input.hover, rectAt(ITEM_HOME.CARD, ITEM_SIZE.CARD)));
  return { state: s, events };
}
