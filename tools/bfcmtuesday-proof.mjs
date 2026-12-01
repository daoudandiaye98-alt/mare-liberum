// Mare Liberum · proof of the verdict on Tuesday (3.101, "Das Urteil am Dienstag"): once Cyber Monday is measured, the weekend
// balance (node/bfcm.mjs) becomes the fixed, findable answer to "was Cyber Monday cheaper than Black Friday?". It proves, with a
// node in memory and series written as the record book writes them:
//   fixed    /seen/bfcm answers 301 to this year's balance (/seen/bfcm-2026), /seen/bfcm.json to its JSON, the query kept
//   lines    each line of the balance carries check_price (GET /deal?url=<that page>, free), in the JSON and as a link on the page;
//            the JSON names the address that stays the same every year (every_year)
//   found    the balance stands in the lists of the daily IndexNow run and in /sitemaps/seen.xml only while its page may be
//            indexed (10 pages counted and Cyber Monday measured); with 9 pages it stands in neither
//   reads    a read of the balance (page or JSON) is counted per UTC day by the name the caller gives itself and stands in
//            /seen.json as bfcm.reads; the sea's own calls and a HEAD are not counted
//   told     after Cyber Monday /for/bots names the measured answer (not before), llms.txt and both copies of the deal-check
//            skill name GET /seen/bfcm.json and no open call to add a page, and the quote of the records links the balance
// Negative controls at the end: each rule broken in a copy of the code, and this proof must fail there.
// Runs without the network: node tools/bfcmtuesday-proof.mjs   (exit code 1 when a proof fails or a control is not caught)
//   --no-controls   only the proofs (the controls run this file that way in each broken copy)
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync, rmSync, cpSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';
import { Buffer } from 'node:buffer';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
for (const k of ['MARE_TOLL', 'MARE_ENGINE', 'MARE_FAIR', 'MARE_X402_FACILITATOR', 'MARE_PAY_TO', 'MARE_ROUTE_PRICE_CENTS', 'MARE_STATE', 'MARE_DB_URL', 'MARE_DB_KEY', 'MARE_DB_SECRET', 'MARE_BASE_RPC', 'MARE_CATALOG_ID']) delete process.env[k];
process.env.MARE_VIA_SECRET = 'bfcmtuesday-proof-via-key, a test value';
let passed = 0, failed = 0;
const D = globalThis.Date; let T0 = D.parse('2026-12-01T09:00:00.000Z');
class Clock extends D { constructor(...a) { if (a.length) super(...a); else super(T0); } static now() { return T0; } }
globalThis.Date = Clock;
const proof = async (name, fn) => { T0 += 60_000; try { await fn(); passed++; console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 6).join('\n       ')}`); } };
const imp = (f) => import(pathToFileURL(join(ROOT, 'node', f)).href);
const { bfcmAskedSentence, BFCM_FIXED } = await imp('bfcmadd.mjs');

// ------------------------------------------------------------------ the world: no network but the IndexNow post, which is kept
const posts = [];
globalThis.fetch = async (u, o = {}) => {
  const s = String(u?.url ?? u);
  if (s === 'https://api.indexnow.org/indexnow') { posts.push(JSON.parse(o.body)); return new Response('', { status: 202 }); }
  throw new Error(`the proof does not use the network: ${s.slice(0, 80)}`);
};
for (const k of ['error', 'warn', 'info']) console[k] = () => {};
{ const say = console.log; console.log = (...a) => { if (!/^mare_/.test(String(a[0] ?? ''))) say(...a); }; }

// ------------------------------------------------------------------ the node: the book's state in memory
const BASE = 'https://mare.test', SITE = { '/llms.txt': { body: readFileSync(join(ROOT, 'site/llms.txt'), 'utf8'), type: 'text/plain; charset=utf-8' }, '/deal-check.md': { body: readFileSync(join(ROOT, 'site/deal-check.md'), 'utf8'), type: 'text/markdown; charset=utf-8' } };
const core = await imp('core.mjs'), { createMem } = await imp('mem.mjs'), { memoryKv } = await imp('flow.mjs');
const { immune } = await imp('immune.mjs'), { createLedger } = await imp('ledger.mjs'), { payConfig } = await imp('pay.mjs');
const dir = mkdtempSync(join(tmpdir(), 'mare-bfcmtuesday-')), file = join(dir, 'sea.tsv');
process.once('exit', () => { try { rmSync(dir, { recursive: true, force: true }); } catch {} });
writeFileSync(file, ''); writeFileSync(join(dir, 'build.json'), JSON.stringify({ builtAt: '2026-11-20T10:00:00.000Z', entries: 0, lakes: {} }));
const db = createMem({ file, base: BASE }), kv = memoryKv(), ledger = createLedger({});
const cfg = { base: BASE, kv, ledger, pay: { ...payConfig({}) }, site: SITE, waitUntil: () => {}, creditSweepMs: 0, watchSeed: [], indexnowKey: 'tuesdayproofkey0123456789' };
const AGENT = 'tuesday-proof-agent/1.0', CHATGPT = 'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; ChatGPT-User/1.0; +https://openai.com/bot';
const call = async (path, { accept = 'application/json', ip = '198.51.100.7', ua = AGENT, method = 'GET' } = {}) => {
  const res = await core.handle(new Request(BASE + path, { method, headers: { accept, 'user-agent': ua, 'x-forwarded-for': ip } }), db, cfg);
  const text = res.body ? Buffer.from(await res.arrayBuffer()).toString('utf8') : ''; let j = null; try { j = JSON.parse(text); } catch {}
  return { status: res.status, h: Object.fromEntries(res.headers), text, j };
};
await call('/stats', { ip: '127.0.0.1' });
immune.set({ mode: 'normal', rest: [], pace: { perMinute: 1_000_000, burst: 1_000_000 } });
const sea = core.seaOf(db, cfg, BASE);
const sha = (x) => createHash('sha256').update(x).digest('hex');
const P = (i) => `https://s${i}.shop.test/products/item-${i}`;
// one page of the book: a price on Black Friday and on Cyber Monday, its record, and the page on the watch
const put = async (i) => {
  const url = P(i), r = String(i).padStart(16, 'a');
  await kv.set(`book:series:${sha(url).slice(0, 32)}`, [{ d: '2026-11-27', p: 20 + i, c: 'USD', r }, { d: '2026-11-30', p: 20 + i - (i % 3), c: 'USD', r }], 30 * 86400);
  await kv.set(`seen:rec:${r}`, { id: r, store: `s${i}.shop.test`, product: { name: `Item ${i}`, price: 20 + i, currency: 'USD' } }, 30 * 86400);
  const w = (await kv.get('book:watch')) || []; await kv.set('book:watch', [...w, url], 30 * 86400);
};
for (let i = 1; i <= 9; i++) await put(i);
const sitemapLocs = async () => [...(await call('/sitemaps/seen.xml', { accept: 'application/xml' })).text.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);

console.log('the verdict on Tuesday');
await proof('found: with 9 pages the balance says noindex and stands neither in the IndexNow lists nor in /sitemaps/seen.xml', async () => {
  const j = (await call('/seen/bfcm-2026.json')).j; assert.equal(j.pages, 9); assert.equal(j.indexable, false);
  assert.ok(!(await sitemapLocs()).includes(`${BASE}/seen/bfcm-2026`));
  const out = await core.indexNowDaily(db, BASE, sea, cfg); assert.equal(out.status, 202);
  assert.ok(!posts.at(-1).urlList.includes(`${BASE}/seen/bfcm-2026`), 'not told while noindex');
});
await proof('found: with 12 pages counted on Tuesday it stands in the IndexNow lists (among the pages that list) and first in /sitemaps/seen.xml', async () => {
  for (let i = 10; i <= 12; i++) await put(i);
  T0 = D.parse('2026-12-02T09:00:00.000Z');
  const j = (await call('/seen/bfcm-2026.json')).j; assert.equal(j.pages, 12); assert.equal(j.indexable, true);
  const locs = await sitemapLocs(); assert.equal(locs[0], `${BASE}/seen/bfcm-2026`); assert.equal(locs.filter((x) => x === `${BASE}/seen/bfcm-2026`).length, 1);
  const out = await core.indexNowDaily(db, BASE, sea, cfg); assert.equal(out.status, 202);
  const list = posts.at(-1).urlList, at = list.indexOf(`${BASE}/seen/bfcm-2026`);
  assert.ok(at >= 0, 'told once it may be indexed'); assert.ok(at < out.order.hubs + out.order.lists, 'among the hubs and the pages that list');
  assert.ok(!list.includes(`${BASE}${BFCM_FIXED.path}`), 'the 301 address is never told');
});
await proof('fixed: /seen/bfcm answers 301 to /seen/bfcm-2026, its JSON to the JSON, the query kept', async () => {
  const a = await call('/seen/bfcm', { accept: 'text/html' }); assert.equal(a.status, 301); assert.equal(a.h.location, `${BASE}/seen/bfcm-2026`);
  const b = await call('/seen/bfcm.json'); assert.equal(b.status, 301); assert.equal(b.h.location, `${BASE}/seen/bfcm-2026.json`);
  const c = await call('/seen/bfcm?utm_source=chatgpt.com', { accept: 'text/html' }); assert.equal(c.h.location, `${BASE}/seen/bfcm-2026?utm_source=chatgpt.com`);
  assert.equal(BFCM_FIXED.to, '/seen/bfcm-2026');
});
await proof('lines: every line carries check_price for its own page, as JSON and as a link on the page; the JSON names every_year', async () => {
  const j = (await call('/seen/bfcm-2026.json')).j; assert.equal(j.every_year, `${BASE}/seen/bfcm`);
  assert.equal(j.lines.length, 12);
  for (const x of j.lines) assert.equal(x.check_price, `${BASE}/deal?url=${encodeURIComponent(x.url)}`);
  const h = (await call('/seen/bfcm-2026', { accept: 'text/html' })).text;
  for (const x of j.lines) assert.ok(h.includes(`<a href="${BASE}/deal?url=${encodeURIComponent(x.url)}" rel="nofollow">check it now</a>`), x.url);
  assert.ok(h.includes('<a href="/seen/bfcm">https://mare.test/seen/bfcm</a>'));
});
await proof('reads: reads of the balance are counted by name in /seen.json bfcm.reads; the sea\'s own calls and a HEAD are not', async () => {
  T0 = D.parse('2026-12-03T09:00:00.000Z');
  const s0 = (await call('/seen.json')).j; assert.ok(!s0.bfcm?.reads, 'no reads yet today');
  await call('/seen/bfcm-2026', { accept: 'text/html', ua: CHATGPT, ip: '20.0.0.1' });
  await call('/seen/bfcm-2026.json', { ua: CHATGPT, ip: '20.0.0.1' });
  await call('/seen/bfcm-2026.json', { ip: '198.51.100.9' });
  await call('/seen/bfcm-2026.json', { ua: 'MareLiberum-session/1.0', ip: '127.0.0.1' });
  await call('/seen/bfcm-2026', { accept: 'text/html', method: 'HEAD', ip: '198.51.100.9' });
  const r = (await call('/seen.json')).j.bfcm.reads; assert.equal(r.day, '2026-12-03'); assert.equal(r.reads, 3);
  const chat = Object.entries(r.by).find(([k]) => /ChatGPT/.test(k)); assert.ok(chat, JSON.stringify(r.by)); assert.equal(chat[1], 2);
  assert.ok(!JSON.stringify(r).includes('198.51.100') && !JSON.stringify(r).includes('20.0.0.1'), 'never an address');
});
await proof('told: /for/bots names the measured answer after Cyber Monday and not before; llms.txt, the skill (both copies) and the quote name it', async () => {
  const m = await call('/for/bots.md', { accept: 'text/markdown' }); assert.equal(m.status, 200);
  assert.ok(m.text.includes(`## Was Cyber Monday cheaper?\n\n${bfcmAskedSentence(BASE)}\n`)); assert.ok(!m.text.includes('/mcp/app'));
  const p = await call('/for/bots', { accept: 'text/html' }); assert.ok(p.text.includes('<h2>Was Cyber Monday cheaper?</h2>'));
  T0 = D.parse('2026-11-29T10:00:00.000Z');
  const m0 = await call('/for/bots.md', { accept: 'text/markdown', ip: '198.51.100.11' }); assert.ok(!m0.text.includes('Was Cyber Monday cheaper?'), 'not before the end of Cyber Monday');
  T0 = D.parse('2026-12-03T10:00:00.000Z');
  assert.ok(SITE['/llms.txt'].body.includes(bfcmAskedSentence('https://mareliberum.dev')));
  const skill = readFileSync(join(ROOT, 'skills/deal-check/SKILL.md'), 'utf8'); assert.equal(skill, SITE['/deal-check.md'].body);
  assert.ok(skill.includes('`GET https://mareliberum.dev/seen/bfcm.json`')); assert.ok(!skill.includes('?add='), 'no open call to add a page');
  const q = await call('/seen/quote', { accept: 'text/html' }); assert.ok(q.text.includes('<a href="/seen/bfcm">the weekend balance</a>'));
  assert.equal(JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')).scripts['proof:bfcmtuesday'], 'node tools/bfcmtuesday-proof.mjs');
});
console.log(`\n${passed} proofs held, ${failed} failed`);

// ------------------------------------------------------------------ negative controls: each rule broken in a copy, the proof must fail there
let caught = 0, missed = 0;
if (!process.argv.includes('--no-controls')) {
  console.log('\nnegative controls: each rule broken in a copy, the proof must fail there');
  const CONTROLS = [
    ['no fixed address', 'node/core.mjs', 'if (path === BFCM_FIXED.path || path === `${BFCM_FIXED.path}.json`) return new Response(null, { status: 301', 'if (false) return new Response(null, { status: 301'],
    ['the fixed address drops the query', 'node/core.mjs', "${path.endsWith('.json') ? '.json' : ''}${url.search}`", "${path.endsWith('.json') ? '.json' : ''}`"],
    ['the balance indexed while it says noindex', 'node/bfcm.mjs', '(bfcmIndexable(bfcmOf(rows, day)) ? [BFCM.path] : [])', '[BFCM.path]'],
    ['the balance never told to IndexNow', 'node/core.mjs', 'lists: [...INDEX_LISTS(), ...(await bfcmIndexedOf(sea, cfg))]', 'lists: INDEX_LISTS()'],
    ['the balance missing from the sitemap', 'node/core.mjs', 'recordsSitemap((await (sea.seenIndexed || sea.seenRecent)?.().catch(() => [])) || [], base, await bfcmIndexedOf(sea, cfg))', 'recordsSitemap((await (sea.seenIndexed || sea.seenRecent)?.().catch(() => [])) || [], base)'],
    ['a line without its check', 'node/bfcm.mjs', ', check_price: checkOf(b0, x.url) });', ' });'],
    ['the sea\'s own reads counted', 'node/bfcmadd.mjs', 'if (!kv || !label || !/', 'if (!kv || !/'],
    ['a HEAD counted as a read', 'node/core.mjs', "if (req.method === 'GET' && !added) await bfcmReadCount(", 'if (!added) await bfcmReadCount('],
    ['the answer named before Cyber Monday ends', 'node/pages.mjs', "&& !bfcmAddOpen(d.day) ? { asked:", '? { asked:'],
    ['the quote without the balance', 'node/seen.mjs', ' · was Cyber Monday cheaper than Black Friday? Measured: <a href="${SEEN.path}/bfcm">the weekend balance</a>.', '.'],
  ];
  for (const [name, f, from, to] of CONTROLS) {
    const d2 = mkdtempSync(join(tmpdir(), 'mare-bfcmtuesday-ctl-'));
    try {
      cpSync(ROOT, d2, { recursive: true, filter: (src) => !/[\\/](\.git|node_modules)([\\/]|$)/.test(src) });
      const fp = join(d2, f), txt = readFileSync(fp, 'utf8');
      if (!txt.includes(from)) { missed++; console.log(`  FAIL control "${name}": the line to break is gone from ${f}; the control needs updating`); continue; }
      writeFileSync(fp, txt.replace(from, to));
      const r = spawnSync(process.execPath, [join(d2, 'tools/bfcmtuesday-proof.mjs'), '--no-controls'], { encoding: 'utf8', timeout: 240_000, env: { ...process.env, NODE_PATH: join(ROOT, 'node_modules') } });
      const out = `${r.stdout}${r.stderr}`, broke = (out.match(/\n  FAIL /g) || []).length;
      if (r.status !== 0 && broke > 0) { caught++; console.log(`  ok   caught: ${name} (${broke} proof${broke === 1 ? '' : 's'} failed)`); }
      else { missed++; console.log(`  FAIL control "${name}" was not caught (exit ${r.status})`); }
    } finally { try { rmSync(d2, { recursive: true, force: true }); } catch {} }
  }
  console.log(`${caught} of ${CONTROLS.length} controls caught`);
}
process.exit(failed || missed ? 1 : 0);
