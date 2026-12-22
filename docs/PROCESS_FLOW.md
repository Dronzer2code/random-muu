# PROCESS_FLOW.md

> **Changed on Dec 22 2026, 14:20 IST.** This document describes the first version (hands reaching out, 70-second timer), kept in the git history up to commit 2862d84. The published game is turn-based: one caller at a time, questions, papers, no clock. See `README.md` and `src/talk/`. The safety rules in `DECISIONS.md` still apply.

## PURPOSE

Defines how **WHO'S ASKING?** moves from state to state: the app, a Day, one Contact, one Item, the Golden Window, the Inside Job and Leaks, plus the expected result of every edge case. Used by the agents that write `src/core/`, `src/main.ts`, `src/input/input.ts` and `src/ui/screens.ts`, and as a test list.

## DEPENDENCIES

- `docs/DECISIONS.md` is canonical for names, numbers and rules. Numbers below are copied from it for reading; code takes them from `src/core/config.ts`.
- `docs/TRD.md` owns event names and types. This file describes events in glossary words only.
- `docs/GAME_DESIGN.md` owns every on-screen text. `docs/ART_AUDIO.md` owns look, motion and sound.

Short glossary: a **Contact** (Legit or Scam) is a **Hand** that comes out of a **Device** (PHONE or LAPTOP) toward an **Item**, a **Slip** or the **Jar**. Its **ID Tag** claims FROM, REF and ASKS. The **Check Sheet** has the real details, one **Row** per organization or person. **SCAMMER ALERT** answers "Scam" for the **Target**, **Hand Over** answers "Legit". **Got Past** opens the **Golden Window**, in which **1930** reverses the theft. A theft that stays creates a **Leak**. An **Inside Job** is a Scam that uses the game's own panel.

## DEFAULTS SET HERE

DECISIONS.md does not answer these points. Each default is the reading closest to it. Build them as written. If DECISIONS.md later says something else, it wins.

| Id | Default |
|---|---|
| F1 | **Clock.** It shows the seconds left and stops at 0:00 (= `DAY_TIME`, 70 s). RECAP opens 0.6 s after all of this is true: clock at 0:00, no Golden Window open, no reaction or withdrawal running |
| F2 | **Inside Job and Contacts.** The panel covers the LAPTOP screen with its ID Tag. So it opens only when no LAPTOP Contact is active and no Golden Window is open, otherwise it waits, and a due LAPTOP Contact waits until the panel is gone. PHONE Contacts go on. Ignored on a later Day, the panel withdraws after that Day's `DECIDE_TIME`, or at `DAY_TIME` if that is earlier |
| F3 | **No ring on a panel.** The Inside Job is the Target, but the lock-on ring is not drawn on it, because a ring would expose the fake. Tapping the panel or Tab makes it the Target again after a Device was tapped |
| F4 | **`FAKE_RECONNECT`.** The PHONE prints a Slip when this panel opens, because no Slip may be on the Desk |
| F5 | **A Scam re-aims.** If its Item is stolen by another Scam while it is reaching, it turns to the Jar, keeps its arrival time, and ASKS on its ID Tag changes to a money amount. At least one Mismatch MUST remain. It keeps wanting the Jar, also after a rescue |
| F6 | **Correct Hand Over.** In the rules the Item is home again at once. The drawing shows it in the Hand for up to 1.2 s, and it cannot be dragged during that time |
| F7 | **Money.** `GOT_PAST_FEE`, `FALSE_ALERT_COST` and `ERRAND_MISS_COST` are booked at once. The loss of the thing itself is booked when its Golden Window closes; until then the Jar shows it as pending. The Jar never goes below 0 |
| F8 | **Cleaned Out** goes from PLAYING straight to CLEANED_OUT, also in the middle of a Day. That screen lists who was really asking on this Day and unlocks its Case Files, because every scam must be explained |
| F9 | **Typing 1930.** The right digit moves on. A wrong digit sets progress to 0, except that a wrong 1 counts as the first digit. Progress also returns to 0 when a window opens and none was open before, so 1930 cannot be typed in advance |
| F10 | **Order inside one step.** Input is handled before time. An answer on the last possible frame counts |
| F11 | **Reactions.** After an answer the Device stays busy until the reaction is over (at most 1.6 s). The director plans the next Contact on that Device after it |
| F12 | **No resume.** A refresh ends the Run. Best result and Case Files are saved whenever RECAP or CLEANED_OUT opens, so finished Days are kept |
| F13 | **Daily Desk.** Offered on TITLE after the hand-authored Day 1 was completed once, because it has no teaching Day. The seed is fixed when the Run starts, also if midnight passes. The first finished Run of a date is that date's result; more tries are allowed and change nothing. After the Recap of Day 5 the CLEANED_OUT screen opens in a "finished" version: same results and buttons, but with the Items that are left |
| F14 | **Row marks.** A Row gets a mark only after an answer: done (Win on a Legit) or missed. A Row whose owner never contacts the player gets no mark and no hint. A Row is greyed out when its Legit Contact cannot come or withdraws |

## APP STATES

Paused is a flag inside PLAYING, not an app state. An Inside Job never changes the app state: while it is open the app is in PLAYING.

```mermaid
stateDiagram-v2
  [*] --> TITLE: page opened
  [*] --> DAY_INTRO: page opened with day=N or leak=...
  TITLE --> PROMISE: start, first visit
  TITLE --> DAY_INTRO: start or Daily Desk, return visit
  TITLE --> CASE_FILES: open Case Files
  CASE_FILES --> TITLE: back
  PROMISE --> DAY_INTRO: savings goal chosen
  DAY_INTRO --> PLAYING: start the Day
  PLAYING --> RECAP: Day over, not Cleaned Out
  PLAYING --> CLEANED_OUT: Jar at 0 or 4 Items stolen
  RECAP --> DAY_INTRO: next Day
  RECAP --> CLEANED_OUT: Daily Desk, after Day 5
  CLEANED_OUT --> DAY_INTRO: new Run
  CLEANED_OUT --> TITLE: back to title
  CLEANED_OUT --> CASE_FILES: open Case Files
  CASE_FILES --> CLEANED_OUT: back
```

| # | From | Trigger | Guard | To | Side effects |
|---|---|---|---|---|---|
| 1 | (load) | Page opened | No valid `day` or `leak` in the URL | TITLE | Load fonts and saved data. Blocked or broken storage: play without saving, no error shown |
| 2 | (load) | `?day=N` and/or `?leak=...` | N is a whole number of 1 or more; `leak` is one of the 4 names | DAY_INTRO of Day N; without `day`: a generated Day 1 | Fresh Run: `START_MONEY`, first preset as Jar label, all Items home and no Leaks, except the `leak` Item: gone, Leak active. DAY_INTRO shows the Promise line, because PROMISE is skipped. Best result and Daily Desk are not saved. Invalid values are ignored: row 1 |
| 3 | TITLE | Start pressed | First visit (Promise never seen) | PROMISE | Unlock audio |
| 4 | TITLE | Start pressed | Return visit | DAY_INTRO, Day 1 | Unlock audio, new seed, saved Jar label. Hand-authored Day 1 until it was completed once, then generated |
| 5 | TITLE | Daily Desk pressed | Offered (F13) | DAY_INTRO, Day 1 | Seed = local date `YYYY-MM-DD`, generated Day 1 |
| 6 | TITLE, CLEANED_OUT | Case Files pressed | | CASE_FILES | Remember where it was opened; back returns there |
| 7 | PROMISE | One of the 4 savings buttons | | DAY_INTRO, Day 1 | Label the Jar, save "Promise seen" and the choice, hand-authored Day 1 |
| 8 | DAY_INTRO | Click, tap, Enter or Space | Not a repeated key | PLAYING | Unlock audio if needed (row 2 path), build the Day, lay out the Check Sheet, clock at `DAY_TIME` |
| 9 | PLAYING | F1 conditions hold | Not Cleaned Out | RECAP | Days survived +1, unlock Case Files of all types met today, save best result, stop the clock tick. Title names today's Headline Scam |
| 10 | PLAYING | Jar at 0, or all 4 Items stolen | No Golden Window open | CLEANED_OUT | This Day does not count as survived. Save best result; in a Daily Desk Run also its result and the Daily Streak |
| 11 | RECAP | Next button, small X or key X | Open for at least 0.8 s | DAY_INTRO, Day + 1. Daily Desk after Day 5: CLEANED_OUT (finished) | Same Run: Jar, Items, Leaks, points and Streak carry over |
| 12 | RECAP | SCAMMER ALERT | | RECAP | The "this one is really us" line. No points, no cost, no jam |
| 13 | CLEANED_OUT | New Run pressed | | DAY_INTRO, Day 1 | New seed, Leaks cleared, money and Items reset, normal Run |
| 14 | PLAYING | Tab hidden, or window is portrait | | PLAYING, paused | Clock, reach, Golden Windows, jam and Inspect stop. Drag is cancelled, the Item goes home. Audio is suspended. Portrait shows "Turn your phone sideways." |
| 15 | PLAYING, paused | Click, tap or key | Tab visible and window landscape | PLAYING | Goes on from the same moment, no time is caught up. This first input only resumes. Until then a plain sheet covers Check Sheet, messages and ID Tags, so pausing gives no reading time |
| 16 | Any | Refresh | | As row 1 or 2 | The Run is lost (F12). Nothing of a Day in progress is saved |
| 17 | Any | M, or tap on the sound icon | | Same | Toggle mute and save it |

Losing keyboard focus without a hidden tab does not pause, so screen recording works.

## HOW A DAY IS BUILT

1. **Headline Scam.** Day 1: `ACCOUNT_FROZEN` and `CUSTOMS_PARCEL`. Day 2 to 14: the next one in the DECISIONS.md table, once or twice. Daily Desk: 5 picked by the seed. After Day 14: none, everything is mixed.
2. **Other Scams** come only from types already met, which means headlines of earlier Days. `?day=N` treats all headlines before Day N as met.
3. **Legit Contacts:** about half of the Day, at least 2 of them customer support. Types whose Item is stolen are left out.
4. **Check Sheet:** 3 to 5 Rows. One Row per Legit Contact; Scams copy names from it. One Row MAY belong to an owner who never contacts the player that Day.
5. **Mismatch level** by Day: OBVIOUS and ONE_FIELD from Day 1, LOOKALIKE from Day 3, INSIDER from Day 4. Leaks are applied last: REF, then FROM becomes a Match, at least one Mismatch stays.
6. **Inside Job:** always in the hand-authored Day 1, otherwise with a 50% chance.
7. **Check before the Day starts:** every normal Contact obeys the truth rule below and can finish before `DAY_TIME`, and there are never two on one Device.

## LIFE OF ONE CONTACT

```mermaid
stateDiagram-v2
  [*] --> Planned
  Planned --> NotComing: Legit and its Item is stolen
  Planned --> Reaching: arrival time and Device free
  state Reaching {
    [*] --> TagFaceDown
    TagFaceDown --> TagTurning: Inspect
    TagTurning --> TagFaceUp: 0.6 s later
    TagFaceUp --> TagFaceUp: tap a field, column highlighted
  }
  Reaching --> ScamAlerted: SCAMMER ALERT, is a Scam
  Reaching --> FalseAlert: SCAMMER ALERT, is Legit
  Reaching --> ScamGotIt: Hand Over, is a Scam
  Reaching --> ErrandDone: Hand Over of the asked thing, is Legit
  Reaching --> Reaching: wrong thing pushed back, is Legit
  Reaching --> ScamTookIt: Hand arrives, is a Scam
  Reaching --> ErrandMissed: Hand arrives, is Legit
  Reaching --> Withdrawn: clock at 0, or a Legit Hand's Item was stolen
  ScamGotIt --> GoldenWindow
  ScamTookIt --> GoldenWindow
```

The truth rule, as the player uses it:

```mermaid
flowchart LR
  A[Contact arrives] --> B[Inspect: ID Tag turns over]
  B --> C{Name on the Check Sheet?}
  C -- no --> S[SCAMMER ALERT]
  C -- yes --> D{FROM, REF and ASKS all equal to the Row?}
  D -- one is different --> S
  D -- all equal --> H[Hand Over]
```

The Inside Job is the exception: it has no ID Tag and no Row. The Promise is its check.

1. **Arrival.** The Device rings, pings or chimes by channel. Claimed name and message are readable at once, the ID Tag lies face down, the Hand appears, the Slip is printed if the Contact is about one (removed when that Contact is answered or withdraws). `DECIDE_TIME` starts now: 14 s on Day 1, minus 1 s per Day, minimum 8 s; MAIL and VIDEO +3 s.
2. **Inspect.** One tap turns the ID Tag over, it stays face up. The reach does not slow down.
3. **Compare.** A tap on FROM, REF or ASKS highlights that field in all Rows until another field is tapped or the Contact is answered. If the canvas is shown less than 500 px high, the tap also opens the enlarged view (`ART_AUDIO.md`). Time keeps running. The game never says whether something matches.
4. **Target.** The first arrival is the Target. When it is answered, the other active Contact becomes the Target. Tapping a Device or its Hand, or Tab, changes it. An Inside Job takes the Target when it opens.
5. **Answer.** Allowed at any time, also without Inspect. Final. All later input for this Contact is ignored.

| Outcome | Trigger | Money | Points and Streak | Thing | Reaction |
|---|---|---|---|---|---|
| Win on a Scam | SCAMMER ALERT | 0 | +100 + bonus, Streak +1 | Stays | Siren, Device snaps shut, costume falls off, striped sleeve |
| False Alert | SCAMMER ALERT | -5000 at once | Streak 0 | Stays. Row marked missed, without `ERRAND_MISS_COST` | "I was real" note, button jammed 4.0 s |
| Got Past, given | Hand Over of anything | -4000 at once, pending loss of the given thing | Streak 0 | Stolen | Grab, Golden Window |
| Win on a Legit | Hand Over of the asked thing | +1000, a given Jar amount is not deducted | +100 + bonus, Streak +1 | Back home within 1.2 s | Row marked done |
| Got Past, taken | Hand arrives | -4000 at once, pending loss of the wanted thing | Streak 0 | Stolen | Grab, Golden Window |
| Errand missed | Hand arrives | -2000 at once | Streak 0 | Stays | Hand drops and leaves, Row marked missed |

Bonus = 25 per Win in a row before this one, at most 100. A withdrawn Contact changes nothing and is still explained in the Recap. `DIGITAL_ARREST` needs 3 presses: the first two are counted on the Contact and are not an answer; the third is the answer.

## LIFE OF ONE ITEM

```mermaid
stateDiagram-v2
  [*] --> Home
  Home --> Dragged: pointer down
  Dragged --> Home: released outside a Hand, or pushed back
  Dragged --> InLegitHand: Legit Hand accepts
  InLegitHand --> Home: given back within 1.2 s
  Dragged --> Stolen: given to a Scam, or the Scam that wants it arrives
  Home --> Stolen: the Scam that wants it arrives
  Stolen --> Home: 1930 in time
  Stolen --> Lost: Golden Window closes, Leak set
  Lost --> [*]: gone for this Run
```

Fee and loss: every theft costs 4000 at once. When the window closes: CARD 8000, PASSBOOK 5000, Slip 10000, Jar 10000 whatever amount was asked, IDCARD and CONTACTS 0. Only the four Items create Leaks.

## GOLDEN WINDOW AND 1930

```mermaid
sequenceDiagram
  participant P as Player
  participant D as Desk
  participant F as PHONE keypad
  participant R as Run
  D->>R: Got Past: Streak 0, fee 4000 booked, loss pending
  D->>F: Golden Window opens, 8.0 s, digits 1930 shown big
  P->>F: 1, 9, 3, 0 by keyboard or taps
  alt complete in time
    F->>R: all pending losses cancelled, no Leak, no points
    R->>D: everything from all open windows flies home
    F->>P: operator line with "recovery is not guaranteed"
  else time is over
    D->>R: loss booked, Item lost, Leak set
    R->>R: check Cleaned Out when no window is open
  end
```

- The keypad works during the whole Day. Other Hands keep moving while the player types. With no open window, a complete 1930 only shows "Nothing stolen yet. Good."
- Each theft has its own 8.0 s. One 1930 call closes all windows that are open at that moment.

## INSIDE JOB IN THE HAND-AUTHORED DAY 1

Order of the Day: `COURIER_CODE` (Legit), `ACCOUNT_FROZEN` (Scam), `POWER_BILL` (Legit, LAPTOP), `CUSTOMS_PARCEL` (Scam), then the Inside Job at 58 s. Authoring rule: all four MUST be over at 50 s even without an answer, so that a Golden Window that opens then is closed at 58 s.

At 58.0 (clock 0:12) `FAKE_RESULTS` drops in with the same drawing, motion and sound as the real Recap and becomes the Target. The clock keeps running, and it ticks once per second from 0:10 on, as on every Day. Items can be dragged, button and X work. App state stays PLAYING.

| Case | Example, second by second | Then |
|---|---|---|
| **A. CARD given, time left** | 61.0 CARD dropped on the panel: Got Past, Streak 0, -4000, Golden Window until 69.0. 61.1 the Hand bursts out of the panel and closes on the CARD. 61.6 the Hand leaves through the hole, the torn panel falls away, the PHONE shows 1930. 64.0 the player completes 1930, CARD home at 64.5 | Clock runs on to 0:00 at 70.0, RECAP at 70.6 |
| **B. CARD given with seconds left** | 69.0 CARD dropped, -4000, Golden Window until 77.0. 70.0 clock at 0:00, the Day is held open. B1: 1930 complete at 74.0, CARD home at 74.5. B2: nothing typed, at 77.0 another -8000 and the CARD Leak | B1: RECAP at 75.1. B2: RECAP at 77.6 |
| **C. SCAMMER ALERT** | 60.0 pressed: Win, points, Streak +1. The panel snaps shut on the fingers, the paper front falls off, striped sleeve. 61.6 the Desk is clear | Clock runs on, RECAP at 70.6 |
| **D. Closed** with X | 60.0 the panel slides away in 0.25 s. No points, Streak unchanged | Clock runs on, RECAP at 70.6 |
| **E. Ignored** | 70.0 the panel withdraws by itself. Safe, no points | RECAP at about 70.9 |
| **F. Button still jammed** | After a late False Alert, presses do nothing until the 4.0 s are over. X works | As C or D |

Any other Item, a Slip or Jar coins dropped on the panel is also Got Past, with that thing's loss. The real RECAP uses the same header drawing. It differs only in what is true: the clock is at 0:00, it asks for nothing, and it lists every Contact of the Day with its Mismatch, including the Inside Job, with the Promise as the Tell. A player who now distrusts it and presses SCAMMER ALERT gets row 12.

## HOW A LEAK CHANGES LATER CONTACTS

A Golden Window closes with an Item in it → the Leak is set for the rest of the Run → Contacts already planned for this Day keep their ID Tags → the next Day is built with it: one Mismatch of the affected Scams becomes a Match (REF first, then FROM), at least one stays, and Leak text replaces base text → the Recap names the Leak when a Scam used it. A new Run clears all Leaks.

| Leak | Scams, from the next Day on | Legit Contacts that no longer come |
|---|---|---|
| CARD | Quote the last digits of the CARD. Scams that wanted it want the Jar | `POWER_BILL` |
| PASSBOOK | Bank Scams quote the exact Jar balance, read when the Contact arrives | `INSURANCE_SUPPORT`, `SALARY_FORM` (PASSBOOK) |
| IDCARD | `DIGITAL_ARREST` may appear before Day 3 and uses the ID | `BANK_SUPPORT`, `TELECOM_SUPPORT`, `HOSPITAL_DESK`, `JOB_INTERVIEW` |
| CONTACTS | `FAMILY_NEW_NUMBER` may appear before Day 4; Scams may arrive as "Maa" or a friend | `SALARY_FORM` and `MAA_CALL` (CONTACTS) |

## EDGE CASES

| # | Situation | Expected result |
|---|---|---|
| 1 | SCAMMER ALERT with no Contact and no panel | Button moves and clicks. No cost, no jam, Streak unchanged |
| 2 | SCAMMER ALERT while jammed, or Space held down | Jammed: dull click, no answer, not stored for later. Held Space counts once, also for `DIGITAL_ARREST` |
| 3 | Button jammed while a Scam's Hand arrives | Got Past as usual. The jam does not slow the reach. Only 1930 helps |
| 4 | Answer while the ID Tag is face down or turning | Counts normally. The Recap shows the three fields |
| 5 | Contact uses the name of a greyed-out Row, or of a Row that is already done | Only a Scam with a Mismatch can do this. The truth rule still decides |
| 6 | Target switched during a drag | The drag goes on. The Hand under the pointer at release receives the thing, not the Target. With two Hands there: the nearest palm center |
| 7 | SCAMMER ALERT during a drag | Applies to the Target. The drag goes on; released on the answered Hand, the Item goes home |
| 8 | Released next to a Hand, or pointer lost (window left, touch cancelled) | Item goes home. No answer |
| 9 | A second finger touches during a drag | It can press the button, the keypad or an ID Tag. It cannot start a second drag |
| 10 | The Scam's Hand arrives while its Item is being dragged | The Hand snatches it from the pointer. Drag cancelled, Got Past. Holding an Item does not protect it |
| 11 | A Legit Hand's time ends while its Item is being dragged | Errand missed. Release sends the Item home |
| 12 | Release into the Hand in the same step as the time ends | The Hand Over counts (F10) |
| 13 | `ACCOUNT_FROZEN` takes the CARD while `POWER_BILL` is reaching or planned | `POWER_BILL` withdraws or does not come, Row greyed out, no penalty. `CUSTOMS_PARCEL` wants the Jar if the CARD is not back when it arrives |
| 14 | A thing nobody asked for is given | To a Scam: Got Past with that thing's loss and Leak. To a Legit Hand: pushed back, goes home, no answer, no cost, time keeps running |
| 15 | Clock at 0:00 with a Contact active | It withdraws: no Win, no penalty, Row greyed out if Legit. An open Inside Job withdraws too, also with an Item in the drag: release sends the Item home, safe |
| 16 | X pressed at 70.7 for a fake panel that is already gone | The real Recap ignores X, tap and next for its first 0.8 s |
| 17 | Inside Job open, PHONE Contact active | Button goes to the Inside Job. After a tap on the PHONE or its Hand it goes to the Contact |
| 18 | Inside Job wants an Item that is gone | It names the next one in the order CARD, PASSBOOK, IDCARD, CONTACTS. All gone cannot happen (Cleaned Out) |
| 19 | Two Golden Windows open | Each has its own time. One 1930 brings both things back. If the first closes, only its loss is booked |
| 20 | 1930 typed with a wrong digit | Progress 0, short shake, no other cost. 1-9-9-3-0 fails, 1-1-9-3-0 works |
| 21 | Last digit in the same step as the window closes | Rescue counts (F10) |
| 22 | 1-9-3 typed before the theft, then 0 | Not a rescue: progress was set to 0 when the window opened |
| 23 | All Items gone, one still in an open window | Not Cleaned Out yet. Rescue: the Run goes on. Window closes: CLEANED_OUT |
| 24 | Jar reaches 0 (fee or False Alert) while a window is open | New Contacts stop. When the window has closed or 1930 is done, the Jar is checked again; still 0: CLEANED_OUT |
| 25 | `DIGITAL_ARREST` at 2 of 3 presses when its time runs out | Got Past: the PASSBOOK is taken. Started presses count for nothing |
| 26 | `DIGITAL_ARREST`: Target switched after 1 press, or button jammed | The count stays on that Contact and goes on later. Presses during a jam are not counted |
| 27 | Contact due while its Device is busy | It waits. If the rest of the Day is too short for its full time, it does not arrive, without cost. An Inside Job with less than 5 s left is dropped too |
| 28 | Very long frame (slow device) | One step handles at most 0.1 s of game time. The game slows down instead of skipping an arrival |

## VALIDATION

- [ ] Every transition row was done once in a browser; rows 14 to 16 in the middle of a Day with a Contact active.
- [ ] Vitest covers the six outcomes, the truth rule for every generated normal Contact over many seeds (with and without each Leak), F5, F7 to F10, and edge cases 3, 10, 12, 13, 15, 17 to 25.
- [ ] Inside Job cases A to F were each played once with `?day=1`.
- [ ] A Day 1 without any input ends in RECAP or CLEANED_OUT and not in a stuck state.
