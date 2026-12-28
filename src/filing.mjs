// filing.mjs — a filing as evidence. The document reader (docdec) hands over each page's lines; this finds the three
// statements, every line that carries this year's figure beside last year's, and the few lines each reader stands on.
//   html(text)         → the lines of a filing saved as a web page (the form the SEC publishes)
//   items(pages)       → [{ page, statement, label, now, before }]       pages: [{ n, lines }]
//   evidence(items)    → { macro, flow, risk, lines }: what supports a rise and what a fall, and the lines it was counted on
//     macro  the income statement · flow  the cash-flow statement · risk  the balance sheet
//     No line is counted by two readers: they are independent, or their agreement would mean nothing.
//     A statement the filing does not carry gives [0, 0]: no support at all, and the gate says NO READ
import { calm } from './calm.mjs';

const MONEY = String.raw`(?:[$£€] ?)?\(?(?:[$£€] ?)?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)? ?\)?%?|[—–-]`;
const TITLES = [
  ['flow', /\bcash flows?\b/i],
  ['risk', /\bbalance sheets?\b|\b(?:financial|of) (?:position|condition)\b/i],
  ['macro', /\bstatements? of (?:[a-z]+ ){0,3}(?:income|operations|earnings|profit)\b|\bincome statements?\b|\bprofit (?:and|or|&) loss\b/i],
];
const KEYS = {
  macro: [
    ['what came in', 1, /^(?:total )?(?:net |operating )*(?:revenues?|sales|turnover|interest income)$/],
    ['what it cost', -1, /^total (?:operating |other )*(?:costs?|expenses?)(?: and (?:expenses?|losses))?$/],
    ['what operations made', 1, /^(?:operating (?:income|profit|loss)|(?:net )?(?:income|profit|loss) from operations)$/],
    ['what was left', 1, /^(?:net (?:income|earnings|profit|loss)\b|profit for the (?:year|period)|(?:profit|loss) after tax)/],
    ['what was left, all told', 1, /^(?:total )?comprehensive (?:income|loss|earnings)\b/],
  ],
  flow: [
    ['cash from operations', 1, /^net cash.*operating activities$|^(?:net )?cash (?:generated|provided|used|flows?).*operati/],
    ['change in cash', 1, /^(?:net )?(?:increase|decrease|change)(?: or (?:increase|decrease))? in cash/],
    ['cash at the end', 1, /^cash.*\b(?:end|ending|close)\b/],
  ],
  risk: [
    ['what is owed', -1, /^total liabilities$/],
    ['what is owned outright', 1, /^total (?!.*liabilities)(?:.* )?(?:equity|capital|fund balance|net assets)$/],
    ['borrowings', -1, /^(?:total |net )?(?:long-term )?(?:debt|borrowings)$/],
  ],
};

const ENTITIES = { nbsp: ' ', amp: '&', lt: '<', gt: '>', quot: '\x22', mdash: '—', ndash: '–', rsquo: '\x27', '#160': ' ', '#8212': '—', '#8211': '–', '#8217': '\x27', '#36': '$' };
export const html = calm((text) => {
  const bare = text.replace(/<(script|style|head)\b[\s\S]*?<\/\1>/gi, ' ').replace(/\s+/g, ' ').replace(/<(?:\/(?:tr|p|div|h\d|li)|br\b[^>]*)>/gi, '\n').replace(/<[^>]*>/g, ' ');
  return bare.replace(/&(#?\w+);/g, (m, name) => ENTITIES[name] ?? ' ').split('\n').map((l) => l.replace(/\s+/g, ' ').trim()).filter((l) => l !== '');
});

/** years(line) → the years a column heading names, or [] when the line is anything else */
export const years = calm((line) => {
  const n = line.match(/\d[\d,.]*/g) || [], y = n.map((x) => x.replace(/[,.]+$/, ''));
  return y.every((x) => /^(?:19|20)\d\d$/.test(x) || /^\d{1,2}$/.test(x)) ? y.filter((x) => x.length === 4).map(Number) : [];
});

const amount = (t) => (/\d/.test(t) ? Number(t.replace(/[^\d.]/g, '')) * (t.includes('(') ? -1 : 1) : 0);
const plain = (label) => label.replace(/\([^)]*\)/g, ' ').replace(/\bnotes? [\d, and]+$/i, ' ').replace(/[.:$\s]+$/, '').replace(/\s+/g, ' ').trim();

export const items = calm((pages) => {
  const out = [];
  for (const { n, lines } of pages) {
    let statement = null, columns = [];
    lines.forEach((raw, i) => {
      const line = raw.replace(/\s+/g, ' ').trim(), title = TITLES.find(([, test]) => test.test(line)), heads = years(line);
      if (title && [line, ...lines.slice(i + 1, i + 5)].some((l) => years(l).length >= 2)) statement = title[0];
      if (heads.length >= 2) { columns = heads; return; }
      if (/accompanying notes/i.test(line)) statement = null;
      if (statement === null || columns.length < 2) return;
      const m = line.length > 400 ? null : new RegExp(`^(.*?[a-z].*?)((?: (?:${MONEY})){${columns.length}})$`, 'i').exec(line);
      if (m === null) return;
      const figures = m[2].match(new RegExp(MONEY, 'g')).map(amount), newest = Math.max(...columns), last = Math.max(...columns.filter((y) => y !== newest));
      if (Number.isFinite(last)) out.push({ page: n, statement, label: plain(m[1]), now: figures[columns.indexOf(newest)], before: figures[columns.indexOf(last)] });
    });
  }
  return out;
});

export const evidence = calm((list) => {
  const out = { lines: [] };
  for (const [reader, keys] of Object.entries(KEYS)) {
    out[reader] = [0, 0];
    for (const [what, sign, test] of keys) {
      const hit = list.find((x) => x.statement === reader && test.test(x.label.toLowerCase()));
      if (hit === undefined) continue;
      const same = Math.sign(hit.now) === Math.sign(hit.before), size = (x) => (sign === -1 && same ? Math.abs(x) : x);   // a cost is a cost with or without brackets
      const way = sign * Math.sign(size(hit.now) - size(hit.before));
      if (way === 1) out[reader][0]++;
      if (way === -1) out[reader][1]++;
      out.lines.push({ reader, what, way, ...hit });
    }
  }
  return out;
});
