// Shared by menus, save data and the Case Files. The rules of play live in src/talk.
/** The 15 Headline Scams. */
export type ScamContactType =
  | 'ACCOUNT_FROZEN' | 'CUSTOMS_PARCEL' | 'PRIZE' | 'DIGITAL_ARREST'
  | 'FAMILY_NEW_NUMBER' | 'TASK_JOB' | 'FAKE_SUPPORT' | 'RECEIVE_MONEY_QR'
  | 'POWER_CUT_NOTICE' | 'CALL_FORWARD' | 'BOSS_SCAM' | 'FAKE_APP'
  | 'INVESTMENT_TIP' | 'LOAN_OFFER' | 'SIM_SWAP';
/** All 16 Case Files. */
export type ScamType = ScamContactType | 'INSIDE_JOB';
/** Index of LINES.goals. */
export type GoalId = 0 | 1 | 2 | 3;

export interface CaseFile { type: ScamType; title: string; how: string; tell: string; todo: string }

/** What a finished Day or game reports to the save data. */
export interface RunResult {
  mode: 'NORMAL' | 'DAILY';
  /** DAILY: the date YYYY-MM-DD. */
  seed: string;
  /** Started by a URL param. Does not count. */
  practice: boolean;
  daysSurvived: number;
  points: number;
}

/** 0 to 100. */
export interface Volume { voice: number; effects: number }

export interface SaveData {
  version: 1;
  promiseSeen: boolean;
  goal: GoalId;
  muted: boolean;
  volume: Volume;
  /** true after Day 1 was completed once. */
  day1Done: boolean;
  bestDays: number;
  bestPoints: number;
  cases: ScamType[];
  daily: {
    /** Last date (YYYY-MM-DD) with a finished Daily Desk. */
    lastDate: string | null;
    /** Dates in a row. */
    dailyStreak: number;
    days: number;
    points: number;
  };
}
