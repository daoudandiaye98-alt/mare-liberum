// Mare Liberum · MCP in both of its eras (since 3.250, OMEGA-11). It imports the signal of node/stopping.mjs and nothing else.
// The revision 2026-07-28 of the Model Context Protocol is stateless: no handshake, no session id, no ping. Every request says its version, its client
// and its capabilities in _meta and in headers, a server has to answer server/discover, every result says resultType, a list says how long it holds,
// an unknown method is a 404 and an unknown version a 400 with the ones that are spoken. Until 3.249 the sea spoke the handshake versions only
// (2024-11-05 to 2025-11-25): a new client that asked server/discover got "Method not found" with status 200. Now a request that carries the modern
// fields is served by the modern rules and every other one as before, byte for byte, on the same address. This front stands in front of the MCP doors
// and knows nothing of their tools; it asks them with a message of the older form and dresses the answer:
//   version    the header and _meta say the same, else -32020; a version nobody speaks is -32022 with the list; a missing field is -32602; all with 400
//   discover   what initialize says, as a result anyone may keep for an hour
//   progress   a call that carries a progressToken, accepts a stream and takes longer than ERA.slowMs gets one: progress each second, then the answer
//   cancel     closing that stream ends it; notifications/cancelled of the older versions ends a call of the same caller, which then gets no answer.
//              What the sea fetches for the call ends with it (node/stopping.mjs). A lost connection of the older versions is no cancellation, as they have it
//   errors     a body that is no JSON is -32700, one that is no message -32600, both with 400
// The reviewed app door /mcp/app is not behind it.
import { stopRun, paying } from './stopping.mjs';
export const ERA = Object.freeze({ modern: '2026-07-28', legacy: ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05'], doors: /^\/mcp(?:\/(?:lean|sonar|search|work|answer|research|customers|gateway))?$|^\/h\/[^/]+\/mcp$|^\/harbour\/mcp$/, slowMs: 900, everyMs: 1000, mostMs: 60_000, ttlMs: 3_600_000, body: 1_000_000 });
const P = 'io.modelcontextprotocol/', SPOKEN = [ERA.modern, ...ERA.legacy], LISTS = new Set(['tools/list', 'server/discover']), GONE = new Set(['initialize', 'ping', 'logging/setLevel']);
const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : null);
const plain = (v) => { const m = /^=\?base64\?(.*)\?=$/s.exec(v || ''); if (!m) return v; try { return new TextDecoder().decode(Uint8Array.from(atob(m[1]), (c) => c.charCodeAt(0))); } catch { return null; } };
const headersOf = (extra = {}) => ({ 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'access-control-allow-origin': '*', 'access-control-allow-headers': 'content-type,accept,authorization,x-sea-session,mcp-protocol-version,mcp-session-id,mcp-method,mcp-name', ...extra });
const fault = (id, code, message, status = 400, data) => new Response(JSON.stringify({ jsonrpc: '2.0', id: id ?? null, error: { code, message, ...(data ? { data } : {}) } }), { status, headers: headersOf() });
// is this request one of the modern era: its _meta or its header names a version without a handshake, or it asks server/discover
export const isModern = (msg, headers) => { const m = obj(msg), v = m && obj(m.params)?._meta?.[`${P}protocolVersion`], h = headers.get('mcp-protocol-version'); if (m?.method === 'initialize') return false; return v !== undefined || m?.method === 'server/discover' || (!!h && h >= '2026-07-28' && /^\d{4}-\d\d-\d\d$/.test(h)); };

// what is wrong with a modern request, as the answer it gets, or null
export function wrong(msg, headers) {
  const id = msg.id, meta = obj(obj(msg.params)?._meta) || {}, v = meta[`${P}protocolVersion`], h = headers.get('mcp-protocol-version');
  if (v === undefined && !h) return fault(id, -32602, `Invalid params: _meta["${P}protocolVersion"] is required`);
  if (v !== undefined && h && h !== v) return fault(id, -32020, `Header mismatch: MCP-Protocol-Version header value '${h.slice(0, 40)}' does not match body value '${String(v).slice(0, 40)}'`);
  if ((v ?? h) !== ERA.modern) return fault(id, -32022, 'Unsupported protocol version', 400, { supported: SPOKEN, requested: String(v ?? h).slice(0, 40) });
  if (v === undefined) return fault(id, -32602, `Invalid params: _meta["${P}protocolVersion"] is required`); if (!h) return fault(id, -32020, 'Header mismatch: the header MCP-Protocol-Version is missing');
  if (!obj(meta[`${P}clientCapabilities`])) return fault(id, -32602, `Invalid params: _meta["${P}clientCapabilities"] is required`);
  const method = headers.get('mcp-method'), named = ['tools/call', 'prompts/get'].includes(msg.method) ? msg.params?.name : msg.method === 'resources/read' ? msg.params?.uri : null;
  if (method !== msg.method) return fault(id, -32020, method ? `Header mismatch: Mcp-Method header value '${method.slice(0, 60)}' does not match body value '${msg.method.slice(0, 60)}'` : 'Header mismatch: the header Mcp-Method is missing');
  if (typeof named === 'string') { const n = headers.get('mcp-name'); if (n === null || plain(n) !== named) return fault(id, -32020, n === null ? 'Header mismatch: the header Mcp-Name is missing' : `Header mismatch: Mcp-Name header value '${n.slice(0, 60)}' does not match body value '${named.slice(0, 60)}'`); }
  return null;
}
const ask = (req, msg) => { const h = new Headers(req.headers); for (const k of ['content-length', 'mcp-session-id', 'mcp-method', 'mcp-name']) h.delete(k); h.set('mcp-protocol-version', ERA.legacy[0]); h.set('content-type', 'application/json'); return new Request(req.url, { method: 'POST', headers: h, body: JSON.stringify(msg) }); };
const kept = new Map(); // door → { name, version } of the server, learned once from its own handshake
async function serverOf(req, run) {
  const door = new URL(req.url).pathname; if (kept.has(door)) return kept.get(door); const r = await run(ask(req, { jsonrpc: '2.0', id: 0, method: 'initialize', params: { protocolVersion: ERA.legacy[0], capabilities: {}, clientInfo: { name: 'mare-proof-self', version: '1' } } }));
  let j = null; try { j = JSON.parse(await r.text()); } catch {} const s = j?.result?.serverInfo; if (!s) return null; if (!/^\/h\//.test(door)) kept.set(door, s); return s;
}
// the answer of a door in the older form, dressed for a modern client
async function dressed(res, msg, server) {
  if (res.status === 202 || !/json/i.test(res.headers.get('content-type') || '')) return res; let j = null; const t = await res.text(), h = new Headers(res.headers); for (const k of ['content-length', 'mcp-session-id', 'etag']) h.delete(k); try { j = JSON.parse(t); } catch { return new Response(t, { status: res.status, headers: h }); }
  if (j.error) return new Response(t, { status: j.error.code === -32601 ? 404 : j.error.code === -32600 ? 400 : res.status, headers: h });
  if (!obj(j.result)) return new Response(t, { status: res.status, headers: h }); const said = String(j.result.content?.[0]?.text || '');
  if (j.result.isError && msg.method === 'tools/call' && /^(?:error: )?unknown tool/i.test(said)) return new Response(JSON.stringify({ jsonrpc: '2.0', id: msg.id, error: { code: -32602, message: said.replace(/^error: /, '').slice(0, 600) } }), { status: 200, headers: h });
  const { _meta, ...rest } = j.result, result = { resultType: 'complete', ...rest, ...(LISTS.has(msg.method) ? { ttlMs: ERA.ttlMs, cacheScope: 'public' } : {}), _meta: { ..._meta, ...(server ? { [`${P}serverInfo`]: { name: server.name, ...(server.title ? { title: server.title } : {}), version: server.version } } : {}) } };
  return new Response(JSON.stringify({ jsonrpc: '2.0', id: msg.id, result }), { status: res.status, headers: h });
}

// a call that may take a while: its answer at once when it is quick, else a stream with progress each second and the answer at the end
const event = (v) => `event: message\ndata: ${typeof v === 'string' ? v : JSON.stringify(v)}\n\n`;
async function streamed(work, { token, stop, name, gone = null }) {
  let done = false; const quick = await Promise.race([work.then((r) => ({ r })), stop.then(() => ({ off: true })), new Promise((ok) => { setTimeout(() => ok(null), ERA.slowMs); })]); if (quick?.off) return new Response(null, { status: 202, headers: headersOf() }); if (quick) return quick.r;
  const enc = new TextEncoder(), t0 = Date.now(); let clock = null; const end = () => { done = true; clearInterval(clock); };
  const body = new ReadableStream({
    start(c) {
      let n = 0; const put = (s) => { if (!done) try { c.enqueue(enc.encode(s)); } catch { end(); } }, beat = () => put(event({ jsonrpc: '2.0', method: 'notifications/progress', params: { progressToken: token, progress: ++n, message: `${name}: ${Math.round((Date.now() - t0) / 1000) + 1} s, still looking` } }));
      beat(); clock = setInterval(() => (Date.now() - t0 > ERA.mostMs ? null : beat()), ERA.everyMs); clock.unref?.();
      const close = () => { if (!done) { end(); try { c.close(); } catch {} } }; stop.then(close); work.then(async (r) => { const t = await r.text(); if (!done && t) put(event(t.trim())); close(); }, close);
    }, cancel() { end(); gone?.(); },
  });
  return new Response(body, { status: 200, headers: headersOf({ 'content-type': 'text/event-stream; charset=utf-8', 'x-accel-buffering': 'no', 'cache-control': 'no-store, no-transform' }) });
}

// ------------------------------------------------------------------ A2A: what stands before the message (since 3.250). A version the card does not
// name is -32009 with the ones it does, a body that is no JSON -32700; everything else goes on as it came
export const A2A_SPOKEN = Object.freeze(['0.3', '1.0']);
export async function a2aFront(req, run) {
  if (req.method !== 'POST') return run(req); const v = (req.headers.get('a2a-version') || new URL(req.url).searchParams.get('A2A-Version') || '').trim(), said = /^\d+\.\d+/.exec(v)?.[0] || v; let raw = ''; try { raw = await req.clone().text(); } catch { return run(req); }
  let m = null; if (raw.trim()) try { m = JSON.parse(raw); } catch { return fault(null, -32700, 'Invalid JSON payload'); }
  if (v && !A2A_SPOKEN.includes(said)) return new Response(JSON.stringify({ jsonrpc: '2.0', id: obj(m)?.id ?? null, error: { code: -32009, message: `Protocol version ${v.slice(0, 20)} is not supported: ${A2A_SPOKEN.join(', ')}`, data: [{ '@type': 'type.googleapis.com/google.rpc.ErrorInfo', reason: 'VERSION_NOT_SUPPORTED', domain: 'a2a-protocol.org', metadata: { supported: A2A_SPOKEN.join(',') } }] } }), { status: 200, headers: headersOf() });
  return run(req);
}

// ------------------------------------------------------------------ the front. run(req) is the door itself; who(req) names the caller of a cancellation
const flying = new Map();
export async function mcpFront(req, run, { who = () => '', also = () => false, task = null } = {}) {
  const url = new URL(req.url);
  // a client inside a browser asks first whether it may send the two headers of the modern era
  if (req.method === 'OPTIONS' && (ERA.doors.test(url.pathname) || also(url.pathname))) { const r = await run(req), h = new Headers(r.headers), a = h.get('access-control-allow-headers'); if (a && !/mcp-method/i.test(a)) h.set('access-control-allow-headers', `${a},mcp-method,mcp-name`); return new Response(r.body, { status: r.status, headers: h }); }
  if (req.method !== 'POST' || !(ERA.doors.test(url.pathname) || also(url.pathname)) || Number(req.headers.get('content-length')) > ERA.body) return run(req);
  let raw = ''; try { raw = await req.clone().text(); } catch { return run(req); } if (!raw.trim() || raw.length > ERA.body) return run(req);
  let msg; try { msg = JSON.parse(raw); } catch { return fault(null, -32700, 'Parse error: the body is no JSON'); }
  // the number of the task the call belongs to (node/taskbook.mjs)
  const said = task && raw.includes('mareliberum.dev/task') ? obj(obj(msg)?.params)?._meta?.['mareliberum.dev/task'] : null; if (typeof said === 'string' && said) return task(req, said, (r) => mcpFront(r, run, { who, also }));
  if (isModern(Array.isArray(msg) ? msg[0] : msg, req.headers)) {
    if (Array.isArray(msg)) return fault(null, -32600, 'Invalid Request: one message for each request'); if (msg.jsonrpc !== '2.0' || typeof msg.method !== 'string') return fault(msg.id, -32600, 'Invalid Request');
    if (msg.id === undefined) return new Response(null, { status: 202, headers: headersOf() }); if (msg.id === null || !['string', 'number'].includes(typeof msg.id)) return fault(null, -32600, 'Invalid Request: the id is a string or a number');
    const bad = wrong(msg, req.headers); if (bad) return bad; if (GONE.has(msg.method)) return fault(msg.id, -32601, `Method not found: ${msg.method} is not part of ${ERA.modern}`, 404);
    if (msg.method === 'server/discover') { const c = obj(msg.params._meta[`${P}clientInfo`]), r = await run(ask(req, { jsonrpc: '2.0', id: msg.id, method: 'initialize', params: { protocolVersion: ERA.legacy[0], capabilities: {}, clientInfo: c || { name: 'an MCP client', version: '0' } } })); let j = null; try { j = JSON.parse(await r.clone().text()); } catch {} if (!j?.result) return dressed(r, msg, null); const { protocolVersion, serverInfo, capabilities, ...rest } = j.result; return dressed(new Response(JSON.stringify({ jsonrpc: '2.0', id: msg.id, result: { supportedVersions: SPOKEN, capabilities: { tools: {} }, ...rest } }), { status: 200, headers: r.headers }), msg, serverInfo); }
    const server = await serverOf(req, run).catch(() => null), meta = msg.params._meta, { [`${P}protocolVersion`]: _v, [`${P}clientInfo`]: _i, [`${P}clientCapabilities`]: _c, ...own } = meta, inner = { ...msg, params: { ...msg.params, ...(Object.keys(own).length ? { _meta: own } : {}) } }; if (!Object.keys(own).length) delete inner.params._meta;
    const ac = new AbortController(), work = stopRun(paying(req.headers) ? null : ac.signal, () => run(ask(req, inner))).then((r) => dressed(r, msg, server)), token = own.progressToken; return msg.method === 'tools/call' && ['string', 'number'].includes(typeof token) && /text\/event-stream/.test(req.headers.get('accept') || '') ? streamed(work, { token, stop: new Promise(() => {}), name: String(msg.params.name || 'the call').slice(0, 40), gone: () => ac.abort() }) : work;
  }
  // the older versions: a version nobody speaks is refused as their transport asks for; everything else goes on as it came
  const v = req.headers.get('mcp-protocol-version'); if (v && !SPOKEN.includes(v)) return fault(obj(msg)?.id, -32022, 'Unsupported protocol version', 400, { supported: SPOKEN, requested: v.slice(0, 40) });
  if (msg?.method === 'notifications/cancelled' && msg.id === undefined) { flying.get(`${who(req)}|${JSON.stringify(msg.params?.requestId)}`)?.(); return run(req); }
  if (Array.isArray(msg) || msg?.method !== 'tools/call' || msg.id === undefined || msg.id === null) return run(req);
  const key = `${who(req)}|${JSON.stringify(msg.id)}`; const ac = new AbortController(); let off; const stop = new Promise((ok) => { off = () => { ac.abort(); ok(); }; }), work = stopRun(paying(req.headers) ? null : ac.signal, () => run(req)), token = obj(msg.params)?._meta?.progressToken; if (flying.size < 10_000) flying.set(key, off); const over = () => { if (flying.get(key) === off) flying.delete(key); }; work.then(over, over);
  if (['string', 'number'].includes(typeof token) && /text\/event-stream/.test(req.headers.get('accept') || '')) return streamed(work, { token, stop, name: String(msg.params.name || 'the call').slice(0, 40) });
  return Promise.race([work, stop.then(() => new Response(null, { status: 202, headers: headersOf() }))]);
}
