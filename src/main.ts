import '@fontsource/baloo-2/latin-500.css';
import '@fontsource/baloo-2/latin-800.css';
import '@fontsource/baloo-2/latin-700.css';
import '@fontsource/kalam/latin-700.css';

import { LINES } from './data/lines';
import { addCases, dateKey, openSave, recordBest, recordDaily } from './save/save';
import { copyText, shareText } from './share/share';
import { person } from './talk/people';
import { newGame, nextDay, type Game } from './talk/game';
import { drawRoom, drawSteam, setGoalLabel, VIEW_H, VIEW_W } from './talk/scene';
import { createSound, type Speech } from './talk/sound';
import { createStage } from './talk/stage';
import type { GoalId, RunResult } from './core/types';
import { createMenu } from './ui/menu';
import { createScreens, type ScreenId } from './ui/screens';

function element<T extends HTMLElement>(selector: string): T {
  const el = document.querySelector<T>(selector);
  if (!el) throw new Error(`Missing element ${selector}`);
  return el;
}

const query = new URLSearchParams(location.search);
const wantedDay = /^\d{1,2}$/.test(query.get('day') ?? '') ? Math.max(1, Number(query.get('day'))) : null;
const wantedSeed = /^[A-Za-z0-9-]{1,32}$/.test(query.get('seed') ?? '') ? query.get('seed') : null;

const canvas = element<HTMLCanvasElement>('#game');
const save = openSave();
const sound = createSound();
const still = matchMedia('(prefers-reduced-motion: reduce)');

let game: Game | null = null;
/** The desk as it was in the morning, for "Restart this day". */
let morning: Game | null = null;
let mode: RunResult['mode'] = 'NORMAL';
let practice = false;
let screen: ScreenId | 'PLAY' = 'TITLE';
let casesFrom: ScreenId | 'PLAY' = 'TITLE';

const randomSeed = () => crypto.getRandomValues(new Uint32Array(2)).join('-');
const today = () => dateKey(new Date());
const result = (g: Game): RunResult => ({
  mode, seed: mode === 'DAILY' ? g.seed : '', practice, points: g.points,
  daysSurvived: g.phase === 'REPORT' ? g.day : g.day - 1,
});

const stage = createStage(element('#stage'), sound, {
  onNextDay() {
    if (!game) return;
    if (mode === 'DAILY') { show('TITLE'); return; }
    nextDay(game);
    begin(game);
  },
  onNewGame() { startNormal(); },
  onCases() { casesFrom = 'PLAY'; show('CASE_FILES'); },
  onTitle() { show('TITLE'); },
  onMute() { setMuted(!save.data.muted); },
  onMenu() { openMenu(); },
  onShare(done) {
    if (!game) return;
    void copyText(shareText(game, mode, `${location.origin}${location.pathname}`)).then(done);
  },
  onDayEnd() {
    if (!game) return;
    save.update({ cases: addCases(save.data, game.cases).cases });
    if (practice) return;
    if (mode === 'DAILY') save.update(recordDaily(save.data, result(game)));
    else {
      save.update(recordBest(save.data, result(game)));
      if (game.phase === 'REPORT') save.update({ day1Done: true });
    }
  },
});

const screens = createScreens(element('#screens'), {
  onStart() { sound.unlock(); if (save.data.promiseSeen) startNormal(); else show('PROMISE'); },
  onDaily() { sound.unlock(); practice = false; start(newGame(today(), false, 5), 'DAILY'); },
  onContinue() {
    sound.unlock();
    if (!game) return;
    if (game.phase === 'REPORT') { nextDay(game); begin(game); } else play();
  },
  onSettings() { sound.unlock(); openMenu(); },
  onHowTo() { sound.unlock(); openMenu(true); },
  onCaseFiles() { casesFrom = 'TITLE'; show('CASE_FILES'); },
  onGoal(goal: GoalId) { save.update({ goal, promiseSeen: true }); startNormal(); },
  onBack() {
    if (screen === 'CASE_FILES' && casesFrom === 'PLAY') play();
    else show('TITLE');
  },
});

let sample: Speech | null = null;
const menu = createMenu(element('#app'), {
  onRestart() { if (morning) begin(structuredClone(morning)); },
  onHome() { show('TITLE'); },
  onMute: setMuted,
  onVolume(volume) { save.update({ volume }); sound.setVolume(volume); },
  onTry(kind) {
    sample?.stop();
    sample = null;
    if (kind === 'effects') { sound.play('good'); return; }
    const dev = person('COURIER');
    sample = sound.say(dev.voice, dev.real.hello, () => { sample = null; });
  },
  onClose() {
    sample?.stop();
    sample = null;
    if (screen === 'PLAY') stage.resume();
  },
});
function openMenu(how = false): void {
  const playing = screen === 'PLAY' && game !== null;
  if (playing) stage.pause();
  menu.open({
    save: save.data,
    how,
    game: playing ? { where: whereIs(game!), restart: mode === 'NORMAL' && game!.phase !== 'REPORT' && game!.phase !== 'BROKE' } : null,
  });
}
const whereIs = (g: Game) => (g.phase === 'REPORT' || g.phase === 'BROKE' ? `Day ${g.day}` : `Day ${g.day}, caller ${g.index + 1} of ${g.visits.length}`);
/** The game that "Continue" on the home screen goes back to. */
function running(): { title: string; note: string } | null {
  if (!game || game.phase === 'BROKE') return null;
  if (game.phase === 'REPORT') return mode === 'DAILY' ? null : { title: `Day ${game.day + 1}`, note: `Day ${game.day} is done` };
  return { title: mode === 'DAILY' ? 'Daily Desk' : `Day ${game.day}`, note: `Caller ${game.index + 1} of ${game.visits.length}` };
}
function setMuted(muted: boolean): void {
  save.update({ muted });
  sound.setMuted(muted);
  stage.setMuted(muted);
}
function show(id: ScreenId): void {
  screen = id;
  stage.hide();
  screens.show(id, { save: save.data, today: today(), running: running() });
}
function play(): void {
  screen = 'PLAY';
  screens.hide();
  stage.show();
}
function start(g: Game, m: RunResult['mode']): void {
  mode = m;
  setGoalLabel(LINES.goals[save.data.goal]);
  begin(g);
}
function begin(g: Game): void {
  game = g;
  morning = structuredClone(g);
  screen = 'PLAY';
  screens.hide();
  stage.start(g);
}
function startNormal(): void {
  practice = false;
  start(newGame(randomSeed(), !save.data.day1Done), 'NORMAL');
}

// ---------- Picture ----------
const room = document.createElement('canvas');
let scale = 1;
let left = 0;
let top_ = 0;
function resize(): void {
  const w = Math.max(1, innerWidth);
  const h = Math.max(1, innerHeight);
  const dpr = Math.min(2, devicePixelRatio || 1);
  canvas.width = room.width = Math.round(w * dpr);
  canvas.height = room.height = Math.round(h * dpr);
  scale = Math.min(w / VIEW_W, h / VIEW_H);
  left = (w - VIEW_W * scale) / 2;
  top_ = (h - VIEW_H * scale) / 2;
  const c = room.getContext('2d', { alpha: false, willReadFrequently: true });
  if (c) { c.setTransform(scale * dpr, 0, 0, scale * dpr, left * dpr, top_ * dpr); drawRoom(c); }
  stage.fit(scale, left, top_);
}
function frame(ms: number): void {
  requestAnimationFrame(frame);
  if (screen !== 'PLAY') return;
  const ctx = canvas.getContext('2d', { alpha: false });
  if (ctx) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(room, 0, 0);
    if (!still.matches) {
      const k = canvas.width / Math.max(1, innerWidth);
      ctx.setTransform(scale * k, 0, 0, scale * k, left * k, top_ * k);
      drawSteam(ctx, ms / 1000);
    }
  }
  stage.frame(ms / 1000);
}

async function boot(): Promise<void> {
  sound.setMuted(save.data.muted);
  sound.setVolume(save.data.volume);
  stage.setMuted(save.data.muted);
  addEventListener('resize', resize);
  addEventListener('pointerdown', () => sound.unlock());
  addEventListener('keydown', (e) => {
    sound.unlock();
    if (e.key === 'Escape' && !e.repeat && screen === 'PLAY' && !menu.isOpen()) { e.preventDefault(); openMenu(); }
  });
  document.addEventListener('visibilitychange', () => sound.pause(document.hidden));
  const wanted = ['500 16px "Baloo 2"', '700 16px "Baloo 2"', '800 16px "Baloo 2"', '700 16px "Kalam"'];
  await Promise.race([
    Promise.all(wanted.map((f) => document.fonts.load(f))).catch(() => undefined),
    new Promise((done) => { setTimeout(done, 1500); }),
  ]);
  resize();
  if (query.get('debug') === '1') Object.defineProperty(window, '__game', { get: () => game });
  if (wantedDay !== null || wantedSeed !== null) {
    practice = true;
    start(newGame(wantedSeed ?? 'practice', wantedSeed === null, wantedDay ?? 1), 'NORMAL');
  } else show('TITLE');
  requestAnimationFrame(frame);
}

void boot();
