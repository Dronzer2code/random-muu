// file: src/render/renderer.ts
import { COLORS, FONT_HAND, FONT_UI, VIEW_H, VIEW_W } from '../core/config';
import { hitTest } from '../core/sim';
import type {
  Device, GameEvent, LegitType, Outcome, Rect, ScamType, ToastId, UiFrame, Vec2, Viewport, ViewState,
} from '../core/types';
import { ARREST_LINES, LEGIT_REACTIONS, LINES, SCAM_REACTIONS } from '../data/lines';
import {
  drawAlertButton, drawAmbient, drawBackground, drawCheckSheet, drawDeskThings, drawDragged, drawTopStrip,
} from './desk';
import { drawDevices, drawIdTags, drawMessages, drawZoom } from './devices';
import { drawBurstHand, drawHands } from './hands';
import { drawPanel } from './panels';

type Ctx = CanvasRenderingContext2D;

export interface Renderer {
  /** Call on window resize and orientation change. */
  resize(): void;
  /** Current mapping, for input.ts. */
  viewport(): Viewport;
  /** Starts toasts, shakes and short effects. Call before draw() of the same frame. */
  handle(events: readonly GameEvent[], view: ViewState): void;
  draw(view: ViewState, ui: UiFrame): void;
}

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

// ========== Text helpers ==========
interface Wrapped { width: number; lines: string[]; widest: number; wordFits: boolean }
interface Fitted {
  w: number; h: number; size: number; min: number; weight: number; hand: boolean; lh: number;
  px: number; lines: string[];
}

/** font -> text -> one entry per width */
const wrapCache = new Map<string, Map<string, Wrapped[]>>();
const fitCache = new Map<string, Fitted[]>();
let cachedTexts = 0;
const CACHE_LIMIT = 1500;

function clearTextCaches(): void {
  wrapCache.clear();
  fitCache.clear();
  cachedTexts = 0;
}

function wrap(ctx: Ctx, text: string, maxWidth: number): Wrapped {
  const font = ctx.font;
  let byText = wrapCache.get(font);
  if (!byText) { byText = new Map(); wrapCache.set(font, byText); }
  let list = byText.get(text);
  if (!list) { list = []; byText.set(text, list); }
  for (const e of list) if (e.width === maxWidth) return e;

  const out: Wrapped = { width: maxWidth, lines: [], widest: 0, wordFits: true };
  const push = (line: string): void => {
    out.lines.push(line);
    out.widest = Math.max(out.widest, ctx.measureText(line).width);
  };
  for (const paragraph of text.split('\n')) {
    let line = '';
    for (const word of paragraph.split(' ')) {
      const joined = line === '' ? word : `${line} ${word}`;
      if (ctx.measureText(joined).width <= maxWidth) { line = joined; continue; }
      if (line !== '') push(line);
      line = word;
      if (ctx.measureText(word).width <= maxWidth) continue;
      out.wordFits = false;
      line = '';
      for (const ch of word) {
        if (line !== '' && ctx.measureText(line + ch).width > maxWidth) { push(line); line = ch; } else line += ch;
      }
    }
    push(line);
  }
  list.push(out);
  cachedTexts++;
  return out;
}

/** Breaks at spaces, long words at characters. */
export function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  return wrap(ctx, text, maxWidth).lines;
}

function fontString(px: number, weight: number, hand: boolean): string {
  return hand ? `700 ${px}px ${FONT_HAND}` : `${weight} ${px}px ${FONT_UI}`;
}

function fit(ctx: Ctx, text: string, box: Rect, o: TextOptions): Fitted {
  const min = o.min ?? o.size;
  const weight = o.weight ?? 500;
  const hand = o.font === 'hand';
  const lh = o.lineHeight ?? 1.2;
  let list = fitCache.get(text);
  if (!list) { list = []; fitCache.set(text, list); }
  for (const e of list) {
    if (e.w === box.w && e.h === box.h && e.size === o.size && e.min === min
      && e.weight === weight && e.hand === hand && e.lh === lh) return e;
  }
  let px = o.size;
  let result: Wrapped;
  for (;;) {
    ctx.font = fontString(px, weight, hand);
    result = wrap(ctx, text, box.w);
    if (px - 1 < min || (result.wordFits && result.lines.length * px * lh <= box.h + 0.5)) break;
    px -= 1;
  }
  const e: Fitted = { w: box.w, h: box.h, size: o.size, min, weight, hand, lh, px, lines: result.lines };
  list.push(e);
  cachedTexts++;
  return e;
}

/** Draws wrapped text inside `box` and returns the used height. */
export function drawText(ctx: CanvasRenderingContext2D, text: string, box: Rect, o: TextOptions): number {
  if (text === '') return 0;
  const f = fit(ctx, text, box, o);
  const align = o.align ?? 'left';
  const step = f.px * f.lh;
  ctx.font = fontString(f.px, f.weight, f.hand);
  ctx.fillStyle = o.color ?? COLORS.ink;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  const x = align === 'left' ? box.x : align === 'right' ? box.x + box.w : box.x + box.w / 2;
  let y = box.y + step / 2 + f.px * 0.33;
  for (const line of f.lines) {
    ctx.fillText(line, x, y);
    y += step;
  }
  return f.lines.length * step;
}

/** Rounded paper card with ink outline. */
export function drawCard(ctx: CanvasRenderingContext2D, r: Rect, fill: string): void {
  const radius = Math.min(10, r.h / 2, r.w / 2);
  ctx.fillStyle = 'rgba(27,27,30,0.18)';
  ctx.beginPath();
  ctx.roundRect(r.x - 1, r.y + 5, r.w + 4, r.h + 3, radius + 2);
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(r.x, r.y, r.w, r.h, radius);
  ctx.lineJoin = 'round';
  ctx.strokeStyle = COLORS.paper;
  ctx.lineWidth = 10;
  ctx.stroke();
  ctx.strokeStyle = COLORS.ink;
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.fillStyle = fill;
  ctx.fill();
}

const moneyCache = new Map<number, string>();
/** "₹50,000", Indian grouping. */
export function formatMoney(n: number): string {
  const known = moneyCache.get(n);
  if (known !== undefined) return known;
  const digits = String(Math.abs(Math.round(n)));
  const tail = digits.slice(-3);
  const head = digits.slice(0, -3).replace(/\B(?=(\d\d)+$)/g, ',');
  const text = `${n < 0 ? '−' : ''}₹${head === '' ? tail : `${head},${tail}`}`;
  if (moneyCache.size > 300) moneyCache.clear();
  moneyCache.set(n, text);
  return text;
}

// ========== Effects ==========
interface Float { text: string; x: number; y: number; fill: string; width: number; at: number; on: boolean }
interface Speech {
  /** Empty until the Recap row of the Contact exists. */
  text: string;
  contactId: number;
  outcome: Outcome | null;
  x: number; y: number;
  /** Right limit of the card. */
  maxX: number;
  at: number;
  on: boolean;
}

const MAX_DPR = 2;
const FLOAT_TIME = 1.5;
const SPEECH_TIME = 1.8;
const TOAST_TIME = 2.8;
const SIREN_TIME = 1.3;
const LOSS_TIME = 0.9;
const SHAKE_TIME = 0.32;
const FAR = 4000;
const NEVER = -1000;
const MONEY_Y = 444;
/** Free part of the desk between the LAPTOP and the Items. */
const TOAST_DESK: Vec2 = { x: 410, y: 462 };
/** Below a panel. */
const TOAST_PANEL: Vec2 = { x: 640, y: 582 };
const TOAST_WIDTH = 390;
const SPEECH_WIDTH = 250;

/** What an answered Contact says. '' for outcomes without a line. */
function reactionLine(type: ScamType | LegitType, outcome: Outcome | null): string {
  switch (outcome) {
    case 'CAUGHT': return SCAM_REACTIONS[type as ScamType].caught;
    case 'GOT_PAST': return SCAM_REACTIONS[type as ScamType].gotPast;
    case 'FALSE_ALERT': return LEGIT_REACTIONS[type as LegitType].real;
    case 'ERRAND_DONE': return LEGIT_REACTIONS[type as LegitType].done;
    case 'ERRAND_MISSED': return LEGIT_REACTIONS[type as LegitType].missed;
    default: return '';
  }
}

export function createRenderer(canvas: HTMLCanvasElement): Renderer {
  const context = canvas.getContext('2d', { alpha: false });
  if (!context) throw new Error('Canvas 2D is not available');
  const ctx: Ctx = context;

  const background = document.createElement('canvas');
  // willReadFrequently keeps it in main memory: a lost GPU buffer would leave the room black.
  const backgroundCtx = background.getContext('2d', { alpha: false, willReadFrequently: true });

  const vp: Viewport = { scale: 1, offsetX: 0, offsetY: 0 };
  let cssW = 0;
  let cssH = 0;
  let dpr = 1;

  // Made once. Gradients live in logical coordinates and survive a resize.
  const sirenLeft = ctx.createRadialGradient(-60, 260, 60, -60, 260, 900);
  const sirenRight = ctx.createRadialGradient(VIEW_W + 60, 260, 60, VIEW_W + 60, 260, 900);
  for (const g of [sirenLeft, sirenRight]) {
    g.addColorStop(0, 'rgba(228,50,43,0.75)');
    g.addColorStop(0.5, 'rgba(228,50,43,0.28)');
    g.addColorStop(1, 'rgba(228,50,43,0)');
  }
  const lossShade = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, 300, VIEW_W / 2, VIEW_H / 2, 820);
  lossShade.addColorStop(0, 'rgba(27,27,30,0)');
  lossShade.addColorStop(0.55, 'rgba(27,27,30,0.35)');
  lossShade.addColorStop(1, 'rgba(27,27,30,0.8)');

  let now = 0;
  let sirenAt = NEVER;
  let lossAt = NEVER;
  let shakeAt = NEVER;
  let shakeSize = 0;
  let toastText = '';
  let toastFill: string = COLORS.paper;
  let toastAt = NEVER;
  let nextFloat = 0;
  const floats: Float[] = [];
  for (let i = 0; i < 8; i++) floats.push({ text: '', x: 0, y: 0, fill: COLORS.paper, width: 0, at: NEVER, on: false });
  let nextSpeech = 0;
  const speeches: Speech[] = [];
  for (let i = 0; i < 3; i++) speeches.push({ text: '', contactId: 0, outcome: null, x: 0, y: 0, maxX: 0, at: NEVER, on: false });

  // Mouse cursor only. Game input is read by input.ts.
  const mouse: Vec2 = { x: 0, y: 0 };
  let mouseOn = false;
  let cursor = '';
  canvas.addEventListener('pointermove', (e) => {
    mouseOn = e.pointerType === 'mouse';
    const r = canvas.getBoundingClientRect();
    mouse.x = (e.clientX - r.left - vp.offsetX) / vp.scale;
    mouse.y = (e.clientY - r.top - vp.offsetY) / vp.scale;
  });
  canvas.addEventListener('pointerleave', () => { mouseOn = false; });
  // Widths measured with the fallback font are wrong once the real font is there.
  document.fonts?.addEventListener('loadingdone', clearTextCaches);

  function setStage(c: Ctx, dx: number, dy: number): void {
    const s = vp.scale * dpr;
    c.setTransform(s, 0, 0, s, vp.offsetX * dpr + dx * s, vp.offsetY * dpr + dy * s);
  }

  function resize(): void {
    cssW = Math.max(1, window.innerWidth);
    cssH = Math.max(1, window.innerHeight);
    dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
    canvas.style.display = 'block';
    canvas.style.width = `${cssW}px`;
    canvas.style.height = `${cssH}px`;
    canvas.width = background.width = Math.round(cssW * dpr);
    canvas.height = background.height = Math.round(cssH * dpr);
    vp.scale = Math.min(cssW / VIEW_W, cssH / VIEW_H);
    vp.offsetX = (cssW - VIEW_W * vp.scale) / 2;
    vp.offsetY = (cssH - VIEW_H * vp.scale) / 2;
    paintBackground();
  }

  function paintBackground(): void {
    if (!backgroundCtx) return;
    setStage(backgroundCtx, 0, 0);
    drawBackground(backgroundCtx);
  }
  background.addEventListener('contextrestored', paintBackground);
  canvas.addEventListener('contextrestored', paintBackground);

  function addFloat(text: string, x: number, y: number, fill: string): void {
    const f = floats[nextFloat % floats.length]!;
    nextFloat++;
    ctx.font = fontString(24, 700, false);
    f.text = text;
    f.width = ctx.measureText(text).width + 28;
    f.x = Math.max(f.width / 2 + 12, Math.min(VIEW_W - f.width / 2 - 12, x));
    f.y = y;
    f.fill = fill;
    f.at = now;
    f.on = true;
  }

  /** Money strips next to each other, so that two changes in one moment stay readable. */
  function addMoney(delta: number): void {
    let slot = 0;
    for (const f of floats) if (f.on && f.y === MONEY_Y && now - f.at < FLOAT_TIME) slot++;
    addFloat(`${delta > 0 ? '+' : ''}${formatMoney(delta)}`, 90 + (slot % 3) * 136, MONEY_Y,
      delta > 0 ? COLORS.wall : COLORS.paper);
  }

  /** Above the fingertips, left of PHONE and button. Lines of LAPTOP and of active Contacts also stay left of the PHONE ID Tag. */
  function say(text: string, contactId: number, outcome: Outcome | null, tip: Vec2, device: Device | null): void {
    // A new line of the same Contact replaces the old one.
    let s = speeches[nextSpeech % speeches.length]!;
    const old = speeches.find((e) => e.on && e.contactId === contactId);
    if (old) s = old; else nextSpeech++;
    s.text = text;
    s.contactId = contactId;
    s.outcome = outcome;
    s.x = tip.x;
    s.y = device === null ? tip.y : Math.max(452, Math.min(620, tip.y - 105));
    s.maxX = device === 'LAPTOP' || outcome === null ? 640 : 994;
    s.at = now;
    s.on = true;
  }

  function toast(id: ToastId): void {
    toastText = LINES.toast[id];
    toastFill = id === 'rescued' ? COLORS.wall : COLORS.paper;
    toastAt = now;
  }

  function shake(size: number): void {
    shakeAt = now;
    shakeSize = size;
  }

  function handle(events: readonly GameEvent[], view: ViewState): void {
    now = performance.now() / 1000;
    for (const e of events) {
      switch (e.type) {
        case 'DAY_STARTED':
          for (const f of floats) f.on = false;
          for (const s of speeches) s.on = false;
          toastAt = sirenAt = lossAt = shakeAt = NEVER;
          break;
        case 'MONEY_CHANGED':
          addMoney(e.delta);
          if (e.delta < 0) lossAt = now;
          break;
        case 'ANSWERED':
          say('', e.contactId, e.outcome, e.tip, e.device);
          if (e.points > 0) addFloat(`+${e.points}`, e.tip.x, Math.max(400, e.tip.y - 170), COLORS.wall);
          if (e.outcome === 'CAUGHT') { sirenAt = now; shake(7); } else if (e.outcome === 'FALSE_ALERT') shake(4);
          break;
        case 'ALERT_PRESSED': {
          if (e.pressesLeft < 1 || view.target === null || view.target.kind !== 'CONTACT') break;
          const id = view.target.contactId;
          const c = view.contacts.find((k) => k.id === id);
          if (c) say(ARREST_LINES[e.pressesLeft >= 2 ? 0 : 1], id, null, c.tip, c.device);
          shake(3);
          break;
        }
        case 'INSIDE_BUSTED':
          say(SCAM_REACTIONS.INSIDE_JOB.caught, 0, 'CAUGHT', { x: 770, y: 480 }, null);
          addFloat(`+${e.points}`, 640, 400, COLORS.wall);
          sirenAt = now;
          shake(7);
          break;
        case 'INSIDE_BURST':
          say(SCAM_REACTIONS.INSIDE_JOB.gotPast, 0, 'GOT_PAST', { x: 770, y: 480 }, null);
          break;
        case 'STOLEN':
          lossAt = now;
          shake(4);
          break;
        case 'DIALED':
          toast(e.result === 'RESCUED' ? 'rescued' : e.result === 'TOO_LATE' ? 'tooLate' : 'nothingStolen');
          break;
        case 'REAL_PANEL_ALERTED': toast('realPanel'); break;
        case 'ALERT_NO_TARGET': toast('noTarget'); break;
        case 'ALERT_JAMMED': toast('jammed'); break;
        case 'DROP_RETURNED':
          if (e.reason === 'REFUSED') toast('refused');
          else if (e.reason === 'REAL_PANEL') toast('realPanelDrop');
          break;
        case 'PANEL_OPENED':
          // Nothing may lie over the Recap.
          if (view.status === 'ENDED') {
            toastAt = NEVER;
            for (const s of speeches) s.on = false;
          }
          break;
        default:
          break;
      }
    }
  }

  function drawEffects(ui: UiFrame): void {
    if (ui.reducedMotion) return;
    const siren = now - sirenAt;
    if (siren >= 0 && siren < SIREN_TIME) {
      // One slow sweep from left to right: far below two flashes per second.
      const p = siren / SIREN_TIME;
      ctx.fillStyle = sirenLeft;
      ctx.globalAlpha = Math.max(0, Math.sin(Math.min(1, p / 0.6) * Math.PI));
      ctx.fillRect(-FAR, -FAR, 3 * FAR, 3 * FAR);
      ctx.fillStyle = sirenRight;
      ctx.globalAlpha = Math.max(0, Math.sin(Math.max(0, (p - 0.35) / 0.65) * Math.PI));
      ctx.fillRect(-FAR, -FAR, 3 * FAR, 3 * FAR);
    }
    const loss = now - lossAt;
    if (loss >= 0 && loss < LOSS_TIME) {
      ctx.globalAlpha = Math.min(1, loss / 0.12) * (1 - loss / LOSS_TIME) * 0.9;
      ctx.fillStyle = lossShade;
      ctx.fillRect(-FAR, -FAR, 3 * FAR, 3 * FAR);
    }
    ctx.globalAlpha = 1;
  }

  const box: Rect = { x: 0, y: 0, w: 0, h: 0 };
  const TOAST_TEXT: TextOptions = { size: 21, weight: 700, align: 'center', lineHeight: 1.25 };
  const SPEECH_TEXT: TextOptions = { size: 19, weight: 700, align: 'center', lineHeight: 1.22 };

  function drawFloats(ui: UiFrame): void {
    for (const f of floats) {
      if (!f.on) continue;
      const t = now - f.at;
      if (t >= FLOAT_TIME || t < 0) { f.on = false; continue; }
      const p = t / FLOAT_TIME;
      const rise = ui.reducedMotion ? 0 : 26 * (1 - (1 - p) * (1 - p));
      const pop = ui.reducedMotion ? 1 : Math.min(1, 0.7 + t * 3);
      ctx.save();
      ctx.globalAlpha = Math.min(1, (1 - p) * 4);
      ctx.translate(f.x, f.y - rise);
      ctx.scale(pop, pop);
      box.x = -f.width / 2; box.y = -18; box.w = f.width; box.h = 36;
      drawCard(ctx, box, f.fill);
      ctx.font = fontString(24, 700, false);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = COLORS.ink;
      ctx.fillText(f.text, 0, 8);
      ctx.restore();
    }
  }

  function drawSpeeches(view: ViewState, ui: UiFrame): void {
    for (const s of speeches) {
      if (!s.on) continue;
      const t = now - s.at;
      if (t >= SPEECH_TIME || t < 0) { s.on = false; continue; }
      if (s.text === '') {
        for (const row of view.recap) {
          if (row.source.kind === 'CONTACT' && row.source.contactId === s.contactId) s.text = reactionLine(row.type, s.outcome);
        }
        if (s.text === '') continue;
      }
      ctx.font = fontString(SPEECH_TEXT.size, 700, false);
      const w = wrap(ctx, s.text, SPEECH_WIDTH);
      const tw = Math.ceil(w.widest) + 36;
      const th = w.lines.length * SPEECH_TEXT.size * 1.22;
      const x = Math.max(tw / 2 + 14, Math.min(s.maxX - tw / 2, s.x));
      const pop = ui.reducedMotion ? 1 : Math.min(1, 0.8 + t * 2);
      ctx.save();
      ctx.globalAlpha = Math.min(1, (SPEECH_TIME - t) * 5);
      ctx.translate(x, s.y);
      ctx.scale(pop, pop);
      box.x = -tw / 2; box.y = -th / 2 - 9; box.w = tw; box.h = th + 18;
      drawCard(ctx, box, COLORS.paper);
      if (s.contactId !== 0) {
        // Tail towards the Hand
        const tail = Math.max(-tw / 2 + 24, Math.min(tw / 2 - 24, s.x - x));
        const bottom = th / 2 + 9;
        ctx.beginPath();
        ctx.moveTo(tail - 11, bottom - 1);
        ctx.lineTo(tail, bottom + 15);
        ctx.lineTo(tail + 11, bottom - 1);
        ctx.strokeStyle = COLORS.ink;
        ctx.lineWidth = 6;
        ctx.stroke();
        ctx.fillStyle = COLORS.paper;
        ctx.fill();
        ctx.fillRect(tail - 11, bottom - 6, 22, 6);
      }
      box.x = -SPEECH_WIDTH / 2; box.y = -th / 2; box.w = SPEECH_WIDTH; box.h = th;
      drawText(ctx, s.text, box, SPEECH_TEXT);
      ctx.restore();
    }
  }

  function drawToast(view: ViewState, ui: UiFrame): void {
    const t = now - toastAt;
    if (t < 0 || t >= TOAST_TIME) return;
    const at = view.panel ? TOAST_PANEL : TOAST_DESK;
    ctx.font = fontString(TOAST_TEXT.size, 700, false);
    const w = wrap(ctx, toastText, TOAST_WIDTH);
    const pop = ui.reducedMotion ? 1 : Math.min(1, 0.85 + t * 1.5);
    const tw = Math.ceil(w.widest) + 44;
    const th = w.lines.length * TOAST_TEXT.size * 1.25;
    ctx.save();
    ctx.globalAlpha = Math.min(1, (TOAST_TIME - t) * 4);
    ctx.translate(at.x, at.y);
    ctx.scale(pop, pop);
    box.x = -tw / 2; box.y = -th / 2 - 12; box.w = tw; box.h = th + 24;
    drawCard(ctx, box, toastFill);
    box.x = -TOAST_WIDTH / 2; box.y = -th / 2; box.w = TOAST_WIDTH; box.h = th;
    drawText(ctx, toastText, box, TOAST_TEXT);
    ctx.restore();
  }

  /** In CSS pixels, so that it is readable in portrait, where the stage is tiny. */
  function drawOverlay(text: string): void {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = 'rgba(27,27,30,0.6)';
    ctx.fillRect(0, 0, cssW, cssH);
    const size = Math.max(18, Math.min(30, Math.round(cssW / 26)));
    const inner = Math.min(cssW - 84, size * 17);
    ctx.font = fontString(size, 800, false);
    const w = wrap(ctx, text, inner);
    const th = w.lines.length * size * 1.3;
    box.w = Math.ceil(w.widest) + 60; box.h = th + 44;
    box.x = (cssW - box.w) / 2; box.y = (cssH - box.h) / 2;
    drawCard(ctx, box, COLORS.paper);
    box.x = (cssW - inner) / 2; box.y += 22; box.w = inner; box.h = th;
    drawText(ctx, text, box, { size, weight: 800, align: 'center', lineHeight: 1.3 });
  }

  function drawDebug(lines: readonly string[]): void {
    ctx.fillStyle = 'rgba(27,27,30,0.8)';
    ctx.fillRect(180, 400, 460, lines.length * 18 + 10);
    ctx.font = fontString(14, 500, false);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = COLORS.paper;
    // Not through the cache: the numbers change every frame.
    for (let i = 0; i < lines.length; i++) ctx.fillText(lines[i]!, 188, 419 + i * 18);
  }

  function updateCursor(view: ViewState): void {
    let next = 'default';
    if (view.drag) next = 'grabbing';
    else if (mouseOn) {
      switch (hitTest(view, mouse).kind) {
        case 'SLIP': case 'ITEM': case 'JAR': next = 'grab'; break;
        case 'NONE': case 'PANEL': break;
        default: next = 'pointer';
      }
    }
    if (next !== cursor) {
      cursor = next;
      canvas.style.cursor = next;
    }
  }

  function draw(view: ViewState, ui: UiFrame): void {
    now = performance.now() / 1000;
    if (cachedTexts > CACHE_LIMIT) clearTextCaches();

    ctx.globalAlpha = 1;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(background, 0, 0);

    let dx = 0;
    let dy = 0;
    const st = now - shakeAt;
    if (!ui.reducedMotion && st >= 0 && st < SHAKE_TIME) {
      const k = shakeSize * (1 - st / SHAKE_TIME);
      dx = Math.sin(st * 62) * k;
      dy = Math.cos(st * 47) * k * 0.6;
    }
    setStage(ctx, dx, dy);

    drawAmbient(ctx, ui);
    drawDevices(ctx, view, ui);
    drawMessages(ctx, view, ui);
    drawIdTags(ctx, view, ui, 'LAPTOP');
    drawDeskThings(ctx, view, ui);
    drawAlertButton(ctx, view, ui);
    drawHands(ctx, view, ui);
    const panel = view.panel;
    if (panel) {
      drawPanel(ctx, panel, ui);
      if (panel.reveal === 'BURST') drawBurstHand(ctx, panel.holding, panel.t, ui);
    }
    drawCheckSheet(ctx, view);
    drawIdTags(ctx, view, ui, 'PHONE');
    if (view.zoomContactId !== null) drawZoom(ctx, view);
    if (view.drag) drawDragged(ctx, view);
    setStage(ctx, 0, 0);
    drawEffects(ui);
    drawTopStrip(ctx, view, ui);
    drawSpeeches(view, ui);
    drawFloats(ui);
    drawToast(view, ui);
    if (ui.debugLines) drawDebug(ui.debugLines);
    if (ui.overlay !== null) drawOverlay(ui.overlay);
    updateCursor(view);
  }

  resize();
  return { resize, viewport: () => vp, handle, draw };
}
