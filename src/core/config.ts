// file: src/core/config.ts
import type { Device, Digit, InsideJobVariant, ItemId, Rect, TagField, Vec2 } from './types';

// ========== Rules from DECISIONS.md ==========
export const DECIDE_TIME = 14;
export const DECIDE_TIME_LAPTOP_BONUS = 3;   // MAIL and VIDEO
export const DECIDE_TIME_STEP = 1;           // shorter per Day from Day 2 on
export const DECIDE_TIME_MIN = 8;            // before the LAPTOP bonus
export const INSPECT_TIME = 0.6;
export const MAX_LINE_CHARS = 90;
export const SHEET_ROWS_MIN = 3;
export const SHEET_ROWS_MAX = 5;

export const START_MONEY = 50000;
export const WIN_POINTS = 100;
export const STREAK_BONUS = 25;
export const STREAK_BONUS_MAX = 100;
export const ERRAND_REWARD = 1000;
export const FALSE_ALERT_COST = 5000;
export const JAM_TIME = 4.0;
export const ERRAND_MISS_COST = 2000;
export const GOT_PAST_FEE = 4000;
export const LOSS_SLIP = 10000;
export const LOSS_CARD = 8000;
export const LOSS_PASSBOOK = 5000;
export const LOSS_IDCARD = 0;
export const LOSS_CONTACTS = 0;
export const LOSS_JAR = 10000;

export const GOLDEN_WINDOW = 8.0;
export const DIAL_NUMBER = '1930';
export const DAY_TIME = 70;
export const DAY1_INSIDE_JOB_AT = 58;
export const INSIDE_JOB_CHANCE = 0.5;
export const ARREST_PRESSES = 3;
export const DAILY_DAYS = 5;
/** Normal Contacts per Day without the Inside Job. The last value repeats. */
export const CONTACTS_PER_DAY: readonly number[] = [4, 6, 6, 7, 8];
export const MIN_SUPPORT_PER_DAY = 2;
export const LOOKALIKE_FROM_DAY = 3;
export const INSIDER_FROM_DAY = 4;
export const LEGIT_RETURN_MAX = 1.2;         // LENT_TIME + GLIDE_TIME must not exceed this
export const COMPACT_BELOW_PX = 500;         // shown canvas height for the enlarged ID Tag
export const ITEM_ORDER: readonly ItemId[] = ['CARD', 'PASSBOOK', 'IDCARD', 'CONTACTS'];
export const INSIDE_JOB_VARIANTS: readonly InsideJobVariant[] =
  ['FAKE_RESULTS', 'FAKE_RECONNECT', 'FAKE_TIP', 'FAKE_BADGE'];
export const TAG_FIELDS: readonly TagField[] = ['from', 'ref', 'asks'];

// ========== Rules added in TRD ==========
export const STEP = 1 / 60;                  // added: fixed timestep
export const MAX_FRAME_DT = 0.1;             // added: clamp for slow frames
export const EPS = 1e-6;                     // added: tolerance for summed time
export const ARRIVE_TIME = 0.4;              // added: Device rings, Hand not yet moving
export const LINE_FIRST = 0;                 // added: first line, seconds after arrival
export const LINE_GAP = 0;                   // added: time between lines, 0 = all at once
export const REACH_WARNING_AT = 3;           // added: seconds left, same for Legit and Scam
export const ANSWER_HOLD = 1.0;              // added: outcome is shown
export const LEAVE_TIME = 0.3;               // added: Hand goes back
export const DEVICE_GAP = 0.3;               // added: pause before the next Contact on a Device
export const FIRST_ARRIVAL_PHONE = 1.0;      // added: first PHONE Contact of a generated Day
export const FIRST_ARRIVAL_LAPTOP = 3.0;     // added: first LAPTOP Contact of a generated Day
export const ALERT_GUARD = 0.35;             // added: see T8
export const DRAG_MIN_DIST = 16;             // added: less travel than this is a tap
export const HAND_DROP_RADIUS = 70;          // added: pointer to Hand tip when dropping
export const HAND_TAP_RADIUS = 48;           // added: pointer to Hand tip when tapping
export const GLIDE_TIME = 0.35;              // added: Item or Slip returns home
export const LENT_TIME = 0.8;                // added: a Legit Hand looks at the Item
export const CARD_BACK_TIME = 2.5;           // added: CARD back after a tap
export const DIGIT_TIMEOUT = 3.0;            // added: pause that clears the 1930 buffer
export const INSIDE_MIN_OPEN = 5;            // added: an Inside Job needs this much of the Day left
export const INSIDE_HOLD = 1.0;              // added: tear or burst is shown
export const DAY_END_DELAY = 0.6;            // added: pause before the Recap or CLEANED_OUT
export const PANEL_INPUT_DELAY = 0.8;        // added: the Recap ignores X, taps and buttons this long
export const CLOCK_LOW_FROM = 10;            // added: CLOCK_LOW each second from here
export const HEADLINE_TWICE_CHANCE = 0.5;    // added: Headline Scam appears twice
export const EARLY_ARREST_CHANCE = 0.5;      // added: DIGITAL_ARREST before its Day with the IDCARD Leak
export const CARD_LAST4 = '8256';            // added: fictional
export const JAR_FULL_MONEY = 60000;         // added: Jar drawn full at this amount

// ========== Layout from DECISIONS.md (logical pixels) ==========
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const TOP_STRIP: Rect = { x: 0, y: 0, w: 1280, h: 56 };
export const SHEET_RECT: Rect = { x: 16, y: 66, w: 320, h: 330 };
export const LAPTOP_SCREEN: Rect = { x: 360, y: 70, w: 560, h: 280 };
export const LAPTOP_BASE: Rect = { x: 340, y: 350, w: 600, h: 40 };
export const PHONE_RECT: Rect = { x: 1010, y: 230, w: 190, h: 340 };
export const TAG_RECT: Readonly<Record<Device, Rect>> = {
  LAPTOP: { x: 650, y: 90, w: 260, h: 250 },
  PHONE: { x: 700, y: 396, w: 290, h: 110 },
};
export const BUTTON_CENTER: Vec2 = { x: 1105, y: 645 };
export const BUTTON_RADIUS = 55;
export const DESK_TOP_Y = 390;
export const JAR_HOME: Vec2 = { x: 90, y: 540 };
export const ITEM_HOME: Readonly<Record<ItemId, Vec2>> = {
  PASSBOOK: { x: 240, y: 610 },
  CARD: { x: 410, y: 610 },
  IDCARD: { x: 590, y: 610 },
  CONTACTS: { x: 770, y: 620 },
};
export const SLIP_HOME: Vec2 = { x: 940, y: 570 };
export const MIN_DETAIL_FONT = 15;           // Check Sheet and ID Tags

// ========== Layout added in TRD ==========
/** Message text. LAPTOP is from DECISIONS.md. PHONE is added: a paper card above the PHONE. */
export const MESSAGE_RECT: Readonly<Record<Device, Rect>> = {
  LAPTOP: { x: 370, y: 90, w: 270, h: 250 },
  PHONE: { x: 946, y: 62, w: 326, h: 162 },
};
/** Added: tap areas and drawing boxes of the ID Tag fields, inside TAG_RECT. */
export const TAG_FIELD_RECT: Readonly<Record<Device, Readonly<Record<TagField, Rect>>>> = {
  LAPTOP: {
    from: { x: 656, y: 114, w: 248, h: 72 },
    ref: { x: 656, y: 188, w: 248, h: 72 },
    asks: { x: 656, y: 262, w: 248, h: 72 },
  },
  PHONE: {
    from: { x: 706, y: 400, w: 278, h: 34 },
    ref: { x: 706, y: 434, w: 278, h: 34 },
    asks: { x: 706, y: 468, w: 278, h: 34 },
  },
};
/** Added: enlarged ID Tag (left half) next to the same-name Row (right half) on small screens. */
export const ZOOM_RECT: Rect = { x: 200, y: 90, w: 790, h: 300 };
export const SLIP_HOME_2: Vec2 = { x: 940, y: 648 };          // added: used while SLIP_HOME is taken
export const SLIP_SIZE = { w: 116, h: 70 } as const;          // added
export const JAR_SIZE = { w: 124, h: 160 } as const;          // added
export const ITEM_SIZE: Readonly<Record<ItemId, { w: number; h: number }>> = { // added
  PASSBOOK: { w: 108, h: 140 },
  CARD: { w: 132, h: 84 },
  IDCARD: { w: 124, h: 84 },
  CONTACTS: { w: 108, h: 96 },
};
/** Added: where the arm leaves the Device. PHONE arms stay below the PHONE ID Tag. */
export const HAND_START: Readonly<Record<Device, Vec2>> = {
  LAPTOP: { x: 640, y: 350 },
  PHONE: { x: 1010, y: 536 },
};
export const SLIP_REACH_BEND: Vec2 = { x: 800, y: 545 };      // added: see T9
/** Added: PHONE keypad, 3 columns, 4 rows, 0 in the middle of the last row. */
export const KEYPAD = { x: 1022, y: 357, keyW: 52, keyH: 46, gap: 5 } as const;
export const KEYPAD_ROWS: readonly (readonly (Digit | null)[])[] =
  [[1, 2, 3], [4, 5, 6], [7, 8, 9], [null, 0, null]];
/** Added: free part of the PHONE screen: caller, dialed digits, operator. */
export const PHONE_STATUS: Rect = { x: 1022, y: 244, w: 166, h: 106 };
/** Added: all panels share x, y, width and header. Only the height differs. */
export const PANEL_X = 340;
export const PANEL_Y = 62;
export const PANEL_W = 600;
export const PANEL_H_SMALL = 326;            // Inside Job: covers only the LAPTOP
export const PANEL_H_FULL = 478;             // Recap, CLEANED_OUT, DAY_INTRO
export const PANEL_HEADER_H = 84;
export const PANEL_BOTTOM_H = 64;            // drop area or buttons, at the lower edge
export const PANEL_PAD = 24;
export const PANEL_CLOSE: Rect = { x: 892, y: 70, w: 40, h: 40 };
export const PANEL_BUTTON_GAP = 12;
export const MUTE_RECT: Rect = { x: 1236, y: 10, w: 36, h: 36 };

// ========== Look ==========
export const COLORS = {
  desk: '#1F5C4D', teak: '#8A4B2A', wall: '#E9B44C', ink: '#1B1B1E',
  paper: '#FFF8E7', trust: '#2B59C3', alarm: '#E4322B',
} as const;
export const FONT_UI = '"Baloo 2", system-ui, sans-serif';
export const FONT_HAND = '"Kalam", cursive';

// ========== Save (added) ==========
export const SAVE_KEY = 'whos-asking.save.v1';
