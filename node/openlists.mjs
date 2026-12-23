// Mare Liberum · the open lists of people (since 3.253). A leaf: it imports nothing.
// On 23 December 2026 the search was asked with the lines of two lists that people keep by hand: 184 of 384 MCP servers of the one and 210 of 310
// APIs of the other were not in the index at all, however the question was put. Both lists stand under the MIT licence. So their lines join:
//   a line about a repository the index already knows adds its sentence to that entry (said: whose list, which words). The author of a server
//   describes it in one way, whoever listed it in another, and who looks for it may use either
//   a line about anything else becomes an entry of its own: the name, the link, the sentence, how the API lets one in
// The lists travel with the code (lakes/open-lists.ndjson.gz, made by tools/open-lists.mjs), so a build needs nobody else for them. A list is
// a stranger's word: nothing in it is proven, an entry says which list it is from (attestedBy), and it gets no place in the sitemaps.
export const LISTS = Object.freeze({
  'awesome-mcp-servers': Object.freeze({ repo: 'punkpeye/awesome-mcp-servers', licence: 'MIT', holds: 'MCP servers, one line each, kept by hand' }),
  'mcp-servers-wong2': Object.freeze({ repo: 'wong2/awesome-mcp-servers', licence: 'MIT', holds: 'MCP servers, the official ones apart' }),
  'mcp-servers-habitoai': Object.freeze({ repo: 'habitoai/awesome-mcp-servers', licence: 'MIT', holds: 'MCP servers' }),
  'mcp-list-mobinx': Object.freeze({ repo: 'MobinX/awesome-mcp-list', licence: 'CC0-1.0', holds: 'MCP servers' }),
  'mcp-servers-tensorblock': Object.freeze({ repo: 'TensorBlock/awesome-mcp-servers', licence: 'MIT', parts: /docs\/[a-z0-9_-]+\.md/g, holds: 'MCP servers by what they are for, with a paragraph each' }),
  'public-apis': Object.freeze({ repo: 'public-apis/public-apis', licence: 'MIT', holds: 'public APIs with their way in, one row each, kept by hand' }),
});
export const OPENLISTS = Object.freeze({ file: 'lakes/open-lists.ndjson.gz', lake: 'open-lists', text: 300, said: 2 });

const plain = (s) => String(s || '').replace(/\[!\[[^\]]*\]\([^)]*\)\]\([^)]*\)/g, ' ').replace(/!\[[^\]]*\]\([^)]*\)/g, ' ').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/<[^>]{0,200}>/g, ' ').replace(/[`*]/g, '').replace(/[\p{Cc}\p{Cf}]/gu, ' ').replace(/\s+/g, ' ').trim();
const short = (s, n) => (s.length > n ? `${s.slice(0, n - 1).replace(/\s+\S*$/, '')}…` : s);
const seg = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9._-]+/g, '-').replace(/^[-.]+|[-.]+$/g, '').slice(0, 80) || 'x';
// a public https address with a name, or null: never a number, a port or a name inside a house
export function site(u) {
  let x; try { x = new URL(String(u)); } catch { return null; }
  if (x.protocol === 'http:') x.protocol = 'https:';
  return x.protocol === 'https:' && !x.port && !x.username && /^[a-z0-9.-]+\.[a-z]{2,24}$/i.test(x.hostname) && !/\.(?:local|internal|localhost|test|example|invalid|onion)$/i.test(x.hostname) ? x.href.slice(0, 500) : null;
}
export const repoOf = (u) => { const m = /^https?:\/\/(?:www\.)?github\.com\/([\w.-]+)\/([\w.-]+)/i.exec(String(u || '')); return m ? `${m[1]}/${m[2].replace(/\.git$/i, '')}`.toLowerCase() : null; };

// one line of a list of points: "- [name](address) badges signs - sentence"
export function pointOf(l) {
  const m = /^\s*[-*]\s*(?:\*\*)?\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)(.*)$/.exec(l); if (!m) return null;
  const rest = plain(m[3]), dash = rest.search(/(?:^|\s)[-–—:]\s/), text = (dash >= 0 ? rest.slice(rest.indexOf(' ', dash + 1) + 1) : rest).replace(/^[^\p{L}\p{N}"]+/u, '');
  return text.length >= 20 ? { name: plain(m[1]), url: m[2], text } : null;
}
// one row of a table: | [name](address) | sentence | way in | …
export function rowOf(l) {
  const m = /^\|\s*\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)\s*\|\s*((?:[^|\\]|\\.)+)\|\s*([^|]*)\|/.exec(l); if (!m) return null;
  const text = plain(m[3]), way = plain(m[4]).toLowerCase(); return text.length >= 10 ? { name: plain(m[1]), url: m[2], text, way: way === 'no' ? 'no key' : /^api ?key$/.test(way) ? 'api key' : /^oauth$/.test(way) ? 'oauth' : /^[a-z][a-z0-9 -]{2,24}$/.test(way) ? way : null } : null;
}
// a whole list as records: { list, kind, name, url, text, way, group }. The heading above a line is its group; lines somebody paid for are left out
export function recordsOf(md, list) {
  const out = []; let group = '';
  for (const l of String(md || '').split(/\r?\n/)) {
    const h = /^#{2,4}\s+(.*)$/.exec(l); if (h) { group = plain(h[1]).replace(/^[^\p{L}\p{N}]+/u, '').replace(/^\S*name=\S*\s*/, ''); continue; }
    if (/sponsor|apilayer/i.test(group)) continue;
    const x = list === 'public-apis' ? rowOf(l) : pointOf(l), url = x && site(x.url); if (!url) continue;
    const kind = list !== 'public-apis' || /^mcp servers?$/i.test(group) ? 'mcp' : 'api'; if (kind === 'mcp' && list !== 'public-apis' && !repoOf(url)) continue;
    const name = short(x.name.replace(/[<>]/g, ''), 120) || repoOf(url)?.split('/')[1]; if (!name) continue;
    out.push({ list, kind, name, url, text: short(x.text, OPENLISTS.text), ...(x.way ? { way: x.way } : {}), ...(group ? { group: short(group, 40) } : {}) });
  }
  return out;
}
// an entry of its own
export function entryOf(r) {
  const repo = repoOf(r.url), nm = repo ? repo.split('/') : null;
  return { id: repo ? `urn:air:github.com:${seg(nm[0])}:${seg(nm[1])}` : `urn:air:github.com:${r.list}:${seg(new URL(r.url).hostname.replace(/^www\./, ''))}:${seg(r.name)}`, publisher: 'github.com', display_name: repo && r.name.toLowerCase() === repo ? r.name.split('/')[1] : r.name, type: r.kind === 'mcp' ? 'application/mcp-server+json' : 'text/html', kind: r.kind, url: r.url, description: r.text,
    tags: [...new Set([r.kind, ...(r.group ? [r.group.toLowerCase()] : []), ...(r.way ? [r.way] : [])])], capabilities: [], queries: [], version: null, endpoints: [{ transport: repo ? 'repository' : 'page', url: r.url }], pay: null, source: OPENLISTS.lake, source_ref: `${LISTS[r.list].repo}`, attested_by: `${r.list}-listing`, quality: 0, updated_at: null };
}
// all: id → row, as the build holds them. A known repository gets the sentence, everything else an entry. A page is known when an entry has just this address
const FIRST = ['join', 'mcp-registry', 'npm-mcp'];
export function mergeLists(all, records) {
  const byRepo = new Map(), byUrl = new Set(), flat = (u) => String(u || '').replace(/^https?:\/\/(?:www\.)?/i, '').replace(/[/#?]+$/, '').toLowerCase(), place = (r) => (FIRST.indexOf(r.source) + 1 || 9);
  for (const r of all.values()) { byUrl.add(flat(r.url)); for (const u of [r.url, ...(r.endpoints || []).map((e) => e.url)]) { const k = repoOf(u); if (!k) continue; const was = byRepo.get(k); if (!was || place(r) < place(was)) byRepo.set(k, r); } }
  let said = 0, fresh = 0, held = 0;
  for (const r of records) {
    const k = repoOf(r.url), e = k ? byRepo.get(k) : null;
    if (e) { const list = (e.said ||= []); if (list.length < OPENLISTS.said && !list.some((x) => x.text === r.text) && r.text.toLowerCase() !== String(e.description || '').toLowerCase()) { list.push({ by: r.list, text: r.text }); said++; } else { if (!list.length) delete e.said; held++; } continue; }
    if (!k && byUrl.has(flat(r.url))) { held++; continue; }
    const n = entryOf(r); if (all.has(n.id)) { held++; continue; } all.set(n.id, n); byUrl.add(flat(n.url)); if (k) byRepo.set(k, n); fresh++;
  }
  return { said, fresh, held };
}
