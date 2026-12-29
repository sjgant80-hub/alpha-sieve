// costs.mjs — the lines of the cost case as a table, used by the build and by the live page when a number is changed.
import * as T from './tell.mjs';

const many = (x) => Number(x).toLocaleString('en-GB');
export const usd = (x) => `$${Math.round(x).toLocaleString('en-US')}`;
/** table(head, rows, cls) → a table; a head that starts with # is a column of numbers. 'cards': on a phone every row is a card of its
 *  own, each value beside its column's name */
export const table = (head, rows, cls = '') => `<div class="scroll"><table class="table ${cls}"><thead><tr>${head.map((h) => (h.startsWith('#') ? `<th class="n">${h.slice(1)}</th>` : `<th>${h}</th>`)).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c, i) => `<td${head[i].startsWith('#') ? ' class="n"' : ''}${cls === 'cards' ? ` data-k="${head[i].replace('#', '')}"` : ''}>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;

const HOW = {
  toolboxes: ['MATLAB with the signal and statistics toolboxes', ([n, gbp, rate]) => `${many(n)} seats at £${many(gbp)}, a pound at $${rate}`],
  terminals: ['A terminal kept for its analytics', ([n, each]) => `${many(n)} at $${many(each)}`],
  reader: ['A cloud service that reads documents', ([n, p, each]) => `${many(n)} filings of ${many(p)} pages, $${each} for every page`],
  testing: ['Testing cycles by hand', ([n, m, h]) => `${many(n)} tests of ${many(m)} minutes at $${h} an hour`],
  reading: ['Pulling lines out of filings by hand', ([n, m, h]) => `${many(n)} filings at ${many(m)} minutes, $${h} an hour`],
  power: ['Electricity for this instrument', ([k, c]) => `${k.toFixed(2)} kWh at $${c}`],
};
/** costs(bill) → the lines of the case, now against here */
export const costs = (bill) => table(['Line', 'How it is worked out', '#you pay now', '#with this'], bill.lines.map((l) => [HOW[l.id][0], HOW[l.id][1](l.how), usd(l.now), l.here ? T.dollars(l.here) : '$0']));
