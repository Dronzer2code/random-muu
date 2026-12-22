# MVP.md

> **Changed on Dec 22 2026, 14:20 IST.** This document describes the first version (hands reaching out, 70-second timer), kept in the git history up to commit 2862d84. The published game is turn-based: one caller at a time, questions, papers, no clock. See `README.md` and `src/talk/`. The safety rules in `DECISIONS.md` still apply.

## PURPOSE

Defines the minimum version of **WHO'S ASKING?**, what is added after it, what is dropped first when time is short, and how to prove each tier is done by playing.

- `docs/DECISIONS.md` is canonical for names, numbers, rules and checkpoint times. If this file conflicts with it, DECISIONS.md wins.
- `docs/PRD.md` defines the requirement ids (R1-R40) and safety rules (S1-S7) used here.
- `docs/BUILD_PLAN.md` splits this scope into work packages. This file sets the scope only.

## CONTEXT

The game: a player at a Desk with a PHONE, a LAPTOP and stealable Items is contacted by Legit and Scam Contacts, each a Hand reaching out of a Device. The player turns over the Contact's ID Tag, compares it with the Check Sheet, then presses SCAMMER ALERT or hands over what was asked. One Scam, the Inside Job, uses the game's own interface. After a theft the player can type 1930 to undo it.

| Tier | Due (IST, Dec 22 2026) | In one line |
|---|---|---|
| T1 | 14:45 | Day 1 from TITLE to RECAP, built on the user's two scam examples, with Check Sheet, ID Tag, Inside Job and 1930, on a public URL |
| T2 | 16:15, feature freeze | A Run over several Days, each with its own Headline Scam, with Leaks and reasons to return |
| T3 | Before 16:15, only if T2 is complete | Extras |

Pillar 3 (Leaks) is not part of T1, because DECISIONS.md schedules it after 14:45. T1 alone therefore misses a required pillar, so Leaks come first in T2, right after `?day=N` and `?leak=`.

## NEVER CUT

Each row has a floor: the simplest form that still counts. Reduce to the floor before touching anything else on this list.

| What | Floor |
|---|---|
| User's concept: the Desk | PHONE, LAPTOP, CARD, PASSBOOK, IDCARD, CONTACTS and Jar visible, as simple shapes if needed |
| User's requirement: check the details (pillar 1) | Check Sheet always visible; ID Tag with FROM, REF and ASKS on every Contact; the truth rule; no verdict from the game |
| User's requirement: a unique scam every Day | Days 1 to 3, each with its own Headline Scam. Day 3 (`DIGITAL_ARREST`) is the first that takes the PASSBOOK, which the user named |
| User's requirement: several kinds of genuine support | At least 2 Legit support Contacts in every built Day |
| User's own two examples (U1) | `ACCOUNT_FROZEN` and `CUSTOMS_PARCEL` in Day 1 (R35) |
| User's concept: three ways of contact | At least one SMS, one CALL and one MAIL in Day 1 |
| User's concept: the button, win and penalty | SCAMMER ALERT on the Desk locks in the answer; every cell of the answer table in DECISIONS.md works, including False Alert |
| Pillar 2, The Hand | One Hand shape in different Sleeves, reaching at constant speed and taking the thing |
| Pillar 3, What they take is what they use | The CONTACTS Leak: `PRIZE` takes CONTACTS in Day 2, then `FAMILY_NEW_NUMBER` arrives as "Maa" |
| Pillar 4, 1930 | Digits by keyboard and by PHONE keypad, the thing comes back, `GOT_PAST_FEE` stays lost, the "not guaranteed" line |
| Pillar 5, The Inside Job | The Promise, then `FAKE_RESULTS` in Day 1, drawn by the same code as the Recap |
| Reason to play again (user's requirement) | A Run until Cleaned Out, with the best Days survived saved |
| Safety and submission | S1-S7 in every tier; a working public URL at all times after 14:45 |

## T1: 14:45

### Scope

| In | Simplified in T1 | Not in T1 |
|---|---|---|
| TITLE, PROMISE, DAY_INTRO (with the truth rule in one sentence), PLAYING, RECAP | Recap: one line per Contact with the truth and the Mismatch | CLEANED_OUT (Day 1 empties the Jar only if every answer is wrong in the most expensive way; until T2, go to RECAP then) |
| Day 1 as authored in DECISIONS.md: `COURIER_CODE`, `ACCOUNT_FROZEN`, `POWER_BILL`, `CUSTOMS_PARCEL`, `FAKE_RESULTS` | Until Day 2 exists, the Recap button restarts the hand-authored Day 1 | Leaks, Day 2 and later, VIDEO, all other Contact types |
| Check Sheet, ID Tag with Inspect, column highlight, CARD back, Target ring, SCAMMER ALERT, Hand Over | Sound: arrival, siren and theft only | Saving, CASE_FILES, Daily Desk, `?day=N`, `?leak=` |
| Golden Window, 1930 by keys and keypad, points and Jar | Art: flat shapes; the Hands and readable text get the most care | Mismatch levels `LOOKALIKE` and `INSIDER`, other Inside Job variants |

### Definition of done

Play the public URL in a private window, not the dev server.

- [ ] First visit goes TITLE, PROMISE, DAY_INTRO, PLAYING, RECAP without reload or console error (R20, R31).
- [ ] Turn the ID Tag of all four Device Contacts. Each shows FROM, REF and ASKS; both Legit ones Match their Row in all three; both Scams have at least one Mismatch (R7, R36).
- [ ] Tap every field: only the Check Sheet column is highlighted, the same way for Legit and Scam (R37).
- [ ] The CARD back speaks about PIN and OTP. Every phone number is partly masked (S4).
- [ ] Perfect Day: hand the code to the courier, alert `ACCOUNT_FROZEN`, hand the CARD to `POWER_BILL`, alert `CUSTOMS_PARCEL`, alert the Inside Job. All count as Wins, nothing is lost, and the CARD is back on its place after the bill (R4, R5, R6, R35).
- [ ] Alert the courier: the Hand shows its note, the button jams, money is lost (R6).
- [ ] Do nothing on a Scam: its Hand arrives and takes the thing. Do nothing on a Legit Contact: the Errand is missed (R6, R11).
- [ ] While `POWER_BILL` and a PHONE Contact are both open, switch the Target. The ring moves, and Space resolves only that one (R4).
- [ ] Drag a wrong Item to a Legit Hand: it is pushed back (R5).
- [ ] After a theft, rescue once with keys and once with the keypad. Both times the thing returns but the fee stays lost. A third time, wait: the whole loss stays (R18, R19).
- [ ] Give the CARD to `FAKE_RESULTS`: the Hand comes out of the panel, the Golden Window opens, and the Recap quotes the Promise (R21, R24).
- [ ] Give the CARD to `ACCOUNT_FROZEN` and let the Golden Window close: `POWER_BILL` does not come or withdraws, its Row is grey without penalty, `CUSTOMS_PARCEL` wants the Jar, and `FAKE_RESULTS` asks for the PASSBOOK.
- [ ] Close `FAKE_RESULTS` with X, and in another try ignore it: safe, no points. Press SCAMMER ALERT on the real Recap: no penalty (R23).
- [ ] Finish Day 1 with mouse only, then with touch only; in portrait the game pauses (R32). Run the checks for S1-S7.
- [ ] Someone who has not seen the game plays once without help. Write down: did they know how to alert and hand over within 10 seconds, can they say the truth rule (R12), did they compare before answering, did they give the CARD to `FAKE_RESULTS`, and can they retell the frozen account and the customs parcel (R35)?

If the last box shows a problem, fix that before starting T2. T2 cannot repair an unclear Day 1.

## T2: 16:15 FEATURE FREEZE

### Scope, in build order

Finish and deploy each step before starting the next, so that the public build is always complete. Every Day comes with its Rows, its Headline Scam and all Legit types it uses.

1. Fixes and number changes from the T1 playtest.
2. `?day=N` (`?day=1` always the hand-authored Day 1) and `?leak=` (R33). Needed for testing, judges and the video.
3. Day 2 with `PRIZE`, the CONTACTS Leak and `FAMILY_NEW_NUMBER`, then the CARD Leak, `PRIZE` B (IDCARD) and `ACCOUNT_FROZEN` B (Slip) (R3, R16, R17, R38).
4. The Run: next Day after the Recap, CLEANED_OUT (checked only when no Golden Window is open), best result saved, generated Day 1 after the first completed Run, mixed Days after the last built Headline Scam (R26, R27).
5. Tests over many seeds: truth rule (R7), support count (R3), fixed-strategy bots (R10).
6. Day 3 with `DIGITAL_ARREST` by VIDEO, `BANK_SUPPORT`, the `LOOKALIKE` level, and the PASSBOOK and IDCARD Leaks (R2, R16, R38).
7. Day 4 with `FAMILY_NEW_NUMBER` as headline and the `INSIDER` level (R39), then Day 5 with `TASK_JOB`.
8. `FAKE_TIP` as a second Inside Job variant, and the chance of one after Day 1 (R27).
9. CASE_FILES with saved progress (R28).
10. Daily Desk, 5 Days long, with the Daily Streak. The seed picks only from built Headline Scams (R29).
11. Days 6 to 14, one at a time in order. They are content rows on the same engine; if one needs new code, skip that part of it.
12. Polish: compare view for small screens (R40, SHOULD), remaining sounds, mute (R34), PROMISE buttons that label the Jar.

### Definition of done

- [ ] All T1 boxes still pass on the public URL.
- [ ] `?day=N` opens every built Day. Each Recap title names a different scam, and each Day has at least 2 genuine support Contacts (R3, R33, R38).
- [ ] The tests of step 5 pass.
- [ ] Lose CONTACTS to `PRIZE` and let the Golden Window close. A later Scam arrives as "Maa" or a friend, one Mismatch is still there, and the Recap names the Leak. After a 1930 rescue no Leak appears. Every `?leak=` value shows its changed Scam (R16, R17, R33).
- [ ] One Scam with a matching REF or FROM is met, and its Recap line says why it was still a Scam (R39).
- [ ] Alert on `BANK_SUPPORT`: False Alert (R3).
- [ ] A last-second 1930 saves a Run that would otherwise be Cleaned Out. Then play badly until Cleaned Out: Days survived and points are shown. Reload: the best result is still there. The next Run differs from Day 1 on (R26, R27).
- [ ] CASE_FILES shows exactly as many files as can be collected in this build; a new one is kept after reload (R28).
- [ ] The Daily Desk starts with the same Contacts in two browsers and ends after Day 5 (R29).
- [ ] Every built Inside Job variant can be alerted, closed and obeyed (R23), and none looks like a browser or system dialog (S2).
- [ ] The game can be muted and finished without sound (R34).
- [ ] If the compare view is built: on a phone in landscape it shows the ID Tag and its Row enlarged, without a verdict (R40).
- [ ] A second person who has not seen the game plays until Cleaned Out or stops. Note why they stopped.

## T3: STRETCH

Only when every T2 box is ticked and it is before the freeze, in this order: more texts and Twins for existing types; `FAKE_BADGE`, then `FAKE_RECONNECT` (needs a Slip on the Desk); share text (R30).

## CUT ORDER

Drop from the top and stop as soon as the rest fits.

### If T1 is late: postpone to T2

1. PROMISE buttons that label the Jar. The Promise itself stays.
2. All sound except the siren.
3. Costume falling off: swap to the striped sleeve without animation.
4. TITLE art: name and a start button.
5. Desk decoration and Item detail: flat labelled shapes.
6. Column highlight on the Check Sheet. The ID Tag and the Check Sheet themselves stay.
7. DAY_INTRO: show the truth rule on PROMISE instead.
8. PHONE keypad: keys only for now. It MUST return in T2, because touch players cannot call 1930 without it.

### If T2 is late: drop from the game

1. All of T3 and whatever is left of step 12.
2. Days from the end: Day 14 first, then 13, down to Day 6. Mixed Days follow the last built one.
3. Daily Desk: first the Daily Streak, then the whole mode.
4. CASE_FILES screen. The Recap keeps the Mismatch and gains one line on what to do.
5. `FAKE_TIP`: later Days then reuse `FAKE_RESULTS`.
6. The special behaviour of `DIGITAL_ARREST` (three presses). The type stays.
7. Day 5, then Day 4. `ONE_FIELD` Scams, which match in two fields, then carry R39.

After step 7 only the NEVER CUT floors are left. If those do not fit, report it to the user instead of cutting further.

### Rules for cutting

- T1 not complete at 14:45: start no T2 step, finish T1, and use the first list. The exact trigger times are in WHEN LATE in `docs/BUILD_PLAN.md`.
- 16:00: a T2 step or Day that does not work yet is removed, not finished. The time until 16:15 is for checking the public build.
- After 16:15: bug fixes only. No tier may add anything.
- A cut leaves no trace: no dead button, no Case File that cannot be collected, no "16 Case Files" or "14 scams" in the game, `docs/DEMO_VIDEO.md` or `docs/SUBMISSION.md` unless they are built.
- Never save time by weakening a safety rule, by making Legit and Scam look different, by dropping an ID Tag field, or by turning the answer into two buttons.

## UNRESOLVED

U2: weights of the judging criteria, prizes, team rules and AI-tool rules are UNKNOWN.
