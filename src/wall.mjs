// wall.mjs — the two windows and the wall between them. The later window ends at the last move; the earlier one, of the
// same length, ends where the later one starts. Nothing chosen in the earlier window is ever scored in it.
//   wall(n, rule) → { size, parts, validation: [from, to], test: [from, to] }, or null when n moves are too few to read
import { calm } from './calm.mjs';

export const wall = calm((n, rule) => {
  const half = Math.min(rule.cap, Math.floor(n / 2)), parts = half >= 256 ? 8 : 4, long = Math.floor(half / parts);
  const size = parts * (long > 70 ? long - (long % 8) : long);                 // whole segments, of a length the transform is quick at
  return size >= rule.least ? { size, parts, validation: [n - 2 * size, n - size], test: [n - size, n] } : null;
});
