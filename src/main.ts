import '@fontsource/baloo-2/latin-500.css';
import '@fontsource/baloo-2/latin-800.css';
import '@fontsource/baloo-2/latin-700.css';
import '@fontsource/kalam/latin-700.css';

import { MAX_FRAME_DT, STEP } from './core/config';
import { buildDay } from './core/director';
import { createSim, EMPTY_INPUT, newRun, nextDay, stepSim } from './core/sim';
import type {
  AppState, GameEvent, GoalId, InputFrame, ItemId, RunMode, RunState, SimState, UiFrame, UrlParams,
} from './core/types';
import { createAudio } from './audio/audio';
import { CONTENT, dayConfig } from './data/days';
import { LINES } from './data/lines';
import { createInput } from './input/input';
import { createRenderer } from './render/renderer';
import { addCases, dateKey, openSave, recordBest, recordDaily } from './save/save';
import { copyText, shareText } from './share/share';
import { createScreens, type ScreenId } from './ui/screens';

const LEAK_NAMES: Record<string, ItemId> = {
  card: 'CARD', passbook: 'PASSBOOK', idcard: 'IDCARD', contacts: 'CONTACTS',
};

function readParams(search: string): UrlParams {
  const q = new URLSearchParams(search);
  const day = /^\d{1,2}$/.test(q.get('day') ?? '') ? Number(q.get('day')) : 0;
  const seed = q.get('seed') ?? '';
  const leaks = (q.get('leak') ?? '').split(',')
    .map((s) => LEAK_NAMES[s.trim().toLowerCase()])
    .filter((x): x is ItemId => x !== undefined);
  return {
    day: day >= 1 ? day : null,
    seed: /^[A-Za-z0-9-]{1,32}$/.test(seed) ? seed : null,
    leaks,
    debug: q.get('debug') === '1',
  };
}

function randomSeed(): string {
  const a = crypto.getRandomValues(new Uint32Array(2));
  return `${a[0]!.toString(36)}${a[1]!.toString(36)}`;
}

function element<T extends HTMLElement>(selector: string): T {
  const el = document.querySelector<T>(selector);
  if (!el) throw new Error(`Missing element ${selector}`);
  return el;
}

const canvas = element<HTMLCanvasElement>('#game');
const params = readParams(location.search);
/** Test runs only: ?debug=1&speed=3 plays faster. */
const speed = params.debug ? Math.min(4, Math.max(1, Number(new URLSearchParams(location.search).get('speed')) || 1)) : 1;
const save = openSave();
const audio = createAudio();
const renderer = createRenderer(canvas);
const motionQuery = matchMedia('(prefers-reduced-motion: reduce)');

let app: AppState = 'TITLE';
let sim: SimState | null = null;
let authoredDay = false;
let afterCases: 'TITLE' | 'CLEANED_OUT' = 'TITLE';
/** Start the Daily Desk instead of a normal Run once the Promise was read. */
let pendingMode: RunMode = 'NORMAL';
let paused: string | null = null;
let shareNote = 0;
let last = performance.now();
let acc = 0;
let lastFrame: InputFrame = EMPTY_INPUT;
let fps = 60;

const input = createInput(canvas, () => renderer.viewport(), {
  onMute: toggleMute,
  onAnyInput: () => {
    audio.unlock();
    if (paused !== null && pauseReason() === null) {
      paused = null;
      last = performance.now();
      acc = 0;
      audio.resume();
      return true;
    }
    return paused !== null;
  },
});

const screens = createScreens(element('#screens'), {
  onStart: () => begin('NORMAL'),
  onDaily: () => begin('DAILY'),
  onCaseFiles: () => { afterCases = 'TITLE'; showScreen('CASE_FILES'); },
  onGoal: (goal) => {
    save.update({ goal, promiseSeen: true });
    startRun(pendingMode);
  },
  onBack: () => {
    if (app === 'CASE_FILES' && afterCases === 'CLEANED_OUT' && sim) enterGame('CLEANED_OUT');
    else showScreen('TITLE');
  },
  onToggleMute: toggleMute,
});

function toggleMute(): void {
  const muted = !save.data.muted;
  save.update({ muted });
  audio.setMuted(muted);
  if (isScreen(app)) showScreen(app);
}

function isScreen(s: AppState): s is ScreenId {
  return s === 'TITLE' || s === 'PROMISE' || s === 'CASE_FILES';
}

function showScreen(id: ScreenId): void {
  app = id;
  input.cancel();
  input.setEnabled(false);
  screens.show(id, { save: save.data, today: dateKey(new Date()) });
}

function enterGame(state: AppState): void {
  app = state;
  screens.hide();
  input.setEnabled(true);
  last = performance.now();
  acc = 0;
}

function begin(mode: RunMode): void {
  audio.unlock();
  pendingMode = mode;
  if (save.data.promiseSeen) startRun(mode);
  else showScreen('PROMISE');
}

function startRun(mode: RunMode): void {
  const seed = mode === 'DAILY' ? dateKey(new Date()) : randomSeed();
  startDay(newRun({ mode, seed, practice: false, goal: save.data.goal }), mode === 'NORMAL' && !save.data.day1Done);
}

function startPractice(goal: GoalId): void {
  const run = newRun({
    mode: 'NORMAL', seed: params.seed ?? randomSeed(), practice: true, goal,
    day: params.day ?? 1, leaks: params.leaks,
  });
  startDay(run, params.day === 1 && params.seed === null);
}

function startDay(run: RunState, authored: boolean): void {
  authoredDay = authored && run.day === 1;
  const plan = buildDay({ run, config: dayConfig(run.day), content: CONTENT, authored: authoredDay });
  sim = createSim(run, plan);
  enterGame('DAY_INTRO');
}

function onEvents(events: readonly GameEvent[]): void {
  for (const e of events) {
    if (!sim) return;
    switch (e.type) {
      case 'DAY_STARTED':
        app = 'PLAYING';
        break;
      case 'CASES_UNLOCKED':
        save.update({ cases: addCases(save.data, e.types).cases });
        break;
      case 'DAY_ENDED': {
        app = e.reason === 'DAY_DONE' ? 'RECAP' : 'CLEANED_OUT';
        const run = sim.run;
        save.update(recordBest(save.data, run));
        if (authoredDay && e.reason === 'DAY_DONE' && !run.practice) save.update({ day1Done: true });
        if (run.mode === 'DAILY' && !run.practice && e.reason !== 'DAY_DONE') save.update(recordDaily(save.data, run));
        break;
      }
      case 'PANEL_BUTTON':
        if (e.id === 'NEXT_DAY') startDay(nextDay(sim.run), false);
        else if (e.id === 'PLAY_AGAIN') startRun('NORMAL');
        else if (e.id === 'CASE_FILES') { afterCases = 'CLEANED_OUT'; showScreen('CASE_FILES'); }
        else if (e.id === 'TITLE') showScreen('TITLE');
        else if (e.id === 'SHARE') share(sim.run);
        break;
      default:
        break;
    }
  }
}

function share(run: RunState): void {
  const url = `${location.origin}${location.pathname}`;
  void copyText(shareText(run, url)).then((ok) => { shareNote = ok ? 2.5 : 0; });
}

function pauseReason(): string | null {
  if (isScreen(app)) return null;
  if (window.innerHeight > window.innerWidth) return LINES.portrait;
  return document.hidden ? LINES.paused : null;
}

function checkPause(): void {
  const reason = pauseReason();
  if (reason !== null) {
    if (paused === null) { input.cancel(); audio.suspend(); }
    paused = reason;
  } else if (paused !== null) {
    paused = LINES.paused;
  }
}

function debugLines(s: SimState): string[] {
  const t = s.target === null ? '-' : s.target.kind === 'CONTACT' ? `#${s.target.contactId}` : 'INSIDE_JOB';
  return [
    `${Math.round(fps)} fps  ${s.status}  ${s.clock.toFixed(1)} s  target ${t}`,
    ...s.contacts.map((c) => `#${c.id} ${c.secret.truth} ${c.phase} ${c.outcome ?? ''} ${c.name}`),
  ];
}

function frame(now: number): void {
  requestAnimationFrame(frame);
  const raw = (now - last) / 1000;
  last = now;
  if (isScreen(app) || !sim) return;

  fps += (1 / Math.max(raw, 0.001) - fps) * 0.05;
  if (shareNote > 0) shareNote -= raw;

  if (paused === null) {
    acc += Math.min(MAX_FRAME_DT, raw) * speed;
    let first = true;
    while (acc >= STEP && sim && !isScreen(app)) {
      const current: SimState = sim;
      if (first) lastFrame = input.take();
      const step = stepSim(current, first ? lastFrame : { actions: [], hover: lastFrame.hover, compact: lastFrame.compact }, STEP);
      first = false;
      acc -= STEP;
      sim = step.state;
      if (step.events.length > 0) {
        renderer.handle(step.events, sim);
        audio.handle(step.events, sim);
        onEvents(step.events);
        // A panel button may have replaced the Day: leave the rest of the frame to it.
        if (sim !== step.state) break;
      }
    }
  }
  if (!sim || isScreen(app)) return;

  const ui: UiFrame = {
    time: now / 1000,
    reducedMotion: motionQuery.matches,
    muted: save.data.muted,
    overlay: paused ?? (shareNote > 0 ? 'Copied. Paste it to someone you care about.' : null),
    goalLabel: LINES.goals[sim.run.goal],
    debugLines: params.debug ? debugLines(sim) : null,
  };
  renderer.draw(sim, ui);
}

async function loadFonts(): Promise<void> {
  const wanted = ['500 16px "Baloo 2"', '700 16px "Baloo 2"', '800 16px "Baloo 2"', '700 16px "Kalam"'];
  const timeout = new Promise<void>((done) => { setTimeout(done, 1500); });
  await Promise.race([Promise.all(wanted.map((f) => document.fonts.load(f))).then(() => undefined), timeout]);
}

async function boot(): Promise<void> {
  audio.setMuted(save.data.muted);
  addEventListener('resize', () => { renderer.resize(); checkPause(); });
  document.addEventListener('visibilitychange', checkPause);
  addEventListener('pointerdown', () => audio.unlock());
  try {
    await loadFonts();
  } catch {
    // The system font is used instead.
  }
  renderer.resize();
  if (params.debug) Object.defineProperty(window, '__game', { get: () => ({ app, sim }) });
  if (params.day !== null || params.seed !== null || params.leaks.length > 0) startPractice(save.data.goal);
  else showScreen('TITLE');
  checkPause();
  requestAnimationFrame((t) => { last = t; frame(t); });
}

void boot();
