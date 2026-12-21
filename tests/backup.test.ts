// @vitest-environment node
import { strToU8, unzipSync, zipSync } from 'fflate';
import { describe, expect, it } from 'vitest';
import { dayWords, fileName, needsBackup, pack, unpack, type StoryFile } from '../src/story/backup';
import { BadFile, checkStory } from '../src/story/check';
import { addChoice, addLine, setAfter } from '../src/story/edits';
import { copyStory, coverScene, freshTitle, newStory } from '../src/story/fresh';
import { sample } from '../src/story/sample';
import type { Story } from '../src/story/types';

const file = (id: string, mime: string, ...bytes: number[]): StoryFile => ({ id, mime, data: new Blob([new Uint8Array(bytes)], { type: mime }) });
const files = [file('picture001', 'image/png', 1, 2, 3, 250), file('sound00001', 'audio/mpeg', 9, 8, 7), file('font000001', 'font/woff2', 5)];
const bytesOf = (all: StoryFile[]) => Promise.all(all.map(async f => [f.id, f.mime, f.data.type, [...new Uint8Array(await f.data.arrayBuffer())]]));

/** A story using every kind of line and setting. */
const full = (): Story => {
  let s: Story = { ...sample, title: '</script><b>Ω 猫', backedUpAt: 5, changedAt: 9,
    cast: sample.cast.map((c, i) => i ? c : { ...c, moods: [{ id: 'mown000001', name: 'Own', pic: 'file:picture001' }] }),
    places: [{ id: 'plain00001', name: 'Plain', pic: 'color:#aabbcc' }],
    sounds: [{ id: 'mysound001', name: 'Mine', ref: 'file:sound00001', kind: 'music' }], fonts: [{ id: 'font000001', name: 'My hand' }] };
  s = addLine(s, s.start, { id: 'enter00001', type: 'enter', who: 'mochi00000' });
  s = addLine(s, s.start, { id: 'stop000001', type: 'music', sound: null });
  s = setAfter(addChoice(s, s.start), 'takeit0000', { goTo: s.start });
  return addLine(s, s.start, { id: 'end0000001', type: 'end' });
};

describe('back up and open', () => {
  it('brings back the same story and files', async () => {
    const story = full(), back = unpack(await pack(story, files));
    expect(back.story).toEqual(story);
    expect(await bytesOf(back.files)).toEqual(await bytesOf(files));
  });
  it('opens the sample, a new story and a copy', async () => {
    for (const s of [sample, newStory('x'), copyStory(sample, [])]) expect(unpack(await pack(s, [])).story).toEqual(s);
  });
  it('refuses to make a backup with a file it can’t name', () => expect(pack(sample, [file('picture001', 'text/html', 1)])).rejects.toThrow());
});

describe('damaged files', () => {
  it('refuses other files, cut-off files and changed bytes', async () => {
    const good = await pack(full(), files);
    for (const bad of [new Uint8Array(), strToU8('hello'), strToU8('PK'), good.slice(0, good.length / 2), good.slice(0, -30)]) expect(() => unpack(bad)).toThrow(BadFile);
    // Any byte of a picture or of the story itself.
    const at = good.findIndex((_, i) => [1, 2, 3, 250].every((b, j) => good[i + j] === b)), changed = good.slice(); changed[at + 1] ^= 1;
    expect(() => unpack(changed)).toThrow(BadFile);
    for (let i = 60; i < 1500; i += 37) { const c = good.slice(); c[i] ^= 0x55; expect(() => unpack(c), `byte ${i}`).toThrow(BadFile); }
  });
  it('refuses a zip without a story, or with other kinds of files in it', async () => {
    const good = unzipSync(await pack(sample, []));
    expect(() => unpack(zipSync({ 'other.txt': strToU8('hi') }))).toThrow(BadFile);
    for (const name of ['files/page000001.html', 'files/pic0000001.svg', 'files/../../x.png', 'files/short.png', 'files/pic0000001'])
      expect(() => unpack(zipSync({ ...good, [name]: strToU8('x') })), name).toThrow(BadFile);
    expect(() => unpack(zipSync({ ...good, 'files/pic0000001.png': strToU8('x'), 'files/pic0000001.jpg': strToU8('x') }))).toThrow(BadFile);
    expect(unpack(zipSync({ ...good, '__MACOSX/story.json': strToU8('x') })).story).toEqual(sample);
  });
});

describe('a hostile story.json', () => {
  const change = (make: (s: any) => void) => { const s = structuredClone(full()) as any; make(s); return () => unpack(zipSync({ 'story.json': strToU8(JSON.stringify(s)) })); };
  const bad: Record<string, (s: any) => void> = {
    'id that isn’t one': s => { s.id = '../../etc'; },
    'start that’s missing': s => { s.start = 'nowhere000'; },
    'path under another name': s => { s.paths.other00000 = s.paths[s.start]; },
    'font with more style in it': s => { s.look.words.font = "'x';background:url(https://bad.example)"; },
    'color with more style in it': s => { s.look.box.color = '#fff;background:url(//bad.example)'; },
    'character color': s => { s.cast[0].color = 'red;position:fixed'; },
    'picture on another site': s => { s.places[0].pic = 'https://bad.example/x.png'; },
    'picture breaking out of its quotes': s => { s.cast[0].moods[0].pic = 'file:x");x:url("'; },
    'sound named like something built in': s => { s.sounds[0].ref = 'fx:constructor'; },
    'size as words': s => { s.cast[0].size = '78%;x'; },
    'huge speed': s => { s.look.words.speed = 1e9; },
    'volume too loud': s => { s.volume.music = 50; },
    'text that’s an object': s => { s.paths[s.start].lines[2].text = { html: '<img>' }; },
    'unknown line': s => { s.paths[s.start].lines[0].type = 'script'; },
    'choice with a hundred options': s => { const c = s.paths[s.start].lines.find((l: any) => l.type === 'choice'); c.options = Array(100).fill(c.options[0]); },
    'lines that aren’t a list': s => { s.paths[s.start].lines = {}; },
    'no look': s => { delete s.look; },
    'version as words': s => { s.version = '1'; },
  };
  for (const [name, make] of Object.entries(bad)) it(`refuses ${name}`, () => expect(change(make)).toThrow(BadFile));
  it('refuses things that aren’t stories at all', () => { for (const v of [null, [], 'x', 4, {}]) expect(() => checkStory(v)).toThrow(BadFile); });
  it('refuses __proto__ as a path', () => {
    const json = JSON.stringify(sample).replace('"paths":{', '"paths":{"__proto__":{"id":"__proto__","lines":[],"after":"back"},');
    expect(() => checkStory(JSON.parse(json))).toThrow(BadFile);
  });
  it('says so when the story is from a newer app', () => expect(change(s => { s.version = 2; })).toThrow(/newer/));
  it('drops settings it doesn’t know, and dates in the future', () => {
    const s = checkStory({ ...sample, extra: '<script>', backedUpAt: 1e15 }, 1000);
    expect(s).toEqual({ ...sample, backedUpAt: 1000 });
  });
});

describe('small things', () => {
  const DAY = 864e5, now = new Date(2026, 5, 20, 9).getTime();
  it('reminds after 7 days, only when something changed', () => {
    const s = (changedAt: number, backedUpAt?: number) => ({ ...sample, changedAt, backedUpAt });
    expect(needsBackup(s(now - DAY, now - 8 * DAY), 0, now)).toBe(true);
    expect(needsBackup(s(now - DAY, now - 6 * DAY), 0, now)).toBe(false);
    expect(needsBackup(s(now - 9 * DAY, now - 8 * DAY), 0, now)).toBe(false);
    expect([needsBackup(s(now), now - 7 * DAY, now), needsBackup(s(now), now - DAY, now), needsBackup(sample, 0, now)]).toEqual([true, false, false]);
  });
  it('counts days by the calendar', () => expect([now - 1, now - 10 * 36e5, now - 3 * DAY, now + DAY].map(t => dayWords(t, now))).toEqual(['today', 'yesterday', '3 days ago', 'today']));
  it('makes safe file names', () => expect(['The Lantern Thief', 'a/b: "c"?', '..', '', '猫'].map(fileName)).toEqual(['The Lantern Thief', 'a b c', 'My story', 'My story', '猫'].map(n => `${n}.paperstage`)));
  it('numbers titles that are taken', () => expect([freshTitle('A', []), freshTitle('A', ['A']), freshTitle('A 2', ['A', 'A 2'])]).toEqual(['A', 'A 2', 'A 3']));
  it('puts a place and characters on the cover', () => {
    const cover = coverScene(sample);
    expect([cover.place, cover.cast.length, cover.say]).toEqual(['place:shrine', 2, null]);
    expect(coverScene(newStory('x')).cast).toEqual([]);
  });
});
