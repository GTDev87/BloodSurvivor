// The game while it is being made: node tools/serve.mjs [port]. Builds page and server, runs them on http://localhost:8080, and does it again whenever a source has changed.
// Without server/ it only hands out dist/, and the page stays alone.
import fs from 'node:fs'; import http from 'node:http'; import path from 'node:path'; import { spawn } from 'node:child_process'; import { ROOT, blood } from './blood.mjs'; import { build } from './build.mjs';
const port = +(process.argv[2] || 8080), at = (p) => path.join(ROOT, p), BIN = at('build/server'), real = fs.existsSync(at('server/package.blood'));
const TYPES = { '.html': 'text/html; charset=utf-8', '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.m4a': 'audio/mp4' };
let running = null, busy = false, again = false;

const stop = () => new Promise((done) => { if (!running) return done(); running.once('exit', done); running.kill(); running = null; });
async function make() {
  if (busy) { again = true; return; } busy = true; const t = performance.now();
  try {
    console.log(await build()); if (real) { fs.mkdirSync(at('build'), { recursive: true }); blood(['build', 'server.main', '-o', BIN], true); await stop(); running = spawn(BIN, ['--dir', at('dist'), '--port', String(port)], { cwd: ROOT, stdio: 'inherit' }); }
    console.log(`http://localhost:${port} after ${((performance.now() - t) / 1000).toFixed(1)} s`);
  } catch (e) { console.error(e.stdout || e.stderr ? `${e.stdout ?? ''}${e.stderr ?? ''}` : e.message); } // what runs goes on running
  busy = false; if (again) { again = false; make(); }
}
if (!real) http.createServer((q, r) => {
  const p = path.normalize(path.join(at('dist'), decodeURIComponent(new URL(q.url, 'http://x').pathname))), file = p.endsWith(path.sep) ? p + 'index.html' : p; if (!file.startsWith(at('dist') + path.sep)) { r.writeHead(403).end(); return; }
  const zipped = /\bgzip\b/.test(q.headers['accept-encoding'] ?? '') && fs.existsSync(file + '.gz');
  fs.readFile(zipped ? file + '.gz' : file, (e, b) => { if (e) r.writeHead(404).end('not found'); else r.writeHead(200, { 'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream', 'cache-control': 'no-store', ...(zipped && { 'content-encoding': 'gzip' }) }).end(b); });
}).listen(port, '127.0.0.1');
let later; for (const d of ['art', 'game', 'wire', 'web', 'host', 'server', 'assets'].filter((x) => fs.existsSync(at(x)))) fs.watch(at(d), { recursive: true }, (_, f) => { if (/\.(blood|js|css|html|svg|m4a|json)$/.test(f ?? '')) { clearTimeout(later); later = setTimeout(make, 200); } });
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => { running?.kill(); process.exit(0); });
make();
