// Mare Liberum · relief (since 3.246): memory given back to the machine. A leaf: it imports nothing of the sea.
// A node that has answered half a million calls in a day holds pages it no longer uses: on 19 December 2026 its process stood at 2.6 GB with 1.1 GB in use, the machine had 600 MB left, and a release waits for 1,000. A full collection
// of the last-resort kind hands them back (measured: 1,282 MB to 485 at 336 in use). It stops the node for about two seconds, so it happens
// only when the machine is short, at most every three hours, and in the first minutes of an hour, when no release is due
import { readFileSync } from 'node:fs';
import { setFlagsFromString } from 'node:v8';
import { runInNewContext } from 'node:vm';

export const RELIEF = Object.freeze({ freeMB: 1100, rssMB: 1500, gapMs: 3 * 3600e3, minutes: Object.freeze([0, 4]), everyMs: 60_000 });
const machineFree = () => { try { return Math.round(Number(/^MemAvailable:\s+(\d+)/m.exec(readFileSync('/proc/meminfo', 'utf8'))?.[1]) / 1024) || null; } catch { return null; } };
export function createRelief({ free = machineFree, rss = () => process.memoryUsage().rss / 1048576, gc = null, now = Date.now, log = () => {}, ...o } = {}) {
  const c = { ...RELIEF, ...o }; let last = now() - c.gapMs + 20 * 60_000, timer = null, did = 0, run = gc; // never in the first twenty minutes of a node
  const collect = () => { if (!run) { setFlagsFromString('--expose_gc'); run = runInNewContext('gc'); } return run({ type: 'major', execution: 'sync', flavor: 'last-resort' }); };
  const api = {
    due(t = now()) { const m = new Date(t).getUTCMinutes(), f = free(); return f !== null && f < c.freeMB && rss() > c.rssMB && t - last >= c.gapMs && m >= c.minutes[0] && m <= c.minutes[1]; },
    turn() { const t = now(); if (!api.due(t)) return null; last = t; const was = Math.round(rss()), t0 = performance.now(); try { collect(); } catch (e) { log('mare_relief', e?.message); return null; } did++; const r = { was_mb: was, now_mb: Math.round(rss()), ms: Math.round(performance.now() - t0) }; log('mare_relief', `${r.was_mb} MB to ${r.now_mb} MB in ${r.ms} ms`); return r; },
    start() { if (!timer) { timer = setInterval(() => api.turn(), c.everyMs); timer.unref?.(); } return api; }, stop() { clearInterval(timer); timer = null; }, times: () => did,
  };
  return api;
}
