import type { ChoiceLine, Effect, Id, Line, PicRef, SoundRef, Story } from './types';

/** Everything the stage needs to draw one moment. Plain data and never changed in place, so it can be kept for going back. */
export interface Scene {
  place: PicRef | null;
  music: SoundRef | null;
  /** In the order they entered, which is also left to right. */
  cast: OnStage[];
  say: { who: Id | null; text: string; effect?: Effect } | null;
  choice: ChoiceLine | null;
  ended: boolean;
  /** Counts lines, so we know who was active longest ago. */
  turn: number;
}
export interface OnStage { who: Id; mood: Id; active: number }
/** A spot in the story: the next line to run. */
export interface Spot { path: Id; line: number }
/** A paused play-through. `returns` holds where to pick up again after each choice we're inside. */
export interface Moment { scene: Scene; next: Spot; returns: Spot[] }

export const MAX_ON_STAGE = 4;
const MAX_WITHOUT_PAUSE = 200;
const SPOTS = [[], [50], [27, 73], [20, 50, 80], [14, 38, 62, 86]];

export const emptyScene: Scene = { place: null, music: null, cast: [], say: null, choice: null, ended: false, turn: 0 };

/** Left positions in percent for a number of characters on stage. */
export const positions = (count: number): number[] => SPOTS[Math.min(count, MAX_ON_STAGE)];

/** Ids come from opened files, so names like "constructor" must not find anything. */
const pathOf = (story: Story, id: Id) => Object.hasOwn(story.paths, id) ? story.paths[id] : undefined;

function arrive(story: Story, scene: Scene, who: Id, mood: Id | undefined): OnStage[] {
  const character = story.cast.find(c => c.id === who);
  if (!character) return scene.cast;
  const here = scene.cast.find(c => c.who === who);
  const known = character.moods.some(m => m.id === mood);
  const next: OnStage = { who, mood: known ? mood! : here?.mood ?? character.moods[0]?.id ?? '', active: scene.turn };
  if (here) return scene.cast.map(c => c === here ? next : c);
  let cast = scene.cast;
  if (cast.length >= MAX_ON_STAGE) {
    const quietest = cast.reduce((a, b) => b.active < a.active ? b : a);
    cast = cast.filter(c => c !== quietest);
  }
  return [...cast, next];
}

/** Applies one line. Pure: scene + line -> new scene. */
export function step(story: Story, before: Scene, line: Line): Scene {
  const scene: Scene = { ...before, turn: before.turn + 1, choice: null, ended: false };
  switch (line.type) {
    case 'place': return { ...scene, place: line.pic };
    case 'music': return { ...scene, music: line.sound };
    case 'effect': return scene;
    case 'enter': return { ...scene, cast: arrive(story, scene, line.who, line.mood) };
    case 'leave': return { ...scene, cast: scene.cast.filter(c => c.who !== line.who) };
    case 'say': {
      const who = story.cast.some(c => c.id === line.who) ? line.who : null;
      return { ...scene, cast: who ? arrive(story, scene, who, line.mood) : scene.cast, say: { who, text: line.text, effect: line.effect } };
    }
    case 'choice': return { ...scene, choice: line };
    case 'end': return { ...scene, ended: true };
  }
}

/** A choice with no options can't be answered, so play walks past it. */
const waits = (line: Line) => line.type === 'say' || (line.type === 'choice' && line.options.length > 0);

/** The choices that lead into a path, outermost first. `line` is the choice's own position. */
export function chainTo(story: Story, target: Id): Spot[] {
  const leadsTo = (from: Id) => (pathOf(story, from)?.lines ?? []).flatMap((l, line) =>
    l.type === 'choice' ? l.options.map(o => ({ to: o.path, spot: { path: from, line } })) : []);

  // Shortest way from the start.
  const found = new Map<Id, Spot[]>([[story.start, []]]);
  for (const [from, chain] of found) { // a Map also visits what's added while looping
    if (from === target) return chain;
    for (const { to, spot } of leadsTo(from)) if (!found.has(to)) found.set(to, [...chain, spot]);
  }
  // Not reachable by choices alone ("Go to another path"): climb as far up as choices go.
  const chain: Spot[] = [], seen = new Set<Id>([target]);
  const all = Object.keys(story.paths).flatMap(leadsTo);
  for (let at = target; ;) {
    const up = all.find(l => l.to === at && !seen.has(l.spot.path));
    if (!up) return chain;
    chain.unshift(up.spot); seen.add(up.spot.path); at = up.spot.path;
  }
}

const after = (spot: Spot): Spot => ({ path: spot.path, line: spot.line + 1 });

/**
 * Where play continues once `spot` may have run past the end of its path. null = The End.
 * After "Go to another path", "back" means after the choice that normally leads into that path.
 * A path no choice leads into has nowhere to go back to, so it ends the story.
 */
export function settle(story: Story, spot: Spot, returns: Spot[]): { next: Spot; returns: Spot[]; line: Line } | null {
  for (let jumps = 0; jumps < MAX_WITHOUT_PAUSE;) {
    const path = pathOf(story, spot.path);
    if (path && spot.line < path.lines.length) return { next: spot, returns, line: path.lines[spot.line] };
    const then = path?.after ?? 'back';
    if (then === 'end' || spot.path === story.start && then === 'back') return null;
    if (then === 'back') {
      const last = returns.at(-1);
      if (!last) return null;
      spot = last; returns = returns.slice(0, -1);
    } else {
      if (!pathOf(story, then.goTo)) return null;
      spot = { path: then.goTo, line: 0 }; returns = chainTo(story, then.goTo).map(after); jumps++;
    }
  }
  return null;
}

/** Runs lines until one waits for a tap or the story ends. `effects` are the sounds passed on the way. */
export function advance(story: Story, from: Moment): { moment: Moment; effects: SoundRef[] } {
  let { scene, next, returns } = from;
  const effects: SoundRef[] = [];
  for (let count = 0; count < MAX_WITHOUT_PAUSE; count++) {
    const at = settle(story, next, returns);
    if (!at) break;
    scene = step(story, scene, at.line);
    next = after(at.next); returns = at.returns;
    if (at.line.type === 'effect') effects.push(at.line.sound);
    if (waits(at.line) || scene.ended) return { moment: { scene, next, returns }, effects };
  }
  return { moment: { scene: { ...scene, choice: null, ended: true }, next, returns }, effects };
}

export const begin = (story: Story): Moment => ({ scene: emptyScene, next: { path: story.start, line: 0 }, returns: [] });

/** Picks an option. A path that has gone missing counts as empty, so the story carries on after the choice. */
export function pick(moment: Moment, option: number): Moment {
  const chosen = moment.scene.choice?.options[option];
  if (!chosen) return moment;
  return { scene: { ...moment.scene, choice: null }, next: { path: chosen.path, line: 0 }, returns: [...moment.returns, moment.next] };
}

/** The scene after the first `count` lines of a path. Replays only the choices that lead there. */
function replay(story: Story, pathId: Id, count: number): Scene {
  let scene = emptyScene;
  for (const { path, line } of chainTo(story, pathId))
    for (const l of pathOf(story, path)!.lines.slice(0, line + 1)) scene = step(story, scene, l);
  scene = { ...scene, choice: null };
  for (const l of (pathOf(story, pathId)?.lines ?? []).slice(0, count)) scene = step(story, scene, l);
  return scene;
}
const indexOf = (story: Story, pathId: Id, lineId?: Id) => (pathOf(story, pathId)?.lines ?? []).findIndex(l => l.id === lineId);

/** The scene at a line, or at the end of the path if no line is given. */
export function sceneAt(story: Story, pathId: Id, lineId?: Id): Scene {
  const index = indexOf(story, pathId, lineId);
  return replay(story, pathId, index < 0 ? Infinity : index + 1);
}

/** Ready to play on from a line, or from the start of the path if no line is given. */
export function momentAt(story: Story, pathId: Id, lineId?: Id): Moment {
  const line = Math.max(0, indexOf(story, pathId, lineId));
  return { scene: replay(story, pathId, line), next: { path: pathId, line }, returns: chainTo(story, pathId).map(after) };
}
