// Starts web.wasm and carries calls, text and lists over its border.
const D = new TextDecoder(), E = new TextEncoder();
let x = null, handle = null, inside = false, U8 = null, F32 = null; const waiting = [];

// When the memory grows, the old views are empty.
const views = () => { if (U8?.buffer !== x.memory.buffer) { U8 = new Uint8Array(x.memory.buffer); F32 = new Float32Array(x.memory.buffer); } };
export const bytes = (p, n) => { views(); p >>>= 0; return U8.subarray(p, p + n); };
export const floats = (p, n) => { views(); p >>>= 2; return F32.subarray(p, p + n); };
export const text = (p, n) => (n ? D.decode(bytes(p, n)) : '');

/** `answer`: from fetch. `imports`: the js_* functions. */
export async function load(answer, imports) {
  const r = await answer; if (!r.ok) throw Error(`${r.url}: ${r.status}`);
  const quick = /^application\/wasm/.test(r.headers.get('content-type')); // a server that does not know the type must not keep anybody from playing
  const { instance } = await (quick ? WebAssembly.instantiateStreaming(r, { env: imports }) : WebAssembly.instantiate(await r.arrayBuffer(), { env: imports }));
  x = instance.exports; x.__wasm_call_ctors?.();
}

/** Text and byte lists are lent to the program for the length of the call. */
function run(name, args) {
  const lent = [], lend = (b) => { const p = x.blood_alloc(b.length || 1, 16) >>> 0; bytes(p, b.length).set(b); lent.push([p, b.length || 1]); return [p, b.length]; };
  const r = x[name](...args.flatMap((a) => (typeof a === 'string' ? lend(E.encode(a)) : a instanceof Uint8Array ? lend(a) : [a])));
  for (const [p, n] of lent) x.blood_free(p, n);
  return r;
}
let broken = () => {}; export const onBroken = (f) => { broken = f; };
function guarded(name, args) {
  inside = true;
  try { return run(name, args); } catch (e) {
    // Four numbers: which trap, which expression, the function. Their names are in the stack, because the program is built with --symbols.
    const p = x.__blood_last_trap_ptr?.() >>> 0, [kind, at] = p ? new Uint32Array(x.memory.buffer, p, 4) : []; console.error(`The game stopped in ${name}, trap ${kind} at ${at}:`, e); handle = null; waiting.length = 0; broken();
  } finally { inside = false; }
}
export function start(...args) { handle = guarded('g_start', args) ?? null; }
/** Calls g_<name>. The program cannot be called while it runs, as when markup it removes had the focus: such calls wait their turn. Before the start and after a trap nothing happens. */
export function call(name, ...args) {
  if (handle === null) { return; } waiting.push([name, args]); if (inside) return;
  while (waiting.length) { const [n, a] = waiting.shift(); guarded('g_' + n, [handle, ...a]); }
}
