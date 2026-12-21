import { Art } from '../starter/art.js';
import { addCharacter, addPlace } from '../story/edits';
import { outline, pathName, pathSummary } from '../story/outline';
import { STARTERS, starterCharacter } from '../story/starters';
import type { PicRef } from '../story/types';
import { useDesk } from './desk';
import { Icon, type IconName } from './icons';
import { Face } from './Messages';
import { picture } from './names';

const starters = Object.keys(STARTERS).map(key => starterCharacter(key, key));
const starterPlaces = Object.entries(Art.places).map(([key, [name]]) => ({ name, pic: `place:${key}` }));

/** Starter characters that aren't in the story yet. */
export function StarterCast({ onAdd }: { onAdd?: () => void }) {
  const desk = useDesk(), used = new Set(desk.story.cast.flatMap(c => c.moods.map(m => m.pic)));
  const left = starters.filter(c => !used.has(c.moods[0].pic));
  if (!left.length) return <p class="hint">All the starter characters are in your story.</p>;
  return <div class="people">{left.map(c => <button type="button" key={c.id} onClick={() => {
    const added = starterCharacter(c.id);
    desk.change(s => addCharacter(s, added)); desk.speak(added.id); onAdd?.();
  }}><Face who={c} /><span>{c.name}</span><Icon name="plus" /></button>)}</div>;
}

export function CastPanel() {
  const { story } = useDesk();
  return <div class="pan">
    <h2>In this story</h2>
    {story.cast.length ? <div class="people">{story.cast.map(c => <div key={c.id}><Face who={c} /><span>{c.name}</span></div>)}</div> : <p class="hint">Add your first character</p>}
    <h2>Starter characters</h2>
    <StarterCast />
    <p class="hint">Importing your own drawings is coming soon.</p>
  </div>;
}

/** Your places first, then the starter ones. */
export function PlaceGrid({ onPick }: { onPick: (name: string, pic: PicRef) => void }) {
  const { story } = useDesk(), more = starterPlaces.filter(p => !story.places.some(q => q.pic === p.pic));
  const grid = (places: { name: string; pic: PicRef }[]) => <div class="places">{places.map(p =>
    <button type="button" key={p.pic} onClick={() => onPick(p.name, p.pic)}><img src={picture(p.pic)} alt="" draggable={false} />{p.name}</button>)}</div>;
  return <>{story.places.length > 0 && <><h2>In this story</h2>{grid(story.places)}</>}
    {more.length > 0 && <><h2>Starter places</h2>{grid(more)}</>}</>;
}

export function PlacesPanel() {
  const desk = useDesk();
  return <div class="pan">
    <p class="hint">Tap a place to change the scene {desk.selected ? 'after the line you picked' : desk.addAfter ? 'where you’re adding' : 'at the end of this path'}.</p>
    <PlaceGrid onPick={(name, pic) => {
      // One step, so one undo takes back both.
      desk.addWith(s => addPlace(s, name, pic), { type: 'place', pic }, desk.selected ?? desk.addAfter);
      desk.say(`${name} added`, true);
    }} />
  </div>;
}

export function PathsPanel() {
  const desk = useDesk(), { story } = desk;
  return <div class="pan"><h2>Every path</h2><div class="pathlist">{outline(story).map(({ id, depth }) => {
    const empty = !story.paths[id].lines.length;
    return <button type="button" key={id} class={`${id === desk.path ? 'on' : ''}${empty ? ' empty' : ''}`} style={`--depth:${Math.min(depth, 6)}`} onClick={() => desk.openPath(id)}>
      <Icon name={depth ? 'choice' : 'write'} /><span>{pathName(story, id)}<small>{id === story.start ? pathSummary(story, id).replace(/, then back here/, '') : pathSummary(story, id)}</small></span>
    </button>;
  })}</div></div>;
}

export const SoonPanel = ({ icon, title, words }: { icon: IconName; title: string; words: string }) =>
  <div class="pan soon"><Icon name={icon} /><h2>{title}</h2><p>Coming soon. {words}</p></div>;
