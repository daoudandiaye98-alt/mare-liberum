// Mare Liberum · the sonar network (since 3.242): nodes ask nodes. One server is a limit, a protocol is none. Anyone may run a sonar node: a
// company for its own agents, a community for its field, anyone at home. A node answers from what it knows and asks others for what it
// lacks; the agent still connects directly to the place that is named, never through a chain of nodes.
//   GET  /.well-known/sonar.json     what a node is: its name, its doors, its keys, how many hops it goes, its limits
//   GET  /sonar/nodes.json           the nodes this node knows and how they answered
//   POST /api/v1/sonar/nodes {url}   announce a node: it is asked for its /.well-known/sonar.json at once and only a node that answers is kept
// Rules of the protocol (sonar/1, /sonar/spec):
//   a question travels at most SONAR_NET.hops nodes far and carries the nodes it has passed, so that it never comes back to one of them
//   only a ticket whose signature holds against the key its node publishes is used; steps of a stranger keep the stranger's name on them
//   a node that fails three days is forgotten; a node may hold an own index and own rules, and says so; it never says who asked
import { createPublicKey, verify as edVerify } from 'node:crypto';
import { jcs } from './pathsign.mjs';
import { safeHost, publicDns } from './check.mjs';

export const SONAR_NET = Object.freeze({ format: 'sonar-node/1', ticket: 'sonar/1', hops: 2, ms: 800, ask: 3, max: 200, checkS: 900, forgetMs: 3 * 86_400_000, body: 120_000, announcePerDay: 20 });
const trim = (u) => String(u || '').trim().replace(/\/+$/, '');
const clip = (s, n) => String(s ?? '').replace(/[\p{Cc}\p{Cf}]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
export const nodeUrl = (u) => { try { const x = new URL(/^https?:\/\//.test(String(u)) ? String(u) : `https://${u}`); return x.protocol === 'https:' && !x.username && !x.password && safeHost(x.hostname) ? x.origin : null; } catch { return null; } };

// the signature of another node's ticket, checked against the key with its kid in that node's jwks.json
export function checkFar(ticket, jwks) {
  const s = ticket?.signature; if (ticket?.format !== SONAR_NET.ticket || !s?.value || !s.kid) return false;
  const k = (jwks?.keys || []).find((x) => x?.kid === s.kid && x.kty === 'OKP' && x.crv === 'Ed25519' && x.x); if (!k) return false;
  try { const { signature, proof, opened, ...doc } = ticket; return edVerify(null, Buffer.from(jcs(doc)), createPublicKey({ key: { kty: 'OKP', crv: 'Ed25519', x: k.x }, format: 'jwk' }), Buffer.from(s.value, 'base64url')); } catch { return false; }
}
// a step of another node, taken over field by field: only known fields, only public https addresses, every text cut
const PROTO = new Set(['http', 'mcp', 'a2a', 'x402', 'package']);
export function farStep(s, node) {
  if (!s || typeof s !== 'object' || !PROTO.has(s.protocol)) return null; let host = null; try { const u = new URL(String(s.endpoint).replace(/\{[^}]*\}/g, 'x')); host = u.protocol === 'https:' && safeHost(u.hostname) ? u.hostname : null; } catch {} if (!host) return null;
  const num = (x) => (Number.isFinite(Number(x)) ? Math.max(0, Number(x)) : undefined), p = s.permissions || {}, o = { n: 1, capability: clip(s.capability, 40).replace(/[^\w-]/g, '_') || 'public_lookup', name: clip(s.name, 80), protocol: s.protocol, method: /^(GET|POST|RUN)$/.test(s.method) ? s.method : 'GET', endpoint: clip(s.endpoint, 600), run: s.protocol === 'package' && s.run ? clip(s.run, 200) : undefined, expects: s.expects ? clip(s.expects, 160) : undefined,
    permissions: { reads: clip(p.reads || 'public data', 60), writes: clip(p.writes || 'nothing', 60), sends: clip(p.sends || `the words in the address, to ${host}`, 120), account: clip(p.account || 'none', 20), pays: clip(p.pays || 'nothing', 40) },
    evidence: { why: `${clip(s.evidence?.why || 'no evidence given', 200)} (said by the node ${node})`, source: 'peer', id: node }, score: s.score && num(s.score.j) !== undefined ? { j: num(s.score.j), serves: Math.min(1, num(s.score.serves) ?? 0) } : undefined };
  for (const k of Object.keys(o)) if (o[k] === undefined) delete o[k]; return o;
}

// h: { base, kv, fixed: [urls], fetch, now, log }
export function createPeers(h) {
  const base = trim(h.base), now = () => (h.now ? h.now() : Date.now()), F = h.fetch || globalThis.fetch, fixed = [...new Set((h.fixed || []).map(nodeUrl).filter((u) => u && u !== nodeUrl(base)))], keys = new Map(); let timer = null;
  const open = async (url, init = {}, ms = SONAR_NET.ms) => {
    const u = new URL(url); if (!h.fetch) { if (!safeHost(u.hostname) || !(await publicDns(u.hostname))) throw new Error('not a public host'); }
    const r = await F(url, { redirect: 'error', signal: AbortSignal.timeout(ms), ...init, headers: { accept: 'application/json', 'user-agent': `MareLiberum-Sonar/1.0 (+${base}/sonar/spec)`, ...(init.headers || {}) } }); const t = await r.text(); if (t.length > SONAR_NET.body) throw new Error('too long'); return { status: r.status, j: JSON.parse(t) };
  };
  const all = async () => { const m = (await Promise.resolve(h.kv?.get('sonar:nodes')).catch(() => null)) || {}; for (const u of fixed) m[u] = { fixed: true, ...(m[u] || {}) }; return m; };
  const keep = (m) => Promise.resolve(h.kv?.set('sonar:nodes', m, 400 * 86_400)).catch(() => {});
  async function card(url, ms = 4000) { const r = await open(`${url}/.well-known/sonar.json`, {}, ms), j = r.j; if (r.status !== 200 || j?.format !== SONAR_NET.format || !/^\/[\w/.-]*$/.test(String(j.ask || '').replace(url, ''))) throw new Error('no sonar node answers there'); return { name: clip(j.name, 60) || new URL(url).hostname, about: clip(j.about, 200), ask: `${url}${String(j.ask).replace(url, '')}`, jwks: `${url}/.well-known/jwks.json`, index: clip(j.index, 120) || undefined }; }
  const jwksOf = async (url) => { const c = keys.get(url); if (c && now() - c.t < 3600e3) return c.j; const { j } = await open(`${url}/.well-known/jwks.json`, {}, 2500); keys.set(url, { t: now(), j }); return j; };
  const api = {
    ms: SONAR_NET.ms, fixed,
    async list() { return Object.entries(await all()).map(([url, n]) => ({ url, name: n.name || new URL(url).hostname, about: n.about || undefined, since: n.since, last_answer: n.ok || undefined, asked: n.asked || 0, helped: n.helped || 0, kept_by: n.fixed ? 'this node' : 'its own announcement' })); },
    // the best signed answer within the time; nobody is asked twice, nobody is asked who already was
    async ask({ goal, constraints = {}, hops = 1, from = [] }) {
      const been = new Set([base, ...(Array.isArray(from) ? from : [])].map(nodeUrl)), m = await all(), to = Object.entries(m).filter(([u, n]) => !been.has(u) && (n.fixed || n.ok)).sort((a, b) => (b[1].helped || 0) - (a[1].helped || 0)).slice(0, SONAR_NET.ask).map(([u]) => u); if (!to.length) return null;
      const got = (await Promise.all(to.map(async (u) => { try { const [r, j] = await Promise.all([open(m[u]?.ask || `${u}/api/v1/sonar`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ goal, constraints, hops: Math.max(0, Math.min(SONAR_NET.hops, hops)), from: [...been].filter(Boolean).slice(0, 8) }) }), jwksOf(u)]); if (r.status !== 200 || !checkFar(r.j, j)) return null; const steps = (r.j.steps || []).slice(0, 3).map((s) => farStep(s, new URL(u).hostname)).filter(Boolean); return steps.length ? { node: new URL(u).hostname, url: u, status: r.j.status, steps } : { node: new URL(u).hostname, url: u, steps: [] }; } catch { return null; } }))).filter(Boolean);
      const best = got.filter((g) => g.steps.length).sort((a, b) => (a.steps[0].score?.j ?? 1) - (b.steps[0].score?.j ?? 1))[0] || null; const at = new Date(now()).toISOString();
      for (const g of got) { const n = (m[g.url] ||= {}); n.asked = (n.asked || 0) + 1; n.ok = at; if (g === best) n.helped = (n.helped || 0) + 1; } if (got.length) await keep(m); return best;
    },
    async announce(url, ctx = {}) {
      const u = nodeUrl(url); if (!u) return { error: 'INVALID_ARGUMENT', message: 'url is the public https address of the node, for example https://sonar.example.com' }; if (u === nodeUrl(base)) return { error: 'INVALID_ARGUMENT', message: 'that is this node' };
      const m = await all(); if (!m[u] && Object.keys(m).length >= SONAR_NET.max) return { error: 'RESOURCE_EXHAUSTED', message: `this node keeps at most ${SONAR_NET.max} others; ask another one` };
      let c; try { c = await card(u); await jwksOf(u); } catch (e) { return { error: 'FAILED_PRECONDITION', message: `${e?.message === 'no sonar node answers there' ? e.message : 'the address did not answer as a sonar node'}: it needs ${u}/.well-known/sonar.json (format ${SONAR_NET.format}) and ${u}/.well-known/jwks.json`, spec: `${base}/sonar/spec` }; }
      const at = new Date(now()).toISOString(), was = m[u]; m[u] = { ...(was || { since: at }), ...c, ok: at, bad: 0 }; await keep(m); return { node: u, name: c.name, kept: true, new: !was, nodes: `${base}/sonar/nodes.json`, thanks: 'This node asks yours for goals it has no good way for.' };
    },
    async tick() { const m = await all(), at = now(); let ch = false; for (const [u, n] of Object.entries(m)) { try { Object.assign(n, await card(u), { ok: new Date(at).toISOString(), bad: 0 }); } catch { n.bad ||= at; if (!n.fixed && at - n.bad > SONAR_NET.forgetMs) delete m[u]; } ch = true; } if (ch) await keep(m); return Object.keys(m).length; },
    start() { if (timer) return; timer = setInterval(() => { api.tick().catch((e) => h.log?.('mare_sonar', e?.message)); }, SONAR_NET.checkS * 1000); timer.unref?.(); },
    stop() { if (timer) clearInterval(timer); timer = null; },
  };
  return api;
}
