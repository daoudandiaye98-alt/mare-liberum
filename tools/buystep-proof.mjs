// Mare Liberum · proof of the step to the store where the people are (3.133, Bauliste 51). A buy page (/buy/<need>) names one
// button right under its first sentence to the cheapest offer of the item asked for, by the rule of the price check page's button,
// and every store and checkout link of the page is counted by a beacon (POST /out, door buy). It proves, with a catalog and DNS
// of its own (no network):
//   button   the button opens the cheapest offer whose title names the item, in stock, on a store's own product page and in the
//            currency most such offers have; never an item of another kind, never another currency, never a checkout link, never
//            an offer under a caution (at the module); the same offer the line above names; under it its check to pass on
//   place    the button stands after the line that names the offer and before the list; the dive plan stays after the page
//   marks    every store and checkout link of the page carries the store's host and its place, a checkout link says so, and the
//            page ends with the beacon of the door buy; a link that pays is linked in the button as in the list
//   json     the JSON of a buy page carries nothing of the page: no button, no marks, no beacon
//   beacon   a click's beacon from a buy page in a person's browser counts once per network, page kind, store and day, apart as
//            from.buy and checkout in GET /deal today.people.to_store and in the line of /funnel.json; a door that is not the
//            page it came from counts nowhere; a day kept before 3.133 counts as clicks from the price check page
// Negative controls at the end: each rule broken in a copy of the code, and this proof must fail there.
// Runs without the network: node tools/buystep-proof.mjs   (exit code 1 when a proof fails or a control is not caught)
//   --no-controls   only the proofs (the controls run this file that way in each broken copy)
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync, rmSync, cpSync, symlinkSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { Buffer } from 'node:buffer';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
for (const k of ['MARE_TOLL', 'MARE_ENGINE', 'MARE_FAIR', 'MARE_X402_FACILITATOR', 'MARE_PAY_TO', 'MARE_ROUTE_PRICE_CENTS', 'MARE_STATE', 'MARE_DB_URL', 'MARE_DB_KEY', 'MARE_DB_SECRET', 'MARE_BASE_RPC', 'MARE_CATALOG_ID', 'MARE_COMMISSION']) delete process.env[k];
process.env.MARE_VIA_SECRET = 'buystep-proof-via-key, a test value';
let passed = 0, failed = 0;
const D = globalThis.Date; let T0 = D.parse('2026-12-03T11:00:00.000Z');
class Clock extends D { constructor(...a) { if (a.length) super(...a); else super(T0); } static now() { return T0; } }
globalThis.Date = Clock;
const proof = async (name, fn) => { T0 += 60_000; try { await fn(); passed++; console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 6).join('\n       ')}`); } };
const imp = (f) => import(pathToFileURL(join(ROOT, 'node', f)).href);

// ------------------------------------------------------------------ the world: the catalog for one need, DNS
const CATALOG = 'https://catalog.shopify.com/api/ucp/mcp';
const offer = (title, cents, cur, host, name, { available = true } = {}) => ({ title, price_range: { min: { amount: cents, currency: cur } }, variants: [{ price: { amount: cents, currency: cur }, availability: { available }, seller: { url: `https://${host}`, name }, url: `https://${host}/products/${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`, checkout_url: `https://${host}/cart/c/1` }] });
// in the catalog's order: an offer in euros first (one, so the dollar is the currency most fitting offers have), a cheap item of
// another kind, an offer out of stock, and three in dollars that name the item
const SKILLET = [
  offer('Cast Iron Skillet Euro', 2000, 'EUR', 'euro.buystep-proof.dev', 'Euro Pans'),
  offer('Pan Scraper', 500, 'USD', 'scraper.buystep-proof.dev', 'Scraper Shop'),
  offer('Cast Iron Skillet Sold Out', 1000, 'USD', 'gone.buystep-proof.dev', 'Gone Pans', { available: false }),
  offer('Cast Iron Skillet 12 Inch', 4500, 'USD', 'alpha.buystep-proof.dev', 'Alpha Pans'),
  offer('Cast Iron Skillet Classic', 3000, 'USD', 'beta.buystep-proof.dev', 'Beta Pans'),
  offer('Cast Iron Skillet Deep', 3800, 'USD', 'delta.buystep-proof.dev', 'Delta Pans'),
];
const answer = (j, status = 200) => new Response(JSON.stringify(j), { status, headers: { 'content-type': 'application/json' } });
globalThis.fetch = async (u, o = {}) => {
  const s = String(u?.url ?? u);
  if (s === CATALOG) {
    const q = String(JSON.parse(o.body)?.params?.arguments?.catalog?.query || '');
    return answer({ jsonrpc: '2.0', id: 1, result: { structuredContent: { products: /cast iron skillet/i.test(q) ? SKILLET : [] } } });
  }
  const url = new URL(s);
  if (!url.hostname.endsWith('.buystep-proof.dev')) throw new Error(`the proof does not use the network: ${s.slice(0, 80)}`);
  return new Response('not here', { status: 404, headers: { 'content-type': 'text/plain' } });
};
createRequire(import.meta.url)('node:dns').promises.lookup = async () => [{ address: '93.184.216.34', family: 4 }];
for (const k of ['error', 'warn', 'info']) console[k] = () => {};

// ------------------------------------------------------------------ the node
const BASE = 'https://mare.test', SITE = { '/llms.txt': { body: readFileSync(join(ROOT, 'site/llms.txt'), 'utf8'), type: 'text/plain; charset=utf-8' } };
const core = await imp('core.mjs'), { createMem } = await imp('mem.mjs'), { memoryKv } = await imp('flow.mjs');
const { immune } = await imp('immune.mjs'), { createLedger } = await imp('ledger.mjs'), { payConfig } = await imp('pay.mjs');
const { buyStepOf } = await imp('buystep.mjs'), { buyPage } = await imp('needs.mjs'), { createDealOut } = await imp('dealout.mjs');
const dir = mkdtempSync(join(tmpdir(), 'mare-buystep-')), file = join(dir, 'sea.tsv');
process.once('exit', () => { try { rmSync(dir, { recursive: true, force: true }); } catch {} });
writeFileSync(file, ''); writeFileSync(join(dir, 'build.json'), JSON.stringify({ builtAt: '2026-11-20T10:00:00.000Z', entries: 0, lakes: {} }));
const db = createMem({ file, base: BASE }), kv = memoryKv(), ledger = createLedger({});
const cfg = { base: BASE, kv, ledger, pay: payConfig({}), site: SITE, openMemoMs: 0, waitUntil: () => {}, creditSweepMs: 0 };
let net = 0; const fresh = () => `198.51.100.${++net % 250 + 1}`;
const CHROME = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const nav = (extra = {}) => ({ accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8', 'user-agent': CHROME, 'sec-fetch-mode': 'navigate', 'sec-fetch-dest': 'document', 'sec-fetch-site': 'none', 'upgrade-insecure-requests': '1', ...extra });
const agent = (accept = 'application/json') => ({ accept, 'user-agent': 'buystep-proof-agent/1.0' });
const call = async (path, { headers = {}, method = 'GET', ip = fresh(), body } = {}) => {
  const res = await core.handle(new Request(BASE + path, { method, headers: { 'x-forwarded-for': ip, ...headers }, ...(body != null ? { body } : {}) }), db, cfg);
  const text = res.body ? Buffer.from(await res.arrayBuffer()).toString('utf8') : ''; let j = null; try { j = JSON.parse(text); } catch {}
  return { status: res.status, h: Object.fromEntries(res.headers), text, j };
};
await call('/stats', { ip: '127.0.0.1' });
immune.set({ mode: 'normal', rest: [], pace: { perMinute: 1_000_000, burst: 1_000_000 } });
const PAGE = '/buy/cast-iron-skillet', BETA = 'https://beta.buystep-proof.dev/products/cast-iron-skillet-classic';
const button = (html) => /<p class="buy-step"><a class="buy"([^>]*) href="([^"]*)" rel="([^"]*)" aria-label="([^"]*)">([^<]*)<\/a>/.exec(html);
const unesc = (s) => String(s).replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"');
const beaconHeaders = (extra = {}) => ({ 'user-agent': CHROME, 'content-type': 'text/plain;charset=UTF-8', 'sec-fetch-site': 'same-origin', 'sec-fetch-mode': 'no-cors', 'sec-fetch-dest': 'empty', origin: BASE, referer: `${BASE}${PAGE}`, ...extra });
const beacon = (o, { headers = {}, ip = fresh() } = {}) => call('/out', { method: 'POST', headers: beaconHeaders(headers), body: typeof o === 'string' ? o : JSON.stringify(o), ip });
const toStore = async () => (await call('/deal', { ip: '127.0.0.1', headers: agent() })).j?.today?.people?.to_store ?? null;

console.log('button');
let page = null;
await proof('the button opens the cheapest offer that names the item, in stock, in the currency most such offers have', async () => {
  page = await call(PAGE, { headers: nav() }); assert.equal(page.status, 200); assert.match(page.h['content-type'], /^text\/html/);
  const b = button(page.text); assert.ok(b, 'a button');
  assert.equal(unesc(b[2]), BETA, 'Beta Pans: the cheapest fitting offer in dollars (not the scraper, not the euro offer, not the one sold out)');
  assert.equal(b[3], 'nofollow noopener'); assert.equal(unesc(b[5]), 'Open at Beta Pans – $30');
  assert.equal(unesc(b[4]), 'Open at Beta Pans: 30 USD, the cheapest checked offer', 'the name of the price check page\'s button');
  assert.ok(b[1].includes('data-out="beta.buystep-proof.dev"') && b[1].includes('data-rank="5"') && b[1].includes('data-top="1"'), b[1]);
  assert.ok(!/\/cart\//.test(b[2]), 'never a checkout link');
});
await proof('the same offer the line below names; under the button its check to pass on and the words of the price check page', async () => {
  const line = /<p id="buy-check">([\s\S]*?)<\/p>/.exec(page.text)?.[1] || ''; assert.ok(line.includes('Cast Iron Skillet Classic at Beta Pans, 30 USD'), line);
  const step = /<p class="buy-step">([\s\S]*?)<\/p>/.exec(page.text)[1];
  assert.ok(unesc(step).includes(`Check this price first: <a href="${BASE}/deal?url=${encodeURIComponent(BETA)}&as=page" rel="nofollow">`), step);
  assert.ok(step.includes('nobody paid for this place') && step.includes('Shopping for someone?'), 'the words under the button');
});
await proof('at the module: a caution never, a checkout link never, Amazon never, no fitting offer no button', async () => {
  const row = (title, price, host, extra = {}) => ({ title, price, currency: 'USD', inStock: true, store: host, storeHost: host, url: `https://${host}/products/${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`, ...extra });
  const rows = [row('Cast Iron Skillet A', 10, 'a.buystep-proof.dev', { caution: 'far below the other stores' }), row('Cast Iron Skillet B', 25, 'b.buystep-proof.dev'), row('Cast Iron Skillet C', 30, 'c.buystep-proof.dev')];
  const s = buyStepOf('cast iron skillet', rows, BASE); assert.equal(s.store, 'b.buystep-proof.dev', 'past the caution'); assert.equal(s.rank, 2);
  assert.equal(buyStepOf('cast iron skillet', [{ ...rows[1], url: 'https://b.buystep-proof.dev/cart/c/1' }], BASE), null, 'a checkout link is no product page');
  assert.equal(buyStepOf('cast iron skillet', [{ ...rows[1], url: 'https://www.amazon.com/products/cast-iron-skillet' }], BASE), null, 'never Amazon');
  assert.equal(buyStepOf('cast iron skillet', [row('Pan Scraper', 5, 'p.buystep-proof.dev')], BASE), null, 'an item of another kind names no button');
  assert.equal(buyStepOf('cast iron skillet', [], BASE), null);
});

console.log('place');
await proof('the button stands right under the first sentence, which names its offer, before the checks and the list; the dive plan after the page', async () => {
  const t = page.text, line = t.indexOf('<p id="buy-check">'), at = t.indexOf('<p class="buy-step">'), list = t.indexOf('<ol class="offers">'), plan = t.indexOf('<div class="plan" id="plan"');
  const deal = t.indexOf('<p id="deal-first">'), top = /<h1>[^<]*<\/h1><p>([^<]*)<\/p>\n<p class="buy-step">/.exec(t);
  assert.ok(top, 'nothing between the sentence and the button'); assert.ok(unesc(top[1]).includes('Cast Iron Skillet Classic at Beta Pans'), top[1]);
  assert.ok(!top[1].includes('read live') && t.includes('read live from the stores. For people and their shopping agents."') && t.includes('Offers come live from the stores'), 'the long end stays in the description and at the foot');
  assert.ok(at > 0 && deal > at && line > deal && list > line, `button ${at}, deal check ${deal}, line ${line}, list ${list}`);
  assert.ok(!/>https?:/.test(/<p class="buy-step">([\s\S]*?)<\/p>/.exec(t)[1]), 'the check under the button reads as words, not as an address');
  assert.ok(plan < 0 || plan > t.indexOf('</main>'), 'the plan after the page');
});

console.log('marks');
await proof('every store and checkout link carries the store\'s host and its place; a checkout link says so; the page ends with the beacon', async () => {
  const items = /<ol class="offers">([\s\S]*?)<\/ol>/.exec(page.text)[1].split('</li>').filter((x) => x.includes('<li>'));
  assert.equal(items.length, SKILLET.length, 'every offer listed');
  items.forEach((li, i) => {
    const a = [...li.matchAll(/<a([^>]*) href="(https:\/\/[a-z]+\.buystep-proof\.dev\/[^"]*)"/g)]; assert.equal(a.length, 2, `offer ${i + 1}: the store page and the checkout`);
    for (const [, at, href] of a) { const host = new URL(unesc(href)).hostname; assert.ok(at.includes(`data-out="${host}"`) && at.includes(`data-rank="${i + 1}"`), `${i + 1}: ${at}`); assert.equal(at.includes('data-kind="checkout"'), /\/cart\//.test(href), `${i + 1}: ${at}`); }
  });
  assert.ok(/<\/main><script>[^<]*door:'buy'[^<]*kind:a\.dataset\.kind[^<]*<\/script>/.test(page.text) || /door:'buy'/.test(page.text.slice(page.text.indexOf('</main>'))), 'the beacon of the door buy after the page');
});
await proof('a link that pays is linked in the button as the same offer in the list, with its words', async () => {
  const products = SKILLET.map((o) => ({ title: o.title, price: o.variants[0].price.amount / 100, currency: o.variants[0].price.currency, inStock: o.variants[0].availability.available, store: o.variants[0].seller.name, storeHost: new URL(o.variants[0].seller.url).hostname, url: o.variants[0].url, checkout: o.variants[0].checkout_url }));
  const cm = (u) => (/beta\./.test(u) ? { href: `${BASE}/via/tok?m=ABCDEFGH`, note: 'We may earn a commission.' } : null);
  const h = buyPage({ need: 'cast iron skillet', slug: 'cast-iron-skillet', products, stores: [], country: '', base: BASE, at: 'now', step: buyStepOf('cast iron skillet', products, BASE), beacon: '<script>beacon</script>', cm, cmMark: '[commission]', cmRule: 'the rule' });
  const b = button(h); assert.ok(b); assert.equal(unesc(b[2]), `${BASE}/via/tok?m=ABCDEFGH`); assert.equal(b[3], 'sponsored nofollow noopener'); assert.ok(b[1].includes('data-out="beta.buystep-proof.dev"'), 'counted by the store, not the door of the sea');
  assert.ok(h.includes('</a> [commission] <small class="cm-note">We may earn a commission.</small><br><small>Check out'), 'the words of a link that pays beside the button');
  const plain = buyPage({ need: 'cast iron skillet', slug: 'cast-iron-skillet', products, stores: [], country: '', base: BASE, at: 'now' });
  assert.ok(!plain.includes('buy-step') && !plain.includes('<script>beacon'), 'without a step and a beacon the page has neither');
});

console.log('json');
await proof('the JSON of a buy page carries nothing of the page: no button, no marks, no beacon', async () => {
  const j = await call(`${PAGE}.json`, { headers: agent() }); assert.equal(j.status, 200); assert.match(j.h['content-type'], /^application\/json/);
  for (const w of ['data-out', 'buy-step', 'data-kind', "door:'buy'", 'Shopping for someone?']) assert.ok(!j.text.includes(w), w);
  assert.deepEqual(Object.keys(j.j).sort(), ['ask', 'at', 'checked_at', 'country', 'decision', 'for_your_person', 'need', 'next', 'notice', 'products', 'profile', 'stores'].filter((k) => k in j.j).sort());
  assert.ok(!('step' in j.j) && !('button' in j.j));
});

console.log('beacon');
await proof('a click from a buy page counts once per network, store and day, apart as from.buy and checkout, in GET /deal and /funnel.json', async () => {
  const t0 = await toStore(), ip = fresh();
  assert.equal((await beacon({ door: 'buy', host: 'beta.buystep-proof.dev', rank: 5, top: true, kind: 'product' }, { ip })).status, 204);
  await beacon({ door: 'buy', host: 'beta.buystep-proof.dev', rank: 5, top: true, kind: 'product' }, { ip });
  await beacon({ door: 'buy', host: 'alpha.buystep-proof.dev', rank: 4, top: false, kind: 'checkout' }, { ip });
  const t = await toStore(); assert.equal(t.clicks, (t0?.clicks || 0) + 2, JSON.stringify(t)); assert.equal(t.from.buy, (t0?.from?.buy || 0) + 2); assert.equal(t.from.deal, t0?.from?.deal || 0); assert.equal(t.checkout, (t0?.checkout || 0) + 1);
  assert.equal(t.first_offer, (t0?.first_offer || 0) + 1);
  const f = (await call('/funnel.json', { ip: '127.0.0.1', headers: agent() })).j; assert.ok(/from buy pages 2, checkout links 1/.test(f.to_store.line), f.to_store.line);
});
await proof('a door that is not the page it came from, another site, a driven browser or the index of the buy pages counts nowhere', async () => {
  const before = (await toStore()).clicks, ok = { door: 'buy', host: 'delta.buystep-proof.dev', rank: 6, top: false };
  for (const [what, r] of [
    ['the door buy from the price check page', await beacon(ok, { headers: { referer: `${BASE}/deal?url=x` } })],
    ['the door deal from a buy page', await beacon({ ...ok, door: 'deal' })],
    ['from the index of the buy pages', await beacon(ok, { headers: { referer: `${BASE}/buy` } })],
    ['from another site', await beacon(ok, { headers: { 'sec-fetch-site': 'cross-site', origin: 'https://evil.example', referer: `https://evil.example${PAGE}` } })],
    ['a driven browser', await beacon(ok, { headers: { 'user-agent': `${CHROME} HeadlessChrome/131` } })],
  ]) assert.equal(r.status, 204, what);
  assert.equal((await toStore()).clicks, before, 'nothing counted');
});
await proof('a day kept before 3.133 counts as clicks from the price check page; the day keeps counts and hosts only', async () => {
  const k2 = memoryKv(), c = createDealOut(k2, { now: () => '2026-12-03T12:00:00.000Z' });
  await k2.set('out:day:2026-12-03', { clicks: 3, top: 2, other: 1, hosts: { 'old.buystep-proof.dev': 3 } }, 3600);
  const s = await c.stats(); assert.deepEqual(s.today.from, { deal: 3, buy: 0 }); assert.equal(s.today.checkout, 0);
  const kept = JSON.stringify(await kv.get(`out:day:${new Date().toISOString().slice(0, 10)}`)); for (const w of ['198.51.100', 'Chrome', 'products/', 'mare.test']) assert.ok(!kept.includes(w), `${w} kept: ${kept}`);
});

// ------------------------------------------------------------------ negative controls: each rule broken in a copy, the proof must fail there
let caught = 0, missed = 0;
if (!process.argv.includes('--no-controls')) {
  console.log('\nnegative controls: each rule broken in a copy, the proof must fail there');
  const CONTROLS = [
    ['an offer under a caution in the button', 'node/buystep.mjs', '...(p.caution ? { caution: p.caution } : {}), ', ''],
    ['an item of another kind in the button', 'node/buystep.mjs', " && matchOf(need, p.title).strength === 'strong')", ')'],
    ['the button in any currency', 'node/buystep.mjs', ".filter(({ p }) => String(p.currency || '').toUpperCase() === cur)\n", ''],
    ['the dearest offer in the button', 'node/dealpage.mjs', 'return all.reduce((best, c) => (c.price < best.price ? c : best));', 'return all.reduce((best, c) => (c.price > best.price ? c : best));'],
    ['the button under the checks again', 'node/needs.mjs', "${button}${dealLine(base)}\n${n ? buyNextHtml(next, esc) : ''}", "${dealLine(base)}\n${n ? buyNextHtml(next, esc) : ''}${button}"],
    ['the long sentence over the button', 'node/needs.mjs', 'esc(button ? desc.replace(LIVE, \'\') : desc)', 'esc(desc)'],
    ['the bare address under the button', 'node/needs.mjs', 'the same item at other stores, as a page to pass on</a>', '${esc(step.check)}</a>'],
    ['the button left uncounted', 'node/needs.mjs', '<a class="buy"${outMark(step.p.url, step.rank, { top: true })} href=', '<a class="buy" href='],
    ['a checkout link counted as a store page', 'node/needs.mjs', 'outMark(p.checkout, i + 1, { checkout: true })', 'outMark(p.checkout, i + 1)'],
    ['the button not linked as the list links the offer', 'node/needs.mjs', 'const l = seen(go(step.p.url, step.p)); return `<p class="buy-step">', 'const l = { href: step.p.url, rel: \'nofollow noopener\', mark: \'\' }; return `<p class="buy-step">'],
    ['no beacon on the page', 'node/core.mjs', 'step, beacon: BUY_OUT_LINE, ', 'step, '],
    ['a buy beacon from any page', 'node/dealout.mjs', 'if (!ref || !DEAL_OUT.buyPage.test(ref.pathname)) return false;', 'if (!ref) return false;'],
    ['a door that is not its page', 'node/dealout.mjs', "const fromItsPage = (m, door) => (door === 'buy' ? outFromBuy(m) : outFromPage(m));", 'const fromItsPage = (m) => outFromPage(m) || outFromBuy(m);'],
    ['clicks from buy pages not apart', 'node/dealout.mjs', "if (o.door === 'buy') b.buy += 1; else b.deal += 1;", 'b.deal += 1;'],
    ['an old day lost', 'node/dealout.mjs', 'o.deal += src.deal == null && src.buy == null ? Number(src.clicks) || 0 : Number(src.deal) || 0;', 'o.deal += Number(src.deal) || 0;'],
  ];
  for (const [name, f, from, to] of CONTROLS) {
    const d2 = mkdtempSync(join(tmpdir(), 'mare-buystep-ctl-'));
    try {
      cpSync(ROOT, d2, { recursive: true, filter: (src) => !/[\\/](\.git|node_modules)([\\/]|$)/.test(src) });
      if (existsSync(join(ROOT, 'node_modules'))) symlinkSync(join(ROOT, 'node_modules'), join(d2, 'node_modules'), 'dir');
      const fp = join(d2, f), txt = readFileSync(fp, 'utf8');
      if (!txt.includes(from)) { missed++; console.log(`  FAIL control "${name}": the line to break is gone from ${f}; the control needs updating`); continue; }
      writeFileSync(fp, txt.replace(from, to));
      const r = spawnSync(process.execPath, [join(d2, 'tools/buystep-proof.mjs'), '--no-controls'], { encoding: 'utf8', timeout: 240_000 });
      const out = `${r.stdout}${r.stderr}`, broke = (out.match(/\n  FAIL /g) || []).length;
      if (r.status !== 0 && broke > 0) { caught++; console.log(`  ok   caught: ${name} (${broke} proof${broke === 1 ? '' : 's'} failed)`); }
      else { missed++; console.log(`  FAIL control "${name}" was not caught (exit ${r.status})`); }
    } finally { try { rmSync(d2, { recursive: true, force: true }); } catch {} }
  }
  console.log(`${caught} of ${CONTROLS.length} controls caught`);
}
console.log(`\n${passed} proofs held, ${failed} failed`);
process.exit(failed || missed ? 1 : 0);
