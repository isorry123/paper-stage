# Paper Stage: design spec

*Draw it in Procreate. Write it like a group chat. Play it like a game.*

Prompts refer to these section numbers.

## 1. Pitch and pillars
A visual novel maker for one teen artist's iPad. The scene builds itself while they text.

1. **It looks like their art.** Characters, places and even the text box border can be their own drawings.
2. **Writing feels like texting.** Pick who's talking, type, send. The branching never looks like a flowchart unless they open Paths.
3. **Something good in five minutes.** Starter characters, places, themes, music and sounds mean a story works before anything is imported.
4. **Nothing gets lost.** It saves by itself, undo always works, and a backup is one tap.

**Not in this version:** drawing tools, AI, accounts, online gallery or links, scores, variables or conditions, inventory, animation timeline, voice recording, several people editing.

**Why not a rival?** Similar makers exist and could copy features quickly. The reason to use this one is pillar 1, so when time is short, spend it on importing and the text box, not on extra story features.

## 2. Screens
1. **Stories** (home): cards with a cover, title and "Backed up 3 days ago" or "Not backed up". New story, Open a file. On first run there is one sample story.
2. **Editor**: the stage plus a panel with six tabs: Write, Cast, Places, Sound, Text box, Paths. Always-visible top bar: back, title (tap to rename), Saved, undo, redo, Share, Play.
3. **Play**: full screen, with a title card first.
4. **Clean up drawing**: the import screen (§6).

## 3. Story format (version 1)
```ts
type Id = string;                        // newId(), 10 letters and digits
type PicRef = string;                    // "cast:mochi:happy" | "place:forest" | "color:#aabbcc" | "file:<Id>"
type SoundRef = string;                  // "tune:sunny" | "fx:pop" | "file:<Id>"

interface Story {
  version: 1; id: Id; title: string; changedAt: number; backedUpAt?: number;
  shape: '4:3' | '16:9';                 // screen shape, default 4:3 (fills an iPad)
  cast: Character[]; places: Place[]; sounds: OwnSound[]; fonts: OwnFont[];
  look: Look;                            // §7
  volume: { music: number; fx: number }; // 0 to 1
  start: Id; paths: Record<Id, Path>;
}
interface Character { id: Id; name: string; color: string; size: number /* % of stage height, default 78 */;
  flip: boolean; voice: number /* 0 to 100 */; moods: { id: Id; name: string; pic: PicRef }[] }
interface Place { id: Id; name: string; pic: PicRef }
interface OwnSound { id: Id; name: string; ref: SoundRef; kind: 'music' | 'effect' }
interface OwnFont { id: Id; name: string }  // the file is stored under the same id
interface Path { id: Id; lines: Line[]; after: 'back' | 'end' | { goTo: Id } }

type Line = { id: Id } & (
  | { type: 'say'; who: Id | null /* null = narrator */; mood?: Id; text: string; effect?: 'shout' | 'whisper' | 'wobble' }
  | { type: 'enter'; who: Id; mood?: Id } | { type: 'leave'; who: Id }
  | { type: 'place'; pic: PicRef } | { type: 'music'; sound: SoundRef | null } | { type: 'effect'; sound: SoundRef }
  | { type: 'choice'; options: { id: Id; text: string; path: Id }[] }   // 2 to 4 options
  | { type: 'end' })
```
Files are stored separately as `{ storyId, id, mime, data: Blob }`. In `text`, `*word*` is bold.

## 4. How a story plays
- Start at `start`, line 0. `place`, `music`, `effect`, `enter` and `leave` happen at once and play moves on. `say` and `choice` wait for a tap.
- **A speaker walks on by themselves.** If a `say` line's character isn't on stage, they enter. A new mood swaps the picture. Up to 4 on stage; a fifth pushes off whoever spoke (or entered) longest ago.
- **Positions are automatic**, in the order they entered: 1 = 50%; 2 = 27, 73%; 3 = 20, 50, 80%; 4 = 14, 38, 62, 86%. Feet sit on the bottom edge of the stage. Whoever isn't speaking is slightly darker.
- **A choice** keeps the last text box on screen and shows its buttons. Picking one starts that path at line 0.
- **When a path runs out of lines:** `back` (the default) continues on the line after the choice that led into it, so paths join up again with no extra work. `end` shows The End. `goTo` starts another path. The `start` path ending means The End.
- **A path reached only by `goTo`** has no choice to go back to, so its `back` means The End, and its preview starts on an empty stage. If a choice does lead into the path, `back` goes to after that choice, however play got there.
- An `end` line shows The End anywhere.
- A `goTo` loop with nothing to tap in it must not freeze the app: after 200 lines without a pause, show The End.
- Missing things never crash: an unknown character speaks as the narrator, an unknown picture shows nothing.
- Controls: tap to finish the text, tap again for the next line. Buttons: back one line, mute, close. Play restores saved scene states to go back.

**Walking for the preview.** The stage shows the scene at the selected line, or at the end of the open path. `sceneAt(story, pathId, lineId)` finds the chain of choices from `start` to that path and replays only those lines. When earlier paths split and rejoin, it ignores what happened inside them.

## 5. Writing like texting (Write tab)
- **Message list.** Speech is chat bubbles with a small face, name and mood. The first cast member is on the right, everyone else on the left. The narrator is centered italic. Places, music, sounds, enter and leave are small centered notes.
- **Composer**, bottom to top: message field and Send; mood chips for the chosen speaker; speaker faces (Narrator, cast, Add); action chips: Choice, Place, Sound, "<Name> comes in" or "<Name> leaves", The end. Send keeps the speaker, mood and keyboard.
- **Tap a bubble** to select it. The stage jumps there and a small toolbar offers: Edit, Mood, Effect, Move up, Move down, Add after, Delete. "Add after" puts new messages there and shows "Adding after…" with a close button.
- **Choice** inserts a yellow card with two empty options. Each option has its text and an Open path button. Add a third or fourth, or delete one. Deleting an option with a written path says how many lines go with it, and undo brings it back.
- **Opening a path** swaps the list for that path and shows a trail, "Start › Ask the ghost". At the bottom of every path except Start, a row says what happens next: Back to the story / The end / Go to another path.
- **Paths tab** is a simple indented list of every path with its line count, marking empty ones. Tap to open. No graph drawing.
- **Paste a script**: turns text into lines, on the open path. Format:
```
[place: Shrine path]
The last night of the festival.
Hana (sad): Somebody took it.
? 
- Follow the paw prints
    Mochi: This way!
- Ask the ghost
    Boo (happy): Hee hee.
Hana: Now what?
```
  `Name: text` is speech, `(mood)` is optional, plain text is the narrator, `?` starts a choice, `-` is an option, and indented lines are that option's path. Unknown names become new characters with a starter picture. Show a preview and a list of anything it couldn't read before adding. It also opens .txt files.

## 6. Bringing in drawings
**From Procreate.** The help screen in the app says exactly this:
1. In Layers, untick *Background color*.
2. For one drawing: Actions (the wrench) > Share > PNG > Save to Files or Save Image.
3. For several moods at once: put each mood on its own layer, show them all, then choose *PNG Files*. Procreate saves every visible layer as its own picture.

**Import** takes one or many pictures, from Photos or Files, or dragged in from another app in Split View. Several pictures for one character become several moods; the next screen lets them name each one, with Normal, Happy, Sad, Angry and Surprised as chips plus their own.

**On import:** decode, turn upright, shrink to 1600px on the long side (2048 for places), keep PNG for characters and JPEG 0.88 for places. Work one picture at a time so a batch doesn't run the iPad out of memory.

**Keep moods lined up.** Pictures imported together that have the same pixel size share one crop box (the union of all their drawn areas), so the character doesn't jump or change size between moods. Anything else is cropped on its own.

**Is it already transparent?** If more than 20% of the pixels along the edge have alpha under 20, yes: skip removal and go straight to naming.

**Otherwise remove the background** (`src/story/cutout.ts`, plain functions on pixel arrays, no AI):
1. *Paper color*: sort edge pixels into coarse color bins, take the fullest bin, average it.
2. *Matches paper*: color distance (RGB distance ÷ √3) at or under `amount` (default 28, slider 4 to 120).
3. *Close gaps*: grow everything that doesn't match by `gap` pixels (default 2, slider 0 to 12), so small breaks in an outline are sealed.
4. *Flood* inward from the picture's edge through what's left. Then let the cleared area grow back by `gap` + 1 pixels, only through pixels that match the paper. White eyes and shirts stay, because the outline protects them.
5. *Fixes*, replayed in order after every slider change: tap to clear an enclosed area; a brush to put back; a brush to rub out. Each can be undone.
6. *Soft edges*: for kept pixels within 2 of the cleared area, find the strongest nearby ink color, set alpha to (distance from paper ÷ ink's distance from paper) and recolor to the ink. This removes the pale halo. Skip pixels the brush put back.

It must finish in under half a second for a 1600px picture on the iPad. If it doesn't, move it into a Web Worker.

**Replace** a mood's picture from the Cast tab and it changes everywhere, because lines refer to the mood, not the picture. The same goes for places in the story's own list.

**Places** fill the stage and crop evenly. Also offered: 12 starter places and any plain color.

## 7. Text box (`Look`)
One set of settings for the whole story, edited in the Text box tab with the live stage beside it. Tapping a theme fills in every setting; after that anything can be changed.

| Group | Settings |
|---|---|
| Box | color, second color (fades between them), see-through 0 to 100, round corners, pattern (none, dots, stripes, grid, paper lines, stars) and its color, shadow, position (bottom, middle, top), width, height |
| Border | none, line, dashed, dotted, double, sketchy, **own drawing**; thickness; color |
| Words | font, size, color, outline color, line-up (left, center), speed, own font file |
| Name tag | paper (the default: slides along the box and points at the speaker), tab, pill, plain, hidden; color: the character's own or one fixed color; text color |
| Choices | same as the box, or own color and text color |
| Characters | white paper edge and shadow on or off (`cutout`), for art that looks better without it |
| Talking sound | silent, soft, beep, typewriter, bubbles; pitch comes from each character's Voice |

- **Own border drawing** goes through §6 (a transparent or cut-out picture), then stretches over the box on top of its color. Text padding grows so words don't touch the drawing. The help text gives a good size: 2400 × 600, with the middle left empty.
- **Own box drawing** works the same but sits behind the words in place of the color.
- **Long text** shrinks in two steps (over 160 characters to 85%, over 260 to 70%), then the box grows up to 70% of the stage.
- **Themes to ship (10):** Storybook (the hand-cut paper look from Prompt 1, and the default), Midnight, Pixel, Comic, Notebook, Sakura, Haunted, Clear, Shrine (vermilion edge, warm white), Terminal (green on black).
- **Fonts to ship (10):** Zen Kaku Gothic New, Klee One, DotGothic16, Bangers, Yomogi, Patrick Hand, Fredoka, Creepster, Special Elite, Kiwi Maru. All are free to bundle (OFL or Apache). Install them from `@fontsource/*` and include only the `latin` and `latin-ext` files at the weights used, to stay small. Japanese text falls back to the iPad's own Japanese font.

## 8. Sound
Built-in music and effects come from `src/starter/sound.js`. Own files: mp3, m4a or wav, up to 15 MB each. In the Sound tab a tap on the speaker icon plays a sample; "Add" puts it in the story at the current spot. "Stop the music" is an option. Music keeps going until another `music` line. Two volume sliders.

## 9. Saving, backing up and sharing
- **Autosave** to IndexedDB (`idb`) half a second after each change, and at once when the app is hidden. Ask for `navigator.storage.persist()` where it exists. If a save fails, say so clearly and offer a backup.
- **Safari can clear a website's saved data when it isn't used for a while.** Adding the app to the Home Screen makes that less likely, but a backup is the only sure protection. Show how long ago each story was backed up, and after 7 days with changes show a gentle reminder on the card.
- **Where the app lives:** GitHub Pages, opened in Safari and added to the Home Screen. Pages serves only the app's own files. All sites on one github.io account share browser storage, so name the database `paper-stage`.
- **Back up** makes `<title>.paperstage`, a zip (`fflate`) with `story.json` and every original picture, sound and font. Opening it on any device brings everything back, ready to edit. If the id already exists, ask: keep both, or replace.
- **Share story** makes `<title>.html`, one file with the player, the story and only the files it uses. It plays with a double-click on any computer, offline.
- **On an iPad or iPhone, a tapped .html file only shows a preview, and scripts don't run there.** So "Open a file" in this app also accepts these .html files. The Share screen says so: "Friends on a computer: just open it. Friends on an iPad: open it from Paper Stage."
- Both buttons use the iPad share sheet (`navigator.share` with a file) when it exists, otherwise a normal download.
- **In the exported file** the story sits in `<script type="application/json" id="story">` with every `<` written as `\u003c`, and files are data URLs. Limit: warn above 50 MB.
- Links that friends can tap would need online hosting of the stories. That's a later decision, not in this version.

## 10. Undo
Keep the last 100 stories as plain objects (unchanged parts are shared, so this is cheap). Typing in one field counts as one step until it loses focus. Undo covers everything in the story. Files are kept until the story is closed, so undoing a deleted drawing works.

## 11. Done means
A teenager who has never seen it can, on the iPad and without help: import a character with three moods from Procreate, write ten lines, add a choice with two paths that rejoin, put their own border on the text box, add music, play it, and send it to someone. Under 20 minutes.
