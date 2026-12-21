/** The story format, version 1 (docs/DESIGN.md §3). Changing it means bumping `version` and adding an upgrade step. */
export type Id = string;
/** "cast:mochi:happy" | "place:forest" | "color:#aabbcc" | "file:<Id>" */
export type PicRef = string;
/** "tune:sunny" | "fx:pop" | "file:<Id>" */
export type SoundRef = string;

export interface Story {
  version: 1; id: Id; title: string; changedAt: number; backedUpAt?: number;
  shape: '4:3' | '16:9';
  cast: Character[]; places: Place[]; sounds: OwnSound[]; fonts: OwnFont[];
  look: Look;
  volume: { music: number; fx: number };
  start: Id; paths: Record<Id, Path>;
}
export interface Mood { id: Id; name: string; pic: PicRef }
export interface Character {
  id: Id; name: string; color: string;
  /** Percent of the stage's height. */
  size: number;
  flip: boolean;
  /** 0 (low) to 100 (high) */
  voice: number;
  moods: Mood[];
}
export interface Place { id: Id; name: string; pic: PicRef }
export interface OwnSound { id: Id; name: string; ref: SoundRef; kind: 'music' | 'effect' }
export interface OwnFont { id: Id; name: string }
export interface Path { id: Id; lines: Line[]; after: 'back' | 'end' | { goTo: Id } }

export type Effect = 'shout' | 'whisper' | 'wobble';
export interface SayLine { id: Id; type: 'say'; /** null = narrator */ who: Id | null; mood?: Id; text: string; effect?: Effect }
export interface ChoiceOption { id: Id; text: string; path: Id }
export interface ChoiceLine { id: Id; type: 'choice'; options: ChoiceOption[] }
export type Line = SayLine | ChoiceLine
  | { id: Id; type: 'enter'; who: Id; mood?: Id } | { id: Id; type: 'leave'; who: Id }
  | { id: Id; type: 'place'; pic: PicRef }
  | { id: Id; type: 'music'; sound: SoundRef | null } | { id: Id; type: 'effect'; sound: SoundRef }
  | { id: Id; type: 'end' };

/** How the text box looks. Prompt 5 adds the rest of the settings in docs/DESIGN.md §7. Sizes are in cqmin. */
export interface Look {
  /** White paper edge and shadow around characters. */
  cutout: boolean;
  box: { color: string; round: number };
  border: { color: string; width: number };
  words: { font: string; size: number; color: string; /** letters per second */ speed: number };
  tag: { color: 'character' | string; text: 'auto' | string };
  choices: { color: string; text: string };
  talk: 'off' | 'soft' | 'beep' | 'type' | 'bubble';
}

const LETTERS = 'abcdefghijklmnopqrstuvwxyz0123456789';
/** Safari hides crypto.randomUUID on the local test address, but getRandomValues always works. */
export function newId(): Id {
  return Array.from(crypto.getRandomValues(new Uint8Array(10)), n => LETTERS[n % LETTERS.length]).join('');
}
