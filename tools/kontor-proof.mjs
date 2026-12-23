// Mare Liberum · proof of the counting-house (node/kontor.mjs, node/kontordoor.mjs), since 3.250
//   cut      only a key that holds bought credit cuts a smaller one; a small key cuts none, buys nothing and is never told whose credit it spends
//   caps     call, day, month and total hold, also with 400 calls at once and with fifty small keys on one credit; a new day and a new month begin anew
//   back     an answer that brought nothing comes back to the credit, to the limit and to the account
//   once     the same Idempotency-Key is answered again and taken once, also at the same moment and after a restart; another request with it is refused
//   end      an ended key and one that ran out open nothing; the credit behind it stays
//   account  the statement agrees with the limits; the quote is a sound mare.quote/1; a payment nobody could check is a gift with a size
//   doors    the same over HTTP: /mandate, /statement, /quote, the page in both languages, a paid door with a small key
// Negative controls at the end. No network. node tools/kontor-proof.mjs [--no-controls]
import assert from 'node:assert/strict';
import { proof, say, finish, noNetwork, clock, nodeOf, BASE } from './omega-kit.mjs';
noNetwork(); const time = clock(); time.set('2026-12-22T10:00:00Z');
const K = await import('../node/kontor.mjs'), { createSessions, sessionHash } = await import('../node/session.mjs'), { memoryKv } = await import('../node/flow.mjs'), { problems } = await import('../node/omega.mjs');
const DAY = 86_400_000, U = 1_000_000;
const house = async ({ paths = 10_000, kv = memoryKv() } = {}) => { const base = createSessions({ kv }), s = K.withMandates(base, { kv }), o = await s.open({ net: 'n1' }), h = sessionHash(o.key); if (paths) await s.grant(h, { seat: 'seat1', sale: 's1', paths, days: 365 }); return { kv, base, s, h, key: o.key }; };
const cut = async (x, a) => { const r = await x.s.mandates.cut(x.h, a); assert.ok(r.key, JSON.stringify(r)); return { ...r, h: sessionHash(r.key) }; };

say('cutting a key');
await proof('only bought credit can be cut; a small key cuts none, and nothing in its answers names the holder', async () => {
  const poor = await house({ paths: 0 }); assert.equal((await poor.s.mandates.cut(poor.h, {})).refuse.status, 402); assert.equal((await poor.s.mandates.cut(sessionHash('x'), {})).refuse.status, 401);
  const x = await house(), c = await cut(x, { label: 'a <b>bot</b>', cap_day_usd: '0.50' }); assert.match(c.key, /^mls_[A-Za-z0-9_-]{32}$/); assert.equal(c.mandate.label, 'a bbot/b'); assert.equal(c.mandate.cap_day, 500_000); assert.deepEqual(problems('mandate', c.mandate), []);
  assert.equal((await x.s.mandates.cut(c.h, {})).refuse.code, 'A_SMALL_KEY_CUTS_NONE'); const seen = JSON.stringify([await x.s.peek(c.h), await x.s.mandates.own(c.h)]); assert.ok(!seen.includes(x.h) && !seen.includes(x.h.slice(0, 24)) && !seen.includes(x.key), 'the holder is named');
  assert.equal((await cut(x, {})).mandate.cap_day, U, 'no limit named: a dollar a day'); for (const bad of [{ cap_day_usd: '1,5' }, { cap_day_usd: -1 }, { cap_day_usd: 1e-9 }, { doors: ['till'] }, { doors: [] }, { days: 0 }, { days: 1.5 }]) assert.equal((await x.s.mandates.cut(x.h, bad)).refuse.status, 422, JSON.stringify(bad));
  assert.deepEqual([K.micro('0.000001'), K.micro('12.5'), K.micro(''), K.micro('abc'), K.micro('1.0000001')], [1, 12_500_000, null, undefined, undefined]);
});

await proof('credit that is bought with a small key arrives at the credit it lives on', async () => { const x = await house({ paths: 100 }), c = await cut(x, {}); const had = (await x.s.peek(x.h)).seat.left; const g = await x.s.grant(c.h, { seat: 'seat2', sale: 's2', paths: 500, days: 90 }); assert.ok(g?.ok, JSON.stringify(g)); assert.equal(await x.base.peek(c.h), null, 'the small key holds nothing of its own'); assert.ok((await x.s.peek(x.h)).seat.left > had, `${had} before`); assert.equal((await x.s.take(c.h, 'read')).ok, true); });

say('the limits');
await proof('call, day, month and total hold; a new day and a new month begin anew', async () => {
  const x = await house(), c = await cut(x, { cap_day_usd: 0.03, cap_month_usd: 0.05, cap_total_usd: 0.07, days: 90, cap_call_usd: 0.02 }); const t = (d) => x.s.take(c.h, d);
  assert.equal((await t('pack')).reason, 'call'); for (let i = 0; i < 3; i++) assert.ok((await t('check')).ok); assert.equal((await t('check')).reason, 'day'); time.tick(DAY); for (let i = 0; i < 2; i++) assert.ok((await t('check')).ok); const m = await t('check'); assert.equal(m.reason, 'month'); assert.equal(m.cap, 50_000); assert.equal(m.used, 50_000);
  time.set('2027-01-02T10:00:00Z'); for (let i = 0; i < 2; i++) assert.ok((await t('check')).ok); assert.equal((await t('check')).reason, 'total'); assert.equal((await t('read')).reason, 'total'); time.set('2026-12-22T10:00:00Z');
});
await proof('four hundred calls at once pass no limit, fifty small keys together pass no credit, and nothing is lost', async () => {
  // a store that takes its time: what is read may be old when it is written, unless the calls stand in a row
  const slow = () => { const m = memoryKv(), wait = () => new Promise((r) => setImmediate(r)); return { get: async (k) => { const v = await m.get(k); await wait(); return v; }, set: async (k, v, t) => { await wait(); return m.set(k, v, t); } }; };
  const x = await house({ kv: slow() }), c = await cut(x, { cap_day_usd: 0.1 }); const r = await Promise.all(Array.from({ length: 400 }, () => x.s.take(c.h, 'check'))); assert.equal(r.filter((s) => s.ok).length, 10); assert.ok(r.filter((s) => !s.ok).every((s) => s.reason === 'day' || s.why === 'slow')); assert.equal((await x.s.peek(x.h)).seat.used, 10);
  const y = await house({ paths: 25 }), many = []; for (let i = 0; i < 50; i++) many.push(await cut(y, { cap_day_usd: 1 })); const q = await Promise.all(many.map((m) => y.s.take(m.h, 'read'))); assert.equal(q.filter((s) => s.ok).length, 25); assert.equal((await y.s.peek(y.h)).seat.used, 25, 'the last one is given back'); assert.equal((await y.s.agrees(y.h)).ok, true);
});
await proof('an answer that brought nothing comes back everywhere, and only once', async () => {
  const x = await house(), c = await cut(x, { cap_day_usd: 0.02 }), a = await x.s.take(c.h, 'check'), b = await x.s.take(c.h, 'check'); assert.equal((await x.s.take(c.h, 'check')).reason, 'day'); assert.ok((await x.s.back(c.h, a)).ok); assert.equal((await x.s.back(c.h, a)).ok, false, 'twice'); assert.ok((await x.s.take(c.h, 'check')).ok); assert.equal((await x.s.take(c.h, 'check')).ok, false);
  const st = await x.s.statement(x.h); assert.equal(st.calls, 2); assert.equal(st.micro, 20_000); assert.equal(st.back, 1); assert.equal((await x.s.agrees(x.h)).ok, true); assert.equal((await x.s.peek(x.h)).seat.used, 2); assert.ok(b.receipt);
  // the key itself: its account too
  const d = await x.s.take(x.h, 'pack'); assert.equal(d.micro, 50_000); assert.equal((await x.s.statement(x.h)).doors.pack.micro, 50_000); await x.s.back(x.h, d); assert.equal((await x.s.statement(x.h)).doors.pack.micro, 0);
});
await proof('ended, run out, the wrong door, no credit left: nothing opens and nothing is taken', async () => {
  const x = await house({ paths: 2 }), c = await cut(x, { doors: ['read'], days: 2 }), e = await cut(x, {}); assert.equal((await x.s.take(c.h, 'check')).reason, 'door'); assert.ok((await x.s.mandates.end(x.h, e.mandate.mandate_id)).ok); assert.equal((await x.s.take(e.h, 'read')).reason, 'revoked'); assert.equal((await x.s.mandates.end(sessionHash('y'), c.mandate.mandate_id)).ok, false, 'a stranger ends it');
  assert.ok((await x.s.take(c.h, 'read')).ok); assert.ok((await x.s.take(c.h, 'read')).ok); assert.equal((await x.s.take(c.h, 'read')).reason, 'credit'); assert.equal((await x.s.peek(x.h)).seat.used, 2); time.tick(3 * DAY); assert.equal((await x.s.take(c.h, 'read')).reason, 'expired'); time.tick(-3 * DAY);
  const free = await house({ paths: 0 }); assert.equal((await free.s.take(free.h, 'read')).ok, true, 'a key without credit is as before'); assert.equal((await free.s.statement(free.h)).calls, 0);
});
await proof('a restart forgets nothing: limits, spent sums and mandates are read again from the disk', async () => {
  const { journalKv } = await import('../node/journal.mjs'), { mkdtempSync, rmSync } = await import('node:fs'), { join } = await import('node:path'), { tmpdir } = await import('node:os'), dir = mkdtempSync(join(tmpdir(), 'mare-kontor-'));
  try { let kv = journalKv(join(dir, 's.ndjson')); await kv.ready; const x = await house({ kv }), c = await cut(x, { cap_total_usd: 0.03 }); for (let i = 0; i < 2; i++) assert.ok((await x.s.take(c.h, 'check')).ok); await (kv.stop?.() ?? kv.close?.() ?? kv.save?.());
    const kv2 = journalKv(join(dir, 's.ndjson')); await kv2.ready; const s2 = K.withMandates(createSessions({ kv: kv2 }), { kv: kv2 }); assert.ok((await s2.take(c.h, 'check')).ok); assert.equal((await s2.take(c.h, 'check')).reason, 'total'); await (kv2.stop?.() ?? kv2.close?.()); } finally { rmSync(dir, { recursive: true, force: true }); }
});

say('once');
await proof('(since 3.256) a mark never becomes a second purchase: killed after the payment, past its day, answered often enough, with an answer too large to keep, with the same mark from somebody else', async () => {
  let at = Date.parse('2026-12-24T10:00:00Z'); const kv = memoryKv(), mk = () => K.createOnceBook({ kv, now: () => at }), q = { who: 'h', door: 'check', mark: 'm', what: 'a' }; let paid = 0, free = 0; const run = async (f) => { f ? free++ : paid++; return { status: 200, headers: [], body: 'x', paid: true }; };
  // killed between the payment and its note: the run never comes back
  let there; const reached = new Promise((r) => { there = r; }); void mk()(q, async () => { paid++; there(); return new Promise(() => {}); }); await reached; const r = await mk()(q, run); assert.deepEqual([paid, free, r.status], [1, 1, 200], 'done again, unpaid');
  await mk()(q, run); await mk()(q, run); const s = await mk()(q, run); assert.match(s.spent, /begun|answered/); assert.deepEqual([paid, free], [1, 3], 'three times more, then no more, and never paid');
  const w = { ...q, mark: 'late' }; await mk()(w, run); at += 25 * 3600e3; assert.match((await mk()(w, run)).spent, /2026-12-24T10:00:00/); at += 300 * 86_400e3; assert.ok((await mk()(w, run)).spent); assert.equal(paid, 2); assert.match((await mk()({ ...w, what: 'b' }, run)).conflict, /another request/);
  const big = async (f) => { f ? free++ : paid++; await new Promise((x) => setTimeout(x, 10)); return { status: 200, headers: [], body: 'x'.repeat(K.KONTOR.idemBytes + 1), paid: true }; }, once = mk(), before = free, l = await Promise.all(Array.from({ length: 20 }, () => once({ ...q, mark: 'big' }, big))); assert.equal(paid, 3); assert.equal(free, before); assert.ok(l.every((x) => x.status === 200), 'all twenty have the answer'); assert.equal(l.filter((x) => x.replay).length, 19);
  await mk()({ ...q, who: 'other' }, run); await mk()({ ...q, door: 'route' }, run); assert.equal(paid, 5, 'another holder and another door are another call');
  let n = 0; await assert.rejects(mk()({ ...q, mark: 'boom' }, async () => { n++; throw new Error('gone'); })); await mk()({ ...q, mark: 'boom' }, async (f) => { assert.equal(f, true, 'nobody knows whether it was taken: so it is not taken again'); return { status: 200, headers: [], body: '', paid: true }; }); assert.equal(n, 1);
});
await proof('the same mark is answered again and taken once, at the same moment, later and after a restart; another request with it is refused', async () => {
  const kv = memoryKv(); let paid = 0, free = 0; const run = async (f) => { f ? free++ : paid++; await new Promise((r) => setTimeout(r, 20)); return { status: 200, headers: [], body: 'x', paid: true }; }, once = K.createOnceBook({ kv }), q = { who: 'h', door: 'check', mark: 'k1', what: 'a' };
  const r = await Promise.all(Array.from({ length: 20 }, () => once(q, run))); assert.equal(paid, 1); assert.equal(r.filter((x) => x.replay).length, 19); assert.match((await once({ ...q, what: 'b' }, run)).conflict, /another request/); assert.equal((await once({ ...q, who: 'other' }, run)).replay, undefined); assert.equal(paid, 2);
  const again = K.createOnceBook({ kv }); assert.equal((await again(q, run)).replay, true); assert.deepEqual([paid, free], [2, 1]); assert.match((await again({ ...q, what: 'b' }, run)).conflict, /another/); await once({ ...q, mark: null }, run); assert.equal(paid, 3); assert.doesNotMatch(JSON.stringify([...(kv.m?.entries?.() || [])]), /"body"/);
  let n = 0; const bad = async () => { n++; return { status: 422, headers: [], body: '', paid: false }; }; await once({ ...q, mark: 'k2' }, bad); await once({ ...q, mark: 'k2' }, bad); assert.equal(n, 2, 'what brought nothing may be tried again');
});
await proof('a payment nobody could check is a gift with a size, for the day and for one caller', () => {
  const g = K.createGrace({ size: { day: 3, caller: 2 } }); assert.deepEqual([g.may('a'), g.may('a'), g.may('a'), g.may('b'), g.may('c')], [true, true, false, true, false]); assert.equal(g.today(), 3); time.tick(DAY); assert.equal(g.may('a'), true); time.tick(-DAY);
});

say('the node');
const N = await nodeOf(), auth = (k) => ({ authorization: `Bearer ${k}` });
const open = async (ip) => (await N.ask('/session?as=key', { ip })).j.key, creditFor = async (ip, paths = 100) => { const key = await open(ip); await N.db.sessions.grant(sessionHash(key), { seat: 'seat', sale: `s${ip}`, paths, days: 30 }); return key; };
await proof('POST /mandate cuts, GET lists, the small key sees only itself, DELETE ends; without credit 402 with the way to it', async () => {
  const key = await creditFor('203.0.113.21'), no = await N.ask('/mandate', { method: 'POST', body: {} }); assert.equal(no.s, 401); const poor = await open('203.0.113.22'), p = await N.ask('/mandate', { method: 'POST', body: {}, headers: auth(poor) }); assert.equal(p.s, 402); assert.ok(p.j.smallest.body.sku);
  const r = await N.ask('/mandate', { method: 'POST', body: { label: 'one', cap_day_usd: 0.02 }, headers: auth(key) }); assert.equal(r.s, 201, r.x.slice(0, 200)); const small = r.j.key, own = await N.ask('/mandate', { headers: auth(small) }); assert.equal(own.j.left_usd, 0.02); assert.ok(!own.x.includes(sessionHash(key).slice(0, 24)));
  const l = await N.ask('/mandate', { headers: auth(key) }); assert.equal(l.j.mandates.length, 1); const st = await N.ask('/statement', { headers: auth(small) }); assert.equal(st.s, 403); const e = await N.ask(`/mandate/${r.j.mandate.mandate_id}`, { method: 'DELETE', headers: auth(key) }); assert.equal(e.j.ended, true); assert.equal((await N.ask(`/mandate/${r.j.mandate.mandate_id}`, { method: 'DELETE', headers: auth(small) })).s, 404);
});
await proof('a paid door with a small key: taken from the credit, a receipt in the head, the limit says why it stops, the statement agrees', async () => {
  await N.ask('/brain/path', { method: 'POST', body: { task: 'find the exchange rate of the euro', url: 'https://api.frankfurter.dev/v1/latest', note: 'json' } }); const key = await creditFor('203.0.113.31'), small = (await N.ask('/mandate', { method: 'POST', body: { cap_day_usd: 0.02, doors: ['route'] }, headers: auth(key) })).j.key, go = (h = {}, q = 'exchange rate of the euro') => N.ask(`/route?q=${encodeURIComponent(q)}`, { method: 'POST', headers: { ...auth(small), ...h } });
  const a = await go(); assert.equal(a.s, 200, a.x.slice(0, 300)); assert.match(a.h.get('x-mare-receipt'), /^c_/); assert.equal(a.j.session.left_usd, 0.01); const b = await go({ 'idempotency-key': 'same' }), c = await go({ 'idempotency-key': 'same' }); assert.equal(b.s, 200); assert.equal(c.h.get('idempotent-replay'), 'true'); assert.equal(c.x, b.x); assert.equal((await go({ 'idempotency-key': 'same' }, 'something else')).s, 422);
  const d = await go(); assert.equal(d.s, 402); assert.equal(d.j.error.code, 'MANDATE_DAY'); assert.equal(d.j.limit_usd, 0.02); const s = (await N.ask('/statement', { headers: auth(key) })).j; assert.equal(s.calls, 2); assert.equal(s.usd, 0.02); assert.equal(s.agrees_with_the_limits, true); assert.match((await N.ask('/statement?fmt=csv', { headers: auth(key) })).x, /^id,at,door,usd/);
  const w = await N.ask('/mandate', { method: 'POST', body: { doors: ['read'] }, headers: auth(key) }); const f = await N.ask('/route?q=exchange+rate', { method: 'POST', headers: auth(w.j.key) }); assert.equal(f.s, 403); assert.equal(f.j.error.code, 'MANDATE_DOOR');
});
await proof('a quote is a sound mare.quote/1 and says the most; the pages stand in both languages; no key ever stands in an address', async () => {
  const q = await N.ask('/quote?door=check&units=10'); assert.equal(q.j.amount_usd, 0.1); const { amount_usd, ...pure } = q.j; assert.deepEqual(problems('quote', pure), []); assert.equal((await N.ask('/quote?sku=micro_pack_1000')).j.amount_usd, 0.99); assert.equal((await N.ask('/quote?door=till')).s, 422); assert.equal((await N.ask('/quote?door=check&units=0')).s, 422);
  for (const [p, w] of [['/mandate', 'Pocket money'], ['/de/budget', 'Taschengeld']]) { const r = await N.ask(p, { accept: 'text/html', ua: 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36' }); assert.equal(r.s, 200); assert.ok(r.x.includes(w), p); assert.doesNotMatch(r.x, /[?&]key=/); } assert.equal((await N.ask('/mandate')).j.rules.length, 4);
});
await finish('kontor-proof.mjs', [
  ['credit bought with a small key stays on it', 'node/kontor.mjs', 'store.grant(m ? m.holder : h, o)', 'store.grant(h, o)'],
  ['the day is not checked', 'node/kontor.mjs', "u.day + n > m.caps.day ? 'day'", "false ? 'day'"],
  ['the mark is noted after the payment only', 'node/kontor.mjs', "const free = !!kept; await firm(kept ? { ...kept, again: (kept.again || 0) + 1 } : { fp, at: now(), open: true });", "const free = !!kept; if (kept) await firm({ ...kept, again: (kept.again || 0) + 1 });"],
  ['answered often enough, it is paid again', 'node/kontor.mjs', "|| (kept.again || 0) >= KONTOR.reruns)) {", "&& false || false)) {"], ['past its day it is new', 'node/kontor.mjs', 'now() - kept.at > KONTOR.idemS * 1000 || ', ''],
  ['calls at once are not put in a row', 'node/kontor.mjs', "return serial(m0.holder.slice(0, 24), async () => {\n      const t = now(), m = await of(h)", "return (async (_, f) => f())(0, async () => {\n      const t = now(), m = structuredClone(await of(h))"],
  ['a small key lives on free calls', 'node/kontor.mjs', 'if (p.ok && (!p.seat || p.over)) {', 'if (false) {'],
  ['an ended key goes on', 'node/kontor.mjs', "(m.revoked ? 'revoked' :", "(false ? 'revoked' :"],
  ['the limit does not get a call back', 'node/kontor.mjs', 'if (m) { add(m, -taken.micro, taken.at);', 'if (m) {'],
  ['the account does not see a call back', 'node/kontor.mjs', 'b.back++; b.calls--; b.micro -= line.micro;', 'b.back++;'],
  ['the same mark is taken twice', 'node/kontor.mjs', "const r = await m.res; if (r) return { ...r, replay: true }; if (mem.get(k) === m) mem.delete(k); }", 'mem.delete(k); }'],
  ['another request under the same mark', 'node/kontor.mjs', "{ if (m.fp !== fp) return other; const r = await m.res;", '{ const r = await m.res;'],
  ['an unchecked payment without a size', 'node/kontor.mjs', 'if (n >= size.day || k >= size.caller) return false;', ''],
  ['a small key cuts another', 'node/kontor.mjs', 'const holder = await store.peek(h); if (!holder) return', 'const holder = (await store.peek(h)) || { seat: { state: "active" } }; if (!holder) return'],
]);
