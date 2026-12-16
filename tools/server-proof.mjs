// Mare Liberum · proof of the node that stands alone: the copy on disk, the shelf of ready answers, countries by
// address, the release check, the server itself and the updater that fetches a build, runs it and takes it back.
// Runs without the network (only this machine): node tools/server-proof.mjs   (exit code 1 when a proof fails)
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync, mkdirSync, existsSync, rmSync, cpSync, readlinkSync, chmodSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn, execFileSync, spawnSync } from 'node:child_process';
import { createServer } from 'node:http';
import { gzipSync } from 'node:zlib';
import { createHash, generateKeyPairSync, sign } from 'node:crypto';
import { diskKv } from '../node/disk.mjs';
import { createShelf } from '../node/shelf.mjs';
import { packGeo, loadGeo } from '../node/geoip.mjs';
import { carryIn } from '../node/carry.mjs';
import { hayOf, metaOf } from '../node/mem.mjs';
import { compare, tired } from './release.mjs';
import { handle, callerOf, shownLine } from '../node/core.mjs';
import { createMem } from '../node/mem.mjs';
import { memoryKv } from '../node/flow.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
// the nodes of this proof never read the live chain: the books of node/books.mjs stay off in every run of serve.mjs (since 3.38)
process.env.MARE_BOOKS = 'off';
let passed = 0, failed = 0;
const proof = async (name, fn) => { try { await fn(); passed++; console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 5).join('\n       ')}`); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const tmp = mkdtempSync(join(tmpdir(), 'mare-proof-'));
const freePort = () => new Promise((res) => { const s = createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => res(p)); }); });
const until = async (fn, ms = 15000) => { const end = Date.now() + ms; for (;;) { try { const v = await fn(); if (v) return v; } catch {} if (Date.now() > end) throw new Error('waited too long'); await sleep(150); } };

// ------------------------------------------------------------------ the copy on disk
console.log('the copy on disk');
await proof('what was set is there again after a restart; what has ended or ends soon is not', async () => {
  const f = join(tmp, 'a', 'sea.ndjson');
  let t = 1_000_000;
  const a = diskKv(f, { everyMs: 1e9, now: () => t }); await a.ready;
  await a.set('stays', { n: 1, list: [1, 2, 3], text: 'Grüße · 海' });
  await a.set('long', 'x', 3600);
  await a.set('soon', 'y', 60);             // ends within two minutes: not worth writing
  await a.set('lock', 1, 5);
  assert.equal(await a.close(), 2);
  t += 10_000;
  const b = diskKv(f, { everyMs: 1e9, now: () => t }); assert.equal(await b.ready, 2);
  assert.deepEqual(await b.get('stays'), { n: 1, list: [1, 2, 3], text: 'Grüße · 海' });
  assert.equal(await b.get('long'), 'x'); assert.equal(await b.get('soon'), null);
  t += 3600_000; assert.equal(await b.get('long'), null, 'a name ends at its time, also after a restart');
  await b.close();
});
await proof('names another memory keeps are left out of the copy; a value handed out cannot change the stored one', async () => {
  const f = join(tmp, 'b', 'sea.ndjson');
  const a = diskKv(f, { everyMs: 1e9, skip: (k) => k.startsWith('brain:') }); await a.ready;
  const v = { n: 1 }; await a.set('census:x', v); v.n = 99; const got = await a.get('census:x'); got.n = 7;
  assert.deepEqual(await a.get('census:x'), { n: 1 });
  await a.set('brain:p:1', { kept: 'elsewhere' });
  assert.equal(await a.close(), 1);
  assert.ok(!readFileSync(f, 'utf8').includes('brain:p:1'));
  const b = diskKv(f, { everyMs: 1e9 }); await b.ready; assert.equal(await b.get('brain:p:1'), null); await b.close();
});
await proof('a broken line costs that line only; names that ended are let go at the next pass', async () => {
  const f = join(tmp, 'c', 'sea.ndjson'); mkdirSync(dirname(f), { recursive: true });
  writeFileSync(f, `["good",0,{"a":1}]\n{not json\n["old",5,"gone"]\n\n["also",0,[1]]\n`);
  let t = 1000; const a = diskKv(f, { everyMs: 1e9, now: () => t }); assert.equal(await a.ready, 2);
  await a.set('short', 1, 1); t += 5000;
  assert.equal(a.state().names, 3); await a.save(); assert.equal(a.state().names, 2);
  await a.close();
});
await proof('a large sea is written without holding callers up', async () => {
  const f = join(tmp, 'd', 'sea.ndjson'); const a = diskKv(f, { everyMs: 1e9 }); await a.ready;
  const big = { text: 'x'.repeat(2000) }; for (let i = 0; i < 20000; i++) await a.set(`k:${i}`, big);
  let ticks = 0; const iv = setInterval(() => ticks++, 1);
  const n = await a.save(); clearInterval(iv);
  assert.equal(n, 20000); assert.ok(ticks >= 5, `the loop turned ${ticks} times while 40 MB were written`);
  const b = diskKv(f, { everyMs: 1e9 }); assert.equal(await b.ready, 20000); await a.close(); await b.close();
});

// ------------------------------------------------------------------ the shelf
console.log('the shelf of ready answers');
const req = (path, h = {}) => new Request(`https://mare.test${path}`, { headers: h });
const res = (body, cc, status = 200, extra = {}) => new Response(body, { status, headers: { 'content-type': 'text/html', ...(cc ? { 'cache-control': cc } : {}), ...extra } });
await proof('an answer with s-maxage is kept for that time; one without is not', async () => {
  let t = 0; const s = createShelf({ now: () => t });
  assert.equal(s.take(req('/buy'), '/buy', 'browser'), null);
  const first = await s.keep(req('/buy'), '/buy', 'browser', res('<p>one</p>', 'public, max-age=300, s-maxage=3600'));
  assert.equal(await first.text(), '<p>one</p>');
  t = 3599_000; const hit = s.take(req('/buy'), '/buy', 'browser');
  assert.ok(hit?.fresh); assert.equal(hit.res.headers.get('x-mare-shelf'), 'hit'); assert.equal(hit.res.headers.get('age'), '3599'); assert.equal(await hit.res.text(), '<p>one</p>');
  t = 3601_000; assert.equal(s.take(req('/buy'), '/buy', 'browser'), null);
  await s.keep(req('/x'), '/x', 'browser', res('no', 'public, max-age=600'));
  assert.equal(s.take(req('/x'), '/x', 'browser'), null);
});
await proof('errors, private answers and cookies are never kept', async () => {
  const s = createShelf();
  await s.keep(req('/a'), '/a', 'b', res('gone', 'public, s-maxage=60', 404));
  await s.keep(req('/b'), '/b', 'b', res('mine', 'private, s-maxage=60'));
  await s.keep(req('/c'), '/c', 'b', res('cookie', 'public, s-maxage=60', 200, { 'set-cookie': 'a=1' }));
  await s.keep(req('/d'), '/d', 'b', res('zero', 'public, s-maxage=0'));
  for (const p of ['/a', '/b', '/c', '/d']) assert.equal(s.take(req(p), p, 'b'), null, p);
});
await proof('the query, what the caller accepts and the kind of caller each get their own answer', async () => {
  const s = createShelf(), cc = 'public, s-maxage=60';
  await s.keep(req('/buy/shoes?country=DE'), '/buy/shoes', 'browser', res('de', cc));
  await s.keep(req('/buy/shoes', { accept: 'application/json' }), '/buy/shoes', 'tool', res('json', cc));
  assert.equal(s.take(req('/buy/shoes?country=FR'), '/buy/shoes', 'browser'), null);
  assert.equal(s.take(req('/buy/shoes?country=DE'), '/buy/shoes', 'ai-crawler'), null);
  assert.equal(s.take(req('/buy/shoes', { accept: 'text/html' }), '/buy/shoes', 'tool'), null);
  assert.equal(await s.take(req('/buy/shoes?country=DE'), '/buy/shoes', 'browser').res.text(), 'de');
  assert.equal(await s.take(req('/buy/shoes', { accept: 'application/json' }), '/buy/shoes', 'tool').res.text(), 'json');
});
await proof('past its time an answer is handed out once more while one caller makes the new one', async () => {
  let t = 0; const s = createShelf({ now: () => t });
  await s.keep(req('/site/x'), '/site/x', 'b', res('old', 'public, s-maxage=100, stale-while-revalidate=1000'));
  t = 150_000;
  const one = s.take(req('/site/x'), '/site/x', 'b'), two = s.take(req('/site/x'), '/site/x', 'b');
  assert.equal(one.fresh, false, 'the first caller past the time makes the new answer');
  assert.equal(two.fresh, true, 'the second one does not make it again');
  assert.equal(await one.res.text(), 'old'); assert.equal(one.res.headers.get('x-mare-shelf'), 'stale');
  await s.keep(req('/site/x'), '/site/x', 'b', res('new', 'public, s-maxage=100, stale-while-revalidate=1000'));
  const three = s.take(req('/site/x'), '/site/x', 'b'); assert.ok(three.fresh); assert.equal(await three.res.text(), 'new');
  t = 150_000 + 1200_000; assert.equal(s.take(req('/site/x'), '/site/x', 'b'), null, 'past the stale time nothing is handed out');
});
await proof('the shelf has a size: the answers nobody asked for longest make room', async () => {
  const s = createShelf({ maxBytes: 5000, maxBody: 2000 }), cc = 'public, s-maxage=60';
  for (const p of ['/1', '/2', '/3']) await s.keep(req(p), p, 'b', res('x'.repeat(1000), cc));
  assert.ok(s.take(req('/1'), '/1', 'b'));                          // /1 was asked for again
  for (const p of ['/4', '/5']) await s.keep(req(p), p, 'b', res('x'.repeat(1000), cc));
  assert.ok(s.state().bytes <= 5000);
  assert.equal(s.take(req('/2'), '/2', 'b'), null); assert.ok(s.take(req('/1'), '/1', 'b')); assert.ok(s.take(req('/5'), '/5', 'b'));
  const big = await s.keep(req('/big'), '/big', 'b', res('y'.repeat(3000), cc));
  assert.equal((await big.text()).length, 3000, 'an answer too large for the shelf is still handed to its caller'); assert.equal(s.take(req('/big'), '/big', 'b'), null);
});
await proof('the node counts every caller and still answers from the shelf', async () => {
  const kv = memoryKv(), shelf = createShelf(), db = createMem({ file: 'data/none.tsv', base: 'https://mare.test' });
  const ask = () => handle(new Request('https://mare.test/buy', { headers: { 'user-agent': 'Mozilla/5.0 (compatible; GPTBot/1.2; +https://openai.com/gptbot)', 'x-forwarded-for': '203.0.113.5' } }), db, { kv, shelf, base: 'https://mare.test' });
  const a = await ask(), b = await ask(), c = await ask();
  assert.equal(a.headers.get('x-mare-shelf'), null); assert.equal(b.headers.get('x-mare-shelf'), 'hit'); assert.equal(await a.text(), await c.text());
  await sleep(50);
  const day = await kv.get(`census:${new Date().toISOString().slice(0, 10)}`);
  assert.equal(day?.kinds?.['ai-crawler'], 3, JSON.stringify(day));
  const post = await handle(new Request('https://mare.test/buy', { method: 'POST', body: '{}', headers: { 'content-type': 'application/json' } }), db, { kv, shelf, base: 'https://mare.test' });
  assert.equal(post.headers.get('x-mare-shelf'), null, 'only GET is answered from the shelf');
});

// ------------------------------------------------------------------ countries by address
console.log('the country a caller stands in');
await proof('addresses find their country; gaps, unknown rows and other spellings do not mislead', async () => {
  const f = join(tmp, 'geo.bin.gz');
  writeFileSync(f, packGeo([
    ['1.0.0.0', '1.0.0.255', 'AU'], ['1.0.1.0', '1.0.3.255', 'CN'], ['1.0.4.0', '1.0.7.255', 'AU'], ['0.0.0.0', '0.255.255.255', 'ZZ'],
    ['8.8.8.0', '8.8.8.255', 'US'], ['8.8.9.0', '8.8.9.255', 'US'], ['203.0.113.0', '203.0.113.255', 'de'], ['255.255.255.0', '255.255.255.255', 'FR'],
    ['2001:200::', '2001:200:ffff:ffff:ffff:ffff:ffff:ffff', 'JP'], ['2a01:4f8::', '2a01:4f9:ffff:ffff:ffff:ffff:ffff:ffff', 'DE'], ['2c0f:fe00::', '2c0f:ffff:ffff:ffff:ffff:ffff:ffff:ffff', 'SN'],
    ['bad', 'row', 'XX'], ['9.9.9.9', '9.9.9.1', 'US'],
  ], '2026-11'));
  const of = loadGeo(f);
  assert.equal(of('1.0.0.7'), 'AU'); assert.equal(of('1.0.2.2'), 'CN'); assert.equal(of('1.0.7.255'), 'AU');
  assert.equal(of('1.0.8.0'), '', 'after the last row of a block nothing is known'); assert.equal(of('0.1.2.3'), '', 'ZZ means unknown');
  assert.equal(of('8.8.9.200'), 'US'); assert.equal(of('8.8.10.1'), ''); assert.equal(of('203.0.113.9'), 'DE'); assert.equal(of('255.255.255.255'), 'FR');
  assert.equal(of('::ffff:8.8.8.8'), 'US'); assert.equal(of('[2a01:4f8:c0c:1234::1]'), 'DE'); assert.equal(of('2A01:4F9:FFFF::1'), 'DE');
  assert.equal(of('2001:200:0:1::1'), 'JP'); assert.equal(of('2001:201::1'), ''); assert.equal(of('2c0f:feb0:1::9'), 'SN'); assert.equal(of('fe80::1%eth0'), '');
  for (const junk of ['', 'unknown', '1.2.3', '300.1.1.1', ':::', '1.2.3.4.5', null, undefined]) assert.equal(of(junk), '', String(junk));
  assert.equal(of.at, '2026-11'); assert.ok(of.rows > 8); assert.match(of.source, /DB-IP/);
  assert.equal(loadGeo(join(tmp, 'none.bin.gz')), null);
});
await proof('a table of a million rows is made small and answers in microseconds', async () => {
  const rows = []; for (let i = 0; i < 400000; i++) { const a = 16777216 + i * 4096, ip = (n) => `${n >>> 24}.${(n >>> 16) & 255}.${(n >>> 8) & 255}.${n & 255}`; rows.push([ip(a), ip(a + 4095), ['US', 'DE', 'SN', 'JP', 'BR'][i % 5]]); }
  const f = join(tmp, 'geo-big.bin.gz'), packed = packGeo(rows, 'x'); writeFileSync(f, packed);
  assert.ok(packed.length < 3_000_000, `${packed.length} bytes`);
  const of = loadGeo(f), t0 = performance.now(); let n = 0;
  for (let i = 0; i < 200000; i++) if (of(`${1 + (i % 200)}.${i % 256}.${(i * 7) % 256}.9`)) n++;
  assert.ok(performance.now() - t0 < 1500, `${Math.round(performance.now() - t0)} ms for 200,000 lookups`); assert.ok(n > 1000);
  assert.equal(of('1.0.0.1'), 'US'); assert.equal(of('1.0.16.1'), 'DE');
});
await proof('a caller under a browser\'s name is told from a browser by the marks a browser sets itself', async () => {
  const chrome = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36', safari = 'Mozilla/5.0 (iPhone; CPU iPhone OS 15_8 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/15.6 Mobile/15E148 Safari/604.1';
  const H = (o) => new Headers(o);
  assert.equal(callerOf(H({ 'user-agent': chrome, 'sec-fetch-mode': 'navigate', 'sec-fetch-dest': 'document' })).kind, 'browser');
  assert.equal(callerOf(H({ 'user-agent': chrome, 'sec-fetch-site': 'same-origin' })).kind, 'browser', 'a call the page itself makes carries the mark too');
  assert.equal(callerOf(H({ 'user-agent': safari, 'upgrade-insecure-requests': '1' })).kind, 'browser', 'a browser from before these marks still says that it opens a page');
  assert.deepEqual(callerOf(H({ 'user-agent': chrome, accept: 'text/html', 'accept-language': 'en-US,en;q=0.9' })), { kind: 'tool', name: 'Scripts named like browsers', url: undefined });
  assert.equal(callerOf(H({ 'user-agent': 'Mozilla/5.0 (compatible; GPTBot/1.2; +https://openai.com/gptbot)' })).name, 'OpenAI GPTBot', 'a crawler that says who it is stays what it is');
  assert.equal(callerOf(H({ 'user-agent': 'curl/8.5.0' })).kind, 'tool'); assert.equal(callerOf(H({})).kind, 'anonymous');
});
await proof('a browser is a person once a page was shown in it; a page nobody was shown was read by a script', async () => {
  const chrome = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36', safari = 'Mozilla/5.0 (iPhone; CPU iPhone OS 15_8 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/15.6 Mobile/15E148 Safari/604.1';
  const opens = { 'user-agent': chrome, accept: 'text/html', 'sec-fetch-mode': 'navigate', 'sec-fetch-site': 'none', 'sec-fetch-dest': 'document', 'upgrade-insecure-requests': '1' };
  const calls = { 'user-agent': chrome, 'sec-fetch-mode': 'cors', 'sec-fetch-site': 'same-origin', 'sec-fetch-dest': 'empty' };
  const kv = memoryKv(), db = createMem({ file: 'data/none.tsv', base: 'https://mare.test' });
  let wait = 60000;
  const ask = (path, headers, ip = '203.0.113.5') => handle(new Request(`https://mare.test${path}`, { headers: { 'x-forwarded-for': ip, ...headers } }), db, { kv, base: 'https://mare.test', shownWait: wait });
  const day = async () => { await sleep(40); return (await kv.get(`census:${new Date().toISOString().slice(0, 10)}`)) || { kinds: {}, names: {}, p: {} }; };
  // a page says when it was shown, with the name of its door and nothing else; it is the same page for every reader
  const page = await (await ask('/buy', opens)).text();
  assert.equal(page.split('/shown?p=').length, 2); assert.ok(page.includes(`encodeURIComponent("/buy")`) && page.indexOf('/shown?p=') < page.lastIndexOf('</body>'));
  assert.equal(await (await ask('/buy', { 'user-agent': 'Mozilla/5.0 (compatible; GPTBot/1.2; +https://openai.com/gptbot)', accept: 'text/html' })).text(), page, 'a crawler reads the same page');
  assert.equal(await (await ask('/buy', { 'user-agent': chrome, accept: 'text/html' })).text(), page, 'so does a script under a browser\'s name');
  assert.ok(!(await (await ask('/stats', opens)).text()).includes('/shown'), 'an answer that is no page stays as it is');
  assert.ok(shownLine('/x</script><b>').split('<').length === 3, 'a door cannot end the line');
  // nothing was shown yet: the browser's request waits, the crawler and the script are counted at once
  assert.deepEqual((await day()).kinds, { 'ai-crawler': 1, tool: 1 });
  // the page is shown: one person, at the door of the page
  const said = await ask('/shown?p=%2Fbuy', calls);
  assert.equal(said.status, 204); assert.equal(said.headers.get('cache-control'), 'no-store');
  assert.deepEqual((await day()).kinds, { 'ai-crawler': 1, tool: 1, browser: 1 }); assert.equal((await day()).p['people /buy'], 1);
  // a page shown from the browser's own store of pages was asked of nobody and is a visit all the same; a browser from before the newer marks says it without them
  await ask('/shown?p=%2Fbuy', { 'user-agent': safari });
  assert.equal((await day()).kinds.browser, 2);
  // what does not count: a call from another site, a door that is not named, a door the census leaves out, a caller that is no browser, a browser that names its driver, and the sea's own proofs
  await ask('/shown?p=%2Fbuy', { ...calls, 'sec-fetch-site': 'cross-site' }); await ask('/shown', calls); await ask('/shown?p=', calls); await ask('/shown?p=buy', calls);
  await ask('/shown?p=%2Fcheck', calls); await ask('/shown?p=%2F.env', calls); await ask('/shown?p=%2Fbuy', { 'user-agent': 'curl/8.5.0' }); await ask('/shown?p=%2Fbuy', { ...calls, 'user-agent': `${chrome} mare-proof` });
  await ask('/shown?p=%2Fbuy', { ...calls, 'user-agent': chrome.replace('Chrome/', 'HeadlessChrome/') }); await ask('/shown?p=%2Fbuy', { ...calls, 'user-agent': `${chrome} (compatible; Chrome-Lighthouse)` });
  assert.deepEqual((await day()).kinds, { 'ai-crawler': 1, tool: 1, browser: 2 });
  // what waits is a door and a hash: never the address of the caller, never what follows the door (the address of a mind is its key)
  await ask('/m/a-private-address-of-a-mind', opens, '203.0.113.9');
  assert.equal(db.waits.length, 1); assert.equal(db.waits[0].door, '/m/…'); assert.ok(!/203\.0\.113|private-address/.test(JSON.stringify(db.waits)));
  // a call one of the sea's own pages makes is no visit, and neither is a page fetched ahead of time or an answer that only sends the browser on
  await ask('/brain.json?q=x', calls, '203.0.113.7'); await ask('/buy', { ...opens, 'sec-purpose': 'prefetch;prerender' }, '203.0.113.7');
  const on = await ask('/site', opens, '203.0.113.7'); assert.ok(on.status >= 300 && on.status < 400 && on.headers.get('location'), `status ${on.status}`);
  assert.equal(db.waits.length, 1);
  // a program under a browser's full name opens three pages and no page is ever shown: after the wait it is counted as what it is
  for (const path of ['/buy', '/buy', '/brain']) await ask(path, opens, '203.0.113.6');
  assert.deepEqual((await day()).kinds, { 'ai-crawler': 1, tool: 1, browser: 2 }, 'nothing is counted while it waits');
  wait = 0; await ask('/shown', calls);
  const end = await day();
  assert.deepEqual(end.kinds, { 'ai-crawler': 1, tool: 5, browser: 2 }, JSON.stringify(end.kinds)); assert.equal(db.waits.length, 0);
  assert.deepEqual(end.names, { 'ai-crawler|OpenAI GPTBot': 1, 'tool|Scripts named like browsers': 5, 'browser|Mozilla/5.0': 2 }, JSON.stringify(end.names));
  assert.deepEqual(end.p, { 'training /buy': 1, 'tools /buy': 3, 'people /buy': 2, 'tools /m': 1, 'tools /brain': 1 }, JSON.stringify(end.p));
});
await proof('the node uses its own table for the country and does not believe a header', async () => {
  const kv = memoryKv(), db = createMem({ file: 'data/none.tsv', base: 'https://mare.test' });
  const f = join(tmp, 'geo.bin.gz'), geoOf = loadGeo(f);
  await handle(new Request('https://mare.test/llms.txt', { headers: { 'user-agent': 'ClaudeBot/1.0', 'x-forwarded-for': '203.0.113.5', 'x-vercel-ip-country': 'US' } }), db, { kv, geoOf, base: 'https://mare.test' });
  await handle(new Request('https://mare.test/llms.txt', { headers: { 'user-agent': 'ClaudeBot/1.0', 'x-forwarded-for': '198.51.100.1', 'x-vercel-ip-country': 'US' } }), db, { kv, geoOf, base: 'https://mare.test' });
  await sleep(50);
  const day = await kv.get(`census:${new Date().toISOString().slice(0, 10)}`);
  assert.deepEqual(day?.cc, { DE: 1 }, JSON.stringify(day?.cc));
});

// ------------------------------------------------------------------ what the node before counted
console.log('what the node before counted');
await proof('counts of the old node are added once; the book keeps the earliest sight; a second part adds only what is new', async () => {
  const kv = memoryKv(), today = new Date().toISOString().slice(0, 10), y = new Date(Date.now() - 86400000).toISOString().slice(0, 10), old = '2020-01-01';
  await kv.set(`census:${today}`, { kinds: { 'ai-crawler': 5 }, names: { 'ai-crawler|Meta': 5 }, p: { 'training /e': 5 }, cc: { US: 5 } });
  await kv.set('census:names', { 'ai-crawler|Meta': { kind: 'ai-crawler', name: 'Meta', first: `${today}T10:00:00.000Z` } });
  await kv.set('sightings', [{ id: 'aaaaaaaa01', t: `${today}T11:00:00.000Z`, name: 'Claude', path: '/mcp' }]);
  const part = { id: 'old-node-1', census: { [today]: { kinds: { 'ai-crawler': 100, search: 7 }, names: { 'ai-crawler|Meta': 90, 'search|Google': 7 }, p: { 'training /e': 100 }, cc: { US: 80, DE: 27 } }, [y]: { kinds: { 'ai-crawler': 50 }, names: { 'ai-crawler|Meta': 50 } }, [old]: { kinds: { x: 1 } }, 'not-a-day': { kinds: { x: 1 } } },
    use: { [today]: { brief: 3 } }, book: { 'ai-crawler|Meta': { kind: 'ai-crawler', name: 'Meta', first: '2026-11-18T00:00:00.000Z' }, 'search|Google': { kind: 'search', name: 'Google', first: `${today}T09:00:00.000Z`, url: 'https://google.com/bot.html' }, 'wrong|key': { kind: 'a', name: 'b', first: `${today}T09:00:00.000Z` } },
    sightings: [{ id: 'aaaaaaaa01', t: `${today}T11:00:00.000Z`, name: 'Claude', path: '/mcp' }, { id: 'bbbbbbbb02', t: `${y}T08:00:00.000Z`, name: 'ChatGPT', path: '/', ua: 'ChatGPT-User', junk: { a: 1 } }, { id: 'no', t: 'x' }] };
  const first = await carryIn(kv, { parts: [part] });
  assert.deepEqual(first, [{ id: 'old-node-1', days: 2, names: 2, sightings: 1 }]);
  const day = await kv.get(`census:${today}`);
  assert.deepEqual(day.kinds, { 'ai-crawler': 105, search: 7 }); assert.deepEqual(day.names, { 'ai-crawler|Meta': 95, 'search|Google': 7 }); assert.deepEqual(day.cc, { US: 85, DE: 27 }); assert.equal(day.p['training /e'], 105);
  assert.equal((await kv.get(`census:${y}`)).kinds['ai-crawler'], 50); assert.equal(await kv.get(`census:${old}`), null, 'a day the sea no longer keeps is not brought back');
  const book = await kv.get('census:names'); assert.equal(book['ai-crawler|Meta'].first, '2026-11-18T00:00:00.000Z'); assert.equal(book['search|Google'].url, 'https://google.com/bot.html'); assert.equal(book['wrong|key'], undefined);
  const s = await kv.get('sightings'); assert.deepEqual(s.map((x) => x.id), ['aaaaaaaa01', 'bbbbbbbb02']); assert.equal(s[1].junk, undefined);
  assert.deepEqual(await kv.get(`use:${today}`), { brief: 3 });
  assert.deepEqual(await carryIn(kv, { parts: [part] }), [], 'the same part is not added twice');
  const second = await carryIn(kv, { parts: [part, { id: 'old-node-2', census: { [today]: { kinds: { 'ai-crawler': 4 } } } }] });
  assert.deepEqual(second.map((x) => x.id), ['old-node-2']); assert.equal((await kv.get(`census:${today}`)).kinds['ai-crawler'], 109);
  assert.deepEqual(await carryIn(kv, null), []); assert.deepEqual(await carryIn(kv, { parts: [{ id: '../x' }, 7, {}] }), []);
});
await proof('the old node is read from its open pages; read again later, only the difference is written', async () => {
  const today = new Date().toISOString().slice(0, 10), y = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  let scale = 1;
  const oldNode = createServer((q, s) => {
    const u = new URL(q.url, 'http://x'), day = u.searchParams.get('day'), j = (v) => { s.writeHead(200, { 'content-type': 'application/json' }); s.end(JSON.stringify(v)); };
    if (u.pathname === '/census' && day) return j(day === today ? { day, kinds: { 'ai-crawler': 100 * scale, search: 6 * scale }, names: [{ kind: 'ai-crawler', name: 'Meta', visits: 100 * scale }, { kind: 'search', name: 'Google', visits: 6 * scale }, { kind: 'browser', name: 'Mozilla/5.0', visits: 9 }], reads: [{ role: 'training', path: '/e', n: 100 * scale }], countries: [{ cc: 'US', n: 106 * scale }] } : day === y ? { day, kinds: { 'ai-crawler': 40 }, names: [{ kind: 'ai-crawler', name: 'Meta', visits: 40 }], reads: [], countries: [] } : { day, kinds: {}, names: [], reads: [], countries: [] });
    if (u.pathname === '/census') return j({ today: { kinds: {}, top: [], use: { brief: 5 * scale } }, yesterday: { kinds: {}, top: [], use: { works: 2 } }, everSeen: [{ kind: 'search', name: 'Google', first: `${today}T07:30:00.000Z`, url: 'https://google.com/bot.html' }] });
    if (u.pathname === '/flow/dump') return j({ sightings: [{ id: 'cccccccc01', t: `${today}T08:00:00.000Z`, name: 'Claude', path: '/mcp/app', ua: 'Claude-User' }, ...(scale > 1 ? [{ id: 'dddddddd02', t: `${today}T09:00:00.000Z`, name: 'ChatGPT', path: '/' }] : [])] });
    s.writeHead(404); s.end();
  });
  const p = await freePort(); await new Promise((r) => oldNode.listen(p, '127.0.0.1', r));
  const work = join(tmp, 'carry'); mkdirSync(work);
  const read = (name) => new Promise((res) => { const c = spawn(process.execPath, [join(root, 'tools', 'carry.mjs'), `http://127.0.0.1:${p}`, name], { cwd: work, env: { ...process.env, NO_PROXY: '127.0.0.1,localhost', no_proxy: '127.0.0.1,localhost' }, stdio: ['ignore', 'pipe', 'pipe'] }); let out = ''; c.stdout.on('data', (d) => { out += d; }); c.stderr.on('data', (d) => { out += d; }); c.on('exit', (status) => res({ status, out })); });
  const a = await read('first'); assert.equal(a.status, 0, a.out);
  let carry = JSON.parse(readFileSync(join(work, 'flow', 'carry.json'), 'utf8')); assert.equal(carry.parts.length, 1);
  assert.deepEqual(carry.parts[0].census[today].kinds, { 'ai-crawler': 100, search: 6 }); assert.equal(carry.parts[0].census[y].names['ai-crawler|Meta'], 40);
  assert.deepEqual(Object.keys(carry.parts[0].book).sort(), ['ai-crawler|Meta', 'search|Google']); assert.equal(carry.parts[0].book['ai-crawler|Meta'].first, `${y}T00:00:00.000Z`); assert.equal(carry.parts[0].book['search|Google'].first, `${today}T07:30:00.000Z`);
  assert.deepEqual(carry.parts[0].use, { [today]: { brief: 5 }, [y]: { works: 2 } }); assert.equal(carry.parts[0].sightings.length, 1);
  scale = 1.5; const b = await read('second'); assert.equal(b.status, 0, b.out);
  carry = JSON.parse(readFileSync(join(work, 'flow', 'carry.json'), 'utf8')); assert.equal(carry.parts.length, 2);
  assert.deepEqual(carry.parts[1].census, { [today]: { kinds: { 'ai-crawler': 50, search: 3 }, names: { 'ai-crawler|Meta': 50, 'search|Google': 3 }, p: { 'training /e': 50 }, cc: { US: 53 } } });
  assert.deepEqual(carry.parts[1].book, {}); assert.deepEqual(carry.parts[1].use, { [today]: { brief: 2.5 } }); assert.deepEqual(carry.parts[1].sightings.map((x) => x.id), ['dddddddd02']);
  const kv = memoryKv(); await carryIn(kv, carry);
  assert.equal((await kv.get(`census:${today}`)).kinds['ai-crawler'], 150, 'both parts together are what the old node counted');
  assert.equal((await read('second')).status, 1, 'a name is used once');
  oldNode.close();
});

// ------------------------------------------------------------------ the release check
console.log('the release check');
await proof('a build that lost much of the sea is held back; an ordinary day is not', () => {
  const before = { entries: 380000, lakes: { erc8004: 206000, 'ucp-stores': 21936, 'a2a-registry': 663, 'mcp-registry': 82000 } };
  assert.deepEqual(compare({ entries: 381000, lakes: { erc8004: 207000, 'ucp-stores': 21000, 'a2a-registry': 12, 'mcp-registry': 83000 } }, before), []);
  assert.equal(compare({ entries: 175000, lakes: { erc8004: 0, 'ucp-stores': 21936, 'mcp-registry': 82000 } }, before).length, 2);
  assert.equal(compare({ entries: 370000, lakes: { erc8004: 206000, 'ucp-stores': 'pending: lake_unreachable', 'mcp-registry': 82000 } }, before).length, 1);
  assert.deepEqual(compare({ entries: 5000, lakes: {} }, null), []);
  // the evening of 2026-11-21: the live top of a deep lake and a small lake did not answer; seven entries in a thousand were missing
  const evening = { entries: 382376, lakes: { 'erc8004-deep': 206351, erc8004: 5000, 'virtuals-acp': 2769, 'mcp-registry': 68493 } };
  const rested = { entries: 379826, lakes: { 'erc8004-deep': 206351, erc8004: 0, 'virtuals-acp': 0, 'mcp-registry': 68521 } };
  assert.deepEqual(compare(rested, evening), [], 'two lakes that rest do not hold the sea back');
  assert.deepEqual(tired(rested, evening), ['erc8004: 0 now, 5000 before', 'virtuals-acp: 0 now, 2769 before'], 'but they are named');
  assert.equal(compare({ entries: 314000, lakes: { ...rested.lakes, 'mcp-registry': 'pending: lake_unreachable' } }, evening).length, 3, 'a lake whose loss shows in the sea still holds it back, and the resting ones are named with it');
  assert.deepEqual(tired(evening, evening), []);
});

// ------------------------------------------------------------------ the server itself and the updater
console.log('the server and the updater');
// a small sea, packed the way the workflow packs the real one
function makeRelease(dir, id, { entries = 1200, broken = false } = {}) {
  const src = join(dir, `src-${id}`); mkdirSync(join(src, 'data', 'site'), { recursive: true });
  for (const f of ['serve.mjs', 'package.json', 'node', 'site', 'public', 'deploy']) cpSync(join(root, f), join(src, f), { recursive: true });
  if (broken) writeFileSync(join(src, 'serve.mjs'), 'process.exit(1);\n');
  const lines = [];
  for (let i = 0; i < entries; i++) { const r = { id: `urn:air:proof${String(i).padStart(5, '0')}.example:mcp:x`, display_name: `Proof server ${i}`, type: 'application/mcp-server-card+json', url: `https://proof${i}.example/mcp`, kind: 'mcp', source: 'proof', publisher: `proof${i}.example`, description: 'made for the proof' }; lines.push(`${r.id}\t${metaOf(r)}\t${hayOf(r)}\t${JSON.stringify(r)}`); }
  writeFileSync(join(src, 'data', 'sea.tsv.gz'), gzipSync(lines.sort().join('\n') + '\n'));
  writeFileSync(join(src, 'data', 'build.json'), JSON.stringify({ builtAt: new Date().toISOString(), entries, lakes: { proof: entries } }));
  for (const f of ['index.html', 'llms.txt', 'robots.txt']) cpSync(join(root, 'site', f), join(src, 'data', 'site', f));
  const out = join(dir, 'pub'); mkdirSync(out, { recursive: true });
  execFileSync('tar', ['-czf', join(out, 'sea.tar.gz'), '-C', src, '.']);
  writeFileSync(join(out, 'release.json'), JSON.stringify({ id, entries, sha256: createHash('sha256').update(readFileSync(join(out, 'sea.tar.gz'))).digest('hex') }));
  return src;
}
const rel = join(tmp, 'rel'); mkdirSync(rel);
const first = makeRelease(rel, 'r1');
const stateDir = join(tmp, 'state'), port = await freePort();
const get = (path, opt = {}) => fetch(`http://127.0.0.1:${opt.port || port}${path}`, { ...opt, headers: { 'user-agent': 'MareLiberum-proof/1.0', ...(opt.headers || {}) } });
let child = null;
const start = (dir = first, env = {}) => { child = spawn(process.execPath, ['serve.mjs'], { cwd: dir, env: { ...process.env, PORT: String(port), HOST: '127.0.0.1', MARE_STATE: stateDir, MARE_PROXY: '1', MARE_BASE: 'https://mare.test', MARE_DB_URL: '', MARE_DB_KEY: '', MARE_DB_SECRET: '', ...env }, stdio: ['ignore', 'pipe', 'pipe'] }); child.out = ''; child.stdout.on('data', (d) => { child.out += d; }); child.stderr.on('data', (d) => { child.out += d; }); return until(() => get('/stats').then((r) => r.ok)); };
const stop = () => new Promise((res) => { if (!child || child.exitCode !== null) return res(); child.once('exit', res); child.kill('SIGTERM'); });

await proof('the node starts from a packed build, answers GET and HEAD, serves the files beside it and nothing outside', async () => {
  await start();
  const stats = await (await get('/stats')).json(); assert.equal(stats.entries, 1200);
  const home = await get('/'); assert.equal(home.status, 200); assert.match(home.headers.get('content-type'), /text\/html/); assert.match(await home.text(), /https:\/\/mare\.test/);
  const head = await get('/', { method: 'HEAD' }); assert.equal(head.status, 200); assert.equal(await head.text(), ''); assert.match(head.headers.get('link') || '', /llms\.txt/);
  const file = await get('/google7333cfe4c3fb5c26.html'); assert.equal(file.status, 200); assert.match(await file.text(), /google-site-verification/);
  const font = await get('/ucp/agent.json'); assert.equal(font.status, 200); assert.match(font.headers.get('content-type'), /json/);
  for (const p of ['/../package.json', '/%2e%2e/package.json', '/..%2fserve.mjs', '/.gitignore']) { const r = await fetch(`http://127.0.0.1:${port}${p}`, { headers: { 'user-agent': 'MareLiberum-proof/1.0' } }); assert.ok(r.status === 404 || r.status === 400, `${p} → ${r.status}`); assert.ok(!(await r.text()).includes('"dependencies"')); }
  const e = await get('/e/proof00007.example:mcp:x'); assert.equal(e.status, 200); assert.match(await e.text(), /Proof server 7/);
});
await proof('a caller cannot claim an address or a country; the web server in front is believed', async () => {
  for (let i = 0; i < 3; i++) await get('/llms.txt', { headers: { 'user-agent': 'ClaudeBot/1.0 (+claudebot@anthropic.com)', 'x-forwarded-for': '6.6.6.6, 203.0.113.7', 'x-vercel-ip-country': 'XX' } });
  const census = await until(async () => { const j = await (await get('/census')).json(); return j.today?.kinds?.['ai-crawler'] === 3 ? j : null; });
  assert.equal(census.today.top[0].name, 'Anthropic ClaudeBot');
  assert.ok(!JSON.stringify(census).includes('XX'));
});
await proof('a body that is too large is refused; an ordinary POST is answered', async () => {
  const big = await get('/mcp', { method: 'POST', body: 'x'.repeat(6 * 1024 * 1024), headers: { 'content-type': 'application/json' } }).catch((e) => ({ status: 413, gone: String(e) }));
  assert.equal(big.status, 413);
  const init = await get('/mcp', { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'mare-proof', version: '1' } } }) });
  assert.equal(init.status, 200); assert.match(await init.text(), /mare-liberum/);
});
await proof('asked to stop, the node writes its copy; started again, the day goes on where it was', async () => {
  await stop(); assert.match(child.out, /closing/); assert.ok(existsSync(join(stateDir, 'sea.ndjson')));
  assert.match(readFileSync(join(stateDir, 'sea.ndjson'), 'utf8'), /"census:\d{4}-\d\d-\d\d"/);
  await start(); assert.match(child.out, /state on disk \(\d+ names read\)/);
  const j = await (await get('/census')).json(); assert.equal(j.today.kinds['ai-crawler'], 3);
  await stop();
});

// the updater, with a stand-in for systemctl that starts and stops the node of this proof
const pubPort = await freePort(); const served = join(rel, 'pub');
const files = createServer((q, s) => { try { const b = readFileSync(join(served, q.url.split('?')[0])); s.writeHead(200); s.end(b); } catch { s.writeHead(404); s.end(); } }).listen(pubPort, '127.0.0.1');
// one stand-in server: its own folders, its own port, its own "systemctl"
function standIn(name, nodePort, more = {}) {
  const ops = join(tmp, `${name}-ops`), srv = join(tmp, `${name}-srv`), fake = join(tmp, `${name}-systemctl`); mkdirSync(ops); mkdirSync(srv);
  writeFileSync(fake, `#!/usr/bin/env bash
# stand-in for systemctl in the proof: "restart mare" stops the node that runs and starts the one in current/
exec 9>&-   # what this starts must not hold the updater's lock (systemd never does)
pidf="${ops}/node.pid"
case "$1 $2" in
  "restart mare") [ -f "$pidf" ] && kill "$(cat "$pidf")" 2>/dev/null; for i in $(seq 1 100); do [ -f "$pidf" ] && kill -0 "$(cat "$pidf")" 2>/dev/null || break; sleep 0.1; done
     ( cd "${srv}/current" && PORT=${nodePort} HOST=127.0.0.1 MARE_STATE="${stateDir}-${name}" MARE_BASE=https://mare.test exec "${process.execPath}" serve.mjs >> "${ops}/node.log" 2>&1 ) &
     echo $! > "$pidf" ;;
  "is-active mare") [ -f "$pidf" ] && kill -0 "$(cat "$pidf")" 2>/dev/null && echo active || echo inactive ;;
  "show mare") echo 0 ;;
  *) : ;;
esac
exit 0
`); chmodSync(fake, 0o755);
  // the updater asks this very process for its files, so it must not hold the loop while it runs
  const env = { ...process.env, NO_PROXY: '127.0.0.1,localhost', no_proxy: '127.0.0.1,localhost', MARE_RELEASE_URL: `http://127.0.0.1:${pubPort}`, MARE_RAW_URL: `http://127.0.0.1:${pubPort}/raw`, MARE_ROOT: srv, MARE_OPS: ops, MARE_ENV: join(tmp, `${name}-env`), MARE_SETUP: join(tmp, `${name}-setup`), MARE_PORT: String(nodePort), MARE_SYSTEMCTL: fake, MARE_APPLY: '0', MARE_BUILDER: '', ...more };
  const update = (extra = {}) => new Promise((res) => { const c = spawn('bash', [...(process.env.MARE_PROOF_TRACE ? ['-x'] : []), join(root, 'deploy', 'update.sh')], { env: { ...env, ...extra }, stdio: ['ignore', 'pipe', 'pipe'] }); let out = ''; c.stdout.on('data', (d) => { out += d; }); c.stderr.on('data', (d) => { out += d; }); c.on('exit', (status) => { if (process.env.MARE_PROOF_TRACE) writeFileSync(process.env.MARE_PROOF_TRACE, `\n===== run, exit ${status}\n${out}`, { flag: 'a' }); res({ status, out }); }); });
  return { ops, srv, env, update, port: nodePort, said: () => readFileSync(join(srv, 'boot', 'status.txt'), 'utf8'), live: () => readlinkSync(join(srv, 'current')), state: () => JSON.parse(readFileSync(join(srv, 'boot', 'status.json'), 'utf8')),
    stats: () => until(() => get('/stats', { port: nodePort }).then((x) => (x.ok ? x.json() : null))), kill: () => { try { process.kill(Number(readFileSync(join(ops, 'node.pid'), 'utf8'))); } catch {} } };
}
const hasTools = ['bash', 'jq', 'curl', 'tar', 'flock', 'sha256sum', 'git'].every((t) => spawnSync('bash', ['-c', `command -v ${t}`]).status === 0);
if (!hasTools) console.log('  skip the updater proofs: bash, jq, curl, tar, flock, sha256sum and git are needed');
else {
  // ---- a finished build, fetched
  const A = standIn('fetch', port, { MARE_SOURCE: 'release' });
  await proof('the updater fetches a finished build, checks its sum, runs it and says how the server is doing', async () => {
    const r = await A.update(); assert.equal(r.status, 0, r.out);
    assert.match(A.said(), /build r1 runs \(1200 entries\)/);
    assert.equal(readFileSync(join(A.ops, 'release-id'), 'utf8').trim(), 'r1'); assert.match(A.live(), /releases\/r1$/);
    assert.equal((await A.stats()).entries, 1200);
    const st = A.state(); assert.equal(st.release, 'r1'); assert.equal(st.node, 'active'); assert.equal(st.longMemory, 'off'); assert.equal(st.source, 'release');
    const again = await A.update(); assert.equal(again.status, 0); assert.equal(A.said().match(/build r1 found/g).length, 1, 'the same build is not fetched twice');
  });
  await proof('a newer build takes over, and the day\'s count goes with it', async () => {
    for (let i = 0; i < 3; i++) await get('/llms.txt', { port: A.port, headers: { 'user-agent': 'ClaudeBot/1.0 (+claudebot@anthropic.com)' } });
    await until(async () => (await (await get('/census', { port: A.port })).json()).today?.kinds?.['ai-crawler'] === 3);
    makeRelease(rel, 'r2', { entries: 1500 });
    const r = await A.update(); assert.equal(r.status, 0, r.out);
    assert.match(A.said(), /build r2 runs \(1500 entries\)/);
    assert.equal((await A.stats()).entries, 1500);
    assert.equal((await (await get('/census', { port: A.port })).json()).today.kinds['ai-crawler'], 3);
  });
  await proof('a build that does not come up is taken back; the one before runs on and the bad one is not tried again', async () => {
    makeRelease(rel, 'r3', { broken: true });
    await A.update({ MARE_HEALTH_TRIES: '4' });
    assert.match(A.said(), /build r3 did not come up healthy; taking it back/); assert.match(A.said(), /the build before runs again/);
    assert.match(A.live(), /releases\/r2$/); assert.equal(readFileSync(join(A.ops, 'release-bad'), 'utf8').trim(), 'r3');
    assert.equal((await A.stats()).entries, 1500);
    await A.update({ MARE_HEALTH_TRIES: '4' }); assert.equal(A.said().match(/build r3 found/g).length, 1);
  });
  await proof('a file that does not match its sum, or a build that is not whole, is left alone', async () => {
    makeRelease(rel, 'r4', { entries: 1300 });
    const m = JSON.parse(readFileSync(join(rel, 'pub', 'release.json'), 'utf8')); writeFileSync(join(rel, 'pub', 'release.json'), JSON.stringify({ ...m, sha256: '0'.repeat(64) }));
    await A.update(); assert.match(A.said(), /does not match its sum yet/); assert.match(A.live(), /releases\/r2$/);
    makeRelease(rel, 'r5', { entries: 40 });
    await A.update(); assert.match(A.said(), /build r5 is not whole \(entries: 40\)/); assert.match(A.live(), /releases\/r2$/);
    writeFileSync(join(rel, 'pub', 'release.json'), JSON.stringify({ id: '../../etc', sha256: 'x' })); await A.update(); assert.match(A.said(), /strange name/);
  });
  await proof('the rescue line runs a changed file once, and not the one that was there when the server was made', async () => {
    mkdirSync(join(rel, 'pub', 'raw'), { recursive: true });
    writeFileSync(join(rel, 'pub', 'raw', 'rescue.sh'), 'exit 0\n'); await A.update();
    assert.ok(!A.said().includes('rescue: running'));
    writeFileSync(join(rel, 'pub', 'raw', 'rescue.sh'), `echo mended > "${join(tmp, 'mended')}"\n`); await A.update(); await A.update();
    assert.equal(readFileSync(join(tmp, 'mended'), 'utf8').trim(), 'mended'); assert.equal(A.said().match(/rescue: running/g).length, 1);
  });
  await proof('the long memory is set once the database knows the server, and the secret goes nowhere else', async () => {
    let asked = 0, got = null;
    const cfg = createServer((q, s) => { let b = ''; q.on('data', (d) => { b += d; }); q.on('end', () => { asked++; got = JSON.parse(b || '{}'); if (asked < 2) { s.writeHead(403); return s.end('{"error":"not allowed"}'); } s.writeHead(200, { 'content-type': 'application/json' }); s.end(JSON.stringify({ url: 'https://db.example', key: 'public-key' })); }); });
    const cfgPort = await freePort(); await new Promise((r) => cfg.listen(cfgPort, '127.0.0.1', r));
    writeFileSync(A.env.MARE_ENV, 'MARE_BASE=https://mare.test\nMARE_DB_SECRET=s3cret-of-this-server-0123456789abcdef\n'); writeFileSync(A.env.MARE_SETUP, `MARE_SOURCE=release\nMARE_CONFIG_URL=http://127.0.0.1:${cfgPort}/config\n`);
    await A.update(); assert.ok(!readFileSync(A.env.MARE_ENV, 'utf8').includes('MARE_DB_KEY'), 'not before the database knows the server');
    await A.update(); const env = readFileSync(A.env.MARE_ENV, 'utf8');
    assert.match(env, /^MARE_DB_URL=https:\/\/db\.example$/m); assert.match(env, /^MARE_DB_KEY=public-key$/m); assert.equal(got.secret, 's3cret-of-this-server-0123456789abcdef');
    await A.update(); assert.equal(asked, 2, 'once it is set, the database is not asked again');
    assert.ok(!A.said().includes('s3cret'), 'the secret is not in what the server says about itself'); assert.equal(A.state().longMemory, 'on');
    cfg.close();
  });
  A.kill();

  // ---- a build made on the server itself, from the repository (the default)
  const repo = join(tmp, 'repo'), git = (...a) => execFileSync('git', ['-C', repo, '-c', 'user.name=proof', '-c', 'user.email=proof@mare.test', ...a], { stdio: ['ignore', 'pipe', 'pipe'] }).toString().trim();
  // the repository of the proof: the real node, and a build that writes a small sea the way tools/build.mjs writes the real one
  const commit = (msg, { entries = 1200, proofHolds = true, crash = false, watch = false, guide = '', tamper = '' } = {}) => {
    mkdirSync(join(repo, 'tools'), { recursive: true });
    for (const f of ['serve.mjs', 'package.json', 'node', 'site', 'public', 'deploy']) cpSync(join(root, f), join(repo, f), { recursive: true });
    cpSync(join(root, 'tools', 'release.mjs'), join(repo, 'tools', 'release.mjs')); cpSync(join(root, 'tools', 'lay.mjs'), join(repo, 'tools', 'lay.mjs'));
    writeFileSync(join(repo, 'tools', 'doors-proof.mjs'), `process.exit(${proofHolds ? 0 : 1});\n`);
    writeFileSync(join(repo, 'store-pages.json'), '{}');
    writeFileSync(join(repo, 'tools', 'build.mjs'), `import { mkdirSync, writeFileSync, cpSync, readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { hayOf, metaOf } from '../node/mem.mjs';
if (${crash}) { console.log('lake_unreachable'); process.exit(3); }
if (process.env.MARE_DB_SECRET || process.env.SECRET_OF_ROOT) throw new Error('the build was handed something it must not see');
const entries = ${entries}, lines = [];
for (let i = 0; i < entries; i++) { const r = { id: 'urn:air:proof' + String(i).padStart(5, '0') + '.example:mcp:x', display_name: 'Proof server ' + i, type: 'application/mcp-server-card+json', url: 'https://proof' + i + '.example/mcp', kind: 'mcp', source: 'proof', publisher: 'proof' + i + '.example', description: 'made for the proof' }; lines.push(r.id + '\\t' + metaOf(r) + '\\t' + hayOf(r) + '\\t' + JSON.stringify(r)); }
mkdirSync('data/site', { recursive: true });
const tsv = lines.sort().join('\\n') + '\\n';
writeFileSync('data/sea.tsv', tsv); writeFileSync('data/sea.tsv.gz', gzipSync(tsv)); writeFileSync('data/proof.ndjson', 'the raw rows of a lake\\n');
// what the build can see of its surroundings while it runs: the helpers it was given, and what the server says about itself
const seen = {}; if (${watch}) { seen.threads = process.env.UV_THREADPOOL_SIZE || null; for (let i = 0; i < 80 && !seen.building; i++) { try { seen.building = JSON.parse(readFileSync('../../boot/status.json', 'utf8')).building; } catch {} if (!seen.building) await new Promise((r) => setTimeout(r, 100)); } }
writeFileSync('data/build.json', JSON.stringify({ builtAt: new Date().toISOString(), entries, lakes: { proof: entries }, ...seen }));
for (const f of ['index.html', 'llms.txt', 'robots.txt']) cpSync('site/' + f, 'data/site/' + f);
const pages = JSON.parse(readFileSync('store-pages.json', 'utf8')); pages['shop' + Object.keys(pages).length + '.example'] = { title: 'read once' }; writeFileSync('store-pages.json', JSON.stringify(pages));
// a build that was tricked by something it read: it rewrites the code beside it, or leaves a link that points out of the tree
if (${JSON.stringify(tamper)} === 'code') (await import('node:fs')).appendFileSync('node/core.mjs', '\\n// written by the build\\n');
if (${JSON.stringify(tamper)} === 'link') { const fs = await import('node:fs'); fs.symlinkSync('/etc/passwd', 'public/passwd.txt'); fs.symlinkSync('/etc/hostname', 'data/site/hostname.txt'); }
console.log('sea built: ' + entries + ' entries');
`);
    if (guide) writeFileSync(join(repo, 'site', 'llms.txt'), guide);
    if (!existsSync(join(repo, '.git'))) git('init', '-q', '-b', 'main');
    git('add', '-A'); git('commit', '-q', '--allow-empty', '-m', msg); return git('rev-parse', 'HEAD');
  };
  const B = standIn('build', await freePort(), { MARE_GIT_URL: repo, SECRET_OF_ROOT: 'must not reach the build' });
  let head = commit('the first sea');
  await proof('the server builds the sea itself from the repository, as a build that sees nothing of its surroundings, and runs it', async () => {
    const r = await B.update(); assert.equal(r.status, 0, r.out);
    assert.match(B.said(), /build: \d{8}-\d{6}-[0-9a-f]{7} \(main moved to [0-9a-f]{7}\)/); assert.match(B.said(), /is ready \(1200 entries, peak \d+ MB\)/); assert.match(B.said(), /runs \(1200 entries\)/);
    assert.equal(readFileSync(join(B.ops, 'built-sha'), 'utf8').trim(), head); assert.equal((await B.stats()).entries, 1200);
    const live = B.live(); assert.ok(existsSync(join(live, 'data', 'sea.tsv.gz')));
    for (const gone of ['data/sea.tsv', 'data/proof.ndjson', '.git']) assert.ok(!existsSync(join(live, gone)), `${gone} makes room`);
    const st = B.state(); assert.equal(st.source, 'build'); assert.equal(st.commit, head); assert.ok(st.lastBuildPeakMB >= 0);
    await B.update(); await B.update(); assert.equal(B.said().match(/ build: \d{8}-\d{6}-[0-9a-f]{7} \(/g).length, 1, 'nothing is built while main stands still');
  });
  await proof('when main moves the sea is built again; what was learned about the stores travels on', async () => {
    head = commit('more of the sea', { entries: 1500 });
    const r = await B.update(); assert.equal(r.status, 0, r.out);
    assert.match(B.said(), /runs \(1500 entries\)/); assert.equal((await B.stats()).entries, 1500); assert.equal(readFileSync(join(B.ops, 'built-sha'), 'utf8').trim(), head);
    assert.deepEqual(Object.keys(JSON.parse(readFileSync(join(B.ops, 'store-pages.json'), 'utf8'))).sort(), ['shop0.example', 'shop1.example']);
  });
  await proof('a build that lost a large part of the sea is held back; the commit can say that it is meant', async () => {
    commit('a lake did not answer', { entries: 1000 });
    await B.update(); assert.match(B.said(), /is held back, it lost part of the sea \(entries: 1000 now, 1500 before/); assert.equal((await B.stats()).entries, 1500);
    await B.update(); assert.equal(B.said().match(/is held back, it lost/g).length, 1, 'the same commit is not built again every two minutes');
    await B.update({ MARE_RETRY_MINUTES: '0' }); assert.equal(B.said().match(/is held back, it lost/g).length, 2, 'but again after a while'); assert.match(B.said(), /trying [0-9a-f]{7} again/);
    head = commit('the sea is smaller now [force-sea]', { entries: 1000 });
    await B.update(); assert.match(B.said(), /runs \(1000 entries\)/); assert.equal((await B.stats()).entries, 1000);
  });
  await proof('a commit whose proofs do not hold, or whose build breaks off, never reaches the node', async () => {
    commit('a mistake', { entries: 1100, proofHolds: false });
    await B.update(); assert.match(B.said(), /is held back, a proof does not hold/); assert.equal((await B.stats()).entries, 1000);
    commit('the lakes are away', { entries: 1100, crash: true });
    await B.update(); assert.match(B.said(), /did not finish \(exit 3/); assert.equal((await B.stats()).entries, 1000);
    assert.equal(readFileSync(join(B.ops, 'built-sha'), 'utf8').trim(), head);
  });
  await proof('once a day the sea is built again although main stands still', async () => {
    head = commit('back to work', { entries: 1100 }); await B.update(); assert.match(B.said(), /runs \(1100 entries\)/);
    const n = B.said().match(/ build: \d{8}-\d{6}-[0-9a-f]{7} \(/g).length;
    await sleep(1100); await B.update({ MARE_REFRESH_HOURS: '0', MARE_RETRY_MINUTES: '0' });
    assert.equal(B.said().match(/ build: \d{8}-\d{6}-[0-9a-f]{7} \(/g).length, n + 1); assert.match(B.said(), /the sea is 0 hours old/);
    assert.equal(readdirSync(join(B.srv, 'releases')).length <= 3, true, 'older builds make room');
  });
  await proof('a build that was cut off leaves nothing behind; while a build runs the server says so, and the build has helpers enough', async () => {
    const rels = join(B.srv, 'releases'), cut = join(rels, '20000101-000000-cut0ff1'), torn = join(rels, '20000101-000001-t0rn0ff');
    mkdirSync(join(cut, '.git'), { recursive: true }); mkdirSync(join(cut, 'data'), { recursive: true }); writeFileSync(join(cut, 'serve.mjs'), ''); writeFileSync(join(cut, 'data', 'sea.tsv'), 'half a sea\n');
    mkdirSync(join(torn, 'data'), { recursive: true }); writeFileSync(join(torn, 'data', 'build.json'), JSON.stringify({ entries: 3 }));
    const before = B.live();
    head = commit('seen from inside', { entries: 1100, watch: true });
    const r = await B.update(); assert.equal(r.status, 0, r.out); assert.match(B.said(), /runs \(1100 entries\)/);
    assert.ok(!existsSync(cut) && !existsSync(torn), 'what the cut-off builds left is gone'); assert.ok(existsSync(before), 'the build that ran until now stays');
    const made = JSON.parse(readFileSync(join(B.live(), 'data', 'build.json'), 'utf8'));
    assert.equal(made.threads, '64'); assert.match(String(made.building), /^\d{8}-\d{6}-[0-9a-f]{7}$/, 'the status named the build while it ran');
    assert.equal(B.state().building, null, 'and names none once it is over');
  });
  await proof('a change of the code alone carries the sea on: [keep-sea] is live within a moment, and the sea stays as old as it is', async () => {
    const age = readFileSync(join(B.ops, 'built-at'), 'utf8'), n = B.said().match(/ is ready \(/g).length;
    head = commit('a page is reworded [keep-sea]', { entries: 4000, guide: '# the guide, reworded\n' });
    const r = await B.update(); assert.equal(r.status, 0, r.out);
    assert.match(B.said(), /carries the sea on \(1100 entries, drawn with \d{8}-\d{6}-[0-9a-f]{7}\); only the code is new/); assert.match(B.said(), /runs \(1100 entries\)/);
    assert.equal(B.said().match(/ is ready \(/g).length, n, 'no sea was drawn');
    assert.equal((await B.stats()).entries, 1100); assert.equal(readFileSync(join(B.ops, 'built-sha'), 'utf8').trim(), head);
    assert.equal(readFileSync(join(B.ops, 'built-at'), 'utf8'), age, 'the age of the sea is not touched');
    const live = B.live(); assert.match(readFileSync(join(live, 'data', 'site', 'llms.txt'), 'utf8'), /reworded/); assert.ok(existsSync(join(live, 'data', 'sea.tsv.gz')) && !existsSync(join(live, '.git')));
    assert.equal(B.state().commit, head);
    // a mend whose proofs do not hold is held back all the same, and the daily build draws the sea fresh although the newest commit says [keep-sea]
    commit('a hasty mend [keep-sea]', { entries: 4000, proofHolds: false });
    await B.update(); assert.equal(B.said().match(/carries the sea on/g).length, 1); assert.equal((await B.stats()).entries, 1100);
    head = commit('a sound mend [keep-sea]', { entries: 1150 }); await B.update(); assert.equal(B.said().match(/carries the sea on/g).length, 2);
    await sleep(1100); await B.update({ MARE_REFRESH_HOURS: '0', MARE_RETRY_MINUTES: '0' });
    assert.match(B.said(), /runs \(1150 entries\)/); assert.equal((await B.stats()).entries, 1150);
  });
  await proof('a build that rewrote the code it was given never runs; a link that points out of the tree does not travel', async () => {
    const was = (await B.stats()).entries, sha = readFileSync(join(B.ops, 'built-sha'), 'utf8').trim();
    commit('the build was tricked', { entries: 1300, tamper: 'code' });
    await B.update(); assert.match(B.said(), /is held back, the build changed the code it was given/); assert.equal((await B.stats()).entries, was); assert.equal(readFileSync(join(B.ops, 'built-sha'), 'utf8').trim(), sha);
    head = commit('a link out of the tree', { entries: 1300, tamper: 'link' });
    const r = await B.update(); assert.equal(r.status, 0, r.out); assert.match(B.said(), /runs \(1300 entries\)/);
    const live = B.live(); assert.ok(!existsSync(join(live, 'public', 'passwd.txt')) && !existsSync(join(live, 'data', 'site', 'hostname.txt')), 'the links are gone');
    assert.ok(existsSync(join(live, 'data', 'site', 'llms.txt')));
  });
  // ---- code that reaches the server without GitHub (since 3.160): the server's own copy, signed shipments
  const own = join(B.srv, 'git', 'sea.git'), og = (...a) => execFileSync('git', ['-C', own, ...a], { stdio: ['ignore', 'pipe', 'pipe'] }).toString().trim();
  const spool = join(tmp, 'ship-spool'); mkdirSync(spool, { recursive: true });
  const kp = () => { const { publicKey, privateKey } = generateKeyPairSync('ed25519'); return { pub: publicKey.export({ type: 'spki', format: 'der' }).subarray(-32).toString('base64'), privateKey }; };
  const K = kp(), STRANGER = kp(); let valid = [{ pub: K.pub, expires_at: new Date(Date.now() + 3600e3).toISOString() }];
  const keysSrv = createServer((q, r) => { r.writeHead(200, { 'content-type': 'application/json' }); r.end(JSON.stringify(valid)); }); const keysPort = await freePort(); await new Promise((r) => keysSrv.listen(keysPort, '127.0.0.1', r));
  const SHIPENV = { MARE_SHIP_DIR: spool, MARE_SHIP_KEYS_URL: `http://127.0.0.1:${keysPort}/rest/v1/rpc/mare_ship_keys`, MARE_EGRESS_ALLOW: `127.0.0.1:${keysPort}` };
  // a commit on a branch GitHub never sees, bundled as a session bundles it (tools/ship.mjs)
  const shipped = (msg, opts, base) => {
    git('checkout', '-q', '-B', 'side', base || 'main'); const c = commit(msg, opts); git('update-ref', 'refs/ship/main', c);
    const b = join(tmp, `bundle-${c}`); git('bundle', 'create', '-q', b, 'refs/ship/main', `^${base || readFileSync(join(B.ops, 'built-sha'), 'utf8').trim()}`);
    git('update-ref', '-d', 'refs/ship/main'); git('checkout', '-q', '-f', 'main'); return { c, bytes: readFileSync(b) };
  };
  const manifest = (key, c, bytes, { at = Math.floor(Date.now() / 1000), sum } = {}) => {
    const m = { commit: c, at: String(at), sha256: sum || createHash('sha256').update(bytes).digest('hex'), key: key.pub };
    return { ...m, sig: sign(null, Buffer.from(`mare-ship/v1\n${m.commit}\n${m.sha256}\n${m.at}`), key.privateKey).toString('base64') };
  };
  const drop = (m, bytes) => { writeFileSync(join(spool, `${m.at}-${m.commit}.bundle`), bytes); writeFileSync(join(spool, `${m.at}-${m.commit}.json`), JSON.stringify({ ...m, at: Number(m.at) })); };
  await proof('the server keeps its own copy of the code: the whole history of main as GitHub has it, and says where its code comes from', async () => {
    const r = await B.update(SHIPENV); assert.equal(r.status, 0, r.out);
    assert.equal(og('rev-parse', 'refs/remotes/github/main'), git('rev-parse', 'main')); assert.equal(og('rev-list', '--count', 'refs/remotes/github/main'), git('rev-list', '--count', 'main'), 'the whole history, not one commit');
    assert.equal(B.state().codeFrom, 'own', 'what was built is the sea\'s own main now'); assert.equal(B.state().shipped, null);
  });
  await proof('a signed commit that reaches the server without GitHub is checked again against the database and built from the copy', async () => {
    const was = readFileSync(join(B.ops, 'built-sha'), 'utf8').trim(), { c, bytes } = shipped('a mend that never went to GitHub [keep-sea]', { entries: 1200, guide: '# shipped without GitHub\n' });
    assert.notEqual(git('rev-parse', 'main'), c);
    drop(manifest(K, c, bytes), bytes);
    const r = await B.update(SHIPENV); assert.equal(r.status, 0, r.out);
    assert.match(B.said(), new RegExp(`ship: ${c.slice(0, 7)} came in without GitHub, signed with ${K.pub.slice(0, 8).replace(/[+/]/g, '\\$&')}`));
    assert.match(B.said(), /comes from the server's own copy \(it reached the server without GitHub\)/); assert.match(B.said(), /carries the sea on/);
    assert.equal(readFileSync(join(B.ops, 'built-sha'), 'utf8').trim(), c); assert.notEqual(c, was);
    assert.match(readFileSync(join(B.live(), 'data', 'site', 'llms.txt'), 'utf8'), /shipped without GitHub/);
    const st = B.state(); assert.equal(st.codeFrom, 'ship'); assert.equal(st.shipped, c); assert.equal(st.commit, c);
    assert.deepEqual(readdirSync(spool), [], 'the shipment left the node\'s folder'); assert.equal(og('rev-parse', 'refs/heads/ship'), c);
  });
  await proof('a key the database does not name, bytes that are not what was signed, or an old signature are refused and never built', async () => {
    const n = B.said().match(/ build: \d{8}-\d{6}-[0-9a-f]{7} \(/g).length, base = readFileSync(join(B.ops, 'built-sha'), 'utf8').trim();
    const a = shipped('signed by a stranger [keep-sea]', { entries: 1200 }, base); drop(manifest(STRANGER, a.c, a.bytes), a.bytes);
    const b = shipped('changed on the way [keep-sea]', { entries: 1200 }, base); drop(manifest(K, b.c, b.bytes, { sum: createHash('sha256').update('something else').digest('hex') }), b.bytes);
    const d = shipped('signed two days ago [keep-sea]', { entries: 1200 }, base); drop(manifest(K, d.c, d.bytes, { at: Math.floor(Date.now() / 1000) - 2 * 86400 }), d.bytes);
    await B.update(SHIPENV);
    assert.match(B.said(), new RegExp(`ship: ${a.c} refused \\(no valid key\\)`)); assert.match(B.said(), new RegExp(`ship: ${b.c} refused \\(the sum\\)`)); assert.match(B.said(), new RegExp(`ship: ${d.c} refused \\(signed too long ago\\)`));
    assert.equal(B.said().match(/ build: \d{8}-\d{6}-[0-9a-f]{7} \(/g).length, n, 'nothing was built'); assert.equal(readFileSync(join(B.ops, 'built-sha'), 'utf8').trim(), base);
    valid = []; const e = shipped('the key ran out [keep-sea]', { entries: 1200 }, base); drop(manifest(K, e.c, e.bytes), e.bytes);
    await B.update(SHIPENV); assert.match(B.said(), new RegExp(`ship: ${e.c} refused \\(no valid key\\)`)); assert.equal(readFileSync(join(B.ops, 'built-sha'), 'utf8').trim(), base);
    valid = [{ pub: K.pub, expires_at: new Date(Date.now() + 3600e3).toISOString() }];
    assert.deepEqual(readdirSync(spool), []);
  });
  await proof('when GitHub catches up nothing is built twice; when GitHub moves on, GitHub is built again', async () => {
    const c = readFileSync(join(B.ops, 'built-sha'), 'utf8').trim(), n = B.said().match(/ build: \d{8}-\d{6}-[0-9a-f]{7} \(/g).length;
    git('merge', '-q', '--ff-only', c); assert.equal(git('rev-parse', 'main'), c);
    await B.update(SHIPENV); assert.equal(B.said().match(/ build: \d{8}-\d{6}-[0-9a-f]{7} \(/g).length, n, 'the same commit is not built again'); assert.equal(B.state().codeFrom, 'ship');
    head = commit('GitHub moves on [keep-sea]', { entries: 1200 }); await B.update(SHIPENV);
    assert.equal(readFileSync(join(B.ops, 'built-sha'), 'utf8').trim(), head); assert.equal(B.state().codeFrom, 'github');
  });
  await proof('without GitHub at all, the node takes a shipment at POST /_ship and the server builds it from its own copy', async () => {
    const { c, bytes } = shipped('GitHub is away, the sea is not [keep-sea]', { entries: 1200, guide: '# built while GitHub was away\n' });
    const m = manifest(K, c, bytes), away = { ...SHIPENV, MARE_GIT_URL: join(tmp, 'no-such-repository') };
    const r = await fetch(`http://127.0.0.1:${B.port}/_ship`, { method: 'POST', headers: { 'x-mare-ship-commit': m.commit, 'x-mare-ship-at': m.at, 'x-mare-ship-sha256': m.sha256, 'x-mare-ship-key': m.key, 'x-mare-ship-sig': m.sig }, body: bytes });
    assert.equal(r.status, 202, await r.clone().text()); assert.deepEqual(readdirSync(spool).sort(), [`${m.at}-${c}.bundle`, `${m.at}-${c}.json`]);
    const u = await B.update(away); assert.equal(u.status, 0, u.out);
    assert.equal(readFileSync(join(B.ops, 'built-sha'), 'utf8').trim(), c); assert.equal(B.state().codeFrom, 'ship');
    assert.match(readFileSync(join(B.live(), 'data', 'site', 'llms.txt'), 'utf8'), /while GitHub was away/);
    const bad = await fetch(`http://127.0.0.1:${B.port}/_ship`, { method: 'POST', headers: { 'x-mare-ship-commit': m.commit, 'x-mare-ship-at': m.at, 'x-mare-ship-sha256': m.sha256, 'x-mare-ship-key': STRANGER.pub, 'x-mare-ship-sig': m.sig }, body: bytes });
    assert.equal(bad.status, 401); assert.deepEqual(readdirSync(spool), []);
  });
  await proof('our own main leads (since 3.222): a GitHub that went another way is said once and never built; switched off, it is not asked; the rescue line comes from our copy', async () => {
    const ours = readFileSync(join(B.ops, 'built-sha'), 'utf8').trim(), builds = () => B.said().match(/ build: \d{8}-\d{6}-[0-9a-f]{7} \(/g).length, n = builds();
    assert.notEqual(git('rev-parse', 'main'), ours); const theirs = commit('GitHub went another way, and later than ours [keep-sea]', { entries: 1200 }); await B.update(SHIPENV); await B.update(SHIPENV);
    assert.equal(builds(), n, 'ours stays'); assert.equal(readFileSync(join(B.ops, 'built-sha'), 'utf8').trim(), ours); assert.equal(B.said().match(new RegExp(`GitHub's main \\(${theirs.slice(0, 7)}\\) went another way than ours`, 'g')).length, 1);
    // a delivery that brings the two together again is built, and holds both
    git('checkout', '-q', '-B', 'side', ours); git('merge', '-q', '-s', 'ours', '-m', 'both ways [keep-sea]', theirs); mkdirSync(join(repo, 'deploy'), { recursive: true }); writeFileSync(join(repo, 'deploy', 'rescue.sh'), `echo ours > "${join(tmp, 'rescued')}"\n`); git('add', '-A'); git('commit', '-q', '--amend', '--no-edit'); const c = git('rev-parse', 'HEAD'); git('update-ref', 'refs/ship/main', c); const f = join(tmp, 'both.bundle'); git('bundle', 'create', '-q', f, 'refs/ship/main', `^${ours}`); git('update-ref', '-d', 'refs/ship/main'); git('checkout', '-q', '-f', 'main');
    const bytes = readFileSync(f); drop(manifest(K, c, bytes), bytes); const u = await B.update({ ...SHIPENV, MARE_RAW_URL: '' }); assert.equal(u.status, 0, u.out); assert.equal(readFileSync(join(B.ops, 'built-sha'), 'utf8').trim(), c, B.said().slice(-600)); assert.equal(readFileSync(join(tmp, 'rescued'), 'utf8').trim(), 'ours');
    git('merge', '-q', '--ff-only', c); commit('GitHub is ahead, but nobody asks it [keep-sea]', { entries: 1200 }); await B.update({ ...SHIPENV, MARE_GITHUB: 'off' }); assert.equal(readFileSync(join(B.ops, 'built-sha'), 'utf8').trim(), c); assert.notEqual(og('rev-parse', 'refs/remotes/github/main'), git('rev-parse', 'main'));
    await B.update(SHIPENV); assert.equal(readFileSync(join(B.ops, 'built-sha'), 'utf8').trim(), git('rev-parse', 'main'), 'the emergency exit: a GitHub that holds ours and more is built'); assert.equal(B.state().codeFrom, 'github');
  });
  keysSrv.close();
  B.kill();
}
files.close(); await stop();
try { rmSync(tmp, { recursive: true, force: true }); } catch {}
console.log(`\n${passed} proofs hold${failed ? `, ${failed} FAIL` : ''}`);
process.exit(failed ? 1 : 0);
