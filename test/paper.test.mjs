// the printed files, read back with the page's own document reader and held to the record
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { extract } from '../vendor/docdec/pdftext.mjs';
import { KONOMI, DSI, ASKED } from '../page/below.mjs';
import { NAMES } from '../page/names.mjs';

const [one, run, three, four, five] = ['run', 'run-2', 'run-3', 'run-4', 'run-5'].map((f) => JSON.parse(readFileSync(`data/${f}.json`, 'utf8'))), many = (x) => Number(x).toLocaleString('en-GB');
const words = async (f) => { const { pages } = await extract(new Uint8Array(readFileSync(f))); return { pages, text: pages.flatMap((p) => p.lines || []).join(' ').replace(/\s+/g, ' ') }; };
const paper = await words('paper/alpha-sieve-paper.pdf'), brochure = await words('paper/alpha-sieve-brochure.pdf'), near = (t) => t.replace(/\s+/g, '');

test('every page of both files can be read, and the brochure is two pages', () => {
  assert.equal(brochure.pages.length, 2); assert.ok(paper.pages.length >= 5);
  for (const p of [...paper.pages, ...brochure.pages]) assert.equal(p.state, 'text', `page ${p.n} is ${p.state}`);
});
test('every verdict and count is there as the records have them: round two’s in both, all five runs’ in the paper', () => {
  for (const [name, doc, record] of [['paper', paper, run], ['brochure', brochure, run], ['paper', paper, one], ['paper', paper, three], ['paper', paper, four], ['paper', paper, five]]) for (const x of record.rulings) assert.ok(near(doc.text).includes(near(`${many(x.count)} of ${many(x.of)} ${x.verdict}`)), `${name}: ruling ${x.id}, ${ASKED(x)[0]}, ${x.count} of ${x.of} ${x.verdict}`);
});
test('both carry both credits, and the paper every seal', () => {
  for (const doc of [paper, brochure]) for (const c of [KONOMI, DSI]) assert.ok(near(doc.text).includes(near(c)), c);
  for (const f of ['seal-public', 'seal-public-2', 'seal-public-3', 'seal-public-4', 'seal-public-5']) { const about = JSON.parse(readFileSync(`data/${f}.json`, 'utf8')); assert.ok(near(paper.text).includes(about.commit.slice(0, 7)), f); }
});
test('the paper names every series, and prints a cause and what was done for every ruling that fell, and for the two failures that no ruling had asked about', () => {
  for (const s of [...one.series, ...run.series, ...three.series]) assert.ok(near(paper.text).includes(near(NAMES[s.id])), s.id);
  const fell = [one, run, three, four, five].flatMap((r) => r.rulings).filter((x) => !['MEASURED', 'MET', 'WINS', 'TIES'].includes(x.verdict)), times = (word) => (paper.text.match(word) || []).length;
  assert.equal(times(/Cause\. /g), fell.length + 2); assert.equal(times(/(?:Fixed|What was done|Next)\. /g), fell.length + 2); assert.deepEqual(readdirSync('paper').filter((f) => !f.endsWith('.pdf')), []);
});
