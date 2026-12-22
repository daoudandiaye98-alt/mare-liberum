// Mare Liberum · proof of the quiet receipt (node/implied.mjs), since 3.250
//   signs      the same question again, in the same or in other words, within 15 minutes: weak. Opened the named way or went on: good. Else nothing
//   apart      never verified, never reported: ratings, /done, the counts of a pathway and of a door stay as they were
//   swarm      one network one sign a way and day, five signs a way and day, half a point at most; hosted assistants, own calls, crawlers: none
//   silence    no word of a task and no address is kept, not in memory and not in the store; at midnight nothing can be put together again
// Negative controls at the end. No network. node tools/implied-proof.mjs [--no-controls]
import assert from 'node:assert/strict';
import { proof, say, finish, noNetwork, nodeOf, clock } from './omega-kit.mjs';
noNetwork(); const time = clock(); time.set('2026-12-22T09:00:00Z');
const { createImplied, IMPLIED } = await import('../node/implied.mjs'), { problems, eventOf } = await import('../node/omega.mjs'), min = 60_000;
const ctx = (i, o = {}) => ({ work: `w${i}`, ip: `203.0.113.${i}`, ...o }), fresh = (o = {}) => { const m = new Map(), kv = { get: async (k) => m.get(k) ?? null, set: async (k, v) => { m.set(k, structuredClone(v)); }, m }; return { h: createImplied({ kv, ...o }), kv }; };
const today = async (h) => { time.tick(16 * min); const s = await h.stats(); return [s.days_30.good, s.days_30.weak]; };

say('the signs');
await proof('the same question again within 15 minutes, also turned round: the way it got first was weak', async () => { const { h } = fresh(); h.asked(ctx(1), 'population of Nigeria', ['p1']); time.tick(3 * min); h.asked(ctx(1), 'What is the Nigeria population?', ['p2']); assert.deepEqual(await today(h), [0, 1]); assert.ok((await h.load()).ways.has('p1')); });
await proof('in other words: two wordings that lead to the same exact address are one question', async () => { const { h } = fresh(), at = 'https://api.worldbank.org/v2/country/NG/x'; h.asked(ctx(1), 'population of Nigeria', ['d:exact-country'], at); time.tick(min); h.asked(ctx(1), 'how many inhabitants does Nigeria have', ['d:exact-country'], at); assert.deepEqual(await today(h), [0, 1]); const b = fresh().h; b.asked(ctx(1), 'population of Nigeria', ['d:exact-country'], at); time.tick(min); b.asked(ctx(1), 'population of Kenya', ['d:exact-country'], `${at}2`); assert.deepEqual(await today(b), [1, 0]); });
await proof('opened the named way and did not come back: good. Opened it and asked again: weak. Never heard of again: no sign', async () => {
  const a = fresh().h; a.asked(ctx(1), 'recipe for lasagne', ['p1', 'p2']); a.opened(ctx(1), 'p2'); assert.deepEqual(await today(a), [1, 0]); assert.deepEqual([...(await a.load()).ways.keys()], ['p2']);
  const b = fresh().h; b.asked(ctx(1), 'recipe for lasagne', ['p1']); b.opened(ctx(1), 'p1'); time.tick(min); b.asked(ctx(1), 'lasagne recipe', ['p1']); assert.deepEqual(await today(b), [0, 1]);
  const c = fresh().h; c.asked(ctx(1), 'recipe for lasagne', ['p1']); c.opened(ctx(1), 'p9'); c.opened(ctx(2), 'p1'); assert.deepEqual(await today(c), [0, 0]);
});
await proof('a client that tries twice, and a program that looks at the weather again, say nothing', async () => { const a = fresh().h; a.asked(ctx(1), 'recipe for lasagne', ['p1']); time.tick(2000); a.asked(ctx(1), 'recipe for lasagne', ['p1']); assert.deepEqual(await today(a), [0, 0]); const b = fresh().h; for (let i = 0; i < 4; i++) { b.asked(ctx(1), 'weather in Cologne', ['p1']); time.tick(5 * min); } assert.deepEqual(await today(b), [0, 0]); });
await proof('another year is another question, and after 15 minutes nothing is compared', async () => { const a = fresh().h; a.asked(ctx(1), 'public holidays Germany 2026', ['p1']); time.tick(min); a.asked(ctx(1), 'public holidays Germany 2027', ['p2']); assert.deepEqual(await today(a), [1, 0]); const b = fresh().h; b.asked(ctx(1), 'recipe for lasagne', ['p1']); time.tick(20 * min); b.asked(ctx(1), 'recipe for lasagne', ['p1']); assert.deepEqual(await today(b), [0, 0]); });
await proof('who says how it went is heard, and no guess stands beside it', async () => { const { h } = fresh(); h.asked(ctx(1), 'recipe for lasagne', ['p1']); h.opened(ctx(1), 'p1'); h.said(ctx(1), 'p1'); assert.deepEqual(await today(h), [0, 0]); });

say('a swarm');
await proof('one network gives a way one sign a day, a way takes five a day, whatever the number of networks', async () => {
  const a = fresh().h; for (let i = 0; i < 20; i++) { a.asked(ctx(1), `task number ${i} lasagne`, ['p1']); a.opened(ctx(1), 'p1'); time.tick(16 * min); } assert.deepEqual(await today(a), [1, 0]);
  time.set('2026-12-23T09:00:00Z'); const b = fresh().h; for (let i = 0; i < 200; i++) { b.asked(ctx(i), 'recipe for lasagne', ['p1']); b.opened(ctx(i), 'p1'); } assert.deepEqual(await today(b), [IMPLIED.perWayDay, 0]);
});
await proof('hosted assistants, own calls, the house, crawlers, the app door and callers that are no work give no sign', async () => { const { h } = fresh({ hosted: (ip) => ip === '203.0.113.7' }); for (const c of [ctx(7), ctx(1, { own: true }), ctx(1, { house: true }), ctx(1, { readOnly: true }), ctx(1, { uncounted: true }), ctx(1, { app: true }), { ip: '203.0.113.1' }, null]) { h.asked(c, 'recipe for lasagne', ['p1']); h.opened(c, 'p1'); } assert.deepEqual(await today(h), [0, 0]); h.asked({ ip: '203.0.113.1', door: '/mcp' }, 'recipe for lasagne', ['p1']); h.opened({ ip: '203.0.113.1', door: '/mcp' }, 'p1'); assert.deepEqual(await today(h), [1, 0]); });
await proof('the weight: nothing below three signs, never more than half a point, half after a month', async () => {
  const kv = { get: async () => ({ ways: { two: [2, 0, '2026-12-23'], three: [3, 0, '2026-12-23'], sea: [5000, 0, '2026-12-23'], bad: [0, 5000, '2026-12-23'], old: [5000, 0, '2026-11-23'] }, days: {} }), set: async () => {} }, h = createImplied({ kv }); await h.load(); assert.equal(h.lift('two'), 0); assert.ok(h.lift('three') > 0 && h.lift('three') <= 0.5); assert.equal(h.lift('sea'), 0.5); assert.equal(h.lift('bad'), -0.5); assert.ok(Math.abs(h.lift('old') - 0.25) < 0.02); assert.equal(h.lift('nobody'), 0);
});

say('silence');
await proof('no word of the task and no address in memory or in the store; after midnight the old question is not recognised', async () => { const { h, kv } = fresh(); time.set('2026-12-24T23:50:00Z'); h.asked(ctx(1), 'acquisition of Contoso', ['p1'], 'https://secret.example/contoso'); assert.doesNotMatch(h.kept(), /contoso|acquisition|secret|203\.0/i); h.opened(ctx(1), 'p1'); time.set('2026-12-25T00:01:00Z'); h.asked(ctx(1), 'acquisition of Contoso', ['p1']); await h.flush(true); assert.doesNotMatch(JSON.stringify([...kv.m]), /contoso|acquisition|w1|203\.0/i); assert.deepEqual(await today(h), [1, 0]); });

say('through the doors');
await proof('over HTTP: a guess moves neither the ratings nor the counts of a way; it stands at its own door under its own name', async () => {
  time.set('2026-12-26T09:00:00Z'); const n = await nodeOf(), at = { ip: '198.51.100.7', ua: 'some-agent/1.0' }, lay = await n.ask('/lay?q=lasagne+recipe+oven&to=https%3A%2F%2Fexample.org%2Flasagne', { ip: '198.51.100.99' }), id = lay.j.path.id; const before = (await n.ask('/brain?q=lasagne+recipe+oven', { ip: '198.51.100.50' })).j.paths[0];
  await n.ask('/brain?q=lasagne+recipe+oven&fmt=compact', at); await n.ask(`/go/${id}`, at); time.tick(16 * min); let d = (await n.ask(IMPLIED.path)).j; assert.equal(d.kind, 'outcome.implied'); assert.equal(d.today.good, 1); assert.equal(d.today.weak, 0);
  await n.ask('/brain?q=oven+lasagne+recipe', { ...at, ip: '198.51.100.8' }); time.tick(min); await n.ask('/think?q=recipe+lasagne+oven', { ...at, ip: '198.51.100.8' }); d = (await n.ask(IMPLIED.path)).j; assert.equal(d.today.weak, 1);
  const p = await n.cfg.kv.get(`brain:p:${id}`); assert.equal(p.worked, 0); assert.equal(p.failed, 0); assert.equal(p.ev, undefined); assert.equal((await n.cfg.kv.get('brain:stats')).ratings || 0, 0); assert.equal(before.worked, 0); assert.doesNotMatch(JSON.stringify(d), /lasagne|198\.51/); assert.match(d.what, /never as verified, never as reported/);
  const e = eventOf('outcome.implied', { origin: 'external', version: '3.250', payload: IMPLIED.path, n: 2 }); assert.deepEqual(problems('event', e), []);
});
await proof('ten networks that found a way good move it past an equal one, and one word of an agent moves the other further', async () => {
  const n = await nodeOf(), lay = async (to) => (await n.ask(`/lay?q=knit+wool+socks&to=${encodeURIComponent(to)}`, { ip: '198.51.100.99' })).j.path.id, a = await lay('https://a.example/s'), b = await lay('https://b.example/s'); const first = async () => (await n.ask('/brain?q=knit+wool+socks', { ip: '198.51.100.200' })).j.paths.map((p) => p.id);
  const sea = n.db.flow, order = await first(); const under = order[1]; // the one that stands second now is found good by others, without a single walk
  for (let day = 0; day < 2; day++) { for (let i = 0; i < 10; i++) { const c = { ip: `203.0.${i}.${day + 1}`, door: '/mcp' }; await sea.think({ q: 'knit wool socks' }, c); sea.implied.opened(c, under); } time.tick(16 * min); await n.ask(IMPLIED.path); time.tick(864e5); }
  await sea.implied.flush(); assert.equal((await n.cfg.kv.get(IMPLIED.kv)).ways[under][0], 10, 'five a day, two days'); assert.deepEqual(await first(), [under, order[0]]);
  const said = await n.ask(`/rate/${order[0]}?worked=1`, { ip: '192.0.2.77' }); assert.equal(said.j.weight, 0.5); assert.deepEqual(await first(), order, 'one visitor who says so outweighs them'); void a; void b;
});

await finish('implied-proof.mjs', [
  ['a network gives as many signs as it likes', 'node/implied.mjs', 'given.has(once) || ', ''],
  ['a swarm is not capped', 'node/implied.mjs', "|| (perWay.get(way) || 0) >= IMPLIED.perWayDay", ''],
  ['silence counts as good', 'node/implied.mjs', 'if (e.way && (e.opened || e.wentOn))', 'if (e.way)'],
  ['the words are kept as they are', 'node/implied.mjs', ".filter((w) => !/^\\d/.test(w)).map(short)", ".filter((w) => !/^\\d/.test(w))"],
  ['hosted assistants count', 'node/implied.mjs', ' || hosted(c.ip)) return null;', ') return null;'],
  ['a guess weighs without limit', 'node/implied.mjs', 'Math.max(-IMPLIED.most, Math.min(IMPLIED.most, ((v[0] - v[1]) / (v[0] + v[1] + 2)) * 0.7))', '(v[0] - v[1])'],
]);
