// @ts-check
import js from '@eslint/js';
import tseslint from 'typescript-eslint';

/** Rules that keep the simulation pure and deterministic (brief §3.1, §9.5). */
const purity = {
  'no-restricted-properties': [
    'error',
    { object: 'Math', property: 'random', message: 'Use a named RNG stream from the world state.' },
    { object: 'Date', property: 'now', message: 'No wall-clock time in simulation code.' },
    { object: 'performance', property: 'now', message: 'No wall-clock time in simulation code.' },
  ],
  'no-restricted-globals': [
    'error',
    { name: 'Date', message: 'No wall-clock time in simulation code.' },
    { name: 'process', message: 'No environment access in pure packages.' },
    { name: 'console', message: 'No I/O in pure packages; emit events instead.' },
    { name: 'setTimeout', message: 'No timers in pure packages.' },
    { name: 'fetch', message: 'No network in pure packages.' },
  ],
  'no-restricted-imports': [
    'error',
    { patterns: [{ group: ['node:*', 'fs', 'fs/*', 'path', 'os', 'crypto', 'child_process', 'worker_threads', 'http', 'https'], message: 'No I/O or host APIs in pure packages; file I/O lives in /cli.' }] },
  ],
};

export default tseslint.config(
  { ignores: ['**/node_modules/**', '**/dist/**', 'out/**', 'design/**'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    rules: {
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
    },
  },
  {
    files: ['packages/engine/src/**/*.ts', 'packages/constants/src/**/*.ts', 'packages/media/src/**/*.ts'],
    rules: purity,
  },
  {
    // The civil calendar does fixed date arithmetic on UTC dates (1952 on); it never reads the clock (Date.now stays banned).
    files: ['packages/media/src/civil.ts'],
    rules: { 'no-restricted-globals': ['error', ...purity['no-restricted-globals'].slice(1).filter((r) => typeof r === 'object' && r.name !== 'Date')] },
  },
  {
    // The browser regression script runs under Node with the preinstalled Playwright (CommonJS).
    files: ['packages/web/test-browser/**/*.cjs', 'packages/web/scripts/**/*.cjs'],
    languageOptions: { sourceType: 'commonjs', globals: { require: 'readonly', __dirname: 'readonly', console: 'readonly', process: 'readonly', Storage: 'readonly', localStorage: 'readonly', window: 'readonly', document: 'readonly', setTimeout: 'readonly', getComputedStyle: 'readonly', Image: 'readonly' } },
    rules: { '@typescript-eslint/no-require-imports': 'off' },
  },
);
