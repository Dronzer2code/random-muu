# DEMO_VIDEO.md

## PURPOSE

Script, recording setup and editing steps for the demo video of **WHO'S ASKING?** The user records and edits. Agents may check the word count, prepare captions and confirm that each scene works.

## REQUIREMENT FROM THE EVENT

Official brief: "90-second demo video: Show the real problem and how your game mechanics tackle it."

- Length MUST be at most 90 seconds. Target: 88 seconds.
- The real problem comes first, before any gameplay.
- Every mechanic shown MUST be linked to the real problem by the voiceover.

## DEPENDENCIES

`DECISIONS.md` (names, facts, safety rules, USER INPUTS), `GAME_DESIGN.md` (exact Contact texts and Tells), `TRD.md` (URL params), `BUILD_PLAN.md` (recording 16:15-16:35, editing 16:35-17:00, upload 17:00-17:10). The opening shot does not depend on the game and SHOULD be filmed earlier, for example while Wave 1 or 2 is running.

## HONESTY AND PRIVACY RULES (MUST)

- The opening uses the user's own two examples (U1) exactly as written below. Agents MUST NOT add details.
- A staged run is never presented as a first-time reaction. If a real playtester's reaction is used, it is a genuine recording, the person agreed to it, and it is labelled "Playtest". Otherwise no reaction is shown.
- The final card says: "Gameplay from several recorded runs."
- If a real scam message is shown, phone numbers, names, profile pictures, account details, UPI IDs, links and codes MUST be blurred or covered. A solid block is safer than a light blur. Cover them in the image file BEFORE it is imported, not only in the video editor.
- The real message, its screenshot and the video files MUST NOT be committed to the public repository.
- No claim that calling 1930 guarantees recovery. No claim to be the first scam awareness game. No real bank name or logo.
- The figure "₹22,495 crore" is used only if the user has checked a primary source. This script does not need it.

## THE REAL PROBLEM (U1, RESOLVED)

The user and their family get contacts like these two:

1. "Your bank account is frozen, give your card details and PIN."
2. "Your international parcel is stuck in customs, pay to release it."

Nothing else is known. MUST NOT add a sender, date, amount, loss or victim, and MUST NOT say or suggest that anyone lost money. The user may add details only if they are true and supplied by the user.

The hand-authored Day 1 contains exactly these two Scams (`ACCOUNT_FROZEN` as a CALL, `CUSTOMS_PARCEL` as an SMS), so the video cuts from the real desk straight to the same scam in the game.

### Opening shot: one person, one phone, about 5 minutes

**Version A (recommended): two paper notes on the user's real desk.** It matches the look of the game and needs no second phone.

1. Write each quote in large letters on its own sheet or sticky note. No bank name, company name, phone number or amount.
2. Clear the desk: laptop, notebook, the two notes outside the frame. No real card, passbook, ID, address or open mail visible.
3. Phone in landscape, looking down at the desk, held in one hand or resting on a stack of books. Filming in 1080p is enough.
4. Record 15 seconds: the free hand pushes note 1 into the frame from the right, waits 5 seconds, then note 2, waits 5 seconds. The reaching hand repeats the idea of the game.
5. Record it twice, copy it to the PC (USB cable, Phone Link or cloud).

Caption: "Recreated. My family and I get contacts like these."

**Version B (no filming, 2 minutes):** the two quotes as white text on a black card in Clipchamp, one after the other. Same caption.

**Version C (only if the user still has a real message or call log):** a screenshot with everything private covered (rules above). Caption: "A real message. Details covered."

A recreated message MUST carry the word "Recreated" on screen for as long as it is visible.

## SHOT LIST

Speaking limit: 2.3 words per second. The total voiceover is 178 words in 88 seconds (2.0 words per second).

The main shot is number 2: the real details against the claimed details. Shots 2 and 3 belong together, so that viewers see both sides: one Contact that does not match and one that does.

| # | Time | On screen | Voiceover | Words / limit | Caption | Take |
|---|---|---|---|---|---|---|
| 1 | 0:00-0:13 | **The real problem.** The real desk. A hand pushes in the two notes, one after the other | "My family and I get these: \"Your bank account is frozen, give your card details and PIN.\" \"Your international parcel is stuck in customs, pay to release it.\"" | 28 / 29 | "Recreated. My family and I get contacts like these." | Version A, B or C |
| 2 | 0:13-0:30 | **Main shot: the check.** Hard cut to the same call in the game: the `ACCOUNT_FROZEN` Hand reaches out of the PHONE for the CARD. The ID Tag turns over. The FROM field is tapped, the FROM column lights up on the Check Sheet: the numbers are different. Hold for 2 seconds, zoom in on both. SCAMMER ALERT: siren, snap, striped sleeve | "Now the same call in my game. A hand reaches for my card. I turn over its ID tag and compare it with my check sheet, the real details. The number does not match. Scammer alert!" | 36 / 39 | "ID Tag against Check Sheet", then "NO MATCH = SCAMMER ALERT" | T1 |
| 3 | 0:30-0:39 | **A genuine call.** `COURIER_CODE`: the ID Tag turns over, FROM, REF and ASKS are the same as in the Row. The Slip is dragged into the Hand, Errand done | "This one is courier support. Number, reference and request all match, so I hand over the code." | 17 / 20 | "ALL MATCH = HAND IT OVER" | T1 |
| 4 | 0:39-0:45 | SCAMMER ALERT on the real `POWER_BILL`: "I was real" note, money falls, button jams | "Alert on a real one, and I pay for it." | 10 / 13 | "FALSE ALERT: -₹5,000" | T2 |
| 5 | 0:45-0:56 | `CUSTOMS_PARCEL` takes the CARD. The Golden Window counts down. 1, 9, 3, 0 is typed, the CARD flies back | "If a scammer gets past me, I type one nine three zero, India's cyber fraud helpline, within eight seconds. In real life, speed helps." | 24 / 25 | "1930. In real life recovery is not guaranteed. Speed helps." | T2 |
| 6 | 0:56-1:03 | Quick cut: the `PRIZE` mail takes CONTACTS, the window runs out. Then "Maa" writes from a new number and asks for money | "Too late? They use what they took. My contacts are stolen, so \"Maa\" needs money." | 15 / 16 | "What they take is what they use" | T3a, T3b |
| 7 | 1:03-1:09 | Three cuts of 2 seconds, each with its Hand reaching: Day 2 `PRIZE`, Day 3 `DIGITAL_ARREST`, Day 5 `TASK_JOB` | "And every day brings a new scam, next to real customer support." | 12 / 13 | One per cut: "Day 2: You won!" / "Day 3: Digital arrest" / "Day 5: Easy job" | T5 |
| 8 | 1:09-1:23 | **The climax.** 2 seconds PROMISE screen. Then "DAY 1 COMPLETE. Drag your card here to save your score." The CARD is dragged in. 2 seconds without voice: the Hand bursts out of the panel. Zoom on the running clock | "The game promised never to ask for my things. Drag your card here to save your score? ... The clock still runs. The game was the scam." | 26 / 32 | "This game will never ask you for anything on your desk.", then "The game broke its promise" | T4 |
| 9 | 1:23-1:28 | End card: WHO'S ASKING?, game link, "1930 / cybercrime.gov.in" | "Who's Asking? Check the details. Play it in your browser." | 10 / 11 | "Fictional companies. Gameplay from several recorded runs." | Clipchamp text or TITLE |

Checks before recording:

- Shot 2: the FROM field MUST be the visible Mismatch. By the rules this is always so: the bank's Row starts with 1600 and no Scam ever shows a 1600 number. If `GAME_DESIGN.md` gives `ACCOUNT_FROZEN` more than one Mismatch, still point only at FROM.
- Shot 2: do not say that the game tells the player the answer. The player compares.
- Shot 4: the amount comes from `FALSE_ALERT_COST`. If it was tuned, change the caption.
- Shot 5: "eight seconds" comes from `GOLDEN_WINDOW`. Same rule. `GOT_PAST_FEE` stays lost after a rescue and a rescue gives no points, so MUST NOT say that everything comes back.
- Shot 7: "every day" is true only if every built Day shows its own Headline Scam. Use only Days that are built.

### Alternatives when a scene does not work at 16:00

| Shot | Alternative |
|---|---|
| 6 | Use the PASSBOOK Leak: "Too late? They use what they took. The \"bank\" now knows my exact balance." (14 words). Take: `<URL>?day=2&leak=passbook`. First half: any clip in which the PASSBOOK is taken. A Leak SHOULD be shown, because good players may never see one |
| 6, no Leak works | Drop it. Give 4 seconds to shot 7 and 3 seconds to shot 2. Remove any mention of Leaks |
| 7 | Show any two Headline Scams that work: Day 1 and Day 2. If only Day 1 works, drop the shot and give the 6 seconds to shot 2 |
| 4 | Show a missed Errand instead: "Ignore a real one, and I pay for it." (9 words). Caption: the amount of `ERRAND_MISS_COST` |
| 2, 3, 8 | MUST NOT be dropped. If one is broken, fixing it comes before recording |

If the cut is longer than 90 seconds, drop shot 4 first (6 seconds), then shot 7 (6 seconds). Do not speak faster.

## GAME SETUP FOR THE TAKES

`<URL>` is the public URL. `?day=1` always opens the hand-authored Day 1. Only the PROMISE screen (T4) needs a first visit: a new incognito window, after closing all other incognito windows.

| Take | Start | What to play | Used in |
|---|---|---|---|
| T1 check | `<URL>?day=1` | Turn over every ID Tag and tap FROM, REF and ASKS one after the other. Hand the Slip to `COURIER_CODE`. For `ACCOUNT_FROZEN`: let the Hand reach for 2 seconds, turn the ID Tag over, tap FROM, hold still for 2 seconds, SCAMMER ALERT. Practise once: the Hand arrives after 14 seconds (`DECIDE_TIME`) | 2, 3 |
| T2 mistakes | `<URL>?day=1` | Alert `ACCOUNT_FROZEN` correctly, so that the CARD stays on the Desk. SCAMMER ALERT on `POWER_BILL`. When `CUSTOMS_PARCEL` comes, drag the CARD into its Hand, wait 2 seconds, type 1930. Finish this before 58 s, when the Inside Job opens | 4, 5 |
| T3a theft | `<URL>?day=2` | Let the `PRIZE` mail take CONTACTS and do not type 1930 until the window has run out | 6, first half |
| T3b Leak | `<URL>?day=4&leak=contacts` | `FAMILY_NEW_NUMBER` is the Headline Scam of Day 4. Wait for the message from "Maa" and turn its ID Tag over | 6, second half |
| T4 Inside Job | `<URL>` without params, new incognito window | TITLE, PROMISE (keep it on screen for 3 seconds), then Day 1 without losing the CARD. At 58 s drag the CARD into the panel, wait for the Hand, keep recording 3 seconds | 8 |
| T5 new scams | `<URL>?day=2`, `?day=3`, `?day=5` | Record the first 5 seconds after each Headline Scam arrives | 7 |

- T3b uses the URL param `?leak=contacts`: the Run starts with the CONTACTS Leak active and the diary already gone. In normal play the same happens after `PRIZE` got past. So the two halves of shot 6 are two Runs cut together, which the final card states ("Gameplay from several recorded runs"). If someone asks, say that the param was used.
- T3a, T3b and T5: add `&seed=` with the values reported by package W3-B, so that the wanted Contact comes early. The exact param syntax is in `TRD.md`.
- Never record with `?debug=1`.
- Record each take twice. Play slowly: move the pointer to the thing first, wait half a second, then act.

## RECORDING ON WINDOWS 11

Preparation (3 minutes):

1. Turn on Do Not Disturb (`Win+N`). Close chat, mail and everything private.
2. Open the game in an incognito window, press `F11` for full screen. The game is 16:9, so a 1920x1080 screen is filled without borders.
3. Zoom 100 % (`Ctrl+0`), game sound on.
4. Make a 5-second test recording and check picture AND sound.

**Option A: Snipping Tool.** `Win+Shift+R`, select the whole screen, set system audio on and microphone off, press Start. Stop with the bar at the top. Save the MP4. If the installed version has no system audio switch, use option B.

**Option B: Xbox Game Bar.** Click into the browser window, start with `Win+Alt+R`, stop with the same keys. It records only that window. Files are in `Videos\Captures`. If the pointer is missing in the test, turn on mouse capture under Settings > Gaming > Captures.

**Voice:** record it separately, after the gameplay, in a quiet room: Clipchamp > Record & create > Audio, or the Sound Recorder app. One file per shot, so that a mistake costs one sentence.

## EDITING IN CLIPCHAMP

1. New video, 16:9. Import the opening shot, takes and voice files. Covered screenshots are covered before the import.
2. Put the voice files on the timeline first, at the start times of the shot list. Then cut the gameplay (`S` splits a clip) to fit the voice.
3. For shot 2, scale the clip up so that ID Tag and Check Sheet fill the frame while they are compared. Speed up only waiting time, and never the Golden Window or the reach of a Hand. That would misrepresent the game.
4. Game sound to about 30 % under the voice. Full volume for the siren in shot 2 and in the 2 silent seconds of shot 8.
5. Captions: the Text tool, large, bottom third, never over the Contact lines, the button or the Promise.
6. No music from other sources. The game sound is enough and is free of rights problems.
7. Watch it once without sound: the problem and the mechanics MUST still be understandable.
8. Export > 1080p, MP4. Read the length of the exported file: at most 1:30, target 1:28.

## UPLOAD AND CHECK

1. https://studio.youtube.com > Create > Upload videos.
2. Title: `WHO'S ASKING? | LARPATHON 2026 demo`. Description: the game link, the repository link, one line: "1930 is India's helpline for cyber financial fraud. Reports also at cybercrime.gov.in."
3. Audience: "No, it's not made for kids". Visibility: **Unlisted** or **Public**, never Private.
4. Wait until processing has finished. HD can take longer than the first version.
5. Copy the link, open it in an incognito window where nobody is signed in, and also on a phone with mobile data. It MUST play from start to end with sound.
6. Put the link into Devpost.

If YouTube blocks the upload (account limits, processing), use Vimeo or another service that the Devpost form accepts.

## 20-MINUTE EMERGENCY VERSION

Use it when there is no usable recording at 16:50. Start it at 17:25 at the latest. Target length: about 63 seconds.

| Minutes | Step |
|---|---|
| 0-2 | `<URL>?day=1`, `F11`, Do Not Disturb, sound test |
| 2-8 | At most 3 attempts at ONE continuous take of Day 1 (70 seconds): turn over the courier's ID Tag, hand over the code; turn over the ID Tag of `ACCOUNT_FROZEN`, tap FROM, SCAMMER ALERT; hand the CARD to the power bill; drag the CARD into the Hand of `CUSTOMS_PARCEL`, type 1930; at 58 s drag the CARD into the fake results panel, wait for the Hand |
| 8-11 | Record the voice in one go over the best take (text below) |
| 11-16 | Clipchamp: opening for 13 seconds (version B, or A if it is already filmed), the take cut to about 45 seconds, end card for 5 seconds. Export 1080p |
| 16-20 | Upload as Unlisted, check in an incognito window, put the link into Devpost |

Emergency voiceover: the text of shot 1 (28 words, 13 seconds), then 79 words over 50 seconds:

```text
In my game, every caller has an ID tag, and my check sheet has the real details. The courier matches, so I hand over the code. The bank call does not match: scammer alert!
The customs hand gets past me. I type one nine three zero, India's cyber fraud helpline, and pull my card back.
Day one complete? The clock is still running. The game itself was the scam. Who's Asking? Check the details. Play it in your browser.
```

Without editing time: upload the single take with live voice. Problem, mechanics and link are more important than cuts.

## VALIDATION

```text
[ ] Opening uses the two U1 examples only, nothing added, no loss or victim suggested
[ ] Recreated messages carry the word "Recreated"
[ ] First 13 seconds show the real problem, not the game
[ ] Shot 2: the two different numbers on ID Tag and Check Sheet can be read on a phone screen
[ ] Both sides are shown: a Scam that does not match, genuine support that matches
[ ] No real card, passbook, ID, name, number or address in the opening shot
[ ] Seen in the video: Check Sheet, ID Tag, Hand, SCAMMER ALERT, Hand Over, False Alert, 1930, a Leak, Headline Scams of several Days, Inside Job
[ ] "In real life recovery is not guaranteed. Speed helps." is readable
[ ] No staged run is shown as a first reaction
[ ] No notifications, private tabs, debug overlay or real company names visible
[ ] Exported length at most 1:30
[ ] Link plays while signed out, with sound
```

## UNRESOLVED

The Devpost page may contain further video rules (length, host, language). They are UNKNOWN; the user checks them by 15:00.
