// file: src/render/hands.ts
// Every Contact is a Hand in a costume Sleeve. Nothing here reads the truth before the answer:
// until `outcome` is set, the picture depends only on device, sleeve, want, id, positions and time.
import {
  ANSWER_HOLD, COLORS, FONT_HAND, HAND_CURVES, LEAVE_TIME, LENT_TIME, PANEL_DROP, REACH_WARNING_AT,
  TAG_RECT, VIEW_H, VIEW_W,
} from '../core/config';
import type { SleeveId, StolenThing, UiFrame, Vec2, ViewContact, ViewState } from '../core/types';
import { LINES } from '../data/lines';

type Ctx = CanvasRenderingContext2D;

const { ink: INK, paper: PAPER, wall: WALL, teak: TEAK, trust: TRUST, alarm: ALARM } = COLORS;
const STEEL = '#B8BDC4';
const LEAF = '#2F7D4F';
const PLUM = '#7A3B69';
const TEAL = '#3E7C8C';
const VOLT = '#F2C230';
const TAU = Math.PI * 2;
const SCALE = 0.95;
/** Palm center to wrist, and palm center to the tip of the middle finger. Before scaling. */
const WRIST = 26;
const REACH = 84;
/** Bare forearm between wrist and cuff. Before scaling. */
const BARE = 46;

/** Fill and crease. Chosen by Contact id only. */
const SKINS: readonly (readonly [string, string])[] = [
  ['#B9774A', '#95562F'], ['#E3AE82', '#BD8156'], ['#8A5534', '#653A20'],
  ['#CF9263', '#A66A3E'], ['#6F432B', '#4E2C1A'], ['#F0C7A0', '#CB956B'],
];

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (v: number): number => { const k = clamp01(v); return k * k * (3 - 2 * k); };
const backOut = (v: number): number => { const k = clamp01(v) - 1; return 1 + k * k * (2.7 * k + 1.7); };
const hump = (v: number): number => Math.sin(clamp01(v) * Math.PI);
const rad = (deg: number): number => (deg * Math.PI) / 180;

// ---------- Poses ----------
/** 4 finger angles, 4 finger lengths, thumb angle and length, palm width and height. Degrees. */
type Pose = readonly number[];
const OPEN: Pose = [-21, -7, 7, 23, 46, 55, 51, 38, -60, 40, 62, 66];
const GRAB: Pose = [-9, -3, 3, 10, 23, 27, 25, 20, -24, 32, 64, 62];
const SQUASH: Pose = [-50, -17, 20, 54, 38, 45, 41, 33, -100, 40, 52, 88];
const PINCH: Pose = [-12, -4, 4, 12, 31, 34, 32, 27, -30, 42, 62, 64];
const THUMB: Pose = [-5, -2, 2, 6, 20, 23, 22, 18, -92, 52, 64, 62];
const LIMP: Pose = [34, 42, 50, 60, 34, 40, 38, 30, 28, 34, 60, 62];
const FINGER_Y = [-23, -8, 8, 23];

const pose = new Float64Array(12);
function mixPose(from: Pose, to: Pose, k: number): void {
  for (let i = 0; i < 12; i++) pose[i] = from[i]! + (to[i]! - from[i]!) * k;
}

// ---------- The way the Hand took: trail + tip ----------
const MAX_WAY = 160;
const wayX = new Float64Array(MAX_WAY);
const wayY = new Float64Array(MAX_WAY);
const wayS = new Float64Array(MAX_WAY);
let wayN = 0;
/** Direction out of the Device. */
let exitX = 0, exitY = 1;
const pt = { x: 0, y: 0 };

function wayReset(ex: number, ey: number): void { wayN = 0; exitX = ex; exitY = ey; }
function wayAdd(x: number, y: number): void {
  if (wayN >= MAX_WAY) return;
  const step = wayN === 0 ? 0 : Math.hypot(x - wayX[wayN - 1]!, y - wayY[wayN - 1]!);
  if (wayN > 0 && step < 0.5) return;
  wayX[wayN] = x; wayY[wayN] = y; wayS[wayN] = wayN === 0 ? 0 : wayS[wayN - 1]! + step;
  wayN++;
}
const wayLength = (): number => (wayN > 0 ? wayS[wayN - 1]! : 0);
/** Point `s` px after the exit. Before 0: straight inside the Device. After the end: straight on. */
function wayAt(s: number): void {
  const x0 = wayX[0]!, y0 = wayY[0]!;
  if (s <= 0 || wayN < 2) { pt.x = x0 + exitX * s; pt.y = y0 + exitY * s; return; }
  const end = wayLength();
  if (s >= end) {
    // Mean direction of the last 60 px
    let j = wayN - 2;
    while (j > 0 && end - wayS[j]! < 60) j--;
    const len = Math.hypot(wayX[wayN - 1]! - wayX[j]!, wayY[wayN - 1]! - wayY[j]!) || 1;
    pt.x = wayX[wayN - 1]! + ((wayX[wayN - 1]! - wayX[j]!) / len) * (s - end);
    pt.y = wayY[wayN - 1]! + ((wayY[wayN - 1]! - wayY[j]!) / len) * (s - end);
    return;
  }
  let i = 1;
  while (i < wayN - 1 && wayS[i]! < s) i++;
  const k = (s - wayS[i - 1]!) / (wayS[i]! - wayS[i - 1]!);
  pt.x = wayX[i - 1]! + (wayX[i]! - wayX[i - 1]!) * k;
  pt.y = wayY[i - 1]! + (wayY[i]! - wayY[i - 1]!) * k;
}

// ---------- The arm: samples from the wrist (0) back into the Device (N) ----------
const N = 48;
const xs = new Float64Array(N + 1);
const ys = new Float64Array(N + 1);
const ds = new Float64Array(N + 1);
const at = { x: 0, y: 0, a: 0 };

const arm = {
  k: SCALE,
  /** -1 mirrors the Hand, so that the thumb is on the upper side. */
  side: 1,
  /** Stretch of the Hand along and across. */
  hx: 1, hy: 1,
  /** Wrist and direction of the Hand. */
  wx: 0, wy: 0, angle: 0,
};

function measure(): void {
  for (let i = 1; i <= N; i++) ds[i] = ds[i - 1]! + Math.hypot(xs[i]! - xs[i - 1]!, ys[i]! - ys[i - 1]!);
}
const armLength = (): number => ds[N]!;

/** Lays the arm along the way so that the fingertips are `reach` px out. `sway` bends it a little. */
function layArm(reach: number, sway: number): void {
  const hand = (WRIST + REACH) * arm.k;
  wayAt(reach); const tx = pt.x, ty = pt.y;
  const wristS = reach - hand;
  const last = Math.min(-30, wristS - 30);
  for (let i = 0; i <= N; i++) { wayAt(wristS + ((last - wristS) * i) / N); xs[i] = pt.x; ys[i] = pt.y; }
  // Rounds the corners of the sampled curve
  for (let pass = 0; pass < 3; pass++) {
    let px = xs[0]!, py = ys[0]!;
    for (let i = 1; i < N; i++) {
      const x = xs[i]!, y = ys[i]!;
      xs[i] = (px + x * 2 + xs[i + 1]!) / 4; ys[i] = (py + y * 2 + ys[i + 1]!) / 4;
      px = x; py = y;
    }
  }
  if (sway !== 0 && wristS > 40) {
    let px = xs[0]!, py = ys[0]!;
    for (let i = 1; i < N; i++) {
      const s = wristS + ((last - wristS) * i) / N;
      if (s <= 0) break;
      const nx = py - ys[i + 1]!, ny = xs[i + 1]! - px, n = Math.hypot(nx, ny) || 1;
      const h = sway * Math.min(1, wristS / 200) * hump(s / wristS);
      px = xs[i]!; py = ys[i]!;
      xs[i] = px + (nx / n) * h; ys[i] = py + (ny / n) * h;
    }
  }
  measure();
  arm.wx = xs[0]!; arm.wy = ys[0]!;
  arm.angle = Math.atan2(ty - arm.wy, tx - arm.wx);
}

/** Turns the Hand toward (dx, dy) and moves the wrist; the last part of the arm bends along. */
function bendHand(k: number, dx: number, dy: number, ox: number, oy: number): void {
  const a = arm;
  const hx = Math.cos(a.angle) * (1 - k) + dx * k, hy = Math.sin(a.angle) * (1 - k) + dy * k;
  const n = Math.hypot(hx, hy) || 1;
  a.angle = Math.atan2(hy, hx);
  const x3 = a.wx + ox, y3 = a.wy + oy;
  const span = Math.min(190 * a.k, armLength() * 0.95);
  seek(span);
  const x0 = at.x, y0 = at.y, ax = Math.cos(at.a), ay = Math.sin(at.a), c = span * 0.42;
  const x1 = x0 + ax * c, y1 = y0 + ay * c, x2 = x3 - (hx / n) * c, y2 = y3 - (hy / n) * c;
  for (let i = 0; i <= N && ds[i]! < span; i++) {
    const t = 1 - ds[i]! / span, u = 1 - t;
    const b0 = u * u * u, b1 = 3 * u * u * t, b2 = 3 * u * t * t, b3 = t * t * t;
    xs[i] = b0 * x0 + b1 * x1 + b2 * x2 + b3 * x3; ys[i] = b0 * y0 + b1 * y1 + b2 * y2 + b3 * y3;
  }
  measure();
  a.wx = x3; a.wy = y3;
}

/** Point `d` px behind the wrist; the angle points toward the Hand. Beyond the ends: straight on. */
function seek(d: number): void {
  let i = 1;
  while (i < N && ds[i]! < d) i++;
  const k = (d - ds[i - 1]!) / (ds[i]! - ds[i - 1]! || 1);
  const p = Math.max(0, i - 2), q = Math.min(N, i + 1);
  at.x = xs[i - 1]! + (xs[i]! - xs[i - 1]!) * k;
  at.y = ys[i - 1]! + (ys[i]! - ys[i - 1]!) * k;
  at.a = Math.atan2(ys[p]! - ys[q]!, xs[p]! - xs[q]!);
}

/** The wrist end is narrow, the Device end is wide. */
const armWidth = (d: number, k: number): number => (45 + Math.min(16, Math.max(0, d) * 0.08)) * k;
const sleeveWidth = (d: number, k: number): number => (65 + Math.min(15, Math.max(0, d - BARE * k) * 0.08)) * k;

function traceRibbon(ctx: Ctx, d0: number, d1: number, k: number, sleeve: boolean, extra: number): void {
  const n = Math.max(2, Math.min(40, Math.ceil(Math.abs(d1 - d0) / 10)));
  ctx.beginPath();
  for (let side = 1; side >= -1; side -= 2) {
    for (let j = 0; j <= n; j++) {
      const d = side === 1 ? d0 + ((d1 - d0) * j) / n : d1 - ((d1 - d0) * j) / n;
      seek(d);
      const h = ((sleeve ? sleeveWidth(d, k) : armWidth(d, k)) + extra) * 0.5 * side;
      ctx.lineTo(at.x - Math.sin(at.a) * h, at.y + Math.cos(at.a) * h);
    }
  }
  ctx.closePath();
}

function outline(ctx: Ctx): void {
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.strokeStyle = PAPER; ctx.lineWidth = 12; ctx.stroke();
  ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.stroke();
}
function shape(ctx: Ctx, fill: string, line = 3): void {
  ctx.fillStyle = fill; ctx.fill();
  if (line > 0) { ctx.strokeStyle = INK; ctx.lineWidth = line; ctx.stroke(); }
}
function circle(ctx: Ctx, x: number, y: number, r: number, fill: string, line = 3): void {
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); shape(ctx, fill, line);
}
function box(ctx: Ctx, x: number, y: number, w: number, h: number, r: number, fill: string, line = 3): void {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r); shape(ctx, fill, line);
}

// ---------- Sleeves ----------
type Draw = (ctx: Ctx) => void;
type Pattern = 'NONE' | 'BANDS' | 'REFLEX' | 'PIPING';
interface SleeveArt {
  fill: string;
  cuff: string;
  /** Length of the cuff along the arm. */
  cuffLen: number;
  patch: Draw | null;
  /** Worn on the bare wrist, about 34 px long and 46 px across. */
  wrist: Draw | null;
  pattern: Pattern;
  /** Color of the pattern. */
  mark: string;
  /** Brass button on the cuff. */
  button: boolean;
}

const tortoise: Draw = (c) => {
  circle(c, 24, 0, 6.5, '#8A6B3A', 2.5);
  c.beginPath(); c.ellipse(0, 0, 21, 15, 0, 0, TAU); shape(c, TEAK);
  c.beginPath(); c.moveTo(-8, -13); c.lineTo(-8, 13); c.moveTo(7, -14); c.lineTo(7, 14); c.moveTo(-20, 0); c.lineTo(20, 0);
  c.lineWidth = 2.5; c.stroke();
};
const flower: Draw = (c) => {
  c.fillStyle = PAPER;
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU;
    c.beginPath(); c.ellipse(Math.cos(a) * 10, Math.sin(a) * 10, 8.5, 5.5, a, 0, TAU); c.fill();
  }
  circle(c, 0, 0, 5, WALL, 0);
};
const bolt: Draw = (c) => {
  c.beginPath(); c.moveTo(-15, -3); c.lineTo(5, -15); c.lineTo(1, -3); c.lineTo(15, -4); c.lineTo(-5, 15); c.lineTo(-1, 3);
  c.closePath(); shape(c, VOLT, 2.5);
};
const bars: Draw = (c) => {
  for (let i = 0; i < 4; i++) box(c, -18 + i * 10, 13 - (i + 1) * 6.5, 7, (i + 1) * 6.5, 1.5, PAPER, 2);
};
const waves: Draw = (c) => {
  c.lineCap = 'round';
  for (let pass = 0; pass < 2; pass++) {
    c.strokeStyle = pass === 0 ? INK : PAPER; c.lineWidth = pass === 0 ? 7.5 : 3.5;
    for (let i = 1; i <= 2; i++) { c.beginPath(); c.arc(0, 11, i * 10, -2.4, -0.74); c.stroke(); }
  }
  circle(c, 0, 10, 4.5, PAPER, 2);
};
const bag: Draw = (c) => {
  c.beginPath(); c.arc(0, -7, 7, Math.PI, 0); c.strokeStyle = INK; c.lineWidth = 6; c.stroke();
  c.strokeStyle = PAPER; c.lineWidth = 2.5; c.stroke();
  box(c, -13, -7, 26, 21, 3, PAPER, 2.5);
};
const heart: Draw = (c) => {
  c.beginPath(); c.moveTo(0, 13); c.bezierCurveTo(-24, -3, -11, -18, 0, -6); c.bezierCurveTo(11, -18, 24, -3, 0, 13);
  shape(c, TEAL, 2.5);
};
const umbrella: Draw = (c) => {
  c.beginPath(); c.moveTo(0, -2); c.lineTo(0, 11); c.arc(-4, 11, 4, 0, Math.PI); c.lineWidth = 3; c.strokeStyle = PAPER; c.stroke();
  c.beginPath(); c.arc(0, 0, 17, Math.PI, 0);
  c.quadraticCurveTo(11, -5, 6, 0); c.quadraticCurveTo(0, -5, -6, 0); c.quadraticCurveTo(-11, -5, -17, 0);
  c.closePath(); shape(c, WALL, 2.5);
};
const pens: Draw = (c) => {
  box(c, -5, -20, 6, 16, 2, TRUST, 2); box(c, 4, -18, 6, 14, 2, WALL, 2);
  box(c, -16, -9, 32, 24, 3, '#8FAFD4', 2.5);
};
function coil(color: string): Draw {
  return (c) => {
    c.lineCap = 'round';
    for (let pass = 0; pass < 2; pass++) {
      c.strokeStyle = pass === 0 ? INK : color; c.lineWidth = pass === 0 ? 8 : 4;
      for (let i = 0; i < 4; i++) { c.beginPath(); c.ellipse(-12 + i * 8, 0, 5, 27, 0.16, 0, TAU); c.stroke(); }
    }
  };
}
function rings(colors: readonly string[], w: number): Draw {
  return (c) => {
    const step = w + 1.5, x0 = (-step * colors.length) / 2;
    for (let i = 0; i < colors.length; i++) box(c, x0 + i * step, -26, w, 52, 3, colors[i]!, 2);
  };
}
const watch: Draw = (c) => {
  box(c, -8, -26, 16, 52, 3, INK, 2.5); circle(c, 0, 0, 13.5, PAPER);
  c.beginPath(); c.moveTo(0, -7); c.lineTo(0, 0); c.lineTo(6, 2); c.lineWidth = 3; c.stroke();
};
const paperTag: Draw = (c) => {
  box(c, -6, -26, 12, 52, 3, PAPER, 2.5); box(c, -11, -10, 22, 20, 2, '#BFD9DD', 2.5);
  c.beginPath(); c.moveTo(-6, -3); c.lineTo(6, -3); c.moveTo(-6, 4); c.lineTo(3, 4); c.lineWidth = 2; c.stroke();
};
const keys: Draw = (c) => {
  for (let i = 0; i < 3; i++) {
    c.save(); c.translate(0, 27); c.rotate(0.95 + i * 0.55);
    box(c, 10, -3.5, 22, 7, 3, i === 1 ? WALL : STEEL, 2.5); circle(c, 33, 0, 7, i === 1 ? WALL : STEEL, 2.5);
    c.restore();
  }
  c.beginPath(); c.arc(0, 25, 12, 0, TAU); c.strokeStyle = INK; c.lineWidth = 8; c.stroke(); c.strokeStyle = WALL; c.lineWidth = 4; c.stroke();
};

function art(
  fill: string, cuff: string, cuffLen: number, patch: Draw | null, wrist: Draw | null = null,
  pattern: Pattern = 'NONE', mark: string = INK, button = false,
): SleeveArt {
  return { fill, cuff, cuffLen, patch, wrist, pattern, mark, button };
}
const SLEEVES: Readonly<Record<SleeveId, SleeveArt>> = {
  COURIER: art('#C9772E', TEAK, 14, tortoise),
  BANK: art('#24365E', PAPER, 20, flower, null, 'NONE', INK, true),
  POWER: art('#5B6470', '#454C56', 12, bolt, null, 'REFLEX', VOLT),
  UNIFORM: art('#A88B5A', '#8A6F42', 20, null, null, 'BANDS', INK, true),
  TELECOM: art(LEAF, STEEL, 14, bars, coil(STEEL)),
  INTERNET: art('#5E86A8', '#86AAC8', 24, waves, coil(VOLT)),
  SHOP: art('#8E4A63', PAPER, 16, bag, coil(STEEL)),
  HOSPITAL: art(PAPER, TEAL, 12, heart, paperTag, 'PIPING', TEAL),
  INSURANCE: art('#3A3F47', PAPER, 18, umbrella, null, 'NONE', INK, true),
  HR: art('#A9C4E6', PAPER, 18, pens, watch),
  MAA: art(PLUM, WALL, 14, flower, rings([WALL, LEAF, WALL, LEAF, WALL], 5.5), 'BANDS', WALL),
  FRIEND: art(TEAL, '#2C5B67', 26, null, rings([VOLT, '#C9772E', PAPER], 6)),
  LANDLORD: art('#F0E6D0', '#C9B58C', 11, null, keys, 'PIPING', '#C9B58C'),
};

/** mirror: also along the arm, so that a patch with a left and a right side reads correctly. */
function inLocal(ctx: Ctx, d: number, side: number, k: number, f: Draw, mirror = false): void {
  seek(d);
  ctx.save();
  ctx.translate(at.x, at.y); ctx.rotate(at.a); ctx.scale(mirror ? k * side : k, k * side);
  f(ctx);
  ctx.restore();
}

function drawPattern(ctx: Ctx, s: SleeveArt, from: number, end: number, k: number, side: number): void {
  ctx.fillStyle = s.mark;
  if (s.pattern === 'BANDS') {
    for (let i = 0; i < 2; i++) { traceRibbon(ctx, from + (9 + i * 11) * k, from + (14 + i * 11) * k, k, true, -3); ctx.fill(); }
  } else if (s.pattern === 'REFLEX') {
    for (let i = 0; i < 2; i++) { traceRibbon(ctx, from + (5 + i * 19) * k, from + (17 + i * 19) * k, k, true, 0); shape(ctx, s.mark, 3); }
  } else if (s.pattern === 'PIPING') {
    ctx.beginPath();
    const n = Math.max(2, Math.ceil((end - from) / 12)), off = -20 * k * side;
    for (let j = 0; j <= n; j++) {
      seek(from + ((end - from) * j) / n);
      ctx.lineTo(at.x - Math.sin(at.a) * off, at.y + Math.cos(at.a) * off);
    }
    ctx.strokeStyle = s.mark; ctx.lineWidth = 5; ctx.lineCap = 'butt'; ctx.stroke();
  }
}

const patchAt = (s: SleeveArt): number =>
  BARE + s.cuffLen + (s.pattern === 'BANDS' ? 52 : s.pattern === 'REFLEX' ? 64 : 34);

function drawCostume(ctx: Ctx, s: SleeveArt, k: number, side: number): void {
  const cuff = BARE * k, end = armLength() + 30, body = cuff + s.cuffLen * k;
  if (s.wrist) inLocal(ctx, 23 * k, side, k, s.wrist);
  traceRibbon(ctx, cuff, Math.max(body, end), k, true, 0); outline(ctx); ctx.fillStyle = s.fill; ctx.fill();
  if (end > body) drawPattern(ctx, s, body, end, k, side);
  if (s.patch) inLocal(ctx, patchAt(s) * k, side, k, s.patch, s.patch !== tortoise);
  traceRibbon(ctx, cuff - 2, body, k, true, 6); shape(ctx, s.cuff, 3.5);
  if (s === SLEEVES.FRIEND) {
    for (let i = 1; i < 4; i++) inLocal(ctx, cuff + i * 6.5 * k, side, k, rib);
  }
  if (s.button) inLocal(ctx, cuff + s.cuffLen * k * 0.5, side, k, brassButton);
}
const rib: Draw = (c) => { c.beginPath(); c.moveTo(0, -30); c.lineTo(0, 30); c.strokeStyle = INK; c.lineWidth = 2; c.stroke(); };
const brassButton: Draw = (c) => circle(c, 0, 17, 5, WALL, 2.5);

/** Red and white. Only for exposed scammers. */
function drawStripes(ctx: Ctx, from: number, to: number, k: number, extra: number): void {
  traceRibbon(ctx, from, to, k, true, extra); outline(ctx); ctx.fillStyle = PAPER; ctx.fill();
  ctx.fillStyle = ALARM;
  for (let d = from; d < to; d += 32 * k) { traceRibbon(ctx, d, Math.min(to, d + 16 * k), k, true, extra); ctx.fill(); }
}

// ---------- Hand ----------
function capsule(ctx: Ctx, x: number, y: number, deg: number, len: number, w: number): void {
  const a = rad(deg), h = w / 2;
  ctx.moveTo(x + Math.cos(a + Math.PI / 2) * h, y + Math.sin(a + Math.PI / 2) * h);
  ctx.arc(x, y, h, a + Math.PI / 2, a - Math.PI / 2);
  ctx.arc(x + Math.cos(a) * len, y + Math.sin(a) * len, h, a - Math.PI / 2, a + Math.PI / 2);
  ctx.closePath();
}
/** All parts turn the same way round, so one path fills as one silhouette. */
function traceHand(ctx: Ctx): void {
  const pw = pose[10]!, ph = pose[11]!;
  ctx.beginPath();
  ctx.roundRect(-pw / 2, -ph / 2, pw, ph, 22);
  capsule(ctx, -10, -ph * 0.32, pose[8]!, pose[9]! + 6, 21);
  for (let i = 0; i < 4; i++) capsule(ctx, pw / 2 - 9, (FINGER_Y[i]! * ph) / 66, pose[i]!, pose[i + 4]!, 17.5);
}
function handDetails(ctx: Ctx, crease: string): void {
  const pw = pose[10]!, ph = pose[11]!;
  const fist = pose[5]! < 30;
  ctx.lineCap = 'round'; ctx.strokeStyle = INK; ctx.lineWidth = 2.8;
  ctx.beginPath();
  for (let i = 0; i < 3; i++) {
    const y = ((FINGER_Y[i]! + FINGER_Y[i + 1]!) / 2) * (ph / 66);
    const a = rad((pose[i]! + pose[i + 1]!) / 2);
    const x = pw / 2 - 6, len = fist ? 21 : 10;
    ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
  }
  ctx.stroke();
  ctx.strokeStyle = crease; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(-8, -ph * 0.36, 20, rad(15), rad(105)); ctx.stroke();
  if (!fist) { ctx.beginPath(); ctx.arc(2, ph * 0.52, 24, rad(-118), rad(-50)); ctx.stroke(); }
}
function toHand(ctx: Ctx): void {
  const a = arm;
  ctx.translate(a.wx, a.wy); ctx.rotate(a.angle); ctx.scale(a.k * a.hx, a.k * a.side * a.hy); ctx.translate(WRIST, 0);
}

// ---------- Held things ----------
/** Small version for the fist. Center at 0,0; the part at x > 0 is what the fingers leave free. */
function drawThing(ctx: Ctx, thing: StolenThing): void {
  const kind = thing.kind === 'ITEM' ? thing.item : thing.kind;
  if (kind === 'CARD') {
    ctx.beginPath(); ctx.roundRect(-48, -32, 96, 64, 8); outline(ctx); ctx.fillStyle = WALL; ctx.fill();
    ctx.fillStyle = INK; ctx.fillRect(-48, -21, 96, 12); box(ctx, 14, 2, 21, 16, 3, STEEL, 2.5);
  } else if (kind === 'PASSBOOK') {
    ctx.beginPath(); ctx.roundRect(-50, -37, 100, 74, 6); outline(ctx); ctx.fillStyle = TRUST; ctx.fill();
    ctx.fillStyle = PAPER; ctx.fillRect(-46, 27, 92, 6); box(ctx, 2, -21, 36, 26, 3, PAPER, 2.5);
  } else if (kind === 'IDCARD') {
    ctx.beginPath(); ctx.roundRect(-46, -33, 92, 66, 7); outline(ctx); ctx.fillStyle = PAPER; ctx.fill();
    ctx.fillStyle = TEAK; ctx.fillRect(-44, -31, 88, 12);
    circle(ctx, 27, -5, 7, STEEL, 2); ctx.beginPath(); ctx.arc(27, 18, 13, Math.PI, 0); ctx.closePath(); shape(ctx, STEEL, 2);
  } else if (kind === 'CONTACTS') {
    ctx.beginPath(); ctx.roundRect(-44, -39, 88, 78, 7); outline(ctx); ctx.fillStyle = PLUM; ctx.fill();
    for (let i = 0; i < 3; i++) box(ctx, 38, -30 + i * 21, 13, 17, 3, i === 0 ? WALL : i === 1 ? LEAF : TRUST, 2);
    circle(ctx, 18, -8, 8, PAPER, 2); ctx.beginPath(); ctx.arc(18, 17, 14, Math.PI, 0); ctx.closePath(); shape(ctx, PAPER, 2);
  } else if (kind === 'SLIP') {
    ctx.beginPath(); ctx.moveTo(-44, -27); ctx.lineTo(42, -27);
    for (let i = 0; i < 6; i++) { ctx.lineTo(50, -27 + (i + 0.5) * 9); ctx.lineTo(42, -27 + (i + 1) * 9); }
    ctx.lineTo(-44, 27); ctx.closePath(); outline(ctx); ctx.fillStyle = PAPER; ctx.fill();
    for (let i = 0; i < 3; i++) box(ctx, -8 + i * 15, -14, 12, 19, 2, WALL, 2);
    ctx.fillStyle = INK; ctx.fillRect(-8, 13, 38, 3.5);
  } else {
    for (let i = 0; i < 5; i++) {
      const x = i < 3 ? 14 : 33, y = i < 3 ? -27 + i * 27 : -13 + (i - 3) * 27;
      ctx.beginPath(); ctx.arc(x, y, 16, 0, TAU); outline(ctx); ctx.fillStyle = WALL; ctx.fill();
      ctx.beginPath(); ctx.arc(x, y, 9.5, 0, TAU); ctx.strokeStyle = TEAK; ctx.lineWidth = 2.5; ctx.stroke();
    }
  }
}

function drawSkin(ctx: Ctx, skin: string, crease: string, holding: StolenThing | null): void {
  const k = arm.k, end = armLength() + 30;
  if (holding) {
    ctx.save(); toHand(ctx); ctx.translate(62, 0); ctx.rotate(-0.08);
    drawThing(ctx, holding);
    ctx.restore();
  }
  // Forearm and Hand are stroked first and filled later, so they join into one shape
  traceRibbon(ctx, -8 * k, end, k, false, 0); outline(ctx);
  ctx.save(); toHand(ctx); traceHand(ctx); outline(ctx); ctx.restore();
  traceRibbon(ctx, -8 * k, end, k, false, 0); ctx.fillStyle = skin; ctx.fill();
  // Shadow of the cuff
  traceRibbon(ctx, (BARE - 9) * k, BARE * k, k, false, -6); ctx.fillStyle = crease; ctx.fill();
  ctx.save(); toHand(ctx); traceHand(ctx); ctx.fillStyle = skin; ctx.fill(); handDetails(ctx, crease); ctx.restore();
}

// ---------- Sorry-note ----------
const NOTE_W = 176, NOTE_H = 78;
const note = { text: '', size: 0, lines: [] as string[] };
/** Largest size that fits. Done once per text. */
function layoutNote(ctx: Ctx, text: string): void {
  if (note.text === text && note.size > 0) return;
  note.text = text;
  for (note.size = 34; note.size > 14; note.size--) {
    ctx.font = `400 ${note.size}px ${FONT_HAND}`;
    note.lines = [];
    let line = '', wide = false;
    for (const word of text.split(' ')) {
      const next = line ? `${line} ${word}` : word;
      if (line && ctx.measureText(next).width > NOTE_W - 24) { note.lines.push(line); line = word; } else line = next;
      if (ctx.measureText(line).width > NOTE_W - 24) wide = true;
    }
    note.lines.push(line);
    if (!wide && note.lines.length * note.size * 1.12 <= NOTE_H - 14) return;
  }
}
function drawNote(ctx: Ctx, x: number, y: number, turn: number, k: number): void {
  ctx.save();
  layoutNote(ctx, LINES.legitNote);
  ctx.translate(x, y); ctx.rotate(turn); ctx.scale(k, k);
  ctx.beginPath(); ctx.roundRect(-NOTE_W / 2, -NOTE_H / 2, NOTE_W, NOTE_H, 5); outline(ctx);
  ctx.fillStyle = PAPER; ctx.fill();
  ctx.fillStyle = INK; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = `400 ${note.size}px ${FONT_HAND}`;
  for (let i = 0; i < note.lines.length; i++) {
    ctx.fillText(note.lines[i]!, 0, (i - (note.lines.length - 1) / 2) * note.size * 1.12 + 2);
  }
  ctx.restore();
}

// ---------- Costume falling off ----------
interface Anchor { x: number; y: number; a: number }
/** Where the costume came off. The arm moves away while the pieces keep falling. */
const anchors = new Map<number, Anchor>();

function piece(
  ctx: Ctx, o: Anchor, t: number, side: number,
  along: number, vx: number, up: number, spin: number, f: Draw,
): void {
  const y = o.y + Math.sin(o.a) * along - up * t + 900 * t * t;
  if (y > VIEW_H + 90) return;
  ctx.save();
  ctx.translate(o.x + Math.cos(o.a) * along + vx * t, y); ctx.rotate(o.a + spin * t); ctx.scale(SCALE, SCALE * side);
  f(ctx);
  ctx.restore();
}
function drawFalling(ctx: Ctx, s: SleeveArt, o: Anchor, t: number, side: number): void {
  if (t <= 0) return;
  // The empty Sleeve: a soft tube that flutters
  piece(ctx, o, t, side, 0, -60, 130, 1.8, (c) => {
    const w = Math.sin(t * 13) * 7;
    c.beginPath(); c.moveTo(-58, -36); c.quadraticCurveTo(-10, -44 + w, 48, -31);
    c.lineTo(48, 31); c.quadraticCurveTo(-10, 30 + w, -58, 38); c.quadraticCurveTo(-48, 0, -58, -36); c.closePath();
    outline(c); c.fillStyle = s.fill; c.fill();
    if (s.pattern === 'REFLEX' || s.pattern === 'BANDS') { c.fillStyle = s.mark; c.fillRect(20, -30, 7, 60); c.fillRect(33, -29, 7, 58); }
    if (s.patch) { c.translate(-14, 0); if (s.patch !== tortoise) c.scale(side, 1); s.patch(c); }
  });
  piece(ctx, o, t, side, 52, 130, 280, -4, (c) => {
    c.beginPath(); c.roundRect(-s.cuffLen / 2 - 2, -36, s.cuffLen + 4, 72, 6); outline(c); c.fillStyle = s.cuff; c.fill();
    if (s.button) brassButton(c);
  });
  if (s.wrist) piece(ctx, o, t, side, 84, -150, 340, 5, s.wrist);
}

function star(ctx: Ctx, x: number, y: number, r: number, turn: number, fill: string): void {
  if (r < 1) return;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU + turn, q = i % 2 === 0 ? r : r * 0.46;
    ctx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
  }
  ctx.closePath(); ctx.lineJoin = 'round'; shape(ctx, fill, 3.5);
}

// ---------- One Contact ----------
/** Keeps everything on the outer side of the screen edge. */
function clipOutside(ctx: Ctx, x: number, y: number): void {
  ctx.beginPath();
  if (exitY > 0) ctx.rect(-100, y, VIEW_W + 200, VIEW_H); else ctx.rect(-100, -100, x + 100, VIEW_H + 200);
  ctx.clip();
}

/** Where the note can be read: above the Hand, or below it if the PHONE ID Tag would cover it. */
function noteGoesDown(x: number, y: number): boolean {
  const r = TAG_RECT.PHONE;
  return y < 200 || (x + NOTE_W / 2 > r.x - 14 && y + 10 > r.y - 60 && y - NOTE_H < r.y + r.h + 14);
}

/** Arm along c.trail to c.tip, Sleeve and Hand of one Contact, with what it holds. Exposed look only if c.exposed !== null. */
export function drawHand(ctx: Ctx, c: ViewContact, ui: UiFrame): void {
  const a = arm, calm = ui.reducedMotion, outcome = c.outcome;
  const laptop = c.device === 'LAPTOP', leaving = c.phase === 'LEAVING';
  const curve = HAND_CURVES[c.device][c.want.kind === 'ITEM' ? c.want.item : c.want.kind];
  const root: Vec2 = c.trail[0] ?? curve[0];
  /** VOID and WITHDREW have no ANSWERED phase. */
  const quick = outcome === 'VOID' || outcome === 'WITHDREW';
  /** Seconds since the answer. */
  const t = outcome === null ? 0 : leaving && !quick ? ANSWER_HOLD + c.phaseT : c.phaseT;
  const out = leaving ? clamp01(c.phaseT / LEAVE_TIME) : 0;

  wayReset(laptop ? 0 : -1, laptop ? 1 : 0);
  wayAdd(root.x, root.y);
  for (let i = 1; i < c.trail.length; i++) { const p = c.trail[i]!; wayAdd(p.x, p.y); }
  wayAdd(c.tip.x, c.tip.y);
  a.k = SCALE; a.hx = 1; a.hy = 1;
  // The wish is public, so the side of the thumb is no hint
  a.side = !laptop || curve[3].x < curve[0].x ? -1 : 1;

  let reach = wayLength();
  let sway = calm ? 0 : Math.sin(ui.time * 1.6 + c.id) * 6;
  let jx = 0, jy = 0;

  // Idle life, the same for everyone
  mixPose(OPEN, OPEN, 0);
  if (outcome === null) {
    const warnT = c.phase === 'REACHING' ? Math.max(0, REACH_WARNING_AT - (c.decideTime - c.reachT)) : 0;
    const push = smooth(warnT / 0.8);
    const beat = ui.time * 4.6 + c.id * 1.7 + warnT * warnT * 0.9;
    for (let i = 0; i < 4; i++) {
      const wave = calm ? 0 : Math.sin(beat - i * 0.75);
      pose[i] = pose[i]! * (1 + push * 0.2) + wave * (5 + push * 3);
      pose[i + 4] = pose[i + 4]! * (1 + push * 0.14 + wave * 0.05);
    }
    if (!calm) { pose[8]! += Math.sin(beat * 0.6) * 6; reach += push * Math.max(0, Math.sin(beat * 0.5)) * 9; }
    a.hx = 1 + push * 0.04;
  }

  // After the answer
  const snap = calm ? 1 : backOut(t / 0.22);
  let held: StolenThing | null = null;
  let turn = 0, toX = a.side, toY = 0, lift = 0, minReach = 0, noteDown = false;
  if (outcome === 'CAUGHT') {
    minReach = 260;
    mixPose(OPEN, SQUASH, snap);
    if (!calm) {
      const jolt = Math.max(0, 1 - t / 0.6);
      a.hx = 1 - 0.25 * hump(t / 0.3); a.hy = 1 + 0.22 * hump(t / 0.3);
      jx = Math.sin(t * 75) * 6 * jolt; jy = Math.cos(t * 62) * 4 * jolt;
      for (let i = 0; i < 4; i++) pose[i]! += Math.sin(t * 42 + i * 2) * 7;
    }
  } else if (outcome === 'GOT_PAST') {
    held = c.holding;
    mixPose(OPEN, GRAB, snap);
    // The fist closes over the thing, then hurries home with little tugs
    reach -= (reach - 60) * 0.5 * smooth((t - 0.25) / (ANSWER_HOLD - 0.25)) * (1 - out);
    if (!calm) { sway += Math.sin(t * 17) * 10 * (1 - out); a.hx = 1 + 0.14 * hump(t / 0.25); a.hy = 1 - 0.1 * hump(t / 0.25); }
  } else if (outcome === 'ERRAND_DONE') {
    minReach = 200; turn = smooth(t / 0.3) * (1 - out * 0.6); toY = -0.12;
    mixPose(OPEN, THUMB, snap);
    // A lent Item is drawn by the desk again when it glides home
    if (c.holding && (c.holding.kind !== 'ITEM' || t < LENT_TIME)) held = c.holding;
    lift = turn * (calm ? 10 : 10 + Math.abs(Math.sin(Math.min(t, 0.9) * 7)) * 9);
  } else if (outcome === 'FALSE_ALERT') {
    minReach = 200;
    mixPose(OPEN, PINCH, snap);
    wayAt(Math.max(reach, minReach));
    // The arm to the PHONE's own Slip starts high enough to hold the note above the ID Tag
    noteDown = root.y > 300 && noteGoesDown(pt.x, pt.y);
    turn = smooth(t / 0.28) * (1 - out * 0.6); toX = a.side * 0.75; toY = noteDown ? 0.65 : -0.65;
    lift = noteDown ? 0 : turn * 22;
  } else if (outcome !== null) {
    const sag = calm ? 1 : smooth(t / (quick ? 0.15 : 0.5));
    mixPose(OPEN, LIMP, sag);
    turn = sag * 0.45 * (1 - out); toX = 0; toY = 1; lift = -12 * turn;
    if (!calm) sway += 10 * sag;
  }
  if (minReach > reach) reach += (minReach - wayLength()) * smooth(t / 0.22) * (1 - out);

  layArm(reach, sway);
  if (turn > 0 || jx !== 0 || jy !== 0) {
    // The more the wrist has to turn sideways, the more room the elbow gets
    const side = toX * turn * 62 * (1 - Math.max(0, Math.cos(a.angle) * Math.sign(toX)));
    bendHand(turn, toX, toY, jx + side, jy - lift);
  }

  const costume = SLEEVES[c.sleeve];
  const [skin, crease] = SKINS[(c.id * 5) % SKINS.length] ?? SKINS[0]!;
  const caught = outcome === 'CAUGHT' && c.exposed === 'SCAM';
  const k = a.k;

  ctx.save();
  // The slot in the screen edge
  const slot = Math.min(1, wayLength() / 30) * 50;
  if (slot > 6) {
    ctx.beginPath();
    if (laptop) ctx.roundRect(root.x - slot, root.y - 6, slot * 2, 12, 6); else ctx.roundRect(root.x - 6, root.y - slot, 12, slot * 2, 6);
    ctx.fillStyle = INK; ctx.fill();
  }

  if (outcome === 'FALSE_ALERT' && t > 0.05) {
    const rise = calm ? 1 : backOut((t - 0.05) / 0.3);
    const tipX = a.wx + Math.cos(a.angle) * 88 * k, tipY = a.wy + Math.sin(a.angle) * 88 * k;
    let nx = Math.min(VIEW_W - 100, Math.max(104, tipX));
    // Beside, not under, the arm that hangs down from the top of the PHONE
    if (!laptop && root.y < 300) nx = Math.min(nx, root.x - 178);
    const ny = Math.min(VIEW_H - 46, tipY + (noteDown ? 1 : -1) * (NOTE_H / 2 + 12));
    const r = TAG_RECT.PHONE;
    // Still level with the PHONE ID Tag: show the note beside it
    if (noteDown && nx > r.x && ny - NOTE_H / 2 < r.y + r.h && ny + NOTE_H / 2 > r.y) nx = Math.max(nx, r.x + r.w + NOTE_W / 2 + 12);
    drawNote(ctx, nx, ny, (1 - rise) * 1.1 * a.side + (calm ? -0.04 : Math.sin(t * 7) * 0.045 - 0.03), (0.3 + 0.7 * rise) * (1 - out * 0.8));
  }

  ctx.save();
  clipOutside(ctx, root.x, root.y);
  drawSkin(ctx, skin, crease, held);
  if (caught && t >= 0.12) {
    drawStripes(ctx, BARE * k, armLength() + 30, k, -4);
    if (calm && t < 0.27) { ctx.globalAlpha = 1 - (t - 0.12) / 0.15; drawCostume(ctx, costume, k, a.side); ctx.globalAlpha = 1; }
  } else {
    if (outcome === 'GOT_PAST' && c.exposed === 'SCAM' && t > 0.15) {
      // The costume slips: a little stripe shows under the cuff
      const slip = calm ? 1 : smooth((t - 0.15) / 0.2);
      drawStripes(ctx, (BARE - 22 * slip) * k, (BARE + 10) * k, k, -8);
    }
    drawCostume(ctx, costume, k, a.side);
  }
  ctx.restore();

  if (caught && !calm) {
    let o = anchors.get(c.id);
    if (!o) { o = { x: 0, y: 0, a: 0 }; anchors.set(c.id, o); o.x = NaN; }
    if (t < 0.24 || Number.isNaN(o.x)) { seek((BARE + 58) * k); o.x = at.x; o.y = at.y; o.a = at.a; }
    drawFalling(ctx, costume, o, t - 0.12, a.side);
    const pop = t / 0.55;
    if (pop < 1) {
      const hx = a.wx + Math.cos(a.angle) * 40 * k, hy = a.wy + Math.sin(a.angle) * 40 * k;
      star(ctx, hx - 62 - pop * 24, hy - 44 - pop * 28, 20 * hump(pop), pop * 2, WALL);
      star(ctx, hx + 60 + pop * 26, hy - 34 - pop * 30, 16 * hump(pop), -pop * 2, PAPER);
    }
  } else if (outcome === 'ERRAND_DONE' && !leaving) {
    // Three happy ticks above the thumb
    const p = calm ? 1 : clamp01((t - 0.22) / 0.25);
    if (p > 0) {
      const x = a.wx + Math.cos(a.angle) * 16 * k, y = a.wy - 92 * k;
      ctx.lineCap = 'round';
      for (let pass = 0; pass < 2; pass++) {
        ctx.strokeStyle = pass === 0 ? INK : VOLT; ctx.lineWidth = pass === 0 ? 10 : 5;
        ctx.beginPath();
        for (let i = -1; i <= 1; i++) {
          const q = i * 0.75 - Math.PI / 2;
          ctx.moveTo(x + Math.cos(q) * 12, y + Math.sin(q) * 12);
          ctx.lineTo(x + Math.cos(q) * (13 + 14 * p), y + Math.sin(q) * (13 + 14 * p));
        }
        ctx.stroke();
      }
    }
  }
  ctx.restore();
}

export function drawHands(ctx: Ctx, view: ViewState, ui: UiFrame): void {
  for (const c of view.contacts) drawHand(ctx, c, ui);
}

// ---------- Inside Job ----------
const HOLE = [-1.02, 0.1, -0.8, -0.35, -0.62, -0.2, -0.4, -0.95, -0.15, -0.5, 0.1, -1.05, 0.32, -0.5, 0.58, -0.9, 0.72, -0.25, 1.05, -0.15,
  0.84, 0.3, 0.6, 0.45, 0.42, 1, 0.12, 0.6, -0.14, 1.05, -0.4, 0.55, -0.66, 0.85, -0.78, 0.35];

/** The Hand that bursts out of PANEL_DROP. t: seconds since the burst. */
export function drawBurstHand(ctx: Ctx, holding: StolenThing | null, t: number, ui: UiFrame): void {
  if (t < 0) return;
  const a = arm, calm = ui.reducedMotion, k = 1.4;
  const cx = PANEL_DROP.x + PANEL_DROP.w / 2, cy = PANEL_DROP.y + PANEL_DROP.h / 2 - 20;
  const tear = calm ? 1 : backOut(t / 0.14);
  const shoot = calm ? 1 : backOut((t - 0.08) / 0.27);
  const grab = calm ? 1 : smooth((t - 0.3) / 0.12);
  const back = smooth((t - 0.72) / 0.36);

  a.k = k; a.hx = 1; a.hy = 1; a.side = 1;
  wayReset(0, 1);
  // A bow to the right: out of the hole, down over the edge of the panel
  for (let i = 0; i <= 12; i++) { const s = i / 12; wayAdd(cx + 95 * s * s, cy + 330 * s); }
  mixPose(OPEN, GRAB, grab);
  if (!calm && t > 0.3 && t < 0.72) a.hx = 1 + 0.12 * hump((t - 0.3) / 0.2);
  layArm(-20 + (wayLength() + 20) * shoot * (1 - back), calm ? 0 : Math.sin(t * 22) * 8);

  ctx.save();
  // Torn hole: ink inside, bent paper teeth in front
  const open = tear * (1 - 0.5 * smooth((t - 1.05) / 0.12));
  ctx.beginPath();
  for (let i = 0; i < HOLE.length; i += 2) ctx.lineTo(cx + HOLE[i]! * 112 * open, cy + HOLE[i + 1]! * 44 * open);
  ctx.closePath(); outline(ctx); ctx.fillStyle = INK; ctx.fill();

  ctx.save();
  clipOutside(ctx, cx, cy - 6);
  const [skin, crease] = SKINS[0]!;
  drawSkin(ctx, skin, crease, grab > 0.3 ? holding : null);
  drawStripes(ctx, BARE * k, armLength() + 40, k, 0);
  ctx.restore();

  // Teeth on the upper rim fold over the arm
  ctx.lineJoin = 'round';
  for (let i = -2; i <= 2; i++) {
    const x = cx + i * 38 * open, y = cy - 34 * open, len = (i % 2 === 0 ? 36 : 25) * open;
    ctx.beginPath(); ctx.moveTo(x - 21 * open, y); ctx.lineTo(x + (i % 2 === 0 ? 5 : -5), y + len); ctx.lineTo(x + 21 * open, y);
    ctx.closePath(); shape(ctx, PAPER, 3.5);
  }
  if (!calm && t < 0.9) {
    for (let i = 0; i < 7; i++) {
      const v = (i - 3) * 110;
      ctx.save();
      ctx.translate(cx + v * t + (i - 3) * 20, cy - (200 + (i % 3) * 70) * t + 640 * t * t); ctx.rotate(t * (i % 2 ? 9 : -7) + i);
      ctx.beginPath(); ctx.moveTo(-10, -7); ctx.lineTo(10, -4); ctx.lineTo(1, 10); ctx.closePath(); shape(ctx, PAPER, 2.5);
      ctx.restore();
    }
  }
  ctx.restore();
}
