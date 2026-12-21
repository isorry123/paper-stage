// One entry per screen worth photographing. `run` gets a Playwright page that has just opened the app.
export const scenes = [
  { name: 'start', run: async page => { await page.locator('.st').first().waitFor(); } },
];
