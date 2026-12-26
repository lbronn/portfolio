import js from '@eslint/js';
import { defineConfig, globalIgnores } from 'eslint/config';
import globals from 'globals';

/** Comments that would switch the type check off, whole or in part. In JSDoc `*` and `Function` also accept anything. */
const TYPE_CHECK_ESCAPES = [
  '@ts-ignore', '@ts-expect-error', '@ts-nocheck',
  '{any', '<any', ': any', '| any', 'any}', 'any>', 'any[', 'any |',
  '{*', '<*', ': *', '| *', '{Function', ': Function',
];

export default defineConfig([
  globalIgnores(['node_modules/', 'playwright-report/', 'test-results/']),
  {
    files: ['**/*.{js,mjs}'],
    extends: [js.configs.recommended],
    linterOptions: { reportUnusedDisableDirectives: 'error' },
    rules: {
      eqeqeq: 'error',
      curly: ['error', 'multi-line'],
      'no-var': 'error',
      'prefer-const': 'error',
      'no-shadow': 'error',
      'consistent-return': 'error',
      'no-implicit-coercion': 'error',
      'no-empty': 'error',
      complexity: ['error', 10],
      'max-depth': ['error', 3],
      'max-lines': ['error', { max: 200, skipBlankLines: true, skipComments: true }],
      'max-lines-per-function': ['error', { max: 50, skipBlankLines: true, skipComments: true }],
    },
  },
  {
    files: ['src/**'],
    languageOptions: { globals: globals.browser },
    rules: { 'no-warning-comments': ['error', { terms: TYPE_CHECK_ESCAPES, location: 'anywhere' }] },
  },
  { files: ['tests/**', '.github/scripts/**', '*.config.js'], languageOptions: { globals: globals.node } },
  // page.evaluate callbacks run in the page
  { files: ['tests/browser/**'], languageOptions: { globals: globals.browser } },
]);
