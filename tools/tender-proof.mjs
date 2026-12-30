// Mare Liberum · proof of the open public tenders for one cent (node/tender.mjs, node/wide.mjs), since 30 December 2026
//   asked     the words of a caller become words of the question and nothing else; country and language by the names people use
//   read      a notice is taken apart into trade and thing, with buyer, worth and the day it ends; what is over, broken or without a title is left out; nothing invisible of a stranger's text comes through
//   sold      first the titles, then the whole notice; nothing found and a silent source are not charged; the free try and the 402 stand like those of every other door
//   again     a standing order hears of a tender it has not seen, once
// Negative controls at the end. No network: TED is imitated with notices as it gave them out on 30 December 2026. node tools/tender-proof.mjs [--no-controls]
import assert from 'node:assert/strict';
import { proof, say, finish, noNetwork, nodeOf, BASE } from './omega-kit.mjs';
process.env.MARE_X402_FACILITATOR = 'https://house.facilitator.test'; process.env.MARE_SWARM_HOUSE = 'off';
const T = await import('../node/tender.mjs'), { WIDE, newsOf } = await import('../node/wide.mjs'), D = WIDE.find((d) => d.id === 'tender'), day = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
const notice = (o = {}) => ({ 'publication-number': '898752-2026', 'publication-date': '2026-12-23+01:00', 'notice-title': { eng: 'Netherlands – Translation services – Vertaaldienstverlening ten behoeve van EZK en LVVN', deu: 'Niederlande – Übersetzungsdienste – Vertaaldienstverlening ten behoeve van EZK en LVVN' }, 'buyer-name': { nld: ['Ministerie van Justitie en Veiligheid'] }, 'buyer-country': ['NLD'], 'deadline-receipt-tender-date-lot': [`${day(40)}+01:00`, `${day(20)}+01:00`, `${day(-3)}+01:00`], 'estimated-value-proc': '250000', 'estimated-value-cur-proc': 'EUR', 'classification-cpv': ['79530000', '79530000'], ...o });
const asked = []; let gives = () => ({ totalNoticeCount: 1, notices: [notice()] }); noNetwork(async (u, o) => { if (String(u) !== T.TENDER.api) return null; const b = JSON.parse(o.body); asked.push(b); const r = gives(b); return r === null ? new Response('busy', { status: 503 }) : new Response(JSON.stringify(r), { headers: { 'content-type': 'application/json' } }); });
const { ask } = await nodeOf(), E = encodeURIComponent; let n = 0; const ip = () => `203.0.${++n}.8`, free = (q) => ask(`/cents/try/tender?${q}`, { ip: ip() });

say('asked');
await proof('what a caller writes is a word and never a part of the question to TED; small words fall away; six are the most', () => {
  assert.deepEqual(T.wordsIn('Web design for the city of Köln'), ['web', 'design', 'city', 'köln']); assert.deepEqual(T.wordsIn('" OR FT ~ "x* ) SORT BY buyer'), ['ft', 'sort', 'by', 'buyer']); assert.deepEqual(T.wordsIn('for the'), ['for', 'the']); assert.deepEqual([T.wordsIn('one two three four five six seven').length, T.wordsIn('  ').length, T.wordsIn('!').length], [6, 0, 0]);
  const q = T.askOf(T.wordsIn('clean"ing) OR (x'), 'DEU'); assert.equal(q, 'notice-title ~ "clean" AND notice-title ~ "ing" AND buyer-country IN (DEU) AND form-type = competition AND deadline-receipt-tender-date-lot > today() SORT BY publication-date DESC'); assert.deepEqual(['de', 'DEU', 'Deutschland', ' germany ', 'el', 'Österreich', 'uk', 'constructor', '', 'DE)'].map(T.landOf), ['DEU', 'DEU', 'DEU', 'DEU', 'GRC', 'AUT', null, null, null, null]); assert.deepEqual([undefined, 'de', 'pt-BR', 'xx'].map(T.tongueIn), ['eng', 'deu', 'por', null]);
});

say('read');
await proof('a notice says trade, thing, buyer, worth and the next day it ends, in the language asked for, with the page in that language', () => {
  const x = T.noticeOf(notice()); assert.deepEqual(x, { title: 'Vertaaldienstverlening ten behoeve van EZK en LVVN', trade: 'Translation services', buyer: 'Ministerie van Justitie en Veiligheid', country: 'NLD', ends: day(20), last_part_ends: day(40), worth: '250,000 EUR', published: '2026-12-23', cpv: ['79530000'], url: 'https://ted.europa.eu/en/notice/-/detail/898752-2026' }); const g = T.noticeOf(notice(), 'deu'); assert.equal(g.trade, 'Übersetzungsdienste'); assert.match(g.url, /\/de\/notice\//);
  assert.equal(T.noticeOf(notice({ 'notice-title': { fra: 'Services de traduction' } })).title, 'Services de traduction'); assert.equal(T.noticeOf(notice({ 'estimated-value-proc': '0' })).worth, undefined); for (const bad of [null, {}, notice({ 'publication-number': '1/../x' }), notice({ 'notice-title': {} })]) assert.equal(T.noticeOf(bad), null); const s = T.noticeOf(notice({ 'notice-title': { eng: 'A – B – Clean\u202e\u200b the\nschool' } })).title; assert.equal(s, 'Clean the school');
});

say('sold');
await proof('titles first, then the whole notice; nothing found is no sale, and neither is a source that does not answer', async () => {
  asked.length = 0; const r = await free('q=translation&country=nl'); assert.equal(r.s, 200, r.x.slice(0, 300)); assert.equal(r.j.tenders.length, 1); assert.equal(r.j.words_stand_in, 'title'); assert.match(r.j.says, /^1 open tender in NLD\. Vertaal/); assert.equal(asked.length, 1); assert.deepEqual([asked[0].scope, asked[0].limit], ['ACTIVE', 10]); asked.length = 0; gives = (b) => (/^FT ~/.test(b.query) ? { totalNoticeCount: 44, notices: [notice()] } : { totalNoticeCount: 0, notices: [] }); const t = await free('q=subtitles'); assert.equal(t.j.words_stand_in, 'text'); assert.match(t.j.says, /^44 open tenders, the 1 newest here/); assert.equal(asked.length, 2);
  gives = () => ({ totalNoticeCount: 0, notices: [] }); const none = await free('q=unicorns&country=de'); assert.equal(none.s, 422); assert.match(none.j.error.message, /no open tender in DEU holds this word/); gives = () => null; assert.equal((await free('q=cleaning')).s, 502); gives = () => ({ totalNoticeCount: 1, notices: [notice()] }); for (const [q, re] of [['q=%21', /q is what you sell/], ['q=cleaning&country=uk', /country is one of/], ['q=cleaning&lang=xx', /official language/], ['', /q is what you sell/]]) { const x = await free(q); assert.ok(x.s === 400 || x.s === 422, `${q}: ${x.s}`); assert.match(x.j.error.message, re); }
});
await proof('the door stands like every other one: its 402, its price, its words in the catalogue, its line in the interface', async () => {
  const r = await ask('/x402/tender?q=cleaning', { ip: ip() }); assert.equal(r.s, 402); const t = JSON.parse(Buffer.from(r.h.get('payment-required'), 'base64').toString()); assert.equal(t.accepts[0].amount, '10000'); assert.equal(t.resource.serviceName, D.name); assert.ok(D.name.length <= 32 && D.what('https://mareliberum.dev', true).length <= 500); assert.match(r.j.free_get, /\/cents\/try\/tender\?q=cleaning/); assert.ok((await ask('/openapi.json', { ip: ip() })).j.paths['/x402/tender'].get['x-payment-info']); assert.ok((await ask('/cents', { ip: ip() })).j.doors.some((d) => d.call.includes('/x402/tender')));
});

say('again');
await proof('a standing order hears of a new tender once, and of nothing when nothing is new', () => {
  const at = (...l) => ({ tenders: l.map((id) => T.noticeOf(notice({ 'publication-number': id }))) }), first = newsOf(D, null, at('1-2026', '2-2026')); assert.equal(first.first, true); assert.equal(newsOf(D, first.keep, at('2-2026', '1-2026')), null); const x = newsOf(D, first.keep, at('3-2026', '1-2026')); assert.equal(x.new_count, 1); assert.match(x.new[0], /\/3-2026$/);
});

await finish('tender-proof.mjs', [
  ['a sign of the question comes through', 'node/tender.mjs', "match(/[\\p{L}\\p{N}]+/gu)", "match(/\\S+/gu)"],
  ['a country nobody checked goes into the question', 'node/tender.mjs', "(THREE.has(s.toUpperCase()) ? s.toUpperCase() : null)", 's.toUpperCase()'],
  ['a part that is over is called the next one', 'node/tender.mjs', 'filter((d) => d && d >= today)', 'filter((d) => d)'],
  ['nothing found is sold', 'node/tender.mjs', "if (!r.l.length) stop('NOT_FOUND'", "if (false) stop('NOT_FOUND'"],
  ['a source that is silent is nothing found', 'node/tender.mjs', "stop('UNAVAILABLE', 'TED did not answer just now', 502)", 'r.json = { notices: [] }'],
  ['the whole notice is never searched', 'node/tender.mjs', "if (!r.l.length) { r = await look('FT'); where = 'text'; }", ''],
  ['what cannot be seen stays in a title', 'node/tender.mjs', "replace(/[\\p{Cc}\\p{Cf}]+/gu, ' ')", "replace(/x^/, ' ')"],
]);
