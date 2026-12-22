// Mare Liberum · one text, many addresses (since 3.250, OMEGA-08). A press agency writes a report and forty sites print it; a list with forty rows says one thing
// forty times, and "two places say the same" is one place said twice. A leaf without imports:
//   sameText(a, b)     do two pieces of text come from one hand? Shared runs of three words, not shared words: two reports on one event share the words
//   familiesOf(rows)   the rows of a search with their copies folded into one row: the primary place stands for the family and names the others
//   isPrimary(host, words)  does this place set or keep what it speaks of (an authority, a standards body, the house the question names)?
// It only ever folds what is nearly the same word for word. Two places that say the same in words of their own stay two.
export const FAMILY = Object.freeze({ same: 0.55, inside: 0.8, words: 9, title: 6 });
const fold = (s) => String(s ?? '').normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().match(/[\p{L}\p{N}]+/gu) || [];
const runs = (w) => { const s = new Set(); for (let i = 0; i + 2 < w.length; i++) s.add(`${w[i]} ${w[i + 1]} ${w[i + 2]}`); return s; };
export function sameText(a, b) {
  const x = fold(a), y = fold(b); if (Math.min(x.length, y.length) < FAMILY.words) return false; const p = runs(x), q = runs(y); let n = 0; for (const r of p) if (q.has(r)) n++;
  // a figure that differs makes two reports of it: "rose to 2.4 %" and "rose to 2.6 %" are no copies of each other
  const nums = (w) => [...new Set(w.filter((t) => /^\d/.test(t)))], [u, v] = [nums(x), nums(y)].sort((l, m) => l.length - m.length); if (u.length && u.filter((t) => v.includes(t)).length * 2 <= u.length) return false;
  return n / (p.size + q.size - n) >= FAMILY.same || (Math.min(p.size, q.size) >= FAMILY.words && n / Math.min(p.size, q.size) >= FAMILY.inside);
}
const siteOf = (h) => { const p = String(h).toLowerCase().replace(/^www\./, '').split('.'); return p.length > 2 && /^(?:co|com|org|net|gov|ac|edu|or|go|ne)$/.test(p[p.length - 2]) && p[p.length - 1].length === 2 ? p.slice(-3).join('.') : p.slice(-2).join('.'); };
const KEEPER = /(?:^|\.)(?:gov|mil|int|edu)$|\.(?:gov|gob|gouv|govt|go|ac)\.[a-z]{2}$|(?:^|\.)(?:europa\.eu|bund\.de|gesetze-im-internet\.de|admin\.ch|gv\.at|gouv\.fr|rfc-editor\.org|ietf\.org|w3\.org|whatwg\.org|iso\.org|unicode\.org|ecma-international\.org|worldbank\.org|imf\.org|oecd\.org|un\.org|destatis\.de|bundesbank\.de|federalreserve\.gov|registry\.npmjs\.org|npmjs\.com|pypi\.org|crates\.io|rubygems\.org|doi\.org|arxiv\.org|nature\.com|science\.org)$/i;
export const isPrimary = (host, words = []) => { const h = String(host).toLowerCase().replace(/^www\./, ''), brand = siteOf(h).split('.')[0]; return KEEPER.test(h) || words.some((w) => w.length > 2 && w === brand); };
const hostOf = (u) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } };
const NOTITLE = /\s[|·–—-]\s[^|·–—-]{2,40}$/;
// rows: [{ url, title, content, score, date }] best first. A row of the same site is no copy: a manual repeats itself on its own pages
export function familiesOf(rows, { words = [], max = 100 } = {}) {
  const out = []; for (const r of rows.slice(0, max)) {
    if (r.img || r.exact) { out.push({ head: r, all: [r] }); continue; } const host = hostOf(r.url), t = fold(String(r.title).replace(NOTITLE, ''));
    const f = out.find((g) => !g.head.img && !g.head.exact && g.all.every((m) => siteOf(hostOf(m.url)) !== siteOf(host)) && g.all.some((m) => sameText(m.content, r.content) || (t.length >= FAMILY.title && fold(String(m.title).replace(NOTITLE, '')).join(' ') === t.join(' ') && !(m.content && r.content && m.content.length > 80 && r.content.length > 80 && !sharesHalf(m.content, r.content)))));
    if (f) f.all.push(r); else out.push({ head: r, all: [r] });
  }
  const best = (g) => { const p = g.all.find((r) => isPrimary(hostOf(r.url), words)); if (p) return p; const dated = g.all.filter((r) => r.date).sort((a, b) => String(a.date).localeCompare(String(b.date))); return dated.length > 1 && dated[0].date !== dated[1].date ? dated[0] : g.head; };
  return [...out.map((g) => { if (g.all.length < 2) return g.head; const p = best(g); return { ...p, score: Math.max(...g.all.map((r) => r.score || 0)), copies: g.all.filter((r) => r !== p).map((r) => r.url), engines: [...new Set(g.all.flatMap((r) => r.engines || []))] }; }), ...rows.slice(max)];
}
function sharesHalf(a, b) { const x = new Set(fold(a)), y = new Set(fold(b)); let n = 0; for (const w of x) if (y.has(w)) n++; return n * 2 >= Math.min(x.size, y.size); }
