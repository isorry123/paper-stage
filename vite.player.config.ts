import { defineConfig } from 'vite';

// Bundles the player into ONE plain script, src/generated/player.js.
// "Share story" pastes that script into the exported .html file.
export default defineConfig({
  publicDir: false,
  build: {
    target: 'safari16.4', outDir: 'src/generated', emptyOutDir: false, copyPublicDir: false,
    lib: { entry: 'src/player/standalone.ts', formats: ['iife'], name: 'PaperStage', fileName: () => 'player.js' },
  },
});
