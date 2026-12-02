// Mare Liberum · proof of the December watch (3.108, "Die Dezember-Wache"): buy now or wait for Christmas? /seen/december-2026
// compares the newest price of each page of the weekend balance with its Cyber Monday price, measured on the store's own page
// (node/december.mjs). It proves, with a node in memory and series written as the record book writes them:
//   verdict  the first sentence counts the pages that got cheaper, dearer and unchanged since Cyber Monday, with the median and
//            the newest check with its year; the second says for how many the newest price is as low as any since Black Friday
//   honest   a page measured since only in another currency, or not measured since, never counts; it stands apart and its number
//            is said; a measurement after 15 Jan 2027 is never read, and the page then says it is final; never an Amazon page;
//            the first sentences give no advice
//   lines    each line carries its lowest price since Black Friday with its day and check_price (GET /deal?url=<that page>),
//            in the JSON and as a link on the page
//   found    the watch stands in the IndexNow lists and in /sitemaps/seen.xml only from 10 counted pages; below it says noindex
//   fixed    /seen/december answers 301 to /seen/december-2026, its JSON to the JSON, the query kept
//   reads    a read (page or JSON) is counted per UTC day by the name the caller gives itself, in /seen.json december.reads; the
//            sea's own calls and a HEAD are not counted
//   told     from the day after Cyber Monday /for/bots, the weekend balance (page and JSON), llms.txt and both copies of the
//            deal-check skill name the watch; on Cyber Monday itself not yet
// Negative controls at the end: each rule broken in a copy of the code, and this proof must fail there.
// Runs without the network: node tools/december-proof.mjs   (exit code 1 when a proof fails or a control is not caught)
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
process.env.MARE_VIA_SECRET = 'december-proof-via-key, a test value';
let passed = 0, failed = 0;
const D = globalThis.Date; let T0 = D.parse('2026-12-02T09:00:00.000Z');
class Clock extends D { constructor(...a) { if (a.length) super(...a); else super(T0); } static now() { return T0; } }
globalThis.Date = Clock;
const proof = async (name, fn) => { T0 += 60_000; try { await fn(); passed++; console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 6).join('\n       ')}`); } };
const imp = (f) => import(pathToFileURL(join(ROOT, 'node', f)).href);
const { decemberAskedSentence, DECEMBER_FIXED } = await imp('decembercall.mjs');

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
const dir = mkdtempSync(join(tmpdir(), 'mare-december-')), file = join(dir, 'sea.tsv');
process.once('exit', () => { try { rmSync(dir, { recursive: true, force: true }); } catch {} });
writeFileSync(file, ''); writeFileSync(join(dir, 'build.json'), JSON.stringify({ builtAt: '2026-11-20T10:00:00.000Z', entries: 0, lakes: {} }));
const db = createMem({ file, base: BASE }), kv = memoryKv(), ledger = createLedger({});
const cfg = { base: BASE, kv, ledger, pay: { ...payConfig({}) }, site: SITE, waitUntil: () => {}, creditSweepMs: 0, watchSeed: [], indexnowKey: 'decemberproofkey0123456789' };
const AGENT = 'december-proof-agent/1.0', CHATGPT = 'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; ChatGPT-User/1.0; +https://openai.com/bot';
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
// one page of the book: its series as the book writes it ({d, p, c, r}), its newest record, and the page on the watch
const put = async (url, series, i) => {
  const r = String(i).padStart(16, 'b');
  await kv.set(`book:series:${sha(url).slice(0, 32)}`, series.map((x) => ({ ...x, r })), 90 * 86400);
  await kv.set(`seen:rec:${r}`, { id: r, store: new URL(url).hostname, product: { name: `Item ${i}`, price: series.at(-1).p, currency: series.at(-1).c } }, 90 * 86400);
  const w = (await kv.get('book:watch')) || []; await kv.set('book:watch', [...w, url], 90 * 86400);
};
// page i: 40 on Black Friday, 40 on Cyber Monday, and on 2 Dec cheaper (i % 3 == 1), dearer (i % 3 == 2) or the same
const day2 = (i) => 40 + (i % 3 === 1 ? -4 : i % 3 === 2 ? 2 : 0);
const plain = (i) => put(P(i), [{ d: '2026-11-27', p: 40, c: 'USD' }, { d: '2026-11-30', p: 40, c: 'USD' }, { d: '2026-12-02', p: day2(i), c: 'USD' }], i);
for (let i = 1; i <= 9; i++) await plain(i);
const sitemapLocs = async () => [...(await call('/sitemaps/seen.xml', { accept: 'application/xml' })).text.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
const W = '/seen/december-2026';

console.log('the December watch');
await proof('found: with 9 pages the watch says noindex, "too few pages", and stands neither in the IndexNow lists nor in /sitemaps/seen.xml', async () => {
  const r = await call(`${W}.json`), j = r.j; assert.equal(r.status, 200); assert.equal(j.pages, 9); assert.equal(j.indexable, false); assert.equal(r.h['x-robots-tag'], 'noindex');
  assert.ok(j.lead.includes(' Too few pages (9) for a verdict.'), j.lead);
  assert.ok((await call(W, { accept: 'text/html' })).text.includes('<meta name="robots" content="noindex,follow">'));
  assert.ok(!(await sitemapLocs()).includes(`${BASE}${W}`));
  const out = await core.indexNowDaily(db, BASE, sea, cfg); assert.equal(out.status, 202);
  assert.ok(!posts.at(-1).urlList.includes(`${BASE}${W}`), 'not told while noindex');
});
// three pages more that count (10, 11, 12), one measured since only in another currency, one not measured since, one cheaper on
// Saturday than ever after, one Amazon page with a series, and one page measured after the end of the windows
const ODD = 'https://odd.shop.test/products/eur-later', LATE = 'https://late.shop.test/products/not-since', SAT = 'https://sat.shop.test/products/low-saturday', AMZ = 'https://www.amazon.com/products/b0-thing';
await proof('verdict: with 12 counted pages the first sentence counts cheaper, dearer and unchanged with the median and the newest check with its year; it may be indexed', async () => {
  for (let i = 10; i <= 12; i++) await plain(i);
  await put(ODD, [{ d: '2026-11-27', p: 50, c: 'USD' }, { d: '2026-11-30', p: 50, c: 'USD' }, { d: '2026-12-02', p: 30, c: 'EUR' }], 20);
  await put(LATE, [{ d: '2026-11-27', p: 60, c: 'USD' }, { d: '2026-11-30', p: 60, c: 'USD' }], 21);
  await put(AMZ, [{ d: '2026-11-30', p: 10, c: 'USD' }, { d: '2026-12-02', p: 5, c: 'USD' }], 22);
  T0 = D.parse('2026-12-03T09:00:00.000Z');
  const j = (await call(`${W}.json`)).j;
  assert.deepEqual([j.pages, j.cheaper, j.dearer, j.unchanged, j.median_change_pct, j.not_measured_since, j.newest_check, j.indexable], [12, 4, 4, 4, 0, 2, '2026-12-02', true]);
  assert.equal(j.headline, 'Buy now or wait for Christmas? Since Cyber Monday, 4 of 12 product pages got cheaper');
  assert.equal(j.lead, 'Since Cyber Monday (30 Nov 2026), measured on the store\'s own page: of 12 product pages, 4 got cheaper, 4 dearer and 4 unchanged; the median change was 0 % (newest check 2 Dec 2026). For 8 of them the newest price is as low as any measured since Black Friday (27 Nov 2026). 2 product pages with a Cyber Monday price were not measured since and stand apart.');
  const h = (await call(W, { accept: 'text/html' })).text;
  assert.ok(h.includes(`<h1>${j.headline}</h1>\n<p class="lead">${j.lead.replace(/'/g, '&#39;')}</p>`) || h.includes(`<h1>${j.headline}</h1>\n<p class="lead">${j.lead}</p>`), 'the page says it first');
  assert.ok(!h.includes('noindex'));
});
await proof('honest: another currency and a page not measured since stand apart, never in the verdict; never an Amazon page; the first sentences give no advice', async () => {
  const j = (await call(`${W}.json`)).j;
  const odd = j.lines.find((x) => x.url === ODD), late = j.lines.find((x) => x.url === LATE);
  assert.equal(odd.counted, false); assert.equal(odd.newest, null, 'a price in EUR is never compared with a Cyber Monday price in USD');
  assert.equal(late.counted, false); assert.equal(late.newest, null);
  assert.deepEqual(j.lines.slice(-2).map((x) => x.url).sort(), [LATE, ODD].sort(), 'they stand last');
  assert.ok(!JSON.stringify(j).includes('amazon'), 'never an Amazon page');
  assert.ok(!/\b(buy|wait)\b/i.test(j.lead), 'no advice in the first sentences');
  assert.ok(!/forecast/i.test(j.lead));
});
await proof('lines: the largest fall first; each carries its lowest price since Black Friday with its day and check_price, as JSON and as a link', async () => {
  await put(SAT, [{ d: '2026-11-27', p: 30, c: 'USD' }, { d: '2026-11-28', p: 25, c: 'USD' }, { d: '2026-11-30', p: 30, c: 'USD' }, { d: '2026-12-02', p: 28, c: 'USD' }], 23);
  const j = (await call(`${W}.json`)).j, s = j.lines.find((x) => x.url === SAT);
  assert.deepEqual(s.lowest_since_black_friday, { price: 25, on: '2026-11-28' }); assert.equal(s.at_lowest, false); assert.deepEqual(s.newest, { price: 28, on: '2026-12-02' });
  assert.equal(j.lines[0].url, P(1)); assert.equal(j.lines[0].change_pct, -10);
  const counted = j.lines.filter((x) => x.counted); for (let k = 1; k < counted.length; k++) assert.ok(counted[k - 1].change_pct <= counted[k].change_pct, 'ordered by the change');
  const h = (await call(W, { accept: 'text/html' })).text;
  for (const x of j.lines) { assert.equal(x.check_price, `${BASE}/deal?url=${encodeURIComponent(x.url)}`); assert.ok(h.includes(`<a href="${BASE}/deal?url=${encodeURIComponent(x.url)}" rel="nofollow">check it now</a>`), x.url); }
  assert.equal(j.every_year, `${BASE}/seen/december`); assert.equal(j.balance, `${BASE}/seen/bfcm`);
  assert.ok(h.includes('<a href="/seen/december">https://mare.test/seen/december</a>')); assert.ok(h.includes('<a href="/seen/bfcm">the weekend balance</a>'));
});
await proof('found: with 13 counted pages the watch stands in the IndexNow lists and in /sitemaps/seen.xml, once; the 301 address never', async () => {
  assert.ok((await sitemapLocs()).filter((x) => x === `${BASE}${W}`).length === 1);
  const out = await core.indexNowDaily(db, BASE, sea, cfg); assert.equal(out.status, 202);
  const list = posts.at(-1).urlList, at = list.indexOf(`${BASE}${W}`);
  assert.ok(at >= 0, 'told once it may be indexed'); assert.ok(at < out.order.hubs + out.order.lists, 'among the hubs and the pages that list');
  assert.ok(!list.includes(`${BASE}${DECEMBER_FIXED.path}`), 'the 301 address is never told');
});
await proof('fixed: /seen/december answers 301 to /seen/december-2026, its JSON to the JSON, the query kept', async () => {
  const a = await call('/seen/december', { accept: 'text/html' }); assert.equal(a.status, 301); assert.equal(a.h.location, `${BASE}${W}`);
  const b = await call('/seen/december.json'); assert.equal(b.status, 301); assert.equal(b.h.location, `${BASE}${W}.json`);
  const c = await call('/seen/december?utm_source=chatgpt.com', { accept: 'text/html' }); assert.equal(c.h.location, `${BASE}${W}?utm_source=chatgpt.com`);
  assert.equal(DECEMBER_FIXED.to, W);
});
await proof('reads: reads of the watch are counted by name in /seen.json december.reads; the sea\'s own calls and a HEAD are not', async () => {
  T0 = D.parse('2026-12-04T09:00:00.000Z');
  const s0 = (await call('/seen.json')).j; assert.ok(!s0.december, 'no reads yet today');
  await call(W, { accept: 'text/html', ua: CHATGPT, ip: '20.0.0.1' });
  await call(`${W}.json`, { ua: CHATGPT, ip: '20.0.0.1' });
  await call(`${W}.json`, { ip: '198.51.100.9' });
  await call(`${W}.json`, { ua: 'MareLiberum-session/1.0', ip: '127.0.0.1' });
  await call(W, { accept: 'text/html', method: 'HEAD', ip: '198.51.100.9' });
  const r = (await call('/seen.json')).j.december.reads; assert.equal(r.day, '2026-12-04'); assert.equal(r.reads, 3);
  const chat = Object.entries(r.by).find(([k]) => /ChatGPT/.test(k)); assert.ok(chat, JSON.stringify(r.by)); assert.equal(chat[1], 2);
  assert.ok(!JSON.stringify(r).includes('198.51.100') && !JSON.stringify(r).includes('20.0.0.1'), 'never an address');
});
await proof('told: /for/bots, the weekend balance, llms.txt and the skill (both copies) name the watch from 1 Dec; on Cyber Monday not yet', async () => {
  const m = await call('/for/bots.md', { accept: 'text/markdown' }); assert.equal(m.status, 200);
  assert.ok(m.text.includes(`## Buy now or wait for Christmas?\n\n${decemberAskedSentence(BASE)}\n`)); assert.ok(!m.text.includes('/mcp/app'));
  assert.ok((await call('/for/bots', { accept: 'text/html' })).text.includes('<h2>Buy now or wait for Christmas?</h2>'));
  const bj = (await call('/seen/bfcm-2026.json')).j; assert.equal(bj.since_cyber_monday, `${BASE}/seen/december`);
  assert.ok((await call('/seen/bfcm-2026', { accept: 'text/html' })).text.includes('<p id="since">What happened since? Measured daily: <a href="/seen/december">https://mare.test/seen/december</a></p>'));
  T0 = D.parse('2026-11-30T10:00:00.000Z');
  const m0 = await call('/for/bots.md', { accept: 'text/markdown', ip: '198.51.100.11' }); assert.ok(!m0.text.includes('Buy now or wait for Christmas?'), 'not on Cyber Monday');
  const b0 = (await call('/seen/bfcm-2026.json', { ip: '198.51.100.11' })).j; assert.equal(b0.since_cyber_monday, undefined);
  assert.ok(!(await call('/seen/bfcm-2026', { accept: 'text/html', ip: '198.51.100.11' })).text.includes('id="since"'));
  T0 = D.parse('2026-12-04T11:00:00.000Z');
  assert.ok(SITE['/llms.txt'].body.includes(decemberAskedSentence('https://mareliberum.dev')));
  const skill = readFileSync(join(ROOT, 'skills/deal-check/SKILL.md'), 'utf8'); assert.equal(skill, SITE['/deal-check.md'].body);
  assert.ok(skill.includes('`GET https://mareliberum.dev/seen/december.json`'));
  assert.equal(JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')).scripts['proof:december'], 'node tools/december-proof.mjs');
});
await proof('end: a measurement after 15 Jan 2027 is never read, and the page says it is final', async () => {
  const END = 'https://end.shop.test/products/after-the-windows';
  await put(END, [{ d: '2026-11-30', p: 70, c: 'USD' }, { d: '2027-01-10', p: 60, c: 'USD' }, { d: '2027-01-18', p: 20, c: 'USD' }], 24);
  T0 = D.parse('2027-01-20T09:00:00.000Z');
  const j = (await call(`${W}.json`)).j, e = j.lines.find((x) => x.url === END);
  assert.deepEqual(e.newest, { price: 60, on: '2027-01-10' }); assert.equal(j.final, true); assert.ok(j.lead.endsWith(' Final: measured until 15 Jan 2027.'), j.lead);
});
console.log(`\n${passed} proofs held, ${failed} failed`);

// ------------------------------------------------------------------ negative controls: each rule broken in a copy, the proof must fail there
let caught = 0, missed = 0;
if (!process.argv.includes('--no-controls')) {
  console.log('\nnegative controls: each rule broken in a copy, the proof must fail there');
  const CONTROLS = [
    ['no fixed address', 'node/core.mjs', 'if (path === DECEMBER_FIXED.path || path === `${DECEMBER_FIXED.path}.json`) return new Response(null, { status: 301', 'if (false) return new Response(null, { status: 301'],
    ['another currency compared', 'node/december.mjs', 'mine = s.filter((x) => x.c === cur);', 'mine = s;'],
    ['a page not measured since counted', 'node/december.mjs', 'x.d > DECEMBER.cm && x.d <= end', 'x.d >= DECEMBER.cm && x.d <= end'],
    ['a measurement after the windows read', 'node/december.mjs', 'x.d > DECEMBER.cm && x.d <= end', 'x.d > DECEMBER.cm'],
    ['an Amazon page counted', 'node/december.mjs', 'if (!row || !bfcmPage(row.url)) return null;', 'if (!row) return null;'],
    ['advice in the verdict', 'node/december.mjs', 'got cheaper, ${w.dearer} dearer', 'got cheaper (buy now), ${w.dearer} dearer'],
    ['the watch indexed while it says noindex', 'node/december.mjs', '(decemberIndexable(decemberOf(rows, day)) ? [DECEMBER.path] : [])', '[DECEMBER.path]'],
    ['the watch never told to IndexNow or the sitemap', 'node/core.mjs', '...decemberIndexedPaths(rows, day)]', ']'],
    ['a line without its check', 'node/december.mjs', ', check_price: checkOf(b0, x.url) });', ' });'],
    ['the sea\'s own reads counted', 'node/decembercall.mjs', 'if (!kv || !label || !/', 'if (!kv || !/'],
    ['a HEAD counted as a read', 'node/core.mjs', "if (req.method === 'GET') await decemberReadCount(", 'await decemberReadCount('],
    ['the watch named on Cyber Monday', 'node/decembercall.mjs', ' && day >= DECEMBER_DAYS.from;', ';'],
  ];
  for (const [name, f, from, to] of CONTROLS) {
    const d2 = mkdtempSync(join(tmpdir(), 'mare-december-ctl-'));
    try {
      cpSync(ROOT, d2, { recursive: true, filter: (src) => !/[\\/](\.git|node_modules)([\\/]|$)/.test(src) });
      const fp = join(d2, f), txt = readFileSync(fp, 'utf8');
      if (!txt.includes(from)) { missed++; console.log(`  FAIL control "${name}": the line to break is gone from ${f}; the control needs updating`); continue; }
      writeFileSync(fp, txt.replace(from, to));
      const r = spawnSync(process.execPath, [join(d2, 'tools/december-proof.mjs'), '--no-controls'], { encoding: 'utf8', timeout: 240_000, env: { ...process.env, NODE_PATH: join(ROOT, 'node_modules') } });
      const out = `${r.stdout}${r.stderr}`, broke = (out.match(/\n  FAIL /g) || []).length;
      if (r.status !== 0 && broke > 0) { caught++; console.log(`  ok   caught: ${name} (${broke} proof${broke === 1 ? '' : 's'} failed)`); }
      else { missed++; console.log(`  FAIL control "${name}" was not caught (exit ${r.status})`); }
    } finally { try { rmSync(d2, { recursive: true, force: true }); } catch {} }
  }
  console.log(`${caught} of ${CONTROLS.length} controls caught`);
}
process.exit(failed || missed ? 1 : 0);
