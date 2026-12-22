// file: src/data/days.ts
import { CONTACTS_PER_DAY, DAY1_INSIDE_JOB_AT, INSIDER_FROM_DAY, LOOKALIKE_FROM_DAY, MIN_SUPPORT_PER_DAY } from '../core/config';
import type { Content, DayConfig, MismatchLevel, ScamContactType } from '../core/types';
import { LEGITS, ORGS } from './legit';
import { INSIDE_JOBS } from './lines';
import { SCAMS } from './scams';

export const HEADLINES: readonly { day: number; type: ScamContactType }[] = [
  { day: 1, type: 'ACCOUNT_FROZEN' },
  { day: 1, type: 'CUSTOMS_PARCEL' },
  { day: 2, type: 'PRIZE' },
  { day: 3, type: 'DIGITAL_ARREST' },
  { day: 4, type: 'FAMILY_NEW_NUMBER' },
  { day: 5, type: 'TASK_JOB' },
  { day: 6, type: 'FAKE_SUPPORT' },
  { day: 7, type: 'RECEIVE_MONEY_QR' },
  { day: 8, type: 'POWER_CUT_NOTICE' },
  { day: 9, type: 'CALL_FORWARD' },
  { day: 10, type: 'BOSS_SCAM' },
  { day: 11, type: 'FAKE_APP' },
  { day: 12, type: 'INVESTMENT_TIP' },
  { day: 13, type: 'LOAN_OFFER' },
  { day: 14, type: 'SIM_SWAP' },
];

/** Index = day - 1. Generic on purpose: the Daily Desk shows them with other Headline Scams. */
const INTROS: readonly (readonly string[])[] = [
  ['Check the tag against your sheet.', 'All three match? Drag it into the Hand.', 'Something is wrong? Hit SCAMMER ALERT.'],
  ['A normal day. A few people need something.', 'One right detail is not proof.'],
  ['Read slowly today.', 'Some details are only nearly right.'],
  ['The right number can still have the wrong wish.', 'Look at what they ask for.'],
  ['Busy day. Everybody at once.', 'The tag first, then the talking.'],
  ['Helpful voices are nice.', 'Matching tags are nicer.'],
  ['Money is coming in, they say.', 'Check the tag.'],
  ['Some of them are in a hurry.', 'You are not.'],
  ['Many hands today.', 'One sheet is enough.'],
  ['Important people have tags too.'],
  ['You are popular today.', 'Popular with whom?'],
  ['Everyone is so polite today.', 'Politeness is not on the sheet.'],
  ['Good offers today.', 'The sheet did not order any.'],
  ['You know the voices by now.', 'They know yours too.'],
];
const INTRO_LATE: readonly string[] = ['Everyone you met is back.', 'Chai first. Then the tags.'];

const LEGIT_COUNT: readonly number[] = [2, 3, 3, 4, 4];
const TWINS: readonly number[] = [1, 1, 1, 2, 2];
const byDay = <T>(list: readonly T[], day: number): T => list[Math.min(day, list.length) - 1] as T;

function levelsFor(day: number): readonly MismatchLevel[] {
  const levels: MismatchLevel[] = ['OBVIOUS', 'ONE_FIELD'];
  if (day >= LOOKALIKE_FROM_DAY) levels.push('LOOKALIKE');
  if (day >= INSIDER_FROM_DAY) levels.push('INSIDER');
  return levels;
}

/** Any day >= 1. */
export function dayConfig(day: number): DayConfig {
  const first = day === 1;
  return {
    day,
    intro: INTROS[day - 1] ?? INTRO_LATE,
    contactCount: byDay(CONTACTS_PER_DAY, day),
    legitCount: byDay(LEGIT_COUNT, day),
    minSupport: MIN_SUPPORT_PER_DAY,
    twins: byDay(TWINS, day),
    levels: levelsFor(day),
    // ACCOUNT_FROZEN has 12 s instead of 14 s, so POWER_BILL can come earlier and the pair of
    // Hands at 35 s stays solvable for a first-time player. Proof: docs/GAME_DESIGN.md.
    authored: first ? {
      rows: [
        { at: 1.0, defId: 'courier_code_a', level: null, decideTime: null },
        { at: 17.3, defId: 'account_frozen_a', level: 'OBVIOUS', decideTime: 12 },
        { at: 30.0, defId: 'power_bill_a', level: null, decideTime: null },
        { at: 35.0, defId: 'customs_parcel_a', level: 'OBVIOUS', decideTime: null },
      ],
      sheet: ['COURIER', 'BANK', 'POWER'],
    } : null,
    slots: first ? [
      { at: 1.0, device: 'PHONE' },
      { at: 17.3, device: 'PHONE' },
      { at: 32.0, device: 'LAPTOP' },
      { at: 35.0, device: 'PHONE' },
    ] : null,
    insideJobAt: first ? DAY1_INSIDE_JOB_AT : null,
  };
}

export const CONTENT: Content = {
  orgs: ORGS,
  scams: SCAMS,
  legits: LEGITS,
  insideJobs: INSIDE_JOBS,
  headlines: HEADLINES,
};
