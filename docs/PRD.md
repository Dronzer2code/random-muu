# PRD.md

> **Changed on Dec 22 2026, 14:20 IST.** This document describes the first version (hands reaching out, 70-second timer), kept in the git history up to commit 2862d84. The published game is turn-based: one caller at a time, questions, papers, no clock. See `README.md` and `src/talk/`. The safety rules in `DECISIONS.md` still apply.

## PURPOSE

Defines what the game **WHO'S ASKING?** must do, why, and for whom. For agents that build, test or review the game.

- `docs/DECISIONS.md` is canonical. Read it first. Every capitalised term (Desk, Contact, Hand, Leak...) is defined in its GLOSSARY, and every constant (`DECIDE_TIME`, `GOLDEN_WINDOW`...) has its value there. If this file conflicts with it, DECISIONS.md wins.
- `docs/MVP.md` says which requirement is due at which checkpoint and what is cut first. `docs/TRD.md` says how to build it. `docs/GAME_DESIGN.md` holds the texts.

## CONTEXT

- Event: LARPATHON, Dec 22 2026. The brief asks for a playable game about a real problem from the maker's daily life, showing what it feels like and how the maker handles it.
- The user's concept has top priority over every other idea here: a player at a desk with a computer and a phone, plus a credit card, bank passbook and other things a scammer can take. People make contact by phone message, email or call. On every Contact the player compares the caller's details with the real details on the Desk; if they do not match, it is a scammer. The player then locks in "scammer" with a SCAMMER ALERT button. Correct detection wins. Letting a scammer past, or alerting on legit support, is penalised. Each Day has its own unique scam, and there are several kinds of genuine support. The check MUST stay simple.
- The user also requires: 2D, web, unique, impactful, and worth playing again.

## OBJECTIVE

In one sitting the player should feel how a scam gets past a busy person, then practise the three habits that stop it: compare the details with what you know, refuse, and call 1930 fast if it already happened.

## AUDIENCE

| Player | Situation | What the game must give them |
|---|---|---|
| Judge | About 3 minutes, no instructions read. The 3 minutes is a planning assumption | Both actions understood at once, and pillars 1, 2, 4 and 5 reachable inside Day 1 |
| Returning player | Has completed a Run and knows the first Inside Job | A Run whose Day 1 is also new, a best result to beat, new Case Files, new suspicion |
| Person who shares it with family | Wants someone else to learn this without a lecture | A link that opens with no install or login, and texts that never mock victims |

## THE USER'S OWN PROBLEM (U1)

Two scam contacts from the user's real life, in the user's words:
- "your bank account is freezed by bank, u have to give your card details and pin": in the game `ACCOUNT_FROZEN`.
- "your international parcel stuck in customs, u have to pay x amount to free it": in the game `CUSTOMS_PARCEL`.

The user gave no sender, date, amount, loss or victim. MUST NOT add any. Senders and amounts inside the game are fiction and MUST NOT be presented as the user's experience.

## PROBLEM, MECHANIC, SOLUTION

Same format as the table in the official brief.

| Game element | The problem | How you solve it in real life |
|---|---|---|
| `ACCOUNT_FROZEN` (user's example) | A caller says your bank account is frozen and wants your card details and PIN | A real bank does not ask for your PIN, CVV or OTP. End the call and use the number on your card |
| `CUSTOMS_PARCEL` (user's example) | A message says your international parcel is stuck in customs until you pay | Check the parcel with the courier's own app or number, never through the link in the message |
| Check Sheet and ID Tag | Scams arrive while you are waiting for a real courier, bill or call, and sound like them | Compare number, reference and request with the details you already have, not with what the caller tells you |
| The Hand | A request puts time pressure on you, and hesitation feels rude | Treat the hurry as pressure; use the time to check |
| Lookalike and insider details | One detail is right or nearly right: a copied name, a known reference | One matching detail is not proof; all of them must match, and so must the request |
| Headline Scam | There is always a new trick | Learn one new trick per Day; the check stays the same |
| Twin | A real and a fake contact are about a parcel on the same day | Compare details; the topic alone proves nothing |
| SCAMMER ALERT and False Alert | Blocking everyone also blocks the people you need | Refuse firmly, but only after checking |
| Slip | A caller asks for the code that just arrived | Never share a payment OTP; you do not enter a PIN to receive money |
| Leak | Stolen details make the next scam more convincing | A caller who knows your details is not proven real; use the number on your card, not the one in the message |
| `DIGITAL_ARREST` | A fake officer on video forbids you to disconnect | Police do not arrest people over a video call; end it |
| Golden Window and 1930 | After a loss people freeze | Call 1930 or report at cybercrime.gov.in at once; speed helps, recovery is not guaranteed |
| Inside Job | You trust the screen you are already using, despite a warning | A promise like "we will never ask" applies to every screen that claims to be us |

## REQUIREMENTS

For = what it serves: the user's concept, or pillar P1 to P5 from DECISIONS.md. Check = how a tester proves it: "Play" in the browser, "Test" in Vitest, "Review" by reading code or texts.

| Id | For | Level | Requirement | Check |
|---|---|---|---|---|
| R1 | Concept | MUST | PLAYING shows one Desk with PHONE, LAPTOP, Jar, CARD, PASSBOOK, IDCARD, CONTACTS, the Check Sheet and the SCAMMER ALERT button | Play: at the start of Day 1 all are visible without scrolling or opening anything |
| R2 | Concept | MUST | Contacts arrive by SMS and CALL on the PHONE and by MAIL on the LAPTOP; VIDEO is added by a later Day | Play: Day 1 contains SMS, CALL and MAIL |
| R3 | Concept | MUST | About half of each Day's Contacts are Legit, and at least 2 per Day are genuine customer support | Test: count over many seeds and Days. Play: alerting on `BANK_SUPPORT` gives a False Alert |
| R36 | Concept, P1 | MUST | Every Contact on a Device has an ID Tag with FROM, REF and ASKS. The Check Sheet with the real details is always visible | Play: turn the ID Tag of every Contact in a Day; each has three fields, and the Check Sheet is never covered |
| R7 | Concept, P1 | MUST | Truth rule: Legit = the name is on the Check Sheet and all three fields Match. Scam = the name is missing or at least one field is a Mismatch. A Leak never removes the last Mismatch. The Inside Job has no ID Tag and no Row; the Promise is its check | Test: every generated Contact over many seeds, all Days and all Leaks; no Scam has a FROM that starts with 1600 |
| R37 | Concept, P1 | MUST | The game gives no verdict before the answer: tapping a field only highlights its column | Play: tap fields of a Scam and a Legit Contact; the reaction is identical |
| R38 | Concept | MUST | Every Day up to the last built one has its own Headline Scam, in the order of DECISIONS.md, never repeated as a headline. Its other Scams are types already met | Play: `?day=1` to the last built Day; each Recap title names a different scam |
| R35 | Concept | MUST | The hand-authored Day 1 is built on the user's two examples: `ACCOUNT_FROZEN` and `CUSTOMS_PARCEL`, in the order given in DECISIONS.md | Play: in a first Run both arrive, their texts say what the user's words say, and the Recap explains both. A new player can retell both afterwards |
| R4 | Concept, P1 | MUST | SCAMMER ALERT locks in "Scam" for the Target only, by click, tap or Space | Play: with two Contacts, target the second and press Space; only the second resolves |
| R5 | Concept, P1 | MUST | Hand Over is a physical drag into the Hand; a Legit Hand pushes back anything it did not ask for, returns the right Item after looking at it, and takes no money from the Jar | Play: drag the wrong Item to a Legit Hand: it returns and no answer is locked in. Drag the right one: Errand done, and the Item is back on its place |
| R6 | Concept, P1 | MUST | All six outcomes of the answer table in DECISIONS.md have their own reward or penalty, and an answer is final | Test: one case per table cell. Play: cause each once |
| R8 | P1 | MUST | Nothing except words and facts differs between Legit and Scam before the answer is locked in | Review: no code in `src/render/` or `src/audio/` reads the hidden truth before resolution. Play: muted, with text covered, a tester cannot tell them apart |
| R39 | P1 | MUST | The game teaches that one matching detail is not proof | Play: at least one built Scam has a matching REF or FROM, and its Recap line says why it was still a Scam |
| R9 | P1 | MUST | It does not play like a quiz: no answer options, no paired "real / fake" buttons, no question text | Play: a screenshot of any moment in PLAYING shows a Desk and Hands, not a choice list |
| R10 | P1 | MUST | No fixed strategy beats checking: "alert everything", "hand over everything", "hand over everything and always type 1930", "do nothing" | Test: bots over many seeds; each survives fewer Days on average than a bot that answers 70% correctly and calls 1930 after every theft |
| R11 | P2 | MUST | Each Contact is a Hand that comes out of its Device and moves toward the wanted thing; its distance is the countdown | Play: do nothing; the Hand touches the thing exactly when the time ends |
| R12 | Clarity | MUST | A new player understands both actions within 10 seconds. Cues for alert and Hand Over appear together and never hint at the right answer. The truth rule fits in one sentence and is shown before the first Contact | Play: someone new, given no help, can say or do both 10 seconds into Day 1, and can say the rule after Day 1 |
| R13 | Clarity | MUST | Texts stay inside the line, character and text size limits in DECISIONS.md, and lookalike details are readable at normal size | Test: a check over all texts in `src/data/`. Play: read every ID Tag at 1280x720 |
| R14 | Clarity | SHOULD | Texts are shorter than the limit, and say what is wanted in plain words | Play: every Day 1 Contact can be read, turned over and compared before its Hand arrives |
| R15 | Clarity | MUST | Win, False Alert, Got Past and Errand missed are recognisable without reading | Play: a watcher with sound off names the outcome each time |
| R16 | P3 | MUST | An Item lost for good creates its Leak, and a later Scam in the same Run uses it | Play: let `PRIZE` take CONTACTS and the Golden Window close; a later Scam arrives as "Maa" or a friend. Then start with each `?leak=` value and find the changed Scam |
| R17 | P3 | SHOULD | The Recap says when a Scam used a Leak, so the player sees cause and effect | Play: the Recap after R16 names CONTACTS |
| R18 | P4 | MUST | Got Past opens the Golden Window, and 1930 on the keyboard or PHONE keypad pulls everything back in time. A rescue gives no points, no Streak and no refund of `GOT_PAST_FEE` | Play: rescue once by keys, once by taps, and once too late (the loss stays). After a rescue the Jar is lower by the fee |
| R19 | P4 | MUST | The game says that in real life recovery is not guaranteed and speed helps | Play: the line is shown after a 1930 rescue or in the Recap |
| R20 | P5 | MUST | The Promise is shown before the first Day | Play: first visit goes TITLE, PROMISE, DAY_INTRO |
| R21 | P5 | MUST | Day 1 contains `FAKE_RESULTS`, drawn by the same code as the real Recap | Play: compare both headers side by side. Review: both come from `src/render/panels.ts` |
| R22 | P5 | MUST | The real interface never asks for a desk Item | Review: read every real interface text |
| R23 | P5 | MUST | An Inside Job becomes the Target when it opens. SCAMMER ALERT on it is a Win; the small X and ignoring it are safe without points; SCAMMER ALERT on the real Recap costs nothing | Play: do all four |
| R24 | P5 | MUST | After an Inside Job it is unmistakable that this was intended: the Hand comes out of the panel, and the Recap quotes the Promise | Play: a new player describes it as a scam, not as an error |
| R25 | Learning | MUST | Recap: for every Contact, who was really asking and the Tell (the Mismatch) | Play: finish a Day; each Contact has one line |
| R26 | Return | MUST | A Run continues over Days until Cleaned Out and shows Days survived first, points second; the best result survives a reload | Play: end a Run, reload, the best is still there |
| R27 | Return | SHOULD | Days get harder as listed in DECISIONS.md, with Inside Job variants after Day 1. The hand-authored Day 1 appears only until the first Run is completed | Play: `?day=2` to `?day=5` each show their Headline Scam; Day 1 of a second Run is different |
| R28 | Learning, return | SHOULD | 16 Case Files, one per Headline Scam plus the Inside Job (if Days are cut: one per built type): how the scam works, the Tell, what to do; unlocked in the Recap after meeting the type, whatever the answer was | Play: answer a new type wrongly; its file is unlocked and still there after reload |
| R29 | Return | SHOULD | Daily Desk: same seed for everyone on a date, limited to 5 Days, with a Daily Streak | Test: same date and same answers give the same Contacts. Play: two browsers start with the same Contacts; finishing Day 5 and being Cleaned Out both count for the Daily Streak |
| R30 | Return | MAY | A share text with the result and the game link, copied on request, with no personal data | Play: paste it into a note |
| R31 | Access | MUST | Runs from one public URL with no install, login or permission prompt | Play: private window on a second machine |
| R32 | Access | MUST | Fully playable by mouse only and by touch only; keys are shortcuts. In portrait the game pauses and asks the player to turn the phone | Play: finish Day 1 each way, including 1930. Turn a phone upright in mid-Day: the clock stops |
| R40 | Access | SHOULD | On a small screen (limit in LAYOUT in DECISIONS.md), tapping an open ID Tag shows the tag and the Row with the same name enlarged side by side, without a verdict | Play: on a phone in landscape, tell a lookalike REF from the real one; nothing marks a Match or Mismatch |
| R33 | Access | MUST | `?day=N` opens any built Day directly, `?day=1` always the hand-authored Day 1, and `?leak=` starts a Run with that Leak | Play: open each built Day and each Leak |
| R34 | Access | SHOULD | Sound can be muted, and no information exists only in sound | Play: finish Day 1 muted |

## WHY PLAYERS RETURN

Each reason depends on a requirement: how many Days can you last (R26), Leaks change what comes next (R16), Day 1 is new after the first completed Run (R27), a new Headline Scam every Day (R38), Case Files to complete (R28), the same Daily Desk for everyone (R29), and not knowing which part of the interface lies next (R27). R26 alone is the minimum.

## SUCCESS MEASURE AND IMPACT

- Success measure, the judging criterion as the user described it (U2): "it has to be real life problem that you solve or aware through a web based game". Weights are UNKNOWN. Met when: real life problem = R35 passes, and the video and Devpost name the user's two examples; solve or aware = playtesters answer the questions below; web based game = R9 and R31 pass.
- Intended effect on one player: they can say the number 1930, and name one check they would do before handing something over. Check: ask every playtester both questions afterwards. No other effect is measured (no analytics), so no other effect may be claimed.
- Only the statements under FACTS ALLOWED in DECISIONS.md may be used, with their sources and warnings. MUST NOT claim to be the first scam-awareness game.

## CONSTRAINTS

### Safety (all MUST, never traded for time or fun)

| Id | Rule | Check |
|---|---|---|
| S1 | No text input. The only typed data is the digits 1930. No real name, number, email, card or code is asked for, stored or sent | Review: no `input`, `textarea` or `contenteditable` in the code |
| S2 | The Inside Job takes only fictional desk Items. No permission prompts, no imitation of browser or operating system dialogs, no real login or payment screens. `FAKE_RECONNECT` MUST look like this game's own panel | Play: screenshot every variant |
| S3 | All organisations and people are fictional. No real logos, bank names, police badges or agency names. Only 1930 and cybercrime.gov.in are real | Review: all texts and Sleeves |
| S4 | Email addresses and links use `.example` and are not clickable. Phone numbers are always partly masked. Phone codes that forward calls are never shown | Test: scan all texts in `src/data/` for other domains, unmasked numbers and codes with `*` or `#` |
| S5 | The game dials nothing and makes no network request after its own files have loaded | Play: network panel stays empty during Day 1 |
| S6 | Scam scripts stay short and are always explained afterwards | Play: every Scam appears in the Recap with its Tell |
| S7 | No accent jokes or stereotypes about who scammers are. The victim is never mocked | Review: read all texts, especially penalties and Got Past |

### Project

- Technology, file layout and hosting are fixed in DECISIONS.md. No image or audio files, no backend, no AI API.
- Submission needs a browser link, a public repo created after the event start (confirmed by the user, U3), a 90-second video and two Devpost sentences.
- Feature freeze and deadline are in CHECKPOINTS in DECISIONS.md.

## NON-GOALS

Accounts, online leaderboards, multiplayer, analytics, real reporting or calling, link or number checking of real messages, teaching how to run a scam, scam-baiting or revenge play, a story campaign, languages other than English, native apps.

## RISKS

| Risk | Early sign | Mitigation |
|---|---|---|
| It turns into a quiz | Testers read, then click, and never look at the Hand | R9, R11. Both answers stay physical: slam the button, drag the Item. Cut text before cutting Hand animation |
| It turns into paperwork | Testers compare codes and cannot say afterwards what the scam was | Three fields, never more. The Recap tells the trick in one line (R25, R38). The message and the wanted Item stay the biggest things to look at |
| Players do not fall for the Inside Job | New testers alert or close it at once | Keep R21 exact: same header and code as the Recap, at the moment a Day should end. Give no warning beyond the Promise. Tune its timing first. Spotting it is still a Win and still teaches the point |
| The Inside Job feels like a bug | Testers say "it broke" or reload | R24. The Hand must burst out of the panel at once, and the Recap must quote the Promise |
| The Inside Job feels mean | Testers are annoyed at the game, not at the scammer | The clock visibly still runs (fair Tell), 1930 brings the Item back, ignoring the panel is safe, texts blame the scammer (S7), at most one per Day |
| Too much to read in one Day | Hands arrive while testers are still reading | R13, R14. Shorten messages first, then raise `DECIDE_TIME`. The check adds a tap and three comparisons to the reading. The worst cases are two open Contacts and late Days, where the time is shortest. On phones the text is small: R40 |
| Players do not see how to lock in an answer | More than 10 seconds without any action | R12. The button is the loudest object, draggable things react to the pointer, and the wanted Item is marked. This is the first thing tested at 14:45 |
| "Alert everything" or "give everything, then 1930" is a good strategy | A tester stops reading and still does well | R10. See SIMULATION. If needed, raise `FALSE_ALERT_COST`, `GOT_PAST_FEE` or `ERRAND_REWARD` |
| A judge never sees pillar 3 | Good players lose nothing, so no Leak appears | `?leak=` (R33), and the video must show a Leak |

## SIMULATION

Rough model of the money rules in DECISIONS.md, 5000 Runs per row, stopped at Day 100. It ignores time pressure and harder Leak texts. Use it to compare strategies, not to predict players.

Average Days survived: do nothing, or hand over everything without 1930: 1.0. Alert everything: 3.0. Hand over everything, always 1930: 4.0. 70% correct: 3.4 without and 6.4 with 1930. 90% correct: 14 without and over 80 with 1930 (62% of Runs reached the stop).

## UNRESOLVED

U2: weights of the judging criteria, prizes, team rules and AI-tool rules are UNKNOWN. Everything else reported so far is answered in DECISIONS.md. Report new gaps to the project owner; do not decide them here.
