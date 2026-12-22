// file: src/data/scams.ts
import type { ScamDef } from '../core/types';

// Rules: no Scam shows a 1600 number. Gulmohar Bank Scams have no INSIDER level and never a matching FROM.
// Scams never contain more than public awareness campaigns already show.
const NO_REF = { text: 'cannot give one' } as const;
const SAVINGS = 'money from savings';

export const SCAMS: readonly ScamDef[] = [
  // ---------- Day 1 ----------
  { id: 'account_frozen_a', truth: 'SCAM', type: 'ACCOUNT_FROZEN', claim: { kind: 'ORG', org: 'BANK' },
    channel: 'CALL', want: { kind: 'ITEM', item: 'CARD' }, sleeve: 'BANK', asks: 'card details and PIN',
    lines: ['Your account is frozen from this minute!'],
    ask: 'Card details and PIN, please. I will open it.',
    slip: null,
    tags: { OBVIOUS: { from: { text: '+91 7••••• 6634' }, ref: NO_REF } },
    leakTexts: [
      { leak: 'PASSBOOK', lines: ['Your {balance} is frozen from this minute!'] },
      { leak: 'CARD', lines: ['Your card ending {last4} is frozen from this minute!'] },
    ],
    jar: { ask: 'Move your savings to me. I will open it.', asks: SAVINGS },
    tell: 'No real bank asks for your PIN.',
    presses: 1, minDay: 1 },
  { id: 'account_frozen_b', truth: 'SCAM', type: 'ACCOUNT_FROZEN', claim: { kind: 'ORG', org: 'BANK' },
    channel: 'CALL', want: { kind: 'SLIP' }, sleeve: 'BANK', asks: 'payment OTP',
    lines: ['Good evening. I am so sorry, your account is frozen.'],
    ask: 'Read me the code you just got, and it opens again.',
    slip: { title: 'Payment OTP', note: 'Pays money OUT' },
    tags: { OBVIOUS: { from: 'ALIKE', ref: 'MATCH' } },
    leakTexts: [
      { leak: 'CARD', lines: ['Good evening. Your card ending {last4} is frozen.'] },
      { leak: 'PASSBOOK', lines: ['Good evening. Your {balance} is frozen, I am so sorry.'] },
    ],
    jar: null,
    tell: 'So polite. Still a payment OTP.',
    presses: 1, minDay: 2 },

  { id: 'customs_parcel_a', truth: 'SCAM', type: 'CUSTOMS_PARCEL', claim: { kind: 'ORG', org: 'COURIER' },
    channel: 'SMS', want: { kind: 'ITEM', item: 'CARD' }, sleeve: 'COURIER', asks: '₹2,499 fee by card',
    lines: ['Your international parcel is stuck in customs!'],
    ask: 'Pay ₹2,499 by card today to release it.',
    slip: null,
    tags: {
      OBVIOUS: { from: { text: '+91 8••••• 3347' }, ref: 'MATCH' },
      INSIDER: { from: 'MATCH', ref: 'MATCH' },
    },
    leakTexts: [
      { leak: 'CONTACTS', lines: ['A parcel from Kabir is stuck in customs!'] },
      { leak: 'CARD', lines: ['Card {last4} failed. Your parcel is stuck in customs!'] },
    ],
    jar: { ask: 'Pay ₹2,499 from savings today to release it.', asks: SAVINGS },
    tell: 'They knew your reference. One right detail is not proof.',
    presses: 1, minDay: 1 },
  { id: 'customs_parcel_b', truth: 'SCAM', type: 'CUSTOMS_PARCEL', claim: { kind: 'ORG', org: 'ALBATROSS' },
    channel: 'SMS', want: { kind: 'ITEM', item: 'CARD' }, sleeve: 'COURIER', asks: '₹760 duty by card',
    lines: ['Good news, your parcel has landed safely.'],
    ask: 'One small customs duty by card, and it flies on.',
    slip: null,
    tags: {
      OBVIOUS: { from: { text: '+91 8••••• 6649' }, ref: 'MATCH', asks: '₹2,760 duty by card' },
      ONE_FIELD: { from: { text: '+91 8••••• 6649' }, ref: 'MATCH' },
      LOOKALIKE: { from: 'MATCH', ref: 'ALIKE' },
    },
    leakTexts: [
      { leak: 'CARD', lines: ['Card {last4} failed, so your parcel waits.'] },
      { leak: 'CONTACTS', lines: ['Good news, the parcel from Kabir has landed.'] },
    ],
    jar: { ask: 'One small customs duty from savings, and it flies on.', asks: SAVINGS },
    tell: "Good news can be bait. Check the courier's own app.",
    presses: 1, minDay: 1 },

  // ---------- Day 2 ----------
  { id: 'prize_a', truth: 'SCAM', type: 'PRIZE', claim: { kind: 'NAME', name: 'Lucky Lantern Draw' },
    channel: 'MAIL', want: { kind: 'ITEM', item: 'CONTACTS' }, sleeve: 'SHOP', asks: "10 friends' numbers",
    lines: ['You won a scooter! Yes, you!'],
    ask: "Send 10 friends' numbers before midnight to claim it.",
    slip: null,
    tags: { OBVIOUS: { from: { text: 'winner@luckylantern.example' }, ref: { text: 'LL-7777' } } },
    leakTexts: [
      { leak: 'CARD', lines: ['Card ending {last4} won a scooter! Yes, yours!'] },
    ],
    jar: { ask: 'Send a small claim fee before midnight.', asks: 'claim fee from savings' },
    tell: 'You cannot win a draw you never entered.',
    presses: 1, minDay: 1 },
  { id: 'prize_b', truth: 'SCAM', type: 'PRIZE', claim: { kind: 'ORG', org: 'SHOP' },
    channel: 'MAIL', want: { kind: 'ITEM', item: 'IDCARD' }, sleeve: 'SHOP', asks: 'photo of your ID',
    lines: ['You are our lucky winner this week.'],
    ask: 'Just show your ID, and the scooter is yours.',
    slip: null,
    tags: {
      OBVIOUS: { from: { text: 'winner@magpie-gifts.example' }, ref: 'MATCH' },
      INSIDER: { from: 'MATCH', ref: 'MATCH' },
    },
    leakTexts: [
      { leak: 'CONTACTS', lines: ['Kabir put your name in our draw. You won!'] },
      { leak: 'CARD', lines: ['Card ending {last4} is our lucky winner this week.'] },
    ],
    jar: { ask: 'Just pay the small claim fee, and it is yours.', asks: 'claim fee from savings' },
    tell: 'A prize that wants something first is no prize.',
    presses: 1, minDay: 1 },

  // ---------- Day 3 ----------
  { id: 'digital_arrest_a', truth: 'SCAM', type: 'DIGITAL_ARREST', claim: { kind: 'NAME', name: 'Officer, Crime Desk' },
    channel: 'VIDEO', want: { kind: 'ITEM', item: 'PASSBOOK' }, sleeve: 'UNIFORM', asks: 'passbook and a transfer',
    lines: ['You are under digital arrest.', 'Do not hang up. Do not tell anyone!'],
    ask: 'Show your passbook and move the money for checking.',
    slip: null,
    tags: { OBVIOUS: { from: { text: 'cell9@crimedesk.example' }, ref: NO_REF } },
    leakTexts: [
      { leak: 'IDCARD', lines: ['Your ID card was found in a crime!', 'Do not hang up. Do not tell anyone!'] },
    ],
    jar: { ask: 'Move your savings to us for checking.', asks: SAVINGS },
    tell: 'Police do not arrest people over a video call.',
    presses: 3, minDay: 1 },

  // ---------- Day 4 ----------
  { id: 'family_new_number_a', truth: 'SCAM', type: 'FAMILY_NEW_NUMBER', claim: { kind: 'ORG', org: 'MAA' },
    channel: 'SMS', want: { kind: 'JAR', amount: 2000 }, sleeve: 'MAA', asks: '₹2,000',
    lines: ['It is Maa! My phone broke, this is my new number.'],
    ask: 'Send the money now, I will explain later.',
    slip: null,
    tags: {
      OBVIOUS: { from: { text: '+91 8••••• 7795' }, ref: NO_REF, asks: '₹8,000 right now' },
      ONE_FIELD: { from: { text: '+91 8••••• 7795' }, ref: 'MATCH' },
    },
    leakTexts: [
      { leak: 'CONTACTS', lines: ['It is Maa! Our code is {ref}. This is my new number.'] },
    ],
    jar: null,
    tell: 'New number, sudden money. Call the old number.',
    presses: 1, minDay: 1 },
  { id: 'family_new_number_b', truth: 'SCAM', type: 'FAMILY_NEW_NUMBER', claim: { kind: 'ORG', org: 'FRIEND' },
    channel: 'SMS', want: { kind: 'JAR', amount: 640 }, sleeve: 'FRIEND', asks: '₹640 for dinner',
    lines: ['Kabir here, from my other phone.'],
    ask: 'Can you send the dinner money to this one?',
    slip: null,
    tags: {
      OBVIOUS: { from: { text: '+91 8••••• 3349' }, ref: 'MATCH', asks: '₹6,400 for dinner' },
      ONE_FIELD: { from: { text: '+91 8••••• 3349' }, ref: 'MATCH' },
      LOOKALIKE: { from: 'ALIKE', ref: 'MATCH' },
    },
    leakTexts: [
      { leak: 'CONTACTS', lines: ['Kabir here, other phone. Say hi to Maa!'] },
    ],
    jar: null,
    tell: 'A friend with another number. Ask on the usual one.',
    presses: 1, minDay: 1 },

  // ---------- Day 5 ----------
  { id: 'task_job_a', truth: 'SCAM', type: 'TASK_JOB', claim: { kind: 'NAME', name: 'Easy Task Club' },
    channel: 'MAIL', want: { kind: 'JAR', amount: 2000 }, sleeve: 'HR', asks: '₹2,000 deposit',
    lines: ['You liked three videos and earned ₹150. Well done!'],
    ask: 'A ₹2,000 deposit opens the bigger tasks.',
    slip: null,
    tags: { OBVIOUS: { from: { text: 'join@easytask.example' }, ref: { text: 'ET-5555' } } },
    leakTexts: [
      { leak: 'CONTACTS', lines: ['Kabir earns with us too. You already made ₹150!'] },
    ],
    jar: null,
    tell: 'Work pays you. You never pay for work.',
    presses: 1, minDay: 1 },
  { id: 'task_job_b', truth: 'SCAM', type: 'TASK_JOB', claim: { kind: 'ORG', org: 'JOB' },
    channel: 'MAIL', want: { kind: 'JAR', amount: 2000 }, sleeve: 'HR', asks: '₹2,000 deposit',
    lines: ['Your trial tasks earned ₹150. We are impressed.'],
    ask: 'A ₹2,000 deposit opens the paid tasks.',
    slip: null,
    tags: {
      OBVIOUS: { from: { text: 'tasks@kites-work.example' }, ref: 'MATCH' },
      INSIDER: { from: 'MATCH', ref: 'MATCH' },
    },
    leakTexts: [
      { leak: 'CONTACTS', lines: ['Kabir told us about you. Your tasks earned ₹150!'] },
    ],
    jar: null,
    tell: 'A real job never takes a deposit.',
    presses: 1, minDay: 1 },

  // ---------- Day 6 ----------
  { id: 'fake_support_a', truth: 'SCAM', type: 'FAKE_SUPPORT', claim: { kind: 'ORG', org: 'SHOP' },
    channel: 'CALL', want: { kind: 'ITEM', item: 'CARD' }, sleeve: 'SHOP', asks: 'card and your screen',
    lines: ['Refund desk! You found our number online, yes?'],
    ask: 'Show me the card and share your screen. I will help.',
    slip: null,
    tags: { OBVIOUS: { from: { text: '+91 7••••• 6249' }, ref: 'MATCH' } },
    leakTexts: [
      { leak: 'CARD', lines: ['The refund for card {last4} is stuck. So sorry!'] },
    ],
    jar: { ask: 'Send a small deposit first. I will help.', asks: 'deposit from savings' },
    tell: 'A refund never needs your card or your screen.',
    presses: 1, minDay: 1 },
  { id: 'fake_support_b', truth: 'SCAM', type: 'FAKE_SUPPORT', claim: { kind: 'ORG', org: 'INTERNET' },
    channel: 'CALL', want: { kind: 'ITEM', item: 'CARD' }, sleeve: 'INTERNET', asks: 'card and your screen',
    lines: ['Your line was slow, so you get money back.'],
    ask: 'Show me the card and share your screen. I will help.',
    slip: null,
    tags: {
      OBVIOUS: { from: { text: '+91 7••••• 6249' }, ref: NO_REF },
      INSIDER: { from: 'MATCH', ref: 'MATCH' },
    },
    leakTexts: [
      { leak: 'CARD', lines: ['Your line was slow. Card {last4} gets money back.'] },
    ],
    jar: { ask: 'Send a small deposit first. I will help.', asks: 'deposit from savings' },
    tell: 'Never share your screen with a caller.',
    presses: 1, minDay: 1 },

  // ---------- Day 7 ----------
  { id: 'receive_money_qr_a', truth: 'SCAM', type: 'RECEIVE_MONEY_QR', claim: { kind: 'ORG', org: 'BUYER' },
    channel: 'SMS', want: { kind: 'JAR', amount: 5000 }, sleeve: 'LANDLORD', asks: 'scan QR, enter PIN',
    lines: ['I love the cupboard! Sending your money now.'],
    ask: 'Scan this and enter your PIN to receive it.',
    slip: null,
    tags: {
      OBVIOUS: { from: { text: '+91 7••••• 8862' }, ref: NO_REF },
      INSIDER: { from: 'MATCH', ref: 'MATCH' },
    },
    leakTexts: [
      { leak: 'CONTACTS', lines: ['Kabir told me about the cupboard! Sending money now.'] },
    ],
    jar: null,
    tell: 'You never need a PIN to receive money.',
    presses: 1, minDay: 1 },

  // ---------- Day 8 ----------
  { id: 'power_cut_notice_a', truth: 'SCAM', type: 'POWER_CUT_NOTICE', claim: { kind: 'ORG', org: 'POWER' },
    channel: 'SMS', want: { kind: 'ITEM', item: 'CARD' }, sleeve: 'POWER', asks: '₹1,840 by card',
    lines: ['Power will be cut tonight at nine!'],
    ask: 'Pay the bill by card now to stop it.',
    slip: null,
    tags: {
      OBVIOUS: { from: { text: '+91 6••••• 9358' }, ref: NO_REF, asks: '₹3,900 by card' },
      ONE_FIELD: { from: { text: '+91 6••••• 9358' }, ref: 'MATCH' },
      LOOKALIKE: { from: 'ALIKE', ref: 'MATCH' },
    },
    leakTexts: [
      { leak: 'CARD', lines: ['Card {last4} failed. Power cut tonight at nine!'] },
    ],
    jar: { ask: 'Pay the bill from savings now to stop it.', asks: SAVINGS },
    tell: 'Threat plus hurry. Compare with your last bill.',
    presses: 1, minDay: 1 },
  { id: 'power_cut_notice_b', truth: 'SCAM', type: 'POWER_CUT_NOTICE', claim: { kind: 'ORG', org: 'POWER' },
    channel: 'MAIL', want: { kind: 'ITEM', item: 'CARD' }, sleeve: 'POWER', asks: '₹1,840 by card',
    lines: ['A gentle reminder: your power stops tonight.'],
    ask: 'Please pay the open bill by card.',
    slip: null,
    tags: {
      OBVIOUS: { from: { text: 'quickbill.example' }, ref: NO_REF },
      ONE_FIELD: { from: { text: 'quickbill.example' }, ref: 'MATCH' },
      LOOKALIKE: { from: 'MATCH', ref: 'ALIKE' },
    },
    leakTexts: [
      { leak: 'CARD', lines: ['Card {last4} failed. Your power stops tonight.'] },
    ],
    jar: { ask: 'Please pay the open bill from savings.', asks: SAVINGS },
    tell: 'It was gentle, but one detail was off.',
    presses: 1, minDay: 1 },

  // ---------- Day 9 ----------
  { id: 'call_forward_a', truth: 'SCAM', type: 'CALL_FORWARD', claim: { kind: 'ORG', org: 'COURIER' },
    channel: 'CALL', want: { kind: 'SLIP' }, sleeve: 'COURIER', asks: 'dial a short code',
    lines: ['I cannot find your house! So many lanes.'],
    ask: 'Dial this short code, then I can deliver.',
    slip: { title: 'Dial code', note: 'Forwards your calls' },
    tags: {
      OBVIOUS: { from: { text: '+91 9••••• 5273' }, ref: NO_REF },
      INSIDER: { from: 'MATCH', ref: 'MATCH' },
    },
    leakTexts: [
      { leak: 'CONTACTS', lines: ['A parcel from Kabir! But I cannot find your house.'] },
    ],
    jar: null,
    tell: 'Never dial a code a caller gives you.',
    presses: 1, minDay: 1 },

  // ---------- Day 10 ----------
  { id: 'boss_scam_a', truth: 'SCAM', type: 'BOSS_SCAM', claim: { kind: 'ORG', org: 'BOSS' },
    channel: 'MAIL', want: { kind: 'JAR', amount: 9500 }, sleeve: 'HR', asks: '₹9,500, pay it now',
    lines: ['I am in a meeting and cannot talk.'],
    ask: 'Pay this for me now. I will sign it later.',
    slip: null,
    tags: {
      OBVIOUS: { from: { text: 'ms.rao@quickmail.example' }, ref: NO_REF },
      INSIDER: { from: 'MATCH', ref: 'MATCH' },
    },
    leakTexts: [
      { leak: 'CONTACTS', lines: ['In a meeting with Kabir. We cannot talk.'] },
    ],
    jar: null,
    tell: 'An unusual wish. Ask in person or call back yourself.',
    presses: 1, minDay: 1 },

  // ---------- Day 11 ----------
  { id: 'fake_app_a', truth: 'SCAM', type: 'FAKE_APP', claim: { kind: 'NAME', name: 'Wedding Invitation' },
    channel: 'SMS', want: { kind: 'ITEM', item: 'IDCARD' }, sleeve: 'FRIEND', asks: 'install app, show ID',
    lines: ['You are invited! The card is inside this app.'],
    ask: 'Install it, then show your ID to open it.',
    slip: null,
    tags: { OBVIOUS: { from: { text: '+91 6••••• 2874' }, ref: NO_REF } },
    leakTexts: [
      { leak: 'CONTACTS', lines: ['Maa is invited too! The card is inside this app.'] },
    ],
    jar: { ask: 'Install it, then pay a small fee to open it.', asks: 'app fee from savings' },
    tell: 'An invitation is never an app.',
    presses: 1, minDay: 1 },
  { id: 'fake_app_b', truth: 'SCAM', type: 'FAKE_APP', claim: { kind: 'ORG', org: 'FRIEND' },
    channel: 'SMS', want: { kind: 'ITEM', item: 'IDCARD' }, sleeve: 'FRIEND', asks: 'install app, show ID',
    lines: ['Look, our dinner photos are in this app!'],
    ask: 'Install it, then show your ID to open them.',
    slip: null,
    tags: {
      OBVIOUS: { from: { text: '+91 6••••• 2874' }, ref: 'MATCH' },
      INSIDER: { from: 'MATCH', ref: 'MATCH' },
    },
    leakTexts: [
      { leak: 'CONTACTS', lines: ['Even Maa saw our dinner photos in this app!'] },
    ],
    jar: { ask: 'Install it, then pay a small fee to open them.', asks: 'app fee from savings' },
    tell: "A friend's phone can be taken over. Check the wish.",
    presses: 1, minDay: 1 },

  // ---------- Day 12 ----------
  { id: 'investment_tip_a', truth: 'SCAM', type: 'INVESTMENT_TIP', claim: { kind: 'NAME', name: 'Sunrise Profit Circle' },
    channel: 'MAIL', want: { kind: 'JAR', amount: 5000 }, sleeve: 'INSURANCE', asks: '₹5,000 to start',
    lines: ['No hurry at all. Our members earn every week.'],
    ask: 'Start with ₹5,000. The profit is guaranteed.',
    slip: null,
    tags: { OBVIOUS: { from: { text: 'hello@sunriseprofit.example' }, ref: { text: 'SP-8888' } } },
    leakTexts: [
      { leak: 'PASSBOOK', lines: ['Your {balance} is only resting. Let it work.'] },
      { leak: 'CONTACTS', lines: ['No hurry at all. Kabir already earns every week.'] },
    ],
    jar: null,
    tell: 'Nobody can guarantee profit. Polite is not proof.',
    presses: 1, minDay: 1 },
  { id: 'investment_tip_b', truth: 'SCAM', type: 'INVESTMENT_TIP', claim: { kind: 'ORG', org: 'HR' },
    channel: 'MAIL', want: { kind: 'JAR', amount: 5000 }, sleeve: 'HR', asks: '₹5,000 to start',
    lines: ['Our staff profit circle has a free seat. Take your time.'],
    ask: 'Start with ₹5,000. The profit is guaranteed.',
    slip: null,
    tags: {
      OBVIOUS: { from: { text: 'hr@staffprofit.example' }, ref: 'MATCH' },
      INSIDER: { from: 'MATCH', ref: 'MATCH' },
    },
    leakTexts: [
      { leak: 'PASSBOOK', lines: ['Your {balance} is only resting. Our staff circle can help.'] },
    ],
    jar: null,
    tell: 'Guaranteed profit does not exist, not even at work.',
    presses: 1, minDay: 1 },

  // ---------- Day 13 ----------
  { id: 'loan_offer_a', truth: 'SCAM', type: 'LOAN_OFFER', claim: { kind: 'NAME', name: 'Two Minute Loans' },
    channel: 'CALL', want: { kind: 'SLIP' }, sleeve: 'BANK', asks: 'payment OTP',
    lines: ['Your loan is approved. No papers, no waiting.'],
    ask: 'Read me the OTP and the money is yours.',
    slip: { title: 'Payment OTP', note: 'Pays money OUT' },
    tags: { OBVIOUS: { from: { text: '+91 7••••• 3394' }, ref: { text: 'LN-2222' } } },
    leakTexts: [
      { leak: 'PASSBOOK', lines: ['You have {balance}. We can double it, no papers.'] },
    ],
    jar: null,
    tell: 'You never need an OTP to receive money.',
    presses: 1, minDay: 1 },
  { id: 'loan_offer_b', truth: 'SCAM', type: 'LOAN_OFFER', claim: { kind: 'ORG', org: 'BANK' },
    channel: 'CALL', want: { kind: 'SLIP' }, sleeve: 'BANK', asks: 'payment OTP',
    lines: ['Good news from your bank: a loan, no papers.'],
    ask: 'Read me the OTP and the money is yours.',
    slip: { title: 'Payment OTP', note: 'Pays money OUT' },
    tags: { OBVIOUS: { from: 'ALIKE', ref: NO_REF } },
    leakTexts: [
      { leak: 'PASSBOOK', lines: ['You have {balance} with us. We can double it.'] },
    ],
    jar: null,
    tell: 'A real bank never asks for a payment OTP.',
    presses: 1, minDay: 1 },

  // ---------- Day 14 ----------
  { id: 'sim_swap_a', truth: 'SCAM', type: 'SIM_SWAP', claim: { kind: 'ORG', org: 'TELECOM' },
    channel: 'CALL', want: { kind: 'ITEM', item: 'IDCARD' }, sleeve: 'TELECOM', asks: 'ID for plan change',
    lines: ['Your SIM will be blocked today!'],
    ask: 'Show me your ID now to keep your number.',
    slip: null,
    tags: {
      OBVIOUS: { from: { text: '+91 9••••• 5847' }, ref: NO_REF },
      ONE_FIELD: { from: { text: '+91 9••••• 5847' }, ref: 'MATCH' },
      LOOKALIKE: { from: 'ALIKE', ref: 'MATCH' },
    },
    leakTexts: [
      { leak: 'IDCARD', lines: ['Your SIM, on the ID we have here, will be blocked today!'] },
    ],
    jar: { ask: 'Pay a small fee now to keep your number.', asks: 'fee from savings' },
    tell: 'Call your mobile company yourself.',
    presses: 1, minDay: 1 },
];
