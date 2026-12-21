// One entry per screen worth photographing. `run` gets a Playwright page that has just opened the app.
const said = page => page.locator('.playing .sr').textContent();
/** Opens the player from the editor. */
async function openPlayer(page) {
  await page.locator('header .go').click();
  await page.locator('.playing .card.title').waitFor();
}
/** Taps through the story, picking the given options, until the text contains `words`. */
async function until(page, words, picks = []) {
  await openPlayer(page);
  await page.locator('.playing .card button').click();
  await page.waitForTimeout(700); // curtains
  for (let i = 0; i < 80; i++) {
    const choices = page.locator('.playing .chs button');
    if (words ? (await said(page)).includes(words) : await page.locator('.card.end').count()) { await page.waitForTimeout(500); return; }
    if (await choices.count()) { await page.waitForTimeout(500); await choices.nth(picks.shift() ?? 0).click(); }
    else await page.locator('.playing .st').click({ position: { x: 20, y: 200 } });
  }
  throw new Error(`never got to "${words}"`);
}
const tap = page => page.locator('.playing .st').click({ position: { x: 20, y: 200 } });
const finishText = async page => { if (!await page.locator('.playing .box.done').count()) await tap(page); };

const message = page => page.getByLabel('Message');
const bubble = (page, words) => page.locator('.log button', { hasText: words }).first();
const tab = (page, name) => page.getByRole('tab', { name }).click();
/** Pretends the on-screen keyboard is open: it covers about half of an iPad on its side, less when upright. */
async function keyboard(page) {
  await message(page).focus();
  await page.evaluate(() => {
    const covered = innerWidth > innerHeight ? 400 : innerWidth < 600 ? 336 : 380;
    Object.defineProperty(visualViewport, 'height', { configurable: true, get: () => innerHeight - covered });
    visualViewport.dispatchEvent(new Event('resize'));
  });
}

export const scenes = [
  { name: 'write', run: async page => { await message(page).fill('We have to find it before sunrise'); } },
  { name: 'write-selected', run: async page => { await bubble(page, 'right here').click(); } },
  { name: 'write-mood', run: async page => { await bubble(page, 'right here').click(); await page.getByRole('button', { name: 'Mood', exact: true }).click(); } },
  { name: 'write-choice', run: async page => { await page.locator('.forkhead').first().click(); } },
  { name: 'write-edit', run: async page => { await bubble(page, 'right here').click(); await page.getByRole('button', { name: 'Edit', exact: true }).click(); await keyboard(page); } },
  { name: 'write-add-after', run: async page => { await bubble(page, 'right here').click(); await page.getByRole('button', { name: 'Add after' }).click(); await message(page).fill('Look!'); await message(page).press('Enter'); } },
  { name: 'write-path', run: async page => { await page.getByRole('button', { name: 'Open path' }).nth(1).click(); } },
  { name: 'write-new-path', run: async page => {
    await page.getByRole('button', { name: 'Choice', exact: true }).click(); await page.getByRole('button', { name: 'Add an option' }).last().click();
    await page.getByLabel('Words for option 1').last().fill('Stay for the fireworks'); await page.getByRole('button', { name: 'Write path' }).first().click();
  } },
  { name: 'write-new-choice', run: async page => { await page.getByRole('button', { name: 'Choice', exact: true }).click(); await page.getByRole('button', { name: 'Add an option' }).last().click(); } },
  { name: 'write-keyboard', run: async page => { await keyboard(page); await message(page).fill('Ten messages in a row'); } },
  { name: 'write-deleted', run: async page => { await page.locator('.forkhead').first().click(); await page.getByRole('button', { name: 'Delete', exact: true }).click(); } },
  { name: 'cast', run: page => tab(page, 'Cast') },
  { name: 'places', run: page => tab(page, 'Places') },
  { name: 'sound', run: page => tab(page, 'Sound') },
  { name: 'paths', run: page => tab(page, 'Paths') },
  { name: 'pick-place', run: page => page.getByRole('button', { name: 'Place', exact: true }).click() },
  { name: 'pick-sound', run: page => page.locator('.acts').getByRole('button', { name: 'Sound' }).click() },
  { name: 'write-dark', run: async page => { await page.emulateMedia({ colorScheme: 'dark' }); await bubble(page, 'right here').click(); } },
  { name: 'title', run: async page => { await openPlayer(page); } },
  { name: 'narrator', run: async page => { await until(page, 'last night of the summer'); await finishText(page); } },
  { name: 'one-character', run: async page => { await until(page, 'Somebody took it'); await finishText(page); } },
  { name: 'two-characters', run: async page => { await until(page, 'right here'); await finishText(page); } },
  { name: 'three-characters', run: async page => { await until(page, 'Did you take', [1]); await finishText(page); } },
  { name: 'shout', run: async page => { await until(page, 'scared of the dark'); await finishText(page); } },
  { name: 'choice', run: async page => { await until(page, 'before sunrise'); await finishText(page); await tap(page); await page.locator('.playing .chs button').first().waitFor(); await page.waitForTimeout(400); } },
  { name: 'ending', run: async page => { await until(page, '', [0, 1]); await page.waitForTimeout(400); } },
];
