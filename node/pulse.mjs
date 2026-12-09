// Mare Liberum · the node's own pulse (since 3.162.1)
// Since 3.162.0 went live the watch (deploy/watch.sh) has had to start the node again nine times in one night: /robots.txt
// went unanswered for more than a minute, so the event loop stood still. Nothing the node said told why. This leaf measures
// it from the inside, in the node that serves, without guessing a cause:
//   1. The loop.  A timer is asked to beat once a second; a beat that comes late by stallMs or more is a stall. The longest
//      lateness of the day is kept as well, so a stall that ends is counted when the loop runs again.
//   2. The heap.  How much of it is used, its limit (--max-old-space-size), and the highest use of the day: a heap close to
//      its limit makes the collector run again and again, and that alone can stop a loop.
//   3. Before the start.  A node that hangs until it is started again cannot say anything afterwards. So once a minute (and
//      at once after a stall) the pulse writes one small file beside the state on disk; the next node reads it when it starts
//      and shows what the last one saw a minute before it ended: its heap, its longest stall, and how often the node started
//      today.
//   4. Outside the heap (since 3.162.2).  The heap stayed near 700 MB after the start while the server counted the node at
//      2.3 GB: most of what grows lies outside it. So the pulse also reads the memory the system gives the process (rss), the
//      part of it held by buffers outside the heap (external, array buffers), the highest rss of the day, and, when the node
//      keeps its state on disk, how many names that state holds, how large its copy is and how long the last copy took.
// Everything here is a whole number about the node itself: no caller, no address, no path, no key. This leaf imports nothing
// of the sea.
import { getHeapStatistics } from 'node:v8';
import { readFileSync, writeFileSync, renameSync } from 'node:fs';

export const PULSE = Object.freeze({ everyMs: 1000, stallMs: 5000, keepMs: 60_000 });

const mb = (bytes) => (Number.isFinite(bytes) && bytes >= 0 ? Math.round(bytes / 1048576) : null);
const whole = (x) => (Number.isInteger(x) && x >= 0 ? x : null);
const dayOf = (t) => new Date(t).toISOString().slice(0, 10);

// what the last node wrote: only whole numbers and a day are taken; anything else reads as nothing
export function parsePulse(text) {
  let j; try { j = JSON.parse(text); } catch { return null; }
  if (!j || typeof j !== 'object' || j.v !== 1 || typeof j.day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(j.day)) return null;
  const at = typeof j.at === 'string' && Number.isFinite(Date.parse(j.at)) ? j.at : null;
  if (!at) return null;
  return { at, day: j.day, heap_used_mb: whole(j.heap_used_mb), heap_limit_mb: whole(j.heap_limit_mb), stalls: whole(j.stalls) ?? 0, longest_ms: whole(j.longest_ms) ?? 0, starts: whole(j.starts) ?? 0, rss_mb: whole(j.rss_mb) };
}

// the pulse of one node. file: where it is kept between two nodes (null keeps nothing); now and heap can be given by a proof;
// timers: false leaves the beating to the caller (beat()), as the proofs do
// (since 3.162.2) usage: the memory the system gives the process (process.memoryUsage); state: what the state on disk holds,
// { names, bytes, ms } (node/disk.mjs state(): its names and its last copy), or null where the node keeps no state on disk
export function createPulse({ file = null, now = Date.now, heap = getHeapStatistics, usage = () => process.memoryUsage(), state = null, timers = true, log = () => {}, ...o } = {}) {
  const c = { ...PULSE, ...o };
  const read = () => { try { const h = heap(); return { used: mb(h.used_heap_size), limit: mb(h.heap_size_limit) }; } catch { return { used: null, limit: null }; } };
  const outside = () => { try { const u = usage(); return { rss: mb(u.rss), external: mb(u.external), buffers: mb(u.arrayBuffers) }; } catch { return { rss: null, external: null, buffers: null }; } };
  const stateOf = () => { if (!state) return { names: null, bytes: null, ms: null }; try { const x = state() || {}; return { names: whole(x.names), bytes: mb(x.bytes), ms: whole(x.ms) }; } catch { return { names: null, bytes: null, ms: null }; } };
  let before = null;
  if (file) { try { before = parsePulse(readFileSync(file, 'utf8')); } catch {} }
  const t0 = now();
  let day = dayOf(t0), stalls = 0, longest = 0, peak = read().used ?? 0, rssPeak = outside().rss ?? 0;
  // a start on the same day as the last node's file is one more start of that day; the first file of a day starts at one
  let starts = before && before.day === day ? before.starts + 1 : 1;
  let expected = t0 + c.everyMs, kept = t0, timer = null;

  // the day turns at midnight UTC: the counts of the day begin again, the start of this node lies on the day before
  const roll = (t) => { const d = dayOf(t); if (d !== day) { day = d; stalls = 0; longest = 0; peak = read().used ?? 0; rssPeak = outside().rss ?? 0; starts = 0; } };
  function keep(t = now()) {
    if (!file) return false;
    const h = read();
    const line = JSON.stringify({ v: 1, at: new Date(t).toISOString(), day, heap_used_mb: h.used, heap_limit_mb: h.limit, stalls, longest_ms: longest, starts, rss_mb: outside().rss });
    try { writeFileSync(`${file}.tmp`, line); renameSync(`${file}.tmp`, file); kept = t; return true; } catch (e) { log('mare_pulse', e?.message); return false; }
  }
  // one beat: how late it came, what the heap holds now; a stall is written down at once, the rest once a minute
  function beat(t = now()) {
    roll(t);
    const late = Math.max(0, Math.round(t - expected)); expected = t + c.everyMs;
    if (late > longest) longest = late;
    const stalled = late >= c.stallMs; if (stalled) stalls++;
    const u = read().used; if (u !== null && u > peak) peak = u;
    const r = outside().rss; if (r !== null && r > rssPeak) rssPeak = r;
    if (stalled || t - kept >= c.keepMs) keep(t);
    return late;
  }
  if (timers) { timer = setInterval(() => beat(), c.everyMs); timer.unref?.(); }

  return {
    beat, keep,
    stop() { if (timer) clearInterval(timer); timer = null; },
    // for /status.json counts: whole numbers (or null), nothing else
    counts() {
      roll(now()); const h = read(), x = outside(), s = stateOf();
      return {
        node_heap_used_mb: h.used, node_heap_limit_mb: h.limit, node_heap_peak_mb_today: whole(peak),
        loop_stalls_today: stalls, loop_longest_ms_today: longest, node_starts_today: starts,
        node_up_minutes: Math.max(0, Math.floor((now() - t0) / 60_000)),
        node_heap_before_start_mb: before ? before.heap_used_mb : null, loop_longest_ms_before_start: before ? before.longest_ms : null,
        // (since 3.162.2) outside the heap, and the state on disk
        node_rss_mb: x.rss, node_rss_peak_mb_today: whole(rssPeak), node_external_mb: x.external, node_array_buffers_mb: x.buffers,
        node_rss_before_start_mb: before ? before.rss_mb : null,
        state_names: s.names, state_file_mb: s.bytes, state_save_ms: s.ms,
      };
    },
    get timer() { return timer; },
  };
}
