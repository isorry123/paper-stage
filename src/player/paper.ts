/** Small helpers that make things look cut out of paper. No images, so exported stories stay small. */

/** Repeatable "random" numbers from -1 to 1, so a sheet keeps its shape when it's redrawn. */
const wobble = (seed: number) => { const x = Math.sin(seed * 127.1) * 43758.5453; return (x - Math.floor(x)) * 2 - 1; };

/** A clip-path for a sheet cut by hand: snipped corners and edges that aren't quite straight. Sizes in cqmin. */
export function handCut(seed: number, round: number, rough = .35): string {
  let n = seed * 50;
  const off = () => (Math.abs(wobble(++n)) * rough).toFixed(2);
  const r = Math.max(round, rough), k = r * .3; // k: where the middle snip of a corner sits
  const near = (v: number) => `${v.toFixed(2)}cqmin`, far = (v: number) => `calc(100% - ${v.toFixed(2)}cqmin)`;
  const along = [30, 65];
  return `polygon(${[
    `${near(0)} ${near(r)}`, `${near(k)} ${near(k)}`, `${near(r)} ${near(0)}`,
    ...along.map(p => `${p}% ${off()}cqmin`),
    `${far(r)} ${near(0)}`, `${far(k)} ${near(k)}`, `${far(0)} ${near(r)}`,
    ...along.map(p => `calc(100% - ${off()}cqmin) ${p}%`),
    `${far(0)} ${far(r)}`, `${far(k)} ${far(k)}`, `${far(r)} ${far(0)}`,
    ...along.map(p => `${100 - p}% calc(100% - ${off()}cqmin)`),
    `${near(r)} ${far(0)}`, `${near(k)} ${far(k)}`, `${near(0)} ${far(r)}`,
    ...along.map(p => `${off()}cqmin ${100 - p}%`),
  ].join(',')})`;
}

/** Two stacked sheets, a rim and a face, to sit behind an element's words. */
export function sheets(seed: number, face: string, rim: string, width: number, round: number): HTMLElement[] {
  return [[rim, 0, round], [face, width, Math.max(0, round - width * .6)]].map(([color, inset, r], i) => {
    const el = document.createElement('i');
    el.style.background = color as string; el.style.inset = `${inset}cqmin`;
    el.style.clipPath = handCut(seed + i, r as number);
    return el;
  });
}

const INK = '#241f36';
const light = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
  return .2126 * r + .7152 * g + .0722 * b;
};
/** White or ink, whichever is easier to read on a color. */
export function readableOn(hex: string): string {
  const l = light(hex);
  return 1.05 / (l + .05) >= (l + .05) / (light(INK) + .05) ? '#ffffff' : INK;
}

/** Words as separate cut-out letters, each a little crooked. Screen readers get the plain title. */
export function cutLetters(text: string): HTMLElement {
  const colors = ['#ffd66b', '#ff6a5f', '#7fd6c2', '#fffaf0', '#ff9ec0'];
  const h = document.createElement('h1'); h.setAttribute('aria-label', text);
  let n = 0;
  for (const word of text.split(/\s+/)) {
    const w = document.createElement('span'); w.className = 'wd'; w.ariaHidden = 'true';
    for (const letter of word) {
      const s = document.createElement('span'); s.textContent = letter;
      s.style.color = colors[n % colors.length]; s.style.rotate = `${(wobble(++n) * 6).toFixed(1)}deg`;
      w.append(s);
    }
    h.append(w, ' ');
  }
  return h;
}

const FOLDS = ['#8f1f2b', '#b52b35', '#d83a3c', '#f4483d'];
function curtain(mirrored: boolean): string {
  const folds = FOLDS.map((color, i) => { const x = 400 - i * 92; return `<path d="M0 0H${x}Q${x + 30} 420 ${x - 28} 800Q${x - 70} 850 ${x - 110} 800Q${x - 160} 850 0 820Z" fill="${color}"/>`; }).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 440 850" preserveAspectRatio="none"><g${mirrored ? ' transform="matrix(-1 0 0 1 440 0)"' : ''}>${folds}</g></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}
/** The theater curtains around the title and The End. */
export function curtains(): HTMLElement[] {
  return ['l', 'r'].map(side => { const el = document.createElement('div'); el.className = `cur ${side}`; el.style.backgroundImage = curtain(side === 'r'); return el; });
}
