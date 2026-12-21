import { emptyScene, step, type Scene } from './walk';
import { storybook } from './themes';
import { newId, type Story } from './types';

/** An empty story, ready to write. */
export function newStory(title: string): Story {
  const start = newId();
  return {
    version: 1, id: newId(), title, changedAt: Date.now(), shape: '4:3', cast: [], places: [], sounds: [], fonts: [],
    look: storybook, volume: { music: .6, fx: .8 }, start, paths: { [start]: { id: start, lines: [], after: 'back' } },
  };
}

/** The same story as a separate one. Its copy hasn't been backed up. */
export function copyStory(story: Story, taken: string[]): Story {
  const { backedUpAt: _, ...rest } = story;
  return { ...rest, id: newId(), title: freshTitle(story.title, taken), changedAt: Date.now() };
}

/** "My story", then "My story 2", "My story 3" and so on. */
export function freshTitle(title: string, taken: string[]): string {
  if (!taken.includes(title)) return title;
  const base = title.replace(/ \d+$/, '');
  for (let n = 2; ; n++) if (!taken.includes(`${base} ${n}`)) return `${base} ${n}`;
}

/** The picture for a story's cover: the first moment before any choice with the most characters, without its text box. */
export function coverScene(story: Story): Scene {
  let scene = emptyScene, best = emptyScene;
  for (const line of story.paths[story.start]?.lines ?? []) {
    if (line.type === 'choice') break;
    scene = step(story, scene, line);
    if (!best.place && !best.cast.length || scene.cast.length > best.cast.length) best = scene;
  }
  return { ...best, say: null, choice: null, ended: false };
}
