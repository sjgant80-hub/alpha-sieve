// printed.mjs — a printed set of accounts, as the line reader wants it. In a web page a row of a table is one line, however long
// its name. On paper a long name wraps: "Creditors: amounts falling due within one" stands on one line, the figures on the next
// and "year" on a third, and one line in nine of a British filing was lost that way. This puts each row's whole name back beside
// its figures, and makes one run of lines of all the pages, so that a statement is not cut where the paper ends.
//   known(name)    → whether the line reader has a use for a line of that name. It is asked, so there is one list of names
//   spaced(name)   → a name in capitals with the space back that was set too close to be seen: CAPITALAND RESERVES
//   whole(pages)   → { lines, page }: every line of every page, and the number of the page it is on. A line whose words have gone
//                    to the row they belong to is left empty, so nothing changes place
//   taken(pages)   → what the line reader makes of it, each line with its page and its place on that page
import { items, evidence, figures, heads } from './accounts.mjs';
import { calm } from './calm.mjs';

const TITLES = ['Income statement', 'Cash flow statement', 'Balance sheet'], REACH = 30, LONG = 160;
/** a name is wrapped only where its next word had no room. A letter is not a width: this much of the widest name near by is taken for the edge */
const EDGE = 0.8;
/** a line that starts in the middle of something, and one that stops there */
const OPENS = /^(?:[a-z(&]|(?:AND|OR|OF|TO|BY|THAN|WITH)\b)/, HANGS = /(?:\b(?:and|or|of|in|for|to|from|by|the|an?|at|on|with|before|after|less|over|than|per|its)|[,(&/–—-])$/i;

export const known = calm((name) => TITLES.some((title) => evidence(items([{ n: 1, lines: [title, '2026 2025', `${name} 20 10`] }])).lines.length > 0));

export const spaced = calm((name) => {
  if (/[^A-Z ]/.test(name) || known(name)) return name;
  return [...name.matchAll(/(?<=[A-Z])A/g)].map(({ index: k }) => `${name.slice(0, k)} ${name.slice(k)}`).find(known) || name;
});

/** one line of a page: its name and its figures, and whether it is a row of a table, or words that may belong to one */
const line = (page, text) => {
  const { label, list } = figures(text), name = spaced(label), open = name.length < LONG && heads(text).length === 0;
  return { page, text: name === label ? text : [name, ...list].join(' '), name, list, row: open && list.length > 1, words: open && list.length === 0 && /[a-z]/i.test(name) };
};

export const whole = calm((pages) => {
  const all = pages.flatMap((p) => p.lines.map((text) => line(p.n, text))), said = new Map(), words = (k) => k in all && all[k].words;
  const knows = (name) => { if (!said.has(name)) said.set(name, known(name)); return said.get(name); };
  all.forEach((own, i) => {
    if (!own.row) return;
    const edge = EDGE * Math.max(...all.slice(Math.max(0, i - REACH), i + REACH + 1).filter((l) => l.row && l.page === own.page).map((l) => l.name.length));
    let from = i, to = i, { name } = own;
    if (!/[a-z]/i.test(name)) { if (!words(i - 1)) return; from--; name = all[from].name; }                 // figures with no name of their own stand beside the middle of theirs
    let last = name;
    const runs = (upper, lower, before, after) => upper.length + 1 + lower.split(' ')[0].length > edge && (OPENS.test(lower) || HANGS.test(upper) || (knows(`${before} ${after}`) && !knows(before) && !knows(after)));
    while (words(from - 1) && runs(all[from - 1].name, name, all[from - 1].name, name)) { from--; name = `${all[from].name} ${name}`; }
    while (words(to + 1) && runs(last, all[to + 1].name, name, all[to + 1].name)) { to++; last = all[to].name; name = `${name} ${last}`; }
    if (from === to) return;
    for (const l of all.slice(from, to + 1)) { l.text = ''; l.words = false; }
    own.text = [name, ...own.list].join(' ');
  });
  return { lines: all.map((l) => l.text), page: all.map((l) => l.page) };
});

export const taken = calm((pages) => {
  const { lines, page } = whole(pages), found = evidence(items([{ n: 1, lines }]));
  return { ...found, lines: found.lines.map((l) => ({ ...l, page: page[l.row - 1], row: l.row - page.indexOf(page[l.row - 1]) })) };
});
