import type { Story } from './types';

/** Undo and redo: whole stories, which is cheap because unchanged parts are shared. */
export interface History {
  now: Story; past: Story[]; future: Story[];
  /** The field being typed in. Its changes count as one step until settle(). */
  typing?: string;
}
export const MAX_STEPS = 100;

export const newHistory = (now: Story): History => ({ now, past: [], future: [] });

/** Adds a step. Give `field` while someone types, so a whole message is one undo and not one per letter. */
export function commit(h: History, next: Story, field?: string): History {
  if (next === h.now) return h;
  const past = field && field === h.typing ? h.past : [...h.past, h.now].slice(-MAX_STEPS);
  return { now: next, past, future: [], typing: field };
}
/** The field lost focus: the next typing is a new step. */
export const settle = (h: History): History => h.typing ? { ...h, typing: undefined } : h;

export function undo(h: History): History {
  const now = h.past.at(-1);
  return now ? { now, past: h.past.slice(0, -1), future: [h.now, ...h.future] } : h;
}
export function redo(h: History): History {
  const [now, ...future] = h.future;
  return now ? { now, past: [...h.past, h.now], future } : h;
}
/** Changes every step the same way, for things undo shouldn't take back. */
export const everyStep = (h: History, change: (story: Story) => Story): History =>
  ({ ...h, now: change(h.now), past: h.past.map(change), future: h.future.map(change) });
