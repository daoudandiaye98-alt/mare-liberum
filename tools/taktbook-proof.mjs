// Mare Liberum · proof of the lasting account of the minutes (node/taktbook.mjs, POST /takt), since 3.250
//   sums     ten free a day, 50 a day, 1,000 a month; day, month and year change; a restart; many calls at once; many keys of one credit share one cap
//   states   shadow takes nothing; canary only from those who said yes, few and little; live not before its published day, seven days counted
//   yes      only with bought credit, by the key that holds it; taken back at once; with no credit left the minutes are free again
//   breaker  a month that does not fit its days charges nobody
//   door     the same over HTTP; what was taken from credit is never called income
// Negative controls at the end. No network. node tools/taktbook-proof.mjs [--no-controls]
import assert from 'node:assert/strict';
import { proof, say, finish, noNetwork, nodeOf } from './omega-kit.mjs';
noNetwork(); const T = await import('../node/taktbook.mjs'), { memoryKv } = await import('../node/flow.mjs'), { sessionHash } = await import('../node/session.mjs');
const MIN = 60_000, DAY = 86_400_000; let t = Date.parse('2026-12-29T08:00:00Z'); const now = () => t;
const book = ({ credit: c0 = Infinity, ...o } = {}) => { const taken = []; const kv = o.kv || memoryKv(); let credit = c0; const b = T.createTaktBook({ kv, now, mode: 'count', charge: async (h) => { if (credit <= 0) return { ok: false }; credit--; taken.push(h); return { ok: true }; }, credit: async () => credit > 0, ...o }); return { b, kv, taken }; };
const work = async (b, id, minutes, n = 1) => { let r; for (let i = 0; i < minutes; i++) { t += MIN; r = await b.note(id, `h${id}`, n); } return r; };

say('the sums');
await proof('ten free, 50 a day, 1,000 a month; a new day and a new month begin anew; the eleventh call of a minute begins another', async () => {
  t = Date.parse('2026-12-01T00:00:00Z'); const { b } = book(); assert.equal((await work(b, 'a', 10)).takte, 0); assert.equal((await work(b, 'a', 1)).takte, 1); assert.equal((await work(b, 'a', 100)).takte, 50); assert.equal((await b.mine('a')).this_month, 50);
  for (let d = 2; d <= 25; d++) { t = Date.parse(`2026-12-${String(d).padStart(2, '0')}T01:00:00Z`); await work(b, 'a', 70); } const m = await b.mine('a'); assert.equal(m.this_month, 1000); assert.equal(m.would_cost_usd, 1); assert.equal(m.taken_usd, 0); t = Date.parse('2027-01-01T00:00:10Z'); assert.equal((await b.mine('a')).this_month, 0);
  t = Date.parse('2026-12-29T08:00:00Z'); const c = book().b; await c.note('x', 'h', 10); assert.equal((await c.note('x', 'h', 1)).takte, 0); for (let i = 0; i < 9; i++) await c.note('x', 'h', 10); assert.equal((await c.mine('x')).today, 1, '101 calls in one minute are eleven minutes');
});
await proof('two hundred calls at once are counted one by one; a restart forgets nothing; two payers never mix', async () => {
  const x = book(); await Promise.all(Array.from({ length: 200 }, () => x.b.note('p', 'h', 1))); assert.equal((await x.b.mine('p')).today, 10); const again = T.createTaktBook({ kv: x.kv, now, mode: 'count' }); assert.equal((await again.mine('p')).today, 10); assert.equal((await again.mine('q')).today, 0);
});

say('the states');
await proof('what the switch says is what it does: shadow, canary, live, and live not before its day', () => {
  const at = (s) => Date.parse(`${s}T12:00:00Z`), L = (m, f, d) => T.lawOf(m, f, at(d)).state;
  assert.equal(L('count', null, '2027-02-01'), 'shadow'); assert.equal(L('', null, '2027-02-01'), 'shadow'); assert.equal(L('off', null, '2027-02-01'), 'off'); assert.equal(L('canary', null, '2026-12-26'), 'shadow'); assert.equal(L('canary', null, '2026-12-27'), 'canary');
  assert.equal(L('on', null, '2027-02-01'), 'shadow'); assert.equal(L('on', '2026-12-24', '2027-02-01'), 'shadow'); assert.equal(L('on', '2027-01-05', '2027-01-04'), 'shadow'); assert.equal(L('on', '2027-01-05', '2027-01-05'), 'live');
});
await proof('a shadow takes nothing, also from one who said yes; a canary takes only from those who did; nobody is charged by a switch', async () => {
  const s = book(); await s.b.join('a', 'ha'); await work(s.b, 'a', 30); assert.equal(s.taken.length, 0); const c = book({ mode: 'canary' }); await c.b.join('a', 'ha'); await work(c.b, 'a', 30); await work(c.b, 'b', 30); assert.equal(c.taken.length, 20); assert.ok(c.taken.every((h) => h === 'ha')); const o = await c.b.open(); assert.equal(o.today.taken_from_credit_usd, 0.02); assert.equal(o.today.counted, 40); assert.equal(o.said_yes, 1);
  const l = book({ mode: 'on', from: '2026-12-28' }); await work(l.b, 'b', 30); assert.equal(l.taken.length, 0, 'live, and he never said yes'); await l.b.join('b', 'hb'); await work(l.b, 'b', 5); assert.equal(l.taken.length, 5, 'only from the yes on, nothing behind it');
});
await proof('few and little: the first group is full at twenty, the sea takes at most a dollar a day; the credit used up, the minutes are free again', async () => {
  const c = book({ mode: 'canary' }); for (let i = 0; i < 20; i++) assert.ok((await c.b.join(`p${i}`, 'h')).ok); assert.equal((await c.b.join('p20', 'h')).why, 'full'); for (let i = 0; i < 20; i++) { t = Date.parse('2026-12-30T00:00:00Z'); await work(c.b, `p${i}`, 70); } assert.equal(c.taken.length, 1000);
  t = Date.parse('2026-12-29T08:00:00Z'); const p = book({ mode: 'canary', credit: 3 }); await p.b.join('a', 'h'); await work(p.b, 'a', 30); assert.equal(p.taken.length, 3); assert.equal((await p.b.open()).today.said_yes_but_no_credit_left, 17); assert.equal((await book({ credit: 0, mode: 'canary' }).b.join('a', 'h')).why, 'credit');
});
await proof('yes is taken back at once; a month that does not fit its days charges nobody', async () => {
  const c = book({ mode: 'canary' }); await c.b.join('a', 'h'); await work(c.b, 'a', 15); assert.equal(c.taken.length, 5); await c.b.leave('a'); await work(c.b, 'a', 5); assert.equal(c.taken.length, 5);
  await c.b.join('a', 'h'); const k = 'taktbook:a:2026-12', x = await c.kv.get(k); await c.kv.set(k, { ...x, takte: x.takte + 7 }); assert.equal((await c.b.mine('a')).sound, false); await work(c.b, 'a', 1); assert.equal(c.taken.length, 5, 'the breaker');
});

say('the node');
await proof('POST /takt with bought credit says yes and no; fifty keys of one credit share one day; the page says nobody pays without a yes', async () => {
  let clock = Date.parse('2026-12-29T08:00:00Z'); const N = await nodeOf({ cfg: { taktState: 'canary', taktNow: () => clock } }), auth = (k) => ({ authorization: `Bearer ${k}` }), key = (await N.ask('/session?as=key', { ip: '203.0.113.41' })).j.key;
  assert.equal((await N.ask('/takt', { method: 'POST', body: { join: true } })).s, 401); assert.equal((await N.ask('/takt', { method: 'POST', body: { join: true }, headers: auth(key) })).s, 402); await N.db.sessions.grant(sessionHash(key), { seat: 's', sale: 'x', paths: 100, days: 30 });
  const small = []; for (let i = 0; i < 5; i++) small.push((await N.ask('/mandate', { method: 'POST', body: {}, headers: auth(key) })).j.key); assert.equal((await N.ask('/takt', { method: 'POST', body: { join: true }, headers: auth(small[0]) })).s, 403); const y = await N.ask('/takt', { method: 'POST', body: { join: true }, headers: auth(key) }); assert.equal(y.j.said_yes, true, y.x.slice(0, 200));
  await N.ask('/brain/path', { method: 'POST', body: { task: 'convert a pdf to markdown', url: 'https://pandoc.org/', note: 'pandoc' } }); for (let i = 0; i < 15; i++) { clock += MIN; const r = await N.ask('/brain?q=convert+a+pdf+to+markdown', { headers: auth(small[i % 5]), ip: `203.0.113.${50 + i}` }); assert.equal(r.s, 200); } await new Promise((r) => setTimeout(r, 80));
  const m = (await N.ask('/takt.json', { headers: auth(key) })).j; assert.equal(m.yours.today, 5, JSON.stringify(m.yours)); assert.equal(m.yours.taken_usd, 0.005); assert.equal((await N.db.sessions.peek(sessionHash(key))).seat.used, 5); assert.equal((await N.ask('/statement', { headers: auth(key) })).j.by_door.minute.calls, 5);
  const p = await N.ask('/takt', { accept: 'text/html', ua: 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36' }); assert.match(p.x, /Nobody pays who did not say yes/); assert.match((await N.ask('/takt.json')).j.law.note, /no new income/); assert.equal((await N.ask('/takt', { method: 'POST', body: { leave: true }, headers: auth(key) })).j.said_yes, false);
});
await finish('taktbook-proof.mjs', [
  ['no free ten', 'node/taktbook.mjs', 'Math.max(0, units - TAKT_LAW.freeDay)', 'units'], ['no cap of the month', 'node/taktbook.mjs', 'Math.min(TAKT_LAW.capMonth, Object', 'Math.max(0, Object'],
  ['charged without a yes', 'node/taktbook.mjs', "if (said && sound)", 'if (sound)'], ['the shadow charges', 'node/taktbook.mjs', "law.state === 'shadow' ? null : (await yes())[id]", '(await yes())[id]'],
  ['live before its day', 'node/taktbook.mjs', 'if (now < t) return', 'if (false) return'], ['no breaker', 'node/taktbook.mjs', 'const sound = x.takte === was', 'const sound = true'],
  ['yes without credit', 'node/taktbook.mjs', "if (!(await credit(h))) return { ok: false, why: 'credit' };", ''], ['every small key has its own free ten', 'node/core.mjs', 'taktBookOf(db, cfg).note(payer.id, payer.h, n)', 'taktBookOf(db, cfg).note(sv.id, payer.h, n)'],
]);
