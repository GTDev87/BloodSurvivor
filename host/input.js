// Keys, thumbs, pads and clicks. Whatever walks ends in g_steer, whatever is chosen in g_do.
import { call } from './wasm.js'; import { wake } from './sound.js';
const WALK = { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
const DO = { Digit1: '1', Digit2: '2', Digit3: '3', Numpad1: '1', Numpad2: '2', Numpad3: '3', Enter: 'enter', NumpadEnter: 'enter', Space: 'enter', Escape: 'escape', KeyM: 'm', KeyB: 'bench', KeyQ: 'order-0', KeyE: 'order-1', KeyR: 'order-2', KeyF: 'order-3', KeyT: 'order-4', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right' };
const act = (what) => call('do', what), down = new Set();
const field = (el) => el instanceof HTMLInputElement, button = (el) => (el instanceof Element ? el.closest('[data-do]') : null);

// ---- keys, by their place on the keyboard: W A S D lie elsewhere on a French one ----
addEventListener('keydown', (e) => {
  wake(); if (e.isComposing || e.ctrlKey || e.metaKey || e.altKey) return;
  if (field(e.target)) { if (e.key === 'Enter' || e.key === 'Escape') e.target.blur(); if (e.key === 'Enter') act('enter'); return; }
  if (DO[e.code] === 'enter' && e.target.closest?.('button, a')) return; // reached with Tab: the browser makes a click of it
  if (WALK[e.code]) down.add(e.code); else if (!DO[e.code]) return;
  e.preventDefault(); if (DO[e.code] && !e.repeat) act(DO[e.code]);
});
addEventListener('keyup', (e) => (e.key === 'Meta' ? down.clear() : down.delete(e.code))); // a Mac tells nothing of keys that are let go while Command is held
addEventListener('input', (e) => { if (field(e.target)) call('name', e.target.value); });

// ---- the stick: it stands where the thumb lands beside all buttons, and follows a thumb that goes too far ----
const stick = document.getElementById('stick'), knob = stick.firstElementChild; let thumb = null, ring = 0, px = 1;
/** Draws both parts anew for low pixels of `size` CSS pixels. */
export function sizeStick(size) {
  px = size; ring = Math.round(46 / px); drop(); paint(stick.lastElementChild, ring, (d) => (d > ring - 1.5 ? [246, 239, 230, 150] : d > ring - 2.5 ? [13, 10, 18, 110] : [13, 10, 18, 60]));
  const r = Math.round(ring * 0.42); paint(knob, r, (d, x, y) => { const far = Math.hypot(x + r * 0.35, y + r * 0.35) / r; return d > r - 1.2 ? [13, 10, 18, 255] : far < 0.3 ? [255, 107, 94, 255] : far < 0.75 ? [224, 49, 58, 255] : far < 1.1 ? [168, 24, 36, 255] : [107, 15, 26, 255]; });
}
function paint(cv, r, color) {
  cv.width = cv.height = 2 * r; cv.style.width = cv.style.height = `${2 * r * px}px`; const c = cv.getContext('2d'), im = c.createImageData(2 * r, 2 * r);
  for (let i = 0; i < 4 * r * r; i++) { const x = (i % (2 * r)) + 0.5 - r, y = Math.floor(i / (2 * r)) + 0.5 - r, d = Math.hypot(x, y); if (d < r) im.data.set(color(d, x, y), i * 4); } c.putImageData(im, 0, 0);
}
const lay = (el, x, y) => { el.style.transform = `translate(${Math.round(x / px) * px}px, ${Math.round(y / px) * px}px) translate(-50%, -50%)`; };
function drop() { thumb = null; stick.hidden = true; }
function push(e) {
  const reach = ring * px; let dx = e.clientX - thumb.x, dy = e.clientY - thumb.y; const d = Math.hypot(dx, dy);
  if (d > reach) { thumb.x += dx * (1 - reach / d); thumb.y += dy * (1 - reach / d); dx *= reach / d; dy *= reach / d; }
  const far = Math.min(d, reach), much = Math.max(0, Math.min(1, (far / reach - 0.15) / 0.45)); thumb.dx = d ? (dx / far) * much : 0; thumb.dy = d ? (dy / far) * much : 0; // full speed after a little more than half the way
  lay(stick, thumb.x, thumb.y); lay(knob, dx, dy);
}

// ---- clicks and taps. The end of the pointer counts, not the click: a browser makes none for a second finger, nor when the markup was written anew in between ----
const pressed = new Map(); // pointer -> [data-do]
const under = (e) => button(document.elementFromPoint(e.clientX, e.clientY))?.dataset.do;
const release = (e) => { const b = pressed.get(e.pointerId); pressed.delete(e.pointerId); b?.classList.remove('down'); if (e.pointerId === thumb?.id) drop(); return b; };
addEventListener('pointerdown', (e) => {
  wake(); const b = button(e.target); if (e.button) return; if (!field(e.target)) document.activeElement?.blur?.();
  if (b) { pressed.set(e.pointerId, b); b.classList.add('down'); } else if (e.pointerType !== 'mouse' && !thumb && !e.target.closest?.('#hud, #screen, #toast, #notice')) { thumb = { id: e.pointerId, x: e.clientX, y: e.clientY }; stick.hidden = false; push(e); }
});
addEventListener('pointermove', (e) => { if (e.pointerId === thumb?.id) push(e); });
addEventListener('pointerup', (e) => { wake(); const b = release(e); if (b && under(e) === b.dataset.do) act(b.dataset.do); });
addEventListener('pointercancel', release); addEventListener('touchend', wake); // what an iPhone takes for a touch that may start sound
addEventListener('click', (e) => { const b = button(e.target); if (b && !e.detail) act(b.dataset.do); }); // from a keyboard or a screen reader

// ---- what a browser would do with all this by itself ----
const scrolls = (el) => { for (; el instanceof Element; el = el.parentElement) if (el.scrollHeight > el.clientHeight && /auto|scroll/.test(getComputedStyle(el).overflowY)) return true; return false; };
const off = (type, unless = () => false) => addEventListener(type, (e) => { if (!unless(e)) e.preventDefault(); }, { passive: false });
off('touchstart', (e) => field(e.target) || e.target.closest?.('a, #notice') || scrolls(e.target)); off('mousedown', (e) => field(e.target)); off('contextmenu', (e) => field(e.target)); off('dragstart'); off('gesturestart'); off('dblclick'); off('wheel', (e) => !e.ctrlKey);
addEventListener('focusout', () => scrollTo(0, 0)); // the keyboard of a phone has pushed the page up
/** Nothing stays pressed when the page loses sight of the keys. */
function letGo() { down.clear(); drop(); for (const b of pressed.values()) b.classList.remove('down'); pressed.clear(); }
addEventListener('blur', letGo);

// ---- pads, asked once for every picture ----
let pads = 0, held = []; addEventListener('gamepadconnected', () => pads++); addEventListener('gamepaddisconnected', () => pads--);
function pad() {
  const p = pads > 0 && [...navigator.getGamepads()].find((g) => g?.connected && g.axes.length > 1); if (!p) return null;
  const on = (i) => !!p.buttons[i]?.pressed, [sx, sy] = p.axes, d = Math.hypot(sx, sy), much = Math.max(0, Math.min(1, (d - 0.2) / 0.7)), x = d ? (sx / d) * much : 0, y = d ? (sy / d) * much : 0;
  const now = [on(0), on(9), on(14) || x < -0.5, on(15) || x > 0.5, on(1), on(2), on(4), on(5), on(6), on(3)]; now.forEach((v, i) => { if (v && !held[i]) act(['enter', 'escape', 'left', 'right', 'bench', 'order-0', 'order-1', 'order-2', 'order-3', 'order-4'][i]); }); held = now;
  return [x + on(15) - on(14), y + on(13) - on(12)];
}

let last = '';
/** Tells the game where to go, whenever that has changed. */
export function steer() {
  let [x, y] = pad() ?? [0, 0]; for (const k of down) { x += WALK[k][0]; y += WALK[k][1]; } if (thumb) { x += thumb.dx; y += thumb.dy; }
  if (y) document.getElementById('leaf')?.scrollBy(0, y * 3 * px); // the book of achievements is read with the keys that walk
  const d = Math.hypot(x, y); if (d > 1) { x /= d; y /= d; } const now = `${x} ${y}`; if (now !== last) { last = now; call('steer', x, y); }
}
