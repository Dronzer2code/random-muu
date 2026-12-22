// file: src/render/panels.ts
// The only panel drawing in the game. The Inside Job uses exactly the same code as the real panels.
import {
  COLORS, FONT_UI, PANEL_BUTTON, PANEL_CLOSE, PANEL_DROP, PANEL_HEADER_H, PANEL_RECT,
} from '../core/config';
import { panelButtonRects } from '../core/score';
import type { Mismatch, Outcome, PanelModel, RecapRow, Rect, TagField, UiFrame } from '../core/types';
import { LINES } from '../data/lines';
import { drawCard, wrapText } from './renderer';

type Ctx = CanvasRenderingContext2D;
type Align = 'left' | 'center' | 'right';

const INK = COLORS.ink;
const PAPER = COLORS.paper;
const TAG = '#E8DCC0';
const LEAF = '#2F7D4F';
const TEAK = COLORS.teak;
const RULE = '#DCCFB2';
const P = PANEL_RECT;
const PAD = 24;
const BODY_Y = P.y + PANEL_HEADER_H;

const clamp01 = (n: number): number => (n < 0 ? 0 : n > 1 ? 1 : n);
const easeOut = (k: number): number => 1 - (1 - k) ** 3;

function rr(ctx: Ctx, x: number, y: number, w: number, h: number, r: number | number[]): void {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}
function setFont(ctx: Ctx, weight: number, size: number): void {
  ctx.font = `${weight} ${size}px ${FONT_UI}`;
}
/** One line, vertically centered on cy. Shrinks to `min`, then gets narrower. Returns its width. */
function line(
  ctx: Ctx, s: string, x: number, cy: number, size: number, weight: number, color: string,
  align: Align = 'left', maxW = Infinity, min = 14,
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

// ---------- body text ----------
interface BodyLayout { size: number; lh: number; paras: string[][]; h: number }
const bodyCache = new Map<string, BodyLayout>();
const BODY_GAP = 10;
function layoutBody(ctx: Ctx, body: readonly string[], w: number, h: number, bold: boolean): BodyLayout {
  const key = `${w}|${h}|${bold ? 1 : 0}|${body.join('\n')}`;
  const hit = bodyCache.get(key);
  if (hit) return hit;
  let out: BodyLayout = { size: 16, lh: 20, paras: [], h: 0 };
  for (let size = 23; size >= 16; size--) {
    const lh = Math.round(size * 1.24);
    let total = 0;
    const paras = body.map((s, i) => {
      setFont(ctx, bold && i === 0 ? 700 : 500, size);
      const ls = wrapText(ctx, s, w);
      total += ls.length * lh + (i > 0 ? BODY_GAP : 0);
      return ls;
    });
    out = { size, lh, paras, h: total };
    if (total <= h) break;
  }
  if (bodyCache.size > 30) bodyCache.clear();
  bodyCache.set(key, out);
  return out;
}

/** Text block centered in `box`; the first paragraph is bold. */
function drawBody(ctx: Ctx, body: readonly string[], box: Rect, align: 'left' | 'center' = 'center'): void {
  const m = layoutBody(ctx, body, box.w, box.h, true);
  const x = align === 'center' ? box.x + box.w / 2 : box.x;
  let y = box.y + Math.max(0, (box.h - m.h) / 2);
  m.paras.forEach((ls, i) => {
    if (i > 0) y += BODY_GAP;
    setFont(ctx, i === 0 ? 700 : 500, m.size);
    ctx.fillStyle = INK;
    ctx.textAlign = align;
    ctx.textBaseline = 'alphabetic';
    for (const l of ls) {
      ctx.fillText(l, x, y + m.lh / 2 + m.size * 0.32);
      y += m.lh;
    }
  });
}

/** Results above the rows: the first two lines big and side by side, the rest small below. */
function drawBodyCompact(ctx: Ctx, body: readonly string[], x: number, y: number, w: number): number {
  if (body.length === 1) {
    line(ctx, body[0] ?? '', x + w / 2, y + 10, 17, 700, INK, 'center', w);
    return y + 23;
  }
  const n = 2;
  const bw = (w - (n - 1) * 10) / n;
  for (let i = 0; i < n; i++) {
    const bx = x + i * (bw + 10);
    rr(ctx, bx, y, bw, 32, 9);
    ctx.fillStyle = TAG;
    ctx.fill();
    line(ctx, body[i] ?? '', bx + bw / 2, y + 16, 21, 700, INK, 'center', bw - 20);
  }
  y += 36;
  for (let i = 2; i < body.length; i++) {
    line(ctx, body[i] ?? '', x + w / 2, y + 10, 16, 500, INK, 'center', w);
    y += 20;
  }
  return y + 2;
}

// ---------- Recap rows ----------
type Mood = 'GOOD' | 'BAD' | 'NONE';
const OUTCOME: Readonly<Record<Outcome, readonly [string, Mood]>> = {
  CAUGHT: ['Caught', 'GOOD'],
  ERRAND_DONE: ['Errand done', 'GOOD'],
  FALSE_ALERT: ['False Alert', 'BAD'],
  GOT_PAST: ['Got Past', 'BAD'],
  RESCUED: ['Rescued', 'GOOD'],
  ERRAND_MISSED: ['Missed', 'BAD'],
  VOID: ['Left', 'NONE'],
  WITHDREW: ['Left', 'NONE'],
  IGNORED: ['Ignored', 'GOOD'],
};
const FIELD: Readonly<Record<TagField, string>> = { from: 'FROM', ref: 'REF', asks: 'ASKS' };

/** Icon and word, right-aligned. Returns the used width. */
function drawOutcome(ctx: Ctx, o: Outcome, right: number, cy: number, size: number): number {
  const [text, mood] = OUTCOME[o];
  const w = line(ctx, text, right, cy, size, 700, INK, 'right');
  const cx = right - w - 14;
  ctx.beginPath();
  ctx.arc(cx, cy, 8.5, 0, Math.PI * 2);
  ctx.fillStyle = mood === 'GOOD' ? LEAF : mood === 'BAD' ? COLORS.wall : TAG;
  ctx.fill();
  ctx.strokeStyle = mood === 'GOOD' ? PAPER : INK;
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  if (mood === 'GOOD') {
    ctx.moveTo(cx - 4, cy + 0.5);
    ctx.lineTo(cx - 1, cy + 3.5);
    ctx.lineTo(cx + 4, cy - 3);
  } else if (mood === 'BAD') {
    ctx.moveTo(cx - 3, cy - 3);
    ctx.lineTo(cx + 3, cy + 3);
    ctx.moveTo(cx + 3, cy - 3);
    ctx.lineTo(cx - 3, cy + 3);
  } else {
    ctx.moveTo(cx - 3.5, cy);
    ctx.lineTo(cx + 3.5, cy);
  }
  ctx.stroke();
  return w + 24;
}

function drawTruthStamp(ctx: Ctx, scam: boolean, x: number, cy: number, h: number): void {
  ctx.save();
  ctx.translate(x + 26, cy);
  ctx.rotate(-0.06);
  rr(ctx, -25, -h / 2, 50, h, 5);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = scam ? COLORS.alarm : LEAF;
  ctx.lineWidth = 3;
  ctx.stroke();
  line(ctx, scam ? 'SCAM' : 'REAL', 0, 0, 15, 800, INK, 'center');
  ctx.restore();
}

/** Width of a text whose digits and mask dots sit in fixed cells, as on the ID Tag. */
const DIGIT_CELL = 0.58;
function valueText(ctx: Ctx, s: string, x: number, size: number, draw: boolean): number {
  let px = x;
  for (const ch of s) {
    const cell = (ch >= '0' && ch <= '9') || ch === '•';
    const w = cell ? size * DIGIT_CELL : ctx.measureText(ch).width;
    if (draw) {
      if (ch === '•') {
        ctx.beginPath();
        ctx.arc(px + w / 2, 0, size * 0.14, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.textAlign = cell ? 'center' : 'left';
        ctx.fillText(ch, cell ? px + w / 2 : px, size * 0.32);
      }
    }
    px += w;
  }
  return px - x;
}

const realOf = (m: Mismatch): string => (m.real === '' ? 'not on your sheet' : m.real);
const ARROW_W = 24;
function mismatchWidth(ctx: Ctx, m: Mismatch, size: number): number {
  setFont(ctx, 700, size);
  const a = ctx.measureText(FIELD[m.field]).width + 7 + valueText(ctx, realOf(m), 0, size, false);
  setFont(ctx, 500, size);
  return a + ARROW_W + valueText(ctx, m.claimed, 0, size, false);
}

/** "REF  TC-4471 (struck through) -> TC-4417", squeezed into maxW. Returns the used width. */
function drawMismatch(ctx: Ctx, m: Mismatch, x: number, cy: number, size: number, maxW: number): number {
  const total = mismatchWidth(ctx, m, size);
  ctx.save();
  ctx.translate(x, cy);
  if (total > maxW) ctx.scale(maxW / total, 1);
  let px = line(ctx, FIELD[m.field], 0, 0, size, 700, TEAK) + 7;
  setFont(ctx, 500, size);
  ctx.fillStyle = INK;
  const cw = valueText(ctx, m.claimed, px, size, true);
  ctx.fillStyle = COLORS.alarm;
  ctx.fillRect(px - 2, -0.5, cw + 4, 2.4);
  px += cw;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.8;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(px + 7, 0.5);
  ctx.lineTo(px + 17, 0.5);
  ctx.moveTo(px + 13, -3.5);
  ctx.lineTo(px + 17, 0.5);
  ctx.lineTo(px + 13, 4.5);
  ctx.stroke();
  setFont(ctx, 700, size);
  ctx.fillStyle = INK;
  valueText(ctx, realOf(m), px + ARROW_W, size, true);
  ctx.restore();
  return Math.min(total, maxW);
}

/** The shortest wrong field first, more only while they fit; "+1" for the rest. */
function drawMismatches(
  ctx: Ctx, all: readonly Mismatch[], x: number, cy: number, size: number, maxW: number,
): void {
  if (all.length === 0) return;
  const list = [...all].sort((a, b) => a.claimed.length + realOf(a).length - b.claimed.length - realOf(b).length);
  let used = 0;
  let shown = 0;
  for (const m of list) {
    const more = list.length - shown > 1 ? 26 : 0;
    if (shown > 0 && used + mismatchWidth(ctx, m, size) + more > maxW) break;
    used += drawMismatch(ctx, m, x + used, cy, size, maxW - used - more) + 16;
    shown++;
  }
  if (shown < list.length) line(ctx, `+${list.length - shown}`, x + used - 8, cy, size, 700, TEAK);
}

const tellOf = (r: RecapRow): string =>
  r.leakUsed ? `Used your stolen ${LINES.itemWords[r.leakUsed]}. ${r.tell}` : r.tell;

function whoOf(r: RecapRow, long: boolean): string {
  if (r.source.kind === 'INSIDE_JOB') return `Fake panel "${r.who}"`;
  return long && r.truth === 'SCAM' ? `Scammer posing as ${r.who}` : r.who;
}

/** Space for name and wrong field in a two-line row, without the outcome. */
const TX = 64;
function needsThree(ctx: Ctx, r: RecapRow, w: number): boolean {
  if (r.mismatches.length === 0) return false;
  setFont(ctx, 700, 16);
  const who = ctx.measureText(whoOf(r, false)).width;
  let best = Infinity;
  for (const m of r.mismatches) best = Math.min(best, mismatchWidth(ctx, m, 15));
  return who + best > w - TX - 150;
}

function drawRows(ctx: Ctx, rows: readonly RecapRow[], box: Rect): void {
  const n = rows.length;
  const right = box.x + box.w;
  const tx = box.x + TX;
  // Every row has two text lines, a row with a long wrong field three, if there is room for that
  const roomy = box.h / n >= 56;
  const three = rows.map((r) => (roomy ? r.mismatches.length > 0 : needsThree(ctx, r, box.w)));
  let units = 0;
  for (const t of three) units += t ? 3 : 2;
  const PADS = 0.45;
  let lh = Math.min(20.5, box.h / (units + PADS * n));
  if (lh < 14.5) {
    three.fill(false);
    lh = Math.min(20.5, box.h / ((2 + PADS) * n));
  }
  const pad = roomy ? Math.min(17, (box.h - lh * units) / n) : lh * PADS;
  const two = lh >= 13;
  const small = roomy ? 16 : 15;
  let total = 0;
  for (const t of three) total += (t ? 3 : 2) * lh + pad;
  let y = box.y + Math.max(0, (box.h - total) / 2);
  rows.forEach((r, i) => {
    if (i > 0) {
      ctx.fillStyle = RULE;
      ctx.fillRect(box.x, y - 0.75, box.w, 1.5);
    }
    const t3 = three[i] ?? false;
    const h = (t3 ? 3 : 2) * lh + pad;
    const cy = y + h / 2;
    const some = r.mismatches.length > 0;
    const l1 = two ? y + pad / 2 + lh / 2 : cy;
    drawTruthStamp(ctx, r.truth === 'SCAM', box.x, cy, Math.min(27, h - 7));
    const ow = drawOutcome(ctx, r.outcome, right, l1, small);
    const space = right - tx - ow - 12;
    if (t3 || !some) {
      line(ctx, whoOf(r, t3 || roomy), tx, l1, roomy ? 18 : 16, 700, INK, 'left', space);
      if (t3) drawMismatches(ctx, r.mismatches, tx, l1 + lh, small, right - tx);
    } else {
      const ww = line(ctx, whoOf(r, false), tx, l1, 16, 700, INK, 'left', space * 0.45);
      drawMismatches(ctx, r.mismatches, tx + ww + 12, l1, 15, space - ww - 12);
    }
    // Very low rows leave the tell out
    if (two) line(ctx, tellOf(r), tx, l1 + lh * (t3 ? 2 : 1), small, 500, INK, 'left', right - tx);
    y += h;
  });
}

// ---------- the panel ----------
function drawFace(ctx: Ctx, p: PanelModel): void {
  drawCard(ctx, P, PAPER);

  // Header, identical on every panel
  rr(ctx, P.x + 1.5, P.y + 1.5, P.w - 3, PANEL_HEADER_H - 1.5, [7, 7, 0, 0]);
  ctx.fillStyle = COLORS.trust;
  ctx.fill();
  ctx.fillStyle = INK;
  ctx.fillRect(P.x + 1, BODY_Y - 1.5, P.w - 2, 3);
  const cx = P.x + P.w / 2;
  const xx = PANEL_CLOSE.x + PANEL_CLOSE.w / 2;
  const xy = PANEL_CLOSE.y + PANEL_CLOSE.h / 2;
  const titleW = 2 * (xx - 24 - cx);
  if (p.subtitle === '') {
    line(ctx, p.title, cx, P.y + PANEL_HEADER_H / 2, 40, 800, PAPER, 'center', titleW, 22);
  } else {
    line(ctx, p.title, cx, P.y + 32, 38, 800, PAPER, 'center', titleW, 22);
    line(ctx, p.subtitle, cx, P.y + 64, 20, 700, PAPER, 'center', P.w - 2 * PAD);
  }
  ctx.beginPath();
  ctx.arc(xx, xy, 15, 0, Math.PI * 2);
  ctx.fillStyle = PAPER;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(xx - 5, xy - 5);
  ctx.lineTo(xx + 5, xy + 5);
  ctx.moveTo(xx + 5, xy - 5);
  ctx.lineTo(xx - 5, xy + 5);
  ctx.stroke();

  // Body
  const x = P.x + PAD;
  const w = P.w - 2 * PAD;
  let y = BODY_Y + 7;
  const end = p.buttons.length > 0 ? PANEL_BUTTON.bottomY - 5 : P.y + P.h - 12;
  if (p.rows.length > 0) {
    if (p.body.length > 0) y = drawBodyCompact(ctx, p.body, x, y + 2, w);
    drawRows(ctx, p.rows, { x, y, w, h: end - y });
  } else {
    const bodyEnd = p.dropHint === null ? end : PANEL_DROP.y - 8;
    drawBody(ctx, p.body, { x: x + 10, y: y + 3, w: w - 20, h: bodyEnd - y - 6 });
  }
  if (p.dropHint !== null) drawDrop(ctx, p.dropHint);
  if (p.buttons.length > 0) {
    const rects = panelButtonRects(p.buttons);
    p.buttons.forEach((b, i) => {
      const q = rects[i];
      if (!q) return;
      rr(ctx, q.x, q.y, q.w, q.h, 11);
      ctx.fillStyle = INK;
      ctx.fill();
      rr(ctx, q.x + 3, q.y + 3, q.w - 6, q.h - 9, 8);
      ctx.fillStyle = i === 0 ? COLORS.trust : PAPER;
      ctx.fill();
      line(ctx, b.label, q.x + q.w / 2, q.y + q.h / 2 - 1.5, 21, 700, i === 0 ? PAPER : INK, 'center', q.w - 20);
    });
  }
}

/** Dashed place with an arrow into it; the text stands beside it. */
function drawDrop(ctx: Ctx, hint: string): void {
  const D = PANEL_DROP;
  rr(ctx, D.x, D.y, D.w, D.h, 12);
  ctx.fillStyle = TAG;
  ctx.fill();
  ctx.save();
  ctx.setLineDash([12, 9]);
  ctx.lineCap = 'round';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.5;
  ctx.stroke();
  ctx.restore();
  // Tray and arrow
  const cx = D.x + D.w / 2;
  const cy = D.y + D.h / 2;
  ctx.strokeStyle = COLORS.trust;
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(cx, cy - 30);
  ctx.lineTo(cx, cy + 8);
  ctx.moveTo(cx - 14, cy - 5);
  ctx.lineTo(cx, cy + 9);
  ctx.lineTo(cx + 14, cy - 5);
  ctx.moveTo(cx - 32, cy + 10);
  ctx.lineTo(cx - 32, cy + 28);
  ctx.lineTo(cx + 32, cy + 28);
  ctx.lineTo(cx + 32, cy + 10);
  ctx.stroke();
  const hx = D.x + D.w + 26;
  drawBody(ctx, [hint], { x: hx, y: D.y, w: P.x + P.w - PAD - hx, h: D.h }, 'left');
}

// ---------- reveal ----------
function stripes(ctx: Ctx, r: Rect): void {
  ctx.fillStyle = PAPER;
  ctx.fillRect(r.x, r.y, r.w, r.h);
  ctx.fillStyle = COLORS.alarm;
  ctx.beginPath();
  for (let x = r.x - r.h; x < r.x + r.w; x += 72) {
    ctx.moveTo(x, r.y + r.h);
    ctx.lineTo(x + r.h, r.y);
    ctx.lineTo(x + r.h + 36, r.y);
    ctx.lineTo(x + 36, r.y + r.h);
    ctx.closePath();
  }
  ctx.fill();
}

const TEETH = 13;
const toothX = (i: number): number => P.x + P.w / 2 + (i % 2 === 0 ? -15 : 15) + ((i * 7) % 5) * 3 - 6;
/** The zigzag tear from top to bottom, continuing the current path. */
function tearLine(ctx: Ctx): void {
  for (let i = 0; i <= TEETH; i++) ctx.lineTo(toothX(i), P.y - 10 + ((P.h + 20) * i) / TEETH);
}

function drawTorn(ctx: Ctx, p: PanelModel, ui: UiFrame): void {
  const k = ui.reducedMotion ? 0.8 : easeOut(clamp01(p.t / 0.4));
  const fall = ui.reducedMotion ? 0 : clamp01((p.t - 0.5) / 0.6) ** 2;

  // What was behind the friendly panel all the time
  ctx.save();
  drawCard(ctx, P, PAPER);
  ctx.save();
  rr(ctx, P.x + 2, P.y + 2, P.w - 4, P.h - 4, 7);
  ctx.clip();
  stripes(ctx, P);
  ctx.restore();
  rr(ctx, P.x + 1, P.y + 1, P.w - 2, P.h - 2, 8);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.translate(P.x + P.w / 2, P.y + P.h / 2 - 20);
  ctx.rotate(-0.06);
  rr(ctx, -112, -38, 224, 76, 14);
  ctx.fillStyle = PAPER;
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.stroke();
  line(ctx, 'FAKE PANEL!', 0, 0, 33, 800, INK, 'center', 200);
  ctx.restore();

  for (let side = 0; side < 2; side++) {
    const dir = side === 0 ? -1 : 1;
    const ex = side === 0 ? P.x - 14 : P.x + P.w + 14;
    const px = P.x + P.w / 2 + (dir * P.w) / 2;
    const py = P.y + P.h;
    ctx.save();
    ctx.translate(dir * (105 * k + 90 * fall) + px, 700 * fall + py);
    ctx.rotate(dir * (0.13 * k + 0.4 * fall));
    ctx.translate(-px, -py);
    ctx.beginPath();
    ctx.moveTo(ex, P.y - 10);
    tearLine(ctx);
    ctx.lineTo(ex, P.y + P.h + 10);
    ctx.closePath();
    ctx.clip();
    drawFace(ctx, p);
    // Torn paper edge
    ctx.lineJoin = 'round';
    ctx.beginPath();
    tearLine(ctx);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 17;
    ctx.stroke();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 11;
    ctx.stroke();
    ctx.restore();
  }
}

function star(ctx: Ctx, cx: number, cy: number, rx: number, ry: number): void {
  const n = 24;
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const q = i % 2 === 0 ? 1 - ((i * 5) % 3) * 0.04 : 0.76 + ((i * 5) % 4) * 0.03;
    ctx.lineTo(cx + Math.cos(a) * rx * q, cy + Math.sin(a) * ry * q);
  }
  ctx.closePath();
}

/** A zigzag hole around PANEL_DROP. The Hand itself is drawn by hands.ts. */
function drawBurst(ctx: Ctx, p: PanelModel, ui: UiFrame): void {
  const cx = PANEL_DROP.x + PANEL_DROP.w / 2;
  const cy = PANEL_DROP.y + PANEL_DROP.h / 2;
  const t = p.t;
  const k = ui.reducedMotion ? 1 : easeOut(clamp01((t - 0.08) / 0.14));
  const shake = ui.reducedMotion ? 0 : Math.sin(t * 42) * 6 * (1 - clamp01(t / 0.4));
  // After the grab the whole panel drops off the screen
  const fall = ui.reducedMotion ? 0 : clamp01((t - 0.8) / 0.4) ** 2;
  ctx.save();
  ctx.translate(shake, fall * 700);
  drawFace(ctx, p);
  if (k > 0) {
    ctx.save();
    rr(ctx, P.x, P.y, P.w, P.h, 8);
    ctx.clip();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    // Cracks
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.3;
      const c = Math.cos(a);
      const s = Math.sin(a);
      ctx.moveTo(cx + c * 110 * k, cy + s * 76 * k);
      ctx.lineTo(cx + c * 150 * k - s * 8, cy + s * 108 * k + c * 8);
      ctx.lineTo(cx + c * 184 * k, cy + s * 134 * k);
    }
    ctx.stroke();
    // Bent paper rim, stripes behind it, dark hole
    star(ctx, cx, cy, 130 * k, 92 * k);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.stroke();
    star(ctx, cx, cy, 112 * k, 77 * k);
    ctx.save();
    ctx.clip();
    stripes(ctx, { x: cx - 120, y: cy - 90, w: 240, h: 180 });
    ctx.restore();
    star(ctx, cx, cy, 112 * k, 77 * k);
    ctx.lineWidth = 3;
    ctx.stroke();
    star(ctx, cx, cy, 86 * k, 56 * k);
    ctx.fillStyle = INK;
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

/** The only panel drawing in the game: DAY_INTRO, real Recap, CLEANED_OUT and Inside Job. */
export function drawPanel(ctx: CanvasRenderingContext2D, p: PanelModel, ui: UiFrame): void {
  ctx.save();
  if (p.reveal === 'BUSTED') drawTorn(ctx, p, ui);
  else if (p.reveal === 'BURST') drawBurst(ctx, p, ui);
  else {
    if (!ui.reducedMotion && p.t < 0.35) {
      // Drops in from above with one small overshoot, the same for every panel
      const k = clamp01(p.t / 0.35) - 1;
      ctx.translate(0, (2.4 * k ** 3 + 1.4 * k ** 2) * 560);
    }
    drawFace(ctx, p);
  }
  ctx.restore();
}
