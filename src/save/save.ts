// file: src/save/save.ts
import type { GoalId, RunResult, SaveData, ScamType } from '../core/types';

export const SAVE_KEY = 'whos-asking.save.v1';

export interface StorageLike { getItem(key: string): string | null; setItem(key: string, value: string): void }
export interface SaveStore {
  readonly data: Readonly<SaveData>;
  update(patch: Partial<SaveData>): void;
}

/** A Record, so the compiler reports a missing type. */
const SCAM_TYPES: Record<ScamType, true> = {
  ACCOUNT_FROZEN: true, CUSTOMS_PARCEL: true, PRIZE: true, DIGITAL_ARREST: true,
  FAMILY_NEW_NUMBER: true, TASK_JOB: true, FAKE_SUPPORT: true, RECEIVE_MONEY_QR: true,
  POWER_CUT_NOTICE: true, CALL_FORWARD: true, BOSS_SCAM: true, FAKE_APP: true,
  INVESTMENT_TIP: true, LOAN_OFFER: true, SIM_SWAP: true, INSIDE_JOB: true,
};

export function defaultSave(): SaveData {
  return {
    version: 1,
    promiseSeen: false,
    goal: 0,
    muted: false,
    volume: { voice: 80, effects: 80 },
    day1Done: false,
    bestDays: 0,
    bestPoints: 0,
    cases: [],
    daily: { lastDate: null, dailyStreak: 0, days: 0, points: 0 },
  };
}

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);
const bool = (v: unknown): boolean => v === true;
const count = (v: unknown): number => (typeof v === 'number' && Number.isSafeInteger(v) && v >= 0 ? v : 0);
const level = (v: unknown): number => (typeof v === 'number' && v >= 0 && v <= 100 ? Math.round(v) : 80);
const goal = (v: unknown): GoalId => (v === 1 || v === 2 || v === 3 ? v : 0);
const isScamType = (v: unknown): v is ScamType => typeof v === 'string' && Object.hasOwn(SCAM_TYPES, v);

export function parseSave(raw: string | null): SaveData {
  let v: unknown = null;
  try {
    v = JSON.parse(raw ?? 'null');
  } catch {
    // Broken JSON: start fresh.
  }
  if (!isObject(v) || v.version !== 1) return defaultSave();
  const daily = isObject(v.daily) ? v.daily : {};
  const lastDate = daily.lastDate;
  const volume = isObject(v.volume) ? v.volume : {};
  return {
    version: 1,
    promiseSeen: bool(v.promiseSeen),
    goal: goal(v.goal),
    muted: bool(v.muted),
    volume: { voice: level(volume.voice), effects: level(volume.effects) },
    day1Done: bool(v.day1Done),
    bestDays: count(v.bestDays),
    bestPoints: count(v.bestPoints),
    cases: Array.isArray(v.cases) ? [...new Set(v.cases.filter(isScamType))] : [],
    daily: {
      lastDate: typeof lastDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(lastDate) ? lastDate : null,
      dailyStreak: count(daily.dailyStreak),
      days: count(daily.days),
      points: count(daily.points),
    },
  };
}

export function openSave(storage?: StorageLike | null): SaveStore {
  let store: StorageLike | null = null;
  let raw: string | null = null;
  try {
    store = storage === undefined ? window.localStorage : storage;
    raw = store?.getItem(SAVE_KEY) ?? null;
  } catch {
    // Storage is blocked: play from memory.
  }
  let data = parseSave(raw);
  return {
    get data() { return data; },
    update(patch) {
      data = { ...data, ...patch };
      try {
        store?.setItem(SAVE_KEY, JSON.stringify(data));
      } catch {
        // Full or blocked: the data stays in memory.
      }
    },
  };
}

export function addCases(d: SaveData, types: readonly ScamType[]): SaveData {
  return { ...d, cases: [...new Set([...d.cases, ...types])] };
}

export function recordBest(d: SaveData, run: RunResult): SaveData {
  if (run.practice) return d;
  const better = run.daysSurvived > d.bestDays
    || (run.daysSurvived === d.bestDays && run.points > d.bestPoints);
  return better ? { ...d, bestDays: run.daysSurvived, bestPoints: run.points } : d;
}

export function recordDaily(d: SaveData, run: RunResult): SaveData {
  if (run.practice || run.mode !== 'DAILY' || d.daily.lastDate === run.seed) return d;
  const inARow = d.daily.lastDate === previousDate(run.seed);
  return {
    ...d,
    daily: {
      lastDate: run.seed,
      dailyStreak: inARow ? d.daily.dailyStreak + 1 : 1,
      days: run.daysSurvived,
      points: run.points,
    },
  };
}

export function dateKey(d: Date): string {
  const pad = (n: number, length = 2) => String(n).padStart(length, '0');
  return `${pad(d.getFullYear(), 4)}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function previousDate(key: string): string {
  const [y = 0, m = 1, d = 1] = key.split('-').map(Number);
  return dateKey(new Date(y, m - 1, d - 1, 12));
}
