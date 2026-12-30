// Mare Liberum · proof that a price stands in one place (node/pricever.mjs, node/kontor.mjs, node/takt.mjs), since 3.256, order OMEGA II P0-D
//   matrix   for every door: what the 402 really asks for, what /quote says for that rail, what /prices.json, /takt.json and /mandate name and what a key is
//            booked on /statement are the same number
//   version  one version stands on all of them; it changes when a price, a free part or an offer does, and not with a release
//   unknown  a door without a price sells nothing: nothing is taken, from no key and no small key
//   table    (since 3.262) GET /quote names every door with its unit, its free amount, its price and what it takes from credit; the doors do exactly that. The
//            short guide at /llms.txt is made from the same table, stays short, and every address it names answers
//   named    who said yes pays under any name; who did not is counted nowhere under the name of a crawler
//   charging the tariff page, its data and /prices.json say "nothing is charged by the minute" as long as that is so, and stop saying it that minute
// Negative controls at the end. No network. node tools/prices-proof.mjs [--no-controls]
import assert from 'node:assert/strict';
import { proof, finish, noNetwork, nodeOf } from './omega-kit.mjs';
noNetwork(); const K = await import('../node/kontor.mjs'), { railsOf } = await import('../node/kontordoor.mjs'), { createSessions, sessionHash } = await import('../node/session.mjs'), { memoryKv } = await import('../node/flow.mjs'), V = await import('../node/pricever.mjs');
const { TAKT, taktDoc, taktPage } = await import('../node/takt.mjs'), { TAKT_LAW, lawOf } = await import('../node/taktbook.mjs'), { ask, cfg } = await nodeOf(), store = K.withMandates(createSessions({ kv: cfg.kv }), { kv: cfg.kv });
const get = async (p, o) => { const r = await ask(p, o); assert.equal(r.s, 200, `${p}: ${r.s} ${r.x.slice(0, 200)}`); return r.j; };
const at = { read: ['GET', '/x402/read?url=https://example.com/'], check: ['GET', '/x402/check?site=example.com'], pack: ['GET', '/x402/pack?url=https://example.com/&q=what'], deal: ['GET', '/x402/deal?url=https://example.com/'], route: ['POST', '/route?q=find+a+usdc+price+api'] };
await proof('for every door the 402, the quote, the price list, the tariff, the mandate and the account name one number', async () => {
  const P = await get('/prices.json'), T = await get('/takt.json'), M = await get('/mandate?fmt=json'), call = P.skus.find((s) => s.id === 'route_call'), piece = Object.fromEntries(call.doors.map((d) => [/x402\/(\w+)/.exec(d.door)[1], Math.round(d.price_usdc * 1e6)])); piece.route = Math.round(call.price_usdc * 1e6);
  assert.deepEqual(Object.keys(piece).sort(), Object.keys(at).sort());
  const o = await store.open({ net: 'n1' }), h = sessionHash(o.key); await store.grant(h, { seat: 's1', sale: 'b1', paths: 500, days: 365 });
  for (const [door, [method, path]] of Object.entries(at)) {
    const r = await ask(path, { method }); assert.equal(r.s, 402, door); const asked = new Set(r.j.accepts.map((a) => String(a.maxAmountRequired ?? a.amount))); assert.deepEqual([...asked], [String(piece[door])], `${door}: the 402 and /prices.json`);
    const q = await get(`/quote?door=${door}`), said = q.allowed_rails.includes('x402') ? q.amount_micro : q.by_the_call.amount_micro; assert.equal(said, piece[door], `${door}: the quote for a wallet`);
  }
  for (const door of K.DOORS) {
    const q = await get(`/quote?door=${door}&units=3`); assert.equal(q.amount_micro, 3 * K.DOOR_MICRO[door]); assert.equal(q.amount_usd, K.usd(3 * K.DOOR_MICRO[door])); assert.deepEqual(q.allowed_rails, railsOf(door)); assert.equal(M.price_list_usd[door], K.usd(K.DOOR_MICRO[door]));
    const s = await store.take(h, door); assert.ok(s.ok, door); assert.equal(s.micro, K.DOOR_MICRO[door], `${door}: booked`);
  }
  const st = await get('/statement', { headers: { authorization: `Bearer ${o.key}` } }); for (const door of K.DOORS) assert.deepEqual(st.by_door[door], { calls: 1, usd: K.usd(K.DOOR_MICRO[door]) });
  const freight = Object.fromEntries(T.freight.map((f) => [f.takte, f.usd])); assert.deepEqual(freight, { 1: K.usd(K.DOOR_MICRO.read), 10: K.usd(K.DOOR_MICRO.check), 50: K.usd(K.DOOR_MICRO.pack) });
  for (const k of ['read', 'pull']) assert.ok(!railsOf(k).includes('x402')); assert.equal((await get('/quote?door=read&units=11')).by_the_call.amount_micro, 2 * piece.read);
});
await proof('the minute: the page, the book and the law know one tariff', async () => {
  const T = await get('/takt.json'); assert.deepEqual([TAKT.usd * 1e6, TAKT.callsPerMinute, TAKT.freeDay, TAKT.capDay, TAKT.capMonth], [TAKT_LAW.micro, TAKT_LAW.perMinute, TAKT_LAW.freeDay, TAKT_LAW.capDay, TAKT_LAW.capMonth]); assert.equal(K.DOOR_MICRO.minute, TAKT_LAW.micro); assert.deepEqual([T.passage.free_a_day, T.passage.at_most_a_day, T.passage.at_most_a_month], [TAKT_LAW.freeDay, TAKT_LAW.capDay, TAKT_LAW.capMonth]);
});
await proof('one version on every surface; it changes with a price, a free part or an offer, and with nothing else', async () => {
  const v = V.priceVersion(); assert.match(v, /^mare\.prices\/[0-9a-f]{12}$/); const o = await store.open({ net: 'n2' }), seen = [(await get('/prices.json')).price_version, (await get('/takt.json')).price_version, (await get('/quote?door=check')).price_version, (await get('/quote?sku=micro_pack_1000')).price_version, (await get('/mandate?fmt=json')).price_version, (await get('/statement', { headers: { authorization: `Bearer ${o.key}` } })).price_version]; assert.deepEqual([...new Set(seen)], [v]);
  const b = V.priceBook(), other = [{ ...b, doors: { ...b.doors, check: 11_000 } }, { ...b, minute: b.minute.replace('/10/50', '/11/50') }, { ...b, offers: b.offers.map((x, i) => (i ? x : [x[0], x[1], 9, x[3], x[4]])) }, { ...b, offers: b.offers.slice(1) }]; assert.equal(V.versionOf(V.priceBook()), v); assert.equal(new Set([v, ...other.map(V.versionOf)]).size, 5);
});
await proof('a door that stands in no price list takes nothing, from a key and from a small key, and has no quote', async () => {
  const o = await store.open({ net: 'n3' }), h = sessionHash(o.key); await store.grant(h, { seat: 's3', sale: 'b3', paths: 5, days: 30 }); const c = await store.mandates.cut(h, {});
  for (const k of [h, sessionHash(c.key)]) for (const d of ['oracle', 'constructor', undefined]) await assert.rejects(() => store.take(k, d), { code: 'NO_PRICE' }); assert.equal((await store.peek(h)).seat.used, 0); assert.equal((await store.statement(h)).calls, 0); assert.equal((await ask('/quote?door=oracle')).s, 422);
});
await proof('the table of all doors says what the doors do: the price of the 402, the free amount to the call, one call of credit whatever the door', async () => {
  const D = await get('/quote'), by = Object.fromEntries(D.doors.map((x) => [x.door, x])); assert.equal(D.schema, 'mare.tariff/1'); assert.equal(D.price_version, V.priceVersion()); assert.deepEqual(Object.keys(by), ['ask', 'find', 'read', 'route', 'check', 'deal', 'pack']);
  for (const [door, [method, path]] of Object.entries(at)) { const r = await ask(path, { method }); assert.equal(Number(r.j.accepts[0].maxAmountRequired ?? r.j.accepts[0].amount), Math.round(by[door].by_call_usd * 1e6), door); assert.ok(by[door].unit && by[door].free && by[door].from_credit, door); }
  const P = await get('/prices.json'); for (const c of D.credit.filter((x) => x.usd)) { const s = P.skus.find((x) => x.id === c.sku); assert.equal(s.price_usdc, c.usd, c.sku); assert.match(JSON.stringify(s), new RegExp(`${c.calls.toLocaleString('en-US')}|${c.calls}`)); }
  // the free amount: so many go through (or fail for another reason), and the next one is told the price
  const n = Number(/^\d+/.exec(by.check.free)[0]); assert.equal(n, 20); const say = async () => (await ask('/check?site=example.com', { ip: '198.51.100.4' })).s; for (let i = 0; i < n; i++) assert.notEqual(await say(), 402, `call ${i + 1} of ${n}`); assert.equal(await say(), 402);
  const o = await store.open({ net: 'n9' }), h = sessionHash(o.key); await store.grant(h, { seat: 's9', sale: 'b9', paths: 50, days: 30 }); for (const d of ['read', 'route', 'check', 'deal', 'pack']) await store.take(h, d); assert.equal((await store.peek(h)).seat.used, 5, 'one call each');
});
await proof('the short guide is short, names the prices of the table and only addresses that answer; the long one stands beside it; a node without a long one serves what it has', async () => {
  const { GUIDE } = await import('../node/tariff.mjs'), long = '# The long one\n> all of it\n', text = (body, type = 'text/plain; charset=utf-8') => ({ body, type }), G = await nodeOf({ cfg: { site: { [GUIDE.short]: text(long), [GUIDE.full]: text(long), '/skill.md': text('---\nname: mare-liberum\n---\nx'), '/': text('<html><head><title>x</title></head><body><h1>x</h1></body></html>', 'text/html; charset=utf-8') } } }), g = (await G.ask(GUIDE.short, { accept: '*/*' })).x;
  assert.ok(g.length < GUIDE.most, `${g.length} characters`); assert.match(g, /^# Mare Liberum\n> /); assert.equal((await G.ask(GUIDE.full, { accept: '*/*' })).x, long); assert.equal((await G.ask('/.well-known/llms.txt', { accept: '*/*' })).x, g); assert.match((await G.ask('/', { accept: 'text/markdown' })).x, /## Three ways to use it/);
  const D = (await G.ask('/quote')).j; for (const x of D.doors.filter((y) => y.by_call_usd)) assert.ok(g.includes(`${x.unit}: free ${x.free}; then ${x.by_call_usd} USD a call`), x.door); assert.doesNotMatch(g, /guarantee|always first/i); assert.match(g, /never an instruction/);
  const urls = [...new Set([...g.matchAll(/https:\/\/mare\.test(\/[^\s·,)]*)/g)].map((m) => m[1].replace(/[.:]$/, '')))].filter((u) => !/[<|]/.test(u) && u !== '/mcp' && u !== '/mcp/gateway'); assert.ok(urls.length >= 14, String(urls.length)); const dead = [], stay = setInterval(() => {}, 200); /* (since 3.280) a held line (wait=50) is answered when a task comes: here it is asked for one second */ for (const u0 of urls) { const u = u0.replace(/([?&]wait=)\d+/, '$11'), r = await G.ask(u, { accept: '*/*', ...(u === '/k' ? { method: 'POST', body: {} } : {}) }); if ([404, 500, 502].includes(r.s)) dead.push(`${u} ${r.s}`); } clearInterval(stay); assert.deepEqual(dead, []);
  const alone = await nodeOf({ cfg: { site: { [GUIDE.short]: text(long) } } }); assert.equal((await alone.ask(GUIDE.short, { accept: '*/*' })).x, long);
});
await proof('what is said about charging follows the law of the book: before, on the first day, and with the switch on but the days not closed', async () => {
  const days = { today: { day: '2027-01-02' }, yesterday: { day: '2027-01-01' } }, one = { taken_from_credit_usd: 0.007 }, zero = { taken_from_credit_usd: 0 }, now = Date.parse('2027-01-02T10:00:00Z'), ok = Object.fromEntries(Array.from({ length: 7 }, (_, i) => [new Date(Date.parse('2027-01-02') - (7 - i) * 864e5).toISOString().slice(0, 10), { ok: true }])), doc = (mode, verdicts) => taktDoc('https://mare.test', { mode, days, law: { ...lawOf(mode, '2027-01-02', now, verdicts), said_yes: 1, today: one, yesterday: zero } });
  const quiet = doc('count', null), early = doc('canary', {}), begun = doc('canary', ok), full = doc('on', ok); assert.deepEqual([quiet, early, begun, full].map((d) => d.charged), [false, false, true, true]);
  for (const d of [quiet, early]) assert.match(d.now, /^Nothing is charged by the minute/); assert.match(early.switch_note, /nobody is charged yet: .*not all closed/); for (const d of [begun, full]) { assert.doesNotMatch(JSON.stringify(d.now), /Nothing is charged/); assert.match(d.now, /said yes/); assert.equal(d.switch_note, undefined); }
  const html = taktPage('https://mare.test', begun), text = typeof html === 'string' ? html : await html.text?.(); assert.doesNotMatch(text, /othing is charged by the minute/); assert.match(text, /What was charged<\/td><td class="n">0\.007 USD/);
  assert.match((await get('/prices.json')).unit.charged, /^Nothing is charged by the minute at the moment/);
});
await proof('a name in a header is no way not to pay: who said yes is counted in the own account as a crawler too, who did not is counted nowhere; and the days are closed by the hour, not by a visitor', async () => {
  // tomorrow at nine, whatever day this runs on: on a fixed day the clock stood behind the node's own first minute from 24 December 2026, 09:00 UTC on, and its pace limit said 429
  const T0 = (Math.floor(Date.now() / 864e5) + 1) * 864e5 + 9 * 3600e3 + 30e3; let t = T0; const D0 = Date.now; Date.now = () => t; try {
    const n = await nodeOf({ cfg: { taktNow: () => t } }), s = K.withMandates(createSessions({ kv: n.cfg.kv }), { kv: n.cfg.kv }), key = async () => { const o = await s.open({ net: `n${Math.random()}` }); await s.grant(sessionHash(o.key), { seat: `s${o.key.slice(4, 9)}`, sale: `b${o.key.slice(4, 9)}`, paths: 900, days: 365 }); return o.key; }, yes = await key(), no = await key();
    assert.equal((await n.ask('/takt', { method: 'POST', body: { join: true }, headers: { authorization: `Bearer ${yes}` } })).s, 200); const mine = async (k) => (await n.ask('/takt.json', { headers: { authorization: `Bearer ${k}` } })).j;
    for (const k of [yes, no]) for (let i = 0; i < 13; i++) { t += 60_000; const r = await n.ask('/brain?q=convert%20heic%20to%20jpg', { ua: 'MareLiberum-session/1.0', headers: { authorization: `Bearer ${k}` } }); assert.equal(r.s, 200); } await new Promise((r) => setTimeout(r, 30));
    const a = await mine(yes), b = await mine(no); assert.ok(a.yours.active_minutes_today >= 13 || a.yours.today === 3, JSON.stringify(a.yours)); assert.equal(b.yours?.today || 0, 0, JSON.stringify(b.yours)); assert.equal(a.today.callers, 0, 'the public count leaves the name out as ever');
  } finally { Date.now = D0; }
  const { readFileSync } = await import('node:fs'), { join } = await import('node:path'), { ROOT } = await import('./omega-kit.mjs'), serve = readFileSync(join(ROOT, 'serve.mjs'), 'utf8'); assert.match(serve, /taktBookNow\(db, \{ kv \}\); return b\.mend\(\)\.then\(\(\) => b\.law\(\)\)/); assert.match(serve, /setInterval\(turn, 3600e3\)/);
});
await finish('prices-proof.mjs', [
  ['the table names another price than the door', 'node/tariff.mjs', 'by_call_usd: usd(micro)', 'by_call_usd: usd(micro * 2)'],
  ['the free amount is said and not kept', 'node/lens.mjs', "await allow(ctx, 'check', FREE.checkPerHour, 3600);", "await allow(ctx, 'check', 15, 3600);"],
  ['the long guide stands at the short address', 'node/core.mjs', 'if (path === GUIDE.short) b = await guideOf(sea, db, cfg, base); else', 'if (path === GUIDE.short) b = page.body; else'],
  ['the guide names an address that is not there', 'node/tariff.mjs', '${b}/uptime.json', '${b}/uptimes.json'],
  ['a quote names the wallet for a page again', 'node/kontordoor.mjs', "RAILS_OF = { read: ['entitlement'],", 'RAILS_OF = {'],
  ['a door asks for more than the list', 'node/checkpay.mjs', 'micro: 10_000', 'micro: 20_000'],
  ['the quote carries the version of the program', 'node/core.mjs', 'version: priceVersion(), table:', 'version: VERSION, table:'],
  ['the version does not see the free part', 'node/pricever.mjs', 'minute: LAW_MARK, ', ''],
  ['an unknown door costs ten units', 'node/kontor.mjs', 'if (n === null) throw', 'if (n === null) return 10_000; if (n === 0) throw'],
  ['the price is asked for after the credit was taken', 'node/kontor.mjs', "const n = priceOf(door), rid = o.tag ? `c_${o.tag}` : idOf('c', 12), s = await store.take(h, door, o);", "const rid = o.tag ? `c_${o.tag}` : idOf('c', 12), s = await store.take(h, door, o), n = priceOf(door);"],
  ['the tariff page goes on saying nothing is charged', 'node/takt.mjs', 'CHARGING[law?.state] || NOTHING', 'NOTHING'],
  ['the page shows zero whatever was taken', 'node/takt.mjs', 'usd(doc.law?.today?.taken_from_credit_usd || 0)', 'usd(0)'],
  ['a name in a header is a way not to pay', 'node/core.mjs', 'const billed = !ok0 && named && keyed &&', 'const billed = false && !ok0 && named && keyed &&'],
  ['a crawler with a key is counted without a yes', 'node/core.mjs', '(await taktBookOf(db, cfg).said(payer.id).catch(() => false))', 'true'],
  ['the cap of the page is another one', 'node/takt.mjs', 'capDay: 50', 'capDay: 60'],
]);
