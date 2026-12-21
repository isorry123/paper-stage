import { expect, it } from 'vitest';
import { setTitle } from '../src/story/edits';
import { commit, MAX_STEPS, newHistory, redo, settle, undo, type History } from '../src/story/history';
import { sample } from '../src/story/sample';

const type = (h: History, title: string, field?: string) => commit(h, setTitle(h.now, title), field);

it('goes back and forward', () => {
  let h = type(type(newHistory(sample), 'one'), 'two');
  h = undo(h); expect(h.now.title).toBe('one');
  h = undo(h); expect(h.now).toBe(sample);
  expect(undo(h)).toBe(h);
  h = redo(redo(h)); expect(h.now.title).toBe('two');
  expect(redo(h)).toBe(h);
});
it('forgets what was undone once something new is done', () => {
  const h = type(undo(type(newHistory(sample), 'one')), 'other');
  expect([h.future, redo(h)]).toEqual([[], h]);
});
it('ignores changes that change nothing, so redo survives them', () => {
  const h = undo(type(newHistory(sample), 'one'));
  expect(commit(h, h.now)).toBe(h);
});
it('counts typing in one field as one step until it loses focus', () => {
  let h = newHistory(sample);
  for (const t of ['a', 'ab', 'abc']) h = type(h, t, 'title');
  expect(h.past).toHaveLength(1);
  h = type(settle(h), 'abcd', 'title'); expect(h.past).toHaveLength(2);
  h = type(h, 'x', 'other'); expect(h.past).toHaveLength(3);
  h = type(undo(h), 'y', 'other'); expect(undo(h).now.title).toBe('abcd');
});
it(`keeps the last ${MAX_STEPS} steps`, () => {
  let h = newHistory(sample);
  for (let i = 0; i < 130; i++) h = type(h, `t${i}`);
  expect(h.past).toHaveLength(100);
  for (let i = 0; i < 130; i++) h = undo(h);
  expect(h.now.title).toBe('t29');
});
