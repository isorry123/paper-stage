import type { Story } from '../story/types';

export type SaveState = 'saved' | 'saving' | 'failed';
const WAIT = 500, RETRY = 10_000;

/** Saves half a second after the last change, one save at a time, always the newest story. */
export class Autosave {
  state: SaveState = 'saved';
  private next: Story | undefined;
  private running: Promise<boolean> | undefined;
  private timer: ReturnType<typeof setTimeout> | undefined;

  constructor(private write: (story: Story) => Promise<void>, private changed: () => void = () => {}) {}

  queue(story: Story): void {
    this.next = story; this.wait(WAIT);
    if (this.state === 'saved') this.show('saving');
  }
  /** Saves right now. False if it didn't work; it keeps trying by itself. */
  flush(): Promise<boolean> {
    clearTimeout(this.timer);
    return this.running ??= this.run().finally(() => { this.running = undefined; });
  }
  stop(): void { clearTimeout(this.timer); }

  private async run(): Promise<boolean> {
    while (this.next) {
      const story = this.next; this.next = undefined;
      try { await this.write(story); }
      catch { this.next ??= story; this.show('failed'); this.wait(RETRY); return false; }
    }
    this.show('saved'); return true;
  }
  private wait(time: number): void { clearTimeout(this.timer); this.timer = setTimeout(() => void this.flush(), time); }
  private show(state: SaveState): void { if (state !== this.state) { this.state = state; this.changed(); } }
}
