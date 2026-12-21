import type { Look } from './types';

/** Text box themes are plain data. Prompt 5 adds the other nine. */
export const storybook: Look = {
  cutout: true,
  box: { color: '#fffaf0', round: 4 },
  border: { color: '#2b2440', width: .8 },
  words: { font: "'Zen Kaku Gothic New'", size: 4.5, color: '#241f36', speed: 42 },
  tag: { color: 'character', text: 'auto' },
  choices: { color: '#ffd66b', text: '#241f36' },
  talk: 'soft',
};
