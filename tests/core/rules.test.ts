import { describe, expect, it } from 'vitest';
import {
  BUTTON_CENTER, DAY_TIME, ERRAND_MISS_COST, ERRAND_REWARD, FALSE_ALERT_COST, GOT_PAST_FEE,
  ITEM_HOME, JAR_HOME, LOSS_CARD, PANEL_CLOSE, PANEL_DROP, START_MONEY, STEP, TAG_RECT,
} from '../../src/core/config';
import { decideTimeFor, deriveTruth, deviceOf, findMismatches } from '../../src/core/contacts';
import { buildEndPanel, buildInsidePanel, buildIntroPanel, buildRecapPanel } from '../../src/core/score';
import { createSim, hitTest, newRun, nextDay, stepSim } from '../../src/core/sim';
import { digitAt } from '../../src/core/theft';
import type {
  CheckSheetRow, ContactDef, DayPlan, Digit, GameEvent, InputAction, InsideJobDef, LegitDef,
  PlannedContact, RunState, ScamDef, SimState, Vec2, Want,
} from '../../src/core/types';

// ---------- Fixture ----------
const row = (id: string, asks: string[]): CheckSheetRow => ({
  id, name: id, from: id + '-from', ref: id + '-42', mayAsk: asks, greyed: false, mark: 'NONE',
});
const SHEET = [row('Courier', ['code']), row('Power', ['card']), row('Friend', ['money'])];
const slip = { title: 'Code', note: 'note' };
const base = { sleeve: 'COURIER' as const, lines: ['Hello'], ask: 'Give' };
const CARD: Want = { kind: 'ITEM', item: 'CARD' };

const legit = (org: string, want: Want, channel: LegitDef['channel'] = 'SMS'): LegitDef => ({
  ...base, id: 'l-' + org, truth: 'LEGIT', type: 'POWER_BILL', org, support: true, proof: 'ok',
  channel, want, asks: SHEET.find((r) => r.id === org)?.mayAsk[0] ?? '', slip: want.kind === 'SLIP' ? slip : null,
});
const scam = (want: Want, channel: ScamDef['channel'] = 'SMS', presses = 1): ScamDef => ({
  ...base, id: 's', truth: 'SCAM', type: 'PRIZE', claim: { kind: 'ORG', org: 'Power' }, tags: {},
  leakTexts: [], jar: { ask: 'Jar', asks: 'jar money' }, tell: 'tell', minDay: 1,
  channel, want, asks: 'card', slip: want.kind === 'SLIP' ? slip : null, presses,
});
const plan = (def: ContactDef, arriveAt = 0, decideTime = 14): PlannedContact => {
  const name = def.truth === 'LEGIT' ? def.org : 'Power';
  return {
    arriveAt, device: deviceOf(def.channel), def, name, lines: [...def.lines, def.ask], level: null, leakUsed: null,
    tag: { from: def.truth === 'LEGIT' ? name + '-from' : 'wrong', ref: name + '-42', asks: def.asks },
    code: '4821', decideTime,
  };
};
const INSIDE: InsideJobDef = {
  variant: 'FAKE_RESULTS', title: null, body: [], dropHint: 'Drag your {thing} here', item: 'CARD', tell: 'Promise',
};
const day = (contacts: PlannedContact[], insideAt: number | null = null): DayPlan => ({
  day: 1, intro: [], headlines: ['PRIZE'], sheet: SHEET, contacts,
  insideJob: insideAt === null ? null : { at: insideAt, def: INSIDE, code: '7777' },
});

class Game {
  s: SimState;
  events: GameEvent[] = [];
  constructor(contacts: PlannedContact[], insideAt: number | null = null, run: Partial<RunState> = {}) {
    this.s = createSim({ ...newRun({ mode: 'NORMAL', seed: 'x', practice: false, goal: 0 }), ...run }, day(contacts, insideAt));
    this.act({ type: 'CONFIRM' });
  }
  act(...actions: InputAction[]): this {
    const r = stepSim(this.s, { actions, hover: null, compact: false }, STEP);
    this.s = r.state;
    this.events.push(...r.events);
    return this;
  }
  run(seconds: number): this {
    for (let i = Math.round(seconds / STEP); i > 0; i--) this.act();
    return this;
  }
  until(done: () => boolean, max = 120): this {
    for (let i = 0; !done(); i++) {
      if (i > max / STEP) throw new Error('never happened');
      this.act();
    }
    return this;
  }
  alert(): this { return this.act({ type: 'ALERT' }); }
  dial(...d: Digit[]): this { return this.act(...d.map((digit): InputAction => ({ type: 'DIGIT', digit }))); }
  drag(from: Vec2, to: Vec2): this {
    return this.act({ type: 'DOWN', pointerId: 1, at: { ...from } }, { type: 'UP', pointerId: 1, at: { ...to } });
  }
  give(from: Vec2, i = 0): this { return this.drag(from, this.s.contacts[i].tip); }
  has(type: GameEvent['type']): boolean { return this.events.some((e) => e.type === type); }
  get outcomes() { return this.s.recap.map((r) => r.outcome); }
  get money() { return this.s.run.money; }
}
/** One step before the Hand arrives. */
const almost = (g: Game) => g.until(() => {
  const c = g.s.contacts[0];
  return c?.phase === 'REACHING' && c.decideTime - c.reachT < STEP * 1.5;
});
const FEE = START_MONEY - GOT_PAST_FEE;

describe('contacts', () => {
  it('deriveTruth and findMismatches', () => {
    const tag = { from: 'Power-from', ref: 'Power-42', asks: 'card' };
    expect(deriveTruth('Power', tag, SHEET)).toBe('LEGIT');
    for (const f of ['from', 'ref', 'asks'] as const) {
      expect(findMismatches('Power', { ...tag, [f]: 'x' }, SHEET).map((m) => m.field)).toEqual([f]);
    }
    expect(findMismatches('Nobody', tag, SHEET).map((m) => m.real)).toEqual(['', '', '']);
    expect(deriveTruth('Power', tag, SHEET.map((r) => ({ ...r, greyed: true })))).toBe('LEGIT');
    expect([decideTimeFor(1, 'SMS'), decideTimeFor(1, 'MAIL'), decideTimeFor(20, 'CALL')]).toEqual([14, 17, 8]);
  });

  it('answer table: alert', () => {
    const a = new Game([plan(scam(CARD))]).run(1).alert();
    expect([a.outcomes, a.money, a.s.run.points]).toEqual([['CAUGHT'], START_MONEY, 100]);
    const b = new Game([plan(legit('Power', CARD))]).run(1).alert();
    expect([b.outcomes, b.money, b.s.run.points]).toEqual([['FALSE_ALERT'], START_MONEY - FALSE_ALERT_COST, 0]);
    expect([b.s.sheet[1].mark, b.s.button.mode]).toEqual(['MISSED', 'JAMMED']);
  });

  it('answer table: Hand Over', () => {
    const a = new Game([plan(scam(CARD))]).run(1).give(ITEM_HOME.CARD);
    expect([a.outcomes, a.money, a.s.items.CARD.status]).toEqual([['GOT_PAST'], FEE, 'STOLEN']);
    const b = new Game([plan(legit('Power', CARD))]).run(1).give(ITEM_HOME.CARD);
    expect([b.outcomes, b.money, b.s.run.points]).toEqual([['ERRAND_DONE'], START_MONEY + ERRAND_REWARD, 100]);
    expect([b.s.sheet[1].mark, b.s.items.CARD.status]).toEqual(['DONE', 'LENT']);
    b.run(1.2);
    expect(b.s.items.CARD).toMatchObject({ status: 'HOME', pos: ITEM_HOME.CARD });
    const c = new Game([plan(legit('Friend', { kind: 'JAR', amount: 640 }))]).run(1).give(JAR_HOME);
    expect([c.outcomes, c.money]).toEqual([['ERRAND_DONE'], START_MONEY + ERRAND_REWARD]);
    const d = new Game([plan(legit('Courier', { kind: 'SLIP' }))]).run(1);
    d.give(d.s.slips[0].pos);
    expect([d.outcomes, d.s.slips]).toEqual([['ERRAND_DONE'], []]);
  });

  it('answer table: no answer. The Hand arrives exactly on time', () => {
    const a = new Game([plan(scam(CARD))]).run(14.3);
    expect(a.outcomes).toEqual([]);
    a.run(0.2);
    expect([a.outcomes, a.money]).toEqual([['GOT_PAST'], FEE]);
    const b = new Game([plan(legit('Power', CARD))]).run(14.5);
    expect([b.outcomes, b.money, b.s.sheet[1].mark]).toEqual([['ERRAND_MISSED'], START_MONEY - ERRAND_MISS_COST, 'MISSED']);
    b.until(() => b.s.contacts.length === 0);
    expect(b.s.deviceFreeAt.PHONE).toBeCloseTo(b.s.clock + 0.3);
  });

  it('points of 6 Wins in a row', () => {
    const g = new Game([0, 3, 6, 9, 12, 15].map((t) => plan(scam(CARD), t)));
    for (let i = 1; i <= 6; i++) g.until(() => g.s.contacts[0]?.id === i).alert();
    expect(g.events.flatMap((e) => (e.type === 'ANSWERED' ? [e.points] : []))).toEqual([100, 125, 150, 175, 200, 200]);
  });

  it('a Legit Hand refuses anything else', () => {
    const g = new Game([plan(legit('Power', CARD)), plan(legit('Courier', { kind: 'SLIP' }, 'MAIL'))]).run(1);
    g.give(ITEM_HOME.PASSBOOK).give(JAR_HOME).give(g.s.slips[0].pos);
    expect([g.outcomes, g.money, g.s.contacts.length, g.s.drag]).toEqual([[], START_MONEY, 2, null]);
    expect(g.events.filter((e) => e.type === 'DROP_RETURNED' && e.reason === 'REFUSED')).toHaveLength(3);
  });

  it('input in the last step wins', () => {
    expect(almost(new Game([plan(scam(CARD))])).alert().outcomes).toEqual(['CAUGHT']);
    // Picked up at its edge: less than DRAG_MIN_DIST would be a tap.
    expect(almost(new Game([plan(legit('Power', CARD))])).give({ x: ITEM_HOME.CARD.x + 50, y: ITEM_HOME.CARD.y }).outcomes).toEqual(['ERRAND_DONE']);
  });

  it('dragged Item when the Hand arrives', () => {
    const down: InputAction = { type: 'DOWN', pointerId: 1, at: ITEM_HOME.CARD };
    const a = new Game([plan(scam(CARD))]).act(down).run(14.5);
    expect([a.s.items.CARD.status, a.s.drag]).toEqual(['STOLEN', null]);
    const b = new Game([plan(legit('Power', CARD))]).act(down).run(14.5);
    expect([b.outcomes, b.s.items.CARD.status, b.s.drag !== null]).toEqual([['ERRAND_MISSED'], 'DRAGGED', true]);
  });

  it('three presses, kept while the Target changes', () => {
    const g = new Game([plan(scam(CARD, 'VIDEO', 3)), plan(legit('Friend', { kind: 'JAR', amount: 1 }))]).run(1);
    const swap: InputAction = { type: 'SWITCH_TARGET' };
    if (g.s.target?.kind === 'CONTACT' && g.s.contacts.find((c) => c.device === 'LAPTOP')?.id !== g.s.target.contactId) g.act(swap);
    expect(g.s.button.pressesLeft).toBeNull();
    g.alert().alert();
    expect([g.outcomes, g.s.button.pressesLeft]).toEqual([[], 1]);
    g.act(swap);
    expect(g.s.button.pressesLeft).toBeNull();
    expect(g.act(swap).alert().outcomes).toEqual(['CAUGHT']);
  });

  it('Item stolen while another Hand reaches for it', () => {
    const a = new Game([plan(scam(CARD)), plan(scam(CARD, 'MAIL'), 0, 17)]).run(14.5);
    const c = a.s.contacts.find((x) => x.device === 'LAPTOP');
    expect([c?.want.kind, c?.secret.tag.asks, c?.lines[1]]).toEqual(['JAR', 'jar money', 'Jar']);
    a.run(2.8);
    expect(a.outcomes).toEqual(['GOT_PAST']);
    a.run(0.2);
    expect(a.outcomes).toEqual(['GOT_PAST', 'GOT_PAST']);
    const b = new Game([plan(scam(CARD)), plan(legit('Power', CARD, 'MAIL'), 0, 17)]).run(14.5);
    expect([b.outcomes, b.money, b.s.sheet[1].greyed]).toEqual([['GOT_PAST', 'VOID'], FEE, true]);
  });

  it('Inspect', () => {
    const g = new Game([plan(scam(CARD))]).run(0.1);
    g.act({ type: 'DOWN', pointerId: 1, at: { x: TAG_RECT.PHONE.x + 5, y: TAG_RECT.PHONE.y + 20 } }).run(0.5);
    expect(g.s.contacts[0].tag).toBeNull();
    g.run(0.1);
    expect(g.s.contacts[0].tag?.from).toBe('wrong');
    g.act({ type: 'DOWN', pointerId: 1, at: { x: TAG_RECT.PHONE.x + 5, y: TAG_RECT.PHONE.y + 20 } });
    expect(g.s.highlight).toEqual({ contactId: 1, field: 'from' });
  });
});

describe('theft', () => {
  const stolen = () => new Game([plan(scam(CARD))]).run(1).give(ITEM_HOME.CARD);

  it('not reversed', () => {
    const g = stolen().run(8.1);
    expect([g.money, g.s.run.leaks.CARD, g.s.items.CARD.status]).toEqual([FEE - LOSS_CARD, true, 'LOST']);
    expect(g.dial(1, 9, 3, 0).events).toContainEqual({ type: 'DIALED', result: 'TOO_LATE', things: [] });
  });

  it('1930 in time, also in the closing step', () => {
    const late = stolen();
    late.until(() => late.s.thefts[0].windowLeft < STEP * 1.5);
    for (const g of [stolen().run(7.9), late]) {
      g.dial(1, 9, 3, 0);
      expect([g.money, g.s.items.CARD.status, g.s.run.leaks.CARD, g.s.run.points, g.s.run.streak])
        .toEqual([FEE, 'HOME', false, 0, 0]);
      expect(g.outcomes).toEqual(['RESCUED']);
    }
  });

  it('two windows', () => {
    const two = () => new Game([plan(scam(CARD)), plan(scam({ kind: 'ITEM', item: 'IDCARD' }, 'MAIL'))])
      .run(1).give(ITEM_HOME.CARD).run(2).give(ITEM_HOME.IDCARD, 0);
    const a = two();
    if (a.s.thefts.length < 2) a.give(ITEM_HOME.IDCARD, 1);
    a.dial(1, 9, 3, 0);
    expect(a.s.thefts.map((t) => t.status)).toEqual(['RESCUED', 'RESCUED']);
    const b = two();
    b.until(() => b.s.thefts[0].status === 'FINAL').dial(1, 9, 3, 0);
    expect(b.s.thefts.map((t) => t.status)).toEqual(['FINAL', 'RESCUED']);
  });

  it('digits', () => {
    expect(stolen().dial(1, 9, 9, 3, 0).s.thefts[0].status).toBe('OPEN');
    expect(stolen().dial(1, 1, 9, 3, 0).s.thefts[0].status).toBe('RESCUED');
    expect(new Game([plan(scam(CARD))]).run(1).dial(1, 9, 3).give(ITEM_HOME.CARD).dial(0).s.thefts[0].status).toBe('OPEN');
    expect(new Game([]).dial(1, 9, 3, 0).events).toContainEqual({ type: 'DIALED', result: 'NOTHING_STOLEN', things: [] });
    expect([digitAt({ x: 980, y: 360 }, false), digitAt({ x: 980, y: 360 }, true)]).toEqual([null, 1]);
  });
});

describe('sim', () => {
  it('jam', () => {
    const g = new Game([plan(legit('Power', CARD)), plan(scam(CARD, 'MAIL'), 1)]).run(0.5).alert().run(3.9).alert();
    expect(g.has('ALERT_JAMMED')).toBe(true);
    expect(g.run(0.1).alert().outcomes).toEqual(['FALSE_ALERT', 'CAUGHT']);
  });

  it('alert without Target, on INTRO, on the real Recap', () => {
    const g = new Game([]);
    expect(g.alert().has('ALERT_NO_TARGET')).toBe(true);
    g.until(() => g.s.status === 'ENDED').alert();
    expect([g.has('REAL_PANEL_ALERTED'), g.money]).toEqual([true, START_MONEY]);
    const s = createSim(newRun({ mode: 'NORMAL', seed: 'x', practice: false, goal: 0 }), day([]));
    expect(stepSim(s, { actions: [{ type: 'ALERT' }], hover: null, compact: false }, STEP).state.status).toBe('RUNNING');
    expect(nextDay(g.s.run)).toMatchObject({ day: 2, daysSurvived: 1 });
  });

  it('second alert right after the first is ignored', () => {
    const g = new Game([plan(scam(CARD)), plan(legit('Power', CARD, 'MAIL'))]).run(1);
    g.act({ type: 'DOWN', pointerId: 2, at: { x: 1100, y: 100 } }).alert().run(0.1).alert();
    expect(g.outcomes).toEqual(['CAUGHT']);
  });

  it('drop next to a Hand, tap on the CARD', () => {
    const g = new Game([plan(scam(CARD))]).run(1).drag(ITEM_HOME.CARD, { x: 600, y: 700 }).run(0.4);
    expect([g.outcomes, g.s.items.CARD.pos]).toEqual([[], ITEM_HOME.CARD]);
    expect(g.drag(ITEM_HOME.CARD, ITEM_HOME.CARD).s.cardBack).toBe(true);
    expect(hitTest(g.s, BUTTON_CENTER).kind).toBe('ALERT_BUTTON');
  });

  it('Inside Job', () => {
    const open = () => new Game([], 1).run(1.1);
    expect(open().s.target).toEqual({ kind: 'INSIDE_JOB' });
    const a = open().alert();
    expect([a.outcomes, a.s.run.points, a.run(1.3).s.panel]).toEqual([['CAUGHT'], 100, null]);
    const at = { x: PANEL_CLOSE.x + 30, y: PANEL_CLOSE.y + 30 };
    const b = open().act({ type: 'DOWN', pointerId: 1, at });
    expect([b.outcomes, b.s.panel, b.money]).toEqual([['IGNORED'], null, START_MONEY]);
    const c = new Game([], 62).run(DAY_TIME + 0.1);
    expect([c.outcomes, c.money]).toEqual([['IGNORED'], START_MONEY]);
    const d = open().drag(ITEM_HOME.CARD, PANEL_DROP);
    expect([d.outcomes, d.s.panel?.reveal, d.s.items.CARD.status]).toEqual([['GOT_PAST'], 'BURST', 'STOLEN']);
    const leaks = { CARD: true, PASSBOOK: false, IDCARD: false, CONTACTS: false };
    expect(new Game([], 1, { leaks }).run(1.1).s.secret.inside?.want).toEqual({ kind: 'ITEM', item: 'PASSBOOK' });
  });

  it('end of the Day', () => {
    const a = new Game([plan(scam(CARD), 53, 15)]).run(DAY_TIME + 4);
    expect([a.outcomes, a.s.status]).toEqual([['GOT_PAST'], 'RUNNING']);
    a.until(() => a.s.status === 'ENDED');
    expect([a.s.thefts[0].status, a.s.endReason]).toEqual(['FINAL', 'DAY_DONE']);
    const b = new Game([plan(scam(CARD), 50, 19)]);
    b.until(() => b.s.contacts.length > 0).s.contacts[0].decideTime = 30;
    b.run(20.5);
    expect([b.outcomes, b.money]).toEqual([['WITHDREW'], START_MONEY]);
  });

  it('Cleaned Out only after the window closed', () => {
    const start = () => new Game([plan(scam(CARD))], null, { money: 4000 }).run(1).give(ITEM_HOME.CARD).run(5);
    const g = start();
    expect([g.money, g.s.status]).toEqual([0, 'RUNNING']);
    g.until(() => g.s.status === 'ENDED');
    expect([g.s.endReason, g.s.run.daysSurvived]).toEqual(['CLEANED_OUT', 0]);
  });
});

describe('score', () => {
  it('real panels never ask, the fake one has the same header', () => {
    const g = new Game([], 1).run(1.1);
    const real = [buildIntroPanel(g.s.run, []), buildRecapPanel(g.s), buildEndPanel(g.s, 'CLEANED_OUT'), buildEndPanel(g.s, 'DAILY_DONE')];
    expect(real.every((p) => p.dropHint === null && p.buttons.length > 0)).toBe(true);
    const job = g.s.secret.inside;
    if (!job) throw new Error('no Inside Job');
    const fake = buildInsidePanel(g.s, job);
    expect([fake.title, fake.subtitle]).toEqual([real[1].title, real[1].subtitle]);
    expect(fake.dropHint).toBe('Drag your card here');
  });
});
