import { describe, expect, it } from 'vitest';
import {
  ARRIVE_TIME, CARD_LAST4, DAY_TIME, ITEM_ORDER, MAX_LINE_CHARS, SHEET_ROWS_MAX, SHEET_ROWS_MIN,
} from '../../src/core/config';
import { decideTimeFor, deriveTruth, fillText, findMismatches } from '../../src/core/contacts';
import { applyLeakToTag, buildDay, buildTag, slotTime } from '../../src/core/director';
import { createSim, newRun, stepSim, EMPTY_INPUT } from '../../src/core/sim';
import type { CheckSheetRow, DayPlan, ItemId, Leaks, MismatchLevel, OrgDef } from '../../src/core/types';
import { CASES, CASE_ORDER } from '../../src/data/cases';
import { CONTENT, dayConfig } from '../../src/data/days';
import { LINES } from '../../src/data/lines';

const { orgs, scams, legits } = CONTENT;
const asRow = (o: OrgDef): CheckSheetRow => ({ ...o, greyed: false, mark: 'NONE' });
const SHEET = orgs.map(asRow);
const leakSets: Leaks[] = Array.from({ length: 16 }, (_, n) =>
  Object.fromEntries(ITEM_ORDER.map((id, i) => [id, Boolean(n & (1 << i))])) as Leaks);
const levelsOf = (d: (typeof scams)[number]) => Object.keys(d.tags) as MismatchLevel[];

describe('content', () => {
  it('Scams: truth and Mismatch count for every level, Leak and Jar fallback', () => {
    for (const d of scams) {
      const claim = d.claim;
      const org = claim.kind === 'ORG' ? orgs.find((o) => o.id === claim.org) ?? null : null;
      const name = claim.kind === 'ORG' ? org?.name ?? '' : claim.name;
      if (claim.kind === 'ORG') expect(org, d.id).not.toBeNull();
      else expect(orgs.some((o) => o.name === name), d.id).toBe(false);
      expect(d.tags.OBVIOUS ?? d.tags.ONE_FIELD, d.id).toBeDefined();
      for (const level of levelsOf(d)) {
        const spec = d.tags[level];
        if (!spec) continue;
        const id = `${d.id} ${level}`;
        const tag = buildTag(d, spec, org, org?.ref ?? '');
        const wrong = findMismatches(name, tag, SHEET);
        if (level === 'OBVIOUS') expect(wrong.length, id).toBeGreaterThanOrEqual(2);
        else expect(wrong.length, id).toBe(1);
        if (level === 'INSIDER') expect(wrong[0].field, id).toBe('asks');
        const leaked = org ? applyLeakToTag(tag, asRow(org), org) : tag;
        for (const t of [tag, leaked]) {
          for (const asks of [t.asks, (d.jar ?? LINES.jarFallback).asks]) {
            expect(deriveTruth(name, { ...t, asks }, SHEET), `${id} asks ${asks}`).toBe('SCAM');
          }
          expect(t.from, id).not.toContain('1600');
          if (org?.fromProtected) expect(t.from, id).not.toBe(org.from);
        }
        if (org?.fromProtected) expect(level, id).not.toBe('INSIDER');
      }
    }
  });

  it('Legits: always true', () => {
    for (const d of legits) {
      const org = orgs.find((o) => o.id === d.org);
      expect(org?.mayAsk, d.id).toContain(d.asks);
      if (d.channel === 'CALL' || d.channel === 'VIDEO') {
        expect(d.want.kind === 'ITEM' ? d.want.item : '', d.id).not.toMatch(/^(CARD|PASSBOOK)$/);
      }
    }
  });

  it('texts', () => {
    expect(new Set(scams.map((d) => d.type)).size).toBe(15);
    expect(new Set(legits.map((d) => d.type)).size).toBe(14);
    expect([Object.keys(CASES).length, new Set(CASE_ORDER).size]).toEqual([16, 16]);
    expect(new Set([...scams, ...legits].map((d) => d.id)).size).toBe(scams.length + legits.length);
    for (const d of [...scams, ...legits]) {
      const more = d.truth === 'SCAM' ? [...d.leakTexts.flatMap((l) => [...(l.lines ?? []), l.ask ?? '']), d.jar?.ask ?? ''] : [];
      for (const l of [...d.lines, d.ask, ...more]) {
        const text = fillText(l, { balance: '₹50,000', code: '1234', last4: CARD_LAST4, ref: 'XX-1234' });
        expect(text.length, d.id).toBeLessThanOrEqual(MAX_LINE_CHARS);
        expect(text, d.id).not.toMatch(/[{}]/);
      }
      expect(d.slip !== null, d.id).toBe(d.want.kind === 'SLIP');
    }
    const all = JSON.stringify([orgs, scams, legits]);
    for (const m of all.match(/[\w.-]+@[\w.-]+|https?:[^\s"]+/g) ?? []) expect(m).toMatch(/\.example$/);
    expect(LINES.jarFallback.ask.length).toBeLessThanOrEqual(MAX_LINE_CHARS);
  });
});

function check(p: DayPlan, day: number, leaks: Leaks, id: string): void {
  for (const c of p.contacts) {
    expect(deriveTruth(c.name, c.tag, p.sheet), `${id} ${c.def.id}`).toBe(c.def.truth);
    expect(c.arriveAt + ARRIVE_TIME + c.decideTime, id).toBeLessThan(DAY_TIME);
    if (c.def.truth !== 'LEGIT') continue;
    expect(p.sheet.some((r) => r.name === c.name), id).toBe(true);
    if (c.def.want.kind === 'ITEM') expect(leaks[c.def.want.item], id).toBe(false);
  }
  for (const device of ['PHONE', 'LAPTOP'] as const) {
    const busy = p.contacts.filter((c) => c.device === device)
      .map((c) => ({ at: c.arriveAt, end: c.arriveAt + slotTime(day, device) - decideTimeFor(day, device === 'PHONE' ? 'SMS' : 'MAIL') + c.decideTime }));
    if (p.insideJob && device === 'LAPTOP') busy.push({ at: p.insideJob.at, end: p.insideJob.at + decideTimeFor(day, 'SMS') });
    busy.sort((a, b) => a.at - b.at);
    busy.slice(1).forEach((b, i) => expect(b.at, id).toBeGreaterThan(busy[i].end - 1e-6));
  }
  expect(p.sheet.length, id).toBeGreaterThanOrEqual(SHEET_ROWS_MIN);
  expect(p.sheet.length, id).toBeLessThanOrEqual(SHEET_ROWS_MAX);
}

describe('buildDay with the real content', () => {
  it('Days 1 to 20, both modes, all Leaks', () => {
    for (let n = 0; n < 40; n++) {
      for (const mode of ['NORMAL', 'DAILY'] as const) {
        for (let day = 1; day <= (mode === 'DAILY' ? 5 : 20); day++) {
          const config = dayConfig(day);
          // No Leaks for every seed, the 15 others in turn.
          for (const leaks of [leakSets[0], leakSets[1 + ((n * 7 + day) % 15)]]) {
            const id = `${mode} seed ${n} day ${day} ${ITEM_ORDER.filter((i: ItemId) => leaks[i])}`;
            const p = buildDay({ run: { mode, seed: 'seed' + n, day, leaks }, config, content: CONTENT, authored: false });
            check(p, day, leaks, id);
            if (leaks !== leakSets[0]) continue;
            const real = p.contacts.flatMap((c) => (c.def.truth === 'LEGIT' ? [c.def] : []));
            expect(p.contacts.length, id).toBe(config.contactCount);
            expect(real.length, id).toBe(config.legitCount);
            expect(real.filter((d) => d.support).length, id).toBeGreaterThanOrEqual(config.minSupport);
            for (const h of p.headlines) expect(p.contacts.some((c) => c.def.type === h), `${id} ${h}`).toBe(true);
          }
        }
      }
    }
  });

  it('authored Day 1, playable without input', () => {
    const run = newRun({ mode: 'NORMAL', seed: 'a', practice: false, goal: 0 });
    const p = buildDay({ run, config: dayConfig(1), content: CONTENT, authored: true });
    check(p, 1, run.leaks, 'authored');
    expect(p.contacts.map((c) => c.def.type)).toEqual(['COURIER_CODE', 'ACCOUNT_FROZEN', 'POWER_BILL', 'CUSTOMS_PARCEL']);
    expect(p.insideJob).toMatchObject({ at: 58, def: { variant: 'FAKE_RESULTS' } });
    const overlaps = p.contacts.slice(1).filter((c, i) => c.arriveAt < p.contacts[i].arriveAt + ARRIVE_TIME + p.contacts[i].decideTime);
    expect(overlaps.length).toBeLessThanOrEqual(1);
    const play = (alertAll: boolean) => {
      let s = createSim(run, p);
      let shown = 0;
      s = stepSim(s, { ...EMPTY_INPUT, actions: [{ type: 'CONFIRM' }] }, 1 / 60).state;
      for (let i = 0; i < 60 * 100 && s.status !== 'ENDED'; i++) {
        const r = stepSim(s, alertAll ? { ...EMPTY_INPUT, actions: [{ type: 'ALERT' }] } : EMPTY_INPUT, 1 / 60);
        s = r.state;
        shown += r.events.filter((e) => e.type === 'CONTACT_ARRIVED').length;
      }
      return [s.status, shown];
    };
    // Without input ACCOUNT_FROZEN takes the CARD, so POWER_BILL does not come.
    expect(play(false)).toEqual(['ENDED', 3]);
    expect(play(true)).toEqual(['ENDED', 4]);
  });
});
