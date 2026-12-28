// trial.mjs — one null's trial of every peak at once. Each period is measured against what the scrambled copies carry at
// that same period, so a tall wave cannot set the bar for a small one; then a peak must stand above the TALLEST such
// score each copy reaches at any of the periods, so testing twelve peaks costs nothing in false alarms.
//   draw(score, make, from, to)      → the sheet: copies from..to-1, each one's carried height at every period
//   crowd(sheet)                     → { usual, tallest }: the copies' usual height at each period, and every copy's
//                                      tallest score, highest first. All a verifier needs to try the peaks again
//   against(heights, crowd, alpha)   → for each peak { reached, p, bar }: how many copies reached it, the family-wise p
//                                      value, and the carried height it had to pass to live at level alpha
import { sig } from './round.mjs';
import { calm, whole } from './calm.mjs';

export const draw = calm((score, make, from, to) => {
  return Array.from({ length: whole(to - from, 100000) }, (_, i) => score(make(from + i)));
});

export const crowd = calm((sheet) => {
  const usual = sheet[0].map((_, k) => sig(sheet.reduce((s, row) => s + Math.abs(row[k]), 0) / sheet.length));
  const tallest = Float64Array.from(sheet, (row) => sig(row.reduce((top, x, k) => Math.max(top, x / usual[k]), -Infinity))).sort().reverse();
  return { usual, tallest: Array.from(tallest) };
});

export const against = calm((heights, { usual, tallest }, alpha) => {
  const copies = tallest.length + 1, allowed = Math.max(1, Math.floor(alpha * copies + 1e-9));     // p <= alpha lets this many in, the peak itself among them
  return heights.map((h, k) => {
    const score = sig(h) / usual[k], reached = tallest.filter((t) => t >= score).length;
    return { reached, p: sig((reached + 1) / copies), bar: sig(tallest[allowed - 1] * usual[k]) };
  });
});
