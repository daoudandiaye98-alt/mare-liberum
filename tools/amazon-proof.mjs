// Proof that Amazon is never read (since 3.109, node/amazonpage.mjs). Amazon does not let AI assistants read its pages, so a
// deal check given an Amazon link used to try, fail with "the page answered 503" and sound as if the page were broken. Now no
// request goes to Amazon at all, and the answer says why. It proves, on a node in this process with no network:
//   never    GET /deal?url=<an Amazon product page> sends no request and no DNS lookup to any Amazon host, for amazon.de,
//            amazon.com, amazon.co.uk, amazon.com.au and smile.amazon.com; a short link (a.co, amzn.to, amzn.eu) is not opened
//   says     the answer is 200 with found false, page {host, read: false, reason "amazon-blocks-ai-agents", asin}, the first line
//            "Amazon does not let AI assistants read its pages, so its price was not checked here." and no Amazon price; a short
//            link adds that it was not opened and asks for the whole link or the name; the next step is the check by name
//   name     with the product's name beside the link (q=), the same item is compared at other stores, still without a request
//            to Amazon, and the next step carries the name
//   paid     the paid door /x402/deal with a payment for an Amazon link charges nothing: the facilitator is never asked
//   others   any other store's page is still read (the reader asks it), so the rule is only Amazon's
//   kinds    amazonKind and asinOf: hosts that only look like Amazon (amazonaws.com, amazon.example.com, notamazon.com) are
//            not Amazon; /dp/, /gp/product/ and /gp/aw/d/ links give their ASIN, a link without one gives none
//   told     llms.txt says that an Amazon link is never read
// Negative controls at the end: each rule broken in a copy of the code, and this proof must fail there.
// Runs without the network: node tools/amazon-proof.mjs   (exit code 1 when a proof fails or a control is not caught)
//   --no-controls   only the proofs (the controls run this file that way in each broken copy)
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync, rmSync, cpSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { randomBytes } from 'node:crypto';
import { Buffer } from 'node:buffer';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
for (const k of ['MARE_TOLL', 'MARE_ENGINE', 'MARE_FAIR', 'MARE_X402_FACILITATOR', 'MARE_PAY_TO', 'MARE_ROUTE_PRICE_CENTS', 'MARE_STATE', 'MARE_DB_URL', 'MARE_DB_KEY', 'MARE_DB_SECRET', 'MARE_BASE_RPC', 'MARE_CATALOG_ID']) delete process.env[k];
let passed = 0, failed = 0;
const proof = async (name, fn) => { try { await fn(); passed++; console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 6).join('\n       ')}`); } };
const imp = (f) => import(pathToFileURL(join(ROOT, 'node', f)).href);

// ------------------------------------------------------------------ the world: one shop, the catalog, DNS and a facilitator, all recorded
const FAC = 'https://facilitator.amazon-proof.dev', CATALOG = 'https://catalog.shopify.com/api/ucp/mcp';
const AMAZON = /(^|\.)(amazon\.[a-z.]+|a\.co|amzn\.[a-z]+)$/i;
const FETCHED = [], LOOKED = [], fac = []; let facilitator = null;
const answer = (j, status = 200) => new Response(JSON.stringify(j), { status, headers: { 'content-type': 'application/json' } });
const productPage = (name, price) => `<!doctype html><html lang="en"><head><title>${name} · Shop</title></head><body><script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'Product', name, brand: { '@type': 'Brand', name: 'Sony' }, offers: { '@type': 'Offer', price, priceCurrency: 'USD', availability: 'https://schema.org/InStock' } })}</script><main><h1>${name}</h1><p>Wireless noise cancelling headphones with a long battery life, light enough for a long day of travel and work.</p></main></body></html>`;
const offer = (title, cents, host, name) => ({ title, price_range: { min: { amount: cents, currency: 'USD' } }, variants: [{ price: { amount: cents, currency: 'USD' }, availability: { available: true }, seller: { url: `https://${host}`, name }, checkout_url: `https://${host}/cart/1:1`, url: `https://${host}/products/x` }] });
const HEADPHONES = [offer('Sony WH-1000XM5 Wireless Headphones', 32900, 'one.amazon-proof.dev', 'One Shop'), offer('Sony WH-1000XM5', 34900, 'two.amazon-proof.dev', 'Two Shop')];
globalThis.fetch = async (u, o = {}) => {
  const s = String(u?.url ?? u); FETCHED.push(s);
  if (s.startsWith(FAC)) { const kind = s.slice(FAC.length + 1), body = JSON.parse(o.body); fac.push({ kind, body }); if (!facilitator) throw new Error('the facilitator must not be asked'); return facilitator(kind, body); }
  if (s === CATALOG) { const q = String(JSON.parse(o.body)?.params?.arguments?.catalog?.query || ''); return answer({ jsonrpc: '2.0', id: 1, result: { structuredContent: { products: /1000xm5/i.test(q) ? HEADPHONES : [] } } }); }
  const url = new URL(s);
  if (AMAZON.test(url.hostname)) return new Response('Service Unavailable', { status: 503, headers: { 'content-type': 'text/plain' } });
  if (url.pathname === '/robots.txt') return new Response('User-agent: *\nAllow: /\n', { status: 200, headers: { 'content-type': 'text/plain' } });
  if (url.hostname === 'shop.amazon-proof.dev' && url.pathname === '/products/xm5') return new Response(productPage('Sony WH-1000XM5', '349.00'), { status: 200, headers: { 'content-type': 'text/html; charset=utf-8' } });
  return new Response('not here', { status: 404, headers: { 'content-type': 'text/plain' } });
};
createRequire(import.meta.url)('node:dns').promises.lookup = async (h) => { LOOKED.push(String(h)); return [{ address: '93.184.216.34', family: 4 }]; };
for (const k of ['error', 'warn', 'info']) console[k] = () => {};
const PAYER = '0x2222222222222222222222222222222222222222';
const settles = () => (kind) => answer(kind === 'verify' ? { isValid: true, payer: PAYER } : { success: true, transaction: `0x${randomBytes(32).toString('hex')}`, network: 'eip155:8453', payer: PAYER });

// ------------------------------------------------------------------ the node
const BASE = 'https://mare.test', SITE = { '/llms.txt': { body: readFileSync(join(ROOT, 'site/llms.txt'), 'utf8'), type: 'text/plain; charset=utf-8' } };
const core = await imp('core.mjs'), { createMem } = await imp('mem.mjs'), { memoryKv } = await imp('flow.mjs');
const { immune } = await imp('immune.mjs'), { createLedger } = await imp('ledger.mjs'), { payConfig } = await imp('pay.mjs');
const { AMAZON_PAGE, amazonKind, asinOf } = await imp('amazonpage.mjs');
const dir = mkdtempSync(join(tmpdir(), 'mare-amazon-')), file = join(dir, 'sea.tsv');
process.once('exit', () => { try { rmSync(dir, { recursive: true, force: true }); } catch {} });
writeFileSync(file, ''); writeFileSync(join(dir, 'build.json'), JSON.stringify({ builtAt: '2026-11-20T10:00:00.000Z', entries: 0, lakes: {} }));
const db = createMem({ file, base: BASE }), kv = memoryKv(), ledger = createLedger({}), waits = [];
const PAY = { ...payConfig({}), facilitator: FAC, settleWaitMs: 300, verifyMs: 800, settleMs: 4000 };
const cfg = { base: BASE, kv, ledger, pay: PAY, site: SITE, waitUntil: (p) => { waits.push(p); }, creditSweepMs: 0 };
let net = 0; const fresh = () => `198.51.100.${++net}`;
const call = async (path, { accept = 'application/json', headers = {} } = {}) => {
  const res = await core.handle(new Request(BASE + path, { headers: { accept, 'user-agent': 'amazon-proof-agent/1.0', 'x-forwarded-for': fresh(), ...headers } }), db, cfg);
  const text = res.body ? Buffer.from(await res.arrayBuffer()).toString('utf8') : ''; let j = null; try { j = JSON.parse(text); } catch {}
  return { status: res.status, text, j };
};
await call('/stats');
immune.set({ mode: 'normal', rest: [], pace: { perMinute: 1_000_000, burst: 1_000_000 } });
const WALLET = PAY.payTo, USDC = '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913';
const payment = (value = '10000') => {
  const authorization = { from: PAYER, to: WALLET, value, validAfter: '0', validBefore: String(Math.floor(Date.now() / 1000) + 300), nonce: `0x${randomBytes(32).toString('hex')}` };
  return { 'payment-signature': Buffer.from(JSON.stringify({ x402Version: 2, accepted: { scheme: 'exact', network: 'eip155:8453', amount: value, asset: USDC, payTo: WALLET }, payload: { signature: `0x${'ab'.repeat(65)}`, authorization } })).toString('base64') };
};
// every request and lookup a call made, and those that went to an Amazon host
const touched = async (fn) => { const f0 = FETCHED.length, l0 = LOOKED.length; const r = await fn(); const hosts = [...FETCHED.slice(f0).map((s) => { try { return new URL(s).hostname; } catch { return s; } }), ...LOOKED.slice(l0)]; return { r, hosts, amazon: hosts.filter((h) => AMAZON.test(h)) }; };
const deal = (u, more = '') => call(`/deal?url=${encodeURIComponent(u)}${more}`);
const SONY = 'https://www.amazon.de/Sony-WH-1000XM5-Kopfh%C3%B6rer/dp/B09Y2MYL5C/ref=sr_1_1?tag=someone-21&th=1';
const SAYS = `${AMAZON_PAGE.says}.`;

console.log('never');
await proof('an amazon.de product page: no request and no DNS lookup goes to Amazon', async () => {
  const { r, amazon } = await touched(() => deal(SONY)); assert.equal(r.status, 200, r.text.slice(0, 200));
  assert.deepEqual(amazon, [], `asked Amazon: ${amazon.join(', ')}`);
});
await proof('amazon.com, amazon.co.uk, amazon.com.au and smile.amazon.com are not read either', async () => {
  for (const u of ['https://www.amazon.com/dp/B0BX2L8PBT', 'https://www.amazon.co.uk/Sony-WH1000XM5/dp/B09Y2MYL5C', 'https://www.amazon.com.au/gp/product/B09Y2MYL5C', 'https://smile.amazon.com/gp/aw/d/B09Y2MYL5C']) {
    const { r, amazon } = await touched(() => deal(u)); assert.equal(r.status, 200, u); assert.deepEqual(amazon, [], u);
    assert.equal(r.j.page.reason, AMAZON_PAGE.reason, u); assert.equal(r.j.page.asin, u.includes('B0BX') ? 'B0BX2L8PBT' : 'B09Y2MYL5C', u);
  }
});
await proof('a short link (a.co, amzn.to, amzn.eu) is not opened: no request at all to it', async () => {
  for (const u of ['https://a.co/d/abc1234', 'https://amzn.to/3xYzAbC', 'https://amzn.eu/d/9QwErTy']) {
    const { r, amazon } = await touched(() => deal(u)); assert.equal(r.status, 200, u); assert.deepEqual(amazon, [], u); assert.equal(r.j.page.short, true, u);
  }
});
console.log('says');
await proof('the answer says why: found false, read false, the reason, the ASIN, the sentence first, no Amazon price', async () => {
  const r = await deal(SONY), j = r.j;
  assert.equal(j.found, false); assert.equal(j.product, null); assert.equal(j.page.read, false); assert.equal(j.page.host, 'amazon.de');
  assert.equal(j.page.reason, 'amazon-blocks-ai-agents'); assert.equal(j.page.asin, 'B09Y2MYL5C'); assert.equal(j.verdict.word, 'nothing-to-compare');
  assert.equal(j.verdict.lines[0], SAYS); assert.ok(!j.verdict.lines.some((l) => /could not be read|answered 503/.test(l)), 'never sounds broken');
  assert.match(j.verdict.lines[1], /^Send the product's name to compare it at other stores: https:\/\/mare\.test\/deal\?q=/);
  assert.equal(j.next[0].do, 'check by the product\'s name'); assert.ok(!j.next.some((x) => /\/r\/|deal\?url=/.test(x.at)), 'no step that reads Amazon again');
  assert.equal(j.cheapest, null); assert.ok(!/\d+[.,]\d\d\s*(EUR|USD|€|\$)/.test(j.verdict.lines.join(' ')), 'no price named');
  assert.equal(j.record, undefined, 'no open record for a page that was not read');
});
await proof('a short link says it was not opened and asks for the whole link or the name', async () => {
  const j = (await deal('https://amzn.to/3xYzAbC')).j;
  assert.equal(j.verdict.lines[0], `${SAYS} ${AMAZON_PAGE.short}.`); assert.equal(j.page.asin, undefined); assert.equal(j.page.host, 'amzn.to');
});
console.log('name');
await proof('with the name beside the link, other stores are compared and Amazon is still not asked', async () => {
  const { r, amazon } = await touched(() => deal(SONY, `&q=${encodeURIComponent('Sony WH-1000XM5')}`)); const j = r.j;
  assert.deepEqual(amazon, []); assert.equal(j.found, true); assert.equal(j.verdict.word, 'offers-found'); assert.equal(j.verdict.lines[0], SAYS);
  assert.equal(j.cheapest.store, 'One Shop'); assert.equal(j.cheapest.price, 329); assert.equal(j.next.find((x) => x.do === 'check by the product\'s name').at, `${BASE}/deal?q=Sony%20WH-1000XM5`);
});
console.log('paid');
await proof('the paid door with a payment for an Amazon link charges nothing: the facilitator is never asked', async () => {
  facilitator = null; const f0 = fac.length;
  const { r, amazon } = await touched(() => call(`/x402/deal?url=${encodeURIComponent(SONY)}`, { headers: payment() }));
  await Promise.allSettled(waits.splice(0));
  assert.deepEqual(amazon, []); assert.notEqual(r.status, 200, r.text.slice(0, 200)); assert.equal(fac.length, f0, 'no verify and no settle');
  assert.match(r.text, /Amazon does not let AI assistants read its pages/);
});
console.log('others');
await proof('any other store\'s page is still read: the reader asks it and finds its price', async () => {
  const { r, hosts } = await touched(() => deal('https://shop.amazon-proof.dev/products/xm5')); assert.equal(r.status, 200);
  assert.ok(hosts.includes('shop.amazon-proof.dev'), `asked: ${hosts.join(', ')}`); assert.equal(r.j.page.read, true); assert.equal(r.j.product.price, 349); assert.equal(r.j.page.reason, undefined);
});
console.log('kinds');
await proof('amazonKind and asinOf: look-alike hosts are not Amazon; the ASIN comes from /dp/, /gp/product/ and /gp/aw/d/ only', async () => {
  for (const u of ['https://www.amazon.de/x/dp/B09Y2MYL5C', 'https://amazon.co.jp/dp/B09Y2MYL5C', 'https://www.amazon.in/dp/B09Y2MYL5C']) assert.equal(amazonKind(u), 'page', u);
  for (const u of ['https://a.co/d/x', 'https://amzn.to/x', 'https://amzn.eu/d/x', 'https://amzn.asia/d/x', 'https://amzn.com/dp/B09Y2MYL5C']) assert.equal(amazonKind(u), 'short', u);
  for (const u of ['https://s3.amazonaws.com/x', 'https://amazon.example.com/dp/B09Y2MYL5C', 'https://notamazon.com/dp/B09Y2MYL5C', 'https://shop.example/amazon.de', 'not a link at all']) assert.equal(amazonKind(u), null, u);
  assert.equal(asinOf('https://www.amazon.de/gp/product/b09y2mylc5'), 'B09Y2MYLC5'); assert.equal(asinOf('https://www.amazon.de/s?k=headphones'), null); assert.equal(asinOf('https://www.amazon.de/dp/SHORT'), null);
});
console.log('told');
await proof('llms.txt says that an Amazon link is never read', async () => {
  const l = await call('/llms.txt', { accept: 'text/plain' }); assert.ok(l.text.includes('An Amazon link is never read (since 3.109)'), 'the sentence'); assert.ok(l.text.includes('"amazon-blocks-ai-agents"'));
});

console.log(`\n${passed} of ${passed + failed} proofs passed`);

// ------------------------------------------------------------------ negative controls: each rule broken in a copy, the proof must fail there
let caught = 0, missed = 0;
if (!process.argv.includes('--no-controls')) {
  console.log('\nnegative controls: each rule broken in a copy, the proof must fail there');
  const CONTROLS = [
    ['Amazon is read again', 'node/lens.mjs', 'const amazon = url ? amazonPage(url) : null;', 'const amazon = null;'],
    ['short links are opened', 'node/amazonpage.mjs', "return AMAZON_HOST.test(h) ? 'page' : AMAZON_SHORT.test(h) ? 'short' : null;", "return AMAZON_HOST.test(h) ? 'page' : null;"],
    ['two-part country domains slip through', 'node/amazonpage.mjs', 'amazon\\.(?:[a-z]{2,3}|(?:co|com)\\.[a-z]{2})$', 'amazon\\.(?:[a-z]{2,3})$'],
    ['look-alike hosts count as Amazon', 'node/amazonpage.mjs', "const AMAZON_HOST = /(^|\\.)amazon\\.", 'const AMAZON_HOST = /amazon'],
    ['the answer sounds broken again', 'node/deal.mjs', "if (amazon) said(`${AMAZON_PAGE.says}.${page.short ? ` ${AMAZON_PAGE.short}.` : ''}`);\n  else if", 'if'],
    ['the reason is left out of the answer', 'node/deal.mjs', '...(page.reason ? { reason: page.reason } : {}), ', ''],
    ['the ASIN is left out of the answer', 'node/deal.mjs', '...(page.asin ? { asin: page.asin } : {}) ', ''],
    ['the next step reads Amazon again', 'node/deal.mjs', '  else if (ask) {\n', '  if (ask) {\n'],
    ['no ask for the name', 'node/deal.mjs', "  } else if (amazon && !q) said(`Send the product's name", "  } else if (false) said(`Send the product's name"],
    ['llms.txt silent', 'site/llms.txt', ' An Amazon link is never read (since 3.109)', ' An Amazon link'],
  ];
  for (const [name, f, from, to] of CONTROLS) {
    const d2 = mkdtempSync(join(tmpdir(), 'mare-amazon-ctl-'));
    try {
      cpSync(ROOT, d2, { recursive: true, filter: (src) => !/[\\/](\.git|node_modules)([\\/]|$)/.test(src) });
      const fp = join(d2, f), txt = readFileSync(fp, 'utf8');
      if (!txt.includes(from)) { missed++; console.log(`  FAIL control "${name}": the line to break is gone from ${f}; the control needs updating`); continue; }
      writeFileSync(fp, txt.replace(from, to));
      const r = spawnSync(process.execPath, [join(d2, 'tools/amazon-proof.mjs'), '--no-controls'], { encoding: 'utf8', timeout: 240_000, env: { ...process.env, NODE_PATH: join(ROOT, 'node_modules') } });
      if (r.status !== 0 || /FAIL/.test(r.stdout)) { caught++; console.log(`  ok   control "${name}" is caught`); }
      else { missed++; console.log(`  FAIL control "${name}" was not caught`); }
    } finally { rmSync(d2, { recursive: true, force: true }); }
  }
  console.log(`\n${caught} of ${caught + missed} controls caught`);
}
process.exit(failed || missed ? 1 : 0);
