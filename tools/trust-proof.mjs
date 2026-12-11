// Proof of the self-report (since 3.110, node/trust.mjs): who runs Mare Liberum, what it never does, how a price is measured,
// and the numbers of its newest open price records, at /trust (+ .json) and as two sentences at the top of /about, /learn.md
// and llms.txt (on /about right after the free price check, which stays first). It proves, with a memory store and no network:
//   says     the two sentences name the business, the owner, the place and the imprint as SELLER states them, say that the sea
//            never holds the money of a purchase and sells no places, and the price check after them carries no utm_source
//   numbers  counted from the lines of seen:recent alone: only lines with a record id, stores without regard to case,
//            currencies, the records that compared the page, the median of other stores, agents apart from the sea's sample,
//            the first and the last time with their year
//   doors    GET /trust.json answers these numbers for the records in the store; GET /trust as a page has the sentences as
//            its first paragraph under the heading; /about (data and page), /learn.md and llms.txt (the file and as served)
//            carry the same sentences; no answer names utm_source
// Negative controls at the end: each rule broken in a copy of the code, and this proof must fail there.
// Runs without the network: node tools/trust-proof.mjs   (exit code 1 when a proof fails or a control is not caught)
//   --no-controls   only the proofs (the controls run this file that way in each broken copy)
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync, rmSync, cpSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { Buffer } from 'node:buffer';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
for (const k of ['MARE_TOLL', 'MARE_ENGINE', 'MARE_FAIR', 'MARE_X402_FACILITATOR', 'MARE_PAY_TO', 'MARE_ROUTE_PRICE_CENTS', 'MARE_STATE', 'MARE_DB_URL', 'MARE_DB_KEY', 'MARE_DB_SECRET', 'MARE_BASE_RPC', 'MARE_CATALOG_ID']) delete process.env[k];
let passed = 0, failed = 0;
const proof = async (name, fn) => { try { await fn(); passed++; console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 6).join('\n       ')}`); } };
const imp = (f) => import(pathToFileURL(join(ROOT, 'node', f)).href);

globalThis.fetch = async () => new Response('not here', { status: 404, headers: { 'content-type': 'text/plain' } });
createRequire(import.meta.url)('node:dns').promises.lookup = async () => [{ address: '93.184.216.34', family: 4 }];
for (const k of ['error', 'warn', 'info']) console[k] = () => {};

const LLMS = readFileSync(join(ROOT, 'site/llms.txt'), 'utf8');
const BASE = 'https://mare.test', SITE = { '/llms.txt': { body: LLMS, type: 'text/plain; charset=utf-8' } };
const core = await imp('core.mjs'), { createMem } = await imp('mem.mjs'), { memoryKv } = await imp('flow.mjs');
const { immune } = await imp('immune.mjs'), { createLedger } = await imp('ledger.mjs'), { payConfig } = await imp('pay.mjs');
const T = await imp('trust.mjs'), { SELLER } = await imp('offers.mjs');
const dir = mkdtempSync(join(tmpdir(), 'mare-trust-')), file = join(dir, 'sea.tsv');
process.once('exit', () => { try { rmSync(dir, { recursive: true, force: true }); } catch {} });
writeFileSync(file, ''); writeFileSync(join(dir, 'build.json'), JSON.stringify({ builtAt: '2026-11-20T10:00:00.000Z', entries: 0, lakes: {} }));
const db = createMem({ file, base: BASE }), kv = memoryKv(), ledger = createLedger({});
const cfg = { base: BASE, kv, ledger, pay: payConfig({}), site: SITE, waitUntil: () => {}, creditSweepMs: 0 };
let net = 0; const fresh = () => `198.51.100.${++net}`;
const call = async (path, accept = 'application/json') => {
  const res = await core.handle(new Request(BASE + path, { headers: { accept, 'user-agent': 'trust-proof-agent/1.0', 'x-forwarded-for': fresh() } }), db, cfg);
  const text = res.body ? Buffer.from(await res.arrayBuffer()).toString('utf8') : ''; let j = null; try { j = JSON.parse(text); } catch {}
  return { status: res.status, text, j };
};
await call('/stats');
immune.set({ mode: 'normal', rest: [], pace: { perMinute: 1_000_000, burst: 1_000_000 } });

// three lines of records and one without a record id; the same store once with a capital letter
const LINES = [
  { id: 'a1b2c3d4e5f60718', at: '2026-12-01T10:00:00.000Z', name: 'Kettle', store: 'Shop.example', price: 40, currency: 'USD', word: 'cheaper-elsewhere', n: 3, by: 'sea' },
  { id: 'b1b2c3d4e5f60718', at: '2026-12-02T07:33:00.000Z', name: 'Duvet', store: 'shop.example', price: 90, currency: 'eur', word: 'lowest-found', n: 1 },
  { id: 'c1b2c3d4e5f60718', at: '2026-11-30T09:05:00.000Z', name: 'Scarf', store: 'other.example', price: 20, currency: 'GBP', word: 'no-comparison', n: 0 },
  { id: 'nope', at: '2026-12-02T09:00:00.000Z', store: 'x.example', price: 1, currency: 'CHF', word: 'lowest-found', n: 9 },
];
const NUMBERS = { records: 3, from: '2026-11-30T09:05:00.000Z', to: '2026-12-02T07:33:00.000Z', stores: 2, currencies: ['EUR', 'GBP', 'USD'], compared: 2, compared_share_pct: 66.7, other_stores_median: 1, by_agents: 2, by_sea_sample: 1 };
const LINE = 'The newest 3 open price records (30 Nov 2026, 09:05 UTC to 2 Dec 2026, 07:33 UTC) name 2 stores in 3 currencies (EUR, GBP, USD); 2 of them (66.7 %) compared the page with another store. In the median a record compared 1 other store. 2 came from agents\' checks, 1 from the sea\'s own daily sample.';
const FIRST = `Mare Liberum is run by ${SELLER.business} (${SELLER.name}, ${SELLER.place}; imprint: ${BASE}/impressum).`;

console.log('says');
await proof('the two sentences: who runs it as the imprint says, what it never does; the price check after them is plain', async () => {
  const [a, b] = T.trustSays(BASE, SELLER);
  assert.equal(a, FIRST); assert.equal(a, 'Mare Liberum is run by Oroboros Design (Daouda Ndiaye, Cologne, Germany; imprint: https://mare.test/impressum).');
  assert.ok(b.startsWith('It never holds the money of a purchase at a store and sells no places in its lists: offers are ordered by price'), b);
  assert.ok(b.includes('never changes the order') && b.endsWith('price checks are free and need no account.'), b);
  assert.equal(T.trustCheck(BASE), `Check a price free: ${BASE}/deal?url=<product page>`);
  assert.equal(T.trustTop(`${BASE}/`, SELLER), `${a} ${b} Check a price free: ${BASE}/deal?url=<product page>`, 'a base with a slash makes the same text');
  assert.ok(!/utm_/.test(T.trustTop(BASE, SELLER)));
});
console.log('numbers');
await proof('counted from the lines alone: ids only, stores without case, currencies, compared, the median, agents apart, the times with their year', async () => {
  const n = T.trustNumbers(LINES);
  assert.deepEqual(n, NUMBERS); assert.equal(T.trustNumbersLine(n), LINE);
  assert.equal(T.trustWhen('2026-12-02T07:33:00Z'), '2 Dec 2026, 07:33 UTC'); assert.equal(T.trustWhen('yesterday'), null);
  assert.equal(T.trustNumbersLine(T.trustNumbers([])), 'No open price record yet: the first appears with the next price check of a product page.');
  assert.equal(T.trustNumbers(null).records, 0);
});
console.log('doors');
await kv.set('seen:recent', LINES);
await proof('GET /trust.json: the sentences, the numbers of the records in the store, how a price is measured, the legal pages', async () => {
  const r = await call('/trust.json'); assert.equal(r.status, 200, r.text.slice(0, 200));
  assert.deepEqual(r.j.says, T.trustSays(BASE, SELLER)); assert.equal(r.j.line, r.j.says.join(' '));
  const { from_text, to_text, line, counted_from, ...n } = r.j.numbers; assert.deepEqual(n, NUMBERS); assert.equal(line, LINE);
  assert.equal(from_text, '30 Nov 2026, 09:05 UTC'); assert.equal(to_text, '2 Dec 2026, 07:33 UTC'); assert.match(counted_from, /\/seen\.json/);
  assert.equal(r.j.measured, T.TRUST_MEASURED); assert.match(r.j.measured, /never converted and never estimated; Amazon pages are never read\.$/);
  assert.deepEqual(r.j.legal, { imprint: `${BASE}/impressum`, terms: `${BASE}/terms`, privacy: `${BASE}/privacy` }); assert.equal(r.j.license, 'CC BY 4.0');
  assert.equal(r.j.run_by.business, SELLER.business); assert.equal(r.j.check_price, `${BASE}/deal?url=<product page>`);
  assert.equal((await call('/trust')).text, r.text, 'GET /trust without text/html is the same data');
  assert.ok(!/utm_/.test(r.text));
});
await proof('GET /trust as a page: heading, then the two sentences as the first paragraph, then how it measures and the numbers', async () => {
  const r = await call('/trust', 'text/html'); assert.equal(r.status, 200);
  assert.ok(r.text.includes('<title>Who runs Mare Liberum and how it measures prices</title>'));
  const first = /<h1>Who runs Mare Liberum<\/h1>\n<p id="trust">([^<]*)/.exec(r.text)?.[1]; assert.ok(first, 'the first paragraph under the heading');
  assert.ok(first.startsWith(FIRST.replace(/'/g, '&#39;')), first); assert.ok(first.includes('price checks are free and need no account.'));
  assert.ok(r.text.includes(LINE.replace(/'/g, '&#39;')), 'the numbers as a sentence'); assert.ok(r.text.includes('href="https://mare.test/impressum"'));
  assert.ok(!/utm_/.test(r.text));
});
await proof('/about as data and as a page, /learn.md, and llms.txt (the file and as served) open with the same sentences', async () => {
  const a = await call('/about'); assert.equal(a.status, 200); assert.deepEqual(a.j.trust, { says: T.trustSays(BASE, SELLER), check: T.trustCheck(BASE), page: `${BASE}/trust` });
  const h = await call('/about', 'text/html'); assert.match(h.text, /<h1>About Mare Liberum<\/h1>\n<p id="deal-first"[^\n]*<\/p>\n<p id="trust">Mare Liberum is run by Oroboros Design/);
  assert.deepEqual(Object.keys(a.j).slice(0, 4), ['name', 'what', 'price_check', 'trust'], 'right after the price check, which stays first (proof:dealfirst)');
  const m = await call('/learn.md', 'text/markdown'); assert.equal(m.status, 200);
  assert.equal(m.text.split('\n\n')[1], T.trustTop(BASE, SELLER), 'the first paragraph of /learn.md');
  const para = `Who runs it (since 3.110): ${T.trustTop('https://mareliberum.dev', SELLER)} · who measures, and how: https://mareliberum.dev/trust`;
  // (since 3.197) the one entry of "Start here" stands before the start and the price line, so the paragraph is the fifth
  assert.equal(LLMS.split('\n\n')[4], para, 'llms.txt, right after the start and the price line');
  const s = await call('/llms.txt', 'text/plain'); assert.ok(s.text.includes(para), 'llms.txt as served');
  for (const t of [a.text, h.text, m.text, para]) assert.ok(!/deal\?url=[^\s"]*utm_/.test(t));
});

console.log(`\n${passed} of ${passed + failed} proofs passed`);

// ------------------------------------------------------------------ negative controls: each rule broken in a copy, the proof must fail there
let caught = 0, missed = 0;
if (!process.argv.includes('--no-controls')) {
  console.log('\nnegative controls: each rule broken in a copy, the proof must fail there');
  const CONTROLS = [
    ['the owner and the imprint left out', 'node/trust.mjs', '(${seller.name}, ${seller.place}; imprint: ${b}/impressum)', '(${seller.place})'],
    ['a utm_source on the price check', 'node/trust.mjs', "/deal?url=<product page>`;\n// the two sentences and the link", "/deal?url=<product page>&utm_source=chatgpt.com`;\n// the two sentences and the link"],
    ['lines without a record id counted', 'node/trust.mjs', ".filter((x) => x && ID.test(String(x.id || '')))", '.filter((x) => x)'],
    ['a store counted twice by its case', 'node/trust.mjs', "xs.map((x) => String(x.store || '').toLowerCase())", "xs.map((x) => String(x.store || ''))"],
    ['only cheaper-elsewhere counted as compared', 'node/trust.mjs', "x.word === 'cheaper-elsewhere' || x.word === 'lowest-found').length", "x.word === 'cheaper-elsewhere').length"],
    ['the year left out of the times', 'node/trust.mjs', "${MONTHS[Number(iso.slice(5, 7)) - 1]} ${iso.slice(0, 4)}, ", '${MONTHS[Number(iso.slice(5, 7)) - 1]}, '],
    ['/about without the sentences', 'node/shore.mjs', '${dealFirstHtml(base)}\n${trustHtml(base, seller)}', '${dealFirstHtml(base)}'],
    ['/learn.md without the sentences', 'node/core.mjs', 'lessonsMd(base, L, trustTop(base, SELLER))', 'lessonsMd(base, L)'],
    ['/trust as a page answers data', 'node/core.mjs', 'return path === TRUST.path && /text\\/html/.test(', 'return path === TRUST.path && false && /text\\/html/.test('],
    ['llms.txt without the paragraph', 'site/llms.txt', 'Who runs it (since 3.110): ', 'Who ran it (since 3.110): '],
  ];
  for (const [name, f, from, to] of CONTROLS) {
    const d2 = mkdtempSync(join(tmpdir(), 'mare-trust-ctl-'));
    try {
      cpSync(ROOT, d2, { recursive: true, filter: (src) => !/[\\/](\.git|node_modules)([\\/]|$)/.test(src) });
      const fp = join(d2, f), txt = readFileSync(fp, 'utf8');
      if (!txt.includes(from)) { missed++; console.log(`  FAIL control "${name}": the line to break is gone from ${f}; the control needs updating`); continue; }
      writeFileSync(fp, txt.replace(from, to));
      const r = spawnSync(process.execPath, [join(d2, 'tools/trust-proof.mjs'), '--no-controls'], { encoding: 'utf8', timeout: 240_000, env: { ...process.env, NODE_PATH: join(ROOT, 'node_modules') } });
      if (r.status !== 0 || /FAIL/.test(r.stdout)) { caught++; console.log(`  ok   control "${name}" is caught`); }
      else { missed++; console.log(`  FAIL control "${name}" was not caught`); }
    } finally { rmSync(d2, { recursive: true, force: true }); }
  }
  console.log(`\n${caught} of ${caught + missed} controls caught`);
}
process.exit(failed || missed ? 1 : 0);
