// Finds the Blood compiler and the linkers it needs, and calls it. Install: https://github.com/anomalyco/blood, on a Mac also `brew install llvm lld`.
// Set BLOOD, or have the programs on the path, if they are somewhere else.
import { execFileSync } from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
export const ROOT = path.resolve(import.meta.dirname, '..');
const places = [path.join(os.homedir(), '.blood/bin'), '/opt/homebrew/opt/llvm/bin', '/opt/homebrew/opt/lld/bin', '/usr/local/opt/llvm/bin', '/usr/local/opt/lld/bin'].filter((p) => fs.existsSync(p)), PATH = [...places, process.env.PATH].join(path.delimiter);
const find = (name) => PATH.split(path.delimiter).map((d) => path.join(d, name)).find((f) => fs.existsSync(f)), ld = process.env.BLOOD_WASM_LD || find('wasm-ld');
export const env = { ...process.env, PATH, ...(ld && { BLOOD_WASM_LD: ld }) };
/** Runs the compiler. What it says goes to the terminal, or with `quiet` into the error that is thrown when it fails. */
export function blood(args, quiet = false) {
  if (!process.env.BLOOD && !find('blood')) { console.error('The Blood compiler was not found. See https://github.com/anomalyco/blood, or set BLOOD to its path.'); process.exit(1); }
  return execFileSync(process.env.BLOOD || find('blood'), args, { cwd: ROOT, env, encoding: 'utf8', stdio: quiet ? 'pipe' : 'inherit' });
}
/** When the newest source under these folders was written. */
export const written = (...dirs) => { const newest = (d) => fs.readdirSync(d, { withFileTypes: true }).reduce((t, e) => { const p = path.join(d, e.name); return Math.max(t, e.isDirectory() ? newest(p) : /\.(blood|js|css)$/.test(e.name) ? fs.statSync(p).mtimeMs : 0); }, 0); return Math.max(...dirs.map((d) => newest(path.join(ROOT, d)))); };
/** Compiles the package in this folder to build/<its name>.wasm unless it is there already and newer than its sources. */
export function wasm(pkg, sources, more = []) {
  const out = path.join(ROOT, `build/${path.basename(pkg)}.wasm`); if (fs.existsSync(out) && fs.statSync(out).mtimeMs > Math.max(written(...sources), fs.statSync(path.join(ROOT, 'workspace.blood')).mtimeMs)) return out;
  fs.mkdirSync(path.dirname(out), { recursive: true });
  try { blood(['build', pkg, '--emit', 'cdylib', '--target', 'wasm32-unknown-unknown', ...more, '-o', out], true); return out; }
  catch (e) { throw Error([e.stdout, e.stderr, e.stdout || e.stderr ? '' : e.message].filter(Boolean).join('\n')); }
}
if (process.argv[1] === import.meta.filename) try { blood(process.argv.slice(2)); } catch (e) { process.exit(e.status || 1); } // node tools/blood.mjs check
