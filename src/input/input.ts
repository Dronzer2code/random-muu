// file: src/input/input.ts
import type { Digit, InputAction, InputFrame, Vec2, Viewport } from '../core/types';
import { COMPACT_BELOW_PX, MUTE_RECT, VIEW_H } from '../core/config';

export interface InputHandlers {
  onMute(): void;
  /** Every pointerdown and keydown, before anything else. Returns true to swallow it (resume from pause). */
  onAnyInput(): boolean;
}
export interface InputSource {
  /** All actions since the last take(). Empties the queue. */
  take(): InputFrame;
  /** false while a DOM screen is shown: keys and pointer then belong to the page. */
  setEnabled(on: boolean): void;
  /** Adds CANCEL and drops all other queued actions. */
  cancel(): void;
}

function keyAction(key: string): InputAction | null {
  if (/^[0-9]$/.test(key)) return { type: 'DIGIT', digit: Number(key) as Digit };
  switch (key.toLowerCase()) {
    case ' ': return { type: 'ALERT' };
    case 'tab': return { type: 'SWITCH_TARGET' };
    case 'x': return { type: 'CLOSE_PANEL' };
    case 'enter': return { type: 'CONFIRM' };
    default: return null;
  }
}

export function createInput(canvas: HTMLCanvasElement, viewport: () => Viewport, h: InputHandlers): InputSource {
  let queue: InputAction[] = [];
  let hover: Vec2 | null = null;
  let enabled = false;
  const down = new Set<number>();

  const toLogical = (e: PointerEvent): Vec2 => {
    const box = canvas.getBoundingClientRect();
    const v = viewport();
    return {
      x: (e.clientX - box.left - v.offsetX) / v.scale,
      y: (e.clientY - box.top - v.offsetY) / v.scale,
    };
  };

  const cancel = () => {
    down.clear();
    queue = [{ type: 'CANCEL' }];
  };

  // Window, capture phase: runs before the canvas and before any button of a DOM screen.
  window.addEventListener('pointerdown', (e) => {
    if (h.onAnyInput()) e.stopPropagation();
  }, { capture: true });

  window.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (enabled && (e.key === ' ' || e.key === 'Tab')) e.preventDefault();
    if (e.repeat) return;
    if (h.onAnyInput()) {
      e.stopPropagation();
      return;
    }
    if (e.key.toLowerCase() === 'm') {
      h.onMute();
      return;
    }
    const action = enabled ? keyAction(e.key) : null;
    if (action) queue.push(action);
  }, { capture: true });

  window.addEventListener('blur', () => {
    down.clear();
    hover = null;
    if (enabled) queue.push({ type: 'CANCEL' });
  });

  canvas.addEventListener('pointerdown', (e) => {
    if (!enabled || e.button !== 0) return;
    const at = toLogical(e);
    const m = MUTE_RECT;
    if (at.x >= m.x && at.x <= m.x + m.w && at.y >= m.y && at.y <= m.y + m.h) {
      h.onMute();
      return;
    }
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      // The pointer is already gone; its up or cancel event follows.
    }
    down.add(e.pointerId);
    hover = null;
    queue.push({ type: 'DOWN', pointerId: e.pointerId, at });
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!enabled) return;
    if (down.has(e.pointerId)) {
      const move: InputAction = { type: 'MOVE', pointerId: e.pointerId, at: toLogical(e) };
      const last = queue.at(-1);
      if (last?.type === 'MOVE' && last.pointerId === e.pointerId) queue[queue.length - 1] = move;
      else queue.push(move);
    } else if (e.pointerType === 'mouse' && e.buttons === 0) {
      hover = toLogical(e);
    }
  });

  canvas.addEventListener('pointerup', (e) => {
    if (!down.delete(e.pointerId) || !enabled) return;
    queue.push({ type: 'UP', pointerId: e.pointerId, at: toLogical(e) });
  });

  canvas.addEventListener('pointercancel', (e) => {
    if (down.delete(e.pointerId) && enabled) queue.push({ type: 'CANCEL' });
  });
  canvas.addEventListener('pointerleave', () => { hover = null; });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  return {
    take() {
      const actions = queue;
      queue = [];
      return { actions, hover, compact: VIEW_H * viewport().scale < COMPACT_BELOW_PX };
    },
    setEnabled(on) {
      if (on === enabled) return;
      enabled = on;
      hover = null;
      cancel();
    },
    cancel,
  };
}
