// Mare Liberum · proof of what is paid by card and books itself (3.134; since 3.248 the fleets): the small credit, the three fleets of
// config/kasse.json and the packs of before. POST /api/buy {"sku","method":"card"} answers 202 with checkout_url (the order door /c/<cta>:
// a fleet asks for a business first; with a key, the link carries the signed reference naming it); /seat/confirm gives exactly what the
// paid link sells, pages and calls, on the key the link named or on a key made for the payment, once however often and however many times
// at once the session is opened; another amount or currency is refused (409); old payment links are redeemed as they were and no longer
// offered; the seat by card is unchanged. Runs: node tools/card-packs-proof.mjs
import assert from 'node:assert/strict';
import { handle } from '../node/core.mjs';
import { createMem } from '../node/mem.mjs';
import { memoryKv } from '../node/flow.mjs';
import { createLedger } from '../node/ledger.mjs';
import { payConfig } from '../node/pay.mjs';
import { setViaKey } from '../node/via.mjs';
import { CARD_PACKS, FLEET_PACKS, OLD_PACKS, skuThen } from '../node/shop.mjs';
import { KASSE_LINKS } from '../node/kasselinks.mjs';
import { OFFER } from '../node/seo.mjs';
import { SEAT } from '../node/pricing.mjs';
import { CREDITS } from '../node/nextcall.mjs';

let passed = 0, failed = 0;
const proof = async (name, fn) => { try { await fn(); passed++; console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 4).join('\n       ')}`); } };
setViaKey(Buffer.alloc(32, 9));
const BASE = 'https://mare.test';
const SESSIONS = new Map();
const tillFetch = async (_url, init) => { const { session } = JSON.parse(init.body); const s = SESSIONS.get(session); return s ? new Response(JSON.stringify({ ok: true, id: session, ...s }), { status: 200 }) : new Response(JSON.stringify({ ok: false, status: 404, message: `No such checkout.session: ${session}` }), { status: 404 }); };
const db = createMem({ file: 'data/none.tsv', base: BASE }), kv = memoryKv(), ledger = createLedger({});
const cfg = () => ({ base: BASE, kv, ledger, pay: payConfig({}), waitUntil: () => {}, creditSweepMs: 0, checkout: { secret: 'q'.repeat(48), url: 'https://db.test', anon: 'anon-test', fetch: tillFetch } });
const call = async (path, { method = 'GET', body, ip = '198.51.100.9', ua = 'Mozilla/5.0 (compatible; ChatGPT-User/1.0; +https://openai.com/bot)', key = null, accept = 'application/json' } = {}) => {
  const res = await handle(new Request(BASE + path, { method, redirect: 'manual', headers: { 'user-agent': ua, 'x-forwarded-for': ip, accept, ...(key ? { 'x-sea-session': key } : {}), ...(body ? { 'content-type': 'application/json' } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) }), db, cfg());
  const text = await res.text(); let j = null; try { j = JSON.parse(text); } catch {} return { status: res.status, j, h: Object.fromEntries(res.headers), text };
};
const paid = (link, cents, ref = null) => ({ payment_link: link, amount_total: cents, currency: 'usd', mode: 'payment', status: 'complete', payment_status: 'paid', payment_intent: `pi_${Math.random().toString(36).slice(2, 14)}`, client_reference_id: ref });
const newKey = async (ip) => { const r = await call('/session?as=key', { ip }); assert.equal(r.status, 200, r.text.slice(0, 200)); return r.j.key; };
const keyState = async (key) => (await call('/session', { key })).j;

console.log('the small credit, the fleets, the old packs');
await proof('the small credit by card: POST /api/buy method card answers 202 with checkout_url; its order door leads to its own Stripe link', async () => {
  assert.deepEqual(CARD_PACKS.map((p) => p.sku), ['micro_pack_1000', ...CREDITS.filter((x) => KASSE_LINKS[x.slot]).map((x) => x.sku)], 'the two larger ones as soon as their links stand in config/kasse.json');
  const p = CARD_PACKS[0], r = await call('/api/buy', { method: 'POST', body: { sku: p.sku, method: 'card' } }); assert.equal(r.status, 202, r.text.slice(0, 160));
  assert.equal(r.j.checkout_url, `${BASE}/c/${p.cta}?from=api`); assert.equal(r.j.status, 'awaiting_human');
  const d = await call(`/c/${p.cta}?from=api`, { accept: 'text/html' }); assert.equal(d.status, 302, p.cta); assert.equal(d.h.location, OFFER[p.cta]); assert.match(d.h.location, /^https:\/\/buy\.stripe\.com\//);
});
await proof('its x402 price stays 990000; the 402 says how else it is paid: the payment link first, then the card; the header without a wallet names the link', async () => {
  const r = await call('/api/buy', { method: 'POST', body: { sku: 'micro_pack_1000', method: 'x402' } }); assert.equal(r.status, 402); assert.equal(r.j.accepts[0].maxAmountRequired, '990000');
  assert.deepEqual(r.j.other_methods, ['link', 'card']); assert.match(r.h['x-sea-no-wallet'], /^no wallet: the same request with "method":"link"/);
  assert.equal(JSON.parse(Buffer.from(r.h['payment-required'], 'base64').toString('utf8')).accepts[0].amount, '990000');
});
let KEY = null, KID = null, REF = null;
await proof('with a key: checkout_url carries the signed reference; the order door hands it to Stripe as client_reference_id', async () => {
  KEY = await newKey('192.0.2.10'); KID = (await keyState(KEY)).id; assert.match(KID, /^[0-9a-f]{24}$/);
  const r = await call('/api/buy', { method: 'POST', body: { sku: 'micro_pack_1000', method: 'card' }, key: KEY }); assert.equal(r.status, 202);
  const m = /^https:\/\/mare\.test\/c\/micro\?from=api&ref=([A-Za-z0-9_-]{40,200})$/.exec(r.j.checkout_url); assert.ok(m, r.j.checkout_url); REF = m[1];
  assert.match(r.j.note, /on this key/);
  const d = await call(r.j.checkout_url.slice(BASE.length), { accept: 'text/html' }); assert.equal(d.status, 302); assert.equal(d.h.location, `${OFFER.micro}?client_reference_id=${REF}`);
});
await proof('paid by card with the reference: /seat/confirm puts exactly 1,000 calls for a year on that key, once', async () => {
  const id = 'cs_live_microKEYpaid0001'; SESSIONS.set(id, paid(CARD_PACKS[0].linkId, 99, REF));
  const r = await call(`/seat/confirm?session=${id}`); assert.equal(r.status, 200, r.text.slice(0, 200)); assert.equal(r.j.key_id, KID); assert.equal(r.j.paths_included, 1000); assert.equal(r.j.sku, 'micro_pack_1000'); assert.equal(r.j.key, 'the key your agent sent is active now', 'no key to copy: the agent\'s own key holds it');
  const st = await keyState(KEY); assert.equal(st.seat.paths, 1000); const days = (Date.parse(st.seat.until) - Date.now()) / 86_400_000; assert.ok(days > 364.9 && days <= 365, String(days));
  const again = await call(`/seat/confirm?session=${id}`); assert.equal(again.status, 200); assert.equal((await keyState(KEY)).seat.paths, 1000, 'a payment gives once');
});
// (since 3.248) the fleets: the links of config/kasse.json, in euro, behind the order page for businesses; pages and calls together
const FLEETS = [['meer_fleet_30', 'fleet', 'flotte_monat', 4900, 100_000, 10_000, 30], ['meer_fleet_365', 'fleetyear', 'flotte_jahr', 49_000, 1_200_000, 120_000, 365], ['meer_fleet_large_30', 'fleetlarge', 'flotte_gross', 29_900, 1_000_000, 50_000, 30]];
const eurPaid = (link, cents, ref = null) => ({ ...paid(link, cents, ref), currency: 'eur' });
const balanceOf = async (key) => (await call('/api/buy/orders', { key })).j.balance;
await proof('the fleets by card: 202 with the order page, which asks for a business first and then leads to the link of its slot with the reference', async () => {
  assert.deepEqual(FLEET_PACKS.map((p) => [p.sku, p.cta, p.slot]), FLEETS.map(([sku, cta, slot]) => [sku, cta, slot]));
  for (const [sku, cta, slot] of FLEETS) {
    const r = await call('/api/buy', { method: 'POST', body: { sku, method: 'card' }, key: KEY }); assert.equal(r.status, 202, `${sku}: ${r.text.slice(0, 160)}`);
    const m = new RegExp(`^https://mare\\.test/c/${cta}\\?from=api&ref=([A-Za-z0-9_-]{40,200})$`).exec(r.j.checkout_url); assert.ok(m, r.j.checkout_url); assert.match(r.j.note, /for a business/);
    const WEB = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36', gate = await call(r.j.checkout_url.slice(BASE.length), { accept: 'text/html', ua: WEB }); assert.equal(gate.status, 200, 'the order page first'); assert.match(gate.text, /name="?b2b"? value="?1"? required/, gate.text.slice(0, 300)); assert.doesNotMatch(gate.text, /buy\.stripe\.com/);
    const go = await call(`${r.j.checkout_url.slice(BASE.length)}&b2b=1`, { accept: 'text/html' }); assert.equal(go.status, 302); assert.equal(go.h.location, `${KASSE_LINKS[slot].url}?client_reference_id=${m[1]}`);
  }
});
await proof('a fleet paid without a key: one new key with the pages and the calls, and the same session again gives the same key and fills nothing up', async () => {
  for (const [sku, , slot, cents, pages, calls, days] of FLEETS) {
    const id = `cs_live_${slot.replace('_', '')}NEWkey01`; SESSIONS.set(id, eurPaid(KASSE_LINKS[slot].linkId, cents));
    const r = await call(`/seat/confirm?session=${id}`); assert.equal(r.status, 200, r.text.slice(0, 200)); assert.equal(r.j.sku, sku); assert.equal(r.j.pages_included, pages); assert.equal(r.j.paths_included, calls); assert.match(r.j.key, /^mls_/);
    const st = await keyState(r.j.key), b = await balanceOf(r.j.key); assert.equal(st.seat.paths, calls); assert.equal(b.pages_bought, pages); assert.equal(b.plan, `credit:${sku}`);
    const left = (Date.parse(st.seat.until) - Date.now()) / 86_400_000; assert.ok(left > days - 0.1 && left <= days, `${sku}: ${left} days`);
    // twice more, at once: the same key, the same goods
    const [x, y] = await Promise.all([call(`/seat/confirm?session=${id}`), call(`/seat/confirm?session=${id}`)]); assert.equal(x.j.key, r.j.key); assert.equal(y.j.key, r.j.key);
    assert.equal((await keyState(r.j.key)).seat.paths, calls, 'no second calls'); assert.equal((await balanceOf(r.j.key)).pages_bought, pages, 'no second pages');
    const t = await call(`/thanks?session=${id}`, { accept: 'text/html' }); assert.ok(t.text.includes(r.j.key) && t.text.includes(pages.toLocaleString('en-US')) && t.text.includes(calls.toLocaleString('en-US')), 'the page after paying names both'); assert.match(t.text, /nothing renews by itself/);
  }
});
await proof('two first visits of one session at the same moment give one key with the goods once; a session seen again after the node forgot its mark fills nothing up', async () => {
  const id = 'cs_live_flotteRACE000001'; SESSIONS.set(id, eurPaid(KASSE_LINKS.flotte_monat.linkId, 4900));
  const [x, y] = await Promise.all([call(`/seat/confirm?session=${id}`), call(`/seat/confirm?session=${id}`)]); assert.equal(x.status, 200); assert.equal(y.status, 200); assert.equal(x.j.key, y.j.key);
  assert.equal((await keyState(x.j.key)).seat.paths, 10_000); assert.equal((await balanceOf(x.j.key)).pages_bought, 100_000);
  for (const k of kv.keys('seat:done:')) await kv.set(k, null, 1);
  const z = await call(`/seat/confirm?session=${id}`); assert.equal(z.j.key, x.j.key); assert.equal((await keyState(x.j.key)).seat.paths, 10_000); assert.equal((await balanceOf(x.j.key)).pages_bought, 100_000);
});
await proof('a fleet paid with the reference lands on the key that asked; its pages are read and its calls used on that key', async () => {
  const k = await newKey('192.0.2.44'), c = await call('/api/buy', { method: 'POST', body: { sku: 'meer_fleet_30', method: 'card' }, key: k }), ref = /ref=([A-Za-z0-9_-]+)$/.exec(c.j.checkout_url)[1];
  const id = 'cs_live_flotteMINE000001'; SESSIONS.set(id, eurPaid(KASSE_LINKS.flotte_monat.linkId, 4900, ref));
  const r = await call(`/seat/confirm?session=${id}`); assert.equal(r.j.key_id, (await keyState(k)).id); assert.equal(r.j.key, 'the key your agent sent is active now'); const b = await balanceOf(k); assert.equal(b.pages_bought, 100_000); assert.equal(b.seat_paths_left, 10_000);
});
await proof('another amount, another currency, or a link nobody knows gives nothing (409)', async () => {
  SESSIONS.set('cs_live_flotteAMOUNT0001', eurPaid(KASSE_LINKS.flotte_monat.linkId, 4800)); SESSIONS.set('cs_live_flotteDOLLAR0001', paid(KASSE_LINKS.flotte_monat.linkId, 4900)); SESSIONS.set('cs_live_flotteFREMD00001', eurPaid('plink_1nobodyKnowsThisLink00', 4900));
  SESSIONS.set('cs_live_flotteCROSS00001', eurPaid(KASSE_LINKS.flotte_gross.linkId, 4900));
  for (const id of ['cs_live_flotteAMOUNT0001', 'cs_live_flotteDOLLAR0001', 'cs_live_flotteFREMD00001', 'cs_live_flotteCROSS00001']) { const r = await call(`/seat/confirm?session=${id}`); assert.equal(r.status, 409, `${id}: ${r.text.slice(0, 160)}`); }
});
await proof('the packs of before are not offered and still redeemed: every old payment link gives exactly what it sold; its order door leads to the offer of today', async () => {
  for (const [sku, cta, paths, cents, days] of [['paths_500', 'paths500', 500, 300, 30], ['paths_2000', 'paths2000', 2_000, 900, 30], ['paths_50000', 'paths50k', 50_000, 19_900, 90], ['paths_500000', 'paths500k', 500_000, 149_900, 365]]) {
    const p = OLD_PACKS.find((x) => x.sku === sku), id = `cs_live_old${cta}0000000001`; SESSIONS.set(id, paid(p.linkId, cents));
    const r = await call(`/seat/confirm?session=${id}`); assert.equal(r.status, 200, r.text.slice(0, 200)); assert.equal(r.j.paths_included, paths); assert.equal(r.j.sku, sku); const st = await keyState(r.j.key); assert.equal(st.seat.paths, paths);
    const left = (Date.parse(st.seat.until) - Date.now()) / 86_400_000; assert.ok(left > days - 0.1 && left <= days); assert.equal((await balanceOf(r.j.key)).pages_bought, 0);
    const d = await call(`/c/${cta}`, { accept: 'text/html' }); assert.equal(d.status, 302); assert.match(d.h.location, /^https:\/\/mare\.test\/(?:c\/(?:micro|fleetlarge)|pricing#fleet)$/, d.h.location);
  }
  const t = await call('/thanks?session=cs_live_oldpaths20000000000001', { accept: 'text/html' }); assert.equal(t.status, 200); assert.match(t.text, /2,000 agent calls/);
});
await proof('a session for another amount, or not paid, gives nothing (409)', async () => {
  SESSIONS.set('cs_live_microWRONGamt01', paid(CARD_PACKS[0].linkId, 98, REF)); SESSIONS.set('cs_live_microOPENxxxx01', { ...paid(CARD_PACKS[0].linkId, 99, REF), status: 'open', payment_status: 'unpaid' });
  for (const id of ['cs_live_microWRONGamt01', 'cs_live_microOPENxxxx01']) { const r = await call(`/seat/confirm?session=${id}`); assert.equal(r.status, 409, `${id}: ${r.text.slice(0, 160)}`); }
  assert.equal((await keyState(KEY)).seat.paths, 1000);
});
await proof('the seat by card is unchanged: its own link, 24 USD, 5,000 paths', async () => {
  const id = 'cs_live_seatCARDpaid0001'; SESSIONS.set(id, paid(SEAT.linkId, SEAT.cents, null));
  const r = await call(`/seat/confirm?session=${id}`); assert.equal(r.status, 200, r.text.slice(0, 200)); assert.equal(r.j.paths_included, SEAT.paths); assert.equal(r.j.sku, undefined);
});
// 0.99 + 3 fleets (49 + 490 + 299) + 2 more fleets (49 each) + 4 old packs (3 + 9 + 199 + 1,499) + the seat (24) = 2,670.99
await proof('(3.135) the six lines count the card sales as money: eleven paid, one key with the micro pack', async () => {
  const t = (await call('/api/today')).j.six; assert.equal(t.paid_count, 11, t.lines.join(' | ')); assert.equal(t.paid_usd, 2670.99, t.lines.join(' | ')); assert.equal(t.keys_with_micro_pack, 1);
});
let LINK = null;
await proof('(3.135) "method":"link": one call, 201 with the order (awaiting_payment) and the Stripe payment link itself; with a key the link names it', async () => {
  const a = await call('/api/buy', { method: 'POST', body: { sku: 'micro_pack_1000', method: 'link' } }); assert.equal(a.status, 201, a.text.slice(0, 200));
  assert.match(a.j.order_id, /^ord_/); assert.equal(a.j.status, 'awaiting_payment'); assert.ok(a.j.url.startsWith(`${OFFER.micro}?client_reference_id=`), a.j.url); assert.equal(a.j.price.usd, 0.99); assert.match(a.j.booked, /this key/); assert.match(a.j.key, /^mls_/, '(3.153) a key in the same answer');
  // (since 3.248) an old name buys the offer of today and says so
  const k = await newKey('192.0.2.77'); const b = await call('/api/buy', { method: 'POST', body: { sku: 'paths_500', method: 'link' }, key: k }); assert.equal(b.status, 201, b.text.slice(0, 200));
  assert.equal(b.j.sku, 'micro_pack_1000'); assert.match(b.j.renamed, /^paths_500 is no longer sold .* It is now micro_pack_1000/); assert.ok(b.j.url.startsWith(`${OFFER.micro}?client_reference_id=`)); assert.match(b.j.booked, /this key/);
  LINK = { key: k, kid: (await keyState(k)).id, order: b.j.order_id, ref: b.j.url.split('client_reference_id=')[1] };
  const s = await call('/api/buy', { method: 'POST', body: { sku: 'seat_30d', method: 'link' } }); assert.equal(s.status, 201); assert.ok(s.j.url.startsWith(`${OFFER.seat}?client_reference_id=`));
});
await proof('(3.135) paid through the link: the order is booked by itself (status booked, the sale and the key on it), the paths on the key', async () => {
  const id = 'cs_live_linkMICRO000x01'; SESSIONS.set(id, paid(CARD_PACKS[0].linkId, 99, LINK.ref));
  const r = await call(`/seat/confirm?session=${id}`); assert.equal(r.status, 200, r.text.slice(0, 200)); assert.equal(r.j.order_id, LINK.order); assert.equal(r.j.key_id, LINK.kid);
  assert.equal((await keyState(LINK.key)).seat.paths, 1000);
  const mine = await call('/api/buy/orders', { key: LINK.key }); const o = (mine.j.orders || []).find((x) => x.order_id === LINK.order); assert.ok(o, mine.text.slice(0, 200)); assert.equal(o.status, 'booked');
});
await proof('"method":"link" of an offer in euro leads to its order page (202), never past it; one sold over x402 only is refused (400 link_not_here)', async () => {
  const r = await call('/api/buy', { method: 'POST', body: { sku: 'meer_fleet_30', method: 'link' } }); assert.equal(r.status, 202); assert.equal(r.j.checkout_url, `${BASE}/c/fleet?from=api`); assert.doesNotMatch(r.text, /buy\.stripe\.com/);
  const w = await call('/api/buy', { method: 'POST', body: { sku: 'calls_50', method: 'link' } }); assert.equal(w.status, 400); assert.equal(w.j.code, 'link_not_here');
});
await proof('(3.135) the five numbers of the evening in /api/today: keys, keys with a payment, paid pieces, paid_usd, the biggest single order', async () => {
  const f = (await call('/api/today')).j.five; assert.ok(f.keys >= 3, JSON.stringify(f)); assert.equal(f.keys_with_payment, 12, JSON.stringify(f)); assert.equal(f.paid_count, 12); assert.equal(f.paid_usd, 2671.98); assert.equal(f.biggest_order_usd, 1499); assert.equal(f.lines.length, 5);
});
await proof('negative control: a pack paid through the link of another pack does not count as this one', async () => {
  SESSIONS.set('cs_live_crossLINKxxxx01', paid(OLD_PACKS[0].linkId, Math.round(skuThen('paths_2000').price_usdc * 100), null));
  const r = await call('/seat/confirm?session=cs_live_crossLINKxxxx01'); assert.equal(r.status, 409); assert.equal(skuThen('paths_500').price_usdc, 3);
});
console.log(`\n${passed} held, ${failed} failed`); process.exit(failed ? 1 : 0);
