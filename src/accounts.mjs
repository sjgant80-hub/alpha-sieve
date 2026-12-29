// accounts.mjs — a set of accounts as evidence, whoever drew it up. filing.mjs was built on American and government
// statements. Given one day's real UK accounts it found a line it could use in 17 of 2,092: the cells of a row came apart, a
// bracket with a space in it lost its minus sign, 5.4.26 was not a year, and the names were not the ones they use here. This
// reads both.
//   rows(text)       → the lines of a filing saved as a web page: a row of a table is one line, however its cells are built, and
//                      what the page's style hides is left out: it reads what a person sees
//   heads(line)      → the year of each column a heading names, or [] when the line is anything else
//   figures(line)    → { label, list }: the words of a line, and the figures it ends in
//   items(pages)     → [{ page, row, table, statement, label, now, before }]   pages: [{ n, lines }], a row counted from 1
//                      a line is taken when it ends in one figure for every column; one that could be read two ways is left out.
//                      A total printed with no name is given its heading's, when the lines under that heading come to it
//   evidence(items)  → { macro, flow, risk, lines }, as filing.mjs gives it: what supports a rise, what a fall, and where. A
//                      report prints many tables: the first with two of the lines wanted is the statement, and another is read
//                      only when it repeats one of them, or carries on within two tables of one that does, so that no part of a
//                      company, and no other company, is taken for the whole
import { html } from './filing.mjs';
import { calm } from './calm.mjs';

const MONTH = '(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*', DATE = String.raw`(?:\d{4}-\d\d-\d\d|(?:\d{1,2}\.\d{1,2}\.|\d{1,2}/\d{1,2}/|\d{1,2}-\d{1,2}-|\d{1,2}(?:st|nd|rd|th)?[ ./-]+${MONTH}[ ,./-]+)(?:\d{4}|\d\d)\b|${MONTH}\.? \d{1,2},? \d{4}\b)`;
const YEAR = new RegExp(`${DATE}|\\b(?:19|20)\\d\\d\\b`, 'gi'), SPAN = new RegExp(`(?:${DATE}) ?(?:to|until|[-–—]) ?(?=${DATE})`, 'gi');
const FIGURE = /^(?:-?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?|\((?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?\))$/, NIL = /^(?:[-–—]|nil)$/i, NOTE = /^[1-9]\d?$/, MARK = /^\(?[1-9]\d?(?:\.\d)?\)?$/, LONE = /^(?:[£$€]|\(? ?[£$€]? ?[\d,.]+ ?\)?|[-–—])$/;
const TITLES = [
  ['flow', /(?<!\bfree )\bcash ?flows?\b(?! hedg)/i],
  ['risk', /\bbalance sheets?\b|\b(?:financial|of) (?:position|condition)\b|\bcapitali[sz]ation and liabilities\b/i],
  ['macro', /\bstatements? of (?:[a-z]+ ){0,3}(?:income|loss(?:es)?|operations|earnings|profit|activities)\b|\bincome (?:statements?|and expenditure)\b|\bprofit (?:and|or|&) loss\b/i],
];
const OTHER = /\bnotes (?:to|forming)\b|\baccompanying notes\b|\bchanges in (?:[a-z’']+ )?equity\b|\baccounting policies\b/i;
/** a part of the company shown by itself, or a digest: no statement of the company's */
const ASIDE = /\bparent[- ](?:company[- ])?only\b|\bparent[- ]company statements?\b|\bcondensed financial information\b|\bsummari[sz]ed\b|\baverage (?:consolidated )?balance/i;
/** a part of the year, beside the year */
const PART = /\b(?:three|six|nine) months\b|\bquarters?\b/i;
/** two companies side by side, and what may stand in a heading beside two dates */
const BOTH = /(?=.*\b(?:group|consolidated)\b).*\b(?:company|parent|charity)\b/i, DATED = /\b(?:notes?|as|at|the|for|period|year|months?|ended|ending|from|to|restated|unaudited)\b/gi;
/** the lines of a balance sheet that sum others up: they have no note */
const SUM = /^(?:net|total|capital and|shareholders?|members|equity)\b/i;
const KEYS = {
  macro: [
    ['what came in', 1, /^(?:total |net |operating |group )*(?:revenues?|sales|turnover)(?:,? net)?$|^(?:total|net) interest income$|^(?:total |group )*(?:income|incoming resources)(?: and endowments)?$|^total investment income$/],
    ['what it cost', -1, /^total (?:(?:benefits|claims|losses|costs? of (?:sales|revenues?|goods sold))(?:,? and |, ))*(?:operating |other |non-?interest )*(?:costs?|expenses?|expenditure|resources expended)(?: and (?:operating )?(?:expenses?|losses)(?:, net)?)?$|^expenditure$/],
    ['what operations made', 1, /^(?:group |total )?(?:operating (?:income|profit|loss|earnings|surplus|deficit)|(?:net )?(?:income|earnings|profit|loss) from operations)$/],
    ['what was left', 1, /^(?!.*(?:attributable|applicable|available|allocated|allocable) to (?:[a-z-]+ )?(?:non-?controlling|minority))(?:net (?:income|earnings|profit|loss|surplus)(?:$| (?:for|after|including|attributable|applicable|available|and (?:total )?comprehensive)\b| before (?!.*tax))|(?:retained )?(?:profit|loss|surplus|deficit) (?:for the (?:financial )?(?:year|period)|after tax)|net increase in net assets (?:resulting )?from operations)/],
    ['what was left, all told', 1, /^(?:total )?comprehensive (?:net )?(?:income|loss|earnings)\b(?!.*(?:controlling|minority))/],
  ],
  flow: [
    ['cash from operations', 1, /^(?:total )?net (?:cash.*)?operating activities$|^net operating cash$|^(?:total |net )*cash (?:generated|provided|used|absorbed|from|flows?|inflow|outflow)(?!.*(?:investing|financing|discontinued|by continuing)).*operati/],
    ['change in cash', 1, /^(?:net )?(?:cash )?(?:increase|decrease|changes?|movement)(?: (?:or )?(?:increase|decrease))? (?:in|to) (?:unrestricted |restricted |and )*cash(?! flow)(?!.*(?:discontinued|held (?:for sale|by)|surrender|collateral|consolidation))|^net (?:increase|decrease|change)$/],
    ['cash at the end', 1, /^(?:(?:unrestricted |restricted |and |total )*cash\b.*|balances?,?(?: at)? )?\b(?:end|ending|close)\b/],
  ],
  risk: [
    ['what is owed', -1, /^total liabilities$/],
    ['what is owed within a year', -1, /^(?:total )?(?:creditors ?[:–—-]? ?)?(?:amounts? )?(?:falling )?due within (?:one|1) year$|^(?:total )?current liabilities$/],
    ['what is owed later', -1, /^(?:total )?(?:creditors ?[:–—-]? ?)?(?:amounts? )?(?:falling )?due after (?:more than )?(?:one|1) year$|^(?:total )?(?:non-?current|long-term) liabilities$/],
    ['what is owned outright', 1, /^net (?:assets|liabilities)(?: attributable to [a-z ’']+)?$|^(?:total |equity )*(?:shareholders?|members|stockholders?)[’']?s?[’']? (?:funds|equity|deficit|investment)$|^total (?!.*(?:liabilities|mezzanine|temporary|redeemable|accumulated|borrowed))(?:.* )?(?:equity|deficit|capital|fund balance|funds|net assets)$|^(?:total )?capital and reserves$|^(?:total )?equity attributable to (?!.*(?:controlling|minority))/],
    ['borrowings', -1, /^(?:total |net )?(?:long-term )?(?:debt(?: obligations)?|borrowings|borrowed funds)(?:,? ?[–—-]? ?(?:net|less|excluding)\b.*)?$/],
  ],
};
/** where a statement has several lines of a kind: the total before its parts, and the debt still owed after a year before what falls due within it */
const BEST = { 'what came in': /^total (?!interest)/, 'what it cost': /non-?interest/, borrowings: /long-term|\bcurrent\b/, 'what is owed within a year': /within/, 'what is owed later': /after/ };
const LOSS = /^(?:net |operating |retained |cash |flows? )*(?:loss|liabilities|deficit|decrease|outflow|used|absorbed)\b/;

/** a page is what a person sees on it: an element its style hides is not read, nor anything inside it. One that never ends hides nothing */
const HIDES = /\bstyle\s*=\s*(?:"[^"]*|'[^']*)\bdisplay\s*:\s*none\b/i, ALONE = /^(?:br|hr|img|input|col)$/i;
const seen = (text) => {
  let out = '', from = 0, at = 0, name = null, deep = 0;
  for (const m of text.matchAll(/<(\/?)([a-z][\w:-]*)((?:"[^"]*"|'[^']*'|[^'">])*)>/gi)) {
    const what = m[2].toLowerCase(); if (m[3].endsWith('/')) continue;
    if (name === null) { if (!m[1] && HIDES.test(m[3]) && !ALONE.test(what)) { name = what; deep = 1; at = m.index; } continue; }
    if (what !== name) continue;
    if (m[1]) deep--; else deep++;
    if (deep === 0) { out += `${text.slice(from, at)} `; from = m.index + m[0].length; name = null; }
  }
  return out + text.slice(from);
};
const ROW = '\u0001';
/** a block inside a row of a table ends nothing; the row does. A tag inside a word does not break it, nor a > inside a quoted attribute end it */
export const rows = calm((text) => {
  let deep = 0;
  const laid = seen(text).replace(/<ix:header\b[\s\S]*?<\/ix:header>/gi, ' ').replace(/<(\/?[a-z][\w:-]*)(?:"[^"]*"|'[^']*'|[^'">])*>/gi, '<$1>').replace(/(?<=[a-z])(?:<\/?(?:span|font|a|b|i|u|em|strong|ix:[a-z]+)>)+(?=[a-z])/gi, '').replace(/<(\/?)(tr|p|div|h\d|li|br)>/gi, (tag, end, name) => {
    if (name.toLowerCase() !== 'tr') return deep > 0 ? ' ' : tag;
    deep = Math.max(0, deep + (end ? -1 : 1));
    return end ? `${ROW}</tr>` : '</tr>';
  });
  // where every cell has a line of its own, a lone figure, year or money sign belongs to the line before it; after a row that
  // has its figures already it is the page's number
  let open = false; const out = [];
  for (const line of html(laid)) {
    const text = line.replaceAll(ROW, '').trim();
    if (text === '') continue;
    if (open && LONE.test(text)) { out[out.length - 1] += ` ${text}`; continue; }
    out.push(text); open = !line.endsWith(ROW) || figures(text).list.length === 0;
  }
  return out;
});

/** the day a date names, however it is written */
const day = (date) => date.match(/\d+|[a-z]{3,}/gi).map((x) => (/\d/.test(x) ? Number(x) % 100 : 'janfebmaraprmayjunjulaugsepoctnovdec'.indexOf(x.slice(0, 3).toLowerCase()) / 3 + 1)).sort().join();
export const heads = calm((line) => {
  const bare = line.replace(/\b(?:company|registered|registration)?(?: registration)? ?(?:no\b\.?|number)[ :.]*[a-z]{0,2}\d+/gi, ' ').replace(SPAN, ' '), left = bare.replace(YEAR, ' ').replace(/[£$€] ?[’']?000s?\b/g, ' ');
  if (/\d{3}|\d[.,]\d|\.$|respectively|(?:increase|decrease|change).*\bfrom\b/i.test(left) || /\d (?:vs\b|versus)/i.test(bare) || left.split(/[^a-z]+/i).filter((w) => w.length > 1).length > 14) return [];
  const dates = bare.match(YEAR) || [], list = dates.map((d) => { const y = /^\d{4}-/.test(d) ? d.slice(0, 4) : d.match(/(\d{4}|\d\d)$/)[1]; return Number(y.length === 2 ? `20${y}` : y); });
  // a line of two years, or of two days, and nothing else, both in one year, is two periods that ended in it
  const twin = list.length === 2 && !/[a-z]/i.test(left.replace(DATED, '')) && (dates[0].length === 4 ? dates[1].length === 4 : dates[1].length === 4 ? !/[a-z]/i.test(bare) : day(dates[0]) !== day(dates[1]));
  return twin || new Set(list).size > 1 ? list : [];
});

const amount = (t) => (NIL.test(t) ? 0 : Number(t.replace(/[^\d.]/g, '')) * (/[(-]/.test(t) ? -1 : 1));
export const figures = calm((line) => {
  const words = line.replace(/[£$€]/g, ' ').replace(/\(\s+/g, '(').replace(/\s+\)/g, ')').trim().split(/\s+/), list = [];
  while (FIGURE.test(words[words.length - 1]) || NIL.test(words[words.length - 1])) list.unshift(words.pop());
  if (list.length > 1 && /\d and$/.test(words.join(' '))) words.push(list.shift());                          // "net of discounts of 10 and 12": both are part of the name
  return { label: words.join(' '), list };
});

/** (loss)/profit, profit/(loss) and profit/loss are the first of the two; a (loss) by itself is a loss; a note's number is no part of a name */
const plain = (label) => label.replace(/(?<!(?:increase|profit|surplus|income|assets) ?\/? ?)\((loss|deficit|decrease)\)(?= (?:in|for|before|after|on|from)\b)/gi, '$1').replace(/ ?\/ ?\([^)]*\)|\([^)]*\) ?\/ ?|\([^)]*\)/g, ' ').replace(/\b([a-z]+) ?\/ ?[a-z]+\b/gi, '$1').replace(/\s*\bnotes?\b[\d, and]*$/i, '').replace(/(?: \d{1,2}[a-z]?(?: ?[,/&] ?\d{1,2}[a-z]?)*)+$/i, '').replace(/[.:$\s]+$/, '').replace(/ ?& ?/g, ' and ').replace(/\s+/g, ' ').trim();

/** a date with a line to itself, or a period ended on one: a heading that gives each column a line */
const alone = (line) => line !== undefined && line.replace(YEAR, '').replace(/\b(?:notes?|for|the|\d+ (?:months|weeks|days)|years?|period|ended|ending|unaudited)\b|[£$€\s]/gi, '') === '';
/** two days over two years: a heading whose rows are the day of each column, and then its year */
const OVER = new RegExp(`^(\\d\\d? ${MONTH}) (\\d\\d? ${MONTH}) (\\d{4}) (\\d{4})[£$€ ]*$`, 'i');
/** where a year's column is: the last of its first run, so that of three funds and their total it is the total */
const seat = (columns, y) => { let k = columns.indexOf(y); while (columns[k + 1] === y) k++; return k; };

export const items = calm((pages) => {
  const out = []; let table = 0;
  for (const { n, lines } of pages) {
    let statement = null, columns = [], noted = false, reached = 0, above = '', aside = -9, parts = [], filled = false;
    const at = (i) => { const own = heads(lines[i]), two = `${lines[i - 1]} ${lines[i]}`; return own.length > 0 ? own : OVER.test(two) ? heads(two.replace(OVER, '$1 $3 $2 $4')) : alone(lines[i]) && alone(lines[i - 1]) ? heads(two) : own; };
    lines.forEach((raw, i) => {
      const titled = (l) => TITLES.find(([, test]) => test.test(l.replace(/[()]/g, ''))), line = raw.replace(/\s+/g, ' ').trim(), row = figures(line), years = at(i);
      let { label, list } = row;
      const sum = years.length === 0 && (list.length > 1 || list.some((t) => t.includes(','))), short = line.length < 160 && !/[.;]$/.test(line) && !(line.endsWith(':') && line.split(' ').length > 8), title = short && !sum && i - aside > 4 && (titled(line) || (titled(above) ? undefined : titled(`${above} ${line}`)));                                      // a title may run over two lines
      if (ASIDE.test(line)) { if (list.length > 0) return; statement = null; aside = i; } else if (!sum && OTHER.test(line)) statement = null;                    // a row of figures is no title
      else if (title && lines.slice(i, i + 9).some((_, k) => at(i + k).length > 0)) { statement = title[0]; reached = 0; table++; filled = false; }
      if (years.length > 0) {
        if (filled) { table++; filled = false; }                                                            // another heading of years is another table
        const near = lines.slice(Math.max(0, i - 2), i + 1), twin = years.length === 2 && years[0] === years[1];
        columns = new Set(years).size < years.length && near.some((l) => PART.test(l) || (twin && BOTH.test(l))) ? [] : twin ? [years[0], years[0] - 1] : years; parts = []; noted = lines.slice(Math.max(0, i - 1), i + 2).some((l) => /\bnotes?\b/i.test(l)); above = ''; return;
      }
      if (list.length === 0) {
        const funds = line.split(' ').filter((w) => !/^funds?$/i.test(w));                                  // a column for each fund, then the total of each year
        if (/ total total$/i.test(funds.join(' ')) && columns.length === 2) columns = [...funds.slice(1).map(() => columns[0]), columns[1]];
        if (short && statement !== null && /[a-z]/i.test(line)) parts = [{ name: plain(line).replace(/ (?:from|on)$/i, ''), sums: [] }, ...parts].slice(0, 9);
        above = short ? line : ''; return;                                                                  // a sentence is no part of a title or a name
      }
      const was = above; above = '';
      if (statement === null || columns.length === 0 || line.length > 400) return;
      // last year | name | this year: a year on either side of the name
      const first = label.split(' ')[0], each = [...new Set(columns)], fit = () => [each, columns].find((c) => list.length === c.length || (list.length === c.length + 1 && MARK.test(list[0])));
      if (columns.length === 2 && columns[0] === Math.min(...columns) && FIGURE.test(first)) { label = label.slice(first.length + 1); list = [...list.slice(0, -1), first, list[list.length - 1]]; }
      // the same figures twice on a row: the line, and what the lines come to so far
      if (fit() === undefined && list.slice(-each.length).join() === list.slice(-2 * each.length, -each.length).join()) list = list.slice(0, -each.length);
      const wide = fit();
      if (wide === undefined) return;
      const own = list.slice(list.length - wide.length), sums = own.map(amount);
      const unnamed = !/[a-z]/i.test(label) || /^total$/i.test(label);
      if (unnamed) {                                                // a total with no name of its own is its heading's, when what stands under that heading comes to it
        const whole = parts.find((p) => p.sums.length === sums.length && p.sums.every((x, k) => Math.abs(x - sums[k]) < 1.5 * places(sums[k])));
        if (whole === undefined || /^other\b/i.test(whole.name)) return;
        label = `Total ${whole.name}`;
      } else if (!/^total\b/i.test(label)) for (const p of parts) p.sums = p.sums.length === 0 ? sums : p.sums.map((x, k) => x + sums[k]);
      const newest = Math.max(...each), last = Math.max(...each.filter((y) => y !== newest)), name = plain(/^(?:creditors|debtors)/i.test(was) ? `${was} ${label}` : label);     // whose amounts they are is on the line above
      if (list.length > wide.length) reached = parseInt(list[0].replace('(', ''), 10);
      // a small number first may be a note's, with a year left blank: it is only when the notes have not got near it that it is a figure
      else if (noted && !(statement === 'risk' && SUM.test(name)) && NOTE.test(own[0]) && Number(own[0]) < reached + 10 && (Math.abs(sums[1]) > 99 || (statement === 'risk' && sums[1] < 0))) return;
      const lost = LOSS.test(name.toLowerCase()) && own.every((t) => amount(t) >= 0) ? -1 : 1, of = (y) => lost * amount(own[seat(wide, y)]) || 0;     // a loss with no bracket on its row is a loss, and cash used is cash gone
      out.push({ page: n, row: i + 1, table, statement, label: name, now: of(newest), before: of(last), ...(unnamed ? { unnamed } : {}) }); filled = true;
    });
  }
  return out;
});

/** the same two amounts, or the same printed in thousands or in millions */
const places = (x) => 10 ** -(String(x).split('.')[1] || '').length;
const alike = (a, b) => [1e-6, 1e-3, 1, 1e3, 1e6].some((k) => [[a.now, b.now], [a.before, b.before]].every(([x, y]) => Math.abs(Math.abs(x) - k * Math.abs(y)) <= 0.6 * (k === 1 ? 0 : Math.max(places(x), k * places(y)))));
/** the line of its kind a statement is known by. Debt by itself, twice, is what falls due within a year and then the rest */
const known = (what, hits) => {
  const name = (x) => x.label.toLowerCase(), named = hits.filter((x) => !x.unnamed), made = hits.filter((x) => x.unnamed), best = (l) => l.filter((x) => BEST[what]?.test(name(x)));
  return best(named)[0] || best(made).pop() || (what === 'borrowings' ? named.filter((x) => name(x) === name(named[0])).pop() : named[0]) || made.pop();     // a total with no name may be one on the way: the last is the one
};
export const evidence = calm((list) => {
  const out = { lines: [] };
  for (const [reader, keys] of Object.entries(KEYS)) {
    out[reader] = [0, 0];
    const tables = new Map();
    for (const x of list) if (x.statement === reader) for (const [what, , test] of keys) if (test.test(x.label.toLowerCase().replace(/^consolidated /, ''))) { if (!tables.has(x.table)) tables.set(x.table, {}); (tables.get(x.table)[what] ||= []).push(x); }
    const all = [...tables].filter(([, t]) => !(t['what came in'] || []).some((x) => x.now === 100 && x.before === 100));                 // a table of percentages
    // the first table with two of the lines is the statement. Another is the company's own when it repeats one of them, or when it has
    // none of them and stands no more than two tables from one that does: a statement may run over three pages
    const [, first] = all.find(([, t]) => Object.keys(t).length > 1) || all[0] || [], both = (t) => Object.keys(t).filter((what) => what in first), own = all.filter(([, t]) => both(t).some((what) => t[what].some((a) => first[what].some((b) => alike(a, b)))));
    const kept = all.filter((x) => own.includes(x) || (both(x[1]).length === 0 && own.some(([at]) => Math.abs(at - x[0]) < 3))).map(([, t]) => t).sort((a, b) => Object.keys(b).length - Object.keys(a).length);
    for (const [what, sign] of keys) {
      const from = kept.find((t) => what in t);
      if (from === undefined) continue;
      const { table, unnamed, ...line } = known(what, from[what]);
      const same = Math.sign(line.now) === Math.sign(line.before), size = (x) => (sign === -1 && same ? Math.abs(x) : x);   // a cost is a cost with or without brackets
      const way = sign * Math.sign(size(line.now) - size(line.before)) || 0;
      if (way === 1) out[reader][0]++;
      if (way === -1) out[reader][1]++;
      out.lines.push({ reader, what, way, ...line });
    }
  }
  return out;
});
