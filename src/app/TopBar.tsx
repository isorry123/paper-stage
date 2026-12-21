import { useRef, useState } from 'preact/hooks';
import { setTitle } from '../story/edits';
import { keepFocus, useDesk } from './desk';
import { Icon } from './icons';

const HOLD = 450;
/** Phone size, upright. Same rule as in app.css. */
const onPhone = () => matchMedia('(max-width:599px) and (orientation:portrait)').matches;

export function TitleField({ onDone }: { onDone?: () => void }) {
  const desk = useDesk(), before = useRef(desk.story.title);
  return <input class="titlefield" aria-label="Story title" value={desk.story.title} maxLength={80} enterkeyhint="done"
    ref={el => { if (el && onDone && document.activeElement !== el) { el.focus(); el.select(); } }}
    onInput={e => { const text = e.currentTarget.value; desk.change(s => setTitle(s, text), 'title'); }}
    onKeyDown={e => { if (e.key === 'Enter' && !e.isComposing) e.currentTarget.blur(); }}
    onBlur={() => { if (!desk.story.title.trim()) desk.change(s => setTitle(s, before.current), 'title'); desk.settle(); onDone?.(); }} />;
}

export function TopBar() {
  const desk = useDesk(), [renaming, setRenaming] = useState(false);
  return <header>
    <button type="button" class="ib" aria-label="Back to your stories" onClick={() => desk.say('Your list of stories is coming soon')}><Icon name="back" /></button>
    {renaming ? <TitleField onDone={() => setRenaming(false)} />
      : <button type="button" class="title" aria-label={`${desk.story.title}. Rename`} onClick={() => onPhone() ? desk.set({ sheet: { kind: 'story' } }) : setRenaming(true)}>{desk.story.title}</button>}
    <small>Not saved yet</small><span class="gap" />
    <button type="button" class="ib" aria-label="Undo" disabled={!desk.history.past.length} {...keepFocus} onClick={() => desk.undo()}><Icon name="undo" /></button>
    <button type="button" class="ib" aria-label="Redo" disabled={!desk.history.future.length} {...keepFocus} onClick={() => desk.redo()}><Icon name="redo" /></button>
    <button type="button" class="tx share" onClick={() => desk.say('Sharing is coming soon')}><Icon name="share" />Share</button>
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
