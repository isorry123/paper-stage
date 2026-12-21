import { describe, expect, it } from 'vitest';
import { Art } from '../src/starter/art.js';
import { Sound } from '../src/starter/sound.js';

describe('starter content', () => {
  it('draws every place and every mood as valid SVG', () => {
    const refs = [...Object.keys(Art.places).map(p => `place:${p}`), ...Object.keys(Art.cast).flatMap(c => Art.MOODS.map(([m]) => `cast:${c}:${m}`))];
    expect(refs.length).toBe(12 + 5 * 5);
    for (const ref of refs) {
      const svg = decodeURIComponent(Art.src(ref).replace('data:image/svg+xml,', ''));
      expect(new DOMParser().parseFromString(svg, 'image/svg+xml').querySelector('parsererror'), ref).toBeNull();
      expect(svg, ref).not.toMatch(/undefined|NaN/);
    }
  });
  it('returns nothing for unknown refs', () => expect(Art.src('place:nope') + Art.src('color:red')).toBe(''));
  it('ships 10 tunes and 16 effects', () => expect([Object.keys(Sound.tunes).length, Object.keys(Sound.fx).length]).toEqual([10, 16]));
});
