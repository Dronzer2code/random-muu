// The menu: pauses the talk, holds the settings and the ways out. Also opens as "Settings" on the home screen.
import type { SaveData, Volume } from '../core/types';
import { button, drawing, el } from './screens';

export interface MenuHandlers {
  onRestart(): void;
  onHome(): void;
  onMute(muted: boolean): void;
  onVolume(volume: Volume): void;
  /** Lets the player hear the new volume. */
  onTry(kind: keyof Volume): void;
  onClose(): void;
}
export interface MenuData {
  save: Readonly<SaveData>;
  /** Opens only the rules. */
  how: boolean;
  /** null: opened from the home screen. */
  game: { where: string; restart: boolean } | null;
}
export interface Menu { open(data: MenuData): void; close(): void; isOpen(): boolean }

const STEPS = [
  ['Answer', 'Pick up the phone or open the laptop. There is no clock.'],
  ['Ask', 'What is my order ID? Which branch? What do you need from me?'],
  ['Compare', 'Check every answer with your passbook, cards, contacts and laptop.'],
  ['Decide', "All right: IT'S REAL. One wrong detail, or no answer: SCAMMER ALERT."],
  ['Fooled?', 'Dial 1930 on the phone to get part of the money back.'],
] as const;

const symbol = (d: string) => drawing(`<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`);

export function createMenu(root: HTMLElement, h: MenuHandlers): Menu {
  let dialog: HTMLDialogElement | null = null;

  function toggle(label: string, on: boolean, change: (on: boolean) => void): [HTMLElement, HTMLInputElement] {
    const input = el('input', 'switch');
    input.type = 'checkbox';
    input.checked = on;
    input.addEventListener('change', () => change(input.checked));
    return [el('label', 'setting', el('span', '', label), input), input];
  }

  function settings(save: Readonly<SaveData>): HTMLElement {
    const volume = { ...save.volume };
    const [soundRow, soundSwitch] = toggle('Sound', !save.muted, (on) => { h.onMute(!on); if (on) h.onTry('effects'); });
    const slider = (label: string, kind: keyof Volume) => {
      const input = el('input', 'slider');
      const value = el('output', '', `${volume[kind]}`);
      input.type = 'range';
      input.min = '0';
      input.max = '100';
      input.step = '5';
      input.value = String(volume[kind]);
      const paint = () => input.style.setProperty('--at', `${volume[kind]}%`);
      paint();
      input.addEventListener('input', () => {
        volume[kind] = Number(input.value);
        value.textContent = input.value;
        paint();
        h.onVolume({ ...volume });
        if (!soundSwitch.checked && volume[kind] > 0) { soundSwitch.checked = true; h.onMute(false); }
      });
      input.addEventListener('change', () => h.onTry(kind));
      return el('label', 'setting', el('span', '', label), input, value);
    };
    const rows = [soundRow, slider('Voices', 'voice'), slider('Effects', 'effects')];
    if (document.fullscreenEnabled) {
      const [row, full] = toggle('Full screen', document.fullscreenElement !== null, (on) => {
        const done = on ? document.documentElement.requestFullscreen() : document.exitFullscreen();
        done.catch(() => { full.checked = document.fullscreenElement !== null; });
      });
      rows.push(row);
    }
    return el('section', 'settings', ...rows);
  }

  function howTo(back: () => void, label: string): HTMLElement {
    return el('section', 'how',
      el('ol', '', ...STEPS.map(([name, text]) => el('li', '', el('b', '', name), el('span', '', text)))),
      button('btn main', back, label));
  }

  return {
    open(data) {
      if (dialog) return;
      const box = el('dialog', 'card menu');
      const title = el('h2', '');
      title.id = 'menu-title';
      box.setAttribute('aria-labelledby', title.id);
      const body = el('div', 'body');
      const close = button('close', () => box.close(), symbol('M6 6l12 12M18 6L6 18'));
      close.setAttribute('aria-label', 'Close');
      const { game } = data;
      const settingsPart = settings(data.save);
      const leave = (then: () => void) => () => { box.close(); then(); };

      const showMain = () => {
        title.textContent = game ? 'Paused' : 'Settings';
        const ways = el('section', 'ways');
        if (game) ways.append(button('btn main', () => box.close(), 'Continue'));
        ways.append(button('btn', showHow, 'How to play'));
        if (game?.restart) ways.append(button('btn', leave(h.onRestart), 'Restart this day'));
        if (game) ways.append(button('btn', leave(h.onHome), 'Home screen'));
        else ways.append(button('btn main', () => box.close(), 'Done'));
        body.replaceChildren(ways, settingsPart);
        body.className = 'body';
      };
      const showHow = () => {
        title.textContent = 'How to play';
        body.replaceChildren(data.how ? howTo(() => box.close(), 'Got it') : howTo(showMain, 'Back'));
        body.className = 'body one';
        body.querySelector('button')?.focus();
      };
      if (data.how) showHow(); else showMain();
      box.append(el('header', '', title, el('p', '', game?.where ?? ''), close), body);
      box.addEventListener('click', (e) => { if (e.target === box) box.close(); });
      box.addEventListener('close', () => { box.remove(); dialog = null; h.onClose(); });
      dialog = box;
      root.append(box);
      box.showModal();
      box.querySelector<HTMLElement>('.btn.main')?.focus({ preventScroll: true });
    },
    close() { dialog?.close(); },
    isOpen: () => dialog !== null,
  };
}
