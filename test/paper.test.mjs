// the printed files, read back with the page's own document reader and held to the record
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { extract } from '../vendor/docdec/pdftext.mjs';
import { KONOMI, DSI, ASKED } from '../page/below.mjs';

const run = JSON.parse(readFileSync('data/run.json', 'utf8')), many = (x) => Number(x).toLocaleString('en-GB');
const words = async (f) => { const { pages } = await extract(new Uint8Array(readFileSync(f))); return { pages, text: pages.flatMap((p) => p.lines || []).join(' ').replace(/\s+/g, ' ') }; };
const paper = await words('paper/alpha-sieve-paper.pdf'), brochure = await words('paper/alpha-sieve-brochure.pdf'), near = (t) => t.replace(/\s+/g, '');

test('every page of both files can be read, and the brochure is two pages', () => {
  assert.equal(brochure.pages.length, 2); assert.ok(paper.pages.length >= 5);
  for (const p of [...paper.pages, ...brochure.pages]) assert.equal(p.state, 'text', `page ${p.n} is ${p.state}`);
});
test('all thirteen verdicts and counts are in both, as the record has them', () => {
  for (const [name, doc] of [['paper', paper], ['brochure', brochure]]) for (const x of run.rulings) assert.ok(near(doc.text).includes(near(`${many(x.count)} of ${many(x.of)} ${x.verdict}`)), `${name}: ruling ${x.id}, ${ASKED(x)[0]}, ${x.count} of ${x.of} ${x.verdict}`);
});
test('both carry both credits, and the seal', () => {
  for (const doc of [paper, brochure]) for (const c of [KONOMI, DSI]) assert.ok(near(doc.text).includes(near(c)), c);
  const about = JSON.parse(readFileSync('data/seal-public.json', 'utf8')); assert.ok(near(paper.text).includes(about.commit.slice(0, 7)));
});
test('the paper names every series and prints a cause for every ruling that did not hold', () => {
  for (const s of run.series) assert.ok(near(paper.text).includes(near(many(s.moves))), s.id);
  const reds = run.rulings.filter((x) => !['MEASURED', 'MET', 'WINS'].includes(x.verdict)), causes = paper.text.match(/Cause\. /g) || [], next = paper.text.match(/Next\. /g) || [];
  assert.equal(causes.length, reds.length); assert.equal(next.length, reds.length); assert.deepEqual(readdirSync('paper').filter((f) => !f.endsWith('.pdf')), []);
});
