// file: src/core/theft.ts
import {
  DIAL_NUMBER, DIGIT_TIMEOUT, EPS, GLIDE_TIME, GOLDEN_WINDOW, GOT_PAST_FEE, KEYPAD, KEYPAD_ROWS,
  KEY_GROW, LOSS_CARD, LOSS_CONTACTS, LOSS_IDCARD, LOSS_JAR, LOSS_PASSBOOK, LOSS_SLIP, PHONE_RECT,
} from './config';
import { breakStreak, changeMoney, markRescued } from './score';
import type {
  Digit, GameEvent, ItemId, Rect, SimState, Source, StolenThing, Theft, Vec2,
} from './types';

const ITEM_LOSS: Record<ItemId, number> = {
  CARD: LOSS_CARD, PASSBOOK: LOSS_PASSBOOK, IDCARD: LOSS_IDCARD, CONTACTS: LOSS_CONTACTS,
};

/** Got Past: fee, Streak 0, thing stolen, Golden Window opens. The only way to create a Theft. */
export function openTheft(s: SimState, source: Source, thing: StolenThing, out: GameEvent[]): Theft {
  breakStreak(s.run);
  s.run.stats.gotPast++;
  changeMoney(s, -GOT_PAST_FEE, out);
  if (openThefts(s).length === 0) s.dial.buffer = '';
  const carried = s.drag?.thing;
  if (thing.kind === 'ITEM') {
    const it = s.items[thing.item];
    it.status = 'STOLEN';
    it.glideLeft = 0;
    it.lentLeft = 0;
    if (carried?.kind === 'ITEM' && carried.item === thing.item) s.drag = null;
    for (const c of s.contacts) {
      if (c.holding?.kind === 'ITEM' && c.holding.item === thing.item) c.holding = null;
    }
  } else if (thing.kind === 'JAR' && carried?.kind === 'COINS') {
    s.drag = null;
  }
  const theft: Theft = {
    id: s.secret.nextTheftId++, source, thing, windowLeft: GOLDEN_WINDOW, status: 'OPEN',
  };
  s.thefts.push(theft);
  out.push({ type: 'STOLEN', theftId: theft.id, thing });
  return theft;
}

/** Counts the windows down and makes losses final. */
export function stepThefts(s: SimState, dt: number, out: GameEvent[]): void {
  for (const t of s.thefts) {
    if (t.status !== 'OPEN') continue;
    t.windowLeft -= dt;
    if (t.windowLeft > EPS) continue;
    t.windowLeft = 0;
    t.status = 'FINAL';
    changeMoney(s, -lossOf(t.thing), out);
    let leak: ItemId | null = null;
    if (t.thing.kind === 'ITEM') {
      leak = t.thing.item;
      s.items[leak].status = 'LOST';
      s.run.leaks[leak] = true;
    }
    out.push({ type: 'LOSS_FINAL', theftId: t.id, thing: t.thing, leak });
  }
}

export function pressDigit(s: SimState, digit: Digit, out: GameEvent[]): void {
  if (s.status !== 'RUNNING') return;
  const d = s.dial;
  const ok = DIAL_NUMBER[d.buffer.length] === String(digit);
  d.buffer = ok ? d.buffer + digit : digit === 1 ? '1' : '';
  d.idleT = 0;
  out.push({ type: 'DIGIT', digit, ok, buffer: d.buffer });
  if (d.buffer !== DIAL_NUMBER) return;
  d.buffer = '';
  const open = openThefts(s);
  for (const t of open) {
    t.status = 'RESCUED';
    s.run.stats.rescued++;
    markRescued(s, t.source);
    if (t.thing.kind === 'ITEM') {
      const it = s.items[t.thing.item];
      it.status = 'HOME';
      it.pos = { x: PHONE_RECT.x + PHONE_RECT.w / 2, y: PHONE_RECT.y + PHONE_RECT.h / 2 };
      it.glideLeft = GLIDE_TIME;
    }
    for (const c of s.contacts) {
      if (t.source.kind === 'CONTACT' && t.source.contactId === c.id) c.holding = null;
    }
    if (t.source.kind === 'INSIDE_JOB' && s.panel) s.panel.holding = null;
  }
  out.push({
    type: 'DIALED',
    result: open.length > 0 ? 'RESCUED'
      : s.thefts.some((t) => t.status === 'FINAL') ? 'TOO_LATE' : 'NOTHING_STOLEN',
    things: open.map((t) => t.thing),
  });
}

export function stepDial(s: SimState, dt: number, out: GameEvent[]): void {
  if (s.dial.buffer === '') return;
  s.dial.idleT += dt;
  if (s.dial.idleT < DIGIT_TIMEOUT - EPS) return;
  s.dial.buffer = '';
  s.dial.idleT = 0;
  out.push({ type: 'DIAL_CLEARED' });
}

export function openThefts(s: Pick<SimState, 'thefts'>): Theft[] {
  return s.thefts.filter((t) => t.status === 'OPEN');
}

/** Shortest open window in seconds, or null. For the PHONE display. */
export function windowLeft(s: Pick<SimState, 'thefts'>): number | null {
  const open = openThefts(s);
  return open.length ? Math.min(...open.map((t) => t.windowLeft)) : null;
}

export function lossOf(thing: StolenThing): number {
  if (thing.kind === 'ITEM') return ITEM_LOSS[thing.item];
  return thing.kind === 'SLIP' ? LOSS_SLIP : LOSS_JAR;
}

/** Sum of lossOf() over open windows. The Jar shows it as pending. */
export function pendingLoss(s: Pick<SimState, 'thefts'>): number {
  return openThefts(s).reduce((sum, t) => sum + lossOf(t.thing), 0);
}

export function keypadKeyRect(digit: Digit): Rect {
  const row = KEYPAD_ROWS.findIndex((r) => r.includes(digit));
  const col = KEYPAD_ROWS[row].indexOf(digit);
  return {
    x: KEYPAD.x + col * (KEYPAD.keyW + KEYPAD.gap),
    y: KEYPAD.y + row * (KEYPAD.keyH + KEYPAD.gap),
    w: KEYPAD.keyW,
    h: KEYPAD.keyH,
  };
}

/** grown: a Golden Window is open, see KEY_GROW. */
export function digitAt(p: Vec2, grown: boolean): Digit | null {
  for (const row of KEYPAD_ROWS) {
    for (const d of row) {
      if (d === null) continue;
      const r = keypadKeyRect(d);
      let left = r.x;
      let right = r.x + r.w;
      let bottom = r.y + r.h;
      if (grown && d === 1) left = PHONE_RECT.x - KEY_GROW;
      if (grown && (d === 3 || d === 9)) right = PHONE_RECT.x + PHONE_RECT.w + KEY_GROW;
      if (grown && d === 0) bottom = PHONE_RECT.y + PHONE_RECT.h + KEY_GROW;
      if (p.x >= left && p.x <= right && p.y >= r.y && p.y <= bottom) return d;
    }
  }
  return null;
}
