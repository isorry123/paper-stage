import { describe, expect, it } from 'vitest';
import { sample } from '../src/story/sample';
import type { Line, Path, Story } from '../src/story/types';
import { newId } from '../src/story/types';
import { advance, begin, chainTo, pick, positions, sceneAt, type Moment } from '../src/story/walk';

const NAMES = ['ann', 'bea', 'cal', 'dot', 'eve'];
let n = 0;
const say = (who: string | null, text: string, mood?: string): Line => ({ id: `l${++n}`, type: 'say', who, text, mood });
const choice = (...to: string[]): Line => ({ id: `l${++n}`, type: 'choice', options: to.map(p => ({ id: `o${p}`, text: p, path: p })) });
const make = (paths: Record<string, Line[] | [Line[], Path['after']]>): Story => ({
  ...sample, start: 'start',
  cast: NAMES.map(id => ({ id, name: id, color: '#123456', size: 78, flip: false, voice: 50, moods: ['normal', 'happy'].map(m => ({ id: m, name: m, pic: `cast:hana:${m}` })) })),
  paths: Object.fromEntries(Object.entries(paths).map(([id, p]) => {
    const [lines, after] = Array.isArray(p[0]) ? p as [Line[], Path['after']] : [p as Line[], 'back' as const];
    return [id, { id, lines, after }];
  })),
});
/** Plays to the end, choosing in order, and returns every text shown. */
function play(story: Story, picks: number[] = []): string[] {
  const seen: string[] = []; let m: Moment = begin(story);
  for (let i = 0; i < 500; i++) {
    m = advance(story, m).moment;
    if (m.scene.ended) return [...seen, 'END'];
    if (m.scene.choice) m = pick(m, picks.shift() ?? 0); else seen.push(m.scene.say!.text);
  }
  throw new Error('never ended');
}
const who = (s: { cast: { who: string }[] }) => s.cast.map(c => c.who);

describe('who is on stage', () => {
  it('brings a speaker in, and keeps the order they entered', () => {
    const s = make({ start: [say('ann', '1'), say('bea', '2'), say('ann', '3')] });
    expect(who(sceneAt(s, 'start'))).toEqual(['ann', 'bea']);
  });
  it('changes mood, keeps it when none is given, and ignores an unknown one', () => {
    const s = make({ start: [say('ann', '1'), say('ann', '2', 'happy'), say('ann', '3'), say('ann', '4', 'gone')] });
    const moods = s.paths.start.lines.map(l => sceneAt(s, 'start', l.id).cast[0].mood);
    expect(moods).toEqual(['normal', 'happy', 'happy', 'happy']);
  });
  it('places 1 to 4 characters', () => {
    expect([1, 2, 3, 4].map(positions)).toEqual([[50], [27, 73], [20, 50, 80], [14, 38, 62, 86]]);
  });
  it('sends off whoever spoke longest ago when a 5th arrives', () => {
    const s = make({ start: [...NAMES.slice(0, 4).map(c => say(c, c)), say('ann', 'again'), say('eve', 'hi')] });
    expect(who(sceneAt(s, 'start'))).toEqual(['ann', 'cal', 'dot', 'eve']);
    expect(positions(5)).toHaveLength(4);
  });
  it('lets characters enter and leave without speaking', () => {
    const s = make({ start: [{ id: 'a', type: 'enter', who: 'ann', mood: 'happy' }, { id: 'b', type: 'leave', who: 'ann' }] });
    expect(sceneAt(s, 'start', 'a').cast).toMatchObject([{ who: 'ann', mood: 'happy' }]);
    expect(sceneAt(s, 'start', 'b').cast).toEqual([]);
  });
});

describe('paths', () => {
  it('rejoins after the choice, also from a choice inside a choice', () => {
    const s = make({ start: [say(null, 'a'), choice('x', 'y'), say(null, 'z')], x: [say(null, 'x'), choice('in')], in: [say(null, 'in')], y: [say(null, 'y')] });
    expect(play(s, [0, 0])).toEqual(['a', 'x', 'in', 'z', 'END']);
    expect(play(s, [1])).toEqual(['a', 'y', 'z', 'END']);
  });
  it('keeps the last text on screen during a choice', () => {
    const s = make({ start: [say('ann', 'pick one'), choice('x')], x: [] });
    const m = advance(s, advance(s, begin(s)).moment).moment;
    expect([m.scene.say?.text, m.scene.choice?.options.length]).toEqual(['pick one', 1]);
  });
  it('ends early on an "end" path or an end line', () => {
    expect(play(make({ start: [choice('x'), say(null, 'no')], x: [[say(null, 'x')], 'end'] }))).toEqual(['x', 'END']);
    expect(play(make({ start: [say(null, 'a'), { id: 'e', type: 'end' }, say(null, 'no')] }))).toEqual(['a', 'END']);
  });
  it('goes to another path, then back to the choice that leads into that path', () => {
    const s = make({ start: [choice('x', 'y'), say(null, 'z')], x: [[say(null, 'x')], { goTo: 'y' }], y: [say(null, 'y')] });
    expect(play(s, [0])).toEqual(['x', 'y', 'z', 'END']);
  });
  it('ends after a path that no choice leads into, and previews it on an empty stage', () => {
    const s = make({ start: [say('ann', 'a'), choice('x'), say(null, 'no')], x: [[say(null, 'x')], { goTo: 'y' }], y: [say('bea', 'y'), choice('deep')], deep: [say('cal', 'deep')] });
    expect(play(s)).toEqual(['a', 'x', 'y', 'deep', 'END']);
    expect(who(sceneAt(s, 'y'))).toEqual(['bea']);
    expect(chainTo(s, 'deep')).toEqual([{ path: 'y', line: 1 }]);
  });
  it('never freezes on a loop with nothing to tap', () => {
    const quiet: Line = { id: 'p', type: 'place', pic: 'place:forest' };
    expect(play(make({ start: [[quiet], { goTo: 'start' }] }))).toEqual(['END']);
    expect(play(make({ start: [[], { goTo: 'start' }] }))).toEqual(['END']);
  });
  it('lets a loop with something to tap go on', () => {
    const s = make({ start: [[say(null, 'again')], { goTo: 'start' }] });
    let m = begin(s); for (let i = 0; i < 300; i++) m = advance(s, m).moment;
    expect([m.scene.ended, m.returns.length]).toEqual([false, 0]);
  });
});

describe('missing things', () => {
  it('lets the narrator speak for an unknown character', () => {
    const scene = sceneAt(make({ start: [say('nobody', 'boo'), { id: 'x', type: 'enter', who: 'nobody' }] }), 'start');
    expect([scene.say, scene.cast]).toEqual([{ who: null, text: 'boo', effect: undefined }, []]);
  });
  it('survives missing paths and empty choices', () => {
    expect(play(make({ start: [choice('gone'), choice(), say(null, 'z')] }))).toEqual(['z', 'END']);
    expect(play(make({ start: [[say(null, 'a')], { goTo: 'constructor' }] }))).toEqual(['a', 'END']);
    expect(play({ ...make({ start: [] }), start: 'gone' })).toEqual(['END']);
    expect(sceneAt(make({ start: [] }), 'gone').cast).toEqual([]);
  });
});

describe('the sample story', () => {
  it('replays only the choices that lead to the open path', () => {
    const scene = sceneAt(sample, 'inviteboo0');
    expect([scene.place, scene.music]).toEqual(['place:shrine', 'tune:festival']);
    expect(who(scene)).toEqual(['hana000000', 'mochi00000', 'boo0000000']);
  });
  it('rejoins, and one path ends early', () => {
    const last = 'Nobody changed the rule. They just wrote Boo’s name under it.';
    expect(play(sample, [0, 1])).toContain(last);
    expect(play(sample, [1, 1])).toContain(last);
    expect(play(sample, [1, 0])).not.toContain(last);
  });
  it('collects sounds passed on the way', () => {
    let m = begin(sample); for (let i = 0; i < 6; i++) m = advance(sample, m).moment;
    expect(advance(sample, pick(m, 0)).effects).toEqual(['fx:steps']);
  });
  it('makes ids of 10 letters and digits', () => {
    expect(newId()).toMatch(/^[a-z0-9]{10}$/);
    for (const p of Object.values(sample.paths)) for (const l of p.lines) expect(l.id).toMatch(/^[a-z0-9]{10}$/);
  });
});
