// round.mjs — six significant digits: what every number in a receipt is written to. The trial is decided on the rounded
// numbers, so whoever holds the receipt can decide it again and get the same answer to the last copy.
import { calm } from './calm.mjs';

export const DIGITS = 6;
export const sig = calm((x) => Number(Number(x).toPrecision(DIGITS)));
