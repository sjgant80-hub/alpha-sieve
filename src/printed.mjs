// printed.mjs — a printed set of accounts, as the line reader wants it. On a web page a row of a table is one line, however long
// its name, and so is a paragraph. On paper both wrap: "Creditors: amounts falling due within one" stands on one line, the figures
// on the next and "year" on a third, and one line in nine of a British filing was lost that way. This undoes what paper did:
//   a row has its whole name again, from the lines above and below its figures
//   a sentence is one line again: in pieces, one of them may pass for a title or for a heading of years
//   a heading that wraps is one line again, and a title too far above its years is said again beside them
//   the pages are one run of lines, so that a statement is not cut where the paper ends
//   a statement whose title was not printed is known by lines that stand in no other table
//   a page that runs off the paper is not read, and is named: half a figure looks like a whole one
// The line reader itself, accounts.mjs, is asked what it has a use for, so there is one list of names.
//   known(name)    → whether the line reader has a use for a line of that name
//   spaced(name)   → a name in capitals with the space back that was set too close to be seen: CAPITALAND RESERVES
//   sound(pages)   → the pages, those that run off the paper with no lines and with that for their state
//   whole(pages)   → { lines, page, row }: the lines, and for each the page it is on and which line of that page it was
//   taken(pages)   → what the line reader makes of it, each line with its page and its place on that page
import { items, evidence, figures, heads } from './accounts.mjs';
import { calm } from './calm.mjs';

const TITLES = ['Income statement', 'Cash flow statement', 'Balance sheet'], REACH = 30, LONG = 160;
/** a name is wrapped only where its next word had no room. How wide a name is on paper, near enough: a small letter 2, a capital 2.5, a thin one 1. This much of the widest near by is taken for the edge */
const EDGE = 0.8, wide = (name) => 2 * name.length + (name.match(/[A-Z]/g) || []).length / 2 - (name.match(/[fijlrtI .,:;'’()/-]/g) || []).length;
/** a line that starts in the middle of something: with a small letter, with a word that starts nothing, or as the one word a name still lacked. "(Loss)/profit" is a start */
const OPENS = /^[a-z&]|^\([^A-Z]|^\d{1,2}\)|^(?:AND|OR|OF|TO|BY|THAN|WITH|FOR|FROM|IN|BEFORE|AFTER|ATTRIBUTABLE|AMONG|(?:SHARES )?AVAILABLE)\b/, LASTS = /^(?:(?:year|period):?|equivalents|activities|operations|liabilities|income|shares|corporation|company|limited|inc|plc)\.?$/i;
/** and one that stops there. "Income from" stops nowhere, it is the heading of what stands under it; and "OPERATING PROFIT and" is one caption of two */
const HANGS = /(?:\b(?:and|or|of|in|for|to|by|the|an?|at|with|before|after|less|over|than|per|its|among|restricted|discretionary|the financial|and total)|s['’]|[,(&/–—-])$/i, CAPTION = /(?:^|[A-Z]{2} )and$/;
/** after one of these a name goes on whether or not there was room */
const STOPS = /\b(?:the|for|of|than)$/i;
/** what goes on with one of these is the rest of a name even where there was room, when the reader knows the whole and not what it has so far: "of year", "within one year" */
const RESTS = /^(?:of|in|at|for|to|from|and|or|by|the|than|within|after|before|falling|due|year|period)\b/;
/** a heading of columns wraps as well: "Unrestricted Restricted" over "funds funds Total funds", and a date before its month or its year. A year that was restated has that word under it, and stands higher than the years beside it: "2024 2023" over "2025 as restated as restated", with a line of raised marks between or without. And over the change in a year stands that word: "Increase" over "2025 from 2024", which is no two years */
const KINDS = /^(?:(?:unrestricted|restricted|designated|general|endowment|total) ?)+$/i, FUNDS = /^funds?\b/i, BROKEN = /(?<![./\d-])\b(?:\d{1,2}|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*)$/i, AGAIN = /\(?\b(?:(?:as )?(?:revised|restated)|as (?:adjusted|recast))\b\)?/gi, ONCE = /^\(?(?:as )?(?:revised|restated)\)?$/i, RAISED = /^(?:\(?[1-9a-z]\)?(?: |$))+$/i, CHANGE = /\b(?:increase|decrease|change)s?\)?$/i, SINCE = /\bfrom (?:19|20)\d\d\b/i, YEARS = /^(?:(?:\d{1,2}[./]\d{1,2}[./]\d\d|(?:19|20)\d\d)(?: |$))+$/;
/** the lines that together stand in no table but that statement, whether or not its title was printed */
const MARKS = [['risk', TITLES[2], [/^(?:total assets less current liabilities|capital and reserves)\b/i]], ['macro', TITLES[0], [/^administrative expenses\b/i, /^(?:gross|operating) (?:profit|loss)\b/i]], ['flow', TITLES[1], [/^net cash\b.*\boperating activities\b/i, /^cash flows? from investing activities\b/i]]];
/** the number of a note: 5, 12, 5.1 */
const NOTE = /^[1-9]\d?(?:\.\d)?$/;

export const known = calm((name) => TITLES.some((title) => evidence(items([{ n: 1, lines: [title, '2026 2025', `${name} 20 10`] }])).lines.length > 0));

/** a line that names a statement */
const title = calm((text) => evidence(items([{ n: 1, lines: [text, '2026 2025', 'Turnover 20 10', 'Net assets 20 10', 'Net cash from operating activities 20 10'] }])).lines.length > 0);

export const spaced = calm((label) => {
  // last year's figure may stand before the name
  const first = label.split(' ')[0], lead = figures(first).list.length === 1 ? `${first} ` : '', name = label.slice(lead.length);
  return lead + ([...name.matchAll(/(?<=[A-Z])(?=(?:AND|AFTER|ASSETS|AT|ACTIVITIES)\b)/g)].map(({ index: k }) => `${name.slice(0, k)} ${name.slice(k)}`).find((two) => (!known(name) && known(two)) || (!title(name) && title(two))) || name);
});

/** what stands with no gap on paper: 2025December, Note20262025, year 5(502,368)(491,002), year 4(668)(668); or with one too many: (20,586 ). In "42,487,0552,487,055" the 4 may be a note's, so
 *  figures with no brackets are parted only where no note can stand: after the name of a sum, or with no name at all */
const SUM = /^(?:(?:net|total|capital and|shareholders?|members|equity)\b[^\d(]*)?$/i, PAIR = /(?<![\d,])(\d{1,3}(?:,\d{3})+)(?=\d{1,3}(?:,\d{3})+(?![\d,]))/g;
const parted = (text) => {
  const apart = text.replace(/(?<=\(\d[\d,.]*) \)/g, ')').replace(/(\(\d{1,3}\))(\(\d{1,3}\))$/, ' $1 $2').replace(/((?:19|20)\d\d)(?=(?:19|20)\d\d\b)/g, ' $1 ').replace(/\b((?:19|20)\d\d)(?=[A-Z][a-z])/g, '$1 ').replace(/(?<=[a-z\d)])(?=\(\d{1,3}(?:,\d{3})+\))/g, ' ').trim(), k = apart.search(/\d/), name = apart.slice(0, k);
  return k >= 0 && SUM.test(name) ? name.replace(/[a-z’']$/i, '$& ') + apart.slice(k).replace(PAIR, '$1 ') : apart;
};

/** a row that breaks off inside its last figure: 570,062 473,96 or (395,402) 357,271 (1. Or before its decimals, when it is a line the reader wants: no company gives this year as 30,418.0 and last year as 29,913 */
const broken = (text) => { const row = text.replace(/[£$€]|\.$/g, ' ').trim(), [last, end] = row.split(/\s+/).slice(-2); return end !== undefined && figures(last).list.length === 1 && (/^\(?\d{1,3}(?:,\d{3})*,\d{0,2}$|^\((?!(?:19|20)\d\d$)\d[\d,]*$/.test(end) || (/\.\d+\)?$/.test(last) && /^[1-9][\d,]*$/.test(end) && known(figures(row).label))); };
export const sound = calm((pages) => pages.map((p) => (p.lines.filter(broken).length > 1 ? { ...p, state: 'cut off', lines: [] } : p)));

const YEAR = /\b(?:19|20)\d\d\b/;
/** in a table with last year on the left the name stands between the two figures: what stands before it */
const leads = (label) => (label.match(/^\(?\d[\d,]*\)? (?=.*[a-z])|^[-–—] (?=.*[a-z])/i) || [''])[0];
/** one line of a page: its name and its figures, and whether it is a row of a table, words that may belong to one, words with
 *  their note's number behind them, or the end of a name with two years in it: "shares outstanding at 2026 and 2025" */
const line = (page, row, text, two) => {
  const { label: said, list } = figures(text), lead = two ? leads(said) : '', label = said.slice(lead.length);
  const short = label.length < LONG, years = heads(text).length > 0, full = short && list.length > (lead === '' ? 1 : 0) && (!years || (YEAR.test(label) && !list.some((x) => YEAR.test(x)))), name = full || !years ? spaced(label) : text, free = short && !years && /[a-z]|^\d{1,2}\)$/i.test(name) && !/^\((?:[a-z]|continued)\)$/i.test(name);
  return { page, row, text: name === text || name === label ? text : [lead + name, ...list].join(' '), lead, name, list, full, words: free && lead === '' && list.length === 0, noted: free && list.length === 1 && NOTE.test(list[0]), tail: short && years && !full && /^[a-z]/.test(text) };
};

/** running text: eight words or more, and more than half of them start with a small letter */
const prose = (text) => { const list = text.split(' '); return list.length > 7 && 2 * list.filter((w) => /^[a-z]/.test(w)).length > list.length; };
const goes = (upper, lower, edge) => prose(upper) && !/[.:;]$/.test(upper) && ![upper, lower].some((l) => /\d{4} \d{4}$/.test(l)) && lower !== '' && (prose(lower) || heads(lower).length === 0) && wide(`${upper} ${lower.split(' ')[0]}`) > edge;

/** over narrow columns each date of a heading wraps by itself: "30 31 March" over "September 2025" over "2026". Two years on one line stand in the order of their columns;
 *  on two lines nothing says which is on the left. But every line has a piece of the left column's date and then a piece of the right one's. So the words are dealt out in
 *  every way there is, and a way counts when it leaves two whole dates. Where several do, it is one with a date that is printed above, the sheet's own; and where years
 *  stand one over the other, as a restated one does, this year comes first */
const AUDIT = '\\(?(?:un)?audited\\)?', MONTH = '(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*[.,]?', NTH = '\\d{1,2}(?:st|nd|rd|th)?,?', WORD = `(?:for|the|from|to|years?|periods?|months|weeks|days|ended|ending|end|${AUDIT})`, DATE = `(?:${NTH} ${MONTH} |${MONTH} ${NTH} )?(?:19|20)\\d\\d|\\d{1,2}[./]\\d{1,2}[./](?:\\d{4}|\\d\\d)`;
const REST = '\\(?(?:as )?(?:revised|restated)\\)?', PIECE = new RegExp(`^(?:(?:[£$€]\\S*|notes?|\\(?as|${REST}|${NTH}|${MONTH}|${WORD}|[-–—]|${DATE})(?: |$))+$`, 'i'), COLUMN = new RegExp(`^(?:(?:\\d{1,2} )?${WORD} )*(?:(?:${DATE}) (?:to|[-–—]) )?(${DATE})(?: (?:${REST}|${AUDIT}))?$`, 'i'), DATES = new RegExp(DATE, 'gi');
/** the date of a column's heading, or '' when it is no heading of one */
const dated = (words) => (words.join(' ').match(COLUMN) || ['', ''])[1];
const when = (date) => { const [d, m, y] = /[./]/.test(date) ? date.split(/[./]/) : [(date.match(/\b\d{1,2}(?!\d)/) || [0])[0], 1 + 'janfebmaraprmayjunjulaugsepoctnovdec'.indexOf((date.match(/[a-z]{3}/i) || ['-'])[0].toLowerCase()) / 3, date.slice(-4)]; return 1e4 * `20${y}`.slice(-4) + 100 * m + Number(d); };
const dealt = (lines) => {
  const out = [...lines];
  lines.forEach((_, from) => {
    // as far as there are pieces of dates. A line with nothing of a date on it is not dealt out: "£ £", "Notes", "as restated"
    const rest = out.slice(from, from + REACH), run = rest.slice(0, rest.findIndex((l) => !PIECE.test(l)) >>> 0).map((l, k) => [from + k, l.replace(/[£$€]\S*|\bnotes?\b/gi, ' ').trim().split(/\s+/)]).filter(([, w]) => w[0] !== '' && !ONCE.test(w.join(' ')));
    if (run.length < 2 || run.some(([, w]) => (w.join(' ').match(DATES) || []).length > 1) || run.reduce((n, [, w]) => n * (w.length + 1), 1) > 5000) return;
    // a whole date on a line of its own, and a lone year on another: that is the date of the page, over a heading of one column
    const page = run.some(([, w]) => dated(w).length > 4), ways = run.reduce((all, [, w]) => all.flatMap(([a, b]) => Array.from({ length: w.length + 1 }, (_, k) => [[...a, ...w.slice(0, k)], [...b, ...w.slice(k)]])), [[[], []]])
      .map((two) => [two.flat().join(' '), ...two.map(dated)]).filter(([, a, b]) => a !== '' && b !== '' && !(page && (a.length > 4) !== (b.length > 4)));
    const above = out.slice(0, from).join(' ').toLowerCase(), own = ways.filter(([, a, b]) => above.includes(a.toLowerCase()) || above.includes(b.toLowerCase())), best = own.length > 0 ? own : ways;
    // one date twice is no heading of two years
    const way = best.find(([, a, b]) => when(a) > when(b)) || best.find(([, a, b]) => when(a) < when(b)); if (!way) return;
    const note = run.some(([k]) => /\bnotes?\b/i.test(out[k])); for (const [k] of run) out[k] = ''; out[run[run.length - 1][0]] = (note ? 'Notes ' : '') + way[0];
  });
  return out;
};

const headed = (lines) => {
  const out = dealt(lines), wraps = (upper, lower) => (KINDS.test(upper) && FUNDS.test(lower)) || (CHANGE.test(upper) && SINCE.test(lower)) || (BROKEN.test(upper) && heads(upper).length + heads(lower).length === 0 && heads(`${upper} ${lower}`).length > 0);
  for (let i = 1; i < out.length; i++) {
    if (YEARS.test(out[i - 1]) && RAISED.test(out[i]) && `${out[i + 1]}`.match(AGAIN)) { out[i] = out[i - 1]; out[i - 1] = ''; }
    const years = YEARS.test(out[i - 1]) ? out[i - 1].split(' ') : [], lifted = years.length > 0 && (out[i].match(AGAIN) || []).length === years.length && !/[a-z]{2} [a-z]/.test(out[i].replace(AGAIN, ''));
    if (lifted || wraps(out[i - 1], out[i])) { out[i] = lifted ? out[i].replace(AGAIN, () => years.shift()) : `${out[i - 1]} ${out[i]}`; out[i - 1] = ''; }
  }
  return out;
};

/** running text with the older year first is no heading: in a sentence years stand in no order of columns. "31, 2024; 5 shares issued and outstanding as of December 31, 2025 and" */
const tale = (text) => { const [first, then] = heads(text); return first < then && text.split(' ').filter((w) => /^[a-z]/.test(w) && !PIECE.test(w)).length > 3; };

/** what a narrow cell leaves behind. Its closing bracket: "(159,237 Amounts falling due" over ")". The number of a note, on a line between the two halves of a name.
 *  And with last year on the left, which the heading says when the older year stands first, half a row on each line: "48,323 TOTAL ASSETS LESS CURRENT" over
 *  "LIABILITIES 45,987". The lines, and of each whether it stands in such a table */
const mended = (lines) => {
  const out = [...lines, '', ''], two = []; let older = false;
  lines.forEach((_, i) => {
    if (/^\(\d[\d,]* /.test(out[i]) && out[i + 1] === ')') { out[i] = out[i].replace(' ', ') '); out[i + 1] = ''; }
    const own = figures(out[i]), k = out[i + 1] === '' ? i + 2 : i + 1, under = figures(out[k]), [first, then] = heads(out[i]);
    if (NOTE.test(out[i + 1]) && own.list.length === 0 && /^[a-z]/.test(out[i + 2]) && figures(out[i + 2]).list.length > 1) { out[i + 1] = `${out[i]} ${out[i + 1]}`; out[i] = ''; }
    if (first !== undefined && !tale(out[i])) older = first < then;
    two[i] = older;
    // half a row, with last year's figure and not this year's: it goes down to the line that has it
    if (older && own.list.length === 0 && under.list.length > 0 && leads(own.label) !== '' && leads(under.label) === '' && (OPENS.test(under.label) || LASTS.test(under.label) || HANGS.test(own.label))) { out[k] = `${out[i]} ${out[k]}`; out[i] = ''; }
  });
  return lines.map((_, i) => [out[i], two[i]]);
};

export const whole = calm((pages) => {
  const all = sound(pages).flatMap((p) => mended(headed(p.lines.map(parted))).map(([text, two], k) => line(p.n, k + 1, text, two))), at = (k) => all[k] || { name: '' }, words = (k) => at(k).words;
  const once = (f, said = new Map()) => (x) => { if (!said.has(x)) said.set(x, f(x)); return said.get(x); }, names = once(title);
  // whose amounts they are is on the line above: "Creditors", and under it "Amounts falling due within one year"
  const knows = once((name) => known(/^amounts?\b/i.test(name) ? `Creditors ${name}` : name));
  // a line that stops in the middle of something, or before a colon, belongs to what stands under it; and one with a full stop is a sentence
  const ends = (k) => (words(k) || at(k).tail) && (!/[:.]$/.test(at(k).name) || LASTS.test(at(k).name)) && !(HANGS.test(at(k).name) && at(k + 1).full);
  // words with a note's number behind them have their figures on the next line when the reader has a use for the two together
  const noted = (k, rest) => at(k).noted && rest.some((x) => knows(`${at(k).name} ${x}`.trim()));
  all.forEach((own, i) => {
    if (!own.full) return;
    const edge = EDGE * Math.max(...all.slice(Math.max(0, i - REACH), i + REACH + 1).filter((l) => l.full && l.page === own.page).map((l) => wide(l.name)));
    let from = i, to = i, { name } = own;
    if (!/[a-z]/i.test(name.replace(/^\([a-z]\)$/, ''))) {
      // figures with no name of their own stand beside the middle of theirs; with a raised (1) or (a) before them, just above it
      if (words(i - 1) || noted(i - 1, ['', words(i + 1) ? at(i + 1).name : ''])) from--; else if (/^\([a-z\d]\)$/.test(name || own.list[0]) && words(i + 1)) to++; else return;
      name = all[from === i ? to : from].name;
    }
    let last = name;
    // piece: what is to be added, and both: the name with it
    const runs = (upper, lower, piece, both) => { const only = knows(both) && !knows(name); return (only && RESTS.test(lower)) || STOPS.test(upper) || (wide(`${upper} ${lower.split(' ')[0]}`) > edge && ((only && !knows(piece)) || OPENS.test(lower) || LASTS.test(lower) || (HANGS.test(upper) && !CAPTION.test(upper)))); };
    for (let up = at(from - 1).name; (words(from - 1) || (!knows(name) && noted(from - 1, [name]))) && runs(up, name, up, `${up} ${name}`); up = at(from - 1).name) { from--; name = `${up} ${name}`; }
    // "Total equity" is whole, and "LIABILITIES" under it is the next heading; and so is "EQUITY" under "Total assets"
    const next = (down) => (LASTS.test(down) && knows(name) && !knows(`${name} ${down}`)) || (/^total assets$/i.test(name) && /^(?:equity|liabilities)\b/i.test(down));
    for (let down = at(to + 1).name; ends(to + 1) && !next(down) && runs(last, down, down, `${name} ${down}`); down = at(to + 1).name) { to++; last = down; name = `${name} ${down}`; }
    if (from === to) return;
    const list = all.slice(from, i + 1).flatMap((l) => l.list);
    for (const l of all.slice(from, to + 1)) Object.assign(l, { text: '', words: false, noted: false, tail: false });
    own.text = [own.lead + spaced(name), ...list].join(' ');
  });
  // a row with two years in its name is no heading, and the reader has no use for it
  for (const l of all) if (l.full && heads(l.text).length > 0) l.text = '';
  // a sentence is one line again, as it is on a web page
  const most = new Map(); for (const l of all) if (!l.full && prose(l.text)) most.set(l.page, Math.max(most.get(l.page) || 0, EDGE * wide(l.text)));
  for (let i = 0, k = 0; i < all.length; i = ++k) for (let last = all[i].text; k + 1 in all && all[k + 1].page === all[i].page && !all[k].full && !all[k + 1].full && goes(last, all[k + 1].text, most.get(all[i].page)); all[k].text = '') { last = all[++k].text; all[i].text += ` ${last}`; }
  // what was joined leaves no empty line: how far a title stands from its years is counted in lines
  const left = all.filter((l) => l.text !== '' && !tale(l.text));
  // over narrow columns a heading may stand so tall that its years are out of the title's reach: the title is said again beside them
  left.forEach((l, k) => {
    if (heads(l.text).length === 0) return;
    let i = k - 1; while (i in left && k - i < REACH && left[i].text.split(' ').length < 4 && !names(left[i].text)) i--;
    if (i in left && k - i > 8 && names(left[i].text)) l.text = `${left[i].text} ${l.text}`;
  });
  return { lines: left.map((l) => l.text), page: left.map((l) => l.page), row: left.map((l) => l.row) };
});

export const taken = calm((pages) => {
  const { lines, page, row } = whole(pages), read = (l) => evidence(items([{ n: 1, lines: l }])), told = read(lines);
  // no such statement by name: a table with the lines only that one has is it, whatever stands above its years. A table goes as far as
  // the next heading of years; where there is none, −1 >>> 0 is a number no page reaches
  const years = (l) => heads(l).length > 0, table = (k) => { const rest = lines.slice(k + 1, k + REACH); return rest.slice(0, rest.findIndex(years) >>> 0); };
  const lost = MARKS.filter(([reader]) => !told.lines.some((l) => l.reader === reader)), named = (k) => (lost.find(([, , marks]) => marks.every((m) => table(k).some((l) => m.test(l)))) || [])[1];
  const found = lost.length === 0 ? told : read(lines.map((l, k) => (years(l) && named(k) ? `${named(k)} ${l}` : l)));
  return { ...found, lines: found.lines.map((l) => ({ ...l, page: page[l.row - 1], row: row[l.row - 1] })) };
});
