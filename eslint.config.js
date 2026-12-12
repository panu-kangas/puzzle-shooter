import js from '@eslint/js';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  { ignores: ['dist', 'node_modules', 'playwright-report', 'test-results'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
  },
  {
    // The simulation must stay engine-free so it can be tested headless and stay deterministic.
    files: ['src/sim/**/*.ts'],
    rules: {
      'no-restricted-imports': ['error', { patterns: ['phaser', '../render/*', '../input/*', '../ui/*'] }],
      'no-restricted-globals': ['error', 'window', 'document', 'performance'],
      'no-restricted-properties': ['error', { object: 'Math', property: 'random', message: 'Use a seeded RNG in the sim.' }],
    },
  },
);
