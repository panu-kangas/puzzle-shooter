/** Short commit SHA of the build, or "dev" locally. Injected by vite.config.ts. */
declare const __BUILD_ID__: string;

interface Window {
  /** Read by the Playwright smoke test to know the game booted. */
  __PUZZLE_SHOOTER__?: { ready: boolean };
}
