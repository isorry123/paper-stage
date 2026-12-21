# Paper Stage: UI guide

The mockups in `docs/mockup/` are the target: `write.png`, `write-portrait.png`, `write-phone.png` and `textbox.png`. In the `.html` files the last `<style>` block is the papercraft layer. The text box drawn on the stage in them, and all of `play.png`, are from before the papercraft theme: for Play, the working player is the reference. The `.html` files beside them are the same screens as real HTML and CSS, so copy measurements and colors from there. They are pictures only: nothing in them works, and some controls are simplified. Where they differ from `docs/DESIGN.md`, the spec wins.

## 1. Theme and principles
**The app is a paper theater.** Everything looks cut from colored paper and stacked by hand, in the spirit of papercraft adventure games. It's our own look: never copy another game's art, logos, characters, fonts or sounds.

- **Layers.** Wavy sheets of plum card behind everything, a cream sheet for the panel, bright pieces on top.
- **A white paper edge** (3px, or 5px on the stage and panel) around anything that sits on the plum, and around characters.
- **Hard shadows straight down**, 2 to 7px, no blur. Pressing a button moves it down onto its shadow.
- **Cut by hand.** Corners are slightly uneven and big pieces tilt by up to 1 degree. In the player use `handCut()` and `sheets()` from `src/player/paper.ts`. In the editor use uneven `border-radius` as in the mockups, which is cheaper for long lists. Text fields and message text never tilt.
- **Paper moves like paper.** Characters slide in edge-on and turn over like a card to change mood. Curtains open on the title and close on The End.
- **No grain or photo textures.** They're slow on an iPad and fight with the art.
- For a teenager: bold and playful, never cute for its own sake.

Principles:
1. **The stage is the star.** It's visible on every tab, so every change shows right away.
2. **The paper frames the art and never covers it.** Bright pieces are for things to tap. Dark plum around the stage, a cream panel, one red.
3. **Made for a teen artist.** Clean and confident like a drawing app. No mascots, confetti, stars or "Great job!".
4. **Three taps at most** to anything used while writing.
5. **Undo instead of "Are you sure?"** Ask only before deleting a whole story or a character that's used in lines.

## 2. Colors
| Token | Light | Dark | Use |
|---|---|---|---|
| `--stage` | `#2b2440` | `#14101f` | Around the stage, top bar |
| `--stage2`, `--stage3` | `#372e52`, `#453a66` | `#1d1730`, `#272040` | The other plum layers |
| `--rim` | `#ffffff` | `#ffffff` | Paper edge |
| `--panel` | `#fffaf0` | `#211c30` | Panel |
| `--ink` | `#241f36` | `#f1eef8` | Text |
| `--mute` | `#655f78` | `#a9a3bf` | Secondary text |
| `--line` | `#e6dcc8` | `#3a3450` | Dividers |
| `--soft` | `#f3ead9` | `#2d2740` | Bubbles, chips |
| `--accent` | `#f4483d` | `#ff6a5f` | Play, Send, selected |
| `--accent-deep`, `--fork-deep` | `#b52b35`, `#d9a52e` | same | Shadows under red and yellow pieces; red text on cream |
| `--fork` | `#ffd66b` | `#ffd66b` with dark text | Choices only |

Follow the iPad's light or dark setting. The stage itself never changes with it.

## 3. Type
**Lilita One** (bundled) for titles, tabs, name tags, and main buttons. **Zen Kaku Gothic New** (bundled) for everything people read or type: 500 for text, 700 for labels. Body 16px, titles 19 to 23px, smallest 13px. Fields at least 16px.

## 4. Layout
- **Landscape:** top bar 60px. Stage left (about 57%), panel right (about 43%), a cream sheet with a white edge. Tabs stick up like index tabs.
- **Portrait:** top bar, stage (at most 44% of the height), panel below.
- **Keyboard open:** in portrait the stage shrinks to about 28% and the speaker and mood rows merge into one scrolling row. The last message and the field must both be visible.
- Respect the safe areas, including the bar at the bottom of the screen.
- **Phone size:** upright and narrower than 600px, which also covers a narrow Split View. Same order as portrait, with these changes:
  - Top bar 52px: back, title, undo, redo, Play. "Saved" and Share move into a menu on the title.
  - Stage the full width. In Play, words, name tags and choices are 1.35 times bigger (`--big` in `stage.css`).
  - Tabs, faces, moods and actions scroll sideways. Side margins 8 to 10px. Dialogs fill the screen.
  - While a line is selected, only its toolbar and the message field show, so the messages get the room.
  - Still 44px touch targets and 16px fields.
- A phone on its side uses the landscape layout; with the keyboard open, only the messages and the field show.

## 5. Parts
- **Button** 44px high, uneven corners near 12px, white edge, hard shadow. Red only for Play and Send, or the one main action on a dialog.
- **Bubble** 16px corners with one 4px corner on the speaker's side. Selected: 2.5px red outline.
- **Choice card** yellow, white rows, dark Open path buttons.
- **Faces** 44px circles on a pale tint of the character's color, showing the top part of the Normal mood.
- **Slider** 28px knob, 8px track, moves the stage live while dragging.
- **Color picker** 6 useful swatches (from the current theme and recent picks) plus the iPad's own color picker.
- **Toast** at the bottom of the stage, 4 seconds, with Undo where it makes sense.
- **Icons** 2px rounded line icons, inline SVG, always with a label except back, undo, redo and close (those get an `aria-label`).

## 6. Motion
Characters slide and turn in over 350ms, mood changes turn over like a card in 220ms, places cross-fade over 400ms, curtains take 600ms. Panel changes take 150ms at most. With Reduce Motion on, nothing moves.

## 7. Empty states
- Cast: "Add your first character" with Import a drawing and Use a starter.
- A new path: "What happens if they pick 'Ask the ghost'?"
- Own border: a small sample picture and the size to draw at.
