// Looks at the game in a real browser, for people and for tests.
//   npm run look -- http://localhost:8080 --keys "enter,wait:500,d:2000,s+d:800,1" --out build/look/walk.png
//   --engine chromium|firefox|webkit   --size 1280x720   --dpr 2   --touch   --wait 1000 (before the first key)   --window (to look on)
// A key is pressed, or with ":" and milliseconds held; "wait" does nothing for as long; "tap:x:y" touches or clicks a place; "shot:file.png" takes a picture on the way.
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url'; import * as playwright from 'playwright-core';
const NAMES = { enter: 'Enter', space: 'Space', escape: 'Escape', left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown', tab: 'Tab' };
// Drawn by the real card where Chromium lets us; Firefox and WebKit choose for themselves.
const ARGS = { chromium: ['--ignore-gpu-blocklist', '--enable-gpu', ...(process.platform === 'darwin' ? ['--use-angle=metal'] : [])] };

/** Sound runs, but nobody has to hear it. Its clock may stand still where no loudspeaker answers; Chromium imitates one. */
function silence() {
  const { get } = Object.getOwnPropertyDescriptor(BaseAudioContext.prototype, 'destination'), mute = new WeakMap();
  Object.defineProperty(BaseAudioContext.prototype, 'destination', { get() { if (!mute.has(this)) { const g = this.createGain(); g.gain.value = 0; g.connect(get.call(this)); mute.set(this, g); } return mute.get(this); } });
}

/** Opens a page: `{ page, context, browser, errors, keys, shot, close }`. `errors` collects what the console complains about. */
export async function open(url, { engine = 'chromium', size = '1280x720', dpr = 1, touch = false, window = false, wait = 1000 } = {}) {
  const [width, height] = size.split('x').map(Number), home = engine === 'firefox' && path.resolve(import.meta.dirname, '../build/firefox'); // Firefox does not start on a Mac where it has never been opened, unless its home is elsewhere
  if (home) fs.mkdirSync(home, { recursive: true });
  const browser = await playwright[engine].launch({ headless: !window, args: [...(ARGS[engine] ?? []), ...(engine === 'chromium' && !window ? ['--disable-audio-output'] : [])], ...(engine === 'chromium' && { channel: 'chromium' }), ...(home && { env: { ...process.env, CFFIXED_USER_HOME: home } }) });
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: dpr, hasTouch: touch, ...(engine !== 'firefox' && { isMobile: touch }) }), page = await context.newPage(), errors = [];
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) errors.push(`${m.type()}: ${m.text()}`); }); page.on('pageerror', (e) => errors.push(`thrown: ${e.stack || e.message}`));
  if (!window) await page.addInitScript(silence); await page.goto(url); await page.waitForTimeout(wait);
  const shot = async (file) => { fs.mkdirSync(path.dirname(path.resolve(file)), { recursive: true }); await page.screenshot({ path: file }); };
  async function keys(list) {
    for (const step of list.split(',').map((s) => s.trim()).filter(Boolean)) {
      const [what, n, m] = step.split(':'); if (what === 'wait') { await page.waitForTimeout(+n); continue; } if (what === 'shot') { await shot(step.slice(5)); continue; } if (what === 'tap') { await (touch ? page.touchscreen.tap(+n, +m) : page.mouse.click(+n, +m)); continue; }
      const all = what.split('+').map((k) => NAMES[k] ?? k); for (const k of all) await page.keyboard.down(k); await page.waitForTimeout(+(n ?? 30)); for (const k of all) await page.keyboard.up(k);
    }
  }
  return { page, context, browser, errors, keys, shot, close: () => browser.close() };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2), take = (name, or) => { const i = args.indexOf('--' + name); return i < 0 ? or : args.splice(i, 2)[1]; }, flag = (name) => { const i = args.indexOf('--' + name); return i >= 0 && !!args.splice(i, 1); };
  const how = { engine: take('engine', 'chromium'), size: take('size', '1280x720'), dpr: +take('dpr', 1), wait: +take('wait', 1000), touch: flag('touch'), window: flag('window') }, list = take('keys', ''), out = take('out', 'build/look/page.png');
  if (!args[0]) { console.error('npm run look -- <url> [--engine chromium|firefox|webkit] [--size 1280x720] [--dpr 1] [--touch] [--wait 1000] [--keys "enter,d:2000"] [--out file.png] [--window]'); process.exit(2); }
  const b = await open(args[0], how); await b.keys(list); await b.shot(out); await b.close(); console.log(out); for (const e of b.errors) console.log(e); process.exitCode = b.errors.length ? 1 : 0;
}
