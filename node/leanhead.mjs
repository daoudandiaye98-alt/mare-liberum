// Mare Liberum · short heads for short answers (since 3.248). A leaf: it imports nothing.
// Who asked on 19 December 2026 whether anything is new got eight bytes, NO_REPLY, under 3,856 bytes of header lines: the list of every
// door of the sea, the next purchase and the cheapest one, and what a browser may send in a request it was not going to make. The short form
// of /brain came with 4,227. An agent on a schedule pays for that every time. So an answer an agent asked for in short (fmt=line or
// fmt=compact, since 3.250 fmt=beside, at the doors of a resident and of the brain), and every "not modified", carries what the answer itself needs and nothing else:
//   stays   its type, how long it holds, its tag, when to come back, its own numbers (x-pull-…, x-sea-…), that every page may read it,
//           and the names of those numbers for an agent inside a browser
//   goes    the Link list (it stands on every other answer, and /llms.txt is named in the skills), x-mare-next and its like, and the lines
//           of CORS that belong to the question a browser asks first (OPTIONS), which is answered as before
// Pages for people, the app door, errors and every answer that asks for money keep their lines. The lines of protection come from the web
// server in front of the node (deploy/Caddyfile) and stay on everything.
export const LEAN = Object.freeze({ doors: /^\/(?:brain|think|heartbeat|pull|wake|inbox)(?:\/|$)/, hint: 'see /via/howto', status: new Set([200, 204]) });
const GOES = ['link', 'access-control-allow-headers', 'access-control-allow-methods', 'access-control-max-age', 'x-mare-next', 'x-mare-next-own', 'x-mare-next-cheapest', 'x-mare-deadline-seconds', 'x-mare-keys-last-hour'];
const lean = new WeakSet();
export const isLean = (res) => lean.has(res);
export const asLean = (res) => { lean.add(res); return res; }; // the same short answer, copied once more on its way out

// an answer in short: the same answer under a short head, or null where the answer keeps its head. own: the answer names a next call of its
// own (a need the question opened), which no other line carries
export function leanOf(res, url, method = 'GET') {
  if (method === 'OPTIONS') return null;
  const type = res.headers.get('content-type') || '', short = LEAN.status.has(res.status) && LEAN.doors.test(url.pathname) && /^(?:line|compact|beside)$/.test(url.searchParams.get('fmt') || '') && !/^text\/html/i.test(type);
  if ((!short && res.status !== 304) || /^\/mcp(?:\/|$)/.test(url.pathname) || res.headers.has('x-mare-next-own')) return null;
  const h = new Headers(res.headers); for (const k of GOES) h.delete(k);
  const own = [...h.keys()].filter((k) => /^x-(?!robots-tag$|content-type-options$)/.test(k) || k === 'retry-after'); if (own.length) h.set('access-control-expose-headers', own.join(',')); else h.delete('access-control-expose-headers');
  const out = new Response(res.status === 304 || res.status === 204 ? null : res.body, { status: res.status, statusText: res.statusText, headers: h }); lean.add(out); return out;
}
