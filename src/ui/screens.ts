// file: src/ui/screens.ts
import './ui.css';
import type { CaseFile, GoalId, SaveData } from '../core/types';
import { CASES, CASE_ORDER } from '../data/cases';
import { LINES, SCREENS } from '../data/lines';
import { homeArt, LOGO } from './home';

export interface ScreenHandlers {
  onStart(): void;
  onDaily(): void;
  onCaseFiles(): void;
  onGoal(goal: GoalId): void;
  onBack(): void;
  onContinue(): void;
  onSettings(): void;
  onHowTo(): void;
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

const PLAY = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" stroke="currentColor" stroke-width="3" stroke-linejoin="round" d="M7 5L19 12L7 19z"/></svg>';
const HELP = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M8 9a4 4 0 1 1 5.6 3.7C12.4 13.300 12 14 12 15.200M12 19.500V19.600"/></svg>';
const STAR = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path fill="#E9B44C" stroke="#1B1B1E" stroke-width="2" stroke-linejoin="round" d="M12 3l2.700 5.700 6.300.8-4.600 4.300 1.200 6.200L12 17l-5.600 3 1.200-6.200L3 9.500l6.300-.8z"/></svg>';

// ---------- Screens ----------
export function createScreens(root: HTMLElement, h: ScreenHandlers): Screens {
  let current: ScreenId | null = null;

  const heading = (className: string, text: string) => {
    const node = el('h1', className, text);
    node.tabIndex = -1;
    return node;
  };
  const backButton = () => button('btn quiet', h.onBack, SCREENS.back);

  function titleScreen({ save, today, running }: ScreenData): HTMLElement {
    const start = running
      ? button('btn main', h.onContinue, drawing(PLAY), el('span', '', `Continue ${running.title}`, el('small', '', running.note)))
      : button('btn main', h.onStart, drawing(PLAY), 'Start');
    const opened = CASE_ORDER.filter((type) => save.cases.includes(type)).length;
    const bar = el('i', 'bar');
    bar.style.setProperty('--at', `${(opened / CASE_ORDER.length) * 100}%`);
    const more = el('div', 'row',
      button('btn', h.onCaseFiles, SCREENS.cases, el('small', '', fill(SCREENS.casesCount, 'n', opened)), bar));
    if (save.day1Done) {
      const d = save.daily;
      const note = d.lastDate === today ? fill(SCREENS.dailyStreak, 'n', d.dailyStreak) : 'Same for everyone';
      more.prepend(button('btn', h.onDaily, SCREENS.daily, el('small', '', note)));
    }
    if (running) more.prepend(button('btn', h.onStart, 'New game', el('small', '', 'From Day 1')));

    // An extra way to start for everyone who cannot resist it. Keyboards and screen readers have Start.
    const alert = button('alert', running ? h.onContinue : h.onStart, drawing(ALERT_FACE), el('span', 'plate', 'SCAMMER ALERT'));
    alert.tabIndex = -1;
    alert.setAttribute('aria-hidden', 'true');

    const logo = heading('logo', '');
    logo.setAttribute('aria-label', SCREENS.title);
    logo.append(drawing(LOGO));
    const foot = el('div', 'foot',
      button('pill', h.onHowTo, drawing(HELP), 'How to play'),
      button('pill', h.onSettings, drawing(GEAR), SCREENS.settings));
    if (save.bestDays > 0) {
      foot.append(el('p', 'best', drawing(STAR), `${fillDays(SCREENS.best, save.bestDays)}, ${save.bestPoints.toLocaleString('en-IN')} points`));
    }
    return el('main', 'screen title',
      homeArt(alert),
      el('section', 'panel',
        logo,
        el('p', 'lead', 'Your phone is ringing. Talk to them, check the details, catch the scammer.'),
        start,
        more,
        foot,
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
