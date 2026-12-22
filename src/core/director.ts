// file: src/core/director.ts
import {
  ANSWER_HOLD, ARRIVE_TIME, CARD_LAST4, DAY1_INSIDE_JOB_AT, DAY_TIME, DEVICE_GAP, DIAL_NUMBER,
  EARLY_ARREST_CHANCE, FIRST_ARRIVAL_LAPTOP, FIRST_ARRIVAL_PHONE, HEADLINE_TWICE_CHANCE,
  INSIDE_JOB_CHANCE, INSIDE_JOB_VARIANTS, LEAVE_TIME, SHEET_ROWS_MAX, SHEET_ROWS_MIN,
} from './config';
import { decideTimeFor, deriveTruth, deviceOf, fillText } from './contacts';
import { createRng, type Rng } from './rng';
import type {
  CheckSheetRow, ContactDef, Content, DayConfig, DayPlan, Device, FieldSpec, IdTag, InsideJobDef,
  LegitDef, MismatchLevel, OrgDef, PlannedContact, RunState, ScamContactType, ScamDef, TagSpec,
} from './types';

export interface BuildDayArgs {
  run: Pick<RunState, 'mode' | 'seed' | 'day' | 'leaks'>;
  config: DayConfig;
  content: Content;
  /** true: use config.authored. Only Day 1 of the first Run and ?day=1. */
  authored: boolean;
}

/** Arrivals are rounded up to the next step, so the last one keeps this distance. */
const MARGIN = 0.1;
/** Latest planned Inside Job, seconds before DAY_TIME. */
const INSIDE_LATEST = 10;
/** An Inside Job alone at the end of the LAPTOP list waits at least this long. */
const INSIDE_EARLIEST = 18;
/** A fake result is only believable near closing time, so these open last. */
const END_OF_DAY: readonly InsideJobDef['variant'][] = ['FAKE_RESULTS', 'FAKE_BADGE'];
const ATTEMPTS = 30;
const DEVICES: readonly Device[] = ['PHONE', 'LAPTOP'];

interface Entry { arriveAt: number; def: ContactDef; level: MismatchLevel | null; decideTime: number }

const channelOf = (device: Device) => (device === 'PHONE' ? 'SMS' : 'MAIL');
const firstArrival = (device: Device) => (device === 'PHONE' ? FIRST_ARRIVAL_PHONE : FIRST_ARRIVAL_LAPTOP);
const latestArrival = (day: number, device: Device) =>
  DAY_TIME - ARRIVE_TIME - decideTimeFor(day, channelOf(device)) - MARGIN;
const insideSlot = (day: number) => decideTimeFor(day, 'SMS') + 2 * DEVICE_GAP;

/** Full time a Contact keeps its Device busy, worst case. */
export function slotTime(day: number, device: Device): number {
  return ARRIVE_TIME + decideTimeFor(day, channelOf(device)) + ANSWER_HOLD + LEAVE_TIME + DEVICE_GAP;
}

/** Number of Contacts that fit on a Device on this Day. */
export function capacity(day: number, device: Device, withInsideJob: boolean): number {
  const room = latestArrival(day, device) - firstArrival(device)
    - (withInsideJob && device === 'LAPTOP' ? insideSlot(day) : 0);
  return Math.max(0, Math.floor(room / slotTime(day, device)) + 1);
}

function allTypes(content: Content): ScamContactType[] {
  return [...new Set(content.headlines.map((h) => h.type))];
}

function dailyOrder(seed: string, content: Content): ScamContactType[] {
  return createRng(seed + '#headlines').shuffle(allTypes(content));
}

/** Headline Scams of a Day. DAILY: from the seed. Empty after the last headline. */
export function headlinesFor(run: Pick<RunState, 'mode' | 'seed' | 'day'>, content: Content): ScamContactType[] {
  return run.mode === 'DAILY'
    ? dailyOrder(run.seed, content).slice(run.day - 1, run.day)
    : content.headlines.filter((h) => h.day === run.day).map((h) => h.type);
}

function knownTypes(run: BuildDayArgs['run'], content: Content): ScamContactType[] {
  const earlier = run.mode === 'DAILY'
    ? dailyOrder(run.seed, content).slice(0, run.day - 1)
    : content.headlines.filter((h) => h.day < run.day).map((h) => h.type);
  return [...new Set<ScamContactType>([...earlier, 'ACCOUNT_FROZEN', 'CUSTOMS_PARCEL'])];
}

/** The real ref with its last two different neighbouring digits swapped. */
function alikeRef(ref: string): string {
  for (let i = ref.length - 2; i >= 0; i--) {
    if (/\d\d/.test(ref.slice(i, i + 2)) && ref[i] !== ref[i + 1]) {
      return ref.slice(0, i) + ref[i + 1] + ref[i] + ref.slice(i + 2);
    }
  }
  return ref;
}

/** ID Tag from a spec. org is null for claim NAME. */
export function buildTag(def: ScamDef, spec: TagSpec, org: OrgDef | null, realRef: string): IdTag {
  const pick = (f: FieldSpec, real: string, alike: string) =>
    f === 'MATCH' ? real : f === 'ALIKE' ? alike : f.text;
  return {
    from: pick(spec.from, org?.from ?? '', org?.fromAlike ?? ''),
    ref: pick(spec.ref, realRef, alikeRef(realRef)),
    asks: spec.asks ?? def.asks,
  };
}

/** With 2 or more Mismatches: REF first, then FROM becomes a Match. Otherwise unchanged. */
export function applyLeakToTag(tag: IdTag, row: CheckSheetRow, org: OrgDef): IdTag {
  const fromWrong = tag.from !== row.from;
  const refWrong = tag.ref !== row.ref;
  const wrong = Number(fromWrong) + Number(refWrong) + Number(!row.mayAsk.includes(tag.asks));
  if (wrong < 2) return tag;
  if (refWrong) return { ...tag, ref: row.ref };
  if (fromWrong && !org.fromProtected) return { ...tag, from: row.from };
  return tag;
}

/** Last group of digits replaced by the same number of different digits from 2 to 9. */
function freshRef(ref: string, rng: Rng): string {
  return ref.replace(/\d+(?=\D*$)/, (g) => {
    const digits = rng.shuffle([2, 3, 4, 5, 6, 7, 8, 9]);
    return [...g].map((_, i) => digits[i % digits.length]).join('');
  });
}

/** Contacts of a generated Day. Never more per Device than `room`. */
function pickContacts(
  a: BuildDayArgs, headlines: readonly ScamContactType[], room: Record<Device, number>, rng: Rng,
): ContactDef[] {
  const { run, config, content } = a;
  const free = { ...room };
  const scams: ScamDef[] = [];
  const addScam = (types: readonly ScamContactType[]): boolean => {
    const fits = content.scams.filter((d) =>
      types.includes(d.type) && d.minDay <= run.day && free[deviceOf(d.channel)] > 0);
    if (fits.length === 0) return false;
    // Type first, so a type with two variants is not more likely. A second copy uses the other variant.
    const type = rng.pick([...new Set(fits.map((d) => d.type))]);
    const variants = fits.filter((d) => d.type === type);
    const unused = variants.filter((d) => !scams.includes(d));
    const def = rng.pick(unused.length ? unused : variants);
    scams.push(def);
    free[deviceOf(def.channel)]--;
    return true;
  };

  const scamCount = config.contactCount - config.legitCount;
  for (const h of headlines) if (scams.length < scamCount) addScam([h]);
  const known = headlines.length ? knownTypes(run, content) : allTypes(content);
  const early = (type: ScamContactType) => {
    if (!known.includes(type) && !headlines.includes(type) && scams.length < scamCount) addScam([type]);
  };
  if (run.leaks.CONTACTS) early('FAMILY_NEW_NUMBER');
  if (run.leaks.IDCARD && rng.chance(EARLY_ARREST_CHANCE)) early('DIGITAL_ARREST');
  if (headlines.length === 1 && rng.chance(HEADLINE_TWICE_CHANCE) && scams.length < scamCount) addScam(headlines);
  while (scams.length < scamCount) {
    const fresh = known.filter((t) => !scams.some((d) => d.type === t));
    if (!addScam(fresh) && !addScam(known) && !addScam(headlines)) break;
  }

  const copied = new Set(scams.map((d) => (d.claim.kind === 'ORG' ? d.claim.org : '')));
  const legits: LegitDef[] = [];
  let twins = 0;
  while (legits.length < config.legitCount) {
    const supportMissing = config.minSupport - legits.filter((d) => d.support).length;
    const placesAfter = config.legitCount - legits.length - 1;
    const fits = content.legits.filter((d) =>
      !legits.some((x) => x.type === d.type)
      && free[deviceOf(d.channel)] > 0
      && !(d.want.kind === 'ITEM' && run.leaks[d.want.item]));
    if (fits.length === 0) break;
    const allowed = fits.filter((d) => d.support || placesAfter >= supportMissing);
    const base = allowed.length ? allowed : fits;
    const twin = twins < config.twins ? base.filter((d) => copied.has(d.org)) : [];
    const support = supportMissing > 0 ? base.filter((d) => d.support) : [];
    const pool = twin.length ? twin : support.length ? support : base;
    const type = rng.pick([...new Set(pool.map((d) => d.type))]);
    const def = rng.pick(pool.filter((d) => d.type === type));
    if (twin.length) twins++;
    legits.push(def);
    free[deviceOf(def.channel)]--;
  }
  return [...scams, ...legits];
}

/** Arrival times per def (a def can come twice). The key null stands for the Inside Job. */
function schedule(
  defs: readonly ContactDef[], config: DayConfig, day: number, inside: InsideJobDef | null, rng: Rng,
): Map<ContactDef | null, number[]> {
  const times = new Map<ContactDef | null, number[]>();
  const put = (d: ContactDef | null, t: number) => times.set(d, [...(times.get(d) ?? []), t]);
  for (const device of DEVICES) {
    const own: (ContactDef | null)[] = defs.filter((d) => deviceOf(d.channel) === device);
    if (config.slots) {
      const slots = config.slots.filter((x) => x.device === device);
      rng.shuffle(own).forEach((d, i) => put(d, slots[i].at));
      continue;
    }
    const list = rng.shuffle(own);
    const late = inside !== null && END_OF_DAY.includes(inside.variant);
    if (inside && device === 'LAPTOP') {
      list.splice(late ? list.length : rng.int(Math.min(1, list.length), list.length), 0, null);
    }
    let t = firstArrival(device);
    let slack = Infinity;
    const base = list.map((d) => {
      const at = t;
      slack = Math.min(slack, (d ? latestArrival(day, device) : DAY_TIME - INSIDE_LATEST) - at);
      t += d ? slotTime(day, device) : insideSlot(day);
      return at;
    });
    const shift = list.map(() => (rng.next() * Math.max(0, slack)) / 2).sort((x, y) => x - y);
    list.forEach((d, i) => {
      let at = base[i] + shift[i];
      // Nothing follows the last entry on this Device, so it can safely move later.
      if (d === null && i === list.length - 1) {
        at = Math.max(at, late ? DAY_TIME - INSIDE_LATEST - rng.next() * 4 : INSIDE_EARLIEST);
      }
      put(d, at);
    });
  }
  if (config.slots && inside) put(null, config.insideJobAt ?? DAY1_INSIDE_JOB_AT);
  return times;
}

function buildSheet(
  entries: readonly Entry[], content: Content, authored: DayConfig['authored'], rng: Rng,
): { sheet: CheckSheetRow[]; refs: Map<string, string> } {
  const refs = new Map(content.orgs.map((o) => [o.id, authored ? o.ref : freshRef(o.ref, rng)]));
  let ids: string[];
  if (authored) ids = [...authored.sheet];
  else {
    const set = new Set<string>();
    for (const { def } of entries) if (def.truth === 'LEGIT') set.add(def.org);
    for (const { def } of entries) {
      if (def.truth === 'SCAM' && def.claim.kind === 'ORG' && set.size < SHEET_ROWS_MAX) set.add(def.claim.org);
    }
    for (const o of rng.shuffle(content.orgs)) if (set.size < SHEET_ROWS_MIN) set.add(o.id);
    ids = rng.shuffle([...set]);
  }
  const sheet = ids.flatMap((id): CheckSheetRow[] => {
    const o = content.orgs.find((x) => x.id === id);
    return o ? [{
      id, name: o.name, from: o.from, ref: refs.get(id) ?? o.ref, mayAsk: o.mayAsk, greyed: false, mark: 'NONE',
    }] : [];
  });
  return { sheet, refs };
}

function planContact(
  e: Entry, a: BuildDayArgs, sheet: readonly CheckSheetRow[], refs: Map<string, string>, code: string,
): PlannedContact {
  const { def } = e;
  const { content, run } = a;
  const orgId = def.truth === 'LEGIT' ? def.org : def.claim.kind === 'ORG' ? def.claim.org : null;
  const org = content.orgs.find((o) => o.id === orgId) ?? null;
  const ref = org ? refs.get(org.id) ?? org.ref : '';
  let tag: IdTag;
  let lines = [...def.lines, def.ask];
  let leakUsed: PlannedContact['leakUsed'] = null;
  if (def.truth === 'LEGIT') tag = { from: org?.from ?? '', ref, asks: def.asks };
  else {
    const spec = (e.level && def.tags[e.level]) ?? def.tags.OBVIOUS ?? def.tags.ONE_FIELD;
    tag = spec ? buildTag(def, spec, org, ref) : { from: '', ref: '', asks: def.asks };
    const lt = def.leakTexts.find((x) => run.leaks[x.leak]);
    if (lt) {
      leakUsed = lt.leak;
      lines = [...(lt.lines ?? def.lines), lt.ask ?? def.ask];
      const row = sheet.find((r) => r.id === orgId);
      if (org && row) tag = applyLeakToTag(tag, row, org);
    }
  }
  const name = org?.name ?? (def.truth === 'SCAM' && def.claim.kind === 'NAME' ? def.claim.name : '');
  return {
    arriveAt: e.arriveAt, device: deviceOf(def.channel), def, name, tag,
    lines: lines.map((l) => fillText(l, { code, ref, last4: CARD_LAST4 })),
    level: e.level, leakUsed, code, decideTime: e.decideTime,
  };
}

export function buildDay(args: BuildDayArgs): DayPlan {
  const { run, config, content } = args;
  const rng = createRng(run.seed + '#' + run.day);
  const headlines = headlinesFor(run, content);
  const authored = args.authored ? config.authored : null;
  const entries: Entry[] = [];
  let inside: { at: number; def: InsideJobDef } | null = null;

  if (authored) {
    for (const r of authored.rows) {
      const def = [...content.scams, ...content.legits].find((d) => d.id === r.defId);
      if (!def) throw new Error(`Day ${run.day}: unknown def ${r.defId}`);
      entries.push({
        arriveAt: r.at, def, level: r.level, decideTime: r.decideTime ?? decideTimeFor(run.day, def.channel),
      });
    }
    inside = { at: config.insideJobAt ?? DAY1_INSIDE_JOB_AT, def: content.insideJobs.FAKE_RESULTS };
  } else {
    const ir = rng.fork('inside');
    const insideDef = ir.chance(INSIDE_JOB_CHANCE) ? content.insideJobs[ir.pick(INSIDE_JOB_VARIANTS)] : null;
    const roomOn = (d: Device) => (config.slots
      ? config.slots.filter((x) => x.device === d).length : capacity(run.day, d, insideDef !== null));
    const room = { PHONE: roomOn('PHONE'), LAPTOP: roomOn('LAPTOP') };
    let defs: ContactDef[] = [];
    for (let k = 0; k < ATTEMPTS && defs.length < config.contactCount; k++) {
      const next = pickContacts(args, headlines, room, rng.fork('contacts' + k));
      if (next.length > defs.length) defs = next;
    }
    const levels = rng.fork('levels');
    const times = schedule(defs, config, run.day, insideDef, rng.fork('schedule'));
    for (const def of defs) {
      let level: MismatchLevel | null = null;
      if (def.truth === 'SCAM') {
        const has = config.levels.filter((l) => def.tags[l]);
        level = has.length ? levels.pick(has) : 'OBVIOUS';
      }
      entries.push({
        arriveAt: times.get(def)?.shift() ?? 0, def, level, decideTime: decideTimeFor(run.day, def.channel),
      });
    }
    const at = times.get(null)?.[0];
    if (insideDef && at !== undefined) inside = { at, def: insideDef };
  }
  entries.sort((a, b) => a.arriveAt - b.arriveAt);

  const cr = rng.fork('codes');
  const used = new Set<string>([DIAL_NUMBER]);
  const newCode = (): string => {
    let c: string;
    do c = String(cr.int(1000, 9999)); while (used.has(c));
    used.add(c);
    return c;
  };
  const codes = entries.map(newCode);
  const insideCode = newCode();

  let sheet: CheckSheetRow[] = [];
  let contacts: PlannedContact[] = [];
  for (let k = 0; k < ATTEMPTS; k++) {
    const built = buildSheet(entries, content, authored, rng.fork('sheet' + k));
    sheet = built.sheet;
    contacts = entries.map((e, i) => planContact(e, args, sheet, built.refs, codes[i]));
    if (contacts.every((c) => deriveTruth(c.name, c.tag, sheet) === c.def.truth)) break;
  }
  return {
    day: run.day, intro: config.intro, headlines, sheet, contacts,
    insideJob: inside && { ...inside, code: insideCode },
  };
}
