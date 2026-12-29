// rulings6.mjs — the sixth sealed run's rule book. Five questions the fourth run asked of the accounts, with its five bounds, asked of
// the web page and of its print together: neither may fall short. And three of files of numbers, as eleven offices hand them out.
//   tally(files)                → what a list of judged files comes to: how many there are, and in how many the first series is right; how many
//                                 series were asked for and found, and how many were offered and true; and was: the same for the reader before
//   rulings6({ uk, us, files }) → as rulings4 gives them. In detail, the web page beside its print, and the reader before beside this one
import { rulings4 } from './rulings4.mjs';
import { calm } from './calm.mjs';

/** the share of files, and of series, that have to be right; and with fewer files than this there is no ruling to be had */
export const SHARE = 0.95, FILES = 100;
const SAYS = ['what is read of British accounts, off the web page and off its print, is what the filer’s own tag says it is', 'the lines British filers tagged for both years are found, on the web page and on its print', 'what is read of American annual reports, off the web page and off its print, is what the filer’s own tag says it is', 'the lines American filers tagged for both years are found, on the web page and on its print', 'a filing with two years in it gives at least one line, on the web page and on its print, in each register'];

export const tally = calm((files) => {
  const sum = (list, k) => list.reduce((s, f) => s + Number(f[k]), 0), of = (list) => Object.fromEntries(['first', 'asked', 'found', 'tried', 'true'].map((k) => [k, sum(list, k)]));
  return { files: files.length, ...of(files), was: of(files.map((f) => f.was)) };
});

export const rulings6 = calm(({ uk, us, files }) => {
  const web = rulings4({ uk: uk.web, us: us.web }), t = tally(files);
  const row = (id, says, count, of, first) => { const need = Math.ceil(SHARE * of); return { id, says, predicted: 'MET', verdict: t.files >= FILES && count >= need ? 'MET' : 'NOT MET', count, of, need, detail: { first } }; };
  return [
    ...rulings4({ uk, us }).map((p, i) => ({ ...p, id: 30 + i, says: SAYS[i], verdict: [p, web[i]].every((r) => r.verdict === 'MET') ? 'MET' : 'NOT MET', detail: { ...p.detail, web: { count: web[i].count, of: web[i].of, need: web[i].need, ...web[i].detail } } })),
    row(35, 'the series shown first is one the office’s own feed has, every date and every number', t.first, t.files, { count: t.was.first, of: t.files }),
    row(36, 'a series the office’s feed has can be chosen by its own name, and reads back whole', t.found, t.asked, { count: t.was.found, of: t.was.asked }),
    row(37, 'every series offered is one the office’s feed has', t.true, t.tried, { count: t.was.true, of: t.was.tried }),
  ];
});
