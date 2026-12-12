import { defineConfig } from 'vitest/config';

// Shown in the corner of the game so you can tell which build a phone is running.
// Vercel sets VERCEL_GIT_COMMIT_SHA; locally it falls back to "dev".
const buildId = (process.env.VERCEL_GIT_COMMIT_SHA ?? 'dev').slice(0, 7);

export default defineConfig({
  define: {
    __BUILD_ID__: JSON.stringify(buildId),
  },
  build: {
    // Phaser alone is ~1.2 MB minified; that's expected for a game bundle.
    chunkSizeWarningLimit: 1600,
  },
  test: {
    include: ['src/**/*.test.ts'],
  },
});
