import type { ComponentChildren } from 'preact';
import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import { setAfter } from '../story/edits';
import { pathName, trail } from '../story/outline';
import { pieces } from '../story/text';
import type { Character, Effect, Line } from '../story/types';
import { ChoiceCard } from './ChoiceCard';
import { useDesk } from './desk';
import { Icon, type IconName } from './icons';
import { characterOf, noteText, picture } from './names';

/** A round face: the top of a character's picture on a pale tint of their color. */
export const Face = ({ who, mood }: { who: Character; mood?: string }) =>
  <span class="av" style={`--c:${who.color}`}><img src={picture((who.moods.find(m => m.id === mood) ?? who.moods[0])?.pic)} alt="" draggable={false} /></span>;

export const Words = ({ text }: { text: string }) => <>{pieces(text).map(p => p.bold ? <b>{p.text}</b> : p.text)}</>;

const EFFECTS: [Effect | undefined, string][] = [[undefined, 'None'], ['shout', 'Shout'], ['whisper', 'Whisper'], ['wobble', 'Wobble']];

export function Trail() {
  const desk = useDesk(), ids = trail(desk.story, desk.path);
  return <div class={ids.length > 1 ? 'trail' : 'trail top'}>{ids.map((id, i) => i === ids.length - 1
    ? <span aria-current="page">{pathName(desk.story, id)}</span>
    : <><button type="button" onClick={() => desk.openPath(id)}>{pathName(desk.story, id)}</button><i aria-hidden="true">›</i></>)}</div>;
}

/** The open path as a chat. */
export function Messages() {
  const desk = useDesk(), box = useRef<HTMLDivElement>(null), { story, lines } = desk;
  const spot = desk.selected ?? desk.addAfter;

  /** Scrolls only this list. scrollIntoView would push the whole page around under the keyboard. */
  const show = () => {
    const log = box.current!, el = spot && log.querySelector<HTMLElement>(`[data-line="${spot}"]`);
    if (!el) { log.scrollTop = log.scrollHeight; return; }
    const a = el.getBoundingClientRect(), b = log.getBoundingClientRect(), gap = 14;
    if (a.bottom > b.bottom - gap) log.scrollTop += Math.min(a.bottom - b.bottom + gap, a.top - b.top - gap);
    else if (a.top < b.top + gap) log.scrollTop += a.top - b.top - gap;
  };
  const latest = useRef({ show, spot }); latest.current = { show, spot };
  useLayoutEffect(show, [desk.reveal, desk.selected, desk.editing?.line]);
  // When the keyboard opens or closes, keep the same spot in sight.
  useLayoutEffect(() => {
    let height = box.current!.clientHeight, atEnd = true;
    const log = box.current!, near = () => { if (log.clientHeight === height) atEnd = log.scrollHeight - log.scrollTop - height < 40; };
    const watch = new ResizeObserver(() => { if (log.clientHeight === height) return; height = log.clientHeight; if (atEnd || latest.current.spot) latest.current.show(); });
    watch.observe(log); log.addEventListener('scroll', near, { passive: true });
    return () => { watch.disconnect(); log.removeEventListener('scroll', near); };
  }, []);

  return <div class="log" ref={box} onClick={e => { if (e.target === e.currentTarget) desk.select(null); }}>
    {!lines.length && <p class="hint">{desk.path === story.start ? 'Pick who’s talking, type what they say, and send it.' : `What happens if they pick “${pathName(story, desk.path)}”?`}</p>}
    {lines.map((line, i) => <div key={line.id} data-line={line.id} class="line">
      {line.type === 'choice' ? <ChoiceCard line={line} /> : <Bubble line={line} />}
      {desk.selected === line.id && !desk.editing && <Tools line={line} first={!i} last={i === lines.length - 1} />}
      {desk.addAfter === line.id && <div class="here">New messages go here</div>}
    </div>)}
    {desk.path !== story.start && <NextUp />}
  </div>;
}

function Bubble({ line }: { line: Exclude<Line, { type: 'choice' }> }) {
  const desk = useDesk(), { story } = desk, on = desk.selected === line.id;
  const press = { type: 'button' as const, 'aria-pressed': on, onClick: () => desk.select(on && !desk.editing ? null : line.id) };
  const picked = on ? ' sel' : '';
  if (line.type !== 'say') return <button {...press} class={`ev${picked}`}>
    {line.type === 'place' && <img src={picture(line.pic)} alt="" />}
    {line.type === 'music' || line.type === 'effect' ? <Icon name="sound" /> : line.type === 'end' ? <Icon name="flag" /> : line.type === 'enter' ? <Icon name="enter" /> : line.type === 'leave' ? <Icon name="leave" /> : null}
    {noteText(story, line)}</button>;
  const who = characterOf(story, line.who), effect = line.effect && ` · ${line.effect}`;
  if (!who) return <button {...press} class={`nar${picked}`}><Words text={line.text} />{effect && <small>{effect}</small>}</button>;
  const mood = who.moods.find(m => m.id === line.mood);
  return <button {...press} class={`m${who === story.cast[0] ? ' r' : ''}${picked}`}>
    <Face who={who} mood={line.mood} />
    <span><small>{who.name}{mood && ` · ${mood.name.toLowerCase()}`}{effect}</small><span class={`say ${line.effect ?? ''}`}><Words text={line.text || '…'} /></span></span>
  </button>;
}

/** The small toolbar under the selected line. */
function Tools({ line, first, last }: { line: Line; first: boolean; last: boolean }) {
  const desk = useDesk(), [open, setOpen] = useState<'mood' | 'effect' | null>(null);
  const who = 'who' in line ? characterOf(desk.story, line.who) : undefined;
  const Tool = ({ icon, children, ...rest }: { icon: IconName; children: ComponentChildren; onClick: () => void; disabled?: boolean; 'aria-expanded'?: boolean }) =>
    <button type="button" {...rest}><Icon name={icon} />{children}</button>;
  const toggle = (what: 'mood' | 'effect') => ({ 'aria-expanded': open === what, onClick: () => setOpen(open === what ? null : what) });
  return <div class="tools" role="toolbar" aria-label="Change this line">
    <div class="toolrow">
      {line.type === 'say' && Tool({ icon: 'edit', children: 'Edit', onClick: () => desk.startEditing(line) })}
      {(line.type === 'place' || line.type === 'effect' || line.type === 'music') &&
        Tool({ icon: 'swap', children: 'Change', onClick: () => desk.set({ sheet: { kind: line.type === 'place' ? 'place' : 'sound', line } }) })}
      {who && line.type !== 'leave' && Tool({ icon: 'mood', children: 'Mood', ...toggle('mood') })}
      {line.type === 'say' && Tool({ icon: 'effect', children: 'Effect', ...toggle('effect') })}
      {Tool({ icon: 'up', children: 'Move up', disabled: first, onClick: () => desk.move(line.id, -1) })}
      {Tool({ icon: 'down', children: 'Move down', disabled: last, onClick: () => desk.move(line.id, 1) })}
      {Tool({ icon: 'after', children: 'Add after', onClick: () => desk.startAddingAfter(line.id) })}
      {Tool({ icon: 'trash', children: 'Delete', onClick: () => desk.deleteLine(line.id) })}
    </div>
    {open === 'mood' && who && <div class="chips">{who.moods.map(m =>
      <button type="button" class={'mood' in line && line.mood === m.id ? 'on' : ''} aria-pressed={'mood' in line && line.mood === m.id} onClick={() => desk.editLine(line.id, { mood: m.id })}>{m.name}</button>)}</div>}
    {open === 'effect' && line.type === 'say' && <div class="chips">{EFFECTS.map(([effect, name]) =>
      <button type="button" class={line.effect === effect ? 'on' : ''} aria-pressed={line.effect === effect} onClick={() => desk.editLine(line.id, { effect })}>{name}</button>)}</div>}
  </div>;
}

/** What happens when this path runs out of lines. */
function NextUp() {
  const desk = useDesk(), { story, path } = desk, after = story.paths[path]?.after ?? 'back';
  const pick = (to: 'back' | 'end') => desk.change(s => setAfter(s, path, to));
  const chip = (on: boolean, words: string, onClick: () => void) => <button type="button" class={on ? 'on' : ''} aria-pressed={on} onClick={onClick}>{words}</button>;
  return <div class="next"><b>Then</b><div class="chips">
    {chip(after === 'back', 'Back to the story', () => pick('back'))}
    {chip(after === 'end', 'The end', () => pick('end'))}
    {chip(typeof after === 'object', typeof after === 'object' ? `Go to “${pathName(story, after.goTo)}”` : 'Go to another path', () => desk.set({ sheet: { kind: 'goto' } }))}
  </div></div>;
}
