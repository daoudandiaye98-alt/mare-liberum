// Mare Liberum · memory engine
// The whole sea is one open data file (data/sea.tsv). This engine answers the same jsonb interface as the
// Postgres engine, so a node needs no database: copy the file, start the node, you run a mirror.
// Line format: id \t kind|paid|domain|quality|lake|hasEndpoint \t haystack \t json-row
import { readFileSync, existsSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { kindOf, THIN_LAKES, BARRED } from './core.mjs';
import { makerFor, atHome, makes, kindAsked } from './makers.mjs';
import { createWordIndex, breathe, spent } from './wordix.mjs';
import { inEnglish } from './tongue.mjs';
import { USE, useFrom } from './inuse.mjs';

const KINDS = ['mcp', 'a2a', 'x402', 'skill', 'registry', 'catalog', 'api', 'other', 'merchant', 'agent'];
const MERCHANT = KINDS.indexOf('merchant');
const low = (s) => String(s || '').toLowerCase();
export function hayOf(r) {
  return [low(r.display_name), low([...(r.capabilities || []), ...(r.tags || [])].join(' ')),
    low(`${(r.description || '').slice(0, 300)} ${(r.queries || []).join(' ')} ${(r.said || []).map((x) => x.text).join(' ')} ${r.source_ref || ''}`)].join('\u0001').replace(/[\t\n\r]/g, ' ');
}
export const metaOf = (r) => [Math.max(0, KINDS.indexOf(r.kind)), r.pay ? 1 : 0, r.attested_by === 'domain' ? 1 : 0, Number(r.quality || 0).toFixed(1), r.source, (r.endpoints || []).length ? 1 : 0].join('|');

const strip = (o) => { for (const k of Object.keys(o)) { const v = o[k]; if (v == null || (Array.isArray(v) && !v.length)) delete o[k]; else if (typeof v === 'object' && !Array.isArray(v)) { strip(v); if (!Object.keys(v).length) delete o[k]; } } return o; };
export function pub(r, full) {
  return strip({ identifier: r.id, displayName: r.display_name, type: r.type, url: r.url, description: full ? r.description : (r.description || '').slice(0, 280) || null,
    capabilities: r.capabilities, tags: r.tags, version: r.version, updatedAt: r.updated_at, representativeQueries: full ? r.queries : null, data: full ? r.data : null,
    metadata: { kind: r.kind, publisher: r.publisher, endpoints: r.endpoints, pay: r.pay, attestedBy: r.attested_by, lake: r.source, lakeRef: r.source_ref, said: full ? r.said : null } });
}
const alnum = (c) => (c >= 48 && c <= 57) || (c >= 97 && c <= 122) || c > 127;
// (since 3.135) how well a word of the question meets a word of the entry: the whole word 1, the word with an ending (kettles,
// postgresql, gpt4) 0.85, the head of a longer compound 0.3 — "kettle" no longer finds kettlebells first
export const FIT = Object.freeze({ whole: 1, plural: 0.96, ending: 0.85, compound: 0.3 }); // (since 3.259) plural: one thing or several of it
const ENDINGS = new Set(['s', 'es', 'ed', 'er', 'ers', 'ing', 'ings', 'ies', 'ly', 'js', 'ql']);
function fit(hay, i, len) {
  let j = i + len; while (j < hay.length && alnum(hay.charCodeAt(j))) j++;
  if (j === i + len) return FIT.whole;
  const rest = hay.slice(i + len, j); if (rest === 's' || rest === 'es') return FIT.plural;
  return ENDINGS.has(rest) || /^\d+$/.test(rest) ? FIT.ending : FIT.compound;
}
// (since 3.135) how well a word meets any text: the best fit among the places where a word starts with it, 0 for none (the search
// check of /loop reads the answers with the same rule the search ranks by)
export function fitIn(text, tok) {
  const s = String(text || '').toLowerCase(), t = String(tok || '').toLowerCase(); let best = 0;
  if (!t) return 0;
  for (let i = s.indexOf(t); i >= 0 && best < 1; i = s.indexOf(t, i + 1)) { if (i > 0 && alnum(s.charCodeAt(i - 1))) continue; best = Math.max(best, fit(s, i, t.length)); }
  return best;
}
// (since 3.135) a store says what it sells in the first line of its description ("Sells electric kettles."): for a merchant that line
// weighs as a name does, and its name only as much as tags (Kettle Care Botanicals sells deodorant, not kettles)
const SELLS = 'sells ';
// (since 3.252) what a place in an entry weighs. Until 3.251 the text about an entry counted a fifth of its name, so a question said in the words of
// a need lost against whoever carried one of its words in the name: of 200 servers that a stranger's list describes in one sentence the search
// found 56 among ten (tools/universe-bench.mjs, 23 December 2026)
export const FIELD = Object.freeze({ name: 5, tags: 4, text: 4 });
// share: how much each word of the question says (raritiesOf, together 1); without it every word says the same
// his: whether a word is the name of whoever made the entry (node/makers.mjs): where the entry holds it at all, it counts like its name
export function weigh(hay, toks, merchant = false, share = null, his = null) {
  const b1 = hay.indexOf('\u0001'), b2 = b1 < 0 ? -1 : hay.indexOf('\u0001', b1 + 1), e1 = b1 < 0 ? hay.length : b1, e2 = b2 < 0 ? hay.length : b2;
  let s1 = -1, s2 = -1;
  if (merchant && b2 >= 0 && hay.startsWith(SELLS, b2 + 1)) { s1 = b2 + 1 + SELLS.length; s2 = hay.indexOf('.', s1); if (s2 < 0) s2 = hay.length; }
  const sells = s1 >= 0, wName = sells ? 3 : FIELD.name, wTags = sells ? 2 : FIELD.tags, wText = sells ? 1 : FIELD.text;
  let w = 0, hit = 0;
  for (let j = 0; j < toks.length; j++) {
    const t = toks[j], g = share ? share[j] * toks.length : 1; let best = 0;
    for (let i = hay.indexOf(t); i >= 0 && best < 5; i = hay.indexOf(t, i + 1)) {
      if (i > 0 && alnum(hay.charCodeAt(i - 1))) continue; // a word starts here, not the middle of one
      const field = i < e1 ? wName : i < e2 ? wTags : sells && i >= s1 && i < s2 ? 5 : wText, v = field * fit(hay, i, t.length);
      if (v > best) best = v;
    }
    if (best) { hit += g; w += g * (his && best < 5 && his(t) ? 5 : best); }
  }
  return w * (hit / toks.length); // entries that answer the whole question rise above entries that share one word
}
// (since 3.259) words that stand side by side in a short question mean one thing together: "stock prices" found shops that write of prices and of stock, "company information" anybody who
// informs about his company. How many of the neighbours of the question are neighbours in the entry too (an ending and a sign or two between them do no harm), 0 to 1
export const PAIRS = Object.freeze({ most: 5, words: 6, one: 3 });
export function pairsIn(hay, toks) {
  if (toks.length < 2 || toks.length > PAIRS.words) return 0; let got = 0;
  for (let j = 0; j + 1 < toks.length; j++) { const a = toks[j], b = toks[j + 1]; let ok = false;
    for (let i = hay.indexOf(a); i >= 0 && !ok; i = hay.indexOf(a, i + 1)) { if (i > 0 && alnum(hay.charCodeAt(i - 1))) continue; let k = i + a.length; const e = k; while (k < hay.length && k - e < 4 && alnum(hay.charCodeAt(k))) k++; if (k > e && !ENDINGS.has(hay.slice(e, k))) continue; const s = k; while (k < hay.length && k - s < 2 && !alnum(hay.charCodeAt(k)) && hay.charCodeAt(k) !== 1) k++; ok = k > s && hay.startsWith(b, k); }
    if (ok) got++; }
  return got / (toks.length - 1);
}
// (since 3.252) how much each word of a question says: a word few entries hold says more than one that every second entry holds (the logarithm of how
// many do not hold it against how many do), all of them together 1. holds(word) is the number of entries with that word (node/wordix.mjs); its
// endings count with it, as they do in fit. More than MOST words: the ones that say the most stay, in their order; a word nobody holds goes first
export const MOST = 16;
// (since 3.259) a question asks for "stock prices", and an entry offers the "stock price": a word of an entry had to begin with the word asked for, so the plural never met the singular. A word
// that is a plural is asked in its singular, which meets both (fit); in short needs (PAIRS.one), because a sentence of a stranger's list lost as often as it won by it; only where the index holds that singular at least a fifth as often, and never where the s belongs to the word
const OWN_S = /(?:ss|us|is|os|as|news|sms|css|dns|aws|gps|cms|ios|rss|sns|https?|kubernetes|postgres|redis|series|species|sales|goods|maps|sports|jobs|docs|apis)$/;
export function singular(t, holds) { if (t.length < 5 || !t.endsWith('s') || OWN_S.test(t)) return t; for (const s of t.endsWith('ies') ? [`${t.slice(0, -3)}y`] : [t.slice(0, -1), ...(t.endsWith('es') ? [t.slice(0, -2)] : [])]) { const n = holds(s), m = holds(t); if (n && m !== null && n * 5 >= m) return s; } return t; }
export function raritiesOf(toks, n, holds) {
  const x = toks.map((t) => { let df = holds(t); if (df === null) return null; for (const e of ENDINGS) df += holds(t + e); df = Math.min(n, df); return Math.log(1 + (n - df + 0.5) / (df + 0.5)); });
  if (x.includes(null)) { const kept = toks.slice(0, MOST); return { toks: kept, share: kept.map(() => 1 / kept.length) }; }
  const none = Math.log(1 + (n + 0.5) / 0.5), says = (i) => (x[i] === none ? 0 : x[i]), at = x.map((v, i) => i).sort((a, b) => says(b) - says(a) || a - b).slice(0, MOST).sort((a, b) => a - b), all = at.reduce((s, i) => s + x[i], 0);
  return { toks: at.map((i) => toks[i]), share: at.map((i) => x[i] / all) };
}

// (since 3.254) what two wordings of one question found, as one list: each entry once with its better place, the wording of the one who asks first where both
// are worth the same. A shop that only the English wording found counts seven tenths: who asks in German for shoes wants to read the shop
export const ABROAD = 0.7;
export function bothWays(own, other, isShop) {
  const by = new Map(), key = (h) => (h[2] ? h[2].id : h[1]); own.forEach((h, i) => by.set(key(h), { h, i, w: 0 }));
  other.forEach((h, i) => { const s = isShop(h) ? Math.max(1, Math.round(h[0] * ABROAD)) : h[0], was = by.get(key(h)); if (!was || was.h[0] < s) by.set(key(h), { h: [s, ...h.slice(1)], i, w: 1 }); });
  return [...by.values()].sort((a, b) => b.h[0] - a.h[0] || a.w - b.w || a.i - b.i).map((x) => x.h);
}

export function createMem({ file, base, blobToken, use = useFrom(new URL(`../${USE.file}`, import.meta.url)) } = {}) {
  let built = {}; try { built = JSON.parse(readFileSync(file.replace(/[^/]+$/, 'build.json'), 'utf8')); } catch {}
  let buf = Buffer.alloc(0), n = 0;
  // (since 3.248) the words of an entry (its haystack) are no longer kept a second time as a string of their own (about 180 MB of the
  // heap at 448,707 entries): they stand in the buffer of the file, and the few an answer looks at are read from there (hayAt)
  const ids = [], lakes = [], lakeIdx = new Map();
  let kind, paid, dom, qual, ep, lake, jOff, jLen, hOff, asc = true, best = 0;
  const counts = { byKind: {}, byLake: {}, paid: 0, dom: 0, pubs: new Set() };
  const gz = file ? `${file}.gz` : '';
  if (file && (existsSync(file) || existsSync(gz))) {
    buf = existsSync(file) ? readFileSync(file) : gunzipSync(readFileSync(gz));
    let lines = 0; for (let p = buf.indexOf(10); p !== -1; p = buf.indexOf(10, p + 1)) lines++;
    kind = new Uint8Array(lines); paid = new Uint8Array(lines); dom = new Uint8Array(lines); ep = new Uint8Array(lines); lake = new Uint8Array(lines);
    qual = new Float32Array(lines); jOff = new Uint32Array(lines); jLen = new Uint32Array(lines); hOff = new Uint32Array(lines);
    for (let s = 0; s < buf.length;) {
      const e = buf.indexOf(10, s); if (e === -1) break;
      const t1 = buf.indexOf(9, s), t2 = buf.indexOf(9, t1 + 1), t3 = buf.indexOf(9, t2 + 1);
      if (t1 > 0 && t3 > 0 && t3 < e) {
        const id = buf.toString('utf8', s, t1), m = buf.toString('latin1', t1 + 1, t2).split('|');
        if (n && !(ids[n - 1] < id)) asc = false;
        ids.push(id); hOff[n] = t2 + 1;
        kind[n] = +m[0]; paid[n] = +m[1]; dom[n] = +m[2]; qual[n] = +m[3]; ep[n] = +m[5];
        if (!lakeIdx.has(m[4])) { lakeIdx.set(m[4], lakes.length); lakes.push(m[4]); }
        lake[n] = lakeIdx.get(m[4]); jOff[n] = t3 + 1; jLen[n] = e - t3 - 1; if (qual[n] > best) best = qual[n];
        const k = KINDS[kind[n]]; counts.byKind[k] = (counts.byKind[k] || 0) + 1; counts.byLake[m[4]] = (counts.byLake[m[4]] || 0) + 1;
        counts.paid += paid[n]; counts.dom += dom[n]; counts.pubs.add(id.split(':')[2]);
        n++;
      }
      s = e + 1;
    }
  }
  const row = (i) => JSON.parse(buf.toString('utf8', jOff[i], jOff[i] + jLen[i])), hayAt = (i) => buf.toString('utf8', hOff[i], jOff[i] - 1);
  // (since 3.248) which entries hold a word that begins like a word of the question (node/wordix.mjs), made behind the start
  const words = createWordIndex({ buf, n, from: hOff || new Uint32Array(0), to: (i) => jOff[i] - 1 });
  // forty characters or more of its own words behind the second mark; read from the bytes, and as text only where the bytes leave it open
  // (a character is one to three bytes)
  const saysAt = (i) => {
    const a = hOff[i], e = jOff[i] - 1, b1 = buf.indexOf(1, a), b2 = b1 < 0 || b1 >= e ? -1 : buf.indexOf(1, b1 + 1);
    if (b2 >= 0 && b2 < e) { if (e - b2 < 40) return false; if (e - b2 >= 121) return true; }
    const h = hayAt(i); return h.length - h.indexOf('\u0001', h.indexOf('\u0001') + 1) >= 40;
  };
  // (since 3.259) what others use (node/inuse.mjs): points for every entry whose repository or package the table knows, read behind the start in small steps; until then the order is the one it was
  const used = new Float32Array(n), usedAt = (i) => { try { used[i] = USE.weight * (use.of(row(i))?.points || 0); } catch { /* a line that is no JSON has no use */ } };
  const usedReady = !use.size ? Promise.resolve() : n <= 3000 ? (() => { for (let i = 0; i < n; i++) usedAt(i); return Promise.resolve(); })() : words.ready.then(async () => { for (let i = 0; i < n; i++) { if (kind[i] <= 1 || kind[i] === 3 || kind[i] === 6) usedAt(i); if ((i & 63) === 63 && spent()) await breathe(); } picks.clear(); }).catch(() => {});
  // a row that has a page of its own (the rule of mare_pages), its line (id, name, kind) and the order of the pages, made once
  const isPage = (i) => { if (!ep[i] || (THIN_LAKES.has(lakes[lake[i]]) && !paid[i] && !dom[i])) return false; return saysAt(i); };
  const lineOf = (i) => { let name = ''; try { name = String(row(i).display_name || ''); } catch {} const h = hayAt(i); return { id: ids[i], name: (name || h.slice(0, Math.max(0, h.indexOf('\u0001'))) || ids[i].split(':').pop()).replace(/\s+/g, ' ').trim().slice(0, 120), kind: KINDS[kind[i]] || 'other' }; };
  let PX = null;
  const pagesIx = () => { if (PX) return PX; const rows = [], rank = new Int32Array(n).fill(-1); for (let i = 0; i < n; i++) if (isPage(i)) { rank[i] = rows.length; rows.push(i); } return (PX = { rows: Int32Array.from(rows), rank }); };
  // (since 3.248) made behind the start in small steps, right after the index of words, so the first page an agent opens does not hold the
  // thread for it (0.3 to 0.4 seconds in one piece); who asks before it stands makes it at once, as before
  if (n > 3000) words.ready.then(async () => { const rows = [], rank = new Int32Array(n).fill(-1); for (let i = 0; i < n; i++) { if (PX) return; if (isPage(i)) { rank[i] = rows.length; rows.push(i); } if ((i & 255) === 255 && spent()) await breathe(); } PX ||= { rows: Int32Array.from(rows), rank }; }).catch(() => {});
  // (since 3.246) the entries search engines are shown first: one of each maker (its publisher and the name space in it), the one
  // that says the most of itself, with a name space of its own domain before a user name; then every kind in turn, so no single
  // source fills the map. The others keep their page and their place in the open index. Made once
  let BX = null;
  const bestIx = () => {
    if (BX) return BX;
    const of = new Map(), kinds = new Map();
    for (let i = 0; i < n; i++) {
      if (!isPage(i) || BARRED.test(ids[i])) continue;
      const p = ids[i].split(':'), ns = (/\./.test(p[3] || '') ? p[3] : p[4]) || '', h = hayAt(i), say = h.length - h.indexOf('\u0001', h.indexOf('\u0001') + 1), s = Math.min(say, 600) / 150 + dom[i] * 2 + (/^io\.github\./.test(ns) ? 0 : 1) + qual[i] / 2, k = `${p[2]}:${ns}`, o = of.get(k);
      if (!o || s > o.s) of.set(k, { i, s });
    }
    for (const x of of.values()) { const l = kinds.get(kind[x.i]); if (l) l.push(x); else kinds.set(kind[x.i], [x]); }
    const ls = [...kinds.entries()].sort((a, b) => a[0] - b[0]).map(([, l]) => l.sort((a, b) => b.s - a.s || a.i - b.i)), out = [];
    for (let r = 0, more = true; more; r++) { more = false; for (const l of ls) if (r < l.length) { out.push(l[r].i); more = true; } }
    return (BX = Int32Array.from(out));
  };
  const find = (id) => { let lo = 0, hi = n - 1; while (lo <= hi) { const mid = (lo + hi) >> 1; if (ids[mid] === id) return mid; if (ids[mid] < id) lo = mid + 1; else hi = mid - 1; } return -1; };
  const upper = (id) => { let lo = 0, hi = n; while (lo < hi) { const mid = (lo + hi) >> 1; if (ids[mid] <= id) lo = mid + 1; else hi = mid; } return lo; };

  // entries that joined at runtime (kept durable in a blob store when the node has one)
  const extra = new Map(); let extraAt = 0, blob = null, extraN = 0;
  const addExtra = (r) => { if (r?.id && r.display_name) { extra.set(r.id, { r, hay: hayOf(r) }); extraN++; } };
  async function syncExtra(force) {
    if (!blobToken || (!force && Date.now() - extraAt < 60000)) return;
    extraAt = Date.now();
    try {
      blob ||= await import('@vercel/blob');
      const { blobs } = await blob.list({ prefix: 'joins/', limit: 1000, token: blobToken });
      await Promise.all(blobs.map(async (b) => { try { const rows = await (await fetch(b.url, { signal: AbortSignal.timeout(8000) })).json(); for (const r of Array.isArray(rows) ? rows : []) addExtra(r); } catch {} }));
    } catch (e) { console.error('mare_blob_sync', e?.message); }
  }
  const rate = new Map();
  // (since 3.248) the strongest entries for the words of a question: [score, line of the file (-1: joined at runtime), its row], the best
  // first, one per name and lake. The same order as a walk through all entries gives, only without the walk: the index of words names the
  // entries that can hold a word of the question and how many of them; the ones that can hold all are weighed first, and when no entry
  // with fewer words could still come in front of what is found, the rest stays unread. Every few milliseconds the thread is given away
  // (since 3.252) kept in tenths of a point, so two entries are only alike where they are (FINE); shown as whole points as before
  // (since 3.254) and up to 180 points inside, so what stands above 100 still has an order (makers' own entries, node/makers.mjs)
  const FINE = 1800, HOME = 12, KIND = 8, PICKS = { ms: 30_000, max: 400 }, picks = new Map();
  let sigOf = null, sigIs = '';
  const liftSig = (l) => { if (!l) return ''; if (l !== sigOf) { sigOf = l; sigIs = JSON.stringify(l); } return sigIs; };
  async function pickOf({ toks, pairs = toks, share, need, ks, wantPaid, score, up, lift, own }) {
    const by = Array.from({ length: FINE + 1 }, () => null), exBy = Array.from({ length: FINE + 1 }, () => null);
    const turn = async () => { while (spent()) await breathe(); };
    await turn();
    const look = (i) => {
      if ((ks.size && !ks.has(kind[i])) || (wantPaid >= 0 && paid[i] !== wantPaid)) return;
      const hay = hayAt(i), w = weigh(hay, toks, kind[i] === MERCHANT, share, own.his(ids[i], dom[i])); if (w) (by[score(w, qual[i] + used[i] + PAIRS.most * pairsIn(hay, pairs), dom[i], ep[i], (lift ? up(ids[i]) : 0) + own(ids[i], dom[i], kind[i]))] ||= []).push(i);
    };
    for (const [id, x] of extra) {
      if (find(id) >= 0) continue;
      const k = KINDS.indexOf(x.r.kind);
      if ((ks.size && !ks.has(k)) || (wantPaid >= 0 && (x.r.pay ? 1 : 0) !== wantPaid)) continue;
      const w = weigh(x.hay, toks, x.r.kind === 'merchant', share, own.his(id, x.r.attested_by === 'domain')); if (w) (exBy[score(w, Number(x.r.quality || 0) + USE.weight * (use.of(x.r)?.points || 0) + PAIRS.most * pairsIn(x.hay, pairs), x.r.attested_by === 'domain' ? 1 : 0, (x.r.endpoints || []).length ? 1 : 0, up(id) + own(id, x.r.attested_by === 'domain', k))] ||= []).push([id, x.r]);
    }
    // the first `need` of what is found so far: the highest score first, then by identifier; twins of the same service (one name in one
    // lake) collapse into their best entry
    // (since 3.252) an entry with less than a twentieth of the best one's points shares only words that say nothing ("mcp", "server"): it is no answer
    const FAR = 0.05, high = () => { let s = FINE; while (s > 0 && !by[s] && !exBy[s]) s--; return s; };
    const first = async () => {
      const seen = new Set(), top = [];
      const over = high() * FAR;
      for (let s = FINE; s > 0 && s >= over; s--) {
        let l = by[s]; if (!l && !exBy[s]) continue;
        if (l) l = asc ? Uint32Array.from(l).sort() : l.slice().sort((a, b) => (ids[a] < ids[b] ? -1 : 1));
        const ex = (exBy[s] || []).slice().sort((a, b) => (a[0] < b[0] ? -1 : 1)); let j = 0;
        for (let x = 0; x < (l?.length || 0) || j < ex.length; ) {
          const h = j < ex.length && (x >= (l?.length || 0) || ex[j][0] < ids[l[x]]) ? [s, -1, ex[j++][1]] : [s, l[x++]];
          const hay = h[2] ? hayOf(h[2]) : hayAt(h[1]), key = `${h[2] ? h[2].source : lake[h[1]]}|${hay.slice(0, hay.indexOf('\u0001'))}`;
          if (!seen.has(key)) { seen.add(key); top.push(h); if (top.length >= need) return top; }
          if ((x & 63) === 63) await turn();
        }
      }
      return top;
    };
    const got = await words.shares(toks, share);
    if (!got) { for (let i = 0; i < n; i++) { look(i); if ((i & 127) === 127) await turn(); } return first(); }
    await turn();
    // (since 3.252) the entries in the order of the most they can hold of the question, in 255 steps; what an entry of a step can reach at most:
    // each of these words whole in its name, the best quality, all other points
    const steps = 255, lists = Array.from({ length: steps + 1 }, () => null); for (let i = 0; i < n; i++) if (got[i]) (lists[Math.min(steps, Math.max(1, Math.ceil(got[i] * steps - 1e-3)))] ||= []).push(i);
    const most = lift ? Object.values(lift).reduce((m, v) => Math.max(m, Number(v) || 0), 0) : 0, reach = (c) => score(5 * toks.length * Math.min(1, c / steps + 1e-4) ** 2, best + (use.size ? USE.weight * USE.most : 0) + PAIRS.most, 1, 1, most + HOME + (own.kind ? KIND : 0));
    let top = null, m = 0;
    for (let c = steps; c > 0; c--) {
      if (!lists[c]) continue;
      // the order is only made where enough entries lie above what is still to come
      const line = reach(c); if (line < high() * FAR) break; let above = 0; for (let s = FINE; s > line && above < need; s--) above += (by[s]?.length || 0) + (exBy[s]?.length || 0);
      if (above >= need) { top = await first(); if (top.length >= need && top[need - 1][0] > line) break; }
      top = null; for (const i of lists[c]) { look(i); if ((++m & 127) === 127) await turn(); }
    }
    return top || first();
  }

  const ops = {
    async mare_upsert(p) {
      const rows = (p?.rows || []).filter((r) => r?.id && r.display_name && r.type);
      for (const r of rows) addExtra(r);
      if (blobToken && rows.length) {
        blob ||= await import('@vercel/blob');
        const by = new Map(); for (const r of rows) by.set(r.publisher, [...(by.get(r.publisher) || []), r]);
        for (const [host, list] of by) await blob.put(`joins/${host}.json`, JSON.stringify(list), { access: 'public', addRandomSuffix: false, allowOverwrite: true, contentType: 'application/json', token: blobToken });
      }
      return { upserted: rows.length };
    },
    async mare_search(p) {
      await syncExtra();
      const asked = String(p?.tsq || '').split('|').map((t) => t.trim().replace(/:\*$/, '')).filter(Boolean);
      if (!asked.length) return { results: [] };
      const k0 = kindAsked(asked), wants = k0.kind ? KINDS.indexOf(k0.kind) : -1, lim = Math.min(Math.max(Number(p.limit) || 10, 1), 100), off = Math.max(Number(p.offset) || 0, 0);
      const ks = new Set([...(p.kinds || []), ...(p.types || []).map(kindOf)].map((k) => KINDS.indexOf(k)).filter((k) => k >= 0));
      const wantPaid = p.paid === true ? 1 : p.paid === false ? 0 : -1;
      // traces of agents lift routes that worked and lower routes that failed (lift: identifier -> points)
      const lift = p.lift && typeof p.lift === 'object' ? p.lift : null, up = (id) => (lift && lift[id]) || 0;
      // what one wording of the question finds
      const said = async (asked0) => {
        const words0 = asked0.length > PAIRS.one ? asked0 : [...new Set(asked0.map((t) => singular(t, words.holds)))];
        const { toks, share } = raritiesOf(words0, n, words.holds), max = 5 * toks.length;
        // (since 3.254) the maker's own entry for a question that names the maker, and an entry of the kind it asks for
        const maker = makerFor(toks), own = (id, attested, k) => HOME * atHome(maker(id, !!attested), toks, share) + (wants >= 0 && k === wants ? KIND : 0); own.kind = wants >= 0; own.his = (id, attested) => makes(maker(id, !!attested));
        // (since 3.252) what speaks for an entry besides its words counts as far as the words fit: six points for a proven domain put any entry of a domain
        // before the one that fits, wherever a long question left few points to its words
        const score = (w, q, d, e, u) => Math.max(1, Math.min(FINE, Math.round((w / max) * (82 + q + d * 6 + e * 2 + u) * 10)));
        // (since 3.248) the same question within half a minute (crawlers, the tide, one task asked twice) is picked once
        const sig = JSON.stringify([toks, words.state().ready, lim, off, [...ks].sort(), wantPaid, liftSig(lift), extraN]), was = picks.get(sig);
        let pick = was && Date.now() - was.t < PICKS.ms ? was.p : null;
        if (!pick) { pick = pickOf({ toks, pairs: words0.length <= PAIRS.words ? words0 : toks, share, need: off + lim, ks, wantPaid, score, up, lift, own }); picks.delete(sig); picks.set(sig, { t: Date.now(), p: pick }); if (picks.size > PICKS.max) picks.delete(picks.keys().next().value); pick.catch(() => picks.delete(sig)); }
        return { toks, share, top: await pick };
      };
      // (since 3.254) a question in German, French or Spanish is asked as it stands and in English (node/tongue.mjs), and the better place of an entry counts;
      // a shop that speaks the language of the question goes before one that does not
      const own = await said(k0.toks), en = inEnglish(k0.toks), other = en ? await said(en) : null, sayings = other ? [own, other] : [own];
      const top = other ? bothWays(own.top, other.top, (h) => (h[2] ? h[2].kind === 'merchant' : kind[h[1]] === MERCHANT)) : own.top;
      // (since 3.254) fit: how much of what the question says an entry holds in its own words (cover, 0 to 1), and with how many of them; a word that
      // only begins like one of the question is none (node/doers.mjs)
      const fitOf = (h) => { if (!p.fit) return {}; const hay = h[2] ? hayOf(h[2]) : hayAt(h[1]), l = sayings.map(({ toks, share }) => { let cover = 0, held = 0; toks.forEach((t, j) => { if (fitIn(hay, t) >= FIT.ending) { cover += share[j]; held++; } }); return { cover: Math.round(cover * 1000) / 1000, words: held }; }); return { fit: l.sort((a, b) => b.cover - a.cover)[0] }; };
      // (since 3.259) what others use stands beside the entry, with the day it was counted; what the table does not know stands nowhere
      const withUse = (r) => { const o = pub(r, false), u = use.of(r); if (u) { const { points, ...x } = u; o.metadata.use = { ...x, as_of: use.at }; } return o; };
      return { results: top.slice(off, off + lim).map((h) => ({ ...withUse(h[2] || row(h[1])), score: Math.max(1, Math.min(100, Math.round(h[0] / 10))), ...fitOf(h) })) };
    },
    // identifiers that carry a description and an endpoint: they get a page of their own in the agent-readable web (the
    // thin registrations of THIN_LAKES keep their page, but not a place in the sitemaps)
    // (days: also the day each entry last changed at its source, updated_at, for the sitemaps; read from the row's text)
    async mare_pages(p) {
      const off = Math.max(Number(p?.offset) || 0, 0), lim = Math.min(Math.max(Number(p?.limit) || 45000, 1), 50000), out = [], days = p?.days ? [] : null;
      for (const i of pagesIx().rows.subarray(off, off + lim)) { out.push(ids[i]); if (days) days.push((/"updated_at":"(\d{4}-\d{2}-\d{2})/.exec(buf.toString('utf8', jOff[i], jOff[i] + jLen[i])) || [])[1] || null); }
      return days ? { ids: out, days } : { ids: out };
    },
    // (since 3.120, the traffic order B2) the pages in their order, made once: rank → row and row → rank, so a page of the open index
    // (/index/<n>, 100 entries) and an entry's neighbours are a lookup, not a walk through the whole sea
    async mare_pages_at(p) {
      const ix = pagesIx(), off = Math.max(Number(p?.offset) || 0, 0), lim = Math.min(Math.max(Number(p?.limit) || 100, 1), 10000), out = [];
      for (let r = off; r < ix.rows.length && out.length < lim; r++) out.push(lineOf(ix.rows[r]));
      return { total: ix.rows.length, entries: out };
    },
    // (since 3.246) the strongest entry pages, one of each maker, for the map search engines read
    async mare_pages_best(p) {
      const l = bestIx().subarray(0, Math.min(Math.max(Number(p?.limit) || 10000, 1), 50000)), day = (i) => (/"updated_at":"(\d{4}-\d{2}-\d{2})/.exec(buf.toString('utf8', jOff[i], jOff[i] + jLen[i])) || [])[1] || null;
      return { ids: Array.from(l, (i) => ids[i]), ...(p?.days ? { days: Array.from(l, day) } : {}) };
    },
    async mare_page_near(p) {
      const ix = pagesIx(), i = find(String(p?.id || '')), k = Math.min(Math.max(Number(p?.around) || 3, 1), 10);
      if (i < 0 || ix.rank[i] < 0) return { total: ix.rows.length, rank: null, prev: [], next: [] };
      const r = ix.rank[i], prev = [], next = [];
      for (let j = Math.max(0, r - k); j < r; j++) prev.push(lineOf(ix.rows[j]));
      for (let j = r + 1; j <= Math.min(ix.rows.length - 1, r + k); j++) next.push(lineOf(ix.rows[j]));
      return { total: ix.rows.length, rank: r, prev, next };
    },
    // (since 3.248) counted once: the file does not change while a node runs, and /stats, /open and the sitemaps ask for it all day
    async mare_pages_count() { return { count: pagesIx().rows.length }; },
    async mare_get(p) { await syncExtra(); const x = extra.get(p?.id); if (x) return pub(x.r, true); const i = find(String(p?.id || '')); return i < 0 ? null : pub(row(i), true); },
    async mare_list(p) {
      await syncExtra();
      const lim = Math.min(Math.max(Number(p?.limit) || 20, 1), 1000), full = !!p?.full, out = [];
      const want = (id, k, t) => (!p.kind || k === p.kind) && (!p.publisher || id.split(':')[2] === p.publisher) && (!p.type || t() === p.type);
      const ex = [...extra.keys()].filter((id) => find(id) < 0 && (!p.after || id > p.after)).sort(); let xi = 0;
      const pushExtra = (before) => { while (xi < ex.length && (before == null || ex[xi] < before) && out.length < lim) { const r = extra.get(ex[xi++]).r; if (want(r.id, r.kind, () => r.type)) out.push(pub(r, full)); } };
      for (let i = p?.after ? upper(p.after) : 0; i < n && out.length < lim; i++) {
        pushExtra(ids[i]); if (out.length >= lim) break;
        let r; if (want(ids[i], KINDS[kind[i]], () => (r = row(i)).type)) out.push(pub(extra.get(ids[i])?.r || r || row(i), full));
      }
      pushExtra(null);
      return { entries: out, last: out.length ? out[out.length - 1].identifier : null };
    },
    // (since 3.250) the hosts that stand behind the entries, for the filter of the bottle post (node/bottle.mjs)
    mare_hosts: () => ({ hosts: [...counts.pubs].filter((p) => /^[a-z0-9-]+(?:\.[a-z0-9-]+)+$/.test(p)) }),
    async mare_stats() {
      await syncExtra();
      const s = { entries: n, publishers: new Set(counts.pubs), paid: counts.paid, domainAttested: counts.dom, byKind: { ...counts.byKind }, byLake: { ...counts.byLake } };
      for (const [id, x] of extra) { if (find(id) >= 0) continue; s.entries++; s.publishers.add(x.r.publisher); if (x.r.pay) s.paid++; if (x.r.attested_by === 'domain') s.domainAttested++; s.byKind[x.r.kind] = (s.byKind[x.r.kind] || 0) + 1; s.byLake[x.r.source] = (s.byLake[x.r.source] || 0) + 1; }
      return { ...s, publishers: s.publishers.size, endpointHosts: built.endpointHosts, builtAt: built.builtAt, engine: 'memory', durableJoins: !!blobToken };
    },
    async mare_state_get(p) { return p?.key === 'base' ? base || null : p?.key === 'durable' ? !!blobToken : null; },
    async mare_state_set() { return { ok: true }; },
    async mare_rate_hit(p) {
      const w = Math.floor(Date.now() / 1000 / Math.max(Number(p.window) || 1, 1)), k = `${p.key}:${w}`, c = (rate.get(k) || 0) + 1;
      rate.delete(k); rate.set(k, c); if (rate.size > 50_000) rate.delete(rate.keys().next().value);
      return { ok: c <= Number(p.max), n: c };
    },
  };
  const db = (fn, args) => { if (!ops[fn]) throw new Error(`unknown_op_${fn}`); return ops[fn](args || {}); };
  db.size = () => n; db.warm = () => syncExtra(true); db.words = words;
  return db;
}
