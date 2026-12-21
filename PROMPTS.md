# Paper Stage: build prompts

Nine prompts plus a short check at the start. Paste them into **Claude chat** one at a time, in order, **each in a new chat**. Each one assumes the ones before it are finished and tried on the iPad.

## Setup (once)
1. Unzip the pack.
2. In PowerShell, from the unzipped folder:
```
powershell -ExecutionPolicy Bypass -File .\setup-paper-stage.ps1 -ProjectDir "C:\Projects\paper-stage"
```
It installs Node.js and Git if they're missing, copies the pack, installs the packages, runs the starter tests, and makes a first local commit. It never deletes anything and is safe to run again.

**Keep the project outside OneDrive.** Your other projects are on the OneDrive desktop, but this one has a `node_modules` folder with thousands of small files that OneDrive will try to sync and sometimes lock.

3. Give Claude chat access to the project folder, or attach the files each prompt names.

You don't need Unity, Blender or .NET for this one.

## Seeing it on the iPad
Run `npm run ipad`. It prints a **Network** address like `http://192.168.1.20:5173`. Open that in Safari on the iPad, on the same Wi-Fi. If Windows asks about the firewall, allow private networks. If nothing loads, check that the PC's Wi-Fi is set to a private network.

That address is for trying things out while the PC is on. Every push to `main` also publishes the app to GitHub Pages, which gives it a secure address. That, plus the service worker from Prompt 9, is what lets it work offline and sit on the Home Screen, with no App Store. The app is public there, but stories and drawings are saved only on the iPad and never go to GitHub.

Stories made at the test address stay at the test address, so write real stories at the GitHub Pages address. The Home Screen app also keeps its own storage, separate from Safari: **add it to the Home Screen before writing anything real, or back up in Safari and open the backup there.**

## Habits
- Try each prompt on the iPad before the next one.
- Commit locally when it's good: `git add -A; git commit -m "P3 stories and backup"`. If a prompt goes badly, go back to the last commit and run it again in a new chat rather than arguing it into shape.
- **[Opus]** and **[Sonnet]** say which model to pick for that chat.
- Let a teen tester try it after Prompts 4 and 5. Those decide whether this app is worth using.

---

### Prompt 0: Check the skeleton [Sonnet]
```
Read CLAUDE.md. The skeleton is already set up and should work. Don't build features.

1. Run or have me run: npm run types, npm test, npm run dev. I should see two characters in front of a shrine gate.
2. With the app running: npx playwright install webkit, then npm run shots -- 0. Look at the pictures.
3. Walk me through npm run ipad and opening it on the iPad.
Fix only what stops these from working. Finish with a list of what passed.
```

### Prompt 1: Story engine and player [Opus]
```
Read CLAUDE.md, docs/DESIGN.md §3 and §4, src/player/stage.css and the .d.ts files in src/starter/. Look at docs/mockup/play.png.

Build:
- src/story/types.ts from §3, newId(), and a sample story in src/story/sample.ts: "The Lantern Thief" with Hana, Mochi and Boo, 3 places, music, a choice with two paths that rejoin, and a second choice where one path ends early. About 25 lines, warm and a bit funny.
- src/story/walk.ts: a pure step function (scene + line -> new scene), what comes next at the end of a path, and sceneAt(). All the rules in §4, including 5th character, loops and missing things.
- src/player/: Stage (draws a scene, only changing what changed) and Player (title card, letter-by-letter text, *bold*, shout/whisper/wobble, choices, back one line, mute, close, The End with Play again). Sounds through src/starter/sound.js. One built-in text box style for now, read from a Look object so Prompt 5 can extend it.
- Replace the placeholder in main.tsx and standalone.ts so the app opens straight into the sample story.
Tests for walk.ts: automatic entering, moods, positions for 1 to 5 characters, rejoining, end, goTo, loop limit, missing character. Run only those. Add scenes (title, one character, two characters, choice, ending) and take shots for prompt 1.
```

### Prompt 2: Writing like texting [Opus]
```
Read CLAUDE.md, docs/DESIGN.md §2, §5 (not "Paste a script") and §10, all of docs/UI.md. Look at docs/mockup/write.png and write-portrait.png, and copy sizes and colors from write.html.

Build:
- src/story/edits.ts: every change to a story as a pure function (add, edit, move, delete a line; choices and options; path endings; add a starter character). src/story/history.ts for undo and redo.
- The editor: top bar, stage preview using the real player Stage, the six tabs (Write and Paths work; Cast and Places show starter items that can be added; Sound and Text box say "Coming soon").
- The Write tab as described: message list, bubble toolbar, composer, choice cards, trail, what happens next, Add after. The stage always shows the selected line.
- Play opens the player from the start; holding Play starts from the selected line.
- Keyboard handling per CLAUDE.md. Sending ten messages in a row must never close the keyboard or lose the field's focus.
Tests for edits and history. Run only those. Shots for prompt 2, including an open path and a selected bubble. Then tell me exactly what to check on the iPad with the keyboard open, in both directions.
```

### Prompt 3: Stories, autosave and backup [Sonnet]
```
Read CLAUDE.md, docs/DESIGN.md §2 (Stories), §3 and §9 (not Share story), docs/UI.md §2 to §5.

Build:
- src/app/store.ts: IndexedDB with idb, stories and files kept separately, autosave, save when hidden, clear message if saving fails.
- The Stories screen: cards with covers, new, rename, copy, delete (with a confirmation), backup status and the 7-day reminder. The sample story appears on first run only.
- Back up to a .paperstage zip with fflate, and Open a file to bring it back, including the keep both / replace question. Check every opened file per CLAUDE.md rule 7 and show a friendly message if it's damaged. Nothing gets saved from a file that fails the check.
- Share sheet when available, normal download otherwise.
Tests: save and reopen gives the same story, backup and restore gives the same story and files, a damaged zip and a hostile story.json are refused. Run only those. Shots for prompt 3.
```

### Prompt 4: Bringing in drawings [Opus]
```
Read CLAUDE.md, docs/DESIGN.md §6 and §3 (cast and places), docs/UI.md §5 and §7.

This is the most important feature. The main user is a teen who draws in Procreate.
Build:
- src/story/cutout.ts exactly as §6 describes, as pure functions, with tests on small hand-made pixel pictures: plain background removed, white inside an outline kept, a 2-pixel gap sealed, tap clears an enclosed area, put back and rub out, soft edge has no paper color left, already-transparent detected, shared crop box for same-size pictures.
- Import for one or many pictures from the file picker and by dropping them in. Transparent pictures skip straight to naming moods.
- The Clean up drawing screen: checkerboard behind the picture, Amount and Close gaps sliders, three tools (tap to clear, put back, rub out), pinch to zoom, undo, and hold to compare with the original.
- Cast tab: character page with name, color, size, flip, voice, moods (add, rename, replace, delete). Places tab: own places, 12 starters, plain color.
- The "How to save from Procreate" help sheet with the steps from §6.
Run only the cutout and edits tests. Shots for prompt 4 on both a white and a dark place so halos show. If I attach real drawings, test with those and show me before and after.
```

### Prompt 5: The text box studio [Opus]
```
Read CLAUDE.md, docs/DESIGN.md §7, docs/UI.md §5. Look at docs/mockup/textbox.png and textbox.html.

Build:
- The full Look type and src/story/themes.ts with the 10 themes as plain data.
- The player drawing every setting in the §7 table, including own border drawing, own box drawing, patterns, sketchy edge, name tags, choice buttons and the long-text rules.
- The 10 fonts from @fontsource, latin and latin-ext only, bundled with the app. Own font files too.
- The Text box tab with live theme tiles drawn by the real player code, and every control changing the stage while it's dragged. Speed and talking sound have a "Hear it" button.
- Own drawings reuse the import from Prompt 4.
Tests: every theme is complete and valid, words stay readable (contrast at least 4.5 to 1 between text and box color), old stories without the new settings still open. Run only those. Shots for prompt 5: all 10 themes on two places, plus an own border.
```

### Prompt 6: Sound [Sonnet]
```
Read CLAUDE.md, docs/DESIGN.md §8, and src/starter/sound.d.ts.

Build the Sound tab: 10 tunes, 16 effects, own files (mp3, m4a, wav), samples, add at the current spot, stop the music, two volume sliders. Own sounds can be renamed and deleted. Music in the player changes smoothly, stops when the player closes, and pauses when the app is hidden. The editor stays silent except for samples. Check the 15 MB limit and give a friendly message for files Safari can't play.
Test only what you add to edits. Shots for prompt 6. Tell me what to listen for on the iPad, including with silent mode on.
```

### Prompt 7: Share a story, and paste a script [Opus]
```
Read CLAUDE.md, docs/DESIGN.md §9 and the "Paste a script" part of §5.

Build:
- Share story: one .html file made from src/generated/player.js, the story and only the files it uses, per §9. Fonts used by the story are included as data. standalone.ts reads the story and plays it full screen.
- Open a file also accepts these .html files.
- The Share screen with two clear choices, "Share to play" and "Back up to edit", the size, and the note about computers and iPads from §9.
- Paste a script: src/story/script.ts parses the format in §5, plus the preview and the list of lines it couldn't read. Also opens .txt files.
Tests: script parser (nesting, moods, unknown names, broken input), only used files are included, text containing </script> is safe, share then open gives the same story. Run only those. Open an exported file in a browser with the network off to prove it stands alone. Shots for prompt 7.
```

### Prompt 8: iPad pass [Opus]
```
Read CLAUDE.md, docs/UI.md, docs/DESIGN.md §11, and my notes below.

Go through §11 step by step as a first-time teen user. Then check: a story with 300 lines and 40 imported drawings stays smooth (measure it; if the message list is slow, draw only what's near the screen), memory when importing 20 pictures, both directions, Split View, dark mode, Reduce Motion, VoiceOver labels on icon buttons, and an iPad keyboard (Enter sends, Cmd+Z undoes).
Make a table of problems, worst first. Fix the small ones. For anything that changes the design, give me one recommendation and wait.
Run the full test suite once at the end. Shots for prompt 8 of every screen.

My notes and the tester's notes: <paste>
```

### Prompt 9: Put it online and on the Home Screen [Sonnet]
```
Read CLAUDE.md and docs/DESIGN.md §9.

1. Make it installable: manifest, icons (paper theater, plum and red), apple-touch-icon, and a small hand-written service worker that keeps the whole app for offline use and updates cleanly with an "Update ready" button. It must never interrupt someone writing.
2. npm run build, then check dist/ with npm run preview.
3. The app is already on GitHub Pages: one public repository, paper-stage, published by .github/workflows/pages.yml on every push to main. List every file in the repository and confirm there are no stories, drawings, names or progress screenshots in it.
4. Check that the app, its service worker and its fonts all load from the /paper-stage/ folder of the address, not the top level.
5. Walk me through: back up stories at the old address, open the new one on the iPad, Add to Home Screen, open the backups, turn off Wi-Fi and check it still works.
6. Add a short docs/PUBLISH.md with the exact steps for putting out an update.
Shots for prompt 9.
```

---

## Reusable prompts

### Bug
```
Read CLAUDE.md.
Bug: <what happened>
Expected: <what should happen>
Steps: <1, 2, 3>
Where: <iPad Safari / Home Screen app / PC browser>, <landscape / portrait>, keyboard <open / closed>
Find the cause first and tell me in one sentence, then fix only that. Add a test if it's in src/story. Run only the related tests.
```

### New theme
```
Read CLAUDE.md, docs/DESIGN.md §7 and src/story/themes.ts. Add a theme called <name>: <describe it, or attach a picture>. Data only, no new code. Run the themes test and show me a shot on a light and a dark place.
```

### Feedback from the tester
```
Read CLAUDE.md and docs/DESIGN.md §1. Notes from the actual user:
- <note>
Sort them into quick fixes (do them now), and ideas that need a design change (one recommendation each, then wait). Say no to anything on the "Not in this version" list unless I insist.
```
