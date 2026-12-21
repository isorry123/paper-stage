import type { Character, ChoiceOption, Effect, Id, Line, Look, Mood, OwnFont, OwnSound, Path, Place, Story } from './types';

/** A file that can't be opened. The message is shown as it is. */
export class BadFile extends Error {}
export const damaged = () => new BadFile('This file is damaged, so it can’t be opened. Your other stories are fine.');

/**
 * Checks a story from an opened file. Anyone can write such a file, so nothing in it is trusted:
 * the story is built again from only the parts we know, and anything of the wrong kind refuses the whole file.
 * Ids that lead nowhere are fine, because playing and editing already cope with those.
 */
export function checkStory(from: unknown, now = Date.now()): Story {
  const s = object(from), version = number(s.version, 1, Infinity);
  if (version > 1) throw new BadFile('This story was made with a newer Paper Stage. Close the app, open it again and retry.');
  const start = id(s.start);
  const paths = Object.entries(object(s.paths)).map(([key, value]): [Id, Path] => {
    const path = checkPath(value); if (path.id !== key) throw damaged();
    return [key, path];
  });
  if (!paths.some(([key]) => key === start)) throw damaged();
  const volume = object(s.volume);
  return {
    version: 1, id: id(s.id), title: text(s.title),
    // A date in the future would hide the backup reminder.
    changedAt: Math.min(now, date(s.changedAt)), ...maybe('backedUpAt', s.backedUpAt, v => Math.min(now, date(v))),
    shape: oneOf(s.shape, ['4:3', '16:9']),
    cast: list(s.cast, checkCharacter), places: list(s.places, checkPlace), sounds: list(s.sounds, checkSound), fonts: list(s.fonts, checkFont),
    look: checkLook(s.look), volume: { music: number(volume.music, 0, 1), fx: number(volume.fx, 0, 1) },
    start, paths: Object.fromEntries(paths),
  };
}

// ---- small checks ----

type Loose = Record<string, unknown>;
function object(v: unknown): Loose { if (typeof v !== 'object' || !v || Array.isArray(v)) throw damaged(); return v as Loose; }
function list<T>(v: unknown, check: (v: unknown) => T): T[] { if (!Array.isArray(v)) throw damaged(); return v.map(x => check(x)); }
function text(v: unknown): string { if (typeof v !== 'string') throw damaged(); return v; }
function yesNo(v: unknown): boolean { if (typeof v !== 'boolean') throw damaged(); return v; }
function number(v: unknown, min: number, max: number): number { if (typeof v !== 'number' || !(v >= min && v <= max)) throw damaged(); return v; }
function oneOf<T extends string>(v: unknown, known: readonly T[]): T { if (!known.includes(v as T)) throw damaged(); return v as T; }
function like(v: unknown, pattern: RegExp): string { if (typeof v !== 'string' || !pattern.test(v)) throw damaged(); return v; }
/** Keeps an optional setting only when it's there. */
const maybe = <K extends string, T>(key: K, v: unknown, check: (v: unknown) => T) => (v === undefined ? {} : { [key]: check(v) }) as { [P in K]?: T };

const date = (v: unknown) => number(v, 0, 8.64e15);
export const isId = (v: unknown): v is Id => typeof v === 'string' && /^[a-z0-9]{10}$/i.test(v);
const id = (v: unknown): Id => { if (!isId(v)) throw damaged(); return v; };
const color = (v: unknown) => like(v, /^#[0-9a-f]{6}$/i);
const colorOr = (word: string) => (v: unknown) => v === word ? word : color(v);

/** Names every object has, like "constructor", must never be looked up. */
const notBuiltIn = (ref: string) => { if (ref.split(':').some(part => part in {})) throw damaged(); return ref; };
const pic = (v: unknown) => notBuiltIn(like(v, /^(cast:[a-z0-9]{1,20}:[a-z0-9]{1,20}|place:[a-z0-9]{1,20}|color:#[0-9a-f]{6}|file:[a-z0-9]{10})$/i));
const sound = (v: unknown) => notBuiltIn(like(v, /^((tune|fx):[a-z0-9]{1,20}|file:[a-z0-9]{10})$/i));

// ---- parts of a story ----

function checkCharacter(v: unknown): Character {
  const c = object(v);
  return { id: id(c.id), name: text(c.name), color: color(c.color), size: number(c.size, 1, 400), flip: yesNo(c.flip), voice: number(c.voice, 0, 100), moods: list(c.moods, checkMood) };
}
function checkMood(v: unknown): Mood { const m = object(v); return { id: id(m.id), name: text(m.name), pic: pic(m.pic) }; }
function checkPlace(v: unknown): Place { const p = object(v); return { id: id(p.id), name: text(p.name), pic: pic(p.pic) }; }
function checkSound(v: unknown): OwnSound { const s = object(v); return { id: id(s.id), name: text(s.name), ref: sound(s.ref), kind: oneOf(s.kind, ['music', 'effect']) }; }
function checkFont(v: unknown): OwnFont { const f = object(v); return { id: id(f.id), name: text(f.name) }; }

function checkPath(v: unknown): Path {
  const p = object(v);
  return { id: id(p.id), lines: list(p.lines, checkLine), after: p.after === 'back' || p.after === 'end' ? p.after : { goTo: id(object(p.after).goTo) } };
}
function checkLine(v: unknown): Line {
  const l = object(v), own = { id: id(l.id) };
  switch (l.type) {
    case 'say': return {
      ...own, type: 'say', who: l.who === null ? null : id(l.who), ...maybe('mood', l.mood, id), text: text(l.text),
      ...maybe('effect', l.effect, e => oneOf<Effect>(e, ['shout', 'whisper', 'wobble'])),
    };
    case 'enter': return { ...own, type: 'enter', who: id(l.who), ...maybe('mood', l.mood, id) };
    case 'leave': return { ...own, type: 'leave', who: id(l.who) };
    case 'place': return { ...own, type: 'place', pic: pic(l.pic) };
    case 'music': return { ...own, type: 'music', sound: l.sound === null ? null : sound(l.sound) };
    case 'effect': return { ...own, type: 'effect', sound: sound(l.sound) };
    case 'choice': {
      const options = list(l.options, checkOption); number(options.length, 2, 4);
      return { ...own, type: 'choice', options };
    }
    case 'end': return { ...own, type: 'end' };
    default: throw damaged();
  }
}
function checkOption(v: unknown): ChoiceOption { const o = object(v); return { id: id(o.id), text: text(o.text), path: id(o.path) }; }

/** These end up in style settings, so a font can only be a plain name in quotes. */
function checkLook(v: unknown): Look {
  const l = object(v), box = object(l.box), border = object(l.border), words = object(l.words), tag = object(l.tag), choices = object(l.choices);
  return {
    cutout: yesNo(l.cutout),
    box: { color: color(box.color), round: number(box.round, 0, 100) },
    border: { color: color(border.color), width: number(border.width, 0, 20) },
    words: { font: like(words.font, /^'[\p{L}\p{N} _-]{1,60}'$/u), size: number(words.size, 1, 30), color: color(words.color), speed: number(words.speed, 1, 1000) },
    tag: { color: colorOr('character')(tag.color), text: colorOr('auto')(tag.text) },
    choices: { color: color(choices.color), text: color(choices.text) },
    talk: oneOf(l.talk, ['off', 'soft', 'beep', 'type', 'bubble']),
  };
}
