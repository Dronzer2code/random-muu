// file: src/ui/screens.ts
import './ui.css';
import type { CaseFile, GoalId, SaveData } from '../core/types';
import { CASES, CASE_ORDER } from '../data/cases';
import { LINES, SCREENS } from '../data/lines';

export interface ScreenHandlers {
  onStart(): void;
  onDaily(): void;
  onCaseFiles(): void;
  onGoal(goal: GoalId): void;
  onBack(): void;
  onContinue(): void;
  onSettings(): void;
}
export type ScreenId = 'TITLE' | 'PROMISE' | 'CASE_FILES';
export interface ScreenData {
  save: Readonly<SaveData>;
  /** Local date YYYY-MM-DD, to show today's Daily Desk result. */
  today: string;
  /** A game that can go on, for example "Day 2" and "Caller 3 of 5". */
  running: { title: string; note: string } | null;
}
export interface Screens {
  show(id: ScreenId, data: ScreenData): void;
  hide(): void;
}

const GOALS: readonly GoalId[] = [0, 1, 2, 3];

// ---------- Helpers ----------
export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K, className: string, ...children: (Node | string)[]
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  node.append(...children);
  return node;
}

export function button(className: string, onClick: () => void, ...children: (Node | string)[]): HTMLButtonElement {
  const node = el('button', className, ...children);
  node.type = 'button';
  node.addEventListener('click', onClick);
  return node;
}

/** Fixed drawings from this file only, never player or content text. */
export function drawing(svg: string): Element {
  const holder = document.createElement('template');
  holder.innerHTML = svg;
  return holder.content.firstElementChild ?? document.createElement('span');
}

const fill = (text: string, key: string, n: number) => text.replace(`{${key}}`, String(n));
const fillDays = (text: string, days: number) => fill(days === 1 ? text.replace('Days', 'Day') : text, 'days', days);

// ---------- Drawings ----------
type Limb = readonly [path: string, width: number];
const HAND: readonly Limb[] = [
  ['M884 370V430C880 510 838 520 826 566', 50],
  ['M823 572L818 596', 60],
  ['M799 606L780 652', 17], ['M812 614L802 668', 17], ['M826 614L826 667', 17], ['M840 607L847 649', 17],
  ['M844 578L874 612', 19],
];
const SLEEVE: readonly Limb[] = [['M884 370V430C882 480 862 502 846 522', 72]];

const limbs = (parts: readonly Limb[], color: string, extra = 0) =>
  parts.map(([d, w]) => `<path d="${d}" stroke="${color}" stroke-width="${w + extra}"/>`).join('');
/** Cut-paper edge: paper rim, ink line, then the color. The parts join into one shape. */
const cutPaper = (parts: readonly Limb[], color: string) =>
  limbs(parts, '#FFF8E7', 14) + limbs(parts, '#1B1B1E', 8) + limbs(parts, color);

/** The evening desk behind the title card. The right side is always visible. */
const DESK_SCENE = `
<svg class="scene" viewBox="0 0 1280 720" preserveAspectRatio="xMaxYMax slice" aria-hidden="true">
  <defs><radialGradient id="lamp"><stop stop-color="#FFE3A3" stop-opacity=".55"/><stop offset="1" stop-color="#FFE3A3" stop-opacity="0"/></radialGradient>
    <clipPath id="exit"><path d="M600 400H1280V720H600z"/></clipPath></defs>
  <path fill="#E9B44C" d="M0 0H1280V404H0z"/>
  <path fill="#8A4B2A" d="M0 400H1280V424H0z"/>
  <path fill="#1F5C4D" d="M0 424H1280V720H0z"/>
  <path fill="none" stroke="#FFF8E7" stroke-opacity=".16" stroke-width="2" stroke-dasharray="10 8" d="M0 442H1280"/>
  <circle cx="860" cy="250" r="430" fill="url(#lamp)"/>
  <g stroke="#1B1B1E" stroke-width="4" stroke-linejoin="round">
    <path fill="#F2C48D" d="M1000 70H1210V270H1000z"/>
    <path fill="#FFF8E7" stroke="none" d="M1062 232a42 42 0 0 1 84 0z"/>
    <path fill="#3E5063" stroke="none" d="M1002 268V226H1046V240H1088V212H1130V236H1166V220H1208V268z"/>
    <path fill="none" stroke="#1B1B1E" stroke-width="18" d="M1000 70H1210V270H1000zM1105 70V270"/>
    <path fill="none" stroke="#8A4B2A" stroke-width="11" d="M1000 70H1210V270H1000zM1105 70V270"/>
  </g>
  <g stroke="#1B1B1E" stroke-width="4" stroke-linejoin="round">
    <g fill="#2F7D4F">
      <ellipse cx="1226" cy="322" rx="10" ry="34"/>
      <ellipse cx="1204" cy="334" rx="10" ry="32" transform="rotate(-38 1204 334)"/>
      <ellipse cx="1248" cy="334" rx="10" ry="32" transform="rotate(38 1248 334)"/>
    </g>
    <path fill="#8A4B2A" d="M1200 358H1252L1244 412H1208z"/>
    <rect x="726" y="222" width="316" height="208" rx="14" fill="#1B1B1E"/>
    <rect x="740" y="236" width="288" height="180" rx="6" fill="#FFF8E7"/>
    <path fill="#5B6470" d="M700 428H1068L1080 454Q1080 462 1070 462H698Q688 462 688 454z"/>
  </g>
  <g fill="none" stroke="#1B1B1E" stroke-width="6" stroke-linecap="round" stroke-opacity=".8">
    <path d="M764 268H856"/><path stroke-opacity=".3" d="M764 294H930M764 316H900"/>
  </g>
  <g transform="rotate(-5 776 660)" stroke="#1B1B1E" stroke-width="4">
    <rect x="708" y="620" width="136" height="84" rx="10" fill="#E9B44C"/>
    <path fill="#1B1B1E" d="M708 640H844V656H708z"/>
    <rect x="722" y="670" width="26" height="20" rx="4" fill="#B8BDC4" stroke-width="3"/>
  </g>
  <rect x="826" y="386" width="116" height="22" rx="8" fill="#1B1B1E"/>
  <g clip-path="url(#exit)"><g class="reach" fill="none" stroke-linecap="round" stroke-linejoin="round">
    ${cutPaper(HAND, '#B9774A')}${cutPaper(SLEEVE, '#C9772E')}
    <path stroke="#8A4B2A" stroke-width="14" stroke-linecap="butt" d="M812 500L872 548"/>
  </g></g>
  <g stroke="#1B1B1E" stroke-width="4" stroke-linejoin="round">
    <ellipse cx="958" cy="640" rx="38" ry="11" fill="#FFF8E7"/>
    <path fill="#B5713A" d="M934 580H982L976 638H940z"/>
  </g>
  <g class="steam" fill="none" stroke="#FFF8E7" stroke-width="4" stroke-linecap="round">
    <path d="M950 566c-8-14 8-22 0-38"/><path d="M968 566c-8-14 8-22 0-38"/>
  </g>
</svg>`;

const ALERT_FACE = `
<svg viewBox="0 0 200 200" aria-hidden="true">
  <circle cx="100" cy="106" r="92" fill="#1B1B1E" stroke="#FFF8E7" stroke-width="5"/>
  <g class="cap">
    <circle cx="100" cy="98" r="80" fill="#E4322B" stroke="#1B1B1E" stroke-width="5"/>
    <path d="M44 72a62 62 0 0 1 34-32" fill="none" stroke="#FFF8E7" stroke-width="8" stroke-linecap="round"/>
    <g fill="none" stroke="#FFF8E7" stroke-width="13" stroke-linecap="round">
      <path d="M79 102V74M94 100V62M109 100V64M124 104V76M72 124L58 106"/>
      <path stroke-width="42" stroke-linejoin="round" d="M94 118H109V124H94z"/>
    </g>
  </g>
</svg>`;

const GEAR = `
<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round">
  <path d="M4 7H12M18 7H20M4 17H6M12 17H20"/><circle cx="15" cy="7" r="2.8"/><circle cx="9" cy="17" r="2.8"/>
</svg>`;

// ---------- Screens ----------
export function createScreens(root: HTMLElement, h: ScreenHandlers): Screens {
  let current: ScreenId | null = null;

  const heading = (className: string, text: string) => {
    const node = el('h1', className, text);
    node.tabIndex = -1;
    return node;
  };
  const settingsButton = () => button('btn quiet', h.onSettings, drawing(GEAR), SCREENS.settings);
  const backButton = () => button('btn quiet', h.onBack, SCREENS.back);

  function titleScreen({ save, today, running }: ScreenData): HTMLElement {
    const start = running
      ? button('btn main', h.onContinue, `Continue ${running.title}`, el('small', '', running.note))
      : button('btn main', h.onStart, 'Start');
    const opened = CASE_ORDER.filter((type) => save.cases.includes(type)).length;
    const cases = button('btn', h.onCaseFiles, SCREENS.cases, el('small', '', fill(SCREENS.casesCount, 'n', opened)));
    const more = el('div', 'row', cases);
    if (save.day1Done) {
      const d = save.daily;
      const note = d.lastDate === today
        ? fill(SCREENS.dailyStreak, 'n', d.dailyStreak)
        : 'Same desk for everyone';
      more.prepend(button('btn', h.onDaily, SCREENS.daily, el('small', '', note)));
    }
    if (running) more.prepend(button('btn', h.onStart, 'New game', el('small', '', 'From Day 1')));
    const best = save.bestDays > 0
      ? `${fillDays(SCREENS.best, save.bestDays)}, ${save.bestPoints.toLocaleString('en-IN')} points`
      : 'Your chai is still warm.';

    // An extra way to start for everyone who cannot resist it. Keyboards and screen readers have Start.
    const alert = button('alert', running ? h.onContinue : h.onStart, drawing(ALERT_FACE), el('span', 'plate', 'SCAMMER ALERT'));
    alert.tabIndex = -1;
    alert.setAttribute('aria-hidden', 'true');

    return el('main', 'screen title',
      drawing(DESK_SCENE),
      alert,
      el('section', 'card',
        heading('logo', SCREENS.title),
        el('p', 'lead', 'Talk to them. Check the details. Real, or a scammer?'),
        start,
        more,
        el('div', 'foot', settingsButton(), el('p', 'note', best)),
      ),
    );
  }

  function promiseScreen(): HTMLElement {
    const goals = GOALS.map((id) => button('btn', () => h.onGoal(id), LINES.goals[id]));
    return el('main', 'screen promise',
      el('section', 'card',
        heading('kicker', 'Our Promise'),
        el('blockquote', 'pledge',
          el('p', '', LINES.promise),
          el('footer', '', 'Signed, the game'),
        ),
        el('h2', '', SCREENS.goalQuestion),
        el('div', 'goals', ...goals),
        el('div', 'foot', backButton()),
      ),
    );
  }

  function openCase(c: CaseFile): void {
    const dialog = el('dialog', 'card case');
    const title = el('h2', '', c.title);
    title.id = 'case-title';
    dialog.setAttribute('aria-labelledby', title.id);
    const labels = SCREENS.caseLabels;
    const part = (name: string, text: string) => el('div', '', el('dt', '', name), el('dd', '', text));
    dialog.append(
      title,
      el('dl', '', part(labels.how, c.how), part(labels.tell, c.tell), part(labels.todo, c.todo)),
      button('btn main', () => dialog.close(), 'Close'),
    );
    // A click on the backdrop has the dialog itself as its target.
    dialog.addEventListener('click', (e) => {
      if (e.target !== dialog) return;
      const r = dialog.getBoundingClientRect();
      const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
      if (!inside) dialog.close();
    });
    dialog.addEventListener('close', () => dialog.remove());
    root.append(dialog);
    dialog.showModal();
  }

  function caseScreen({ save }: ScreenData): HTMLElement {
    const folders = CASE_ORDER.map((type, i) => {
      const label = el('span', 'tab', `No. ${i + 1}`);
      if (!save.cases.includes(type)) {
        return el('li', '', el('div', 'folder blank', label, el('span', 'name', SCREENS.caseLocked)));
      }
      const c = CASES[type];
      return el('li', '', button('folder', () => openCase(c), label, el('span', 'name', c.title)));
    });
    const opened = folders.filter((f) => f.querySelector('button')).length;
    return el('main', 'screen cases',
      el('header', '',
        backButton(),
        heading('', SCREENS.cases),
        el('p', 'note', opened > 0 ? fill(SCREENS.casesCount, 'n', opened) : SCREENS.casesEmpty),
      ),
      el('ul', 'grid', ...folders),
      el('footer', 'help', el('p', '', SCREENS.report), el('p', '', SCREENS.footer)),
    );
  }

  return {
    show(id, data) {
      const again = id === current;
      const buttons = () => [...root.querySelectorAll('button')];
      const focused = again ? buttons().findIndex((b) => b === document.activeElement) : -1;
      const scroll = again ? root.scrollTop : 0;

      root.replaceChildren(
        id === 'TITLE' ? titleScreen(data) : id === 'PROMISE' ? promiseScreen() : caseScreen(data),
      );
      root.hidden = false;
      root.scrollTop = scroll;
      if (focused >= 0) buttons()[focused]?.focus();
      else if (!again && current !== null) root.querySelector('h1')?.focus();
      current = id;
    },
    hide() {
      root.hidden = true;
      root.replaceChildren();
      current = null;
    },
  };
}
