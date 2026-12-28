// rules2.mjs — round two's rules: every one of round one's, as it was sealed, and one more.
import { RULES } from './rules.mjs';

export const RULES2 = Object.freeze({
  ...RULES,
  beats: 999,         // copies of each kind that every hand of the calendar is tried against
});
