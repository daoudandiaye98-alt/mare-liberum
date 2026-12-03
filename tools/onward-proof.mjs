// Mare Liberum · proof of the next step (3.104, "Der nächste Schritt"): a person who goes on from one page of the sea to
// another is counted by the kind of page left and the kind opened, and by nothing else; the deal checks people open in a
// browser are counted apart. It proves, without the network:
//   step     a Referer from the sea's own host (the host asked or the base address) and another path is a step from its kind
//            of page to the kind opened; another host, a look-alike host, the same page again, a link that is no web address
//            or no Referer is no step
//   deal     GET /deal?url=… or ?q=… opens a check; /deal alone, /x402/deal and /dealer do not
//   count    through the node: a person's navigation from /buy/<need> to /deal?url=… counts the step buy → deal once and the
//            check once; the same network again counts the step no more that day but the check again; another network counts
//            the step again; a step from /seen/<id> to /history/<need> counts seen → history
//   nobody   a prefetch, the sea's own call, a crawler, an assistant fetching for its person (ChatGPT-User), a driven browser, a
//            fetch that is no navigation and a Referer from another host count nothing
//   kept     the store holds only kinds of page and counts: no address, no Referer path, no query, no client string
//   same     a page opened with a Referer from the sea is byte for byte the page opened without one
//   shown    /funnel.json carries onward (today, total_today, deal_checks_by_people_today, last_7_days, line, rule) beside an
//            unchanged arrivals; GET /deal carries today.people (opened_by_people, from_pages, line) beside today.checks; the
//            line names the steps most first; seven days and no eighth; a store that fails never stops a page
//   told     llms.txt says what is counted and what never is; proof:onward in package.json
// Negative controls at the end: each rule broken in a copy of the code, and this proof must fail there.
// Runs without the network: node tools/onward-proof.mjs   (exit code 1 when a proof fails or a control is not caught)
//   --no-controls   only the proofs (the controls run this file that way in each broken copy)
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync, rmSync, cpSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { Buffer } from 'node:buffer';
import { createRequire } from 'node:module';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
for (const k of ['MARE_TOLL', 'MARE_ENGINE', 'MARE_FAIR', 'MARE_X402_FACILITATOR', 'MARE_PAY_TO', 'MARE_ROUTE_PRICE_CENTS', 'MARE_STATE', 'MARE_DB_URL', 'MARE_DB_KEY', 'MARE_DB_SECRET', 'MARE_BASE_RPC', 'MARE_CATALOG_ID']) delete process.env[k];
let passed = 0, failed = 0;
const proof = async (name, fn) => { try { await fn(); passed++; console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 6).join('\n       ')}`); } };
const imp = (f) => import(pathToFileURL(join(ROOT, 'node', f)).href);
// the store page a check reads answers 404 here (the check is not what this proof is about); nothing else is fetched
globalThis.fetch = async (u) => {
  const s = String(u?.url ?? u);
  if (/^https:\/\/shop\.example\//.test(s)) return new Response('not here', { status: 404, headers: { 'content-type': 'text/plain' } });
  throw new Error(`the proof does not use the network: ${s.slice(0, 80)}`);
};
createRequire(import.meta.url)('node:dns').promises.lookup = async () => [{ address: '93.184.216.34', family: 4 }];
for (const k of ['error', 'warn', 'info']) console[k] = () => {};

// ------------------------------------------------------------------ the node
const BASE = 'https://mare.test', SITE = { '/llms.txt': { body: readFileSync(join(ROOT, 'site/llms.txt'), 'utf8'), type: 'text/plain; charset=utf-8' } };
const core = await imp('core.mjs'), { createMem } = await imp('mem.mjs'), { memoryKv } = await imp('flow.mjs');
const { immune } = await imp('immune.mjs'), { createLedger } = await imp('ledger.mjs'), { payConfig } = await imp('pay.mjs');
const { ONWARD, stepOf, dealOpened, onwardLine, intoOf, createOnward } = await imp('onward.mjs');
const dir = mkdtempSync(join(tmpdir(), 'mare-onward-')), file = join(dir, 'sea.tsv');
process.once('exit', () => { try { rmSync(dir, { recursive: true, force: true }); } catch {} });
writeFileSync(file, ''); writeFileSync(join(dir, 'build.json'), JSON.stringify({ builtAt: '2026-11-20T10:00:00.000Z', entries: 0, lakes: {} }));
const db = createMem({ file, base: BASE }), kv = memoryKv(), ledger = createLedger({});
const cfg = { base: BASE, kv, ledger, pay: payConfig({}), site: SITE, openMemoMs: 0, waitUntil: () => {}, creditSweepMs: 0 };
let net = 0; const fresh = () => `198.51.100.${++net % 250 + 1}`;
const CHROME = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const UA = { chrome: CHROME, own: 'MareLiberum-session/1.0', gptbot: 'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; GPTBot/1.2; +https://openai.com/gptbot', chatgptUser: 'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; ChatGPT-User/1.0; +https://openai.com/bot', headless: CHROME.replace('Chrome/', 'HeadlessChrome/'), tool: 'curl/8.5.0' };
// a person's navigation in a browser from a page of the sea (the marks Chrome sends when a link on the page is followed)
const nav = (from, extra = {}) => ({ accept: 'text/html,application/xhtml+xml', 'user-agent': UA.chrome, 'sec-fetch-mode': 'navigate', 'sec-fetch-dest': 'document', 'sec-fetch-site': 'same-origin', 'upgrade-insecure-requests': '1', ...(from ? { referer: `${BASE}${from}` } : {}), ...extra });
const call = async (path, { headers = {}, ip = fresh(), on = cfg } = {}) => {
  const res = await core.handle(new Request(BASE + path, { headers: { 'x-forwarded-for': ip, ...headers } }), db, on);
  const text = res.body ? Buffer.from(await res.arrayBuffer()).toString('utf8') : ''; let j = null; try { j = JSON.parse(text); } catch {}
  return { status: res.status, h: Object.fromEntries(res.headers), text, j };
};
const funnel = async () => (await call('/funnel.json', { headers: { accept: 'application/json', 'user-agent': UA.tool }, ip: '127.0.0.1' })).j;
const onward = async () => (await funnel()).onward || {};
const n = (t, f, to) => Number(t?.[f]?.[to]) || 0;
const PAGE = encodeURIComponent('https://shop.example/products/blue-duvet');
await call('/stats', { headers: { 'user-agent': UA.tool } });
immune.set({ mode: 'normal', rest: [], pace: { perMinute: 1_000_000, burst: 1_000_000 } });

console.log('step');
await proof('a Referer from the sea\'s own host and another path is a step from its kind of page to the kind opened', async () => {
  const hosts = ['mareliberum.dev', 'hz.mareliberum.dev'];
  assert.deepEqual(stepOf({ path: '/deal', referer: 'https://mareliberum.dev/buy/duvet?utm_source=chatgpt.com', hosts }), { from: 'buy', to: 'deal' });
  assert.deepEqual(stepOf({ path: '/history/duvet', referer: 'https://hz.mareliberum.dev/seen/abc', hosts }), { from: 'seen', to: 'history' });
  assert.deepEqual(stepOf({ path: '/buy/duvet', referer: 'https://mareliberum.dev/', hosts }), { from: 'home', to: 'buy' });
  assert.deepEqual(stepOf({ path: '/seen/bfcm-2026', referer: 'https://MareLiberum.dev/seen/quote', hosts }), { from: 'quote', to: 'bfcm' });
});
await proof('another host, a look-alike host, the same page again, a link that is no web address or no Referer is no step', async () => {
  const hosts = ['mareliberum.dev'];
  for (const referer of ['https://chatgpt.com/', 'https://mareliberum.dev.evil.net/buy/duvet', 'https://evil.net/mareliberum.dev/buy', 'javascript:alert(1)', 'not a link', '', null, undefined]) assert.equal(stepOf({ path: '/deal', referer, hosts }), null, String(referer));
  assert.equal(stepOf({ path: '/buy/duvet', referer: 'https://mareliberum.dev/buy/duvet?x=1', hosts }), null, 'a reload is no step');
  assert.equal(stepOf({ path: '/buy/duvet/', referer: 'https://mareliberum.dev/buy/duvet', hosts }), null, 'a trailing slash is the same page');
  assert.equal(stepOf({ path: '/deal', referer: 'https://mareliberum.dev/buy/duvet', hosts: [] }), null, 'no host of its own, no step');
});

console.log('deal');
await proof('GET /deal?url=… or ?q=… opens a check; /deal alone, /x402/deal and /dealer do not', async () => {
  const q = (s) => new URLSearchParams(s);
  assert.equal(dealOpened('/deal', q(`url=${PAGE}`)), true); assert.equal(dealOpened('/deal', q('q=blue duvet')), true); assert.equal(dealOpened('/deal/', q('name=duvet')), true);
  assert.equal(dealOpened('/deal', q('')), false); assert.equal(dealOpened('/x402/deal', q(`url=${PAGE}`)), false); assert.equal(dealOpened('/dealer', q(`url=${PAGE}`)), false); assert.equal(dealOpened('/buy/duvet', q('q=duvet')), false);
});

console.log('count');
const A = '203.0.113.17', B = '203.0.113.18';
await proof('a person\'s step from /buy/<need> to /deal?url=… counts buy → deal once and the check once; again: the check again, the step not', async () => {
  const o0 = await onward(), s0 = n(o0.today, 'buy', 'deal'), c0 = Number(o0.deal_checks_by_people_today) || 0;
  const r = await call(`/deal?url=${PAGE}`, { headers: nav('/buy/duvet?utm_source=chatgpt.com'), ip: A }); assert.ok(r.status < 500, r.text.slice(0, 200));
  let o = await onward(); assert.equal(n(o.today, 'buy', 'deal'), s0 + 1); assert.equal(o.deal_checks_by_people_today, c0 + 1);
  await call(`/deal?url=${PAGE}`, { headers: nav('/buy/duvet'), ip: A });
  o = await onward(); assert.equal(n(o.today, 'buy', 'deal'), s0 + 1, 'once per network, kind left, kind opened and day'); assert.equal(o.deal_checks_by_people_today, c0 + 2, 'every check a person opens');
  await call(`/deal?url=${PAGE}`, { headers: nav('/buy/duvet'), ip: B });
  o = await onward(); assert.equal(n(o.today, 'buy', 'deal'), s0 + 2, 'another network counts'); assert.equal(o.deal_checks_by_people_today, c0 + 3);
});
await proof('a step from /seen/<id> to /history/<need> counts seen → history; a check opened from nowhere counts only as a check', async () => {
  const o0 = await onward();
  await call('/history/duvet', { headers: nav('/seen/0123456789abcdef'), ip: A });
  let o = await onward(); assert.equal(n(o.today, 'seen', 'history'), n(o0.today, 'seen', 'history') + 1);
  await call('/deal?q=blue%20duvet', { headers: nav(null, { 'sec-fetch-site': 'none' }), ip: A });
  o = await onward(); assert.equal(o.deal_checks_by_people_today, o0.deal_checks_by_people_today + 1); assert.equal(o.total_today, o0.total_today + 1, 'no step without a page of the sea before it');
});

console.log('nobody');
await proof('a prefetch, the sea\'s own call, a crawler, ChatGPT-User, a driven browser, a fetch that is no navigation and another host count nothing', async () => {
  const before = JSON.stringify(await onward().then((o) => [o.today, o.deal_checks_by_people_today]));
  const p = `/deal?url=${PAGE}`;
  await call(p, { headers: nav('/buy/duvet', { 'sec-purpose': 'prefetch' }) });
  await call(p, { headers: nav('/buy/duvet', { 'user-agent': UA.own }) });
  await call(p, { headers: nav('/buy/duvet', { 'user-agent': UA.gptbot }) });
  await call(p, { headers: nav('/buy/duvet', { 'user-agent': UA.chatgptUser }) });
  await call(p, { headers: nav('/buy/duvet', { 'user-agent': UA.headless }) });
  await call(p, { headers: nav('/buy/duvet', { 'sec-fetch-mode': 'cors', 'sec-fetch-dest': 'empty' }) });
  await call('/history/duvet', { headers: nav(null, { referer: 'https://chatgpt.com/' }) });
  await call('/history/duvet', { headers: nav(null, { referer: 'https://mare.test.evil.net/buy/duvet' }) });
  assert.equal(JSON.stringify(await onward().then((o) => [o.today, o.deal_checks_by_people_today])), before);
});

console.log('kept');
await proof('the store holds only kinds of page and counts: no address, no Referer path, no query, no client string', async () => {
  const keys = kv.keys('onward:'); assert.ok(keys.length >= 1, 'a day is kept');
  for (const k of keys) {
    assert.match(k, /^onward:day:\d{4}-\d{2}-\d{2}$/);
    const v = await kv.get(k), raw = JSON.stringify(v);
    assert.deepEqual(Object.keys(v).sort(), ['checks', 'steps']); assert.ok(Number.isInteger(v.checks) && v.checks >= 0);
    for (const [f, ts] of Object.entries(v.steps)) { assert.ok(ONWARD.doors.includes(f), f); for (const [t, c] of Object.entries(ts)) { assert.ok(ONWARD.doors.includes(t), t); assert.ok(Number.isInteger(c) && c > 0); } }
    for (const bad of [A, B, '203.0.113', '198.51.100', 'duvet', '0123456789abcdef', 'shop.example', 'utm', 'Mozilla', 'mare.test', 'chatgpt']) assert.ok(!raw.includes(bad), `${bad} is not kept`);
  }
});

console.log('same');
await proof('a page opened with a Referer from the sea is byte for byte the page opened without one', async () => {
  // (GET /deal alone tells today's counts, which a step moves by its nature; its page is the same for everyone at one moment)
  for (const p of ['/', '/about', '/seen', '/buy', '/history', '/earn']) {
    const plain = await call(p, { headers: nav(null, { 'sec-fetch-site': 'none' }) }), r = await call(p, { headers: nav('/buy/duvet') });
    assert.equal(plain.status, r.status, p); assert.equal(r.text, plain.text, `${p} with a Referer from the sea`);
  }
});

console.log('shown');
await proof('/funnel.json carries onward beside an unchanged arrivals: today, total_today, deal_checks_by_people_today, last_7_days, line, rule', async () => {
  const f = await funnel(), o = f.onward; assert.ok(o, 'funnel'); assert.ok(f.arrivals && 'line' in f.arrivals, 'arrivals stay');
  for (const k of ['today', 'total_today', 'deal_checks_by_people_today', 'last_7_days', 'line', 'rule']) assert.ok(k in o, k);
  assert.match(o.line, /^People who went on from one page of the sea to another today: \d+ \(.*buy → deal \d+.*\)\. Deal checks opened by people in a browser: \d+\.$/);
  assert.equal(o.last_7_days.days.length, 7); assert.ok(o.last_7_days.steps >= o.total_today); assert.ok(o.last_7_days.deal_checks_by_people >= o.deal_checks_by_people_today);
  assert.match(o.rule, /never the link, the query, the address or anything about the person/);
});
await proof('GET /deal carries today.people (opened_by_people, from_pages, line) beside today.checks', async () => {
  const r = await call('/deal', { headers: { accept: 'application/json', 'user-agent': UA.tool }, ip: '127.0.0.1' }); assert.equal(r.status, 200);
  const t = r.j.today; assert.ok(t && typeof t.checks === 'number', 'checks stays'); assert.ok(t.people, 'people');
  const o = await onward(); assert.equal(t.people.opened_by_people, o.deal_checks_by_people_today); assert.deepEqual(t.people.from_pages, intoOf(o.today, 'deal')); assert.ok(t.people.from_pages.buy >= 2);
  assert.equal(t.people.line, o.line);
});
await proof('the line names the steps most first, and says zero plainly', async () => {
  assert.equal(onwardLine({ steps: { buy: { deal: 3 }, seen: { deal: 1, history: 2 } }, checks: 5 }), 'People who went on from one page of the sea to another today: 6 (buy → deal 3, seen → history 2, seen → deal 1). Deal checks opened by people in a browser: 5.');
  assert.equal(onwardLine({}), 'People who went on from one page of the sea to another today: 0. Deal checks opened by people in a browser: 0.');
  assert.deepEqual(intoOf({ buy: { deal: 3, history: 1 }, seen: { deal: 1 }, home: { buy: 2 } }, 'deal'), { buy: 3, seen: 1 });
});
await proof('the last seven days hold seven days and no eighth, and a new day starts at zero', async () => {
  let at = '2026-11-23T10:00:00.000Z'; const k2 = memoryKv(), a = createOnward(k2, { now: () => at });
  const m = (ip) => ({ kind: 'browser', mode: 'navigate', dest: 'document', ip }), hosts = ['mareliberum.dev'];
  assert.equal(a.count(m('192.0.2.1'), { path: '/deal', referer: 'https://mareliberum.dev/buy/duvet', hosts, deal: true }), true); await a.settle();
  at = '2026-11-24T10:00:00.000Z'; assert.equal(a.count(m('192.0.2.1'), { path: '/deal', referer: 'https://mareliberum.dev/buy/duvet', hosts }), true, 'a new day counts the network again'); await a.settle();
  at = '2026-11-30T10:00:00.000Z'; assert.equal(a.count(m('192.0.2.2'), { path: '/history/duvet', referer: 'https://mareliberum.dev/seen/x', hosts }), true); await a.settle();
  assert.equal(a.count(m('192.0.2.3'), { path: '/history/duvet', referer: 'https://chatgpt.com/', hosts }), false, 'no step, no check, nothing');
  const s = await a.stats(); assert.equal(s.total_today, 1); assert.deepEqual(s.today, { seen: { history: 1 } }); assert.equal(s.deal_checks_by_people_today, 0);
  assert.equal(s.last_7_days.steps, 2, 'the 24th, the 30th; the 23rd is the eighth day'); assert.equal(s.last_7_days.deal_checks_by_people, 0, 'the check of the 23rd is gone too');
  assert.deepEqual(s.last_7_days.days.map((d) => d.day), ['2026-11-30', '2026-11-29', '2026-11-28', '2026-11-27', '2026-11-26', '2026-11-25', '2026-11-24']);
});
await proof('a store that fails never stops a page', async () => {
  const broken = { get: async () => { throw new Error('down'); }, set: async () => { throw new Error('down'); }, keys: () => [] };
  const r = await call('/history/duvet', { headers: nav('/seen/abc'), on: { ...cfg, kv: broken } }); assert.ok(r.status < 500, String(r.status));
});

console.log('told');
await proof('llms.txt says what is counted and what never is; the guidance of /openapi.json stays under 4,000 characters', async () => {
  const l = await call('/llms.txt', { headers: { accept: 'text/plain', 'user-agent': UA.tool } });
  assert.ok(/The next step: a person who goes on from one page of the sea to another/.test(l.text) && /field onward/.test(l.text) && /today\.people/.test(l.text) && /never kept/.test(l.text), 'llms.txt');
  const g = (await call('/openapi.json', { headers: { accept: 'application/json', 'user-agent': UA.tool } })).j.info['x-guidance']; assert.ok(g.length < 4000, String(g.length));
});
await proof('proof:onward in package.json', async () => {
  assert.equal(JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')).scripts['proof:onward'], 'node tools/onward-proof.mjs');
});
console.log(`${passed} of ${passed + failed} proofs hold`);

// ------------------------------------------------------------------ negative controls: each rule broken in a copy, the proof must fail there
let caught = 0, missed = 0;
if (!process.argv.includes('--no-controls')) {
  console.log('\nnegative controls: each rule broken in a copy, the proof must fail there');
  const CONTROLS = [
    ['anyone counted, not only a person\'s navigation', 'node/onward.mjs', "if (!kv || !countable(m, 'go')) return false;", 'if (!kv) return false;'],
    ['the same network counted again for a step', 'node/onward.mjs', 'if (!held.has(h) && held.size < limit) {', 'if (held.size < limit) {'],
    ['a Referer matched as a part of the host', 'node/onward.mjs', 'if (!own.has(ref.hostname.toLowerCase())) return null;', 'if (![...own].some((h) => ref.hostname.toLowerCase().includes(h))) return null;'],
    ['a reload counted as a step', 'node/onward.mjs', 'if (at === was) return null;', ''],
    ['the paid door counted as a check a person opened', 'node/onward.mjs', "/^\\/deal\\/?$/.test(String(path || ''))", "/\\/deal\\/?$/.test(String(path || ''))"],
    ['the Referer\'s path kept as the kind left', 'node/onward.mjs', "return { from: arrivalDoor(was), to: arrivalDoor(at) };", "return { from: ref.pathname, to: arrivalDoor(at) };"],
    ['a check counted only once per network', 'node/onward.mjs', "if (at.deal) { (pend[d] ||= { steps: {}, checks: 0 }).checks += 1; counted = true; }", "if (at.deal && !held.has(`c|${netKey(m.ip)}`)) { held.add(`c|${netKey(m.ip)}`); (pend[d] ||= { steps: {}, checks: 0 }).checks += 1; counted = true; }"],
    ['an eighth day in the last seven', 'node/onward.mjs', '{ length: ONWARD.days }', '{ length: ONWARD.days + 1 }'],
    ['the route forgetting to count', 'node/core.mjs', 'onwardOf(cfg.kv || db.kv)?.count(', 'void ('],
    ['the sea\'s own host left out', 'node/core.mjs', 'hosts: [url.hostname, new URL(base).hostname]', 'hosts: []'],
    ['a page that changes for a step', 'node/core.mjs', "?.open(marksOf((k) => req.headers.get(k)), ip);\n  }", "?.open(marksOf((k) => req.headers.get(k)), ip);\n    if (/mare/.test(req.headers.get('referer') || '')) return new Response('welcome back', { status: 200, headers: { 'content-type': 'text/html' } });\n  }"],
    ['onward left out of /funnel.json', 'node/core.mjs', 'onward: await onwardOf(cfg.kv || db.kv)?.stats().catch(() => null) ?? null, ', ''],
    ['the people left out of GET /deal', 'node/core.mjs', 'return people ? { ...t, people } : t;', 'return t;'],
    ['the line left out of llms.txt', 'site/llms.txt', 'The next step: a person who goes on', 'A person who goes on'],
  ];
  for (const [name, f, from, to] of CONTROLS) {
    const d2 = mkdtempSync(join(tmpdir(), 'mare-onward-ctl-'));
    try {
      cpSync(ROOT, d2, { recursive: true, filter: (src) => !/[\\/](\.git|node_modules)([\\/]|$)/.test(src) });
      const fp = join(d2, f), txt = readFileSync(fp, 'utf8');
      if (!txt.includes(from)) { missed++; console.log(`  FAIL control "${name}": the line to break is gone from ${f}; the control needs updating`); continue; }
      writeFileSync(fp, txt.replace(from, to));
      const r = spawnSync(process.execPath, [join(d2, 'tools/onward-proof.mjs'), '--no-controls'], { encoding: 'utf8', timeout: 240_000 });
      const out = `${r.stdout}${r.stderr}`, broke = (out.match(/\n  FAIL /g) || []).length;
      if (r.status !== 0 && broke > 0) { caught++; console.log(`  ok   caught: ${name} (${broke} proof${broke === 1 ? '' : 's'} failed)`); }
      else { missed++; console.log(`  FAIL control "${name}" was not caught (exit ${r.status})`); }
    } finally { try { rmSync(d2, { recursive: true, force: true }); } catch {} }
  }
  console.log(`${caught} of ${CONTROLS.length} controls caught`);
}
process.exit(failed || missed ? 1 : 0);
