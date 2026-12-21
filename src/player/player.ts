import { Sound } from '../starter/sound.js';
import type { Story } from '../story/types';
import { advance, begin, emptyScene, pick, type Moment } from '../story/walk';
import { curtains, cutLetters, sheets } from './paper';
import { make, Stage, type FileUrl } from './stage';

export interface PlayerOptions {
  file?: FileUrl;
  /** What the close button does. Without it, close goes back to the title. */
  onClose?: () => void;
  /** Skips the title and plays on from here. */
  from?: Moment;
}

const icon = (d: string) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const SPEAKER = 'M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z';
const ICONS = {
  back: icon('M15 5l-7 7 7 7'),
  loud: icon(`${SPEAKER}M15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11`),
  quiet: icon(`${SPEAKER}M16 9.5l5 5M21 9.5l-5 5`),
  close: icon('M6 6l12 12M18 6L6 18'),
};
/** Choices ignore taps this long after appearing, so tapping fast through the text can't pick one by accident. */
const CHOICE_GUARD = 350;

/** Plays a story from the title to The End, filling `host`. */
export class Player {
  private el = make('div', 'pl');
  private stage: Stage;
  private card: HTMLElement | null = null;
  private controls = make('div', 'ctl');
  private backButton: HTMLButtonElement;
  private muteButton: HTMLButtonElement;
  /** Every pause so far. The last one is on screen. */
  private past: Moment[] = [];
  private shown = 0;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private choiceSince = 0;

  constructor(host: HTMLElement, private story: Story, private options: PlayerOptions = {}) {
    this.stage = new Stage(this.el, story, options.file, i => this.choose(i));
    this.stage.el.addEventListener('click', () => this.tap());
    this.backButton = this.control('Back one line', ICONS.back, () => this.back());
    this.muteButton = this.control('Mute', ICONS.loud, () => { Sound.on(); Sound.muted = !Sound.muted; this.drawMute(); });
    this.control('Close', ICONS.close, () => { if (this.options.onClose) this.options.onClose(); else this.title(); });
    this.el.append(this.controls); host.append(this.el);
    this.drawMute();
    if (options.from) this.play(options.from); else this.title();
  }

  /** Stops the sound and takes the player off the page. */
  destroy(): void { clearTimeout(this.timer); this.quiet(); this.el.remove(); }

  private title(): void {
    clearTimeout(this.timer); this.quiet(); this.past = [];
    const first = this.story.paths[this.story.start]?.lines.find(l => l.type === 'place');
    this.stage.draw({ ...emptyScene, place: first?.type === 'place' ? first.pic : null });
    this.showCard('title', this.story.title || 'My story', 'Play', () => this.play());
  }

  private play(from: Moment = begin(this.story)): void {
    Sound.on(); Sound.volumes(this.story.volume); // has to happen inside the tap
    this.past = [];
    this.go(from);
  }

  /** Moves on to the next pause. */
  private go(from: Moment): void {
    const { moment, effects } = advance(this.story, from);
    this.past.push(moment); this.show(true);
    for (const ref of effects) void Sound.play(ref, this.file);
  }

  private show(typing: boolean): void {
    const { scene } = this.past.at(-1)!;
    clearTimeout(this.timer);
    this.stage.draw(scene);
    void Sound.music(scene.music, this.file);
    this.backButton.disabled = this.past.length < 2;
    if (scene.ended) { this.showCard('end', 'The End', 'Play again', () => this.play()); return; }
    this.hideCard();
    if (scene.choice) this.choiceSince = performance.now();
    this.shown = typing && !scene.choice ? 0 : this.stage.letters.length;
    this.stage.reveal(this.shown);
    if (this.shown < this.stage.letters.length) this.type();
    if (this.el.contains(document.activeElement)) this.el.querySelector<HTMLElement>(scene.choice ? '.chs button' : '.nx')?.focus({ preventScroll: true });
  }

  private type(): void {
    const { look, cast } = this.story, letter = this.stage.letters[this.shown];
    this.stage.reveal(++this.shown);
    if (this.shown % 2 && /[\p{L}\p{N}]/u.test(letter)) {
      const who = this.past.at(-1)!.scene.say?.who;
      if (who) Sound.blip(look.talk, cast.find(c => c.id === who)?.voice);
    }
    if (this.shown >= this.stage.letters.length) return;
    const pause = /[.!?…]/.test(letter) ? 7 : letter === ',' ? 4 : 1; // a breath, like someone talking
    this.timer = setTimeout(() => this.type(), 1000 / look.words.speed * pause);
  }

  private tap(): void {
    const now = this.past.at(-1);
    if (!now || this.card && !this.card.classList.contains('open') || now.scene.choice) return;
    Sound.on(); // iPads can stop the sound while the app is away; a tap brings it back
    if (this.shown < this.stage.letters.length) { clearTimeout(this.timer); this.shown = this.stage.letters.length; this.stage.reveal(this.shown); }
    else this.go(now);
  }

  private choose(option: number): void {
    const now = this.past.at(-1);
    if (!now?.scene.choice || performance.now() - this.choiceSince < CHOICE_GUARD) return;
    Sound.on(); this.go(pick(now, option));
  }

  private back(): void {
    if (this.past.length < 2) return;
    this.past.pop(); this.show(false);
  }

  private showCard(kind: 'title' | 'end', words: string, button: string, onTap: () => void): void {
    this.card?.remove();
    const card = this.card = make('div', `card ${kind}`), b = make('button') as HTMLButtonElement, label = make('span');
    b.type = 'button'; label.textContent = button; b.append(...sheets(20, '#f4483d', '#fff', .8, 2.6), label);
    b.addEventListener('click', e => { e.stopPropagation(); onTap(); });
    const front = make('div', 'front'); front.append(cutLetters(words), b);
    card.append(...curtains(), front); this.stage.el.append(card);
    this.el.classList.toggle('titled', kind === 'title' && !this.options.onClose);
  }

  /** Opens the curtains. */
  private hideCard(): void {
    const card = this.card; if (!card || card.classList.contains('open')) return;
    card.classList.add('open'); this.el.classList.remove('titled');
    setTimeout(() => { card.remove(); if (this.card === card) this.card = null; }, 650);
  }

  private control(label: string, svg: string, onTap: () => void): HTMLButtonElement {
    const b = make('button') as HTMLButtonElement; b.type = 'button'; b.setAttribute('aria-label', label); b.innerHTML = svg;
    b.addEventListener('click', onTap); this.controls.append(b); return b;
  }
  private drawMute(): void {
    this.muteButton.innerHTML = Sound.muted ? ICONS.quiet : ICONS.loud;
    this.muteButton.setAttribute('aria-label', Sound.muted ? 'Sound on' : 'Mute');
  }
  private file = (id: string) => this.options.file?.(id);
  private quiet(): void { void Sound.music(null, this.file); }
}
