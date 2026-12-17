// Mare Liberum · the self-check of the order of 2 Dec 2026 (since 3.113): scripts/selfcheck.sh runs it, nightly too.
// Green is the only acceptance that counts:   bash scripts/selfcheck.sh --strict && echo "KASSE STEHT"
// In the sandbox (default) it starts a node in this process with a stubbed web and a stubbed facilitator (no network, no money):
//   keys      a key from GET /api/keys/new
//   receipts  the nine X-Mare-* headers on a read (/api/r), an MCP call and a check; X-Mare-Next-Step a whole https address
//   prices    every price of /prices.json stands in /pricing.md with the same number; a combined SKU is the sum of its parts
//   buy       every SKU /api/buy sells over x402: 402 first with exactly its price (the 72-hour offer where it is open), then the
//             payment, 201 with order_id, credited and receipt_url; the receipt answers; an answer that leads to a click (a
//             redirect, an HTML page) instead of JSON fails
//   doors     every door paid at its own address: 402 with exactly its price, then paid, 2xx
//   index     every row of the open index that agents cannot read (no text without JavaScript, or a grade of D to F, as the
//             Atlas names it) carries "monetization" with its buy_post
// --live <base>   the same checks that need no payment against a live node (prices, the 402 of every SKU and door, receipts,
//                 the index); it never pays and opens one key
// --strict        exit 1 when anything fails (else the failures are listed and the exit is 0)
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { randomBytes, createHash } from 'node:crypto';
import { Buffer } from 'node:buffer';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const argv = process.argv.slice(2), STRICT = argv.includes('--strict'), LIVE = argv.includes('--live') ? String(argv[argv.indexOf('--live') + 1] || 'https://mareliberum.dev').replace(/\/+$/, '') : null;
let passed = 0, failed = 0; const fails = [];
const check = async (name, fn) => { try { const note = await fn(); passed++; console.log(`  ok   ${name}${note ? ` (${note})` : ''}`); } catch (e) { failed++; fails.push(name); console.log(`  FAIL ${name}\n       ${String(e?.message || e).split('\n').slice(0, 4).join('\n       ')}`); } };
const MARE = ['x-mare-tokens-in', 'x-mare-tokens-out', 'x-mare-tokens-saved-raw-html', 'x-mare-abo-wert-gesichert-eur', 'x-mare-cost-eur', 'x-mare-balance-pages', 'x-mare-plan', 'x-mare-quota-left-typisch', 'x-mare-next-step'];
const W = 'selfcheck.dev', FAC = 'https://facilitator.selfcheck.dev', PAYER = '0x2222222222222222222222222222222222222222';
let call, BASE, payTo = null, KV = null;

if (LIVE) {
  BASE = LIVE;
  call = async (path, { method = 'GET', headers = {}, body } = {}) => {
    const res = await fetch(BASE + path, { method, redirect: 'manual', headers: { 'user-agent': 'MareLiberum-session/1.0 (selfcheck)', ...(body !== undefined ? { 'content-type': 'application/json' } : {}), ...headers }, ...(body !== undefined ? { body: typeof body === 'string' ? body : JSON.stringify(body) } : {}) });
    const text = await res.text(); let j = null; try { j = JSON.parse(text); } catch {}
    return { status: res.status, h: Object.fromEntries(res.headers), text, j };
  };
} else {
  for (const k of ['MARE_TOLL', 'MARE_ENGINE', 'MARE_FAIR', 'MARE_X402_FACILITATOR', 'MARE_PAY_TO', 'MARE_ROUTE_PRICE_CENTS', 'MARE_STATE', 'MARE_DB_URL', 'MARE_DB_KEY', 'MARE_DB_SECRET', 'MARE_BASE_RPC', 'MARE_CATALOG_ID']) delete process.env[k];
  process.env.MARE_VIA_SECRET = 'selfcheck-via-key, a test value';
  const PAGE = `<!doctype html><html lang="en"><head><title>Pier notes</title></head><body><main><h1>Pier notes</h1>${'<p>The ferries leave the pier every hour; the timetable changes in winter, and the harbour office answers questions by telephone.</p>'.repeat(30)}<p>Price: 12.00 EUR</p></main></body></html>`;
  const answer = (j) => new Response(JSON.stringify(j), { headers: { 'content-type': 'application/json' } });
  globalThis.fetch = async (u) => {
    const s = String(u?.url ?? u);
    if (s.startsWith(FAC)) { const kind = s.slice(FAC.length + 1); return answer(kind === 'verify' ? { isValid: true, payer: PAYER } : { success: true, transaction: `0x${randomBytes(32).toString('hex')}`, network: 'eip155:8453', payer: PAYER }); }
    const url = new URL(s); if (!url.hostname.endsWith(`.${W}`)) throw new Error(`the self-check does not use the network: ${s.slice(0, 80)}`);
    if (url.pathname === '/robots.txt') return new Response('User-agent: *\nAllow: /\n', { headers: { 'content-type': 'text/plain' } });
    // a product page for the deal check: schema.org Product with its offer
    if (url.pathname.startsWith('/products/')) return new Response(`<!doctype html><html><head><title>Rope 20 m</title><script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'Product', name: 'Mooring rope 20 m', sku: 'R20', offers: { '@type': 'Offer', price: '24.90', priceCurrency: 'EUR', availability: 'https://schema.org/InStock' } })}</script></head><body><h1>Mooring rope 20 m</h1><p>24.90 EUR</p></body></html>`, { headers: { 'content-type': 'text/html; charset=utf-8' } });
    return new Response(PAGE, { headers: { 'content-type': 'text/html; charset=utf-8' } });
  };
  createRequire(import.meta.url)('node:dns').promises.lookup = async () => [{ address: '93.184.216.34', family: 4 }];
  for (const k of ['error', 'warn', 'info']) console[k] = () => {};
  const log = console.log; console.log = (...a) => { if (typeof a[0] === 'string' && /^mare_/.test(a[0])) return; log(...a); };
  const imp = (f) => import(pathToFileURL(join(ROOT, 'node', f)).href);
  const core = await imp('core.mjs'), { createMem } = await imp('mem.mjs'), { memoryKv } = await imp('flow.mjs'), { immune } = await imp('immune.mjs'), { createLedger } = await imp('ledger.mjs'), { payConfig } = await imp('pay.mjs');
  const dir = mkdtempSync(join(tmpdir(), 'mare-selfcheck-')), file = join(dir, 'sea.tsv'); process.once('exit', () => { try { rmSync(dir, { recursive: true, force: true }); } catch {} });
  writeFileSync(file, ''); writeFileSync(join(dir, 'build.json'), JSON.stringify({ builtAt: '2026-11-20T10:00:00.000Z', entries: 0, lakes: {} }));
  BASE = 'https://mare.test';
  const db = createMem({ file, base: BASE }), PAY = { ...payConfig({}), facilitator: FAC, settleWaitMs: 300, verifyMs: 800, settleMs: 4000 }; payTo = PAY.payTo;
  KV = memoryKv();
  const cfg = { base: BASE, kv: KV, ledger: createLedger({}), pay: PAY, waitUntil: () => {}, creditSweepMs: 0 };
  let net = 0; const fresh = () => `198.51.${100 + Math.floor(net / 250)}.${(net++ % 250) + 1}`;
  call = async (path, { method = 'GET', headers = {}, body, ip = fresh() } = {}) => {
    const res = await core.handle(new Request(BASE + path, { method, headers: { 'user-agent': 'curl/8.5.0', 'x-forwarded-for': ip, ...(body !== undefined ? { 'content-type': 'application/json' } : {}), ...headers }, ...(body !== undefined ? { body: typeof body === 'string' ? body : JSON.stringify(body) } : {}) }), db, cfg);
    const text = res.body ? Buffer.from(await res.arrayBuffer()).toString('utf8') : ''; let j = null; try { j = JSON.parse(text); } catch {}
    return { status: res.status, h: Object.fromEntries(res.headers), text, j };
  };
  await call('/stats', { ip: '127.0.0.1' });
  immune.set({ mode: 'normal', rest: [], pace: { perMinute: 1_000_000, burst: 1_000_000 } });
}
// a payment as an x402 client sends it (only in the sandbox: the facilitator there is a stub)
const pay = (value) => {
  const authorization = { from: PAYER, to: payTo, value: String(value), validAfter: '0', validBefore: String(Math.floor(Date.now() / 1000) + 300), nonce: `0x${randomBytes(32).toString('hex')}` };
  return { 'payment-signature': Buffer.from(JSON.stringify({ x402Version: 2, accepted: { scheme: 'exact', network: 'eip155:8453', amount: String(value), asset: '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913', payTo }, payload: { signature: `0x${'ab'.repeat(65)}`, authorization } })).toString('base64') };
};
const amountOf = (r) => { const a = r.j?.accepts?.[0]; if (a) return Number(a.maxAmountRequired ?? a.amount); try { const p = JSON.parse(Buffer.from(r.h['payment-required'] || '', 'base64').toString('utf8')); return Number(p.accepts?.[0]?.amount ?? p.accepts?.[0]?.maxAmountRequired); } catch { return NaN; } };
const answers = (r, what) => { assert.ok(r.status < 300 || r.status >= 400, `${what}: ${r.status} leads somewhere else (${r.h.location || ''}) instead of answering`); assert.ok(!/text\/html/.test(r.h['content-type'] || ''), `${what}: an HTML page instead of an answer`); };
const B = (k) => ({ authorization: `Bearer ${k}` });
const newKey = async () => { const r = await call('/api/keys/new'); assert.equal(r.status, 200, `a key: ${r.status} ${r.text.slice(0, 120)}`); return r.j.key; };
const num = (n) => Number(n).toLocaleString('en-US', { maximumFractionDigits: 2 });
const µ = (usd) => Math.round(Number(usd) * 1e6);

console.log(`Mare Liberum self-check ${LIVE ? `against ${LIVE} (live, no payment)` : '(sandbox: a node in this process, stubbed web and facilitator)'}`);
let KEY = null, prices = null, offer = null;
await check('a key in one request (GET /api/keys/new)', async () => { KEY = await newKey(); assert.match(KEY, /^mls_/); });
await check('the receipt headers on a read: all nine X-Mare-*, X-Mare-Next-Step a whole https address', async () => {
  const r = await call('/api/r', { method: 'POST', headers: B(KEY), body: { url: LIVE ? 'https://example.com/' : `https://p.${W}/pier` } });
  assert.equal(r.status, 200, r.text.slice(0, 160)); for (const h of MARE) assert.ok(r.h[h] != null, `${h} is missing`); assert.match(r.h['x-mare-next-step'], /^https:\/\/\S+$/);
});
await check('the receipt headers on an MCP call', async () => {
  const r = await call('/mcp', { method: 'POST', headers: { accept: 'application/json, text/event-stream' }, body: { jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'check_site', arguments: { site: LIVE ? 'example.com' : `p.${W}` } } } });
  assert.equal(r.status, 200, r.text.slice(0, 160)); for (const h of MARE) assert.ok(r.h[h] != null, `${h} is missing`);
});
await check('the receipt headers on a check', async () => {
  const r = await call(`/check?site=${LIVE ? 'example.com' : `p.${W}`}`, { headers: { accept: 'application/json' } }); assert.equal(r.status, 200, r.text.slice(0, 160)); for (const h of MARE) assert.ok(r.h[h] != null, `${h} is missing`);
});
await check('prices.json and pricing.md name every price with the same number; a combined SKU is the sum of its parts', async () => {
  const p = await call('/prices.json'), md = (await call('/pricing.md')).text; assert.equal(p.status, 200); prices = p.j; offer = (await call('/api/offer')).j;
  const has = (n, unit) => new RegExp(`(?<![\\d.,])${num(n).replace(/[.,]/g, (c) => `\\${c}`)} ${unit}`).test(md), by = Object.fromEntries(prices.skus.map((s) => [s.id, s])), bad = [];
  for (const s of prices.skus) {
    const ok = s.price_eur != null ? has(s.price_eur, '€') : s.price_usdc != null ? has(s.price_usdc, 'USDC') || has(s.price_usdc, 'USD') : true;
    if (!ok) bad.push(`${s.id} ${s.price_eur ?? s.price_usdc}`);
    if (s.combo_of?.length && s.id !== 'owner_plus_report_39' && s.price_eur != null) { const sum = s.combo_of.reduce((a, id) => a + (by[id]?.price_eur || 0), 0); if (Math.abs(sum - s.price_eur) > 0.001) bad.push(`${s.id} ${s.price_eur} is not the sum ${sum} of ${s.combo_of.join('+')}`); }
  }
  assert.deepEqual(bad, [], `a price diverges: ${bad.join('; ')}`); return `${prices.skus.length} SKUs`;
});
const expected = (s) => µ(offer?.open && (offer.skus || []).some((x) => x.sku === s.id) ? offer.skus.find((x) => x.sku === s.id).offer_eur : s.price_usdc);
const sold = () => (prices?.skus || []).filter((s) => String(s.buy_post || '').endsWith('/api/buy') && (s.methods || []).includes('x402_usdc_base'));
let NEED = null, SHARE = null;
// (since 3.149, decisions.md 106) the share of a media saving is sold for one recommendation, m_<id>, at the share of its saving,
// never for a domain. In the sandbox the self-check reports attempts of two recipes and takes the recommendation they make; a live
// node is only read: the first field that holds a recommendation, else none, and the door then names its list price without a target.
const shareTarget = async () => {
  const held = async (field) => { const r = await call(`/media/recommend?field=${field}`); return /^m_[0-9a-f]{12}$/.test(r.j?.recommendation || '') ? { target: r.j.recommendation, usd: r.j.share.fee_usd } : null; };
  if (!LIVE) {
    const k = await newKey();
    for (const [model, accepted, renders, cost_usd] of [['recipe-a', true, 4, 0.04], ['recipe-b', true, 12, 0.06], ['recipe-b', false, 20, 0.1]]) {
      const r = await call('/media/attempt', { method: 'POST', headers: B(k), body: { field: 'ad_variants', recipe: { model, steps: 30 }, accepted, renders, cost_usd } }); assert.equal(r.status, 201, `a media attempt: ${r.status} ${r.text.slice(0, 160)}`);
    }
    const r = await held('ad_variants'); assert.ok(r, 'two recipes of different cost make a recommendation'); return r;
  }
  for (const f of Object.keys((await call('/media')).j?.fields || {})) { const r = await held(f); if (r) return r; }
  return null;
};
for (const s of sold()) {
  await check(`buy ${s.id} over x402: 402 with exactly ${s.price_usdc} USDC${LIVE ? '' : ', then 201 with order_id, credited, receipt_url'}`, async () => {
    const k = LIVE ? KEY : await newKey(), host = `buy-${s.id.replace(/_/g, '-')}.${LIVE ? 'example.com' : W}`;
    // (since 3.127, decisions.md 61) the micro pack is for everyone: a fresh key, and a caller without a key, is asked exactly its price
    if (s.id === 'micro_pack_1000') {
      const nokey = await call('/api/buy', { method: 'POST', body: { sku: s.id, method: 'x402' } }); assert.equal(nokey.status, 402, `without a key: ${nokey.status} ${nokey.text.slice(0, 160)}`); assert.equal(amountOf(nokey), expected(s), `without a key: ${amountOf(nokey)} µUSDC`);
    }
    if (s.kind === 'fee' && !LIVE) { const n = await call('/api/broker/need', { method: 'POST', headers: B(await newKey()), body: { task: 'the self-check hands a task on' } }); NEED = n.j?.need?.id; }
    if (s.kind === 'share') SHARE = await shareTarget();
    if (s.kind === 'share') { const no = await call('/api/buy', { method: 'POST', headers: B(k), body: { sku: s.id, method: 'x402', business: true, target: 'example.com' } }); assert.equal(no.status, 400, `a domain is no recommendation: ${no.status} ${no.text.slice(0, 160)}`); }
    const target = s.kind === 'share' ? SHARE?.target : s.kind === 'fee' ? NEED || 'n_000000000000' : s.kind === 'pull' ? 'selfcheck-pull-contract' : LIVE ? 'example.com' : host, price = s.kind === 'share' && SHARE ? µ(SHARE.usd) : expected(s);
    const body = { sku: s.id, method: 'x402', business: true, ...(s.needs?.target && target ? { target } : {}), ...(s.kind === 'pull' ? { role: 'customer' } : {}) };
    const ask = await call('/api/buy', { method: 'POST', headers: B(k), body }); answers(ask, 'the ask');
    assert.equal(ask.status, 402, `the ask: ${ask.status} ${ask.text.slice(0, 160)}`); assert.equal(amountOf(ask), price, `the price asked: ${amountOf(ask)} µUSDC, not ${price}`);
    if (LIVE) return;
    const got = await call('/api/buy', { method: 'POST', headers: { ...B(k), ...pay(price) }, body }); answers(got, 'the purchase');
    assert.equal(got.status, 201, `the purchase: ${got.status} ${got.text.slice(0, 200)}`); assert.ok(got.j.order_id && got.j.receipt_url && (s.kind === 'pull' ? got.j.plan?.state === 'active' : got.j.credited), s.kind === 'pull' ? 'order_id, an active plan and receipt_url' : 'order_id, credited and receipt_url');
    const rc = await call(got.j.receipt_url.slice(BASE.length)); assert.equal(rc.status, 200, `the receipt: ${rc.status}`); assert.ok(rc.text.includes(got.j.order_id), 'the receipt names the order');
  });
}
const DOORS = { route_call: ['POST', '/route?q=find+a+usdc+price+api'], read_page: ['GET', `/x402/read?url=${encodeURIComponent(`https://p.${W}/pier`)}`], check_site: ['GET', `/x402/check?site=p.${W}`], deal_check: ['GET', `/x402/deal?url=${encodeURIComponent(`https://p.${W}/products/x`)}`], pack_site: ['GET', `/x402/pack?url=p.${W}&q=ferries`], reader_credit_50: ['POST', '/reader/credit'] };
for (const s of (prices?.skus || []).filter((x) => x.kind === 'door' && (x.methods || []).includes('x402_usdc_base'))) {
  await check(`door ${s.id}: 402 with exactly ${s.price_usdc} USDC${LIVE ? '' : ', paid 2xx'}`, async () => {
    const d = DOORS[s.id]; assert.ok(d, `the self-check knows no request for the door ${s.id}: add it to DOORS`);
    const path = LIVE ? d[1].replace(new RegExp(`p\\.${W.replace('.', '\\.')}`, 'g'), 'example.com') : d[1];
    const ask = await call(path, { method: d[0], ...(d[0] === 'POST' ? { body: {} } : {}) }); answers(ask, 'the ask'); assert.equal(ask.status, 402, `${ask.status} ${ask.text.slice(0, 160)}`);
    if (s.price_usdc != null) assert.equal(amountOf(ask), µ(s.price_usdc), `the price asked: ${amountOf(ask)} µUSDC`);
    if (LIVE) return;
    const got = await call(path, { method: d[0], headers: pay(amountOf(ask)), ...(d[0] === 'POST' ? { body: {} } : {}) }); answers(got, 'the purchase'); assert.ok(got.status >= 200 && got.status < 300, `paid: ${got.status} ${got.text.slice(0, 200)}`);
  });
}
await check('every answer names the next call and the cheapest real step in its headers, a 402 in front of its body too, and names a purchase under 1 USDC; a 404 sells nothing: its next is the path meant or the map, without a price (decisions.md 58)', async () => {
  const ok = (c) => c && /^(GET|POST)$/.test(c.method) && /^https:\/\/\S+$/.test(c.url) && typeof c.price_usd === 'number' && c.price_usd > 0 && Number.isInteger(c.expect_status);
  const site = LIVE ? 'example.com' : `p.${W}`;
  { const r = await call('/no-such-page.json'); assert.equal(r.status, 404); const n = r.j?.next; assert.ok(n && /^https:\/\/\S+$/.test(n.url) && n.price_usd == null, `/no-such-page.json: ${JSON.stringify(n)}`);
    assert.ok(r.j?.next_cheapest == null && !r.h['x-mare-next-cheapest'], '/no-such-page.json: a 404 sells nothing'); }
  for (const [path, st] of [['/prices.json', 200], [`/x402/check?site=${site}`, 402]]) {
    const r = await call(path); assert.equal(r.status, st, `${path}: ${r.status}`);
    if (st >= 400) assert.ok(ok(r.j?.next || r.j?.next_call) && ok(r.j?.next_cheapest) && Number.isInteger(r.j?.deadline_seconds), `${path}: ${JSON.stringify(r.j?.next)}`);
    assert.ok(ok(JSON.parse(r.h['x-mare-next'] || 'null')) && ok(JSON.parse(r.h['x-mare-next-cheapest'] || 'null')), `${path}: the next call in the headers`);
    assert.ok(r.h['x-mare-next'] && r.h['x-mare-next-cheapest'] && r.h['x-mare-deadline-seconds'], `${path}: the headers`);
    if (st === 402) assert.ok(r.j.next.price_usd <= 1 && r.j.next_cheapest.price_usd <= 1, `${path}: the 402 names ${r.j.next.price_usd} USD`);
  }
  const rd = await call(`/r/https://${site}/`); assert.ok(rd.h['x-mare-next'], 'a page read names the next call in a header');
});
await check('the stream answers: /feed, /flow.json, /index.csv and the four lines of /api/today', async () => {
  const f = await call('/feed'); assert.equal(f.status, 200); assert.ok(Array.isArray(f.j?.items), 'feed items');
  const fl = await call('/flow.json'); assert.equal(fl.status, 200); assert.ok(fl.j?.keys && 'opened_last_hour' in fl.j.keys, 'flow keys');
  const csv = await call('/index.csv'); assert.equal(csv.status, 200); assert.match(csv.text, /^kind,id,name,url,/);
  const t = await call('/api/today'); assert.equal(t.status, 200); assert.equal(t.j?.lines?.length, 4); assert.equal(t.j?.six?.lines?.length, 6, 'the six lines (3.127)'); assert.equal(t.j?.tide?.lines?.length, 6, 'the six lines of the tide (3.141)'); return t.j.lines.join(' · ');
});
// (since 3.137, the order "THE TIDE", block 1) tide.txt holds with the full score, its schema answers, and the probe counts
await check('tide.txt: /tide.txt holds (Tide, Max-Price-Per-Call, Cancel and every field, score 100), /tide.schema.json answers, /api/tide counts the sites and the probes', async () => {
  const { parseTide, scoreTide } = await import(pathToFileURL(join(ROOT, 'node', 'tide.mjs')).href);
  const f = await call('/tide.txt', { accept: 'text/plain' }); assert.equal(f.status, 200); const s = scoreTide(parseTide(f.text)); assert.deepEqual([s.valid, s.score], [true, 100], JSON.stringify(s));
  const sc = await call('/tide.schema.json'); assert.equal(sc.status, 200); assert.equal(sc.j?.version, 1);
  const host = new URL(BASE).hostname; if (!/\.test$/.test(host)) { const p = await call(`/api/tide/probe?domain=${host}`); assert.equal(p.status, 200); assert.equal(p.j?.valid, true, JSON.stringify(p.j).slice(0, 200)); }
  const t = await call('/api/tide'); assert.equal(t.status, 200); return `${t.j.known} sites with tide.txt, ${t.j.probes_today} probes today, ${t.j.probes_total} in all`;
});
await check('every row of the open index that agents cannot read carries monetization with its buy_post', async () => {
  let rows = 0, unread = 0; const bad = [];
  for (const q of ['shoes', 'train tickets', 'invoice api', 'hotel', 'news']) {
    const r = await call(`/find.json?q=${encodeURIComponent(q)}`); if (r.status !== 200) continue;
    for (const x of r.j?.sites || []) { rows++; // not readable for agents as the Atlas names it (node/atlas-sea.mjs unread): no text without JavaScript, or a grade of D to F
      const blind = x.readable === false || /^[DEF]/.test(String(x.grade || '')); if (blind) { unread++; if (!x.monetization?.buy_post) bad.push(x.site); } }
  }
  assert.deepEqual(bad, [], `rows without monetization: ${bad.slice(0, 10).join(', ')}`); return `${rows} rows, ${unread} not readable`;
});

console.log(`\n${passed} checks held, ${failed} failed${failed ? `: ${fails.join(' · ')}` : ''}`);
process.exit(failed && STRICT ? 1 : 0);
