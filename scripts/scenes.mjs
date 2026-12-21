// One entry per screen worth photographing. `run` gets a Playwright page that has just opened the app.
const said = page => page.locator('.st .sr').textContent();
/** Taps through the story, picking the given options, until the text contains `words`. */
async function until(page, words, picks = []) {
  await page.getByRole('button', { name: 'Play' }).click();
  await page.waitForTimeout(700); // curtains
  for (let i = 0; i < 80; i++) {
    const choices = page.locator('.st .chs button');
    if (words ? (await said(page)).includes(words) : await page.locator('.card.end').count()) { await page.waitForTimeout(500); return; }
    if (await choices.count()) { await page.waitForTimeout(500); await choices.nth(picks.shift() ?? 0).click(); }
    else await page.locator('.st').click({ position: { x: 20, y: 200 } });
  }
  throw new Error(`never got to "${words}"`);
}
const tap = page => page.locator('.st').click({ position: { x: 20, y: 200 } });
const finishText = async page => { if (!await page.locator('.box.done').count()) await tap(page); };

export const scenes = [
  { name: 'title', run: async page => { await page.locator('.card.title').waitFor(); } },
  { name: 'narrator', run: async page => { await until(page, 'last night of the summer'); await finishText(page); } },
  { name: 'one-character', run: async page => { await until(page, 'Somebody took it'); await finishText(page); } },
  { name: 'two-characters', run: async page => { await until(page, 'right here'); await finishText(page); } },
  { name: 'three-characters', run: async page => { await until(page, 'Did you take', [1]); await finishText(page); } },
  { name: 'shout', run: async page => { await until(page, 'scared of the dark'); await finishText(page); } },
  { name: 'choice', run: async page => { await until(page, 'before sunrise'); await finishText(page); await tap(page); await page.locator('.chs button').first().waitFor(); await page.waitForTimeout(400); } },
  { name: 'ending', run: async page => { await until(page, '', [0, 1]); await page.waitForTimeout(400); } },
];
