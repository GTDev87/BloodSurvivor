// A crowd of visitors who walk about, to see what the server bears: node tools/crowd.mjs [http://localhost:8080] [--count 50] [--seconds 20]
import { parseArgs } from 'node:util'; import { setTimeout as rest } from 'node:timers/promises';
const { values, positionals } = parseArgs({ allowPositionals: true, options: { count: { type: 'string', default: '50' }, seconds: { type: 'string', default: '20' } } });
const url = new URL('/ws', (positionals[0] || 'http://localhost:8080').replace(/^ws/, 'http')); url.protocol = url.protocol.replace('http', 'ws');
const count = +values.count, seconds = +values.seconds, crowd = [], pings = [], lost = {};
let messages = 0, bytes = 0, counting = false;

/** Opens one line. It resolves when the visitor is in, or has been turned away. */
const come = (n) => new Promise((done) => {
  const v = { ws: new WebSocket(url), on: false, step: 0, angle: Math.random() * 7, name: Buffer.concat([Buffer.of(2, 0), Buffer.from(`Walker ${n}`)]) };
  crowd.push(v); v.ws.binaryType = 'arraybuffer';
  v.ws.onopen = () => {
    v.on = true;
    v.ws.send(Uint8Array.of(1, 5, 480 & 255, 480 >> 8, 270 & 255, 270 >> 8));
    v.ws.send(v.name);
    done();
  };
  v.ws.onmessage = ({ data }) => {
    if (!counting) return;
    messages++; bytes += data.byteLength;
    if (data.byteLength === 5 && new Uint8Array(data)[0] === 8) pings.push(performance.now() - new DataView(data).getUint32(1, true) / 100);
  };
  v.ws.onclose = ({ code }) => { v.on = false; if (!over) lost[code] = (lost[code] || 0) + 1; done(); };
  v.ws.onerror = done; // where nobody answers, Node tells of no close
});
/** What one visitor says in a thirtieth of a second. */
function walk(v) {
  if (!v.on) return;
  v.angle += (Math.random() - 0.5) * 0.3; v.step++;
  const step = Buffer.alloc(5); step[0] = 3; step.writeUInt16LE(v.step & 0xffff, 1); step.writeInt8(Math.round(Math.cos(v.angle) * 127), 3); step.writeInt8(Math.round(Math.sin(v.angle) * 127), 4);
  v.ws.send(step);
  if (v.step % 30 === 0) { const ping = Buffer.alloc(5); ping[0] = 8; ping.writeUInt32LE(performance.now() * 100 >>> 0, 1); v.ws.send(ping); }
  if (v.step % 300 === 0) v.ws.send(v.name); // the night may be over: another one, please
  if (Math.random() < 1 / 150) v.ws.send(Math.random() < 0.5 ? Uint8Array.of(5) : Uint8Array.of(4, v.step & 255, Math.random() * 3));
}

let over = false, turn = 0;
// They do not all walk at the same moment: an eighth of them each time.
const GROUPS = 8, began = performance.now(), feet = setInterval(() => { for (; turn < (performance.now() - began) / 1000 * 30 * GROUPS; turn++) for (let i = turn % GROUPS; i < crowd.length; i += GROUPS) walk(crowd[i]); }, 4);
for (let n = 0; n < count; n += 50) await Promise.all(Array.from({ length: Math.min(50, count - n) }, (_, i) => come(n + i)));
const came = crowd.filter((v) => v.on).length;
await rest(1000); counting = true; const from = performance.now(); await rest(seconds * 1000); counting = false;
const time = (performance.now() - from) / 1000, still = crowd.filter((v) => v.on).length, each = Math.max(still, 1) * time;
over = true; clearInterval(feet); for (const v of crowd) v.ws.close();
pings.sort((a, b) => a - b); const at = (p) => (pings[Math.min(pings.length - 1, Math.floor(pings.length * p))] ?? NaN).toFixed(1);
console.log(`connected ${came} of ${count}, still there after ${time.toFixed(0)} s: ${still}${Object.keys(lost).length ? `, sent away: ${JSON.stringify(lost)}` : ''}
each hears ${(messages / each).toFixed(1)} messages and ${(bytes / each / 1024).toFixed(1)} KB a second
ping: median ${at(0.5)} ms, p95 ${at(0.95)} ms, max ${at(1)} ms (${pings.length} answers)`);
