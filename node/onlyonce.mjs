// Mare Liberum · a call sent twice is done once, whatever door it came through (since 3.250, OMEGA-11). It imports the lock of node/capsule.mjs and nothing else.
// An agent whose connection breaks sends its call again. The gateway and the paid doors knew an Idempotency-Key; at the open door, the lean door, over A2A and at the
// open REST doors the same call posted a second job, a second note, a second capsule. Now one key works everywhere:
//   HTTP   the header Idempotency-Key at every POST; the same header at an MCP door or /a2a
//   MCP    _meta["mareliberum.dev/idempotency-key"], or idempotency_key among the arguments, for a client that cannot set headers
//   A2A    without a key the messageId, as the protocol has it: the same message with the same id within ten minutes, for a skill that writes
// The first call works, the others wait for it or get its answer (idempotent-replayed: true), for a day. Another request with the same key is refused, and nothing is done.
// An answer that says "failed" is not kept, so that the next try works. Kept: the answer, sealed with a key made of the caller and the Idempotency-Key.
// Not here: what has a book of its own (the gateway's REST, the paid doors, the till) and the reviewed app door.
import { createHash } from 'node:crypto';
import { seal, unseal, idOf } from './capsule.mjs';

export const ONCE = Object.freeze({ header: 'idempotency-key', meta: 'mareliberum.dev/idempotency-key', arg: 'idempotency_key', hours: 24, a2aMinutes: 10, most: 200, bytes: 64_000, body: 1_000_000, perNetDay: 500, own: /^\/(?:api\/(?:v1|buy|keys)|buy|session|seats?|settle|fair|pay|route|via|read(?:er)?|x402|quote|mandate|statement|halves|de|takt|checkout|fix|stripe|webhook|pricing|mcp\/app|_ship)(?:\/|$)/, mcp: /^\/mcp(?:\/(?!app)[a-z]+)?\/?$|^\/h\/[^/]+\/mcp$|^\/harbour\/mcp$/ });
const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : null), sha = (s) => createHash('sha256').update(s).digest('hex'), read = (t) => { try { return JSON.parse(t); } catch { return null; } }, KEEP = ['content-type', 'x-mare-task', 'x-mare-value', 'location', 'link'];
// what a request says of its key: { key, what (the request without what may differ in a second try), msg, soft } or null
export function keyOf(req, path, raw, writes = () => false) {
  const head = req.headers.get(ONCE.header), mcp = ONCE.mcp.test(path), a2a = /^\/a2a\/?$/.test(path); if (!mcp && !a2a) return head ? { key: head, what: `${path}${new URL(req.url).search}\n${raw}` } : null;
  const msg = obj(read(raw)), p = obj(msg?.params); if (!p || msg.id === undefined || msg.id === null) return null;
  if (mcp) { if (msg.method !== 'tools/call') return null; const { [ONCE.arg]: arg, ...a } = obj(p.arguments) || {}, key = head || p._meta?.[ONCE.meta] || (/\/gateway\/?$/.test(path) ? null : arg); return key ? { key, what: JSON.stringify([p.name, a]), msg } : null; }
  const m = obj(p.message), parts = JSON.stringify([msg.method, m?.parts ?? null]); if (head) return { key: head, what: parts, msg }; const skill = (Array.isArray(m?.parts) ? m.parts : []).map((x) => obj(x?.data)?.skill).find((x) => typeof x === 'string');
  return typeof m?.messageId === 'string' && m.messageId && skill && writes(skill) ? { key: `message|${m.messageId}`, what: parts, msg, soft: true } : null;
}
const flying = new Map();
export async function onceFront(req, run, { kv, who = () => '', writes, now = () => Date.now() }) {
  if (req.method !== 'POST' || Number(req.headers.get('content-length')) > ONCE.body) return run(req); const path = new URL(req.url).pathname, head = req.headers.has(ONCE.header); if (ONCE.own.test(path) || !head && !ONCE.mcp.test(path) && !/^\/a2a\/?$/.test(path)) return run(req);
  if (['payment-signature', 'x-payment'].some((k) => req.headers.has(k))) return run(req); let raw = ''; try { raw = await req.clone().text(); } catch { return run(req); } if (!head && !/idempotency|messageId/.test(raw)) return run(req);
  const k = keyOf(req, path, raw, writes); if (!k) return run(req); const say = (status, code, message) => (k.msg ? new Response(JSON.stringify({ jsonrpc: '2.0', id: k.msg.id, error: { code: -32602, message } }), { status: 200, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'access-control-allow-origin': '*' } }) : new Response(JSON.stringify({ error: { code, message } }), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'access-control-allow-origin': '*' } }));
  if (typeof k.key !== 'string' || !k.key.trim() || k.key.length > ONCE.most + 8) return say(400, 'INVALID_ARGUMENT', `an Idempotency-Key is a text of at most ${ONCE.most} characters. Nothing was done.`);
  const token = createHash('sha256').update(`mare-once|${who(req)}|${path.replace(/\/+$/, '')}|${k.key.trim()}`).digest('base64url').slice(0, 32), id = `once:${idOf(token)}`, fp = sha(k.what), conflict = () => (k.soft ? run(req) : say(422, 'IDEMPOTENCY_CONFLICT', 'this Idempotency-Key was used for another request: take a new one. Nothing was done.'));
  const again = (a) => { const h = { ...a.headers, 'cache-control': 'no-store', 'access-control-allow-origin': '*', 'idempotent-replayed': 'true' }, j = k.msg ? read(a.body) : null; return new Response(j ? JSON.stringify({ ...j, id: k.msg.id }) : a.body, { status: a.status, headers: h }); };
  // the line stands before anything is waited for: of twenty at the same moment one works
  for (let i = 0; flying.has(id) && i < 50; i++) { const f = flying.get(id); if (f.fp !== fp) return conflict(); const a = await f.done; if (a) return again(a); }
  let settle; const line = { fp, done: new Promise((ok) => { settle = ok; }) }; flying.set(id, line); let kept = null;
  try {
    const rec = await kv.get(id).catch(() => null), had = rec && rec.exp > now() ? read(unseal(rec, token)?.text || '') : null; if (had) { if (had.fp !== fp) return conflict(); kept = had; return again(had); }
    const day = new Date(now()).toISOString().slice(0, 10), net = `oncen:${day}:${sha(`${day}|${String(req.headers.get('x-forwarded-for') || 'unknown').split(',')[0].trim()}`).slice(0, 16)}`, n = Number(await kv.get(net).catch(() => 0)) || 0; if (n >= ONCE.perNetDay) return k.soft ? run(req) : say(429, 'RATE_LIMITED', `at most ${ONCE.perNetDay} calls with an Idempotency-Key per network a day. Nothing was done: send it without one, or tomorrow.`); await kv.set(net, n + 1, 2 * 86_400).catch(() => {});
    const res = await run(req), type = res.headers.get('content-type') || ''; if (res.status < 200 || res.status > 299 || !/json|text\/(?!event-stream)/.test(type) || res.headers.has('payment-response')) return res; const body = await res.text(), out = () => new Response(body, { status: res.status, headers: res.headers }), j = k.msg ? read(body) : null;
    if (body.length > ONCE.bytes || k.msg && (!j || j.error || j.result?.isError)) return out(); kept = { fp, status: res.status, headers: Object.fromEntries(KEEP.filter((x) => res.headers.has(x)).map((x) => [x, res.headers.get(x)])), body };
    const s = k.soft ? ONCE.a2aMinutes * 60 : ONCE.hours * 3600; await kv.set(id, seal(JSON.stringify(kept), token, { at: now(), days: s / 86_400 }), s).catch(() => {}); return out();
  } finally { if (flying.get(id) === line) flying.delete(id); settle(kept); }
}
