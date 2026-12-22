// file: src/core/types.ts

// ---------- Basics ----------
export interface Vec2 { x: number; y: number }
export interface Rect { x: number; y: number; w: number; h: number }

export type Device = 'PHONE' | 'LAPTOP';
export type ItemId = 'CARD' | 'PASSBOOK' | 'IDCARD' | 'CONTACTS';
/** SMS and CALL use the PHONE, MAIL and VIDEO use the LAPTOP. */
export type Channel = 'SMS' | 'CALL' | 'MAIL' | 'VIDEO';
export type Truth = 'LEGIT' | 'SCAM';
export type Digit = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;

/** The 15 Headline Scams. All of them arrive as a Contact. */
export type ScamContactType =
  | 'ACCOUNT_FROZEN' | 'CUSTOMS_PARCEL' | 'PRIZE' | 'DIGITAL_ARREST'
  | 'FAMILY_NEW_NUMBER' | 'TASK_JOB' | 'FAKE_SUPPORT' | 'RECEIVE_MONEY_QR'
  | 'POWER_CUT_NOTICE' | 'CALL_FORWARD' | 'BOSS_SCAM' | 'FAKE_APP'
  | 'INVESTMENT_TIP' | 'LOAN_OFFER' | 'SIM_SWAP';
/** All 16 Case Files. */
export type ScamType = ScamContactType | 'INSIDE_JOB';
export type LegitType =
  | 'COURIER_CODE' | 'POWER_BILL' | 'BANK_SUPPORT' | 'TELECOM_SUPPORT'
  | 'INTERNET_SUPPORT' | 'SHOP_SUPPORT' | 'GAS_SUPPORT' | 'HOSPITAL_DESK'
  | 'INSURANCE_SUPPORT' | 'SALARY_FORM' | 'JOB_INTERVIEW' | 'MAA_CALL'
  | 'FRIEND_SPLIT' | 'RENT';

/** Costume of the claimed name (table in ART_AUDIO.md). Never says whether the claim is true. */
export type SleeveId =
  | 'COURIER' | 'BANK' | 'POWER' | 'UNIFORM' | 'TELECOM' | 'INTERNET' | 'SHOP'
  | 'HOSPITAL' | 'INSURANCE' | 'HR' | 'MAA' | 'FRIEND' | 'LANDLORD';

// ---------- Core mechanic: Check Sheet and ID Tag ----------
export type TagField = 'from' | 'ref' | 'asks';

/** One Row of the Check Sheet. Strings are exactly what the player reads and what is compared. */
export interface CheckSheetRow {
  /** OrgDef.id */
  id: string;
  name: string;
  from: string;
  ref: string;
  /** Allowed ASKS texts. Drawn joined with " or ". */
  mayAsk: readonly string[];
  /** The Item this Row needs was stolen. Only drawn grey: it does NOT change the truth rule. */
  greyed: boolean;
  /** Set only by the answer to the Legit Contact of this Row. Also no effect on the truth rule. */
  mark: 'NONE' | 'DONE' | 'MISSED';
}

export interface IdTag { from: string; ref: string; asks: string }

/** One wrong field, for the Recap. real is '' if the name is not on the Check Sheet. */
export interface Mismatch { field: TagField; claimed: string; real: string }

export type MismatchLevel = 'OBVIOUS' | 'ONE_FIELD' | 'LOOKALIKE' | 'INSIDER';

// ---------- Things ----------
/** The one thing a Contact asks for. */
export type Want =
  | { kind: 'ITEM'; item: ItemId }
  | { kind: 'SLIP' }
  | { kind: 'JAR'; amount: number };

/** What was really taken. */
export type StolenThing =
  | { kind: 'ITEM'; item: ItemId }
  | { kind: 'SLIP' }
  | { kind: 'JAR' };

/** What the player carries. */
export type DragThing =
  | { kind: 'ITEM'; item: ItemId }
  | { kind: 'SLIP'; slipId: number }
  | { kind: 'COINS' };

/** Permanent for the Run. leaks[item] === true also means: that Item is gone for good. */
export type Leaks = Record<ItemId, boolean>;

// ---------- Content (filled by src/data, texts from GAME_DESIGN.md) ----------
/** A real organization or person. Source of every Check Sheet Row. */
export interface OrgDef {
  id: string;
  name: string;
  from: string;
  /** Nearly right version of `from`, for 'ALIKE'. null: no lookalike exists. */
  fromAlike: string | null;
  /** Used as written on the hand-authored Day 1. On generated Days its digits are replaced. */
  ref: string;
  mayAsk: readonly string[];
  /** true for the bank: no Scam may ever show this `from`, not even with a Leak. */
  fromProtected: boolean;
}

/**
 * MATCH: copy of the real value. ALIKE: OrgDef.fromAlike, or the real ref with two digits swapped.
 * text: exactly this text.
 */
export type FieldSpec = 'MATCH' | 'ALIKE' | { text: string };
export interface TagSpec {
  from: FieldSpec;
  ref: FieldSpec;
  /** Replaces ContactDef.asks for this level. */
  asks?: string;
}

export interface SlipDef {
  /** For example "Delivery code" or "Payment OTP". */
  title: string;
  /** For example "Tortoise Courier. For the delivery person only." Always fully visible. */
  note: string;
}

interface ContactDefBase {
  /** Unique, for example "power_bill_a". Variants A and B are separate defs with the same type. */
  id: string;
  /** Per variant: channel and want may differ from other variants of the type. */
  channel: Channel;
  want: Want;
  sleeve: SleeveId;
  /** ASKS field of the ID Tag. MUST describe `want` in words, for example "delivery code". */
  asks: string;
  /** 1 or 2 message lines, each at most MAX_LINE_CHARS after filling. */
  lines: readonly string[];
  /** Last message line: asks for the wanted thing. */
  ask: string;
  /** Required if want.kind is 'SLIP', otherwise null. */
  slip: SlipDef | null;
}

export interface LeakText {
  leak: ItemId;
  lines?: readonly string[];
  ask?: string;
}

export interface ScamDef extends ContactDefBase {
  /** Authored flag. Used only by tests and the director. The game uses deriveTruth(). */
  truth: 'SCAM';
  type: ScamContactType;
  /** ORG: copies the name of a real OrgDef. NAME: a name that is never on a Check Sheet. */
  claim: { kind: 'ORG'; org: string } | { kind: 'NAME'; name: string };
  /** At least OBVIOUS or ONE_FIELD. With claim NAME: only OBVIOUS, all fields as text. */
  tags: Partial<Record<MismatchLevel, TagSpec>>;
  /** First entry whose Leak is active is used. */
  leakTexts: readonly LeakText[];
  /** Used when the wanted Item is gone. null: LineBook.jarFallback. */
  jar: { ask: string; asks: string } | null;
  /** Recap: one line on what gives this scam away in real life. */
  tell: string;
  /** 1, or ARREST_PRESSES for DIGITAL_ARREST. */
  presses: number;
  /** First Day this variant may be used. 1 for most, 2 for ACCOUNT_FROZEN B. */
  minDay: number;
}

export interface LegitDef extends ContactDefBase {
  /** Authored flag, see ScamDef.truth. */
  truth: 'LEGIT';
  type: LegitType;
  /** OrgDef.id. `asks` MUST be in OrgDef.mayAsk. */
  org: string;
  /** Counts as customer support. */
  support: boolean;
  /** Recap: one line on why this was real. */
  proof: string;
}

export type ContactDef = ScamDef | LegitDef;

export type InsideJobVariant = 'FAKE_RESULTS' | 'FAKE_RECONNECT' | 'FAKE_TIP' | 'FAKE_BADGE';
export interface InsideJobDef {
  variant: InsideJobVariant;
  /** null: use the real Recap header (FAKE_RESULTS). */
  title: string | null;
  body: readonly string[];
  /** May contain {thing}, for example "Drag your {thing} here to save your score". */
  dropHint: string;
  /** null: wants a Slip (FAKE_RECONNECT). */
  item: ItemId | null;
  /** Recap text. MUST quote the Promise. */
  tell: string;
}

export interface CaseFile {
  type: ScamType;
  title: string;
  how: string;
  tell: string;
  todo: string;
}

export type GoalId = 0 | 1 | 2 | 3;
export type PanelButtonId =
  | 'START_DAY' | 'NEXT_DAY' | 'PLAY_AGAIN' | 'SHARE' | 'CASE_FILES' | 'TITLE';
export type ToastId =
  | 'nothingStolen' | 'tooLate' | 'rescued' | 'realPanel' | 'noTarget'
  | 'jammed' | 'refused' | 'realPanelDrop';

/** All fixed interface texts, in src/data/lines.ts. */
export interface LineBook {
  promise: string;
  goals: readonly [string, string, string, string];
  /** Word for {thing} in Inside Job texts. */
  itemWords: Record<ItemId, string>;
  cardBack: string;
  legitNote: string;
  sheetTitle: string;
  sheetColumns: Record<'name' | TagField, string>;
  tagBack: string;
  jarFallback: { ask: string; asks: string };
  insideSlip: SlipDef;
  /** "DAY {day} COMPLETE" */
  recapTitle: string;
  /** "Today's scam: {scam}" */
  recapSubtitle: string;
  introTitle: string;
  cleanedOutTitle: string;
  dailyDoneTitle: string;
  recoveryNote: string;
  portrait: string;
  paused: string;
  toast: Record<ToastId, string>;
  buttons: Record<PanelButtonId, string>;
}

// ---------- Day planning ----------
export interface AuthoredRow {
  /** Seconds after the Day start. */
  at: number;
  /** ContactDef.id */
  defId: string;
  /** For Scams. null for Legit Contacts. */
  level: MismatchLevel | null;
  /** Overrides DECIDE_TIME for this Contact. null: normal rule. */
  decideTime: number | null;
}

export interface FixedSlot { at: number; device: Device }

export interface DayConfig {
  day: number;
  /** Lines on the DAY_INTRO panel. */
  intro: readonly string[];
  /** Normal Contacts, without the Inside Job: 4, 6, 6, 7, then 8. */
  contactCount: number;
  /** Of contactCount. */
  legitCount: number;
  /** At least this many Legit Contacts have support === true. */
  minSupport: number;
  /** Wanted number of Twin pairs. */
  twins: number;
  /** Mismatch levels allowed on this Day. */
  levels: readonly MismatchLevel[];
  /** Hand-authored Contacts and the OrgDef ids on the Check Sheet. Only Day 1. */
  authored: { rows: readonly AuthoredRow[]; sheet: readonly string[] } | null;
  /** Fixed arrival slots for the generated version. Only Day 1; null: computed schedule. */
  slots: readonly FixedSlot[] | null;
  /** Fixed Inside Job time (Day 1), or null: placed in the LAPTOP schedule. */
  insideJobAt: number | null;
}

export interface Content {
  orgs: readonly OrgDef[];
  scams: readonly ScamDef[];
  legits: readonly LegitDef[];
  insideJobs: Readonly<Record<InsideJobVariant, InsideJobDef>>;
  /** Headline Scams in order. Day 1 has two. */
  headlines: readonly { day: number; type: ScamContactType }[];
}

export interface PlannedContact {
  arriveAt: number;
  device: Device;
  def: ContactDef;
  /** Claimed name. */
  name: string;
  /** Final ID Tag, Leak effect included. */
  tag: IdTag;
  /** Message lines, the ask last. Everything filled except {balance}. */
  lines: readonly string[];
  /** null for Legit. */
  level: MismatchLevel | null;
  leakUsed: ItemId | null;
  /** 4 digits for the Slip, never "1930", unique within the Day. */
  code: string;
  decideTime: number;
}

export interface PlannedInsideJob { at: number; def: InsideJobDef; code: string }

export interface DayPlan {
  day: number;
  intro: readonly string[];
  /** Headline Scams of this Day. Empty after the last one. */
  headlines: readonly ScamContactType[];
  sheet: readonly CheckSheetRow[];
  /** Sorted by arriveAt. */
  contacts: readonly PlannedContact[];
  insideJob: PlannedInsideJob | null;
}

// ---------- Runtime: Contact ----------
/** ARRIVING and REACHING are "active": the player can answer. */
export type ContactPhase = 'ARRIVING' | 'REACHING' | 'ANSWERED' | 'LEAVING';

export type Outcome =
  | 'CAUGHT'         // Scam, SCAMMER ALERT. Win
  | 'ERRAND_DONE'    // Legit, Hand Over. Win
  | 'FALSE_ALERT'    // Legit, SCAMMER ALERT
  | 'GOT_PAST'       // Scam, Hand Over or no answer
  | 'RESCUED'        // Recap only: GOT_PAST reversed by 1930
  | 'ERRAND_MISSED'  // Legit, no answer
  | 'VOID'           // Legit, its Item was stolen. No penalty
  | 'WITHDREW'       // DAY_TIME reached. No Win, no penalty
  | 'IGNORED';       // Inside Job closed with X or left alone

export interface ContactSecret {
  /** Result of deriveTruth() at arrival. */
  truth: Truth;
  /** ID Tag that is still face down. */
  tag: IdTag;
  def: ContactDef;
  leakUsed: ItemId | null;
  pressesLeft: number;
}

export interface Contact {
  /** 1, 2, 3... in order of arrival within the Day. */
  id: number;
  device: Device;
  channel: Channel;
  sleeve: SleeveId;
  /** Claimed name = sender label. */
  name: string;
  /** All message lines, the ask is the last one. */
  lines: string[];
  linesShown: number;
  /** null: Inspect not started. Counts up to INSPECT_TIME. */
  inspectT: number | null;
  /** null while the ID Tag is face down. */
  tag: IdTag | null;
  want: Want;
  phase: ContactPhase;
  /** Seconds in the current phase. */
  phaseT: number;
  /** Full reach time of this Contact. */
  decideTime: number;
  /** 0 to decideTime. */
  reachT: number;
  /** Points the Hand has passed, trail[0] = where the arm leaves the Device. Arm = trail + tip. */
  trail: Vec2[];
  /** Current position of the fingertips. */
  tip: Vec2;
  /** Remaining points to the goal, last one = goal. */
  path: Vec2[];
  warned: boolean;
  /** null until the answer is locked in. */
  exposed: Truth | null;
  outcome: Outcome | null;
  /** What the Hand holds after the answer. */
  holding: StolenThing | null;
  secret: ContactSecret;
}

export type Target =
  | { kind: 'CONTACT'; contactId: number }
  | { kind: 'INSIDE_JOB' }
  | null;

// ---------- Runtime: Desk ----------
export interface ButtonState {
  mode: 'READY' | 'JAMMED';
  jamLeft: number;
  guardLeft: number;
  /** Set only after the first of several presses on the current Target, so it gives nothing away before. */
  pressesLeft: number | null;
}

/** LENT: a Legit Hand is looking at it. STOLEN: Golden Window open. LOST: gone for the Run. */
export type ItemStatus = 'HOME' | 'DRAGGED' | 'LENT' | 'STOLEN' | 'LOST';
export interface ItemState {
  status: ItemStatus;
  /** Center. */
  pos: Vec2;
  /** While > 0 the Item glides to its home position. */
  glideLeft: number;
  /** Seconds left in LENT. */
  lentLeft: number;
}

export interface Slip {
  id: number;
  /** null: printed for an Inside Job. */
  contactId: number | null;
  home: Vec2;
  pos: Vec2;
  glideLeft: number;
  dragged: boolean;
  title: string;
  code: string;
  note: string;
}

export interface Drag {
  pointerId: number;
  thing: DragThing;
  /** Pointer position. */
  pointer: Vec2;
  /** Object center minus pointer at pick-up. */
  grab: Vec2;
  origin: Vec2;
  /** Largest distance from origin so far. */
  travel: number;
}

// ---------- Runtime: theft and 1930 ----------
export type Source = { kind: 'CONTACT'; contactId: number } | { kind: 'INSIDE_JOB' };
export interface Theft {
  id: number;
  source: Source;
  thing: StolenThing;
  windowLeft: number;
  status: 'OPEN' | 'RESCUED' | 'FINAL';
}

export interface DialState {
  /** Correct digits so far: '', '1', '19' or '193'. */
  buffer: string;
  /** Seconds since the last digit. */
  idleT: number;
}
export type DialResult = 'RESCUED' | 'NOTHING_STOLEN' | 'TOO_LATE';

// ---------- Runtime: Inside Job and panels ----------
export type InsidePhase = 'WAITING' | 'OPEN' | 'BUSTED' | 'TAKEN' | 'DONE';
/** Has no ID Tag and is exempt from deriveTruth(): it is always a Scam. */
export interface InsideJob {
  def: InsideJobDef;
  at: number;
  code: string;
  phase: InsidePhase;
  phaseT: number;
  /** Resolved when it opens. */
  want: Want;
}

export interface PanelButton { id: PanelButtonId; label: string }

/** One model for DAY_INTRO, Recap, CLEANED_OUT and Inside Job. There is no "fake" field on purpose. */
export interface PanelModel {
  title: string;
  subtitle: string;
  body: readonly string[];
  rows: readonly RecapRow[];
  /** Text in the dashed drop area. Real panels: always null (the Promise). */
  dropHint: string | null;
  /** 0 to 3 buttons in the bottom row. */
  buttons: readonly PanelButton[];
  /** Changes only after an Inside Job is answered. */
  reveal: 'NONE' | 'BUSTED' | 'BURST';
  /** Seconds since the panel opened, or since `reveal` changed. */
  t: number;
  /** What the bursting Hand holds. */
  holding: StolenThing | null;
}

export interface RecapRow {
  /** Claimed name, or the panel title for an Inside Job. */
  who: string;
  source: Source;
  truth: Truth;
  type: ScamType | LegitType;
  outcome: Outcome;
  /** Empty for Legit Contacts and Inside Jobs. */
  mismatches: readonly Mismatch[];
  /** ScamDef.tell, LegitDef.proof or InsideJobDef.tell. */
  tell: string;
  /** Set when the Scam used a Leak. */
  leakUsed: ItemId | null;
}

// ---------- Run and sim ----------
export type RunMode = 'NORMAL' | 'DAILY';
export interface RunState {
  mode: RunMode;
  seed: string;
  /** true: started by a URL param. Does not count for best results or Daily Streak. */
  practice: boolean;
  day: number;
  daysSurvived: number;
  money: number;
  points: number;
  /** Streak: Wins in a row. Not the Daily Streak. */
  streak: number;
  bestStreak: number;
  leaks: Leaks;
  goal: GoalId;
  stats: { wins: number; falseAlerts: number; gotPast: number; rescued: number; missed: number };
}

/** INTRO: DAY_INTRO panel, clock at 0. ENDED: Recap or CLEANED_OUT panel. */
export type SimStatus = 'INTRO' | 'RUNNING' | 'ENDING' | 'ENDED';
export type EndReason = 'DAY_DONE' | 'CLEANED_OUT' | 'DAILY_DONE';

export interface SimSecret {
  /** Planned Contacts that have not arrived, sorted by arriveAt. */
  queue: PlannedContact[];
  inside: InsideJob | null;
  nextContactId: number;
  nextSlipId: number;
  nextTheftId: number;
}

export interface SimState {
  run: RunState;
  status: SimStatus;
  /** Seconds since the Day start. Also runs while an Inside Job is open and during overtime. */
  clock: number;
  headlines: readonly ScamContactType[];
  endReason: EndReason | null;
  endingLeft: number;
  /** The Check Sheet. Always visible. */
  sheet: CheckSheetRow[];
  /** Column the player highlighted by tapping an ID Tag field. No verdict. */
  highlight: { contactId: number; field: TagField } | null;
  /** Contact whose ID Tag and same-name Row are shown enlarged (small screens only). */
  zoomContactId: number | null;
  /** At most one per Device, in order of arrival. */
  contacts: Contact[];
  /** Clock time from which the Device accepts the next Contact. */
  deviceFreeAt: Record<Device, number>;
  target: Target;
  button: ButtonState;
  items: Record<ItemId, ItemState>;
  slips: Slip[];
  drag: Drag | null;
  /** All thefts of this Day. */
  thefts: Theft[];
  dial: DialState;
  panel: PanelModel | null;
  /** Show the back of the CARD. */
  cardBack: boolean;
  cardBackLeft: number;
  recap: RecapRow[];
  secret: SimSecret;
}

/** What render and audio get. No `secret`, read-only. SimState is assignable to it. */
export type ViewContact = Readonly<Omit<Contact, 'secret'>>;
export type ViewState = Readonly<Omit<SimState, 'secret' | 'contacts'>> & {
  readonly contacts: readonly ViewContact[];
};

// ---------- Input ----------
/** pointerId: PointerEvent.pointerId, so a second finger can press the button during a drag. */
export type InputAction =
  | { type: 'DOWN'; pointerId: number; at: Vec2 }
  | { type: 'MOVE'; pointerId: number; at: Vec2 }
  | { type: 'UP'; pointerId: number; at: Vec2 }
  /** pointercancel, window blur, pause: the carried thing glides home, no drop. */
  | { type: 'CANCEL' }
  | { type: 'ALERT' }
  | { type: 'SWITCH_TARGET' }
  | { type: 'DIGIT'; digit: Digit }
  | { type: 'CLOSE_PANEL' }
  /** Enter: starts the Day on DAY_INTRO, otherwise ignored. */
  | { type: 'CONFIRM' };

export interface InputFrame {
  /** In the order they happened. */
  actions: readonly InputAction[];
  /** Mouse position without a pressed button. null for touch. */
  hover: Vec2 | null;
  /** true when the game area is shown less than COMPACT_BELOW_PX CSS pixels high. */
  compact: boolean;
}

/** What a Hand can reach for. */
export type HandGoal = ItemId | 'JAR' | 'SLIP';
/** Cubic curve: start, two control points, end. */
export type Curve = readonly [Vec2, Vec2, Vec2, Vec2];

/** Topmost thing under a point. */
export type Hit =
  | { kind: 'ZOOM' }
  | { kind: 'PANEL_CLOSE' }
  | { kind: 'PANEL_BUTTON'; id: PanelButtonId }
  | { kind: 'PANEL' }
  | { kind: 'ALERT_BUTTON' }
  | { kind: 'KEYPAD'; digit: Digit }
  | { kind: 'SLIP'; slipId: number }
  | { kind: 'ITEM'; item: ItemId }
  | { kind: 'JAR' }
  /** Face-down ID Tag, or face-up outside its fields. */
  | { kind: 'TAG'; contactId: number }
  | { kind: 'TAG_FIELD'; contactId: number; field: TagField }
  | { kind: 'HAND'; contactId: number }
  | { kind: 'DEVICE'; device: Device }
  | { kind: 'NONE' };

// ---------- Events ----------
/** Before ANSWERED no event carries the truth. PANEL_OPENED is the same for real and fake panels. */
export type GameEvent =
  | { type: 'DAY_STARTED'; day: number }
  | { type: 'CLOCK_LOW'; secondsLeft: number }
  | { type: 'CONTACT_ARRIVED'; contactId: number; device: Device; channel: Channel }
  | { type: 'LINE_SHOWN'; contactId: number; index: number }
  | { type: 'REACH_WARNING'; contactId: number; device: Device }
  | { type: 'WANT_CHANGED'; contactId: number }
  | { type: 'SLIP_PRINTED'; slipId: number }
  | { type: 'SLIP_GONE'; slipId: number; at: Vec2 }
  | { type: 'INSPECT_STARTED'; contactId: number }
  | { type: 'INSPECT_DONE'; contactId: number }
  | { type: 'FIELD_HIGHLIGHTED'; contactId: number; field: TagField }
  | { type: 'ROW_GREYED'; rowId: string }
  | { type: 'TARGET_CHANGED'; target: Target; by: 'PLAYER' | 'AUTO' }
  | { type: 'DRAG_STARTED'; thing: DragThing }
  | { type: 'DROP_RETURNED'; thing: DragThing; from: Vec2; reason: 'NO_HIT' | 'REFUSED' | 'REAL_PANEL' | 'CANCELLED' }
  | { type: 'ALERT_PRESSED'; pressesLeft: number }
  | { type: 'ALERT_JAMMED' }
  | { type: 'ALERT_NO_TARGET' }
  | { type: 'REAL_PANEL_ALERTED' }
  | { type: 'BUTTON_READY' }
  | { type: 'ANSWERED'; contactId: number; device: Device; truth: Truth; outcome: Outcome; tip: Vec2; points: number }
  | { type: 'CONTACT_GONE'; contactId: number; device: Device }
  | { type: 'MONEY_CHANGED'; delta: number; total: number }
  | { type: 'STOLEN'; theftId: number; thing: StolenThing }
  | { type: 'DIGIT'; digit: Digit; ok: boolean; buffer: string }
  | { type: 'DIAL_CLEARED' }
  | { type: 'DIALED'; result: DialResult; things: readonly StolenThing[] }
  | { type: 'LOSS_FINAL'; theftId: number; thing: StolenThing; leak: ItemId | null }
  | { type: 'PANEL_OPENED' }
  | { type: 'PANEL_CLOSED' }
  | { type: 'INSIDE_BUSTED'; points: number }
  | { type: 'INSIDE_BURST'; thing: StolenThing }
  | { type: 'PANEL_BUTTON'; id: PanelButtonId }
  | { type: 'CASES_UNLOCKED'; types: readonly ScamType[] }
  | { type: 'DAY_ENDED'; reason: EndReason };

export interface StepResult { state: SimState; events: GameEvent[] }

// ---------- App, save, share ----------
export type AppState =
  | 'TITLE' | 'PROMISE' | 'DAY_INTRO' | 'PLAYING' | 'RECAP' | 'CLEANED_OUT' | 'CASE_FILES';

export interface UrlParams {
  day: number | null;
  seed: string | null;
  leaks: readonly ItemId[];
  debug: boolean;
}

export interface SaveData {
  version: 1;
  promiseSeen: boolean;
  goal: GoalId;
  muted: boolean;
  /** true after the hand-authored Day 1 was completed once. */
  day1Done: boolean;
  bestDays: number;
  bestPoints: number;
  cases: ScamType[];
  daily: {
    /** Last date (YYYY-MM-DD) with a finished Daily Desk Run. */
    lastDate: string | null;
    /** Daily Streak: dates in a row. */
    dailyStreak: number;
    /** Result of the first finished Run on lastDate. */
    days: number;
    points: number;
  };
}

/** Per-frame information for the renderer that is not game state. */
export interface UiFrame {
  /** Seconds since page load, for idle motion. */
  time: number;
  reducedMotion: boolean;
  muted: boolean;
  /** Text on a plain sheet over the whole canvas while paused, or null. */
  overlay: string | null;
  goalLabel: string;
  /** Only with ?debug=1. */
  debugLines: readonly string[] | null;
}

/** Logical (1280x720) to CSS pixels of the canvas element. */
export interface Viewport { scale: number; offsetX: number; offsetY: number }
