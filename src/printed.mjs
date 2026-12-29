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
/** a name is wrapped only where its next word had no room. How wide a name is on paper, near enough: a small letter 2, a capital 2.5, a thin one 1. This much of the widest near by is taken for the edge */
const EDGE = 0.8, wide = (name) => 2 * name.length + (name.match(/[A-Z]/g) || []).length / 2 - (name.match(/[fijlrtI .,:;'’()/-]/g) || []).length;
/** a line that starts in the middle of something, and one that stops there. "Income from" stops nowhere: it is the heading of what stands under it */
const OPENS = /^(?:[a-z(&]|\d{1,2}\)|(?:AND|OR|OF|TO|BY|THAN|WITH)\b)/, HANGS = /(?:\b(?:and|or|of|in|for|to|by|the|an?|at|with|before|after|less|over|than|per|its)|[,(&/–—-])$/i;
/** a heading of columns wraps as well: "Unrestricted Restricted" over "funds funds Total funds", and a date before its month or its year */
const KINDS = /^(?:(?:unrestricted|restricted|designated|general|endowment|total) ?)+$/i, FUNDS = /^funds?\b/i, BROKEN = /\b(?:\d{1,2}|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*)$/i;
/** a line that stands in no table but a balance sheet, whether or not the title was printed */
const SHEET = /^(?:total assets less current liabilities|capital and reserves)\b/i;

export const known = calm((name) => TITLES.some((title) => evidence(items([{ n: 1, lines: [title, '2026 2025', `${name} 20 10`] }])).lines.length > 0));

export const spaced = calm((name) => {
  if (/[^A-Z ]/.test(name) || known(name)) return name;
  return [...name.matchAll(/(?<=[A-Z])A/g)].map(({ index: k }) => `${name.slice(0, k)} ${name.slice(k)}`).find(known) || name;
});

/** a line that names a statement */
const title = calm((text) => evidence(items([{ n: 1, lines: [text, '2026 2025', 'Turnover 20 10', 'Net assets 20 10', 'Net cash from operating activities 20 10'] }])).lines.length > 0);

/** one line of a page: its name and its figures, and whether it is a row of a table, words that may belong to one, or the end of
 *  a name with two years in it: "shares issued and outstanding at 2026 and 2025", with or without figures of its own */
const line = (page, text) => {
  const { label, list } = figures(text), short = label.length < LONG, years = heads(text).length > 0, row = short && list.length > 1 && (!years || heads(label).length > 0), name = row || !years ? spaced(label) : text;
  return { page, text: name === text || name === label ? text : [name, ...list].join(' '), name, list, row, words: short && !years && list.length === 0 && /[a-z]|^\d{1,2}\)$/i.test(name), tail: short && years && !row && /^[a-z]/.test(text) };
};

/** running text: eight words or more, and more than half of them start with a small letter */
const prose = (text) => { const list = text.split(' '); return list.length > 7 && 2 * list.filter((w) => /^[a-z]/.test(w)).length > list.length; };
const goes = (upper, lower, edge) => prose(upper) && !/[.:;]$|\d{4} \d{4}$/.test(upper) && lower !== '' && (prose(lower) || heads(lower).length === 0) && wide(`${upper} ${lower.split(' ')[0]}`) > edge;

const headed = (lines) => {
  const out = [...lines], wraps = (upper, lower) => (KINDS.test(upper) && FUNDS.test(lower)) || (BROKEN.test(upper) && heads(upper).length + heads(lower).length === 0 && heads(`${upper} ${lower}`).length > 1);
  for (let i = 1; i < out.length; i++) if (wraps(out[i - 1], out[i])) { out[i] = `${out[i - 1]} ${out[i]}`; out[i - 1] = ''; }
  return out;
};

export const whole = calm((pages) => {
  const all = pages.flatMap((p) => headed(p.lines).map((text) => line(p.n, text))), words = (k) => k in all && all[k].words, ends = (k) => words(k) || (k in all && all[k].tail);
  const once = (f, said = new Map()) => (x) => { if (!said.has(x)) said.set(x, f(x)); return said.get(x); }, knows = once(known), names = once(title);
  all.forEach((own, i) => {
    if (!own.row) return;
    const edge = EDGE * Math.max(...all.slice(Math.max(0, i - REACH), i + REACH + 1).filter((l) => l.row && l.page === own.page).map((l) => wide(l.name)));
    let from = i, to = i, { name } = own;
    if (!/[a-z]/i.test(name)) {
      // figures with no name of their own stand beside the middle of theirs; with a raised (1) before them, just above it
      if (words(i - 1)) from--; else if (/^\(\d\)$/.test(own.list[0]) && words(i + 1)) to++; else return;
      name = all[from === i ? to : from].name;
    }
    let last = name;
    const runs = (upper, lower, before, after) => wide(`${upper} ${lower.split(' ')[0]}`) > edge && (OPENS.test(lower) || HANGS.test(upper) || (knows(`${before} ${after}`) && !knows(before) && !knows(after)));
    while (words(from - 1) && runs(all[from - 1].name, name, all[from - 1].name, name)) { from--; name = `${all[from].name} ${name}`; }
    while (ends(to + 1) && runs(last, all[to + 1].name, name, all[to + 1].name)) { to++; last = all[to].name; name = `${name} ${last}`; }
    if (from === to) return;
    for (const l of all.slice(from, to + 1)) { l.text = ''; l.words = false; l.tail = false; }
    own.text = [name, ...own.list].join(' ');
  });
  // a sentence is one line again, as it is in a web page: in pieces, one of them may pass for a title or a heading of years
  const full = new Map(); for (const l of all) if (!l.row && prose(l.text)) full.set(l.page, Math.max(full.get(l.page) || 0, EDGE * wide(l.text)));
  for (let i = 0, k = 0; i < all.length; i = ++k) for (let last = all[i].text; k + 1 in all && all[k + 1].page === all[i].page && !all[k].row && !all[k + 1].row && goes(last, all[k + 1].text, full.get(all[i].page)); all[k].text = '') { last = all[++k].text; all[i].text += ` ${last}`; }
  // over narrow columns a heading may stand so tall that its years are out of the title's reach: the title is said again beside them
  all.forEach((l, k) => {
    if (heads(l.text).length < 2) return;
    let i = k - 1; while (i in all && k - i < REACH && all[i].text.split(' ').length < 4 && !names(all[i].text)) i--;
    if (i in all && k - i > 8 && names(all[i].text)) l.text = `${all[i].text} ${l.text}`;
  });
  return { lines: all.map((l) => l.text), page: all.map((l) => l.page) };
});

export const taken = calm((pages) => {
  const { lines, page } = whole(pages), read = (l) => evidence(items([{ n: 1, lines: l }])), told = read(lines);
  // no balance sheet by name: a table with a line only they have is one, whatever stands above its years
  const years = (l) => heads(l).length > 1, sheet = (k) => { const under = lines.slice(k + 1, k + REACH), next = under.findIndex(years); return (next < 0 ? under : under.slice(0, next)).some((l) => SHEET.test(l)); };
  const found = told.lines.some((l) => l.reader === 'risk') ? told : read(lines.map((l, k) => (years(l) && sheet(k) ? `Balance sheet ${l}` : l)));
  return { ...found, lines: found.lines.map((l) => ({ ...l, page: page[l.row - 1], row: l.row - page.indexOf(page[l.row - 1]) })) };
});
