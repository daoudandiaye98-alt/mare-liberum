// Mare Liberum · the mirror of a maker (since 3.257, order OMEGA II R1 and motor C). Between 23 November and 23 December 2026 thirty-one domains of others
// joined by themselves, most of them agents that sell a small service over x402. What they do next is to look for themselves: "pactorastro" 44 times from ten
// networks in a week, "novalabs.bot.cd" 14 times from eight. The sea answered the second with "no entry of novalabs.bot.cd", because the maker had asked for
// paid services only and his six entries are MCP servers, and it never said that his name had stopped to resolve. So a maker gets one answer to what he asks:
//   listed    what stands in the index of his domain, and at which place his own words find it
//   read      whether the sea reaches the domain now, and what each of the six files said
//   shown     in how many searches of others he was among the first ten, how often somebody walked to him; searches for his own name stand apart
//   missing   what an agent cannot see and he can write down
// Counts only: no address, no words that fewer than two networks asked, a network as a keyed hash that no restart can read. Nothing here moves an entry, and
// a payment changes nothing in it. A leaf: it imports the reading of public words and the network of an address, nothing else.
import { createHmac, randomBytes } from 'node:crypto';
import { publicWords } from './opportunity.mjs';
import { netKey } from './guard.mjs';

export const MAKER = Object.freeze({ path: '/maker', format: 'mare.maker/1', days: 7, keepSeconds: 9 * 86400, hosts: 3000, words: 20, wordsShown: 5, minNets: 2, netsKept: 10, boots: 6,
  freshMs: 3_600_000, looksPerHour: 60, waitMs: 2500, entries: 6, first: 10, flushMs: 15_000, shortest: 40 });
const fold = (s) => String(s ?? '').toLowerCase().normalize('NFKD').replace(/\p{M}/gu, ''), tokens = (s) => fold(s).split(/[^\p{L}\p{N}]+/u).filter(Boolean);
export const makerHost = (h) => { const s = String(h ?? '').trim().toLowerCase().replace(/^https?:\/\//, '').replace(/[/?#].*$/, '').replace(/^www\./, '').replace(/\.$/, ''); return /^(?=.{4,100}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z][a-z0-9-]{1,62}$/.test(s) ? s : null; };
// whose an entry is: the host its first address runs on, else the domain that published it
export function hostOfEntry(e) {
  for (const u of [...(e?.metadata?.endpoints || []).filter((x) => x?.transport !== 'repository').map((x) => x?.url), e?.metadata?.attestedBy === 'domain' ? `https://${e?.metadata?.publisher}` : null]) { try { const h = makerHost(new URL(String(u)).hostname); if (h) return h; } catch { /* the next address */ } }
  return null;
}
// a search that asks for the maker by name is no interest of somebody else: every word stands in the name, and a single word is the one it begins with
export function byName(query, host, name = '') {
  const q = tokens(query), label = tokens(String(host).split('.')[0]), nm = tokens(name), own = [label, tokens(host), ...(nm.length <= 4 ? [nm] : [])]; // a longer name is a description: whoever searches its words means the thing if (!q.length) return false;
  return own.some((n) => n.length && q.every((w) => n.includes(w)) && (q.length > 1 || q[0] === n[0])) || fold(query).replace(/[^\p{L}\p{N}]/gu, '') === label.join('');
}
const blank = () => ({ n: 0, by: 0, open: 0, nets: {}, q: {} });
const nets = (a = {}, b = {}) => { const o = {}; for (const m of [a, b]) for (const [boot, l] of Object.entries(m || {})) { if (!(boot in o) && Object.keys(o).length >= MAKER.boots) continue; o[boot] = [...new Set([...(o[boot] || []), ...(Array.isArray(l) ? l : [])])].slice(0, MAKER.netsKept); } return o; };
// one network has another hash after every restart, so the hashes of two runs are never added up: the count is the largest of one run, a floor
const netCount = (m) => Math.max(0, ...Object.values(m || {}).map((l) => l.length));
const join1 = (a = blank(), b = blank()) => { const q = {}; for (const m of [a.q, b.q]) for (const [k, x] of Object.entries(m || {})) { if (!(k in q) && Object.keys(q).length >= MAKER.words) continue; const y = (q[k] ||= { n: 0, nets: {} }); y.n += Number(x?.n) || 0; y.nets = nets(y.nets, x?.nets); } return { n: (Number(a.n) || 0) + (Number(b.n) || 0), by: (Number(a.by) || 0) + (Number(b.by) || 0), open: (Number(a.open) || 0) + (Number(b.open) || 0), nets: nets(a.nets, b.nets), q }; };
export const joinDays = (a = {}, b = {}) => { const o = { ...a }; for (const [h, x] of Object.entries(b || {})) { if (!(h in o) && Object.keys(o).length >= MAKER.hosts) continue; o[h] = join1(o[h], x); } return o; };

export function createShown(kv, { now = () => Date.now(), key = randomBytes(32), timer = setTimeout } = {}) {
  let pend = {}, chain = Promise.resolve(), waits = false; const boot = randomBytes(3).toString('hex'), dayOf = (t) => new Date(t).toISOString().slice(0, 10), keyOf = (d) => `shown:${d}`;
  const flush = () => (chain = chain.then(async () => { const snap = pend; pend = {}; for (const [d, b] of Object.entries(snap)) { try { await kv.set(keyOf(d), joinDays((await kv.get(keyOf(d))) || {}, b), MAKER.keepSeconds); } catch { pend[d] = joinDays(b, pend[d]); } } }));
  const soon = () => { if (waits) return; waits = true; const t = timer(() => { waits = false; flush(); }, MAKER.flushMs); t?.unref?.(); };
  const net = (ip) => createHmac('sha256', key).update(String(netKey(ip) || ip || '')).digest('base64url').slice(0, 8);
  const row = (h) => { const day = (pend[dayOf(now())] ||= {}); if (!(h in day) && Object.keys(day).length >= MAKER.hosts) return null; return (day[h] ||= blank()); };
  const mark = (m, h) => { const l = (m[boot] ||= []); if (!l.includes(h) && l.length < MAKER.netsKept) l.push(h); };
  return {
    // a search of somebody else: every maker among its first ten is counted once
    search(query, results, ip) {
      const seen = new Map(); for (const e of (results || []).slice(0, MAKER.first)) { const h = hostOfEntry(e); if (h && !seen.has(h)) seen.set(h, e); } if (!seen.size) return 0;
      const n = net(ip), q = publicWords(query); for (const [h, e] of seen) { const r = row(h); if (!r) continue; if (byName(query, h, e.displayName)) { r.by++; continue; } r.n++; mark(r.nets, n); if (q && (q in r.q || Object.keys(r.q).length < MAKER.words)) { const y = (r.q[q] ||= { n: 0, nets: {} }); y.n++; mark(y.nets, n); } }
      soon(); return seen.size;
    },
    // somebody walked to a place of the maker through the sea
    open(to) { let h = null; try { h = makerHost(new URL(String(to)).hostname); } catch { return false; } const r = h && row(h); if (!r) return false; r.open++; soon(); return true; },
    flush,
    async of(host) { let all = blank(); const t = now(); for (let i = 0; i < MAKER.days; i++) { const d = dayOf(t - i * 86400e3), kept = await Promise.resolve(kv.get(keyOf(d))).catch(() => null); all = join1(all, join1(kept?.[host], pend[d]?.[host])); } return all; },
  };
}
const INST = new WeakMap(); export const shownOf = (kv) => { if (!kv) return null; let s = INST.get(kv); if (!s) INST.set(kv, (s = createShown(kv))); return s; };

// what a look at the six files says, in words a maker can act on. looked: [{ file, got }] with a number for an answer and a word for none
const NAME = /ENOTFOUND|EAI_AGAIN|public website|resolves_private|not resolve/i;
export function readingOf(looked = [], entries = 0) {
  const answered = looked.filter((x) => typeof x.got === 'number' || x.got === 'json'), none = looked.find((x) => typeof x.got === 'string' && x.got !== 'json');
  if (looked.length && !answered.length) return { reached: false, why: NAME.test(none?.got || '') ? 'the name does not lead to a public address from here: agents that ask the same name servers do not reach it either' : `no answer from here: ${String(none?.got || 'nothing').slice(0, 80)}` };
  const has = looked.filter((x) => x.got === 'json').map((x) => x.file); return { reached: true, ...(entries ? {} : { why: has.length ? `${has.join(', ')} can be read, but no entry in it can be used` : 'the domain answers, and none of the six files that name a service stands there' }) };
}
export const exampleFor = (host) => ({ file: `https://${host}/.well-known/ard.json`, body: { specVersion: '1.0', host: { displayName: host }, entries: [{ identifier: `urn:air:${host}:api:my-service`, displayName: 'My service', type: 'application/openapi+json', url: `https://${host}/openapi.json`, description: 'One sentence: what goes in, what comes out, for whom.' }] } });
const kindName = { x402: 'paid service', mcp: 'MCP server', a2a: 'agent', merchant: 'store', api: 'API', other: 'entry' };
const OFTEN = new Set('the and for with from your you that this are can one per its into over all any der die das und mit für von ein eine ist'.split(' '));
// the first words of the description that carry meaning: what an agent would search for who does not know the name
export const ownWords = (e, host) => { const skip = new Set([...tokens(e.displayName).slice(0, 1), ...tokens(host)]), out = []; for (const w of tokens(e.description)) { if (w.length < 3 || OFTEN.has(w) || skip.has(w) || out.includes(w)) continue; out.push(w); if (out.length >= 4) break; } return out.length >= 2 ? out.join(' ') : null; };

// host · entries of the domain · look: { t, looked } · place(words, kind, identifier) → place among the first ten or null · shown: createShown().of(host)
export async function mirrorOf({ host, base, entries = [], look = null, place = async () => null, shown = blank(), now = Date.now() }) {
  const listed = [], missing = [];
  for (const e of entries.slice(0, MAKER.entries)) {
    const m = e.metadata || {}, words = ownWords(e, host), at = words ? await place(words, m.kind, e.identifier) : null, d = String(e.description || '').trim();
    listed.push({ name: e.displayName, kind: m.kind, ...(m.pay?.priceUsd != null ? { price_usd: m.pay.priceUsd } : {}), address: (m.endpoints || [])[0]?.url || e.url, entry: `${base}/entry?id=${encodeURIComponent(e.identifier)}`, found_by: words ? { words, place: at } : null });
    if (d.length < MAKER.shortest) missing.push(`${e.displayName}: the description is ${d ? `"${d}"` : 'empty'}. Agents are matched by it: say in one sentence what goes in, what comes out and for whom`);
    else if (words && at == null) missing.push(`${e.displayName}: a search for "${words}" does not have it among its first ten. Begin the description with the words a buyer would use`);
    if (m.kind === 'x402' && m.pay?.priceUsd == null) missing.push(`${e.displayName}: the 402 answer names no price that can be read, so an agent with a budget passes on`);
  }
  const kinds = {}; for (const e of entries) kinds[e.metadata?.kind || 'other'] = (kinds[e.metadata?.kind || 'other'] || 0) + 1;
  const r = look ? readingOf(look.looked, look.rows ?? entries.length) : null, n = Number(shown.n) || 0, by = Number(shown.by) || 0, open = Number(shown.open) || 0;
  const words = Object.entries(shown.q || {}).filter(([, x]) => netCount(x.nets) >= MAKER.minNets).sort((a, b) => b[1].n - a[1].n).slice(0, MAKER.wordsShown).map(([q, x]) => ({ words: q, searches: x.n }));
  const say = `${entries.length ? `${entries.length} ${entries.length === 1 ? 'entry' : 'entries'} of ${host} in the index (${Object.entries(kinds).map(([k, c]) => `${c} ${kindName[k] || k}${c > 1 ? 's' : ''}`).join(', ')})` : `No entry of ${host} in the index`}. In the last ${MAKER.days} days ${n} ${n === 1 ? 'search' : 'searches'} of others had it among the first ten, ${open} ${open === 1 ? 'visit' : 'visits'} went there through the sea.${r && !r.reached ? ` Not reached now: ${r.why}.` : ''}`;
  const next = r && !r.reached ? { do: 'bring the domain back first', why: r.why, then: `GET ${base}${MAKER.path}/${host}.json` }
    : !entries.length ? { do: 'publish one file and join', example: exampleFor(host), or: 'an agent card at /.well-known/agent-card.json, a server card at /.well-known/mcp/server-card.json, paid resources at /.well-known/x402', then: `POST ${base}/join {"url":"${host}"}` }
      : missing.length ? { do: missing[0], then: `POST ${base}/join {"url":"${host}"}` } : { do: 'nothing: the entries are complete. Look again when something changed', then: `GET ${base}${MAKER.path}/${host}.json` };
  return { format: MAKER.format, host, at: new Date(now).toISOString(), say, listed, ...(entries.length > MAKER.entries ? { more: `${base}/search?q=${host}&pageSize=25` } : {}),
    ...(look ? { read: { at: new Date(look.t).toISOString(), ...r, files: look.looked } } : {}),
    shown: { days: MAKER.days, searches_of_others: n, networks_at_least: netCount(shown.nets), for_your_name: by, visits: open, ...(words.length ? { words } : {}), counted: 'searches at /search and at the tool search of the open doors whose first ten answers held a place of this host. Searches for the name itself stand apart. Words only when two networks asked them' },
    missing: missing.slice(0, 5), next,
    measured: `${base}/zeugnis/${host}.json`,
    if_you_want: { what: 'hourly openings of one address for 30 days, bad results shown too: 19 USDC or EUR once. It changes no place in any answer', how: `${base}/zeugnis.json` },
    rule: 'Free, no account. Nothing here moves an entry, and no payment does.' };
}
