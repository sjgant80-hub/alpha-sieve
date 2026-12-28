// cost.mjs — what a desk pays now for the work this does, from prices somebody else published (data/prices.json) and the
// desk's own numbers. The machines are the ones already on the desk, so they are on neither side. The analyst's hour is
// taken at the median wage with nothing added for what employing someone costs, so the staff line is a floor.
//   DESK                          → the desk the page starts with: every number of it can be changed on the page
//   bill(prices, desk)            → { lines: [{ id, now, here, how }], now, here, saved, hours, tools }     dollars a year
//     tools  what goes to vendors alone, with nobody's time in it
//   over(bill, years, rise)       → the same bill over several years with both sides rising by the same rate
import { calm, whole } from './calm.mjs';

export const DESK = Object.freeze({ seats: 5, terminals: 1, series: 10, testing: 30, filings: 20, pages: 100, reading: 20, seconds: 60, watts: 65 });
const WEEKS = 52, MONTHS = 12;

export const bill = calm((prices, desk) => {
  const p = Object.fromEntries(prices.map((x) => [x.id, x.amount])), tests = desk.series * WEEKS, filings = desk.filings * MONTHS;
  const toolbox = p.matlab + p.signal + p.statistics, seat = desk.terminals === 1 ? p.terminal : p.terminals, page = p.tables + p.forms;
  const hours = { testing: (tests * desk.testing) / 60, reading: (filings * desk.reading) / 60 }, kwh = (((tests + filings) * desk.seconds) / 3600) * (desk.watts / 1000);
  const lines = [
    { id: 'toolboxes', now: desk.seats * toolbox * p.pound, here: 0, how: [desk.seats, toolbox, p.pound] },
    { id: 'terminals', now: desk.terminals * seat, here: 0, how: [desk.terminals, seat] },
    { id: 'reader', now: filings * desk.pages * page, here: 0, how: [filings, desk.pages, page] },
    { id: 'testing', now: hours.testing * p.analyst, here: 0, how: [tests, desk.testing, p.analyst] },
    { id: 'reading', now: hours.reading * p.analyst, here: 0, how: [filings, desk.reading, p.analyst] },
    { id: 'power', now: 0, here: kwh * p.power, how: [kwh, p.power] },
  ];
  const sum = (key, some = lines) => some.reduce((s, l) => s + l[key], 0);
  const now = sum('now'), here = sum('here');
  if (!Number.isFinite(now + here)) return null;
  return { lines, now, here, saved: now - here, hours: hours.testing + hours.reading, tools: sum('now', lines.slice(0, 3)) };
});

export const over = calm(({ now, here }, years, rise) => {
  let grown = 0;
  for (let y = whole(years, 50); y !== 0; y--) grown += (1 + rise) ** (y - 1);
  return { now: now * grown, here: here * grown, saved: (now - here) * grown };
});
