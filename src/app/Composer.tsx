import { useLayoutEffect, useRef } from 'preact/hooks';
import { keepFocus, useDesk } from './desk';
import { Icon } from './icons';
import { Face } from './Messages';
import { characterOf, noteText } from './names';

/** Everything below the list: what to add, who's talking, how they feel, and the message field. */
export function Composer() {
  const desk = useDesk(), { story, editing } = desk;
  const line = desk.line(editing?.line), said = line?.type === 'say' ? line : undefined;
  const speaker = characterOf(story, said ? said.who : desk.speaker);
  const mood = said ? said.mood : desk.mood;
  const here = !!speaker && desk.sceneToAdd.cast.some(c => c.who === speaker.id);
  const after = desk.line(desk.addAfter);
  const ended = !desk.addAfter && desk.lines.at(-1)?.type === 'end';

  return <div class={desk.selected && !editing ? 'composer picked' : 'composer'}>
    {editing && <Banner text="Changing a message" label="Done" onClose={() => desk.finishEditing()} />}
    {after && <Banner label="Stop adding here" onClose={() => desk.stopAddingAfter()}
      text={`Adding after ${after.type === 'say' ? `“${after.text}”` : after.type === 'choice' ? 'the choice' : `“${noteText(story, after)}”`}`} />}
    {!editing && <div class="acts chips">
      <button type="button" class="f" {...keepFocus} onClick={() => desk.addChoice()}><Icon name="choice" />Choice</button>
      <button type="button" {...keepFocus} onClick={() => desk.set({ sheet: { kind: 'place' } })}><Icon name="places" />Place</button>
      <button type="button" {...keepFocus} onClick={() => desk.set({ sheet: { kind: 'sound' } })}><Icon name="sound" />Sound</button>
      {speaker && <button type="button" {...keepFocus} onClick={() => desk.add(here ? { type: 'leave', who: speaker.id } : { type: 'enter', who: speaker.id, mood })}>{speaker.name} {here ? 'leaves' : 'comes in'}</button>}
      <button type="button" {...keepFocus} disabled={ended} onClick={() => desk.add({ type: 'end' })}>The end</button>
    </div>}
    <div class="picks">
      <div class="who" role="group" aria-label="Who’s talking">
        <button type="button" class={speaker ? '' : 'on'} aria-pressed={!speaker} {...keepFocus} onClick={() => desk.speak(null)}><span class="av plain"><Icon name="write" /></span><span>Narrator</span></button>
        {story.cast.map(c => <button type="button" key={c.id} class={c === speaker ? 'on' : ''} aria-pressed={c === speaker} {...keepFocus} onClick={() => desk.speak(c.id)}><Face who={c} /><span>{c.name}</span></button>)}
        <button type="button" {...keepFocus} onClick={() => desk.set({ sheet: { kind: 'character' } })}><span class="av plain"><Icon name="plus" /></span><span>Add</span></button>
      </div>
      <div class="moods chips" role="group" aria-label="Mood">
        {speaker ? speaker.moods.map(m => <button type="button" key={m.id} class={m.id === mood ? 'on' : ''} aria-pressed={m.id === mood} {...keepFocus} onClick={() => desk.feel(m.id)}>{m.name}</button>)
          : <p>The narrator tells the story, with no name or face.</p>}
      </div>
    </div>
    <MessageField label={editing ? 'Done' : 'Send'} hint={speaker ? `What does ${speaker.name} say?` : 'What happens?'} />
  </div>;
}

const Banner = ({ text, label, onClose }: { text: string; label: string; onClose: () => void }) =>
  <div class="banner"><span>{text}</span><button type="button" aria-label={label} {...keepFocus} onClick={onClose}><Icon name="close" /></button></div>;

/** The field holds its own text (no `value`), so drawing the screen again can't disturb typing or close the keyboard. */
function MessageField({ label, hint }: { label: string; hint: string }) {
  const desk = useDesk(), field = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const el = field.current!;
    const grow = () => { el.style.height = 'auto'; el.style.height = `${el.scrollHeight + 4}px`; }; // 4 = its border
    const typed = () => { grow(); desk.typed(el.value); };
    desk.field = { get: () => el.value, set: text => { el.value = text; grow(); }, focus: () => el.focus({ preventScroll: true }) };
    el.value = desk.draft; grow(); el.addEventListener('input', typed);
    return () => { desk.field = null; el.removeEventListener('input', typed); };
  }, []);
  return <div class="comp">
    <textarea ref={field} rows={1} aria-label="Message" placeholder={hint} enterkeyhint="send" onBlur={desk.settle}
      onKeyDown={e => {
        // 229: this Enter only confirms Japanese or Chinese text, it doesn't send.
        if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.keyCode !== 229) { e.preventDefault(); desk.send(); }
      }} />
    <button type="button" aria-label={label} {...keepFocus} onClick={() => desk.send()}><Icon name={label === 'Done' ? 'check' : 'send'} /></button>
  </div>;
}
