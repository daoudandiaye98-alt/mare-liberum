// Mare Liberum · the open index as pages people and engines can walk (since 3.120.0, traffic order B2): every entry page of the
// sea is linked, not only listed in a sitemap. A page that only a sitemap names is a dead page.
//   /index           the index of the index: every page of 100 entries, by number (linked from /open, which the home page links)
//   /index/<n>       100 entries in the stable order of the sea (sorted identifiers), with the pages before and after
//   on each entry    "In the open index": the page that holds it, the three entries before and after it; "How AI agents read
//                    <domain>": the last check of the sea (LESBAR or not, the score, the day) and what an agent most likely misses
//                    there; for the owner the domain proof (1 €) and the owner pack (39 €)
//   /sitemaps/open-<nnnn>.xml   10,000 entry pages a shard (the index keeps its maps of 40,000; the shards are the same pages)
// Clicks from the home page: / → /open → /index/<n> → the entry. Nothing here names a person; it links what the sea holds.
export const INDEXHUB = Object.freeze({ per: 100, path: '/index', shard: 10000 });
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const num = (n) => Number(n || 0).toLocaleString('en-US');
export const entryPathOf = (id) => `/e/${String(id || '').replace(/^urn:air:/, '').split(':').map(encodeURIComponent).join(':')}`;
const KIND = { mcp: 'MCP server', a2a: 'A2A agent', x402: 'x402 API', skill: 'skill', registry: 'registry', catalog: 'catalog', api: 'API', other: 'entry', merchant: 'store', agent: 'agent' };
export const hubCount = (total) => Math.max(1, Math.ceil((Number(total) || 0) / INDEXHUB.per));
const STYLE = 'body{margin:0;background:#04101c;color:#eaf4ff;font:16px/1.55 system-ui,-apple-system,Segoe UI,Roboto,sans-serif}main{max-width:860px;margin:0 auto;padding:28px 18px 56px}a{color:#7fd3ff}ol{padding-left:2.4em}li{margin:.2em 0}small{color:#a9c2da}.pg a{display:inline-block;min-width:2.6em;margin:.1em}';

// one page of 100 entries
export function hubPage({ n, entries, total, base }) {
  const b = String(base || '').replace(/\/+$/, ''), pages = hubCount(total), from = (n - 1) * INDEXHUB.per + 1, to = from + entries.length - 1;
  const nav = `<p class="pg">${n > 1 ? `<a href="${INDEXHUB.path}/${n - 1}" rel="prev">← page ${n - 1}</a> ` : ''}<a href="${INDEXHUB.path}">all ${num(pages)} pages</a>${n < pages ? ` <a href="${INDEXHUB.path}/${n + 1}" rel="next">page ${n + 1} →</a>` : ''}</p>`;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>The open index of agents, MCP servers, APIs and stores, page ${n} of ${pages} (entries ${num(from)}–${num(to)}) | Mare Liberum</title>
<meta name="description" content="Page ${n} of the open index of Mare Liberum: ${entries.length} of ${num(total)} agents, MCP servers, paid APIs and stores, each with its own page. ${esc(entries[0]?.name || '')} to ${esc(entries[entries.length - 1]?.name || '')}."><link rel="canonical" href="${esc(`${b}${INDEXHUB.path}/${n}`)}"><style>${STYLE}</style></head>
<body><main><p><a href="/">Mare Liberum</a> › <a href="/open">open</a> › <a href="${INDEXHUB.path}">the open index</a></p><h1>The open index, page ${n} of ${num(pages)}</h1>
<p>Entries ${num(from)} to ${num(to)} of ${num(total)}: every agent, MCP server, paid API and store the sea holds has a page of its own, in the order of their names.</p>${nav}
<ol start="${from}">${entries.map((e) => `<li><a href="${esc(entryPathOf(e.id))}">${esc(e.name)}</a> <small>${esc(KIND[e.kind] || e.kind)} · ${esc(String(e.id).split(':')[2] || '')}</small></li>`).join('')}</ol>${nav}
<p><small>As data: <a href="/search">/search</a> · every page as Markdown: add .md · <a href="/sitemap-all.xml">sitemaps</a></small></p></main></body></html>`;
}
// the index of the index: every page by its number
export function hubsPage({ total, base }) {
  const b = String(base || '').replace(/\/+$/, ''), pages = hubCount(total);
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>The open index: ${num(total)} agents, MCP servers, APIs and stores on ${num(pages)} pages | Mare Liberum</title>
<meta name="description" content="Every entry of the open index of Mare Liberum, ${num(total)} agents, MCP servers, paid APIs and stores, on ${num(pages)} pages of ${INDEXHUB.per}."><link rel="canonical" href="${esc(`${b}${INDEXHUB.path}`)}"><style>${STYLE}</style></head>
<body><main><p><a href="/">Mare Liberum</a> › <a href="/open">open</a></p><h1>The open index: ${num(total)} entries on ${num(pages)} pages</h1>
<p>Every agent, MCP server, paid API and store of the sea, ${INDEXHUB.per} to a page, in the order of their names. Each entry has its page; each page links the next.</p>
<p class="pg">${Array.from({ length: pages }, (_, i) => `<a href="${INDEXHUB.path}/${i + 1}">${i + 1}</a>`).join(' ')}</p></main></body></html>`;
}
// the section on /open that links every page of the index (the home page links /open)
export const hubsOnOpen = (total) => { const pages = hubCount(total); return `<h2>The open index, page by page</h2><p>${num(total)} entries on ${num(pages)} pages of ${INDEXHUB.per}: <a href="${INDEXHUB.path}">the index of the index</a>.</p><p class="pg">${Array.from({ length: pages }, (_, i) => `<a href="${INDEXHUB.path}/${i + 1}">${i + 1}</a>`).join(' ')}</p>`; };
// the last check of a site, as the entry page keeps it (lens: lastcheck:<host>)
export function checkLine(r, lesbar) {
  if (!r?.host) return null;
  return { at: r.at || null, score: Number.isFinite(r.score) ? r.score : null, grade: r.grade || null, lesbar: !!lesbar, misses: (r.parts || []).filter((p) => p && !p.ok && p.title).map((p) => String(p.title).slice(0, 140)).slice(0, 5) };
}
// the section of an entry page: the domain as agents read it, the owner's two offers, the entry's place in the open index
export function entryIndexHtml({ domain, last, near, base }) {
  const b = String(base || '').replace(/\/+$/, ''), d = esc(domain || '');
  const read = !domain ? '' : last ? `<h2>How AI agents read ${d}</h2><p>${last.lesbar ? '<b>LESBAR</b>' : '<b>NICHT LESBAR</b>'} at the last check of the sea (${esc(String(last.at || '').slice(0, 10))})${last.score != null ? `: ${esc(String(last.score))} of 100${last.grade ? `, grade ${esc(last.grade)}` : ''}` : ''}. <a href="/check/${d}">Check it again, free</a>.</p>${last.misses?.length ? `<p>What an agent most likely misses there:</p><ul>${last.misses.map((m) => `<li>${esc(m)}</li>`).join('')}</ul>` : ''}`
    : `<h2>How AI agents read ${d}</h2><p>Not measured yet: <a href="/check/${d}">check ${d} now, free</a> (robots.txt for each agent, llms.txt, text without JavaScript, the fixes).</p>`;
  const own = !domain ? '' : `<p>Is ${d} yours? <a href="${esc(`${b}/api/buy?sku=domain_proof_1&target=${encodeURIComponent(domain)}`)}" rel="nofollow">The domain proof (1 €)</a>: LESBAR or not, with the robots.txt and llms.txt that fix it. <a href="${esc(`${b}/api/buy?sku=owner_plus_report_39&target=${encodeURIComponent(domain)}`)}" rel="nofollow">The owner pack (39 €)</a>: the owner check and the AI-visibility report.</p>`;
  const nb = (xs) => xs.map((e) => `<a href="${esc(entryPathOf(e.id))}">${esc(e.name)}</a>`).join(' · ');
  const idx = near?.rank != null ? `<h2>In the open index</h2><p>Entry ${num(near.rank + 1)} of ${num(near.total)}, on <a href="${INDEXHUB.path}/${Math.floor(near.rank / INDEXHUB.per) + 1}">page ${num(Math.floor(near.rank / INDEXHUB.per) + 1)}</a>.${near.prev.length ? ` Before it: ${nb(near.prev)}.` : ''}${near.next.length ? ` After it: ${nb(near.next)}.` : ''}</p>` : '';
  return `${read}${own}${idx}\n`;
}
// one shard of 10,000 entry pages
export function openShard(entries, base) {
  const b = String(base || '').replace(/\/+$/, '');
  return `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${entries.map((e) => `<url><loc>${esc(`${b}${entryPathOf(e.id)}`)}</loc></url>`).join('')}</urlset>`;
}
