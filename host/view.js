// How large a low pixel is, and with that how much of the world is seen.
const MOST = [640, 400], FINE = 4, SPARE = 1.06; // a view that would be a little too large gets a narrow dark margin instead of larger pixels
/** For a canvas of `W` by `H` device pixels: `k` device pixels to a low one, `w` by `h` low pixels, shown from `x`, `y` on (below 0: the outermost ones are cut). `fine`: into so many parts a low pixel is divided, so that what moves need not jump from one to the next. */
export function fit(W, H) {
  let best = null, least = Infinity;
  for (let k = 1; k <= Math.max(1, Math.ceil(Math.max(W, H) / 100)); k++) {
    const w = W / k, h = H / k; if (w > MOST[0] * SPARE || h > MOST[1] * SPARE || (W >= H && h > 335)) continue;
    const off = Math.abs(Math.log(Math.sqrt(w * h) / 360)); if (off < least) { least = off; best = k; } // 360: as much as 480 by 270
  }
  const k = best ?? 1, w = Math.min(MOST[0], Math.ceil(W / k)), h = Math.min(MOST[1], Math.ceil(H / k));
  return { k, fine: Math.min(k, FINE), w, h, W, H, x: Math.floor((W - w * k) / 2), y: Math.floor((H - h * k) / 2) };
}
