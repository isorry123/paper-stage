import { openDB, type DBSchema, type IDBPDatabase, type IDBPTransaction } from 'idb';
import type { StoryFile } from '../story/backup';
import { sample } from '../story/sample';
import type { Id, Story } from '../story/types';

/** The stories kept on this device. Pictures, sounds and fonts are kept beside them, not inside them. */

/** `madeAt` is when the story first arrived on this device. */
export interface Kept { id: Id; madeAt: number; story: Story }
interface Shelves extends DBSchema {
  stories: { key: Id; value: Kept };
  files: { key: [Id, Id]; value: StoryFile & { storyId: Id }; indexes: { story: Id } };
}

// Every site on one github.io address shares its storage, so the name has to be our own.
const NAME = 'paper-stage';
let opened: Promise<IDBPDatabase<Shelves>> | undefined;

function open(): Promise<IDBPDatabase<Shelves>> {
  const db = openDB<Shelves>(NAME, 1, {
    upgrade(db) { // runs once, the first time the app is opened
      db.createObjectStore('stories', { keyPath: 'id' }).put({ id: sample.id, madeAt: Date.now(), story: sample });
      db.createObjectStore('files', { keyPath: ['storyId', 'id'] }).createIndex('story', 'storyId');
    },
    blocking() { void close(); },
    terminated() { opened = undefined; },
  });
  db.catch(() => { opened = undefined; });
  return db;
}
export async function close(): Promise<void> { const db = opened; opened = undefined; (await db)?.close(); }

/** Safari can drop the connection while the app is in the background, so a failure gets one more try with a new one. */
async function use<T>(work: (db: IDBPDatabase<Shelves>) => Promise<T>): Promise<T> {
  try { return await work(await (opened ??= open())); }
  catch { await close().catch(() => {}); return work(await (opened ??= open())); }
}

/** Every story, the last changed first. */
export const allStories = (): Promise<Kept[]> => use(async db => (await db.getAll('stories')).sort((a, b) => b.story.changedAt - a.story.changedAt));
export const loadStory = (id: Id): Promise<Story | undefined> => use(async db => (await db.get('stories', id))?.story);

type Shelf = 'stories' | 'files';
/** Several changes as one: if any part fails, none of it happens. */
const together = (work: (tx: IDBPTransaction<Shelves, Shelf[], 'readwrite'>) => Promise<void>): Promise<void> => use(async db => {
  const tx = db.transaction(['stories', 'files'], 'readwrite');
  tx.done.catch(() => {}); // it's awaited below, but a failure can come sooner
  try { await work(tx); } catch (e) { try { tx.abort(); } catch { /* already stopped */ } throw e; }
  await tx.done;
});

export const saveStory = (story: Story): Promise<void> => together(async tx => {
  const shelf = tx.objectStore('stories'), before = await shelf.get(story.id);
  await shelf.put({ id: story.id, madeAt: before?.madeAt ?? Date.now(), story });
});

export const filesOf = (id: Id): Promise<StoryFile[]> => use(async db =>
  (await db.getAllFromIndex('files', 'story', id)).map(({ id, mime, data }) => ({ id, mime, data })));

/** Puts in a story with its files. A story with the same id is replaced, files too. */
export const putStory = (story: Story, files: StoryFile[]): Promise<void> => together(async tx => {
  await dropFiles(tx, story.id);
  for (const file of files) await tx.objectStore('files').put({ ...file, storyId: story.id });
  await tx.objectStore('stories').put({ id: story.id, madeAt: Date.now(), story });
});

export const deleteStory = (id: Id): Promise<void> => together(async tx => {
  await dropFiles(tx, id); await tx.objectStore('stories').delete(id);
});
async function dropFiles(tx: IDBPTransaction<Shelves, Shelf[], 'readwrite'>, id: Id): Promise<void> {
  const shelf = tx.objectStore('files');
  for (const key of await shelf.index('story').getAllKeys(id)) await shelf.delete(key);
}

/** Asks the browser not to clear our stories when it runs low on space. */
export const askToKeep = (): void => { void navigator.storage?.persist?.().catch(() => {}); };
