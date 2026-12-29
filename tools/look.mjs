// Shows the pictures of art/ large enough to judge them.
//   node tools/look.mjs Hero Shambler [--scale 8] [--on night|grass|light] [--out file.png]   named ones, every picture of each in a row
//   node tools/look.mjs people                                                                 everything a file draws
//   node tools/look.mjs                                                                        everything
import fs from 'node:fs'; import path from 'node:path'; import { ROOT, blood, written } from './blood.mjs'; import { writePng } from './image.mjs';
const OUT = path.join(ROOT, 'build/look'), args = process.argv.slice(2), take = (k, d) => { const i = args.indexOf(k); return i < 0 ? d : args.splice(i, 2)[1]; };
const scale = +take('--scale', 6), ground = { night: [30, 27, 38], grass: [38, 52, 40], light: [150, 150, 150] }[take('--on', 'night')], file = path.resolve(take('--out', path.join(OUT, 'look.png')));
const bin = path.join(OUT, 'look');
if (!fs.existsSync(bin) || fs.statSync(bin).mtimeMs < written('art', 'tools/look')) { fs.mkdirSync(OUT, { recursive: true }); try { blood(['build', 'look.main', '--dev', '-o', bin], true); } catch (e) { console.error(e.stdout, e.stderr); process.exit(1); } }
(await import('node:child_process')).execFileSync(bin, [OUT], { stdio: 'inherit' });
const page = fs.readFileSync(path.join(OUT, 'page.rgba')), W = Math.sqrt(page.length / 4), strips = new Map();
for (const l of fs.readFileSync(path.join(OUT, 'frames.txt'), 'utf8').trim().split('\n')) { let [name, n, ...r] = l.split(' '); name = name.toLowerCase().replaceAll('_', ''); if (!strips.has(name)) strips.set(name, []); strips.get(name).push(r.map(Number)); }
const wanted = args.flatMap((a) => (fs.existsSync(path.join(ROOT, `art/${a}.blood`)) ? [...fs.readFileSync(path.join(ROOT, `art/${a}.blood`), 'utf8').matchAll(/add(?:_even)?\(\.(\w+)/g)].map((m) => m[1]) : [a])).map((n) => n.toLowerCase()), names = wanted.length ? wanted : [...strips.keys()];
// Long strips break into several rows.
const rows = names.flatMap((n) => { const s = strips.get(n); if (!s) { console.error(`${n}: no pictures yet`); return []; } const most = Math.max(1, Math.floor(1400 / scale / (Math.max(...s.map((f) => f[2])) + 3))), out = []; for (let i = 0; i < s.length; i += most) out.push(s.slice(i, i + most)); return out; });
if (!rows.length) process.exit(1);
const w = Math.max(...rows.map((r) => r.reduce((n, f) => n + f[2] + 3, 3))) * scale, h = rows.reduce((n, r) => n + Math.max(...r.map((f) => f[3])) + 3, 3) * scale, data = new Uint8ClampedArray(w * h * 4);
for (let i = 0; i < w * h; i++) data.set([...ground, 255], i * 4);
let y0 = 3; for (const r of rows) { let x0 = 3; const high = Math.max(...r.map((f) => f[3])); for (const [x, y, fw, fh] of r) {
  for (let v = 0; v < fh; v++) for (let u = 0; u < fw; u++) { const s = ((y + v) * W + x + u) * 4; if (!page[s + 3]) continue; for (let b = 0; b < scale; b++) for (let a = 0; a < scale; a++) data.set([page[s], page[s + 1], page[s + 2], 255], (((y0 + high - fh + v) * scale + b) * w + (x0 + u) * scale + a) * 4); }
  x0 += fw + 3; } y0 += high + 3; }
writePng(file, { w, h, data }); console.log(`${file} ${w}x${h}: ${names.filter((n) => strips.has(n)).map((n) => `${n} ${strips.get(n).length}`).join(', ')}`);
