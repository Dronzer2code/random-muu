// file: src/render/desk.ts
import {
  ARREST_PRESSES, BUTTON_CENTER, BUTTON_RADIUS, CLOCK_LOW_FROM, COLORS, DAY_TIME, DESK_TOP_Y, FONT_HAND, FONT_UI,
  ITEM_HOME, ITEM_ORDER, ITEM_SIZE, JAM_TIME, JAR_FULL_MONEY, JAR_HOME, JAR_SIZE, MUTE_RECT, SHEET_RECT, TOP_STRIP,
  VIEW_W,
} from '../core/config';
import { pendingLoss } from '../core/theft';
import type { ItemId, Rect, Slip, UiFrame, ViewState } from '../core/types';
import { LINES } from '../data/lines';
import { drawCard, drawText, formatMoney, type TextOptions } from './renderer';

type Ctx = CanvasRenderingContext2D;

const TAU = Math.PI * 2;
const FAR = 4000;
const TEAK_DARK = '#6E3A20';
const TEAK_LIGHT = '#A3603A';
const TAG_PAPER = '#E8DCC0';
const STEEL = '#B8BDC4';
const GLASS = '#DCEBE3';
const LEAF = '#2F7D4F';
const LEAF_LIGHT = '#45996A';
const PLUM = '#7A3B69';
const ALARM_DARK = '#A81F1A';
const DIM = '#4A4A50';
const SHADE = 'rgba(27,27,30,0.2)';

const F_TITLE = `700 20px ${FONT_HAND}`;
const F_STRIP = `800 27px ${FONT_UI}`;
const F_STRIP_LABEL = `500 19px ${FONT_UI}`;
const F_PLATE = `800 20px ${FONT_UI}`;
const F_KEY = `700 13px ${FONT_UI}`;
const F_CODE = `800 24px ${FONT_UI}`;
const F_COIN = `700 22px ${FONT_UI}`;
const F_MONEY = `800 27px ${FONT_UI}`;

// ========== Small helpers ==========
/** Cut-paper edge for the current path: paper rim, ink line, flat fill. */
function cut(ctx: Ctx, fill: string): void {
  ctx.lineJoin = 'round';
  ctx.strokeStyle = COLORS.paper;
  ctx.lineWidth = 11;
  ctx.stroke();
  inked(ctx, fill, 6);
}

function inked(ctx: Ctx, fill: string, width: number): void {
  ctx.lineJoin = 'round';
  ctx.strokeStyle = COLORS.ink;
  ctx.lineWidth = width;
  ctx.stroke();
  ctx.fillStyle = fill;
  ctx.fill();
}

function round(ctx: Ctx, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function disc(ctx: Ctx, x: number, y: number, r: number): void {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
}

function oval(ctx: Ctx, x: number, y: number, rx: number, ry: number): void {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
}

function line(ctx: Ctx, x1: number, y1: number, x2: number, y2: number, color: string, width: number): void {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.lineCap = 'butt';
}

function flower(ctx: Ctx, x: number, y: number, r: number, petal: string, core: string): void {
  ctx.fillStyle = petal;
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + (i * TAU) / 5;
    disc(ctx, x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, r * 0.42);
    ctx.fill();
  }
  ctx.fillStyle = core;
  disc(ctx, x, y, r * 0.27);
  ctx.fill();
}

// ---------- Fixed-width digits ----------
const charWidths = new Map<string, Map<string, number>>();
const CELL = 0.62;

function charWidth(ctx: Ctx, font: string, ch: string, size: number): number {
  if ((ch >= '0' && ch <= '9') || ch === '•') return size * CELL;
  let widths = charWidths.get(font);
  if (!widths) { widths = new Map(); charWidths.set(font, widths); }
  let w = widths.get(ch);
  if (w === undefined) {
    w = ch === ' ' ? size * 0.32 : ctx.measureText(ch).width;
    widths.set(ch, w);
  }
  return w;
}

/** Sets the font. */
function codeWidth(ctx: Ctx, text: string, font: string, size: number): number {
  ctx.font = font;
  let w = 0;
  for (let i = 0; i < text.length; i++) w += charWidth(ctx, font, text[i]!, size);
  return w;
}

/** Every digit stands in the middle of a cell of the same width. */
function drawCode(ctx: Ctx, text: string, x: number, y: number, font: string, size: number): void {
  ctx.font = font;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  let at = x;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]!;
    const w = charWidth(ctx, font, ch, size);
    if (ch === '•') {
      disc(ctx, at + w / 2, y - size * 0.3, size * 0.14);
      ctx.fill();
    } else if (ch !== ' ') ctx.fillText(ch, at + w / 2, y);
    at += w;
  }
}

/** One line. Digits in cells; squeezed only if it would leave its place. */
function drawValue(ctx: Ctx, text: string, x: number, y: number, maxWidth: number, font: string, size: number): void {
  const w = codeWidth(ctx, text, font, size);
  if (w <= maxWidth) { drawCode(ctx, text, x, y, font, size); return; }
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(maxWidth / w, 1);
  drawCode(ctx, text, 0, 0, font, size);
  ctx.restore();
}

// ========== Static background ==========
/** A band of one color over the full width, also outside the stage. */
function band(ctx: Ctx, y: number, h: number, color: string): void {
  ctx.fillStyle = color;
  ctx.fillRect(-FAR, y, 2 * FAR + VIEW_W, h);
}

/** Wall, window, desk, lamp, plant, chai cup. Drawn once to an offscreen canvas by renderer.ts. */
export function drawBackground(ctx: Ctx): void {
  const wallEnd = DESK_TOP_Y - 20;
  band(ctx, -FAR, FAR + wallEnd, COLORS.wall);
  // Slightly deeper mustard below a thin rail
  band(ctx, 300, wallEnd - 300, 'rgba(138,75,42,0.13)');
  band(ctx, 297, 4, 'rgba(138,75,42,0.32)');
  drawWindow(ctx);

  // Desk: teak back edge, green top, teak front edge
  band(ctx, DESK_TOP_Y, 330, COLORS.desk);
  band(ctx, wallEnd, 20, COLORS.teak);
  band(ctx, wallEnd + 3, 4, TEAK_LIGHT);
  band(ctx, wallEnd - 3, 4, COLORS.ink);
  band(ctx, DESK_TOP_Y - 2, 3, COLORS.ink);
  band(ctx, 712, 24, COLORS.teak);
  band(ctx, 710, 3, COLORS.ink);
  band(ctx, 736, FAR, TEAK_DARK);

  // Stitching
  ctx.strokeStyle = 'rgba(255,248,231,0.2)';
  ctx.lineWidth = 2;
  ctx.setLineDash([12, 8]);
  ctx.beginPath();
  ctx.moveTo(-FAR, DESK_TOP_Y + 13);
  ctx.lineTo(FAR + VIEW_W, DESK_TOP_Y + 13);
  ctx.moveTo(-FAR, 699);
  ctx.lineTo(FAR + VIEW_W, 699);
  ctx.stroke();
  ctx.setLineDash([]);

  // Lamplight on wall and desk, darker corners
  const lamp = ctx.createRadialGradient(560, 210, 40, 560, 210, 760);
  lamp.addColorStop(0, 'rgba(255,232,176,0.5)');
  lamp.addColorStop(0.5, 'rgba(255,227,163,0.2)');
  lamp.addColorStop(1, 'rgba(255,227,163,0)');
  ctx.fillStyle = lamp;
  ctx.fillRect(-FAR, -FAR, 2 * FAR + VIEW_W, 3 * FAR);
  const corners = ctx.createRadialGradient(620, 340, 480, 620, 340, 1050);
  corners.addColorStop(0, 'rgba(60,26,18,0)');
  corners.addColorStop(1, 'rgba(60,26,18,0.34)');
  ctx.fillStyle = corners;
  ctx.fillRect(-FAR, -FAR, 2 * FAR + VIEW_W, 3 * FAR);

  // Where LAPTOP and PHONE touch the desk
  ctx.fillStyle = SHADE;
  round(ctx, 334, 386, 616, 18, 9);
  ctx.fill();
  oval(ctx, 1105, 572, 104, 9);
  ctx.fill();

  drawPlant(ctx, 1243, 432);
  drawChai(ctx, 1240, 566);
}

function drawWindow(ctx: Ctx): void {
  const x = 966;
  const y = 76;
  const w = 284;
  const h = 128;
  round(ctx, x - 8, y - 8, w + 16, h + 16, 8);
  inked(ctx, COLORS.teak, 6);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  const sky = ctx.createLinearGradient(0, y, 0, y + h);
  sky.addColorStop(0, '#D98A6A');
  sky.addColorStop(0.55, '#F2C48D');
  sky.addColorStop(1, '#FBE3B4');
  ctx.fillStyle = sky;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = 'rgba(255,248,231,0.35)';
  disc(ctx, x + 204, y + 88, 46);
  ctx.fill();
  ctx.fillStyle = COLORS.paper;
  disc(ctx, x + 204, y + 88, 30);
  ctx.fill();
  // Far and near rooftops
  ctx.fillStyle = '#A9778A';
  ctx.fillRect(x, y + 82, 60, 60);
  ctx.fillRect(x + 84, y + 74, 46, 60);
  ctx.fillRect(x + 238, y + 78, 60, 60);
  ctx.fillStyle = '#3E5063';
  ctx.fillRect(x + 22, y + 96, 86, 40);
  ctx.fillRect(x + 40, y + 82, 24, 16);
  ctx.fillRect(x + 126, y + 104, 104, 40);
  ctx.fillRect(x + 250, y + 98, 50, 40);
  ctx.fillStyle = COLORS.wall;
  ctx.fillRect(x + 40, y + 106, 9, 10);
  ctx.fillRect(x + 78, y + 106, 9, 10);
  ctx.fillRect(x + 196, y + 113, 9, 9);
  ctx.fillRect(x + 264, y + 108, 9, 10);
  ctx.restore();
  // Bar and sill
  ctx.strokeStyle = COLORS.ink;
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = COLORS.ink;
  ctx.fillRect(x + w / 2 - 6, y, 12, h);
  ctx.fillStyle = COLORS.teak;
  ctx.fillRect(x + w / 2 - 3, y - 2, 6, h + 4);
  round(ctx, x - 16, y + h + 6, w + 32, 12, 4);
  inked(ctx, TEAK_LIGHT, 6);
}

function drawPlant(ctx: Ctx, x: number, base: number): void {
  ctx.fillStyle = SHADE;
  oval(ctx, x + 2, base + 1, 32, 7);
  ctx.fill();
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < 5; i++) {
      const len = i === 2 ? 56 : i === 1 || i === 3 ? 48 : 36;
      ctx.save();
      ctx.translate(x, base - 40);
      ctx.rotate(-Math.PI / 2 + (i - 2) * 0.48);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(len * 0.55, -15, len, 0);
      ctx.quadraticCurveTo(len * 0.55, 15, 0, 0);
      if (pass === 0) {
        ctx.lineJoin = 'round';
        ctx.strokeStyle = COLORS.ink;
        ctx.lineWidth = 6;
        ctx.stroke();
      } else {
        ctx.fillStyle = i % 2 === 0 ? LEAF : LEAF_LIGHT;
        ctx.fill();
        line(ctx, 8, 0, len - 12, 0, 'rgba(27,27,30,0.45)', 2);
      }
      ctx.restore();
    }
  }
  ctx.beginPath();
  ctx.moveTo(x - 22, base - 40);
  ctx.lineTo(x + 22, base - 40);
  ctx.lineTo(x + 16, base);
  ctx.lineTo(x - 16, base);
  ctx.closePath();
  inked(ctx, '#C0673B', 6);
  round(ctx, x - 25, base - 44, 50, 11, 4);
  inked(ctx, '#D27B4B', 6);
}

function drawChai(ctx: Ctx, x: number, base: number): void {
  ctx.fillStyle = SHADE;
  oval(ctx, x + 1, base + 4, 36, 9);
  ctx.fill();
  oval(ctx, x, base - 1, 31, 8);
  inked(ctx, COLORS.paper, 6);
  ctx.beginPath();
  ctx.moveTo(x - 20, base - 52);
  ctx.lineTo(x + 20, base - 52);
  ctx.lineTo(x + 15, base - 3);
  ctx.lineTo(x - 15, base - 3);
  ctx.closePath();
  inked(ctx, GLASS, 6);
  ctx.beginPath();
  ctx.moveTo(x - 18.6, base - 41);
  ctx.lineTo(x + 18.6, base - 41);
  ctx.lineTo(x + 15, base - 5);
  ctx.lineTo(x - 15, base - 5);
  ctx.closePath();
  ctx.fillStyle = '#C07A45';
  ctx.fill();
  ctx.fillStyle = '#D99A66';
  ctx.fillRect(x - 18, base - 41, 36, 5);
  line(ctx, x - 11, base - 32, x - 9, base - 14, 'rgba(255,248,231,0.55)', 4);
}

// ========== Idle motion ==========
/** Chai steam and other idle motion. Nothing if ui.reducedMotion. */
export function drawAmbient(ctx: Ctx, ui: UiFrame): void {
  if (ui.reducedMotion) return;
  ctx.lineCap = 'round';
  ctx.lineWidth = 4;
  ctx.strokeStyle = COLORS.paper;
  for (let i = 0; i < 2; i++) {
    const p = (ui.time / 6 + i * 0.5) % 1;
    const y0 = 508 - p * 34;
    const x0 = 1233 + i * 14;
    ctx.globalAlpha = 0.55 * Math.sin(p * Math.PI);
    ctx.beginPath();
    for (let k = 0; k <= 8; k++) {
      const y = y0 - k * 3.6;
      const x = x0 + Math.sin(k * 0.75 + ui.time * 0.8 + i * 2) * 4;
      if (k === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.lineCap = 'butt';
}

// ========== Top strip ==========
let clockSecond = -1;
let clockText = '';
let pointsValue = -1;
let pointsText = '';

export function drawTopStrip(ctx: Ctx, view: ViewState, ui: UiFrame): void {
  const h = TOP_STRIP.h;
  band(ctx, 0, h - 3, COLORS.teak);
  band(ctx, 4, 3, TEAK_LIGHT);
  band(ctx, h - 4, 4, COLORS.ink);
  band(ctx, -3, 3, COLORS.ink);

  ctx.textBaseline = 'alphabetic';
  const y = 38;
  ctx.fillStyle = TAG_PAPER;
  ctx.font = F_STRIP_LABEL;
  ctx.textAlign = 'left';
  ctx.fillText('Day', 28, y - 1);
  ctx.fillStyle = COLORS.paper;
  drawCode(ctx, String(view.run.day), 66, y, F_STRIP, 27);

  // Clock on an ink plate
  const left = Math.max(0, Math.ceil(DAY_TIME - view.clock - 1e-6));
  if (left !== clockSecond) {
    clockSecond = left;
    clockText = `${Math.floor(left / 60)}:${left % 60 < 10 ? '0' : ''}${left % 60}`;
  }
  const low = view.status === 'RUNNING' && left <= CLOCK_LOW_FROM;
  const face = low ? COLORS.wall : COLORS.paper;
  round(ctx, 572, 11, 136, 35, 17);
  ctx.fillStyle = COLORS.ink;
  ctx.fill();
  ctx.fillStyle = face;
  disc(ctx, 599, 28.5, 10);
  ctx.fill();
  const a = -Math.PI / 2 + (1 - left / DAY_TIME) * TAU;
  line(ctx, 599, 28.5, 599 + Math.cos(a) * 6.5, 28.5 + Math.sin(a) * 6.5, COLORS.ink, 2.5);
  ctx.fillStyle = face;
  drawCode(ctx, clockText, 624, y, F_STRIP, 27);

  // Points and Streak
  if (view.run.points !== pointsValue) {
    pointsValue = view.run.points;
    pointsText = formatMoney(pointsValue).replace('₹', '');
  }
  ctx.fillStyle = COLORS.paper;
  const pw = codeWidth(ctx, pointsText, F_STRIP, 27);
  drawCode(ctx, pointsText, 1056 - pw, y, F_STRIP, 27);
  ctx.fillStyle = TAG_PAPER;
  ctx.font = F_STRIP_LABEL;
  ctx.textAlign = 'right';
  ctx.fillText('Points', 1056 - pw - 9, y - 1);
  ctx.textAlign = 'left';
  ctx.fillText('Streak', 1096, y - 1);
  ctx.fillStyle = view.run.streak > 0 ? COLORS.wall : COLORS.paper;
  drawCode(ctx, String(view.run.streak), 1158, y, F_STRIP, 27);

  drawSpeaker(ctx, ui.muted);
}

function drawSpeaker(ctx: Ctx, muted: boolean): void {
  const x = MUTE_RECT.x + MUTE_RECT.w / 2 - 6;
  const y = MUTE_RECT.y + MUTE_RECT.h / 2;
  ctx.fillStyle = COLORS.paper;
  ctx.beginPath();
  ctx.moveTo(x - 11, y - 5);
  ctx.lineTo(x - 5, y - 5);
  ctx.lineTo(x + 3, y - 12);
  ctx.lineTo(x + 3, y + 12);
  ctx.lineTo(x - 5, y + 5);
  ctx.lineTo(x - 11, y + 5);
  ctx.closePath();
  ctx.fill();
  if (muted) {
    line(ctx, x + 9, y - 5, x + 18, y + 5, COLORS.paper, 3);
    line(ctx, x + 18, y - 5, x + 9, y + 5, COLORS.paper, 3);
    return;
  }
  ctx.strokeStyle = COLORS.paper;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(x + 3, y, 7, -0.8, 0.8);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x + 3, y, 13, -0.8, 0.8);
  ctx.stroke();
  ctx.lineCap = 'butt';
}

// ========== Check Sheet ==========
interface SheetStyle {
  row: number; name: number; value: number; valueX: number; b1: number; b2: number; b3: number;
  nameFont: string; valueFont: string; labelFont: string;
}
function sheetStyle(row: number, name: number, value: number, valueX: number, b1: number, b2: number, b3: number): SheetStyle {
  return {
    row, name, value, valueX, b1, b2, b3,
    nameFont: `800 ${name}px ${FONT_UI}`, valueFont: `500 ${value}px ${FONT_UI}`, labelFont: `700 ${value}px ${FONT_UI}`,
  };
}
const SHEET_3 = sheetStyle(90, 19, 17, 70, 27, 51, 75);
const SHEET_4 = sheetStyle(69, 18, 16, 67, 21, 41, 60);
const SHEET_5 = sheetStyle(55.6, 17, 15, 63, 18, 34.5, 50.5);
const ROWS_TOP = SHEET_RECT.y + 44;
const askTexts = new WeakMap<readonly string[], string>();

function askText(list: readonly string[]): string {
  let t = askTexts.get(list);
  if (t === undefined) {
    t = list.join(' or ');
    askTexts.set(list, t);
  }
  return t;
}

/** Rows, marks, greyed Rows, highlighted column. */
export function drawCheckSheet(ctx: Ctx, view: ViewState): void {
  const r = SHEET_RECT;
  // Board, paper, clip
  ctx.fillStyle = SHADE;
  round(ctx, r.x + 2, r.y + 8, r.w + 2, r.h + 2, 14);
  ctx.fill();
  round(ctx, r.x + 2, r.y + 2, r.w - 4, r.h - 4, 12);
  inked(ctx, COLORS.teak, 6);
  round(ctx, r.x + 8, r.y + 8, r.w - 16, r.h - 15, 5);
  ctx.fillStyle = COLORS.paper;
  ctx.fill();
  const cx = r.x + r.w / 2;
  round(ctx, cx - 53, r.y - 4, 106, 18, 6);
  inked(ctx, STEEL, 5);
  ctx.fillStyle = COLORS.paper;
  ctx.fillRect(cx - 45, r.y, 90, 3);

  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.ink;
  ctx.font = F_TITLE;
  ctx.fillText(LINES.sheetTitle, cx, r.y + 36);

  const n = view.sheet.length;
  const s = n <= 3 ? SHEET_3 : n === 4 ? SHEET_4 : SHEET_5;
  const x = r.x + 16;
  const right = r.x + r.w - 16;
  const valueX = x + s.valueX;
  const field = view.highlight ? view.highlight.field : null;
  const refWidth = s.name * 4.7;

  for (let i = 0; i < n; i++) {
    const row = view.sheet[i]!;
    const top = ROWS_TOP + i * s.row;
    ctx.fillStyle = 'rgba(27,27,30,0.5)';
    ctx.fillRect(x - 3, top - 0.75, right - x + 6, 1.5);

    // The tapped field, the same place in every Row. No verdict.
    if (field !== null) {
      ctx.fillStyle = COLORS.wall;
      if (field === 'ref') round(ctx, right - refWidth - 1, top + s.b1 - s.name * 0.84, refWidth + 5, s.name * 1.12, 5);
      else round(ctx, x - 4, top + (field === 'from' ? s.b2 : s.b3) - s.value * 0.82, right - x + 8, s.value * 1.12, 5);
      ctx.fill();
    }

    if (row.greyed) ctx.globalAlpha = 0.4;
    ctx.fillStyle = COLORS.ink;
    ctx.font = s.nameFont;
    ctx.textAlign = 'left';
    ctx.fillText(row.name, x, top + s.b1, right - x - refWidth - 8);
    const w = Math.min(refWidth, codeWidth(ctx, row.ref, s.nameFont, s.name));
    drawValue(ctx, row.ref, right - w, top + s.b1, refWidth, s.nameFont, s.name);
    drawValue(ctx, row.from, valueX, top + s.b2, right - valueX, s.valueFont, s.value);
    drawValue(ctx, askText(row.mayAsk), valueX, top + s.b3,
      right - valueX - (row.mark === 'NONE' ? 0 : 24), s.valueFont, s.value);
    ctx.fillStyle = COLORS.teak;
    ctx.font = s.labelFont;
    ctx.textAlign = 'left';
    ctx.fillText('From', x, top + s.b2);
    ctx.fillText('May ask', x, top + s.b3);
    if (row.greyed) line(ctx, x - 2, top + s.b1 - s.name * 0.3, right, top + s.b1 - s.name * 0.3, COLORS.ink, 3);
    ctx.globalAlpha = 1;

    if (row.mark !== 'NONE') {
      const mx = right - 9;
      const my = top + s.b3 - s.value * 0.33;
      if (row.mark === 'DONE') {
        line(ctx, mx - 8, my, mx - 2, my + 6, COLORS.ink, 4);
        line(ctx, mx - 2, my + 6, mx + 8, my - 7, COLORS.ink, 4);
      } else {
        line(ctx, mx - 6, my - 6, mx + 6, my + 6, COLORS.ink, 4);
        line(ctx, mx + 6, my - 6, mx - 6, my + 6, COLORS.ink, 4);
      }
    }
  }
}

// ========== Jar, Items, Slips ==========
const JAR_X = JAR_HOME.x - JAR_SIZE.w / 2;
const JAR_Y = JAR_HOME.y - JAR_SIZE.h / 2;
const JAR_MONEY: Rect = { x: 26, y: 646, w: 128, h: 38 };
const JAR_GOAL: Rect = { x: 38, y: 545, w: 104, h: 25 };
const JAR_GOAL_TEXT: TextOptions = { size: 18, min: 12, font: 'hand', align: 'center', lineHeight: 1.3 };
const COIN_ROW = 9.4;
const COIN_ROWS_FULL = 13;

function coin(ctx: Ctx, x: number, y: number, fill: string): void {
  oval(ctx, x, y, 20, 7.5);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = COLORS.ink;
  ctx.stroke();
}

function drawJar(ctx: Ctx, view: ViewState, ui: UiFrame): void {
  const { w, h } = JAR_SIZE;
  const cx = JAR_HOME.x;
  const bottom = JAR_Y + h;
  ctx.fillStyle = SHADE;
  oval(ctx, cx + 3, bottom - 1, w / 2 + 5, 10);
  ctx.fill();
  round(ctx, JAR_X + 3, JAR_Y + 15, w - 6, h - 18, 26);
  cut(ctx, GLASS);

  // Coins. The part that is still in doubt (Golden Window) is pale.
  const money = view.run.money;
  const pending = view.thefts.length > 0 ? pendingLoss(view) : 0;
  const rows = money <= 0 ? 0 : Math.max(1, Math.min(COIN_ROWS_FULL, Math.round((money / JAR_FULL_MONEY) * COIN_ROWS_FULL)));
  const safe = pending <= 0 ? rows
    : Math.max(0, Math.min(rows - 1, Math.round(((money - pending) / JAR_FULL_MONEY) * COIN_ROWS_FULL)));
  for (let i = 0; i < rows; i++) {
    const y = bottom - 17 - i * COIN_ROW;
    const shift = i % 2 === 0 ? -2 : 3;
    const inset = i === 0 ? 5 : 0;
    const fill = i < safe ? COLORS.wall : COLORS.paper;
    coin(ctx, cx - 41 + inset + shift, y, fill);
    coin(ctx, cx + 40 - inset + shift, y, fill);
    coin(ctx, cx + shift, y + 2, fill);
  }
  if (rows === 0) line(ctx, cx - 26, bottom - 15, cx + 22, bottom - 15, 'rgba(27,27,30,0.3)', 3);
  // Glass shine
  line(ctx, JAR_X + 16, JAR_Y + 44, JAR_X + 16, JAR_Y + 78, 'rgba(255,255,255,0.85)', 6);
  // Goal on a paper strip around the jar
  ctx.fillStyle = COLORS.paper;
  ctx.fillRect(JAR_X + 3, JAR_GOAL.y - 1, w - 6, JAR_GOAL.h + 2);
  ctx.fillStyle = COLORS.ink;
  ctx.fillRect(JAR_X + 3, JAR_GOAL.y - 2, w - 6, 2.5);
  ctx.fillRect(JAR_X + 3, JAR_GOAL.y + JAR_GOAL.h, w - 6, 2.5);
  drawText(ctx, ui.goalLabel, JAR_GOAL, JAR_GOAL_TEXT);
  // Lid
  round(ctx, cx - 58, JAR_Y + 2, 116, 20, 7);
  cut(ctx, COLORS.teak);
  ctx.fillStyle = TEAK_LIGHT;
  ctx.fillRect(cx - 50, JAR_Y + 7, 100, 4);

  drawCard(ctx, JAR_MONEY, COLORS.paper);
  ctx.font = F_MONEY;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = COLORS.ink;
  ctx.fillText(formatMoney(money), cx, JAR_MONEY.y + 28, 116);
}

const SMALL_PAPER: TextOptions = { size: 15, weight: 700, color: COLORS.paper, align: 'center' };
const SMALL_INK: TextOptions = { size: 14, min: 12, weight: 700, color: COLORS.ink, align: 'center' };
const ID_TITLE: Rect = { x: -52, y: -37, w: 104, h: 18 };
const CARD_BANK: Rect = { x: -57, y: 14, w: 114, h: 18 };
const PASS_LABEL: Rect = { x: -41, y: 25, w: 78, h: 18 };
const CONTACTS_LABEL: Rect = { x: -32, y: -10, w: 76, h: 18 };

/** Around 0,0, exactly ITEM_SIZE. */
function drawItem(ctx: Ctx, id: ItemId): void {
  const { w, h } = ITEM_SIZE[id];
  const x = -w / 2;
  const y = -h / 2;
  ctx.fillStyle = SHADE;
  round(ctx, x + 1, y + 7, w + 4, h + 3, 11);
  ctx.fill();
  switch (id) {
    case 'CARD':
      round(ctx, x, y, w, h, 9);
      cut(ctx, COLORS.wall);
      ctx.fillStyle = COLORS.ink;
      ctx.fillRect(x, y + 10, w, 11);
      round(ctx, x + 12, y + 30, 22, 16, 4);
      inked(ctx, STEEL, 3);
      flower(ctx, x + w - 21, y + 38, 12, COLORS.paper, COLORS.teak);
      drawText(ctx, 'GULMOHAR BANK', CARD_BANK, SMALL_INK);
      break;
    case 'PASSBOOK':
      round(ctx, x, y, w, h, 7);
      cut(ctx, COLORS.paper);
      line(ctx, x + w - 3.5, y + 7, x + w - 3.5, y + h - 7, STEEL, 1.5);
      round(ctx, x, y, w - 8, h, 6);
      ctx.fillStyle = COLORS.trust;
      ctx.fill();
      ctx.fillStyle = 'rgba(27,27,30,0.28)';
      ctx.fillRect(x + 7, y, 4, h);
      flower(ctx, -2, -22, 25, COLORS.paper, COLORS.wall);
      round(ctx, -41, 22, 78, 24, 4);
      ctx.fillStyle = COLORS.paper;
      ctx.fill();
      drawText(ctx, 'PASSBOOK', PASS_LABEL, SMALL_INK);
      break;
    case 'IDCARD':
      round(ctx, x, y, w, h, 9);
      cut(ctx, COLORS.paper);
      ctx.save();
      ctx.clip();
      ctx.fillStyle = COLORS.teak;
      ctx.fillRect(x, y, w, 20);
      ctx.restore();
      drawText(ctx, 'ID CARD', ID_TITLE, SMALL_PAPER);
      round(ctx, x + 9, y + 28, 34, 39, 4);
      ctx.fillStyle = TAG_PAPER;
      ctx.fill();
      ctx.fillStyle = '#5B6470';
      disc(ctx, x + 26, y + 41, 7);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(x + 26, y + 67, 14, 15, 0, Math.PI, 0);
      ctx.fill();
      line(ctx, x + 54, y + 35, x + w - 12, y + 35, COLORS.ink, 3.5);
      line(ctx, x + 54, y + 48, x + w - 21, y + 48, STEEL, 3.5);
      line(ctx, x + 54, y + 61, x + w - 16, y + 61, STEEL, 3.5);
      break;
    case 'CONTACTS':
      for (let i = 0; i < 3; i++) {
        round(ctx, x + w - 12, y + 14 + i * 28, 17, 21, 4);
        inked(ctx, i === 0 ? COLORS.wall : i === 1 ? LEAF_LIGHT : '#5E86A8', 6);
      }
      round(ctx, x, y, w - 4, h, 9);
      cut(ctx, PLUM);
      round(ctx, -34, -14, 78, 26, 4);
      ctx.fillStyle = COLORS.paper;
      ctx.fill();
      drawText(ctx, 'CONTACTS', CONTACTS_LABEL, SMALL_INK);
      for (let i = 0; i < 5; i++) {
        const ry = y + 14 + i * 21;
        line(ctx, x - 5, ry, x + 7, ry, COLORS.ink, 8);
        line(ctx, x - 5, ry, x + 7, ry, STEEL, 3.5);
      }
      break;
  }
}

const DASH = [9, 7];
const NO_DASH: number[] = [];

/** The empty place of a thing that is not at home. */
function drawGap(ctx: Ctx, id: ItemId, alpha: number): void {
  const home = ITEM_HOME[id];
  const { w, h } = ITEM_SIZE[id];
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = COLORS.paper;
  ctx.lineWidth = 3;
  ctx.setLineDash(DASH);
  round(ctx, home.x - w / 2, home.y - h / 2, w, h, 9);
  ctx.stroke();
  ctx.setLineDash(NO_DASH);
  ctx.globalAlpha = 1;
}

// A little larger than SLIP_SIZE, inside its grab area (SLIP_SIZE plus GRAB_PAD).
const SLIP_W = 104;
const SLIP_H = 61;
const SLIP_TITLE: Rect = { x: -50, y: -30, w: 100, h: 16 };
const SLIP_NOTE: Rect = { x: -50, y: 12, w: 100, h: 15 };
const SLIP_TITLE_TEXT: TextOptions = { size: 14, min: 12, weight: 700, color: TEAK_DARK, align: 'center', lineHeight: 1.1 };
const SLIP_NOTE_TEXT: TextOptions = { size: 13, min: 11, weight: 500, align: 'center', lineHeight: 1.1 };

function drawSlip(ctx: Ctx, s: Slip): void {
  const x = -SLIP_W / 2;
  const y = -SLIP_H / 2;
  ctx.fillStyle = SHADE;
  round(ctx, x + 1, y + 5, SLIP_W + 3, SLIP_H + 2, 6);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + SLIP_W, y);
  ctx.lineTo(x + SLIP_W, y + SLIP_H - 3);
  for (let i = 1; i <= 16; i++) ctx.lineTo(x + SLIP_W - i * 6.5, y + SLIP_H - (i % 2 === 0 ? 3 : 0));
  ctx.closePath();
  cut(ctx, COLORS.paper);
  drawText(ctx, s.title, SLIP_TITLE, SLIP_TITLE_TEXT);
  ctx.fillStyle = COLORS.ink;
  ctx.font = F_CODE;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  const cell = 18;
  const from = -((s.code.length - 1) * cell) / 2;
  for (let i = 0; i < s.code.length; i++) ctx.fillText(s.code[i]!, from + i * cell, 7);
  drawText(ctx, s.note, SLIP_NOTE, SLIP_NOTE_TEXT);
}

const CARD_BACK: Rect = { x: 306, y: 410, w: 240, h: 148 };
const CARD_BACK_BOX: Rect = { x: 322, y: 474, w: 208, h: 72 };
const CARD_BACK_TEXT: TextOptions = { size: 19, min: 16, weight: 700, align: 'center', lineHeight: 1.22 };

function drawCardBack(ctx: Ctx): void {
  drawCard(ctx, CARD_BACK, COLORS.wall);
  ctx.fillStyle = COLORS.ink;
  ctx.fillRect(CARD_BACK.x, CARD_BACK.y + 18, CARD_BACK.w, 28);
  drawText(ctx, LINES.cardBack, CARD_BACK_BOX, CARD_BACK_TEXT);
}

/** Jar with pending loss and goal label, Items, Slips, dashed empty places. Not the carried thing. */
export function drawDeskThings(ctx: Ctx, view: ViewState, ui: UiFrame): void {
  drawJar(ctx, view, ui);
  for (const id of ITEM_ORDER) {
    const item = view.items[id];
    if (item.status === 'HOME') {
      if (item.glideLeft > 0) drawGap(ctx, id, 0.4);
    } else drawGap(ctx, id, item.status === 'STOLEN' ? 0.95 : 0.4);
  }
  for (const id of ITEM_ORDER) {
    const item = view.items[id];
    if (item.status !== 'HOME') continue;
    ctx.save();
    ctx.translate(item.pos.x, item.pos.y);
    drawItem(ctx, id);
    ctx.restore();
  }
  for (const s of view.slips) {
    if (s.dragged) continue;
    ctx.save();
    ctx.translate(s.pos.x, s.pos.y);
    drawSlip(ctx, s);
    ctx.restore();
  }
  if (view.cardBack && view.items.CARD.status === 'HOME') drawCardBack(ctx);
}

const COIN_LABEL: Rect = { x: -48, y: -76, w: 96, h: 34 };

/** The carried Item, Slip or coins at the pointer. */
export function drawDragged(ctx: Ctx, view: ViewState): void {
  const drag = view.drag;
  if (!drag) return;
  ctx.save();
  if (drag.thing.kind === 'ITEM') {
    const pos = view.items[drag.thing.item].pos;
    ctx.translate(pos.x, pos.y);
    ctx.rotate(0.07);
    ctx.scale(1.08, 1.08);
    drawItem(ctx, drag.thing.item);
  } else if (drag.thing.kind === 'SLIP') {
    for (const s of view.slips) {
      if (s.id !== drag.thing.slipId) continue;
      ctx.translate(s.pos.x, s.pos.y);
      ctx.rotate(0.05);
      ctx.scale(1.08, 1.08);
      drawSlip(ctx, s);
      break;
    }
  } else {
    ctx.translate(drag.pointer.x, drag.pointer.y);
    for (let i = 0; i < 3; i++) {
      oval(ctx, 0, 12 - i * 13, 29, 12);
      if (i === 0) cut(ctx, COLORS.wall); else inked(ctx, COLORS.wall, 6);
    }
    // The amount that is asked for, if somebody asks for money.
    for (const c of view.contacts) {
      if (c.want.kind !== 'JAR' || c.outcome !== null) continue;
      drawCard(ctx, COIN_LABEL, COLORS.paper);
      ctx.font = F_COIN;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = COLORS.ink;
      ctx.fillText(formatMoney(c.want.amount), 0, COIN_LABEL.y + 25, 86);
      break;
    }
  }
  ctx.restore();
}

// ========== SCAMMER ALERT ==========
const PRESS_TIME = 0.16;
let lastPressesLeft: number | null = null;
let pressedAt = -10;

/** x, y at the palm; x, y at the tip */
const PALM_FINGERS: readonly (readonly [number, number, number, number])[] = [
  [-11, 0, -14, -18], [-4, -2, -5, -26], [4, -2, 5, -25], [11, 0, 14, -17],
];

/** Open palm: stop. */
function palm(ctx: Ctx): void {
  ctx.strokeStyle = COLORS.paper;
  ctx.lineCap = 'round';
  ctx.lineWidth = 7.5;
  ctx.beginPath();
  for (const f of PALM_FINGERS) {
    ctx.moveTo(f[0], f[1]);
    ctx.lineTo(f[2], f[3]);
  }
  ctx.moveTo(10, 17);
  ctx.lineTo(24, 2);
  ctx.stroke();
  ctx.lineCap = 'butt';
  round(ctx, -15, -4, 30, 32, 11);
  ctx.fillStyle = COLORS.paper;
  ctx.fill();
}

export function drawAlertButton(ctx: Ctx, view: ViewState, ui: UiFrame): void {
  const { x, y } = BUTTON_CENTER;
  const b = view.button;
  const jammed = b.mode === 'JAMMED';

  // Pressed: a counted press, or an alert that was just locked in.
  if (b.pressesLeft !== lastPressesLeft) {
    if (b.pressesLeft !== null) pressedAt = ui.time;
    lastPressesLeft = b.pressesLeft;
  }
  let down = ui.time - pressedAt < PRESS_TIME;
  for (const c of view.contacts) {
    if (c.phase === 'ANSWERED' && c.phaseT < PRESS_TIME && (c.outcome === 'CAUGHT' || c.outcome === 'FALSE_ALERT')) down = true;
  }
  if (view.panel !== null && view.panel.reveal === 'BUSTED' && view.panel.t < PRESS_TIME) down = true;

  // Base
  ctx.fillStyle = SHADE;
  oval(ctx, x + 2, y + 10, 68, 56);
  ctx.fill();
  disc(ctx, x, y + 1, 61);
  cut(ctx, COLORS.ink);
  disc(ctx, x, y + 1, 59);
  ctx.strokeStyle = DIM;
  ctx.lineWidth = 3;
  ctx.stroke();

  // Cap: a side and a top, so that it looks pressable
  let lift = down || jammed ? 0 : 8;
  if (lift > 0 && !ui.reducedMotion) lift += 2 * Math.max(0, Math.sin((ui.time * TAU) / 3));
  const r = BUTTON_RADIUS - 5;
  ctx.save();
  ctx.translate(x, y + 4);
  if (jammed) ctx.rotate(0.1);
  ctx.fillStyle = ALARM_DARK;
  disc(ctx, 0, 0, r);
  ctx.fill();
  ctx.fillRect(-r, -lift, r * 2, lift);
  ctx.translate(0, -lift);
  disc(ctx, 0, 0, r);
  ctx.fillStyle = COLORS.alarm;
  ctx.fill();
  ctx.strokeStyle = COLORS.paper;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(0, 0, r - 8, Math.PI * 1.08, Math.PI * 1.42);
  ctx.stroke();
  ctx.lineCap = 'butt';
  palm(ctx);
  if (jammed) {
    for (let i = 0; i < 2; i++) {
      ctx.save();
      ctx.rotate(i === 0 ? 0.62 : -0.55);
      ctx.beginPath();
      ctx.rect(-54, -9, 108, 18);
      inked(ctx, TAG_PAPER, 5);
      ctx.restore();
    }
  }
  ctx.restore();
  if (jammed) {
    // Refills until the button works again
    const p = Math.max(0, Math.min(1, 1 - b.jamLeft / JAM_TIME));
    ctx.lineWidth = 7;
    ctx.strokeStyle = COLORS.paper;
    ctx.beginPath();
    ctx.arc(x, y + 1, 57, -Math.PI / 2, -Math.PI / 2 + p * TAU);
    ctx.stroke();
  }

  // Label plate
  round(ctx, 1178, 609, 94, 76, 10);
  cut(ctx, COLORS.ink);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.font = F_PLATE;
  ctx.fillStyle = COLORS.paper;
  ctx.fillText('SCAMMER', 1225, 632, 86);
  ctx.fillText('ALERT', 1225, 653, 86);
  if (b.pressesLeft !== null) {
    for (let i = 0; i < ARREST_PRESSES; i++) {
      disc(ctx, 1207 + i * 18, 669, 5.5);
      ctx.fillStyle = i < ARREST_PRESSES - b.pressesLeft ? COLORS.wall : DIM;
      ctx.fill();
    }
  } else {
    ctx.font = F_KEY;
    ctx.fillStyle = COLORS.wall;
    ctx.fillText(jammed ? 'STUCK' : 'SPACE', 1225, 674);
  }
}
