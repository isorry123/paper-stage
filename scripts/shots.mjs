// Progress screenshots at iPad and phone size.  npm run shots -- 3   -> progress/prompt-3/*.png
// Start the app first (npm run dev). Scenes live in scripts/scenes.mjs; each prompt adds its own.
import * as pw from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { scenes } from './scenes.mjs';

const [n, only] = process.argv.slice(2);
if (!n) { console.log('Usage: npm run shots -- <prompt number> [scene name]'); process.exit(1); }
const url = process.env.APP_URL ?? 'http://localhost:5173/';
const dir = `progress/prompt-${n}`; mkdirSync(dir, { recursive: true });
const exe = process.env.BROWSER_EXE; // set only to use another browser; WebKit is closest to an iPad
const browser = await (exe ? pw.chromium : pw.webkit).launch(exe ? { executablePath: exe } : {});
let failed = 0;
for (const s of scenes.filter(s => !only || s.name === only)) for (const [shape, width, height] of [['landscape', 1180, 820], ['portrait', 820, 1180], ['phone', 390, 844]]) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2, hasTouch: true });
  const page = await ctx.newPage(); const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  try { await page.goto(url); await page.locator('.card1').first().waitFor(); if (!s.home) { await page.locator('.coverbutton').first().click(); await page.locator('.set').waitFor(); } await s.run(page); await page.waitForTimeout(400); await page.screenshot({ path: `${dir}/${s.name}-${shape}.png` }); }
  catch (e) { errors.push(String(e.message).split('\n')[0]); }
  if (errors.length) { failed++; console.log(`FAIL ${s.name} ${shape}: ${errors.slice(0, 3).join(' | ')}`); }
  await ctx.close();
}
await browser.close();
console.log(failed ? `${failed} failed` : `OK: ${dir}`); process.exit(failed ? 1 : 0);
