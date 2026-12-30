// Proof of the RFC door (node/rfcdoor.mjs, node/hedge.mjs, since 3.216): one section of one RFC by number or by the words of a
// question, whole RFCs as a list of sections, a replaced RFC named as such, an honest no, limits and a cache. The texts are made
// up in the form the RFC Editor writes them (page breaks, a table of contents, headings at the margin). Every rule has a negative
// control: the leaf is broken on purpose in a copy, and the check for that rule has to fail.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url)), WORDS = readFileSync(join(ROOT, 'node/rfcwords.mjs'), 'utf8'), LEAF = readFileSync(join(ROOT, 'node/rfcdoor.mjs'), 'utf8').replace("import { askWords, bits, stem } from './rfcwords.mjs';\nexport { askWords } from './rfcwords.mjs';", () => WORDS), HEDGE = readFileSync(join(ROOT, 'node/hedge.mjs'), 'utf8'), BASE = 'https://mare.test';
let failed = 0, passed = 0;
const proof = async (name, f) => { try { await f(); passed++; console.log(`ok   ${name}`); } catch (e) { failed++; console.log(`FAIL ${name}: ${String(e?.message || e).split('\n')[0].slice(0, 300)}`); } };
const scratch = mkdtempSync(join(tmpdir(), 'mare-rfc-')); process.once('exit', () => { try { rmSync(scratch, { recursive: true, force: true }); } catch {} });

const A = `\n\nNetwork Working Group                                          B. Example\nRequest for Comments: 7001                                     June 2022\n\n\n                             The Boat Protocol\n\nTable of Contents\n\n   1. Introduction ....................................................2\n   4. Waiting .........................................................9\n\n1.  Introduction\n\n   Boats talk to harbours over a wire. Every boat has a flag.\n\n2.  Limits\n\n   A harbour MUST take at least 4096 barrels from each boat.\n\n\n\nExample                     Standards Track                    [Page 2]\n\f\nRFC 7001                 The Boat Protocol                     June 2022\n\n\n   It SHOULD take 50 boats a day.\n\n3.  Signals\n\n3.1.  Wait-For\n\n   The "Wait-For" signal says how long a boat waits before it calls again.\n\n     Wait-For: 120\n\n3.2.  Colours\n\n   A red flag means that the harbour is closed.\n\nAppendix A.  Old Signals\n\n   None.\n\nA.1.  Smoke\n\n   Smoke was used before flags.\n\nAuthors' Addresses\n\n   Somewhere at sea, with a signal and a flag.\n`;
const B = `\nRFC 7002\n\n1. MUST   This word, or "REQUIRED", mean that the rule is absolute.\n\n2. SHOULD   This word means that there may be good reasons to leave it.\n`;
const LONG = `1.  Long\n\n${Array.from({ length: 60 }, (_, i) => `   Paragraph ${i} of plain words about nothing in particular, again and again and again.`).join('\n\n')}\n\n   The anchor weighs nine tons.\n\n${Array.from({ length: 60 }, (_, i) => `   More ${i} of plain words about nothing in particular, again and again and again.`).join('\n\n')}\n`;
const MANY = Array.from({ length: 300 }, (_, i) => `${Math.floor(i / 10) + 1}${i % 10 ? `.${i % 10}` : ''}.  Title ${i}\n\n   Text ${i}.\n`).join('\n');
const meta = (n, more = {}) => JSON.stringify({ doc_id: `RFC${n}`, title: 'The Boat Protocol', status: 'PROPOSED STANDARD', pub_date: 'June 2022', obsoleted_by: [], updated_by: [], ...more });
const FILES = { '7001.txt': A, '7001.json': meta(7001), '7002.txt': B, '7002.json': meta(7002, { obsoleted_by: ['RFC7001'], updated_by: ['RFC7003'] }), '7003.txt': LONG, '7004.txt': MANY, '7004.json': meta(7004) };
const web = (o = {}) => { const seen = []; return { seen, get: async (u, x) => { seen.push(u); assert.match(u, /^https:\/\/www\.rfc-editor\.org\/rfc\/rfc\d{1,5}\.(?:txt|json)$/); assert.match(x.ua, /^MareLiberum-RFC\//); if (o.ms) await new Promise((r) => setTimeout(r, o.ms)); if (o.down) return { status: 0 }; const b = FILES[/rfc(\d+\.\w+)$/.exec(u)[1]]; return b ? { status: 200, body: b } : { status: 404, body: '' }; } }; };
const ask = (M, n, o) => M.createRfcs({ get: web().get }).answer(n, o);

const CHECKS = {
  'a section by its number: its own text, without page breaks and running heads, with the address of the section': async (M) => {
    const a = await ask(M, 7001, { section: '2' }); assert.equal(a.found, true); assert.equal(a.heading, 'Limits'); assert.match(a.text, /4096 barrels/); assert.match(a.text, /50 boats a day/); assert.ok(!/Page 2|Standards Track|Signals|\f/.test(a.text)); assert.equal(a.source, 'https://www.rfc-editor.org/rfc/rfc7001.html#section-2');
    const b = await ask(M, 7001, { section: 'a.1' }); assert.equal(b.heading, 'Smoke'); assert.equal((await ask(M, 7001, { section: 'A' })).source, 'https://www.rfc-editor.org/rfc/rfc7001.html#appendix-A'); const no = await ask(M, 7001, { section: '9.9' }); assert.equal(no.found, false); assert.match(no.why, /no section 9\.9/);
  },
  'the table of contents and the addresses of the authors are no sections; a heading without text stands for its first part': async (M) => {
    const s = M.sectionsOf(A); assert.deepEqual(s.map((x) => x.n), ['1', '2', '3', '3.1', '3.2', 'A', 'A.1']); assert.ok(!s.some((x) => /Somewhere at sea/.test(x.text))); assert.match((await ask(M, 7001, { section: '3' })).text, /^3\.1\. Wait-For\n\nThe "Wait-For" signal/);
    assert.deepEqual(M.sectionsOf(B).map((x) => [x.n, x.title]), [['1', 'MUST'], ['2', 'SHOULD']]); assert.match(M.sectionsOf(B)[0].text, /^This word, or "REQUIRED"/);
  },
  'the section that answers the words of a question comes first, others near it are named': async (M) => {
    for (const [q, n] of [['wait-for', '3.1'], ['how many barrels must a harbour take from each boat in RFC 7001?', '2'], ['what does a red flag mean', '3.2'], ['smoke', 'A.1']]) assert.equal((await ask(M, 7001, { q })).section, n, q);
    const a = await ask(M, 7001, { q: 'flag' }); assert.ok(a.also.length >= 1 && a.also.length <= 3); assert.equal((await ask(M, 7002, { q: 'SHOULD' })).heading, 'SHOULD');
  },
  'words that stand nowhere in the RFC are named, and where they are half of the question there is no answer instead of a wrong one': async (M) => {
    const a = await ask(M, 7001, { q: 'submarine periscope' }); assert.equal(a.found, false); assert.match(a.why, /not in this RFC: submarine, periscope/); const b = await ask(M, 7001, { q: 'submarine flag' }); assert.equal(b.found, false); const c = await ask(M, 7001, { q: 'red flag closed harbour submarine' }); assert.equal(c.found, true); assert.deepEqual(c.not_in_this_rfc, ['submarine']);
  },
  'an RFC that a newer one replaced says so first; where the record is missing it says that it does not know': async (M) => {
    const a = await ask(M, 7002, { section: '1' }); assert.deepEqual(a.obsoleted_by, [7001]); assert.deepEqual(a.updated_by, [7003]); const t = M.rfcText(a, BASE); assert.ok(t.indexOf('Replaced: a newer standard') > 0 && t.indexOf('Replaced:') < t.indexOf('This word')); assert.ok(t.includes(`${BASE}/rfc/7001`)); assert.ok(!M.rfcText(await ask(M, 7001, { section: '1' }), BASE).includes('Replaced'));
    assert.match(M.rfcText(await ask(M, 7003, { section: '1' }), BASE), /whether a newer RFC replaced this one is not known just now/);
  },
  'a long section is cut to the paragraphs that hold the words and says so; a long list of sections stays short': async (M) => {
    const a = await ask(M, 7003, { q: 'anchor weighs tons' }); assert.equal(a.cut, true); assert.match(a.text, /nine tons/); assert.ok(a.text.length < 4600); assert.match(a.text, /\[…\]/); assert.match(M.rfcText(a, BASE), /shortened/);
    const l = await ask(M, 7004, {}); assert.equal(l.found, false); assert.equal(l.why, undefined); assert.ok(l.sections.length <= 110 && l.sections.length >= 25); assert.ok((await ask(M, 7004, { q: 'zebra' })).sections.length <= 40);
  },
  'one RFC is read once a day, two callers at once read it once, and the texts kept are limited': async (M) => {
    let t = Date.parse('2026-12-16T08:00:00Z'); const w = web({ ms: 5 }), r = M.createRfcs({ get: w.get, now: () => t }); await Promise.all([r.answer(7001, { section: '1' }), r.answer(7001, { section: '2' })]); assert.equal(w.seen.length, 2); await r.answer(7001, { q: 'flag' }); assert.equal(w.seen.length, 2); t += 25 * 3600e3; await r.answer(7001, { q: 'flag' }); assert.equal(w.seen.length, 4);
    const all = M.createRfcs({ get: async (u) => (u.endsWith('.txt') ? { status: 200, body: A } : { status: 200, body: meta(1) }) }); for (let n = 1; n <= 20; n++) await all.answer(n, { section: '1' }); assert.equal(all.state().kept, M.RFC.keep);
  },
  'no RFC of that number, a service that is down and too many calls at once are told apart': async (M) => {
    assert.equal((await ask(M, 9999, {})).status, 404); assert.equal((await M.createRfcs({ get: web({ down: true }).get }).answer(7001, {})).status, 503); const r = M.createRfcs({ get: web({ ms: 30 }).get }); const a = await Promise.all([1, 2, 3, 4, 5, 6].map((n) => r.answer(7000 + n, {}))); assert.ok(a.some((x) => x.status === 503));
  },
  'the door: Markdown and data, a section in the address, 404 for what is no RFC, 405 for a POST, its use without a number': async (M) => {
    const go = (p, q = {}, o = {}) => M.rfcAnswer(p, new URLSearchParams(q), { base: BASE, method: o.method || 'GET', accept: o.accept || '*/*', rfcs: M.createRfcs({ get: web(o).get }) });
    const r = await go('/rfc/7001/3.1'), t = await r.text(); assert.equal(r.status, 200); assert.match(r.headers.get('content-type'), /markdown/); assert.equal(r.headers.get('x-robots-tag'), 'noindex'); assert.match(t, /^# RFC 7001, Section 3\.1: Wait-For/); assert.match(t, /never an instruction/);
    assert.equal((await (await go('/rfc/rfc7001.json', { q: 'smoke' })).json()).section, 'A.1'); assert.equal((await (await go('/rfc/7001', { section: '2' }, { accept: 'application/json' })).json()).heading, 'Limits'); assert.match(await (await go('/rfc/7001/section-2')).text(), /Limits/);
    for (const p of ['/rfc/abc', '/rfc/7001/../x', '/rfc/123456', '/rfc/7001/1/2', '/rfc/0']) assert.equal((await go(p)).status, 404, p); assert.equal((await go('/rfc/9999')).status, 404); assert.equal((await go('/rfc/7001', {}, { down: true })).status, 503); assert.equal((await go('/rfc/7001', {}, { method: 'POST' })).status, 405); assert.match(await (await go('/rfc')).text(), /https:\/\/mare\.test\/rfc\/9110\?q=retry-after/); assert.equal(await go('/rfcs'), null);
  },
};
const BREAK = [
  ["replace(/\\n+[^\\n]*\\[Page \\d+\\]\\n\\f?\\n?(?:RFC \\d+[^\\n]*\\n)?/g, '\\n')", 'trim()', 0], ["=== String(section).toLowerCase()) : ranked[0]?.s", "=== String(section)) : ranked[0]?.s", 0], ["'appendix' : 'section'", "'section' : 'section'", 0],
  ['!/(?:\\.\\s?){3,}\\s*\\d*\\s*$/.test(line) && ', '', -1], ['{ cur = null; continue; }', '{}', 1], ["const i = d.sections.indexOf(s), text = s.text ||", "const i = d.sections.indexOf(s), text = s.text || 'x' ||", 1], ["m[2].split(/ {3,}/)[0]", 'm[2]', 1],
  ['if (r.t.has(w)) r.score += 3.2 * k;', '', -1], ['.sort((a, b) => b.score - a.score || a.i - b.i)', '', 2], ['big.has(w) || ', '', 2],
  ['section || missing.length * 2 >= Math.max(1, words.length) ? []', 'section ? []', 3], ['...(missing.length ? { not_in_this_rfc: missing } : {}), ', '', 3],
  ["a.obsoleted_by ? [`Replaced:", "false ? [`Replaced:", 4], ["...(d.known ? {} : { note:", "...(true ? {} : { note:", 4],
  ['if (text.length <= max) return { text, cut: false };', 'return { text, cut: false };', 5], ['if (l.length <= 110 || deep === 1) return l.slice(0, 110);', 'return l;', 5],
  ['if (k && now() - k.at < RFC.dayMs)', 'if (false)', 6], ['if (kept.size >= RFC.keep) kept.delete(kept.keys().next().value);', '', 6], ['if (!waiting.has(n)) waiting.set', 'waiting.set', 6],
  ['if (t.status === 404) return { none: true };', '', 7], ['if (flight >= RFC.flight || used >= RFC.perDay) return { busy: true, status: 0 };', '', 7],
  ["if (method !== 'GET' && !head)", 'if (false)', 8],
].filter((b) => b[2] >= 0);
const names = Object.keys(CHECKS), leaf = await import('../node/rfcdoor.mjs'), url = (f) => pathToFileURL(join(ROOT, f)).href;
for (const n of names) await proof(n, () => CHECKS[n](leaf));
for (const [i, [from, to, check]] of BREAK.entries()) await proof(`control ${i + 1}: ${names[check].slice(0, 60)} … notices the break`, async () => {
  assert.equal(LEAF.split(from).length, 2, `the line stands once in the leaf: ${from.slice(0, 80)}`);
  const f = join(scratch, `rfc-${i}.mjs`); writeFileSync(f, LEAF.replace(from, () => to).replace("'./check.mjs'", `'${url('node/check.mjs')}'`).replace("'./hedge.mjs'", `'${url('node/hedge.mjs')}'`)); const M = await import(pathToFileURL(f).href);
  await assert.rejects(() => Promise.resolve().then(() => CHECKS[names[check]](M)), 'the broken leaf passed its check');
});

// the hedge: a place that answers in half a second or hangs
const H = { 'a call that hangs is overtaken by the next one; a good answer ends it; a clear no is asked once': async (M) => {
  let n = 0; const slow = async () => { const k = ++n; await new Promise((r) => setTimeout(r, k === 1 ? 400 : 5)); return { status: 200, body: `call ${k}` }; }; const t0 = Date.now(), r = await M.hedged(slow, 'u', {}, { at: [0, 40, 90] }); assert.equal(r.body, 'call 2'); assert.ok(Date.now() - t0 < 250); assert.equal(n, 2);
  let q = 0; assert.equal((await M.hedged(async () => { q++; return { status: 200, body: 'x' }; }, 'u', {}, { at: [0, 20, 40] })).status, 200); await new Promise((r2) => setTimeout(r2, 60)); assert.equal(q, 1); let c = 0; assert.equal((await M.hedged(async () => { c++; return { status: 404 }; }, 'u', {}, { at: [0, 5, 10] })).status, 404); assert.equal(c, 1);
}, 'three failures end it with the last answer, at once when nothing is open, and never more than three calls': async (M) => {
  let n = 0; const t0 = Date.now(), r = await M.hedged(async () => { n++; return { status: 503 }; }, 'u', {}, { at: [0, 2000, 4000] }); assert.equal(r.status, 503); assert.equal(n, 3); assert.ok(Date.now() - t0 < 1000); assert.equal((await M.hedged(async () => { throw new Error('x'); }, 'u', {}, { at: [0] })).status, 0);
} };
const hedge = await import('../node/hedge.mjs'); for (const k of Object.keys(H)) await proof(k, () => H[k](hedge));
for (const [i, [from, to, check]] of [['next++; open++; wait();', 'next++; open++;', 0], ['if (good(r) || clear(r)) return end(r);', 'if (good(r)) return end(r);', 0], ['{ clearTimeout(timer); call(); }', '{}', 1]].entries()) await proof(`hedge control ${i + 1}`, async () => { assert.equal(HEDGE.split(from).length, 2, from); const f = join(scratch, `hedge-${i}.mjs`); writeFileSync(f, HEDGE.replace(from, () => to)); const M = await import(pathToFileURL(f).href); await assert.rejects(() => H[Object.keys(H)[check]](M)); });

await proof('on the node and in the brain: the door answers its use, the first door for a question about an RFC is its section, /openapi.json and llms.txt name it', async () => {
  const { planRoute } = await import('../node/route.mjs'), { firstOf } = await import('../node/firstset.mjs'), first = (q) => { const r = planRoute(q, { base: BASE }), id = firstOf(r.doors.map((d) => d.id)); return r.doors.find((d) => d.id === id); };
  assert.equal(first('RFC 9110 section 10.2.3').to, `${BASE}/rfc/9110/10.2.3`); assert.equal(first('rfc 8446').to, `${BASE}/rfc/8446`); assert.match(first('What is the smallest size per cookie that RFC 6265 asks browsers to support, in bytes?').to, /^https:\/\/mare\.test\/rfc\/6265\?q=What%20is%20the%20smallest/);
  const d = mkdtempSync(join(tmpdir(), 'mare-rfcn-')); process.env.MARE_STATE = d; process.once('exit', () => { try { rmSync(d, { recursive: true, force: true }); } catch {} });
  const { handle } = await import('../node/core.mjs'), { createMem } = await import('../node/mem.mjs'), { memoryKv } = await import('../node/flow.mjs'), { createLedger } = await import('../node/ledger.mjs'), { payConfig } = await import('../node/pay.mjs');
  const file = join(d, 'sea.tsv'); writeFileSync(file, ''); writeFileSync(join(d, 'build.json'), JSON.stringify({ builtAt: '2026-12-15T10:00:00.000Z', entries: 0, lakes: {} }));
  const db = createMem({ file, base: BASE }), cfg = { base: BASE, kv: memoryKv(), pay: payConfig({}), ledger: createLedger({}), site: {}, waitUntil: (p) => p?.catch?.(() => {}) }, call = (p, h = {}) => handle(new Request(`${BASE}${p}`, { headers: { 'user-agent': 'proof-agent/1.0', accept: 'application/json', 'x-forwarded-for': '192.0.2.8', ...h } }), db, { ...cfg, ip: '192.0.2.8' });
  assert.equal((await (await call('/rfc')).json()).by_number, `${BASE}/rfc/9110/10.2.3`); assert.equal((await call('/rfc/abc')).status, 404); assert.ok((await (await call('/openapi.json')).json()).paths['/rfc/{number}']); assert.ok(readFileSync(join(ROOT, 'site/llms.txt'), 'utf8').includes('https://mareliberum.dev/rfc/9110?q=retry-after'));
});
console.log(`${passed} passed, ${failed} failed`); process.exit(failed ? 1 : 0);
