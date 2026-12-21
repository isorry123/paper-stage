import { useRef, useState } from 'preact/hooks';
import { setTitle } from '../story/edits';
import type { SaveState } from './autosave';
import { keepFocus, useDesk } from './desk';
import { Icon } from './icons';
import { TitleField } from './TitleField';

const HOLD = 450;
/** Phone size, upright. Same rule as in app.css. */
const onPhone = () => matchMedia('(max-width:599px) and (orientation:portrait)').matches;

/** The open story's title. A whole rename is one undo step. */
export function StoryTitle({ onDone }: { onDone?: () => void }) {
  const desk = useDesk();
  return <TitleField title={desk.story.title} focus={!!onDone} onChange={title => desk.change(s => setTitle(s, title), 'title')} onDone={() => { desk.settle(); onDone?.(); }} />;
}

export const SAVE_WORDS: Record<SaveState, string> = { saved: 'Saved', saving: 'Saving…', failed: 'Not saved' };

export function TopBar() {
  const desk = useDesk(), [renaming, setRenaming] = useState(false);
  return <header>
    <button type="button" class="ib" aria-label="Back to your stories" onClick={() => void desk.leave()}><Icon name="back" /></button>
    {renaming ? <StoryTitle onDone={() => setRenaming(false)} />
      : <button type="button" class="title" aria-label={`${desk.story.title}. Rename`} onClick={() => onPhone() ? desk.set({ sheet: { kind: 'story' } }) : setRenaming(true)}>{desk.story.title || 'Untitled story'}</button>}
    <small>{SAVE_WORDS[desk.autosave.state]}</small><span class="gap" />
    <button type="button" class="ib" aria-label="Undo" disabled={!desk.history.past.length} {...keepFocus} onClick={() => desk.undo()}><Icon name="undo" /></button>
    <button type="button" class="ib" aria-label="Redo" disabled={!desk.history.future.length} {...keepFocus} onClick={() => desk.redo()}><Icon name="redo" /></button>
    <button type="button" class="tx share" onClick={() => desk.openShare()}><Icon name="share" />Share</button>
    <PlayButton />
  </header>;
}

/** Tap plays from the start. Holding plays from the selected line, once the finger lifts. */
function PlayButton() {
  const desk = useDesk(), [held, setHeld] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined), wasHeld = useRef(false);
  const cancel = () => { clearTimeout(timer.current); setHeld(false); };
  return <button type="button" class={held ? 'tx go held' : 'tx go'}
    onPointerDown={() => { wasHeld.current = false; timer.current = setTimeout(() => { wasHeld.current = true; setHeld(true); }, HOLD); }}
    onPointerUp={() => { if (held) desk.play(true); cancel(); }}
    onPointerCancel={() => { wasHeld.current = false; cancel(); }} onPointerLeave={cancel} onContextMenu={e => e.preventDefault()}
    // Without this, Safari's late click could land on the player's own close button.
    onTouchEnd={e => { if (wasHeld.current) e.preventDefault(); }}
    onClick={() => { if (!wasHeld.current) desk.play(false); wasHeld.current = false; }}>
    <Icon name="play" />{held ? 'From here' : 'Play'}
  </button>;
}
