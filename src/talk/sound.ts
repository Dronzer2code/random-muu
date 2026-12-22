// Voices from recorded files, everything else from small oscillators.
import type { Volume } from '../core/types';
import { voiceId } from './people';

export interface Sound {
  unlock(): void;
  setMuted(muted: boolean): void;
  setVolume(volume: Volume): void;
  preload(voice: string, texts: readonly string[]): void;
  /** Plays a line. The result tells how far it is; null length: no recording, text only. */
  say(voice: string, text: string, onEnd: () => void): Speech;
  ring(on: boolean): void;
  play(name: Effect): void;
  key(digit: string, good: boolean): void;
  pause(paused: boolean): void;
}
export interface Speech { stop(): void; progress(): number; loudness(): number }
export type Effect = 'click' | 'paper' | 'pick' | 'hang' | 'good' | 'alarm' | 'bad' | 'lose' | 'rescue' | 'blip' | 'pop' | 'dial' | 'report';

type Note = [freq: number, at: number, length: number, gain?: number, wave?: OscillatorType, to?: number];
const EFFECTS: Record<Effect, Note[]> = {
  click: [[520, 0, 0.05, 0.12, 'triangle']],
  paper: [[900, 0, 0.05, 0.05, 'triangle', 300], [500, 0.05, 0.06, 0.05, 'triangle', 240]],
  pick: [[420, 0, 0.07, 0.15, 'triangle'], [630, 0.08, 0.1, 0.15, 'triangle']],
  hang: [[420, 0, 0.08, 0.14, 'triangle'], [280, 0.1, 0.14, 0.14, 'triangle']],
  good: [[523, 0, 0.12, 0.16, 'triangle'], [659, 0.1, 0.12, 0.16, 'triangle'], [784, 0.2, 0.3, 0.16, 'triangle']],
  alarm: [[620, 0, 0.22, 0.12, 'square', 880], [880, 0.22, 0.22, 0.12, 'square', 620], [620, 0.44, 0.3, 0.12, 'square', 940]],
  bad: [[233, 0, 0.22, 0.2, 'sawtooth', 200], [185, 0.24, 0.4, 0.2, 'sawtooth', 150]],
  lose: [[392, 0, 0.2, 0.2, 'triangle'], [330, 0.2, 0.2, 0.2, 'triangle'], [262, 0.4, 0.2, 0.2, 'triangle'], [196, 0.6, 0.6, 0.2, 'triangle']],
  rescue: [[523, 0, 0.12, 0.16, 'triangle'], [784, 0.12, 0.12, 0.16, 'triangle'], [1047, 0.24, 0.4, 0.16, 'triangle']],
  blip: [[300, 0, 0.03, 0.05, 'triangle']],
  pop: [[500, 0, 0.09, 0.14, 'sine', 900]],
  dial: [[425, 0, 0.5, 0.08], [425, 0.8, 0.5, 0.08]],
  report: [[392, 0, 0.14, 0.14, 'triangle'], [494, 0.12, 0.14, 0.14, 'triangle'], [587, 0.24, 0.4, 0.14, 'triangle']],
};
const KEYS: Record<string, number> = { 1: 523, 9: 659, 3: 784, 0: 1047 };

export function createSound(): Sound {
  let ctx: AudioContext | null = null;
  let master: GainNode | null = null;
  let analyser: AnalyserNode | null = null;
  let voices: GainNode | null = null;
  let effects: GainNode | null = null;
  let muted = false;
  let volume: Volume = { voice: 80, effects: 80 };
  let ringTimer = 0;
  const files = new Map<string, Promise<AudioBuffer | null>>();
  const early = new Set<string>();
  const wave = new Uint8Array(256);

  /** 80 is the normal level, 100 a little louder. */
  const applyVolume = () => {
    if (!ctx) return;
    voices?.gain.setTargetAtTime(volume.voice / 80, ctx.currentTime, 0.02);
    effects?.gain.setTargetAtTime(volume.effects / 80, ctx.currentTime, 0.02);
  };
  const load = (id: string): Promise<AudioBuffer | null> => {
    let f = files.get(id);
    if (!f) {
      const c = ctx!;
      f = fetch(`./voice/${id}.mp3`)
        .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
        .then((b) => c.decodeAudioData(b))
        .catch(() => { files.delete(id); return null; });
      files.set(id, f);
    }
    return f;
  };
  const notes = (list: Note[]) => {
    if (!ctx || !effects || ctx.state !== 'running') return;
    for (const [freq, at, length, gain = 0.12, type = 'sine', to] of list) {
      const t = ctx.currentTime + at;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, t);
      if (to) o.frequency.exponentialRampToValueAtTime(to, t + length);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(gain, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + length);
      o.connect(g).connect(effects);
      o.start(t);
      o.stop(t + length + 0.02);
    }
  };
  const ringOnce = () => notes([
    [784, 0, 0.16, 0.1, 'triangle'], [988, 0.14, 0.16, 0.1, 'triangle'], [784, 0.28, 0.16, 0.1, 'triangle'], [988, 0.42, 0.3, 0.1, 'triangle']]);

  return {
    unlock() {
      try {
        if (!ctx) {
          ctx = new AudioContext();
          master = ctx.createGain();
          master.gain.value = muted ? 0 : 0.8;
          master.connect(ctx.destination);
          analyser = ctx.createAnalyser();
          analyser.fftSize = 256;
          voices = ctx.createGain();
          effects = ctx.createGain();
          // The mouth follows the voice before the volume, so it also moves when it is quiet.
          analyser.connect(voices).connect(master);
          effects.connect(master);
          applyVolume();
          for (const id of early) void load(id);
        }
        if (ctx.state !== 'running') void ctx.resume();
      } catch { /* The game works without sound. */ }
    },
    setMuted(on) {
      muted = on;
      if (ctx && master) master.gain.setTargetAtTime(on ? 0 : 0.8, ctx.currentTime, 0.02);
    },
    setVolume(v) { volume = v; applyVolume(); },
    preload(voice, texts) {
      if (!voice) return;
      for (const t of texts) { const id = voiceId(voice, t); if (ctx) void load(id); else early.add(id); }
    },
    say(voice, text, onEnd) {
      const started = performance.now();
      /** Reading time without a recording. */
      const readTime = 500 + text.length * 38;
      let source: AudioBufferSourceNode | null = null;
      let from = 0;
      let length = 0;
      let done = false;
      let timer = 0;
      const end = () => { if (done) return; done = true; clearTimeout(timer); onEnd(); };
      const readOnly = () => { timer = window.setTimeout(end, Math.max(0, readTime - (performance.now() - started))); };
      if (voice && ctx && analyser) {
        // A slow connection must not hold the talk up for long.
        timer = window.setTimeout(() => { if (!source) end(); }, 4000 + readTime);
        void load(voiceId(voice, text)).then((buffer) => {
          if (done) return;
          if (!buffer || !ctx || ctx.state !== 'running') { clearTimeout(timer); readOnly(); return; }
          clearTimeout(timer);
          source = ctx.createBufferSource();
          source.buffer = buffer;
          source.connect(analyser!);
          source.onended = end;
          from = ctx.currentTime;
          length = buffer.duration;
          source.start();
        });
      } else readOnly();
      return {
        stop() { done = true; clearTimeout(timer); try { source?.stop(); } catch { /* already over */ } },
        progress() {
          if (source && ctx) return Math.min(1, (ctx.currentTime - from) / length);
          return voice && ctx && !done && performance.now() - started < 4000 && files.has(voiceId(voice, text)) && ctx.state === 'running'
            ? 0 : Math.min(1, (performance.now() - started) / readTime);
        },
        loudness() {
          if (done) return 0;
          if (!source || !analyser) return voice ? Math.abs(Math.sin(performance.now() / 90)) * 0.5 : 0;
          analyser.getByteTimeDomainData(wave);
          let sum = 0;
          for (const v of wave) sum += ((v - 128) / 128) ** 2;
          return Math.min(1, Math.sqrt(sum / wave.length) * 4.2);
        },
      };
    },
    ring(on) {
      clearInterval(ringTimer);
      ringTimer = 0;
      if (on) { ringOnce(); ringTimer = window.setInterval(ringOnce, 2000); }
    },
    play(name) { notes(EFFECTS[name]); },
    key(digit, good) { notes([[good ? KEYS[digit] ?? 440 : 160, 0, 0.14, 0.14, 'triangle']]); },
    pause(paused) { if (ctx) void (paused ? ctx.suspend() : ctx.resume()); },
  };
}
