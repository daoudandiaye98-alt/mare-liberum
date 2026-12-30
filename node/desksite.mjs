// Mare Liberum · what the front desk (node/frontdesk.mjs) knows of a website: the pages its visitors ask about, cut into passages; the words and the meaning of every passage; and which passages speak
// of a question (since 29 December 2026).
//   gatherSite   reads up to forty pages of one site, the ones people ask about first; a site that lets nobody in is left alone after a few doors
//   findIn       the passages of a question: by its words (BM25), by other words for the same thing, by its meaning
//   siteShelf    where the text of a site lies: a file for each beside the state of the node, not in its memory
// Whatever comes from a website is a stranger's text: every step here goes over it once and gives way in between, so that no page can hold up the node (tools/frontdesk-proof.mjs, "steady").
import { createHash } from 'node:crypto';
import { readFile, writeFile, rename, mkdir, unlink, readdir, stat } from 'node:fs/promises';
import { deflateRaw, inflateRaw } from 'node:zlib';
import { promisify } from 'node:util';
import { scopeOf, llmsLinks, sitemapLocs, boilerplate, passagesOf, terms as stems } from './pack.mjs';
import { aside } from './aside.mjs';
import { wardenOf } from './warden.mjs';
import { FRONTDESK } from './deskterms.mjs';

const sha = (s) => createHash('sha256').update(String(s)).digest('hex'), pause = () => new Promise((go) => { setImmediate(go); }), press = promisify(deflateRaw), unpress = promisify(inflateRaw);
// (one bicycle, two bicycles: Fahrrad and Fahrräder are one word to whoever asks)
const FOLD = { ä: 'a', ö: 'o', ü: 'u', ß: 'ss', é: 'e', è: 'e', ê: 'e', á: 'a', à: 'a', ó: 'o', í: 'i', ú: 'u', ñ: 'n', ç: 'c' }, terms = (t) => stems(t).map((w) => (/[^\x00-\x7f]/.test(w) ? w.replace(/[äöüßéèêáàóíúñç]/g, (c) => FOLD[c]) : w));
export const line = (v, n = 300) => String(v ?? '').slice(0, n * 8 + 200).normalize('NFC').replace(/[\p{Cc}\p{Cf}]+/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
export const bareHost = (h) => String(h || '').toLowerCase().replace(/^www\./, '').replace(/\.$/, ''), hostOf = (u) => { try { return bareHost(new URL(u).hostname); } catch { return ''; } };

// ---- the pages of a site that a visitor asks about, before those nobody asks about
const HELPFUL = /faq|hilfe|help|support|kontakt|contact|impressum|imprint|about|ueber-uns|über-uns|preis|price|pricing|kosten|tarif|versand|shipping|liefer|deliver|retour|return|rueckgabe|rückgabe|widerruf|refund|zahlung|payment|garantie|warranty|oeffnungszeiten|öffnungszeiten|opening|hours|termin|appointment|booking|buch|anfahrt|directions|location|standort|service|leistung|agb|terms|size|groesse|größe|menu|speisekarte|karte/i;
const HARDLY = /\/(?:tag|tags|category|kategorie|author|autor|page|seite)\/|\/\d{4}\/\d{2}\/|\/(?:cart|warenkorb|checkout|kasse|login|logout|sign-?in|account|konto|my-account|mein-konto|wp-json|wp-admin|wp-login\.php|feed)\b|[?&](?:add-to-cart|filter|sort|orderby|replytocom|redirect_to)=/i;
const FILE = /\.(?:png|jpe?g|gif|webp|svg|ico|css|js|mjs|map|json|xml|rss|atom|zip|gz|mp3|mp4|webm|mov|woff2?|ttf|exe|dmg|xlsx?|docx?|pptx?)$/i;
const keyOf = (u) => { try { const x = new URL(u); return `${bareHost(x.hostname)}${x.pathname.replace(/\/+$/, '')}${x.search}`; } catch { return u; } };
const decodeSafe = (s) => { try { return decodeURIComponent(s); } catch { return s; } };
// the shop, the help pages and the documents of a site often stand under a name of their own
const belongs = (h, host) => h === host || (h.endsWith(`.${host}`) && /^(?:shop|store|help|hilfe|support|faq|docs?|service|tickets?|kunden|info)\./.test(h));

// read(url) → { markdown, title, final, url, links, error, blocked }, fetchText(url) → { status, body }. → { host, at, pages, passages, contact, words } or { error }
const besides = (done, host) => aside(import.meta.url, 'digestSite', [done, host], { ms: 12_000, wait: 30_000 });
export async function gatherSite(start, { read, fetchText, now = Date.now, most = FRONTDESK.pages, ms = FRONTDESK.gatherMs, digest = besides }) {
  const sc = scopeOf(start), t0 = now(), cand = new Map(), done = [], seen = new Set(), kinds = new Map(); let why = null, missed = 0, limit = 1, tries = 2;
  const add = (u, title, plus = 0) => {
    // (an address of more than six hundred letters is no page anybody asks about, and every rule below would be held against all of it)
    if (String(u).length > FRONTDESK.address) return; let x; try { x = new URL(u, start); } catch { return; } x.hash = '';
    if (!/^https?:$/.test(x.protocol) || !belongs(bareHost(x.hostname), sc.host) || FILE.test(x.pathname) || HARDLY.test(x.pathname + x.search) || cand.size > 5000) return;
    const k = keyOf(x.href), c = cand.get(k); if (c) { c.s += plus * 0.2; return; }
    const p = decodeSafe(x.pathname), depth = p.split('/').filter(Boolean).length; cand.set(k, { url: x.href, title: line(title, 160), s: plus + (HELPFUL.test(`${p} ${title || ''}`) ? 4 : 0) + (p === '/' ? 6 : 0) - depth * 0.4 - cand.size * 1e-5 });
  };
  add(start, '', 8); add(`${sc.origin}/`, '', 6); const [llms, robots] = await Promise.all([fetchText(`${sc.origin}/llms.txt`).catch(() => null), fetchText(`${sc.origin}/robots.txt`).catch(() => null)]);
  if (llms?.status === 200 && !/<html/i.test(String(llms.body).slice(0, 400))) for (const l of llmsLinks(String(llms.body).slice(0, 500_000), `${sc.origin}/llms.txt`).slice(0, 500)) add(l.url, l.title, 1);
  // (a robots.txt counts up to 500 kB, as its standard says: RFC 9309)
  const maps = robots?.status === 200 ? [...String(robots.body).slice(0, 512_000).matchAll(/^[ \t]*sitemap:[ \t]*(\S{1,2000})/gim)].map((m) => m[1]).slice(0, 3) : []; if (!maps.length) maps.push(`${sc.origin}/sitemap.xml`);
  for (let i = 0; i < maps.length && i < 6; i++) {
    if (hostOf(maps[i]) !== sc.host) continue; const r = await fetchText(maps[i]).catch(() => null); if (r?.status !== 200) continue; const { index, locs } = sitemapLocs(r.body); await pause();
    if (index) maps.push(...locs.sort((a, b) => (/page|seite/i.test(b) ? 1 : 0) - (/page|seite/i.test(a) ? 1 : 0)).slice(0, 4)); else for (const [k, l] of locs.slice(0, 2000).entries()) { add(l, '', 0.5); if (k % 200 === 199) await pause(); }
  }
  // ten pages that begin with the same word (a form for every colleague, a post for every holiday) are not ten times as useful: each one read makes the next one of its kind wait
  const kindOf = (u) => decodeSafe(new URL(u).pathname).toLowerCase().split('/').filter(Boolean).slice(0, 2).map((x) => x.split(/[-_.]/)[0]).join('/');
  const next = () => { let k0 = null, c0 = null, s0 = -Infinity; for (const [k, c] of cand) { if (seen.has(k)) continue; const s = c.s - 1.1 * (kinds.get(c.kind ??= kindOf(c.url)) || 0); if (s > s0) { k0 = k; c0 = c; s0 = s; } } if (!c0) return null; seen.add(k0); kinds.set(c0.kind, (kinds.get(c0.kind) || 0) + 1); return c0; };
  // where six doors were shut and none open, nobody knocks forty times
  const shut = () => !done.length && missed >= 6;
  const one = async () => {
    while (done.length < limit && seen.size < tries && now() - t0 < ms && !shut()) {
      const c = next(); if (!c) return; let r = null; try { r = await read(c.url); } catch (e) { why ||= String(e?.message || e).slice(0, 120); }
      if (!r?.markdown || r.error || r.blocked) { missed++; why ||= r?.blocked ? 'robots.txt of the site does not let a reader in' : String(r?.error || r?.note || 'no text').slice(0, 120); continue; }
      const at = r.final || r.url || c.url; if (!belongs(hostOf(at), sc.host)) continue; const k = keyOf(at); if (done.some((p) => p.k === k)) continue;
      done.push({ k, url: at, title: line(r.title || c.title, 160), markdown: String(r.markdown).slice(0, 120_000) }); for (const l of (r.links || []).slice(0, 200)) add(l.url || l.href, l.text, 0.8);
    }
  };
  // the first page is read alone: its links say where the rest is
  await one(); limit = most; tries = most * 2; await Promise.all(Array.from({ length: FRONTDESK.lanes }, one)); if (!done.length) return { error: `no page of ${sc.host} could be read (${why || 'no text'})` };
  // a stranger's text is taken apart beside the node, with a time limit (node/aside.mjs): a page written to be read for minutes costs its own site the desk, and nobody else a second
  let d; try { d = await digest(done, sc.host); } catch (e) { return { error: `the pages of ${sc.host} could not be read in time${e?.code === 'EBUSY' ? '; many sites are being read just now' : ''}` }; }
  if (!d.passages.length) return { error: `the pages of ${sc.host} hold no text a reader can use` }; return { host: sc.host, at: now(), pages: done.map((p) => ({ url: p.url, title: p.title })), passages: d.passages, contact: d.contact, words: await indexed(d.passages) };
}
// the pages of one site → its passages, without what stands on every page, and how a person is reached. An order to an AI on a page is no answer to anybody
export function digestSite(done, host) {
  const drop = done.length >= 4 ? boilerplate(done) : new Set(), said = new Set(), passages = [];
  for (const [k, p] of done.entries()) for (const x of passagesOf(p.markdown, { page: k, title: p.title, drop, said })) if (passages.length < FRONTDESK.passages && terms(x.text).length > 1 && !wardenOf(x.text).flagged) passages.push({ page: x.page, order: passages.length, heading: x.heading || [], text: x.text, tokens: x.tokens });
  return { passages, contact: contactIn(done, host) };
}

// how a person is reached, as the site itself says it: from its contact page or its imprint, an address of its own domain first
export function contactIn(pages, host) {
  const rankOf = (u) => (/kontakt|contact/i.test(u) ? 2 : /impressum|imprint|legal/i.test(u) ? 1 : 0), order = [...pages].sort((a, b) => rankOf(b.url) - rankOf(a.url)), mails = [], phones = []; let page = null;
  const short = (u) => { try { return new URL(u).pathname.length; } catch { return 999; } }, label = host.split('.').slice(-2)[0];
  for (const p of order) {
    const t = p.markdown, isContact = /kontakt|contact|impressum|imprint/i.test(p.url); if (/kontakt|contact/i.test(p.url) && (!page || short(p.url) < short(page))) page = p.url;
    for (const m of t.matchAll(/[\w.+-]{1,64}@[\w-]{1,63}(?:\.[\w-]{1,63}){1,6}/g)) { const a = m[0].toLowerCase().replace(/\.$/, ''); if (!/\.(?:png|jpe?g|webp|svg|gif)$/.test(a) && !/^(?:datenschutz|privacy|dsb|abuse|noreply|no-reply)@|example\.|sentry/.test(a)) mails.push({ a, s: (a.endsWith(`@${host}`) || a.includes(`@${label}.`) ? 4 : 0) + (isContact ? 2 : 0) + (/^(?:info|kontakt|contact|hallo|hello|service|support|mail|office)@/.test(a) ? 1 : 0) }); if (mails.length > 500) break; }
    if (isContact || p === order[0]) for (const m of t.matchAll(/(?:tel(?:efon)?|phone|fon|mobil|call)[^\d+\n]{0,20}((?:\+|00|0)\d[\d\s()/.-]{6,20}\d)/gi)) phones.push(m[1].replace(/\s+/g, ' ').trim());
  }
  page ||= pages.find((p) => /impressum|imprint/i.test(p.url))?.url || null; const mail = mails.sort((a, b) => b.s - a.s)[0]?.a; return { ...(mail ? { mail } : {}), ...(phones[0] ? { phone: phones[0] } : {}), ...(page ? { page } : {}) };
}

// ---- the words of a site, taken apart once and laid out by word: [passage, times, passage, times …]. A question looks up its few words there and reads no text again (before: 0.2 seconds a question at a large site)
export async function indexed(passages) {
  const at = new Map(), long = new Float64Array(passages.length); let sum = 0;
  for (let i = 0; i < passages.length; i++) {
    const p = passages[i], body = terms(p.text), head = terms(p.heading.join(' ')), tf = new Map(); for (const t of body) tf.set(t, (tf.get(t) || 0) + 1); for (const t of head) tf.set(t, (tf.get(t) || 0) + 2);
    long[i] = body.length + 2 * head.length; sum += long[i]; for (const [t, f] of tf) { const l = at.get(t); if (l) l.push(i, f); else at.set(t, [i, f]); } if (i % 25 === 24) await pause();
  }
  return { at, long, avg: sum / Math.max(1, passages.length) || 1 };
}
// BM25 with the heading's words twice, more for two words of the question side by side and for more of its words: the measure of node/pack.mjs rank, out of the index
function byWords(site, question, most) {
  const q = [...new Set(terms(question))], { at, long, avg } = site.words, N = site.passages.length, s = new Map(), hits = new Map(); if (!q.length) return [];
  const idf = new Map(q.map((t) => { const df = (at.get(t)?.length || 0) / 2; return [t, Math.log(1 + (N - df + 0.5) / (df + 0.5))]; }));
  for (const t of q) { const l = at.get(t); if (l) for (let k = 0; k < l.length; k += 2) { const i = l[k], f = l[k + 1]; s.set(i, (s.get(i) || 0) + idf.get(t) * ((f * 2.2) / (f + 1.2 * (0.25 + (0.75 * long[i]) / avg)))); hits.set(i, (hits.get(i) || 0) + 1); } }
  const cover = (i) => 0.6 + (0.4 * hits.get(i)) / q.length, first = [...s.keys()].sort((a, b) => s.get(b) * cover(b) - s.get(a) * cover(a)).slice(0, most * 2);
  return first.map((i) => { let x = s.get(i); if (hits.get(i) > 1) { const seq = terms(site.passages[i].text), side = new Set(); for (let j = 0; j + 1 < seq.length; j++) side.add(`${seq[j]} ${seq[j + 1]}`); for (let k = 0; k + 1 < q.length; k++) if (side.has(`${q[k]} ${q[k + 1]}`)) x += 0.5 * (idf.get(q[k]) + idf.get(q[k + 1])); } return [x * cover(i), site.passages[i]]; }).sort((a, b) => b[0] - a[0]).slice(0, most).map(([, p]) => p);
}

// ---- the meaning of a passage in one bit for every number of its vector: 128 bytes instead of 4,096, near enough to order the passages of one site
export function signsOf(i8, dims) { const w = dims >> 3, n = Math.floor(i8.length / dims), out = new Uint8Array(n * w); for (let i = 0; i < n; i++) for (let k = 0; k < w * 8; k++) if (i8[i * dims + k] > 0) out[i * w + (k >> 3)] |= 1 << (k & 7); return out; }
const ONES = Uint8Array.from({ length: 256 }, (_, n) => { let c = 0; for (; n; n &= n - 1) c++; return c; });
const byMeaning = (site, qs, signs, most) => { const w = qs.length; return site.passages.map((p, i) => { let d = 0; for (let k = 0, o = i * w; k < w; k++) d += ONES[qs[k] ^ signs[o + k]]; return [d, p]; }).sort((a, b) => a[0] - b[0]).slice(0, most).map(([, p]) => p); };

// ---- which passages speak of the question: the words and the meaning, each with its own order, and the orders together
// one thing, many words: what a visitor calls it and what the page calls it, in the two languages most sites here are written in
const SAME = ['versand lieferung liefern lieferzeit versandkosten zustellung shipping delivery deliver ship dispatch', 'rückgabe retoure retouren widerruf umtausch umtauschen zurückgeben zurücksenden return returns refund exchange rückerstattung', 'öffnungszeiten geöffnet offen öffnen schließen geschlossen uhr opening hours open close closed', 'preis preise kosten kostet eintritt gebühr tarif euro price prices pricing cost costs fee fees much', 'zahlung zahlen bezahlen zahlungsarten kreditkarte paypal rechnung payment pay card invoice', 'termin buchen buchung reservieren reservierung anmelden anmeldung book booking appointment reserve reservation', 'anfahrt adresse standort parken parkplatz parkplätze directions address location parking where', 'garantie gewährleistung defekt kaputt reklamation warranty guarantee broken defective', 'kündigen kündigung kündigungsfrist laufzeit cancel cancellation terminate', 'kontakt telefon anrufen erreichen email contact phone call reach', 'hund hunde haustier tiere dog dogs pet pets', 'kinder kind baby children kids child', 'barrierefrei rollstuhl aufzug accessible wheelchair lift', 'gutschein gutscheine rabatt voucher coupon discount gift', 'größe größen maße size sizes measure fit', 'zutaten allergene vegan glutenfrei ingredients allergens gluten'].map((l) => l.split(' ')), STEMS = SAME.map((l) => new Set(l.flatMap((w) => terms(w))));
export const widened = (q) => { const has = new Set(terms(q)); return SAME.filter((_, i) => [...has].some((w) => STEMS[i].has(w))).flat().join(' '); };
// what is shown where no model answers: at least seven of ten words of the question stand in it, each by itself or by another name of the same thing, and among them the one that is the rarest on this site.
// "May my dog come?" is not answered by a sentence that speaks of everything but dogs
const speaks = (site, q, p) => {
  const l = [...new Set(terms(q))], has = new Set(terms(`${p.heading.join(' ')} ${p.text}`)), n = (w) => (site.words.at.get(w)?.length || 0) / 2, also = (w) => STEMS.filter((g) => g.has(w)).flatMap((g) => [...g]), in1 = (w) => has.has(w) || also(w).some((y) => has.has(y)); if (!l.length) return false;
  const rare = l.map((w) => [w, Math.min(...[w, ...also(w)].map(n).filter((x) => x > 0), Infinity)]).sort((a, b) => a[1] - b[1])[0]; return l.filter(in1).length / l.length >= 0.7 && rare[1] !== Infinity && in1(rare[0]) && l.every((w) => n(w) > 0 || also(w).some((y) => n(y) > 0));
};
// site: what gatherSite gave; qs, signs: the meaning of the question and of the passages (signsOf), where there is one
export function findIn(site, q, { qs = null, signs = null, n = FRONTDESK.shown, tokens = FRONTDESK.tokens } = {}) {
  // (the first places of each order count for much more than the twentieth. Measured on 29 December 2026 with 58 questions to seven real websites and 120 out of our own documents: the right passage stood first
  // 39 and 110 times, before that 33 and 69 times; the model saw it 55 and 117 times)
  const sum = new Map(), put = (p, r, w) => sum.set(p.order, { p, s: (sum.get(p.order)?.s || 0) + w / (3 + r) }), more = widened(q); byWords(site, q, 24).forEach((p, r) => put(p, r, 1)); if (more) byWords(site, more, 16).forEach((p, r) => put(p, r, 0.7));
  if (qs?.length && signs?.length === site.passages.length * qs.length) byMeaning(site, qs, signs, 24).forEach((p, r) => put(p, r, 1));
  // the longest texts of most small sites are the one on data protection and the terms: they speak of every word and answer only who asks for them
  const law = /daten|cookie|privacy|gdpr|dsgvo|tracking|personal data/i.test(q), deal = /agb|bedingung|terms|vertrag|contract|widerruf|recht\b|haftung/i.test(q); for (const x of sum.values()) { const at = String(site.pages[x.p.page]?.url || ''), head = x.p.heading[0] || ''; if (!law && /datenschutz|privacy|cookie/i.test(`${at} ${head}`)) x.s *= 0.35; else if (!deal && /\/(?:[\w-]*agb|terms|tos|widerruf|legal|hausordnung|impressum|imprint)\b/i.test(at)) x.s *= 0.7; }
  // a passage that stands under the very thing ("Öffnungszeiten") a little before one that only speaks of it
  const own = new Set(terms(q)), named = new Set(terms(more)); for (const x of sum.values()) { const l = terms(x.p.heading[x.p.heading.length - 1] || ''); if (l.some((w) => own.has(w))) x.s *= 1.15; else if (l.some((w) => named.has(w))) x.s *= 1.1; }
  const out = []; let used = 0; for (const { p } of [...sum.values()].sort((a, b) => b.s - a.s)) { if (out.length >= n) break; if (used + (p.tokens || 0) > tokens && out.length) continue; out.push(p); used += p.tokens || 0; } return { list: out, best: out.slice(0, 2).find((p) => speaks(site, q, p)) || null };
}

// ---- where the text of a site and its signs lie. dir: a folder beside the state of the node, one file for each site; without one (a proof, a node in memory) the memory everything else lies in.
// What nobody asked for in five weeks goes, and past so many sites the ones untouched the longest
export function siteShelf({ dir = null, kv = null, now = Date.now, days = FRONTDESK.siteDays, most = 10_000, log = () => {} } = {}) {
  const K = (host) => `fd:s:${host}`, F = (host) => { const x = sha(host); return [`${dir}/${x.slice(0, 2)}`, `${x.slice(2, 34)}.json`]; };
  const packed = async (s) => ({ v: 2, host: s.host, at: s.at, contact: s.contact, z: (await press(Buffer.from(JSON.stringify({ pages: s.pages, passages: s.passages.map((p) => [p.page, p.heading, p.text, p.tokens]) })), { level: 7 })).toString('base64'), ...(s.asks ? { asks: s.asks } : {}), ...(s.signs ? { w: s.signs.length / s.passages.length, signs: Buffer.from(s.signs).toString('base64') } : {}) });
  const open = async (x) => { if (x?.v !== 2) return null; const d = JSON.parse((await unpress(Buffer.from(x.z, 'base64'))).toString('utf8')), passages = d.passages.map(([page, heading, text, tokens], order) => ({ page, heading, text, tokens, order })), signs = x.signs ? new Uint8Array(Buffer.from(x.signs, 'base64')) : null; return { host: x.host, at: x.at, contact: x.contact || {}, pages: d.pages, passages, words: await indexed(passages), ...(x.asks ? { asks: x.asks } : {}), ...(signs && signs.length === passages.length * x.w ? { signs } : {}) }; };
  return {
    async get(host) { try { if (!dir) return await open(await kv.get(K(host))); const [d, f] = F(host), x = JSON.parse(await readFile(`${d}/${f}`, 'utf8')); return x.host === host && now() - x.at < days * 86_400_000 ? await open(x) : null; } catch (e) { if (e?.code !== 'ENOENT') log('mare_frontdesk', `shelf ${host}: ${String(e?.message || e).slice(0, 120)}`); return null; } },
    async put(s) { const x = await packed(s); if (!dir) return kv.set(K(s.host), x, days * 86_400); const [d, f] = F(s.host), t = `${d}/${f}.${process.pid}.${Math.random().toString(36).slice(2, 8)}`; await mkdir(d, { recursive: true }); await writeFile(t, JSON.stringify(x), { mode: 0o640 }); await rename(t, `${d}/${f}`); },
    async drop(host) { if (!dir) return kv.set(K(host), null, 1); const [d, f] = F(host); await unlink(`${d}/${f}`).catch(() => {}); },
    async sweep() { if (!dir) return 0; const l = []; for (const d of await readdir(dir).catch(() => [])) for (const f of await readdir(`${dir}/${d}`).catch(() => [])) { const p = `${dir}/${d}/${f}`, t = (await stat(p).catch(() => null))?.mtimeMs; if (t) l.push([p, t]); } l.sort((a, b) => b[1] - a[1]); const old = l.filter(([, t], i) => i >= most || now() - t > days * 86_400_000); for (const [p] of old) await unlink(p).catch(() => {}); return old.length; },
  };
}
