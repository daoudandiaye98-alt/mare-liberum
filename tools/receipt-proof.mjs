// Mare Liberum · proof of the receipts (node/receipt.mjs), since 3.238: the sea opens the door it names itself and signs what it saw
//   signed    a receipt carries task, door, time, status, checksum and sample; the signature holds for exactly that, by a key anyone can
//             read, and for nothing that was changed; checked here the way a stranger would, with the public key alone
//   honest    an error, an empty answer, a search that found nothing and a wall against programs did not hold, and say why
//   bounded   no receipt for a door of the sea itself, none for anything but https; the same door is opened once in ten minutes; a
//             network gets thirty an hour; an email address or an IP address never stands in a sample; a task is never kept or listed
//   round     the fixed set goes round, the task that waited longest first; a restart forgets nothing; failures stand first
//   said      the short answer of the brain says when the sea opened this very door itself, and that it did not hold
//   node      the whole node answers /receipt, /receipt/verify, /receipts and /receipts.json
// Negative controls at the end. No network. node tools/receipt-proof.mjs [--no-controls]
import assert from 'node:assert/strict';
import { createHash, createPublicKey, verify as edVerify } from 'node:crypto';
import { mkdtempSync, readFileSync, writeFileSync, cpSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), B = 'https://mare.test', T0 = Date.parse('2026-12-17T18:00:00Z');
globalThis.fetch = async (u) => { throw new Error(`no network in this proof: ${String(u?.url ?? u).slice(0, 80)}`); };
const load = async (root) => ({ R: await import(pathToFileURL(join(root, 'node/receipt.mjs'))), A: await import(pathToFileURL(join(root, 'node/attest.mjs'))), C: await import(pathToFileURL(join(root, 'node/compact.mjs'))), P: await import(pathToFileURL(join(root, 'node/route.mjs'))), V: await import(pathToFileURL(join(root, 'node/via.mjs'))) });
const REACT = JSON.stringify({ name: 'react', version: '19.3.1', author: 'a', dist: { shasum: 'x' } });
function world({ R, A }, { web = () => ({ status: 200, type: 'application/json', body: REACT }), door = (q) => ({ id: 'exact-npm', name: 'npm', to: `https://registry.test/${encodeURIComponent(q)}` }), dir = null, tasks = [['a', 'exact-npm'], ['b', 'exact-pypi'], ['own', 'sea-index'], ['never', '!x']], attest = A.loadAttest({ dir: null, memory: true }) } = {}) {
  let t = T0; const opened = [], r = R.createReceipts({ dir, tasks, attest, base: B, now: () => t, route: async (q) => ({ doors: [door(q)].filter(Boolean) }), open: async (u) => { opened.push(u); return web(u, opened.length); } });
  return { r, attest, opened, pass: (ms) => { t += ms; } };
}
// as a stranger does it: canonical JSON of everything but the signature, and the public key
const canon = (v) => (v === null || typeof v !== 'object' ? JSON.stringify(v) : Array.isArray(v) ? `[${v.map(canon).join(',')}]` : `{${Object.keys(v).sort().map((k) => `${JSON.stringify(k)}:${canon(v[k])}`).join(',')}}`);
const stranger = (rec, jwk) => { const { signature, ...doc } = rec; return edVerify(null, Buffer.from(canon(doc)), createPublicKey({ key: { kty: 'OKP', crv: 'Ed25519', x: jwk.x }, format: 'jwk' }), Buffer.from(signature.value, 'base64url')); };
const CHECKS = {
  'a receipt holds for a stranger with the public key alone, and for nothing that was changed': async (X) => {
    const w = world(X), { receipt: r } = await w.r.make('latest version of react'); assert.equal(r.format, 'receipt/1'); assert.equal(r.door.url, 'https://registry.test/latest%20version%20of%20react'); assert.equal(r.seen.sha256, createHash('sha256').update(REACT).digest('hex')); assert.equal(r.seen.held, true); assert.match(r.seen.sample, /^name: react · version: 19\.3\.1/); assert.match(r.again, /sha256sum$/);
    assert.ok(stranger(r, w.attest.jwk)); assert.equal(X.R.checkReceipt(r, w.attest).ok, true);
    for (const bad of [{ ...r, task: 'other' }, { ...r, seen: { ...r.seen, sha256: 'f'.repeat(64) } }, { ...r, door: { ...r.door, url: 'https://evil.test/' } }]) { assert.equal(stranger(bad, w.attest.jwk), false); assert.equal(X.R.checkReceipt(bad, w.attest).ok, false); }
    assert.equal(X.R.checkReceipt({ ...r, signature: null }, w.attest).ok, false); assert.equal(X.R.checkReceipt({}, w.attest).ok, false);
  },
  'a node without a key gives a receipt that says it is not signed': async (X) => { const w = world(X, { attest: X.A.loadAttest({ dir: null }) }), { receipt } = await w.r.make('x'); assert.equal(receipt.signature, null); assert.equal(X.R.checkReceipt(receipt, w.attest).ok, false); },
  'an error, nothing, nothing found and a wall did not hold, and say why': async (X) => {
    for (const [web, why] of [[{ status: 503, body: 'x' }, /status 503/], [{ status: 0, body: '' }, /status none/], [{ status: 200, body: '  ' }, /empty/], [{ status: 200, type: 'application/json', body: '{"meta":{"total":0,"page":1},"data":[]}' }, /found nothing/], [{ status: 200, type: 'application/json', body: '{"meals":null}' }, /found nothing/], [{ status: 200, type: 'application/json', body: '[]' }, /found nothing/], [{ status: 200, type: 'application/json', body: '{"searchText":"x","totalItemCount":0,"searchResults":[]}' }, /found nothing/], [{ status: 200, type: 'text/html', body: '<title>Just a moment...</title>' }, /wall/]]) { const { receipt: r } = await world(X, { web: () => web }).r.make('x'); assert.equal(r.seen.held, false, JSON.stringify(web)); assert.match(r.seen.why, why); }
    for (const body of ['{"amount":1,"rates":{"USD":1.07}}', '{"count":0,"results":[{"a":1}]}', '[{"cycle":"18"}]', '<p>18.4 degrees</p>', '{"total":3,"data":[{"x":1}]}']) { const { receipt: r } = await world(X, { web: () => ({ status: 200, type: /^</.test(body) ? 'text/html' : 'application/json', body }) }).r.make('x'); assert.equal(r.seen.held, true, body); }
  },
  'no receipt for a door of the sea itself or for anything but https; a door behind /via/ is named itself': async (X) => {
    const o = await world(X, { door: () => ({ id: 'sea-index', name: 'index', to: `${B}/search?q=x` }) }).r.make('find a tool'); assert.ok(o.own && !o.receipt); const n = world(X, { door: () => null }); assert.ok((await n.r.make('x')).none); assert.equal(n.opened.length, 0);
    for (const to of ['http://registry.test/x', 'file:///etc/passwd', 'https://u:p@registry.test/', 'javascript:1']) { const w = world(X, { door: () => ({ id: 'd', to }) }), r = await w.r.make('x'); assert.ok(!r.receipt, to); assert.equal(w.opened.length, 0); }
    if (X.V.encodeVia) { const t = X.V.encodeVia('https://registry.test/react'); if (t) assert.equal(X.R.doorUrl({ to: `${B}/via/${t}?q=react` }), 'https://registry.test/react'); } assert.equal(X.R.doorUrl({ to: `${B}/via/AAAAAAAAAAAAAAAAAAAAAAAA` }), null);
  },
  'a visitor gets the next door when the first did not hold, and the receipt names the one that failed; the round never does': async (X) => {
    const at = X.A.loadAttest({ dir: null, memory: true }), opened = [], mk = (bad) => X.R.createReceipts({ attest: at, base: B, tasks: [['a', 'one']], now: () => T0, route: async () => ({ doors: ['one', 'two', 'three', 'four'].map((id) => ({ id, name: id, to: `https://${id}.test/x` })) }), open: async (u) => { opened.push(new URL(u).hostname); return bad.includes(new URL(u).hostname) ? { status: 504, body: 'x' } : { status: 200, type: 'application/json', body: REACT }; } });
    const { receipt: r } = await mk(['one.test']).make('q', { tries: 3 }); assert.equal(r.door.id, 'two'); assert.equal(r.seen.held, true); assert.deepEqual(r.before, [{ site: 'one.test', url: 'https://one.test/x', why: 'status 504' }]); assert.ok(stranger(r, at.jwk));
    const { receipt: s } = await mk(['one.test', 'two.test', 'three.test', 'four.test']).make('q', { tries: 3 }); assert.equal(s.door.id, 'one'); assert.equal(s.seen.held, false); assert.equal(s.before, undefined); opened.length = 0; const round = await mk(['one.test']).turn(); assert.equal(round.door.id, 'one'); assert.equal(round.seen.held, false); assert.deepEqual(opened, ['one.test']);
  },
  'the same door is opened once in ten minutes; a network gets thirty an hour': async (X) => {
    const w = world(X); await w.r.make('a'); await w.r.make('a'); assert.equal(w.opened.length, 1); w.pass(11 * 60e3); await w.r.make('a'); assert.equal(w.opened.length, 2);
    let n = 0; while (w.r.allow('net1')) n++; assert.equal(n, X.R.RECEIPT.perHour); assert.equal(w.r.allow('net2'), true); w.pass(3600e3); assert.equal(w.r.allow('net1'), true);
  },
  'a door that did not answer at all is knocked at once more, and a failure is forgotten after a minute': async (X) => {
    const w = world(X, { web: (u, n) => (n === 1 ? { status: 0, body: '' } : { status: 200, type: 'application/json', body: REACT }) }), { receipt: r } = await w.r.make('a'); assert.equal(r.seen.held, true); assert.equal(r.seen.second_try, true); assert.equal(w.opened.length, 2);
    const f = world(X, { web: () => ({ status: 503, body: 'x' }) }); await f.r.make('a'); await f.r.make('a'); assert.equal(f.opened.length, 1); f.pass(61e3); await f.r.make('a'); assert.equal(f.opened.length, 2); const b = world(X, { web: () => ({ status: 0, blocked: true }) }); await b.r.make('a'); assert.equal(b.opened.length, 1);
  },
  'the first round goes by the minute, then every five': async (X) => { const w = world(X); w.r.start(); let n = 0; for (let m = 0; m < 12; m++) { if (await w.r.tick()) n++; w.pass(60e3); } w.r.stop(); assert.equal(n, 4); },
  'a sample names no email and no address of a caller, and stays short': (X) => {
    const s = X.R.sampleOf(JSON.stringify({ info: { author: 'K R', author_email: 'me@k.test', name: 'requests', version: '2.34', summary: `Write to help@k.test from 10.20.30.40 ${'x'.repeat(80)}` }, urls: ['https://a.test'] }), 'application/json'); assert.match(s, /^name: requests · version: 2\.34/); assert.ok(!/@|10\.20\.30\.40|https:/.test(s), s);
    assert.ok(X.R.sampleOf(`<p>${'word '.repeat(400)}</p>`, 'text/html').length <= X.R.RECEIPT.sample); assert.equal(X.R.sampleOf('[{"page":1,"total":1},[{"indicator":{"id":"SP.POP.TOTL","value":"Population, total"},"country":{"id":"NG","value":"Nigeria"},"date":"2025","value":237527782}]]', 'application/json'), 'indicator: Population, total · country: Nigeria · date: 2025 · value: 237527782'); assert.match(X.R.sampleOf('{"bitcoin":{"eur":42660}}', 'application/json'), /^bitcoin eur: 42660/); assert.match(X.R.sampleOf(`{"name":"django","version":"6.1.4","x":"${'y'.repeat(90)}`, 'application/json'), /version: 6\.1\.4/);
  },
  'the round: the longest waiting first, failures first in the list, nothing of a visitor in it, and a restart forgets nothing': async (X) => {
    const dir = mkdtempSync(join(tmpdir(), 'receipt-')), web = (u) => (/\/b$/.test(u) ? { status: 500, body: 'no' } : { status: 200, type: 'application/json', body: REACT }), w = world(X, { dir, web }); assert.equal(w.r.size(), 2);
    await w.r.make('secret words of a visitor'); await w.r.turn(); w.pass(300e3); await w.r.turn(); w.pass(300e3); await w.r.turn(); const d = w.r.data(); assert.deepEqual(d.rows.map((r) => [r.task, r.held, r.tried]), [['b', false, 1], ['a', true, 2]]); assert.equal(d.opened_so_far, 2); assert.equal(d.holding_now, 1); assert.deepEqual(d.all_time, { opened: 3, held: 2 }); assert.ok(!JSON.stringify(d).includes('visitor')); assert.ok(!readFileSync(join(dir, 'receipts.json'), 'utf8').includes('visitor'));
    const again = world(X, { dir, web }); assert.deepEqual(again.r.data().rows.map((r) => r.task), ['b', 'a']); w.pass(25 * 3600e3); assert.equal(w.r.data().opened_so_far, 0); rmSync(dir, { recursive: true, force: true });
    const p = await X.R.receiptAnswer('/receipts', new URLSearchParams(), { receipts: again.r, base: B, accept: 'text/html' }), h = await p.text(); assert.ok(h.indexOf('Did not hold') < h.indexOf('<h2>Held</h2>')); assert.match(h, /status 500/);
  },
  'the short answer says when the sea opened this very door itself, and that it did not hold': async (X) => {
    const r = { task: 'latest version of react', paths: [], doors: [{ id: 'exact-npm', kind: 'api', name: 'npm', to: 'https://registry.test/react', returns: 'a version' }] }, held = X.C.brainCompact(r, { base: B, opened: () => ({ at: '2026-12-17T18:00:00.000Z', held: true }) }), bad = X.C.brainCompact(r, { base: B, opened: () => ({ at: '2026-12-17T18:00:00.000Z', held: false, why: 'status 504' }) });
    assert.equal(held.doors[0].opened_by_the_sea, '2026-12-17T18:00Z, it held'); assert.match(bad.doors[0].opened_by_the_sea, /did not hold \(status 504\): take the next door/); assert.equal(X.C.brainCompact(r, { base: B }).doors[0].opened_by_the_sea, undefined);
    const w = world(X, { tasks: [['a', 'exact-npm']] }); await w.r.turn(); assert.equal(w.r.seen('exact-npm').held, true); assert.equal(w.r.seen('exact-pypi'), null); w.pass(25 * 3600e3); assert.equal(w.r.seen('exact-npm'), null);
  },
  'a task for one figure opens the address that holds this figure, and only such a task': ({ P }) => {
    const first = (q) => P.planRoute(q, {}).doors[0]; for (const [q, part] of [['current bitcoin price', 'simple/price?ids=bitcoin&vs_currencies=eur,usd'], ['1 btc in eur', 'ids=bitcoin&vs_currencies=eur&'], ['population of Nigeria', 'country/NG/indicator/SP.POP.TOTL?format=json&mrnev=1'], ['Einwohnerzahl von Japan', 'country/JP/indicator/SP.POP.TOTL'], ['gdp of Germany 2020', 'DE/indicator/NY.GDP.MKTP.CD?format=json&date=2020'], ['capital of Australia', 'country/AU?format=json']]) assert.ok(first(q).to.includes(part), `${q}: ${first(q).to}`);
    for (const q of ['bitcoin mining rigs price', 'sell bitcoin in germany', 'population of Berlin', 'venture capital in Germany', 'population genetics of Nigeria', 'link price']) assert.ok(!/^exact-(?:coin|country)$/.test(first(q).id), q);
  },
  'the register of companies is asked for the name alone': ({ P }) => { for (const [q, name] of [['LEI of Deutsche Bank', 'Deutsche+Bank'], ['company information about Siemens AG', 'Siemens+AG'], ['legal entity identifier Apple Inc', 'Apple+Inc']]) assert.ok(P.planRoute(q, {}).doors.find((d) => d.id === 'gleif').to.includes(`legalName]=${name}&`), q); },
  'the answers of the doors, each with its status': async (X) => {
    const w = world(X), ask = (p, o = {}) => { const u = new URL(p, B); return X.R.receiptAnswer(u.pathname, u.searchParams, { receipts: w.r, attest: w.attest, base: B, net: o.net || 'n', ...o }); };
    assert.equal(await ask('/receiptx'), null); const r = await (await ask('/receipt?q=react')).json(); assert.equal(r.seen.held, true); assert.equal((await (await ask('/receipt/verify', { method: 'POST', body: async () => r })).json()).ok, true); assert.equal((await ask('/receipt/verify')).status, 405); assert.equal((await ask('/receipt', { method: 'POST' })).status, 405); assert.match((await (await ask('/receipt')).json()).ask, /\?q=/);
    for (let i = 0; i < 40; i++) w.r.allow('flood'); const f = await ask('/receipt?q=x', { net: 'flood' }); assert.equal(f.status, 429); assert.ok(f.headers.get('retry-after')); assert.equal((await ask('/receipts.json', { receipts: null })).status, 404); { const n = await ask('/receipts', { receipts: null, accept: 'text/html' }); assert.equal(n.status, 404); assert.match(n.headers.get('content-type'), /html/); } assert.equal((await ask('/receipts', { method: 'HEAD', accept: 'text/html' })).status, 200);
  },
};
async function run(root, quiet = false) { let ok = 0, bad = 0; const X = await load(root); for (const [name, fn] of Object.entries(CHECKS)) { try { await fn(X); ok++; if (!quiet) console.log(`  ok   ${name}`); } catch (e) { bad++; if (!quiet) console.log(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 4).join('\n       ')}`); } } return { ok, bad }; }
const main = await run(ROOT);
// the whole node: the routes stand, and a node without the round says so
{ const { handle } = await import(pathToFileURL(join(ROOT, 'node/core.mjs'))), { createMem } = await import(pathToFileURL(join(ROOT, 'node/mem.mjs'))), { memoryKv } = await import(pathToFileURL(join(ROOT, 'node/flow.mjs'))), { R, A } = await load(ROOT);
  try { const dir = mkdtempSync(join(tmpdir(), 'receipt-')), tsv = join(dir, 'sea.tsv'); writeFileSync(tsv, ''); const db = createMem({ file: tsv, base: B }), w = world({ R, A }), cfg = { kv: memoryKv(), receipts: w.r }, get = (p, o = {}) => handle(new Request(B + p, { ...o, headers: { 'user-agent': 'proof/1', accept: 'application/json', ...(o.headers || {}) } }), db, cfg);
    const r = await (await get('/receipt?q=react')).json(); assert.equal(r.format, 'receipt/1'); assert.equal((await get('/receipts.json')).status, 200); assert.equal((await (await get('/receipt/verify', { method: 'POST', body: JSON.stringify(r), headers: { 'content-type': 'application/json' } })).json()).ok, false); delete cfg.receipts; assert.equal((await get('/receipts.json')).status, 404);
    const api = await (await get('/openapi.json')).json(); for (const p of ['/receipt', '/receipts.json', '/show.json']) assert.ok(api.paths[p]?.get, p); main.ok++; console.log('  ok   the whole node answers /receipt, /receipt/verify and /receipts.json; openapi.json names them'); } catch (e) { main.bad++; console.log(`  FAIL the whole node\n       ${String(e?.stack || e).split('\n').slice(0, 5).join('\n       ')}`); } }
console.log(`\n${main.ok} proofs held, ${main.bad} failed`);
if (!process.argv.includes('--no-controls')) {
  const CONTROLS = [
    ['an error counts as held', 'node/receipt.mjs', "status < 200 || status > 299 ? `status ${status || 'none'}` :", ''],
    ['nothing found counts as held', 'node/receipt.mjs', "foundNothing(body) ? 'it found nothing' : ", ''],
    ['the sample is not under the signature', 'node/receipt.mjs', 'const { signature, ...rest } = r || {}; return rest;', 'const { signature, seen, ...rest } = r || {}; return rest;'],
    ['the sea vouches for itself', 'node/receipt.mjs', '|| hostOf(first.url) === own', ''],
    ['http is enough', 'node/receipt.mjs', "x.protocol === 'https:' && ", ''],
    ['a visitor opens the same door again and again', 'node/receipt.mjs', 'if (was && at - was.t < (was.seen.held ? RECEIPT.sameMs : RECEIPT.failMs)) return was.seen;', ''],
    ['the receipt hides the door that failed', 'node/receipt.mjs', '...(door !== first ? { before } : {}), ', ''],
    ['one silence counts as a failure', 'node/receipt.mjs', 'if (!r?.status && !r?.blocked) {', 'if (false) {'],
    ['the first round takes hours', 'node/receipt.mjs', ' && round.every((q) => S.rows[q])) return null;', ') return null;'],
    ['no bound for one network', 'node/receipt.mjs', 'n > RECEIPT.perHour || ', ''],
    ['an email stands in the sample', 'node/receipt.mjs', ".replace(MAIL, '…')", ''],
    ['failures stand last', 'node/receipt.mjs', 'Number(x.held) - Number(y.held)', 'Number(y.held) - Number(x.held)'],
    ['a restart forgets the round', 'node/receipt.mjs', 'renameSync(`${file}.new`, file)', 'void 0'],
    ['the short answer hides that a door did not hold', 'node/compact.mjs', "x.held ? 'it held' :", "true ? 'it held' :"],
    ['a longer question is cut down to a figure', 'node/facts.mjs', 'else if (!SMALL.has(x)) return null;', ''],
    ['the register is asked with the word LEI', 'node/route.mjs', '(?:lei|legal|', '(?:legal|'],
  ];
  let caught = 0; for (const [name, file, a, b] of CONTROLS) { const dir = mkdtempSync(join(tmpdir(), 'receipt-ctl-')); cpSync(join(ROOT, 'node'), join(dir, 'node'), { recursive: true }); cpSync(join(ROOT, 'config'), join(dir, 'config'), { recursive: true }); const f = join(dir, file), src = readFileSync(f, 'utf8'); if (!src.includes(a)) { console.log(`  MISSING ${name}: the line is not there`); rmSync(dir, { recursive: true, force: true }); continue; } writeFileSync(f, src.replace(a, b)); const r = await run(dir, true).catch(() => ({ bad: 1 })); if (r.bad) caught++; else console.log(`  NOT CAUGHT ${name}`); rmSync(dir, { recursive: true, force: true }); }
  console.log(`${caught} of ${CONTROLS.length} controls caught`); if (caught !== CONTROLS.length) process.exit(1);
}
process.exit(main.bad ? 1 : 0);
