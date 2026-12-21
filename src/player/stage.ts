import css from './stage.css?inline';
import { Art } from '../starter/art.js';
import { pieces } from '../story/text';
import type { Character, Story } from '../story/types';
import { emptyScene, positions, type Scene } from '../story/walk';
import { readableOn, sheets } from './paper';

/** Finds the data: or blob: URL of one of the story's own files. */
export type FileUrl = (id: string) => string | undefined;

export const make = (tag: string, className = ''): HTMLElement => { const e = document.createElement(tag); e.className = className; return e; };

interface Actor { el: HTMLElement; src: string }
const BOX_LEFT = 6, BOX_WIDTH = 88; // percent of the stage, same as .st .box

/** Splits into what a reader sees as letters, so an emoji never appears half finished. */
const letters: (text: string) => string[] = typeof Intl !== 'undefined' && 'Segmenter' in Intl
  ? (s => (text: string) => Array.from(s.segment(text), x => x.segment))(new Intl.Segmenter())
  : text => Array.from(text);

/**
 * Draws one scene. The editor's preview, Play and exported stories all use this.
 * Drawing again changes only what's different, so pictures don't flicker and only new things move.
 */
export class Stage {
  readonly el = make('div', 'st');
  /** The letters of the current text, for showing it bit by bit. */
  letters: string[] = [];
  private backs = make('div', 'bgs');
  private cast = make('div', 'cast');
  private box = make('div', 'box');
  private choices = make('div', 'chs');
  private spoken = make('div', 'sr');
  private words = make('p');
  private actors = new Map<string, Actor>();
  private place = '';
  private boxKey = '';
  private choiceKey = '';
  private scene: Scene = emptyScene;

  constructor(host: HTMLElement, public story: Story, private file: FileUrl = () => undefined, private onPick: (option: number) => void = () => {}) {
    if (!document.getElementById('stage-css')) {
      const s = document.createElement('style'); s.id = 'stage-css'; s.textContent = css; document.head.append(s);
    }
    this.spoken.setAttribute('aria-live', 'polite');
    this.el.append(this.backs, this.cast, this.box, this.choices, this.spoken);
    host.append(this.el);
  }

  draw(scene: Scene): void {
    this.scene = scene;
    this.el.style.setProperty('--ratio', this.story.shape === '16:9' ? '1.7778' : '1.3333');
    this.drawPlace(); this.drawCast(); this.drawBox(); this.drawChoices();
  }

  /** Shows the first `count` letters. The rest keep their space, so words never jump to the next line. */
  reveal(count: number): void {
    this.words.replaceChildren();
    let left = count;
    for (const { text, bold } of pieces(this.scene.say?.text ?? '')) {
      const all = letters(text), shown = all.slice(0, Math.max(0, left)).join('');
      const el = document.createElement(bold ? 'b' : 'span'); el.textContent = shown;
      if (left < all.length) { const u = document.createElement('u'); u.textContent = text.slice(shown.length); el.append(u); }
      this.words.append(el); left -= all.length;
    }
    this.box.classList.toggle('done', count >= this.letters.length);
  }

  private url(pic: string | null): string {
    if (!pic) return '';
    return pic.startsWith('file:') ? this.file(pic.slice(5)) ?? '' : Art.src(pic);
  }

  private drawPlace(): void {
    const src = this.url(this.scene.place);
    if (src === this.place) return;
    this.place = src;
    const old = [...this.backs.children];
    const bg = make('div', old.length ? 'bg in' : 'bg');
    if (src) bg.style.backgroundImage = `url("${src}")`;
    this.backs.append(bg);
    setTimeout(() => old.forEach(o => o.remove()), 450); // after the cross-fade
  }

  private drawCast(): void {
    const { cast, say } = this.scene, spots = positions(cast.length);
    this.el.classList.toggle('cutout', this.story.look.cutout);
    for (const [who, actor] of this.actors) if (!cast.some(c => c.who === who)) {
      this.actors.delete(who); actor.el.classList.add('out');
      setTimeout(() => actor.el.remove(), 300);
    }
    cast.forEach((c, i) => {
      const character = this.story.cast.find(x => x.id === c.who); if (!character) return;
      const x = spots[i];
      let actor = this.actors.get(c.who);
      if (!actor) {
        actor = { el: make('div', 'actor'), src: '' };
        actor.el.style.setProperty('--from', x > 50 ? '26cqmin' : '-26cqmin');
        this.actors.set(c.who, actor); this.cast.append(actor.el);
      }
      actor.el.style.left = `${x}%`; actor.el.style.height = `${character.size}%`;
      actor.el.classList.toggle('flip', character.flip);
      actor.el.classList.toggle('dim', !!say?.who && say.who !== c.who);
      this.drawMood(actor, this.url(character.moods.find(m => m.id === c.mood)?.pic ?? null));
    });
  }

  /** Swaps a picture once it's ready to show, so there's never a blank moment between moods. */
  private drawMood(actor: Actor, src: string): void {
    if (actor.src === src) return;
    const first = !actor.el.firstChild; actor.src = src;
    if (!src) { actor.el.replaceChildren(); return; }
    const img = new Image(); img.alt = ''; img.draggable = false; img.src = src;
    const show = () => {
      if (actor.src !== src) return; // a newer mood was asked for meanwhile
      img.className = first ? 'in' : 'turn'; actor.el.replaceChildren(img);
    };
    if (img.decode) img.decode().then(show, () => {}); else show();
  }

  private drawBox(): void {
    const { say, cast } = this.scene, { look } = this.story;
    const who = say?.who ? this.story.cast.find(c => c.id === say.who) : undefined;
    const at = cast.findIndex(c => c.who === who?.id);
    const x = at < 0 ? 50 : (positions(cast.length)[at] - BOX_LEFT) / BOX_WIDTH * 100;
    const key = say ? JSON.stringify([say, who?.name, who?.color, x, look]) : '';
    if (key === this.boxKey) return;
    this.boxKey = key; this.box.replaceChildren(); this.box.hidden = !say;
    if (!say) { this.letters = []; this.spoken.textContent = ''; return; }

    this.letters = letters(pieces(say.text).map(p => p.text).join(''));
    this.spoken.textContent = (who ? `${who.name}: ` : '') + this.letters.join('');
    this.box.className = who ? 'box' : 'box tells';
    this.box.style.cssText = `--size:${look.words.size};color:${look.words.color};font-family:${look.words.font},system-ui,sans-serif`;
    this.words = make('p', say.effect ? `fx-${say.effect}` : ''); this.words.ariaHidden = 'true';
    const next = make('button', 'nx'); next.setAttribute('aria-label', 'Next'); (next as HTMLButtonElement).type = 'button';
    this.box.append(...sheets(1, look.box.color, look.border.color, look.border.width, look.box.round), this.words, next);
    if (who) this.box.append(this.nameTag(who, x));
    this.reveal(this.letters.length);
  }

  /** The tag slides along the box so its point is always under the speaker, without leaving the box. */
  private nameTag(who: Character, x: number): HTMLElement {
    const { tag } = this.story.look, color = tag.color === 'character' ? who.color : tag.color;
    const el = make('div', 'nm'), name = make('span'), tip = make('b');
    el.style.cssText = `left:${x}%;translate:-${x}% 0;color:${tag.text === 'auto' ? readableOn(color) : tag.text}`;
    tip.style.cssText = `left:clamp(4cqmin,${x}%,calc(100% - 4cqmin));background:${color}`;
    name.textContent = who.name;
    el.append(tip, ...sheets(5, color, '#fff', .6, 1.6), name);
    return el;
  }

  private drawChoices(): void {
    const { choice } = this.scene, { look } = this.story;
    const key = choice ? JSON.stringify([choice, look]) : '';
    if (key === this.choiceKey) return;
    this.choiceKey = key;
    this.choices.replaceChildren(...(choice?.options ?? []).map((o, i) => {
      const b = make('button') as HTMLButtonElement, words = make('span'); b.type = 'button';
      b.style.cssText = `color:${look.choices.text};font-family:${look.words.font},system-ui,sans-serif;--tilt:${i % 2 ? .9 : -.9}deg;animation-delay:${i * 70}ms`;
      words.textContent = o.text || '…';
      b.append(...sheets(9 + i * 3, look.choices.color, look.border.color, look.border.width, 2.4), words);
      b.addEventListener('click', e => { e.stopPropagation(); this.onPick(i); });
      return b;
    }));
  }
}
