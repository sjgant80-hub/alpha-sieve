// rulings4.mjs — the fourth sealed run's rule book: does the line reader read accounts as the people who filed them do?
//   added(parts)       → one register's counts, from the counts of its parts
//   rulings4({ uk, us }) → [{ id, says, predicted, verdict, count, of, need, detail }]. In detail, what the page's first reader
//                        makes of the same filings
import { calm } from './calm.mjs';

export const SHARES = Object.freeze({ uk: { right: 0.99, found: 0.95 }, us: { right: 0.95, found: 0.85 }, read: 0.95 });

export const added = calm((parts) => {
  const sum = (a, b) => (typeof a === 'number' ? a + b : Array.isArray(a) ? [...a, ...b] : Object.fromEntries([...new Set([...Object.keys(a), ...Object.keys(b)])].map((k) => [k, k in a && k in b ? sum(a[k], b[k]) : k in a ? a[k] : b[k]])));
  return parts.reduce(sum);
});

export const rulings4 = calm(({ uk, us }) => {
  const total = (r, k) => Object.values(r.kinds).reduce((s, x) => s + x[k], 0), row = (id, says, count, of, share, detail) => { const need = Math.ceil(share * of); return { id, says, predicted: 'MET', verdict: of >= 1 && count >= need ? 'MET' : 'NOT MET', count, of, need, detail }; };
  const right = (r) => [total(r, 'right'), total(r, 'right') + total(r, 'other')], found = (r) => [total(r, 'found'), total(r, 'there')], first = (r, f) => { const [count, of] = f(r.first); return { first: { count, of } }; };
  const some = [uk, us].map((r) => ({ read: r.read, of: r.two, first: r.first.read, need: Math.ceil(SHARES.read * r.two) }));
  return [
    row(19, 'what is read off British accounts is what the filer’s own tag says it is', ...right(uk), SHARES.uk.right, { unjudged: total(uk, 'unjudged'), ...first(uk, right) }),
    row(20, 'the lines British filers tagged for both years are found', ...found(uk), SHARES.uk.found, first(uk, found)),
    row(21, 'what is read off American annual reports is what the filer’s own tag says it is', ...right(us), SHARES.us.right, { unjudged: total(us, 'unjudged'), ...first(us, right) }),
    row(22, 'the lines American filers tagged for both years are found', ...found(us), SHARES.us.found, first(us, found)),
    { ...row(23, 'a filing with two years in it gives at least one line, in each register', some[0].read + some[1].read, some[0].of + some[1].of, 0, { uk: some[0], us: some[1] }), need: some[0].need + some[1].need, verdict: some.every((s) => s.of >= 1 && s.read >= s.need) ? 'MET' : 'NOT MET' },
  ];
});
