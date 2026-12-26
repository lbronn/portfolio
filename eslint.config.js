import js from '@eslint/js';
import { defineConfig, globalIgnores } from 'eslint/config';
import globals from 'globals';

const TS_COMMENT = /@ts-(?:ignore|expect-error|nocheck)\b/;
/** A JSDoc tag up to the brace that opens its type. TypeScript also reads a type after the name of a parameter. */
const TYPED_TAG = /@\w+\s*\{|@(?:param|arg|argument|prop|property)\s+[^\s{}]+\s*\{/g;
/** TypeScript also reads these without braces, where the end of the type can't be told from the text after it. */
const TYPE_WITHOUT_BRACES = /^\s*@(?:type|this|enum)\b(?!\s*\{)/m;
const ACCEPTS_ANYTHING = /(?<![\w$])(?:any|Function)(?![\w$])|\*/;
const TEXT_IN_TYPE = /'[^']*'|"[^"]*"|`[^`]*`/g;

/** The type between the brace that opens at `start` and its partner. It can hold braces and texts of its own. */
function typeAt(source, start) {
  let depth = 0;
  for (const { 0: token, index } of source.slice(start).matchAll(new RegExp(`${TEXT_IN_TYPE.source}|[{}]`, 'g'))) {
    if (token === '{') depth += 1;
    if (token === '}') depth -= 1;
    if (depth === 0) return source.slice(start + 1, start + index).replace(TEXT_IN_TYPE, '');
  }
  return '';
}

function typeEscapeIn({ type, value }) {
  if (TS_COMMENT.test(value)) return 'This comment switches the type check off: fix the type instead.';
  if (type !== 'Block' || !value.startsWith('*')) return undefined;
  const source = value.replace(/^[ \t]*\*/gm, '');
  if (TYPE_WITHOUT_BRACES.test(source)) return 'Put the type between braces.';
  const isLoose = [...source.matchAll(TYPED_TAG)].some(({ 0: tag, index }) => ACCEPTS_ANYTHING.test(typeAt(source, index + tag.length - 1)));
  return isLoose ? 'This type accepts anything (any, * or Function): write the real one.' : undefined;
}

export const noTypeEscapes = {
  meta: { type: 'problem', schema: [] },
  create: ({ report, sourceCode }) => ({
    Program() {
      for (const comment of sourceCode.getAllComments()) {
        const message = typeEscapeIn(comment);
        if (message) report({ loc: comment.loc, message });
      }
    },
  }),
};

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
    plugins: { portfolio: { rules: { 'no-type-escapes': noTypeEscapes } } },
    rules: { 'portfolio/no-type-escapes': 'error' },
  },
  { files: ['tests/**', '.github/scripts/**', '*.config.js'], languageOptions: { globals: globals.node } },
  // page.evaluate callbacks run in the page
  { files: ['tests/browser/**'], languageOptions: { globals: globals.browser } },
]);
