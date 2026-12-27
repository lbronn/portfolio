import js from '@eslint/js';
import { defineConfig, globalIgnores } from 'eslint/config';
import globals from 'globals';

/** TypeScript only obeys these at the start of a comment's last line. */
const SKIPS_A_LINE = /^[\s/*]*@ts-(?:ignore|expect-error)/;
/** And this one only at the start of a // comment, in any letter case. */
const SKIPS_THE_FILE = /^\/*\s*@ts-nocheck/i;
/** Up to the bracket that opens a type: after a tag, after the name of a parameter, or the default of a template. */
const TYPE_STARTS = [
  /@(?:type|typedef|param|arg|argument|prop|property|returns?|this|enum|extends|augments|implements|satisfies|throws|exception|template)\s*\{(?!@)/g,
  /@(?:param|arg|argument|prop|property)\s+(?:\[[^\n{}]*\]|[^\s{}]+)\s*\{(?!@)/g,
  /@template\s[^\n]*?\[(?=\s*[\w$]+\s*=)/g,
];
/** TypeScript also reads these without braces, where the end of the type can't be told from the text after it. */
const TYPE_WITHOUT_BRACES = /^\s*@(?:type|this|enum|extends|augments|implements)\b(?!\s*\{)/m;
const ACCEPTS_ANYTHING = /(?<![\w$])(?:any|[Ff]unction)(?![\w$])|\*/;
/** After an arrow or one of these words, the type continues on the next line. */
const COMPLETE_TYPE = /[\w$\])}>'](?<!=>|(?<![\w$])(?:asserts|extends|infer|is|keyof|readonly|typeof|unique))/;
/** The same word before a colon is only a name, unless it can be a branch of a condition. */
const PROPERTY_NAME = new RegExp(
  String.raw`(?<=(?:[{([,;]|${COMPLETE_TYPE.source}\s*\n)\s*(?:readonly\s+)?)(?:any|[Ff]unction)(?=\s*\??\s*:)`,
  'g',
);
const TEXT_IN_TYPE = /'(?:\\[^]|[^'\\])*'|"(?:\\[^]|[^"\\])*"|`(?:\\[^]|[^`\\])*`/g;

/** The type between the bracket that opens at `start` and its partner. It can hold brackets and texts of its own. */
function typeAt(source, start) {
  let depth = 0;
  for (const { 0: token, index } of source.slice(start).matchAll(new RegExp(`${TEXT_IN_TYPE.source}|[{}[\\]]`, 'g'))) {
    if ('{['.includes(token)) depth += 1;
    if (']}'.includes(token)) depth -= 1;
    if (depth === 0) return source.slice(start + 1, start + index).replace(TEXT_IN_TYPE, "''");
  }
  return '';
}

function typeEscapeIn({ type, value }) {
  const skipsTheCheck = SKIPS_A_LINE.test(value.split('\n').at(-1)) || (type === 'Line' && SKIPS_THE_FILE.test(value));
  if (skipsTheCheck) return 'This comment switches the type check off: fix the type instead.';
  if (type !== 'Block' || !value.startsWith('*')) return undefined;
  const source = value.replace(/^[ \t]*\*/gm, '');
  if (TYPE_WITHOUT_BRACES.test(source)) return 'Put the type between braces.';
  const isLoose = TYPE_STARTS.flatMap((pattern) => [...source.matchAll(pattern)])
    .some(({ 0: start, index }) => ACCEPTS_ANYTHING.test(typeAt(source, index + start.length - 1).replace(PROPERTY_NAME, '')));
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
