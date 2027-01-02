// The line to the server: opens by itself, again and again, and tells the game how it stands.
import { call } from './wasm.js';
const CONNECTING = 0, OPEN = 1, LOST = 2, PING = 8, EVERY = 5000, WAITS = [1000, 2000, 4000, 5000], REFUSED = 1008;
/** `rtt`: how long a word to the server and back takes, in milliseconds. */
export const link = { state: LOST, rtt: 0 };
let ws = null, tries = 0, again = 0, silent = 0, heard = false;

export function connect() {
  clearTimeout(again); if (link.state !== LOST) return;
  const mine = ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`); mine.binaryType = 'arraybuffer'; say(CONNECTING); silent = 0; heard = false;
  mine.onopen = () => { if (mine !== ws) return; tries = 0; say(OPEN); ping(); };
  mine.onclose = ({ code }) => { if (mine !== ws) return; if (code === REFUSED && !heard) renew(); lost(); };
  mine.onmessage = ({ data }) => {
    if (mine !== ws || typeof data === 'string') return; silent = 0; heard = true; const m = new Uint8Array(data);
    if (m.length === 5 && m[0] === PING) link.rtt = (performance.now() >>> 0) - new DataView(data).getUint32(1, true); else call('receive', m, performance.now());
  };
}
/** The server does not even want to hear the first word: there is a newer page. Once a minute at most, in case it is not that. */
function renew() { try { const key = 'bloodsurvivor.renewed', now = Date.now(); if (now - sessionStorage.getItem(key) < 60000) return; sessionStorage.setItem(key, now); location.reload(); } catch {} }
const say = (state) => { link.state = state; call('link', state); };
function lost() { ws = null; say(LOST); again = setTimeout(connect, WAITS[Math.min(tries++, WAITS.length - 1)]); }
/** Phones and changing networks leave lines that look open but are dead. Two pings without a word are enough to know. */
function ping() {
  if (link.state !== OPEN || leaving()) return; if (silent++ >= 2) { const old = ws; lost(); old.close(); return; }
  const m = new DataView(new ArrayBuffer(5)); m.setUint8(0, PING); m.setUint32(1, performance.now() >>> 0, true); ws.send(m);
}
setInterval(ping, EVERY);
/** A line that has begun to close brings nothing any more, though its end may be seconds away. The game hears of it a moment later, because it may be the one who is asking. */
const leaving = () => { if (ws.readyState === WebSocket.OPEN) return false; setTimeout(() => { if (ws?.readyState >= WebSocket.CLOSING) lost(); }); return true; };
/** Copies the message: the program's memory goes on changing. */
export const send = (message) => { if (link.state === OPEN && !leaving()) ws.send(message.slice()); };
/** Somebody looks at the page again, or the network is back: no waiting now. */
export const hurry = () => { if (link.state === LOST) { tries = 0; connect(); } };
addEventListener('online', hurry);
