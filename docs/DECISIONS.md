# DECISIONS.md

> **Changed on Dec 22 2026, 14:20 IST.** This document describes the first version (hands reaching out, 70-second timer), kept in the git history up to commit 2862d84. The published game is turn-based: one caller at a time, questions, papers, no clock. See `README.md` and `src/talk/`. The safety rules in `DECISIONS.md` still apply.

## PURPOSE

Canonical source of truth for the game **WHO'S ASKING?**
Every name, number and rule here is final unless the user changes it. If another document in `docs/` conflicts with this file, THIS FILE WINS and the other document MUST be corrected.

## CONTEXT

- Event: LARPATHON (https://larpathon1.devpost.com/), Dec 22, 2026, 11:45 to 18:00 IST.
- Official brief: "Pick a real problem you face right now in your daily life. Build a playable game that shows what the problem feels like and how you actually face, handle, or solve it."
- Required submission: browser-playable link, public GitHub repo created after 11:45 IST Dec 22 2026, 90-second demo video, two sentences on Devpost.
- User's requirements: 2D web game, unique, impactful, players come back to play again.

### User's concept (MUST be kept)
- A game that makes people aware of online scams and fraud.
- The player sits at a desk with a computer and a phone, plus a credit card, bank passbook and other things a scammer can take.
- People contact the player by message on the phone, email on the laptop, or phone call.
- The player must detect who is real and who is fake.
- Details to check: on EVERY Contact the user compares the caller's details with the real details on the Desk. If the details do not match, it is a scammer. Keep this simple.
- Each Day has its own unique scam. There are many scam types.
- There are several kinds of genuine customer support too, not only scammers.
- A SCAMMER ALERT button on the desk locks in the answer "this is a scammer".
- Detecting correctly is a win. Letting a scammer get past, or alerting on legit support, gives a penalty.

## THE IDEA

**Real problem:** Scam calls, messages and mails arrive in the middle of a normal busy day, dressed as people you are actually waiting to hear from.

**One-line pitch:** Your desk, your phone, your laptop, one big red button, and hands reaching out of the screens. Some are real. Some want everything. One of them is the game itself.

**Five pillars (all required):**

1. **Check the details, then lock in.** Every Contact has an ID Tag (FROM, REF, ASKS). The Check Sheet on the Desk has the real details. All three match: it is real, hand it over. Anything does not match: press SCAMMER ALERT. Both mistakes hurt, so neither "trust everyone" nor "alert everything" works.
2. **The Hand.** Every Contact, real or fake, is a Hand in a costume sleeve that reaches out of the PHONE or LAPTOP toward the Item it wants. The reach is the countdown. A scam becomes a physical thing in the player's space instead of a quiz question.
3. **What they take is what they use.** A stolen Item gives scammers information, and later scams become more convincing. Lose the contacts diary, and the next message is from "Maa".
4. **1930.** After a scammer gets past, the player has a few seconds to type 1-9-3-0, India's real cybercrime helpline number, and pull the Item back. Players leave with the number in their fingers.
5. **The Inside Job.** The first screen promises: "This game will never ask you for anything on your desk." Later the game's own interface does exactly that, for example a "DAY 1 COMPLETE" panel saying "Drag your card here to save your score". If the player obeys, a Hand bursts out of the game's own window. The SCAMMER ALERT button works on it too. Banks give the same warning, and it is ignored the same way.

**Why players return:** a Run lasts until the desk is cleaned out ("how many Days can you last?"), Leaks make each Run different, a new Headline Scam every Day, 16 Case Files to collect, a shared Daily Desk with a Daily Streak, and the suspicion of which part of the interface is lying this time.

**Pitch joke for this event:** at LARPATHON, the scammers are the ones role-playing.

## NOVELTY CHECK (web search, Dec 22 2026)

- Scam-awareness games already exist, for example "Spot the Scam" (https://niedal76.itch.io/spot-the-scam), "Scram! You Scam" (https://saru67.itch.io/scram-you-scam) and "Scam Buster" (https://itch.io/t/6523188/scam-buster). From their descriptions they are mainly message-detection, conversation or revenge games. They were not played.
- CONSEQUENCE: MUST NOT claim "the first scam awareness game". The claims are: hands out of the screen, stolen information used against you, 1930 as a physical action, and the game itself scamming the player. MUST NOT look or feel like a multiple-choice quiz.

## FACTS ALLOWED IN DOCS, GAME AND PITCH

- 1930 is India's national helpline for cyber financial fraud. Reports are also taken at cybercrime.gov.in.
- Fast reporting helps: over ₹7,000 crore reported saved in more than 23 lakh complaints (All India Radio News, Dec 17 2025, https://www.newsonair.gov.in/over-rs-7000-crore-saved-through-citizen-financial-).
- About ₹22,495 crore reported lost in 24,02,579 complaints in 2025. Source: a Home Ministry reply in the Rajya Sabha on Feb 11 2026, seen only through secondary reports. The user SHOULD check a primary source before using it in the video; otherwise leave it out.
- Advice shown in the game: never share your card PIN, CVV or a payment OTP, a real bank does not ask for them; check a parcel with the courier's own app or number, never through the link in the message; you do not enter a PIN to receive money; police do not arrest people over a video call; never dial a code a caller gives you; use the number on your card, not the one in the message.
- Indian banks and other financial firms are moving their service calls to numbers that start with 1600, so that people can recognise them (TRAI rule, reported by Business Standard, Nov 19 2025, https://www.business-standard.com/industry/news/trai-sets-deadlines-bfsi-adopt-1600-series-official-calls-125111900858_1.html). In the game the bank's number starts with 1600 and no Scam ever shows a 1600 number.
- The game MUST also teach that one matching detail is not proof: scammers may know your reference or copy a name.
- MUST NOT state that calling 1930 guarantees recovery. The game shows: "In real life recovery is not guaranteed. Speed helps."

## SAFETY RULES (MUST)

- No text input anywhere. The only typed input is the digits 1930. No real name, number, email, card or code is requested, stored or sent.
- The Inside Job only takes fictional desk Items. No permission prompts, no fake browser or operating system dialogs, no real login or payment screens.
- All organizations and people are fictional (Gulmohar Bank, Tortoise Courier, City Power Board). No real logos, bank names, police badges or agency names. 1930 and cybercrime.gov.in are the only real references.
- Email addresses and links use reserved domains only (`.example`) and are never clickable. Phone numbers are always partly masked so nobody can dial them, for example `1600-••-2140` or `+91 9••••• 4471`. Phone codes that forward calls are never shown.
- The game MUST NOT dial anything or send network requests. Scam scripts stay short and are always explained afterwards.
- No accent jokes or stereotypes about who scammers are. The costume is the joke. The victim is never mocked.

## GLOSSARY (use these exact names)

| Name | Meaning |
|---|---|
| Desk | The play field |
| Device | PHONE or LAPTOP |
| Item | Stealable object: CARD, PASSBOOK, IDCARD, CONTACTS |
| Jar | Savings jar. Its fill level is the player's money |
| Slip | Temporary paper with a code, printed by the PHONE |
| Contact | One incoming request. Channel: SMS, CALL (PHONE), MAIL, VIDEO (LAPTOP) |
| Hand | The visible body of a Contact |
| Sleeve | The Hand's costume |
| Legit / Scam | The hidden truth about a Contact |
| Check Sheet | Paper on the Desk, always visible, with the real details for this Day: one row per organization or person |
| Row | One line of the Check Sheet: NAME, FROM, REF, MAY ASK FOR |
| ID Tag | The Contact's claimed details: FROM (number or email), REF (reference code), ASKS (what it wants) |
| Match / Mismatch | An ID Tag field that is equal / not equal to the Row |
| Errand | The genuine business behind a Row (parcel, bill, booked call) |
| Headline Scam | The new Scam type that belongs to this Day |
| Twin | A Legit Contact and a Scam about the same topic on the same Day |
| Tell | The Mismatch that gives a Scam away |
| Inspect | Tap the ID Tag to turn it over and read its three fields |
| Target | The Contact the button is locked on to |
| SCAMMER ALERT | The big red desk button. Locks in "Scam" for the Target |
| Hand Over | Drag the requested thing into the Hand. Locks in "Legit" |
| Win | A correct answer |
| Streak | Wins in a row |
| Daily Streak | Calendar dates in a row with a finished Daily Desk Run |
| False Alert | SCAMMER ALERT pressed on a Legit Contact |
| Got Past | A Scam received something, or its Hand reached the Item |
| Golden Window | Seconds after Got Past in which 1930 reverses it |
| Leak | Permanent flag for the Run: what the scammers now know |
| Inside Job | A Scam that uses the game's own interface |
| Promise | The first-screen line that the Inside Job breaks |
| Day | One 70-second round |
| Run | Consecutive Days until the player is Cleaned Out |
| Daily Desk | One seeded Run per calendar date, same for everyone |
| Recap | End-of-Day panel: who was really asking, and the Tell |
| Case File | Collected scam type: how it works, the Tell, what to do. Unlocked in the Recap after meeting that type, whatever the answer was |

## RULES AND NUMBERS

All numbers live in `src/core/config.ts` under these names, so playtesting can change them in one place.

### Contacts
- One Contact per Device at a time, so at most 2 at once. Day 1 overlaps at most once.
- A Contact shows a sender label, a Sleeve, and 2 to 3 short lines (max 90 characters each). Every Contact, Legit or Scam, asks for exactly one thing: an Item, a Slip or a Jar amount.
- The Hand reaches toward the wanted thing at constant speed and arrives after `DECIDE_TIME = 14 s` (MAIL and VIDEO: +3 s). From Day 2 on it gets 1 s shorter per Day, minimum 8 s.
- Hands, Sleeves, sounds, timing and animation MUST be identical for Legit and Scam until the answer is locked in. Only words and facts differ.
- When the Hand arrives without an answer: a Scam takes the thing (Got Past); a Legit Contact gives up, and its Errand is missed.

### Checking the details (core mechanic)
- The Check Sheet shows 3 to 5 Rows per Day. Example Row: `Tortoise Courier | 1800-••-5512 | TC-4417 | delivery code only`.
- Every Contact arrives with a claimed name, its message lines and a face-down ID Tag. Inspect turns the ID Tag over after `INSPECT_TIME = 0.6 s` and shows FROM, REF and ASKS.
- **Truth rule, no exceptions:** a Contact is Legit if its name is on the Check Sheet AND all three fields Match the Row. It is a Scam if the name is not on the Check Sheet OR at least one field is a Mismatch. The player can always know the answer. No guessing. The Inside Job has no ID Tag and no Row: the Promise is its check.
- Tapping a field on the ID Tag highlights that column on the Check Sheet. The game never says whether it matches.
- Mismatch levels: `OBVIOUS` (two or three fields wrong, or "I cannot give you a reference"), `ONE_FIELD` (one field clearly wrong), `LOOKALIKE` (one field nearly right: `TC-4417` / `TC-4471`, `gulmoharbank.example` / `gulmohar-bank.example`), `INSIDER` (FROM and REF Match, but ASKS is something the Row does not allow). Day 1 uses OBVIOUS and ONE_FIELD. LOOKALIKE starts on Day 3, INSIDER on Day 4. Scams that claim to be Gulmohar Bank are never INSIDER, and their FROM never Matches, not even with a Leak (no Scam shows a 1600 number).
- Lookalike differences MUST be readable at normal size: no differences such as l/1 or O/0.
- Hovering or tapping the CARD shows its back: "Gulmohar Bank will never ask for your PIN or OTP."
- In real life a genuine company never asks for your card details, PIN or payment OTP on a call. So no Legit CALL or VIDEO asks for the CARD, the PASSBOOK or a payment OTP. That shortcut is true in reality and players may use it.

### Locking in the answer
- **SCAMMER ALERT:** click the desk button or press Space. It applies to the Target. With one active Contact, that is the Target; with two, tapping a Device or its Hand changes the Target, and the Target has a visible lock-on ring. Default Target: the Contact that arrived first.
- **Hand Over:** drag the Item, Slip or Jar coins into the Hand. A Legit Hand accepts only what it asked for and pushes anything else back. A Scam Hand accepts anything.
- An answer is final.
- A Legit Hand looks at an Item and gives it back to its home position within 1.2 s. Jar amounts given to a Legit Contact are not deducted (they are budgeted).
- If an Item is stolen, a planned Legit Contact that needs it does not arrive; its Row is greyed out, with no penalty. If the Item is stolen while that Legit Hand is already reaching, the Hand withdraws in the same way.

| | Contact is a Scam | Contact is Legit |
|---|---|---|
| SCAMMER ALERT | WIN: siren, the Device snaps shut on the fingers, the costume falls off and shows a striped sleeve | PENALTY (False Alert): the Hand holds up a "I was real" note, the button jams |
| Hand Over | PENALTY (Got Past) | WIN: Errand done |
| No answer in time | PENALTY (Got Past) | PENALTY (Errand missed) |

### Rewards and penalties
- `START_MONEY = 50000` in the Jar.
- Win: `WIN_POINTS = 100` plus `STREAK_BONUS = 25` per Win in a row before it, bonus capped at 100. A Legit Win also pays `ERRAND_REWARD = 1000`.
- False Alert: `FALSE_ALERT_COST = 5000`, streak to 0, button jammed for `JAM_TIME = 4.0 s`.
- Errand missed: `ERRAND_MISS_COST = 2000`, streak to 0.
- Got Past: streak to 0, `GOT_PAST_FEE = 5000` at once (never refunded, not even by 1930), the thing is stolen, and the Golden Window opens. Final losses if not reversed: `LOSS_SLIP = 10000`, `LOSS_CARD = 8000`, `LOSS_PASSBOOK = 5000`, `LOSS_JAR = 10000`. IDCARD and CONTACTS cost no money but still create Leaks.
- Main score: Days survived. Second: points.

### 1930
- `GOLDEN_WINDOW = 8.0 s` after Got Past. Type 1, 9, 3, 0 on the keyboard or tap the PHONE keypad. In time: everything from all open windows comes back and there is no Leak. A rescue gives no points, does not restore the streak and does not refund `GOT_PAST_FEE`, so detecting is always better than rescuing. Afterwards the loss is final.
- A Day does not end while a window is open. With no window open, the operator says "Nothing stolen yet. Good."

### Leaks
- CARD → scams quote the last digits of the card. PASSBOOK → bank Scams quote the exact balance. IDCARD → `DIGITAL_ARREST` can appear earlier and uses the ID. CONTACTS → Scams arrive as "Maa" or a friend.
- In data: each Scam has base text and optional Leak text. With the Leak active, the scammer knows more: one Mismatch field (REF first, then FROM) becomes a Match. At least one Mismatch MUST remain: a Scam with only one Mismatch keeps it, and the Leak changes only its text.
- If the wanted Item is already gone, the Scam wants the Jar.
- `?leak=card|passbook|idcard|contacts` starts a Run with that Leak active and that Item gone (for the video and testing).

### End of Run
- Cleaned Out: Jar at 0, or all 4 Items stolen. Checked only when no Golden Window is open, so a last-second 1930 can save the Run.

### Days
- At `DAY_TIME` active Contacts and an open Inside Job withdraw with no Win and no penalty. The last normal Contact MUST arrive early enough to be fully decided before `DAY_TIME`.
- The hand-authored Day 1 is used only in the player's first Run (until it was completed once). Later Runs and the Daily Desk generate Day 1 from the seed with the same size and one Inside Job at 50% chance.
- `DAY_TIME = 70 s`. Day 1 is hand-authored around the user's own two examples (U1), in this order: (1) Legit `COURIER_CODE`, teaches Hand Over; (2) Scam `ACCOUNT_FROZEN`, teaches SCAMMER ALERT; (3) Legit `POWER_BILL` on the LAPTOP, which also wants the CARD, so "wants the card" is not proof of a Scam; (4) Scam `CUSTOMS_PARCEL`, the Twin of (1); (5) the Inside Job. (1), (2) and (4) use the PHONE one after another, (3) overlaps once.
- Day 1 Inside Job at 58 s, `FAKE_RESULTS`: a panel identical to the real Recap header, "DAY 1 COMPLETE", "Drag your card here to save your score". Tells: the clock is still running, and the Promise. If the card is given, the Golden Window opens with the Day about to end.
- **Every Day has its own Headline Scam**, in the order of the Headline Scam table, never repeated as a headline. The Headline Scam appears once or twice on its Day. The other Scams of that Day come from types already met, so the player's knowledge builds up. The Recap title names it: "Today's scam: ...".
- Contacts per Day: Day 1 has 5 including the Inside Job, Day 2 and 3 have 6, Day 4 has 7, Day 5 and later 8. About half are Legit, and at least 2 of the Legit ones are customer support.
- Day 3: the `DIGITAL_ARREST` "officer" forbids disconnecting, and the button needs 3 presses. After the last Headline Scam, Days mix everything.
- Daily Desk: its 5 Headline Scams are picked by the seed.
- After Day 1 each Day has a 50% chance of one Inside Job. Variants: `FAKE_RESULTS`, `FAKE_RECONNECT` ("Connection lost. Drag the code here to continue."), `FAKE_TIP` ("TIP: hold your passbook up to the screen."), `FAKE_BADGE` ("New best! Drag your ID here to claim it.").
- An Inside Job becomes the Target when it opens; tapping a Device moves the Target back. Ignoring it is safe and gives no points. If the Item it wants is gone, it asks for the next one in the order CARD, PASSBOOK, IDCARD, CONTACTS.
- SCAMMER ALERT on an Inside Job is a Win. Closing it with the small X is safe but gives no points. SCAMMER ALERT on the real Recap has no penalty: "No, this one is really us."
- The real interface MUST keep the Promise: it never asks for a desk Item.
- Daily Desk: seed = local date `YYYY-MM-DD`. It is 5 Days long. Finishing Day 5 or being Cleaned Out both count as finished for the Daily Streak. A normal Run is endless.
- `?day=N` opens any Day directly for judges and video. `?day=1` always opens the hand-authored Day 1.

### Headline Scams (15, plus the Inside Job = 16 Case Files)

| Day | Id | Channel, wants | What happens | Basis |
|---|---|---|---|---|
| 1 | `ACCOUNT_FROZEN` | CALL, CARD (B, from Day 2: payment OTP Slip) | "Your account is frozen, tell us your card details and PIN" | User's own example |
| 1 | `CUSTOMS_PARCEL` | SMS, CARD | "Your international parcel is stuck in customs, pay to release it" | User's own example |
| 2 | `PRIZE` | MAIL, CONTACTS (B: IDCARD) | You won; send 10 friends' numbers to claim | RBI booklet: lottery fraud |
| 3 | `DIGITAL_ARREST` | VIDEO, PASSBOOK | An "officer" says you are under arrest on video and must transfer money for checking | Widely reported, I4C figures |
| 4 | `FAMILY_NEW_NUMBER` | SMS, Jar | "Maa, new number, urgent money". Can appear earlier after the CONTACTS Leak | Impersonation, RBI booklet |
| 5 | `TASK_JOB` | MAIL, Jar | Easy part-time tasks, a small payout, then a deposit | Police and I4C warnings |
| 6 | `FAKE_SUPPORT` | CALL, CARD | A "refund desk" whose number came from a search result wants to share your screen | RBI booklet: search results, screen sharing |
| 7 | `RECEIVE_MONEY_QR` | SMS, Jar | A "buyer" says scan and enter your PIN to receive money | RBI booklet: QR code, online sales |
| 8 | `POWER_CUT_NOTICE` | SMS (B: MAIL), CARD | "Power will be cut tonight" | Commonly reported; no official source fetched |
| 9 | `CALL_FORWARD` | CALL, Slip | A "courier" asks you to dial a code to confirm delivery, which forwards your calls | I4C warning |
| 10 | `BOSS_SCAM` | MAIL, Jar | "I am in a meeting, pay this now." | I4C advisory, June 2026 |
| 11 | `FAKE_APP` | SMS, IDCARD | An invitation or notice that is really an app from outside the store | RBI booklet: unverified apps |
| 12 | `INVESTMENT_TIP` | MAIL, Jar | A guaranteed-profit group, very polite and patient | Home Ministry figures via news |
| 13 | `LOAN_OFFER` | CALL, Slip | An instant loan that needs your payment OTP | RBI booklet: OTP fraud, loans |
| 14 | `SIM_SWAP` | CALL, IDCARD | "Your SIM will be blocked today, confirm your ID" | RBI booklet: SIM swap |
| any | `INSIDE_JOB` | the game itself | See pillar 5 | - |

Sources: RBI BE(A)WARE booklet, read through a repost (https://taxguru.in/rbi/rbi-beaware-aware-beware-booklet-frauds.html); I4C call forwarding (https://the420.in/i4c-warning-ussd-call-forwarding-scam-bank-otp-india/); I4C Boss Scam (https://www.pib.gov.in/PressReleasePage.aspx?PRID=2295889, title and search summary only); task scams (https://www.freepressjournal.in/amp/mumbai/cyber-police-warn-citizens-against-task-based-earning-scams-promising-easy-money). Case Files MUST NOT name an authority as the source unless it is listed here.

### Legit types (14)

| Id | Channel, wants | Business behind it |
|---|---|---|
| `COURIER_CODE` (support) | CALL, delivery Slip | Tortoise Courier is at the door |
| `POWER_BILL` (support) | MAIL (B: SMS), CARD | City Power Board, monthly bill, exact amount |
| `BANK_SUPPORT` (support) | VIDEO, IDCARD | Gulmohar Bank, the video ID check the player booked |
| `TELECOM_SUPPORT` (support) | CALL, IDCARD | Plan change the player asked for |
| `INTERNET_SUPPORT` (support) | CALL, Jar | Technician visit fee |
| `SHOP_SUPPORT` (support) | MAIL, return Slip | Return pickup code |
| `GAS_SUPPORT` (support) | SMS, delivery Slip | Gas cylinder delivery code |
| `HOSPITAL_DESK` (support) | CALL, IDCARD | Appointment registration |
| `INSURANCE_SUPPORT` (support) | MAIL, PASSBOOK | Account copy for a claim the player filed |
| `SALARY_FORM` | MAIL, PASSBOOK (B: CONTACTS, emergency contact) | HR at the player's office |
| `JOB_INTERVIEW` | MAIL, IDCARD | Interview the player applied for |
| `MAA_CALL` | CALL, Jar (B: CONTACTS, the plumber's number) | Maa, from her usual number |
| `FRIEND_SPLIT` | SMS, Jar | Dinner bill |
| `RENT` | SMS, Jar | Monthly rent |

Every Legit Contact has a Row. A Day may also have a Row whose real owner never contacts the player that Day, so "it is on the sheet" is never enough. Company names not listed under SAFETY RULES are invented in GAME_DESIGN.md and must be fictional.

### Controls
Mouse or touch: tap the ID Tag to Inspect, tap a field to highlight its column, tap a Device to Target, drag to Hand Over, tap the red button, tap the keypad. Keys: Space = SCAMMER ALERT, Tab = switch Target, 1930, X = close a panel, M = mute.

## LAYOUT

Logical canvas 1280x720, scaled to fit, landscape. In portrait the game pauses and shows "Turn your phone sideways."

| Element | Position |
|---|---|
| Top strip: clock, Day, points, streak | x 0-1280, y 0-56 |
| Check Sheet | x 16-336, y 66-396 |
| LAPTOP message / LAPTOP ID Tag (inside the screen) | x 370-640 / x 650-910, y 90-340 |
| PHONE ID Tag (paper on the Desk) | x 700-990, y 396-506 |
| LAPTOP screen | x 360-920, y 70-350 |
| LAPTOP keyboard base | x 340-940, y 350-390 |
| PHONE | x 1010-1200, y 230-570 |
| SCAMMER ALERT button | center (1105,645), radius 55 |
| Desk surface | y 390-720, plus the sides of the LAPTOP |

Home positions (center): Jar (90,540), PASSBOOK (240,610), CARD (410,610), IDCARD (590,610), CONTACTS (770,620). Slips are printed at (940,570). ART_AUDIO.md may move elements by up to 40 px to avoid overlap. Text on the Check Sheet and ID Tags MUST be at least 15 px at 1280x720. If the canvas is shown less than 500 px high, tapping an open ID Tag SHOULD show the tag and the Row with the same name enlarged side by side, without a verdict. LAPTOP Hands come down out of the lower screen edge; PHONE Hands come out to the left.

All in-play interface, the Recap and the Inside Job panels are drawn ON THE CANVAS by the same code, so the fake looks identical and Items can be dragged onto it. DOM is used only for TITLE, PROMISE and CASE_FILES.

## LOOK AND SOUND

- User requirement: the interface is CLEAN and feels like a cozy office. Few elements, generous spacing, soft warm lamplight, rounded paper cards, one small plant and a cup of chai with slow steam, a window with evening light. Calm until a Hand appears. No clutter, no decoration that competes with the Check Sheet, the ID Tag or the button.
- User requirement: the game is LIGHT. Budget: JavaScript + CSS under 150 KB gzipped, fonts only in the weights used (latin subset, woff2) and under 120 KB in total, no images or audio files, static background drawn once to an offscreen canvas, 60 fps on an average laptop, playable within 2 s on a normal connection.
- An Indian office desk: green rexine top, teak edge, mustard wall. Flat cut-paper shapes with thick ink outlines. The Hands are the stars: big, expressive, slightly too long. The red button is the second star: it begs to be pressed.
- Desk `#1F5C4D`, teak `#8A4B2A`, wall `#E9B44C`, ink `#1B1B1E`, paper `#FFF8E7`, trust blue `#2B59C3`, alarm red `#E4322B`. Alarm red is only for the button and exposed scammers. Red-and-white stripes are only for an exposed scammer's sleeve.
- Fonts: Baloo 2 (interface), Kalam (handwritten notes), bundled through `@fontsource`.
- All art is drawn in code and all sound is synthesized with Web Audio. No image or audio files, no third-party art.

## TECHNOLOGY

- TypeScript (strict), Vite, Canvas 2D, Vitest for the rules. No game engine, no backend, no analytics, no AI API. `@fontsource` font packages are the only runtime dependencies.
- `src/core/` and `src/data/` MUST be pure TypeScript with no DOM access.
- Hosting: GitHub Pages from the existing remote `origin`. Vite `base: './'` because the site is served from a sub-path. Fallback: Netlify Drop with `dist/`, or a zip on itch.io.

### Files

| Path | Responsibility |
|---|---|
| `src/core/types.ts` | All shared types and the GameEvent union |
| `src/core/config.ts` | All tunable numbers |
| `src/core/rng.ts` | Seeded random |
| `src/core/contacts.ts` | Contact life: arrival, lines, reach, Inspect, Target, SCAMMER ALERT, Hand Over |
| `src/core/theft.ts` | Got Past, Golden Window, 1930, Leaks, losses |
| `src/core/director.ts` | Builds a Day from day config, seed and Leaks |
| `src/core/sim.ts` | Pure step function: state + input + dt → state + GameEvents |
| `src/core/score.ts` | Points, streak, Recap data |
| `src/data/scams.ts`, `legit.ts`, `days.ts`, `cases.ts`, `lines.ts` | Content |
| `src/render/renderer.ts`, `desk.ts`, `devices.ts`, `hands.ts`, `panels.ts` | Canvas drawing. `panels.ts` draws both the real Recap and the Inside Job |
| `src/ui/screens.ts`, `ui.css` | DOM screens |
| `src/input/input.ts` | Pointer, touch, keyboard, drag state |
| `src/audio/audio.ts` | Synthesized sound |
| `src/save/save.ts` | localStorage |
| `src/share/share.ts` | Share text |
| `src/main.ts` | Bootstrap, loop, state machine |

### App states
`TITLE`, `PROMISE`, `DAY_INTRO`, `PLAYING`, `RECAP`, `CLEANED_OUT`, `CASE_FILES`.
First-time path: TITLE → PROMISE (shows the Promise and "What are you saving for?" with 4 preset buttons that label the Jar) → DAY_INTRO → PLAYING → RECAP → next DAY_INTRO.

## CHECKPOINTS (IST, Dec 22 2026)

| Time | State |
|---|---|
| 14:45 | Day 1 playable end to end, including the Inside Job and 1930, AND deployed to a public URL |
| 14:45-16:00 | User playtests, numbers tuned, later Days, Leaks, Case Files, Daily Desk |
| 16:15 | FEATURE FREEZE. Bug fixes only |
| 16:15-17:10 | Record and edit the video |
| 17:20 | Devpost submitted |
| 18:00 | Hard deadline |

First thing to test at 14:45, with someone who has not seen the game: is it clear within 10 seconds how to alert and how to hand over, and do they give the card to the fake results panel? If not, tune before adding anything.

## USER INPUTS (answered by the user, Dec 22 2026)

| Id | Item | Answer |
|---|---|---|
| U1 | The user's real scam examples | RESOLVED. Two kinds of scam contact, in the user's words: "your bank account is freezed by bank, u have to give your card details and pin" and "your international parcel stuck in customs, u have to pay x amount to free it". No sender, date, amount, loss or victim was given: agents MUST NOT add any. Video and Devpost say that the user and their family get contacts like these |
| U2 | Judging criteria | PARTLY RESOLVED, as described by the user: "it has to be real life problem that you solve or aware through a web based game". Weights, prizes, team rules and AI-tool rules are UNKNOWN |
| U3 | Repo behind `origin` | RESOLVED: the user confirmed it is public and was created after 11:45 IST Dec 22 2026 |

## DOCUMENT MAP

`PRD.md` what and why. `MVP.md` minimum build and cut order. `TRD.md` technical implementation and contracts. `PROCESS_FLOW.md` player and system flows. `GAME_DESIGN.md` content, Days, text. `ART_AUDIO.md` look and sound. `BUILD_PLAN.md` work packages and timeline. `DEMO_VIDEO.md` 90-second script. `SUBMISSION.md` Devpost text and final checks. All are in `docs/`. Writing rules: `AGENT.md` in the project root.
