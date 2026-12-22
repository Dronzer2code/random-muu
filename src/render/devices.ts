// file: src/render/devices.ts
// LAPTOP, PHONE, message cards, ID Tags and the enlarged compare view.
// Truth rule: nothing here may hint at Legit or Scam before `exposed` is set.
import {
  ARRIVE_TIME, COLORS, DIAL_NUMBER, FONT_UI, GOLDEN_WINDOW, INSPECT_TIME, KEYPAD_ROWS, LAPTOP_BASE,
  LAPTOP_SCREEN, LEAVE_TIME, MESSAGE_RECT, MIN_DETAIL_FONT, PHONE_RECT, PHONE_STATUS, TAG_FIELDS,
  TAG_FIELD_RECT, TAG_RECT, ZOOM_RECT,
} from '../core/config';
import { keypadKeyRect, windowLeft } from '../core/theft';
import type {
  Channel, CheckSheetRow, Device, Outcome, Rect, SleeveId, TagField, UiFrame, ViewContact, ViewState,
} from '../core/types';
import { LINES } from '../data/lines';
import { drawCard, wrapText } from './renderer';

type Ctx = CanvasRenderingContext2D;
type Align = 'left' | 'center' | 'right';

const INK = COLORS.ink;
const PAPER = COLORS.paper;
const YELLOW = COLORS.wall;
const TEAK = COLORS.teak;
const TAG = '#E8DCC0';
const GREY = '#5B6470';
const STEEL = '#B8BDC4';
const LEAF = '#2F7D4F';
const SKIN = '#B9774A';

const FIELD_LABEL: Readonly<Record<TagField, string>> = { from: 'FROM', ref: 'REF', asks: 'ASKS FOR' };

// ---------- small helpers ----------
const clamp01 = (n: number): number => (n < 0 ? 0 : n > 1 ? 1 : n);
const easeOut = (k: number): number => 1 - (1 - k) ** 3;

function rr(ctx: Ctx, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function setFont(ctx: Ctx, weight: number, size: number): void {
  ctx.font = `${weight} ${size}px ${FONT_UI}`;
}

/** One line, vertically centered on cy. Shrinks to `min`, then gets narrower. Returns its width. */
function line(
  ctx: Ctx, s: string, x: number, cy: number, size: number, weight: number, color: string,
  align: Align = 'left', maxW = Infinity, min = MIN_DETAIL_FONT,
): number {
  setFont(ctx, weight, size);
  let w = ctx.measureText(s).width;
  while (w > maxW && size > min) {
    size -= 1;
    setFont(ctx, weight, size);
    w = ctx.measureText(s).width;
  }
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  if (w > maxW) ctx.fillText(s, x, cy + size * 0.32, maxW);
  else ctx.fillText(s, x, cy + size * 0.32);
  return Math.min(w, maxW);
}

const CELL = 0.62;
/** Every character in its own cell of the same width, so that codes line up digit under digit. */
function codeCells(ctx: Ctx, s: string, x: number, cy: number, maxSize: number, maxW: number, color: string): void {
  if (!/[0-9]/.test(s)) {
    line(ctx, s, x, cy, Math.round(maxSize * 0.85), 700, color, 'left', maxW);
    return;
  }
  let size = maxSize;
  while (s.length * size * CELL > maxW && size > MIN_DETAIL_FONT) size -= 1;
  const cell = Math.min(size * CELL, maxW / Math.max(1, s.length));
  setFont(ctx, 700, size);
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  for (let i = 0; i < s.length; i++) {
    const ch = s.charAt(i);
    const cx = x + cell * (i + 0.5);
    if (ch === '•') {
      ctx.beginPath();
      ctx.arc(cx, cy, size * 0.14, 0, Math.PI * 2);
      ctx.fill();
    } else ctx.fillText(ch, cx, cy + size * 0.32);
  }
}

/** Text in natural spacing, but digits and mask dots in fixed cells (phone numbers, amounts). */
function digitText(
  ctx: Ctx, s: string, x: number, cy: number, maxSize: number, weight: number, maxW: number, color: string,
): void {
  if (!/[0-9•]/.test(s)) {
    line(ctx, s, x, cy, maxSize, weight, color, 'left', maxW);
    return;
  }
  const parts = s.match(/[0-9•]|[^0-9•]+/g) ?? [];
  const isCell = (p: string): boolean => /^[0-9•]$/.test(p);
  let size = maxSize;
  let total = 0;
  for (;;) {
    setFont(ctx, weight, size);
    total = 0;
    for (const p of parts) total += isCell(p) ? size * CELL : ctx.measureText(p).width;
    if (total <= maxW || size <= MIN_DETAIL_FONT) break;
    size -= 1;
  }
  ctx.save();
  ctx.translate(x, cy);
  if (total > maxW) ctx.scale(maxW / total, 1);
  ctx.fillStyle = color;
  ctx.textBaseline = 'alphabetic';
  const cell = size * CELL;
  let px = 0;
  for (const p of parts) {
    if (p === '•') {
      ctx.beginPath();
      ctx.arc(px + cell / 2, 0, size * 0.14, 0, Math.PI * 2);
      ctx.fill();
      px += cell;
    } else if (isCell(p)) {
      ctx.textAlign = 'center';
      ctx.fillText(p, px + cell / 2, size * 0.32);
      px += cell;
    } else {
      ctx.textAlign = 'left';
      ctx.fillText(p, px, size * 0.32);
      px += ctx.measureText(p).width;
    }
  }
  ctx.restore();
}

function contactOn(view: ViewState, device: Device): ViewContact | null {
  for (const c of view.contacts) if (c.device === device) return c;
  return null;
}
const isActive = (c: ViewContact): boolean => c.phase === 'ARRIVING' || c.phase === 'REACHING';
const fadeOf = (c: ViewContact): number => (c.phase === 'LEAVING' ? 1 - clamp01(c.phaseT / LEAVE_TIME) : 1);

/** The lid snaps shut on a caught Hand and opens again. Only after the answer. */
function applyLid(ctx: Ctx, c: ViewContact | null, ui: UiFrame): void {
  if (!c || c.outcome !== 'CAUGHT' || c.phase !== 'ANSWERED' || ui.reducedMotion || c.phaseT > 0.45) return;
  const t = c.phaseT;
  const k = t < 0.09 ? 1 - 0.82 * (t / 0.09) : t < 0.2 ? 0.18 : 0.18 + 0.82 * easeOut((t - 0.2) / 0.25);
  ctx.translate(0, 354);
  ctx.scale(1, k);
  ctx.translate(0, -354);
}
/** The PHONE rings with a small tilt on arrival and pinches a caught Hand. */
function applyPhone(ctx: Ctx, c: ViewContact | null, ui: UiFrame): void {
  if (!c || ui.reducedMotion) return;
  const cx = PHONE_RECT.x + PHONE_RECT.w / 2;
  const cy = PHONE_RECT.y + PHONE_RECT.h / 2;
  if (c.phase === 'ARRIVING') {
    const k = clamp01(c.phaseT / ARRIVE_TIME);
    ctx.translate(cx, cy);
    ctx.rotate(Math.sin(k * Math.PI * 4) * 0.03 * (1 - k * 0.5));
    ctx.translate(-cx, -cy);
  } else if (c.outcome === 'CAUGHT' && c.phase === 'ANSWERED' && c.phaseT < 0.3) {
    ctx.translate(cx, cy);
    ctx.scale(1 - 0.14 * Math.sin((c.phaseT / 0.3) * Math.PI), 1);
    ctx.translate(-cx, -cy);
  }
}

// ---------- icons ----------
function channelIcon(ctx: Ctx, ch: Channel, cx: number, cy: number, r: number, color: string): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(r / 10, r / 10);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 2.2;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (ch === 'MAIL') {
    ctx.roundRect(-9, -6.5, 18, 13, 2);
    ctx.moveTo(-8, -5);
    ctx.lineTo(0, 1.5);
    ctx.lineTo(8, -5);
    ctx.stroke();
  } else if (ch === 'SMS') {
    ctx.moveTo(-3, 5);
    ctx.lineTo(-6, 9);
    ctx.lineTo(-7, 4.5);
    ctx.quadraticCurveTo(-9, 4, -9, 1);
    ctx.lineTo(-9, -4);
    ctx.quadraticCurveTo(-9, -7, -6, -7);
    ctx.lineTo(6, -7);
    ctx.quadraticCurveTo(9, -7, 9, -4);
    ctx.lineTo(9, 2);
    ctx.quadraticCurveTo(9, 5, 6, 5);
    ctx.closePath();
    ctx.moveTo(-4.5, -2.8);
    ctx.lineTo(4.5, -2.8);
    ctx.moveTo(-4.5, 1);
    ctx.lineTo(1.5, 1);
    ctx.stroke();
  } else if (ch === 'VIDEO') {
    ctx.roundRect(-9, -6, 12, 12, 2.5);
    ctx.moveTo(4.5, -1.5);
    ctx.lineTo(9, -5);
    ctx.lineTo(9, 5);
    ctx.lineTo(4.5, 1.5);
    ctx.stroke();
  } else {
    // Handset: a bar with two cups, tilted
    ctx.rotate(-0.75);
    ctx.lineWidth = 4;
    ctx.moveTo(-6.5, -1);
    ctx.quadraticCurveTo(0, -6.5, 6.5, -1);
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(-10, -2.5, 6.5, 6.5, 2);
    ctx.roundRect(3.5, -2.5, 6.5, 6.5, 2);
    ctx.fill();
  }
  ctx.restore();
}

// ---------- LAPTOP ----------
function drawLaptop(ctx: Ctx, view: ViewState, ui: UiFrame): void {
  const c = contactOn(view, 'LAPTOP');
  const S = LAPTOP_SCREEN;
  const B = LAPTOP_BASE;

  ctx.save();
  applyLid(ctx, c, ui);
  ctx.lineJoin = 'round';
  rr(ctx, S.x - 8, S.y - 8, S.w + 16, S.h + 18, 16);
  ctx.strokeStyle = PAPER;
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.fill();
  ctx.save();
  rr(ctx, S.x, S.y, S.w, S.h, 8);
  ctx.clip();
  if (c) drawAppWindow(ctx, c);
  else drawDesktop(ctx, ui);
  ctx.restore();
  ctx.restore();

  // Base with keyboard strip and touchpad
  ctx.beginPath();
  ctx.moveTo(B.x + 12, B.y + 3);
  ctx.lineTo(B.x + B.w - 12, B.y + 3);
  ctx.lineTo(B.x + B.w - 3, B.y + B.h - 14);
  ctx.quadraticCurveTo(B.x + B.w, B.y + B.h - 3, B.x + B.w - 14, B.y + B.h - 3);
  ctx.lineTo(B.x + 14, B.y + B.h - 3);
  ctx.quadraticCurveTo(B.x, B.y + B.h - 3, B.x + 3, B.y + B.h - 14);
  ctx.closePath();
  ctx.lineJoin = 'round';
  ctx.strokeStyle = PAPER;
  ctx.lineWidth = 10;
  ctx.stroke();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.fillStyle = STEEL;
  ctx.fill();
  ctx.fillStyle = GREY;
  rr(ctx, B.x + 40, B.y + 9, B.w - 80, 8, 4);
  ctx.fill();
  ctx.fillStyle = '#9AA1AA';
  rr(ctx, B.x + B.w / 2 - 55, B.y + 24, 110, 8, 4);
  ctx.fill();
}

function drawDesktop(ctx: Ctx, ui: UiFrame): void {
  const { x, y, w, h } = LAPTOP_SCREEN;
  ctx.fillStyle = '#F6E3BC';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#F2C48D';
  ctx.beginPath();
  ctx.arc(x + 430, y + 150, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#A9C3A0';
  ctx.beginPath();
  ctx.moveTo(x, y + 190);
  ctx.bezierCurveTo(x + 140, y + 110, x + 270, y + 200, x + 390, y + 180);
  ctx.bezierCurveTo(x + 460, y + 168, x + 510, y + 140, x + w, y + 160);
  ctx.lineTo(x + w, y + h);
  ctx.lineTo(x, y + h);
  ctx.fill();
  ctx.fillStyle = '#7FA585';
  ctx.beginPath();
  ctx.moveTo(x, y + 235);
  ctx.bezierCurveTo(x + 160, y + 205, x + 300, y + 262, x + w, y + 205);
  ctx.lineTo(x + w, y + h);
  ctx.lineTo(x, y + h);
  ctx.fill();

  // Two folders
  for (let i = 0; i < 2; i++) {
    const fx = x + 28;
    const fy = y + 26 + i * 62;
    ctx.beginPath();
    ctx.roundRect(fx, fy, 22, 12, 3);
    ctx.roundRect(fx, fy + 6, 48, 32, 5);
    ctx.lineWidth = 5;
    ctx.strokeStyle = INK;
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.fillStyle = i === 0 ? YELLOW : '#7F9FCB';
    ctx.fill();
  }

  // Quiet note in the middle
  const nx = x + w / 2 - 108;
  const ny = y + 92;
  drawCard(ctx, { x: nx, y: ny, w: 216, h: 66 }, PAPER);
  channelIcon(ctx, 'MAIL', nx + 40, ny + 33, 14, COLORS.trust);
  line(ctx, 'No new mail', nx + 68, ny + 33, 22, 700, INK);

  // Dock
  ctx.fillStyle = PAPER;
  rr(ctx, x + w / 2 - 78, y + h - 38, 156, 28, 14);
  ctx.fill();
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = i === 0 ? COLORS.trust : i === 1 ? YELLOW : i === 2 ? LEAF : TEAK;
    rr(ctx, x + w / 2 - 61 + i * 34, y + h - 33, 20, 18, 6);
    ctx.fill();
  }
  // Cursor
  const cx = x + 480 + (ui.reducedMotion ? 0 : Math.sin(ui.time * 0.35) * 16);
  const cy = y + 60 + (ui.reducedMotion ? 0 : Math.sin(ui.time * 0.5) * 8);
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx, cy + 20);
  ctx.lineTo(cx + 5, cy + 15.5);
  ctx.lineTo(cx + 13, cy + 15);
  ctx.closePath();
  ctx.fillStyle = INK;
  ctx.strokeStyle = PAPER;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fill();
}

function drawAppWindow(ctx: Ctx, c: ViewContact): void {
  const { x, y, w, h } = LAPTOP_SCREEN;
  ctx.fillStyle = PAPER;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#D9CDB0';
  ctx.fillRect(x, y, w, 17);
  ctx.fillStyle = INK;
  ctx.fillRect(x, y + 16, w, 1.5);
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(x + 14 + i * 14, y + 8, 4, 0, Math.PI * 2);
    ctx.fillStyle = i === 0 ? TEAK : i === 1 ? YELLOW : LEAF;
    ctx.fill();
  }
  line(ctx, c.channel === 'VIDEO' ? 'Video call' : 'Mail', x + w / 2, y + 8.5, 15, 700, INK, 'center');
}

// ---------- person on a video call: depends only on the claimed Sleeve ----------
interface Costume {
  body: string;
  hat: 'NONE' | 'CAP' | 'HELMET' | 'PEAKED';
  hatColor: string;
  extra: 'NONE' | 'TIE' | 'HEADSET' | 'COAT' | 'SCARF' | 'VEST' | 'HOOD' | 'COLLAR';
  accent: string;
  hair: 'SHORT' | 'BUN' | 'CURLY';
  glasses: boolean;
}
const wear = (
  body: string, extra: Costume['extra'], accent: string, hair: Costume['hair'] = 'SHORT',
  hat: Costume['hat'] = 'NONE', hatColor = body, glasses = false,
): Costume => ({ body, hat, hatColor, extra, accent, hair, glasses });

/** Colors as on the Sleeves in ART_AUDIO.md. */
const COSTUME: Readonly<Record<SleeveId, Costume>> = {
  COURIER: wear('#C9772E', 'COLLAR', TEAK, 'SHORT', 'CAP'),
  BANK: wear('#24365E', 'TIE', YELLOW),
  POWER: wear(GREY, 'VEST', '#F2C230', 'SHORT', 'HELMET', '#F2C230'),
  UNIFORM: wear('#A88B5A', 'COLLAR', '#7D6540', 'SHORT', 'PEAKED', '#7D6540'),
  TELECOM: wear(LEAF, 'HEADSET', STEEL, 'CURLY'),
  INTERNET: wear('#5E86A8', 'HEADSET', YELLOW, 'SHORT', 'CAP'),
  SHOP: wear('#8E4A63', 'HEADSET', PAPER, 'BUN'),
  HOSPITAL: wear(PAPER, 'COAT', '#3E7C8C', 'BUN'),
  INSURANCE: wear('#3A3F47', 'TIE', '#7F9FCB', 'SHORT', 'NONE', '', true),
  HR: wear('#A9C4E6', 'TIE', '#24365E', 'CURLY', 'NONE', '', true),
  MAA: wear('#7A3B69', 'SCARF', YELLOW, 'BUN'),
  FRIEND: wear('#3E7C8C', 'HOOD', '#2F626F', 'CURLY'),
  LANDLORD: wear('#F0E6D0', 'COLLAR', '#CDBE9C', 'SHORT', 'NONE', '', true),
};

function shape(ctx: Ctx, fill: string): void {
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  ctx.stroke();
}
function poly(ctx: Ctx, pts: readonly number[]): void {
  ctx.moveTo(pts[0] ?? 0, pts[1] ?? 0);
  for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i] ?? 0, pts[i + 1] ?? 0);
  ctx.closePath();
}
const TIE_SHIRT = [-13, -30, 0, -16, 13, -30, 7, -31, 0, -23, -7, -31];
const TIE = [-4, -19, 4, -19, 6, 4, -6, 4];
const COAT = [-14, -30, 0, -6, 14, -30, 0, -22];
const COLLAR_L = [-15, -31, 0, -20, -9, -13];
const COLLAR_R = [15, -31, 0, -20, 9, -13];

function drawPerson(ctx: Ctx, sleeve: SleeveId, r: Rect, ui: UiFrame): void {
  const k = COSTUME[sleeve];
  ctx.save();
  ctx.save();
  rr(ctx, r.x, r.y, r.w, r.h, 10);
  ctx.clip();
  // The same plain room for everybody
  ctx.fillStyle = '#C5D8CF';
  ctx.fillRect(r.x, r.y, r.w, r.h);
  ctx.fillStyle = '#B2C9BE';
  ctx.fillRect(r.x, r.y + r.h * 0.7, r.w, r.h);
  ctx.fillStyle = '#DCE9E2';
  rr(ctx, r.x + 16, r.y + 12, 46, 34, 4);
  ctx.fill();
  rr(ctx, r.x + r.w - 62, r.y + 12, 46, 34, 4);
  ctx.fill();

  const bob = ui.reducedMotion ? 0 : Math.sin(ui.time * 2) * 0.8;
  ctx.translate(r.x + r.w / 2, r.y + r.h);
  ctx.scale(r.h / 94, r.h / 94);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  if (k.extra === 'HOOD') {
    ctx.beginPath();
    ctx.ellipse(0, -34, 27, 15, 0, 0, Math.PI * 2);
    shape(ctx, k.accent);
  }
  if (k.hair === 'BUN') {
    ctx.beginPath();
    ctx.arc(0, -81 + bob, 8, 0, Math.PI * 2);
    shape(ctx, INK);
  }
  // Shoulders and neck
  ctx.beginPath();
  ctx.moveTo(-48, 6);
  ctx.quadraticCurveTo(-46, -26, -16, -30);
  ctx.lineTo(16, -30);
  ctx.quadraticCurveTo(46, -26, 48, 6);
  ctx.closePath();
  shape(ctx, k.body);
  ctx.beginPath();
  ctx.roundRect(-8, -40, 16, 17, 6);
  shape(ctx, SKIN);

  ctx.beginPath();
  if (k.extra === 'TIE') {
    poly(ctx, TIE_SHIRT);
    shape(ctx, PAPER);
    ctx.beginPath();
    poly(ctx, TIE);
    shape(ctx, k.accent);
  } else if (k.extra === 'COAT') {
    poly(ctx, COAT);
    shape(ctx, k.accent);
  } else if (k.extra === 'VEST') {
    ctx.fillStyle = k.accent;
    ctx.fillRect(-28, -25, 9, 30);
    ctx.fillRect(19, -25, 9, 30);
  } else if (k.extra === 'SCARF') {
    ctx.moveTo(-18, -31);
    ctx.quadraticCurveTo(4, -20, 34, 6);
    ctx.lineTo(10, 6);
    ctx.quadraticCurveTo(-8, -14, -26, -26);
    ctx.closePath();
    shape(ctx, k.accent);
  } else if (k.extra === 'COLLAR') {
    poly(ctx, COLLAR_L);
    poly(ctx, COLLAR_R);
    shape(ctx, k.accent);
  }

  // Head and hair
  ctx.translate(0, bob);
  ctx.beginPath();
  ctx.ellipse(0, -56, 19, 21, 0, 0, Math.PI * 2);
  shape(ctx, SKIN);
  ctx.beginPath();
  if (k.hair === 'CURLY') {
    for (let i = 0; i < 5; i++) {
      const hx = -17 + i * 8.5;
      const hy = -68 - Math.sin((i / 4) * Math.PI) * 9;
      ctx.moveTo(hx + 8, hy);
      ctx.arc(hx, hy, 8, 0, Math.PI * 2);
    }
  } else {
    ctx.moveTo(-20, -57);
    ctx.quadraticCurveTo(-22, -80, 0, -79);
    ctx.quadraticCurveTo(22, -80, 20, -57);
    ctx.quadraticCurveTo(14, -69, -4, -69);
    ctx.quadraticCurveTo(-14, -68, -20, -57);
  }
  ctx.fillStyle = INK;
  ctx.fill();
  if (k.hat === 'CAP' || k.hat === 'PEAKED') {
    ctx.beginPath();
    if (k.hat === 'CAP') {
      ctx.moveTo(-20, -67);
      ctx.quadraticCurveTo(-18, -85, 0, -85);
      ctx.quadraticCurveTo(18, -85, 20, -67);
    } else {
      ctx.moveTo(-19, -67);
      ctx.lineTo(-26, -77);
      ctx.quadraticCurveTo(0, -90, 26, -77);
      ctx.lineTo(19, -67);
    }
    ctx.closePath();
    shape(ctx, k.hatColor);
    ctx.beginPath();
    ctx.ellipse(0, -66, 21, 4.5, 0, 0, Math.PI * 2);
    shape(ctx, k.hat === 'CAP' ? k.accent : INK);
  } else if (k.hat === 'HELMET') {
    ctx.beginPath();
    ctx.arc(0, -66, 20, Math.PI, 0);
    ctx.closePath();
    shape(ctx, k.hatColor);
    ctx.beginPath();
    ctx.roundRect(-25, -68, 50, 6, 3);
    shape(ctx, k.hatColor);
  }
  // The same calm face for everybody
  const eye = !ui.reducedMotion && ui.time % 3.7 < 0.12 ? 0.6 : 2.8;
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.ellipse(-7, -54, 2.2, eye, 0, 0, Math.PI * 2);
  ctx.ellipse(7, -54, 2.2, eye, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, -48, 5.5, 0.3, Math.PI - 0.3);
  ctx.stroke();
  if (k.glasses) {
    ctx.beginPath();
    ctx.arc(-7.5, -54, 6, 0, Math.PI * 2);
    ctx.moveTo(13.5, -54);
    ctx.arc(7.5, -54, 6, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (k.extra === 'HEADSET') {
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(0, -58, 22, Math.PI * 1.02, -0.06);
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(-26, -62, 8, 14, 3);
    ctx.roundRect(18, -62, 8, 14, 3);
    shape(ctx, k.accent);
    ctx.beginPath();
    ctx.moveTo(-22, -48);
    ctx.quadraticCurveTo(-20, -40, -9, -41);
    ctx.stroke();
  }
  ctx.restore();
  rr(ctx, r.x, r.y, r.w, r.h, 10);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();
}

// ---------- PHONE ----------
function drawPhone(ctx: Ctx, view: ViewState, ui: UiFrame): void {
  const P = PHONE_RECT;
  const c = contactOn(view, 'PHONE');
  const left = windowLeft(view);

  ctx.save();
  applyPhone(ctx, c, ui);
  rr(ctx, P.x, P.y, P.w, P.h, 24);
  ctx.strokeStyle = PAPER;
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.fill();

  if (left !== null) {
    // A yellow bar around the PHONE runs out
    const w = P.w - 10;
    const h = P.h - 10;
    const len = 2 * (w + h) - 8 * 19 + 2 * Math.PI * 19;
    rr(ctx, P.x + 5, P.y + 5, w, h, 19);
    ctx.strokeStyle = '#55492B';
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.save();
    ctx.strokeStyle = YELLOW;
    ctx.setLineDash([len * clamp01(left / GOLDEN_WINDOW), len]);
    ctx.stroke();
    ctx.restore();
    drawGoldenStatus(ctx, view, left);
  } else drawPhoneStatus(ctx, view, c, ui);
  drawKeypad(ctx, view, left !== null);
  ctx.restore();
}

function dialSlots(ctx: Ctx, buffer: string, cy: number, golden: boolean): void {
  const S = PHONE_STATUS;
  const sw = 33;
  const sh = 37;
  const gap = 5;
  const x0 = S.x + (S.w - (sw * 4 + gap * 3)) / 2;
  for (let i = 0; i < 4; i++) {
    const x = x0 + i * (sw + gap);
    const typed = i < buffer.length;
    rr(ctx, x, cy - sh / 2, sw, sh, 7);
    if (golden) {
      ctx.fillStyle = typed ? INK : PAPER;
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = i === buffer.length ? 4.5 : 2;
      ctx.stroke();
      line(ctx, DIAL_NUMBER.charAt(i), x + sw / 2, cy, 32, 800, typed ? YELLOW : INK, 'center');
    } else {
      ctx.fillStyle = typed ? PAPER : '#45454B';
      ctx.fill();
      if (typed) line(ctx, buffer.charAt(i), x + sw / 2, cy, 30, 700, INK, 'center');
    }
  }
}

function drawGoldenStatus(ctx: Ctx, view: ViewState, left: number): void {
  const S = PHONE_STATUS;
  rr(ctx, S.x, S.y, S.w, S.h, 10);
  ctx.fillStyle = YELLOW;
  ctx.fill();
  line(ctx, 'DIAL', S.x + 9, S.y + 15, 21, 800, INK);
  // Seconds left on an ink pill
  rr(ctx, S.x + S.w - 65, S.y + 4, 58, 22, 11);
  ctx.fillStyle = INK;
  ctx.fill();
  line(ctx, `${Math.max(0, Math.ceil(left))} sec`, S.x + S.w - 36, S.y + 15, 17, 700, YELLOW, 'center');
  dialSlots(ctx, view.dial.buffer, S.y + 49, true);
  const bw = S.w - 18;
  rr(ctx, S.x + 9, S.y + 73, bw, 8, 4);
  ctx.fillStyle = '#B98A33';
  ctx.fill();
  const k = clamp01(left / GOLDEN_WINDOW);
  if (k > 0.05) {
    rr(ctx, S.x + 9, S.y + 73, bw * k, 8, 4);
    ctx.fillStyle = INK;
    ctx.fill();
  }
}

function drawPhoneStatus(ctx: Ctx, view: ViewState, c: ViewContact | null, ui: UiFrame): void {
  const S = PHONE_STATUS;
  const cx = S.x + S.w / 2;
  const soft = '#D9CDB0';
  rr(ctx, S.x, S.y, S.w, S.h, 10);
  ctx.fillStyle = '#2C2C31';
  ctx.fill();
  if (view.dial.buffer !== '') {
    line(ctx, 'Dialing', cx, S.y + 16, 18, 700, PAPER, 'center');
    dialSlots(ctx, view.dial.buffer, S.y + 53, false);
    return;
  }
  if (c) {
    const call = c.channel === 'CALL';
    const iy = S.y + 21;
    ctx.beginPath();
    ctx.arc(cx, iy, 15, 0, Math.PI * 2);
    ctx.fillStyle = PAPER;
    ctx.fill();
    channelIcon(ctx, c.channel, cx, iy, 9, INK);
    if (call && isActive(c)) {
      ctx.strokeStyle = PAPER;
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      const n = ui.reducedMotion ? 2 : 1 + (Math.floor(ui.time * 2) % 2);
      for (let i = 0; i < n; i++) {
        const r = 21 + i * 7;
        ctx.beginPath();
        ctx.arc(cx, iy, r, -0.5, 0.5);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(cx, iy, r, Math.PI - 0.5, Math.PI + 0.5);
        ctx.stroke();
      }
    }
    line(ctx, c.name, cx, S.y + 50, 19, 700, PAPER, 'center', S.w - 12);
    line(ctx, !isActive(c) ? 'Ended' : call ? 'On the line' : 'New SMS', cx, S.y + 72, 16, 500, soft, 'center');
    return;
  }
  line(ctx, 'Money stolen?', cx, S.y + 17, 17, 500, soft, 'center');
  line(ctx, `Dial ${DIAL_NUMBER}`, cx, S.y + 43, 28, 700, PAPER, 'center');
  line(ctx, 'Cyber helpline', cx, S.y + 70, 16, 500, soft, 'center');
}

function drawKeypad(ctx: Ctx, view: ViewState, golden: boolean): void {
  const next = golden ? DIAL_NUMBER.charAt(view.dial.buffer.length) : '';
  for (const row of KEYPAD_ROWS) {
    for (const d of row) {
      if (d === null) continue;
      const k = keypadKeyRect(d);
      const s = String(d);
      const hot = golden && DIAL_NUMBER.includes(s);
      // The lower edge gives the key some height
      rr(ctx, k.x, k.y, k.w, k.h, 9);
      ctx.fillStyle = hot ? '#B98A33' : '#C9BC9C';
      ctx.fill();
      rr(ctx, k.x, k.y, k.w, k.h - 4, 9);
      ctx.fillStyle = hot ? YELLOW : PAPER;
      ctx.fill();
      if (s === next) {
        rr(ctx, k.x + 4, k.y + 4, k.w - 8, k.h - 12, 6);
        ctx.strokeStyle = INK;
        ctx.lineWidth = 4;
        ctx.stroke();
      }
      line(ctx, s, k.x + k.w / 2, k.y + k.h / 2 - 2, 26, 700, INK, 'center');
    }
  }
}

// ---------- lock-on ring ----------
function drawRing(ctx: Ctx, view: ViewState, ui: UiFrame): void {
  const t = view.target;
  if (!t || t.kind !== 'CONTACT') return;
  for (const c of view.contacts) {
    if (c.id !== t.contactId || !isActive(c)) continue;
    const phone = c.device === 'PHONE';
    const x = phone ? PHONE_RECT.x - 8 : 344;
    const y = phone ? PHONE_RECT.y - 8 : 60;
    const w = phone ? PHONE_RECT.w + 16 : 592;
    const h = phone ? PHONE_RECT.h + 16 : 339;
    ctx.save();
    rr(ctx, x, y, w, h, phone ? 32 : 22);
    ctx.lineCap = 'round';
    ctx.setLineDash([26, 16]);
    ctx.lineDashOffset = ui.reducedMotion ? 0 : -ui.time * 22;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 10;
    ctx.stroke();
    ctx.strokeStyle = PAPER;
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.restore();
  }
}

/** LAPTOP and PHONE bodies, keypad, dialed digits, Golden Window time, lock-on ring. */
export function drawDevices(ctx: Ctx, view: ViewState, ui: UiFrame): void {
  ctx.save();
  drawLaptop(ctx, view, ui);
  drawPhone(ctx, view, ui);
  drawRing(ctx, view, ui);
  ctx.restore();
}

// ---------- messages ----------
interface MsgLayout { size: number; lh: number; paras: string[][] }
const layoutCache = new Map<string, MsgLayout>();
const PARA_GAP = 6;
const ASK_PAD = 6;

/** Largest size at which all lines fit; the ask (last line) is bold on its own strip. */
function layoutMessage(ctx: Ctx, c: ViewContact, w: number, h: number): MsgLayout {
  const shown = c.lines.slice(0, c.linesShown);
  const hasAsk = c.linesShown >= c.lines.length;
  const key = `${w}|${h}|${hasAsk ? 1 : 0}|${shown.join('\n')}`;
  const hit = layoutCache.get(key);
  if (hit) return hit;
  let out: MsgLayout = { size: 13, lh: 16, paras: [] };
  for (let size = 19; size >= 13; size--) {
    const lh = Math.round(size * 1.18);
    let total = 0;
    const paras = shown.map((s, i) => {
      const ask = hasAsk && i === shown.length - 1;
      setFont(ctx, ask ? 700 : 500, size);
      const ls = wrapText(ctx, s, ask ? w - 2 * ASK_PAD : w);
      total += ls.length * lh + (i > 0 ? PARA_GAP : 0) + (ask ? 2 * ASK_PAD : 0);
      return ls;
    });
    out = { size, lh, paras };
    if (total <= h) break;
  }
  if (layoutCache.size > 60) layoutCache.clear();
  layoutCache.set(key, out);
  return out;
}

function drawLines(ctx: Ctx, c: ViewContact, box: Rect): void {
  const m = layoutMessage(ctx, c, box.w, box.h);
  const hasAsk = c.linesShown >= c.lines.length;
  let y = box.y;
  m.paras.forEach((ls, i) => {
    const ask = hasAsk && i === m.paras.length - 1;
    if (i > 0) y += PARA_GAP;
    if (ask) {
      rr(ctx, box.x - 2, y, box.w + 4, ls.length * m.lh + 2 * ASK_PAD, 8);
      ctx.fillStyle = TAG;
      ctx.fill();
      y += ASK_PAD;
    }
    setFont(ctx, ask ? 700 : 500, m.size);
    ctx.fillStyle = INK;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    for (const l of ls) {
      ctx.fillText(l, box.x + (ask ? ASK_PAD : 0), y + m.lh / 2 + m.size * 0.32);
      y += m.lh;
    }
    if (ask) y += ASK_PAD;
  });
}

function sender(ctx: Ctx, c: ViewContact, x: number, cy: number, w: number): void {
  ctx.beginPath();
  ctx.arc(x + 15, cy, 15, 0, Math.PI * 2);
  ctx.fillStyle = COLORS.trust;
  ctx.fill();
  channelIcon(ctx, c.channel, x + 15, cy, 8.5, PAPER);
  line(ctx, c.name, x + 38, cy, 22, 700, INK, 'left', w - 38, 16);
}

const STAMP: Readonly<Record<Outcome, string>> = {
  CAUGHT: 'SCAMMER!', ERRAND_DONE: 'IT WAS REAL', FALSE_ALERT: 'IT WAS REAL', GOT_PAST: 'IT WAS A SCAM',
  RESCUED: 'IT WAS A SCAM', ERRAND_MISSED: 'TOO SLOW', VOID: 'GONE', WITHDREW: 'GONE', IGNORED: 'GONE',
};
/** Only after the answer. */
function drawStamp(ctx: Ctx, c: ViewContact, cx: number, cy: number, ui: UiFrame): void {
  if (c.exposed === null || c.outcome === null) return;
  const t = c.phase === 'LEAVING' ? 9 : c.phaseT;
  const delay = c.outcome === 'CAUGHT' && !ui.reducedMotion ? 0.22 : 0;
  if (t < delay) return;
  const k = ui.reducedMotion ? 1 : easeOut(clamp01((t - delay) / 0.16));
  const s = STAMP[c.outcome];
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.09);
  ctx.scale(1.6 - 0.6 * k, 1.6 - 0.6 * k);
  setFont(ctx, 800, 27);
  const w = ctx.measureText(s).width + 36;
  rr(ctx, -w / 2 - 5, -29, w + 10, 58, 14);
  ctx.fillStyle = INK;
  ctx.fill();
  rr(ctx, -w / 2 - 2, -26, w + 4, 52, 11);
  ctx.fillStyle = PAPER;
  ctx.fill();
  rr(ctx, -w / 2 + 4, -20, w - 8, 40, 7);
  ctx.strokeStyle = c.exposed === 'SCAM' ? COLORS.alarm : LEAF;
  ctx.lineWidth = 4;
  ctx.stroke();
  line(ctx, s, 0, 0, 27, 800, INK, 'center');
  ctx.restore();
}

function popIn(ctx: Ctx, c: ViewContact, r: Rect, ui: UiFrame): void {
  if (c.phase !== 'ARRIVING' || ui.reducedMotion) return;
  const k = 0.9 + 0.1 * easeOut(clamp01(c.phaseT / 0.2));
  const cx = r.x + r.w / 2;
  const cy = r.y + r.h / 2;
  ctx.translate(cx, cy);
  ctx.scale(k, k);
  ctx.translate(-cx, -cy);
}

/** Name and message lines of each Contact in MESSAGE_RECT. */
export function drawMessages(ctx: Ctx, view: ViewState, ui: UiFrame): void {
  for (const c of view.contacts) {
    const r = MESSAGE_RECT[c.device];
    ctx.save();
    ctx.globalAlpha *= fadeOf(c);
    if (c.device === 'LAPTOP') {
      applyLid(ctx, c, ui);
      popIn(ctx, c, r, ui);
      let y = r.y + 4;
      if (c.channel === 'VIDEO') {
        // Long messages get more room, the picture gets smaller
        const fits = layoutMessage(ctx, c, r.w - 14, r.y + r.h - y - 88 - 40).size >= 16;
        const ph = fits ? 84 : 58;
        drawPerson(ctx, c.sleeve, { x: r.x + 2, y, w: r.w - 10, h: ph }, ui);
        y += ph + 4;
      }
      sender(ctx, c, r.x + 2, y + 17, r.w - 10);
      if (c.channel === 'MAIL') {
        ctx.fillStyle = '#CDBE9C';
        ctx.fillRect(r.x + 2, y + 38, r.w - 10, 2);
        y += 8;
      }
      y += 39;
      drawLines(ctx, c, { x: r.x + 4, y, w: r.w - 14, h: r.y + r.h - y - 1 });
      drawStamp(ctx, c, r.x + r.w / 2, r.y + 160, ui);
    } else {
      popIn(ctx, c, r, ui);
      const card = { x: r.x + 3, y: r.y + 3, w: r.w - 6, h: r.h - 11 };
      drawCard(ctx, card, PAPER);
      sender(ctx, c, card.x + 12, card.y + 23, card.w - 24);
      drawLines(ctx, c, { x: card.x + 14, y: card.y + 44, w: card.w - 28, h: card.h - 51 });
      drawStamp(ctx, c, card.x + card.w / 2, card.y + 92, ui);
    }
    ctx.restore();
  }
}

// ---------- ID Tags ----------
function tagBack(ctx: Ctx, r: Rect, ui: UiFrame): void {
  drawCard(ctx, r, TAG);
  ctx.save();
  rr(ctx, r.x + 7, r.y + 7, r.w - 14, r.h - 14, 7);
  ctx.clip();
  ctx.strokeStyle = 'rgba(138,75,42,0.22)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let x = r.x - r.h; x < r.x + r.w; x += 14) {
    ctx.moveTo(x, r.y + r.h);
    ctx.lineTo(x + r.h, r.y);
  }
  ctx.stroke();
  ctx.restore();

  const big = r.h > 150;
  const cx = r.x + r.w / 2;
  const lift = ui.reducedMotion ? 0 : Math.max(0, Math.sin(ui.time * Math.PI)) * 3;
  const pw = big ? 190 : 236;
  const ph = big ? 116 : 60;
  const py = r.y + r.h / 2 - ph / 2 - lift;
  rr(ctx, cx - pw / 2, py, pw, ph, 14);
  ctx.fillStyle = PAPER;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.stroke();
  // Eye from two arcs
  const ex = big ? cx : cx - pw / 2 + 38;
  const ey = big ? py + 40 : py + ph / 2;
  const e = big ? 28 : 21;
  ctx.beginPath();
  ctx.moveTo(ex - e, ey);
  ctx.quadraticCurveTo(ex, ey - e * 1.2, ex + e, ey);
  ctx.quadraticCurveTo(ex, ey + e * 1.2, ex - e, ey);
  ctx.closePath();
  ctx.lineJoin = 'round';
  ctx.lineWidth = 3.5;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(ex, ey, e * 0.32, 0, Math.PI * 2);
  ctx.fillStyle = INK;
  ctx.fill();
  if (big) line(ctx, LINES.tagBack, cx, py + 88, 22, 700, INK, 'center', pw - 20);
  else line(ctx, LINES.tagBack, ex + e + 14, ey, 22, 700, INK, 'left', pw - 38 - e - 26);
}

function tagFront(ctx: Ctx, c: ViewContact, r: Rect, hi: TagField | null): void {
  const phone = c.device === 'PHONE';
  drawCard(ctx, r, TAG);
  TAG_FIELDS.forEach((f, i) => {
    const b = TAG_FIELD_RECT[c.device][f];
    if (hi === f) {
      rr(ctx, b.x + 5, b.y + (i === 0 ? 5 : 3), b.w - 10, b.h - (i === 1 ? 6 : 8), 7);
      ctx.fillStyle = YELLOW;
      ctx.fill();
    }
    if (i > 0) {
      ctx.fillStyle = 'rgba(27,27,30,0.4)';
      ctx.fillRect(b.x + 12, b.y - 0.75, b.w - 24, 1.5);
    }
    // null while the tag is still turning: labels only
    const v = c.tag ? c.tag[f] : '';
    const labelColor = hi === f ? INK : TEAK;
    if (phone) {
      const cy = b.y + b.h / 2;
      line(ctx, FIELD_LABEL[f], b.x + 13, cy, 15, 700, labelColor);
      const x = b.x + 90;
      const w = b.w - 100;
      if (f === 'ref') codeCells(ctx, v, x, cy, 23, w, INK);
      else digitText(ctx, v, x, cy, 19, 700, w, INK);
    } else {
      line(ctx, FIELD_LABEL[f], b.x + 16, b.y + 21, 16, 700, labelColor);
      const cy = b.y + 53;
      if (f === 'ref') codeCells(ctx, v, b.x + 16, cy, 32, b.w - 32, INK);
      else digitText(ctx, v, b.x + 16, cy, 23, 700, b.w - 32, INK);
    }
  });
  if (!phone) {
    // Punched hole
    ctx.beginPath();
    ctx.arc(r.x + r.w - 22, r.y + 21, 6, 0, Math.PI * 2);
    ctx.fillStyle = INK;
    ctx.fill();
  }
}

/** ID Tag on this Device: face down, turning over (inspectT), face up. */
export function drawIdTags(ctx: Ctx, view: ViewState, ui: UiFrame, device: Device): void {
  for (const c of view.contacts) {
    if (c.device !== device) continue;
    const r = TAG_RECT[device];
    const turning = c.tag === null && c.inspectT !== null;
    const k = turning ? clamp01((c.inspectT ?? 0) / INSPECT_TIME) : 0;
    ctx.save();
    ctx.globalAlpha *= fadeOf(c);
    if (device === 'LAPTOP') applyLid(ctx, c, ui);
    popIn(ctx, c, r, ui);
    if (turning && !ui.reducedMotion) {
      const cx = r.x + r.w / 2;
      ctx.translate(cx, 0);
      ctx.scale(Math.max(0.02, Math.abs(Math.cos(k * Math.PI))), 1);
      ctx.translate(-cx, 0);
    }
    if (c.tag === null && k < 0.5) tagBack(ctx, r, ui);
    else tagFront(ctx, c, r, view.highlight?.contactId === c.id ? view.highlight.field : null);
    ctx.restore();
  }
}

// ---------- enlarged view ----------
function zoomField(
  ctx: Ctx, label: string, f: TagField, v: string, x: number, y: number, w: number, h: number, hi: boolean,
): void {
  if (hi) {
    rr(ctx, x - 10, y + 3, w + 20, h - 6, 8);
    ctx.fillStyle = YELLOW;
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(27,27,30,0.4)';
  ctx.fillRect(x, y - 1, w, 2);
  line(ctx, label, x, y + 20, 22, 700, hi ? INK : TEAK);
  const cy = y + 54;
  if (f === 'ref') codeCells(ctx, v, x, cy, 40, w, INK);
  else digitText(ctx, v, x, cy, 31, 700, w, INK);
}

/** Enlarged ID Tag beside the Row with the same name. No verdict. */
export function drawZoom(ctx: Ctx, view: ViewState): void {
  if (view.zoomContactId === null) return;
  let c: ViewContact | null = null;
  for (const k of view.contacts) if (k.id === view.zoomContactId) c = k;
  if (!c || !c.tag) return;
  let row: CheckSheetRow | null = null;
  for (const k of view.sheet) if (k.name === c.name) row = k;
  const Z = ZOOM_RECT;
  const w = (Z.w - 8) / 2;
  const tw = w - 44;
  const lx = Z.x + 22;
  const rx = Z.x + w + 8 + 22;
  const hi = view.highlight?.contactId === c.id ? view.highlight.field : null;
  const head = 72;
  const fh = (Z.h - head - 4) / 3;

  ctx.save();
  drawCard(ctx, { x: Z.x, y: Z.y, w, h: Z.h }, TAG);
  drawCard(ctx, { x: Z.x + w + 8, y: Z.y, w, h: Z.h }, PAPER);
  line(ctx, 'ID TAG', lx, Z.y + 20, 22, 700, TEAK);
  line(ctx, c.name, lx, Z.y + 49, 30, 700, INK, 'left', tw);
  line(ctx, LINES.sheetTitle, rx, Z.y + 20, 22, 700, TEAK, 'left', tw);
  for (let i = 0; i < TAG_FIELDS.length; i++) {
    const f = TAG_FIELDS[i];
    if (!f) continue;
    const y = Z.y + head + i * fh;
    zoomField(ctx, FIELD_LABEL[f], f, c.tag[f], lx, y, tw, fh, hi === f);
    if (row) {
      const v = f === 'asks' ? row.mayAsk.join(' or ') : row[f];
      zoomField(ctx, LINES.sheetColumns[f], f, v, rx, y, tw, fh, hi === f);
    }
  }
  if (row) line(ctx, row.name, rx, Z.y + 49, 30, 700, INK, 'left', tw);
  else {
    // The plain list of all names, for the player to search
    const lh = Math.min(56, (Z.h - 44) / Math.max(1, view.sheet.length));
    view.sheet.forEach((s, i) => {
      const y = Z.y + 38 + i * lh;
      line(ctx, s.name, rx, y + lh / 2, 30, 500, INK, 'left', tw);
      if (i > 0) {
        ctx.fillStyle = 'rgba(27,27,30,0.3)';
        ctx.fillRect(rx, y - 1, tw, 1.5);
      }
    });
  }
  ctx.restore();
}
