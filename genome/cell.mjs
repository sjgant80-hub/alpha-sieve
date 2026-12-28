// cell.mjs — three questions this build answers about itself before it ships. (The birth check that asks them: seed.json,
// genome/.)
//
// judge  the refusal itself, on three readers { macro, flow, risk }, each [rise, fall] in whole numbers: verified when the
//        three can be read together; unverified when a pair cancels, which is NO READ; refused when it is not three readers.
// lane   in lane when what is given is three readers.
// health the repository cannot see its page's visitors or callers from inside it, so it says so.
import { READERS, decide } from '../src/gate.mjs';
import { RULES } from '../src/rules.mjs';

const reading = (e) => Array.isArray(e) && e.length === 2 && e.every((n) => Number.isInteger(n) && n >= 0 && n <= RULES.strength);

export async function inLane(input) {
  return input !== null && typeof input === 'object' && READERS.every((who) => reading(input[who]));
}

export async function judge(input) {
  if (!(await inLane(input))) return 'refused';
  return decide(input).verdict === 'NO READ' ? 'unverified' : 'verified';
}

export async function health() {
  return { used: null, dependedOn: null, lastEarned: null };
}
