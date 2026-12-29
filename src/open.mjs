// open.mjs — the loader, for a file whose only numbers are amounts. Beside a price, a column called volume, amount, size or
// quantity is how much changed hands, and series.mjs keeps it for that. When it is all there is, it is what the file is
// about: the third run's own list has one such file, and it was turned away for having no column of numbers.
//   open(text, name, choice)   → series.mjs's answer, and that column as the series when it is the only one there is
import { series } from './series.mjs';
import { table } from './table.mjs';
import { calm } from './calm.mjs';

const VOLUME = /vol|qty|quantity|size|amount/i, PLAIN = 'value';
export const open = calm((text, name, choice) => {
  const s = series(text, name, choice);
  if (s === null || s.ok) return s;
  const found = table(text), only = found === null ? undefined : found.header.find((h) => VOLUME.test(h));
  if (only === undefined) return s;
  const again = series(text.replace(only, PLAIN), name, { ...choice, column: PLAIN });
  return again.ok ? { ...again, column: only, columns: [only] } : s;
});
