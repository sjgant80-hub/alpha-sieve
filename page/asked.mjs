// asked.mjs — what seven roles asked on reading the page cold, and the answers. What can be counted comes from a record: the
// steadiness of the answers (data/steady.json), the lamp and the next move (data/lamp.json), the textbook's own test
// (data/textbook.json), stitched futures (data/rolls.json).
import * as T from './tell.mjs';
import { SPOKEN } from './names.mjs';
import { counts, pct, totals } from './fourth.mjs';

const many = (x) => Number(x).toLocaleString('en-GB'), cap = (s) => s[0].toUpperCase() + s.slice(1), named = (ids) => T.and(ids.map((id) => SPOKEN[id]));
const say = (q, a) => `<p><b>“${q}”</b> ${a}</p>`;

/** still(steady) → how many of the series never changed their answer in their last bars */
export const still = (s) => s.series.filter((x) => x.cycle.turns + x.rhythm.turns === 0).length;

export const asked = (d, { cycles, rhythms, tries, noises }) => {
  const { steady: s, textbook: t, lamp, rolls, fourth, fifth } = d, uk = counts(fourth.run.uk), us = counts(fourth.run.us), [ukp, usp] = [fifth.run.uk, fifth.run.us].map(totals), roll = (step) => rolls.steps.find((x) => x.step === step), more = t.own - t.series.filter((x) => x.yes && x.own > 0).length, gone = t.series.filter((x) => x.yes && !x.back).map((x) => x.id), also = t.series.filter((x) => !x.yes && x.own > 0).map((x) => x.id);
  return `
  <p>A language model that had never seen this page read it from the top in seven roles; nobody from outside took part. These are the questions it came back with that the page did not answer yet.</p>
  <h3>The trader</h3>
  ${say('Did it make money?', 'It was never traded, and no profit is claimed. It says whether a cycle came back, and how much of the later window’s movement it foretold. Set that share against your own costs.')}
  ${say('How often is the lamp right?', `We took all ${lamp.series.length} sealed series as they stood at each of their last ${s.back} bars, and looked at the move that came next. The lamp said RISING or FALLING at ${lamp.lit} of those ${lamp.read} readings, and the next move went its way ${lamp.right} times: ${Math.round((100 * lamp.right) / lamp.lit)}%. To say every time whichever way most moves had gone until then was right ${lamp.usual} times, and a coin would be right ${lamp.lit / 2}. The rule was <a href="scripts/lamp.mjs">published before the count</a>; no number was predicted. <a href="data/lamp.json">Every reading</a>.`)}
  ${say('When is a cycle next due to turn?', 'It says which way for the next move and no further, because that is as far as it has been tried. Drag along the later chart to see what it said at each bar.')}
  ${say('How often will it fool me?', `Noise raised ${T.count(cycles)} cycles and ${T.count(rhythms)} rhythms in ${many(tries)} tries. That is about one file of pure noise in ${Math.round(noises / (cycles + rhythms))}.`)}
  ${say('My futures history is stitched from contracts.', `Load it back-adjusted. A jump left in at each roll comes round with the calendar, and the instrument finds it, as it should. We made ${roll(0).of} daily histories moved by chance alone and rolled them every month. Back-adjusted, it found something in ${T.count(roll(0).found)}. With a jump of two usual moves left in at each roll, it found the day of the month in ${roll(2).rhythm === roll(2).of ? `all ${roll(2).of}` : `${roll(2).rhythm} of ${roll(2).of}`}. <a href="data/rolls.json">Every one of them</a>.`)}
  ${say('My price goes below zero.', 'Then its moves are differences and not log returns, and the receipt says which was used. You can say it yourself, under the buttons.')}
  ${say('I have four hundred series.', 'Read them where they are, with no browser: <code>node verify.mjs --read folder --out results</code>. The same rules, one signed receipt for each file, and one table of them all.')}
  <h3>The risk officer</h3>
  ${say('Does the answer flip from one day to the next?', `We read all ${s.series.length} sealed series again as they stood at each of their last ${s.back} bars: ${many(s.steps)} steps. Whether a cycle lives changed at ${s.cycle.turns}, in ${named(s.cycle.changed)}. Whether a rhythm does changed at ${s.rhythm.turns}, in ${named(s.rhythm.changed)}. The other ${still(s)} never changed. <a href="data/steady.json">Every reading</a>.`)}
  ${say('Who sets the risk reader’s limits?', `Your own series does, in the earlier window. There are three: how far it stands below its high of the last ${8 * d.run.rules.flow} moves, how far above its low, and how rough its last ${d.run.rules.flow} moves were. Each limit is the level that ${100 * d.run.rules.limit}% of the earlier window’s bars kept within. That share is one of the sealed rules, so it is not a setting.`)}
  ${say('When was this reading made?', 'A receipt carries no clock, because a clock on the maker’s own machine proves nothing. To prove the day, send the receipt’s hash, 64 letters and digits, to something that keeps dates: a mailbox or your own records system. Nothing of your series can be read from it.')}
  ${say('Whose receipt is it?', 'It carries the print of the key that signed it. Keep a list of whose print is whose, and <code>--signer</code> makes the verifier insist on one.')}
  ${say('Who outside has validated it?', 'Nobody yet: it has been public since 28 December 2026. Everything a validator needs is public too: the sealed claims, the records, the data, the tests, and a verifier that repeats any reading.')}
  <h3>The CTO</h3>
  ${say('Has it had a penetration test?', 'Not by an outside firm. There is no server to test. What there is to attack is these files, which anyone can read, under a policy that has the browser refuse every other address.')}
  ${say('Who is behind it?', '<a href="https://www.ai-nativesolutions.com">AI Native Solutions</a> supplies it. The contracting party, support and terms are named in each deployment’s agreement. The code is MIT, so it runs on without us.')}
  <h3>The compliance lead</h3>
  ${say('Is a reading an investment recommendation?', 'Not when you make it for your own desk. In UK MAR a recommendation is information “intended for distribution channels or for the public” (<a href="https://www.legislation.gov.uk/eur/2014/596/article/3">Article 3(1)(35)</a>). If you publish a view that rests on a reading, <a href="https://www.legislation.gov.uk/eur/2014/596/article/20">Article 20</a> asks you to present it objectively and to disclose your interests.')}
  ${say('Could somebody keep only the good readings?', 'Have the folder read in one go. The table that comes with the receipts names every file in it, the refused and the unread ones too.')}
  ${say('How long are receipts kept?', 'As long as your own archive keeps them. Nothing is held here, so there is nothing here to ask for.')}
  <h3>The CFO</h3>
  ${say('Which seats may I count?', 'Only those kept for this work and nothing else. A MATLAB seat or a terminal somebody also needs for other work stays on the bill: put 0 in its box.')}
  ${say('Who else uses it?', 'It is new, and no customer is named here. What stands in for a reference is the public record: every prediction, every run and every failure.')}
  <h3>The econometrician</h3>
  ${say('What exactly is the height a cycle carried?', 'Fit a wave of that period to the earlier window by least squares, set its size to one, and run it on. Multiply it by the later window’s tapered moves, and add up. Square the sum and keep its sign. Divide by the sum of the squares of those tapered moves, then by the median height of their spectrum in the octave around that frequency. 1 is background.')}
  ${say('And trends, and unit roots?', 'It reads moves, not levels: log returns, or differences where a series goes below zero and remembers its level. Each window’s own mean is taken out. The slowest cycle tried comes round four times in a window, so a trend cannot pass for one.')}
  ${say('Why not simply use Fisher’s test?', `Fisher’s test asks whether the tallest peak of one window is too tall for white noise. We ran it, at 1%, on the earlier window of all ${t.series.length} sealed series, after the runs. It said yes to ${T.count(t.said)}, and ${T.count(t.back)} of those waves came back${gone.length ? `: ${named(gone)} did not` : ''}. The instrument had a living cycle in ${t.series.every((x) => !x.yes || x.own > 0) ? `all ${T.count(t.said)}` : `${T.count(t.series.filter((x) => x.yes && x.own > 0).length)} of them`} and in ${T.count(also.length)} more: ${named(also)}. <a href="data/textbook.json">Each of them</a>.`)}
  <h3>The analyst</h3>
  ${say('How far can I trust the lines it pulls out?', `On every British filing of one day, ${pct(uk.right, uk.judged)} of the lines a tag can judge were what it says. On every American annual report of one day, ${pct(us.right, us.judged)}. Both were web pages. Two other days’ filings were printed to PDF and read off the paper: ${pct(ukp.right, ukp.judged)} and ${pct(usp.right, usp.judged)}${fifth.run.rulings.find((x) => x.id === 26).verdict === 'MET' ? '' : ', and the American bar was 97%: <a href="#failed">why it fell short</a>'}. Each line comes with its page or its row, so you can look. <a href="#fourth">The fourth run</a> and <a href="#fifth">the fifth</a>.`)}
  ${say('And the units, the currency, the group?', `A figure is taken as it is printed, in the statement’s own unit and currency. Only this year against last year counts, and both stand in the same one. It goes for the group’s figures: a line whose tag belongs to one company or segment inside it was counted as wrong.`)}
  ${say('What does RISING say about a company?', 'That each of its three statements has a line that improved on last year, and at least one of them has none that went the other way. A cost or a debt that grew has gone the other way. It compares two years, line by line, and forecasts nothing.')}
  ${say('Why is nearly every small company NO READ?', 'Most of them file a balance sheet and nothing else. That feeds one reader of three, and a verdict needs all three. The lines are still yours: save them as CSV.')}`;
};
