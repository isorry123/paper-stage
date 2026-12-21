import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import { Stage } from '../player/stage';
import { dayWords, needsBackup, unpack, type StoryFile } from '../story/backup';
import { BadFile } from '../story/check';
import { setBackedUp, setTitle } from '../story/edits';
import { copyStory, coverScene, freshTitle, newStory } from '../story/fresh';
import { allLines, lineCount } from '../story/outline';
import type { Id, Story } from '../story/types';
import { BackUp } from './BackUp';
import { Dialog } from './Dialog';
import { HomeTip } from './HomeTip';
import { Icon } from './icons';
import { allStories, deleteStory, filesOf, loadStory, putStory, saveStory, type Kept } from './store';
import { TitleField } from './TitleField';

type Sheet = { kind: 'story' | 'delete'; id: Id } | { kind: 'twice'; story: Story; files: StoryFile[]; mine: Story } | { kind: 'problem'; words: string };
const NO_ROOM = 'It couldn’t be saved here. This device may be out of space. Nothing was changed.';
const nameOf = (story: Story) => story.title.trim() || 'Untitled story';
const status = ({ story }: Kept) => story.backedUpAt ? `Backed up ${dayWords(story.backedUpAt)}` : 'Not backed up';

/** The first screen: every story as a card. */
export function Stories({ onOpen }: { onOpen: (story: Story, isNew?: boolean) => void }) {
  const [kept, setKept] = useState<Kept[] | null>(null), [broken, setBroken] = useState(false), [toast, setToast] = useState('');
  const [sheet, setSheet] = useState<Sheet | null>(null), picker = useRef<HTMLInputElement>(null);
  const refresh = () => allStories().then(all => { setKept(all); setBroken(false); }, () => { setKept(old => old ?? []); setBroken(true); });
  useEffect(() => {
    // Coming back to the app: another tab may have changed something, and a day may have passed.
    const seen = () => { if (!document.hidden) void refresh(); };
    void refresh(); document.addEventListener('visibilitychange', seen);
    return () => document.removeEventListener('visibilitychange', seen);
  }, []);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(''), 4000); return () => clearTimeout(t); }, [toast]);

  const titles = () => (kept ?? []).map(k => k.story.title), close = () => setSheet(null);
  const problem = (words: string) => setSheet({ kind: 'problem', words });
  /** Runs something that saves. Says so if it didn't work. */
  const keep = async (work: Promise<void>, then: () => void = () => {}) => {
    try { await work; } catch { problem(NO_ROOM); return; }
    await refresh(); then();
  };
  /** Shows a change right away, then saves it. */
  const update = (story: Story) => {
    setKept(all => all && all.map(k => k.id === story.id ? { ...k, story } : k));
    saveStory(story).catch(() => problem(NO_ROOM));
  };
  const open = async (id: Id) => { const story = await loadStory(id).catch(() => undefined); if (story) onOpen(story); else void refresh(); };
  const openFile = async (file: File) => {
    try {
      const { story, files } = unpack(new Uint8Array(await file.arrayBuffer())), mine = await loadStory(story.id);
      if (mine) setSheet({ kind: 'twice', story, files, mine }); else await keep(putStory(story, files), () => onOpen(story));
    } catch (e) { problem(e instanceof BadFile ? e.message : 'This file couldn’t be opened. Nothing was changed.'); }
  };
  const one = sheet && 'id' in sheet ? kept?.find(k => k.id === sheet.id)?.story : undefined;

  return <div class="app home">
    <header>
      <h1>Paper Stage</h1><span class="gap" />
      <button type="button" class="tx" onClick={() => picker.current!.click()}><Icon name="open" />Open a file</button>
      <button type="button" class="tx go" onClick={() => onOpen(newStory(freshTitle('My story', titles())), true)}><Icon name="plus" />New story</button>
      {/* No `accept`: iPads would gray out .paperstage files, a kind they don't know. */}
      <input ref={picker} type="file" hidden aria-label="Open a file" onChange={e => { const el = e.currentTarget, file = el.files?.[0]; el.value = ''; if (file) void openFile(file); }} />
    </header>
    <main>
      {broken && <div class="note" role="alert"><p><b>Stories can’t be saved here right now.</b> Try closing the app and opening it again. If you’re in a private tab, use a normal one.</p></div>}
      <HomeTip />
      {kept && !kept.length && !broken && <p class="none">No stories yet. Tap New story to start one.</p>}
      <div class="cards">{kept?.map(k => <div class="card1" key={k.id}>
        <button type="button" class="coverbutton" onClick={() => void open(k.id)}><Cover story={k.story} /><b>{nameOf(k.story)}</b></button>
        <div class="under"><small>{status(k)}</small><button type="button" class="ib" aria-label={`More for ${nameOf(k.story)}`} onClick={() => setSheet({ kind: 'story', id: k.id })}><Icon name="more" /></button></div>
        {needsBackup(k.story, k.madeAt) && <button type="button" class="remind" onClick={() => setSheet({ kind: 'story', id: k.id })}><Icon name="share" /><span>There’s new writing in here. Back it up?</span></button>}
      </div>)}</div>
    </main>
    {toast && <div class="toast" role="status"><span>{toast}</span></div>}

    {sheet?.kind === 'story' && one && <Dialog title="Your story" onClose={close}>
      <h2>Title</h2><TitleField title={one.title} onChange={title => update({ ...setTitle(one, title), changedAt: Date.now() })} />
      <h2>{status({ story: one } as Kept)}</h2><BackUp story={one} onDone={at => { update(setBackedUp(one, at)); close(); setToast('Backed up'); }} />
      <div class="two">
        <button type="button" class="tx" onClick={() => { close(); const copy = copyStory(one, titles()); void keep(filesOf(one.id).then(files => putStory(copy, files)), () => setToast(`${nameOf(copy)} added`)); }}><Icon name="copy" />Make a copy</button>
        <button type="button" class="tx" onClick={() => setSheet({ kind: 'delete', id: one.id })}><Icon name="trash" />Delete</button>
      </div>
    </Dialog>}
    {sheet?.kind === 'delete' && one && <Dialog title={`Delete “${nameOf(one)}”?`} onClose={close}>
      <p>It has {lineCount(allLines(one))}, and this can’t be undone. {!one.backedUpAt ? 'It isn’t backed up.' : one.changedAt > one.backedUpAt ? 'It has changed since your last backup.' : 'You can still open your backup later.'}</p>
      <div class="two">
        <button type="button" class="tx" onClick={close}>Keep it</button>
        <button type="button" class="tx go" onClick={() => { close(); void keep(deleteStory(one.id), () => setToast(`${nameOf(one)} deleted`)); }}>Delete</button>
      </div>
    </Dialog>}
    {sheet?.kind === 'twice' && <Dialog title="You already have this story" onClose={close}>
      <div class="pathlist"><Side label="Here now" story={sheet.mine} /><Side label="In the file" story={sheet.story} /></div>
      <p class="hint">Replace swaps the one here for the one in the file. That can’t be undone.</p>
      <div class="two">
        <button type="button" class="tx" onClick={() => { close(); void keep(putStory(sheet.story, sheet.files), () => onOpen(sheet.story)); }}>Replace</button>
        <button type="button" class="tx go" onClick={() => {
          close(); const both = { ...copyStory(sheet.story, titles()), changedAt: sheet.story.changedAt };
          void keep(putStory(both, sheet.files), () => onOpen(both));
        }}>Keep both</button>
      </div>
    </Dialog>}
    {sheet?.kind === 'problem' && <Dialog title="That didn’t work" onClose={close}><p>{sheet.words}</p><button type="button" class="tx wide" onClick={close}>OK</button></Dialog>}
  </div>;
}

const Side = ({ label, story }: { label: string; story: Story }) =>
  <div class="side"><b>{label}</b><span>{nameOf(story)}<small>{lineCount(allLines(story))}{story.changedAt ? `, changed ${dayWords(story.changedAt)}` : ''}</small></span></div>;

/** A still picture of the story, drawn by the real stage. */
function Cover({ story }: { story: Story }) {
  const host = useRef<HTMLDivElement>(null), scene = useMemo(() => coverScene(story), [story]);
  useLayoutEffect(() => {
    const stage = new Stage(host.current!, story);
    stage.el.querySelector('.sr')?.remove(); stage.draw(scene);
    return () => stage.el.remove();
  }, [scene]);
  return <div class="cover fit" ref={host} aria-hidden="true" />;
}
