// Builds the page into dist/: index.html with scripts, styles and typefaces inside, the program beside it under a name that changes with it, sounds, and everything that shrinks also zipped.
//   node tools/build.mjs
import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib'; import { createHash } from 'node:crypto'; import { pathToFileURL } from 'node:url'; import { build as bundle } from 'esbuild'; import { ROOT, wasm } from './blood.mjs';
const at = (p) => path.join(ROOT, p), DIST = at('dist'), SOUND = at('assets/sound'), kb = (n) => `${(n / 1024).toFixed(1)} KB`;
const SHARED = ['art', 'game', 'wire', 'web'].filter((d) => fs.existsSync(at(d))); // what the program is made of

/** Throws with the compiler's own words when something is wrong; dist/ is then left as it was. */
export async function build() {
  const program = fs.readFileSync(wasm('web', SHARED, ['--opt', '2', '--symbols'])), name = `web.${createHash('sha256').update(program).digest('hex').slice(0, 10)}.wasm`;
  // The page must not ask for sounds that are not there.
  const files = fs.existsSync(SOUND) ? fs.readdirSync(SOUND).filter((f) => f.endsWith('.m4a')) : [], loops = fs.existsSync(path.join(SOUND, 'loops.json')) ? JSON.parse(fs.readFileSync(path.join(SOUND, 'loops.json'), 'utf8')) : {};
  const sounds = { effects: files.map((f) => f.slice(0, -4)).filter((n) => !Object.values(loops).some((l) => l.files.includes(n))), loops }, how = { bundle: true, minify: true, write: false, charset: 'utf8', logLevel: 'silent' };
  const js = (await bundle({ ...how, entryPoints: [at('host/host.js')], format: 'iife', target: 'es2022', define: { SOUNDS: JSON.stringify(sounds) } })).outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
  const sheets = fs.readdirSync(at('host/css')).filter((f) => f.endsWith('.css')).sort((a, b) => (b === 'base.css') - (a === 'base.css') || a.localeCompare(b));
  const css = (await bundle({ ...how, stdin: { contents: sheets.map((f) => `@import "./host/css/${f}";`).join('\n'), loader: 'css', resolveDir: ROOT }, loader: { '.woff2': 'dataurl', '.png': 'dataurl', '.svg': 'dataurl' } })).outputFiles[0].text;
  const parts = { css, js, wasm: name }, html = fs.readFileSync(at('host/index.html'), 'utf8').replace(/{{(\w+)}}/g, (_, k) => parts[k].trim());

  fs.rmSync(DIST, { recursive: true, force: true }); fs.mkdirSync(path.join(DIST, 'assets/sound'), { recursive: true });
  fs.writeFileSync(path.join(DIST, 'index.html'), html); fs.writeFileSync(path.join(DIST, name), program); fs.copyFileSync(at('assets/icon.svg'), path.join(DIST, 'assets/icon.svg')); for (const f of files) fs.copyFileSync(path.join(SOUND, f), path.join(DIST, 'assets/sound', f));
  const said = []; for (const f of ['index.html', name, 'assets/icon.svg']) { const b = fs.readFileSync(path.join(DIST, f)), z = zlib.gzipSync(b, { level: 9 }); fs.writeFileSync(path.join(DIST, f + '.gz'), z); said.push(`${f} ${kb(b.length)} (${kb(z.length)} zipped)`); }
  return `dist/: ${said.join(', ')}, ${files.length} sounds ${kb(files.reduce((n, f) => n + fs.statSync(path.join(SOUND, f)).size, 0))}`;
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) build().then(console.log, (e) => { console.error(e.message); process.exit(1); });
