import { newId, type Character, type ChoiceLine, type ChoiceOption, type Effect, type Id, type Line, type Path, type PicRef, type SoundRef, type Story } from './types';

/**
 * Every change to a story. Each takes a story and returns a new one, sharing what didn't change.
 * If there was nothing to change, the same story comes back, so undo doesn't gain an empty step.
 */

export const MIN_OPTIONS = 2, MAX_OPTIONS = 4;

function withPath(story: Story, id: Id, change: (path: Path) => Path): Story {
  if (!Object.hasOwn(story.paths, id)) return story;
  const path = story.paths[id], next = change(path);
  return next === path ? story : { ...story, paths: { ...story.paths, [id]: next } };
}
function withLine(story: Story, pathId: Id, lineId: Id, change: (line: Line) => Line): Story {
  return withPath(story, pathId, path => {
    const i = path.lines.findIndex(l => l.id === lineId); if (i < 0) return path;
    const next = change(path.lines[i]);
    return next === path.lines[i] ? path : { ...path, lines: path.lines.with(i, next) };
  });
}
const withChoice = (story: Story, pathId: Id, lineId: Id, change: (line: ChoiceLine) => ChoiceLine) =>
  withLine(story, pathId, lineId, l => l.type === 'choice' ? change(l) : l);

export const setTitle = (story: Story, title: string): Story => title === story.title ? story : { ...story, title };

// ---- lines ----

/** Adds after a line, or at the end of the path. "The end" stays last, because nothing after it would play. */
export function addLine(story: Story, pathId: Id, line: Line, afterId?: Id | null): Story {
  return withPath(story, pathId, path => {
    const found = path.lines.findIndex(l => l.id === afterId);
    const end = path.lines.at(-1)?.type === 'end' ? path.lines.length - 1 : path.lines.length;
    return { ...path, lines: path.lines.toSpliced(found < 0 ? end : found + 1, 0, line) };
  });
}

export interface LineChanges { who?: Id | null; mood?: Id; text?: string; effect?: Effect; pic?: PicRef; sound?: SoundRef | null }
const FIELDS: Record<Line['type'], (keyof LineChanges)[]> = {
  say: ['who', 'mood', 'text', 'effect'], enter: ['who', 'mood'], leave: ['who'],
  place: ['pic'], music: ['sound'], effect: ['sound'], choice: [], end: [],
};
/** Changes only what that kind of line has. Giving a line to someone without its mood drops the mood. */
export function editLine(story: Story, pathId: Id, lineId: Id, changes: LineChanges): Story {
  return withLine(story, pathId, lineId, line => {
    const old = line as LineChanges, next: LineChanges = { ...old };
    for (const key of FIELDS[line.type]) if (key in changes) {
      if (changes[key] === undefined) delete next[key]; else Object.assign(next, { [key]: changes[key] });
    }
    if (next.mood && !story.cast.find(c => c.id === next.who)?.moods.some(m => m.id === next.mood)) delete next.mood;
    return FIELDS[line.type].every(k => next[k] === old[k]) ? line : next as Line;
  });
}

/** Moves a line up (-1) or down (1). */
export function moveLine(story: Story, pathId: Id, lineId: Id, by: number): Story {
  return withPath(story, pathId, path => {
    const from = path.lines.findIndex(l => l.id === lineId), to = from + by;
    if (from < 0 || !by || to < 0 || to >= path.lines.length) return path;
    return { ...path, lines: path.lines.toSpliced(from, 1).toSpliced(to, 0, path.lines[from]) };
  });
}

/** Deleting a choice also deletes the paths only it led to. */
export const deleteLine = (story: Story, pathId: Id, lineId: Id): Story => dropLostPaths(story,
  withPath(story, pathId, path => path.lines.some(l => l.id === lineId) ? { ...path, lines: path.lines.filter(l => l.id !== lineId) } : path));

// ---- choices ----

const newOption = (): ChoiceOption => ({ id: newId(), text: '', path: newId() });
const emptyPaths = (options: ChoiceOption[]) => Object.fromEntries(options.map(o => [o.path, { id: o.path, lines: [], after: 'back' } satisfies Path]));

/** Adds a choice with two empty options, each with its own empty path. */
export function addChoice(story: Story, pathId: Id, afterId?: Id | null, id: Id = newId()): Story {
  if (!Object.hasOwn(story.paths, pathId)) return story;
  const options = [newOption(), newOption()];
  return addLine({ ...story, paths: { ...story.paths, ...emptyPaths(options) } }, pathId, { id, type: 'choice', options }, afterId);
}

export function addOption(story: Story, pathId: Id, lineId: Id): Story {
  const option = newOption();
  const next = withChoice(story, pathId, lineId, l => l.options.length >= MAX_OPTIONS ? l : { ...l, options: [...l.options, option] });
  return next === story ? story : { ...next, paths: { ...next.paths, ...emptyPaths([option]) } };
}

export const editOption = (story: Story, pathId: Id, lineId: Id, optionId: Id, text: string): Story =>
  withChoice(story, pathId, lineId, l => l.options.some(o => o.id === optionId && o.text !== text)
    ? { ...l, options: l.options.map(o => o.id === optionId ? { ...o, text } : o) } : l);

/** A choice keeps at least two options. To get rid of it, delete the whole choice. */
export const deleteOption = (story: Story, pathId: Id, lineId: Id, optionId: Id): Story => dropLostPaths(story,
  withChoice(story, pathId, lineId, l => l.options.length > MIN_OPTIONS && l.options.some(o => o.id === optionId)
    ? { ...l, options: l.options.filter(o => o.id !== optionId) } : l));

/** Sets what happens when a path runs out of lines. */
export const setAfter = (story: Story, pathId: Id, after: Path['after']): Story => withPath(story, pathId, path =>
  JSON.stringify(path.after) === JSON.stringify(after) ? path : { ...path, after });

/** Every path play can get to, through choices or "Go to another path". */
function reachable(story: Story): Set<Id> {
  const found = new Set<Id>([story.start]);
  for (const id of found) { // a Set also visits what's added while looping
    if (!Object.hasOwn(story.paths, id)) continue;
    const { lines, after } = story.paths[id];
    for (const l of lines) if (l.type === 'choice') for (const o of l.options) found.add(o.path);
    if (typeof after === 'object') found.add(after.goTo);
  }
  return found;
}
/** Removes the paths this edit cut off. Paths another path still goes to are kept. */
function dropLostPaths(before: Story, after: Story): Story {
  if (before === after) return after;
  const had = reachable(before), has = reachable(after);
  const paths = Object.entries(after.paths).filter(([id]) => has.has(id) || !had.has(id));
  return paths.length === Object.keys(after.paths).length ? after : { ...after, paths: Object.fromEntries(paths) };
}

// ---- cast and places ----

export const addCharacter = (story: Story, character: Character): Story =>
  story.cast.some(c => c.id === character.id) ? story : { ...story, cast: [...story.cast, character] };

/** Puts a place in the story's own list, once. */
export const addPlace = (story: Story, name: string, pic: PicRef): Story =>
  story.places.some(p => p.pic === pic) ? story : { ...story, places: [...story.places, { id: newId(), name, pic }] };

/** Remembers when the story was last backed up. This isn't a change to the story itself, so `changedAt` stays. */
export const setBackedUp = (story: Story, at: number): Story => ({ ...story, backedUpAt: at });
