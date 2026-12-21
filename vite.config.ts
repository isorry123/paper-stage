import { defineConfig } from 'vitest/config';

// base './' lets the built app run from any folder on any host.
export default defineConfig({
  base: './',
  build: { target: 'safari16.4' },
  test: { environment: 'jsdom', include: ['tests/**/*.test.ts'] },
});
