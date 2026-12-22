# BUILD_PLAN.md

> **Changed on Dec 22 2026, 14:20 IST.** This document describes the first version (hands reaching out, 70-second timer), kept in the git history up to commit 2862d84. The published game is turn-based: one caller at a time, questions, papers, no clock. See `README.md` and `src/talk/`. The safety rules in `DECISIONS.md` still apply.

## PURPOSE

Work packages, timeline, ownership and go/no-go rules for building **WHO'S ASKING?** with parallel AI subagents on Dec 22 2026. Hard deadline 18:00 IST.

One agent is the **LEAD**: it starts the packages, makes all commits and deploys, and talks to the user. Every other agent is a package agent and owns only the files listed in its package.

## DEPENDENCIES

| Document | Used here for |
|---|---|
| `docs/DECISIONS.md` | Names, numbers, file table, checkpoints. Wins every conflict |
| `docs/TRD.md` | Module contracts (exported functions and types), npm scripts, deploy workflow, URL params `?day=N`, `?leak=...`, `?seed=...`, `?debug=1`, test file locations |
| `docs/MVP.md` | Tiers T1 (14:45) and T2 (16:15) with their definitions of done, T2 build order, NEVER CUT list, cut order |
| `docs/PRD.md` | Requirement ids (R...) |
| `docs/GAME_DESIGN.md` | Contact texts, Days, Tells, Case File texts |
| `docs/PROCESS_FLOW.md` | App states and player flow |
| `docs/ART_AUDIO.md` | Look, motion, sound |
| `docs/DEMO_VIDEO.md`, `docs/SUBMISSION.md` | Wave 4 |

If a script name, test path or signature in this file differs from `TRD.md`, `TRD.md` wins.

## CURRENT STATE (13:50 IST)

- `D:\Web\larpathon` is a git repository on branch `main` with no commits. No code exists. Remote `origin` is https://github.com/Dronzer2code/random-muu; the user confirmed that it is public and was created after 11:45 IST Dec 22 2026 (U3 resolved).
- Node v26 and npm 11 are installed. `gh` CLI and `ffmpeg` are not installed.
- Expected GitHub Pages address, derived from `origin`: `https://dronzer2code.github.io/random-muu/`. Renaming the repository changes this address, so it SHOULD NOT be renamed after the first deploy.

## TIMELINE

Agents write a package in minutes. The slow parts are the user's playtesting, tuning, recording, editing and upload, so all slack is placed there. Waves start as soon as the previous one is done, not at a clock time. The times below are the LATEST acceptable end.

| Latest end | Wave | Who | Result |
|---|---|---|---|
| 14:05 | 0 Foundation | LEAD or one agent, sequential | Project compiles, stubs exist, placeholder page on a public URL |
| 14:20 | 1 Modules | 6 agents in parallel | All modules written, own checks pass |
| 14:40 | 2 Integration | One agent | Day 1 playable in a real browser, deployed |
| **14:45** | Checkpoint | LEAD + user | GO/NO-GO 1 |
| 16:00 | 3 Playtest and extend | User + LEAD + up to 4 agents | Numbers tuned, Leaks, Days 2 to 14 each with a new Headline Scam, Case Files, Daily Desk |
| **16:00** | Checkpoint | LEAD + user | GO/NO-GO 2 |
| **16:15** | FEATURE FREEZE | LEAD | GO/NO-GO 3, bug fixes only |
| 17:10 | 4 Video | User | Video edited and uploaded |
| 17:20 | 4 Submit | User | Devpost submitted |
| 18:00 | Hard deadline | | 40 minutes of slack, MUST NOT be planned for features |

```mermaid
flowchart LR
  W0[Wave 0 foundation] --> A[W1-A rules]
  W0 --> B[W1-B content]
  W0 --> C[W1-C desk drawing]
  W0 --> D[W1-D hands and panels]
  W0 --> E[W1-E screens and input]
  W0 --> F["W1-F audio, save, share"]
  A & B & C & D & E & F --> W2["Wave 2 main.ts, browser run, fixes"]
  W2 --> G1{"14:45"} --> W3["Wave 3 playtest, extend"] --> G2{"16:00"} --> FZ{"16:15 freeze"} --> W4["Wave 4 video, submit"]
```

### Core mechanic every agent must know

Every Contact carries an ID Tag with FROM, REF and ASKS. The Check Sheet on the Desk shows the real details, one Row per organization or person. **Truth rule:** name on the Check Sheet AND all three fields Match = Legit. Anything else = Scam. The player compares; the game never says whether a field matches. This rule decides the types in Wave 0, the data in W1-B, the drawing in W1-C and the input in W1-E, so it is protected by a **content validation test** (W1-B).

### Rule questions during the build

If two rules collide, package agents MUST NOT decide it separately: the LEAD decides or asks the user, writes the answer into `DECISIONS.md`, and tells all running agents.

Known collision, to be handled in the data: no Scam may ever show a 1600 number, but `INSIDER` and a FROM field that becomes a Match through a Leak would give a bank Scam the bank's real 1600 number. Until `DECISIONS.md` says otherwise: `INSIDER` is never used with the bank's Row, and for bank Scams on the PHONE a Leak changes REF only.

### Fresh start for tests and recording

`?day=1` always opens the hand-authored Day 1. The complete first-time path with TITLE and PROMISE, and the first Run of a playtester, need a NEW incognito window with all other incognito windows closed first, because they share their storage. Without this, a second Run gets a generated Day 1 that may have no Inside Job.

### User tasks (agents cannot do these)

| Latest | Task |
|---|---|
| 14:05 | GitHub in the browser: repository Settings > Pages > Build and deployment > Source = the option `TRD.md` requires ("GitHub Actions" when a workflow file deploys) |
| 14:05 | Complete the GitHub sign-in window if the first `git push` opens one |
| 14:45 | Film the opening shot for the video, about 5 minutes, one person with a phone (`DEMO_VIDEO.md`, version A). It does not need the game, so it fits into Wave 1 or 2 |
| 15:00 | Rest of U2: open the Devpost page signed in, read weights, prizes, team rules, AI-tool rules and video rules, tell the LEAD. Create the Devpost draft at the same time to see its fields |
| 14:45-16:00 | Playtests, with at least one person who has not seen the game |
| 16:15-17:20 | Record, edit, upload, submit |

## RULES FOR EVERY PACKAGE

Package agents MUST:

1. Read `docs/DECISIONS.md` and `docs/TRD.md` fully before writing, then the package's own docs.
2. Edit only the files owned by the package. A needed change elsewhere is reported to the LEAD, not made.
3. Keep the exported names and signatures from `TRD.md` and the Wave 0 stubs. Other agents are writing against them at the same time.
4. Take every number from `src/core/config.ts`. No tunable number is typed anywhere else.
5. Keep `src/core/` and `src/data/` free of DOM access, `Math.random()` and `Date.now()`. Random values come from `src/core/rng.ts`.
6. Follow the SAFETY RULES in `DECISIONS.md`: no text input except the digits 1930, no network requests, fictional names only, `.example` domains only, no accent jokes.
7. Keep the truth rule without exceptions, and never let the interface say or hint whether a field matches.
8. Never let a real interface text ask for a desk Item. This also applies to tutorial hints: a hint like "Drag your card into the Hand" breaks the Promise. A hint explains the action ("To give something, drag it into the Hand"), and only the Contact asks for the Item.
9. Never give a Scam a different Hand, ID Tag style, Sleeve, sound, speed or animation before the answer is locked in.
10. Not run `git`, `npm install` or `npm run build`, and not start a dev server, during Waves 1 and 3. Several agents share one working folder.
11. Do everything that `MVP.md` lists for T1 first. T2 parts of a module MAY be written in Wave 1, but they MUST NOT delay T1 or be reachable in the T1 build.
12. Finish with at most 10 lines: files written, done-check result, deviations from `TRD.md`, open problems. No report files.

If a contract detail is missing or two documents disagree, the agent picks the reading closest to `DECISIONS.md`, marks the place in the code with `// GAP:`, continues, and reports it. It does not wait.

### Type check during parallel work

Other packages may be half written, so each agent checks only its own files (Bash):

```bash
cd /d/Web/larpathon && npx tsc --noEmit 2>&1 | grep -E "^(<own file 1>|<own file 2>)" || echo OWN FILES CLEAN
```

### Commits and deploys (LEAD only)

- Small commits, one per finished package or fix: `git add <package files>` then commit. Never `git add -A`.
- MUST NOT commit: secrets, tokens, `.env*`, `node_modules/`, `dist/`, real screenshots of scam messages, video files. The repository is public, including `docs/`.
- `LARPATHON Problem Statement.pdf` belongs to the organizers and SHOULD stay out of the repository.
- Before every push: `npm run build` and `npm test` pass (this includes the content validation test), and `git diff --cached --name-only` lists nothing from the MUST NOT list.
- After every deploy that was played through without a fault: `git tag good-HHMM && git push origin good-HHMM`. This is the rollback point.
- Rollback: `git revert` of the bad commits, or `git checkout good-HHMM -- src index.html` and a new commit. No force push.
- `gh` is not installed. Repository visibility, Pages and Actions settings are changed by the user in the browser. The result of a workflow run is read on the repository's Actions page or by opening the public URL.
- If GitHub rejects a push because the login lacks the `workflow` permission, the user signs in again. If that takes more than 5 minutes, use the fallback host.

### Fallback host

If the public URL does not work by 14:30: the user drags `dist/` onto https://app.netlify.com/drop and claims the site in a Netlify account, because unclaimed sites are removed. Second fallback: a zip of `dist/` on itch.io as an HTML game. The GitHub repository stays the code submission in every case.

## WAVE 0: FOUNDATION (one agent, sequential)

**Owned files:** `package.json`, lockfile, `tsconfig.json`, `vite.config.ts`, `index.html`, `.gitignore`, the deploy workflow named in `TRD.md`, `README.md`, `src/core/types.ts`, `src/core/config.ts`, a placeholder `src/main.ts`, and a STUB for every other file in the `DECISIONS.md` file table.

**Docs to read:** `DECISIONS.md`, `TRD.md`, the README text in `SUBMISSION.md`.

**Inputs:** `origin`, Pages enabled by the user.

**Outputs:**
- Strict TypeScript + Vite + Vitest project with `base: './'`, and `@fontsource` packages for Baloo 2 and Kalam as the only runtime dependencies.
- `types.ts` complete, including the GameEvent union, Row (NAME, FROM, REF, MAY ASK FOR), ID Tag (FROM, REF, ASKS), the Mismatch levels `OBVIOUS`, `ONE_FIELD`, `LOOKALIKE`, `INSIDER`, and the 15 Headline Scam and 14 Legit ids. `config.ts` with every number from `DECISIONS.md` under its exact name.
- Stubs that export every function of the `TRD.md` contracts with the final signature and an empty or minimal body, so that the whole project compiles before Wave 1.
- A page that shows the title, live on the public URL.

**Done-check:**

```bash
cd /d/Web/larpathon && npx tsc --noEmit && npm run build && npm test && git status --short
curl -s -o /dev/null -w "%{http_code}\n" <PUBLIC_URL>   # expect 200
```

If Pages is not enabled yet, Wave 1 starts anyway. Deployment is then solved in parallel by the LEAD.

**Prompt:**

```text
You build the foundation of a 2D web game in D:\Web\larpathon. Read docs\DECISIONS.md, docs\TRD.md and docs\BUILD_PLAN.md (sections RULES FOR EVERY PACKAGE and WAVE 0) completely before writing.
Create exactly the Wave 0 files: project config, index.html, .gitignore, deploy workflow, README.md (text from docs\SUBMISSION.md), src/core/types.ts, src/core/config.ts, a placeholder src/main.ts, and a compiling stub for every other file in the DECISIONS.md file table, with the exact exported signatures from TRD.md. Six agents will fill the stubs in parallel, so the signatures must be complete and final. The Check Sheet (Rows) and the ID Tag are the core mechanic: their types must be right from the start. Copy every number from DECISIONS.md into config.ts under its exact name.
You may run npm install, git commit and git push to origin main for this wave. Follow the commit rules in BUILD_PLAN.md: no secrets, no git add -A, no PDF.
Done when the WAVE 0 done-check passes. If the public URL is not live because GitHub Pages is not enabled, say so and stop there; do not look for other hosting.
Reply in at most 10 lines: public URL and its HTTP status, contracts you had to complete yourself, problems.
```

## WAVE 1: MODULES (6 agents in parallel)

All six start in one message after Wave 0. Ownership is exclusive:

| Package | Owned files |
|---|---|
| W1-A RULES | `src/core/contacts.ts` (ID Tag turning, tapped field), `src/core/theft.ts`, `src/core/sim.ts`, `src/core/score.ts`, and their test files |
| W1-B CONTENT | `src/core/rng.ts`, `src/core/director.ts`, `src/data/scams.ts`, `src/data/legit.ts`, `src/data/days.ts`, `src/data/cases.ts`, `src/data/lines.ts`, and their test files including the content validation test |
| W1-C DESK | `src/render/renderer.ts`, `src/render/desk.ts` (Check Sheet), `src/render/devices.ts` (ID Tags of both Devices) |
| W1-D HANDS | `src/render/hands.ts`, `src/render/panels.ts` |
| W1-E SCREENS | `src/ui/screens.ts`, `src/ui/ui.css`, `src/input/input.ts` (taps on the ID Tag, its fields and the CARD) |
| W1-F SOUND-SAVE | `src/audio/audio.ts`, `src/save/save.ts`, `src/share/share.ts` |

If `TRD.md` places the Check Sheet or the ID Tag drawing in another file of the W1-C group, `TRD.md` wins; the owner stays W1-C.

Nobody in Wave 1 edits `types.ts`, `config.ts`, `main.ts`, `index.html` or `package.json`.

### W1-A RULES

- **Docs:** `DECISIONS.md` (RULES AND NUMBERS), `TRD.md`, `PROCESS_FLOW.md`.
- **Inputs:** `types.ts`, `config.ts`, stub signatures of `rng.ts` and `director.ts`.
- **Outputs:** the pure step function with arrival, reach, Inspect (ID Tag turns over after `INSPECT_TIME`), tapped field and highlighted column, Target, SCAMMER ALERT, Hand Over, Got Past, Golden Window, 1930, Leaks, losses, points, streak, Recap data, Cleaned Out, and the Inside Job as a Scam that can be alerted, obeyed or closed.
- **Done-check:** own files clean, and `npx vitest run contacts theft sim score` passes.

```text
Implement the game rules of WHO'S ASKING? in D:\Web\larpathon. Read docs\DECISIONS.md, docs\TRD.md, docs\PROCESS_FLOW.md and docs\BUILD_PLAN.md (RULES FOR EVERY PACKAGE, W1-A). You own only src/core/contacts.ts, theft.ts, sim.ts, score.ts and their test files. Replace the stubs, keep the signatures, no DOM.
Checking works like this: Inspect turns the ID Tag over after INSPECT_TIME and shows FROM, REF and ASKS; tapping a field highlights that column of the Check Sheet. The state never contains a "this field matches" result that the drawing could show before the answer.
Write tests for Inspect and the highlighted column, each cell of the answer table in DECISIONS.md (Scam/Legit x SCAMMER ALERT/Hand Over/no answer), the exact money and point changes, the button jam, the streak bonus cap, GOT_PAST_FEE charged at once and never refunded, 1930 inside GOLDEN_WINDOW (thing back, no Leak, no points, streak stays 0) and outside it, 1930 with no window open, the Day not ending while a window is open, a Leak only when 1930 was missed, the Jar as replacement target when the Item is gone, a Legit Hand pushing back a wrong thing and giving a right Item back, a Legit Hand withdrawing without a penalty when its Item is stolen while it is reaching, Jar amounts for a Legit Contact not being deducted, open Contacts and an open Inside Job withdrawing at DAY_TIME without a penalty, DIGITAL_ARREST needing 3 presses, Cleaned Out by Jar 0 and by 4 stolen Items but only when no Golden Window is open, and the Inside Job becoming the Target, alerted, obeyed, ignored and closed with X.
Done-check: own files clean in tsc, and "npx vitest run contacts theft sim score" passes. Do not run git, npm install or a build. Reply in at most 10 lines with the test result and any rule that DECISIONS.md leaves open.
```

### W1-B CONTENT

- **Docs:** `DECISIONS.md` (Checking the details, Leaks, Days, Headline Scams, Legit types, SAFETY RULES), `GAME_DESIGN.md` (all texts), `TRD.md`.
- **Inputs:** `types.ts`, `config.ts`.
- **Outputs:** seeded random; the Check Sheet Rows, Contacts, ID Tags, Leak texts and Case Files for **Days 1 to 5**; the Day builder for all Days; reaction lines; the content validation test. Day 1 is written first and MUST be complete before any later Day. Days 6 to 14 belong to W3-E.
- **Done-check:** own files clean, and `npx vitest run rng director data` passes.

**Content validation test** (in the test files of `src/data/`, run alone with `npx vitest run data`). It checks every Contact variant, with and without each Leak:

- Every Legit Contact: its name is on the Check Sheet of that Day and FROM, REF and ASKS all Match its Row.
- Every Scam: its name is not on the Check Sheet, or at least one field is a Mismatch. With the Leak text active, at least one Mismatch remains.
- The Mismatch level fits the Day: Day 1 only `OBVIOUS` and `ONE_FIELD`, `LOOKALIKE` from Day 3, `INSIDER` from Day 4. A `LOOKALIKE` never differs only by l/1 or O/0.
- No Scam shows a 1600 number. No Legit CALL or VIDEO asks for the CARD, the PASSBOOK or a payment OTP.
- Phone numbers are masked, addresses and links end in `.example`, no code that forwards calls appears.
- 3 to 5 Rows per Day, every line at most 90 characters, every Contact asks for exactly one thing.
- Each built Day has its own Headline Scam in the order of the table, never repeated, once or twice on its Day; its other Scams were met on earlier Days (exception: `FAMILY_NEW_NUMBER` after the CONTACTS Leak, `DIGITAL_ARREST` after the IDCARD Leak).
- Contacts per Day as in `DECISIONS.md`, about half Legit, at least 2 customer support. For the hand-authored Day 1 the exact list in `DECISIONS.md` counts.
- Every Scam type that is built has a Case File.

```text
Write the content and the Day builder of WHO'S ASKING? in D:\Web\larpathon. Read docs\DECISIONS.md, docs\GAME_DESIGN.md, docs\TRD.md and docs\BUILD_PLAN.md (RULES FOR EVERY PACKAGE, W1-B). You own only src/core/rng.ts, src/core/director.ts, src/data/scams.ts, legit.ts, days.ts, cases.ts, lines.ts and their test files. Replace the stubs, keep the signatures, no DOM.
The core of the game is comparing: every Contact has an ID Tag (FROM, REF, ASKS), the Check Sheet has the real Rows. Legit = name on the sheet and all three fields Match. Scam = anything else. No exceptions.
Write the content validation test described in BUILD_PLAN.md W1-B FIRST, then the data. Take texts from GAME_DESIGN.md word for word. Order: Day 1 (COURIER_CODE, ACCOUNT_FROZEN, POWER_BILL, CUSTOMS_PARCEL, then FAKE_RESULTS at 58 s), then Days 2 to 5, then their Case Files. Do not write Days 6 to 14; another package does.
Further tests: same seed and Leaks give the same Day; the authored Day 1 matches its schedule and overlaps at most once; later Runs get a generated Day 1 of the same size; never two Contacts on one Device at once; no Legit Contact arrives for an Item that is already stolen; the Daily Desk picks 5 Headline Scams by seed from the types that are built.
Done-check: own files clean in tsc, and "npx vitest run rng director data" passes. Do not run git, npm install or a build. Reply in at most 10 lines with the test result and every text in GAME_DESIGN.md that breaks a rule.
```

### W1-C DESK

- **Docs:** `DECISIONS.md` (LAYOUT, LOOK AND SOUND), `ART_AUDIO.md`, `TRD.md`.
- **Inputs:** state types, layout numbers.
- **Outputs:** canvas setup and scaling (1280x720 logical, landscape, sharp on high-density screens), draw order, desk, Items, Jar with fill level, Slips, red button with pressed and jammed states, top strip, the Check Sheet with NAME, FROM, REF, MAY ASK FOR and a highlighted column, greyed-out Rows, PHONE with keypad, LAPTOP, Contact lines, ID Tags face down, turning and open, lock-on ring, Golden Window display.
- **Done-check:** own files clean. Visual check happens in Wave 2.

```text
Draw the desk of WHO'S ASKING? on Canvas 2D in D:\Web\larpathon. Read docs\DECISIONS.md, docs\ART_AUDIO.md, docs\TRD.md and docs\BUILD_PLAN.md (RULES FOR EVERY PACKAGE, W1-C). You own only src/render/renderer.ts, desk.ts and devices.ts. Replace the stubs, keep the signatures. Another agent writes hands.ts and panels.ts at the same time; call them only through the TRD.md signatures.
Everything is drawn in code with the DECISIONS.md positions and colors. The Check Sheet and the ID Tags are what the player reads most: at least 15 px at 1280x720, the three fields in the same order and the same type as the columns of the Check Sheet, so that comparing is quick. A tapped field highlights its column; nothing may show whether it matches. Text must stay readable when the canvas is shown at 960x540. Drawing reads the state and never changes it. The Golden Window with the digits 1930 must be impossible to miss.
Done-check: own files clean in tsc. Do not run git, npm install, a build or a dev server. Reply in at most 10 lines.
```

### W1-D HANDS

- **Docs:** `DECISIONS.md` (THE IDEA, answer table, Days, LAYOUT, LOOK AND SOUND), `ART_AUDIO.md`, `GAME_DESIGN.md` (Recap and Inside Job texts), `TRD.md`.
- **Inputs:** state types, reach progress.
- **Outputs:** Hands from both Devices with Sleeves, reach, grab, push-back, snapped and exposed striped sleeve, "I was real" note, the Hand bursting out of a panel; the real Recap (title "Today's scam: ...", one line per Contact with the field that did not match) and the 4 Inside Job variants through one shared drawing function.
- **Done-check:** own files clean. Visual check happens in Wave 2.

```text
Draw the Hands and the panels of WHO'S ASKING? on Canvas 2D in D:\Web\larpathon. Read docs\DECISIONS.md, docs\ART_AUDIO.md, docs\GAME_DESIGN.md, docs\TRD.md and docs\BUILD_PLAN.md (RULES FOR EVERY PACKAGE, W1-D). You own only src/render/hands.ts and src/render/panels.ts. Replace the stubs, keep the signatures.
The Hands are the stars: big, expressive, slightly too long. LAPTOP Hands come down out of the lower screen edge, PHONE Hands come out to the left. hands.ts must not read whether a Contact is Legit or Scam before the answer is locked in. The real Recap header and the FAKE_RESULTS panel must come from the same drawing function, so they are pixel-identical. Red-and-white stripes appear only on exposed scammers.
Done-check: own files clean in tsc. Do not run git, npm install, a build or a dev server. Reply in at most 10 lines.
```

### W1-E SCREENS

- **Docs:** `DECISIONS.md` (Controls, App states, SAFETY RULES), `PROCESS_FLOW.md`, `GAME_DESIGN.md` (screen texts), `TRD.md`.
- **Inputs:** hit areas and layout numbers from `TRD.md`.
- **Outputs:** DOM screens TITLE, PROMISE, CASE_FILES; one input layer that turns pointer, touch and keyboard into game input, including taps on the ID Tag, on each of its three fields and on the CARD.
- **Done-check:** own files clean, and no `<input>`, `<textarea>`, `contenteditable` or `prompt(` in them.

```text
Build the DOM screens and the input layer of WHO'S ASKING? in D:\Web\larpathon. Read docs\DECISIONS.md, docs\PROCESS_FLOW.md, docs\GAME_DESIGN.md, docs\TRD.md and docs\BUILD_PLAN.md (RULES FOR EVERY PACKAGE, W1-E). You own only src/ui/screens.ts, src/ui/ui.css and src/input/input.ts. Replace the stubs, keep the signatures.
Input uses Pointer Events for mouse and touch, converts to the 1280x720 logical canvas, separates tap from drag, and prevents page scrolling (Space, Tab, touch). Tapping an ID Tag turns it over, tapping one of its fields highlights the column, and the fields need touch areas that a finger can hit. Keys: Space, Tab, 1, 9, 3, 0, X, M. Keys must not fire twice when a DOM button has focus. A drag that leaves the window must end cleanly. The PROMISE screen shows the exact Promise text and the 4 preset savings buttons. No text fields anywhere. In portrait the game pauses and shows "Turn your phone sideways."
Done-check: own files clean in tsc, and a grep for <input, <textarea, contenteditable and prompt( in your files finds nothing. Do not run git, npm install, a build or a dev server. Reply in at most 10 lines.
```

### W1-F SOUND-SAVE

- **Docs:** `ART_AUDIO.md`, `DECISIONS.md` (LOOK AND SOUND, Daily Desk, SAFETY RULES), `TRD.md`.
- **Inputs:** GameEvent union.
- **Outputs:** synthesized sounds per GameEvent with mute; versioned localStorage for best result, Day 1 completed once, collected Case Files, Daily Streak and mute; share text.
- **Done-check:** own files clean, and no `fetch(`, `XMLHttpRequest`, `WebSocket`, `sendBeacon` or `new Audio(` in them.

```text
Write sound, saving and sharing for WHO'S ASKING? in D:\Web\larpathon. Read docs\DECISIONS.md, docs\ART_AUDIO.md, docs\TRD.md and docs\BUILD_PLAN.md (RULES FOR EVERY PACKAGE, W1-F). You own only src/audio/audio.ts, src/save/save.ts and src/share/share.ts. Replace the stubs, keep the signatures.
All sound is synthesized with Web Audio and starts only after the first user gesture. Sounds before the answer must be identical for Legit and Scam. Saving must survive blocked or corrupt localStorage without an error: the game then runs unsaved. The share text contains the result and the game link only, uses the clipboard or the browser share sheet, and sends nothing by itself.
Done-check: own files clean in tsc, and a grep for fetch(, XMLHttpRequest, WebSocket, sendBeacon and new Audio( in your files finds nothing. Do not run git, npm install, a build or a dev server. Reply in at most 10 lines.
```

### After Wave 1 (LEAD)

Run `npx tsc --noEmit && npm test`, commit package by package, start Wave 2. If one package is not done by 14:20, start Wave 2 with its stub and let that agent finish.

## WAVE 2: INTEGRATION (one agent)

**Owned files:** `src/main.ts`, plus every other file under `src/` for fixes, because Wave 1 is finished.

**Docs to read:** `TRD.md`, `PROCESS_FLOW.md`, `MVP.md`, `DECISIONS.md`.

**Outputs:** bootstrap, fixed-step loop, app state machine, URL params, events connected to sound and drawing, Day 1 playable in a real browser and deployed.

**Browser runs that MUST be done** (with any browser tool the session has; the canvas is checked by screenshot, errors by the console):

1. First-time path: TITLE → PROMISE → DAY_INTRO → PLAYING → RECAP → next DAY_INTRO.
2. Perfect Day 1, with every ID Tag turned over and compared: Hand Over to `COURIER_CODE`, SCAMMER ALERT on `ACCOUNT_FROZEN`, Hand Over of the CARD to `POWER_BILL` (it comes back), SCAMMER ALERT on `CUSTOMS_PARCEL`, SCAMMER ALERT on the Inside Job.
3. Bad Day 1: False Alert with a jammed button, a Contact left unanswered, Got Past followed by 1930 in time, Got Past without 1930.
4. Inside Job obeyed: the Hand bursts out, 1930 still works, the Day ends afterwards.
5. 1930 on the keyboard and on the PHONE keypad.
6. Window at 1280x720 and at 844x390 (phone, landscape), with touch input. On the phone size, check by screenshot whether the Check Sheet and the ID Tags can still be read: 15 px becomes about 8 px there. Report the result.
7. The public URL, not only the local server.

**Done-check:**

```bash
cd /d/Web/larpathon && npx tsc --noEmit && npm test && npm run build && npx vite preview
```

plus all 7 runs with no console error, plus the deployed version showing the latest commit.

```text
Integrate WHO'S ASKING? in D:\Web\larpathon. Read docs\DECISIONS.md, docs\TRD.md, docs\PROCESS_FLOW.md, docs\MVP.md and docs\BUILD_PLAN.md (RULES FOR EVERY PACKAGE, WAVE 2). All modules in src/ are written; nobody else edits them now. Write src/main.ts and fix any module where the parts do not fit.
Then run the game in a real browser and do the 7 browser runs listed in WAVE 2. Look at screenshots, read the console, fix what is broken, repeat. Do not call it done from tests alone. Priority: Day 1 end to end including Got Past, 1930 and the Inside Job; everything else later. Do not add features and do not change numbers in config.ts except to fix a wrong copy from DECISIONS.md.
You may run npm scripts and a local server. Commit in small steps and push to origin main following the commit rules, then check the public URL.
If you have no browser tool, say so at once instead of claiming the runs were done.
Reply in at most 12 lines: result of each of the 7 runs, public URL, known bugs.
```

## GO/NO-GO 1: 14:45

GO only if the T1 definition of done in `MVP.md` passes on the public URL in an incognito window. If time is short, these are the deciding points:

- Day 1 runs from TITLE to RECAP.
- The check works on every Contact: the ID Tag turns over, its three fields can be compared with the Check Sheet, and the truth rule holds (`npx vitest run data` passes).
- SCAMMER ALERT, Hand Over, False Alert, Got Past, 1930 and the Inside Job each work once.
- No console errors.

| Result | Action |
|---|---|
| GO | Tag `good-1445`, start Wave 3 with playtest 1 |
| Works locally, URL broken | LEAD fixes only the deploy. Fallback host at once. The user starts playtest 1 on the local build (`npx vite preview`) |
| One mechanic broken | No Wave 3 package starts. Fix, repeat the check every 10 minutes |
| Still NO-GO at 15:15 | Apply the first list in CUT ORDER of `MVP.md` ("If T1 is late") from the top until Day 1 works. No T2 step starts before that |

## WAVE 3: PLAYTEST AND EXTEND (14:45-16:00)

**Playtest 1 comes first.** One person who has not seen the game plays the public URL. The tester gets no explanation, and the user only watches and notes:

1. Is it clear within 10 seconds how to alert and how to hand over?
2. Does the tester compare the ID Tag with the Check Sheet without being told? If not, this comes first.
3. Does the tester give the card to the fake results panel?
4. Where does the tester stop, guess, or call something unfair?

If 1 or 2 fails, or if almost nobody gives the card, tune before anything is added. W3-B, W3-C and W3-D start after playtest 1 passes, expected by 15:05. W3-E (Days 6 to 14) starts right after Wave 2, because it adds only new data and cannot change Day 1.

The scope is the T2 build order in `MVP.md`. The packages work in parallel, but the LEAD connects and deploys one part at a time, so that the public build is always complete.

Tuning levers, all in `src/core/config.ts`: `DECIDE_TIME`, `INSPECT_TIME`, `GOLDEN_WINDOW`, `JAM_TIME`, `GOT_PAST_FEE`, costs and losses. A changed value is a deviation from `DECISIONS.md`: the LEAD updates the number there in the same commit.

The user playtests on the public URL, never on a dev server, because agents are changing files during this wave.

| Package | Owned files | Result | Order if time is short |
|---|---|---|---|
| W3-A TUNE (LEAD with user) | `src/core/config.ts`, `src/core/types.ts`, `src/main.ts` | Numbers from playtests, `?day=N` and `?leak=...`, the Run and CLEANED_OUT; connecting the other packages, deploys | 1 |
| W3-B DAYS 1-5 RULES | all of `src/core/` except `config.ts` and `types.ts`, and their test files | Leaks, Day builder, `DIGITAL_ARREST` with 3 presses, `LOOKALIKE` and `INSIDER`, Inside Job variants, Daily Desk selection, balance bots (R10) as tests | 2 |
| W3-E CONTENT 6-14 | all of `src/data/`, and its test files | First text fixes for Days 1 to 5 from playtests, then Days 6 to 14, one Day after the other: Headline Scam, Rows, the remaining Legit types, Case File | 3 |
| W3-C COLLECT | `src/ui/screens.ts`, `src/ui/ui.css`, `src/save/save.ts`, `src/share/share.ts` | Best result, CASE_FILES screen, Daily Desk with Daily Streak, share text | 4 |
| W3-D POLISH | `src/render/*`, `src/audio/audio.ts`, `src/input/input.ts` | Readability of Check Sheet and ID Tags first, then drawing for later Days (VIDEO, CLEANED_OUT), then sound and motion | 5 |

- **Docs:** as for the matching Wave 1 package, plus the LEAD's playtest notes pasted into the prompt.
- **Inputs:** the version tagged at 14:45 and the playtest notes.
- **Done-check for each:** own files clean in `tsc`, `npm test` passes, `npx vitest run data` (content validation) passes, then the LEAD plays the new part once in a browser before it is deployed.
- A text problem found by W3-B, W3-C or W3-D goes to the LEAD, who passes it to W3-E. Nobody else edits `src/data/`.
- Deploy after each finished package, and Days 6 to 14 in steps of 2 to 3 Days. At least one more playtest with a new person SHOULD happen between 15:30 and 16:00.
- W3-E can be stopped after any finished Day: after the last built Headline Scam, Days mix everything. The number of Case Files shown MUST then equal the number that can be collected.

Video dependencies (`DEMO_VIDEO.md`): shot 6 shows the CONTACTS Leak with `FAMILY_NEW_NUMBER` ("Maa"), recorded with `?day=4&leak=contacts`. Shot 7 shows the Headline Scams of three different Days with `?day=N`. W3-B does the CONTACTS Leak first and reports `?seed=` values in which these Contacts come early.

**Prompts:**

```text
[W3-B] Finish the rules for Days 2 to 5 and the Run of WHO'S ASKING? in D:\Web\larpathon. Read docs\DECISIONS.md, docs\GAME_DESIGN.md, docs\TRD.md, docs\MVP.md (T2) and docs\BUILD_PLAN.md (RULES FOR EVERY PACKAGE, WAVE 3). You own only src/core/ except config.ts and types.ts, and its test files. Another agent edits src/data/ at the same time; report text problems to me. Playtest notes: <PASTE>.
Order: 1) rule problems from the notes; 2) the CONTACTS Leak: PRIZE takes CONTACTS in Day 2, then FAMILY_NEW_NUMBER arrives as "Maa", also with ?leak=contacts; 3) the other Leaks: one Mismatch becomes a Match (REF first, then FROM), at least one Mismatch remains; 4) each Day has its own Headline Scam plus types already met, with the right number of Contacts and customer support; 5) Day 3 with 3 presses for DIGITAL_ARREST; 6) CLEANED_OUT only when no Golden Window is open, generated Day 1 for later Runs; 7) the balance bots of PRD R10; 8) Daily Desk: 5 Days, Headline Scams picked by the seed; 9) the other Inside Job variants. The hand-authored Day 1 stays unchanged except for the notes. After each step "npm test" and "npx vitest run data" must pass, so that I can stop you at any point.
Do not run git or a build. Reply in at most 10 lines: steps finished, seeds for the video (Maa with ?day=4&leak=contacts, Headline Scams of Days 2, 3 and 5 early), open problems.
```

```text
[W3-E] Write the content of Days 6 to 14 of WHO'S ASKING? in D:\Web\larpathon. Read docs\DECISIONS.md (Checking the details, Headline Scams, Legit types, SAFETY RULES), docs\GAME_DESIGN.md, docs\TRD.md and docs\BUILD_PLAN.md (RULES FOR EVERY PACKAGE, W1-B content validation test, WAVE 3). You own only src/data/ and its test files.
Work Day by Day in this order: 6 FAKE_SUPPORT, 7 RECEIVE_MONEY_QR, 8 POWER_CUT_NOTICE, 9 CALL_FORWARD, 10 BOSS_SCAM, 11 FAKE_APP, 12 INVESTMENT_TIP, 13 LOAN_OFFER, 14 SIM_SWAP. For each Day: the Headline Scam with ID Tag, base text and Leak text; the Check Sheet Rows, including Rows whose owner never contacts the player; the genuine Contacts, using the Legit types not used yet, at least 2 of them customer support; the Case File. Take texts from GAME_DESIGN.md word for word. If a text is missing there, write it by the DECISIONS.md rules and list it in your reply.
Never show a code that forwards calls, a complete phone number, a real company or an authority that is not listed in DECISIONS.md. Do not touch Days 1 to 5, except for text fixes that I send you; those come first.
After every Day "npx vitest run data" must pass, so that I can stop you after any Day. Extend the test to the new Days.
Do not run git or a build. Reply in at most 10 lines: Days finished, texts you wrote yourself, open problems.
```

```text
[W3-C] Build the Case Files screen, saving and the Daily Desk screens of WHO'S ASKING? in D:\Web\larpathon. Read docs\DECISIONS.md, docs\GAME_DESIGN.md, docs\TRD.md, docs\MVP.md (T2) and docs\BUILD_PLAN.md (RULES FOR EVERY PACKAGE, WAVE 3). You own only src/ui/screens.ts, src/ui/ui.css, src/save/save.ts and src/share/share.ts. Playtest notes: <PASTE>.
Order: 1) problems from the notes; 2) best result saved and shown on TITLE; 3) CASE_FILES screen with how it works, the Tell, what to do, and locked entries. Read the list from src/data/cases.ts, never type a fixed number: Days may still be added, and no entry may be shown that cannot be collected; 4) Daily Desk start button, result per date, Daily Streak; 5) share text. If src/main.ts must change, describe the exact change in your reply; I make it. After each step "npm test" must pass.
Do not run git or a build. Reply in at most 10 lines.
```

```text
[W3-D] Polish the look, sound and input of WHO'S ASKING? in D:\Web\larpathon. Read docs\DECISIONS.md, docs\ART_AUDIO.md, docs\TRD.md and docs\BUILD_PLAN.md (RULES FOR EVERY PACKAGE, WAVE 3). You own only src/render/*, src/audio/audio.ts and src/input/input.ts. Playtest notes: <PASTE>.
Order: 1) anything testers could not read, find, compare or drag, first of all the Check Sheet and the ID Tags, also on a phone in landscape; 2) the moment the ID Tag turns over and the column lights up; 3) the SCAMMER ALERT moment: siren, Device snapping shut, costume falling off; 4) the Golden Window; 5) the Hand bursting out of the Inside Job panel; 6) drawing that later Days need: CLEANED_OUT, VIDEO, the other Inside Job variants; 7) remaining sounds and small motion. Legit and Scam must stay identical before the answer, and nothing may show whether a field matches. The real Recap and FAKE_RESULTS must stay pixel-identical. After each step the type check for your files must be clean.
Do not run git or a build. Reply in at most 10 lines.
```

## GO/NO-GO 2: 16:00

- Check the T2 definition of done in `MVP.md` for every step that was built.
- `npx vitest run data` passes. Each Day that is built opens with `?day=N` and shows its own Headline Scam. W3-E stops at the Day it has finished; an unfinished Day is removed.
- A Wave 3 feature stays only if it is deployed AND was played through once by the user or LEAD without a fault. Everything else is removed from the build, including its button or menu entry. Half-finished features MUST NOT be visible.
- The opening shot of the video exists, or version B in `DEMO_VIDEO.md` is chosen. The U1 examples are used exactly as given; agents MUST NOT add details.
- Video readiness: for each shot in `DEMO_VIDEO.md`, does the needed scene work? A shot whose scene does not work is replaced by its listed alternative now, not during recording.
- If Day 1 is weaker than before Wave 3, go back to `good-1445` and add only the tuned numbers.

## GO/NO-GO 3: 16:15 FEATURE FREEZE

- LEAD tags `freeze-1615`, checks that the public URL serves that commit, and stops all feature agents.
- Allowed after the freeze: a crash, a Day that cannot be finished, an unfair or wrong Contact, a broken link, a wrong fact, README and docs. Nothing else, also no "small" visual changes.
- Public URL broken at 16:15: go back to the latest `good-HHMM` tag at once. Recording starts with that version.
- While the user records, no deploy happens without telling the user. A fix that changes what the video shows waits until recording is over.

## WAVE 4: VIDEO AND SUBMISSION (16:15-17:20)

| Time | User | LEAD |
|---|---|---|
| 16:15-16:35 | Record gameplay takes and voice (`DEMO_VIDEO.md`) | Incognito, console and network checks from `SUBMISSION.md` |
| 16:35-17:00 | Edit in Clipchamp, export | README final, placeholders replaced, secret check |
| 17:00-17:10 | Upload, check the link while logged out | Phone check list for the user |
| 17:10-17:20 | Fill in Devpost and submit | Reads every link back in an incognito window or with `curl` |
| 17:20-18:00 | Slack: only corrections to the submission | Critical fixes only. No deploy after 17:45 |

**Owned files (LEAD):** `README.md`, critical fixes in `src/`. **Done-check:** the final checklist in `SUBMISSION.md` is complete.

```text
[W4 CHECK] Check the final state of WHO'S ASKING? without changing code. Read D:\Web\larpathon\docs\SUBMISSION.md (FINAL CHECKLIST) and docs\DECISIONS.md (SAFETY RULES). Public URL: <URL>. Repository: <REPO URL>.
Do every checklist item whose owner is LEAD: play Day 1 to the RECAP on the public URL in a clean browser profile, read the console, watch the network panel after loading, search the tracked files for secrets and real phone numbers, and README.md for open placeholders ("[[").
Reply with one line per item: PASS, FAIL or NOT CHECKED, with the evidence. Report what you could not check as NOT CHECKED.
```

## WHEN LATE

What to cut is in CUT ORDER in `docs/MVP.md`: the first list when T1 is late, the second list when T2 is late. Cut from the top and stop as soon as the rest fits. This table only sets the triggers. The LEAD decides at the trigger.

| Trigger | Action |
|---|---|
| Wave 0 not done at 14:05 | Start Wave 1 as soon as the stubs compile. Deployment continues on the side |
| Public URL missing at 14:30 | Fallback host |
| Wave 1 package not done at 14:20 | Integrate with its stub. W1-B MUST have Day 1 done; Days 2 to 5 then move to W3-E, before Day 6 |
| Day 1 not playable at 14:45 | GO/NO-GO 1 table |
| Day 1 not playable at 15:15 | First cut list until it is |
| Day 2 with the CONTACTS Leak not playable at 15:30 | Second cut list. W3-C stops and helps with testing |
| Days 2 to 5 not finished at 15:40 | W3-E stops writing new Days and fixes Days 2 to 5. Fewer Days are fine, a wrong ID Tag is not |
| Day 1 not playable at 16:00 | All agents work on Day 1 only. The freeze stays at 16:15. The video uses what works |
| No recording at 16:50 | 20-minute emergency version in `DEMO_VIDEO.md` |
| Video not uploaded at 17:20 | Submit Devpost now with everything else, add the video link afterwards if the form allows it |
| Anything open at 17:45 | Submit what exists. No more code |

MUST NOT be cut in any case (floors and details: NEVER CUT in `MVP.md`):

1. Check the details, then lock in: Check Sheet and ID Tag on every Contact, SCAMMER ALERT, Hand Over, with a penalty for both mistakes.
2. The Hand that reaches out of the PHONE or LAPTOP.
3. What they take is what they use: at least the CONTACTS Leak, so that "Maa" appears after the diary is stolen.
4. 1930 with the Golden Window.
5. The Promise and the Inside Job.

Also from the user's concept: every built Day has its own Headline Scam, and genuine customer support of several kinds appears next to the Scams.

Also never cut: the public URL, the video and the Devpost text. If Day 1 (T1) is late, the Leak moves to after 14:45, but it is the first thing built then.

A cut feature is also removed from `README.md`, the video and the Devpost text.

## VALIDATION

- Every file in the `DECISIONS.md` file table has exactly one owner in each wave.
- No package is "done" without its done-check output in the agent's reply.
- "Works" always means: seen working in a browser on the public URL.

## UNRESOLVED

The rest of U2: weights, prizes, team rules and AI-tool rules (`DECISIONS.md`, USER INPUTS). If these rules restrict AI tools, team size or hosting, the LEAD stops and asks the user before continuing.
