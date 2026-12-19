// Mare Liberum · the Zeugnis (since 3.248): what the sea has measured about a service, with the number of tries behind it.
//   free   for every host: how often the sonar opened a place there for somebody and how often it held the answer (node/sonarodds.mjs), and
//          the last time the sea opened a door there by itself. Below ODDS.from tries it says "not enough tries yet" and no rate
//   paid   one public https address of the provider, opened once an hour for CERT.days days: GET, our own name, robots.txt asked first,
//          public names only (also behind a redirect), CERT.ms at most, CERT.bytes at most. Bad results stand there like good ones
// What is paid for stays apart: an hourly opening is in no odds, in no place of any list and in no count of the sea (tools/zeugnis-proof.mjs).
// Kept per address: a string of 72 signs a day, three for each hour: the time to the answer in ms (base 36), "!" and the code of what went
// wrong, or "..." where nothing was measured. Never what the address answered. The odds hold hosts and four counts: no goal, no caller.
import { createHash } from 'node:crypto';
import { grab, safeHost, publicDns, robotsGroups, robotsAllows } from './check.mjs';
import { heldOf } from './receipt.mjs';
import { ODDS, atLeast } from './sonarodds.mjs';
import { doorHost } from './route.mjs';
import { privateIn } from './stay.mjs';
import { addTerm, settleTerm, dropTerm, termOf, termView, lineHost, covers, hostBehind } from './freeline.mjs';

export const CERT = Object.freeze({ path: '/zeugnis', data: '/zeugnis.json', de: '/de/zeugnis', deData: '/de/zeugnis.json', format: 'zeugnis/1', sku: 'meer_zeugnis_30', slot: 'zeugnis', eur: 19, days: 30, ms: 10_000, bytes: 65_536,
  most: 1000, perPass: 40, side: 4, tickMs: 60_000, slowMs: 3000, lastFailures: 8, index: 'zeugnis:list', hosts: 'zeugnis:hosts', hostLines: 3000, flushMs: 15_000, keepDays: 40, token: 'mareliberum-zeugnis' });
export const CERT_UA = 'MareLiberum-Zeugnis/1.0 (+https://mareliberum.dev/zeugnis; opens one address once an hour for its provider, follows robots.txt)';
const HOUR = 3600_000, DAY = 24 * HOUR, BLANK = '.'.repeat(72), dayOf = (t) => new Date(t).toISOString().slice(0, 10), iso = (t) => new Date(t).toISOString().replace(/\.\d{3}Z$/, 'Z'), round = (x, d = 3) => Number(x.toFixed(d));

// ------------------------------------------------------------------ one hour in three signs
export const WHY = Object.freeze({ 900: 'no answer within 10 seconds', 901: 'the connection was refused or broke off', 902: 'the name leads to no public address', 903: 'robots.txt keeps our probe out', 904: 'a wall against programs', 905: 'an empty answer' });
const SHUT = 903; // not let in is no failure of the service: it is said, and stands in no uptime
export const packHour = (r) => (r.code ? `!${r.code.toString(36).padStart(2, '0')}` : Math.min(46_655, Math.max(0, Math.round(r.ms))).toString(36).padStart(3, '0'));
export const readHour = (s) => (!s || s === '...' ? null : s[0] === '!' ? { code: parseInt(s.slice(1), 36) } : { ms: parseInt(s, 36) });
const whyOf = (code) => WHY[code] || `status ${code}`;
// the one thing that would help most: what went wrong most often, said as work somebody can do
export function repairOf(v) {
  const [top] = Object.entries(v.by).sort((a, b) => b[1] - a[1]), code = top ? Number(top[0]) : 0, n = top ? ` (${top[1]} of ${v.failed + v.shut})` : '';
  if (!code) return v.median != null && v.median > CERT.slowMs ? `Answer faster: half of the answers take longer than ${v.median} ms. A cache in front of this address helps most.` : null;
  if (code === 900) return `Answer within 10 seconds${n}: put a cache in front of this address, or name a lighter one.`;
  if (code === 901) return `Keep the connection open${n}: check that the server listens on port 443, that the certificate is valid and that no firewall drops unknown programs.`;
  if (code === 902) return `Repair the name${n}: its DNS record has to lead to a public address.`;
  if (code === SHUT) return `Let the probe in${n}: in robots.txt, User-agent: ${CERT.token} and under it Allow: /`;
  if (code === 904 || code === 401 || code === 403) return `Let programs through${n}: a wall or a login stands in front of this address. Agents meet the same one.`;
  if (code === 429) return `Raise the limit for programs${n}: one request an hour was too many. Say with Retry-After when to come back.`;
  if (code === 905) return `Send a body${n}: the address answered with nothing in it.`;
  if (code >= 500 && code < 600) return `Look into the server's log${n}: it answered ${whyOf(code)}, an error of its own.`;
  if (code >= 300 && code < 500) return `Name an address that exists${n}: it answered ${whyOf(code)}.`;
  return `Look at what it answered${n}: ${whyOf(code)}.`;
}
// the hours of the last days, added up: uptime over what was measured, never over what was not
export function readDays(days, t, keep = CERT.days) {
  const from = t - keep * DAY, hours = [], by = {}; for (const [d, s] of Object.entries(days || {}).sort(([a], [b]) => (a < b ? -1 : 1))) for (let h = 0; h < 24; h++) { const at = Date.parse(`${d}T00:00:00Z`) + h * HOUR, r = readHour(s.slice(h * 3, h * 3 + 3)); if (r && at > from - HOUR) hours.push({ at, ...r }); }
  const good = hours.filter((r) => !r.code), shut = hours.filter((r) => r.code === SHUT).length, bad = hours.filter((r) => r.code && r.code !== SHUT), ms = good.map((r) => r.ms).sort((a, b) => a - b), slow = good.reduce((m, r) => (!m || r.ms > m.ms ? r : m), null); for (const r of hours) if (r.code) by[r.code] = (by[r.code] || 0) + 1;
  return { probes: good.length + bad.length, answered: good.length, failed: bad.length, shut, by, uptime: good.length + bad.length ? good.length / (good.length + bad.length) : null, median: ms.length ? ms[Math.floor((ms.length - 1) / 2)] : null, slowest: slow ? { ms: slow.ms, at: iso(slow.at) } : null, last: hours.at(-1) || null, failures: hours.filter((r) => r.code).slice(-CERT.lastFailures).reverse().map((r) => ({ hour: iso(r.at), why: whyOf(r.code) })) };
}
// the address a certificate can be for, or why not
export function certUrl(v, own = null) {
  let u; try { u = new URL(String(v || '').trim()); } catch { return { why: 'target is one public address of your service, for example https://api.example.com/health' }; }
  if (u.protocol !== 'https:') return { why: 'the address has to begin with https://' }; if (u.username || u.password) return { why: 'an address with a login in it is not public' };
  if (u.port && u.port !== '8443') return { why: 'the ports 443 and 8443 are opened, no others' }; const host = safeHost(u.hostname); if (!host || !lineHost(host)) return { why: 'this name is not one of a public service' };
  if (own && covers(own, host)) return { why: 'the sea writes no certificate for itself' }; u.hash = ''; if (u.href.length > 200) return { why: 'the address is longer than 200 characters' };
  const secret = privateIn(u.href); return secret ? { why: `the address holds ${secret}; name one that everybody may see` } : { url: u.href, host: host.replace(/^www\./, '') };
}

// ------------------------------------------------------------------ the book
// h: { kv, now, get (as grab), dns (as publicDns), rest, own (the host of this sea), tally(take) -> the odds of the ways take(way) names, last(host) -> the last opening by the sea }
export function createCerts(h) {
  const { kv } = h, now = () => (h.now ? h.now() : Date.now()), get = h.get || grab, dns = h.dns || publicDns, log = h.log || (() => {}), C = new Map(), K = (id) => `zeugnis:c:${id}`, idOf = (url) => createHash('sha256').update(url).digest('hex').slice(0, 16);
  let H = null, dirty = false, flushed = 0, timer = null, busy = false, chain = Promise.resolve(); const serial = (fn) => { const run = chain.then(fn, fn); chain = run.then(() => {}, () => {}); return run; };
  const ready = (async () => { const l = await kv.get(CERT.index); for (const id of Array.isArray(l) ? l : []) { const r = await kv.get(K(id)); if (r?.id === id && r.url && Array.isArray(r.terms)) C.set(id, r); } })().catch((e) => log('mare_zeugnis', e?.message));
  const save = (r) => kv.set(K(r.id), r, Math.max(60, Math.ceil((termView(r, now()).until - now()) / 1000) + CERT.keepDays * 86_400)), index = () => kv.set(CERT.index, [...C.keys()], 400 * 86_400), runs = (r, t = now()) => termView(r, t).until > t;
  const hosts = async () => (H ||= (async () => { const x = await Promise.resolve(kv.get(CERT.hosts)).catch(() => null); return new Map(Object.entries(x && typeof x === 'object' && !Array.isArray(x) ? x : {}).filter(([, v]) => Array.isArray(v))); })());
  const flush = async (force = false) => { if (!dirty || (!force && now() - flushed < CERT.flushMs)) return; flushed = now(); dirty = false; await Promise.resolve(kv.set(CERT.hosts, Object.fromEntries(await hosts()), 400 * 86_400)).catch(() => { dirty = true; }); };
  // robots.txt as the reader asks for it, kept an hour under the same key
  const robots = async (host) => { const k = `robots:${host}`, had = await kv.get(k); if (had) return had; const g = await get(`https://${host}/robots.txt`, { max: 150_000, ms: 5000, ua: CERT_UA }), v = { status: g.status, body: g.status === 200 && !/<html/i.test(g.body || '') ? g.body : '' }; await kv.set(k, v, 3600); return v; };
  async function open(url) {
    const u = new URL(url), host = safeHost(u.hostname); if (!host || !(await dns(host))) return { code: 902 };
    const rb = await robots(host).catch(() => null); if (rb?.status === 200 && rb.body && !robotsAllows(robotsGroups(rb.body), CERT.token, u.pathname + u.search).allowed) return { code: SHUT };
    const t0 = performance.now(), r = await get(u.href, { max: CERT.bytes, ms: CERT.ms, ua: CERT_UA }), ms = r?.ms ?? Math.round(performance.now() - t0);
    if (!r?.status) return { code: r?.blocked ? 902 : ms >= CERT.ms - 150 ? 900 : 901 }; if (r.status < 200 || r.status > 299) return { code: r.status };
    const why = r.status === 204 ? null : heldOf(r.status, r.body, 'x'); return why === 'an empty answer' ? { code: 905 } : why === 'a wall against programs' ? { code: 904 } : { ms };
  }
  async function probe(r) {
    const t = now(), got = await open(r.url).catch(() => ({ code: 901 })), d = dayOf(t), hr = new Date(t).getUTCHours(), s = r.days[d] || BLANK; r.slot = Math.floor(t / HOUR);
    r.days[d] = s.slice(0, hr * 3) + packHour(got) + s.slice(hr * 3 + 3); for (const k of Object.keys(r.days)) if (Date.parse(`${k}T00:00:00Z`) < t - (CERT.days + 1) * DAY) delete r.days[k]; await save(r); return got;
  }
  const show = (r) => { const t = now(), v = termView(r, t), x = readDays(r.days, t); return { address: r.url, active: v.until > t, since: iso(r.since), until: iso(v.until), ...(v.paused && v.until <= t ? { ended: 'the invoice is past its due day: the openings go on when it is paid' } : {}), every: 'hour', probes: x.probes, answered: x.answered, uptime: x.uptime == null ? null : round(x.uptime, 4), median_ms: x.median, slowest: x.slowest, last_failures: x.failures, ...(x.shut ? { kept_out_by_robots_txt: x.shut } : {}), repair: repairOf(x) || (x.probes ? 'nothing to repair' : null),
    by_day: Object.keys(r.days).sort().reverse().map((d) => { const y = readDays({ [d]: r.days[d] }, Date.parse(`${d}T23:59:59Z`)); return { day: d, probes: y.probes, answered: y.answered, median_ms: y.median }; }) }; };
  const api = {
    ready, flush, size: () => C.size, probe: (url) => probe(C.get(idOf(url))),
    // may this address be probed at all? asked before anything is paid: a name without a public address, or a robots.txt that says no
    async check(url) { const host = safeHost(new URL(url).hostname); if (!(await dns(host))) return 'this name leads to no public address'; const u = new URL(url), rb = await robots(host).catch(() => null); return rb?.status === 200 && rb.body && !robotsAllows(robotsGroups(rb.body), CERT.token, u.pathname + u.search).allowed ? `robots.txt of ${host} keeps our probe out: allow the user agent ${CERT.token} first` : null; },
    order: (url, o) => serial(async () => { await ready; const id = idOf(url), was = C.get(id), host = new URL(url).hostname.replace(/^www\./, ''), r = { ...addTerm(was, termOf({ days: CERT.days, ...o }), now()), id, url, host, days: was?.days || {}, slot: null }; delete r.used; C.set(id, r); await save(r); await index(); return show(r); }),
    settled: (order) => serial(async () => { for (const r of C.values()) if (settleTerm(r, order, now())) { await save(r); return show(r); } return null; }),
    lost: (sale) => serial(async () => { if (sale) for (const r of C.values()) if (dropTerm(r, sale)) { if (r.terms.length) await save(r); else { C.delete(r.id); await kv.set(K(r.id), null, 60); await index(); } return true; } return false; }),
    // once in every hour of the clock, each address at a minute of its own; a new one at once
    async tick() {
      await ready; if (busy || h.rest?.()) return { opened: 0 }; busy = true; let opened = 0;
      try { const t = now(), slot = Math.floor(t / HOUR), due = [...C.values()].filter((r) => runs(r, t) && r.slot !== slot && (r.slot == null || t - slot * HOUR >= (parseInt(r.id.slice(0, 4), 16) % 50) * 60_000)).slice(0, CERT.perPass); let i = 0; const one = async () => { while (i < due.length) { const r = due[i++]; await probe(r); opened++; } }; await Promise.all(Array.from({ length: Math.min(CERT.side, due.length) }, one)); }
      finally { busy = false; } return { opened };
    },
    start() { if (timer) return; timer = setInterval(() => { api.tick().catch((e) => log('mare_zeugnis', e?.message)); flush(true).catch(() => {}); }, CERT.tickMs); timer.unref?.(); }, stop() { if (timer) clearInterval(timer); timer = null; },
    // what the sonar opened for somebody, by host. Ways that are doors of the table stand in the odds book already, with their history; here
    // stand the places found on the way: a page of a search, an address of the index, a pathway
    async seen(trail) { const m = await hosts(); for (const [way, stage, at] of trail || []) { const host = doorHost(way) ? null : hostBehind(at, h.own)?.replace(/^www\./, ''); if (!host || (h.own && covers(h.own, host))) continue; let v = m.get(host); if (!v) { if (m.size >= CERT.hostLines) m.delete([...m].sort((a, b) => a[1][0] - b[1][0])[0][0]); m.set(host, (v = [0, 0, 0, 0])); } v[0]++; if (stage !== 'nothing') v[1]++; if (stage === 'answered' || stage === 'verified') v[2]++; if (stage === 'verified') v[3]++; dirty = true; } await flush(); },
    async measured(host) {
      const a = (await h.tally?.((way) => { const d = doorHost(way); return !!d && covers(host, d); })) || [0, 0, 0, 0], m = await hosts(), v = [...m].filter(([k]) => covers(host, k)).reduce((s, [, x]) => s.map((n, i) => n + (x[i] || 0)), a.slice(0, 4)), [tried, opened, answered, verified] = v;
      return tried >= ODDS.from ? { tries: tried, opened, answered, verified, rate: round(answered / tried), at_least: round(atLeast(answered, tried)) } : { tries: tried, needed: ODDS.from, note: 'not enough tries yet' };
    },
    of: (host) => [...C.values()].filter((r) => covers(host, new URL(r.url).hostname)).sort((a, b) => (a.url < b.url ? -1 : 1)).map(show),
    list: () => [...C.values()].filter((r) => runs(r)).map((r) => { const x = readDays(r.days, now()); return { host: r.host, address: r.url, until: iso(termView(r, now()).until), probes: x.probes, uptime: x.uptime == null ? null : round(x.uptime, 4) }; }).sort((a, b) => (a.address < b.address ? -1 : 1)),
    async doc(v) { await ready; const l = lineHost(v); if (!l) return null; const { host } = l; return { format: CERT.format, host, covers: [host, `*.${host}`], at: iso(now()), from_the_seas_own_use: await api.measured(host), last_opening_by_the_sea: (await Promise.resolve(h.last?.(host)).catch(() => null)) || null, hourly: api.of(host) }; },
  };
  return api;
}
