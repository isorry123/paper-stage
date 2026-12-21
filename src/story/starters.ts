import { newId, type Character, type Id } from './types';

/** The built-in characters as data. Their pictures are in src/starter/art.js under the same key. */
export const STARTERS: Record<string, { name: string; color: string; voice: number }> = {
  hana: { name: 'Hana', color: '#d9508a', voice: 62 },
  mochi: { name: 'Mochi', color: '#e98a2d', voice: 40 },
  ren: { name: 'Ren', color: '#2f8f6b', voice: 45 },
  bolt: { name: 'Bolt', color: '#4b7fa8', voice: 20 },
  boo: { name: 'Boo', color: '#8a78d6', voice: 85 },
};
const MOODS = ['Normal', 'Happy', 'Sad', 'Angry', 'Surprised'];

/** Readable ids of the usual length, the same every time. */
export const fixed = (name: string): Id => name.padEnd(10, '0').slice(0, 10);
/** Starter characters share mood ids, so a line keeps its mood when it's given to someone else. */
export const moodId = (name: string): Id => fixed(`m${name.toLowerCase()}`);

export const starterCharacter = (key: string, id: Id = newId()): Character => ({
  id, ...STARTERS[key], size: 78, flip: false,
  moods: MOODS.map(m => ({ id: moodId(m), name: m, pic: `cast:${key}:${m.toLowerCase()}` })),
});
