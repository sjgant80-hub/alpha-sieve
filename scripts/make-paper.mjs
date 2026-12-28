// make-paper.mjs — prints the write-up and the brochure with Chrome, from the same records as the page.
//   node scripts/make-paper.mjs            paper/alpha-sieve-paper.pdf and paper/alpha-sieve-brochure.pdf
//   then node scripts/make-page.mjs        the offline worker keeps them, so it is built after them
import { mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { gather } from './make-page.mjs';
import { paper, brochure } from '../page/paper.mjs';
import { openChrome, serve } from '../vendor/konomi-colony/scripts/chrome.mjs';

const d = gather(), server = await serve(process.cwd()), chrome = await openChrome({ args: ['--disable-gpu'] });
mkdirSync('paper', { recursive: true });
try {
  for (const [name, html] of [['paper', paper(d)], ['brochure', brochure(d)]]) {
    const at = `paper/alpha-sieve-${name}.html`; writeFileSync(at, html);
    const p = await chrome.page(`${server.url}/${at}`); await p.eval('document.fonts.ready.then(() => 1)'); await p.sleep(300);
    await p.pdf(`paper/alpha-sieve-${name}.pdf`, { displayHeaderFooter: true, headerTemplate: '<span></span>', footerTemplate: `<div style="width:100%;font:7px monospace;color:#6f8698;padding:0 17mm;display:flex;justify-content:space-between"><span>Alpha Sieve, round 1</span><span><span class="pageNumber"></span> of <span class="totalPages"></span></span></div>` });
    rmSync(at); console.log(`paper/alpha-sieve-${name}.pdf`);
  }
} finally { await chrome.close(); server.close(); }
