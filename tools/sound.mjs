// Makes every sound and all music from sound/*.blood: BLOODSHOT=<checkout of BloodShot> node tools/sound.mjs
// Needs ffmpeg. The finished files lie in assets/sound, so only whoever changes sound/ has to run this.
import { execFileSync } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path';
const ROOT = path.resolve(import.meta.dirname, '..'), studio = process.env.BLOODSHOT;
if (!studio || !fs.existsSync(path.join(studio, 'scripts/bloodshot'))) { console.error('Set BLOODSHOT to a checkout of BloodShot.'); process.exit(1); }
const source = path.join(ROOT, 'sound'), study = path.join(studio, 'src/examples/studies/survivor'), wavs = path.join(ROOT, 'build/sound'), out = path.join(ROOT, 'assets/sound');
const run = (program, args, cwd) => execFileSync(program, args, { cwd, stdio: ['ignore', 'inherit', 'inherit'] });

/** The music and the files it is made of. The effect `boss` is the horn that announces the lord, so his music is called `boss-theme`. */
const MUSIC = { title: ['title'], battle: ['battle-1', 'battle-2', 'battle-3'], boss: ['boss-theme'], ball: ['ball'], carnival: ['carnival-1', 'carnival-2', 'carnival-3'], 'carnival-boss': ['carnival-boss'] };
/** Played once from its first sample to its last, in time with what is seen. */
const ONCE = ['ball'];
/** Every music file ends with its own first two seconds again. A loop from second 1 to second 1 + length therefore
 * never touches the ends of the file, where AAC adds silence, a different amount in every browser. */
const RATE = 48000, AGAIN = 2 * RATE, START = 1;

/** How many samples a WAV has on each side. */
function samples(file) {
  const b = fs.readFileSync(file); let at = 12;
  while (b.toString('latin1', at, at + 4) !== 'data') at += 8 + b.readUInt32LE(at + 4);
  return b.readUInt32LE(at + 4) / 4;
}

fs.rmSync(study, { recursive: true, force: true }); fs.rmSync(wavs, { recursive: true, force: true });
for (const d of [study, wavs, out]) fs.mkdirSync(d, { recursive: true });
for (const f of fs.readdirSync(source)) if (f.endsWith('.blood')) fs.copyFileSync(path.join(source, f), path.join(study, f));
run('./scripts/bloodshot', ['build', 'survivor'], studio);
run(path.join(studio, 'target/survivor'), [wavs], studio);

// Effects are the same on both sides: one side is taken as it is, since mixing them (-ac 1) makes them 3 dB louder.
// They take the encoder with the shortest run-up. Music takes Apple's where there is one, the same for all layers.
const apple = execFileSync('ffmpeg', ['-hide_banner', '-encoders'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).includes(' aac_at ');
const names = fs.readdirSync(wavs).filter((f) => f.endsWith('.wav')).map((f) => f.slice(0, -4)), music = Object.values(MUSIC).flat();
for (const name of names) {
  const how = !music.includes(name) ? ['-af', 'pan=mono|c0=c0', '-c:a', 'aac', '-b:a', '96k'] : ['-c:a', apple ? 'aac_at' : 'aac', '-b:a', /-\d$/.test(name) ? '112k' : '128k'];
  run('ffmpeg', ['-v', 'error', '-y', '-i', path.join(wavs, `${name}.wav`), ...how, '-map_metadata', '-1', '-fflags', '+bitexact', '-movflags', '+faststart', path.join(out, `${name}.m4a`)]);
}

const loops = {};
for (const [track, files] of Object.entries(MUSIC)) {
  const [n, ...others] = files.map((f) => samples(path.join(wavs, `${f}.wav`)));
  if (others.some((m) => m !== n)) throw Error(`The layers of ${track} differ in length.`);
  loops[track] = ONCE.includes(track) ? { once: true, start: 0, length: n / RATE, files } : { start: START, length: (n - AGAIN) / RATE, files };
}
fs.writeFileSync(path.join(out, 'loops.json'), `{\n${Object.entries(loops).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n')}\n}\n`);
const bytes = fs.readdirSync(out).reduce((sum, f) => sum + fs.statSync(path.join(out, f)).size, 0);
console.log(`${names.length} sounds in assets/sound, ${(bytes / 1e6).toFixed(2)} MB`);
