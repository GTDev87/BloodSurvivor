// Effects and music with Web Audio. Nothing is loaded before the first touch or key: only then a browser lets sound begin.
/* global SOUNDS */ // from tools/build.mjs: { effects: [names], loops: what assets/sound/loops.json says, { track: { start, length, files } } in seconds; with `once` it does not go round, and has to be in time with what is seen }
const AT = [-1, 0.33, 0.66]; // the level from which a stem is heard
const VOICES = 24, SAME = 4, TOGETHER = 0.025; // the same effect twice within this many seconds would only be louder
const CROWD = ['battle', 'carnival']; // what is heard between the bosses, at each of the two places
let ctx = null, end = null, effectsReady = null, crowd = 'battle', want = '', level = 0, asked = 0, playing = null; const effects = new Map(), voices = [], tracks = new Map();

async function load(name) { try { const r = await fetch(`assets/sound/${name}.m4a`); return r.ok ? await ctx.decodeAudioData(await r.arrayBuffer()) : null; } catch { return null; } } // without it the game goes on
async function loadEffects() { const left = [...SOUNDS.effects]; await Promise.all(Array.from({ length: 6 }, async () => { for (let n; (n = left.shift()); ) effects.set(n, await load(n)); })); }

function open() {
  try { ctx = new AudioContext({ latencyHint: 'interactive' }); } catch { return; } // refused, as when too many pages hold one: the next touch asks again
  end = ctx.createDynamicsCompressor(); end.threshold.value = -12; end.ratio.value = 8; end.attack.value = 0.002; end.release.value = 0.18; end.connect(ctx.destination);
  // A few voices more than may be heard: one that is cut off needs a moment to fade.
  for (let i = 0; i < VOICES + 8; i++) { const gain = ctx.createGain(), pan = ctx.createStereoPanner(); gain.connect(pan).connect(end); voices.push({ gain, pan, source: null, name: '', at: 0 }); }
  effectsReady = loadEffects(); effectsReady.then(follow);
}
/** Call it in answer to every touch and key. */
export function wake() { if (!ctx) open(); if (ctx && ctx.state !== 'running' && !document.hidden) ctx.resume().catch(() => {}); }
export function shown(on) { if (ctx) (on ? ctx.resume() : ctx.suspend()).catch(() => {}); }

function hush(v) { v.name = ''; v.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.006); v.source.stop(ctx.currentTime + 0.04); }
export function play(name, volume, pan, pitch) {
  const sound = effects.get(name); if (!(volume > 0) || !sound || ctx.state !== 'running') return;
  const now = ctx.currentTime, heard = voices.filter((v) => v.name), same = heard.filter((v) => v.name === name), oldest = (list) => list.reduce((a, b) => (b.at < a.at ? b : a));
  if (same.some((v) => now - v.at < TOGETHER)) return; if (same.length >= SAME) hush(oldest(same)); else if (heard.length >= VOICES) hush(oldest(heard));
  const v = voices.find((x) => !x.source); if (!v) return; const s = ctx.createBufferSource(); s.buffer = sound; s.playbackRate.value = pitch * (name === 'step' ? 1 : 0.96 + Math.random() * 0.08); // no two alike, but what plays along with the band has to be in tune
  v.gain.gain.cancelScheduledValues(0); v.gain.gain.setValueAtTime(volume, now); v.pan.pan.setValueAtTime(Math.max(-1, Math.min(1, pan)), now); Object.assign(v, { source: s, name, at: now });
  s.connect(v.gain); s.onended = () => { s.disconnect(); v.source = null; v.name = ''; }; s.start();
}

const loudness = (i) => Math.max(0, Math.min(1, (level - AT[i]) / 0.12)); // no step where the level hovers about the border
/** `now`: how much of it, 0..1; of a track that is played once the second at which it should be. */
export function music(track, now) { if (track === want && Math.abs(now - level) < 0.01) return; level = now; want = track; asked = ctx?.currentTime ?? 0; follow(); }
const due = () => level + ctx.currentTime - asked + (ctx.outputLatency || 0); // what is played now is heard a little later
const fetched = (track) => { if (!tracks.has(track)) tracks.set(track, Promise.all(SOUNDS.loops[track].files.map(load))); return tracks.get(track); };
/** Brings what is heard in line with what is wanted. */
async function follow() {
  if (!ctx || !effectsReady) return; const now = ctx.currentTime, once = !!SOUNDS.loops[want]?.once;
  if (playing && playing.track === want && once && Math.abs(playing.from + now - playing.at - due()) < playing.slack) return;
  if (playing && playing.track === want && !once) { playing.parts.forEach((p, i) => p.gain.gain.setTargetAtTime(loudness(i), now, 0.7)); return; }
  const slack = playing && playing.track === want ? playing.slack * 2 : 0.12; // it is put right with a jump; rather a little off than jumping all the time
  if (playing) { const old = playing; playing = null;
    // Before a track that is played once the old one runs down, as if somebody had pulled the plug.
    const cut = once && old.track !== want; old.gain.gain.setTargetAtTime(0, cut ? now + 0.75 : now, old.track === want ? 0.02 : cut ? 0.08 : 0.5);
    for (const p of old.parts) { if (cut) { p.source.playbackRate.setValueAtTime(1, now); p.source.playbackRate.linearRampToValueAtTime(0.05, now + 0.9); } p.source.onended = () => { p.source.disconnect(); p.gain.disconnect(); old.gain.disconnect(); }; p.source.stop(now + 3); } }
  const track = want, loop = SOUNDS.loops[track]; if (!loop) return; await effectsReady; if (want !== track) return;
  if (CROWD.includes(track)) crowd = track;
  for (const t of tracks.keys()) if (t !== track && t !== crowd && !SOUNDS.loops[t]?.once) tracks.delete(t); // unpacked they take twenty megabytes and more, and only what is heard between the bosses comes back again and again
  const sounds = await fetched(track); if (want !== track || playing) return;
  if (track === 'battle') for (const t in SOUNDS.loops) if (SOUNDS.loops[t].once) fetched(t); // it cannot be waited for when its time has come
  const gain = ctx.createGain(), at = ctx.currentTime + 0.05; gain.gain.setValueAtTime(once ? 1 : 0, at); if (!once) gain.gain.setTargetAtTime(1, at, 0.4); gain.connect(end); const from = once ? due() + 0.05 : 0;
  playing = { track, gain, at, from, slack, parts: sounds.map((sound, i) => {
    const g = ctx.createGain(), s = ctx.createBufferSource(); g.gain.value = loudness(i); s.buffer = sound; s.connect(g).connect(gain);
    // The file goes on for two seconds after the end of the loop, so the seam lies where the sound is the same on both sides, whatever silence the packing has put in front.
    if (once) s.start(at, Math.max(0, from)); else { s.loop = true; s.loopStart = loop.start; s.loopEnd = loop.start + loop.length; s.start(at); } return { gain: g, source: s };
  }) };
}
/** For tests. */
export const heard = () => ({ state: ctx?.state ?? 'none', effects: [...effects.values()].filter(Boolean).length, voices: voices.filter((v) => v.name).length, track: playing?.track ?? '', second: playing ? +(playing.from + ctx.currentTime - playing.at).toFixed(2) : 0, stems: playing?.parts.map((p) => +p.gain.gain.value.toFixed(2)) ?? [] });
