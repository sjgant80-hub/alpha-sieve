// chrome.mjs — the borrowed Chrome driver, kept tidy. The driver kills Chrome from outside, then gives up deleting its
// throwaway profile while Chrome still holds it, which left some 40 MB in the temporary folder at every run. Here the profile
// lands in a folder of its own, Chrome is asked to close by itself, and close() waits until the folder is gone. Chrome is also
// told to fetch nothing for itself: a component still on its way when it closes stays with Windows' transfer service, and
// that holds the folder open too.
//   open(name, options | (home) => options)   → { page, close, home }
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openChrome, serve } from '../vendor/konomi-colony/scripts/chrome.mjs';
export { serve };

const QUIET = ['--disable-component-update', '--disable-features=OptimizationGuideModelDownloading,OptimizationHintsFetching,OptimizationTargetPrediction,OptimizationHints'], KEYS = ['TEMP', 'TMP', 'TMPDIR'];
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
/** sweep(home, seconds) → true once the folder is gone, false if something still holds it after that long */
const sweep = async (home, seconds) => { for (const end = Date.now() + 1000 * seconds; ;) { try { rmSync(home, { recursive: true, force: true }); return true; } catch { if (Date.now() > end) return false; await wait(300); } } };
/** ask(home) → Chrome told to close, at the address it wrote into its own profile; nothing to do if it has gone already */
async function ask(home) {
  try {
    const [port, path] = readFileSync(join(home, readdirSync(home).find((f) => f.startsWith('kc-chrome-')), 'DevToolsActivePort'), 'utf8').split('\n'), line = new WebSocket(`ws://127.0.0.1:${port}${path.trim()}`);
    await new Promise((done) => { const t = setTimeout(done, 8000); line.onopen = () => line.send('{"id":1,"method":"Browser.close"}'); line.onclose = line.onerror = () => { clearTimeout(t); done(); }; });
  } catch { /* no profile, or no Chrome: the sweep will tell */ }
}

export async function open(name, options = {}) {
  const home = mkdtempSync(join(tmpdir(), `alpha-sieve-${name}-`)), was = KEYS.map((k) => process.env[k]);
  let chrome;
  try {
    const own = typeof options === 'function' ? options(home) : options;
    for (const k of KEYS) process.env[k] = home;   // the driver makes its folder and starts Chrome before it first waits, so this need not outlast the call
    const started = openChrome({ ...own, args: [...QUIET, ...(own.args || [])] });
    KEYS.forEach((k, i) => { if (was[i] === undefined) delete process.env[k]; else process.env[k] = was[i]; });
    chrome = await started;
  } catch (e) { await sweep(home, 20); throw e; }
  return { page: chrome.page, home, close: async () => { await ask(home); if (!(await sweep(home, 30))) { await chrome.close(); if (!(await sweep(home, 60))) console.error(`left behind: ${home}`); } } };
}
