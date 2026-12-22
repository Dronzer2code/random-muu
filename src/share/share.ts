// file: src/share/share.ts
import type { RunState } from '../core/types';
import { SHARE } from '../data/lines';

/** More marks than this are shown as counts. */
const MAX_MARKS = 24;

function marks({ stats }: RunState): string {
  const { good, rescued, wrong, gotPast } = SHARE.marks;
  const groups: [string, number][] = [
    [good, stats.wins],
    [rescued, stats.rescued],
    [wrong, stats.falseAlerts + stats.missed],
    // stats.gotPast counts every theft, also the rescued ones.
    [gotPast, Math.max(0, stats.gotPast - stats.rescued)],
  ];
  const total = groups.reduce((sum, [, n]) => sum + n, 0);
  return total <= MAX_MARKS
    ? groups.map(([mark, n]) => mark.repeat(n)).join('')
    : groups.filter(([, n]) => n > 0).map(([mark, n]) => `${mark} ${n}`).join('  ');
}

export function shareText(run: RunState, url: string): string {
  const values: Record<string, string> = {
    mode: run.mode === 'DAILY' ? SHARE.daily.replace('{date}', run.seed) : '',
    days: String(run.daysSurvived),
    points: run.points.toLocaleString('en-IN'),
    marks: marks(run),
    url,
  };
  const template = run.daysSurvived === 1 ? SHARE.template.replace('Days', 'Day') : SHARE.template;
  return template
    .replace(/\{(\w+)\}/g, (whole, key: string) => values[key] ?? whole)
    .split('\n').map((line) => line.trim()).filter(Boolean).join('\n');
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return copyByEvent(text);
  }
}

/** For browsers without clipboard access, for example on plain http. */
function copyByEvent(text: string): boolean {
  let done = false;
  const onCopy = (e: ClipboardEvent) => {
    if (!e.clipboardData) return;
    e.clipboardData.setData('text/plain', text);
    e.preventDefault();
    done = true;
  };
  document.addEventListener('copy', onCopy);
  try {
    return document.execCommand('copy') && done;
  } catch {
    return false;
  } finally {
    document.removeEventListener('copy', onCopy);
  }
}
