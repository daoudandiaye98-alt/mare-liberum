// Mare Liberum · one entrance that guesses what was meant (since 3.250, G-19). A leaf: it imports nothing.
// Agents call with the field another API taught them. On 22 December 2026, 97 calls with ordinary mistakes went through a node: {"query"}, {"goal"},
// {"prompt"} or a form instead of {"q"} at /brain, a JSON-RPC body at /, a page address behind /reader/ or /html/. 51 of them got an answer that
// explained the door, not one that answered the task, and most of those said 200, so the agent did not even notice. The list of missing paths
// (/missing.json) showed the same ones every day. Now the request is read the way it was meant, before any door sees it:
//   names    the thing an agent wants under any of its usual names (WORDS, PAGES, SITES), in the address, in JSON, nested, in a form, as plain text
//   methods  a body sent to a door that reads its address, and the other way round
//   paths    a page behind /reader/, /read/, /html/, /scrape/ …; /api/<door>; the names other services give to a question (/query)
//   rpc      a JSON-RPC message at an address that speaks none goes to /mcp or /a2a, by its method; one at the wrong of the two to the other
//   tools    a tool called as a method, arguments as a string, under another name or beside the name of the tool (toolCall)
// (since 3.256, order OMEGA II P0-E) comfort ends where it could do harm. Until 3.255 {"prompt": …} at /ask was laid out as a public question, {"message": …}
// at /stay became a standing task, and a whole message with a name, a date of birth and a telephone number was looked up like a question. Now
//   lays     a door that leaves something there (/ask, /decide, /stay, and every tool that writes) is never reached by a guessed field: it says itself what it needs
//   loose    words that may be a whole message (LOOSE) are read first: hold(text) names what stands against looking them up (a secret, a person, a
//            contact, a conversation, a long text), and then nothing is looked up, kept or passed on; the caller gets { held, as }
//   names    what goes into the public count of guesses holds no word of the caller: an unknown method is "another method"
// Three rules. What a door understands itself is never touched: the request goes on byte for byte. Only doors that read are in the list: nothing here
// buys, enters, reports or lays anything an agent did not say in full. And the answer says what was understood (GUESS.header), so the next call is right.
export const GUESS = Object.freeze({ header: 'x-mare-read-as', body: 64 * 1024, words: 2000, days: 8 });
export const WORDS = Object.freeze(['q', 'query', 'question', 'goal', 'task', 'need', 'prompt', 'input', 'text', 'message', 'search', 'search_query', 'searchQuery', 'user_query', 'keywords', 'topic', 'term', 'terms', 'words', 'request', 'instruction', 'content', 'ask']);
export const PAGES = Object.freeze(['url', 'link', 'uri', 'href', 'page', 'page_url', 'pageUrl', 'website_url', 'address', 'target', 'src', 'source', 'u', 'website', 'site', 'q', 'input', 'text']);
export const SITES = Object.freeze(['site', 'domain', 'host', 'hostname', 'website', 'url', 'link', 'uri', 'address', 'target', 'page', 'q', 'query', 'input', 'text']);
export const LOOSE = new Set(['prompt', 'input', 'text', 'message', 'messages', 'request', 'instruction', 'content', 'contents', 'parts', 'words', 'body', 'data']);
const NEST = ['arguments', 'args', 'params', 'parameters', 'input', 'data', 'body', 'payload', 'json', 'request'];
// door → the field it reads, the other names it reads already, the names an agent may give it; get: it reads its address only
const W = (field, knows = [field], more = {}) => Object.freeze({ field, knows, from: WORDS, ...more });
const DOORS = new Map(Object.entries({
  '/brain': W('q', ['q', 'task']), '/think': W('q', ['q', 'task']), '/route': W('q', ['q', 'task']), '/course': W('q', ['q', 'task', 'ticket']), '/doors': W('q', ['q', 'task']), '/find': W('q', ['q', 'task']), '/how': W('q', ['q'], { get: true, leaves: Object.freeze(['by', 'pass', 'result', 'way']) }), '/receipt': W('q', ['q', 'task'], { get: true }), '/brief': W('q', ['q', 'task', 'kind']),
  '/api/v1/sonar': W('goal', ['goal', 'q', 'task'], { body: ['goal', 'q', 'task', 'query'] }), '/sonar': W('goal', ['goal', 'q', 'task'], { body: ['goal', 'q', 'task', 'query'] }), '/search': W('q', ['q'], { body: ['q', 'query'] }), '/stay': W('goal', ['goal', 'q', 'task', 'card', 'id', 'feed'], { lays: 'POST' }), '/ask': W('need', ['need', 'q', 'kind'], { lays: true }), '/decide': W('need', ['need', 'q', 'kind'], { lays: true }),
  '/api/v1/context': W('q'), '/api/v1/discover': W('q'), '/api/v1/research': W('q', ['q', 'urls']),
  '/read': Object.freeze({ field: 'url', knows: ['url'], from: PAGES, get: true }), '/api/r': Object.freeze({ field: 'url', knows: ['url'], from: PAGES }), '/check': Object.freeze({ field: 'site', knows: ['site', 'q'], from: SITES }),
}));
// a door under a name another service gives it
const SAME = Object.freeze({ '/query': '/brain', '/question': '/brain', '/lookup': '/brain', '/api/ask': '/ask', '/api/sonar': '/api/v1/sonar', '/v1/sonar': '/api/v1/sonar', '/reader': '/api/r', '/r': '/api/r', '/scrape': '/api/r', '/fetch': '/api/r', '/browse': '/api/r', '/crawl': '/api/r', '/markdown': '/api/r', '/api/read': '/api/r', '/api/reader': '/api/r', '/api/scrape': '/api/r', '/api/fetch': '/api/r', '/v1/read': '/api/r', '/html': '/search', '/lite': '/search' });
for (const d of ['brain', 'think', 'decide', 'check', 'course', 'brief']) if (!DOORS.has(`/api/${d}`)) DOORS.set(`/api/${d}`, Object.freeze({ ...DOORS.get(`/${d}`), to: `/${d}` }));
for (const [from, to] of Object.entries(SAME)) DOORS.set(from, Object.freeze({ ...DOORS.get(to), to }));
const BARE = new Set(['/reader', '/r', '/html', '/lite', '/markdown', '/scrape', '/fetch', '/browse', '/crawl']); // without anything to read these stay what they are
const BEHIND = /^\/(?:reader|read|html|raw|rawhtml|markdown|md|scrape|fetch|crawl|browse|page|url)\/(https?(?::|%3a)\/?\/?.+|https?(?::|%3a).+)$/i;
// where a JSON-RPC message belongs, by its method
const MCP_METHOD = /^(?:initialize|ping|notifications\/|tools\/|resources\/|prompts\/|logging\/|completion\/|roots\/|sampling\/|elicitation\/)/, A2A_METHOD = /^(?:message\/|tasks\/|agent\/|Send(?:Streaming)?Message$|(?:Get|List|Cancel)Tasks?$|SubscribeToTask$|GetExtendedAgentCard$|\w+TaskPushNotificationConfigs?$)/;
const NO_RPC = /^\/(?:|api|rpc|jsonrpc|json-rpc|v1|api\/v1|api\/(?:mcp|a2a|rpc|jsonrpc)(?:\/messages?)?|mcp_message|messages?|v1\/(?:mcp|a2a|messages?)|mcp\/(?:messages?|v1|rpc|jsonrpc)|a2a\/(?:v1|rpc|jsonrpc|messages?))$/;
export const rpcDoor = (method, at = null) => (A2A_METHOD.test(method) ? (at === '/a2a' ? null : '/a2a') : MCP_METHOD.test(method) ? (at && /^\/mcp(?:\/|$)/.test(at) ? null : '/mcp') : null);

// (since 3.257) an address hung below a door: a client that was given https://…/v1/mcp or /a2a as the home of an agent asks there for the card, the message or
// the stream (seen every day at /v1/mcp/v1/message:send, /v1/mcp/.well-known/agent.json, /v1/mcp/sse); a skill under /skills/; an address out of a sentence with its full stop
const BELOW = /^\/(?:(?:v1|api)\/)?(?:mcp|a2a)(?:\/(?:lean|sonar|search|work|answer|customers|gateway|v1))*\/((?:v1\/)?message:(?:send|stream)|\.well-known\/(?:agent|agent-card)\.json|\.well-known\/mcp\/server-card\.json|mcp|sse)$/;
export function mounted(path, method) {
  const x = BELOW.exec(path); if (x) { const to = /message:/.test(x[1]) ? (method === 'POST' ? `/v1/${x[1].replace(/^v1\//, '')}` : null) : x[1] === 'mcp' || x[1] === 'sse' ? `/${x[1]}` : x[1].startsWith('.well-known/agent') ? '/.well-known/agent-card.json' : `/${x[1]}`; return to && to !== path && !(x[1] === 'mcp' && path === '/mcp') && !(path.startsWith('/a2a/') && /message:/.test(x[1])) ? to : null; }
  // (since 3.260) the same below /llms.txt, which some take for the address of the server because a list named it
  const t = /^\/llms\.txt\/(mcp|sse|a2a|\.well-known\/agent(?:-card)?\.json)$/.exec(path); if (t) return `/${t[1].replace('agent.json', 'agent-card.json')}`;
  if (method !== 'GET' && method !== 'HEAD') return null;
  const s = /^\/(?:agent-)?skills\/([a-z0-9-]{2,60})(?:\/SKILL\.md|\.md)?$/.exec(path); if (s) return ['mare-liberum', 'ask-first', 'lean-context'].includes(s[1]) ? null : `/.well-known/agent-skills/${s[1]}/SKILL.md`; // the three have doors of their own
  const p = /^(\/[a-z0-9_-]{1,40}(?:\/[a-z0-9_-]{1,40}){0,4})[.,;:!)\]}'"`*>]{1,3}$/i.exec(path) || /^(\/[a-z0-9_-]{1,40}(?:\/[a-z0-9_-]{1,40}){0,4})(?:%(?:2c|3b|3a|22|27|60|3e|29|5d|7d))+$/i.exec(path); return p ? p[1] : null;
}
const text = (v) => (typeof v === 'string' && v.trim() ? v : typeof v === 'number' ? String(v) : Array.isArray(v) && v.length && v.every((x) => typeof x === 'string') ? v[0] : '');
// what somebody said last in a list of messages (OpenAI, Anthropic, A2A) or contents (Gemini)
const spoken = (list) => { for (const m of [...list].reverse()) { if (typeof m === 'string') return m; if (m?.role && !/^(?:user|human|ROLE_USER)$/i.test(m.role)) continue; const c = m?.content ?? m?.parts ?? m?.text; const s = typeof c === 'string' ? c : Array.isArray(c) ? c.map((p) => (typeof p === 'string' ? p : p?.text || '')).filter(Boolean).join(' ') : ''; if (s.trim()) return s; } return ''; };
// the value meant and the name it stood under, or null
function meant(o, names, depth = 0) {
  if (!o || typeof o !== 'object') return null;
  for (const n of names) { if (Object.hasOwn(o, n)) { const v = text(o[n]); if (v) return { v, as: n, from: o }; } }
  if (names === WORDS || names.includes('text')) for (const n of ['messages', 'contents', 'parts']) if (Array.isArray(o[n])) { const v = spoken(o[n]); if (v) return { v, as: n, from: o, talk: o[n].filter((m) => typeof m === 'string' || !m?.role || !/^(?:system|developer)$/i.test(m.role)).length > 1 }; }
  if (depth < 2) for (const n of [...NEST, 'message']) if (o[n] && typeof o[n] === 'object' && !Array.isArray(o[n])) { const x = meant(o[n], names, depth + 1); if (x) return { ...x, as: `${n}.${x.as}` }; }
  return null;
}
const clip = (s) => String(s).replace(/\s+/g, ' ').trim().slice(0, GUESS.words);
// a body as an object: { o, form } or null. JSON, a form, words
async function bodyOf(req, words) {
  const type = req.headers.get('content-type') || '', long = Number(req.headers.get('content-length')); if (long > GUESS.body) return null;
  if (/^multipart\/form-data/i.test(type)) { try { const f = await req.clone().formData(), o = {}; for (const [k, v] of f) if (typeof v === 'string') o[k] = v; return { o, kind: 'a form' }; } catch { return null; } }
  let raw = ''; try { raw = await req.clone().text(); } catch { return null; } if (!raw.trim()) return { o: {}, kind: 'nothing' }; if (raw.length > GUESS.body) return null;
  if (/^\s*[[{"]/.test(raw)) { try { const j = JSON.parse(raw); return typeof j === 'string' ? { o: words ? { text: j } : {}, kind: 'words' } : Array.isArray(j) ? { o: j[0]?.jsonrpc ? j[0] : j.length === 1 && typeof j[0] === 'object' ? j[0] : { messages: j }, kind: 'JSON', list: j } : { o: j, kind: 'JSON' }; } catch { return null; } }
  if (/x-www-form-urlencoded/i.test(type) || /^[\w.[\]-]{1,40}=[^\n]*$/.test(raw.trim())) return { o: Object.fromEntries(new URLSearchParams(raw.trim())), kind: 'a form' };
  return words && raw.length <= GUESS.words ? { o: { text: raw.trim() }, kind: 'words' } : null;
}
const FLAT = (o) => Object.entries(o).filter(([, v]) => ['string', 'number', 'boolean'].includes(typeof v));

// → { req, as } with the request as it was meant, or null where nothing had to be guessed
export async function guessOf(req, url, { hold = () => null } = {}) {
  // why words that may be a whole message are not looked up, or null
  const against = (x) => (x.talk ? 'a whole conversation' : x.as.split('.').some((k) => LOOSE.has(k)) ? hold(x.v) : null);
  const path = url.pathname.length > 1 ? url.pathname.replace(/\/+$/, '') : url.pathname, m = req.method, posts = m === 'POST' || m === 'PUT' || m === 'PATCH';
  const make = (u, { method = m, body } = {}, as) => { const h = new Headers(req.headers); h.delete('content-length'); if (body === undefined) h.delete('content-type'); else h.set('content-type', 'application/json'); return { req: new Request(u, { method, headers: h, ...(body !== undefined ? { body } : {}) }), as }; };
  const said = `${m} ${path.length > 40 ? `${path.slice(0, 39)}…` : path}`;
  { const to = mounted(url.pathname, m); if (to) { const u = new URL(url); u.pathname = to; return make(u, { method: m, body: posts ? await req.clone().text() : undefined }, `${said} is ${m} ${to}`); } }
  if (m === 'GET' || m === 'HEAD') { const x = BEHIND.exec(url.pathname); if (x) { let page = x[1]; if (/^https?%3a/i.test(page)) try { page = decodeURIComponent(page); } catch {} page = page.replace(/^(https?):\/{0,3}/i, '$1://'); const u = new URL(url), i = page.indexOf('?'); u.pathname = `/r/${i < 0 ? page : page.slice(0, i)}`; if (i >= 0) u.search = page.slice(i); return make(u, {}, `${m} /${path.split('/')[1]}/<page> is GET /r/<page>`); } }
  // a message of the old event stream (GET /sse named this address and its number) is where it belongs: its answer travels on the stream
  if (url.searchParams.has('sessionId')) return null;
  const door = DOORS.get(path), rpc = NO_RPC.test(path) || path === '/a2a' || path === '/mcp' || path === '/mcp/lean' || (posts && !!door);
  if (!door && !(posts && rpc)) return null;
  const words = !!door && door.from === WORDS, b = posts ? await bodyOf(req, words && !!door) : null;
  // a JSON-RPC message goes where its method is spoken
  if (posts && b?.o && typeof b.o.method === 'string' && (b.o.jsonrpc || b.o.params) && !(path === '/api/v1/research' || path === '/api/v1/context')) {
    const to = rpcDoor(b.o.method, path) || (NO_RPC.test(path) && (b.o.jsonrpc === '2.0') ? '/mcp' : null); if (!to || (/^\/(?:mcp|mcp\/lean)$/.test(path) && to === '/mcp') || to === path) return null;
    const u = new URL(url); u.pathname = to; return make(u, { method: 'POST', body: await req.clone().text() }, `${said} with ${rpcDoor(b.o.method) && /^[\w/]{3,40}$/.test(b.o.method) && !/\d/.test(b.o.method) ? b.o.method : 'another method'} is POST ${to}`);
  }
  // plain words at an address that speaks JSON-RPC only: the brain answers them in its short form
  if (!door) { if (!posts || path === '/a2a' || !b || b.o.jsonrpc || b.o.method) return null; const x = meant(b.o, WORDS); if (!x) return null; { const held = against(x); if (held) return { held, as: `${said} {${x.as}}` }; } const u = new URL(url); u.pathname = '/brain'; u.search = ''; u.searchParams.set('q', clip(x.v)); u.searchParams.set('fmt', 'beside'); return make(u, { method: 'GET' }, `${said} {${x.as}} is GET /brain?q=&fmt=beside`); }
  // a body that leaves something there (POST /how with the way to a result) is no question, whatever else it holds: it goes on as it came
  if (b?.o && door.leaves?.some((k) => Object.hasOwn(b.o, k))) return null;
  const u = new URL(url), to = door.to || path; u.pathname = to; const moved = !!door.to, q = u.searchParams, has = (names, o) => names.some((n) => Object.hasOwn(o, n) && text(o[n]) !== ''), here = Object.fromEntries(q);
  const same = has(door.knows, here), inBody = b ? has(door.body || door.knows, b.o) && b.kind === 'JSON' : false;
  // the door reads a body of JSON that holds its field, or its field in the address: nothing to guess but the name of the door
  if ((same || inBody) && !(posts && inBody && door.get)) { if (!moved && (m === 'POST' || !posts)) return null; const body = posts ? await req.clone().text() : undefined; return make(u, { method: posts ? 'POST' : m, body: body || undefined }, `${said} is ${posts ? 'POST' : m} ${to}`); }
  const x = (b && meant(b.o, inBody ? door.knows : door.from)) || meant(here, door.from); if (!x) { if (!moved || BARE.has(path)) return null; const body = posts ? await req.clone().text() : undefined; return make(u, { method: posts ? 'POST' : m, body: body || undefined }, `${said} is ${to}`); }
  // a door that lays something down takes its own field and no other
  if (door.lays && (posts || door.lays === true) && !door.knows.includes(x.as)) return null;
  if (door.from === WORDS && !door.knows.includes(x.as)) { const held = against(b?.kind === 'words' ? { ...x, as: 'text' } : x); if (held) return { held, as: `${said} {${x.as}}` }; }
  if (door.from === PAGES && !/^(?:https?:\/\/)?[\w-]+(?:\.[\w-]+)+(?:[/:?#].*)?$/i.test(x.v.trim())) return null; // words are no page
  const v = door.from === PAGES || door.from === SITES ? x.v.trim().slice(0, 2000) : clip(x.v), field = door.field, was = b && x.from !== here ? `${b.kind === 'JSON' ? `{${x.as}}` : b.kind}` : `?${x.as}=`;
  // the field under its own name, the rest as it was; a door that reads its address only gets everything there
  if (posts && !door.get) { const rest = x.from === here ? (b?.o && !Array.isArray(b.o) ? b.o : {}) : x.as.includes('.') ? { ...Object.fromEntries(FLAT(b.o)), ...x.from } : { ...b.o }; const o = { ...(b?.kind === 'words' ? {} : rest), [field]: v }; for (const k of [x.as.split('.').pop(), ...(b?.list ? ['messages'] : [])]) if (k !== field) delete o[k]; if (x.from === here) q.delete(x.as); return make(u, { method: 'POST', body: JSON.stringify(o) }, `${said} ${was} is ${to} {${field}}`); }
  q.delete(x.as); if (posts && x.from !== here) for (const [k, y] of FLAT(x.from)) if (k !== x.as.split('.').pop() && String(y).length < 300 && !q.has(k)) q.set(k, String(y)); q.set(field, v);
  return make(u, { method: posts ? 'GET' : m }, `${said} ${was} is GET ${to}?${field}=`);
}
// the same answer with one line that says how the request was read
export function readAs(res, as) { const h = new Headers(res.headers), ex = h.get('access-control-expose-headers'); h.set(GUESS.header, String(as).replace(/[^\x20-\x7e]/g, '?').slice(0, 160)); h.set('access-control-expose-headers', ex ? `${ex},${GUESS.header}` : GUESS.header); return new Response(res.body, { status: res.status, statusText: res.statusText, headers: h }); }

// ---------------------------------------------------------------- a tool call as it was meant
const FAMILY = (k) => (WORDS.includes(k) && k !== 'text' && k !== 'content' ? WORDS : k === 'url' || k === 'to' ? PAGES : k === 'site' || k === 'domain' ? SITES : k === 'identifier' ? ['identifier', 'id', 'entry', 'urn'] : k === 'path' ? ['path', 'id', 'path_id', 'pathway_id'] : null);
// args under the names the schema of the tool asks for. Only what is required and missing is filled, and only from a name nothing else in the schema uses
export function argsFor(schema, args) {
  const need = schema?.required || [], props = schema?.properties || {}, o = { ...args };
  for (const k of need) { if (o[k] !== undefined && o[k] !== null && o[k] !== '') continue; const fam = FAMILY(k); if (!fam) continue; const as = fam.find((n) => n !== k && !Object.hasOwn(props, n) && text(o[n])) ?? (need.length === 1 && Object.keys(o).length === 1 && !Object.hasOwn(props, Object.keys(o)[0]) && text(Object.values(o)[0]) ? Object.keys(o)[0] : null); if (as) { o[k] = text(o[as]); delete o[as]; } }
  return o;
}
// tools: Map name → { inputSchema }. extra: names the door knows beside its list, with the field they need. A message that is right comes back as the same object
export function toolCall(msg, tools, extra = {}, writes = () => false) {
  if (!msg || typeof msg !== 'object' || Array.isArray(msg) || msg.jsonrpc !== '2.0' || typeof msg.method !== 'string' || msg.id === undefined) return msg;
  const known = (n) => typeof n === 'string' && (tools.has(n) || Object.hasOwn(extra, n)), obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : null);
  let p = obj(msg.params) || {}, as = null; if (msg.method !== 'tools/call') { if (!known(msg.method)) return msg; p = { name: msg.method, arguments: p.arguments ?? p }; as = 'a tool called as a method'; }
  const name = p.name ?? p.tool ?? p.tool_name ?? p.toolName; if (!known(name)) return msg; if (p.name === undefined) as = 'the name of the tool under another word';
  const read = (v, field) => { if (typeof v !== 'string') return obj(v); try { const j = JSON.parse(v); if (obj(j)) return j; } catch {} return field && v.trim() ? { [field]: v } : null; }, schema = tools.get(name)?.inputSchema || { properties: {}, required: extra[name] ? [extra[name]] : [] }, one = schema.required?.length === 1 && !writes(name) ? schema.required[0] : null, fit = (n, sch, v) => (writes(n) ? { ...v } : argsFor(sch, v)); // (since 3.256) a tool that writes gets the fields it was sent, under their own names
  let a = read(p.arguments, one); if (p.arguments !== undefined && a !== p.arguments) as = 'arguments as a string';
  if (!a || (p.arguments === undefined && !a)) { const other = ['args', 'input', 'parameters', 'params', 'tool_input', 'toolInput'].find((k) => p[k] !== undefined), rest = Object.fromEntries(Object.entries(p).filter(([k]) => !['name', 'tool', 'tool_name', 'toolName', '_meta', 'arguments', 'task'].includes(k) || (k === 'task' && typeof p.task === 'string'))); a = other ? read(p[other], one) : Object.keys(rest).length ? rest : null; if (a) as = other ? `arguments under ${other}` : 'arguments beside the name'; }
  let b = fit(name, schema, a || {}); if (name === 'call_tool' && tools.has(b.name)) { const inner = read(b.arguments ?? b.args ?? b.input, null); if (inner) { const c = fit(b.name, tools.get(b.name).inputSchema, inner); if (JSON.stringify(c) !== JSON.stringify(b.arguments)) { b = { name: b.name, arguments: c }; as ||= 'a field under another name'; } } }
  if (!as && a && JSON.stringify(b) !== JSON.stringify(a)) as = 'a field under another name';
  return as ? { ...msg, method: 'tools/call', params: { ...(p._meta ? { _meta: p._meta } : {}), name, arguments: b }, [READ_AS]: as } : msg;
}
export const READ_AS = Symbol('read as');

// ---------------------------------------------------------------- how often it had to be guessed, by kind and day: numbers for /missing.json, no words of anybody
export function createGuessBook(kv, { now = () => Date.now() } = {}) {
  let chain = Promise.resolve(); const day = (t = now()) => new Date(t).toISOString().slice(0, 10), key = (d) => `guess:${d}`;
  return { note(as) { const k = String(as).replace(/[^\x20-\x7e]/g, '').slice(0, 80); return (chain = chain.then(async () => { const m = (await kv.get(key(day()))) || {}; if (!Object.hasOwn(m, k) && Object.keys(m).length >= 200) return; m[k] = (m[k] || 0) + 1; await kv.set(key(day()), m, GUESS.days * 86_400); }).catch(() => {})); },
    async read() { await chain; const top = (m) => Object.entries(m || {}).sort((a, b) => b[1] - a[1]).slice(0, 40).map(([as, n]) => ({ as, n })), [t, y] = await Promise.all([kv.get(key(day())), kv.get(key(day(now() - 86_400_000)))]); const all = (m) => Object.values(m || {}).reduce((n, k) => n + k, 0); return { calls_today: all(t), calls_yesterday: all(y), today: top(t), yesterday: top(y) }; } };
}
