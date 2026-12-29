// check-page.mjs — opens the built page in Chrome with every network request recorded, uses it as a stranger would, and
// fails on the first thing that is wrong. CI runs it on every push; the same script walks the live address. The record is
// Chrome's own network log, which sees every process: the page, its workers and the offline worker. Requests Chrome makes
// for itself carry no page as their origin, and are counted apart.
//   node scripts/check-page.mjs [https://… | nothing for this folder] [--phone] [--quick] [--out <file>]
import { writeFileSync, mkdirSync, readFileSync, readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join, resolve } from 'node:path';
import { open as openChrome, serve } from './chrome.mjs';
import { excel, word, ACCOUNTS } from '../test/kit.mjs';
import { entries, read as unzip } from '../vendor/seed-laptop/zip.mjs';
import { seal } from '../src/receipt.mjs';
import { sign } from '../src/receipt2.mjs';

const args = process.argv.slice(2), flag = (f) => args.includes(f), live = args.find((a) => /^https?:/.test(a)), phone = flag('--phone'), quick = flag('--quick'), out = args.includes('--out') ? args[args.indexOf('--out') + 1] : null;
const server = live ? null : await serve(process.cwd()), at = live || `${server.url}/index.html`, origin = new URL(at).origin, log = [], netlog = (home) => join(home, 'net.json');
const size = phone ? { width: 390, height: 844, scale: 2, mobile: true, touch: true } : { width: 1440, height: 900, scale: 1 }, chrome = await openChrome('walk', (home) => ({ args: ['--disable-gpu', `--log-net-log=${netlog(home)}`], width: size.width, height: size.height }));
const { home } = chrome, net = netlog(home), saves = join(home, 'saves'); mkdirSync(saves);

const step = (name, ok, more = '') => { log.push({ name, ok: Boolean(ok), more }); console.log(`${ok ? '  pass ' : '  FAIL '} ${name}${more ? `: ${more}` : ''}`); if (!ok) throw new Error(name); };
const files = () => readdirSync(saves).filter((f) => !f.endsWith('.crdownload')), t0 = Date.now(), since = () => ((Date.now() - t0) / 1000).toFixed(0);

/** requests(log) → every request the page, its workers or its offline worker started, from Chrome's own log of the network */
function requests(text) {
  const from = text.indexOf('"logEventTypes":') + 16, start = JSON.parse(text.slice(from, text.indexOf('}', from) + 1)).URL_REQUEST_START_JOB, all = new Map();
  for (const line of text.split('\n')) { if (!line.includes('"initiator"')) continue; let e; try { e = JSON.parse(line.trim().replace(/,$/, '')); } catch { continue; } if (e.type === start && e.params && e.params.url) all.set(e.source.id, [e.params.initiator, e.params.url]); }
  const mine = [...all.values()].filter(([by, url]) => by === origin || new URL(url).origin === origin);
  return { own: mine.length, away: mine.map(([, url]) => url).filter((url) => new URL(url).origin !== origin), chromes: all.size - mine.length };
}

let page = null;
const quit = async () => { if (page) { const p = page; page = null; await p.sleep(400); await Promise.race([p.send('Browser.close').catch(() => {}), new Promise((r) => setTimeout(r, 1500))]); await new Promise((r) => setTimeout(r, 2500)); } };   // asked, not killed, so that the network log is whole
try {
  const p = page = await chrome.page('about:blank', size);
  await p.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: saves }).catch(() => p.send('Page.setDownloadBehavior', { behavior: 'allow', downloadPath: saves }));
  await p.send('Page.navigate', { url: at });
  const drawn = async () => { const from = Date.now(); while (Date.now() - from < 30000) { if (await p.eval("(document.getElementById('spectrum') || {}).width > 300 && Boolean(globalThis.__sieve)").catch(() => false)) return ((Date.now() - from) / 1000).toFixed(1); await p.sleep(50); } return null; };
  const say = () => p.eval("document.getElementById('tell').innerText"), until = async (re, ms, name) => { const from = Date.now(); let s = ''; while (Date.now() - from < ms) { s = await say(); if (re.test(s)) return s; await p.sleep(200); } throw new Error(`${name}: after ${ms / 1000} s the page still says “${s}”`); };
  const hush = "document.getElementById('tell').textContent = ''";   // so that the next message read is the answer to what is done next
  const drop = (name, body) => p.eval(`(() => { ${hush}; const b = Uint8Array.from(atob('${Buffer.from(body).toString('base64')}'), (c) => c.charCodeAt(0)), d = new DataTransfer(); d.items.add(new File([b], ${JSON.stringify(name)})); dispatchEvent(new DragEvent('drop', { dataTransfer: d, bubbles: true, cancelable: true })); return 1; })()`);
  const pick = (id) => p.eval(`(() => { ${hush}; const e = document.getElementById('example'); e.value = '${id}'; e.dispatchEvent(new Event('change')); return 1; })()`), click = (id) => p.eval(`(${hush}, document.getElementById('${id}').click(), 1)`);
  const landed = async (want) => { const from = Date.now(); let f; while (!f && Date.now() - from < 60000) { await p.sleep(100); f = files().find((x) => x.endsWith(want)); } return f; };   // a download has its own name only once it is whole, and a busy machine takes its time over that
  const press = async (id, want) => {
    const off = await p.eval(`(() => { const b = document.getElementById('${id}'), was = b.disabled; b.click(); return was; })()`), from = Date.now(), f = await landed(want);
    step(`${id} saves a file`, f, f ? `${f}, in ${((Date.now() - from) / 1000).toFixed(1)} s` : `none in ${((Date.now() - from) / 1000).toFixed(0)} s; the button was ${off ? 'off' : 'on'}, the folder holds ${readdirSync(saves).join(', ') || 'nothing'}, the page said ${JSON.stringify(p.log.slice(-3))}`); return join(saves, f);
  };
  const word_ = () => p.eval("document.getElementById('word').innerText"), DONE = /copies tried in|Refused|Not read|Read in|verifies/;

  const open = await drawn(); step('the first screen has a verdict and a spectrum before anything is pressed', open !== null && /RISING|FALLING|OPEN|NO READ/.test(await word_()), `${await word_()}, drawn ${open} s after opening`);
  step('no sideways scroll', await p.eval('document.documentElement.scrollWidth <= innerWidth'));
  if (phone) { step('a phone gets the phone rung', await p.eval("__sieve.level.id === 'phone'")); await p.eval('__sieve.ready'); await pick('gb-power'); }
  const first = await until(/copies tried in/, 170000, 'the opening reading'); step('this machine makes the reading again, and it is the one the page shipped with', /The same receipt, digit for digit/.test(first), first);
  step('the calendar stands under the spectrum, and one hand of it kept its shape', await p.eval("document.querySelectorAll('#beats .hand').length === __sieve.S.receipt.pulse.hands.length && document.querySelectorAll('#beats .hand.live').length === 1 && document.querySelectorAll('#beats .hand.live .bars i').length === 24"), await p.eval("document.getElementById('beattitle').innerText"));
  await p.eval("document.querySelector('#beats .hand.live .bars i:nth-child(18)').dispatchEvent(new PointerEvent('pointerover', { bubbles: true })), 1"); step('a bar of it can be read', /17:00/.test(await p.eval("document.getElementById('beatsay').innerText")), await p.eval("document.getElementById('beatsay').innerText"));
  step('and it says how much of the promised size arrived', /\d+% of the promised size arrived/.test(await p.eval("document.getElementById('from').innerText")), await p.eval("document.getElementById('from').innerText"));

  const receipt = await press('save-receipt', 'receipt.json'), replay = await press('save-replay', '.sieve'); await press('save-png', '.png'); await press('save-csv', 'spectrum.csv'); const beats = await press('save-beat', 'when-it-moves.csv');
  step('the calendar saves with a line for every place on every hand', readFileSync(beats, 'utf8').trim().split('\n').length === 1 + await p.eval("document.querySelectorAll('#beats .bars i').length"));
  const checked = spawnSync(process.execPath, [resolve('verify.mjs'), receipt], { encoding: 'utf8' }); step('the saved receipt verifies offline', checked.status === 0, checked.stdout.trim().split('\n').pop());
  const whole = quick ? null : spawnSync(process.execPath, [resolve('verify.mjs'), receipt, resolve('data/series/gb-power.csv')], { encoding: 'utf8' }); if (whole) step('and the verifier repeats the whole reading from the data', whole.status === 0 && /same hash/.test(whole.stdout));
  const touched = JSON.parse(readFileSync(receipt, 'utf8')); touched.peaks[0].carried += 1; await drop('touched.json', JSON.stringify(touched)); step('a touched receipt is refused on the page', /does not verify/.test(await until(/verif/, 20000, 'a touched receipt')));
  await drop('relabelled.json', readFileSync(receipt, 'utf8').replace('ML-DSA-44', 'ML-DSA-54')); step('and so is one whose signature was given another name', /does not verify. signature/.test(await until(/verif/, 20000, 'a relabelled receipt')));
  const { signature: _s, receiptHash: _r, derivationHash: _d, ...made } = JSON.parse(readFileSync(receipt, 'utf8')); made.size.arrived = 1; await drop('forged.json', JSON.stringify(sign(seal(made), new Uint8Array(32).fill(7)), null, 1) + '\n'); step('and one whose size was made up, then sealed and signed again with another key', /does not verify. size/.test(await until(/verif/, 20000, 'a forged receipt')));
  await drop('receipt.json', readFileSync(receipt, 'utf8')); step('the untouched one is taken', /This receipt verifies/.test(await until(/This receipt verifies|Not read/, 20000, 'a receipt')));

  // a stranger's own files: made here, and nothing like the ones the page ships with
  const days = Array.from({ length: 400 }, (_, i) => new Date(Date.UTC(2025, 0, 1 + i)).toISOString().slice(0, 10)), level = (i) => (100 + 6 * Math.sin((2 * Math.PI * i) / 20) + 1.5 * Math.sin(i * i * 0.7)).toFixed(3), lives = "__sieve.S.receipt.peaks.some((x) => x.alive && Math.abs(x.period - 20) < 0.5)";
  await drop('mine.csv', `Date;Close\n${days.map((d, i) => `${d};${level(i)}`).join('\n')}`); const mine = await until(DONE, 170000, 'my own file'); step('my own semicolon file is read, and a planted 20-day cycle lives', /copies tried/.test(mine) && await p.eval(lives), await p.eval("document.getElementById('title').innerText"));
  await click('noise'); const noise = await until(/order destroyed|Not read/, 170000, 'noise'); step('fed noise, nothing lives and the lamp says NO READ', await word_() === 'NO READ' && await p.eval('__sieve.S.receipt.forward.alive === 0 && __sieve.S.receipt.pulse.hands.every((h) => !h.alive)'), noise.slice(0, 60));
  await drop('short.csv', `date,price\n${days.slice(0, 50).map((d, i) => `${d},${level(i)}`).join('\n')}`); await until(/Refused/, 20000, 'a short file'); step('fifty rows are refused, and it says how many it needs', /TOO SHORT/.test(await word_()) && /needs 128/.test(await p.eval("document.getElementById('why').innerText")));
  await drop('junk.csv', 'hello,world\nthis is,not data'); step('a file with nothing in it is refused in words', /Not read/.test(await until(/Not read/, 20000, 'junk')), await say());
  if (!quick) {
    const chosen = join(home, 'chosen.xlsx'); writeFileSync(chosen, excel(days.map((d, i) => [Date.parse(d) / 864e5 + 25569, level(i)]))); await p.send('DOM.enable'); const { root } = await p.send('DOM.getDocument'), { nodeId } = await p.send('DOM.querySelector', { nodeId: root.nodeId, selector: '#file' });
    await p.eval(`(${hush}, 1)`); await p.send('DOM.setFileInputFiles', { nodeId, files: [chosen] }); step('an Excel sheet picked with the button is read, its day numbers as dates, and the same cycle lives', /copies tried/.test(await until(DONE, 170000, 'an Excel sheet')) && await p.eval(lives), await p.eval("document.getElementById('from').innerText"));
    let price = 100; const ticks = Array.from({ length: 9000 }, (_, i) => { price += Math.sin(i * 1.7) * 0.02 + 0.03 * Math.sin((2 * Math.PI * i) / 300); return `${new Date(Date.UTC(2025, 5, 2, 8) + i * 1370 + ((i * 7919) % 900)).toISOString()},${price.toFixed(4)},${1 + (i * 31) % 40},${i % 3 ? 'B' : 'S'}`; });
    await drop('trades.csv', `time,price,size,side\n${ticks.join('\n')}`); step('nine thousand ticks are made into bars and read', /copies tried/.test(await until(DONE, 170000, 'ticks')) && await p.eval('__sieve.S.receipt.series.volume !== null'), await p.eval("document.getElementById('from').innerText"));
    await drop('traded.csv', `day,volume\n${days.map((d, i) => `${d},${level(i)}`).join('\n')}`); step('a file of nothing but amounts is read as what it is about', /copies tried/.test(await until(DONE, 170000, 'amounts')) && await p.eval(lives) && await p.eval("__sieve.S.receipt.series.column === 'volume'"), await p.eval("document.getElementById('title').innerText"));
    await pick('gb-trades'); step('a real trade tape goes in whole, and is read minute by minute', /copies tried/.test(await until(DONE, 290000, 'the tape')) && await p.eval('__sieve.S.receipt.series.volume !== null'), `${await p.eval("document.getElementById('picked').innerText")}: ${await p.eval("document.getElementById('title').innerText")}, ${await p.eval("document.getElementById('beattitle').innerText")}`);
    await drop('accounts.docx', word(ACCOUNTS)); step('a Word filing is read', /Read in/.test(await until(/Read in|Not read/, 60000, 'a Word filing')) && await word_() === 'RISING', await word_());
    await drop('accounts.html', `<html><body>${ACCOUNTS.map((x) => (typeof x === 'string' ? `<p>${x}</p>` : `<table><tr>${x.map((c) => `<td>${c}</td>`).join('')}</tr></table>`)).join('')}</body></html>`); step('and the same filing saved as a web page says the same', /Read in/.test(await until(/Read in|Not read/, 60000, 'a web filing')) && await word_() === 'RISING');
    // British accounts as Companies House gives them out: every cell a block of its own, a bracket and its figure apart, a tag round each figure, and a second table for one part of the company
    const cell = (x) => `<td><p>${x}</p></td>`, row = (...x) => `<tr>${x.map(cell).join('')}</tr>`, tag = (x) => `<span>(</span><ix:nonFraction name="uk-core:Creditors" contextRef="now" unitRef="GBP" format="ixt:numdotdecimal">${x}</ix:nonFraction> <span>)</span>`;
    await drop('small.xhtml', `<?xml version="1.0" encoding="UTF-8"?><html xmlns="http://www.w3.org/1999/xhtml" xmlns:ix="http://www.xbrl.org/2013/inlineXBRL"><head><title>Accounts</title></head><body><div style="display:none"><ix:header>Turnover 9 9</ix:header></div><h2>Balance sheet as at 5 April 2026</h2><table>${row('', 'Notes', '5.4.26', '5.4.25')}${row('Current assets', '4', '9,100', '8,400')}${row('Creditors: amounts falling due within one year', '5', tag('1,200'), tag('1,500'))}${row('Net assets', '', '7,900', '6,900')}</table></body></html>`);
    step('British accounts as they are filed are read, brackets, short dates and all', /Read in/.test(await until(/Read in|Not read/, 60000, 'British accounts')) && await p.eval("JSON.stringify(__sieve.S.receipt.lines.map((l) => [l.what, l.now, l.before])) === JSON.stringify([['what is owed within a year', -1200, -1500], ['what is owned outright', 7900, 6900]])"), await p.eval("__sieve.S.receipt.lines.map((l) => `${l.what} ${l.now} ${l.before}`).join(', ')"));
    await pick('fdic-2024'); step('a real filing is read, line by line', /Read in/.test(await until(/Read in|Not read/, 90000, 'the filing')) && await p.eval('__sieve.S.receipt.lines.length > 3'), `${await word_()} from ${await p.eval('__sieve.S.receipt.lines.length')} lines of ${await p.eval('__sieve.S.receipt.pages.count')} pages`);
    // a folder let go on the page, as an analyst would: one file in it cannot be read, one is too short, and one lies a folder further down
    const pack = join(home, 'this week'), deeper = join(pack, 'more'), csvOf = (n, k) => `Date;Close\n${days.slice(0, n).map((d, i) => `${d};${(level(i) * k).toFixed(3)}`).join('\n')}`; mkdirSync(deeper, { recursive: true });
    for (const [f, body] of [[join(pack, 'accounts.docx'), word(ACCOUNTS)], [join(pack, 'junk.csv'), 'hello,world\nthis is,not data'], [join(pack, '.DS_Store'), 'x'], [join(pack, 'series 2.csv'), csvOf(400, 1)], [join(pack, 'series 10.csv'), csvOf(400, 3)], [join(deeper, 'short.csv'), csvOf(50, 1)]]) writeFileSync(f, body);
    const choose = async (list) => { const { root } = await p.send('DOM.getDocument'), { nodeId } = await p.send('DOM.querySelector', { nodeId: root.nodeId, selector: '#file' }); await p.eval(`(${hush}, 1)`); await p.send('DOM.setFileInputFiles', { nodeId, files: list }); };
    const let_go = async (path) => { await p.eval(`(${hush}, scrollTo(0, 0), 1)`); for (const type of ['dragEnter', 'dragOver', 'drop']) await p.send('Input.dispatchDragEvent', { type, x: 400, y: 400, data: { items: [], files: [path], dragOperationsMask: 1 } }); };
    const chips = () => p.eval("[...document.querySelectorAll('.tray-file')].map((c) => c.innerText.replace(/\\s+/g, ' '))"), act = (what) => p.eval(`document.querySelector('#tray [data-do="${what}"]').click(), 1`), chip = (name) => p.eval(`[...document.querySelectorAll('.tray-file')].find((c) => c.title === ${JSON.stringify(name)}).click(), 1`), over = /read, one after another/;
    if (phone) await choose([join(pack, 'accounts.docx'), join(pack, 'junk.csv'), join(pack, 'series 2.csv'), join(pack, 'series 10.csv'), join(deeper, 'short.csv')]); else await let_go(pack);
    for (let i = 0; i < 1500 && !(await p.eval("[...document.querySelectorAll('.tray-file.reading')].some((c) => c.title === 'series 10.csv')")); i++) await p.sleep(100);
    await chip('series 2.csv'); await p.sleep(400); step('a finished one can be looked at while the rest wait', await p.eval("__sieve.S.receipt.file.name === 'series 2.csv' && document.getElementById('from').innerText.includes('series 2.csv') && /Read the other 2/.test(document.querySelector('.tray-do').innerText)") && await p.eval(lives));
    await act('onward'); await until(over, 170000, 'the rest of the folder'); const seen = (await chips()).join(' | '); step('a folder is read file by file, the unreadable one named', /^accounts\.docx RISING · \d+ lines \| junk\.csv not read \| series 2\.csv \w+( \w+)? · [1-9] of \d+ live \| series 10\.csv \w+( \w+)? · [1-9] of \d+ live \| short\.csv TOO SHORT · 49 moves$/.test(seen), seen);
    await chip('junk.csv'); step('a press on it gives the reason', /^Not read: ./.test(await say()), await say());
    await chip('series 10.csv'); for (let i = 0; i < 40 && await p.eval("document.getElementById('noise').disabled"); i++) await p.sleep(100); step('and a press on a reading brings it back, with its data', await p.eval("__sieve.S.receipt.file.name === 'series 10.csv' && !document.getElementById('noise').disabled && !document.getElementById('save-receipt').disabled"));
    await act('all'); const bundle = await landed('.zip'), box = new Uint8Array(readFileSync(join(saves, bundle || 'none'))), found = entries(box), opened = join(home, 'opened'); mkdirSync(join(opened, 'receipts'), { recursive: true });
    for (const e of found.entries || []) writeFileSync(join(opened, e.name), (await unzip(box, e, () => null)).bytes);
    const inside = (found.entries || []).map((e) => e.name), told = readFileSync(join(opened, 'summary.csv'), 'utf8').trim().split('\n'), good = inside.filter((f) => f.startsWith('receipts/')).map((f) => spawnSync(process.execPath, [join(opened, 'verify.mjs'), join(opened, f)], { encoding: 'utf8' }).status);
    step('save all gives one zip: a table, the verifier, and receipts that verify with it', found.ok && told.length === 6 && good.length === 4 && good.every((s) => s === 0), `${inside.join(', ')}`);
    // an auditor gets the receipts back, and one of them has been touched
    await act('clear'); step('clear puts the tray away', await p.eval("!document.getElementById('tray').classList.contains('on') && !document.querySelector('.tray-file')"));
    const paper = inside.filter((f) => f.startsWith('receipts/')).map((f) => join(opened, f)), bent = JSON.parse(readFileSync(paper[1], 'utf8')); bent.dial.sigma = 0.45; writeFileSync(paper[1], JSON.stringify(bent, null, 1) + '\n');
    await choose(paper); await until(over, 60000, 'a folder of receipts'); const audit = await chips(); step('a folder of receipts is checked one by one, and the touched one stands out', audit.length === 4 && audit.filter((c) => /not read/.test(c)).length === 1 && /not read/.test(audit[1]), audit.join(' | ')); await act('clear');
  }

  // three series asked for in one breath, and noise pressed twice: the last thing asked for is the thing on the screen
  await p.eval(`(() => { ${hush}; const e = document.getElementById('example'); for (const id of ['us-payrolls', 'gb-power', 'frost-deposits']) { e.value = id; e.dispatchEvent(new Event('change')); } return 1; })()`); await until(DONE, 170000, 'three at once'); await p.sleep(1500);
  step('asked for three series at once, the last one is the one shown', await p.eval("__sieve.S.receipt.file.name === 'frost-deposits.csv' && document.getElementById('from').innerText.includes('frost-deposits.csv')"));
  await p.eval(`(${hush}, document.getElementById('noise').click(), document.getElementById('noise').click(), 1)`); await until(/order destroyed|Not read/, 170000, 'noise twice'); await p.sleep(800); step('noise pressed twice gives one answer', await p.eval("__sieve.S.busy === false && __sieve.S.receipt.file.shuffled > 0"));
  if (!phone) for (const [id, whose] of [['jpmorgan-deposits', 'round one’s'], ['usbank-deposits', 'round two’s'], ['pnc-deposits', 'the third']]) { if (await p.eval(`Boolean(document.querySelector('[data-open="${id}"]'))`)) await p.eval(`(${hush}, document.querySelector('[data-open="${id}"]').click(), 1)`); else await pick(id); const sealed = await until(DONE, 170000, 'a sealed series'); step(`a series of ${whose} sealed run, read here, gives the receipt that run made`, /digit for digit/.test(sealed) && sealed.includes(`${whose} sealed run made`), sealed); }

  // the dial by hand, the bars, the rest of the page
  await drop('mine.csv', `Date;Close\n${days.map((d, i) => `${d};${level(i)}`).join('\n')}`); await until(DONE, 170000, 'my own file again'); await p.eval(`(${hush}, [...document.querySelectorAll('.stop')].find((b) => !b.classList.contains('set')).click(), 1)`); await until(/held by hand/, 170000, 'the dial by hand'); step('a dial held by hand is shown and cannot be saved as a receipt', await p.eval("document.getElementById('save-receipt').disabled && !__sieve.S.receipt.signature"));
  await p.eval("document.getElementById('time').focus(), document.getElementById('time').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true })), 1"); step('each later bar has its own receipt', /its own receipt [0-9a-f]{12}/.test(await p.eval("document.getElementById('bar').innerText")));
  await p.eval("document.getElementById('again').click(), 1"); for (let i = 0; i < 60 && !/come out/.test(await p.eval("document.getElementById('againsay').textContent")); i++) await p.sleep(200); step('every ruling of all five sealed runs comes out the same from its record', /All eighteen come out the same.*round one’s thirteen, the third run’s six, the fourth’s five and the fifth’s six/.test(await p.eval("document.getElementById('againsay').textContent")));
  await p.eval("document.getElementById('duel').click(), 1"); for (let i = 0; i < 100 && !/On this machine/.test(await p.eval("document.getElementById('duelsay').textContent")); i++) await p.sleep(200); step('the win and the loss both run here', /better.*0\.0063 against 0\.0048/.test(await p.eval("document.getElementById('duelsay').textContent")));
  const was = await p.eval("document.getElementById('costnow').textContent"); await p.eval("(() => { const i = document.querySelector('[data-desk=seats]'); i.value = 12; i.dispatchEvent(new Event('input', { bubbles: true })); return 1; })()"); step('the cost case follows the desk', await p.eval("document.getElementById('costnow').textContent") !== was);
  await press('save-cost', 'cost.csv');
  for (const id of await p.eval("[...document.querySelectorAll('details.honest')].map((d) => d.id)")) await p.eval(`location.hash = '#${id}', 1`); await p.sleep(400); step('every expander opens from its own address', await p.eval("[...document.querySelectorAll('details.honest')].every((d) => d.open)")); step('still no sideways scroll with everything open', await p.eval('document.documentElement.scrollWidth <= innerWidth'));

  // offline, as somebody who has been here before
  await p.eval('navigator.serviceWorker.ready.then(() => 1)', 90000); await p.offline(true); await p.send('Page.navigate', { url: at }); await p.sleep(300); const back = await drawn(); step('with the network off the page opens', back !== null && /RISING|FALLING|OPEN|NO READ/.test(await word_()), `drawn ${back} s after opening`); await p.eval('__sieve.ready.then(() => 1, () => 1)', 1000).catch(() => {});
  await drop('mine.csv', `Date;Close\n${days.map((d, i) => `${d};${level(i)}`).join('\n')}`); step('and reads a new file', /copies tried/.test(await until(DONE, 170000, 'offline'))); await p.offline(false);

  // a leak tried on purpose: the page's own policy has to refuse it before it is a request at all
  step('the browser refuses a request to anywhere else', /^refused/.test(await p.eval("fetch('https://example.com/leak').then(() => 'got out', () => 'refused')")));
  const wrong = p.log.filter((l) => l.kind === 'error' && !/ERR_INTERNET_DISCONNECTED|net::ERR_FAILED|example\.com\/leak/.test(l.text)); step('nothing in the console but the two lines about what was tried on purpose: the network off, and the leak', wrong.length === 0, wrong.map((l) => l.text).join(' | ').slice(0, 400));
  await quit();
  const { own, away, chromes } = requests(readFileSync(net, 'utf8')); step('the network log holds no request to anywhere but this address', away.length === 0 && own > 20, away.length ? away.join(' ') : `${own} requests by the page and its workers, every one to ${new URL(at).host}; ${chromes} by Chrome for itself`);
  console.log(`\nall ${log.length} steps passed on ${at}, ${phone ? 'as a phone' : 'as a laptop'}, in ${since()} s`);
} catch (e) { console.error(`\nFAILED after ${log.filter((l) => l.ok).length} steps: ${e.message}`); process.exitCode = 1; } finally {
  if (out) writeFileSync(out, JSON.stringify({ at: live ? at : 'this folder', as: phone ? 'phone' : 'laptop', when: new Date().toISOString().slice(0, 10), passed: process.exitCode !== 1, steps: log }, null, 1) + '\n');
  await quit(); await chrome.close(); if (server) server.close();
}
