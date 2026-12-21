import { createContext } from 'preact';
import { useContext } from 'preact/hooks';
import { Sound } from '../starter/sound.js';
import * as edit from '../story/edits';
import { commit, everyStep, newHistory, redo, settle, undo, type History } from '../story/history';
import { newId, type Id, type Line, type SayLine, type Story } from '../story/types';
import { momentAt, sceneAt, type Moment, type Scene } from '../story/walk';
import { Autosave } from './autosave';

export type Tab = 'write' | 'cast' | 'places' | 'sound' | 'textbox' | 'paths';
export type NewLine = Line extends infer L ? L extends Line ? Omit<L, 'id'> : never : never;
/** Which picker is open. `line` is set when it changes a line instead of adding one. */
export type Sheet = { kind: 'place' | 'sound'; line?: Line } | { kind: 'character' } | { kind: 'goto' } | { kind: 'story' } | { kind: 'share' };
/** The message field. It keeps its own text, so drawing the screen again never disturbs typing. */
export interface Field { get(): string; set(text: string): void; focus(): void }

const TOAST_TIME = 4000;

/**
 * Everything the editor is doing right now: the story with its undo steps, what's open and what's selected.
 * Methods read the latest state, so fast tapping never works on an old story.
 */
export class Desk {
  history: History;
  tab: Tab = 'write';
  path: Id;
  /** The tapped line. The stage shows it. */
  selected: Id | null = null;
  /** New lines go after this one instead of at the end. */
  addAfter: Id | null = null;
  /** The message being changed in the message field. `text` and `draft` are what to put back. */
  editing: { line: Id; text: string; draft: string } | null = null;
  speaker: Id | null;
  mood: Id | undefined;
  /** What's half typed in the message field, kept while another tab is open. */
  draft = '';
  sheet: Sheet | null = null;
  toast: { text: string; undo: boolean } | null = null;
  playing: { from?: Moment } | null = null;
  /** Goes up when the list should scroll to the current spot. */
  reveal = 0;
  field: Field | null = null;
  private toastTimer: ReturnType<typeof setTimeout> | undefined;

  readonly autosave: Autosave;

  constructor(story: Story, private redraw: () => void, write: (story: Story) => Promise<void>, private onLeave: () => void) {
    this.history = newHistory(story);
    this.autosave = new Autosave(write, redraw);
    this.path = story.start;
    this.speaker = story.cast[0]?.id ?? null;
    this.mood = this.currentMood(this.speaker);
  }

  get story(): Story { return this.history.now; }
  get lines(): Line[] { return this.story.paths[this.path]?.lines ?? []; }
  line(id: Id | null | undefined): Line | undefined { return this.lines.find(l => l.id === id); }
  get scene(): Scene { return sceneAt(this.story, this.path, this.selected ?? this.addAfter ?? undefined); }
  /** The scene where the next message would go. */
  get sceneToAdd(): Scene { return sceneAt(this.story, this.path, this.addAfter ?? undefined); }

  /** Changes what's open or selected, without touching the story. */
  set(changes: Partial<Pick<Desk, 'tab' | 'sheet'>>): void {
    if (changes.tab && changes.tab !== this.tab) this.finishEditing();
    Object.assign(this, changes); this.redraw();
  }

  /** The only way the story changes. Give `field` while someone types in it. */
  change(make: (story: Story) => Story, field?: string): boolean {
    const next = make(this.story);
    if (next === this.story) return false;
    this.history = commit(this.history, { ...next, changedAt: Date.now() }, field);
    this.autosave.queue(this.story);
    this.toast = null; this.redraw();
    return true;
  }
  /** A text field lost focus. */
  settle = (): void => { this.history = settle(this.history); };

  /** Scrolls the list to the current spot. */
  show(): void { this.reveal++; this.redraw(); }

  // ---- adding ----

  add(line: NewLine, after: Id | null = this.addAfter): void { this.addWith(s => s, line, after); }
  /** Adds a line together with another change, as one undo step. */
  addWith(also: (s: Story) => Story, line: NewLine, after: Id | null = this.addAfter): void {
    const id = newId();
    if (this.change(s => edit.addLine(also(s), this.path, { ...line, id } as Line, after))) this.landOn(id, after);
  }
  addChoice(): void {
    this.finishEditing();
    const id = newId(), after = this.addAfter;
    if (this.change(s => edit.addChoice(s, this.path, after, id))) this.landOn(id, after);
  }
  /** After adding, the stage shows the new line and the list scrolls to it. */
  private landOn(id: Id, after: Id | null): void {
    if (this.addAfter) { this.addAfter = id; this.selected = null; }
    else this.selected = after ? id : null;
    this.reveal++; this.redraw();
  }

  /** Send: adds the message, or finishes changing one. The keyboard stays up. */
  send(): void {
    if (this.editing) { this.finishEditing(); this.field?.focus(); return; }
    const text = this.field?.get().trim();
    if (text) {
      const who = this.speaker;
      this.field?.set(''); this.draft = '';
      this.add({ type: 'say', who, text, ...(who && this.mood && { mood: this.mood }) });
    }
    this.field?.focus();
  }

  private currentMood(who: Id | null): Id | undefined {
    const here = this.sceneToAdd.cast.find(c => c.who === who);
    return here?.mood ?? this.story.cast.find(c => c.id === who)?.moods[0]?.id;
  }
  /** Picks who's talking, or gives the message being changed to someone else. */
  speak(who: Id | null): void {
    if (this.editing) this.editLine(this.editing.line, { who });
    else { this.speaker = who; this.mood = this.currentMood(who); this.redraw(); }
  }
  feel(mood: Id): void {
    if (this.editing) this.editLine(this.editing.line, { mood });
    else { this.mood = mood; this.redraw(); }
  }

  // ---- working on a line ----

  select(id: Id | null): void {
    if (id === this.selected && !this.editing) return;
    this.finishEditing(); this.selected = id; this.addAfter = null; this.redraw();
  }
  editLine(id: Id, changes: edit.LineChanges, field?: string): void { this.change(s => edit.editLine(s, this.path, id, changes), field); }
  move(id: Id, by: number): void { if (this.change(s => edit.moveLine(s, this.path, id, by))) { this.reveal++; this.redraw(); } }

  startAddingAfter(id: Id): void { this.selected = null; this.addAfter = id; this.reveal++; this.redraw(); this.field?.focus(); }
  stopAddingAfter(): void { this.addAfter = null; this.show(); }

  startEditing(line: SayLine): void {
    this.finishEditing();
    this.editing = { line: line.id, text: line.text, draft: this.draft };
    this.selected = line.id; this.addAfter = null;
    this.field?.set(line.text); this.field?.focus();
    this.reveal++; this.redraw();
  }
  /** Something was typed in the message field. */
  typed(text: string): void {
    if (this.editing) this.editLine(this.editing.line, { text }, `line:${this.editing.line}`);
    else this.draft = text;
  }
  /** Puts back whatever was half written before. A message emptied by editing gets its old words back. */
  finishEditing(): void {
    const e = this.editing; if (!e) return;
    const now = this.line(e.line);
    if (now?.type === 'say' && !now.text.trim()) this.editLine(e.line, { text: e.text }, `line:${e.line}`);
    this.stopEditing(); this.settle();
  }
  private stopEditing(): void {
    if (!this.editing) return;
    this.draft = this.editing.draft; this.field?.set(this.draft); this.editing = null; this.redraw();
  }

  deleteLine(id: Id): void {
    const line = this.line(id); if (!line) return;
    this.finishEditing();
    const lost = this.lost(s => edit.deleteLine(s, this.path, id));
    const extra = lost > 1 ? ` and the ${lost - 1 === 1 ? '1 line' : `${lost - 1} lines`} in its paths` : '';
    if (this.selected === id) this.selected = null;
    if (this.addAfter === id) this.addAfter = null;
    this.redraw(); this.say(`${line.type === 'choice' ? 'Choice' : 'Line'}${extra} deleted`, true);
  }
  deleteOption(line: Id, option: Id, name: string): void {
    const lost = this.lost(s => edit.deleteOption(s, this.path, line, option));
    this.say(`“${name}”${lost ? ` and its ${lost === 1 ? '1 line' : `${lost} lines`}` : ''} deleted`, true);
  }
  private lost(make: (s: Story) => Story): number {
    const count = (s: Story) => Object.values(s.paths).reduce((n, p) => n + p.lines.length, 0);
    const before = count(this.story); this.change(make); return before - count(this.story);
  }

  // ---- getting around ----

  openPath(path: Id): void {
    if (!Object.hasOwn(this.story.paths, path)) return;
    this.finishEditing();
    this.path = path; this.selected = this.addAfter = null; this.tab = 'write';
    this.mood = this.currentMood(this.speaker);
    this.reveal++; this.redraw();
  }

  undo(): void { this.travel(undo); }
  redo(): void { this.travel(redo); }
  /** Undo and redo go to the path that changed, so nothing happens out of sight. */
  private travel(way: (h: History) => History): void {
    this.stopEditing();
    const before = this.story, after = way(this.history); if (after === this.history) return;
    // Undoing is a change too: without a new time, the story would look the same as its last backup.
    this.history = { ...after, now: { ...after.now, changedAt: Date.now() } };
    this.autosave.queue(this.story);
    const now = this.story, same = (id: Id) => before.paths[id] === now.paths[id];
    const missing = !Object.hasOwn(now.paths, this.path);
    if (missing || same(this.path)) {
      const changed = Object.keys(now.paths).find(id => Object.hasOwn(before.paths, id) && !same(id));
      if (changed || missing) { this.path = changed ?? now.start; this.reveal++; }
    }
    if (!this.line(this.selected)) this.selected = null;
    if (!this.line(this.addAfter)) this.addAfter = null;
    if (this.speaker && !now.cast.some(c => c.id === this.speaker)) { this.speaker = now.cast[0]?.id ?? null; this.mood = this.currentMood(this.speaker); }
    this.toast = null; this.redraw();
  }

  say(text: string, undo = false): void {
    clearTimeout(this.toastTimer); this.toast = { text, undo }; this.redraw();
    this.toastTimer = setTimeout(() => { this.toast = null; this.redraw(); }, TOAST_TIME);
  }

  // ---- saving ----

  openShare(): void { this.finishEditing(); this.set({ sheet: { kind: 'share' } }); }
  backedUp(at: number): void {
    this.history = everyStep(this.history, s => edit.setBackedUp(s, at));
    this.autosave.queue(this.story); this.sheet = null; this.say('Backed up');
  }
  /** Back to the stories, once this one is safe. */
  async leave(): Promise<void> {
    this.finishEditing();
    if (await this.autosave.flush() || (this.story.backedUpAt ?? 0) >= this.story.changedAt) { this.onLeave(); return; }
    this.openShare(); // it says why
  }

  /** Has to be called inside a tap, or iPads stay silent. */
  play(fromHere: boolean): void {
    this.finishEditing(); Sound.on();
    (document.activeElement as HTMLElement | null)?.blur();
    this.playing = fromHere ? { from: momentAt(this.story, this.path, this.selected ?? this.addAfter ?? undefined) } : {};
    this.redraw();
  }
  stopPlaying = (): void => { this.playing = null; this.redraw(); };
}

export const DeskContext = createContext<Desk>(null!);
export const useDesk = () => useContext(DeskContext);

/** Keeps the keyboard open: tapping a button with this never takes focus from the message field. */
export const keepFocus = { onMouseDown: (e: Event) => e.preventDefault() };
