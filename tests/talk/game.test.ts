import { describe, expect, it } from 'vitest';
import { CASE_ORDER } from '../../src/data/cases';
import { fact, FACTS, type FactId } from '../../src/talk/facts';
import {
  answerTo, ask, checkOfficial, current, DAYS, decide, grade, isScam, makeTruth, mismatchesOf, newGame, next, nextDay, notAsked,
  pickUp, planDay, questionsFor, rescue, START_MONEY, type Game,
} from '../../src/talk/game';
import { allVoiceLines, PEOPLE, voiceId } from '../../src/talk/people';

const play = (g: Game, right: boolean) => {
  while (g.phase !== 'REPORT' && g.phase !== 'BROKE') { pickUp(g); decide(g, isScam(current(g)) === right); next(g); }
};

describe('fairness', () => {
  it('a scammer always has a wrong detail, a real caller never', () => {
    for (let s = 0; s < 300; s++) {
      const g = newGame('s' + s, s % 5 === 0);
      for (let day = 1; day <= 12; day++) {
        const visits = planDay(g.seed, day, g.truth);
        expect(new Set(visits.map(isScam)).size).toBe(2);
        for (const v of visits) {
          if (v.kind === 'INSIDE') continue;
          const askable = mismatchesOf(g, v).filter((m) => m.label !== 'Number');
          if (isScam(v)) expect(askable.length).toBeGreaterThan(0);
          else expect(mismatchesOf(g, v)).toEqual([]);
        }
      }
    }
  });

  it('spoken answers contain the value that is written down', () => {
    const plain = (t: string) => t.toLowerCase().replace(/^the /, '');
    for (const p of PEOPLE) for (const a of p.asks) {
      const f = fact(a.fact);
      const words = (v: string) => plain(v).replace(/s$/, '');
      expect(plain(a.a), `${p.id} ${a.fact}`).toContain(words(f.a));
      expect(plain(a.b), `${p.id} ${a.fact}`).toContain(words(f.b));
      expect(plain(a.dodge)).not.toContain(words(f.a));
      expect(f.a).not.toBe(f.b);
    }
  });

  it('the hand-written Days name only facts their caller knows, and four Days never repeat a scam', () => {
    const seen: string[] = [];
    for (const day of DAYS) for (const v of day) {
      const p = PEOPLE.find((x) => x.id === v.who)!;
      for (const id of Object.keys(v.bad ?? {})) expect(p.asks.map((a) => a.fact)).toContain(id as FactId);
      if (v.fake !== undefined) seen.push(p.fakes[v.fake]!.type);
    }
    expect(new Set(seen).size).toBe(seen.length);
  });

  it('every scam of the Case Files can be met', () => {
    const types = [...PEOPLE.flatMap((p) => p.fakes.map((f) => f.type)), 'INSIDE_JOB'];
    expect([...types].sort()).toEqual([...CASE_ORDER].sort());
  });

  it('real callers never want a PIN, an OTP or a deposit', () => {
    for (const p of PEOPLE) expect(p.real.want).not.toMatch(/deposit|gift card|your PIN|the OTP|scan/i);
  });
});

describe('a game', () => {
  it('asks, notes and answers', () => {
    const g = newGame('x', true);
    expect(ask(g, 'lampOrder')).toBeNull();
    pickUp(g);
    expect(ask(g, 'lampOrder')).toContain('TC-4417');
    ask(g, 'lampOrder');
    expect(g.notes).toHaveLength(1);
    const v = current(g);
    if (v.kind === 'CALLER') for (const q of questionsFor(v)) expect(answerTo(v, q).length).toBeGreaterThan(5);
  });

  it('good player wins, bad player loses money, 1930 brings part of it back once', () => {
    const good = newGame('x', true);
    play(good, true);
    expect(good.money).toBe(START_MONEY);
    expect(grade(good.rows)).toBe('S');
    expect(good.cases).toEqual(['ACCOUNT_FROZEN', 'CUSTOMS_PARCEL', 'INSIDE_JOB']);
    nextDay(good);
    expect([good.day, good.index, good.phase]).toEqual([2, 0, 'RINGING']);

    const bad = newGame('x', true);
    next(bad); pickUp(bad); decide(bad, true); next(bad);
    pickUp(bad); expect(decide(bad, false)).toBe('FOOLED');
    const low = bad.money;
    expect(rescue(bad)).toBe(6000);
    expect(rescue(bad)).toBe(0);
    expect(bad.money).toBe(low + 6000);
    play(bad, false);
    while (bad.phase === 'REPORT') { nextDay(bad); play(bad, false); }
    expect(bad.phase).toBe('BROKE');
  });

  it('two check calls per Day, one per caller, always true', () => {
    const g = newGame('x', true);
    pickUp(g);
    expect(checkOfficial(g)).toBe(true);
    expect(checkOfficial(g)).toBeNull();
    decide(g, false); next(g); pickUp(g);
    expect(checkOfficial(g)).toBe(false);
    decide(g, true); next(g); pickUp(g);
    expect(checkOfficial(g)).toBeNull();
  });

  it('papers change between games but not in the first one', () => {
    expect(Object.values(makeTruth('a', true)).every((v) => v === 'a')).toBe(true);
    expect(makeTruth('a', false)).toEqual(makeTruth('a', false));
    expect(makeTruth('a', false)).not.toEqual(makeTruth('b', false));
    expect(makeTruth('a', false).name).toBe('a');
    expect(Object.keys(makeTruth('a', false))).toHaveLength(Object.keys(FACTS).length);
  });
});

describe('details that were never asked', () => {
  it('Day 4: Tara copies the number, and the result says what was not asked', () => {
    const g = newGame('t', true, 4);
    g.index = g.visits.findIndex((v) => v.kind === 'CALLER' && v.who === 'SIM');
    pickUp(g);
    expect(notAsked(g)).toContain('simReq');
    expect(decide(g, false)).toBe('FOOLED');
    expect(g.rows.at(-1)!.mismatches).toMatchObject([{ label: 'Request no.', seen: false }]);
  });
  it('an asked detail counts as seen', () => {
    const g = newGame('t', true, 4);
    g.index = g.visits.findIndex((v) => v.kind === 'CALLER' && v.who === 'SIM');
    pickUp(g);
    ask(g, 'simReq');
    expect(notAsked(g)).not.toContain('simReq');
    decide(g, true);
    expect(g.rows.at(-1)!.mismatches[0]!.seen).toBe(true);
  });
});

describe('recordings', () => {
  it('every spoken line has its file', () => {
    const files = new Set(Object.keys(import.meta.glob('/public/voice/*.mp3')));
    const missing = allVoiceLines().filter((l) => !files.has(`/public/voice/${voiceId(l.voice, l.text)}.mp3`));
    expect(missing).toEqual([]);
  });

  it('ids are unique and lines fit the speech bubble', () => {
    const lines = allVoiceLines();
    expect(new Set(lines.map((l) => voiceId(l.voice, l.text))).size).toBe(lines.length);
    for (const l of lines) expect(l.text.length).toBeLessThanOrEqual(125);
  });
});
