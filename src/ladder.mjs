// ladder.mjs — how hard this machine should work. The rungs are the ones the Konomi device ladder already runs on
// (konomi-mesh: laptop, phone, tiny node). Every rung keeps the whole trial, every null and the same bar; what changes is
// how many copies stand against a peak and against a hand of the calendar, and how long a window may be. A receipt carries
// its own rules, so a phone's reading says it was read by a phone's rules, and verifies like any other.
//   rung(rungs, machine)  → { id, title, workers, rule }     machine: { touch, cores, memory (GB), small }
//   LOAD                  → what each rung asks of a machine
import { RULES2 } from './rules2.mjs';
import { calm } from './calm.mjs';

export const LOAD = Object.freeze({
  laptop: Object.freeze({ cap: 2048, draws: 1999, beats: 999, most: 8 }),
  phone: Object.freeze({ cap: 1024, draws: 999, beats: 499, most: 4 }),
  node: Object.freeze({ cap: 512, draws: 499, beats: 199, most: 1 }),
});

export const rung = calm((rungs, { touch, cores, memory, small }) => {
  const id = cores <= 2 || memory < 2 ? 'node' : touch && small ? 'phone' : 'laptop', { cap, draws, beats, most } = LOAD[id];
  return { id, title: rungs.rungs[id].title, workers: Math.max(1, Math.min(most, cores - 1)), rule: { ...RULES2, cap, draws, beats } };
});
