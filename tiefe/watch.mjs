// Mare Liberum · the look from outside (since 3.272). The sea measures by itself how often it was there (node/uptime.mjs), and says what it cannot see: a break in
// the network between it and you. So another machine opens its door once a minute, the way a stranger does, and writes down what it found.
//   createWatch({ url, file })   look() once; doc() → { since, now, days: [{ day, looks, answered, answered_pct, median_ms, slowest_ms, out }] }
// A look that fails is asked again after five seconds before it counts, so that a lost packet is no outage. A gap of this machine itself is a gap in "looks".
import { readFileSync, writeFileSync, renameSync } from 'node:fs';

export const WATCH = Object.freeze({ everyMs: 60_000, ms: 10_000, againMs: 5000, days: 90, slow: 2000, ua: 'MareLiberum-self/1.0 (watch from outside)' });
const day = (t) => new Date(t).toISOString().slice(0, 10), median = (h) => { const e = Object.entries(h).map(([k, n]) => [Number(k), n]).sort((a, b) => a[0] - b[0]), all = e.reduce((s, x) => s + x[1], 0); let s = 0; for (const [k, n] of e) { s += n; if (s * 2 >= all) return k; } return null; };
export function createWatch({ url, file = null, fetchFn = fetch, now = Date.now, sleep = (ms) => new Promise((r) => setTimeout(r, ms)), log = () => {} } = {}) {
  let D = { since: new Date(now()).toISOString(), days: {}, out: null }; try { if (file) D = { ...D, ...JSON.parse(readFileSync(file, 'utf8')) }; } catch { /* the first look */ }
  const save = () => { if (!file) return; try { writeFileSync(`${file}.tmp`, JSON.stringify(D)); renameSync(`${file}.tmp`, file); } catch (e) { log('tiefe_watch', e.message); } };
  const once = async () => { const t = performance.now(); try { const r = await fetchFn(url, { headers: { 'user-agent': WATCH.ua, connection: 'close' }, redirect: 'manual', signal: AbortSignal.timeout(WATCH.ms) }); await r.arrayBuffer(); return { ok: r.status === 200, status: r.status, ms: Math.round(performance.now() - t) }; } catch (e) { return { ok: false, status: 0, ms: Math.round(performance.now() - t), why: e?.cause?.code || e?.name || 'failed' }; } };
  return {
    async look() {
      const t = now(); let r = await once(); if (!r.ok) { await sleep(WATCH.againMs); r = await once(); } const d = (D.days[day(t)] ||= { n: 0, ok: 0, slow: 0, max: 0, h: {}, out: [] }); d.n++;
      if (r.ok) { d.ok++; if (r.ms > WATCH.slow) d.slow++; d.max = Math.max(d.max, r.ms); const k = Math.ceil(r.ms / 25) * 25; d.h[k] = (d.h[k] || 0) + 1; if (D.out) { const o = (D.days[day(Date.parse(D.out.from))] ||= { n: 0, ok: 0, slow: 0, max: 0, h: {}, out: [] }).out; o.push({ from: D.out.from, to: new Date(t).toISOString(), why: D.out.why }); if (o.length > 40) o.shift(); D.out = null; } } else if (!D.out) D.out = { from: new Date(t).toISOString(), why: r.status ? `it answered ${r.status}` : r.why };
      for (const k of Object.keys(D.days).sort().slice(0, -WATCH.days)) delete D.days[k]; D.last = { at: new Date(t).toISOString(), ...r }; save(); return r;
    },
    doc: () => { const l = Object.entries(D.days).sort(([a], [b]) => (a < b ? 1 : -1)), n = l.reduce((s, [, d]) => s + d.n, 0), ok = l.reduce((s, [, d]) => s + d.ok, 0); return { what: `Once a minute this machine opens ${url} the way a stranger does, over the open internet, and writes down whether it answered.`, since: D.since, now: D.last || null, out_now: D.out, looks: n, answered_pct: n ? Math.floor((ok / n) * 100_000) / 1000 : null, days: l.map(([k, d]) => ({ day: k, looks: d.n, answered: d.ok, answered_pct: d.n ? Math.floor((d.ok / d.n) * 100_000) / 1000 : null, over_2_s: d.slow, median_ms: median(d.h), slowest_ms: d.max || null, out: d.out })), limits: ['One place looks (Nuremberg; the sea stands in Helsinki), so a break between here and there is counted against the sea too.', 'Both data centres belong to the same company. A failure of the whole company would silence both.'] }; },
  };
}
