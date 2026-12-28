// rules.mjs — every number the instrument is allowed to know in advance, in one frozen place. Nothing here is tuned on a
// series the sealed run reports. The one trained number, the dial, is not here: it is chosen on each series' own
// validation window, from the engine's own grid.
export const RULES = Object.freeze({
  sigmas: Object.freeze([0.3, 0.45, 0.6, 0.8, 1.2]),   // the engine's grid (look2, params2): the window's width, in half-windows
  cap: 2048,          // the most moves in one window
  least: 64,          // the fewest: a shorter window is refused, never answered
  cycles: 4,          // a period must fit at least this many times inside the validation window
  over: 3,            // frequency steps per independent frequency
  guard: 3,           // two peaks closer than this many independent frequencies are one peak
  peaks: 12,          // the most periods carried forward
  few: 3,             // the fewest: the tallest three are always tried, so there is always something to be wrong about
  climbs: 24,         // steps that pin a peak's exact period between two grid frequencies
  ridge: 1e-6,        // per move: keeps the engine's least squares solvable, and moves nothing
  copies: 40,         // strong copies of each kind behind each dial setting's score
  draws: 1999,        // surrogates per null
  alpha: 0.01,        // family-wise level of each null: a peak must beat every one of them
  first: 199,         // for the thousands of noise readings: copies in the first, short trial
  hint: 6,            // ... and how many of them may reach a peak before it is called dead there
  rounds: 8,          // amplitude-adjustment rounds of an IAAFT surrogate
  flow: 20,           // moves the order-flow and risk readers look back over
  strength: 8,        // evidence is a whole number from 1 to this
  middle: 1 / 3,      // the share of validation readings a reader calls neither way, on each side of the middle
  limit: 0.95,        // the risk reader's limits: this quantile of the validation window
  shifts: 40,         // spreads the blind low-discrepancy control may choose from
  seed: 20261228,     // the dice
});
