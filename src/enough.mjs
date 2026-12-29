// enough.mjs — long enough, whichever way it is taken. A file does not always say whether its numbers are levels or moves,
// and then the instrument judges from the numbers themselves. Round two's sealed run cut UK public borrowing down to its
// first 128 rows and got an answer: that much of it is judged to be moves, 128 of them and just enough, though the whole
// of it is judged to be levels, which would have made 127. So a series whose way nobody has named is answered only when it
// is long enough for either judgement.
//   sure(series, rule)   → the series, taken as levels when nobody named a way and it is too short to be taken as either
//   start(series, rule)  → instrument.begin of that: the job, or the refusal
import { begin } from './instrument.mjs';
import { wall } from './wall.mjs';
import { calm } from './calm.mjs';

const WAYS = ['log', 'diff', 'asis'];
export const sure = calm((series, rule) => (WAYS.includes(series.how) || wall(series.values.length - 1, rule) !== null ? series : { ...series, how: 'diff' }));
export const start = calm((series, rule) => begin(sure(series, rule), rule));
