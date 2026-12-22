// file: src/audio/audio.ts
import type { Channel, Digit, GameEvent, Outcome, ViewState } from '../core/types';
import { REACH_WARNING_AT } from '../core/config';

export interface AudioEngine {
  /** Call inside a pointer or key handler. Safe to call often. */
  unlock(): void;
  handle(events: readonly GameEvent[], view: ViewState): void;
  setMuted(muted: boolean): void;
  suspend(): void;
  resume(): void;
}

const MASTER = 0.5;
const MAX_VOICES = 24;
const SILENCE = 0.0001;
/** Musical on purpose: no real telephone key tones. */
const HELPLINE_TUNE: Partial<Record<Digit, number>> = { 1: 523, 9: 659, 3: 784, 0: 1047 };

interface Shape {
  /** Seconds from now. */
  at?: number;
  attack?: number;
  /** Seconds from full volume to silence. */
  decay: number;
  gain: number;
  /** Ticks planned ahead: can be silenced together and do not count as voices. */
  bus?: AudioNode;
}
interface Tone extends Shape {
  freq: number;
  to?: number;
  wave?: OscillatorType;
  lowpass?: number;
  /** Vibrato: speed in Hz and depth in Hz. */
  sweep?: { rate: number; depth: number };
}
interface Noise extends Shape {
  filter: BiquadFilterType;
  freq: number;
  to?: number;
}

/** All sounds, played into `out`. */
function createSounds(ctx: AudioContext, out: AudioNode) {
  let voices = 0;
  const noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const samples = noiseBuffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;

  const play = (source: AudioScheduledSourceNode, last: AudioNode, s: Shape) => {
    const start = ctx.currentTime + (s.at ?? 0);
    const peak = start + (s.attack ?? 0.005);
    const end = peak + s.decay;
    const env = ctx.createGain();
    env.gain.setValueAtTime(SILENCE, start);
    env.gain.exponentialRampToValueAtTime(s.gain, peak);
    env.gain.exponentialRampToValueAtTime(SILENCE, end);
    last.connect(env).connect(s.bus ?? out);
    const voice = s.bus ? 0 : 1;
    voices += voice;
    source.onended = () => {
      voices -= voice;
      env.disconnect();
    };
    source.start(start);
    source.stop(end + 0.02);
    return { start, end };
  };

  const tone = (t: Tone) => {
    if (!t.bus && voices >= MAX_VOICES) return;
    const osc = ctx.createOscillator();
    osc.type = t.wave ?? 'sine';
    let last: AudioNode = osc;
    if (t.lowpass) {
      const filter = ctx.createBiquadFilter();
      filter.frequency.value = t.lowpass;
      last = osc.connect(filter);
    }
    const { start, end } = play(osc, last, t);
    osc.frequency.setValueAtTime(t.freq, start);
    if (t.to) osc.frequency.exponentialRampToValueAtTime(t.to, end);
    if (t.sweep) {
      const lfo = ctx.createOscillator();
      const depth = ctx.createGain();
      lfo.frequency.value = t.sweep.rate;
      depth.gain.value = t.sweep.depth;
      lfo.connect(depth).connect(osc.frequency);
      lfo.start(start);
      lfo.stop(end);
    }
  };

  const noise = (n: Noise) => {
    if (voices >= MAX_VOICES) return;
    const source = ctx.createBufferSource();
    source.buffer = noiseBuffer;
    source.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = n.filter;
    const { start, end } = play(source, source.connect(filter), n);
    filter.frequency.setValueAtTime(n.freq, start);
    if (n.to) filter.frequency.exponentialRampToValueAtTime(n.to, end);
  };

  /** Notes one after another, `gap` seconds apart. */
  const notes = (freqs: readonly number[], gap: number, t: Omit<Tone, 'freq'>) =>
    freqs.forEach((freq, i) => tone({ ...t, freq, at: (t.at ?? 0) + i * gap }));

  const openBus = (): [AudioNode, () => void] => {
    const bus = ctx.createGain();
    bus.connect(out);
    return [bus, () => bus.gain.setTargetAtTime(0, ctx.currentTime, 0.02)];
  };

  return {
    roomTone() {
      const source = ctx.createBufferSource();
      source.buffer = noiseBuffer;
      source.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.frequency.value = 220;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.035, ctx.currentTime + 3);
      source.connect(filter).connect(gain).connect(out);
      source.start();
    },
    arrive(channel: Channel) {
      switch (channel) {
        case 'CALL':
          for (const at of [0, 0.6]) {
            notes([660, 880, 660, 880, 660], 0.08, { at, wave: 'triangle', lowpass: 2200, decay: 0.12, gain: 0.15 });
          }
          break;
        case 'SMS':
          notes([1175, 1568], 0.09, { decay: 0.2, gain: 0.14 });
          break;
        case 'MAIL':
          noise({ filter: 'bandpass', freq: 900, to: 2400, attack: 0.03, decay: 0.22, gain: 0.1 });
          tone({ freq: 523, wave: 'triangle', at: 0.14, decay: 0.3, gain: 0.16 });
          break;
        case 'VIDEO':
          notes([392, 523, 659], 0.12, { decay: 0.24, gain: 0.15 });
          break;
      }
    },
    paperFlip() {
      noise({ filter: 'bandpass', freq: 1800, to: 4200, attack: 0.03, decay: 0.12, gain: 0.16 });
      noise({ filter: 'bandpass', freq: 3600, to: 1500, at: 0.16, attack: 0.02, decay: 0.12, gain: 0.12 });
    },
    paperTap: () => tone({ freq: 180, to: 120, decay: 0.06, gain: 0.14 }),
    slip() {
      for (let i = 0; i < 6; i++) {
        noise({ filter: 'highpass', freq: 2500, at: i * 0.045, attack: 0.002, decay: 0.03, gain: 0.07 });
      }
    },
    blip: () => tone({ freq: 880, decay: 0.05, gain: 0.07 }),
    pickUp: () => noise({ filter: 'lowpass', freq: 800, decay: 0.07, gain: 0.2 }),
    putDown: () => noise({ filter: 'lowpass', freq: 450, decay: 0.09, gain: 0.24 }),
    thump() {
      tone({ freq: 160, to: 55, decay: 0.16, gain: 0.5, attack: 0.002 });
      noise({ filter: 'lowpass', freq: 1200, decay: 0.05, gain: 0.25, attack: 0.001 });
    },
    dull: () => noise({ filter: 'lowpass', freq: 300, decay: 0.07, gain: 0.35 }),
    /** The Device snaps shut, a short siren, the costume falls. */
    siren() {
      noise({ filter: 'lowpass', freq: 3000, to: 500, at: 0.05, attack: 0.001, decay: 0.12, gain: 0.35 });
      tone({
        freq: 820, wave: 'sawtooth', lowpass: 1600, sweep: { rate: 3, depth: 220 },
        at: 0.12, attack: 0.03, decay: 1, gain: 0.13,
      });
      tone({ freq: 900, to: 250, at: 0.5, attack: 0.02, decay: 0.5, gain: 0.1 });
    },
    jam() {
      tone({
        freq: 116, to: 74, wave: 'square', lowpass: 700, sweep: { rate: 14, depth: 14 },
        at: 0.05, decay: 0.55, gain: 0.16,
      });
      notes([1900, 1450, 1100], 0.09, { at: 0.5, wave: 'triangle', decay: 0.05, gain: 0.05 });
    },
    swoosh() {
      noise({ filter: 'bandpass', freq: 2200, to: 260, attack: 0.04, decay: 0.4, gain: 0.45 });
      tone({ freq: 330, to: 110, wave: 'triangle', at: 0.12, decay: 0.4, gain: 0.2 });
    },
    rip: () => noise({ filter: 'bandpass', freq: 800, to: 4000, attack: 0.02, decay: 0.32, gain: 0.35 }),
    helplineKey: (freq: number) => tone({ freq, wave: 'triangle', decay: 0.2, gain: 0.2 }),
    wrongKey: () => tone({ freq: 220, decay: 0.1, gain: 0.14 }),
    rescue() {
      noise({ filter: 'bandpass', freq: 400, to: 2200, attack: 0.15, decay: 0.1, gain: 0.16 });
      notes([523, 659, 784, 1047, 1319], 0.08, { at: 0.14, wave: 'triangle', decay: 0.4, gain: 0.17 });
    },
    operator: () => notes([392, 494], 0.14, { at: 0.1, decay: 0.2, gain: 0.1 }),
    lossFinal: () => notes([196, 147], 0.22, { wave: 'triangle', attack: 0.01, decay: 0.5, gain: 0.2 }),
    cash() {
      noise({ filter: 'highpass', freq: 5000, decay: 0.05, gain: 0.06 });
      notes([1319, 1760], 0.08, { wave: 'triangle', decay: 0.32, gain: 0.13 });
    },
    missed: () => notes([392, 311], 0.18, { attack: 0.01, decay: 0.3, gain: 0.14 }),
    /** The same call for real and fake panels. */
    panel() {
      tone({ freq: 95, to: 70, decay: 0.14, gain: 0.26 });
      notes([523, 659, 784], 0.09, { at: 0.06, wave: 'triangle', decay: 0.34, gain: 0.11 });
    },
    dayStart: () => notes([392, 523], 0.12, { wave: 'triangle', decay: 0.3, gain: 0.11 }),
    clockTick: () => tone({ freq: 700, decay: 0.03, gain: 0.06 }),
    /** Low pulses, faster and louder until the Hand arrives. Returns a function that stops them. */
    tension(seconds: number) {
      const [bus, stop] = openBus();
      for (let at = 0; at < seconds;) {
        const k = at / seconds;
        tone({ freq: 105 + 45 * k, to: 80, wave: 'triangle', at, attack: 0.004, decay: 0.09, gain: 0.08 + 0.16 * k, bus });
        at += 0.5 - 0.33 * k;
      }
      return stop;
    },
    /** Golden Window: once per second, twice per second at the end. */
    windowTicks(seconds: number) {
      const [bus, stop] = openBus();
      for (let at = 0; at < seconds; at += seconds - at <= 3 ? 0.5 : 1) {
        tone({ freq: 1000, at, decay: 0.035, gain: 0.08, bus });
      }
      return stop;
    },
    cleanedOut() {
      notes([392, 330, 262, 196], 0.3, { at: 0.4, wave: 'triangle', attack: 0.02, decay: 0.7, gain: 0.15 });
    },
  };
}
type Sounds = ReturnType<typeof createSounds>;

function playOutcome(s: Sounds, outcome: Outcome): void {
  switch (outcome) {
    case 'CAUGHT': return s.siren();
    case 'FALSE_ALERT': return s.jam();
    case 'ERRAND_DONE': return s.cash();
    case 'ERRAND_MISSED': return s.missed();
    default: return; // A theft has its own event, all others are silent.
  }
}

function playEvent(s: Sounds, e: GameEvent): void {
  switch (e.type) {
    case 'DAY_STARTED': return s.dayStart();
    case 'CLOCK_LOW': return s.clockTick();
    case 'CONTACT_ARRIVED': return s.arrive(e.channel);
    case 'INSPECT_STARTED': return s.paperFlip();
    case 'INSPECT_DONE': return s.paperTap();
    case 'SLIP_PRINTED': return s.slip();
    case 'FIELD_HIGHLIGHTED':
    case 'BUTTON_READY':
    case 'PANEL_BUTTON': return s.blip();
    case 'TARGET_CHANGED': return e.by === 'PLAYER' ? s.blip() : undefined;
    case 'DRAG_STARTED': return s.pickUp();
    case 'DROP_RETURNED': return s.putDown();
    case 'ALERT_PRESSED':
    case 'ALERT_NO_TARGET':
    case 'REAL_PANEL_ALERTED': return s.thump();
    case 'ALERT_JAMMED': return s.dull();
    case 'ANSWERED': return playOutcome(s, e.outcome);
    case 'INSIDE_BUSTED':
      s.thump();
      return s.siren();
    case 'STOLEN': return s.swoosh();
    case 'INSIDE_BURST': return s.rip();
    case 'DIGIT': {
      const freq = HELPLINE_TUNE[e.digit];
      return e.ok && freq ? s.helplineKey(freq) : s.wrongKey();
    }
    case 'DIALED': return e.result === 'RESCUED' ? s.rescue() : s.operator();
    case 'LOSS_FINAL': return s.lossFinal();
    case 'PANEL_OPENED': return s.panel();
    case 'DAY_ENDED': return e.reason === 'CLEANED_OUT' ? s.cleanedOut() : undefined;
    default: return;
  }
}

export function createAudio(): AudioEngine {
  let ctx: AudioContext | null = null;
  let master: GainNode | null = null;
  let sounds: Sounds | null = null;
  let failed = false;
  let muted = false;
  let paused = false;
  /** Running tension ticks by Contact id. */
  const tension = new Map<number, () => void>();
  let stopWindow: (() => void) | null = null;

  /** Sound must never stop the game. */
  const safely = (f: () => void) => {
    try {
      f();
    } catch {
      // Stay silent.
    }
  };

  const open = () => {
    try {
      ctx = new AudioContext();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : MASTER;
      master.connect(ctx.createDynamicsCompressor()).connect(ctx.destination);
      sounds = createSounds(ctx, master);
      sounds.roomTone();
    } catch {
      failed = true;
      sounds = null;
    }
  };

  const wake = () => safely(() => {
    if (ctx && !paused && ctx.state !== 'running') ctx.resume().catch(() => undefined);
  });

  const stopTension = (contactId: number) => {
    tension.get(contactId)?.();
    tension.delete(contactId);
  };

  /** Ticks are planned on the audio clock, which stands still during a pause like the game does. */
  const planTicks = (s: Sounds, e: GameEvent, view: ViewState) => {
    switch (e.type) {
      case 'REACH_WARNING':
        stopTension(e.contactId);
        tension.set(e.contactId, s.tension(REACH_WARNING_AT));
        break;
      case 'ANSWERED':
      case 'CONTACT_GONE':
        stopTension(e.contactId);
        break;
      case 'STOLEN':
      case 'LOSS_FINAL':
      case 'DIALED': {
        stopWindow?.();
        const open = view.thefts.filter((t) => t.status === 'OPEN').map((t) => t.windowLeft);
        stopWindow = open.length > 0 ? s.windowTicks(Math.min(...open)) : null;
        break;
      }
      case 'DAY_STARTED':
      case 'DAY_ENDED':
        for (const id of [...tension.keys()]) stopTension(id);
        stopWindow?.();
        stopWindow = null;
        break;
      default:
        break;
    }
  };

  return {
    unlock() {
      if (!ctx && !failed) open();
      wake();
    },
    handle(events, view) {
      if (!ctx || !sounds || ctx.state !== 'running') return;
      const s = sounds;
      safely(() => {
        for (const e of events) {
          playEvent(s, e);
          planTicks(s, e, view);
        }
      });
    },
    setMuted(on) {
      muted = on;
      safely(() => {
        if (ctx && master) master.gain.setTargetAtTime(on ? 0 : MASTER, ctx.currentTime, 0.02);
      });
    },
    suspend() {
      paused = true;
      safely(() => { ctx?.suspend().catch(() => undefined); });
    },
    resume() {
      paused = false;
      wake();
    },
  };
}
