import { describe, it } from 'node:test';
import { RuleTester } from 'eslint';
import { noTypeEscapes } from '../eslint.config.js';

RuleTester.describe = describe;
RuleTester.it = it;

const REFUSED = [
  '/** @type {any} */',
  '/** @type { any } */',
  '/** @type {(any)} */',
  '/** @type {any[]} */',
  '/** @type {string | any} */',
  '/** @type {(x: any) => void} */',
  '/** @type {{ size: { width: any } }} */',
  '/** @type {Map<string, *>} */',
  '/** @type {Array<Function>} */',
  '/** @type {"a}" | any} */',
  '/** @type any */',
  '/** @param {function} run */',
  '/** @template [T=any] */',
  '/** @template {string[]} [T = Map<string, any>] any kind */',
  '/** @param [size = 1] {any} */',
  '/** @extends Array<any> */',
  '/** @augments Array<any> */',
  '/** @implements Box<any> */',
  '/** @param {...any} rest */',
  '/** @param {*} value what to show */',
  '/** @param value {any} */',
  '/** @param {string} name @returns {Function} */',
  '/** @typedef {{ run: Function }} Job */',
  '/**\n * @param {{\n *   name: string,\n *   size: any,\n * }} card\n */',
  '/**\n * @type {Map<\n *   string,\n *   *\n * >}\n */',
  '// @ts-ignore',
  '// @ts-expect-error: the types are wrong',
  '//@ts-ignore',
  '/** @ts-expect-error */',
  '/* the types are wrong\n * @ts-ignore */',
  '// @ts-nocheck',
  '// @TS-NoCheck',
];
const ALLOWED = [
  '// note: any width works, {any} too',
  '/* the type {any} outside JSDoc is only text */',
  '/** note: any width works */',
  '/**\n * What it accepts:\n * * any width\n * * a Function or a list item\n */',
  '/** @param {string} name any name, or * for all of them; see {any} */',
  '/** @param {number} n any number */',
  '/** @type {"any" | \'*\'} */',
  '/** @type {Company | many | anyone} */',
  '/** @type {FunctionList} */',
  '/**\n * @type {{\n *   name: string,\n *   size: number,\n * }}\n */',
  "/** @import { Layer } from './portrait-reveal.js' */",
  '// never use @ts-ignore here, nor @ts-nocheck',
  '/* TypeScript only reads the last line:\n * @ts-ignore\n */',
  '/* @ts-nocheck only works after two slashes */',
  '/** @see {@link https://example.com/any} */',
  '/** @template [T=string] any kind of text */',
  '/** @extends {Array<number>} any list of numbers */',
  'const any = 2 * 3;',
];

new RuleTester().run('no-type-escapes', noTypeEscapes, {
  valid: ALLOWED,
  invalid: REFUSED.map((code) => ({ code, errors: 1 })),
});
