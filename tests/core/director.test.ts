import { describe, expect, it } from 'vitest';
import { applyLeakToTag, buildDay, buildTag, capacity, slotTime } from '../../src/core/director';
import { createRng } from '../../src/core/rng';
import type { CheckSheetRow, Content, DayConfig, LegitDef, OrgDef, ScamContactType, ScamDef } from '../../src/core/types';

const org = (id: string): OrgDef => ({
  id, name: id, from: id + '.example', fromAlike: id + '-x.example', ref: id + '-4417', mayAsk: ['code'], fromProtected: id === 'BANK',
});
const ORGS = ['BANK', 'A', 'B', 'C', 'D', 'E', 'F', 'G'].map(org);
const types: ScamContactType[] = ['ACCOUNT_FROZEN', 'CUSTOMS_PARCEL', 'PRIZE', 'DIGITAL_ARREST', 'FAMILY_NEW_NUMBER', 'TASK_JOB'];
const common = { sleeve: 'BANK' as const, asks: 'code', lines: ['x {ref}'], ask: 'y', slip: null, want: { kind: 'JAR' as const, amount: 1 } };
const SCAMS = types.map((type, i): ScamDef => ({
  ...common, id: type, truth: 'SCAM', type, claim: { kind: 'ORG', org: ORGS[i].id }, channel: i % 2 ? 'SMS' : 'MAIL',
  tags: { OBVIOUS: { from: { text: 'bad' }, ref: { text: 'bad' } }, LOOKALIKE: { from: i ? 'MATCH' : 'ALIKE', ref: i ? 'ALIKE' : 'MATCH' } },
  leakTexts: [{ leak: 'CARD', lines: ['leaked'] }], jar: null, tell: '', presses: 1, minDay: 1,
}));
const legitTypes: LegitDef['type'][] = ['COURIER_CODE', 'POWER_BILL', 'BANK_SUPPORT', 'TELECOM_SUPPORT', 'RENT', 'GAS_SUPPORT', 'SHOP_SUPPORT', 'MAA_CALL'];
const LEGITS = legitTypes.map((type, i): LegitDef => ({
  ...common, id: type, truth: 'LEGIT', type, org: ORGS[i].id, support: i < 6, proof: '', channel: i % 2 ? 'CALL' : 'MAIL',
}));
const content: Content = {
  orgs: ORGS, scams: SCAMS, legits: LEGITS, headlines: types.map((type, i) => ({ day: Math.max(1, i), type })),
  insideJobs: Object.fromEntries((['FAKE_RESULTS', 'FAKE_RECONNECT', 'FAKE_TIP', 'FAKE_BADGE'] as const)
    .map((variant) => [variant, { variant, title: null, body: [], dropHint: '', item: 'CARD', tell: '' }])) as unknown as Content['insideJobs'],
};
const config = (day: number): DayConfig => ({
  day, intro: [], contactCount: [6, 6, 7, 8][Math.min(day, 5) - 2], legitCount: day < 4 ? 3 : 4, minSupport: 2, twins: 1,
  levels: ['OBVIOUS', 'LOOKALIKE'], authored: null, slots: null, insideJobAt: null,
});
const leaks = { CARD: false, PASSBOOK: false, IDCARD: false, CONTACTS: false };

describe('rng', () => {
  it('is repeatable, forks are independent', () => {
    const a = createRng('s');
    const b = createRng('s');
    b.next();
    expect(a.fork('x').next()).toBe(b.fork('x').next());
    expect(createRng('t').next()).not.toBe(createRng('s').next());
    expect(a.shuffle([1, 2, 3, 4]).sort()).toEqual([1, 2, 3, 4]);
  });
});

describe('director', () => {
  it('same arguments, same plan. Counts, truth and times are right', () => {
    for (let seed = 0; seed < 60; seed++) {
      for (let day = 2; day <= 9; day++) {
        const args = { run: { mode: 'NORMAL' as const, seed: 's' + seed, day, leaks }, config: config(day), content, authored: false };
        const p = buildDay(args);
        expect(p.contacts).toHaveLength(config(day).contactCount);
        for (const device of ['PHONE', 'LAPTOP'] as const) {
          const at = p.contacts.filter((c) => c.device === device).map((c) => c.arriveAt);
          expect(at.length).toBeLessThanOrEqual(capacity(day, device, p.insideJob !== null));
          at.slice(1).forEach((t, i) => expect(t - at[i]).toBeGreaterThan(slotTime(day, device) - 1e-6));
        }
        if (seed === 0) expect(buildDay(args)).toEqual(p);
      }
    }
  });

  it('an Inside Job never opens the Day, and fake results come near closing time', () => {
    let seen = 0;
    for (let seed = 0; seed < 150; seed++) {
      for (let day = 2; day <= 9; day++) {
        const p = buildDay({ run: { mode: 'NORMAL', seed: 's' + seed, day, leaks }, config: config(day), content, authored: false });
        if (!p.insideJob) continue;
        seen++;
        const { at, def } = p.insideJob;
        const late = def.variant === 'FAKE_RESULTS' || def.variant === 'FAKE_BADGE';
        expect(at).toBeGreaterThan(late ? 55 : 12);
        expect(at).toBeLessThanOrEqual(65);
        const before = p.contacts.filter((c) => c.device === 'LAPTOP' && c.arriveAt < at).map((c) => c.arriveAt);
        if (before.length) expect(at - Math.max(...before)).toBeGreaterThan(slotTime(day, 'LAPTOP') - 1e-6);
      }
    }
    expect(seen).toBeGreaterThan(400);
  });

  it('buildTag and applyLeakToTag', () => {
    const [bank, a] = ORGS;
    const row = (o: OrgDef): CheckSheetRow => ({ ...o, greyed: false, mark: 'NONE' });
    expect(buildTag(SCAMS[1], { from: 'MATCH', ref: 'ALIKE' }, a, 'A-4417')).toEqual({ from: a.from, ref: 'A-4471', asks: 'code' });
    const bad = { from: 'bad', ref: 'bad', asks: 'code' };
    expect(applyLeakToTag(bad, row(a), a)).toEqual({ ...bad, ref: a.ref });
    expect(applyLeakToTag({ ...bad, ref: a.ref }, row(a), a)).toEqual({ ...bad, ref: a.ref });
    expect(applyLeakToTag({ from: 'bad', ref: a.ref, asks: 'pin' }, row(a), a).from).toBe(a.from);
    expect(applyLeakToTag({ from: 'bad', ref: bank.ref, asks: 'pin' }, row(bank), bank).from).toBe('bad');
  });
});
