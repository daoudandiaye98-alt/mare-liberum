// Mare Liberum · what is known about a store, ground by ground (order OMEGA-24, since 3.250). The verified market gave a store one level, and a
// store nobody had looked at stood beside one that had failed a check. An agent about to spend somebody's money needs the other shape: for each
// thing one can know about a store what was found, where, when, how long that holds, and what it does not prove.
//   grounds    reach · domain · itself · words · price · use · operator · register. Each is `for`, `against`, `nothing_found`, `out_of_date`
//              or `not_looked_at`. What nobody looked at is never counted against a store, and never for it
//   word       'reasons_for_caution', 'nothing_against_it' (at least four grounds looked at) or 'too_little_known'. There is no "safe": a word
//              about a store is no promise, and the highest one still says what it rests on
//   owner      a file on the store's own domain, /.well-known/mare-correction.json, puts the owner's sentence and evidence beside a ground and
//              has the store measured again, at most once a day. It never changes a ground by itself; only a new measurement does. Nothing here
//              can be paid for: the door takes no money and knows no customer
// (since 3.261) operator and register are looked up: the imprint of the shop, and its VAT number at the register of the European Union (node/imprint.mjs). And who asks
// for a shop nobody has looked at waits a few seconds and gets the first look, instead of eight times "nobody has looked yet". What the owner writes is a stranger's text.
import { orders, unseen, leadsInside, WITHHELD } from './untrusted.mjs';
import { grab } from './check.mjs';
import { groundsOf } from './imprint.mjs';
export const WORD = Object.freeze({ path: '/brain/market/word', correct: '/brain/market/correction', file: '/.well-known/mare-correction.json', minAge: 90, need: 4, max: 300, again: 86400,
  holds: Object.freeze({ reach: 7, domain: 365, itself: 30, words: 7, price: 30, use: 30, operator: 90, register: 30 }), waitMs: 7000 });
const DAY = 864e5, day = (t) => (t && Number.isFinite(Date.parse(t)) ? new Date(t).toISOString().slice(0, 10) : null), GROUNDS = Object.keys(WORD.holds);
const HOST = /^(?=.{4,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z][a-z0-9-]{0,61}[a-z0-9]$/;
export const storeHost = (v) => { let h = String(v ?? '').trim().toLowerCase(); try { if (/^https?:\/\//.test(h)) h = new URL(h).hostname; } catch { return null; } h = h.replace(/^www\./, '').replace(/\.$/, ''); return HOST.test(h) && !leadsInside(`https://${h}/`) ? h : null; };

// the grounds, out of the record of the market's checks (node/areas.mjs), the cautions of the deal check (node/storerisk.mjs) and the owner's
// own words; a pure rule: the same facts give the same word
export function wordOf({ host, rec = null, cautions = null, owner = null, runs = null, now = Date.now() }) {
  const g = {}, at = rec?.at || null, age = (t) => (now - Date.parse(t)) / DAY;
  const put = (k, state, says, more = {}) => { const w = more.at || at, old = state !== 'not_looked_at' && w && WORD.holds[k] && age(w) > WORD.holds[k]; g[k] = strip({ is: old ? 'out_of_date' : state, says, source: more.source, looked_at: state === 'not_looked_at' ? undefined : day(w), holds_until: state === 'not_looked_at' || !w ? undefined : day(new Date(Date.parse(w) + WORD.holds[k] * DAY).toISOString()), does_not_prove: more.not }); };
  const none = (k, says, more) => put(k, 'not_looked_at', says, more), home = `https://${host}/`;
  if (!rec) for (const k of ['reach', 'domain', 'itself', 'words', 'use']) none(k, 'nobody has looked yet');
  else {
    const p = rec.page || {}, since = day(rec.age?.since), old = since ? Math.floor((now - Date.parse(since)) / DAY) : null, u = rec.use || {}, w = Number(u.worked) || 0, f = Number(u.failed) || 0;
    if (p.read) put('reach', 'for', 'its home page answers', { source: home, not: 'that an order is ever sent' }); else if (p.why === 'robots.txt') none('reach', 'its robots.txt asks readers to stay out, and that is respected', { source: `${home}robots.txt` }); else put('reach', 'nothing_found', `its home page could not be read${p.status ? ` (status ${p.status})` : ''}`, { source: home, not: 'that the store is gone: it may block programs' });
    if (since == null) put('domain', 'nothing_found', 'no registration date and no early capture found', { source: 'rdap.org, web.archive.org', not: 'that the domain is new' });
    else put('domain', old >= WORD.minAge ? 'for' : 'against', `on the web since ${since} (${old} days)`, { source: rec.age.source === 'rdap' ? `https://rdap.org/domain/${rec.age.of}` : 'web.archive.org', not: old >= WORD.minAge ? 'who runs it today: domains are sold' : 'anything bad: every honest store was new once' });
    if (rec.ucp?.ok) put('itself', 'for', 'a store profile stands on its own domain, so whoever wrote it controls the domain', { source: `${home}.well-known/ucp`, not: 'who that is' }); else put('itself', 'nothing_found', 'no store profile on its own domain', { source: `${home}.well-known/ucp`, not: 'anything bad: most stores have none' });
    if (p.read) put('words', p.ok === false ? 'against' : 'for', p.ok === false ? `its home page speaks to the agent reading it: ${(p.signs || []).slice(0, 3).join(', ')}` : 'its home page holds no text that tries to command an agent', { source: home, not: p.ok === false ? 'intent: such a text can be planted by somebody else' : 'anything about its other pages' }); else none('words', 'its home page was not read');
    if (w || f) put('use', f > Math.max(1, w / 2) ? 'against' : 'for', `agents reported ${w} worked and ${f} failed`, { source: '/brain/market', not: `much: ${w + f} report${w + f === 1 ? '' : 's'}` }); else put('use', 'nothing_found', 'no agent has reported on it', { source: '/brain/market', not: 'anything either way' });
  }
  const c = (cautions || []).filter((x) => x?.at).sort((a, b) => String(b.at).localeCompare(String(a.at)));
  if (cautions == null || !cautions.length) none('price', 'no product page of it was checked here lately'); else if (c.some((x) => x.signals?.length)) { const x = c.find((y) => y.signals?.length); put('price', 'against', x.signals.map((s) => s.says || s.code).join('; ').slice(0, 300), { at: x.at, source: x.source, not: 'a fake: a caution, seen on one product page' }); } else put('price', 'for', `${c.length} product page${c.length > 1 ? 's' : ''} checked, no caution about brand or price`, { at: c[0].at, source: c[0].source, not: 'the other products' });
  { const o = groundsOf(runs, host), lay = (k, [state, says, more]) => (state === 'not_looked_at' ? none(k, says, more) : put(k, state, says, more)), own = o.operator[0] === 'not_looked_at' && owner?.operator?.name ? owner.operator : null;
    if (own) { put('operator', 'nothing_found', `the store names itself: ${[own.name, own.country].filter(Boolean).join(', ')}`, { at: owner.at, source: `https://${host}${WORD.file}`, not: 'that it is true: nobody compared it with a register' }); g.operator.is = g.operator.is === 'out_of_date' ? 'out_of_date' : 'said_by_owner'; } else lay('operator', o.operator);
    lay('register', own?.number ? [o.register[0], `${o.register[1]}; the store gives this number to look up: ${own.number}`, o.register[2]] : o.register); }
  for (const x of owner?.corrections || []) if (g[x.about]) g[x.about].owner_says = strip({ text: x.says, evidence: x.evidence, at: day(owner.at) });
  const v = Object.entries(g), against = v.filter(([, x]) => x.is === 'against').map(([k]) => k), looked = v.filter(([, x]) => ['for', 'against', 'nothing_found'].includes(x.is)).map(([k]) => k), good = v.filter(([, x]) => x.is === 'for').map(([k]) => k);
  // a young domain alone is no reason: it says so itself. Beside anything else against the store, or when it names nobody and nothing else is known, it is
  // (since 3.261) beside an imprint that was looked for and not found it is one, too: a shop a few weeks old that does not say who it is. And that a page answers and is polite alone says nothing
  const strong = against.filter((k) => k !== 'domain'), hidden = g.domain.is === 'against' && g.operator.is === 'nothing_found' && g.register.is !== 'for', caution = strong.length > 0 || hidden || (against.length > 0 && good.length < 2), word = caution ? 'reasons_for_caution' : looked.length >= WORD.need && good.length >= 2 && good.some((k) => k !== 'reach' && k !== 'words') ? 'nothing_against_it' : 'too_little_known';
  return strip({ store: host, word, because: caution ? [...against, ...(hidden ? ['operator'] : [])] : word === 'nothing_against_it' ? good : undefined, looked_at: `${looked.length} of ${v.length}`, not_looked_at: v.filter(([, x]) => x.is === 'not_looked_at' || x.is === 'out_of_date').map(([k]) => k), grounds: g, never: 'This is no promise that a store is safe, and no verdict on the people behind it. It is what was found, where and when.' });
}
function strip(o) { for (const k of Object.keys(o)) if (o[k] === undefined || o[k] === null) delete o[k]; return o; }

// the owner's file: at most eight sentences about grounds, each with a public address as evidence; and the operator's own statement
export function readCorrection(j) {
  if (!j || typeof j !== 'object' || Array.isArray(j)) return null;
  const line = (v, n = WORD.max) => { if (typeof v !== 'string') return undefined; const t = unseen(v).replace(/\s+/g, ' ').trim().slice(0, n); return !t ? undefined : orders(t) ? WITHHELD : t; }, link = (v) => { try { const u = new URL(String(v)); return u.protocol === 'https:' && !u.username && !u.password && storeHost(u.hostname) ? u.href.slice(0, 500) : undefined; } catch { return undefined; } };
  const corrections = (Array.isArray(j.corrections) ? j.corrections : []).slice(0, 8).map((x) => ({ about: GROUNDS.includes(x?.about) ? x.about : null, says: line(x?.says), evidence: link(x?.evidence) })).filter((x) => x.about && x.says).map(strip);
  const o = j.operator && typeof j.operator === 'object' ? strip({ name: line(j.operator.name, 120), country: line(j.operator.country, 60), number: line(j.operator.number, 60) }) : null;
  return corrections.length || o?.name ? strip({ corrections, operator: o?.name ? o : undefined }) : null;
}

// kv; get(url) → { status, body } through the egress gate; measure(host) → a fresh record of the market's checks; record(host) → the kept one;
// cautionsOf(host) → [{ at, source, signals }] of deal checks
export function createStoreWord({ kv, now = () => Date.now(), get = (u) => grab(u, { max: 20_000, ms: 6000 }), measure, record = (h) => kv.get(`market:s:${h}`), cautionsOf = async () => [], runsBy = null }) {
  const keep = (h) => `market:c:${h}`, iso = () => new Date(now()).toISOString(), facts = async (h, wait = 0) => { const [rec, cautions, owner, runs] = await Promise.all([looked(h, wait), cautionsOf(h).catch(() => []), kv.get(keep(h)), runsBy ? runsBy.whoRuns(h, { wait }).catch(() => null) : null]); return { host: h, rec, cautions, owner, runs, now: now() }; };
  // a shop nobody has looked at is looked at now, a few at a time; who asks waits for it, but never longer than `wait`
  const going = new Set(); async function looked(h, wait) { const rec = await record(h); if (rec?.at || !wait || !measure) return rec; if (!going.has(h) && going.size < 6) { going.add(h); const run = Promise.resolve(measure(h)).catch(() => null).finally(() => going.delete(h)); await Promise.race([run, new Promise((ok) => { setTimeout(ok, wait).unref?.(); })]); } return record(h); }
  return {
    async word(h, { wait = 0 } = {}) { const f = await facts(h, wait), o = wordOf(f); if (f.owner?.outcome) o.last_correction = f.owner.outcome; return o; },
    // the owner has put the file there and says so (or anybody else does: only what stands on the domain counts)
    async correct(h) {
      const was = await kv.get(keep(h)); if (was?.tried && now() - was.tried < WORD.again * 1000) return { error: { code: 'TOO_SOON', message: 'this store was measured again within the last 24 hours; the next time counts from then', again_at: new Date(was.tried + WORD.again * 1000).toISOString() } };
      await kv.setNow?.(keep(h), { ...(was || {}), tried: now() }, 400 * 86400); let said = null, status = 0; try { const r = await get(`https://${h}${WORD.file}`); status = r?.status || 0; const where = storeHost(r?.url || h); if (status === 200 && (where === h) && String(r.body || '').length <= 20_000) said = readCorrection(JSON.parse(r.body)); } catch {}
      if (!said) { await kv.set(keep(h), { ...(was || {}), tried: now() }, 400 * 86400); return { error: { code: 'NO_FILE', message: `no readable correction at https://${h}${WORD.file} (status ${status}). It is JSON on your own domain: ${JSON.stringify(EXAMPLE)}` } }; }
      const before = wordOf(await facts(h)); let measured = true; try { const r = await measure(h); if (!r?.at) measured = false; } catch { measured = false; } const owner = { ...said, at: iso(), tried: now() };
      await kv.set(keep(h), owner, 400 * 86400); const f = await facts(h), after = wordOf(f), changed = GROUNDS.filter((k) => before.grounds[k].is !== after.grounds[k].is && k !== 'operator').map((k) => ({ ground: k, was: before.grounds[k].is, is: after.grounds[k].is }));
      const outcome = strip({ at: owner.at, measured_again: measured, changed, word: before.word === after.word ? undefined : { was: before.word, is: after.word }, says: !measured ? 'the owner\'s words stand beside the grounds; the store could not be measured again now' : changed.length ? 'measured again, and it came out differently' : 'measured again, and it came out the same; the owner\'s words stand beside it' }); await kv.set(keep(h), { ...owner, outcome }, 400 * 86400);
      return { ...after, last_correction: outcome };
    },
  };
}
export const EXAMPLE = Object.freeze({ corrections: [{ about: 'domain', says: 'We moved here from old-name.example in May 2026.', evidence: 'https://old-name.example/we-have-moved' }], operator: { name: 'Example Trading GmbH', country: 'DE', number: 'HRB 12345 Berlin' } });

// the two doors: GET /brain/market/word?host=… and POST /brain/market/correction { host }. asked() has the market count the call and queue a
// store nobody looked at yet (its own limit of calls)
export async function storeWordAnswer(path, { words, method, a = {}, asked = async () => {}, base = '' }) {
  const p = path.replace(/\.json$/, ''); if (p !== WORD.path && p !== WORD.correct) return null; const bad = (code, message, status = 400) => ({ status, body: { error: { code, message } } });
  const h = storeHost(a.host ?? a.store); if (!h) return bad('INVALID_ARGUMENT', `give a store by its domain: ${base}${WORD.path}?host=shop.example.com`);
  if (p === WORD.correct) { if (method !== 'POST') return bad('METHOD_NOT_ALLOWED', `POST ${base}${WORD.correct} { "host": "${h}" } once your correction stands at https://${h}${WORD.file}. It costs nothing, and no payment changes a word.`, 405); await asked(h); const r = await words.correct(h); return { status: r.error ? (r.error.code === 'TOO_SOON' ? 429 : 404) : 200, body: r }; }
  if (method !== 'GET' && method !== 'HEAD') return bad('METHOD_NOT_ALLOWED', `GET ${base}${WORD.path}?host=${h}`, 405); await asked(h); const r = await words.word(h, { wait: /^(?:0|no|false)$/i.test(String(a.wait ?? '')) ? 0 : WORD.waitMs });
  return { status: 200, body: { ...r, ...(r.word === 'nothing_against_it' ? {} : { before_you_pay: 'Do not pay on this word alone: ask your person, or pay in a way that can be taken back.' }), owner: `Is something wrong? The owner puts it right on the store's own domain (${WORD.file}) and calls POST ${base}${WORD.correct}; free, and no payment changes a word.` } };
}

// the word as one line for a person: what was found, what was not looked at, and that nothing here is a promise
const SAYS = { reasons_for_caution: 'reasons for caution', nothing_against_it: 'nothing found against it', too_little_known: 'too little known to say' }, ORDER = ['register', 'operator', 'domain', 'words', 'price', 'use', 'itself', 'reach'];
export function sayWord(w) { const g = w.grounds, got = ORDER.filter((k) => g[k] && ['for', 'against'].includes(g[k].is)), bad = got.filter((k) => g[k].is === 'against'), good = got.filter((k) => g[k].is === 'for' && !['itself', 'reach'].includes(k)).slice(0, 4), un = ORDER.filter((k) => g[k]?.is === 'nothing_found' && ['register', 'operator', 'domain'].includes(k)); const s = [...bad.map((k) => `against it: ${g[k].says}`), ...good.map((k) => g[k].says), ...un.map((k) => g[k].says)]; return `${w.store}: ${SAYS[w.word]} (${w.looked_at} grounds looked at)${s.length ? `. ${s.map((x) => x[0].toUpperCase() + x.slice(1)).join('. ')}` : ''}. This is no promise that it is safe.`; }
// "is snocks.com legit", "ist die Seite ooia.de seriös", "example-shop.com scam?" → the domain, or null: a question about trust that names exactly one address and nothing else
const TRUST = /(?<![\p{L}\p{N}])(?:legit|legitimate|scam|scams|scammy|trustworthy|trusted|trust|fraud|fraudulent|fake|reliable|safe|real|genuine|seriös\p{L}*|betrug\p{L}*|fakeshop|vertrauenswürdig\p{L}*|abzocke|echt|sicher|fiable|arnaque|fiables?|estafa|confiable|fiable|truffa|affidabile)(?![\p{L}\p{N}])/iu, SMALLTALK = /^(?:is|are|the|a|an|this|that|it|to|can|i|we|you|buy|buying|order|from|on|at|in|shop|store|online|website|site|web|page|webshop|onlineshop|or|and|not|for|of|safe|does|do|my|should|ist|sind|der|die|das|den|dem|ein|eine|einen|man|ich|kann|bei|bestellen|kaufen|einkaufen|seite|laden|händler|oder|und|kein|keine|est|le|la|les|un|une|site|ce|cet|es|una|el|tienda|boutique|company|seller|business|how|who|runs|behind|reviews?|check|please|really|actually|wirklich|wer|steckt|dahinter|hinter)$/iu;
export function trustAsk(text) { const t = String(text || '').slice(0, 200), all = [...t.matchAll(/(?<![\w@.-])(?:https?:\/\/)?((?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24})(?:\/\S*)?(?![\w-])/giu)]; if (all.length !== 1) return null; const h = storeHost(all[0][1]); if (!h || /\.(?:js|py|md|ts|json|html?|txt|sh|yml|yaml|css|php|zip|exe|pdf)$/.test(h)) return null; const rest = t.replace(all[0][0], ' ').match(/[\p{L}\p{N}'’-]+/gu) || []; return TRUST.test(t.replace(all[0][0], ' ')) || /(?<!\p{L})(?:who (?:runs|is behind)|wer (?:steckt hinter|betreibt))(?!\p{L})/iu.test(t) ? (rest.every((w) => SMALLTALK.test(w) || TRUST.test(w)|| /^(?:betreibt|legit)$/i.test(w)) ? h : null) : null; }
