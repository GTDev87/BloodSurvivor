// Tries the built server from outside, as browsers and as strangers do: node server/trial.mjs [build/server]. It takes a minute or two, because it waits for all time limits.
// On Linux 'one who does not listen' needs a small net.ipv4.tcp_rmem (sysctl -w net.ipv4.tcp_rmem="4096 131072 262144"), or that visitor's own system buffers for longer than the trial waits.
import { spawn } from 'node:child_process'; import fs from 'node:fs'; import net from 'node:net'; import os from 'node:os'; import path from 'node:path'; import zlib from 'node:zlib'; import assert from 'node:assert/strict'; import { randomBytes } from 'node:crypto'; import { setTimeout as rest } from 'node:timers/promises';
const program = path.resolve(process.argv[2] || 'build/server'), PORT = 20000 + process.pid % 20000, BASE = `http://127.0.0.1:${PORT}`;
const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'bloodsurvivor-')), dir = path.join(folder, 'dist'), page = `<!doctype html><title>trial</title>${'<p>night</p>'.repeat(500)}`, song = randomBytes(3_000_000);
fs.mkdirSync(path.join(dir, 'assets/sound'), { recursive: true }); fs.writeFileSync(path.join(folder, 'secret.txt'), 'secret');
fs.writeFileSync(path.join(dir, 'index.html'), page); fs.writeFileSync(path.join(dir, 'index.html.gz'), zlib.gzipSync(page)); fs.writeFileSync(path.join(dir, 'assets/sound/battle.m4a'), song);
const server = spawn(program, ['--port', PORT, '--dir', dir], { stdio: ['ignore', 'inherit', 'inherit'] }), gone = new Promise((r) => server.on('exit', (code, signal) => r({ code, signal, at: performance.now() })));
process.on('exit', () => { server.kill('SIGKILL'); fs.rmSync(folder, { recursive: true, force: true }); });

/** A bare line to the server. `bytes` is all that has come, `ended` the moment the server hung up. */
function dial(first) {
  const s = net.connect(PORT, '127.0.0.1'), line = { s, bytes: Buffer.alloc(0), ended: 0, began: performance.now() };
  s.on('data', (d) => { line.bytes = Buffer.concat([line.bytes, d]); }); s.on('error', () => {}); line.end = new Promise((r) => s.on('close', () => { line.ended = performance.now(); r(line); }));
  if (first) s.write(first); return line;
}
const until = async (what, ms = 3000) => { for (const t = performance.now(); performance.now() - t < ms; await rest(5)) if (await what()) return; throw Error(`waited in vain: ${what}`); };
const UPGRADE = 'GET /ws HTTP/1.1\r\nHost: x\r\nUpgrade: websocket\r\nConnection: keep-alive, Upgrade\r\nSec-WebSocket-Version: 13\r\nSec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==\r\n\r\n', HELLO = [1, 4, 224, 1, 14, 1];
const frame = (content, op = 2, last = true) => { const c = Buffer.from(content), mask = randomBytes(4); return Buffer.concat([Buffer.of((last ? 128 : 0) | op, ...(c.length < 126 ? [128 | c.length] : [254, c.length >> 8, c.length & 255])), mask, c.map((b, i) => b ^ mask[i % 4])]); };
const visit = async () => { const v = dial(UPGRADE); await until(() => v.bytes.includes('\r\n\r\n')); assert.match(v.bytes.toString('latin1'), /^HTTP\/1.1 101 .*s3pPLMBiTxaQ9kYGzzhZRbK\+xOo=/s); v.bytes = v.bytes.subarray(v.bytes.indexOf('\r\n\r\n') + 4); v.s.write(frame(HELLO)); return v; };
/** All frames that have come: [op, content]. */
const heard = (v) => { const out = []; for (let b = v.bytes; b.length > 1;) { let n = b[1], at = 2; if (n === 126) { n = b.readUInt16BE(2); at = 4; } else if (n === 127) { n = Number(b.readBigUInt64BE(2)); at = 10; } if (b.length < at + n) break; out.push([b[0] & 15, b.subarray(at, at + n)]); b = b.subarray(at + n); } return out; };
const farewell = async (v) => { await v.end; const last = heard(v).find(([op]) => op === 8); return last ? last[1].readUInt16BE(0) : 0; };
const get = (p, headers = {}, method = 'GET') => fetch(BASE + p, { headers, method });

const trials = {
  async 'the page, packed and not, and only once'() {
    const a = await get('/'), tag = a.headers.get('etag'); assert.equal(a.status, 200); assert.equal(a.headers.get('content-encoding'), 'gzip'); assert.equal(await a.text(), page); assert.equal(a.headers.get('cache-control'), 'no-cache'); assert.match(a.headers.get('content-type'), /^text\/html/);
    const b = await get('/index.html?x=1', { 'accept-encoding': 'identity' }); assert.equal(b.headers.get('content-encoding'), null); assert.equal(await b.text(), page); assert.notEqual(b.headers.get('etag'), tag);
    assert.equal((await get('/', { 'if-none-match': tag })).status, 304);
    const h = await get('/', { 'accept-encoding': 'identity' }, 'HEAD'); assert.equal(+h.headers.get('content-length'), page.length); assert.equal(await h.text(), '');
  },
  async 'sound, whole and in pieces'() {
    const p = '/assets/sound/battle.m4a', a = await get(p); assert.equal(a.headers.get('content-type'), 'audio/mp4'); assert.match(a.headers.get('cache-control'), /max-age=86400/); assert.ok(song.equals(Buffer.from(await a.arrayBuffer())));
    for (const [range, from, end] of [['bytes=0-1', 0, 2], ['bytes=1000-', 1000, song.length], ['bytes=-70000', song.length - 70000, song.length], ['bytes=2999999-9999999', 2999999, song.length]]) {
      const r = await get(p, { range }); assert.equal(r.status, 206); assert.equal(r.headers.get('content-range'), `bytes ${from}-${end - 1}/${song.length}`); assert.ok(song.subarray(from, end).equals(Buffer.from(await r.arrayBuffer())));
    }
    assert.equal((await get(p, { range: 'bytes=3000000-' })).status, 416); assert.equal((await get(p, { range: 'bytes=0-1', 'if-range': '"old"' })).status, 200);
  },
  async 'nothing else'() {
    assert.equal((await get('/healthz')).status, 200); assert.equal((await get('/nope')).status, 404); assert.equal((await get('/', {}, 'DELETE')).status, 405); assert.equal((await get('/ws')).status, 426);
    for (const p of ['/../secret.txt', '/assets/../../secret.txt', '/%2e%2e/secret.txt', '//secret.txt', '/./index.html', `${folder}/secret.txt`, '/index.html.gz', '/\0']) { const l = await dial(`GET ${p} HTTP/1.0\r\n\r\n`).end; assert.match(l.bytes.toString(), /^HTTP\/1.1 40[04] /, p); assert.ok(!l.bytes.includes('secret')); }
  },
  async 'many requests on one line'() {
    const one = `GET /index.html HTTP/1.1\r\nHost: x\r\n\r\n`, l = await dial(one.repeat(50) + one.replace('Host: x', 'Connection: close')).end;
    assert.equal(l.bytes.toString().split('HTTP/1.1 200 OK').length, 52); assert.equal(l.bytes.toString().split(page).length, 52);
  },
  async 'garbage'() {
    for (const g of [randomBytes(5000), '\r\n\r\n', 'GET\r\n\r\n', 'GET / HTTP/1.1\r\nno colon\r\n\r\n', 'GET / HTTP/9.9\r\n\r\n', `GET / HTTP/1.1\r\nCookie: ${'x'.repeat(9000)}`, `GET /${'x'.repeat(20000)} HTTP/1.1\r\n\r\n`, 'POST / HTTP/1.1\r\nContent-Length: 5\r\n\r\nhello', 'GET / HTTP/1.1\r\nTransfer-Encoding: chunked\r\n\r\n0\r\n\r\n', UPGRADE.replace('dGhl', '!!!!'), '\x16\x03\x01\x02\x00\x01\x00\r\n\r\n']) {
      const l = dial(g); setTimeout(() => l.s.end(), 300); await l.end; assert.ok(l.ended - l.began < 5000);
    }
    for (let i = 0; i < 300; i++) { const l = dial(randomBytes(1 + Math.random() * 300)); setTimeout(() => l.s.destroy(), Math.random() * 50); }
    await rest(200);
  },
  async 'not more than 64 visitors from one connection'() {
    const from = (ip) => dial(UPGRADE.replace('Host: x', `Host: x\r\nFly-Client-IP: ${ip}`)), answered = async (v) => { await until(() => v.bytes.includes('\r\n\r\n')); return +v.bytes.toString('latin1').slice(9, 12); };
    const many = Array.from({ length: 70 }, () => from('203.0.113.7')), said = await Promise.all(many.map(answered)); assert.equal(said.filter((c) => c === 101).length, 64); assert.equal(said.filter((c) => c === 429).length, 6);
    const other = from('203.0.113.8'); assert.equal(await answered(other), 101); many.forEach((v) => v.s.destroy()); other.s.destroy();
    await rest(100); const again = from('203.0.113.7'); assert.equal(await answered(again), 101); again.s.destroy();
  },
  async 'a talk'() {
    const v = await visit(); v.s.write(Buffer.concat([frame([2, 0, ...Buffer.from('Nobody')]), frame([8, 1, 2, 3, 4]), frame('knock', 9)]));
    await until(() => heard(v).some(([op, c]) => op === 10 && c.equals(Buffer.from('knock')))); await until(() => heard(v).some(([op, c]) => op === 2 && c.equals(Buffer.of(8, 1, 2, 3, 4))));
    for (const b of Buffer.concat([frame([8, 9], 2, false), frame('between', 9), frame([9, 9], 0, false), frame([9], 0)])) { v.s.write(Buffer.of(b)); await rest(1); }
    await until(() => heard(v).some(([op, c]) => op === 2 && c.equals(Buffer.of(8, 9, 9, 9, 9)))); v.s.write(frame(Buffer.of(3, 232), 8)); assert.equal(await farewell(v), 1000);
  },
  async 'nonsense in a talk'() {
    const bare = Buffer.of(130, 1, 5), cases = { text: [frame('hello', 1), 1003], 'too long': [frame(Buffer.alloc(513, 3)), 1009], endless: [Buffer.of(130, 255, 255, 255, 255, 255, 255, 255, 255, 255), 1009], unmasked: [bare, 1002], reserved: [Buffer.of(0xc2, 0x80, 0, 0, 0, 0), 1002], 'a word nobody knows': [frame('', 3), 1002], 'a long ping': [frame(Buffer.alloc(126), 9), 1002], 'a part of nothing': [frame([1], 0), 1002],
      'two beginnings': [Buffer.concat([frame([1], 2, false), frame([1])]), 1002], 'too many parts': [Buffer.concat([frame(Buffer.alloc(400, 3), 2, false), frame(Buffer.alloc(400, 3), 0)]), 1009], 'an unknown message': [frame([99, 1, 2]), 1008], 'an empty message': [frame([]), 1008] };
    await Promise.all(Object.entries(cases).map(async ([name, [bytes, code]]) => { const v = await visit(); v.s.write(bytes); assert.equal(await farewell(v), code, name); }));
    await Promise.all(Array.from({ length: 40 }, async () => { const v = await visit(); for (let i = 0; i < 20; i++) v.s.write(randomBytes(100)); await v.end; }));
  },
  async 'a babbler'() {
    const v = await visit(); let said = 0; const t = setInterval(() => { for (let i = 0; i < 5; i++, said++) v.s.write(frame([3, said & 255, said >> 8 & 255, 0, 0])); }, 5); assert.equal(await farewell(v), 1008); clearInterval(t); console.log(`   sent away after ${said} messages`);
    const w = await visit(); for (let i = 0; i < 300; i++) w.s.write(frame([3, i & 255, i >> 8, 0, 0])); await rest(1000); assert.equal(w.ended, 0, 'ten seconds of steps after a stall are borne'); w.s.destroy();
  },
  async 'half a request, a trickle, silence'() {
    const half = dial('GET / HTTP/1.1\r\nHo'), nothing = dial(), slow = dial('GET / HTTP/1.1\r\n'), t = setInterval(() => slow.s.write('a: b\r\n'), 400), mute = await visit(), rested = dial('GET /healthz HTTP/1.1\r\n\r\n');
    for (const l of [half, nothing, slow]) { await l.end; assert.ok(l.ended - l.began > 9000 && l.ended - l.began < 13000, `${l.ended - l.began}`); } clearInterval(t);
    await Promise.race([mute.end, rest(45000)]); assert.ok(mute.ended - mute.began > 38000, `${mute.ended - mute.began}`); assert.equal(rested.ended, 0);
  },
  async 'one who does not listen'() {
    const v = await visit(); v.s.pause(); const t = setInterval(() => { for (let i = 0; i < 2; i++) v.s.write(frame(Buffer.alloc(125, 7), 9)); }, 25), flood = Buffer.concat(Array.from({ length: 700 }, () => frame(Buffer.alloc(125, 7), 9)));
    v.s.write(flood); const began = performance.now(); let left = 0; v.s.on('error', () => { left ||= performance.now(); }); v.s.on('close', () => { left ||= performance.now(); });
    await until(() => left, 200000); clearInterval(t); console.log(`   sent away after ${((left - began) / 1000).toFixed(0)} s`);
  },
  async 'goodbye'() {
    const vs = await Promise.all(Array.from({ length: 20 }, visit)), idle = dial(); await rest(100); const t = performance.now(); server.kill('SIGTERM');
    for (const v of vs) assert.equal(await farewell(v), 1001); await idle.end; const { code, at } = await gone; assert.equal(code, 0); assert.ok(at - t < 1000); console.log(`   gone after ${(at - t).toFixed(0)} ms`);
  },
};
await until(() => new Promise((r) => { const s = net.connect(PORT, '127.0.0.1', () => { s.destroy(); r(true); }); s.on('error', () => r(false)); }));
gone.then(({ code, signal }) => { if (code || signal) { console.error(`the server is gone: ${code ?? signal}`); process.exit(1); } });
const run = async (name) => { const t = performance.now(); try { await trials[name](); console.log(`ok  ${name} (${((performance.now() - t) / 1000).toFixed(1)} s)`); } catch (e) { console.error(`NO  ${name}\n${e.stack}`); process.exitCode = 1; } };
// Those that only wait do so together, and the server is stopped last.
const names = Object.keys(trials), last = names.pop(), waiting = names.splice(-2);
for (const name of names) await run(name);
await Promise.all(waiting.map(run)); await run(last);
process.exit();
