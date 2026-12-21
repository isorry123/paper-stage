import type { Id, Path, Story } from './types';
import { chainTo } from './walk';

/** Words for paths, for the trail, the choice cards and the Paths tab. */

const pathOf = (story: Story, id: Id): Path | undefined => Object.hasOwn(story.paths, id) ? story.paths[id] : undefined;

/** A path is called what the reader picks to get there. */
export function pathName(story: Story, id: Id): string {
  if (id === story.start) return 'Start';
  for (const path of Object.values(story.paths)) for (const line of path.lines) if (line.type === 'choice') {
    const i = line.options.findIndex(o => o.path === id);
    if (i >= 0) return line.options[i].text.trim() || `Option ${i + 1}`;
  }
  return 'Path without a choice';
}

/** The paths from Start to this one, this one last. */
export const trail = (story: Story, id: Id): Id[] => [...chainTo(story, id).map(s => s.path), id];

export const lineCount = (n: number): string => n === 1 ? '1 line' : `${n} lines`;

/** "6 lines, then back here" */
export function pathSummary(story: Story, id: Id): string {
  const path = pathOf(story, id);
  if (!path?.lines.length && (!path || path.after === 'back')) return 'Nothing written yet';
  const { after, lines } = path;
  const then = lines.at(-1)?.type === 'end' || after === 'end' ? 'the end' : after === 'back' ? 'back here' : pathName(story, after.goTo);
  return `${lineCount(lines.length)}, then ${then}`;
}

export interface Row { id: Id; depth: number }
/** Every path once, each under the path whose choice leads to it. Ones no choice leads to come last. */
export function outline(story: Story): Row[] {
  const rows: Row[] = [], seen = new Set<Id>();
  const visit = (id: Id, depth: number) => {
    const path = pathOf(story, id); if (!path || seen.has(id)) return;
    seen.add(id); rows.push({ id, depth });
    for (const l of path.lines) if (l.type === 'choice') for (const o of l.options) visit(o.path, depth + 1);
  };
  visit(story.start, 0);
  for (const id of Object.keys(story.paths)) visit(id, 0);
  return rows;
}

export const allLines = (story: Story): number => Object.values(story.paths).reduce((n, p) => n + p.lines.length, 0);
