// genome.test.mjs — the cell the estate's birth check asks: three readers in, and whether they can be read together
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { judge, inLane, health } from '../genome/cell.mjs';
import { GARBAGE } from './kit.mjs';

const seed = JSON.parse(readFileSync(new URL('../seed.json', import.meta.url), 'utf8'));

test('the cell tells three readers that agree from three that cancel, and refuses anything else', async () => {
  const { good, bad } = seed.judge.cases;
  assert.equal(await judge(good), 'verified'); assert.equal(await judge(bad), 'unverified');
  assert.equal(await inLane(seed.boundary.inLane), true); assert.equal(await inLane(seed.boundary.outOfLane), false);
  for (const g of [...GARBAGE, { macro: [1, 1], flow: [1, 1] }]) { assert.equal(await inLane(g), false); assert.equal(await judge(g), 'refused'); }
  const with_ = (macro) => ({ ...good, macro });
  assert.equal(await inLane(with_([8, 0])), true, 'eight is the most a reader can say'); assert.equal(await inLane(with_([9, 0])), false); assert.equal(await inLane(with_([0, 0])), true, 'nothing is something a reader can say');
  assert.equal(await judge(with_([0, 0])), 'unverified', 'and a reader with nothing to say cancels'); assert.equal(await inLane(with_([-1, 0])), false); assert.equal(await inLane(with_([1.5, 0])), false); assert.equal(await inLane(with_([1, 0, 0])), false); assert.equal(await inLane(with_('10')), false);
  assert.ok(seed.purpose.length >= 20 && seed.purpose.length <= 400);
  assert.deepEqual(await health(), { used: null, dependedOn: null, lastEarned: null });
});
