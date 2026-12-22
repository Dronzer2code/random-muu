import { describe, expect, it } from 'vitest';
import type { RunResult } from '../src/core/types';
import {
  addCases, dateKey, defaultSave, openSave, parseSave, previousDate, recordBest, recordDaily, SAVE_KEY,
} from '../src/save/save';
import type { StorageLike } from '../src/save/save';

const makeRun = (patch: Partial<RunResult> = {}): RunResult => ({
  mode: 'NORMAL', seed: 'abc', practice: false, daysSurvived: 2, points: 500,
  ...patch,
});
const daily = (seed: string, patch: Partial<RunResult> = {}) => makeRun({ mode: 'DAILY', seed, ...patch });

describe('parseSave', () => {
  it.each([null, '', '{oops', 'null', '[]', '7', '{"version":2,"bestDays":9}'])('gives defaults for %j', (raw) => {
    expect(parseSave(raw)).toEqual(defaultSave());
  });

  it('keeps good fields and replaces bad ones', () => {
    const raw = JSON.stringify({
      version: 1, promiseSeen: true, goal: 7, muted: 'yes', bestDays: 4, bestPoints: -1,
      cases: ['PRIZE', 'PRIZE', 'toString', 3], daily: { lastDate: 'soon', dailyStreak: 2 },
    });
    expect(parseSave(raw)).toEqual({
      ...defaultSave(), promiseSeen: true, bestDays: 4, cases: ['PRIZE'],
      daily: { lastDate: null, dailyStreak: 2, days: 0, points: 0 },
    });
  });
});

it('keeps a good volume and repairs a bad one', () => {
  const raw = (volume: unknown) => JSON.stringify({ version: 1, volume });
  expect(parseSave(raw({ voice: 0, effects: 35 })).volume).toEqual({ voice: 0, effects: 35 });
  expect(parseSave(raw({ voice: 900, effects: 'loud' })).volume).toEqual({ voice: 80, effects: 80 });
});

describe('openSave', () => {
  it('writes and reads back', () => {
    const map = new Map<string, string>();
    const storage: StorageLike = { getItem: (k) => map.get(k) ?? null, setItem: (k, v) => { map.set(k, v); } };
    openSave(storage).update({ goal: 2, day1Done: true });
    expect(map.has(SAVE_KEY)).toBe(true);
    expect(openSave(storage).data).toEqual({ ...defaultSave(), goal: 2, day1Done: true });
  });

  it('keeps data in memory when storage throws or is missing', () => {
    const broken: StorageLike = {
      getItem: () => { throw new Error('blocked'); },
      setItem: () => { throw new Error('full'); },
    };
    for (const store of [openSave(broken), openSave(null), openSave()]) {
      expect(store.data).toEqual(defaultSave());
      store.update({ muted: true });
      expect(store.data.muted).toBe(true);
    }
  });
});

describe('records', () => {
  it('adds each Case File once', () => {
    const d = addCases(addCases(defaultSave(), ['PRIZE']), ['PRIZE', 'INSIDE_JOB']);
    expect(d.cases).toEqual(['PRIZE', 'INSIDE_JOB']);
  });

  it('ranks Days before points and ignores practice Runs', () => {
    const d = recordBest(defaultSave(), makeRun());
    expect([d.bestDays, d.bestPoints]).toEqual([2, 500]);
    expect(recordBest(d, makeRun({ daysSurvived: 1, points: 9000 }))).toBe(d);
    expect(recordBest(d, makeRun({ daysSurvived: 9, practice: true }))).toBe(d);
    expect(recordBest(d, makeRun({ points: 600 })).bestPoints).toBe(600);
    expect(recordBest(d, makeRun({ daysSurvived: 3, points: 100 })).bestDays).toBe(3);
  });

  it('counts the Daily Streak: next date, same date, gap', () => {
    const first = recordDaily(defaultSave(), daily('2026-12-31'));
    expect(first.daily).toEqual({ lastDate: '2026-12-31', dailyStreak: 1, days: 2, points: 500 });
    const next = recordDaily(first, daily('2027-01-01'));
    expect(next.daily.dailyStreak).toBe(2);
    expect(recordDaily(next, daily('2027-01-01', { points: 9999 }))).toBe(next);
    expect(recordDaily(next, daily('2027-01-03')).daily.dailyStreak).toBe(1);
    expect(recordDaily(next, makeRun())).toBe(next);
  });

  it('handles month, year and leap day borders', () => {
    expect(dateKey(new Date(2026, 0, 5))).toBe('2026-01-05');
    expect(previousDate('2027-01-01')).toBe('2026-12-31');
    expect(previousDate('2028-03-01')).toBe('2028-02-29');
  });
});
