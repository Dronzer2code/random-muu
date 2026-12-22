// file: src/core/config.ts
import type { Curve, Device, Digit, HandGoal, InsideJobVariant, ItemId, Rect, TagField, Vec2 } from './types';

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
export const GOT_PAST_FEE = 5000;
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
export const REACH_WARNING_AT = 4;           // added: seconds left, same for Legit and Scam
export const ANSWER_HOLD = 1.2;              // added: outcome is shown
export const LEAVE_TIME = 0.4;               // added: Hand goes back
export const DEVICE_GAP = 0.3;               // added: pause before the next Contact on a Device
export const FIRST_ARRIVAL_PHONE = 1.0;      // added: first PHONE Contact of a generated Day
export const FIRST_ARRIVAL_LAPTOP = 3.0;     // added: first LAPTOP Contact of a generated Day
export const ALERT_GUARD = 0.35;             // added: see T8
export const DRAG_MIN_DIST = 16;             // added: less travel than this is a tap
export const HAND_DROP_RADIUS = 70;          // added: pointer to Hand tip when dropping
export const HAND_TAP_RADIUS = 40;           // added: pointer to the arm (trail + tip) when tapping
export const HAND_HEAD_START = 90;           // added: px the Hand is out of the Device after ARRIVE_TIME
export const GRAB_PAD = 12;                  // added: grab area is larger than the drawing
export const GLIDE_TIME = 0.35;              // added: Item or Slip returns home
export const LENT_TIME = 0.8;                // added: a Legit Hand looks at the Item
export const CARD_BACK_TIME = 2.5;           // added: CARD back after a tap
export const DIGIT_TIMEOUT = 3.0;            // added: pause that clears the 1930 buffer
export const INSIDE_MIN_OPEN = 5;            // added: an Inside Job needs this much of the Day left
export const INSIDE_HOLD = 1.2;              // added: tear or burst is shown
export const DAY_END_DELAY = 0.6;            // added: pause before the Recap or CLEANED_OUT
export const PANEL_INPUT_DELAY = 0.8;        // added: the Recap ignores X, taps and buttons this long
export const CLOCK_LOW_FROM = 10;            // added: CLOCK_LOW each second from here
export const HEADLINE_TWICE_CHANCE = 0.5;    // added: Headline Scam appears twice
export const EARLY_ARREST_CHANCE = 0.5;      // added: DIGITAL_ARREST before its Day with the IDCARD Leak
export const CARD_LAST4 = '8256';            // added: fictional
export const JAR_FULL_MONEY = 50000;         // added: Jar drawn full at this amount

// ========== Layout (logical pixels): DECISIONS.md, with the small moves of ART_AUDIO.md ==========
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const TOP_STRIP: Rect = { x: 0, y: 0, w: 1280, h: 56 };
export const SHEET_RECT: Rect = { x: 16, y: 66, w: 314, h: 330 };
export const LAPTOP_SCREEN: Rect = { x: 360, y: 70, w: 560, h: 280 };
export const LAPTOP_BASE: Rect = { x: 340, y: 350, w: 600, h: 40 };
export const PHONE_RECT: Rect = { x: 1010, y: 230, w: 190, h: 340 };
export const TAG_RECT: Readonly<Record<Device, Rect>> = {
  LAPTOP: { x: 650, y: 90, w: 260, h: 250 },
  PHONE: { x: 660, y: 400, w: 290, h: 110 },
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
export const SLIP_HOME: Vec2 = { x: 955, y: 576 };
export const MIN_DETAIL_FONT = 15;           // Check Sheet and ID Tags

// ========== Layout added in TRD and ART_AUDIO.md ==========
/** LAPTOP: inside the screen. PHONE: a paper card above the PHONE. */
export const MESSAGE_RECT: Readonly<Record<Device, Rect>> = {
  LAPTOP: { x: 370, y: 90, w: 270, h: 250 },
  PHONE: { x: 944, y: 62, w: 328, h: 160 },
};
/** Tap areas and drawing boxes of the ID Tag fields, inside TAG_RECT. */
export const TAG_FIELD_RECT: Readonly<Record<Device, Readonly<Record<TagField, Rect>>>> = {
  LAPTOP: {
    from: { x: 650, y: 90, w: 260, h: 83 },
    ref: { x: 650, y: 173, w: 260, h: 83 },
    asks: { x: 650, y: 256, w: 260, h: 84 },
  },
  PHONE: {
    from: { x: 660, y: 401, w: 290, h: 36 },
    ref: { x: 660, y: 437, w: 290, h: 36 },
    asks: { x: 660, y: 473, w: 290, h: 36 },
  },
};
/** Enlarged ID Tag (left card) next to the same-name Row (right card) on small screens. */
export const ZOOM_RECT: Rect = { x: 24, y: 66, w: 972, h: 320 };
export const SLIP_HOME_2: Vec2 = { x: 955, y: 646 };          // used while SLIP_HOME is taken
export const SLIP_SIZE = { w: 84, h: 60 } as const;
export const JAR_SIZE = { w: 140, h: 180 } as const;
export const ITEM_SIZE: Readonly<Record<ItemId, { w: number; h: number }>> = {
  PASSBOOK: { w: 104, h: 132 },
  CARD: { w: 120, h: 76 },
  IDCARD: { w: 112, h: 76 },
  CONTACTS: { w: 104, h: 112 },
};
/** PHONE keypad, 3 columns, 4 rows, 0 in the middle of the last row. */
export const KEYPAD = { x: 1022, y: 340, keyW: 52, keyH: 50, gap: 4 } as const;
export const KEYPAD_ROWS: readonly (readonly (Digit | null)[])[] =
  [[1, 2, 3], [4, 5, 6], [7, 8, 9], [null, 0, null]];
/** During a Golden Window the tap areas of 1, 9, 3 and 0 reach this far beyond PHONE_RECT. */
export const KEY_GROW = 40;
/** Upper zone of the PHONE screen: channel, dialed digits, operator. */
export const PHONE_STATUS: Rect = { x: 1022, y: 244, w: 164, h: 86 };
/** Every panel, real or fake. */
export const PANEL_RECT: Rect = { x: 344, y: 62, w: 592, h: 474 };
export const PANEL_HEADER_H = 84;
export const PANEL_CLOSE: Rect = { x: 882, y: 56, w: 60, h: 60 };       // tap area, circle at (912,86)
export const PANEL_DROP: Rect = { x: 380, y: 250, w: 200, h: 120 };     // dashed place; a drop counts anywhere on the panel
export const PANEL_BUTTON = { w: 176, h: 44, gap: 12, bottomY: 480 } as const;
export const MUTE_RECT: Rect = { x: 1220, y: 0, w: 60, h: 56 };

/** Curves of the Hand, walked at constant speed. The end point is near the thing. */
export const HAND_CURVES: Readonly<Record<Device, Readonly<Record<HandGoal, Curve>>>> = {
  LAPTOP: {
    JAR: [{ x: 440, y: 350 }, { x: 440, y: 520 }, { x: 270, y: 500 }, { x: 120, y: 530 }],
    PASSBOOK: [{ x: 450, y: 350 }, { x: 450, y: 500 }, { x: 260, y: 430 }, { x: 240, y: 600 }],
    CARD: [{ x: 500, y: 350 }, { x: 510, y: 470 }, { x: 410, y: 440 }, { x: 410, y: 600 }],
    IDCARD: [{ x: 540, y: 350 }, { x: 540, y: 440 }, { x: 590, y: 470 }, { x: 590, y: 600 }],
    CONTACTS: [{ x: 570, y: 350 }, { x: 570, y: 560 }, { x: 680, y: 540 }, { x: 760, y: 610 }],
    SLIP: [{ x: 570, y: 350 }, { x: 570, y: 600 }, { x: 780, y: 560 }, { x: 940, y: 576 }],
  },
  PHONE: {
    JAR: [{ x: 1010, y: 552 }, { x: 700, y: 540 }, { x: 420, y: 560 }, { x: 130, y: 535 }],
    PASSBOOK: [{ x: 1010, y: 552 }, { x: 760, y: 552 }, { x: 300, y: 480 }, { x: 245, y: 600 }],
    CARD: [{ x: 1010, y: 552 }, { x: 800, y: 552 }, { x: 440, y: 500 }, { x: 410, y: 602 }],
    IDCARD: [{ x: 1010, y: 552 }, { x: 860, y: 552 }, { x: 640, y: 520 }, { x: 592, y: 602 }],
    CONTACTS: [{ x: 1010, y: 552 }, { x: 930, y: 552 }, { x: 840, y: 540 }, { x: 775, y: 612 }],
    SLIP: [{ x: 1010, y: 262 }, { x: 960, y: 262 }, { x: 985, y: 440 }, { x: 960, y: 566 }],
  },
};
export const HAND_CURVE_SAMPLES = 24;

// ========== Look ==========
export const COLORS = {
  desk: '#1F5C4D', teak: '#8A4B2A', wall: '#E9B44C', ink: '#1B1B1E',
  paper: '#FFF8E7', trust: '#2B59C3', alarm: '#E4322B',
} as const;
export const FONT_UI = '"Baloo 2", system-ui, sans-serif';
export const FONT_HAND = '"Kalam", cursive';

// ========== Save (added) ==========
export const SAVE_KEY = 'whos-asking.save.v1';
