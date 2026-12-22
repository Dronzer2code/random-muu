// file: src/data/lines.ts
import type {
  InsideJobDef, InsideJobVariant, LegitType, LineBook, ScamType,
} from '../core/types';

const PROMISE = 'This game will never ask you for anything on your desk.';

export const LINES: LineBook = {
  promise: PROMISE,
  goals: ['Scooter', 'Sea trip', "Maa's mixer", 'My own room'],
  itemWords: { CARD: 'card', PASSBOOK: 'passbook', IDCARD: 'ID', CONTACTS: 'contacts diary' },
  cardBack: 'Gulmohar Bank will never ask for your PIN or OTP.',
  legitNote: 'I was real.',
  sheetTitle: 'CHECK SHEET',
  sheetColumns: { name: 'NAME', from: 'FROM', ref: 'REF', asks: 'MAY ASK FOR' },
  tagBack: 'TAP TO CHECK',
  jarFallback: { ask: 'Then send it from your savings.', asks: 'money from savings' },
  insideSlip: { title: 'Payment OTP', note: 'Pays money OUT' },
  recapTitle: 'DAY {day} COMPLETE',
  recapSubtitle: "Today's scam: {scam}",
  introTitle: 'DAY {day}',
  cleanedOutTitle: 'CLEANED OUT',
  dailyDoneTitle: 'DAILY DESK DONE',
  recoveryNote: 'In real life recovery is not guaranteed. Speed helps.',
  portrait: 'Turn your phone sideways.',
  paused: 'Paused. Tap to go on.',
  toast: {
    nothingStolen: 'Nothing stolen yet. Good.',
    tooLate: 'Too late this time. In real life, still call 1930.',
    rescued: 'Got it back! In real life recovery is not guaranteed. Speed helps.',
    realPanel: 'No, this one is really us.',
    noTarget: 'Nobody is asking right now.',
    jammed: 'The button is stuck. One moment.',
    refused: 'Not that one. Only what I asked for.',
    realPanelDrop: 'Keep it. We never ask for that.',
  },
  buttons: {
    START_DAY: 'Start the day',
    NEXT_DAY: 'Next day',
    PLAY_AGAIN: 'New desk',
    SHARE: 'Copy result',
    CASE_FILES: 'Case Files',
    TITLE: 'Title',
  },
};

// title null: the real Recap header. dropHint works with every word in LINES.itemWords.
export const INSIDE_JOBS: Readonly<Record<InsideJobVariant, InsideJobDef>> = {
  FAKE_RESULTS: { variant: 'FAKE_RESULTS', title: null, body: ['Well done. One last step.'],
    dropHint: 'Drag your {thing} here to save your score', item: 'CARD',
    tell: `The clock still ran. "${PROMISE}"` },
  FAKE_RECONNECT: { variant: 'FAKE_RECONNECT', title: 'CONNECTION LOST', body: ['Connection lost.'],
    dropHint: 'Drag the code here to continue.', item: null,
    tell: `It was a payment OTP. "${PROMISE}"` },
  FAKE_TIP: { variant: 'FAKE_TIP', title: 'TIP', body: ['A small trick for a faster desk.'],
    dropHint: 'TIP: hold your {thing} up to the screen.', item: 'PASSBOOK',
    tell: `Our tips want nothing. "${PROMISE}"` },
  FAKE_BADGE: { variant: 'FAKE_BADGE', title: 'NEW BEST!', body: ['New best!'],
    dropHint: 'Drag your {thing} here to claim it.', item: 'IDCARD',
    tell: `Badges are free. "${PROMISE}"` },
};

// ---------- Optional extras, not part of the TRD contract. Unused exports are dropped from the build. ----------

/** Shown while DIGITAL_ARREST still has presses left. */
export const ARREST_LINES: readonly [string, string] = [
  'Do not disconnect! That is an order!',
  'I can see your finger! Stay on the line!',
];

/** Short spoken reaction of an exposed Scam. */
export const SCAM_REACTIONS: Readonly<Record<ScamType, { caught: string; gotPast: string }>> = {
  ACCOUNT_FROZEN: { caught: 'The only thing frozen now is me.', gotPast: 'Nothing was ever frozen. That was the trick.' },
  CUSTOMS_PARCEL: { caught: 'Fine. The only thing stuck is my hand.', gotPast: 'There was no parcel. Only a very fast hand.' },
  PRIZE: { caught: 'The scooter was a drawing. I drew it.', gotPast: 'There was never a scooter.' },
  DIGITAL_ARREST: { caught: 'Fine. The uniform is rented.', gotPast: 'There is no digital arrest. There was a costume.' },
  FAMILY_NEW_NUMBER: { caught: 'I am not family. But do eat something.', gotPast: 'Family asks about lunch first.' },
  TASK_JOB: { caught: 'My task was easy too. Until now.', gotPast: 'First they pay a little. Then they take a lot.' },
  FAKE_SUPPORT: { caught: 'This desk only works in one direction.', gotPast: 'The refund went the other way.' },
  RECEIVE_MONEY_QR: { caught: 'I do not even like cupboards.', gotPast: 'You never need a PIN to receive money.' },
  POWER_CUT_NOTICE: { caught: 'You can keep the lights on.', gotPast: 'The power was never the problem.' },
  CALL_FORWARD: { caught: 'I know exactly where I am. In trouble.', gotPast: 'Your calls now ring at their place.' },
  BOSS_SCAM: { caught: 'There is no meeting. Enjoy your day.', gotPast: 'The real Ms. Rao was at lunch.' },
  FAKE_APP: { caught: 'The party is cancelled.', gotPast: 'No party. That app reads your messages now.' },
  INVESTMENT_TIP: { caught: 'The only profit here was mine.', gotPast: 'Guaranteed profit. For them.' },
  LOAN_OFFER: { caught: 'My own loan is declined. Fair enough.', gotPast: 'The OTP sent money out, not in.' },
  SIM_SWAP: { caught: 'I have lost my signal.', gotPast: 'With your ID they can move your number.' },
  INSIDE_JOB: { caught: 'You caught the game itself. Well done.', gotPast: 'We promised we would never ask. So who was asking?' },
};

/** real: after a False Alert. done: after Hand Over. missed: no answer in time. */
export const LEGIT_REACTIONS: Readonly<Record<LegitType, { real: string; done: string; missed: string }>> = {
  COURIER_CODE: { real: 'I was real. Your parcel is sad now.', done: 'Thank you! Have a lovely day.', missed: 'I will leave it with the neighbour.' },
  POWER_BILL: { real: 'I was real. I keep your fan running.', done: 'Paid. The lights stay on.', missed: 'Not paid yet. We will write again.' },
  BANK_SUPPORT: { real: 'I was real. I even wore a tie.', done: 'All good. We never need your PIN, by the way.', missed: 'No problem. Please book a new time.' },
  TELECOM_SUPPORT: { real: 'I was real. So was the hold music.', done: 'Plan changed. Enjoy the extra data.', missed: 'The old plan stays for now.' },
  INTERNET_SUPPORT: { real: 'I was real. So was the technician.', done: 'Booked. The wifi will behave again.', missed: 'No visit today. The wifi stays moody.' },
  SHOP_SUPPORT: { real: 'I was real. It really was a big shirt.', done: 'Pickup booked. Goodbye, giant shirt.', missed: 'No code, no pickup. The shirt stays.' },
  GAS_SUPPORT: { real: 'I was real. My back says so too.', done: 'Delivered. Happy cooking.', missed: 'The cylinder went back to the depot.' },
  HOSPITAL_DESK: { real: 'I was real. Deep breath, please.', done: 'Registered. Please come ten minutes early.', missed: 'Not registered yet. Please call us back.' },
  INSURANCE_SUPPORT: { real: 'I was real. I was about to pay you.', done: 'Thank you. Your claim moves on.', missed: 'The claim waits. So do we.' },
  SALARY_FORM: { real: 'I was real. I also want you paid.', done: 'Done. Thank you for the paper.', missed: 'HR will ask again. HR always does.' },
  JOB_INTERVIEW: { real: 'I was real. We had biscuits ready.', done: 'Gate pass ready. Good luck today!', missed: 'No pass today. We can find a new date.' },
  MAA_CALL: { real: 'I was real. I have your baby photos.', done: 'Got it. Now go and eat.', missed: 'Maa asked the neighbour. You will hear about it.' },
  FRIEND_SPLIT: { real: 'I was real. You still owe me ₹640.', done: 'Got it! You pick the next place.', missed: 'I will remind you. With many emojis.' },
  RENT: { real: 'I was real. I fixed your tap, remember?', done: 'Received. Thank you, as always.', missed: 'I will come up and ask. With tea.' },
};

/** DOM screens. */
export const SCREENS = {
  title: "WHO'S ASKING?",
  tagline: 'Everyone wants something from your desk. Some of them are real.',
  play: 'Play',
  daily: 'Daily Desk',
  cases: 'Case Files',
  best: 'Best: {days} Days',
  dailyStreak: 'Daily Streak: {n}',
  soundOn: 'Sound on',
  soundOff: 'Sound off',
  back: 'Back',
  footer: 'Companies and people here are made up. 1930 is real: the helpline for cyber financial fraud in India. Reports also at cybercrime.gov.in.',
  goalQuestion: 'What are you saving for?',
  casesEmpty: 'No Case Files yet. Somebody will call soon.',
  caseLocked: 'Not met yet',
  caseLabels: { how: 'How it works', tell: 'What gives it away', todo: 'What to do' },
  casesCount: '{n} of 16',
  cleanedOutBody: 'They do this all day. It was not your fault.',
  survived: 'You lasted {days} Days',
  report: 'If it happens for real: call 1930 quickly, or report at cybercrime.gov.in.',
} as const;

/** One mark per Contact: caught or done, rescued, false alert or missed, got past. */
export const SHARE = {
  template: "WHO'S ASKING? {mode}\nLasted {days} Days, {points} points\n{marks}\nWho is asking you? {url}",
  daily: 'Daily Desk {date}',
  copied: 'Copied.',
  marks: { good: '🟩', rescued: '🟦', wrong: '🟨', gotPast: '🟥' },
} as const;
