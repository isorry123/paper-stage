import { strFromU8, strToU8, unzipSync, zipSync, type Zippable } from 'fflate';
import { BadFile, checkStory, damaged, isId } from './check';
import type { Id, Story } from './types';

/** One of a story's own pictures, sounds or fonts. */
export interface StoryFile { id: Id; mime: string; data: Blob }

/** The kinds of files a story can hold. The first kind with a matching type names the file in the backup. */
const KINDS: [ending: string, mime: string][] = [
  ['png', 'image/png'], ['jpg', 'image/jpeg'], ['webp', 'image/webp'], ['gif', 'image/gif'],
  ['mp3', 'audio/mpeg'], ['m4a', 'audio/mp4'], ['wav', 'audio/wav'],
  ['ttf', 'font/ttf'], ['otf', 'font/otf'], ['woff', 'font/woff'], ['woff2', 'font/woff2'],
];
const MB = 1024 * 1024;
const MAX_STORY = 50 * MB, MAX_FILES = 1024 * MB;

/** Makes a .paperstage file: a zip with story.json, and every file as files/<id>.<ending>. */
export async function pack(story: Story, files: StoryFile[]): Promise<Uint8Array<ArrayBuffer>> {
  const zip: Zippable = { 'story.json': strToU8(JSON.stringify(story)) };
  for (const { id, mime, data } of files) {
    const kind = KINDS.find(k => k[1] === mime);
    if (!kind) throw new Error(`Unknown kind of file: ${mime}`); // better than a backup with something missing
    zip[`files/${id}.${kind[0]}`] = [new Uint8Array(await data.arrayBuffer()), { level: 0 }]; // pictures and sounds are already squeezed
  }
  return zipSync(zip) as Uint8Array<ArrayBuffer>;
}

/** Opens a .paperstage file. Throws a BadFile unless everything in it is right. */
export function unpack(bytes: Uint8Array, now = Date.now()): { story: Story; files: StoryFile[] } {
  if (bytes[0] !== 0x50 || bytes[1] !== 0x4b) throw new BadFile('This isn’t a Paper Stage story. Look for a file that ends in .paperstage.');
  try {
    const sums = checksums(bytes); let total = 0;
    const found = unzipSync(bytes, { filter: ({ name, originalSize }) => {
      if (name !== 'story.json' && !name.startsWith('files/') || name.endsWith('/')) return false;
      total += originalSize;
      if (total > MAX_FILES || name === 'story.json' && originalSize > MAX_STORY) throw new BadFile('This file is too big to open.');
      return true;
    } });
    for (const [name, data] of Object.entries(found)) if (checksum(data) !== sums.get(name)) throw damaged();
    if (!Object.hasOwn(found, 'story.json')) throw damaged();
    const story = checkStory(JSON.parse(strFromU8(found['story.json'])), now);
    const files = Object.entries(found).filter(([name]) => name !== 'story.json').map(([name, data]) => {
      const [, id, ending] = /^files\/([^/.]+)\.([a-z0-9]+)$/.exec(name) ?? [], kind = KINDS.find(k => k[0] === ending);
      if (!kind || !isId(id)) throw damaged();
      return { id, mime: kind[1], data: new Blob([data as Uint8Array<ArrayBuffer>], { type: kind[1] }) };
    });
    if (new Set(files.map(f => f.id)).size < files.length) throw damaged();
    return { story, files };
  } catch (e) { throw e instanceof BadFile ? e : damaged(); }
}

// ---- checksums: a zip holds one for each file, but fflate doesn't look at them ----

const TABLE = Uint32Array.from({ length: 256 }, (_, n) => { for (let i = 0; i < 8; i++) n = n & 1 ? 0xedb88320 ^ n >>> 1 : n >>> 1; return n; });
function checksum(data: Uint8Array): number {
  let sum = ~0;
  for (let i = 0; i < data.length; i++) sum = TABLE[(sum ^ data[i]) & 255] ^ sum >>> 8;
  return ~sum >>> 0;
}
/** Reads the checksums from the list at the end of the zip. */
function checksums(bytes: Uint8Array): Map<string, number> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), sums = new Map<string, number>();
  let end = bytes.length - 22;
  while (view.getUint32(end, true) !== 0x06054b50) end--; // runs off the front, and throws, if it isn't there
  for (let left = view.getUint16(end + 10, true), at = view.getUint32(end + 16, true); left > 0; left--) {
    const name = view.getUint16(at + 28, true);
    sums.set(strFromU8(bytes.subarray(at + 46, at + 46 + name)), view.getUint32(at + 16, true));
    at += 46 + name + view.getUint16(at + 30, true) + view.getUint16(at + 32, true);
  }
  return sums;
}

// ---- when to back up ----

const DAY = 24 * 60 * 60 * 1000;
/** Seven days without a backup, and there's something new to back up. `madeAt` is when the story arrived on this device. */
export const needsBackup = (story: Story, madeAt: number, now = Date.now()): boolean =>
  story.changedAt > (story.backedUpAt ?? 0) && now - (story.backedUpAt ?? madeAt) >= 7 * DAY;

/** "today", "yesterday", "3 days ago". Goes by the calendar, so last night is yesterday. */
export function dayWords(then: number, now = Date.now()): string {
  const days = Math.round((new Date(now).setHours(0, 0, 0, 0) - new Date(then).setHours(0, 0, 0, 0)) / DAY);
  return days < 1 ? 'today' : days === 1 ? 'yesterday' : `${days} days ago`;
}

/** A file name every device accepts. */
export const fileName = (title: string): string =>
  `${title.replace(/[\\/:*?"<>|\p{Cc}]+/gu, ' ').replace(/\s+/g, ' ').trim().replace(/^\.+|[. ]+$/g, '').slice(0, 60).trim() || 'My story'}.paperstage`;
