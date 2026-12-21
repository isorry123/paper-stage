import { addOption, editOption, MAX_OPTIONS, MIN_OPTIONS } from '../story/edits';
import { pathSummary } from '../story/outline';
import type { ChoiceLine } from '../story/types';
import { useDesk } from './desk';
import { Icon } from './icons';

export function ChoiceCard({ line }: { line: ChoiceLine }) {
  const desk = useDesk(), { story, path } = desk, on = desk.selected === line.id;
  return <div class={on ? 'fork sel' : 'fork'}>
    <button type="button" class="forkhead" aria-pressed={on} onClick={() => desk.select(on ? null : line.id)}><Icon name="choice" />Reader chooses</button>
    {line.options.map((o, i) => {
      const empty = !story.paths[o.path]?.lines.length;
      return <div class="option" key={o.id}>
        <label><input value={o.text} placeholder={`Option ${i + 1}`} aria-label={`Words for option ${i + 1}`} maxLength={120} enterkeyhint="done"
          onFocus={() => desk.select(line.id)} onBlur={desk.settle}
          onKeyDown={e => { if (e.key === 'Enter' && !e.isComposing) e.currentTarget.blur(); }}
          onInput={e => { const text = e.currentTarget.value; desk.change(s => editOption(s, path, line.id, o.id, text), `option:${o.id}`); }} />
          <small>{pathSummary(story, o.path)}</small></label>
        {line.options.length > MIN_OPTIONS && <button type="button" class="x" aria-label={`Delete option ${i + 1}`} onClick={() => desk.deleteOption(line.id, o.id, o.text.trim() || `Option ${i + 1}`)}><Icon name="close" /></button>}
        <button type="button" class="open" onClick={() => desk.openPath(o.path)}>{empty ? 'Write path' : 'Open path'}</button>
      </div>;
    })}
    {line.options.length < MAX_OPTIONS && <button type="button" class="more" onClick={() => { desk.change(s => addOption(s, path, line.id)); desk.select(line.id); desk.show(); }}><Icon name="plus" />Add an option</button>}
  </div>;
}
