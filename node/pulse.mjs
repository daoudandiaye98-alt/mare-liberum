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
//   5. Who holds the buffers (since 3.162.3).  An hour after the start the buffers outside the heap held 560 MB and grew. Most
//      of them are known by size without asking anyone: the sea's own text with its columns (node/mem.mjs reads the whole
//      file into one buffer), the table of countries (node/geoip.mjs) and the shelf of ready answers (node/shelf.mjs). The
//      pulse reads what its caller says they hold, and the rest: whatever the buffers hold beyond them. A rest that grows
//      through the day is a leak somewhere else; a rest that stays is the ground the node stands on. The buffers right
//      after the start are kept too, and the next node reads the buffers the last one held.
//   6. How the last node ended (since 3.162.3).  A node that is asked to stop and still runs says so in its file before it
//      ends (end()). A node that was killed from outside, by the system for its memory or after a hang, cannot: the next
//      node reads its file without that word. So a start with no line of the watch and no build, after a node that said
//      nothing, was the system's doing.
//   7. Which names the state holds (since 3.163.1).  In one hour of a wave of calls the state took 16,265 new names and the
//      shelf grew with it. The shelf has its size (96 MB, since 3.197 2,000 answers and 32 MB; the answers nobody asked for longest make room first), so the pulse
//      says how many answers it holds. The state has none: each copy of it (node/disk.mjs) counts its names by family, the
//      part of a name before its first colon, and the pulse shows the largest families by that name, how many families there
//      are and how large the largest is. A family that grows through the day without end is what the next release lets go.
//      A family is shown only by a plain short word of the code (letters and digits) and never by one that reads like money
//      or an address; whatever is not shown is still counted in state_families and state_names_largest.
//   8. Why the last node ended (since 3.197).  On 11.12. a node started again at 07:59 with no build, no line of the watch and
//      no start of the server, and it had said that it was ending: so it was asked to stop, or an error nobody caught ended
//      it, and nothing told which. A node that ends now also says why, as a number (END_WHY): 1 a SIGTERM (the service was
//      stopped or started again), 2 a SIGINT, 3 an error nobody caught. The next node reads it. The error itself stays in the
//      node's own log: its words could hold a path or a caller, so the pulse keeps only its number. And it counts the promises
//      that failed with nobody to hear them since the node started; those are logged and do not end the node.
//   9. When and how often (since 3.197).  A copy of the state took 10 s once and 4 s the hour after; the count of one copy
//      hid the slow one. The pulse now shows how many copies were written today and the longest of them, how long reading
//      the state took when this node started, and the minute of the UTC day at which the longest wait of the loop began, so
//      a long wait can be laid beside what the node did at that minute (a copy, the turn of the day, a build).
//  10. The whole day (since 3.208).  On 11.12. the node started 16 times before 20:00, once for each build, and each start
//      began the numbers of the day again: the longest copy of the state and the longest wait of the loop were only those of
//      the last node, so a slow copy an hour before was gone. The file the pulse keeps now also carries what the nodes of
//      the same UTC day saw together (today_all): the stalls and the copies added up, the longest wait (and its minute), the
//      highest heap and rss and the longest copy as the highest of them. The next node of that day reads it and goes on from
//      there; a file of another day carries nothing. These are at least what happened: a node that is killed loses its last
//      minute. The numbers of the node itself stay as they were (..._today, ..._since_start), the day of all nodes stands
//      beside them as ..._today_all.
// Everything here is a whole number about the node itself: no caller, no address, no path, no key. This leaf imports nothing
// of the sea.
import { getHeapStatistics } from 'node:v8';
import { readFileSync, writeFileSync, renameSync, statSync, openSync, readSync, closeSync } from 'node:fs';

export const PULSE = Object.freeze({ everyMs: 1000, stallMs: 5000, keepMs: 60_000, families: 6 });
// (since 3.197) why a node ended, as the number its file keeps: the signal that asked it to stop, or the error nobody caught
export const END_WHY = Object.freeze({ SIGTERM: 1, SIGINT: 2, uncaughtException: 3 });

const mb = (bytes) => (Number.isFinite(bytes) && bytes >= 0 ? Math.round(bytes / 1048576) : null);
const whole = (x) => (Number.isInteger(x) && x >= 0 ? x : null);
const dayOf = (t) => new Date(t).toISOString().slice(0, 10);
// (since 3.163.1) a family of names is shown by its word only when that word is a plain short word of the code
const SHOWN = /^[a-z][a-z0-9]{0,23}$/, UNSAID = /usd|wallet|payer|from|tx|address|sum|amount/i;
const shownFamily = (f) => SHOWN.test(f) && !UNSAID.test(f) && f !== 'largest';

// (since 3.163.1) the families of names a copy of the state counted ({ family: names }): the largest `top` by a shown word,
// how many families there are, how many names the largest holds; nothing when no copy counted them yet
export function familiesOf(fam, top = PULSE.families) {
  if (!fam || typeof fam !== 'object') return { shown: {}, families: null, largest: null };
  const all = Object.entries(fam).filter(([, n]) => Number.isInteger(n) && n > 0).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
  const shown = {};
  for (const [f, n] of all) { if (Object.keys(shown).length >= top) break; if (shownFamily(f)) shown[`state_names_${f}`] = n; }
  return { shown, families: all.length, largest: all.length ? all[0][1] : 0 };
}

// what the last node wrote: only whole numbers and a day are taken; anything else reads as nothing
export function parsePulse(text) {
  let j; try { j = JSON.parse(text); } catch { return null; }
  if (!j || typeof j !== 'object' || j.v !== 1 || typeof j.day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(j.day)) return null;
  const at = typeof j.at === 'string' && Number.isFinite(Date.parse(j.at)) ? j.at : null;
  if (!at) return null;
  // (since 3.162.3) ended: 1 the last node said it was ending, 0 it did not, null its file is older than the word
  return { at, day: j.day, heap_used_mb: whole(j.heap_used_mb), heap_limit_mb: whole(j.heap_limit_mb), stalls: whole(j.stalls) ?? 0, longest_ms: whole(j.longest_ms) ?? 0, starts: whole(j.starts) ?? 0, rss_mb: whole(j.rss_mb), buffers_mb: whole(j.buffers_mb), ended: j.ended === 1 ? 1 : j.ended === 0 ? 0 : null };
}

// (since 3.197) why the last node ended, from its file: 1, 2 or 3 as END_WHY says; 0 when it said it was ending but not why
// (a file older than the word, or a number END_WHY does not know); null when it did not say it was ending, or there is no file
export function whyOf(text) {
  const p = parsePulse(text);
  if (!p || p.ended !== 1) return null;
  const j = JSON.parse(text);
  return Object.values(END_WHY).includes(j.why) ? j.why : 0;
}

// (since 3.208) what the nodes of one UTC day saw together, as the file of the last node carries it (today_all)
export const DAY_ALL = Object.freeze(['stalls', 'longest_ms', 'longest_minute', 'heap_peak_mb', 'rss_peak_mb', 'saves', 'save_ms_max']);

// (since 3.208) the day of the nodes before this one, from the last node's file: { day, ...DAY_ALL } with whole numbers or
// nothing; a minute of the day lies between 0 and 1439. A file older than 3.208 holds only its own node: its stalls, its
// longest wait (no minute), its heap and rss as it last wrote them, no copies. null when the file is not the pulse's own.
export function allOf(text) {
  const p = parsePulse(text); if (!p) return null;
  const a = JSON.parse(text).today_all;
  if (!a || typeof a !== 'object') return { day: p.day, stalls: p.stalls, longest_ms: p.longest_ms, longest_minute: null, heap_peak_mb: p.heap_used_mb, rss_peak_mb: p.rss_mb, saves: null, save_ms_max: null };
  const out = { day: p.day };
  for (const k of DAY_ALL) out[k] = whole(a[k]);
  if (out.longest_minute !== null && out.longest_minute > 1439) out.longest_minute = null;
  return out;
}

// (since 3.162.3) how many bytes a file holds once it is read into memory whole: the size of the file itself, or, for a file
// kept as gzip (its own name ends in .gz, or only <file>.gz is there), the size gzip wrote into its last four bytes (exact
// below 4 GB). null when there is neither. It reads four bytes, never the file.
export function textBytes(file) {
  if (!file || typeof file !== 'string') return null;
  const gz = file.endsWith('.gz') ? file : null;
  if (!gz) { try { return statSync(file).size; } catch {} }
  const g = gz || `${file}.gz`;
  let fd = null;
  try {
    const size = statSync(g).size; if (size < 18) return null;
    fd = openSync(g, 'r'); const b = Buffer.alloc(4); if (readSync(fd, b, 0, 4, size - 4) !== 4) return null;
    return b.readUInt32LE(0);
  } catch { return null; } finally { if (fd !== null) { try { closeSync(fd); } catch {} } }
}

// the pulse of one node. file: where it is kept between two nodes (null keeps nothing); now and heap can be given by a proof;
// timers: false leaves the beating to the caller (beat()), as the proofs do
// (since 3.162.2) usage: the memory the system gives the process (process.memoryUsage); state: what the state on disk holds,
// { names, bytes, ms } (node/disk.mjs state(): its names and its last copy), or null where the node keeps no state on disk
// (since 3.162.3) owners: what the known holders of buffers hold, in bytes, { sea, geo, shelf } (a holder that is not there
// reads as nothing); null where the caller knows none
// (since 3.163.1) state may also say families ({ family: names }, node/disk.mjs state().families); owners may also say entries,
// how many answers the shelf holds
// (since 3.197) owners may also say evicted, how many answers the shelf let go since this node started
// (since 3.197) cause(sig) says why the node is ending before end() writes it: the first cause stays; unhandled() counts one
// promise that failed with nobody to hear it
// (since 3.197) state may also say loadMs, how long reading the state took at the start, and pace, { day, saves, slowest }:
// how many copies were written on that UTC day and the longest of them in ms (node/disk.mjs state())
export function createPulse({ file = null, now = Date.now, heap = getHeapStatistics, usage = () => process.memoryUsage(), state = null, owners = null, timers = true, log = () => {}, ...o } = {}) {
  const c = { ...PULSE, ...o };
  const read = () => { try { const h = heap(); return { used: mb(h.used_heap_size), limit: mb(h.heap_size_limit) }; } catch { return { used: null, limit: null }; } };
  const outside = () => { try { const u = usage(); return { rss: mb(u.rss), external: mb(u.external), buffers: mb(u.arrayBuffers) }; } catch { return { rss: null, external: null, buffers: null }; } };
  const stateOf = () => { if (!state) return { names: null, bytes: null, ms: null }; try { const x = state() || {}; return { names: whole(x.names), bytes: mb(x.bytes), ms: whole(x.ms) }; } catch { return { names: null, bytes: null, ms: null }; } };
  const ownersOf = () => { if (!owners) return { sea: null, geo: null, shelf: null }; try { const x = owners() || {}; return { sea: mb(x.sea), geo: mb(x.geo), shelf: mb(x.shelf) }; } catch { return { sea: null, geo: null, shelf: null }; } };
  const familiesNow = () => { if (!state) return familiesOf(null); try { return familiesOf((state() || {}).families, c.families); } catch { return familiesOf(null); } };
  const entriesNow = () => { if (!owners) return null; try { return whole((owners() || {}).entries); } catch { return null; } };
  const evictedNow = () => { if (!owners) return null; try { return whole((owners() || {}).evicted); } catch { return null; } };
  // (since 3.197) the pace of the copies of the state, read only for the day it names, and the reading at the start
  const paceOf = () => {
    const none = { day: null, saves: null, slowest: null, loadMs: null };
    if (!state) return none;
    try { const x = state() || {}, p = x.pace && typeof x.pace === 'object' ? x.pace : {}; return { day: typeof p.day === 'string' ? p.day : null, saves: whole(p.saves), slowest: whole(p.slowest), loadMs: whole(x.loadMs) }; } catch { return none; }
  };
  // (since 3.248) a state that is written as it changes (node/journal.mjs): how large the file of the changes is, and the longest writing
  // of the day; nothing where the state is written whole
  const journalOf = () => { try { const x = (state?.() || {}).journal; return x ? { state_journal_mb: mb(x.bytes), state_write_ms_max_today: whole(x.slowest) } : {}; } catch { return {}; } };
  let before = null, ended = 0;
  if (file) { try { before = parsePulse(readFileSync(file, 'utf8')); } catch {} }
  // (since 3.197) why the last node ended, and why this one ends (0 until it is told), and the promises that failed unheard
  let beforeWhy = null, why = 0, rejections = 0;
  if (file) { try { beforeWhy = whyOf(readFileSync(file, 'utf8')); } catch {} }
  // (since 3.208) what the nodes before this one saw on their UTC day; it counts only while this node is on the same day
  let earlier = null;
  if (file) { try { earlier = allOf(readFileSync(file, 'utf8')); } catch {} }
  const t0 = now();
  let day = dayOf(t0), stalls = 0, longest = 0, peak = read().used ?? 0, rssPeak = outside().rss ?? 0;
  // (since 3.197) when the longest wait of the day began (ms), none before the first late beat
  let longestAt = null;
  // (since 3.162.3) the buffers right after the start: what the node stands on before the first caller
  const buffersAtStart = outside().buffers;
  // a start on the same day as the last node's file is one more start of that day; the first file of a day starts at one
  let starts = before && before.day === day ? before.starts + 1 : 1;
  let expected = t0 + c.everyMs, kept = t0, timer = null;
  // (since 3.208) the minute of the UTC day of a moment; the higher of two numbers where either may be nothing
  const minuteOf = (t) => Math.max(0, Math.floor((t - Date.parse(`${day}T00:00:00Z`)) / 60_000));
  const higher = (a, b) => (a === null || a === undefined ? b ?? null : b === null || b === undefined ? a : Math.max(a, b));
  // (since 3.208) the day of all nodes: what the nodes before saw on this UTC day joined with what this node saw
  function todayAll() {
    const e = earlier && earlier.day === day ? earlier : null, pc = paceOf();
    const saves = pc.day === day ? pc.saves ?? 0 : 0, slowest = pc.day === day ? pc.slowest : null;
    const theirs = e && (e.longest_ms ?? 0) >= longest && (e.longest_ms ?? 0) > 0;
    return {
      stalls: (e?.stalls ?? 0) + stalls,
      longest_ms: higher(e?.longest_ms, longest),
      longest_minute: theirs ? e.longest_minute : longestAt === null ? null : minuteOf(longestAt),
      heap_peak_mb: higher(e?.heap_peak_mb, whole(peak)),
      rss_peak_mb: higher(e?.rss_peak_mb, whole(rssPeak)),
      saves: state ? (e?.saves ?? 0) + saves : null,
      save_ms_max: higher(e?.save_ms_max, slowest),
    };
  }

  // the day turns at midnight UTC: the counts of the day begin again, the start of this node lies on the day before
  const roll = (t) => { const d = dayOf(t); if (d !== day) { day = d; stalls = 0; longest = 0; peak = read().used ?? 0; rssPeak = outside().rss ?? 0; starts = 0; longestAt = null; } };
  function keep(t = now()) {
    if (!file) return false;
    const h = read();
    const x = outside();
    const line = JSON.stringify({ v: 1, at: new Date(t).toISOString(), day, heap_used_mb: h.used, heap_limit_mb: h.limit, stalls, longest_ms: longest, starts, rss_mb: x.rss, buffers_mb: x.buffers, ended });
    // (since 3.197) only a node that says it is ending says why, and only when it was told
    const text = ended && why ? JSON.stringify({ ...JSON.parse(line), why }) : line;
    // (since 3.208) beside the node's own numbers, what the nodes of this UTC day saw together, for the next node to go on from
    const body = JSON.stringify({ ...JSON.parse(text), today_all: todayAll() });
    try { writeFileSync(`${file}.tmp`, body); renameSync(`${file}.tmp`, file); kept = t; return true; } catch (e) { log('mare_pulse', e?.message); return false; }
  }
  // one beat: how late it came, what the heap holds now; a stall is written down at once, the rest once a minute
  function beat(t = now()) {
    roll(t);
    const late = Math.max(0, Math.round(t - expected)); expected = t + c.everyMs;
    if (late > longest) longestAt = t - late;
    if (late > longest) longest = late;
    const stalled = late >= c.stallMs; if (stalled) stalls++;
    const u = read().used; if (u !== null && u > peak) peak = u;
    const r = outside().rss; if (r !== null && r > rssPeak) rssPeak = r;
    if (stalled || t - kept >= c.keepMs) keep(t);
    return late;
  }
  if (timers) { timer = setInterval(() => beat(), c.everyMs); timer.unref?.(); }

  // (since 3.162.3) the node is asked to stop and still runs: it says so in its file, and every later write says it as well
  function end(t = now()) { ended = 1; return keep(t); }
  // (since 3.197) why the node is ending, by the name of the signal or 'uncaughtException'; a name END_WHY does not know is no cause
  function cause(sig) { const n = END_WHY[sig]; if (n && !why) why = n; return why; }

  return {
    beat, keep, end, cause,
    unhandled() { rejections++; return rejections; },
    stop() { if (timer) clearInterval(timer); timer = null; },
    // for /status.json counts: whole numbers (or null), nothing else
    counts() {
      roll(now()); const h = read(), x = outside(), s = stateOf(), w = ownersOf();
      const known = [w.sea, w.geo, w.shelf].reduce((t, v) => t + (v ?? 0), 0), fam = familiesNow();
      return {
        node_heap_used_mb: h.used, node_heap_limit_mb: h.limit, node_heap_peak_mb_today: whole(peak),
        loop_stalls_today: stalls, loop_longest_ms_today: longest, node_starts_today: starts,
        node_up_minutes: Math.max(0, Math.floor((now() - t0) / 60_000)),
        node_heap_before_start_mb: before ? before.heap_used_mb : null, loop_longest_ms_before_start: before ? before.longest_ms : null,
        // (since 3.162.2) outside the heap, and the state on disk
        node_rss_mb: x.rss, node_rss_peak_mb_today: whole(rssPeak), node_external_mb: x.external, node_array_buffers_mb: x.buffers,
        node_rss_before_start_mb: before ? before.rss_mb : null,
        state_names: s.names, state_file_mb: s.bytes, state_save_ms: s.ms,
        // (since 3.162.3) who holds the buffers, the rest beyond them, the buffers at the start and before it, how the last node ended
        buffers_sea_mb: w.sea, buffers_geo_mb: w.geo, buffers_shelf_mb: w.shelf,
        buffers_rest_mb: x.buffers === null || !owners ? null : Math.max(0, x.buffers - known),
        node_array_buffers_start_mb: buffersAtStart, node_array_buffers_before_start_mb: before ? before.buffers_mb : null,
        node_end_said_before_start: before ? before.ended : null,
        // (since 3.163.1) how many answers the shelf holds; the families of names the state holds, the largest by their word
        shelf_entries: entriesNow(), state_families: fam.families, state_names_largest: fam.largest, ...fam.shown,
        // (since 3.197) how many answers the shelf let go since this node started: for their number, their size or their age
        shelf_evicted_since_start: evictedNow(),
        // (since 3.197) why the last node ended (END_WHY; 0 said it was ending but not why), the promises that failed unheard
        node_end_why_before_start: beforeWhy, unhandled_since_start: rejections,
        // (since 3.197) the copies of the state written today and the longest of them (none today: 0 and nothing), how long
        // the reading took at the start, and the minute of the UTC day (0 to 1439) at which the longest wait of the loop began
        ...((pc) => ({
          state_saves_today: state ? (pc.day === day ? pc.saves ?? 0 : 0) : null,
          state_save_ms_max_today: pc.day === day ? pc.slowest : null,
          state_load_ms: pc.loadMs,
        }))(paceOf()),
        ...journalOf(),
        loop_longest_minute_today: longestAt === null ? null : Math.max(0, Math.floor((longestAt - Date.parse(`${day}T00:00:00Z`)) / 60_000)),
        // (since 3.208) the same over every node of the UTC day, carried from one start to the next by the file it keeps
        ...((a) => ({
          loop_stalls_today_all: a.stalls, loop_longest_ms_today_all: a.longest_ms, loop_longest_minute_today_all: a.longest_minute,
          node_heap_peak_mb_today_all: a.heap_peak_mb, node_rss_peak_mb_today_all: a.rss_peak_mb,
          state_saves_today_all: a.saves, state_save_ms_max_today_all: a.save_ms_max,
        }))(todayAll()),
      };
    },
    get timer() { return timer; },
  };
}
