// The playing screen: phone, laptop, papers, the talk and the two buttons. HTML on top of the painted desk.
import './stage.css';
import { CASES } from '../data/cases';
import { FACTS, fact, type DocId, type FactId } from './facts';
import {
  ask, checkOfficial, current, decide, grade, next, notAsked, papers, pickUp, questionsFor, rescue, sideOf,
  type Game, type Question, type Visit,
} from './game';
import { OPERATOR, PEOPLE, person, type Person } from './people';
import { drawPortrait, drawTextOnly, type Mood } from './portrait';
import { formatMoney, paintJar } from './scene';
import type { Effect, Sound, Speech } from './sound';

export interface StageHandlers {
  onNextDay(): void; onNewGame(): void; onCases(): void; onTitle(): void; onMute(): void; onMenu(): void;
  onShare(done: (ok: boolean) => void): void;
  /** A Day is over or the money is gone. */
  onDayEnd(): void;
}
export interface Stage {
  start(game: Game): void;
  /** Shows the current game again, for example after the Case Files. */
  show(): void;
  hide(): void;
  /** Holds the talk and the ringing while the menu is open. */
  pause(): void;
  resume(): void;
  setMuted(muted: boolean): void;
  fit(scale: number, x: number, y: number): void;
  frame(time: number): void;
}

type Tab = 'CALLER' | 'ORDERS' | 'BILLS' | 'MAIL' | 'HELP';
type Sheet = 'TODAY' | 'PASSBOOK' | 'CARD' | 'IDCARD' | 'CONTACTS';
const TABS: readonly (readonly [Tab, string])[] = [
  ['CALLER', 'Caller'], ['ORDERS', 'Orders'], ['BILLS', 'Bills'], ['MAIL', 'Mail'], ['HELP', 'Helplines']];
const SHEETS: readonly (readonly [Sheet, string])[] = [
  ['PASSBOOK', 'Passbook'], ['CARD', 'Bank card'], ['IDCARD', 'ID card'], ['CONTACTS', 'Contacts book'], ['TODAY', "Today's list"]];
const TAB_OF: Partial<Record<DocId, Tab>> = { ORDERS: 'ORDERS', BILLS: 'BILLS', MAIL: 'MAIL', HELP: 'HELP' };
const WHERE: Record<DocId, string> = {
  TODAY: "today's list", PASSBOOK: 'your passbook', CARD: 'your bank card', IDCARD: 'your ID card', CONTACTS: 'your contacts book',
  ORDERS: 'the laptop, Orders', BILLS: 'the laptop, Bills', MAIL: 'the laptop, Mail', HELP: 'the laptop, Helplines',
};

// ---------- Small HTML helpers ----------
type Child = Node | string | null | false;
function h<K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, ...kids: Child[]): HTMLElementTagNameMap[K] {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  n.append(...kids.filter((k): k is Node | string => k !== null && k !== false));
  return n;
}
function btn(cls: string, onClick: () => void, ...kids: Child[]): HTMLButtonElement {
  const n = h('button', cls, ...kids);
  n.type = 'button';
  n.addEventListener('click', onClick);
  return n;
}
/** Fixed drawings from this file only. */
function svg(markup: string): Element {
  const t = document.createElement('template');
  t.innerHTML = markup.trim();
  return t.content.firstElementChild!;
}
const icon = (d: string, size = 24) => svg(`<svg viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`);
const CALL = 'M6 3h3l2 5-2.5 1.8a12 12 0 0 0 5.7 5.7L16 13l5 2v3a3 3 0 0 1-3 3A15 15 0 0 1 3 6a3 3 0 0 1 3-3z';
const CHAT = 'M4 5h16v11H11l-5 4v-4H4z';
const MAIL = 'M3 6h18v13H3zM3 7l9 7 9-7';
const VIDEO = 'M3 7h12v10H3zM15 11l6-3v8l-6-3z';
const CHECK = 'M5 13l5 5L20 6';
const CROSS = 'M6 6l12 12M18 6L6 18';
const SPEAKER = 'M4 9.5h4l5-4v13l-5-4H4zM16.5 9a4.5 4.5 0 0 1 0 6';
const LINES3 = 'M4 6h16M4 12h16M4 18h16';
const MUTED = 'M4 9.5h4l5-4v13l-5-4H4zM16.5 10l5 5M21.5 10l-5 5';
const CHANNEL_ICON = { CALL, VIDEO, CHAT, MAIL } as const;

const row = (label: string, value: string, mark?: string) =>
  h('div', `prow ${mark ?? ''}`, h('span', 'k', label), h('span', 'v', value));

const RED_FACE = '<svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="104" r="94" fill="#1B1B1E" stroke="#FFF8E7" stroke-width="6"/><circle cx="100" cy="106" r="79" fill="#A81F1A"/><g class="cap"><circle cx="100" cy="94" r="79" fill="#E4322B" stroke="#1B1B1E" stroke-width="4"/><path d="M44 70a62 62 0 0 1 34-32" fill="none" stroke="#FFF8E7" stroke-width="8" stroke-linecap="round"/><g fill="none" stroke="#FFF8E7" stroke-width="13" stroke-linecap="round"><path d="M79 98V70M94 96V58M109 96V60M124 100V72M72 120L58 102"/><path stroke-width="42" stroke-linejoin="round" d="M94 114H109V120H94z"/></g></g></svg>';
const GREEN_FACE = '<svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="104" r="94" fill="#1B1B1E" stroke="#FFF8E7" stroke-width="6"/><circle cx="100" cy="106" r="79" fill="#1F5C3A"/><g class="cap"><circle cx="100" cy="94" r="79" fill="#2F9A5B" stroke="#1B1B1E" stroke-width="4"/><path d="M44 70a62 62 0 0 1 34-32" fill="none" stroke="#FFF8E7" stroke-width="8" stroke-linecap="round"/><path d="M62 98L90 126L142 66" fill="none" stroke="#FFF8E7" stroke-width="18" stroke-linecap="round" stroke-linejoin="round"/></g></svg>';
/** The thief's arm, same drawing style as the title screen. */
const ARM = '<svg class="arm" viewBox="0 0 420 150" aria-hidden="true"><g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M1900 74H190" stroke="#FFF8E7" stroke-width="96"/><path d="M1900 74H190" stroke="#1B1B1E" stroke-width="88"/><path d="M1900 74H190" stroke="#FFF8E7" stroke-width="80" stroke-linecap="butt"/><path d="M1900 74H190" stroke="#E4322B" stroke-width="80" stroke-dasharray="26 26" stroke-linecap="butt"/><path d="M186 74H120M112 50L40 40M108 66L22 66M108 84L26 92M114 100L48 116M130 46L104 16" stroke="#1B1B1E" stroke-width="40"/><path d="M190 74H120" stroke="#B9774A" stroke-width="58"/><path d="M112 50L40 40M108 66L22 66M108 84L26 92M114 100L48 116M130 46L104 16" stroke="#B9774A" stroke-width="25"/></g></svg>';

export function createStage(root: HTMLElement, sound: Sound, on: StageHandlers): Stage {
  let g: Game;
  let tab: Tab = 'CALLER';
  let sheet: Sheet = 'TODAY';
  let muted = false;
  /** Glows until it is opened. Only on Day 1. */
  let hint: DocId | null = null;
  let speech: Speech | null = null;
  let speaker = '';
  let line = '';
  let shown = -1;
  let queue: { who: string; voice: string; text: string; then?: () => void }[] = [];
  /** The line being said now. After a pause it starts again. */
  let saying: (typeof queue)[number] | null = null;
  let paused = false;
  let checkTimer = 0;
  /** Right after a paper was opened, for the little animation. */
  let turned = false;
  let talking = false;
  let pushed = false;
  let mood: Mood = 'CALM';
  let moodAt = 0;
  let now = 0;
  let dialed = '';
  let checking = false;
  /** The player was told once that there is more to ask this caller. */
  let warned = false;
  let overlay: 'NONE' | 'INTRO' | 'REPORT' = 'NONE';
  let money = 0;
  let last: Question | null = null;

  const portrait = h('canvas', 'portrait');
  const jar = h('canvas', 'jar');
  const strip = h('header', 'strip');
  const paper = h('section', 'paper');
  const screen = h('section', 'screen-area');
  const phone = h('section', 'phone');
  const talk = h('section', 'talk');
  const items = h('nav', 'items');
  const choice = h('section', 'choice');
  const cover = h('div', 'cover');
  const fx = h('div', 'fx');
  const lineText = h('p', 'line');
  lineText.setAttribute('aria-live', 'polite');
  root.append(jar, strip, paper, screen, items, talk, choice, phone, cover, fx);
  paper.setAttribute('aria-label', 'Papers');
  screen.setAttribute('aria-label', 'Laptop');
  phone.setAttribute('aria-label', 'Phone');

  const visit = (): Visit | null => { const v = current(g); return v.kind === 'CALLER' ? v : null; };
  const who = (): Person | null => { const v = visit(); return v && person(v.who); };
  const play = (e: Effect) => sound.play(e);

  // ---------- Speaking ----------
  function hush(): void {
    speech?.stop();
    speech = null;
    queue = [];
    saying = null;
    talking = false;
  }
  function pause(): void {
    if (paused) return;
    paused = true;
    const rest = saying ? [saying, ...queue] : queue;
    hush();
    queue = rest;
    sound.ring(false);
  }
  function resume(): void {
    if (!paused) return;
    paused = false;
    if (queue.length > 0) { sayNext(); renderPhone(); }
    if (g.phase === 'RINGING' && overlay === 'NONE') sound.ring(true);
  }
  function sayNext(): void {
    const item = queue.shift();
    saying = item ?? null;
    if (!item) { talking = false; speech = null; renderTalk(); renderPhone(); return; }
    talking = true;
    speaker = item.who;
    line = item.text;
    shown = -1;
    renderTalk();
    speech = sound.say(item.voice, item.text, () => {
      shown = line.length;
      lineText.textContent = line;
      item.then?.();
      sayNext();
    });
  }
  function say(...list: typeof queue): void {
    hush();
    queue = list;
    if (paused) return;
    sayNext();
    renderPhone();
  }
  const fromCaller = (text: string, then?: () => void) => {
    const p = who()!;
    return { who: p.name, voice: p.voice, text, ...(then ? { then } : {}) };
  };

  // ---------- Actions ----------
  function answer(): void {
    const v = visit();
    if (g.phase !== 'RINGING' || !v) return;
    sound.ring(false);
    play('pick');
    pickUp(g);
    tab = 'CALLER';
    const side = sideOf(v) ?? person(v.who).real;
    say(fromCaller(side.hello), fromCaller(side.reason));
    renderAll();
  }
  function question(q: Question): void {
    const v = visit();
    if (!v || checking) return;
    const text = ask(g, q);
    if (text === null) return;
    play('blip');
    last = q;
    const lines = [fromCaller(text)];
    if (g.asked === 4 && !pushed) {
      pushed = true;
      lines.push(fromCaller((sideOf(v) ?? person(v.who).real).push));
    }
    if (g.day === 1 && q !== 'WANT' && q !== 'BACK') hint = fact(q).doc;
    say(...lines);
    renderAll();
  }
  function callOfficial(): void {
    const p = who();
    if (!p || checking || g.checksLeft <= 0 || g.checked !== null || g.phase !== 'TALKING') return;
    checking = true;
    hush();
    speaker = 'You';
    line = `One moment, ${p.name}. I am calling the number on my papers.`;
    shown = line.length;
    play('dial');
    renderAll();
    checkTimer = window.setTimeout(() => {
      checking = false;
      const real = checkOfficial(g);
      if (real === null) return;
      const lines = p.verify ?? OPERATOR;
      say({ who: p.verify ? `${p.name}, on the number you know` : 'Official helpline', voice: lines.voice, text: real ? lines.yes : lines.no });
      renderAll();
    }, 1700);
  }
  function choose(alert: boolean): void {
    if (g.phase !== 'TALKING' || checking) return;
    const v = current(g);
    const open = notAsked(g).length;
    if (!alert && open > 0 && g.checked === null && !warned) {
      warned = true;
      hush();
      play('blip');
      speaker = 'You';
      line = `Wait. I can ask about ${open} more detail${open === 1 ? '' : 's'}, and a phone number can be copied. If I am sure, I press IT'S REAL again.`;
      shown = line.length;
      renderAll();
      return;
    }
    const verdict = decide(g, alert);
    if (!verdict) return;
    hint = null;
    dialed = '';
    moodAt = now;
    mood = verdict === 'CAUGHT' ? 'CAUGHT' : verdict === 'FOOLED' ? 'GOTCHA' : verdict === 'HELPED' ? 'HAPPY' : 'HURT';
    play(verdict === 'CAUGHT' ? 'alarm' : verdict === 'HELPED' ? 'good' : verdict === 'FOOLED' ? 'lose' : 'bad');
    root.classList.toggle('siren', verdict === 'CAUGHT');
    root.classList.toggle('robbed', verdict === 'FOOLED');
    if (verdict === 'FOOLED') fx.replaceChildren(svg(ARM));
    tab = 'CALLER';
    if (v.kind === 'INSIDE') {
      overlay = 'NONE';
      hush();
      speaker = 'The game';
      line = verdict === 'CAUGHT' ? 'You said no to the game itself. Well done! It promised never to ask.' : 'We promised we would never ask. So who was asking?';
      shown = line.length;
    } else {
      const p = person(v.who);
      const side = sideOf(v);
      say(fromCaller(side ? (verdict === 'CAUGHT' ? side.caught : side.gotcha) : verdict === 'HELPED' ? p.real.happy : p.real.hurt));
    }
    renderAll();
  }
  function dial(d: string): void {
    if (g.atRisk <= 0) { play('blip'); return; }
    const good = '1930'[dialed.length] === d;
    sound.key(d, good);
    dialed = good ? dialed + d : d === '1' ? '1' : '';
    if (dialed === '1930') {
      const back = rescue(g);
      play('rescue');
      dialed = '';
      say({ who: '1930, cyber helpline', voice: OPERATOR.voice, text: OPERATOR.rescue });
      toast(`${formatMoney(back)} came back`);
      renderAll();
      return;
    }
    renderPhone();
  }
  function goOn(): void {
    if (g.phase !== 'DECIDED') return;
    hush();
    play('paper');
    root.classList.remove('siren', 'robbed');
    fx.replaceChildren();
    next(g);
    arrive();
  }
  function arrive(): void {
    pushed = false;
    mood = 'CALM';
    tab = 'CALLER';
    sheet = 'TODAY';
    hint = null;
    last = null;
    warned = false;
    dialed = '';
    speaker = '';
    line = '';
    overlay = 'NONE';
    if (g.phase === 'REPORT' || g.phase === 'BROKE') {
      overlay = 'REPORT';
      play(g.phase === 'BROKE' ? 'lose' : 'report');
      on.onDayEnd();
    } else if (current(g).kind === 'INSIDE') {
      pickUp(g);
      play('report');
    } else {
      const v = visit()!;
      const p = person(v.who);
      const side = sideOf(v) ?? p.real;
      const third = sideOf(v) ? [sideOf(v)!.gotcha, sideOf(v)!.caught] : [p.real.happy, p.real.hurt];
      sound.preload(p.voice, [side.hello, side.reason, side.want, side.back, side.push, ...third,
        ...p.asks.map((a) => a[v.claims[a.fact] ?? 'dodge'])]);
      sound.ring(true);
    }
    renderAll();
  }
  function open(doc: Sheet | Tab, isTab: boolean): void {
    play('paper');
    if (isTab) tab = doc as Tab; else { sheet = doc as Sheet; turned = true; }
    if (hint !== null && (TAB_OF[hint] === doc || hint === doc)) hint = null;
    renderAll();
  }
  function toast(text: string): void {
    const t = h('div', 'toast', text);
    root.append(t);
    setTimeout(() => t.remove(), 2600);
  }

  // ---------- Drawing ----------
  function renderAll(): void {
    renderStrip(); renderPaper(); renderScreen(); renderItems(); renderTalk(); renderChoice(); renderPhone(); renderCover();
  }

  function renderStrip(): void {
    const won = g.phase === 'DECIDED' && (g.verdict === 'CAUGHT' || g.verdict === 'HELPED');
    const pips = g.visits.map((_, i) => {
      const r = g.rows[i];
      const state = r ? (r.verdict === 'CAUGHT' || r.verdict === 'HELPED' ? 'right' : 'wrong') : i === g.index && g.phase !== 'REPORT' ? 'now' : '';
      return h('i', `pip ${state}`, r ? icon(state === 'right' ? CHECK : CROSS, 16) : String(i + 1));
    });
    const sound = btn('mute', on.onMute, icon(muted ? MUTED : SPEAKER, 28));
    sound.setAttribute('aria-label', muted ? 'Sound off' : 'Sound on');
    const menu = btn('menu-btn', on.onMenu, icon(LINES3, 20), 'Menu');
    strip.replaceChildren(
      h('div', 'left', menu, h('b', 'day', h('small', '', 'Day'), String(g.day))),
      h('div', 'pips', h('small', '', 'Callers'), ...pips),
      h('div', 'score', h('small', '', 'Points'), h('b', `points${won ? ' won' : ''}`, g.points.toLocaleString('en-IN')), h('small', '', 'Streak'), h('b', 'gold', String(g.streak)), sound));
  }

  /** The detail asked last is marked on the papers and in the notes, so both are easy to compare. */
  const factRow = (id: FactId) => row(fact(id).label, papers(g, id), g.phase === 'TALKING' && last === id ? 'seek' : '');
  const factsOf = (doc: DocId) => (Object.keys(FACTS) as FactId[]).filter((id) => fact(id).doc === doc);

  function renderPaper(): void {
    const back = sheet === 'TODAY' ? null : btn('to-list', () => open('TODAY', false), "Today's list");
    let body: HTMLElement;
    if (sheet === 'TODAY') {
      const v = current(g);
      const talkingTo = v.kind === 'CALLER' ? v.who : '';
      const names = PEOPLE.filter((p) => g.visits.some((v) => v.kind === 'CALLER' && v.who === p.id));
      body = h('div', 'list', h('h2', '', 'WHO MAY CALL TODAY'),
        ...names.map((p) => h('div', `expect${g.phase !== 'RINGING' && talkingTo === p.id ? ' now' : ''}`, h('b', '', p.org === p.name ? p.name : p.channel === 'CHAT' ? p.name : p.org.replace(', your manager', '')),
          h('span', '', p.expect), h('em', '', p.papers))),
        h('p', 'rule', 'Wrong detail or no answer = scammer'));
    } else if (sheet === 'PASSBOOK') {
      body = h('div', 'book', h('h2', '', 'Gulmohar Bank'), h('p', 'sub', 'Savings passbook'), row('Holder', 'Robin Sen'),
        ...factsOf('PASSBOOK').map(factRow), row('Helpline', person('BANK').number), h('p', 'warn', 'We never ask for your PIN or OTP.'));
    } else if (sheet === 'CARD') {
      body = h('div', 'plastic-page',
        h('div', 'plastic', h('b', '', 'GULMOHAR BANK'), h('i', 'chip'), h('span', 'number', `•••• •••• •••• ${papers(g, 'cardEnd')}`),
          h('span', 'holder', 'ROBIN SEN'), h('span', 'net', papers(g, 'cardType'))),
        ...factsOf('CARD').map(factRow), h('p', 'warn', 'Only a scammer wants the full number.'));
    } else if (sheet === 'IDCARD') {
      body = h('div', 'idcard', h('h2', '', 'IDENTITY CARD'), h('div', 'photo'), ...factsOf('IDCARD').map(factRow));
    } else {
      body = h('div', 'contacts', h('h2', '', 'CONTACTS'), h('h3', '', 'Maa'), row('Number', person('MAA').number),
        ...factsOf('CONTACTS').map(factRow), h('h3', '', 'Others'), row('Cupboard Buyer', person('BUYER').number),
        row('Plumber', '+91 9••••• 1187'));
    }
    paper.replaceChildren(h('div', 'clip'), h('div', `sheet s-${sheet.toLowerCase()} ${turned ? 'turned' : ''}`, body), ...(back ? [back] : []));
    turned = false;
  }

  function renderItems(): void {
    items.replaceChildren(...SHEETS.filter(([id]) => id !== 'TODAY').map(([id, label]) => {
      const b = btn(`item i-${id.toLowerCase()} ${sheet === id ? 'open' : ''} ${hint === id ? 'glow' : ''}`, () => open(sheet === id ? 'TODAY' : id, false));
      b.setAttribute('aria-label', label);
      b.title = label;
      return b;
    }));
  }

  const card = (title: string, sub: string, ids: readonly FactId[]) =>
    h('article', 'doc', h('h3', '', title), h('p', 'sub', sub), ...ids.map(factRow));
  const asksIn = (id: string, doc: DocId) => person(id).asks.map((a) => a.fact).filter((f) => fact(f).doc === doc);

  function renderScreen(): void {
    const incoming = g.phase === 'RINGING' && overlay !== 'INTRO';
    const tabs = h('div', 'tabs', ...TABS.map(([id, label]) => {
      const b = btn(`stab ${tab === id ? 'on' : ''} ${hint && TAB_OF[hint] === id ? 'glow' : ''}`, () => open(id, true), label);
      return b;
    }));
    let body: HTMLElement;
    if (tab === 'ORDERS') {
      body = h('div', 'docs three', card('Tortoise Courier', 'Order on the way', asksIn('COURIER', 'ORDERS')),
        card('Magpie Bazaar', 'Return', asksIn('SHOP', 'ORDERS')), card('Albatross Air Parcel', 'From abroad', asksIn('AIR', 'ORDERS')));
    } else if (tab === 'BILLS') {
      body = h('div', 'docs two', card('City Power Board', 'December bill', asksIn('POWER', 'BILLS')), card('Kettle Broadband', 'Technician visit', asksIn('NET', 'BILLS')),
        card('Mynah Mobile', 'Plan change', asksIn('SIM', 'BILLS')), card('Chhata Insurance', 'My claim', asksIn('CLAIM', 'BILLS')));
    } else if (tab === 'MAIL') {
      body = h('div', 'docs two', card('Nine Kites Studio', 'Thank you for applying', asksIn('JOB', 'MAIL')), card('Lantern Lane Police', 'Your lost item report', asksIn('POLICE', 'MAIL')),
        card('My ad', 'Sold, waiting for pick-up', asksIn('BUYER', 'MAIL')), card('Papaya Papers', 'Staff card', asksIn('BOSS', 'MAIL')));
    } else if (tab === 'HELP') {
      body = h('div', 'docs help', ...PEOPLE.filter((p) => p.id !== 'MAA' && p.id !== 'BUYER').sort((a, b) => Number(a.number.includes('@')) - Number(b.number.includes('@'))).map((p) => row(p.org.replace(', your manager', ''), p.number, p.number.includes('@') ? 'long' : '')),
        row('Cyber fraud helpline', '1930'));
    } else body = callerView(incoming);
    screen.replaceChildren(tabs, body);
  }

  function callerView(incoming: boolean): HTMLElement {
    const v = visit();
    const p = who();
    if (overlay === 'INTRO') return h('div', 'desktop', h('p', '', 'Good morning'));
    if (!v || !p) {
      if (g.phase === 'DECIDED') return h('div', 'desktop', h('b', '', g.verdict === 'CAUGHT' ? 'Fake window closed' : 'That window was not ours'), h('p', '', 'The game never asks for anything on your desk.'));
      return h('div', 'desktop', h('p', '', 'No new mail'));
    }
    const onLaptop = p.channel === 'VIDEO' || p.channel === 'MAIL';
    if (incoming) {
      return onLaptop
        ? h('div', 'incoming', h('span', 'ring-icon', icon(CHANNEL_ICON[p.channel], 44)), h('b', '', p.channel === 'VIDEO' ? 'Incoming video call' : 'New message from work'),
          h('p', '', p.org), btn('answer', answer, icon(CHANNEL_ICON[p.channel], 22), p.channel === 'VIDEO' ? 'Answer' : 'Open'))
        : h('div', 'desktop', h('p', '', p.channel === 'CALL' ? 'Your phone is ringing.' : 'New message on your phone.'));
    }
    const notes = g.notes.filter((n) => n.claim !== null).map((n) => row(n.label, n.said, `${n.claim === 'dodge' ? 'empty' : ''} ${g.phase === 'TALKING' && n.q === last ? 'seek' : ''}`));
    const shownNumber = v.goodNumber ? p.number : p.oddNumber;
    const scam = v.fake !== null;
    return h('div', 'caller', portrait, g.phase === 'DECIDED' && h('b', `verdict ${scam ? 'scam' : 'real'}`, scam ? 'SCAMMER' : 'REAL'),
      h('div', 'notes', h('h3', '', p.name), h('p', 'sub', p.org === p.name ? 'Family' : p.org), row(p.channel === 'CALL' || p.channel === 'CHAT' ? 'Number' : 'Address', shownNumber),
        g.checked !== null && row('Official check', g.checked ? 'It is them' : 'Not them!', g.checked ? 'ok' : 'no'),
        ...notes, g.phase === 'TALKING' && notes.length === 0 && h('p', 'empty-note', 'What they tell you is written here.')));
  }

  function renderTalk(): void {
    const v = visit();
    const kids: Child[] = [];
    if (line) {
      const again = v !== null && last !== null && g.phase === 'TALKING' && !talking;
      kids.push(h('div', `bubble ${speaker === 'You' ? 'mine' : ''}`, h('b', 'speaker', speaker), lineText,
        again && btn('again', () => question(last!), 'Again')));
    } else if (g.phase === 'RINGING' && overlay !== 'INTRO') {
      kids.push(h('div', 'bubble quiet', h('p', 'line', g.day === 1 && g.index === 0 ? 'Somebody is calling. Pick up when you are ready. There is no clock.' : 'The next one is waiting. Take your time.')));
    }
    if (g.phase === 'TALKING' && v) {
      const asked = new Set(g.notes.map((n) => n.q));
      const label = (q: Question) => (q === 'WANT' ? 'What do you need from me?' : q === 'BACK' ? 'Can I call you back?' : fact(q).q);
      const tip = hint ? `Now compare with ${WHERE[hint]}.`
        : g.day === 1 && g.asked === 0 ? 'Ask something only the real one would know.'
          : g.day === 1 && g.asked >= 3 ? 'All details right? Press REAL. One wrong? SCAMMER ALERT.' : 'Ask:';
      kids.push(h('p', `tip ${hint ? 'strong' : ''}`, tip),
        h('div', 'asks', ...questionsFor(v).map((q) => {
          const b = btn(`ask ${asked.has(q) ? 'done' : ''}`, () => question(q), label(q));
          b.disabled = checking;
          return b;
        })));
    }
    if (g.phase === 'DECIDED') kids.push(result());
    talk.replaceChildren(...kids.filter((k): k is Node => k instanceof Node));
  }

  function result(): HTMLElement {
    const r = g.rows[g.rows.length - 1]!;
    const title = { CAUGHT: 'Scammer caught!', HELPED: 'Right, that was real.', FOOLED: `They took ${formatMoney(r.lost)}!`, FALSE_ALERT: `That one was real. ${formatMoney(r.lost)} late fee.` }[r.verdict];
    const why = r.mismatches.slice(0, 2).map((m) => h('span', 'mis', `${m.seen ? '' : 'You did not ask. '}${m.label}: `, h('s', '', m.said), ` → ${m.yours}`));
    return h('div', `result ${r.verdict.toLowerCase()}`,
      h('div', '', h('b', '', title), ...why, h('p', '', g.atRisk > 0 ? 'Quick: dial 1930 on your phone to get some of it back.' : r.lesson)),
      btn('go', goOn, g.index + 1 >= g.visits.length || g.money <= 0 ? 'End the day' : 'Next caller'));
  }

  function renderChoice(): void {
    const ready = g.phase === 'TALKING' && !checking;
    const real = btn('big real', () => choose(false), svg(GREEN_FACE), h('span', 'plate', "IT'S REAL", h('small', '', 'Trust them')));
    const scam = btn('big scam', () => choose(true), svg(RED_FACE), h('span', 'plate', 'SCAMMER', h('br', ''), 'ALERT'));
    real.disabled = !ready || current(g).kind === 'INSIDE';
    scam.disabled = !ready;
    choice.replaceChildren(real, scam);
  }

  function renderPhone(): void {
    const p = who();
    const v = visit();
    const calling = g.phase === 'RINGING' && overlay !== 'INTRO' && p !== null && (p.channel === 'CALL' || p.channel === 'CHAT');
    phone.className = `phone ${calling ? 'ringing' : ''} ${g.atRisk > 0 ? 'golden' : ''}`;
    const kids: Child[] = [];
    if (g.atRisk > 0) {
      kids.push(h('div', 'status', h('small', '', 'Money stolen!'), h('b', '', 'Dial 1930'),
        h('div', 'slots', ...[...'1930'].map((d, i) => h('i', i < dialed.length ? 'in' : '', i < dialed.length ? d : '')))), keypad());
    } else if (calling && v) {
      kids.push(h('div', 'status tall', h('span', 'avatar', p.name[0]!), h('b', '', p.channel === 'CALL' ? p.org : p.name),
        h('small', '', v.goodNumber ? p.number : p.oddNumber), h('small', '', p.channel === 'CALL' ? 'Incoming call' : 'New message')),
      btn('answer', answer, icon(CHANNEL_ICON[p.channel], 24), p.channel === 'CALL' ? 'Answer' : 'Open'));
    } else if (g.phase === 'TALKING' && p && v) {
      const left = g.checksLeft;
      const check = btn('check', callOfficial, h('b', '', checking ? 'Calling…' : p.verify ? 'Call the number you know' : 'Check with the official number'),
        h('small', '', g.checked !== null ? 'Done for this caller' : left > 0 ? `${left} left today` : 'None left today'));
      check.disabled = checking || left <= 0 || g.checked !== null;
      kids.push(h('div', 'status tall', h('span', `avatar ${talking && !checking ? 'live' : ''}`, p.name[0]!), h('b', '', p.name),
        h('small', '', checking ? 'On hold' : p.channel === 'CALL' ? 'On the line' : p.channel === 'VIDEO' ? 'Video on laptop' : p.channel === 'MAIL' ? 'Writing on laptop' : 'Writing to you'),
        h('div', `wave ${talking && !checking ? 'live' : ''}`, h('i', ''), h('i', ''), h('i', ''), h('i', ''), h('i', ''))), check);
    } else {
      kids.push(h('div', 'status', h('small', '', 'Money stolen?'), h('b', '', 'Dial 1930'), h('small', '', 'Cyber helpline')), keypad());
    }
    phone.replaceChildren(...kids.filter((k): k is Node => k instanceof Node));
  }
  function keypad(): HTMLElement {
    return h('div', 'keys', ...'1234567890'.split('').map((d) => btn(`key ${g.atRisk > 0 && '1930'.includes(d) ? 'hot' : ''}`, () => dial(d), d)));
  }

  // ---------- Big windows: day start, the fake report, the real report ----------
  function renderCover(): void {
    const inside = g.phase === 'TALKING' && current(g).kind === 'INSIDE';
    const kids: Child[] = [];
    if (overlay === 'INTRO') kids.push(introCard());
    else if (inside) kids.push(fakeReport());
    else if (overlay === 'REPORT') kids.push(report());
    cover.replaceChildren(...kids.filter((k): k is Node => k instanceof Node));
    cover.className = `cover ${kids.length ? 'on' : ''} ${inside ? 'inside' : ''}`;
  }
  function introCard(): HTMLElement {
    const start = btn('go wide', () => { sound.unlock(); play('click'); overlay = 'NONE'; arrive(); }, 'Start the day');
    const step = (n: string, title: string, text: string) => h('li', '', h('i', '', n), h('b', '', title), h('span', '', text));
    const text = g.day === 1 ? ['Callers come one by one. No clock, no rush.']
      : g.day === 2 ? ['Some scammers copy the real number.', 'You can call the official number yourself, twice a day.']
        : g.day === 3 ? ['A costume is not proof. A loud voice is not proof.', 'Only the details count.']
          : g.day === 4 ? ['Today somebody may use a voice you love.', 'You and Maa have a family code. It is in your contacts book.']
            : ['New faces, new papers to check.', 'From now on often only one detail is wrong.'];
    return h('div', 'window intro', h('header', '', h('h1', '', `Day ${g.day}`)), ...text.map((t) => h('p', '', t)),
      g.day === 1 && h('ul', 'steps', step('1', 'Ask', 'What would only the real caller know?'), step('2', 'Match', 'Compare the answer with your papers.'),
        step('3', 'Decide', 'All right? IT\'S REAL. One detail wrong? SCAMMER ALERT.')),
      g.day === 1 && h('p', 'vow', 'Our promise: this game will never ask you for anything on your desk.'), start);
  }
  function fakeReport(): HTMLElement {
    // Saying no is the right answer, just like the red button.
    const no = btn('go plain', () => choose(true), 'No, thanks');
    return h('div', 'window report', h('header', '', h('h1', '', `Day ${g.day} complete`), h('p', '', 'Well done. One last step.')),
      h('div', 'steal', h('b', '', 'Show your bank card to save your score'),
        h('p', '', 'It takes one second. Without it, all your points will be deleted!')),
      h('footer', '', btn('go', () => choose(false), 'Show my card'), no));
  }
  function report(): HTMLElement {
    const broke = g.phase === 'BROKE';
    const mark = grade(g.rows);
    const rows = g.rows.map((r) => {
      const good = r.verdict === 'CAUGHT' || r.verdict === 'HELPED';
      const result = { CAUGHT: 'Caught', HELPED: 'Helped', FOOLED: r.rescued ? `Lost ${formatMoney(r.lost)}, ${formatMoney(r.rescued)} back` : `Lost ${formatMoney(r.lost)}`, FALSE_ALERT: 'Was real' }[r.verdict];
      return h('li', '', h('span', `stamp ${r.scam ? 'scam' : 'real'}`, r.scam ? 'SCAM' : 'REAL'),
        h('div', '', h('b', '', r.type ? `${r.title}: ${CASES[r.type].title}` : r.title), h('p', '', r.lesson)), h('span', `mark ${good ? 'good' : 'bad'}`, result));
    });
    const copy = btn('go plain', () => on.onShare((ok) => { copy.textContent = ok ? 'Copied' : 'Could not copy'; }), 'Copy result');
    return h('div', 'window report', h('header', '', h('h1', '', broke ? 'Cleaned out' : `Day ${g.day} complete`),
      h('p', '', broke ? 'They do this all day. It was not your fault.' : `${g.points.toLocaleString('en-IN')} points, ${formatMoney(g.money)} still in the jar`), !broke && h('span', `grade g-${mark}`, mark)),
      h('ul', '', ...rows),
      h('footer', '', broke ? btn('go', on.onNewGame, 'New desk') : btn('go', on.onNextDay, `Start Day ${g.day + 1}`), btn('go plain', on.onCases, 'Case Files'), copy, btn('go plain', on.onTitle, 'Home')));
  }

  // ---------- Every frame ----------
  function size(c: HTMLCanvasElement, w: number, hgt: number, ratio: number): CanvasRenderingContext2D | null {
    const W = Math.round(w * ratio);
    if (c.width !== W) { c.width = W; c.height = Math.round(hgt * ratio); }
    const ctx = c.getContext('2d');
    ctx?.setTransform(ratio, 0, 0, ratio, 0, 0);
    return ctx;
  }
  let ratio = 1;

  return {
    start(game) {
      hush();
      paused = false;
      clearTimeout(checkTimer);
      checking = false;
      last = null;
      speaker = '';
      dialed = '';
      sound.ring(false);
      root.classList.remove('siren', 'robbed');
      fx.replaceChildren();
      g = game;
      money = g.money;
      overlay = 'INTRO';
      line = '';
      mood = 'CALM';
      tab = 'CALLER';
      sheet = 'TODAY';
      const early = visit();
      if (early) { const p = person(early.who); const s = sideOf(early) ?? p.real; sound.preload(p.voice, [s.hello, s.reason]); }
      sound.preload(OPERATOR.voice, [OPERATOR.yes, OPERATOR.no, OPERATOR.rescue]);
      root.hidden = false;
      renderAll();
    },
    show() { root.hidden = false; renderAll(); resume(); },
    hide() {
      pause();
      root.classList.remove('siren', 'robbed');
      fx.replaceChildren();
      root.hidden = true;
    },
    pause,
    resume,
    setMuted(m) { muted = m; if (g) renderStrip(); },
    fit(scale, x, y) {
      root.style.transform = `translate(${x}px, ${y}px) scale(${scale})`;
      ratio = Math.min(3, scale * (window.devicePixelRatio || 1));
    },
    frame(time) {
      if (root.hidden || !g) return;
      now = time;
      if (speech && shown < line.length) {
        const n = Math.ceil(line.length * Math.min(1, speech.progress() * 1.08));
        if (n !== shown) { shown = n; lineText.textContent = line.slice(0, n); }
      } else if (lineText.textContent !== line) lineText.textContent = line;
      const p = who();
      if (portrait.isConnected && p) {
        const c = size(portrait, 236, 240, ratio);
        if (c) {
          if (p.voice || g.phase === 'DECIDED') drawPortrait(c, 236, 240, p.look, { time, mouth: talking && !checking && speaker === p.name ? speech?.loudness() ?? 0 : 0, mood, since: time - moodAt, video: p.channel === 'VIDEO' });
          else drawTextOnly(c, 236, 240, time, talking);
        }
      }
      if (Math.abs(money - g.money) > 1 || jar.width !== Math.round(170 * ratio)) {
        money += (g.money - money) * 0.12;
        if (Math.abs(money - g.money) < 60) money = g.money;
        const c = size(jar, 170, 260, ratio);
        if (c) { c.clearRect(0, 0, 170, 260); c.translate(-5, -440); paintJar(c, money, g.money); }
      }
    },
  };
}

