import css from './stage.css?inline';
import { Art } from '../starter/art.js';

/** Proves the art, the stage CSS and the build all work. Prompt 1 replaces it with the real player. */
export function mountPlaceholder(host: HTMLElement): void {
  if (!document.getElementById('stage-css')) {
    const s = document.createElement('style'); s.id = 'stage-css'; s.textContent = css; document.head.append(s);
  }
  const stage = document.createElement('div'); stage.className = 'st'; stage.style.cssText = 'width:100%;height:100%';
  const bg = document.createElement('div'); bg.className = 'bg'; bg.style.backgroundImage = `url("${Art.src('place:shrine')}")`;
  const cast = document.createElement('div'); cast.className = 'cast';
  for (const [who, left] of [['hana', 27], ['mochi', 73]] as const) {
    const img = new Image(); img.src = Art.src(`cast:${who}:happy`); img.style.cssText = `left:${left}%;height:78%`; cast.append(img);
  }
  stage.append(bg, cast); host.replaceChildren(stage);
}
