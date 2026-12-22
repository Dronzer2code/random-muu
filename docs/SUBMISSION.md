# SUBMISSION.md

## PURPOSE

Texts and final checks for submitting **WHO'S ASKING?** to LARPATHON on Devpost (https://larpathon1.devpost.com/). Target 17:20 IST, hard deadline 18:00 IST, Dec 22 2026. The user submits; agents prepare and check.

## DEPENDENCIES

`DECISIONS.md` (facts, safety rules, USER INPUTS), `DEMO_VIDEO.md` (video), `BUILD_PLAN.md` (roles and times).

## KNOWN INPUTS

| Input | Value |
|---|---|
| Real problem (U1) | The user and their family get contacts like "your bank account is frozen, give your card details and PIN" and "your international parcel is stuck in customs, pay to release it". MUST NOT add a sender, date, amount, loss or victim, and MUST NOT say that anyone lost money |
| Criterion (U2) | As described by the user: a real-life problem that you solve or raise awareness of through a web-based game. Weights, prizes, team rules and AI-tool rules are UNKNOWN |
| Repository (U3) | https://github.com/Dronzer2code/random-muu, confirmed by the user as public and created after 11:45 IST Dec 22 2026 |

How the game meets the known criterion: the two real contacts are the first two Scams of Day 1; the player practises the check that stops them, comparing the caller's details with the real ones on every Contact; genuine customer support is in the game too, so "refuse everyone" is not the lesson; the Recap explains each Tell and what to do; 1930 is typed, not only read; it runs in the browser.

## PLACEHOLDERS

Every `[[...]]` MUST be replaced or its sentence removed before publishing. Agents MUST NOT invent playtest results or team details.

| Placeholder | Source |
|---|---|
| `[[GAME URL]]` | Public URL from Wave 0 |
| `[[VIDEO URL]]` | YouTube link |
| `[[FILL ...]]` | Real events from today, supplied by the user |

## THE TWO DEVPOST SENTENCES

Each version is exactly two sentences: the first states the real problem, the second how the game solves it. The question mark in the title is part of the name.

The second sentence MUST mention checking the details against the real ones, because that is the core of the game.

**Main version:**

> My family and I get contacts like "your bank account is frozen, give your card details and PIN" and "your international parcel is stuck in customs, pay to release it", and they arrive in the middle of a normal busy day, dressed as people we could really be waiting to hear from. In WHO'S ASKING? every caller is a hand in a costume reaching out of your phone or laptop, and you practise the habit that stops scams: check the caller's number, reference and request against the real details on your desk, hand over what genuine support needs when everything matches, hit SCAMMER ALERT when it does not, and type 1930 fast when one gets past you.

**Alternative A** (short):

> "Your bank account is frozen, give your card details and PIN" and "your international parcel is stuck in customs, pay to release it" are contacts that my family and I really get. WHO'S ASKING? turns them into a desk game where you check every caller's details against the real ones before you hand anything over, trusting everyone and suspecting everyone both cost you, and even the game itself will try to scam you.

**Alternative B** (starts with the feeling):

> The hard part about the "frozen account" and "parcel stuck in customs" contacts my family and I get is that they look like the real calls and messages we are waiting for on a busy day. WHO'S ASKING? lets you feel that pressure and practise the answer: compare the caller's details with the real ones, lock in real or scam before the hand reaches your card, and type 1930 within seconds when you get it wrong.

Rules: do not write "the first scam awareness game", do not promise that 1930 returns money, do not add statistics without the source from `DECISIONS.md`.

## OPTIONAL LONGER DEVPOST SECTIONS

Use only what is true at submission time. Remove features that were cut.

**Tagline:** Your desk, your phone, your laptop, one big red button, and hands reaching out of the screens.

**Inspiration**
My family and I get contacts like "your bank account is frozen, give your card details and PIN" and "your international parcel is stuck in customs, pay to release it". They arrive in the middle of a normal busy day, when you may really be waiting for a courier, a bill or a call. So Day 1 of the game contains exactly these two, next to a real courier and a real power bill.

**What it does**
You sit at a desk with a phone, a laptop, your card, passbook, ID card, contacts diary and savings jar. Everyone who contacts you is a hand in a costume that reaches out of the screen for one of these things. Some are genuine customer support, a friend or family, some are scammers, and they look the same until you check. Every one of them carries an ID tag with a number, a reference and a request. Your check sheet has the real details. If everything matches, you hand over what was asked. If anything does not match, you press SCAMMER ALERT. Both mistakes cost you. Every day brings a new scam, and later scammers know more: one matching detail is not proof. If a scammer gets past, you have a few seconds to type 1930, India's helpline for cyber financial fraud, to pull the stolen thing back, but a fee is lost either way. If you are too late, the scammers use what they took: lose your contacts diary, and the next message is from "Maa". And the first screen makes a promise that the game itself will later try to break.

**How we built it**
TypeScript, Vite and Canvas 2D, without a game engine. All art is drawn in code and all sound is synthesized in the browser. There is no backend, no analytics and no AI in the game. The rules are pure functions with automated tests. One test checks the content: every genuine caller matches the check sheet completely, and every scammer has at least one detail that does not match, so the player never has to guess. AI coding agents wrote most of the code and drafted texts from my concept and rules; I decided, playtested and tuned.

**Challenges**
[[FILL: one or two real problems from today, for example a playtest finding and what was changed]]

**Accomplishments**
The scam results screen and the real results screen are drawn by the same code, so the only way to tell them apart is to think about who is asking. [[FILL: a real playtest observation, only if it happened]]

**What we learned**
[[FILL: one true sentence from playtesting]]

**What's next**
More scams and more kinds of genuine support, Indian languages, and a version for older family members with more time per decision.

**Built with:** typescript, vite, canvas, web-audio-api, vitest, github-pages

The user confirms "How we built it" and "What's next" before publishing; both are drafts written by an agent. "I" and "we": use the form that matches the real team. Team rules are UNKNOWN (U2).

## README.MD TEXT FOR THE REPOSITORY

Wave 0 creates `README.md` from this block. The LEAD replaces the placeholders before the final push.

````markdown
# WHO'S ASKING?

Your desk, your phone, your laptop, one big red button, and hands reaching out of the screens.
Some are real. Some want everything.

**Play in the browser:** [[GAME URL]]
**Demo video:** [[VIDEO URL]]

Made on Dec 22, 2026 for LARPATHON ("Turn your real problem into a playable game").

## The real problem

Scam calls, messages and mails arrive in the middle of a normal busy day, dressed as people you are actually waiting to hear from.

The first Day of the game contains two contacts that my family and I really get: "your bank account is frozen, give your card details and PIN" and "your international parcel is stuck in customs, pay to release it".

## How to play

Everyone who contacts you is a hand in a costume, reaching for something on your desk.

1. **Turn over the ID tag:** tap it to see FROM (number or email), REF (reference) and ASKS (what they want).
2. **Compare it with your check sheet.** It has the real details. Tap a field to light up its column.
3. **Lock in your answer** before the hand arrives:
   - Name on the sheet and all three match: it is real. Drag what was asked into the hand.
   - Anything does not match, or the name is not on the sheet: press **SCAMMER ALERT**.
4. **A scammer got past you?** Type **1930** before the time runs out.

One matching detail is not proof: scammers may know your reference or copy a name. Alerting on a real caller costs money too. Every day brings a new scam. How many days can you last?

| Action | Mouse or touch | Key |
|---|---|---|
| SCAMMER ALERT | Red button | Space |
| Turn over the ID tag, light up a column | Tap the tag, tap a field | |
| Switch target | Tap the phone, laptop or hand | Tab |
| Helpline | Phone keypad | 1 9 3 0 |
| Close a panel | Small X | X |
| Mute | | M |

On a phone, play in landscape.

## What the game does with your data

Nothing. There is no text field, no account, no tracking and no server that receives anything. The only thing you type is 1930. Everything on the desk is fictional. Progress is stored only in your own browser.

## In real life

- Never share your card PIN, CVV or a payment OTP. A real bank does not ask for them.
- Check a parcel with the courier's own app or number, never through the link in the message.
- You do not enter a PIN to receive money.
- Never dial a code that a caller gives you.
- Police do not arrest people over a video call.
- Use the number on your card, not the one in the message.
- In India, report cyber financial fraud quickly: call **1930** or go to https://cybercrime.gov.in. Recovery is not guaranteed. Speed helps.

All companies, people and messages in the game are fictional. The game does not dial anything.

## Run it locally

```bash
npm install
npm run dev
npm test
npm run build
```

`?day=2` opens a Day directly. `?leak=contacts` starts with the contacts diary already stolen.

## How it was made

TypeScript, Vite and Canvas 2D, no game engine. Art is drawn in code, sound is synthesized with Web Audio. Fonts: Baloo 2 and Kalam through Fontsource.

The concept, decisions and playtesting are by the author. AI coding agents wrote most of the code and drafted texts. The planning documents are in `docs/`.
````

The user confirms the last paragraph before publishing and corrects it if it is not accurate. A license for the repository is UNRESOLVED: the user chooses one or leaves it out.

## FINAL CHECKLIST

Known criterion (U2, as described by the user): a real-life problem that you solve or raise awareness of through a web-based game. Weights and all other criteria are **UNKNOWN**. This list covers the published requirements and our own quality rules.

| # | Check | How | Owner | Latest |
|---|---|---|---|---|
| 1 | U3: repository is public | Confirmed by the user. Final look: open https://github.com/Dronzer2code/random-muu in an incognito window. "404" means private | User | 17:00 |
| 2 | U3: repository was created after 11:45 IST Dec 22 2026 | Confirmed by the user. Evidence if judges ask: `created_at` at https://api.github.com/repos/Dronzer2code/random-muu is in UTC and later than `2026-12-22T06:15:00Z` | User | Done |
| 3 | Rest of U2: weights, prizes, team rules, AI-tool rules, video rules read | Devpost page, signed in | User | 15:00 |
| 4 | Devpost draft created, required fields known | Devpost | User | 15:00 |
| 5 | Opening shot filmed; the U1 wording in video, Devpost and README is identical and nothing is added | `DEMO_VIDEO.md`, versions A to C | User | Filmed by 14:45, at the latest 16:15 |
| 6 | Game link works in an incognito window | Public URL, no sign-in | LEAD | 16:15 |
| 7 | Day 1 completes from TITLE to RECAP on the public URL | Play it once well and once badly, in new incognito windows, because a second Run gets a generated Day 1 (`?day=1` always opens the hand-authored one) | LEAD | 16:15 |
| 8 | No console errors | Browser developer tools during both plays | LEAD | 16:15 |
| 9 | No network requests after loading | Network panel during one Day | LEAD | 16:15 |
| 10 | Works on a phone, landscape, touch, with mobile data | Real phone: turn over the ID Tag, drag, red button, keypad, sound | User | 16:15, again after any later deploy |
| 11 | `?day=1` and `?day=2` open for judges | Public URL | LEAD | 16:15 |
| 12 | Content validation passes: every Legit Contact matches its Row, every Scam has a Mismatch, no Scam shows a 1600 number | `npx vitest run data` | LEAD | 16:15 |
| 13 | Every built Day shows its own Headline Scam; the number of Case Files equals what can be collected | `?day=N` for each built Day | LEAD | 16:15 |
| 14 | Check Sheet and ID Tag can be read on a real phone in landscape | Real phone | User | 16:15 |
| 15 | No text field; the real interface never asks for a desk Item | Click through all screens | LEAD | 16:15 |
| 16 | Safety texts correct: "In real life recovery is not guaranteed. Speed helps.", 1930, cybercrime.gov.in | Read in the game | LEAD | 16:15 |
| 17 | Repository contains source, README and docs, but no secrets, `node_modules`, `dist`, real scam screenshots or video files | `git ls-files` and a search for keys and phone numbers | LEAD | 17:00 |
| 18 | README has no open `[[...]]` | `grep -n "\[\[" README.md` finds nothing | LEAD | 17:10, video link by 17:20 |
| 19 | Video at most 90 seconds (target 88) | Length of the exported file and on YouTube | User | 17:00 |
| 20 | Video shows the real problem first, then the check of the details, and everything private is covered | Watch it to the end | User | 17:00 |
| 21 | Video link plays while signed out | Incognito window and phone | User | 17:10 |
| 22 | Devpost text has exactly two sentences, mentions checking the details against the real ones, no `[[...]]`, no cut features | Read aloud | User | 17:15 |
| 23 | Devpost links: game, repository, video | Click each one from the Devpost page | User | 17:20 |
| 24 | Devpost status is submitted, not draft, and entered in LARPATHON | Open the public project page in an incognito window | User | 17:20 |
| 25 | Public URL still works after submission | Incognito window | LEAD | 17:30 |

If an item fails after 17:20, correct the submission before 18:00 if Devpost allows it. No deploy after 17:45.

## LIKELY QUESTIONS AND HONEST ANSWERS

The user answers in their own words. An answer that is not true on the day MUST be changed.

**Is this really your problem?**
Yes. My family and I get contacts like "your bank account is frozen, give your card details and PIN" and "your international parcel is stuck in customs, pay to release it". Both are in Day 1 of the game. (Nothing more is claimed: no loss, no victim.)

**Aren't there already scam awareness games?**
Yes. We searched the web and found several, for example "Spot the Scam", "Scram! You Scam" and "Scam Buster". We did not play them; from their descriptions they are mainly message-detection, conversation or revenge games. What we do differently: the scam is a hand that reaches into your space while you compare its details with the real ones, stolen information is used against you later, 1930 is something your fingers do, and the game itself tries to scam you.

**Could this teach scammers?**
We kept that in mind. The scam texts are short, go only as far as you need to recognise the trick, and are always explained afterwards with the Tell and what to do. There are no real brands, no working links, only masked phone numbers, and codes that forward calls are never shown. What the player practises is the defence.

**Does the Inside Job collect anything?**
No. It only takes a drawn, fictional card inside the game. There is no text field, no account and no server, and the game sends no network requests while you play. You can check that in the network panel or in the public code. Progress is stored only in your browser. The site is hosted by a normal web host, which sees page visits like any host does.

**Then isn't the Promise a lie?**
The real interface keeps it. The one that breaks it is a scammer dressed as our interface, and it has fair signs, like a clock that is still running. Banks give the same warning and scammers dress up as them in the same way.

**Does 1930 always get the money back?**
No. In the game a fast 1930 brings the stolen thing back, because we want the number to stick. But a fee stays lost and the rescue gives no points, so checking first is always better. The game also says: "In real life recovery is not guaranteed. Speed helps." All India Radio News reported on Dec 17 2025 that over ₹7,000 crore was reported saved in more than 23 lakh complaints, so reporting fast is worth it.

**Does the game call 1930?**
No. It never dials anything.

**Why punish the player for a False Alert?**
Because "suspect everyone" does not work in daily life. You do need the courier, the bank's booked video check, the gas delivery and the family call. That is why the game has many kinds of genuine support. The skill is telling them apart.

**How can a player know the answer? Is it guessing?**
Never guessing. A caller is genuine only if the name is on the check sheet and the number, the reference and the request all match. A scammer always has at least one detail that does not match. An automated test checks this for all callers in the game.

**In real life nobody has a check sheet.**
True, that is the simplification. In real life the check sheet is what you already have: the number on the back of your card, the courier's own app, your bill, the number you saved. The habit is the same: compare before you hand anything over. The game also shows that one matching detail is not proof.

**Isn't it just a quiz?**
There are no answer choices. You decide under time pressure with things on a desk, mistakes change the later game, and part of the interface may be lying.

**Does it make people safer?**
We have not measured that. What we can report is what we saw in playtests today: [[FILL: only real observations, or say "we have not tested enough to claim anything"]].

**Did you use AI?**
Yes. AI coding agents wrote most of the code and helped with documents and texts. The concept, the decisions and the playtesting are mine. The game itself contains no AI and calls no AI service. If the event has rules about AI tools (U2), follow them and disclose accordingly.

**What did you leave out?**
[[FILL: features cut according to MVP.md]]

**Why these scams?**
The two on Day 1 are the ones my family and I get. Most of the others follow public warnings, mainly the RBI's BE(A)WARE booklet, which we read through a repost, and warnings from I4C and the police as reported in the news. A few are commonly reported, but we did not find an official source today, for example the power-cut notice. The list is not a statistic about which scams are most frequent. The people and companies are invented, and the game makes no jokes about who scammers are.

**How many scams are in the game?**
[[FILL: number of Headline Scams really built, plus the Inside Job]]. The plan is 15 plus the Inside Job; say only what is in the public version.

## CONSTRAINTS

- MUST NOT claim: first of its kind, guaranteed recovery, measured impact, playtest results that did not happen, judging criteria nobody has read.
- MUST NOT publish names, phone numbers or account details from real messages. MUST NOT add details to the two U1 examples.
- Statistics only from FACTS ALLOWED in `DECISIONS.md`, with the word "reported".

## UNRESOLVED

The rest of U2 (weights, prizes, team rules, AI-tool rules, video rules), the license, and whether Devpost allows edits after submitting. The user checks these on the Devpost page by 15:00.
