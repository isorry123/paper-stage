# Paper Stage: UI guide

The mockups in `docs/mockup/` are the target: `write.png`, `write-portrait.png`, `textbox.png`, `play.png`. The `.html` files beside them are the same screens as real HTML and CSS, so copy measurements and colors from there. They are pictures only: nothing in them works, and some controls are simplified. Where they differ from `docs/DESIGN.md`, the spec wins.

## 1. Principles
1. **The stage is the star.** It's visible on every tab, so every change shows right away.
2. **The app stays quiet so the art stands out.** Dark plum around the stage, a plain white panel, one red.
3. **Made for a teen artist.** Clean and confident like a drawing app. No mascots, confetti, stars or "Great job!".
4. **Three taps at most** to anything used while writing.
5. **Undo instead of "Are you sure?"** Ask only before deleting a whole story or a character that's used in lines.

## 2. Colors
| Token | Light | Dark | Use |
|---|---|---|---|
| `--stage` | `#2b2440` | `#14101f` | Around the stage, top bar |
| `--panel` | `#ffffff` | `#211c30` | Panel |
| `--ink` | `#241f36` | `#f1eef8` | Text |
| `--mute` | `#6d6880` | `#a9a3bf` | Secondary text |
| `--line` | `#e5e2ec` | `#3a3450` | Dividers |
| `--soft` | `#f3f1f7` | `#2d2740` | Bubbles, chips |
| `--accent` | `#f4483d` | `#ff6a5f` | Play, Send, selected |
| `--fork` | `#ffd66b` | `#ffd66b` with dark text | Choices only |

Follow the iPad's light or dark setting. The stage itself never changes with it.

## 3. Type
Zen Kaku Gothic New (bundled): 500 for text, 700 for labels, 900 for titles. Body 16px, titles 19px, smallest 13px. Fields at least 16px.

## 4. Layout
- **Landscape:** top bar 60px. Stage left (about 57%), panel right (about 43%) with a 20px rounded top-left corner.
- **Portrait:** top bar, stage (at most 44% of the height), panel below with rounded top corners.
- **Keyboard open:** in portrait the stage shrinks to about 28% and the speaker and mood rows merge into one scrolling row. The last message and the field must both be visible.
- Respect the safe areas, including the bar at the bottom of the screen.
- In Split View narrower than 600px, use the portrait layout.

## 5. Parts
- **Button** 44px high, 12px corners. Red only for Play and Send, or the one main action on a dialog.
- **Bubble** 16px corners with one 4px corner on the speaker's side. Selected: 2.5px red outline.
- **Choice card** yellow, white rows, dark Open path buttons.
- **Faces** 44px circles on a pale tint of the character's color, showing the top part of the Normal mood.
- **Slider** 28px knob, 8px track, moves the stage live while dragging.
- **Color picker** 6 useful swatches (from the current theme and recent picks) plus the iPad's own color picker.
- **Toast** at the bottom of the stage, 4 seconds, with Undo where it makes sense.
- **Icons** 2px rounded line icons, inline SVG, always with a label except back, undo, redo and close (those get an `aria-label`).

## 6. Motion
Characters slide in over 350ms, mood changes swap at once with a small hop, places cross-fade over 400ms. Panel changes take 150ms at most. With Reduce Motion on, nothing moves.

## 7. Empty states
- Cast: "Add your first character" with Import a drawing and Use a starter.
- A new path: "What happens if they pick 'Ask the ghost'?"
- Own border: a small sample picture and the size to draw at.
