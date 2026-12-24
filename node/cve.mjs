// Mare Liberum · a record of the CVE programme as one sentence (since 3.260). On 24 December 2026 an agent asked in which version CVE-2025-29927 is mended first and got the record as it
// stands: four thousand signs of JSON, in which the answer is spread over four ranges. Here the record is read: what it is, how bad, which versions are affected and from which on it is mended.
// The versions stand there in three ways, and each is read as it is written:
//   { version: "8.1.*", lessThan: "8.1.29" }                      mended in 8.1.29
//   { version: ">= 15.0.0, < 15.2.3" }                            mended in 15.2.3
//   { lessThan: "…*", changes: [{ at: "2.15.0", status: "unaffected" }] }  mended in 2.15.0
//   { version: "8.5p1", lessThanOrEqual: "9.7p1" }                the last bad one is 9.7p1; the mended one is NOT named, and that is said instead of guessed
const s1 = (v, n = 120) => { const t = String(v ?? '').replace(/\s+/g, ' ').trim(); return t.length > n ? `${t.slice(0, n - 1).replace(/\s+\S*$/, '')}…` : t; }, NA = /^(?:n\/?a|unspecified|unknown|-|\*|0)?$/i, isV = (v) => /\d/.test(v) && v.length <= 40, bare = (v) => s1(v, 60).replace(/^v(?=\d)/i, '');
const order = (a, b) => { const p = (v) => v.split(/[.\-+_:~]|(?<=\d)(?=[a-z])|(?<=[a-z])(?=\d)/i).map((x) => (/^\d+$/.test(x) ? Number(x) : x)), A = p(a), B = p(b); for (let i = 0; i < Math.max(A.length, B.length); i++) { const x = A[i] ?? 0, y = B[i] ?? 0; if (x === y) continue; if (typeof x === 'number' && typeof y === 'number') return x - y; return typeof x === 'number' ? 1 : typeof y === 'number' ? -1 : x < y ? -1 : 1; } return 0; };
// one product: { name, fixed: [versions], last: [last bad ones], bad: [the ranges in words] }
function productOf(a, i = 0) {
  const name = [NA.test(s1(a.vendor)) ? '' : s1(a.vendor, 40), NA.test(s1(a.product)) ? s1(a.packageName, 60) : s1(a.product, 60)].filter(Boolean), out = { name: (name.length > 1 && name[1].toLowerCase().startsWith(name[0].toLowerCase()) ? name[1] : name.join(' ')) || null, fixed: [], last: [], bad: [], words: [], at: null };
  for (const [j, v] of (a.versions || []).slice(0, 60).entries()) {
    if (v.status !== 'affected' || v.versionType === 'git' || /^[0-9a-f]{12,40}$/.test(v.version || '')) continue; const from = bare(v.version), to = bare(v.lessThan), upto = bare(v.lessThanOrEqual), start = NA.test(from) || from === to ? '' : from.replace(/\.\*$/, '');
    const mended = (v.changes || []).filter((c) => c.status === 'unaffected' && isV(bare(c.at))).map((c) => bare(c.at));
    if (mended.length) { out.fixed.push(...mended); out.bad.push(`${start ? `${start} up to ` : 'below '}${mended[mended.length - 1]}`); continue; }
    if (to && isV(to) && !/\*$/.test(to)) { out.fixed.push(to); out.at ||= { pick: `.containers.cna.affected[${i}].versions[${j}].lessThan`, value: v.lessThan }; out.bad.push(start && isV(start) ? `${start} up to, not including, ${to}` : `below ${to}`); continue; }
    if (upto && isV(upto) && !/\*$/.test(upto)) { out.last.push(upto); out.bad.push(start && isV(start) && start !== upto ? `${start} to ${upto}` : start === upto ? upto : `up to ${upto}`); continue; }
    const r = /<\s*(?!=)v?([\w.\-+]+)\s*$/.exec(s1(v.version)), q = /<=\s*v?([\w.\-+]+)\s*$/.exec(s1(v.version)), one = /^=?\s*v?([\w.\-+]+)$/.exec(s1(v.version));
    if (r && isV(r[1])) { out.fixed.push(r[1]); out.at ||= { pick: `.containers.cna.affected[${i}].versions[${j}].version`, value: v.version }; out.bad.push(s1(v.version, 60)); } else if (q && isV(q[1])) { out.last.push(q[1]); out.bad.push(s1(v.version, 60)); } else if (one && isV(one[1])) { out.last.push(one[1]); out.bad.push(one[1]); } else if (/\d/.test(v.version || '')) out.words.push(s1(v.version, 200));
  }
  const uniq = (l) => [...new Set(l)].sort(order); out.fixed = uniq(out.fixed); out.last = uniq(out.last); out.bad = [...new Set(out.bad)]; return out;
}
export function readCve(d) {
  const c = d?.containers?.cna, id = d?.cveMetadata?.cveId; if (!c || !id) return null; const adp = d.containers.adp || [];
  if (d.cveMetadata.state === 'REJECTED') return { id, state: 'rejected', title: s1(c.rejectedReasons?.[0]?.value, 200) || null, products: [], severity: null, published: String(d.cveMetadata.datePublished || '').slice(0, 10) || null };
  const about = s1((c.descriptions || []).find((x) => /^en/i.test(x.lang || 'en'))?.value, 400), score = [...(c.metrics || []), ...adp.flatMap((a) => a.metrics || [])].map((m) => m.cvssV4_0 || m.cvssV3_1 || m.cvssV3_0).find((m) => m?.baseScore !== undefined), word = (c.metrics || []).map((m) => m.other?.content?.value || m.other?.content?.other).find((x) => typeof x === 'string');
  // the programme's own list first; where it names nothing (n/a), what CISA or another added
  const list = (l) => (l || []).map((a, i) => productOf(a, i)).filter((p) => p.name && (p.fixed.length || p.last.length || p.words.length)); let products = list(c.affected); if (!products.length) products = (adp.map((a) => list(a.affected)).find((l) => l.length) || []).map((p) => ({ ...p, at: null }));
  // makers of whole systems (Red Hat, SUSE) list their own packages by the dozen: the maker of the thing itself stands first
  const own = products.filter((p) => !/^(?:red hat|suse|debian|ubuntu|canonical|oracle|netapp|siemens)\b/i.test(p.name)), l = [...own, ...products.filter((p) => !own.includes(p))];
  const kev = adp.flatMap((a) => a.metrics || []).some((m) => m.other?.type === 'kev');
  return { id, state: 'published', title: s1(c.title, 160).replace(/\.$/, '') || null, about, severity: score ? { score: score.baseScore, word: String(score.baseSeverity || '').toLowerCase() || null, by: `CVSS ${score.version || ''}`.trim() } : word ? { score: null, word: s1(word, 20).toLowerCase(), by: 'the maker' } : null, exploited: kev, products: l, published: String(d.cveMetadata.datePublished || '').slice(0, 10) || null };
}
const listed = (l, n = 6) => (l.length > n ? `${l.slice(0, n).join(', ')} and ${l.length - n} more` : l.join(', '));
// the sentence: at most 590 signs, the mended versions before everything else that can be left out
export function sayCve(r, want = 'about') {
  if (r.state === 'rejected') return `${r.id} was rejected${r.title ? `: ${r.title}` : ''}`.slice(0, 590);
  // products that share one line ("react-server-dom-webpack", "-turbopack", "-parcel") share it here too
  const by = new Map(); for (const x of r.products) { const t = `${x.fixed.length ? `fixed in ${listed(x.fixed)}` : x.last.length ? `affected ${listed(x.bad, 4)}; the record does not name the fixed version` : x.words[0]}${x.fixed.length && want !== 'fixed' && x.bad.length ? ` (affected: ${listed(x.bad, 4)})` : ''}`; by.set(t, [...(by.get(t) || []), x.name]); }
  const all = [...by], p = all.slice(0, 3).map(([t, n]) => `${listed([...new Set(n)], 3)}: ${t}`), more = all.length > 3 ? ` (and ${all.length - 3} more products)` : '', told = /([A-Z][\w.-]*(?: [\w.-]+){0,3}?) (?:before|prior to) v?(\d[\w.-]*\w)/.exec(r.about || '');
  const fix = p.length ? `${p.join('; ')}${more}` : told ? `the record's text says ${told[0]}` : 'the record names no versions', bad = r.severity ? `${r.severity.word || ''}${r.severity.score !== null ? ` ${r.severity.score}` : ''} (${r.severity.by})`.trim() : null, name = r.title || s1(r.about?.split(/(?<=[.])\s/)[0], 180).replace(/\.$/, '');
  const cap = (x) => (x ? x[0].toUpperCase() + x.slice(1) : x), parts = want === 'fixed' ? [fix, name, bad && `severity ${bad}`] : want === 'severity' ? [bad || 'the record carries no score', name, fix] : [name, bad && `severity ${bad}`, r.exploited && 'known to be exploited (CISA)', fix, r.published && `published ${r.published}`];
  let s = ''; for (const x of parts.filter(Boolean)) { const t = s ? `${s}. ${want === 'fixed' || x !== fix ? cap(x) : x}` : x; if (t.length > 590) { if (!s) s = `${x.slice(0, 580)}…`; break; } s = t; } return s;
}

// what the database of advisories says about packages, for the records that name the last bad version alone: OSV keeps the same hole under its number at GitHub, with the packages and
// the version each is mended in. Two readings, one after the other
export const OSV = 'https://api.osv.dev/v1/vulns/';
export const ghsaOf = (d) => (d?.aliases || []).find((x) => /^GHSA-[\w-]{14}$/.test(x)) || null;
export function packagesOf(d) {
  const by = new Map(); for (const a of d?.affected || []) { const n = a.package?.name; if (!n) continue; const o = by.get(n) || { eco: a.package.ecosystem, fixed: [] }; for (const r of a.ranges || []) if (r.type !== 'GIT') for (const e of r.events || []) if (e.fixed) o.fixed.push(e.fixed); by.set(n, o); }
  const l = [...by].filter(([, o]) => o.fixed.length).map(([n, o]) => `${n} (${o.eco}) ${listed([...new Set(o.fixed)].sort(order))}`); return l.length ? `fixed by package, ${d.id}: ${l.slice(0, 3).join('; ')}${l.length > 3 ? ` and ${l.length - 3} more` : ''}` : null;
}
