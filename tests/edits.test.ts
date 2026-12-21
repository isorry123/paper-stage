import { describe, expect, it } from 'vitest';
import * as edit from '../src/story/edits';
import { allLines, outline, pathName, pathSummary, trail } from '../src/story/outline';
import { sample } from '../src/story/sample';
import { starterCharacter } from '../src/story/starters';
import type { ChoiceLine, Line, Story } from '../src/story/types';
import { advance, momentAt, sceneAt } from '../src/story/walk';

const say = (id: string, text = id): Line => ({ id, type: 'say', who: null, text });
const empty: Story = { ...sample, start: 's', paths: { s: { id: 's', lines: [say('a'), say('b'), say('c')], after: 'back' } } };
const ids = (s: Story, path = 's') => s.paths[path].lines.map(l => l.id);
const choiceIn = (s: Story, path = 's') => s.paths[path].lines.find(l => l.type === 'choice') as ChoiceLine;

describe('lines', () => {
  it('adds at the end, after a line, and before "The end"', () => {
    expect(ids(edit.addLine(empty, 's', say('x')))).toEqual(['a', 'b', 'c', 'x']);
    expect(ids(edit.addLine(empty, 's', say('x'), 'a'))).toEqual(['a', 'x', 'b', 'c']);
    const ended = edit.addLine(empty, 's', { id: 'e', type: 'end' });
    expect(ids(edit.addLine(ended, 's', say('x')))).toEqual(['a', 'b', 'c', 'x', 'e']);
    expect(ids(edit.addLine(ended, 's', say('x'), 'e'))).toEqual(['a', 'b', 'c', 'e', 'x']);
  });
  it('leaves the old story alone and shares what did not change', () => {
    const next = edit.addLine(sample, 'askghost00', say('x'));
    expect(sample.paths.askghost00.lines).toHaveLength(6);
    expect(next.paths.start00000).toBe(sample.paths.start00000);
  });
  it('moves within the path and stops at the edges', () => {
    expect(ids(edit.moveLine(empty, 's', 'a', 1))).toEqual(['b', 'a', 'c']);
    expect(ids(edit.moveLine(empty, 's', 'c', -1))).toEqual(['a', 'c', 'b']);
    expect(edit.moveLine(empty, 's', 'a', -1)).toBe(empty);
    expect(edit.moveLine(empty, 's', 'c', 1)).toBe(empty);
  });
  it('edits only what a line has, and drops a mood the new speaker lacks', () => {
    const [hana, mochi] = sample.cast, line = sample.paths.start00000.lines[3].id;
    const plain = { ...mochi, moods: [{ id: 'only', name: 'Only', pic: 'cast:mochi:sad' }] };
    const s = { ...sample, cast: [hana, mochi, plain, { ...plain, id: 'p2' }] };
    const at = (x: Story) => x.paths.start00000.lines[3];
    expect(at(edit.editLine(s, s.start, line, { who: mochi.id, effect: 'shout', pic: 'place:sky' }))).toEqual({ ...at(s), who: mochi.id, effect: 'shout' });
    expect(at(edit.editLine(s, s.start, line, { who: 'p2' }))).not.toHaveProperty('mood');
    expect(at(edit.editLine(s, s.start, line, { who: null }))).not.toHaveProperty('mood');
    const shout = edit.editLine(s, s.start, line, { effect: 'shout' });
    expect(at(edit.editLine(shout, s.start, line, { effect: undefined }))).not.toHaveProperty('effect');
  });
  it('gives the same story back when nothing changes', () => {
    expect(edit.editLine(empty, 's', 'a', { text: 'a' })).toBe(empty);
    expect(edit.deleteLine(empty, 's', 'nope')).toBe(empty);
    expect(edit.addLine(empty, 'constructor', say('x'))).toBe(empty);
    expect(edit.addChoice(empty, 'nope')).toBe(empty);
    expect(edit.setAfter(empty, 's', 'back')).toBe(empty);
    expect(edit.setTitle(empty, empty.title)).toBe(empty);
  });
});

describe('choices', () => {
  it('starts with two empty options that each have a path', () => {
    const s = edit.addChoice(empty, 's', 'a', 'q'), { options } = choiceIn(s);
    expect(ids(s)).toEqual(['a', 'q', 'b', 'c']);
    expect(options.map(o => [o.text, s.paths[o.path].lines, s.paths[o.path].after])).toEqual([['', [], 'back'], ['', [], 'back']]);
  });
  it('keeps between two and four options', () => {
    let s = edit.addChoice(empty, 's', null, 'q');
    expect(edit.deleteOption(s, 's', 'q', choiceIn(s).options[0].id)).toBe(s);
    s = edit.addOption(edit.addOption(s, 's', 'q'), 's', 'q');
    expect(choiceIn(s).options).toHaveLength(4);
    expect(edit.addOption(s, 's', 'q')).toBe(s);
    const gone = choiceIn(s).options[1];
    s = edit.deleteOption(s, 's', 'q', gone.id);
    expect([choiceIn(s).options.length, gone.path in s.paths]).toEqual([3, false]);
  });
  it('changes the words of one option', () => {
    const s = edit.addChoice(empty, 's', null, 'q'), o = choiceIn(s).options[1];
    expect(choiceIn(edit.editOption(s, 's', 'q', o.id, 'Run')).options.map(x => x.text)).toEqual(['', 'Run']);
    expect(edit.editOption(s, 's', 'q', o.id, '')).toBe(s);
  });
  it('deletes the paths inside a deleted choice, but not ones something else goes to', () => {
    let s = edit.addChoice(empty, 's', null, 'q');
    const [one, two] = choiceIn(s).options.map(o => o.path);
    s = edit.addChoice(s, one, null, 'deep');
    const [three, four] = choiceIn(s, one).options.map(o => o.path);
    expect(Object.keys(edit.deleteLine(s, 's', 'q').paths)).toEqual(['s']);
    const linked = edit.setAfter(s, two, { goTo: three });
    expect(Object.keys(edit.deleteLine(linked, one, 'deep').paths).sort()).toEqual(['s', one, two, three].sort());
    expect(Object.keys(edit.deleteLine(s, one, 'deep').paths)).not.toContain(four);
  });
  it('sets what happens next', () => {
    expect(sceneAt(edit.setAfter(sample, 'askghost00', 'end'), 'askghost00').ended).toBe(false);
    expect(edit.setAfter(sample, 'askghost00', { goTo: 'pawprints0' }).paths.askghost00.after).toEqual({ goTo: 'pawprints0' });
  });
});

describe('cast and places', () => {
  it('adds a starter character with five moods and its own id', () => {
    const s = edit.addCharacter(sample, starterCharacter('ren'));
    expect(s.cast.at(-1)).toMatchObject({ name: 'Ren', size: 78 });
    expect(s.cast.at(-1)!.moods.map(m => m.pic)).toContain('cast:ren:happy');
    expect(edit.addCharacter(s, s.cast[0])).toBe(s);
  });
  it('lists a place once', () => {
    const s = edit.addPlace(sample, 'Beach', 'place:beach');
    expect(s.places).toHaveLength(4);
    expect(edit.addPlace(s, 'Beach', 'place:beach')).toBe(s);
  });
});

describe('path words', () => {
  it('names, sums up and lists paths', () => {
    expect(trail(sample, 'askghost00').map(id => pathName(sample, id))).toEqual(['Start', 'Ask the ghost']);
    expect(pathSummary(sample, 'askghost00')).toBe('6 lines, then back here');
    expect(pathSummary(sample, 'takeit0000')).toBe('3 lines, then the end');
    expect(outline(sample).map(r => r.depth)).toEqual([0, 1, 1, 1, 1]);
    const s = edit.addChoice(empty, 's', null, 'q'), o = choiceIn(s).options[1];
    expect([pathName(s, o.path), pathSummary(s, o.path)]).toEqual(['Option 2', 'Nothing written yet']);
    expect(allLines(s)).toBe(4);
  });
  it('still lists paths no choice leads to', () => {
    const s = { ...empty, paths: { ...empty.paths, x: { id: 'x', lines: [], after: 'back' as const } } };
    expect(outline(s).map(r => pathName(s, r.id))).toEqual(['Start', 'Path without a choice']);
  });
});

describe('playing from a line', () => {
  it('sets the scene, then rejoins after the choice', () => {
    const m = momentAt(sample, 'askghost00', sample.paths.askghost00.lines[5].id);
    expect(m.scene.cast.map(c => c.who)).toEqual(['hana000000', 'mochi00000']);
    const now = advance(sample, m).moment;
    expect(now.scene.say?.text).toMatch(/hiding something/);
    expect(advance(sample, now).moment.scene.say?.text).toMatch(/one window/);
  });
  it('starts a path from its first line when none is given', () => {
    expect(advance(sample, momentAt(sample, 'pawprints0')).moment.scene).toMatchObject({ place: 'place:forest', say: { text: expect.stringContaining('Tiny') } });
  });
});
