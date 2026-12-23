// Read a web page again and pay only for what changed. One file, no dependency, MIT. Mare Liberum, https://mareliberum.dev/engine
//
//   import { read, again } from './delta.mjs';
//   let p = await read('https://example.com/changelog');     // { page, tag, url }: the page as Markdown and its mark
//   p = await again(p);                                       // the same shape, the new page, p.changed says whether it moved
//
// again() sends the mark; the answer is a list of steps over the page you hold (delta/1). The page is rebuilt here and its SHA-256 compared:
// where they differ, or the node does not hold your version any more, the whole page is taken. Works in Node 18+, Deno, Bun and a browser.
const NODE = 'https://mareliberum.dev', TYPE = 'application/vnd.mare.delta+json';
export const sha256 = async (s) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map((b) => b.toString(16).padStart(2, '0')).join('');
// the part of the reader's plain answer that the mark is made of: from "Title:" to the dashes above "Cite the URL Source"
export const pageOf = (answer) => { const i = answer.lastIndexOf('\n\n---\nCite the URL Source above'); return i < 0 ? answer : answer.slice(0, i); };
// [from, count]: lines you hold; "text": a new line; [line, a, z, "middle"]: a line you hold with another middle (a and z in Unicode code points)
export function apply(page, ops) {
  const L = page.split('\n'), out = [];
  for (const o of ops) {
    if (typeof o === 'string') { out.push(o); continue; } const [i, a, z, mid] = o; if (!(i >= 0 && (o.length === 2 ? i + a <= L.length : i < L.length))) throw new Error('a step outside the page');
    if (o.length === 2) out.push(...L.slice(i, i + a)); else { const c = [...L[i]]; if (a + z > c.length) throw new Error('a step outside the line'); out.push(c.slice(0, a).join('') + mid + c.slice(c.length - z).join('')); }
  }
  return out.join('\n');
}
async function ask(url, tag, { node = NODE, fetch: f = fetch } = {}) {
  const r = await f(`${node}/r/${url}${tag ? `${url.includes('?') ? '&' : '?'}since=${tag}` : ''}`, { headers: { accept: TYPE } }), t = await r.text(); if (!r.ok) throw new Error(`the reader answered ${r.status}: ${t.slice(0, 200)}`);
  if (/json/.test(r.headers.get('content-type') || '')) return JSON.parse(t); return { whole: true, text: pageOf(t), target: /e1-[0-9a-f]{20}/.exec(r.headers.get('etag') || '')?.[0] || null };
}
export async function read(url, o) { const d = await ask(url, null, o); return { page: d.text, tag: d.target, url, changed: true }; }
export async function again(p, o) {
  const d = await ask(p.url, p.tag, o); if (d.unchanged) return { ...p, changed: false }; if (d.whole) return { page: d.text, tag: d.target, url: p.url, changed: d.text !== p.page };
  let page = null; try { page = apply(p.page, d.ops); if (await sha256(page) !== d.sha256) page = null; } catch { /* the whole page then */ } return page === null ? read(p.url, o) : { page, tag: d.target, url: p.url, changed: true };
}
