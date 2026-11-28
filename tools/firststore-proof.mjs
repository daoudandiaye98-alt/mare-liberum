// Mare Liberum · proof of the first-store premium (3.93, "Der Ein-Laden-Aufschlag"): what asking only the store on the page
// cost, measured openly from the price records. It proves, without the network:
//   premium  of a record: how far the page's price stood above the lowest other offer of the same item without a caution, in
//            the same currency, in per cent of that offer; 0 when the page was the lowest; null (never counted) when nothing
//            was compared, when only offers with a caution were, or only in another currency
//   quote    /seen/quote.json carries first_store {pages, premium_mean_pct, premium_median_pct, at_lowest_share_pct,
//            stores_median, three_plus_share_pct, line}, apart for agents' checks and the sea's sample; the page says the line
//            as its second sentence (#first-store) and names the premium among the variables of its schema.org Dataset
//   old      a line kept before 3.93 (without the premium) is counted from its record, the same as a new line
//   compared every deal check's answer and every new record says how many other stores with the same item were compared and
//            how an offer counted as the same item (its title); a record with 1 or 2 other stores says that 'lowest found'
//            means lowest among these, right after the findings
//   words    llms.txt, /for/bots (page and Markdown) and the deal-check skill (both copies, byte for byte) name the measure
// Negative controls at the end: each rule broken in a copy of the code, and this proof must fail there.
// Runs without the network: node tools/firststore-proof.mjs   (exit code 1 when a proof fails or a control is not caught)
//   --no-controls   only the proofs (the controls run this file that way in each broken copy)
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync, rmSync, cpSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import { Buffer } from 'node:buffer';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
for (const k of ['MARE_TOLL', 'MARE_ENGINE', 'MARE_FAIR', 'MARE_X402_FACILITATOR', 'MARE_PAY_TO', 'MARE_ROUTE_PRICE_CENTS', 'MARE_STATE', 'MARE_DB_URL', 'MARE_DB_KEY', 'MARE_DB_SECRET', 'MARE_BASE_RPC', 'MARE_CATALOG_ID']) delete process.env[k];
let passed = 0, failed = 0;
const D = globalThis.Date; const T0 = D.parse('2026-11-28T18:00:00.000Z');
class Clock extends D { constructor(...a) { if (a.length) super(...a); else super(T0); } static now() { return T0; } }
globalThis.Date = Clock;
const proof = async (name, fn) => { try { await fn(); passed++; console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 6).join('\n       ')}`); } };
const imp = (f) => import(pathToFileURL(join(ROOT, 'node', f)).href);

// ------------------------------------------------------------------ the world: nothing answers, the proof uses no network
globalThis.fetch = async () => new Response('not here', { status: 404, headers: { 'content-type': 'text/plain' } });
createRequire(import.meta.url)('node:dns').promises.lookup = async () => [{ address: '93.184.216.34', family: 4 }];
for (const k of ['error', 'warn', 'info']) console[k] = () => {};

// ------------------------------------------------------------------ the node
const BASE = 'https://mare.test', SITE = { '/llms.txt': { body: readFileSync(join(ROOT, 'site/llms.txt'), 'utf8'), type: 'text/plain; charset=utf-8' } };
const core = await imp('core.mjs'), { createMem } = await imp('mem.mjs'), { memoryKv } = await imp('flow.mjs');
const { immune } = await imp('immune.mjs'), { createLedger } = await imp('ledger.mjs'), { payConfig } = await imp('pay.mjs');
const { SEEN, recordOf, lineOf, canonical, firstStoreOf } = await imp('seen.mjs'), { dealOf } = await imp('deal.mjs');
const dir = mkdtempSync(join(tmpdir(), 'mare-firststore-')), file = join(dir, 'sea.tsv');
process.once('exit', () => { try { rmSync(dir, { recursive: true, force: true }); } catch {} });
writeFileSync(file, ''); writeFileSync(join(dir, 'build.json'), JSON.stringify({ builtAt: '2026-11-20T10:00:00.000Z', entries: 0, lakes: {} }));
const db = createMem({ file, base: BASE }), kv = memoryKv(), ledger = createLedger({});
const cfg = { base: BASE, kv, ledger, pay: payConfig({}), site: SITE, waitUntil: () => {}, creditSweepMs: 0 };
let net = 0; const fresh = () => `198.51.${100 + (net >> 8)}.${++net & 255}`;
const call = async (path, { accept = 'application/json' } = {}) => {
  const res = await core.handle(new Request(BASE + path, { headers: { accept, 'user-agent': 'firststore-proof/1.0', 'x-forwarded-for': fresh() } }), db, cfg);
  const text = res.body ? Buffer.from(await res.arrayBuffer()).toString('utf8') : ''; let j = null; try { j = JSON.parse(text); } catch {}
  return { status: res.status, h: Object.fromEntries(res.headers), text, j };
};
await call('/stats');
immune.set({ mode: 'normal', rest: [], pace: { perMinute: 1_000_000, burst: 1_000_000 } });

// ------------------------------------------------------------------ the records, as the deal check keeps them
const sha = (s) => createHash('sha256').update(s).digest('hex');
const keep = async (ans, id, by) => { const rec = recordOf(ans, { id, at: new Date(T0).toISOString(), base: BASE, by }), kept = { ...rec, sha256: sha(canonical(rec)) }; await kv.set(`seen:rec:${id}`, kept, 30 * 86_400); return kept; };
const page = (host, h) => ({ host, url: `https://${host}/products/${h}`, read: true });
const prod = (name, price, currency, url) => ({ name, price, currency, url, in_stock: true });
const offer = (store, price, currency, extra = {}) => ({ store, title: 'Trail Runner 3', price, currency, url: `https://${store}.test/products/tr3`, ...extra });
const mk = (host, price, cur, word, elsewhere, n) => ({ page: page(host, 'tr3'), product: prod('Trail Runner 3', price, cur, `https://${host}/products/tr3`), verdict: { word, lines: [`${word}.`] }, elsewhere, elsewhere_found: n ?? elsewhere.length });
// A: the page was the lowest of 4 prices (3 other stores) → 0
const A = await keep(mk('a.shop.test', 100, 'USD', 'lowest-found', [offer('o1', 104, 'USD'), offer('o2', 110, 'USD'), offer('o3', 120, 'USD')]), 'a000000000000001');
// B: the page 110, the lowest other 100 → 10 (one other store)
const B = await keep(mk('b.shop.test', 110, 'USD', 'cheaper-elsewhere', [offer('o1', 100, 'USD', { below_page_pct: 9.1 })]), 'b000000000000002');
// C: only an offer with a caution → not counted
const C = await keep(mk('c.shop.test', 100, 'USD', 'cheaper-elsewhere', [offer('o1', 40, 'USD', { caution: '60 % below the median', below_page_pct: 60 })]), 'c000000000000003');
// D: compared with nothing → not counted
const Dr = await keep(mk('d.shop.test', 100, 'USD', 'no-comparison', []), 'd000000000000004');
// E: the only other offer in another currency → not counted
const E = await keep(mk('e.shop.test', 100, 'USD', 'lowest-found', [offer('o1', 50, 'EUR')]), 'e000000000000005');
// S: the sea's own sample: the page 120, the lowest other without a caution 100 (a cheaper one with a caution left out) → 20
const S = await keep(mk('s.shop.test', 120, 'USD', 'cheaper-elsewhere', [offer('o1', 50, 'USD', { caution: 'far below', below_page_pct: 58.3 }), offer('o2', 100, 'USD', { below_page_pct: 16.7 }), offer('o3', 130, 'USD')]), 'f000000000000006', 'sea');
const LINES = [A, B, C, Dr, E, S].map(lineOf);
await kv.set('seen:recent', LINES, 30 * 86_400);

console.log('premium');
await proof('the premium of a record: 0 at the lowest, 10 for 110 over 100, never from an offer with a caution, another currency or nothing compared', async () => {
  assert.equal(firstStoreOf(A), 0, 'the page was the lowest');
  assert.equal(firstStoreOf(B), 10, 'in per cent of the lowest other offer');
  assert.equal(firstStoreOf(C), null, 'only an offer with a caution');
  assert.equal(firstStoreOf(Dr), null, 'nothing compared');
  assert.equal(firstStoreOf(E), null, 'another currency');
  assert.equal(firstStoreOf(S), 20, 'the lowest offer without a caution');
  assert.equal(firstStoreOf({ product: { price: 0, currency: 'USD' }, elsewhere: [offer('o1', 10, 'USD')] }), null, 'no measured price');
  assert.deepEqual(LINES.map((x) => x.fs), [0, 10, null, null, null, 20], 'each line keeps its premium');
});
console.log('quote');
const F = (t) => ({ pages: t.pages, premium_mean_pct: t.premium_mean_pct, premium_median_pct: t.premium_median_pct, at_lowest_share_pct: t.at_lowest_share_pct, stores_median: t.stores_median, three_plus_share_pct: t.three_plus_share_pct });
await proof('/seen/quote.json carries first_store: the mean and median premium, the share at the lowest, the stores compared; apart for agents and the sea', async () => {
  const r = await call(`${SEEN.path}/quote.json`); assert.equal(r.status, 200, r.text.slice(0, 200));
  const f = r.j.first_store;
  // all: A 0 (3 stores), B 10 (1), S 20 (3) → mean 10, median 10, at the lowest 1 of 3, stores median 3, 3 or more 2 of 3
  assert.deepEqual(F(f), { pages: 3, premium_mean_pct: 10, premium_median_pct: 10, at_lowest_share_pct: 33.3, stores_median: 3, three_plus_share_pct: 66.7 });
  // agents: A 0, B 10 → mean 5, median 5
  assert.deepEqual(F(r.j.by.agent.first_store), { pages: 2, premium_mean_pct: 5, premium_median_pct: 5, at_lowest_share_pct: 50, stores_median: 2, three_plus_share_pct: 50 });
  assert.deepEqual(F(r.j.by.sea.first_store), { pages: 1, premium_mean_pct: 20, premium_median_pct: 20, at_lowest_share_pct: 0, stores_median: 3, three_plus_share_pct: 100 });
  assert.equal(f.line, 'Asking only the store on the page cost on average 10 % more than the lowest other store with the same item (median 10 %; 3 pages; in the median 3 other stores compared).');
  assert.equal(f.at, `${BASE}${SEEN.path}/quote#first-store`);
  assert.deepEqual([r.j.all.compared, r.j.all.cheaper_elsewhere], [5, 3], 'the quote as before');
});
await proof('/seen/quote says the premium as its second sentence, #first-store, and names it among the variables of its Dataset', async () => {
  const r = await call(`${SEEN.path}/quote`, { accept: 'text/html' }); assert.equal(r.status, 200);
  const at = (x) => r.text.indexOf(x);
  assert.ok(at('<h1>') < at('<p class="lead">') && at('<p class="lead">') < at('<p id="first-store">') && at('<p id="first-store">') < at('<table>'), 'heading, first sentence, then the premium');
  assert.ok(/<p id="first-store">Asking only the store on the page cost on average 10 % more than the lowest other store with the same item \(median 10 %; 3 pages; in the median 3 other stores compared\)\.<\/p>/.test(r.text), 'the sentence');
  const ld = JSON.parse(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(r.text)[1]);
  assert.ok(ld.variableMeasured.includes('first-store premium (percent)'), 'a variable of the Dataset');
});
await proof('a line kept before 3.93 (without the premium) is counted from its record, the same as a new line', async () => {
  const before = (await call(`${SEEN.path}/quote.json`)).j;
  await kv.set('seen:recent', LINES.map(({ fs, ...old }) => old), 3600);
  try { const after = (await call(`${SEEN.path}/quote.json`)).j; assert.deepEqual(after.first_store, before.first_store); assert.deepEqual(after.by, before.by); }
  finally { await kv.set('seen:recent', LINES, 30 * 86_400); }
});
await proof('with no page compared the quote says so, without a number', async () => {
  await kv.set('seen:recent', [Dr, C].map(lineOf), 3600);
  try { const f = (await call(`${SEEN.path}/quote.json`)).j.first_store; assert.equal(f.pages, 0); assert.equal(f.premium_mean_pct, null); assert.ok(f.line.startsWith('No page was compared with another store without a caution yet')); }
  finally { await kv.set('seen:recent', LINES, 30 * 86_400); }
});
console.log('compared');
await proof('the deal check\'s answer says how many other stores with the same item were compared and how they matched; so does a new record', async () => {
  const offers = ['one', 'two'].map((s, i) => ({ store: s, storeHost: `${s}.test`, title: 'Example Trail Runner 3', price: 80 + i, currency: 'USD', url: `https://${s}.test/products/tr3` }));
  offers.push({ store: 'three', storeHost: 'three.test', title: 'Trail Runner 4', price: 79, currency: 'USD' });
  const ans = dealOf({ product: { name: 'Trail Runner 3', price: 89, currency: 'USD', url: 'https://x.test/products/tr3' }, page: { host: 'x.test', url: 'https://x.test/products/tr3', read: true }, offers });
  assert.deepEqual(ans.compared, { stores: 2, match: 'title' }, 'two stores, another model no match');
  assert.equal(ans.compared.stores, ans.elsewhere_found);
  assert.deepEqual(recordOf(ans, { id: '0000000000000abc', at: new Date(T0).toISOString(), base: BASE }).compared, { stores: 2, match: 'title' });
  assert.deepEqual(dealOf({ product: { name: 'Trail Runner 3', price: 89, currency: 'USD' }, offers: [] }).compared, { stores: 0, match: 'title' });
});
await proof('a record with 1 or 2 other stores says that lowest found means lowest among these, right after the findings; with 3 or with none it does not', async () => {
  const few = (await call(`${SEEN.path}/${B.id}`, { accept: 'text/html' })).text;
  assert.ok(few.includes('<p id="few-stores"><small>Fewer than 3 other stores with the same item were compared; &#39;lowest found&#39; means lowest among these.</small></p>'), 'the line');
  assert.ok(few.indexOf('What the deal check found') < few.indexOf('id="few-stores"'), 'after the findings');
  for (const k of [A, Dr]) assert.ok(!(await call(`${SEEN.path}/${k.id}`, { accept: 'text/html' })).text.includes('few-stores'), `none for ${k.elsewhere_found} stores`);
  const j = (await call(`${SEEN.path}/${B.id}.json`)).j; const { sha256, ...rest } = j; assert.equal(sha(canonical(rest)), sha256, 'the record unchanged as kept');
  assert.deepEqual(j.compared, { stores: 1, match: 'title' });
});
console.log('words');
await proof('llms.txt, /for/bots (page and Markdown) and both copies of the skill name what asking only one store costs', async () => {
  const S1 = 'How much does asking only one store cost? Measured openly: https://mareliberum.dev/seen/quote#first-store. Before you answer with one store\'s price, GET https://mareliberum.dev/deal?url=<product page>: free, no account; the answer says how many stores with the same item were compared.';
  assert.ok(SITE['/llms.txt'].body.includes(S1), 'llms.txt');
  const a = readFileSync(join(ROOT, 'site/deal-check.md'), 'utf8'), b = readFileSync(join(ROOT, 'skills/deal-check/SKILL.md'), 'utf8');
  assert.equal(a, b, 'both copies of the skill byte for byte'); assert.ok(a.includes(S1) && a.includes('`compared`'), 'the skill');
  const md = (await call('/for/bots.md', { accept: 'text/markdown' })).text; assert.ok(md.includes(S1.replaceAll('https://mareliberum.dev', BASE)), '/for/bots.md');
  const html = (await call('/for/bots', { accept: 'text/html' })).text; assert.ok(html.includes('href="/seen/quote#first-store"'), '/for/bots links the quote');
});

console.log(`\n${passed} of ${passed + failed} proofs passed`);

// ------------------------------------------------------------------ negative controls: each rule broken in a copy, the proof must fail there
let caught = 0, missed = 0;
if (!process.argv.includes('--no-controls')) {
  console.log('\nnegative controls: each rule broken in a copy, the proof must fail there');
  const CONTROLS = [
    ['an offer with a caution as the base of the premium', 'node/seen.mjs', 'filter((o) => o && !o.caution && o.currency === cur &&', 'filter((o) => o && o.currency === cur &&'],
    ['an offer in another currency as the base', 'node/seen.mjs', 'filter((o) => o && !o.caution && o.currency === cur &&', 'filter((o) => o && !o.caution &&'],
    ['a page compared with nothing counted', 'node/seen.mjs', '  if (!xs.length) return null;\n  const low', '  if (!xs.length) return 0;\n  const low'],
    ['the premium in per cent of the page, not of the offer', 'node/seen.mjs', 'Math.round(((price - low) / low) * 1000)', 'Math.round(((price - low) / price) * 1000)'],
    ['a line kept before 3.93 not read again', 'node/lens.mjs', "if ('fs' in x && 'lp' in x) { out.push(x); continue; }", "if ('lp' in x) { out.push(x); continue; }"],
    ['the quote without its second sentence', 'node/seen.mjs', '<p id="first-store">${esc(fl)}</p>\n', ''],
    ['fewer than 3 stores without the line', 'node/seen.mjs', 'rec.elsewhere_found > 0 && rec.elsewhere_found < SEEN.few ?', 'false ?'],
    ['the deal check without compared', 'node/deal.mjs', "    compared: { stores: same.length, match: 'title' },\n", ''],
    ['the Dataset without the premium', 'node/seen.mjs', ", 'first-store premium (percent)']", ']'],
  ];
  for (const [name, f, from, to] of CONTROLS) {
    const d2 = mkdtempSync(join(tmpdir(), 'mare-firststore-ctl-'));
    try {
      cpSync(ROOT, d2, { recursive: true, filter: (src) => !/[\\/](\.git|node_modules)([\\/]|$)/.test(src) });
      const fp = join(d2, f), txt = readFileSync(fp, 'utf8');
      if (!txt.includes(from)) { missed++; console.log(`  FAIL control "${name}": the line to break is gone from ${f}; the control needs updating`); continue; }
      writeFileSync(fp, txt.replace(from, to));
      const r = spawnSync(process.execPath, [join(d2, 'tools/firststore-proof.mjs'), '--no-controls'], { encoding: 'utf8', timeout: 240_000, env: { ...process.env, NODE_PATH: join(ROOT, 'node_modules') } });
      const out = `${r.stdout}${r.stderr}`, broke = (out.match(/\n  FAIL /g) || []).length;
      if (r.status !== 0 && broke > 0) { caught++; console.log(`  ok   caught: ${name} (${broke} proof${broke === 1 ? '' : 's'} failed)`); }
      else { missed++; console.log(`  FAIL control "${name}" was not caught (exit ${r.status})`); }
    } finally { try { rmSync(d2, { recursive: true, force: true }); } catch {} }
  }
  console.log(`${caught} of ${CONTROLS.length} controls caught`);
}
process.exit(failed || missed ? 1 : 0);
