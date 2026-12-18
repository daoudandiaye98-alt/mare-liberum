// Mare Liberum · the networks of hosted assistants (since 3.161.0)
// A hosted assistant (claude.ai, ChatGPT, an agent platform) reaches the sea from a few shared addresses for all of its
// people. The working-session count of node/open.mjs allows 3 sessions a network and day, so all of them together could
// never count as more than a handful. From a network the provider itself publishes as its outgoing addresses, a session id
// this node issued (node/core.mjs, Mcp-Session-Id) counts as its own session instead, up to WORK.hostedPerNet a day.
// The list lives in config/hosted-ranges.json: each provider with the page that publishes its addresses, the day they were
// checked, its prefixes, and where the provider says to fetch them again (refresh). Only those addresses are ever fetched,
// at most once a day, and only well-formed prefixes are kept. A name a client gives itself never makes it hosted.
// This leaf imports nothing of the sea.
import { readFileSync } from 'node:fs';

export const HOSTED_FILE = new URL('../config/hosted-ranges.json', import.meta.url);
// (since 3.239) the room of a shared network. Claude's directory lists the sea since 17 Dec 2026: every person behind the connector
// arrives from the same few addresses, so the limits made for one caller (100 reads a day, 180 tool calls a minute) would have
// closed the door on all of them together after the first few. From an address the provider itself publishes, the pace and the
// named reading limits are this many times as wide; every writing limit, the pace of one site (240 reads a minute) and the
// search of the whole sea stay as they are, and the operator's own pace and shelter mode go before it.
export const HOSTED_ROOM = Object.freeze({ pace: 20, times: Object.freeze({ read: 200, lookup: 20, market: 20 }) });

export const HOSTED = Object.freeze({ refreshMs: 24 * 3600 * 1000, timeoutMs: 5000, maxBytes: 262_144, maxPrefixes: 2000 });

const V4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})\/(\d{1,2})$/;
const V6 = /^([0-9a-f:]+)\/(\d{1,3})$/i;

// an IPv4 address as a 32-bit number, or null
function v4(s) {
  const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(String(s || '').trim());
  if (!m) return null; const o = m.slice(1).map(Number); if (o.some((x) => x > 255)) return null;
  return ((o[0] << 24) | (o[1] << 16) | (o[2] << 8) | o[3]) >>> 0;
}
// an IPv6 address as eight 16-bit groups, or null (an IPv4-mapped address is read as IPv4 by the caller)
function v6(s) {
  const t = String(s || '').trim().toLowerCase().replace(/^\[|\]$/g, '').replace(/%.*$/, '');
  if (!/^[0-9a-f:]+$/.test(t) || (t.match(/::/g) || []).length > 1) return null;
  const [a, b] = t.includes('::') ? t.split('::') : [t, null];
  const A = a ? a.split(':') : [], B = b ? b.split(':') : [];
  if (b === null && A.length !== 8) return null; if (A.length + B.length > 8) return null;
  const g = [...A, ...Array(8 - A.length - B.length).fill('0'), ...B];
  if (g.some((x) => !/^[0-9a-f]{1,4}$/.test(x))) return null;
  return g.map((x) => parseInt(x, 16));
}
const mapped = (ip) => { const m = /^(?:::ffff:)(\d{1,3}(?:\.\d{1,3}){3})$/i.exec(String(ip || '').trim()); return m ? m[1] : ip; };

// one prefix as a test, or null when it is not a well-formed IPv4 or IPv6 prefix
export function prefixOf(p) {
  const s = String(p || '').trim(), m4 = V4.exec(s);
  if (m4) { const base = v4(s.split('/')[0]), len = Number(m4[5]); if (base === null || len > 32) return null; const mask = len === 0 ? 0 : (0xffffffff << (32 - len)) >>> 0; return { kind: 4, text: s, test: (n) => ((n & mask) >>> 0) === ((base & mask) >>> 0) }; }
  const m6 = V6.exec(s);
  if (m6) { const g = v6(m6[1]), len = Number(m6[2]); if (!g || len > 128) return null;
    return { kind: 6, text: s, test: (h) => { let left = len; for (let i = 0; i < 8 && left > 0; i++) { const bits = Math.min(16, left), mask = bits === 16 ? 0xffff : (0xffff << (16 - bits)) & 0xffff; if ((h[i] & mask) !== (g[i] & mask)) return false; left -= bits; } return true; } }; }
  return null;
}

// the list as the node uses it: [{ name, source, checked, refresh, prefixes: [test] }]
export function parseHosted(text) {
  let j = null; try { j = JSON.parse(String(text ?? '')); } catch { /* no list */ }
  const list = Array.isArray(j?.providers) ? j.providers : [];
  return list.filter((p) => p && typeof p.name === 'string' && /^[a-z0-9-]{1,40}$/.test(p.name)).map((p) => ({
    name: p.name, source: typeof p.source === 'string' ? p.source : null, checked: typeof p.checked === 'string' ? p.checked : null,
    refresh: typeof p.refresh === 'string' && /^https:\/\/[a-z0-9.-]+\.[a-z]{2,}\/[A-Za-z0-9._\/-]*\.json$/.test(p.refresh) ? p.refresh : null,
    prefixes: (Array.isArray(p.prefixes) ? p.prefixes : []).slice(0, HOSTED.maxPrefixes).map(prefixOf).filter(Boolean),
  })).map((p) => ({ ...p, base: p.prefixes }));
}

// the prefixes a provider's own file names (the form OpenAI publishes: {"prefixes":[{"ipv4Prefix":…},{"ipv6Prefix":…}]})
export function prefixesOfFeed(text) {
  let j = null; try { j = JSON.parse(String(text ?? '')); } catch { return []; }
  const list = Array.isArray(j?.prefixes) ? j.prefixes : [];
  return list.slice(0, HOSTED.maxPrefixes).map((x) => prefixOf(x?.ipv4Prefix || x?.ipv6Prefix || (typeof x === 'string' ? x : ''))).filter(Boolean);
}

// the provider whose published network holds this address, or null
export function hostedIn(providers, ip) {
  const a = mapped(ip), n4 = v4(a), g6 = n4 === null ? v6(a) : null;
  if (n4 === null && !g6) return null;
  for (const p of providers) for (const t of p.prefixes) if ((t.kind === 4 && n4 !== null && t.test(n4)) || (t.kind === 6 && g6 && t.test(g6))) return p.name;
  return null;
}

// the node's list: read once from config/hosted-ranges.json; refresh() fetches the providers' own files at most once a day
// fetcher: the fetch to use, looked up when a refresh runs (so a proof that replaces fetch is never bypassed)
export function createHosted({ read = () => readFileSync(HOSTED_FILE, 'utf8'), fetcher = null, now = () => Date.now(), off = process.env.MARE_HOSTED_REFRESH === 'off' } = {}) {
  let providers = []; try { providers = parseHosted(read()); } catch { providers = []; }
  let last = 0, busy = false;
  return {
    of(ip) { return hostedIn(providers, ip); },
    get providers() { return providers.map((p) => ({ name: p.name, source: p.source, checked: p.checked, refresh: p.refresh, prefixes: p.prefixes.length })); },
    // fetch the providers' own files again; a file that does not answer or names no prefix leaves the list as it was
    async refresh() {
      const get = fetcher || globalThis.fetch;
      if (off || busy || !get || now() - last < HOSTED.refreshMs) return false;
      busy = true; last = now();
      try {
        for (const p of providers) {
          if (!p.refresh) continue;
          try {
            // a redirect is followed only within the provider's own host (a file moved behind its CDN path), never to another host
            const r = await get(p.refresh, { signal: AbortSignal.timeout(HOSTED.timeoutMs), headers: { accept: 'application/json', 'user-agent': 'MareLiberum/hosted-ranges' }, redirect: 'follow' });
            if (!r.ok || (r.url && new URL(r.url).hostname !== new URL(p.refresh).hostname)) continue;
            const t = await r.text(); if (t.length > HOSTED.maxBytes) continue;
            // the file replaces what an earlier fetch brought; the prefixes written in config/hosted-ranges.json stay
            const got = prefixesOfFeed(t); if (got.length) p.prefixes = [...p.base.filter((x) => !got.some((y) => y.text === x.text)), ...got].slice(0, HOSTED.maxPrefixes);
          } catch { /* the provider's file did not answer: keep what we have */ }
        }
      } finally { busy = false; }
      return true;
    },
  };
}

// (since 3.239) the sea in Claude's own directory of connectors, approved and published on 17 Dec 2026
export const CLAUDE_LISTING = 'https://claude.ai/directory/connectors/mare-liberum';

// the one list of the node: the count of sessions (node/core.mjs), the pace (node/immune.mjs) and the limits (node/flow.mjs) read it
export const HOSTED_NETS = createHosted();
export const roomFor = (what, ip) => (Object.hasOwn(HOSTED_ROOM.times, what) && HOSTED_NETS.of(ip) ? HOSTED_ROOM.times[what] : 1);
