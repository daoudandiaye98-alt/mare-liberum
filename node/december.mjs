// Mare Liberum · the December watch (since 3.108, "Die Dezember-Wache"): buy now or wait for Christmas? The weekend balance
// (node/bfcm.mjs) measured the same product pages on Black Friday and on Cyber Monday; the record book (node/book.mjs) goes on
// checking the pages it watches every day on the store's own page. This page compares, for each page with a Cyber Monday price,
// the newest price measured since then with that Cyber Monday price: no forecast, no advice, no estimate, no Amazon page.
//   ground   a page counts when it has a measured price on Cyber Monday and at least one after it, up to today and at most to the
//            end of the price-match windows (15 Jan 2027), in the same currency; a page not measured since stands apart and the
//            number of such pages stands in the first sentences, never in the verdict
//   verdict  the title, the heading and the first sentence say how many pages got cheaper since Cyber Monday, how many dearer,
//            how many unchanged, the median change and the day of the newest check, with its year; the second sentence says for
//            how many the newest price is as low as any measured since Black Friday
//   rows     one line per page: the product, the store, the Cyber Monday price, the newest price and its day, the change and the
//            lowest price since Black Friday with its day, the largest fall first; each links its open record and its free check
//   index    noindex until 10 pages count; never an Amazon page; CC BY 4.0; /seen/december is the address that stays the same
//            every year (node/decembercall.mjs DECEMBER_FIXED, a 301 to this year's watch)
//   end      after 15 Jan 2027 the page stays as the record of what was measured and says it is final
// Everything here is pure: node/lens.mjs gathers the rows (bfcmRows, the same rows as the weekend balance), node/core.mjs serves
// the page and its JSON.
import { SEEN, pageKit } from './seen.mjs';
import { BFCM, bfcmPage } from './bfcm.mjs';
import { DECEMBER_DAYS, DECEMBER_FIXED } from './decembercall.mjs';

export const DECEMBER = Object.freeze({ path: DECEMBER_FIXED.to, bf: BFCM.bf, cm: BFCM.cm, from: DECEMBER_DAYS.from, christmas: DECEMBER_DAYS.christmas, until: DECEMBER_DAYS.until, min: 10 });

const { esc, ld, money, head, NAV } = pageKit;
const list = (x) => (Array.isArray(x) ? x : []);
const cents = (p) => Math.round(Number(p) * 100);
const r1 = (x) => Math.round(x * 10) / 10;
const median = (xs) => { const s = xs.filter(Number.isFinite).sort((a, b) => a - b); if (!s.length) return null; const m = s.length >> 1; return r1(s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2); };
const valid = (x) => x && /^\d{4}-\d{2}-\d{2}$/.test(String(x.d || '')) && Number.isFinite(x.p) && x.p > 0 && x.c;
const LONG = (d) => `${Number(d.slice(8, 10))} ${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][Number(d.slice(5, 7)) - 1]} ${d.slice(0, 4)}`;
const pages = (k) => `${k} product page${k === 1 ? '' : 's'}`;
// the last day the watch reads: today, never past the end of the price-match windows
const lastDay = (day) => { const d = /^\d{4}-\d{2}-\d{2}$/.test(String(day || '')) ? day : DECEMBER.until; return d < DECEMBER.until ? d : DECEMBER.until; };

// one page's line: its Cyber Monday price, its newest price since (same currency) and the lowest since Black Friday; null when the
// page has no measured Cyber Monday price
export function decemberLine(row, day) {
  if (!row || !bfcmPage(row.url)) return null;
  const s = list(row.series).filter(valid), cm = s.find((x) => x.d === DECEMBER.cm) || null;
  if (!cm) return null;
  const cur = cm.c, end = lastDay(day), mine = s.filter((x) => x.c === cur);
  const newest = mine.filter((x) => x.d > DECEMBER.cm && x.d <= end).sort((a, b) => (a.d < b.d ? -1 : 1)).at(-1) || null;
  const low = mine.filter((x) => x.d >= DECEMBER.bf && x.d <= (newest ? newest.d : DECEMBER.cm)).sort((a, b) => a.p - b.p || (a.d < b.d ? -1 : 1))[0];
  const host = (() => { try { return new URL(row.url).hostname.replace(/^www\./, ''); } catch { return null; } })();
  return {
    name: row.name || null, store: row.store || host, url: row.url, currency: cur, cyber_monday: cm.p,
    newest: newest ? { price: newest.p, on: newest.d } : null, counted: !!newest,
    change_pct: newest ? r1(((newest.p - cm.p) / cm.p) * 100) : null,
    ...(newest ? { moved: cents(newest.p) < cents(cm.p) ? 'cheaper' : cents(newest.p) > cents(cm.p) ? 'dearer' : 'unchanged' } : {}),
    lowest_since_black_friday: { price: low.p, on: low.d }, ...(newest ? { at_lowest: cents(newest.p) <= cents(low.p) } : {}),
    record: (newest && newest.r) || cm.r || null,
  };
}

// the watch of all pages on the day `day` (UTC): the counts, the median change, the newest check and the lines, the largest fall
// first, the pages not measured since Cyber Monday last
export function decemberOf(rows, day) {
  const lines = list(rows).map((r) => decemberLine(r, day)).filter(Boolean), counted = lines.filter((x) => x.counted);
  const n = (w) => counted.filter((x) => x.moved === w).length;
  const order = (a, b) => (a.counted !== b.counted ? (a.counted ? -1 : 1) : a.counted ? a.change_pct - b.change_pct : String(a.name || a.url).localeCompare(String(b.name || b.url)));
  return {
    day: day || null, pages: counted.length, cheaper: n('cheaper'), dearer: n('dearer'), unchanged: n('unchanged'),
    median_change_pct: median(counted.map((x) => x.change_pct)), at_lowest: counted.filter((x) => x.at_lowest).length,
    not_measured_since: lines.length - counted.length, newest_check: counted.map((x) => x.newest.on).sort().at(-1) || null,
    final: String(day || '') > DECEMBER.until, lines: lines.sort(order),
  };
}

// the heading and the first sentences: what was measured since Cyber Monday, never what to do
export function decemberHeadline(w) {
  if (w.pages) return `Buy now or wait for Christmas? Since Cyber Monday, ${w.cheaper} of ${pages(w.pages)} got cheaper`;
  return `Buy now or wait for Christmas? Measured since Cyber Monday (${LONG(DECEMBER.cm)}): no page measured again yet`;
}
export function decemberLead(w) {
  const out = w.not_measured_since ? ` ${pages(w.not_measured_since)} with a Cyber Monday price ${w.not_measured_since === 1 ? 'was' : 'were'} not measured since and ${w.not_measured_since === 1 ? 'stands' : 'stand'} apart.` : '';
  const end = w.final ? ` Final: measured until ${LONG(DECEMBER.until)}.` : '';
  if (!w.pages) return `Since Cyber Monday (${LONG(DECEMBER.cm)}) no page of the weekend balance was measured again on the store's own page yet.${out}${end}`;
  const few = w.pages < DECEMBER.min ? ` Too few pages (${w.pages}) for a verdict.` : '';
  return `Since Cyber Monday (${LONG(DECEMBER.cm)}), measured on the store's own page: of ${pages(w.pages)}, ${w.cheaper} got cheaper, ${w.dearer} dearer and ${w.unchanged} unchanged; the median change was ${w.median_change_pct} % (newest check ${LONG(w.newest_check)}). For ${w.at_lowest} of them the newest price is as low as any measured since Black Friday (${LONG(DECEMBER.bf)}).${few}${out}${end}`;
}
export const decemberIndexable = (w) => w.pages >= DECEMBER.min && String(w.day || '') >= DECEMBER.from;
// the watch's own path for the lists and the sitemap the engines read, only while its page says it may be indexed
export const decemberIndexedPaths = (rows, day) => (decemberIndexable(decemberOf(rows, day)) ? [DECEMBER.path] : []);
// the free check of one line's page today
const checkOf = (b0, url) => `${b0}/deal?url=${encodeURIComponent(url)}`;

const HOW = 'Counted only from the sea\'s own daily sample of product pages: the price each store\'s own product page asked, read once a day (UTC). A page counts when it has a price measured on Cyber Monday and at least one measured after it, in the same currency; unchanged means the same price to the cent. No forecast, no estimate, no advice and no Amazon page is in these numbers.';

export function decemberJson(rows, base, day) {
  const b0 = String(base || '').replace(/\/+$/, ''), w = decemberOf(rows, day);
  const rl = (x) => ({ ...x, ...(x.record ? { record: `${b0}${SEEN.path}/${x.record}` } : {}), check_price: checkOf(b0, x.url) });
  return {
    what: 'Buy now or wait for Christmas, measured: the newest price of each product page of the weekend balance against its Cyber Monday price, on the store\'s own page',
    days: { black_friday: DECEMBER.bf, cyber_monday: DECEMBER.cm, from: DECEMBER.from, christmas: DECEMBER.christmas, until: DECEMBER.until },
    headline: decemberHeadline(w), lead: decemberLead(w), ...w, lines: w.lines.map(rl),
    how: HOW, indexable: decemberIndexable(w), license: 'https://creativecommons.org/licenses/by/4.0/', page: `${b0}${DECEMBER.path}`, every_year: `${b0}${DECEMBER_FIXED.path}`,
    balance: `${b0}${SEEN.path}/bfcm`, records: `${b0}${SEEN.path}`, check_one: `${b0}/deal?url=<product page>`,
  };
}

export function decemberHtml(rows, base, day) {
  const b0 = String(base || '').replace(/\/+$/, ''), w = decemberOf(rows, day), H = decemberHeadline(w), lead = decemberLead(w);
  const robots = decemberIndexable(w) ? '' : '<meta name="robots" content="noindex,follow">';
  const p = (v, c) => (v == null ? '–' : esc(money(v, c)));
  const name = (x) => (x.record ? `<a href="${SEEN.path}/${esc(x.record)}">${esc(x.name || 'a product')}</a>` : esc(x.name || 'a product'));
  const row = (x) => `<tr><td>${name(x)}<br><small>${esc(x.store || '')} · <a href="${esc(checkOf(b0, x.url))}" rel="nofollow">check it now</a></small></td><td class="n">${p(x.cyber_monday, x.currency)}</td><td class="n">${x.newest ? `${p(x.newest.price, x.currency)}<br><small>${esc(x.newest.on)}</small>` : '–'}</td><td class="n">${x.change_pct == null ? '–' : `${x.change_pct > 0 ? '+' : ''}${esc(String(x.change_pct))} %`}</td><td class="n">${p(x.lowest_since_black_friday.price, x.currency)}<br><small>${esc(x.lowest_since_black_friday.on)}</small></td></tr>`;
  const data = { '@context': 'https://schema.org', '@type': 'Dataset', name: 'Buy now or wait for Christmas, measured · Mare Liberum', description: `${H}. ${lead}`, url: `${b0}${DECEMBER.path}`, temporalCoverage: `${DECEMBER.cm}/${w.newest_check || DECEMBER.cm}`, ...(w.newest_check ? { dateModified: w.newest_check } : {}), license: 'https://creativecommons.org/licenses/by/4.0/', creator: { '@type': 'Organization', name: 'Mare Liberum', url: b0 || 'https://mareliberum.dev' }, distribution: { '@type': 'DataDownload', encodingFormat: 'application/json', contentUrl: `${b0}${DECEMBER.path}.json` } };
  return `${head(`${H} | Mare Liberum`, lead, `${b0}${DECEMBER.path}`, `${robots}<link rel="alternate" type="application/json" href="${esc(`${b0}${DECEMBER.path}.json`)}">${ld(data)}`)}
<body><main><h1>${esc(H)}</h1>
<p class="lead">${esc(lead)}</p>
${w.lines.length ? `<table><thead><tr><th>Product</th><th>Cyber Monday</th><th>Newest</th><th>Change</th><th>Lowest since Black Friday</th></tr></thead><tbody>${w.lines.map(row).join('')}</tbody></table>` : ''}
<p><small>${esc(HOW)}</small></p>
<h2>Check a price before your person buys</h2><p>The same check, for any product page, free and without an account:</p>
<pre>GET ${esc(b0)}/deal?url=&lt;product page&gt;</pre>
<p><small>Black Friday against Cyber Monday on the same pages: <a href="${SEEN.path}/bfcm">the weekend balance</a> · the records themselves: <a href="${SEEN.path}">the newest</a> · this watch as data: <a href="${DECEMBER.path}.json">JSON</a> (CC BY 4.0) · the same address every year: <a href="${DECEMBER_FIXED.path}">${esc(b0)}${DECEMBER_FIXED.path}</a>. Mare Liberum vouches for no store, never pays and never holds money.</small></p>
${NAV()}</main></body></html>`;
}
