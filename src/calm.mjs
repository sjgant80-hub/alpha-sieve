// calm.mjs — no function of the instrument throws. Given something it cannot work with, it answers null.
//   calm(f)         → f, answering null wherever f would throw
//   whole(n, most)  → n itself when it is a whole number from 0 to most; anything else is thrown, for calm to catch
//   size(list)      → its length, when it is a list of at most MOST things; anything else is thrown the same way
export const MOST = 1 << 22;
export const calm = (f) => (...given) => { try { return f(...given); } catch { return null; } };
export function whole(n, most) {
  if (Number.isInteger(n) && n >= 0 && n <= most) return n;
  throw new RangeError('not a whole number in range');
}
export const size = (list) => whole(list.length, MOST);
