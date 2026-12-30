// Mare Liberum · from which version on does a browser do this (since 3.282): Mozilla's own table for one feature, as lines a small model and an agent can quote.
// The page of MDN draws this table in the browser, so whoever reads the page finds none ("no passage mentions Android WebView", 29 December 2026, for a question whose answer is one number).
// The page names its entry in the data (browserCompat), and Mozilla serves that entry by itself. The data is Mozilla's browser-compat-data, free for everybody (CC0).
//   compatOf(row, q, { get }) → { title, url, text } or null      row: a page of MDN, get(url, { ms, max }) → { status, text, url }
// A leaf.
const WHO = /(?<![\p{L}\p{N}])(?:browsers?|chrome|chromium|firefox|safari|edge|opera|web ?views?|samsung internet|ios|android|caniuse|can i use|baseline|deno|bun)(?![\p{L}\p{N}])/iu, SINCE = /(?<![\p{L}\p{N}])(?:support\w*|since|versions?|available|availability|works?|working|compatib\w*|caniuse|can i use|baseline|introduced|ship(?:s|ped)?|polyfills?|unterstütz\w*|ab|seit|browsers?)(?![\p{L}\p{N}])/iu;
export const asksSupport = (q) => WHO.test(q) && SINCE.test(q);
// what is left of such a question is the feature itself: "From which Android WebView version does the CSS gap property work" → "does the CSS gap property"
export const featureOf = (q) => { const t = String(q).replace(new RegExp(WHO.source, 'giu'), ' ').replace(new RegExp(SINCE.source, 'giu'), ' ').replace(/\s+/g, ' ').trim(); return /[\p{L}]{2,}/u.test(t) ? t : String(q); };
const list = (x) => (Array.isArray(x) ? x : x ? [x] : []), day = (d) => (/^\d{4}-\d\d-\d\d$/.test(d || '') ? ` (${d})` : '');
// one browser: "84 (2020-07-27)", "no", "behind a flag since 71", "partly since 12"
export function sinceOf(support) {
  const l = list(support); if (!l.length) return null; const whole = l.find((x) => x.version_added && !x.flags && !x.version_removed && !x.partial_implementation && !x.prefix && !x.alternative_name) || null;
  if (whole) return `${whole.version_added === true ? 'yes, version not known' : whole.version_added === 'preview' ? 'only in a preview' : String(whole.version_added).replace(/^≤/, 'at the latest ')}${day(whole.release_date)}`;
  const x = l[0]; if (!x.version_added) return x.version_added === false ? 'no' : 'not known'; const v = `${String(x.version_added)}${day(x.release_date)}`;
  return x.version_removed ? `from ${v} to ${x.version_removed}, since then no longer` : x.flags ? `behind a flag since ${v}` : x.prefix ? `with the prefix ${x.prefix} since ${v}` : x.alternative_name ? `as ${x.alternative_name} since ${v}` : `partly since ${v}`;
}
const FIRST = ['chrome', 'edge', 'firefox', 'safari', 'safari_ios', 'chrome_android', 'firefox_android', 'samsunginternet_android', 'webview_android', 'webview_ios', 'opera', 'opera_android', 'deno', 'nodejs', 'bun', 'oculus', 'ie'], PLAIN = { chrome: 'Chrome', edge: 'Edge', firefox: 'Firefox', safari: 'Safari', safari_ios: 'Safari on iOS', chrome_android: 'Chrome on Android', firefox_android: 'Firefox on Android', samsunginternet_android: 'Samsung Internet', webview_android: 'Android WebView', webview_ios: 'WebView on iOS', opera: 'Opera', opera_android: 'Opera on Android', deno: 'Deno', nodejs: 'Node.js', bun: 'Bun', oculus: 'Quest Browser', ie: 'Internet Explorer' };
// one feature as a paragraph: what it is, then every browser with its first version
const said = (key, c) => `${c.description ? `${String(c.description).replace(/<[^>]*>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')} (${key})` : key}: ${FIRST.map((b) => [b, sinceOf(c.support?.[b])]).filter(([, v]) => v).map(([b, v]) => `${PLAIN[b]} ${v}`).join(', ')}.${c.status?.deprecated ? ' It is deprecated.' : ''}${c.status?.experimental ? ' It is experimental.' : ''}`;
export function textOf(query, data, q = '', { most = 9 } = {}) {
  const rows = [], walk = (o, key, deep) => { if (!o || typeof o !== 'object' || deep > 3) return; if (o.__compat) rows.push([key, o.__compat]); for (const [k, v] of Object.entries(o)) if (k !== '__compat' && v && typeof v === 'object') walk(v, `${key}.${k}`, deep + 1); }; walk(data, query, 0); if (!rows.length) return '';
  const words = new Set((q.toLowerCase().match(/[\p{L}\p{N}]{3,}/gu) || []).map((w) => w.slice(0, 5))), near = ([key, c]) => new Set(`${key.slice(query.length)} ${c.description || ''}`.toLowerCase().match(/[\p{L}\p{N}]{3,}/gu)?.map((w) => w.slice(0, 5)).filter((w) => words.has(w)) || []).size;
  const [head, ...rest] = rows, l = rest.map((r) => [near(r), r]).sort((a, b) => b[0] - a[0]).slice(0, most - 1).map(([, r]) => r); return [head, ...l].map(([k, c]) => said(k, c)).join('\n\n');
}
export async function compatOf(row, q, { get, ms = 1500 } = {}) {
  const page = String(row?.url || '').replace(/[#?].*$/, '').replace(/\/$/, ''); if (!/^https:\/\/developer\.mozilla\.org\/en-US\/docs\/(?:Web|WebAssembly|Mozilla)\//.test(page)) return null; const json = async (u, max) => { try { const r = await get(u, { ms, max }); return r?.status === 200 ? JSON.parse(r.text) : null; } catch { return null; } };
  const doc = (await json(`${page}/index.json`, 1_500_000))?.doc, keys = list(doc?.browserCompat).filter((k) => /^[\w.-]{3,160}$/.test(k)).slice(0, 2); if (!keys.length) return null;
  const parts = (await Promise.all(keys.map(async (k) => { const j = await json(`https://bcd.developer.mozilla.org/bcd/api/v0/current/${k}.json`, 1_500_000); return j?.data ? textOf(k, j.data, q) : ''; }))).filter(Boolean); if (!parts.length) return null;
  const title = doc.short_title || doc.title || row.title; return { title: `${title}: first version in each browser`, url: `${page}#browser_compatibility`, text: `${doc.title || title}. From which version on each browser supports it (Mozilla's browser-compat-data):\n\n${parts.join('\n\n')}` };
}
