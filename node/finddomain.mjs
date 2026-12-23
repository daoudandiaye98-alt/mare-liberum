// Mare Liberum · a question that is a domain (since 3.227): who searched the sea for crosbynews.com got stores named "….com" and
// not the entry of crosbynews.com, because the search cut the question at the dot and "com" met the names of thousands of stores.
// A question that is a whole domain now gets the entries of that domain first (its own, then those that name it or run on it),
// then the usual search; and the ending of a domain no longer counts as a word of its own. Without an entry the answer says so and
// names the page the sea holds about the site. No payment and no label moves an entry here: only its identifier and its endpoints.
// This leaf imports nothing; node/core.mjs asks it at GET and POST /search and for the search tool of the open doors.
const ENDING = /([\p{L}\p{N}-]{4,})\.(?:com|org|net|io|ai|dev|app)(?![\p{L}\p{N}-]|\.[\p{L}\p{N}])/giu;
// the most words are read once; the entries of one domain that are put in front; the points of the two kinds of match
export const POOL = 100, OWN = 25, POINTS = Object.freeze({ own: 100, names: 95, rest: 94 });

// the words a search reads: the scheme and www. go, and the ending of a domain goes when a name of four letters or more stays
// (x.com, hp.com and asp.net keep theirs: the name alone would say too little); a whole domain loses the ending of a country too
export function wordsFor(text) {
  const d = askedDomain(text), s = String(text ?? '').replace(/\bhttps?:\/\//gi, ' ').replace(/(^|[^\p{L}\p{N}.-])www\./giu, '$1').replace(ENDING, '$1');
  return d ? s.trim().replace(/([\p{L}\p{N}-]{4,})\.[a-z]{2}\/?$/iu, '$1') : s;
}
// the domain, when the question is nothing but one (a scheme, www. and a closing slash may stand around it); null otherwise, also
// for the name of a file or of a library (node.js): no domain ends like that
const FILE = /\.(?:js|jsx|ts|tsx|json|html?|css|xml|ya?ml|csv|txt|pdf)$/i;
export function askedDomain(text) {
  const m = /^(?:https?:\/\/)?((?:[\p{L}\p{N}](?:[\p{L}\p{N}-]{0,61}[\p{L}\p{N}])?\.)+[\p{L}][\p{L}\p{N}-]{1,62})\.?\/?$/iu.exec(String(text ?? '').trim());
  if (!m || FILE.test(m[1])) return null;
  try { const h = new URL(`https://${m[1]}/`).hostname.toLowerCase().replace(/^www\./, ''); return h.includes('.') && h.length <= 253 && !/^[\d.]+$/.test(h) ? h : null; } catch { return null; }
}
const hostOf = (u) => { try { return new URL(String(u)).hostname.toLowerCase(); } catch { return ''; } };
const under = (h, d) => h === d || h.endsWith(`.${d}`);
// how an entry belongs to a domain: 'own' (the domain, or www. of it, is its maker), 'names' (a part of it is the maker, its
// identifier names the domain, also turned round as in com.example, or it runs on it), null for neither. A repository is no home.
export function belongs(e, d) {
  const [, , maker = '', ...tail] = String(e?.identifier ?? '').toLowerCase().split(':'), turned = d.split('.').reverse().join('.');
  if (maker === d || maker === `www.${d}`) return 'own';
  if (under(maker, d) || tail.some((t) => under(t, d) || t === turned || t.startsWith(`${turned}.`) || t.startsWith(`${turned}/`))) return 'names';
  return (e?.metadata?.endpoints || []).some((x) => x?.transport !== 'repository' && under(hostOf(x?.url), d)) ? 'names' : null;
}
// one page of the answer. list(after, limit) reads the entries in the order of their identifiers, words(limit, offset) is the usual
// search, keep(entry) is the filter the caller asked with. The token of the next page is a plain number, as everywhere else.
export async function searchDomain({ domain, list, words, keep = () => true, pageSize = 10, offset = 0 }) {
  const [pool, ...lists] = await Promise.all([words(POOL, 0), ...[domain, `www.${domain}`].map((h) => list(`urn:air:${h}:`, OWN))]);
  const held = new Set(pool.map((e) => e.identifier)), tier = { own: [], names: [], rest: [] };
  for (const e of pool) tier[belongs(e, domain) || 'rest'].push(e);
  for (const e of lists.flat()) if (belongs(e, domain) === 'own' && !held.has(e.identifier) && keep(e)) { held.add(e.identifier); tier.own.push(e); }
  const front = [...tier.own.map((e) => ({ ...e, score: POINTS.own })), ...tier.names.map((e) => ({ ...e, score: POINTS.names }))];
  const all = [...front, ...tier.rest.map((e) => ({ ...e, score: Math.min(Number(e.score) || 1, POINTS.rest) }))], added = all.length - pool.length;
  const ahead = front.map((e) => e.identifier);
  if (offset < all.length) {
    const results = all.slice(offset, offset + pageSize), end = offset + results.length;
    return { results, front: ahead, next: end < all.length || pool.length >= POOL ? end : null };
  }
  // past the pool the usual search goes on where the pool ended
  const page = await words(pageSize, offset - added);
  return { results: page.filter((e) => !held.has(e.identifier)), front: ahead, next: page.length >= pageSize ? offset + pageSize : null };
}
// what the answer says about the domain
// kinds: what the domain has although the asked kind has nothing, { mcp: 6 } (since 3.257)
export const domainLine = (domain, n, base, kinds = {}) => { const there = Object.entries(kinds), all = there.reduce((a, [, c]) => a + c, 0); return { asked: domain, entries: n, ...(n ? {} : all ? { other_kinds: kinds, say: `nothing of the asked kind from ${domain}, but ${all} ${all === 1 ? 'entry' : 'entries'} of another: ${there.map(([k, c]) => `${k} ${c}`).join(', ')}. Ask again without the kind to see them`, site: `${base}/site/${domain}.json` } : { say: `no entry of ${domain} among the agents, servers, paid services and stores of the index; the results below only share words with it`, site: `${base}/site/${domain}.json` }) }; };
