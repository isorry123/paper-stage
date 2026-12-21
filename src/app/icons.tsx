/** 2px rounded line icons, all on a 24 by 24 grid. */
const PATHS = {
  back: 'M15 5l-7 7 7 7', undo: 'M9 7L4 12l5 5M4 12h10a5 5 0 0 1 0 10h-2', redo: 'M15 7l5 5-5 5M20 12H10a5 5 0 0 0 0 10h2',
  share: 'M12 15V4M8 8l4-4 4 4M5 13v6h14v-6', play: 'M8 5l11 7-11 7z', close: 'M6 6l12 12M18 6L6 18',
  write: 'M4 5h16v11H10l-5 4v-4H4z', cast: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-5 4-7 8-7s8 2 8 7',
  places: 'M3 5h18v14H3zM3 16l5-5 4 4 3-3 6 5M16 9h.01',
  sound: 'M9 18V6l10-2v12M9 18a3 2.4 0 1 1-6 0 3 2.4 0 0 1 6 0zM19 16a3 2.4 0 1 1-6 0 3 2.4 0 0 1 6 0z',
  textbox: 'M4 14h16v6H4zM7 17h7M12 4l3 3-6 5H6V9z', paths: 'M6 4v16M6 9c0 5 12 1 12 7v4M15 17l3 3 3-3M3 17l3 3 3-3',
  choice: 'M12 21v-8M12 13C12 8 5 10 5 4M12 13c0-5 7-3 7-9', plus: 'M12 5v14M5 12h14', send: 'M12 19V5M6 11l6-6 6 6', check: 'M5 12.5l5 5L19 7',
  edit: 'M4 20l1-5L16 4l4 4L9 19zM13.5 6.5l4 4', mood: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM8.5 14.5c1.500 2.500 5.500 2.500 7 0M9 9.500h.01M15 9.500h.01',
  effect: 'M12 3v4M12 17v4M3 12h4M17 12h4M5.600 5.600l2.900 2.900M15.500 15.500l2.900 2.900M18.400 5.600l-2.900 2.900M8.500 15.500l-2.900 2.900',
  open: 'M3 19V6h6l2 3h10v10zM12 17v-5M9.500 14l2.500-2.500 2.500 2.500', copy: 'M9 9h11v11H9zM15 9V4H4v11h5', more: 'M5 12h.01M12 12h.01M19 12h.01',
  up: 'M12 19V6M7 11l5-5 5 5', down: 'M12 5v13M7 13l5 5 5-5', after: 'M4 5h16M4 9h10M12 13v8M8 17h8', trash: 'M4 7h16M9 7V4h6v3M6.500 7l1 13h9l1-13M10.500 11v5M13.500 11v5',
  swap: 'M4 8h14l-3-3M20 16H6l3 3', flag: 'M6 21V4M6 5h12l-3 4 3 4H6', enter: 'M4 12h11M11 8l4 4-4 4M19 4v16', leave: 'M20 12H9M13 8l-4 4 4 4M5 4v16',
} as const;
export type IconName = keyof typeof PATHS;
export const Icon = ({ name }: { name: IconName }) =>
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d={PATHS[name]} /></svg>;
