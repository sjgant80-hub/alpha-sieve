// moves.mjs — levels to moves. A price that is always above zero becomes log returns; one that can go below zero becomes
// differences; a column that already is returns stays as it is.
//   guess(values)       → 'log' | 'diff' | 'asis'
//   moves(values, how)  → { how, v, at }: the moves, and the row each one lands on
import { calm } from './calm.mjs';

export const guess = calm((values) => {
  const n = values.length, mean = values.reduce((s, x) => s + x, 0) / n;
  let energy = 0, held = 0;
  values.forEach((x, i) => { energy += (x - mean) ** 2; if (i !== 0) held += (x - mean) * (values[i - 1] - mean); });
  if (values.every((x) => x > 0)) return 'log';
  return held > energy / 2 ? 'diff' : 'asis';                                  // a level remembers where it was; a return does not
});
export const moves = calm((values, how) => {
  const kind = ['log', 'diff', 'asis'].includes(how) ? how : guess(values), f = kind === 'log' ? Math.log : (x) => x;
  if (kind === 'asis') return { how: kind, v: values.slice(), at: values.map((_, i) => i) };
  return { how: kind, v: values.slice(1).map((x, i) => f(x) - f(values[i])), at: values.slice(1).map((_, i) => i + 1) };
});
