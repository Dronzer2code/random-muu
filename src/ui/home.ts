// The living picture on the home screen: the laptop plays small calls by itself, without sound.
import { person } from '../talk/people';
import { drawPortrait } from '../talk/portrait';
import { drawing, el } from './screens';

interface Act { who: string; says: string; scam: boolean; checks: readonly (readonly [string, boolean])[] }
const ACTS: readonly Act[] = [
  { who: 'SHOP', says: 'Your refund is ready! Just read me your OTP.', scam: true, checks: [['Your name', true], ['Return no.', false], ['Wants an OTP', false]] },
  { who: 'MAA', says: 'Hello beta! Did you eat?', scam: false, checks: [['Her number', true], ['Family code', true], ['Our cat', true]] },
  { who: 'POLICE', says: 'You are under arrest! Do not hang up!', scam: true, checks: [['Your birthday', true], ['Report no.', false], ['In a hurry', false]] },
  { who: 'NET', says: 'The technician comes today, as you asked.', scam: false, checks: [['Connection no.', true], ['Visit fee', true], ['Number', true]] },
];
/** Seconds: first check, time between checks, the stamp, the next caller. */
const T = { check: 2.6, step: 0.6, stamp: 4.7, end: 8 };

const BACK = `
<svg class="layer" viewBox="0 0 1280 720" aria-hidden="true">
  <defs>
    <radialGradient id="lamp"><stop stop-color="#FFE9B8" stop-opacity=".75"/><stop offset="1" stop-color="#FFE3A3" stop-opacity="0"/></radialGradient>
    <radialGradient id="pool"><stop stop-color="#7FA878" stop-opacity=".55"/><stop offset="1" stop-color="#1F5C4D" stop-opacity="0"/></radialGradient>
    <linearGradient id="dusk" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#6B5B8E"/><stop offset=".55" stop-color="#E58F6B"/><stop offset="1" stop-color="#F6C98B"/></linearGradient>
    <pattern id="wallpaper" width="64" height="64" patternUnits="userSpaceOnUse"><path d="M16 0V64" stroke="#8A4B2A" stroke-opacity=".07" stroke-width="22"/></pattern>
  </defs>
  <path fill="#E9B44C" d="M-3000-3000H4000V404H-3000z"/><path fill="url(#wallpaper)" d="M-3000-3000H4000V404H-3000z"/>
  <circle cx="820" cy="240" r="480" fill="url(#lamp)"/>
  <path fill="#8A4B2A" d="M-3000 384H4000V424H-3000z"/><path fill="#A9643B" d="M-3000 384H4000V391H-3000z"/>
  <path fill="#1F5C4D" d="M-3000 424H4000V3000H-3000z"/>
  <ellipse cx="820" cy="560" rx="560" ry="190" fill="url(#pool)"/>
  <path fill="none" stroke="#FFF8E7" stroke-opacity=".2" stroke-width="2" stroke-dasharray="10 8" d="M-3000 444H4000"/>
  <g stroke="#1B1B1E" stroke-width="4" stroke-linejoin="round">
    <path fill="url(#dusk)" d="M1076 84H1250V282H1076z"/>
    <g stroke="none"><circle cx="1206" cy="124" r="15" fill="#FFF3D0"/><circle cx="1212" cy="119" r="13" fill="#7A618C"/>
      <path fill="#FFF8E7" d="M1100 108h3v3h-3zM1132 126h3v3h-3zM1148 102h3v3h-3zM1112 146h3v3h-3zM1232 158h3v3h-3z"/>
      <path fill="#3E4663" d="M1078 280V238H1098V214H1126V246H1146V226H1174V204H1196V240H1220V222H1248V280z"/>
      <g class="lit" fill="#FFD977"><path d="M1104 224h6v7h-6zM1114 238h6v7h-6zM1180 214h6v7h-6zM1180 232h6v7h-6zM1228 234h6v7h-6zM1154 238h6v7h-6zM1084 250h6v7h-6z"/></g></g>
    <path fill="none" stroke-width="18" d="M1076 84H1250V282H1076zM1163 84V282"/>
    <path fill="none" stroke="#8A4B2A" stroke-width="11" d="M1076 84H1250V282H1076zM1163 84V282"/>
    <path fill="#A9643B" d="M1058 286H1268V302H1058z"/>
    <g fill="#2F7D4F"><ellipse cx="1226" cy="322" rx="10" ry="34"/><ellipse cx="1204" cy="334" rx="10" ry="32" transform="rotate(-38 1204 334)"/><ellipse cx="1248" cy="334" rx="10" ry="32" transform="rotate(38 1248 334)"/></g>
    <path fill="#C9772E" d="M1200 358H1252L1244 416H1208z"/>
    <g><path fill="#7A3B69" d="M1096 404H1180V418H1096z"/><path fill="#2B59C3" d="M1102 390H1174V404H1102z"/><path fill="#F2C230" d="M1094 376H1168V390H1094z"/></g>
  </g>
  <ellipse cx="820" cy="472" rx="270" ry="12" fill="#1B1B1E" opacity=".25"/>
  <g stroke="#1B1B1E" stroke-width="4" stroke-linejoin="round">
    <rect x="600" y="140" width="440" height="294" rx="18" fill="#1B1B1E" stroke="#FFF8E7" stroke-width="10"/><rect x="600" y="140" width="440" height="294" rx="18" fill="#1B1B1E"/>
    <path fill="#B8BDC4" d="M584 432H1056L1078 458Q1078 468 1066 468H574Q562 468 562 458z"/><path fill="#8D949C" stroke="none" d="M776 446H864V453H776z"/>
  </g>
</svg>`;

type Limb = readonly [path: string, width: number];
const HAND: readonly Limb[] = [
  ['M884 370V430C880 510 838 520 826 566', 50], ['M823 572L818 596', 60],
  ['M799 606L780 652', 17], ['M812 614L802 668', 17], ['M826 614L826 667', 17], ['M840 607L847 649', 17], ['M844 578L874 612', 19],
];
const SLEEVE: readonly Limb[] = [['M884 370V430C882 480 862 502 846 522', 72]];
const limbs = (parts: readonly Limb[], color: string, extra = 0) =>
  parts.map(([d, w]) => `<path d="${d}" stroke="${color}" stroke-width="${w + extra}"/>`).join('');
/** Cut-paper edge: paper rim, ink line, then the color. The parts join into one shape. */
const cutPaper = (parts: readonly Limb[], color: string) =>
  limbs(parts, '#FFF8E7', 14) + limbs(parts, '#1B1B1E', 8) + limbs(parts, color);

const FRONT = `
<svg class="layer front" viewBox="0 0 1280 720" aria-hidden="true">
  <defs><clipPath id="exit"><path d="M600 420H1280V720H600z"/></clipPath></defs>
  <g transform="translate(-74 4)">
    <g transform="rotate(-5 776 660)" stroke="#1B1B1E" stroke-width="4">
      <rect x="708" y="616" width="136" height="84" rx="10" fill="#E9B44C" stroke="#FFF8E7" stroke-width="12"/>
      <rect x="708" y="616" width="136" height="84" rx="10" fill="#E9B44C"/><path fill="#1B1B1E" d="M708 636H844V652H708z"/>
      <rect x="722" y="666" width="26" height="20" rx="4" fill="#B8BDC4" stroke-width="3"/>
    </g>
    <rect x="826" y="410" width="116" height="20" rx="8" fill="#1B1B1E" stroke="#FFF8E7" stroke-width="2"/>
    <g clip-path="url(#exit)"><g class="thief"><g class="reach" fill="none" stroke-linecap="round" stroke-linejoin="round">
      ${cutPaper(HAND, '#B9774A')}${cutPaper(SLEEVE, '#E4322B')}
      <path stroke="#FFF8E7" stroke-width="15" stroke-linecap="butt" d="M848 440H920M842 474L910 492M820 500L872 540"/>
    </g></g></g>
  </g>
  <g stroke="#1B1B1E" stroke-width="4" stroke-linejoin="round">
    <ellipse cx="1016" cy="556" rx="38" ry="11" fill="#FFF8E7"/><path fill="#E9F1EA" d="M990 492H1042L1036 554H998z"/><path fill="#B5713A" stroke="none" d="M994 508H1038L1034 552H1000z"/>
  </g>
  <g class="steam" fill="none" stroke="#FFF8E7" stroke-width="4" stroke-linecap="round"><path d="M1008 480c-8-14 8-22 0-38"/><path d="M1026 480c-8-14 8-22 0-38"/></g>
  <g class="buzz">
    <g transform="rotate(8 932 604)">
      <rect x="888" y="528" width="88" height="158" rx="16" fill="#1B1B1E" stroke="#FFF8E7" stroke-width="5"/><rect x="896" y="540" width="72" height="134" rx="9" fill="#3B4757"/>
      <circle cx="932" cy="576" r="20" fill="#E9B44C"/><text x="932" y="585" text-anchor="middle" font-family="'Baloo 2'" font-weight="800" font-size="25" fill="#1B1B1E">?</text>
      <path d="M908 612H956M916 622H948" stroke="#FFF8E7" stroke-width="4" stroke-linecap="round" opacity=".75"/>
      <circle cx="914" cy="651" r="12" fill="#E4322B"/><circle cx="950" cy="651" r="12" fill="#2F9A5B"/>
    </g>
    <g class="ringing" fill="none" stroke="#FFD977" stroke-width="5" stroke-linecap="round"><path d="M876 540c-12 14-16 30-13 46M1000 566c4 16 2 32-6 46M862 532c-16 18-22 42-17 62"/></g>
  </g>
</svg>`;

/** Fairy lights along the top of the window, whatever its size. */
const LIGHTS = (() => {
  const bulbs = [[40, 26, '#FFD977'], [104, 43, '#FF9E7A'], [168, 47, '#FFF3D0'], [232, 41, '#9FD8B4'], [296, 24, '#FFD977']] as const;
  const glow = bulbs.map(([x, y, c]) => `<circle cx="${x}" cy="${y + 11}" r="19" fill="${c}" opacity=".38"/>`).join('');
  const solid = bulbs.map(([x, y, c]) => `<path d="M${x - 4} ${y - 4}h8v7h-8z" fill="#1B1B1E"/><ellipse cx="${x}" cy="${y + 11}" rx="8" ry="10" fill="${c}" stroke="#1B1B1E" stroke-width="2.5"/>`).join('');
  return `<svg class="lights" aria-hidden="true"><defs>
    <pattern id="wire" width="336" height="80" patternUnits="userSpaceOnUse"><path d="M-2 8Q168 78 338 8" fill="none" stroke="#1B1B1E" stroke-width="3"/>${solid}</pattern>
    <pattern id="glow" width="336" height="80" patternUnits="userSpaceOnUse">${glow}</pattern></defs>
    <rect class="glowing" width="100%" height="80" fill="url(#glow)"/><rect width="100%" height="80" fill="url(#wire)"/></svg>`;
})();

export const LOGO = `
<svg viewBox="0 0 600 262" aria-hidden="true" font-family="'Baloo 2', sans-serif" font-weight="800" stroke-linejoin="round">
  <g font-size="148" letter-spacing="-1" transform="rotate(-2.5 300 130)">
    <g transform="translate(0 9)" fill="#1B1B1E" stroke="#1B1B1E" stroke-width="22"><text x="16" y="112">WHO'S</text><text x="16" y="230">ASKING</text></g>
    <g fill="#FFF8E7" stroke="#1B1B1E" stroke-width="18" paint-order="stroke"><text x="16" y="112">WHO'S</text><text x="16" y="230">ASKING</text></g>
  </g>
  <g class="mark" font-size="218"><text x="488" y="221" fill="#1B1B1E" stroke="#1B1B1E" stroke-width="24">?</text><text x="488" y="212" fill="#E4322B" stroke="#1B1B1E" stroke-width="18" paint-order="stroke">?</text></g>
</svg>`;

/** Returns the picture. `alert` is the big red button, it sits on the painted desk. */
export function homeArt(alert: HTMLElement): HTMLElement {
  const canvas = el('canvas', 'cam');
  const ctx = canvas.getContext('2d');
  const name = el('b', '');
  const org = el('small', '');
  const list = el('ul', '');
  const stamp = el('b', 'stamped');
  const bubble = el('p', 'says');
  const view = el('div', 'call', canvas, el('div', 'side', el('span', 'live', 'On the line'), name, org, list), stamp);
  const back = el('div', 'art', drawing(BACK));
  const art = el('div', 'art', view, bubble, drawing(FRONT), alert);
  for (const part of [view, bubble]) part.setAttribute('aria-hidden', 'true');
  const wrap = el('div', 'art-frame', back, drawing(LIGHTS), art);

  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let act = -1;
  let shown = '';
  let from = 0;
  let size = '';
  let begun = false;

  function frame(ms: number): void {
    if (wrap.isConnected) begun = true;
    else if (begun) return;
    requestAnimationFrame(frame);
    if (!begun) return;
    const w = wrap.clientWidth;
    const h = wrap.clientHeight;
    const ratio = Math.min(2, devicePixelRatio || 1);
    if (size !== `${w} ${h} ${ratio}`) {
      size = `${w} ${h} ${ratio}`;
      // Upright: only the right part of the desk. Otherwise the whole desk; walls and floor go on forever.
      const scale = w < h ? w / 710 : Math.min(w / 1280, h / 720);
      back.style.transform = art.style.transform = `scale(${scale})`;
      canvas.width = Math.round(214 * scale * ratio);
      canvas.height = Math.round(260 * scale * ratio);
    }
    const now = ms / 1000;
    if (act < 0 || (now - from > T.end && !still.matches)) {
      act = (act + 1) % ACTS.length;
      from = now;
      shown = '';
      const a = ACTS[act]!;
      const p = person(a.who);
      name.textContent = p.name;
      org.textContent = p.org === p.name ? 'Family' : p.org;
      stamp.textContent = a.scam ? 'SCAMMER' : 'REAL';
      stamp.className = `stamped ${a.scam ? 'scam' : 'real'}`;
      list.replaceChildren(...a.checks.map(([text, ok]) => el('li', ok ? 'ok' : 'no', el('i', '', ok ? '✓' : '✗'), text)));
      bubble.classList.remove('in');
      void bubble.offsetWidth;
      bubble.classList.add('in');
    }
    const a = ACTS[act]!;
    const t = still.matches ? T.end : now - from;
    const letters = Math.min(a.says.length, Math.floor(Math.max(0, t - 0.3) * 24));
    const checks = Math.max(0, Math.min(3, 1 + Math.floor((t - T.check) / T.step)));
    const decided = t >= T.stamp;
    /** Only a scammer reaches for the card, and lets go when caught. */
    const reaching = a.scam && t > 0.7 && (still.matches || t < T.stamp + 0.25);
    const key = `${letters} ${checks} ${decided} ${reaching}`;
    if (key !== shown) {
      shown = key;
      // The hidden rest keeps the bubble at its full size while the text is written.
      const rest = el('span', 'rest', a.says.slice(letters));
      bubble.replaceChildren(a.says.slice(0, letters), rest);
      [...list.children].forEach((li, i) => li.classList.toggle('in', i < checks));
      stamp.classList.toggle('in', decided);
      art.classList.toggle('reaching', reaching);
    }
    if (ctx) {
      ctx.setTransform(canvas.width / 214, 0, 0, canvas.height / 260, 0, 0);
      const talking = letters > 0 && letters < a.says.length;
      drawPortrait(ctx, 214, 260, person(a.who).look, {
        time: now, mouth: talking ? Math.abs(Math.sin(now * 13)) * 0.8 : 0,
        mood: decided ? (a.scam ? 'CAUGHT' : 'HAPPY') : 'CALM', since: decided ? t - T.stamp : 0, video: false,
      });
    }
  }
  requestAnimationFrame(frame);
  return wrap;
}
