// Mare Liberum · what the node is doing right now (since change 379)
// The pulse (node/pulse.mjs) says that the loop stood still; it cannot say for whom. This leaf looks for some seconds with the profiler that lies in every Node
// (node:inspector), and gives back which functions had the time, which single pieces of work held everybody up, what the collector took, and how the machine
// around the node stands. Only for a session with a key that is valid now, through the signed door of the dock (node/dock.mjs, op "look"; node tools/dock.mjs xray).
// Nothing of a caller is in it: names of functions, files of this repository and numbers. It changes nothing and keeps nothing.
import { PerformanceObserver, monitorEventLoopDelay, constants as PC } from 'node:perf_hooks';
import { readFileSync } from 'node:fs';
import { cpus, loadavg, freemem, totalmem } from 'node:os';
import { join } from 'node:path';

export const XRAY = Object.freeze({ mostMs: 20_000, leastMs: 200, everyUs: 1000, names: 45, pieces: 30, pieceMs: 40, huntMs: 20 * 60_000, huntLeast: 1000, huntUs: 4000, huntOver: 700, huntKeep: 24 });
const KIND = { [PC.NODE_PERFORMANCE_GC_MAJOR]: 'major', [PC.NODE_PERFORMANCE_GC_MINOR]: 'minor', [PC.NODE_PERFORMANCE_GC_INCREMENTAL]: 'incremental', [PC.NODE_PERFORMANCE_GC_WEAKCB]: 'weak' };
const ms = (us) => Math.round(us / 100) / 10;

// a profile of V8 as three lists: who had the time himself, with whom beneath him, and the longest pieces between two moments of rest
export function readProfile(p, { names = XRAY.names, pieces = XRAY.pieces, pieceMs = XRAY.pieceMs } = {}) {
  const by = new Map(p.nodes.map((n) => [n.id, n])), up = new Map(); for (const n of p.nodes) for (const c of n.children || []) up.set(c, n.id);
  const nameOf = (n) => { const f = n.callFrame, file = String(f.url || '').split(/[?#]/)[0].split('/').pop(); return `${/^RegExp/.test(f.functionName) ? 'a pattern' /* it may hold a word somebody asked for */ : String(f.functionName || '(anon)').slice(0, 60)}${file ? ` ${file}:${f.lineNumber + 1}` : ''}`; }, chains = new Map();
  const chain = (id) => { let c = chains.get(id); if (!c) { c = new Set(); for (let x = id; x !== undefined; x = up.get(x)) c.add(nameOf(by.get(x))); chains.set(id, c); } return c; };
  const own = new Map(), under = new Map(), all = []; let busy = 0, idle = 0, cur = null, at = 0; const add = (m, k, v) => m.set(k, (m.get(k) || 0) + v);
  for (let i = 0; i < (p.samples || []).length; i++) {
    at += p.timeDeltas[i]; const id = p.samples[i], n = by.get(id), dt = Math.max(0, p.timeDeltas[i + 1] ?? 0); if (n.callFrame.functionName === '(idle)') { idle += dt; if (cur) { all.push(cur); cur = null; } continue; }
    busy += dt; add(own, nameOf(n), dt); cur ||= { at, us: 0, who: new Map(), own: new Map() }; cur.us += dt; add(cur.own, nameOf(n), dt); for (const k of chain(id)) { add(under, k, dt); add(cur.who, k, dt); }
  }
  if (cur) all.push(cur); const top = (m, k) => [...m].filter(([x]) => x !== '(root)').sort((a, b) => b[1] - a[1]).slice(0, k);
  return { busy_percent: busy + idle ? Math.round((busy / (busy + idle)) * 1000) / 10 : 0, own: top(own, names).map(([who, t]) => ({ who, ms: ms(t) })), under: top(under, names + 25).map(([who, t]) => ({ who, ms: ms(t) })),
    pieces: all.filter((x) => x.us >= pieceMs * 1000).sort((a, b) => b.us - a.us).slice(0, pieces).map((x) => ({ at_ms: Math.round(x.at / 1000), ms: ms(x.us), own: top(x.own, 4).map(([k, t]) => `${k} ${Math.round(t / 1000)}`), who: top(x.who, 40).filter(([k]) => /\.mjs:|^\(garbage/.test(k)).slice(0, 8).map(([k, t]) => `${k} ${Math.round(t / 1000)}`) })) };
}

// how the machine around the node stands: the load, and what the kernel says of waiting (pressure) and of the room this service has (its cgroup)
export function machine({ read = (f) => readFileSync(f, 'utf8') } = {}) {
  const get = (f) => { try { return read(f); } catch { return null; } }, mb = (n) => (Number.isFinite(n) ? Math.round(n / 1048576) : null), some = (t) => (t ? Object.fromEntries(t.trim().split('\n').map((l) => { const [k, ...r] = l.split(' '); return [k, r.slice(0, 3).map((x) => Number(x.split('=')[1]))]; })) : null);
  const at = /^0::(\/[\w./@:-]*)$/m.exec(get('/proc/self/cgroup') || '')?.[1], dir = at && !at.includes('..') ? join('/sys/fs/cgroup', at) : null, own = (f) => (dir ? get(join(dir, f)) : null), table = (t) => (t ? Object.fromEntries(t.trim().split('\n').map((l) => l.split(' ')).map(([k, v]) => [k, Number(v)])) : null);
  const stat = table(own('memory.stat')), room = own('memory.max')?.trim(), cpu = table(own('cpu.stat'));
  return { cores: cpus().length, load: loadavg().map((x) => Math.round(x * 100) / 100), free_mb: mb(freemem()), total_mb: mb(totalmem()), waiting_percent: { cpu: some(get('/proc/pressure/cpu')), memory: some(get('/proc/pressure/memory')), io: some(get('/proc/pressure/io')) },
    service: dir ? { memory_mb: mb(Number(own('memory.current'))), memory_most_mb: room && room !== 'max' ? mb(Number(room)) : null, swap_mb: mb(Number(own('memory.swap.current') ?? NaN)), events: table(own('memory.events')), waiting_percent: { cpu: some(own('cpu.pressure')), memory: some(own('memory.pressure')), io: some(own('io.pressure')) },
      parts_mb: stat ? Object.fromEntries(['anon', 'file', 'kernel', 'pagetables', 'sock', 'slab', 'inactive_file', 'active_file'].filter((k) => k in stat).map((k) => [k, mb(stat[k])])) : null, faults: stat ? { all: stat.pgfault, from_disk: stat.pgmajfault, swapped_in: stat.pswpin, swapped_out: stat.pswpout, refault_file: stat.workingset_refault_file } : null, cpu_seconds: cpu ? Math.round(cpu.usage_usec / 1e6) : null } : null };
}

// (since change 384) others lay their own account beside the look: each gives a list and starts a new one (node/journal.mjs: what copying its values cost)
const also = new Map(); export const lookAlso = (name, give) => { also.set(name, give); };
const besides = () => Object.fromEntries([...also].map(([k, give]) => { try { return [k, give()]; } catch { return [k, null]; } }));
let looking = false, prey = null;
// (a standstill of seconds comes once in some minutes, and nobody knows when: the hunt looks on with a coarser eye for as long as it is told, at most twenty minutes, and keeps only
// the pieces that held everybody up for longer than huntOver. It is one look and not many short ones: a loop the engine rewrote while it ran has a name only in the look that saw it
// happen, else its time stands with the one who called it. What it caught is asked for afterwards: caught())
export function hunt({ ms: want = XRAY.huntMs, over = XRAY.huntOver } = {}) {
  if (looking) throw Object.assign(new Error('someone is looking already; ask again in a moment'), { status: 409, code: 'CONFLICT' }); looking = true;
  const t0 = Date.now(), span = Math.min(XRAY.huntMs, Math.max(XRAY.huntLeast, Number(want) || XRAY.huntMs)), me = prey = { since: new Date(t0).toISOString(), until: new Date(t0 + span).toISOString(), over_ms: over, going: true, pieces: [] };
  (async () => {
    const { Session } = await import('node:inspector/promises'), s = new Session();
    try {
      s.connect(); await s.post('Profiler.enable'); await s.post('Profiler.setSamplingInterval', { interval: XRAY.huntUs }); const began = Date.now(); besides(); await s.post('Profiler.start'); await new Promise((ok) => { setTimeout(ok, span).unref?.(); });
      const { profile } = await s.post('Profiler.stop'), r = readProfile(profile, { pieceMs: over, pieces: XRAY.huntKeep, names: 25 }); Object.assign(me, { looked_ms: Date.now() - began, busy_percent: r.busy_percent, own: r.own, pieces: r.pieces.map((x) => ({ ...x, at: new Date(began + x.at_ms).toISOString() })), ...besides() });
    } catch (e) { me.why = String(e?.message).slice(0, 120); } finally { try { s.disconnect(); } catch { /* it was never on */ } me.going = false; looking = false; }
  })();
  return caught();
}
export const caught = () => (prey ? { ...prey } : null);
export async function xray({ ms: want = 5000 } = {}) {
  if (looking) throw Object.assign(new Error('someone is looking already; ask again in a moment'), { status: 409, code: 'CONFLICT' }); looking = true;
  const span = Math.round(Math.min(XRAY.mostMs, Math.max(XRAY.leastMs, Number(want) || 5000))), gc = {}, watch = new PerformanceObserver((l) => { for (const e of l.getEntries()) { const g = (gc[KIND[e.detail?.kind] || 'other'] ||= { times: 0, ms: 0, longest_ms: 0 }); g.times++; g.ms += e.duration; g.longest_ms = Math.max(g.longest_ms, e.duration); } });
  const late = monitorEventLoopDelay({ resolution: 10 }), { Session } = await import('node:inspector/promises'), s = new Session();
  try {
    const before = process.resourceUsage(), t0 = performance.now(); watch.observe({ entryTypes: ['gc'] }); late.enable(); s.connect(); await s.post('Profiler.enable'); await s.post('Profiler.setSamplingInterval', { interval: XRAY.everyUs }); besides(); await s.post('Profiler.start');
    await new Promise((ok) => { setTimeout(ok, span); }); const { profile } = await s.post('Profiler.stop'); late.disable(); await new Promise((ok) => { setImmediate(ok); }); const after = process.resourceUsage(), took = performance.now() - t0, n1 = (x) => Math.round(x * 10) / 10, m = process.memoryUsage(), q = (p) => n1(late.percentile(p) / 1e6);
    return { looked_ms: Math.round(took), cpu_ms: { user: Math.round((after.userCPUTime - before.userCPUTime) / 1000), system: Math.round((after.systemCPUTime - before.systemCPUTime) / 1000) }, faults: { minor: after.minorPageFault - before.minorPageFault, major: after.majorPageFault - before.majorPageFault }, switches: { waited: after.voluntaryContextSwitches - before.voluntaryContextSwitches, pushed_aside: after.involuntaryContextSwitches - before.involuntaryContextSwitches },
      loop_late_ms: { half: q(50), p90: q(90), p99: q(99), longest: n1(late.max / 1e6) }, collector: Object.fromEntries(Object.entries(gc).map(([k, g]) => [k, { times: g.times, ms: n1(g.ms), longest_ms: n1(g.longest_ms) }])), memory_mb: Object.fromEntries(Object.entries(m).map(([k, v]) => [k, Math.round(v / 1048576)])), ...readProfile(profile), ...besides(), machine: machine() };
  } finally { try { watch.disconnect(); late.disable(); s.disconnect(); } catch { /* it was never on */ } looking = false; }
}
