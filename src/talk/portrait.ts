// The caller's face. The same drawing for the real and the fake version until the player has decided.
import type { Look } from './people';

type Ctx = CanvasRenderingContext2D;
export type Mood = 'CALM' | 'HAPPY' | 'HURT' | 'CAUGHT' | 'GOTCHA';
export interface Pose {
  time: number;
  /** 0 closed to 1 open. */
  mouth: number;
  mood: Mood;
  /** Seconds since the decision. */
  since: number;
  video: boolean;
}

const INK = '#1B1B1E';
const PAPER = '#FFF8E7';
const RED = '#E4322B';
const clamp = (v: number) => Math.max(0, Math.min(1, v));

function shape(c: Ctx, fill: string, width = 4): void {
  c.fillStyle = fill;
  c.fill();
  c.strokeStyle = INK;
  c.lineWidth = width;
  c.lineJoin = c.lineCap = 'round';
  c.stroke();
}
const ellipse = (c: Ctx, x: number, y: number, rx: number, ry: number, turn = 0) => {
  c.beginPath();
  c.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2);
};
function stroke(c: Ctx, color: string, width: number, path: string): void {
  c.strokeStyle = color;
  c.lineWidth = width;
  c.lineCap = c.lineJoin = 'round';
  c.stroke(new Path2D(path));
}
const blob = (c: Ctx, fill: string, path: string, width = 4) => {
  const p = new Path2D(path);
  c.fillStyle = fill;
  c.fill(p);
  c.strokeStyle = INK;
  c.lineWidth = width;
  c.lineJoin = 'round';
  c.stroke(p);
};

// Head center is 0,0. Head about 104 wide and 128 high.
const BACK: Partial<Record<Look['hair'], string>> = {
  LONG: 'M-62 -10C-70 -74 70 -74 62 -10C66 30 74 70 62 96H-62C-74 70 -66 30 -62 -10Z',
  BOB: 'M-62 -8C-70 -76 70 -76 62 -8C66 18 68 40 58 52H-58C-68 40 -66 18 -62 -8Z',
  BUN: 'M-24 -76A24 22 0 1 1 24 -76A24 22 0 1 1 -24 -76Z',
  CURLY: 'M-58 20C-84 14 -84 -18 -66 -24C-78 -50 -50 -72 -34 -64C-22 -88 22 -88 34 -64C50 -72 78 -50 66 -24C84 -18 84 14 58 20Z',
};
const FRONT: Record<Look['hair'], string> = {
  LONG: 'M-54 -8C-60 -80 60 -80 54 -8C48 -34 26 -42 4 -44C-20 -40 -46 -34 -54 -8Z',
  BOB: 'M-55 2C-62 -82 62 -82 55 2C50 -22 44 -34 34 -36H-34C-44 -34 -50 -22 -55 2Z',
  BUN: 'M-54 -12C-58 -78 58 -78 54 -12C44 -40 20 -46 0 -46C-20 -46 -44 -40 -54 -12Z',
  CURLY: 'M-54 -14C-66 -40 -40 -66 -26 -56C-14 -74 14 -74 26 -56C40 -66 66 -40 54 -14C44 -36 30 -30 18 -40C8 -30 -8 -30 -18 -40C-30 -30 -44 -36 -54 -14Z',
  SHORT: 'M-54 -10C-62 -84 62 -84 54 -10C50 -26 44 -34 36 -38C10 -30 -24 -34 -40 -42C-48 -34 -50 -24 -54 -10Z',
  SIDE: 'M-54 4C-60 -20 -54 -44 -40 -52C-44 -40 -46 -20 -54 4ZM54 4C60 -20 54 -44 40 -52C44 -40 46 -20 54 4Z',
  CAP: 'M-58 -26C-60 -86 60 -86 58 -26C30 -34 -30 -34 -58 -26Z',
  PEAK: 'M-60 -38C-72 -78 -40 -92 0 -94C40 -92 72 -78 60 -38C30 -48 -30 -48 -60 -38Z',
};

function hairFront(c: Ctx, l: Look): void {
  blob(c, l.hairColor, FRONT[l.hair]);
  if (l.hair === 'CAP') {
    blob(c, l.collar, 'M-60 -26C-30 -38 30 -38 60 -26C76 -20 70 -12 56 -14C24 -24 -24 -24 -56 -14C-70 -12 -76 -20 -60 -26Z');
  }
  if (l.hair === 'PEAK') {
    blob(c, INK, 'M-60 -38C-30 -48 30 -48 60 -38L56 -24C30 -34 -30 -34 -56 -24Z');
    c.fillStyle = '#F2C230';
    c.beginPath();
    c.arc(0, -64, 9, 0, Math.PI * 2);
    c.fill();
  }
}

function face(c: Ctx, l: Look, p: Pose): void {
  const bad = p.mood === 'CAUGHT' || p.mood === 'GOTCHA';
  const blink = (p.time % 3.7) < 0.12 && !bad;
  const look = Math.sin(p.time * 0.7) * 2.5;
  // Eye mask of a cartoon burglar, only after the decision
  if (bad && p.since > 0.25) blob(c, INK, 'M-54 -16C-30 -30 -10 -20 0 -14C10 -20 30 -30 54 -16C56 6 34 16 18 10C8 6 4 2 0 2C-4 2 -8 6 -18 10C-34 16 -56 6 -54 -16Z', 2);
  for (const side of [-1, 1]) {
    const x = side * 22;
    if (blink) { stroke(c, INK, 4, `M${x - 9} -4H${x + 9}`); continue; }
    const wide = p.mood === 'CAUGHT' ? 1.35 : 1;
    ellipse(c, x, -5, 9.5 * wide, 10.5 * wide);
    c.fillStyle = '#FFFFFF';
    c.fill();
    c.strokeStyle = INK;
    c.lineWidth = 2.5;
    c.stroke();
    c.fillStyle = INK;
    c.beginPath();
    c.arc(x + look, -4, p.mood === 'CAUGHT' ? 3 : 5, 0, Math.PI * 2);
    c.fill();
    const tilt = { CALM: 0, HAPPY: 2, HURT: -6, CAUGHT: -7, GOTCHA: 7 }[p.mood] * side;
    if (!bad || p.since <= 0.25) stroke(c, l.hair === 'SIDE' ? l.hairColor : INK, 5, `M${x - 11} ${-24 - tilt}L${x + 11} ${-24 + tilt}`);
  }
  stroke(c, 'rgba(27,27,30,0.55)', 3.5, 'M2 4C8 12 8 18 -2 18');
  if (l.glasses) {
    for (const x of [-22, 22]) { ellipse(c, x, -4, 17, 16); c.fillStyle = 'rgba(255,255,255,0.18)'; c.fill(); c.strokeStyle = INK; c.lineWidth = 3.5; c.stroke(); }
    stroke(c, INK, 3.5, 'M-5 -5C-2 -8 2 -8 5 -5');
  }
  // Mouth
  const open = p.mouth;
  const y = 36;
  if (open > 0.08) {
    const w = 13 + (1 - open) * 5;
    ellipse(c, 0, y, w, 3 + open * 12);
    shape(c, '#6B1D22', 3);
    c.fillStyle = PAPER;
    c.fillRect(-w * 0.55, y - 2 - open * 10, w * 1.1, 3 + open * 2);
  } else {
    const curve = { CALM: 5, HAPPY: 13, HURT: -9, CAUGHT: -10, GOTCHA: 14 }[p.mood];
    stroke(c, INK, 4.5, `M-15 ${y - curve * 0.3}Q0 ${y + curve} 15 ${y - curve * 0.3}`);
  }
  if (l.moustache) blob(c, l.hair === 'SIDE' ? l.hairColor : '#2A1C18', 'M0 22C-8 16 -26 20 -30 32C-18 34 -8 32 0 27C8 32 18 34 30 32C26 20 8 16 0 22Z', 2.5);
}

export function drawPortrait(c: Ctx, w: number, h: number, l: Look, p: Pose): void {
  const bad = p.mood === 'CAUGHT' || p.mood === 'GOTCHA';
  const reveal = bad ? clamp((p.since - 0.15) / 0.35) : 0;
  c.save();
  // Room behind the caller: the same for everybody
  c.fillStyle = bad && reveal > 0 ? '#D9A08E' : p.video ? '#BFD4CC' : '#E9D3A4';
  c.fillRect(0, 0, w, h);
  c.fillStyle = 'rgba(255,248,231,0.55)';
  c.fillRect(w * 0.08, h * 0.1, w * 0.24, h * 0.3);
  c.fillRect(w * 0.7, h * 0.1, w * 0.22, h * 0.3);
  c.fillStyle = 'rgba(27,27,30,0.08)';
  c.fillRect(0, h * 0.72, w, h * 0.28);

  const s = h / 262;
  const shake = p.mood === 'CAUGHT' && p.since < 0.7 ? Math.sin(p.since * 50) * 6 * (1 - p.since / 0.7) : 0;
  c.translate(w / 2 + shake, h * 0.47 + Math.sin(p.time * 1.6) * 1.5);
  c.scale(s, s);

  // Hair behind, body, neck
  const back = BACK[l.hair];
  if (back) { c.save(); c.translate(0, -6); blob(c, l.hairColor, back); c.restore(); }
  const body = 'M-108 160C-108 104 -70 88 -34 82H34C70 88 108 104 108 160Z';
  blob(c, reveal > 0 ? PAPER : l.top, body);
  if (reveal > 0) {
    c.save();
    c.clip(new Path2D(body));
    c.fillStyle = RED;
    for (let i = 0; i < 6; i++) c.fillRect(-120, 88 + i * 24, 240, 12);
    c.restore();
    stroke(c, INK, 4, body);
  } else {
    blob(c, l.collar, 'M-30 80L0 108L30 80L38 88L12 122L0 110L-12 122L-38 88Z', 3.5);
    if (l.badge) {
      c.beginPath();
      c.roundRect(44, 112, 26, 26, 6);
      shape(c, PAPER, 3);
      c.fillStyle = INK;
      c.font = '800 18px "Baloo 2", sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(l.badge, 57, 127);
    }
  }
  blob(c, l.skin, 'M-20 48V84C-10 98 10 98 20 84V48Z');

  c.rotate(Math.sin(p.time * 1.1) * 0.02 + p.mouth * 0.015);
  for (const x of [-54, 54]) { ellipse(c, x, 2, 10, 14); shape(c, l.skin); }
  if (l.earrings) for (const x of [-56, 56]) { c.beginPath(); c.arc(x, 20, 5, 0, Math.PI * 2); shape(c, '#F2C230', 2.5); }
  blob(c, l.skin, 'M-53 -16C-54 -72 54 -72 53 -16C54 26 34 64 0 64C-34 64 -54 26 -53 -16Z');
  c.fillStyle = 'rgba(228,80,60,0.18)';
  for (const x of [-33, 33]) { ellipse(c, x, 18, 11, 7); c.fill(); }
  face(c, l, p);

  // The wig jumps off when a scammer is found out
  c.save();
  if (p.mood === 'CAUGHT' && reveal > 0) {
    const k = clamp((p.since - 0.15) / 0.5);
    c.translate(46 * k, -34 * Math.sin(k * 2.2) - 6 * k);
    c.rotate(0.55 * k);
  }
  hairFront(c, l);
  c.restore();
  if (l.headset && reveal === 0) {
    stroke(c, INK, 7, 'M-57 0C-66 -92 66 -92 57 0');
    for (const x of [-58, 58]) { c.beginPath(); c.roundRect(x - 9, -12, 18, 30, 8); shape(c, '#3A3F47', 3); }
    stroke(c, INK, 4, 'M-56 16C-54 40 -40 48 -26 46');
    c.beginPath();
    c.arc(-24, 46, 5, 0, Math.PI * 2);
    c.fillStyle = INK;
    c.fill();
  }
  if (p.mood === 'CAUGHT') {
    c.fillStyle = '#7FB8D8';
    for (const [x, y] of [[-70, -30], [-78, 0], [72, 8]] as const) { ellipse(c, x, y + ((p.since * 30) % 14), 4, 7); c.fill(); }
  }
  c.restore();
}

/** Somebody who only writes: no face, no voice. */
export function drawTextOnly(c: Ctx, w: number, h: number, time: number, typing: boolean): void {
  c.fillStyle = '#C9CFD4';
  c.fillRect(0, 0, w, h);
  const s = h / 262;
  c.save();
  c.translate(w / 2, h * 0.5);
  c.scale(s, s);
  blob(c, '#8D949C', 'M-96 140C-96 84 -40 74 0 74C40 74 96 84 96 140Z');
  ellipse(c, 0, 4, 48, 56);
  shape(c, '#8D949C');
  c.fillStyle = PAPER;
  c.font = '800 64px "Baloo 2", sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  if (typing) {
    for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(-20 + i * 20, 6 + Math.sin(time * 9 + i) * 5, 6, 0, Math.PI * 2); c.fill(); }
  } else c.fillText('?', 0, 10);
  c.restore();
}
