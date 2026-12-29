// Pictures as plain arrays, { w, h, data } with RGBA bytes: reads and writes PNG. No packages needed.
import fs from 'node:fs'; import zlib from 'node:zlib';

/** 8 or 16 bit PNG, grey, RGB or RGBA, not interlaced. Gives { w, h, data } with RGBA bytes. */
export function readPng(file) {
  const b = fs.readFileSync(file), parts = []; let at = 8, w, h, depth, kind;
  while (at < b.length) {
    const n = b.readUInt32BE(at), type = b.toString('latin1', at + 4, at + 8), body = b.subarray(at + 8, at + 8 + n); at += n + 12;
    if (type === 'IHDR') { w = body.readUInt32BE(0); h = body.readUInt32BE(4); depth = body[8]; kind = body[9]; if (body[12]) throw Error(`${file}: interlaced`); }
    if (type === 'IDAT') parts.push(body);
  }
  const channels = { 0: 1, 2: 3, 4: 2, 6: 4 }[kind], size = depth / 8, step = channels * size, line = w * step, raw = zlib.inflateSync(Buffer.concat(parts)), px = Buffer.alloc(line * h);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (line + 1)], from = y * (line + 1) + 1, to = y * line;
    for (let i = 0; i < line; i++) {
      const a = i >= step ? px[to + i - step] : 0, u = y ? px[to + i - line] : 0, c = i >= step && y ? px[to + i - line - step] : 0; let p = 0;
      if (f === 1) p = a; else if (f === 2) p = u; else if (f === 3) p = (a + u) >> 1;
      else if (f === 4) { const q = a + u - c, da = Math.abs(q - a), du = Math.abs(q - u), dc = Math.abs(q - c); p = da <= du && da <= dc ? a : du <= dc ? u : c; }
      px[to + i] = raw[from + i] + p;
    }
  }
  const data = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    const s = i * step, at = (k) => px[s + k * size], grey = channels < 3;
    data[i * 4] = at(0); data[i * 4 + 1] = grey ? at(0) : at(1); data[i * 4 + 2] = grey ? at(0) : at(2); data[i * 4 + 3] = channels === 4 ? at(3) : channels === 2 ? at(1) : 255;
  }
  return { w, h, data };
}

const TABLE = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
const crc = (b) => { let c = ~0; for (const x of b) c = TABLE[(c ^ x) & 255] ^ (c >>> 8); return ~c >>> 0; };
export function writePng(file, { w, h, data }) {
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) Buffer.from(data.buffer, data.byteOffset + y * w * 4, w * 4).copy(raw, y * (w * 4 + 1) + 1);
  const chunk = (type, body) => { const t = Buffer.concat([Buffer.from(type, 'latin1'), body]), n = Buffer.alloc(4), c = Buffer.alloc(4); n.writeUInt32BE(body.length); c.writeUInt32BE(crc(t)); return Buffer.concat([n, t, c]); };
  const head = Buffer.alloc(13); head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head[8] = 8; head[9] = 6;
  fs.writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(raw, { level: 6 })), chunk('IEND', Buffer.alloc(0))]));
}
