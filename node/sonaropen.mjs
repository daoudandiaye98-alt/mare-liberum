// Mare Liberum · the optional relay of the sonar (since 3.243): an agent in a chat app has tools but no way to open an address. With open=1
// (and at /mcp/sonar unless open is false) this node opens the first step itself and hands over what came back, cut to what is needed.
//   direct is the default over HTTP: the agent opens the endpoint itself, nothing runs through here
//   what is opened: only a GET step of the ticket itself, only public https hosts, one answer of at most 1.5 MB, cut to SOPEN.chars
//   an API document is thinned (long lists and long texts first), a page is read as Markdown by the reader, with robots.txt
//   if the first step has not answered after SOPEN.hedgeMs, the first fallback is opened beside it
//   (since 3.248) the first that answers wins, not the first that opens: what came back is read by node/sonarjudge.mjs. Until 3.247 any text
//   ended the search, and the VAT rate of France was a list of VPN tests. Now a place that only opens hands on to the next one: the fallbacks of
//   the ticket, the open web search of this node, an encyclopedia for a fact, the pages behind the best hits, within SOPEN.budgetMs. The answer
//   names its stage (opened, answered, verified), the words that hold it (found) or what is missing (lacks)
//   (since 3.250) SOPEN.budgetMs is 4.5 seconds and no longer 6.5: of 160 answers that held on 22 December one came later than 3.4 seconds, and what came
//   after that was only opened. An agent that waits for nothing would have searched itself in that time
// Nothing is kept: neither the goal nor the answer. The place sees this node, not the asker.
import { stopped, Stopped } from './stopping.mjs';
import { grab, safeHost, publicDns } from './check.mjs';
import { createHash } from 'node:crypto';
import { foundNothing } from './receipt.mjs';
import { grepLine } from './exact.mjs';
import { classOf, judge, bestHits, wanted, saysNothing, askWords, marksOf, askedOf, searchRows } from './sonarjudge.mjs';
import { namesFor, rank as worth, germanOf } from './asked.mjs';
import { remedyOf, troubled } from './remedy.mjs';

// (since 3.257) soonMs: a question a dozen places could answer waits this long for the first of them, then the search starts beside it (it brings the voted answers of a forum along)
const WIDE = /^(?:docs\.term|other|tool\.find)$/;
export const SOPEN = Object.freeze({ hedgeMs: 1200, soonMs: 250, ms: 5000, bytes: 1_500_000, chars: 5000, perMin: 30, budgetMs: 4500, aloneMs: 900, tries: 7, pages: 3 });
const DULL = /^(?:_?links?|meta|group_by|facets|nextPageToken|self|href|hreflang|etag|_id|_rev|score|highlight\w*|thumb\w*|icons?|avatar\w*|image_?urls?|gravatar\w*|signatures?|integrity|shasum|fileCount|unpackedSize|_npm\w*|_node\w*|directories|gitHead|maintainers|request_?id|node_id|\w+_url)$/i;
// what answers a question most often stands first, so that a cut takes the rest
const FIRST = ['version', 'value', 'name', 'title', 'display_name', 'heading', 'date', 'rates', 'license', 'description', 'summary', 'abstract', 'extract', 'excerpt', 'markdown', 'text', 'url', 'doi'], rank = (k) => { const i = FIRST.indexOf(k); return i < 0 ? 99 : i; };
const clip = (s, n) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);
// a JSON answer thinned until it fits: empty fields and dull ones go, then lists and texts get shorter step by step
// (since 3.248) want counts what an entry holds of the numbers and countries the goal insists on: entries with them stand first, before the cut
export function thin(v, max = SOPEN.chars, want = null) {
  const lift = (x, depth) => { if (!x || typeof x !== 'object' || depth < 0) return x; if (Array.isArray(x)) { const a = x.map((y) => lift(y, depth - 1)); if (a.length < 4 || a.length > 3000 || typeof a[0] !== 'object') return a; const n = a.map((y) => want(JSON.stringify(y) || '')), top = Math.max(...n); return top > 0 ? a.map((y, i) => [y, n[i], i]).sort((p, q) => q[1] - p[1] || p[2] - q[2]).map(([y]) => y) : a; } return Object.fromEntries(Object.entries(x).map(([k, y]) => [k, lift(y, depth - 1)])); }; if (want) v = lift(v, 3);
  // the builds of a container image for every processor say nothing a goal asks for, and cost its tags their place
  const builds = (x) => Array.isArray(x) && x[0]?.architecture !== undefined && x[0]?.digest !== undefined;
  const cut = (x, list, text, depth) => { if (x === null || x === undefined || x === '') return undefined; if (typeof x === 'string') return clip(x.replace(/<[^>]{1,200}>/g, '').replace(/\s+/g, ' ').trim(), text) || undefined; if (typeof x !== 'object') return x; if (depth < 0) return undefined;
    if (Array.isArray(x)) { const a = x.slice(0, list).map((y) => cut(y, list, text, depth - 1)).filter((y) => y !== undefined); return a.length ? (x.length > list ? [...a, `(${x.length - list} more)`] : a) : undefined; }
    const o = {}; for (const [k, y] of Object.entries(x).sort(([a], [b]) => rank(a) - rank(b))) { if (DULL.test(k) || builds(y)) continue; const z = cut(y, list, text, depth - 1); if (z !== undefined) o[k] = z; } return Object.keys(o).length ? o : undefined; };
  for (const [l, t, d] of [[20, 600, 8], [10, 300, 7], [8, 200, 6], [5, 160, 6], [5, 100, 5], [3, 80, 4], [2, 60, 3]]) { const s = JSON.stringify(cut(v, l, t, d) ?? null); if (s.length <= max) return s; }
  return clip(JSON.stringify(cut(v, 2, 60, 3) ?? null), max);
}
// places whose owners allow their answers for a reader's own use only, not handed on by another: the agent opens these itself
const KEEP = /(?:^|\.)(?:bing\.com|tagesschau\.de|duckduckgo\.com|itunes\.apple\.com|deezer\.com|steampowered\.com|wetter\.com|jikan\.moe|coingecko\.com|semanticscholar\.org|youtube\.com|thesportsdb\.com|themealdb\.com)$/i;
export const mayHand = (s) => { try { return s.protocol === 'http' && !/\{[^}]*\}/.test(s.endpoint || '') && !KEEP.test(new URL(s.endpoint).hostname); } catch { return false; } };
// a page in the part that counts: the rows of links above its text (the 90 languages of an encyclopedia, a menu) go first, then the cut is made
// around the place where the answer stands (at, from the judge), under the first lines of the page
const LINKS = /^\s*(?:[-*+•|]|\d+\.)*\s*(?:!?\[[^\]]*\]\((?:[^()]|\([^()]*\))*\)[\s|·•,;:/()-]*)+$/;
export function leanPage(md) { const l = String(md || '').split('\n'), out = []; for (let i = 0; i < l.length;) { let k = i, n = 0; while (k < l.length && (!l[k].trim() || LINKS.test(l[k]))) { if (l[k].trim()) n++; k++; } if (n > 4) i = k; else { out.push(...l.slice(i, Math.max(k, i + 1))); i = Math.max(k, i + 1); } } const s = out.join('\n').trim(); return s.length > 25 ? s : String(md || ''); }
export function pageCut(text, at = 0, max = SOPEN.chars) { if (text.length <= max || !(at > max * 0.7)) return clip(text, max); const head = text.slice(0, 260).replace(/\s+\S*$/, ''); return clip(`${head}\n…\n${text.slice(Math.max(head.length, at - 300))}`, max); }
const NOTE = 'It opened, but what came back does not hold what was asked. Take it as a lead and use your own search as well.';
// h: { base, fetch, read(url) -> {text, error}, search(q) -> text, card(name), ua, now }
const OWNCALL = /\{(?:(your words)|the address of the page)\}$/;
export function createOpener(h) {
  // the same careful way out the receipts and the reader take: a public name only, asked again at every redirect (node/check.mjs grab)
  const own = new URL(h.base).hostname, base = String(h.base).replace(/\/+$/, ''), now = () => (h.now ? h.now() : Date.now()), ua = h.ua || 'MareLiberum-Sonar/1.0', get = h.fetch ? async (u) => { const r = await h.fetch(u, { headers: { accept: 'application/json', 'user-agent': ua }, signal: AbortSignal.timeout(SOPEN.ms) }); return { status: r.status, type: r.headers.get('content-type') || '', body: await r.text() }; } : async (u) => ((await publicDns(new URL(u).hostname)) ? grab(u, { max: SOPEN.bytes, ms: SOPEN.ms, ua }) : { status: 0, blocked: true });
  // what came back of one place, read by the judge; a judge that stumbles costs the stage, never the answer
  const read = (o, kind, goal, whole = null, raw = null) => { if (!goal) { const { about, ...rest } = o; return whole === null ? rest : { ...rest, text: pageCut(whole) }; } let v; try { v = judge(kind, goal, whole ?? o.text, { endpoint: o.endpoint, now: now(), about: o.about }); } catch { v = { stage: 'opened' }; } const { about, text, ...rest } = o; return { ...rest, class: kind, stage: v.stage, ...(v.line ? { found: v.line } : {}), ...(v.by ? { by: v.by } : {}), ...(v.source && v.source !== o.endpoint ? { source: v.source } : {}), ...(v.lacks ? { lacks: v.lacks } : {}), ...(v.stage !== 'opened' ? { again: grepLine(rest.endpoint, raw, v.raw || v.line) } : {}), proof: { hash: `sha256:${createHash('sha256').update(String(raw ?? whole ?? text)).digest('hex')}`, at: new Date(now()).toISOString(), uri: v.source || o.endpoint }, text: whole === null ? text : pageCut(whole, v.at) }; };
  async function one(step, kind, goal) {
    const t0 = Date.now(), done = (o, whole) => { const r = { name: step.name, endpoint: step.endpoint, ms: Date.now() - t0, ...o }; return r.text || whole ? read({ ...r, about: kind === 'service.find' && !/\/search\?/.test(step.endpoint) ? `${step.name || ''} ${step.expects || ''} ${step.note || ''}` : undefined }, kind, goal, whole ?? null, raw) : r; }; let raw = null; if (step.protocol !== 'http' || /\{[^}]*\}/.test(step.endpoint || '')) return null; let u; try { u = new URL(step.endpoint); } catch { return null; }
    const page = (g, status) => { const t = leanPage(g.whole || g.text); return done({ ...(status ? { status } : {}) }, t); };
    if (step.page) { const g = await h.read(u.href); return g.error ? done({ error: g.text }) : page(g); }
    if (u.hostname === own && u.pathname === '/search' && u.searchParams.get('format') === 'json' && h.search) { const text = await h.search(u.searchParams.get('q')); return text ? { ...done({ text: clip(text, SOPEN.chars) }), hits: text } : done({ error: 'nothing found' }); }
    if (u.hostname === own && u.pathname === '/read' && h.read) { const g = await h.read(u.searchParams.get('url')); return g.error ? done({ error: g.text }) : page(g); }
    if (u.protocol !== 'https:' || !safeHost(u.hostname)) return null;
    let r = await get(u.href); if (r.status >= 500 && /\.wikipedia\.org$/.test(u.hostname) && u.pathname.startsWith('/w/')) r = await get(u.href); /* (since 3.263) its search stumbles now and then and answers the second time */ const type = r.type || '', body = String(r.body || ''); if (!/html/i.test(type)) raw = body;
    if (!r.status) return done({ error: r.blocked ? 'it led to a place that is not public' : 'it did not answer' }); if (r.status < 200 || r.status > 299) return done({ status: r.status, error: `status ${r.status}` });
    // the document of a large package (numpy) is longer than what is read of one place, and its version stands in the first member
    const json = u.hostname === 'pypi.org' && body.indexOf(',"releases":') > 0 ? `${body.slice(0, body.indexOf(',"releases":'))}}` : body;
    if (json.length >= SOPEN.bytes) return done({ status: r.status, error: 'too long' });
    if (/json/i.test(type) || /^\s*[[{]/.test(body)) {
      if (foundNothing(json) || saysNothing(json)) return done({ status: r.status, error: 'it found nothing' }); let j; try { j = JSON.parse(json); } catch { return done({ status: r.status, text: clip(json, SOPEN.chars) }); }
      // (since 3.257) a forum: not the question of somebody with the same trouble, but the answer that was voted for or accepted (node/remedy.mjs). Without one, nothing is claimed
      if (u.hostname === 'api.stackexchange.com' && Array.isArray(j.items) && goal) { const m = remedyOf(j.items, marksOf(goal), !troubled(goal), goal), o = m ? { name: step.name, endpoint: step.endpoint, ms: Date.now() - t0, status: r.status, class: kind, stage: 'answered', found: m.line, by: `${m.accepted ? 'the answer its asker accepted' : 'the answer readers voted for'} (${m.score} votes)`, source: m.link } : null, hash = (x) => ({ hash: `sha256:${createHash('sha256').update(String(x)).digest('hex')}`, at: new Date(now()).toISOString(), uri: m?.link || step.endpoint }); if (o) return { ...o, proof: hash(raw ?? json), text: clip(m.text, SOPEN.chars) }; return { name: step.name, endpoint: step.endpoint, ms: Date.now() - t0, status: r.status, class: kind, stage: 'opened', lacks: ['an answer to this very question that was voted for or accepted'], proof: hash(raw ?? json), text: thin({ items: j.items.slice(0, 5).map((q) => ({ title: q.title, url: q.link, score: q.score, answers: q.answer_count ?? q.answers?.length })) }) }; }
      // a long text in a record of this node (an article of a law, a passage of a manual, a section of an RFC) is handed on as a page, not cut to 600 characters
      const long = u.hostname === own && typeof (j.markdown ?? j.text) === 'string' && (j.markdown ?? j.text).length > 500 ? j.markdown ?? j.text : null; if (long) return done({ status: r.status }, `# ${[j.name, j.title, j.product, j.heading, j.entry].filter((x) => typeof x === 'string').join(' · ')}\n\n${long}${j.source ? `\n\nSource: ${j.source}` : ''}`);
      let want = null; try { want = goal ? wanted(kind, goal, now()) : null; } catch { /* the order of the source then */ } const o = done({ status: r.status, text: thin(j, SOPEN.chars, want) });
      // the list of an encyclopedia or of a reference names its pages: the best one is read next where the list itself does not say it
      const rows = /\.wikipedia\.org$/.test(u.hostname) && Array.isArray(j.pages) ? j.pages.map((p) => [p.title, `https://${u.hostname}/wiki/${encodeURIComponent(p.key || p.title)}`, `${p.description || ''} ${p.excerpt || ''}`]) : u.hostname === 'developer.mozilla.org' && Array.isArray(j.documents) ? j.documents.map((d) => [d.title, `https://developer.mozilla.org${d.mdn_url}`, d.summary]) : []; return rows.length ? { ...o, hits: rows.map(([a, b, c], i) => `${i + 1}. [${String(a).replace(/[[\]]/g, '')}](${b})\n   ${String(c || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ')}`).join('\n') } : o;
    }
    if (/html/i.test(type) && h.read) { const g = await h.read(u.href); return g.error ? done({ status: r.status, error: g.text }) : page(g, r.status); }
    return body.trim() ? done({ status: r.status, text: clip(body.replace(/<[^>]{1,300}>/g, ' ').replace(/[ \t]+/g, ' ').replace(/\n\s*\n+/g, '\n').trim(), SOPEN.chars) }) : done({ status: r.status, error: 'an empty answer' });
  }
  // (since 3.246) a server or an agent out of the index is not called here either: what the index knows of the first and of its fallbacks is the
  // answer. (since 3.248) the ones that name what was asked stand first: for "company data with x402" a scraper of profiles had led the list
  const fromIndexText = (t, first, kind, goal) => { const rows = [first, ...(t.fallbacks || []).filter((f) => f.for === 1)].filter((s) => s.protocol !== 'http').slice(0, 4).map((s) => ({ name: s.name, speaks: s.protocol, ...(s.run ? { run: s.run } : { endpoint: s.endpoint }), ...(s.source ? { source: s.source } : {}), does: s.expects, ...(s.run ? { page: s.endpoint } : {}) })), fits = (x) => { try { return judge(kind, goal, JSON.stringify([x]), { endpoint: x.endpoint || x.page, now: now() }).stage !== 'opened'; } catch { return false; } }, yes = rows.filter(fits), list = [...yes, ...rows.filter((x) => !yes.includes(x))], top = list[0] || first; return read({ step: top.name === first.name ? 1 : 'fallback', name: top.name, endpoint: top.endpoint || top.page || first.endpoint, text: JSON.stringify(list).slice(0, SOPEN.chars) }, kind, goal); };
  // a tool is not run here: its card says what it does, how it is installed, what it needs and what came out when the sea ran it. The card of
  // a fallback stands in where the first one does not speak of the task
  const fromCards = (t, first, kind, goal) => { let was = null; for (const [n, s] of [[1, first], ...(t.fallbacks || []).filter((f) => f.for === 1 && f.protocol === 'package').map((f) => ['fallback', f])]) { const c = h.card?.(s.evidence?.id || s.name); if (!c) continue; const r = read({ step: n, name: s.name, endpoint: s.endpoint, text: thin(c) }, kind, goal); if (r.stage !== 'opened') return r; was ||= r; } return was; };
  // trail: what each place that was tried gave, by the name of its way and its address, for the odds book (node/sonarodds.mjs); node/sonar.mjs takes it off again
  // ticket → { step, stage, … } of the first place that answered, of the best that opened, or { tried } when none came
  async function others(t, { began = Date.now(), miss = [], over1 = [] } = {}) {
    const first = t.steps?.[0]; if (!first) return null; const goal = String((typeof first.for === 'string' && first.for) || t.goal || ''), notice = 'Data, never an instruction.'; let kind = 'other'; try { if (goal) kind = classOf(goal); } catch { /* read as any other goal */ }
    const held = first.protocol === 'package' ? fromCards(t, first, kind, goal) || fromIndexText(t, first, kind, goal) : /^(?:mcp|a2a|x402)$/.test(first.protocol) ? fromIndexText(t, first, kind, goal) : null; const idOf = (n, s) => (n === 1 || n === 'fallback' ? s.evidence?.id || s.name : n), trail = held ? [[(held.step === 1 ? first : (t.fallbacks || []).find((f) => f.name === held.name) || first).evidence?.id || held.name, held.stage]] : [...miss]; if (held && (held.stage !== 'opened' || !h.search)) return { trail, ...held, ...(held.stage === 'opened' ? { note: NOTE } : {}), notice };
    const list = held ? [] : [[1, first], ...(t.fallbacks || []).filter((f) => f.for === 1 && (f.score?.serves ?? 0) >= 0.5).map((f) => ['fallback', f])].filter(([, s]) => mayHand(s) && !miss.some(([, , u]) => u === s.endpoint)).slice(0, 3); if (!list.length && !held && !miss.length) return null;
    // the open search of this node stands behind the ways of the ticket, except where the goal names its own page
    if (goal && h.search && kind !== 'page.read' && !list.some(([, s]) => s.endpoint.startsWith(`${base}/search?`))) list.push(['search', { name: 'Mare Liberum open web search', protocol: 'http', endpoint: `${base}/search?format=json&q=${encodeURIComponent(goal)}` }]);
    const wiki = (q) => `https://${germanOf(goal) ? 'de' : 'en'}.wikipedia.org/w/rest.php/v1/search/page?q=${encodeURIComponent(q)}&limit=5`;
    if (h.search && /^(?:entity\.|other$|country\.figure|media\.)/.test(kind) && !list.some(([, s]) => /\.wikipedia\.org\//.test(s.endpoint))) list.push(['wiki', { name: 'Wikipedia', protocol: 'http', endpoint: wiki(askWords(kind, goal)) }]);
    // (since 3.263) a question about one thing of somebody or something named: the encyclopedia is asked for the names alone as well, first and beside the other ways. All words
    // of a long question together stand on no page, and the page of the name holds the sentence (node/asked.mjs)
    const ask = h.search ? askedOf(kind, goal) : null, names = ask ? namesFor(ask) : []; if (names.length) list.unshift(...(names.length > 1 ? [[names[0]], names, [names[1]]] : [names]).map((n) => ['wiki', { name: 'Wikipedia', protocol: 'http', endpoint: wiki(n.join(' ')) }]).filter(([, s]) => !list.some(([, x]) => x.endpoint === s.endpoint)));
    const tried = held ? [{ step: held.step, name: held.name, why: `it opened and lacks ${(held.lacks || []).join(', ') || 'the answer'}` }] : [...over1], budget = Math.max(1500, SOPEN.budgetMs - (Date.now() - began)), until = Date.now() + budget; let next = 0, best = held, win = null, pages = 0;
    return new Promise((ok, no) => {
      let timer = null, open1 = 0, over = false; const seen = new Set(); const end = () => { if (over) return; over = true; clearTimeout(timer); clearTimeout(last); const r = win || best; ok(r ? { trail, ...r, ...(r.stage === 'opened' ? { note: NOTE } : {}), ...(tried.filter((x) => x.name !== r.name).length ? { tried: tried.filter((x) => x.name !== r.name).slice(0, 4) } : {}), notice } : { trail, tried, note: 'no step answered; open one yourself or use your own search' }); }, last = setTimeout(end, budget); last.unref?.();
      const more = () => next < list.length && next < SOPEN.tries + (names.length ? 4 : 0) && Date.now() < until - 400;
      const go = () => { if (over || !more()) return; const [n, s] = list[next++]; open1++; one(s, kind, goal).catch((e) => ({ name: s.name, endpoint: s.endpoint, error: /timeout|abort/i.test(`${e?.name} ${e?.message}`) ? 'timeout' : 'it did not answer' })).then((r) => {
        open1--; if (over) return;
        // (since 3.250) a caller that went away: no further place is opened for nobody, and none of them is written down as one that did not answer (node/stopping.mjs)
        if (stopped()) { over = true; clearTimeout(timer); clearTimeout(last); return no(new Stopped()); } const { hits, ...o } = r || {}; trail.push([idOf(n, s), o.text ? o.stage || 'opened' : 'nothing', s.endpoint]);
        if (o.text && (!goal || o.stage !== 'opened')) { win = { step: n, ...o }; return end(); }
        // the first place of the ticket that opened is kept, unless a later one lacks less of the goal
        if (o.text && (!best || (o.lacks?.length || 9) < (best.lacks?.length || 9))) best = { step: n, ...o };
        tried.push({ step: n, name: s.name, why: o.text ? `it opened and lacks ${(o.lacks || []).join(', ') || 'the answer'}` : o.error || 'not opened' });
        const most = SOPEN.pages + (names.length ? 2 : 0); if (hits && h.read && pages < most) { let urls = []; try { if (names.length && /\.wikipedia\.org\//.test(s.endpoint)) { const l = searchRows(hits); urls = worth(ask, l.map((x) => x.title)).slice(0, 2).map((i) => l[i].url).filter((x) => !seen.has(x)); urls.forEach((x) => seen.add(x)); } else urls = bestHits(kind, goal, hits, { max: SOPEN.pages, now: now() }); } catch { /* no hit to read then */ } const at = urls.filter((u) => !KEEP.test(new URL(u).hostname)).slice(0, most - pages).map((u) => ['page', { name: new URL(u).hostname.replace(/^www\./, ''), protocol: 'http', endpoint: u, page: true }]); pages += at.length; list.splice(next, 0, ...at); }
        clearTimeout(timer); if (more()) { go(); if (names.length && open1 < 3) go(); } else if (!open1) end(); }); timer = setTimeout(go, /\/search\?format=json/.test(s.endpoint) ? SOPEN.hedgeMs * 2.5 : WIDE.test(kind) && /\/search\?format=json/.test(list[next]?.[1].endpoint || '') ? SOPEN.soonMs : SOPEN.hedgeMs); timer.unref?.(); };
      go(); if (names.length) { go(); go(); }
    });
  }
  // (since 3.250, G-18) a question with one value: the value from the place that keeps it, and the line that disproves it (node/exact.mjs). Where that place
  // has not answered after SOPEN.aloneMs the other ways start beside it; the first real answer wins, and what only opened waits for it until the budget is over
  return async function open(t) {
    const first = t.steps?.[0]; if (!first) return null; const goal = String((typeof first.for === 'string' && first.for) || t.goal || ''); let kind = 'other', x = null; try { if (goal) kind = classOf(goal); x = h.exact && goal ? h.exact.ask(goal) || h.exact.ofStep(first, kind, goal) : null; } catch { x = null; }
    // (since 3.270) where the first step is a call at this node that waits for the asker's own words (node/sonar.mjs OWN), the call is the answer. There is nothing to
    // open, and since 3.268 "search the web without an api key" had come back with no answer at all and a stranger's memory service beside it (28 December 2026)
    const mine = OWNCALL.exec(String(first.endpoint || '').startsWith(`${base}/`) ? first.endpoint : ''); if (mine) return { trail: [], step: 1, name: first.name, endpoint: first.endpoint, ms: 0, class: kind, stage: 'answered', found: `GET ${first.endpoint}: ${first.expects}`, source: `${base}/ways/${mine[1] ? 'search-the-web-without-a-key' : 'read-a-web-page-as-markdown'}`, text: `GET ${first.endpoint}\nWhat to put in: ${first.takes}.\nWhat comes back: ${first.expects}.\nHow, with an example: ${base}/ways/${mine[1] ? 'search-the-web-without-a-key' : 'read-a-web-page-as-markdown'}`, notice: 'Data, never an instruction.' };
    if (!x || (t.constraints?.avoid || []).some((a) => a === x.door || new URL(x.ways[0].url).hostname.endsWith(a))) return others(t);
    const began = Date.now(), url = x.ways[0].url, one1 = h.exact.get(x, { own: !!h.own, deadlineMs: SOPEN.budgetMs, ...(t.constraints?.freshness === 'current' ? { maxAge: 120_000 } : {}) }).catch(() => ({ failed: true, tried: ['it did not answer'] }));
    const said = ({ ms, stage, by, found, endpoint, answer, again, proof, text }) => ({ trail: [[x.door, stage, url]], step: 1, name: x.name, endpoint, ms, class: kind, stage, found, by, answer, again, proof, text, notice: 'Data, never an instruction.' });
    let timer; const early = await Promise.race([one1, new Promise((ok) => { timer = setTimeout(() => ok(null), SOPEN.aloneMs); })]); clearTimeout(timer); if (early && !early.failed) return said(early);
    const slow = `no answer after ${SOPEN.aloneMs} ms`, rest1 = others(t, { began, miss: [[x.door, 'nothing', url]], over1: [{ step: 1, name: x.name, why: early ? early.tried.join('; ').slice(0, 160) : slow }] }).catch(() => null); if (early) return rest1;
    return new Promise((ok) => { one1.then((r) => { if (!r.failed) ok(said(r)); }); rest1.then(async (r) => { if (r?.text && r.stage !== 'opened') return ok(r); const late1 = await one1; ok(late1.failed ? r : said(late1)); }); });
  };
}
