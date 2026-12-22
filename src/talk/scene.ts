// The painted room: wall, window, desk, plant, chai, jar and the things on the desk.
type Ctx = CanvasRenderingContext2D;
interface Rect { x: number; y: number; w: number; h: number }
interface TextOptions { size: number; min?: number; weight?: 500 | 700 | 800; font?: 'ui' | 'hand'; color?: string; align?: 'left' | 'center' }

export const VIEW_W = 1280;
export const VIEW_H = 720;
const COLORS = { desk: '#1F5C4D', teak: '#8A4B2A', wall: '#E9B44C', ink: '#1B1B1E', paper: '#FFF8E7', trust: '#2B59C3', alarm: '#E4322B' } as const;
const FONT_UI = '"Baloo 2", system-ui, sans-serif';
const FONT_HAND = '"Kalam", cursive';
const DESK_TOP_Y = 390;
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
const SHADE = 'rgba(27,27,30,0.2)';
const F_MONEY = `800 27px ${FONT_UI}`;
const JAR_FULL_MONEY = 50000;
const JAR = { x: 20, y: 450, w: 140, h: 180 } as const;

type ItemId = 'CARD' | 'PASSBOOK' | 'IDCARD' | 'CONTACTS';
/** Also used by stage.css for the click areas. */
const ITEMS: Record<ItemId, { x: number; y: number; w: number; h: number }> = {
  PASSBOOK: { x: 240, y: 622, w: 104, h: 132 },
  CARD: { x: 385, y: 646, w: 120, h: 76 },
  IDCARD: { x: 535, y: 646, w: 112, h: 76 },
  CONTACTS: { x: 690, y: 648, w: 104, h: 112 },
};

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

/** One line of text, centered or left, shrunk to the width of its box. */
function drawText(ctx: Ctx, text: string, box: Rect, o: TextOptions): void {
  let px = o.size;
  const font = () => { ctx.font = o.font === 'hand' ? `700 ${px}px ${FONT_HAND}` : `${o.weight ?? 500} ${px}px ${FONT_UI}`; };
  font();
  while (px > (o.min ?? o.size) && ctx.measureText(text).width > box.w) { px--; font(); }
  ctx.fillStyle = o.color ?? COLORS.ink;
  ctx.textAlign = o.align ?? 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(text, o.align === 'center' ? box.x + box.w / 2 : box.x, box.y + box.h / 2 + px * 0.33);
}

function drawCard(ctx: CanvasRenderingContext2D, r: Rect, fill: string): void {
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

function band(ctx: Ctx, y: number, h: number, color: string): void {
  ctx.fillStyle = color;
  ctx.fillRect(-FAR, y, 2 * FAR + VIEW_W, h);
}

function drawBackground(ctx: Ctx): void {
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

/** Steam of the chai. */
export function drawSteam(ctx: Ctx, time: number): void {
  ctx.lineCap = 'round';
  ctx.lineWidth = 4;
  ctx.strokeStyle = COLORS.paper;
  for (let i = 0; i < 2; i++) {
    const p = (time / 6 + i * 0.5) % 1;
    const y0 = 508 - p * 34;
    const x0 = 1233 + i * 14;
    ctx.globalAlpha = 0.55 * Math.sin(p * Math.PI);
    ctx.beginPath();
    for (let k = 0; k <= 8; k++) {
      const y = y0 - k * 3.6;
      const x = x0 + Math.sin(k * 0.75 + time * 0.8 + i * 2) * 4;
      if (k === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.lineCap = 'butt';
}

const JAR_MONEY: Rect = { x: 26, y: 646, w: 128, h: 38 };
const JAR_GOAL: Rect = { x: 38, y: 545, w: 104, h: 25 };
const JAR_GOAL_TEXT: TextOptions = { size: 18, min: 12, font: 'hand', align: 'center' };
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

let goalLabel = 'Scooter';
export const setGoalLabel = (text: string): void => { goalLabel = text; };

/** Coins above `after` are pale: they are just being lost. */
export function paintJar(ctx: Ctx, money: number, after: number): void {
  const { w, h } = JAR;
  const cx = JAR.x + w / 2;
  const bottom = JAR.y + h;
  ctx.fillStyle = SHADE;
  oval(ctx, cx + 3, bottom - 1, w / 2 + 5, 10);
  ctx.fill();
  round(ctx, JAR.x + 3, JAR.y + 15, w - 6, h - 18, 26);
  cut(ctx, GLASS);

  // Coins. The part that is still in doubt (Golden Window) is pale.
  const pending = Math.max(0, money - after);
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
  line(ctx, JAR.x + 16, JAR.y + 44, JAR.x + 16, JAR.y + 78, 'rgba(255,255,255,0.85)', 6);
  // Goal on a paper strip around the jar
  ctx.fillStyle = COLORS.paper;
  ctx.fillRect(JAR.x + 3, JAR_GOAL.y - 1, w - 6, JAR_GOAL.h + 2);
  ctx.fillStyle = COLORS.ink;
  ctx.fillRect(JAR.x + 3, JAR_GOAL.y - 2, w - 6, 2.5);
  ctx.fillRect(JAR.x + 3, JAR_GOAL.y + JAR_GOAL.h, w - 6, 2.5);
  drawText(ctx, goalLabel, JAR_GOAL, JAR_GOAL_TEXT);
  // Lid
  round(ctx, cx - 58, JAR.y + 2, 116, 20, 7);
  cut(ctx, COLORS.teak);
  ctx.fillStyle = TEAK_LIGHT;
  ctx.fillRect(cx - 50, JAR.y + 7, 100, 4);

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

/** Around 0,0, exactly the size in ITEMS. */
function drawItem(ctx: Ctx, id: ItemId): void {
  const { w, h } = ITEMS[id];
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

const LAPTOP = { x: 360, y: 70, w: 560, h: 278 } as const;
function drawLaptopBody(ctx: Ctx): void {
  round(ctx, LAPTOP.x - 8, LAPTOP.y - 8, LAPTOP.w + 16, LAPTOP.h + 18, 16);
  ctx.strokeStyle = COLORS.paper;
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.fillStyle = COLORS.ink;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(352, 351);
  ctx.lineTo(928, 351);
  ctx.lineTo(938, 372);
  ctx.quadraticCurveTo(940, 386, 926, 386);
  ctx.lineTo(354, 386);
  ctx.quadraticCurveTo(340, 386, 342, 372);
  ctx.closePath();
  cut(ctx, STEEL);
  ctx.fillStyle = '#5B6470';
  round(ctx, 380, 358, 520, 7, 4);
  ctx.fill();
  ctx.fillStyle = '#9AA1AA';
  round(ctx, 585, 372, 110, 7, 4);
  ctx.fill();
}

/** Everything that never moves. Painted once per size. */
export function drawRoom(ctx: Ctx): void {
  drawBackground(ctx);
  drawLaptopBody(ctx);
  for (const id of Object.keys(ITEMS) as ItemId[]) {
    ctx.save();
    ctx.translate(ITEMS[id].x, ITEMS[id].y);
    drawItem(ctx, id);
    ctx.restore();
  }
}
