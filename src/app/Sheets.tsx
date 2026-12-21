import type { ComponentChildren } from 'preact';
import { Sound } from '../starter/sound.js';
import { addPlace, editLine, setAfter } from '../story/edits';
import { outline, pathName, pathSummary } from '../story/outline';
import type { Line } from '../story/types';
import { BackUp } from './BackUp';
import { useDesk, type NewLine } from './desk';
import { Dialog as PaperDialog } from './Dialog';
import { Icon } from './icons';
import { PlaceGrid, StarterCast } from './Panels';
import { SAVE_WORDS, StoryTitle } from './TopBar';

function Dialog({ title, children }: { title: string; children: ComponentChildren }) {
  const desk = useDesk();
  return <PaperDialog title={title} onClose={() => desk.set({ sheet: null })}>{children}</PaperDialog>;
}

export function Sheets() {
  const { sheet } = useDesk();
  switch (sheet?.kind) {
    case 'place': return <PlaceSheet line={sheet.line} />;
    case 'sound': return <SoundSheet line={sheet.line} />;
    case 'character': return <CharacterSheet />;
    case 'goto': return <GoToSheet />;
    case 'story': return <StorySheet />;
    case 'share': return <ShareSheet />;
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
  return <Dialog title="Your story"><h2>Title</h2><StoryTitle /><h2>{SAVE_WORDS[desk.autosave.state]}</h2><p class="hint">Your story saves by itself on this device.</p><BackUpHere /></Dialog>;
};

const ShareSheet = () => <Dialog title="Share"><NotSaving /><h2>Back up to edit</h2><BackUpHere /><h2>Share to play</h2><p class="hint">Coming soon: a file your friends can play.</p></Dialog>;
const NotSaving = () => useDesk().autosave.state === 'failed' ? <p><b>This story isn’t saving on this device.</b> It may be out of space. Back it up before you leave, so nothing is lost.</p> : null;
const BackUpHere = () => { const desk = useDesk(); return <BackUp story={desk.story} onDone={at => desk.backedUp(at)} />; };
