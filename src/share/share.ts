// file: src/share/share.ts
import type { RunResult } from '../core/types';
import { grade, type Game } from '../talk/game';

const MARKS = { CAUGHT: '🟩', HELPED: '🟩', FALSE_ALERT: '🟨', FOOLED: '🟥' } as const;

export function shareText(g: Pick<Game, 'day' | 'points' | 'rows' | 'seed'>, mode: RunResult['mode'], url: string): string {
  const title = mode === 'DAILY' ? `WHO'S ASKING? Daily Desk ${g.seed}` : `WHO'S ASKING? Day ${g.day}`;
  return [
    title,
    `Grade ${grade(g.rows)}, ${g.points.toLocaleString('en-IN')} points`,
    g.rows.map((r) => (r.rescued > 0 ? '🟦' : MARKS[r.verdict])).join(''),
    `Can you tell who is real? ${url}`,
  ].join('\n');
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
