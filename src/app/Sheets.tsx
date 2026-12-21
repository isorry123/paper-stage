import type { ComponentChildren } from 'preact';
import { useLayoutEffect, useRef } from 'preact/hooks';
import { Sound } from '../starter/sound.js';
import { addPlace, editLine, setAfter } from '../story/edits';
import { outline, pathName, pathSummary } from '../story/outline';
import type { Line } from '../story/types';
import { useDesk, type NewLine } from './desk';
import { Icon } from './icons';
import { PlaceGrid, StarterCast } from './Panels';
import { TitleField } from './TopBar';

/** A paper dialog. The browser's own <dialog> keeps focus inside and gives it back afterwards. */
function Dialog({ title, children }: { title: string; children: ComponentChildren }) {
  const desk = useDesk(), box = useRef<HTMLDialogElement>(null), close = () => desk.set({ sheet: null });
  useLayoutEffect(() => { const el = box.current!; el.showModal(); return () => el.close(); }, []);
  return <dialog ref={box} aria-label={title} onCancel={e => { e.preventDefault(); close(); }} onClick={e => { if (e.target === e.currentTarget) close(); }}>
    <div class="sheet" tabIndex={-1} autofocus><div class="sheethead"><h1>{title}</h1><button type="button" class="ib" aria-label="Close" onClick={close}><Icon name="close" /></button></div><div class="pan">{children}</div></div>
  </dialog>;
}

export function Sheets() {
  const { sheet } = useDesk();
  switch (sheet?.kind) {
    case 'place': return <PlaceSheet line={sheet.line} />;
    case 'sound': return <SoundSheet line={sheet.line} />;
    case 'character': return <CharacterSheet />;
    case 'goto': return <GoToSheet />;
    case 'story': return <StorySheet />;
    default: return null;
  }
}
interface ForLine { line?: Line }

function PlaceSheet({ line }: ForLine) {
  const desk = useDesk();
  return <Dialog title={line ? 'Change the place' : 'Where are they?'}><PlaceGrid onPick={(name, pic) => {
    if (line) desk.change(s => editLine(addPlace(s, name, pic), desk.path, line.id, { pic }));
    else desk.addWith(s => addPlace(s, name, pic), { type: 'place', pic });
    desk.set({ sheet: null });
  }} /></Dialog>;
}

function SoundSheet({ line }: ForLine) {
  const desk = useDesk();
  const pick = (next: Extract<NewLine, { type: 'music' | 'effect' }>) => {
    if (line) desk.editLine(line.id, { sound: next.sound }); else desk.add(next);
    desk.set({ sheet: null });
  };
  const list = (kind: 'tune' | 'fx', from: Record<string, [string, unknown]>) => Object.entries(from).map(([key, [name]]) =>
    <button type="button" key={key} onClick={() => pick({ type: kind === 'tune' ? 'music' : 'effect', sound: `${kind}:${key}` })}>{name}</button>);
  return <Dialog title={line ? 'Change the sound' : 'Add a sound'}>
    {line?.type !== 'effect' && <><h2>Music</h2><div class="chips wrap">{list('tune', Sound.tunes)}<button type="button" onClick={() => pick({ type: 'music', sound: null })}>Stop the music</button></div></>}
    {line?.type !== 'music' && <><h2>Sound effects</h2><div class="chips wrap">{list('fx', Sound.fx)}</div></>}
    <p class="hint">Press Play to hear it in your story.</p>
  </Dialog>;
}

const CharacterSheet = () => {
  const desk = useDesk();
  return <Dialog title="Add a character"><h2>Starter characters</h2><StarterCast onAdd={() => desk.set({ sheet: null })} /><p class="hint">Importing your own drawings is coming soon.</p></Dialog>;
};

function GoToSheet() {
  const desk = useDesk(), { story, path } = desk;
  return <Dialog title="Go to which path?"><div class="pathlist">{outline(story).filter(r => r.id !== path).map(({ id }) =>
    <button type="button" key={id} style="--depth:0" onClick={() => { desk.change(s => setAfter(s, path, { goTo: id })); desk.set({ sheet: null }); }}>
      <Icon name={id === story.start ? 'write' : 'choice'} /><span>{pathName(story, id)}<small>{id === story.start ? 'The story starts over' : pathSummary(story, id)}</small></span></button>)}</div></Dialog>;
}

/** Phone size only: what doesn't fit in the top bar. */
const StorySheet = () => {
  const desk = useDesk();
  return <Dialog title="Your story"><h2>Title</h2><TitleField /><p class="hint">Not saved yet. Saving is coming soon.</p>
    <button type="button" class="tx wide" onClick={() => { desk.set({ sheet: null }); desk.say('Sharing is coming soon'); }}><Icon name="share" />Share</button></Dialog>;
};
