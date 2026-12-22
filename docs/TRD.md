# TRD.md

> **Changed on Dec 22 2026, 14:20 IST.** This document describes the first version (hands reaching out, 70-second timer), kept in the git history up to commit 2862d84. The published game is turn-based: one caller at a time, questions, papers, no clock. See `README.md` and `src/talk/`. The safety rules in `DECISIONS.md` still apply.

## PURPOSE

Technical contract for **WHO'S ASKING?**, a 2D browser game. Several agents write the modules at the same time from this file without talking to each other. Copy every exported name, parameter and type exactly.

- `docs/DECISIONS.md` is canonical for names, numbers, rules, layout, files and app states. It wins every conflict.
- `docs/GAME_DESIGN.md` owns all content (Contact texts, Check Sheet details, Day rows, Case Files). This file only defines the types that content must fill.
- `docs/ART_AUDIO.md` owns look, motion and sound. `docs/PROCESS_FLOW.md` owns player flow. `docs/BUILD_PLAN.md` owns who writes which file.

## CONTEXT

The player sits at a Desk with a PHONE, a LAPTOP, four Items, a Jar, a Check Sheet and a red button. Each Contact is a Hand reaching out of a Device toward one wanted thing. It carries an ID Tag (FROM, REF, ASKS). The player compares the ID Tag with the Row of the same name on the Check Sheet, then presses SCAMMER ALERT ("Scam") or drags the wanted thing into the Hand ("Legit"). After a Scam Got Past, typing 1930 inside the Golden Window reverses the theft. The Inside Job is a Scam drawn as a panel of the game's own interface, by the same code as the real Recap.

## CURRENT STATE

These files exist and are final. Do not repeat or rewrite them; read them.

| File | Content |
|---|---|
| `src/core/types.ts` | All shared types. Type-checked |
| `src/core/config.ts` | All numbers, layout rectangles, colors, fonts. Values not in DECISIONS.md are marked `added` |
| `package.json` | Scripts `dev`, `build` (type check, then Vite), `preview`, `typecheck`, `test`. No other package may be added |
| `tsconfig.json`, `vite.config.ts`, `index.html`, `.gitignore`, `.github/workflows/deploy.yml` | Strict TypeScript, lib ES2022 + DOM; `base: './'`; tests in `tests/**/*.test.ts` in the `node` environment; canvas `#game` and div `#screens` inside `#app` |

Environment: Windows 11, Node 26, npm 11, git present. `gh` CLI and `ffmpeg` are NOT installed. Installed: TypeScript 7.1, Vite 8.4, Vitest 5.1, `@fontsource/baloo-2`, `@fontsource/kalam`.

## RESOLVED IN TRD

Gaps in DECISIONS.md, closed with the smallest rule. Binding until DECISIONS.md says otherwise.

| Id | Gap | Rule |
|---|---|---|
| T1 | "Pure step function" without a copy policy | `stepSim` is deterministic and changes nothing outside the state it is given. It MAY mutate and return that same object. Callers use only the returned state. All randomness is in `buildDay`; the sim has none |
| T2 | Drag state is assigned to `input.ts`, but a drop needs the moving Hand | `input.ts` sends only raw pointer actions. `SimState.drag` says what is carried. Hit testing is in `sim.ts` |
| T3 | How texts are compared | FROM and REF: equal strings. ASKS: the text is one of `CheckSheetRow.mayAsk`. The player reads exactly the strings that are compared. `greyed` does not change the truth |
| T4 | A Scam already reaching for an Item that another Scam steals | It switches to the Jar at once (text, ASKS and goal) and keeps the Jar even if 1930 brings the Item back. A Legit Contact leaves (DECISIONS.md) |
| T5 | The Hand arrives while its Item is being dragged | The Hand reaches for the HOME position, so only time decides. A Scam pulls the Item out of the player's fingers (Got Past). A Legit Contact gives up; the drag continues |
| T6 | False Alert also misses the Errand | Only `FALSE_ALERT_COST` is charged |
| T7 | `FAKE_RECONNECT` wants a code, but no Slip may exist | The PHONE prints one when that panel opens |
| T8 | A double press of Space hits the next Contact after an automatic retarget | Presses are ignored for `ALERT_GUARD` after a locked-in alert and after an automatic retarget to a Contact |
| T9 | Positions in DECISIONS.md and ART_AUDIO.md differ by up to 40 px | `config.ts` holds the ART_AUDIO.md values (allowed by DECISIONS.md). All code uses the constants, never numbers from a document |
| T10 | An Inside Job is due while it cannot be shown | It waits until no Contact is on the LAPTOP and no Golden Window is open. With less than `INSIDE_MIN_OPEN` of the Day left it is dropped. Ignored, it withdraws after `decideTimeFor(day, 'SMS')` or at `DAY_TIME`, whichever is first |
| T11 | End of a Daily Desk Run after Day 5 has no app state | It uses `CLEANED_OUT` with `endReason: 'DAILY_DONE'` and the title `LINES.dailyDoneTitle` |
| T12 | Practice Runs | Runs started with `?day`, `?seed` or `?leak` count for no best result and no Daily Streak and do not set `day1Done`. Case Files are saved |
| T13 | An open panel lies over the PHONE ID Tag of an active Contact | All panels are exactly `PANEL_RECT`. The Check Sheet and the PHONE ID Tag are drawn above the panel and hit before it |
| T14 | Memorised details would make later Runs trivial | On generated Days the digits of every REF are new each Day. Names, FROM and allowed ASKS stay |

## ARCHITECTURE

```mermaid
graph TD
  score[core/score] --> theft[core/theft] --> contacts[core/contacts] --> sim[core/sim]
  score --> contacts
  rng[core/rng] --> director[core/director]
  contacts -- decideTimeFor, deviceOf, deriveTruth, fillText --> director
  data[data/*] --> director
  lines[data/lines, cases] --> score
  sim -- hitTest --> render[render/*]
  theft -- keypadKeyRect, windowLeft, pendingLoss --> render
  score -- panelButtonRects --> render
  director --> main[main.ts]
  sim --> main
  render --> main
  audio[audio] --> main
  input[input] --> main
  screens[ui/screens] --> main
  save[save] --> main
  share[share] --> main
```

An arrow means "is imported by". `core/types` and `core/config` may be imported by every file.

- `src/core/` and `src/data/` MUST NOT use the DOM, `Date`, `Math.random`, timers, `console` or storage.
- Render, audio, input, ui, save and share MUST NOT import each other. `main.ts` connects them.
- Per frame: `input.take()` → `stepSim` → `SimState` + `GameEvent[]` → `audio`, `render`, `save`.
- **Truth rule:** nothing in `src/render/` or `src/audio/` may use the Legit/Scam truth before the answer is locked in. Hidden values are in properties called `secret`; render gets `ViewState`, which has no `secret`. Allowed: `contact.exposed`, `contact.outcome`, `recap` and events after the answer. Render and audio MUST NOT import `deriveTruth`, `findMismatches`, `SCAMS` or `LEGITS`, and MUST NOT mark a field as equal or different.

## MODULE CONTRACTS

The blocks show signatures (`declare` = replace by the implementation). Functions with `out` push events in the order things happen.

### `src/core/rng.ts`

```ts
// file: src/core/rng.ts
export interface Rng {
  /** 0 <= x < 1 */
  next(): number;
  /** Whole number, both ends included. */
  int(min: number, max: number): number;
  chance(p: number): boolean;
  pick<T>(list: readonly T[]): T;
  /** New array, the input is not changed. */
  shuffle<T>(list: readonly T[]): T[];
  /** Independent stream, the same whatever was drawn from this one before. */
  fork(label: string): Rng;
}
export declare function createRng(seed: string): Rng;
```

`createRng` hashes the string (xmur3) into mulberry32. `fork(label)` = `createRng(seed + '/' + label)`.

### `src/core/contacts.ts`

```ts
// file: src/core/contacts.ts
import type {
  Channel, CheckSheetRow, Contact, Device, DragThing, GameEvent, IdTag, Mismatch,
  PlannedContact, SimState, TagField, Target, Truth, Vec2, Want,
} from './types';

// Pure rules
export declare function deviceOf(channel: Channel): Device;
export declare function decideTimeFor(day: number, channel: Channel): number;
/** THE truth rule. LEGIT only if a Row has this name and all three fields are equal. */
export declare function deriveTruth(name: string, tag: IdTag, sheet: readonly CheckSheetRow[]): Truth;
/** Wrong fields in the order from, ref, asks. All three with real '' if the name has no Row. */
export declare function findMismatches(name: string, tag: IdTag, sheet: readonly CheckSheetRow[]): Mismatch[];
/** Replaces {key}. Unknown keys stay as they are. */
export declare function fillText(template: string, values: Readonly<Record<string, string>>): string;
export declare function isActive(c: Pick<Contact, 'phase'>): boolean;
/** Points of HAND_CURVES for this Device and want. slipHome replaces the end point of a Slip curve. */
export declare function handPath(device: Device, want: Want, slipHome: Vec2 | null): Vec2[];

// Steps, called by sim.ts. They change `s` and push to `out`.
export declare function spawnContact(s: SimState, p: PlannedContact, out: GameEvent[]): void;
export declare function stepContacts(s: SimState, dt: number, out: GameEvent[]): void;
/** After an Item was stolen: Legit leaves (VOID), Scam switches to the Jar, Rows turn grey. */
export declare function reconcileWants(s: SimState, out: GameEvent[]): void;
/** DAY_TIME reached: all active Contacts leave with WITHDREW. */
export declare function withdrawAll(s: SimState, out: GameEvent[]): void;

// Player actions
export declare function startInspect(s: SimState, contactId: number, out: GameEvent[]): void;
export declare function highlightField(s: SimState, contactId: number, field: TagField, out: GameEvent[]): void;
export declare function setTarget(s: SimState, target: Target, by: 'PLAYER' | 'AUTO', out: GameEvent[]): void;
export declare function switchTarget(s: SimState, out: GameEvent[]): void;
/** Repairs an invalid Target. Called at the end of every step. */
export declare function autoTarget(s: SimState, out: GameEvent[]): void;
/** One accepted button press on this Contact. Jam, guard and panels are handled by sim.ts. */
export declare function alertContact(s: SimState, c: Contact, out: GameEvent[]): void;
/** false: a Legit Hand refused the thing. */
export declare function handOver(s: SimState, c: Contact, thing: DragThing, out: GameEvent[]): boolean;

// Slips
/** contactId null: for an Inside Job. */
export declare function printSlip(s: SimState, contactId: number | null, slip: { title: string; code: string; note: string }, out: GameEvent[]): void;
export declare function removeSlip(s: SimState, slipId: number, out: GameEvent[]): void;
```

Emits `CONTACT_ARRIVED`, `LINE_SHOWN`, `REACH_WARNING`, `WANT_CHANGED`, `SLIP_*`, `INSPECT_*`, `FIELD_HIGHLIGHTED`, `ROW_GREYED`, `TARGET_CHANGED`, `ALERT_PRESSED`, `ANSWERED`, `CONTACT_GONE`.

- `decideTimeFor` = `max(DECIDE_TIME_MIN, DECIDE_TIME - DECIDE_TIME_STEP * (day - 1))`, plus `DECIDE_TIME_LAPTOP_BONUS` for MAIL and VIDEO.
- `deriveTruth` is the only source of `ContactSecret.truth`. The authored `def.truth` is never read at runtime.
- The Inside Job has no ID Tag. It is always a Scam and never goes through `deriveTruth`.

### `src/core/theft.ts`

```ts
// file: src/core/theft.ts
import type { Digit, GameEvent, Rect, SimState, Source, StolenThing, Theft, Vec2 } from './types';

/** Got Past: fee, Streak 0, thing stolen, Golden Window opens. The only way to create a Theft. */
export declare function openTheft(s: SimState, source: Source, thing: StolenThing, out: GameEvent[]): Theft;
/** Counts the windows down and makes losses final. */
export declare function stepThefts(s: SimState, dt: number, out: GameEvent[]): void;
export declare function pressDigit(s: SimState, digit: Digit, out: GameEvent[]): void;
export declare function stepDial(s: SimState, dt: number, out: GameEvent[]): void;
export declare function openThefts(s: Pick<SimState, 'thefts'>): Theft[];
/** Shortest open window in seconds, or null. For the PHONE display. */
export declare function windowLeft(s: Pick<SimState, 'thefts'>): number | null;
export declare function lossOf(thing: StolenThing): number;
/** Sum of lossOf() over open windows. The Jar shows it as pending. */
export declare function pendingLoss(s: Pick<SimState, 'thefts'>): number;
export declare function keypadKeyRect(digit: Digit): Rect;
/** grown: a Golden Window is open, see KEY_GROW. */
export declare function digitAt(p: Vec2, grown: boolean): Digit | null;
```

Emits `STOLEN`, `LOSS_FINAL`, `DIGIT`, `DIAL_CLEARED`, `DIALED`.

### `src/core/score.ts`

```ts
// file: src/core/score.ts
import type {
  Contact, GameEvent, InsideJob, Outcome, PanelModel, Rect, RunState, SimState, Source,
} from './types';

/** Points, Streak, stats; for 'LEGIT' also ERRAND_REWARD. Returns the points of this Win. */
export declare function applyWin(s: SimState, kind: 'LEGIT' | 'SCAM', out: GameEvent[]): number;
export declare function breakStreak(run: RunState): void;
/** Clamps the Jar at 0. Emits MONEY_CHANGED if it changed. */
export declare function changeMoney(s: SimState, delta: number, out: GameEvent[]): void;
/** Jar at 0 or all 4 Leaks. The caller checks that no Golden Window is open. */
export declare function isCleanedOut(run: RunState): boolean;

export declare function addContactRow(s: SimState, c: Contact, outcome: Outcome): void;
export declare function addInsideRow(s: SimState, job: InsideJob, outcome: Outcome): void;
/** GOT_PAST becomes RESCUED in the row of this source. */
export declare function markRescued(s: SimState, source: Source): void;

export declare function recapHeader(s: SimState): { title: string; subtitle: string };
export declare function buildIntroPanel(run: RunState, intro: readonly string[]): PanelModel;
export declare function buildRecapPanel(s: SimState): PanelModel;
export declare function buildEndPanel(s: SimState, reason: 'CLEANED_OUT' | 'DAILY_DONE'): PanelModel;
export declare function buildInsidePanel(s: SimState, job: InsideJob): PanelModel;

/** Centered row, same order as `buttons`. Shared by hit testing and panels.ts. */
export declare function panelButtonRects(buttons: PanelModel['buttons']): Rect[];
```

Emits `MONEY_CHANGED`. Points of a Win = `WIN_POINTS + min(STREAK_BONUS * streak, STREAK_BONUS_MAX)`, with `streak` before this Win; then `streak + 1`. Panels:

| Panel | `title`, `subtitle` | `rows` | `dropHint` | `buttons` |
|---|---|---|---|---|
| Intro | `introTitle`; intro lines in `body`, plus the Promise if `run.practice` | none | null | `START_DAY` |
| Recap | `recapHeader(s)`: "DAY n COMPLETE", "Today's scam: ..." with the title from `CASES` | `s.recap` | null | `NEXT_DAY` |
| End | `cleanedOutTitle` or `dailyDoneTitle`; Days survived first, points second, `recoveryNote` | `s.recap` | null | `PLAY_AGAIN`, `SHARE`, `CASE_FILES` |
| Inside Job | `def.title`, or `recapHeader(s)` if null (`FAKE_RESULTS`) | none | `def.dropHint` with `{thing}` filled | none |

Real panels MUST have `dropHint: null`: the real interface never asks for a desk Item. All panels have the same X.

### `src/core/director.ts`

```ts
// file: src/core/director.ts
import type {
  CheckSheetRow, Content, DayConfig, DayPlan, Device, IdTag, OrgDef, RunState,
  ScamContactType, ScamDef, TagSpec,
} from './types';

export interface BuildDayArgs {
  run: Pick<RunState, 'mode' | 'seed' | 'day' | 'leaks'>;
  config: DayConfig;
  content: Content;
  /** true: use config.authored. Only Day 1 of the first Run and ?day=1. */
  authored: boolean;
}
export declare function buildDay(args: BuildDayArgs): DayPlan;

/** Headline Scams of a Day. DAILY: from the seed. Empty after the last headline. */
export declare function headlinesFor(run: Pick<RunState, 'mode' | 'seed' | 'day'>, content: Content): ScamContactType[];
/** Full time a Contact keeps its Device busy, worst case. */
export declare function slotTime(day: number, device: Device): number;
/** Number of Contacts that fit on a Device on this Day. */
export declare function capacity(day: number, device: Device, withInsideJob: boolean): number;
/** ID Tag from a spec. org is null for claim NAME. */
export declare function buildTag(def: ScamDef, spec: TagSpec, org: OrgDef | null, realRef: string): IdTag;
/** With 2 or more Mismatches: REF first, then FROM becomes a Match. Otherwise unchanged. */
export declare function applyLeakToTag(tag: IdTag, row: CheckSheetRow, org: OrgDef): IdTag;
```

Needs no events. See ALGORITHMS, Day generation.

### `src/core/sim.ts`

```ts
// file: src/core/sim.ts
import type {
  DayPlan, GoalId, Hit, InputFrame, ItemId, Rect, RunMode, RunState, SimState, StepResult, Vec2, ViewState,
} from './types';

export declare function newRun(o: {
  mode: RunMode; seed: string; practice: boolean; goal: GoalId; day?: number; leaks?: readonly ItemId[];
}): RunState;
/** Day + 1 of the same Run. Money, points, Streak and Leaks carry over. */
export declare function nextDay(run: RunState): RunState;
/** status INTRO, clock 0, DAY_INTRO panel open. */
export declare function createSim(run: RunState, plan: DayPlan): SimState;
export declare function stepSim(s: SimState, input: InputFrame, dt: number): StepResult;
/** Topmost thing under p. Also used by renderer.ts for the mouse cursor. */
export declare function hitTest(s: ViewState, p: Vec2): Hit;
export declare function inRect(p: Vec2, r: Rect): boolean;
/** Rect around a center point. */
export declare function rectAt(center: Vec2, size: { w: number; h: number }): Rect;
export declare const EMPTY_INPUT: InputFrame;
```

Owns the order of a step, input, the button, the Inside Job, arrivals and the end of the Day. Emits all other events. `EMPTY_INPUT` = no actions, hover null, compact false.

### `src/data/*`

```ts
// file: src/data/scams.ts
import type { ScamDef } from '../core/types';
export declare const SCAMS: readonly ScamDef[];
// file: src/data/legit.ts
import type { LegitDef, OrgDef } from '../core/types';
export declare const ORGS: readonly OrgDef[];
export declare const LEGITS: readonly LegitDef[];
// file: src/data/days.ts
import type { Content, DayConfig, ScamContactType } from '../core/types';
export declare const HEADLINES: readonly { day: number; type: ScamContactType }[];
/** Any day >= 1. */
export declare function dayConfig(day: number): DayConfig;
/** ORGS, SCAMS, LEGITS, INSIDE_JOBS and HEADLINES in one object for buildDay. */
export declare const CONTENT: Content;
// file: src/data/cases.ts
import type { CaseFile, ScamType } from '../core/types';
/** 16 entries. */
export declare const CASES: Readonly<Record<ScamType, CaseFile>>;
export declare const CASE_ORDER: readonly ScamType[];
// file: src/data/lines.ts
import type { InsideJobDef, InsideJobVariant, LineBook } from '../core/types';
export declare const LINES: LineBook;
export declare const INSIDE_JOBS: Readonly<Record<InsideJobVariant, InsideJobDef>>;
```

Texts come from GAME_DESIGN.md. Rules for the data:

- Each variant (A, B) is its own def with its own `channel` and `want`. `asks` describes `want` in words. `want.kind` SLIP needs `slip`.
- Placeholders in `lines`, `ask`, `slip.note`: `{code}`, `{ref}` (real REF of the claimed Row), `{last4}` (`CARD_LAST4`), `{balance}` (Jar at arrival).
- `sleeve` follows the claimed name. A Scam that copies a real name uses the same one as the Legit defs of that `OrgDef`.
- `tags` by level: OBVIOUS = 2 or 3 fields wrong (or claim `NAME`), ONE_FIELD = exactly 1 wrong as `text`, LOOKALIKE = exactly 1 wrong as `ALIKE`, INSIDER = FROM and REF `MATCH`, ASKS not allowed. Never write a lookalike REF as `text`, because REF digits change.
- Gulmohar Bank: `fromProtected: true`. Its Scams have no INSIDER level and never `from: 'MATCH'`.
- `dayConfig(day)`: `contactCount` from `CONTACTS_PER_DAY` (index `min(day, 5) - 1`); `legitCount` 2, 3, 3, 4, then 4; `minSupport` 2; `twins` 1, 1, 1, 2, then 2; `levels` OBVIOUS and ONE_FIELD, LOOKALIKE from Day 3, INSIDER from Day 4. `authored`, `slots` and `insideJobAt` (58) only for Day 1, otherwise null.
- Day 1 arrival times that satisfy every rule: `COURIER_CODE` 1.0, `ACCOUNT_FROZEN` 17.3, `POWER_BILL` 32.0, `CUSTOMS_PARCEL` 35.0, Inside Job 58. Only the last two Contacts overlap, and a theft at the last moment closes its window at 57.4. `slots` of the generated Day 1 use the same times and Devices. If GAME_DESIGN.md gives other times, they win if the `director` tests pass.

### `src/render/renderer.ts`

```ts
// file: src/render/renderer.ts
import type { GameEvent, Rect, UiFrame, Viewport, ViewState } from '../core/types';

export interface Renderer {
  /** Call on window resize and orientation change. */
  resize(): void;
  /** Current mapping, for input.ts. */
  viewport(): Viewport;
  /** Starts toasts, shakes and short effects. Call before draw() of the same frame. */
  handle(events: readonly GameEvent[], view: ViewState): void;
  draw(view: ViewState, ui: UiFrame): void;
}
export declare function createRenderer(canvas: HTMLCanvasElement): Renderer;

export interface TextOptions {
  /** Largest size in px. The size shrinks in steps of 1 until the text fits or `min` is reached. */
  size: number;
  min?: number;
  weight?: 500 | 700 | 800;
  font?: 'ui' | 'hand';
  color?: string;
  align?: 'left' | 'center' | 'right';
  /** Factor of the font size. Default 1.2. */
  lineHeight?: number;
}
/** Breaks at spaces, long words at characters. */
export declare function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[];
/** Draws wrapped text inside `box` and returns the used height. */
export declare function drawText(ctx: CanvasRenderingContext2D, text: string, box: Rect, o: TextOptions): number;
/** Rounded paper card with ink outline. */
export declare function drawCard(ctx: CanvasRenderingContext2D, r: Rect, fill: string): void;
/** "₹50,000", Indian grouping. */
export declare function formatMoney(n: number): string;
```

### `src/render/desk.ts`, `devices.ts`, `hands.ts`, `panels.ts`

```ts
// file: src/render/desk.ts
import type { UiFrame, ViewState } from '../core/types';
type Ctx = CanvasRenderingContext2D;
/** Wall, window, desk, lamp, plant, chai cup. Drawn once to an offscreen canvas by renderer.ts. */
export declare function drawBackground(ctx: Ctx): void;
/** Chai steam and other idle motion. Nothing if ui.reducedMotion. */
export declare function drawAmbient(ctx: Ctx, ui: UiFrame): void;
export declare function drawTopStrip(ctx: Ctx, view: ViewState, ui: UiFrame): void;
/** Rows, marks, greyed Rows, highlighted column. */
export declare function drawCheckSheet(ctx: Ctx, view: ViewState): void;
/** Jar with pending loss and goal label, Items, Slips, dashed empty places. Not the carried thing. */
export declare function drawDeskThings(ctx: Ctx, view: ViewState, ui: UiFrame): void;
/** The carried Item, Slip or coins at the pointer. */
export declare function drawDragged(ctx: Ctx, view: ViewState): void;
export declare function drawAlertButton(ctx: Ctx, view: ViewState, ui: UiFrame): void;
// file: src/render/devices.ts
import type { Device, UiFrame, ViewState } from '../core/types';
type Ctx = CanvasRenderingContext2D;
/** LAPTOP and PHONE bodies, keypad, dialed digits, Golden Window time, lock-on ring. */
export declare function drawDevices(ctx: Ctx, view: ViewState, ui: UiFrame): void;
/** Name and message lines of each Contact in MESSAGE_RECT. */
export declare function drawMessages(ctx: Ctx, view: ViewState, ui: UiFrame): void;
/** ID Tag on this Device: face down, turning over (inspectT), face up. */
export declare function drawIdTags(ctx: Ctx, view: ViewState, ui: UiFrame, device: Device): void;
/** Enlarged ID Tag beside the Row with the same name. No verdict. */
export declare function drawZoom(ctx: Ctx, view: ViewState): void;
// file: src/render/hands.ts
import type { StolenThing, UiFrame, ViewContact, ViewState } from '../core/types';
type Ctx = CanvasRenderingContext2D;
/** Arm along c.trail to c.tip, Sleeve and Hand of one Contact, with what it holds. Exposed look only if c.exposed !== null. */
export declare function drawHand(ctx: Ctx, c: ViewContact, ui: UiFrame): void;
export declare function drawHands(ctx: Ctx, view: ViewState, ui: UiFrame): void;
/** The Hand that bursts out of PANEL_DROP. t: seconds since the burst. */
export declare function drawBurstHand(ctx: Ctx, holding: StolenThing | null, t: number, ui: UiFrame): void;
// file: src/render/panels.ts
import type { PanelModel, UiFrame } from '../core/types';
/** The only panel drawing in the game: DAY_INTRO, real Recap, CLEANED_OUT and Inside Job. */
export declare function drawPanel(ctx: CanvasRenderingContext2D, p: PanelModel, ui: UiFrame): void;
```

`desk.ts`, `devices.ts`, `hands.ts` and `panels.ts` import `drawText`, `drawCard` and `formatMoney` from `renderer.ts`. This import circle is allowed because nothing is called while the modules load.

### `src/ui/screens.ts`

```ts
// file: src/ui/screens.ts
import type { GoalId, SaveData } from '../core/types';

export interface ScreenHandlers {
  onStart(): void;
  onDaily(): void;
  onCaseFiles(): void;
  onGoal(goal: GoalId): void;
  onBack(): void;
  onToggleMute(): void;
}
export type ScreenId = 'TITLE' | 'PROMISE' | 'CASE_FILES';
export interface ScreenData {
  save: Readonly<SaveData>;
  /** Local date YYYY-MM-DD, to show today's Daily Desk result. */
  today: string;
}
export interface Screens {
  show(id: ScreenId, data: ScreenData): void;
  hide(): void;
}
/** Imports ui.css. root is the div #screens. */
export declare function createScreens(root: HTMLElement, h: ScreenHandlers): Screens;
```

DOM only for TITLE, PROMISE and CASE_FILES. TITLE offers the Daily Desk only if `save.day1Done`. PROMISE shows `LINES.promise` and the 4 goal buttons. No `<input>`, no form, no link that opens another site.

### `src/input/input.ts`

```ts
// file: src/input/input.ts
import type { InputFrame, Viewport } from '../core/types';

export interface InputHandlers {
  onMute(): void;
  /** Every pointerdown and keydown, before anything else. Returns true to swallow it (resume from pause). */
  onAnyInput(): boolean;
}
export interface InputSource {
  /** All actions since the last take(). Empties the queue. */
  take(): InputFrame;
  /** false while a DOM screen is shown: keys and pointer then belong to the page. */
  setEnabled(on: boolean): void;
  /** Adds CANCEL and drops all other queued actions. */
  cancel(): void;
}
export declare function createInput(canvas: HTMLCanvasElement, viewport: () => Viewport, h: InputHandlers): InputSource;
```

- Pointer events on the canvas with `setPointerCapture`; CSS `touch-action: none`. Logical point = `(clientX - rect.left - offsetX) / scale`, same for y.
- `pointercancel` and window `blur` add `CANCEL`. Blur does not pause.
- A pointerdown inside `MUTE_RECT` calls `onMute` and is not queued.
- Keys (ignore `event.repeat`): Space `ALERT`, Tab `SWITCH_TARGET`, `0`-`9` by `event.key` `DIGIT`, X `CLOSE_PANEL`, Enter `CONFIRM`, M `onMute`. Call `preventDefault` for Space and Tab, only while enabled. M also works while disabled.
- `hover` only for `pointerType === 'mouse'` without a pressed button. `compact` = `VIEW_H * scale < COMPACT_BELOW_PX`.

### `src/audio/audio.ts`

```ts
// file: src/audio/audio.ts
import type { GameEvent, ViewState } from '../core/types';
export interface AudioEngine {
  /** Call inside a pointer or key handler. Safe to call often. */
  unlock(): void;
  handle(events: readonly GameEvent[], view: ViewState): void;
  setMuted(muted: boolean): void;
  suspend(): void;
  resume(): void;
}
/** Never throws. Without Web Audio all methods do nothing. */
export declare function createAudio(): AudioEngine;
```

Reacts to events only. `CONTACT_ARRIVED` may differ by channel, never by truth. `PANEL_OPENED` sounds the same for real and fake panels.

### `src/save/save.ts`

```ts
// file: src/save/save.ts
import type { RunState, SaveData, ScamType } from '../core/types';
export interface StorageLike { getItem(key: string): string | null; setItem(key: string, value: string): void }
export interface SaveStore {
  readonly data: Readonly<SaveData>;
  update(patch: Partial<SaveData>): void;
}
export declare function defaultSave(): SaveData;
/** null, broken JSON, wrong version or wrong field types: the default for each bad field. */
export declare function parseSave(raw: string | null): SaveData;
/** storage omitted: localStorage inside try/catch. null: memory only. */
export declare function openSave(storage?: StorageLike | null): SaveStore;
export declare function addCases(d: SaveData, types: readonly ScamType[]): SaveData;
/** Best Days first, then points. Ignores practice Runs. */
export declare function recordBest(d: SaveData, run: RunState): SaveData;
/** Finished Daily Desk Run. run.seed is the date. Later Runs of the same date change nothing. */
export declare function recordDaily(d: SaveData, run: RunState): SaveData;
/** Local date YYYY-MM-DD. */
export declare function dateKey(d: Date): string;
/** The date before `key`. */
export declare function previousDate(key: string): string;
```

- Key `SAVE_KEY`, value = JSON of `SaveData` (`version: 1`). Default: `promiseSeen` false, `goal` 0, `muted` false, `day1Done` false, all numbers 0, `cases` empty, `lastDate` null.
- `openSave` never throws. Reading `window.localStorage` itself can throw, so it is inside the `try`. If a write fails, keep the data in memory and go on.
- `recordDaily`: same `lastDate` → unchanged. `lastDate === previousDate(run.seed)` → `dailyStreak + 1`. Otherwise `dailyStreak = 1`.

### `src/share/share.ts`

```ts
// file: src/share/share.ts
import type { RunState } from '../core/types';
/** Result, mode, date for Daily Desk, url. No personal data. */
export declare function shareText(run: RunState, url: string): string;
/** Clipboard, called from a click handler. Never throws. */
export declare function copyText(text: string): Promise<boolean>;
```

## ALGORITHMS

### One step of `stepSim(s, input, dt)`

1. Apply `input.actions` in order. **Input always comes before time**, so an answer, a rescue or a drop in the same step as the deadline wins.
2. `INTRO`: advance `panel.t` and stop here.
3. `RUNNING`: `clock += dt`. In the last `CLOCK_LOW_FROM` seconds emit `CLOCK_LOW` once per full second.
4. `clock >= DAY_TIME - EPS`, once: `withdrawAll`, an `OPEN` Inside Job closes (IGNORED), the queue is emptied.
5. Timers: button jam (`BUTTON_READY` at 0) and guard, `stepDial`, Item `lentLeft` then `glideLeft`, Slip glide, `cardBackLeft`, `panel.t`.
6. `stepThefts`.
7. `stepContacts`, then `reconcileWants`.
8. Inside Job.
9. Arrivals.
10. `autoTarget`.
11. End check.
12. `cardBack` = `cardBackLeft > 0`, or hover over the CARD at home while nothing is carried.

`ENDING` runs 1 (only MOVE, UP, CANCEL), 5, 7 and 11. `ENDED` runs 1 and 5. Compare summed time with `EPS`. Glide: `pos += (home - pos) * min(1, dt / glideLeft)`, then `glideLeft -= dt`.

### Contact phases

| Phase | Lasts | Leaves when |
|---|---|---|
| `ARRIVING` | `ARRIVE_TIME` | → `REACHING`. Message, face-down ID Tag and Slip appear on arrival, so the player can already act |
| `REACHING` | `decideTime` | `reachT += dt`. Time over → no answer |
| `ANSWERED` | `ANSWER_HOLD` | → `LEAVING` |
| `LEAVING` | `LEAVE_TIME` | Contact removed, `deviceFreeAt[device] = clock + DEVICE_GAP`, `CONTACT_GONE` |

- `handPath` samples the cubic curve `HAND_CURVES[device][goal]` at `HAND_CURVE_SAMPLES` points. The first point goes into `trail`, the rest is `path`. `tip` starts at the first point.
- Movement in one step: `L` = length from `tip` along `path`, `r` = time left before this step; move `L * min(1, dt / r)` along `path` and push every passed point to `trail`. Speed is constant and the Hand arrives exactly on time. In `ARRIVING` it moves the first `HAND_HEAD_START` px instead.
- Changed goal (T4): `path = [end point of the JAR curve]`. The arm keeps its `trail`, so nothing jumps.
- `LEAVING`: move back along `trail`, removing its points from the end, so that `tip` is at `trail[0]` when the phase ends.
- `REACH_WARNING` once, when `REACH_WARNING_AT` seconds are left, for Legit and Scam alike.
- Arrival: fill `{balance}`, `secret.truth = deriveTruth(name, tag, s.sheet)`, `id = nextContactId++`. Slips use `SLIP_HOME`, or `SLIP_HOME_2` while the first is taken. A Slip exists until its Contact is answered or leaves.

### Answer table

Every answer: `exposed = secret.truth`, `outcome`, phase `ANSWERED`, its Slip removed, `highlight` and `zoomContactId` cleared if they point to it, a Recap row, event `ANSWERED`. Later input for this Contact is ignored.

| Action | Scam | Legit |
|---|---|---|
| SCAMMER ALERT | `CAUGHT`: `applyWin('SCAM')` | `FALSE_ALERT`: `breakStreak`, `-FALSE_ALERT_COST`, Row mark `MISSED`, button `JAMMED` for `JAM_TIME` |
| Hand Over, wanted thing | `GOT_PAST`: `openTheft(given thing)` | `ERRAND_DONE`: `applyWin('LEGIT')`, Row mark `DONE`. Item: status `LENT` for `LENT_TIME`, then glides home. Coins: nothing is deducted |
| Hand Over, other thing | `GOT_PAST`: `openTheft(given thing)` | Refused: no answer, thing glides home, `DROP_RETURNED` with `REFUSED` |
| Time over | `GOT_PAST`: `openTheft(wanted thing)` | `ERRAND_MISSED`: `breakStreak`, `-ERRAND_MISS_COST`, Row mark `MISSED` |
| Its Item is stolen | Switches to the Jar (T4) | `VOID`: no cost, Row grey, phase `LEAVING` |
| `DAY_TIME` | `WITHDREW`: no cost, phase `LEAVING` | `WITHDREW` |

A Slip counts as wanted only if `slip.contactId` is this Contact.

### Button (`ALERT` action or press on the button circle)

First match wins: `INTRO` → start the Day. `ENDED` → `REAL_PANEL_ALERTED`, no cost. `ENDING` → nothing. `JAMMED` → `ALERT_JAMMED`. `guardLeft > 0` → nothing. No Target → `ALERT_NO_TARGET`, no cost. Target `INSIDE_JOB` → Win (`INSIDE_BUSTED`). Otherwise `alertContact`.

`alertContact`: `secret.pressesLeft -= 1`, `ALERT_PRESSED`. If presses are left, set `button.pressesLeft` and stop: this is not an answer yet. `DIGITAL_ARREST` has 3 presses. The count stays on the Contact when the Target changes. `button.pressesLeft` is null until the first press, so the button does not reveal the type.

### Target

- Candidates: active Contacts in order of `id`, plus an `OPEN` Inside Job. A Target that is still a candidate stays.
- Otherwise: Inside Job if open, else the active Contact with the lowest `id`, else null. If the old Target was not null and the new one is a Contact, set `guardLeft = ALERT_GUARD`.
- An Inside Job becomes the Target when it opens. Tapping a Device, its Hand or its ID Tag targets that Contact; tapping the panel targets the Inside Job. Tab goes to the next candidate.
- Render draws the lock-on ring only for `kind: 'CONTACT'`. No ring on a panel, because it would expose the fake.

### Inspect

- Tap on a face-down ID Tag: `inspectT = 0`, then it counts up in `stepContacts`. At `INSPECT_TIME`: `tag = secret.tag`, `INSPECT_DONE`. Each Contact has its own timer; a second tap does not restart it. An answer before that cancels it.
- Tap on a field of an open ID Tag: `highlight = { contactId, field }`; the same field again clears it. Render lights that column for ALL Rows in one neutral color.
- If `input.compact`, a tap on an open ID Tag also sets `zoomContactId`. The next pointerdown closes the enlarged view; inside `ZOOM_RECT` it does nothing else. If no Row has that name, the right card lists all names of the Check Sheet. Time keeps running.

### Hit testing: topmost first

1. `ZOOM` 2. PHONE ID Tag of an active Contact: fields (only face up), then the tag 3. panel: X, buttons, panel area 4. button circle 5. keypad keys, larger during a Golden Window: 1 to the left, 3 and 9 to the right, 0 downward, up to `KEY_GROW` beyond `PHONE_RECT` 6. Slips 7. Items with status `HOME` 8. Jar (only if `money > 0`) 9. LAPTOP ID Tag: fields, then the tag 10. Hand (`HAND_TAP_RADIUS` around `trail` and `tip`) 11. Device or its `MESSAGE_RECT`. Slips, Items and Jar use their size plus `GRAB_PAD` on each side.

On the real Recap and the end panel, X, buttons and taps count only after `PANEL_INPUT_DELAY`. X, or key X: Inside Job → closed, safe; Recap → `NEXT_DAY`; end panel → `TITLE`; intro → start. On `INTRO` any pointerdown, Space, Enter or X starts the Day.

### Drag and drop

1. DOWN on a Slip, Item or the Jar, with no drag active: create `drag`. Another pointer cannot start a second drag but can press everything else.
2. MOVE with the same `pointerId`: update `pointer` and `travel`; the thing's `pos` = pointer + `grab`. Render MAY draw it higher for touch; rules use the pointer.
3. UP, `travel < DRAG_MIN_DIST`: it was a tap. On the CARD: `cardBackLeft = CARD_BACK_TIME`. The thing glides home, no answer.
4. UP, pointer inside `PANEL_RECT` while a panel is open: Inside Job → it takes the thing. Real panel → glides home, `REAL_PANEL`.
5. UP otherwise: among active Contacts with `distance(pointer, tip) <= HAND_DROP_RADIUS` take the nearest (tie: Target, then lower `id`) and call `handOver`. The Target does not matter here.
6. No Hand hit, or CANCEL: the thing glides home, `NO_HIT` or `CANCELLED`. Never an answer.
7. If the carried thing is stolen or its Slip is removed, `drag = null` at once.

### Got Past and 1930

- `openTheft`: `breakStreak`; `-GOT_PAST_FEE`, never refunded; if no window was open, `dial.buffer = ''`; Item status `STOLEN`; new Theft with `windowLeft = GOLDEN_WINDOW`; `STOLEN`.
- Each window counts down alone. At 0: `FINAL`, `-lossOf(thing)`; for an Item status `LOST` and `leaks[item] = true`; `LOSS_FINAL`. A Slip or Jar theft creates no Leak. The loss depends on what was given, not on what was asked.
- `pressDigit` (only while `RUNNING`): next digit of `DIAL_NUMBER` → append, `ok: true`. Wrong → buffer becomes `'1'` if the digit is 1, else `''`, `ok: false`. No digit for `DIGIT_TIMEOUT` → cleared. Keyboard and keypad use the same function. The keypad works while a panel is open.
- 1930 complete: clear the buffer. Open windows → ALL become `RESCUED`, Items glide home from the PHONE, Recap rows become `RESCUED`, no points, `DIALED` with `RESCUED`. None open → `TOO_LATE` if a theft of this Day is `FINAL`, else `NOTHING_STOLEN`.

### Inside Job

| Phase | What happens |
|---|---|
| `WAITING` → `OPEN` | At `at`, under the conditions of T10. Wanted Item: start at `def.item` and go around `ITEM_ORDER` until one has status `HOME`, `DRAGGED` or `LENT`; `def.item` null → print a Slip. `s.panel = buildInsidePanel`, Target = Inside Job, `PANEL_OPENED` |
| `OPEN` | The clock and PHONE Contacts go on. No LAPTOP Contact arrives |
| → `BUSTED` | SCAMMER ALERT: `applyWin('SCAM')`, row `CAUGHT`, `panel.reveal = 'BUSTED'`, `INSIDE_BUSTED` |
| → `TAKEN` | Anything dropped on the panel: `openTheft`, row `GOT_PAST`, `panel.reveal = 'BURST'`, `panel.holding`, `INSIDE_BURST` |
| → `DONE` | X, ignored or `DAY_TIME`: row `IGNORED`, no points, Streak unchanged. From `BUSTED` or `TAKEN` after `INSIDE_HOLD`. `panel = null`, its Slip removed, `PANEL_CLOSED` |

The real Recap opens later in the same place, through the same `drawPanel`, because `ENDED` also sets `s.panel`.

### Arrivals

Take the first queued Contact per Device whose `arriveAt <= clock`. It arrives if its Device has no Contact, `clock >= deviceFreeAt`, no Inside Job is open, busted or taken (LAPTOP only) and `money > 0`. If `clock + ARRIVE_TIME + decideTime > DAY_TIME`, drop it without cost. Wanted Item `STOLEN` or `LOST`: a Legit Contact is dropped and its Row turns grey; a Scam arrives wanting the Jar, with `def.jar` or `LINES.jarFallback` for the ask line and ASKS.

### End of the Day

- No window open and `isCleanedOut` → `ENDING` with `CLEANED_OUT`; active Contacts withdraw, an open Inside Job closes. This Day does not count as survived.
- `clock >= DAY_TIME`, no Contact, no window open, Inside Job not open, busted or taken → `ENDING` with `DAY_DONE`, or `DAILY_DONE` on Day `DAILY_DAYS` of a Daily Desk Run. The clock display stays at 0:00 in overtime.
- After `DAY_END_DELAY` and with no Contact left → `ENDED`: `daysSurvived + 1` unless `CLEANED_OUT`; cancel the drag; button `READY`; Target null; set the Recap or end panel; emit `PANEL_OPENED`, `CASES_UNLOCKED` (types of all Scam rows), `DAY_ENDED`.

### Day generation (`buildDay`)

Use `createRng(seed + '#' + day)` with one `fork` per numbered part, so that a change in one part does not shift the others. Same seed, Day and Leaks → same plan. Day 1 has no Leaks, so the Daily Desk starts identical for everyone.

1. **Authored Day 1** (`args.authored`): Contacts, levels, times and Rows from `config.authored`, REFs as written, `FAKE_RESULTS` at 58. Continue with 6 and 7.
2. **Headlines.** NORMAL: `content.headlines` of this Day. DAILY: `createRng(seed + '#headlines').shuffle(types)`, entry `day - 1`. **Known types**: all headlines of earlier Days (DAILY: earlier entries), plus `ACCOUNT_FROZEN` and `CUSTOMS_PARCEL`. After the last headline: all types.
3. **Inside Job.** Chance `INSIDE_JOB_CHANCE`, variant from `INSIDE_JOB_VARIANTS`. It uses one LAPTOP slot.
4. **Contacts**, never more per Device than `capacity`:
   - Scams: `contactCount - legitCount`. Each headline once, a single headline twice with `HEADLINE_TWICE_CHANCE`, the rest from known types without repeating while possible. Only defs with `minDay <= day`. CONTACTS Leak and `FAMILY_NEW_NUMBER` not yet known: it replaces the last non-headline Scam, or the second copy. IDCARD Leak: the same for `DIGITAL_ARREST` with `EARLY_ARREST_CHANCE`.
   - Legit: `legitCount`, each type once, only defs whose Item is not lost. First `twins` defs whose `org` a planned Scam copies, then support until `minSupport`, then any.
   - Level: random from `config.levels` that the def has. OBVIOUS or ONE_FIELD always exists.
5. **Schedule.** Shuffle each Device's list (the Inside Job is an entry of the LAPTOP list). The first entry arrives at `FIRST_ARRIVAL_PHONE` or `FIRST_ARRIVAL_LAPTOP`, each next one `slotTime` later. `slotTime` = `ARRIVE_TIME + decide time + ANSWER_HOLD + LEAVE_TIME + DEVICE_GAP`; Inside Job: `decideTimeFor(day, 'SMS') + 2 * DEVICE_GAP`. Latest arrival = `DAY_TIME - ARRIVE_TIME - decide time`. Spread half of the unused time randomly between the entries. With `config.slots`, fill those slots and use `insideJobAt`.
6. **Check Sheet.** Rows of all planned Legit Contacts, then of names copied by Scams, up to `SHEET_ROWS_MAX`; then other `orgs` until `SHEET_ROWS_MIN`. Shuffle. REF on generated Days: replace the last group of digits by the same number of different digits from 2 to 9.
7. **Tags, Leaks, texts.** Legit: copy of the Row, `asks = def.asks`. Scam: `buildTag`; then the first `leakTexts` entry with an active Leak replaces its texts, applies `applyLeakToTag` (claim `ORG` only; claim `NAME` changes only texts) and sets `leakUsed`. `applyLeakToTag`: fewer than 2 Mismatches → unchanged; REF wrong → real REF; else FROM wrong and not `fromProtected` → real FROM; else unchanged. Codes: 4 digits, unique in the Day, never `1930`.
8. **Check.** `deriveTruth` MUST equal `def.truth` for every planned Contact. If not, repeat 6 and 7 with another fork label.

Checked by calculation: with these times 6, 6, 7 and 8 Contacts plus an Inside Job fit into Days 2, 3, 4 and 5.

### Loop, pause and app states (`src/main.ts`)

```ts
const dt = Math.min(MAX_FRAME_DT, (now - last) / 1000); last = now; acc += dt;
let events: GameEvent[] = [];
while (acc >= STEP) {                       // actions go into the first step only
  const r = stepSim(sim, first ? input.take() : EMPTY_INPUT, STEP);
  sim = r.state; events.push(...r.events); first = false; acc -= STEP;
}
```

`first` is true at the start of each frame. If no step runs in a frame, do not call `take()`, so no input is lost. In `EMPTY_INPUT` steps, pass the last `hover` and `compact` on.

- **Pause** while the tab is hidden or the window is portrait (height > width), only in `DAY_INTRO`, `PLAYING`, `RECAP` and `CLEANED_OUT`: no steps, `input.cancel()`, `audio.suspend()`, overlay text `LINES.portrait` or `LINES.paused`. It ends when the reason is gone and the player taps or presses a key; that input is swallowed. Set `last = now` on resume. Lost keyboard focus alone does not pause.
- `audio.unlock()` on every pointerdown and keydown until it runs.

| App state | Shown | Leaves by |
|---|---|---|
| `TITLE`, `PROMISE`, `CASE_FILES` | DOM screen, input disabled, no steps | Screen handlers. First visit: TITLE → PROMISE → DAY_INTRO. Later: TITLE → DAY_INTRO |
| `DAY_INTRO` | Sim in `INTRO` | `DAY_STARTED` → `PLAYING` |
| `PLAYING` | Sim in `RUNNING` or `ENDING` | `DAY_ENDED` → `RECAP`, or `CLEANED_OUT` for the other two reasons |
| `RECAP` | Sim in `ENDED` | `PANEL_BUTTON NEXT_DAY` → `nextDay`, `buildDay`, `createSim` |
| `CLEANED_OUT` | Sim in `ENDED` | `PLAY_AGAIN` → new NORMAL Run; `CASE_FILES` (back returns here); `TITLE`; `SHARE` stays |

On `DAY_ENDED`: `addCases`, `recordBest`; Day 1 authored and not `CLEANED_OUT` → `day1Done = true`; Daily Desk Run finished → `recordDaily`. New Run: seed from `crypto.getRandomValues`, or `dateKey(new Date())` for the Daily Desk, fixed at the start. `authored` = NORMAL, Day 1, and (`!save.day1Done` for a normal start, or `?day=1` without `?seed`).

### URL parameters

| Param | Effect |
|---|---|
| `?day=N` | Whole number from 1 to 99. Opens DAY_INTRO of Day N directly |
| `?leak=card` | Also `passbook`, `idcard`, `contacts`, several separated by commas. That Leak is active and that Item gone. Without `day`: generated Day 1 |
| `?seed=abc` | 1 to 32 characters of `A-Z a-z 0-9 -`. Fixed seed, generated Day 1 |
| `?debug=1` | `UiFrame.debugLines`, built in `main.ts`: fps, status, clock, Target, and the truth and outcome of each Contact |

Invalid values are ignored. Parameters can be combined. The first three make a practice Run (T12).

## RENDERING

- **Scaling:** canvas fills the window. `scale = min(cssW / VIEW_W, cssH / VIEW_H)`, offsets center it. Backing store = CSS size times `dpr = min(devicePixelRatio, 2)`. Each frame `setTransform(scale * dpr, 0, 0, scale * dpr, offsetX * dpr, offsetY * dpr)`. All drawing uses logical pixels.
- **Draw order:** background (offscreen canvas, redrawn only on resize) → ambient → Devices, ring, messages, LAPTOP ID Tag → Jar, Items, Slips, button → Hands → panel → Inside Job Hand → Check Sheet and PHONE ID Tag → enlarged ID Tag → carried thing → top strip → toasts → overlay. So Hands are above Items, panels above Hands, the Inside Job Hand above its panel, and the running clock is never covered. No Item, Slip, key or button lies under `PANEL_RECT`, so all of them stay reachable while a panel is open. `drawIdTags` is called twice, once per Device.
- A `STOLEN` Item is drawn in the Hand that holds it and nowhere else. `LENT`: in the Legit Hand.
- **Fonts:** import only `@fontsource/baloo-2/latin-500.css`, `latin-700.css`, `latin-800.css` and `@fontsource/kalam/latin-700.css`. Before the first draw wait for `document.fonts.load(...)` of each weight, at most 1.5 s. The latin subset has no ₹ (U+20B9): the browser takes it from `system-ui`. Do not load a second subset for it.
- **Reduced motion** (`prefers-reduced-motion`): no shake, flash, steam or bounce. The Hand still moves, because its reach is the countdown.
- **Light:** budget in DECISIONS.md, LOOK AND SOUND. No `shadowBlur` and no gradient created per frame; no new arrays per frame in hot drawing code; cache wrapped text by string, width and size.
- Text on the Check Sheet and ID Tags is at least `MIN_DETAIL_FONT`.

## CONSTRAINTS

- No text input: no `<input>`, `<textarea>`, `contenteditable`, `prompt`. No `fetch`, `XMLHttpRequest`, `WebSocket`, `sendBeacon`, no external URL, no permission prompt.
- Errors in audio, save, fonts and clipboard never stop the game.
- TypeScript: no `any`, no `@ts-ignore`. Handle a missing array entry, although the compiler does not demand it. Lib is ES2022: no `toSorted`, no `findLast`.

## DEPLOYMENT

1. One manual step, by the user in the browser: repository Settings → Pages → Build and deployment → Source: **GitHub Actions**.
2. Each push to `main` runs `.github/workflows/deploy.yml`: `npm ci`, `npm test`, `npm run build`, deploy of `dist`. `package-lock.json` MUST be committed.
3. Expected address: `https://dronzer2code.github.io/random-muu/`.
4. Fallback: `npm run build`, then drop the folder `dist` on Netlify Drop, or upload a zip of its content to itch.io as an HTML game.

## TESTS

`tests/fixtures.ts` has a small `Content`, `makeSim(contacts)` and `run(sim, seconds, actions?)`. Files are named after the module, so `npx vitest run contacts theft` selects them.

| File | Case | Expected |
|---|---|---|
| `contacts` | `deriveTruth`: all equal / each single field wrong / unknown name / greyed Row | LEGIT / SCAM each / SCAM / unchanged |
| `contacts` | All 6 cells of the answer table | Outcome, money and points as listed above |
| `contacts` | 6 Wins in a row | 100, 125, 150, 175, 200, 200 points |
| `contacts` | Wrong Item, foreign Slip or coins to a Legit Hand | Refused, still active, money unchanged |
| `contacts` | Alert or Hand Over in the exact step the time ends | The player's answer counts |
| `contacts` | Dragged Item when a Scam arrives / a Legit Contact arrives | Stolen, `drag` null / Errand missed, drag goes on |
| `contacts` | `DIGITAL_ARREST`: 2 presses, Target away and back, 1 press | `CAUGHT` only at the third |
| `contacts` | Item stolen while a Scam / a Legit Contact reaches for it | Wants the Jar, arrival time unchanged / `VOID`, no cost |
| `contacts` | Inspect | `tag` null until 0.6 s, then set |
| `theft` | Got Past, CARD, no 1930 | 46000 at once, 38000 after 8 s, `leaks.CARD`, Item `LOST` |
| `theft` | 1930 at 7.9 s, and in the closing step | Item home, 46000, no Leak, Streak 0, no points |
| `theft` | Two windows, one 1930 / first one runs out | Both back / only the first is lost |
| `theft` | `1`,`9`,`9`,`3`,`0` / `1`,`1`,`9`,`3`,`0` / `193` before the theft, then `0` | Fails / works / fails |
| `theft` | 1930 with nothing stolen / after a final loss | `NOTHING_STOLEN` / `TOO_LATE` |
| `sim` | Jam: press at 3.9 s and after 4.0 s | `ALERT_JAMMED` / counts |
| `sim` | Alert without Target / on INTRO / on the real Recap | No cost / Day starts / `REAL_PANEL_ALERTED`, no cost |
| `sim` | Second alert 0.1 s after the first with two Contacts | Ignored |
| `sim` | Drop next to a Hand | Glides home, no answer |
| `sim` | Inside Job alerted / closed / ignored / fed the CARD | Win / safe / safe at `DAY_TIME` / theft, `BURST` |
| `sim` | Inside Job with the CARD gone | Wants the PASSBOOK |
| `sim` | Theft at 68 s | Day ends only after the window closed |
| `sim` | Contact active at `DAY_TIME` | `WITHDREW`, no cost |
| `sim` | Jar 4000, Got Past | Not Cleaned Out until the window closes |
| `sim` | Day 1 with no input at all | Reaches `ENDED` |
| `score` | Every real panel | `dropHint` null |
| `score` | `FAKE_RESULTS` and Recap of the same Day | Same `title` and `subtitle` |
| `director` | 200 seeds, Days 1 to 16, both modes, all 16 Leak combinations | Truth equals the authored flag; per Device no overlap; every Contact fully decided before `DAY_TIME`; `contactCount` reached without Leaks; 3 to 5 Rows; every Legit name has a Row; no Legit wants a lost Item; `minSupport` met without Leaks |
| `director` | Same arguments twice / Daily Desk Day 1 | Deep equal |
| `director` | Authored Day 1 | Order as in DECISIONS.md, at most one overlap |
| `data` | Every def and variant, every level, every Leak combination, with and without Jar fallback | `deriveTruth` equals `def.truth` |
| `data` | Bank Scams (`fromProtected`) | FROM never equal, no INSIDER, also with a Leak; no Scam tag contains `1600` |
| `data` | Mismatch count per level | As in the rules for the data |
| `data` | Texts | Lines at most 90 characters; 15 Scam and 14 Legit types; 16 Case Files; `@` and links only `.example`; no Legit CALL or VIDEO wants CARD or PASSBOOK |
| `save` | null, broken JSON, wrong version, throwing storage | Defaults, no exception |
| `save` | Daily Streak: next date / gap / same date | +1 / 1 / unchanged |
| `purity` | Sources through `import.meta.glob` with `?raw` | No `document`, `window`, `Math.random`, `Date` in core and data; no `secret`, `deriveTruth`, `findMismatches` in render and audio; no network or text input calls in `src` |
| `bots` (later) | "alert all", "give all", "give all + 1930", "do nothing" over 200 seeds | Each survives fewer Days (median) than a bot with one mistake per Day |

### Smoke check of the built site

`scripts/smoke.mjs`, run with `npm run build && node scripts/smoke.mjs`. It serves `dist` under a sub-path like GitHub Pages does.

```js
import { createServer } from 'node:http';
import { readFile, readdir } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { gzipSync } from 'node:zlib';

const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.woff': 'font/woff' };
const server = createServer(async (req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/^\/sub\//, '');
  try {
    const body = await readFile(join('dist', normalize(path || 'index.html')));
    res.writeHead(200, { 'content-type': types[extname(path)] ?? 'text/html' }).end(body);
  } catch { res.writeHead(404).end(); }
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const base = `http://127.0.0.1:${server.address().port}/sub/`;
const problems = [];

const html = await (await fetch(base)).text();
for (const id of ['id="game"', 'id="screens"']) if (!html.includes(id)) problems.push(`missing ${id}`);
const refs = [...html.matchAll(/(?:src|href)="([^"#]+)"/g)].map((m) => m[1]).filter((r) => !r.startsWith('data:'));
if (refs.length === 0) problems.push('no assets in index.html');
for (const ref of refs) {
  if (/^(https?:)?\/\//.test(ref) || ref.startsWith('/')) problems.push(`not relative: ${ref}`);
  const r = await fetch(new URL(ref, base));
  if (!r.ok) problems.push(`${r.status} ${ref}`);
}
let bytes = 0;
for (const f of await readdir('dist', { recursive: true })) {
  if (!/\.(js|css)$/.test(f)) continue;
  const text = await readFile(join('dist', f), 'utf8');
  bytes += gzipSync(text).length;
  for (const bad of ['XMLHttpRequest', 'WebSocket', 'sendBeacon']) if (text.includes(bad)) problems.push(`${bad} in ${f}`);
}
if (bytes > 150 * 1024) problems.push(`JS + CSS ${bytes} bytes gzipped, budget 150 KB`);
server.close();
console.log(problems.length ? problems.join('\n') : `smoke ok, ${refs.length} assets, ${bytes} bytes gzipped`);
process.exitCode = problems.length ? 1 : 0;
```

It does not replace one look at the public URL: title appears, Day 1 starts, console without errors.

## VALIDATION

- [ ] `npm run typecheck` and `npm test` pass.
- [ ] No exported name differs from MODULE CONTRACTS.
- [ ] The smoke check passes, locally and before the first public link is shared.

## UNKNOWN

- Whether the Pages source is already set to GitHub Actions.
- The final texts, Row details and Day 1 times, until GAME_DESIGN.md exists.
