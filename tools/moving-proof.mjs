// Proof of what the second comparison of 24 December 2026 found missing (since 3.260, docs/omega2/comparison.md; node/feasts.mjs, node/headers.mjs, node/cve.mjs, cveAsk in node/exact.mjs):
// "Fronleichnam 2027 date", "HTTP header Retry-After values" and "first fixed version of CVE-…" got nothing, or four thousand signs of JSON; "… name reason", "… latest", "… last census"
// spoilt questions the sea could answer.
//   days     every day that hangs on a rule is the day an independent list names (date.nager.at, read on 24 December 2026), five years long; "next" is the one that is not over
//   headers  each header is one the registry of the IANA knows, and the document named beside it is the one the registry names
//   holes    a record of the CVE programme becomes one sentence: mended in, how bad, what; where the record names no mended version that is said, and the packages come from OSV
//   idle     a word that asks for nothing does not spoil a question; one that asks for something else does
// Runs without the network: node tools/moving-proof.mjs   (exit code 1 when a proof or a control fails)
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { proof, say, finish, noNetwork, nodeOf, ROOT } from './omega-kit.mjs';
const read = (f) => JSON.parse(readFileSync(join(ROOT, 'tools/fixtures/holes', f), 'utf8')), RECORDS = read('records.json'), DAYS = read('holidays.json'), REGISTRY = read('headers.json'), GHSA = read('osv.json');
const calls = [], J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json' } }), place = (u) => { calls.push(u); const c = /^https:\/\/cveawg\.mitre\.org\/api\/cve\/(CVE-[\d-]+)$/.exec(u)?.[1]; if (c) return RECORDS[c] ? J(RECORDS[c]) : J({ error: 'CVE_RECORD_DNE' }, 404); if (u === `https://api.osv.dev/v1/vulns/${GHSA.id}`) return J(GHSA); if (u === 'https://api.osv.dev/v1/vulns/CVE-2025-55182') return J({ id: 'CVE-2025-55182', aliases: [GHSA.id], affected: [{ ranges: [{ type: 'GIT', events: [{ introduced: '0' }, { fixed: 'abc' }] }] }] }); return /api\.osv\.dev/.test(u) ? J({ message: 'no' }, 404) : null; }; noNetwork(place);
const { feastsIn, FEASTS, orthodoxEaster, nth } = await import('../node/feasts.mjs'), { HEADERS } = await import('../node/headers.mjs'), { readCve, sayCve, packagesOf } = await import('../node/cve.mjs'), { ask, createExact } = await import('../node/exact.mjs'), { createKnown, KNOWN } = await import('../node/known.mjs');
const T = JSON.parse(readFileSync(join(ROOT, KNOWN.file), 'utf8')), at = (iso) => { const k = createKnown({ tables: { ...T, at: iso }, now: () => Date.parse(iso), pause: false }); return k.ready().then(() => k); }, known = await at('2026-12-24T10:00:00Z');

say('days');
await proof('twelve kinds of days, five years: each is the day the independent list names; the Orthodox Easter is that of the churches', () => {
  let n = 0; for (const y of [2026, 2027, 2028, 2029, 2030]) for (const f of feastsIn(y)) if (f.cc) { assert.equal(f.date, DAYS[`${f.cc}:${y}`][f.listed], `${f.id} ${f.listed}`); n++; } assert.equal(n, 60);
  assert.deepEqual([2024, 2025, 2026, 2027, 2028].map((y) => new Date(orthodoxEaster(y)).toISOString().slice(0, 10)), ['2024-05-05', '2025-04-20', '2026-04-12', '2027-05-02', '2028-04-16']); assert.equal(new Date(nth(2027, 5, 1, -1)).toISOString().slice(0, 10), '2027-05-31');
  const adv = feastsIn(2027).filter((f) => /advent/.test(f.id)).map((f) => f.date); assert.deepEqual(adv, ['2027-11-28', '2027-12-05', '2027-12-12', '2027-12-19']); for (const f of feastsIn(2027)) assert.match(f.a, new RegExp(`\\(${f.date}\\)`)); assert.ok(Object.keys(FEASTS).length > 30);
});
await proof('asked as people ask, in any of the four languages, the words of one beside the name of another', () => {
  const want = { 'feast:corpus-christi:2027': ['Fronleichnam 2027 date', 'date of Corpus Christi 2027', 'Fête-Dieu 2027', 'wann ist Fronleichnam 2027?'], 'feast:easter:2028': ['when is Easter 2028', 'Ostern 2028 Datum', 'Pâques 2028'], 'feast:good-friday:2027': ['Good Friday 2027', 'Karfreitag 2027'], 'feast:mothers-day:2027': ["Mother's Day 2027", 'Muttertag 2027'], 'feast:black-friday:2027': ['when is Black Friday 2027'], 'feast:repentance-day:2027': ['Buß- und Bettag 2027', 'Buss- und Bettag 2027'], 'feast:first-advent:2027': ['1. Advent 2027', 'first Sunday of Advent 2027'] };
  for (const [id, l] of Object.entries(want)) for (const q of l) { const r = known.find(q); assert.equal(r?.id, id, q); assert.equal(known.hitOf(r), 'exact_hit'); } assert.match(known.find('Vatertag 2027').a, /2027-05-06/);
  for (const q of ['when does Ramadan start 2027', 'Easter 2027 school holidays Bavaria', 'why is Easter not on the same date', 'Black Friday 2027 deals', 'Easter 1950']) assert.equal(known.find(q), null, q);
});
await proof('without a year it is the next one, and on the day after it the row is old', async () => {
  assert.equal(known.find('when is Easter').a.match(/\(([\d-]+)\)/)[1], '2027-03-28'); const eve = await at('2027-03-28T08:00:00Z'); assert.match(eve.find('when is Easter').a, /2027-03-28/); assert.equal(eve.hitOf(eve.find('next Easter')), 'exact_hit');
  const after = createKnown({ tables: { ...T, at: '2027-03-27T00:00:00Z' }, now: () => Date.parse('2027-03-29T01:00:00Z'), pause: false }); await after.ready(); assert.equal(after.hitOf(after.find('when is Easter')), 'stale'); assert.equal(after.hitOf(after.find('Easter 2027')), 'exact_hit'); assert.match((await at('2027-03-29T08:00:00Z')).find('when is Easter').a, /2028-04-16/);
});

say('headers');
await proof('every header stands in the registry, and its document is the one the registry names', () => { for (const [n, [holds, what, u, doc]] of Object.entries(HEADERS)) { const reg = REGISTRY[n]; assert.ok(reg, n); assert.ok(holds.length > 3 && what.length > 5, n); assert.match(u, /^https:\/\//); const rfc = /RFC (\d+)/.exec(doc)?.[1]; assert.ok(rfc ? reg.includes(`RFC ${rfc}`) || reg.includes(`rfc${rfc}bis`) : reg.includes(doc.split(', ')[1]), `${n}: ${doc} / ${reg}`); if (rfc) assert.ok(u.includes(`rfc${rfc}#section-${/section ([\d.]+)/.exec(doc)[1]}`), n); } assert.equal(Object.keys(HEADERS).length, 52); });
await proof('asked for by name; a plain word such as "host" or "date" is a header only where that is said', () => {
  for (const [q, n] of [['HTTP header Retry-After values', 'retry-after'], ['Retry-After header seconds or date', 'retry-after'], ['cache-control directives', 'cache-control'], ['what does the Vary header mean', 'vary'], ['X-Frame-Options values', 'x-frame-options'], ['Access-Control-Allow-Origin header', 'access-control-allow-origin'], ['date header', 'date'], ['Set-Cookie header syntax', 'set-cookie']]) assert.equal(known.find(q)?.id, `header:${n}`, q);
  assert.match(known.find('Retry-After header').a, /whole number of seconds/); for (const q of ['host values', 'date format', 'server', 'range syntax', 'link example', 'python requests set retry-after header']) assert.ok(!/^header:/.test(known.find(q)?.id || ''), q);
});

say('holes');
const S = (id, want) => sayCve(readCve(RECORDS[id]), want);
await proof('four ways a record names the mended version, and one in which it names none: that is said and not guessed', () => {
  assert.match(S('CVE-2024-4577', 'fixed'), /^PHP Group PHP: fixed in 8\.1\.29, 8\.2\.20, 8\.3\.8\./); assert.match(S('CVE-2025-29927', 'fixed'), /next\.js: fixed in 12\.3\.5, 13\.5\.9, 14\.2\.25, 15\.2\.3\./); assert.match(S('CVE-2021-44228', 'fixed'), /fixed in 2\.3\.1, 2\.12\.2, 2\.15\.0/); assert.match(S('CVE-2023-4863', 'fixed'), /Google Chrome: fixed in 116\.0\.5845\.187; Google libwebp: fixed in 1\.3\.2/);
  assert.match(S('CVE-2024-6387', 'fixed'), /affected 8\.5p1 to 9\.7p1; the record does not name the fixed version/); assert.match(S('CVE-2025-55182', 'fixed'), /webpack, Meta react-server-dom-turbopack, Meta react-server-dom-parcel: affected 19\.0\.0, 19\.1\.0 to 19\.1\.1, 19\.2\.0; the record does not name/); assert.match(S('CVE-2022-22965', 'fixed'), /prior to 5\.3\.18\+, 5\.2\.x prior to 5\.2\.20\+/); assert.match(S('CVE-2014-0160', 'fixed'), /text says OpenSSL 1\.0\.1 before 1\.0\.1g/);
  for (const id of Object.keys(RECORDS)) for (const w of ['fixed', 'severity', 'affected', 'about']) { const s = S(id, w); assert.ok(s.length > 20 && s.length < 600, `${id} ${w} ${s.length}`); assert.doesNotMatch(s, /undefined|\[object|\bNaN\b/); }
});
await proof('how bad: the score with its scale; exploited where CISA says so; a rejected number is called rejected; a record without versions of anything says so', () => {
  assert.match(S('CVE-2024-3094', 'severity'), /^critical 10 \(CVSS 3\.1\)/); assert.match(S('CVE-2021-44228', 'about'), /Known to be exploited \(CISA\)/); assert.doesNotMatch(S('CVE-2024-3094', 'about'), /exploited \(CISA\)/);
  assert.match(sayCve(readCve({ cveMetadata: { cveId: 'CVE-2099-0001', state: 'REJECTED' }, containers: { cna: { rejectedReasons: [{ lang: 'en', value: 'a duplicate' }] } } })), /was rejected: a duplicate/); assert.match(sayCve(readCve({ cveMetadata: { cveId: 'CVE-2099-0002', state: 'PUBLISHED' }, containers: { cna: { affected: [{ vendor: 'n/a', product: 'n/a', versions: [{ version: 'n/a', status: 'affected' }] }], descriptions: [{ lang: 'en', value: 'Something.' }] } } }), 'fixed'), /^the record names no versions/); assert.equal(readCve({}), null);
});
await proof('the questions: fixed, severity, affected or what it is; two numbers, a way in, a distribution and a scanner are another question', () => {
  for (const [q, k] of [['first fixed version of CVE-2025-29927', 'fixed'], ['in which version is CVE-2025-29927 fixed next.js', 'fixed'], ['In welcher Version wurde CVE-2024-4577 behoben?', 'fixed'], ['how bad is CVE-2024-3094', 'severity'], ['CVSS score CVE-2021-44228', 'severity'], ['cve-2021-44228', 'about'], ['what does CVE-2021-44228 mean', 'about'], ['which versions are affected by CVE-2024-6387', 'affected']]) { const x = ask(q); assert.equal(x?.id, `cve.${k}`, q); }
  for (const q of ['exploit for CVE-2021-44228', 'is CVE-2023-4863 fixed in debian', 'how to detect CVE-2021-44228 in my logs', 'CVE-2021-44228 vs CVE-2021-45046 fixed version', 'CVE-2021-44228 workaround without upgrade', 'exploit CVE-2021-44228 before fixed version', 'who fixed CVE-2021-44228', 'latest log4j cve']) assert.ok(!/^cve\./.test(ask(q)?.id || ''), q);
});
await proof('read at its place: the value with a line that checks it; the mended packages come from OSV in two steps, and only where the record names none', async () => {
  const e = createExact({ fetch: async (u) => place(String(u)) || J({}, 404) }), get = (q) => e.get(e.ask(q)); calls.length = 0; const a = await get('CVE-2025-29927 fixed version'); assert.equal(a.stage, 'verified'); assert.match(a.found, /15\.2\.3/); assert.equal(calls.filter((u) => /osv/.test(u)).length, 0); assert.match(a.again, /affected\[0\]\.versions\[0\]\.version/); assert.equal(a.proof.check.equals, '>= 11.1.4, < 12.3.5');
  const b = await get('CVE-2025-55182 fixed version'); assert.match(b.found, /fixed by package, GHSA-fv66-9v8q-g76r: react-server-dom-webpack \(npm\) 19\.0\.1, 19\.1\.2, 19\.2\.1/); assert.equal(calls.filter((u) => /osv/.test(u)).length, 2); assert.equal(packagesOf({ affected: [{ ranges: [{ type: 'GIT', events: [{ fixed: 'abc' }] }] }] }), null);
  const c = await get('CVE-2024-6387 fixed version'); assert.match(c.found, /does not name the fixed version/); assert.doesNotMatch(c.found, /fixed by package/); assert.equal((await get('CVE-2031-9999 fixed version')).failed, true);
});

say('idle');
await proof('a word that asks for nothing is left out once; one that asks for something else still spoils the question', () => {
  for (const [q, id] of [['population of Nigeria exact figure with source', 'wb:NG:SP.POP.TOTL'], ['official capital of Mali', 'wb:ML:capital'], ['minimum wage Germany 2027 official source', 'wage:DE:2027'], ['HTTP status code 429 details', 'http:429']]) assert.equal(known.find(q)?.id, id, q);
  for (const q of ['official language of Mali', 'exact source', 'facts', 'population of Nigeria by state', 'capital of Mali history']) assert.equal(known.find(q), null, q);
  for (const [q, id] of [['Welcher Port wird für HTTPS verwendet', 'port:https'], ['https port', 'port:https'], ['default port of http', 'port:http'], ['which port does HTTPS use by default', 'port:https']]) assert.equal(known.find(q)?.id, id, q); assert.equal(known.find('http port redirect to https'), null);
  assert.equal(ask('PostgreSQL error code 57014 name reason')?.key, 'pg:57014'); assert.equal(ask('ECB reference rate EUR CHF latest')?.key, 'fx:EUR:CHF:1:latest'); const c = ask('population of Kigali last census'); assert.equal(c?.key, 'wd:place.population:en:kigali:census'); assert.equal(ask('population of Kigali')?.key, 'wd:place.population:en:kigali'); assert.equal(ask('who is the CEO of Siemens')?.id, 'org.ceo'); assert.equal(ask('who is the CEO of Siemens last census'), null);
});
await proof('through the doors: the day, the header and the hole are answers, not leads; two tables more to read', async () => {
  const sea = await nodeOf({ cfg: { known } }), q = async (t) => (await sea.ask(`/brain?fmt=beside&q=${encodeURIComponent(t)}`)).j; assert.match((await q('Fronleichnam 2027 date')).answer, /2027-05-27/); assert.match((await q('HTTP header Retry-After values')).answer, /whole number of seconds/);
  const h = (await sea.ask('/api/v1/sonar?open=1&goal=first+fixed+version+of+CVE-2025-29927')).j; assert.match(h.opened.found, /fixed in 12\.3\.5, 13\.5\.9, 14\.2\.25, 15\.2\.3/); assert.equal(h.opened.stage, 'verified');
  const d = (await sea.ask('/facts/moving-days.json')).j; assert.equal(d.count, Object.keys(FEASTS).length * 4); assert.equal(d.rows.find((r) => r.id === 'feast:easter:2027').value, '2027-03-28'); assert.equal((await sea.ask('/facts/http-headers.json')).j.count, 52); for (const [p, to] of [['/easter', 'moving-days'], ['/http-headers', 'http-headers']]) { const r = await sea.ask(p, { accept: 'text/html' }); assert.ok(r.s === 200 || r.h.get('location')?.endsWith(to), p); }
});

await finish('moving-proof.mjs', [
  ['the full moon comes a day late', 'node/feasts.mjs', '(19 * a + b - d - g + 15) % 30', '(19 * a + b - d - g + 22) % 30'],
  ['the last Monday is the first', 'node/feasts.mjs', '7 * (-n - 1)) * D', '7 * (-n)) * D'],
  ['yesterday\'s feast is still the next', 'node/known.mjs', 'if (f.date >= today && !next.has(k))', 'if (!next.has(k))'],
  ['a header is explained out of the wrong document', 'node/headers.mjs', "...R(9110, '10.2.3')]", "...R(9111, '10.2.3')]"],
  ['every plain word is a header', 'node/known.mjs', '/-|^(?:ETag|Referer|Vary)$/.test(name)', 'true'],
  ['the last bad version is sold as the mended one', 'node/cve.mjs', 'if (upto && isV(upto) && !/\\*$/.test(upto)) { out.last.push(upto);', 'if (upto && isV(upto) && !/\\*$/.test(upto)) { out.fixed.push(upto);'],
  ['a way in is answered', 'node/exact.mjs', "exploit\\\\p{L}*|poc|", ''],
  ['OSV is asked every time', 'node/exact.mjs', "r?.state !== 'published' || r.products.some((p) => p.fixed.length) ? null", "r?.state !== 'published' ? null"],
  ['443 and 80 are one', 'node/known.mjs', 'if (web) return book.row(`port:${web[1].toLowerCase()}`);', ''],
  ['every word is idle', 'node/known.mjs', 'w.filter((x) => !IDLE.has(x))', 'w.slice(0, -1)'],
  ['an estimate passes for a census', 'node/exact.mjs', "if (census && t?.id !== 'place.population') return null; ", ''],
]);
