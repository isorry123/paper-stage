# CLAUDE.md: Paper Stage

Working title. Read this file first in every chat, then the sections the prompt names.

## What this is
A visual novel maker for the iPad. The main user is a teen artist who draws in **Procreate**. They import their characters and backgrounds, write the story as if texting, let it branch, style the text box until it looks like their own art, then share it. There is no drawing inside the app. Full spec: `docs/DESIGN.md`. Look and layout: `docs/UI.md` (the papercraft theme is §1) and `docs/mockup/`. If the spec and a prompt disagree, ask me.

## Targets
- **A web app**: TypeScript, Vite, Preact. No Unity, no .NET, no server, no accounts, no AI features, no analytics.
- Built and run locally on my Windows PC in a browser. **The real target is Safari on an iPad**, landscape and portrait, touch first. Nothing may depend on hover, right-click or a keyboard shortcut.
- **Two sizes: tablet and phone.** The iPad is the main one and gets designed first. A phone gets its own simpler sizes (`docs/UI.md` §4) so nothing is cramped or cut off. Check both.
- **Art never leaves the iPad** unless the user presses Share or Back up. No uploads, and no request to any other host while the app is running. Fonts ship inside the app.
- Keep it small. Don't add systems the spec doesn't ask for.

## Architecture rules
1. **Three layers, one direction.** `src/story/` is plain TypeScript: story types, edits, path walking, undo, import/export formats, background removal. It never touches the DOM. `src/player/` draws a scene and plays a story; it uses `story/` and `starter/` and has no Preact. `src/app/` is the Preact editor and uses all of them. Nothing imports upward.
2. **One player.** The live preview, Play and exported stories all use `src/player/`. Never write a second version of the stage for the editor.
3. **A story is one JSON object** (`docs/DESIGN.md` §3) with a `version` number. Pictures and sounds are stored beside it and referred to by id. If you change the format, bump the version and add an upgrade step with a test, so old stories always open.
4. **Every change goes through an edit function** in `src/story/edits.ts` that takes a story and returns a new one. That is what makes undo, autosave and tests simple.
5. **Themes, starter characters, places, tunes and moods are data.** Adding a text box theme means adding one object to `src/story/themes.ts`, never new CSS or a new branch in code.
6. **Stage sizes use `cqmin`** so a scene looks the same in the small preview and full screen. See `src/player/stage.css`.
7. **Treat opened files as untrusted.** Story text always goes in with `textContent`, never `innerHTML`. Check ids, colors and numbers on open. Pictures and sounds must be `data:image/`, `data:audio/` or `data:font/`.
8. `src/starter/art.js` and `sound.js` are finished and working (12 places, 5 characters with 5 moods, 10 tunes, 16 effects). Use them through their `.d.ts`. Don't rewrite them.

## iPad rules that cause bugs if forgotten
- The local address `http://192.168…` is not a secure page, so Safari hides `crypto.randomUUID`, `navigator.share`, clipboard reading and service workers. Use our own `newId()`. Check that a feature exists before using it and have a fallback.
- Audio starts only from a tap. Call `Sound.on()` in the first tap handler.
- Text fields need 16px text or larger, or Safari zooms the page.
- The on-screen keyboard covers about half the screen. Size the app from `visualViewport`, and keep the message field focused after Send so the keyboard stays up. Never rebuild that field while someone is typing.
- Use Pointer Events. Touch targets are at least 44px.
- Test on the real iPad. Desktop WebKit is close but doesn't show keyboard, audio or memory problems.

## How we work
- **I paste prompts into Claude chat, one prompt per new chat.** You are not Claude Code: there are no subagents or slash commands. If you can edit the project folder, edit the files there. If you can't, give me each complete file with its path. If you can't run a command, give me the exact PowerShell line and wait for what it prints. Never say something passed unless you saw the output.
- **This repository is public, and every push to `main` publishes the app** to GitHub Pages through `.github/workflows/pages.yml` (types, tests, build, deploy `dist/`). Only push work that runs. Stories, drawings, backups, screenshots in `progress/` and personal details never go in the repository.
- One prompt is one feature. Don't refactor unrelated code; suggest it and wait.
- End each prompt with: what changed, what to try on the iPad and what I should see, and what's left.

## Commands
| Command | What it does |
|---|---|
| `npm run dev` | Runs the app at http://localhost:5173 |
| `npm run ipad` | Same, and prints a Network address to open on the iPad (same Wi-Fi) |
| `npm test -- <name>` | Runs only test files whose name matches, e.g. `npm test -- edits` |
| `npm run types` | Type check |
| `npm run shots -- <prompt number> [scene]` | Progress screenshots at iPad size, while the app is running |
| `npm run build` | Final build into `dist/` |

After changing anything in `src/player/`, run `npm run player` (or restart `dev`) so exported stories use the new version.

## Testing
- **Run tests selectively.** Run only the test files for what changed. After a failure, re-run only what failed. Run them all (`npm test`) only when a change reaches the story format, `edits.ts` or `walk.ts`, when you can't tell what it affects, or when I ask. Style-only changes need no tests, just screenshots.
- Test the logic in `src/story/`: every edit, path walking, undo, saving and reopening, format upgrades, background removal. Don't write tests for button layout.

## Progress screenshots
Every prompt adds its new screens to `scripts/scenes.mjs` and saves shots to `progress/prompt-<#>/`, at iPad landscape, iPad portrait and phone size. Look at them before you say you're done: check for overlapping text, cut-off buttons, characters floating above the bottom edge, and pale halos around cut-out drawings.

## Style
- Short files, clear names, comments only where the reason isn't obvious.
- App wording is plain and short, for a teenager, never babyish. Sentence case. Say "path", "choice", "mood", "place", "text box". Never say "node", "tree", "variable", "asset" or "export" on screen.
