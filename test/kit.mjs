// kit.mjs — what the tests share: garbage to throw at every function, and closeness
import assert from 'node:assert/strict';
import { RULES } from '../src/rules.mjs';
export const GARBAGE = [undefined, null, NaN, Infinity, -1, 0, 1.5, 3, 1e9, '', 'x', '12,3', true, [], [1], [NaN, 'a', null], [[1, 2], [3]], {}, { v: [1], x: 3 }, () => 1, Symbol('s'), 10n, new Float64Array(3), new Map()];
/** calmly(module, not) → every exported function answers any one, two or three pieces of garbage without throwing */
export function calmly(module, not = []) {
  let calls = 0;
  for (const [name, f] of Object.entries(module)) {
    if (typeof f !== 'function' || not.includes(name)) continue;
    for (let i = 0; i !== GARBAGE.length; i++) for (const more of [[], [GARBAGE[(i * 7 + 3) % GARBAGE.length]], [GARBAGE[(i * 5 + 1) % GARBAGE.length], GARBAGE[(i * 11 + 2) % GARBAGE.length], RULES, RULES]]) { assert.doesNotThrow(() => f(GARBAGE[i], ...more), `${name} threw`); calls++; }
  }
  assert.ok(calls >= 1);
}
export const near = (a, b, by = 1e-9, why = '') => assert.ok(Math.abs(a - b) <= by, `${why} ${a} is not within ${by} of ${b}`);
export const nearAll = (a, b, by = 1e-9, why = '') => { assert.equal(a.length, b.length, why); a.forEach((x, i) => near(x, b[i], by, `${why} [${i}]`)); };
export const range = (n, f = (i) => i) => Array.from({ length: n }, (_, i) => f(i));
export const tone = (n, period, size = 1, turn = 0) => range(n, (t) => size * Math.cos((2 * Math.PI * t) / period + turn));
