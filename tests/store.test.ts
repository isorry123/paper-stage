// @vitest-environment node
import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Autosave } from '../src/app/autosave';
import { allStories, close, deleteStory, filesOf, loadStory, putStory, saveStory } from '../src/app/store';
import type { StoryFile } from '../src/story/backup';
import { setTitle } from '../src/story/edits';
import { newStory } from '../src/story/fresh';
import { sample } from '../src/story/sample';

const picture = (n: number): StoryFile => ({ id: `picture00${n}`, mime: 'image/png', data: new Blob([new Uint8Array([n, 7])], { type: 'image/png' }) });
const ids = async () => (await allStories()).map(k => k.id);

describe('the store', () => {
  beforeEach(async () => { await close(); globalThis.indexedDB = new IDBFactory(); });

  it('has the sample on first run only', async () => {
    expect(await ids()).toEqual([sample.id]);
    await deleteStory(sample.id); await close();
    expect(await ids()).toEqual([]);
  });
  it('gives back the same story after closing, last changed first', async () => {
    const story = newStory('Mine');
    await saveStory(story); await close();
    expect(await loadStory(story.id)).toEqual(story);
    expect(await ids()).toEqual([story.id, sample.id]);
  });
  it('remembers when a story arrived', async () => {
    const [{ madeAt }] = await allStories(); await new Promise(r => setTimeout(r, 5));
    await saveStory(setTitle(sample, 'New')); const [k] = await allStories();
    expect([k.madeAt, k.story.title]).toEqual([madeAt, 'New']);
  });
  it('keeps files apart for each story, and replaces or deletes them with it', async () => {
    const other = { ...sample, id: 'other00000' };
    await putStory(sample, [picture(1), picture(2)]); await putStory(other, [picture(1)]); await close();
    const back = await filesOf(sample.id);
    expect(back.map(f => f.id)).toEqual(['picture001', 'picture002']);
    expect([...new Uint8Array(await back[1].data.arrayBuffer())]).toEqual([2, 7]);
    await putStory(sample, [picture(3)]); expect((await filesOf(sample.id)).map(f => f.id)).toEqual(['picture003']);
    await deleteStory(sample.id); expect([await filesOf(sample.id), (await filesOf(other.id)).length]).toEqual([[], 1]);
  });
  it('changes nothing when part of a story can’t be put in', async () => {
    await putStory(sample, [picture(1)]);
    await expect(putStory(setTitle(sample, 'Broken'), [picture(2), { ...picture(3), data: (() => {}) as never }])).rejects.toThrow();
    expect([(await loadStory(sample.id))!.title, (await filesOf(sample.id)).map(f => f.id)]).toEqual([sample.title, ['picture001']]);
  });
});

describe('autosave', () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });
  const named = (title: string) => setTitle(sample, title);

  it('waits half a second, then saves only the newest', async () => {
    const saved: string[] = [], a = new Autosave(async s => { saved.push(s.title); });
    a.queue(named('a')); await vi.advanceTimersByTimeAsync(300); a.queue(named('b'));
    await vi.advanceTimersByTimeAsync(499); expect([saved, a.state]).toEqual([[], 'saving']);
    await vi.advanceTimersByTimeAsync(1); expect([saved, a.state]).toEqual([['b'], 'saved']);
  });
  it('saves at once when asked, never two at a time', async () => {
    const log: string[] = [], a = new Autosave(async s => { log.push(`+${s.title}`); await new Promise(r => setTimeout(r, 100)); log.push(`-${s.title}`); });
    a.queue(named('a')); const first = a.flush(); a.queue(named('b')); const second = a.flush();
    await vi.advanceTimersByTimeAsync(300);
    expect([await first, await second, log]).toEqual([true, true, ['+a', '-a', '+b', '-b']]);
  });
  it('says when saving fails, keeps the story and tries again', async () => {
    let broken = true; const saved: string[] = [], a = new Autosave(async s => { if (broken) throw new Error('full'); saved.push(s.title); });
    a.queue(named('a')); expect([await a.flush(), a.state]).toEqual([false, 'failed']);
    a.queue(named('b')); expect(a.state).toBe('failed');
    broken = false; await vi.advanceTimersByTimeAsync(10_000); expect([saved, a.state]).toEqual([['b'], 'saved']);
  });
});
