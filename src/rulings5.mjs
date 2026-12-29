// rulings5.mjs — the fifth sealed run's rule book: the fourth run's five questions and its five bounds, asked of paper, and one
// more: is a line read off paper the line read off the web page it was printed from?
//   rulings5({ uk, us }) → as rulings4 gives them. In detail, what the same print gave before a wrapped name was put back together
import { rulings4 } from './rulings4.mjs';
import { calm } from './calm.mjs';

export const ALIKE = 0.97;
const SAYS = ['what is read off a print of British accounts is what the filer’s own tag says it is', 'the lines British filers tagged for both years are found on paper', 'what is read off a print of American annual reports is what the filer’s own tag says it is', 'the lines American filers tagged for both years are found on paper', 'a print with two years in it gives at least one line, in each register'];

export const rulings5 = calm(({ uk, us }) => {
  const count = uk.alike.same + us.alike.same, of = uk.alike.of + us.alike.of, need = [uk, us].map((r) => Math.ceil(ALIKE * r.alike.of));
  const met = [uk, us].every((r, i) => r.alike.of >= 1 && r.alike.same >= need[i]);
  return [
    ...rulings4({ uk, us }).map((r, i) => ({ ...r, id: 24 + i, says: SAYS[i] })),
    { id: 29, says: 'what is read off the web page is read off its print, in each register', predicted: 'MET', verdict: met ? 'MET' : 'NOT MET', count, of, need: need[0] + need[1], detail: { uk: uk.alike, us: us.alike } },
  ];
});
