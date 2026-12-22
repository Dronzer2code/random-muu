/** Texts of the menus. The talks are in src/talk/people.ts. */
export const LINES = {
  promise: 'This game will never ask you for anything on your desk.',
  goals: ['Scooter', 'Sea trip', "Maa's mixer", 'My own room'],
} as const;

export const SCREENS = {
  title: "WHO'S ASKING?",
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
  report: 'If it happens for real: call 1930 quickly, or report at cybercrime.gov.in.',
} as const;
