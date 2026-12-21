import { Art } from '../starter/art.js';
import { Sound } from '../starter/sound.js';
import type { Character, Line, PicRef, SoundRef, Story } from '../story/types';

/** Display names and pictures for things a story refers to. */

const own = <T>(from: Record<string, T>, key: string): T | undefined => Object.hasOwn(from, key) ? from[key] : undefined;

export const placeName = (story: Story, pic: PicRef): string =>
  story.places.find(p => p.pic === pic)?.name ?? own(Art.places, pic.split(':')[1])?.[0] ?? (pic.startsWith('color:') ? 'Plain color' : 'Missing place');

export function soundName(story: Story, ref: SoundRef): string {
  const [kind, key] = ref.split(':');
  return story.sounds.find(s => s.ref === ref)?.name ?? own<[string, unknown]>(kind === 'tune' ? Sound.tunes : Sound.fx, key)?.[0] ?? 'Missing sound';
}

/** Own pictures ("file:") arrive with importing in Prompt 4. */
export const picture = (pic: PicRef | undefined): string => pic ? Art.src(pic) : '';

export const characterOf = (story: Story, id: string | null): Character | undefined => story.cast.find(c => c.id === id);

/** The words of a small centered note. */
export function noteText(story: Story, line: Line): string {
  const name = 'who' in line ? characterOf(story, line.who)?.name ?? 'Someone' : '';
  switch (line.type) {
    case 'place': return placeName(story, line.pic);
    case 'music': return line.sound ? `${soundName(story, line.sound)} music` : 'Music stops';
    case 'effect': return `${soundName(story, line.sound)} sound`;
    case 'enter': return `${name} comes in`;
    case 'leave': return `${name} leaves`;
    case 'end': return 'The end';
    default: return '';
  }
}
