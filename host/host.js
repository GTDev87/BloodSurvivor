// Opens the page around web.wasm: docs/SEAMS.md says what goes over the border.
/* global program */ // index.html asks for web.wasm before anything else. WebKit would load a <link rel=preload> twice
import { bytes, call, floats, load, onBroken, start, text } from './wasm.js'; import { fit } from './view.js'; import { open } from './gl.js'; import { sizeStick, steer } from './input.js'; import { connect, hurry, link, send } from './link.js'; import { heard, music, play, shown } from './sound.js';
const root = document.documentElement, canvas = document.getElementById('view'), at = (p, n) => (n ? document.getElementById(text(p, n)) : root);
const kept = (key, value) => { try { if (value === undefined) return localStorage.getItem('bloodsurvivor.' + key) ?? ''; localStorage.setItem('bloodsurvivor.' + key, value); } catch { return ''; } }; // forbidden in some private windows
const put = (el, name, value) => el.style.setProperty(name.startsWith('--') ? name : '--' + name, value);

/** A number that belongs to this tab and outlives a reload: with it the server lets a hunter go on. */
function token() {
  let n = 0; try { n = +sessionStorage.getItem('bloodsurvivor.token') >>> 0; } catch { /* forbidden */ } while (!n) [n] = crypto.getRandomValues(new Uint32Array(1));
  try { sessionStorage.setItem('bloodsurvivor.token', n); } catch { /* forbidden */ } return n;
}

/** Milliseconds from the last midnight here to the moment from which the browser counts: some achievements go by the clock on the wall. */
function midnight() { const d = new Date(); return ((d.getHours() * 60 + d.getMinutes()) * 60 + d.getSeconds()) * 1000 - performance.now(); }

/** Says in plain words that something is wrong. */
function say(words, again) {
  const box = document.getElementById('notice'); box.hidden = false; document.getElementById('opening')?.remove(); box.replaceChildren(Object.assign(document.createElement('p'), { textContent: words }));
  if (again) box.append(Object.assign(document.createElement('button'), { textContent: again, onclick: () => location.reload() }));
}

let gl = null, view = null, last = 0;
const imports = {
  js_atlas(p, n, side) { const pixels = bytes(p, n); gl.atlas(pixels, side); icons(pixels.slice(), side); },
  js_draw(p, n, q, m, r, l) { gl.draw(floats(p, n), floats(q, m), floats(r, l), last); },
  js_html(p, n, q, m) {
    const el = at(p, n); if (!el) return; const f = document.activeElement, typed = f instanceof HTMLInputElement && [f.value, f.selectionStart, f.selectionEnd], mine = f !== document.body && el.contains(f) && (f.dataset.do ? `[data-do="${CSS.escape(f.dataset.do)}"]` : f.tagName);
    el.innerHTML = text(q, m); const next = mine && el.querySelector(mine); if (!next) return; // whoever is typing or has come with Tab stays there
    next.focus({ preventScroll: true }); if (typed) { next.value = typed[0]; next.setSelectionRange(typed[1], typed[2]); }
  },
  js_text(p, n, q, m) { const el = at(p, n), t = text(q, m); if (el && el.textContent !== t) el.textContent = t; },
  js_class(p, n, q, m, on) { at(p, n)?.classList.toggle(text(q, m), !!on); },
  js_var(p, n, q, m, value) { const el = at(p, n); if (el) put(el, text(q, m), +value.toFixed(4)); },
  js_sound(p, n, volume, pan, pitch) { play(text(p, n), volume, pan, pitch); },
  js_music(p, n, level) { music(text(p, n), level); },
  js_send(p, n) { send(bytes(p, n)); },
  js_save(p, n, q, m) { kept(text(p, n), text(q, m)); },
};
/** The page of pictures for the style sheets: there what shines is as solid as the rest. */
function icons(pixels, side) {
  for (let i = 3; i < pixels.length; i += 4) if (pixels[i]) pixels[i] = 255;
  const c = Object.assign(document.createElement('canvas'), { width: side, height: side }); c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(pixels.buffer), side), 0, 0);
  c.toBlob((b) => put(root, '--atlas', `url(${URL.createObjectURL(b)})`));
}

const frame = () => call('frame', last, view.w, view.h);
function tick(now) { requestAnimationFrame(tick); last = now; steer(); frame(); }
/** `W`, `H`: the window in device pixels. The canvas is given exactly their size in CSS pixels, or the browser would smooth it. A canvas of a new size is empty, so it is painted at once. */
function sized(W, H) {
  if (!W || !H) return; view = fit(W, H); gl.size(view); canvas.style.width = `${W / devicePixelRatio}px`; canvas.style.height = `${H / devicePixelRatio}px`;
  const px = view.k / devicePixelRatio; put(root, '--px', `${px}px`); sizeStick(px); if (last) frame();
}
/** `box`: what the browser says about the page in device pixels, where it does. Beside a ratio that is only imitated (device mode of the developer tools) it is wrong. */
function measure(box) {
  const b = document.body.getBoundingClientRect(), W = b.width * devicePixelRatio, H = b.height * devicePixelRatio, exact = box && Math.abs(box.inlineSize - W) < 2 && Math.abs(box.blockSize - H) < 2;
  if (exact) sized(box.inlineSize, box.blockSize); else sized(Math.ceil(W - 0.01), Math.ceil(H - 0.01));
}
function watch() {
  measure(); const o = new ResizeObserver(([e]) => measure(e.devicePixelContentBoxSize?.[0]));
  try { o.observe(document.body, { box: 'device-pixel-content-box' }); } catch { o.observe(document.body); } // Safari cannot say it exactly, but knows whole ratios only
  addEventListener('resize', () => sized(view.W, view.H)); // zoomed: as many device pixels as before, but other CSS pixels
}

async function begin() {
  try { gl = open(canvas); } catch (e) { console.error(e); } if (!gl) { say('BloodSurvivor needs WebGL 2, and this browser does not offer it. Any newer one does.'); return; }
  watch(); onBroken(() => say('The night has broken off: something went wrong in the game.', 'Open it again'));
  try { await load(program, imports); } catch (e) { console.error(e); say(e instanceof WebAssembly.CompileError ? 'This browser is too old for BloodSurvivor. Any newer one will do.' : 'The game could not be loaded.', 'Try again'); return; }
  document.getElementById('screen').replaceChildren(); start(kept('name'), kept('best'), kept('feats'), kept('quiet'), token(), midnight()); performance.mark('opened');
  connect(); requestAnimationFrame(tick);
  addEventListener('storage', (e) => { if (e.key === 'bloodsurvivor.feats' && e.newValue) call('kept', e.newValue); }); // another page of this browser has written: without this the one that writes last would forget what the other has achieved
  document.addEventListener('visibilitychange', () => { const on = !document.hidden; shown(on); if (on) hurry(); call('shown', on ? 1 : 0); });
}
/** For tests: `host.call('do', 'enter')`. */
globalThis.host = { call, link, heard, view: () => view };
begin();
