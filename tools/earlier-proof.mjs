// Mare Liberum · proof of the answer that comes with the next call (node/earlier.mjs), since 3.250 (OMEGA-16). Negative controls at the end. No network.
// node tools/earlier-proof.mjs [--no-controls]
import assert from 'node:assert/strict';
import { proof, say, finish, noNetwork, clock, nodeOf } from './omega-kit.mjs';
const S = { version: null, asked: 0 }; noNetwork(async (u) => { if (/registry\.npmjs\.org\/leftpad-of-berta/.test(u)) { S.asked++; return S.version ? new Response(JSON.stringify({ name: 'leftpad-of-berta', version: S.version }), { headers: { 'content-type': 'application/json' } }) : new Response('{}', { status: 503 }); } return null; });
const time = clock(); time.set('2026-12-22T10:00:00Z'); const { createLater, EARLIER, heldOf } = await import('../node/earlier.mjs'), { memoryKv } = await import('../node/flow.mjs');
const wait = (ms = 10) => new Promise((r) => setTimeout(r, ms)), got = (text, stage = 'answered') => ({ ticket: {}, got: { name: 'a place', endpoint: 'https://a.example.org/x', stage, text } });
const world = () => { const W = { t: Date.parse('2026-12-22T10:00:00Z'), answers: new Map(), looks: 0, kv: memoryKv() }; W.l = createLater({ kv: W.kv, now: () => W.t, look: async (g) => { W.looks++; return W.answers.get(g) || null; } }); return W; };

say('one caller');
await proof('a question that stayed open comes back once, with the next question, and to nobody else', async () => {
  const W = world(); assert.equal(await W.l.miss('key|a|', 'ferry times to Capri'), true); assert.equal(await W.l.miss('key|a|', 'Ferry times to Capri'), false, 'the same twice'); assert.equal(await W.l.take('key|a|', 'weather in Rome'), null); W.answers.set('ferry times to Capri', got('The ferry leaves at 7, 9 and 11.')); W.t += EARLIER.again[0] - 1; assert.equal(await W.l.tick(), 0); W.t += 1; assert.equal(await W.l.tick(), 1);
  assert.equal(await W.l.take('key|b|', 'weather'), null, 'another caller'); const e = await W.l.take('key|a|', 'weather in Rome'); assert.equal(e.task, 'ferry times to Capri'); assert.match(e.answer, /7, 9 and 11/); assert.equal(e.at, 'https://a.example.org/x'); assert.equal(e.stage, 'answered'); assert.equal(await W.l.take('key|a|', 'weather in Rome'), null, 'only once');
  assert.deepEqual(await W.l.stats(), { open: 1, found: 1, brought: 1, used: 1 }); W.t += 86_400_000; assert.equal(await W.l.week(), 1 / 7);
});
await proof('what was still under way counts at once; a page that merely opened never does; asked again, it is not handed over beside itself', async () => {
  const W = world(); let done; await W.l.miss('key|a|', 'one', new Promise((r) => { done = r; })); done(got('the answer of one')); await wait(); assert.match((await W.l.take('key|a|', 'two')).answer, /the answer of one/); assert.equal(W.looks, 0);
  await W.l.miss('key|a|', 'three and four', Promise.resolve(got('a page', 'opened'))); await wait(); assert.equal(await W.l.take('key|a|', 'x y z'), null); W.answers.set('three and four', got('it is 7')); W.t += EARLIER.again[0]; await W.l.tick(); assert.equal(await W.l.take('key|a|', 'Three and four'), null, 'it asks it now'); assert.equal(await W.l.take('key|a|', 'other'), null, 'and then it is gone'); assert.equal(heldOf({ got: { text: 'x', stage: 'opened' } }), null);
});
await proof('it lets go after the third look and after 72 hours, four at most for one caller, and nothing private is kept', async () => {
  const W = world(); await W.l.miss('key|a|', 'never answered'); for (const ms of [...EARLIER.again, 86_400_000]) { W.t += ms; await W.l.tick(); } assert.equal(W.looks, EARLIER.again.length); assert.equal(W.l.size(), 0);
  for (const bad of ['write to anna.berg@example.org', 'sk-ant-abcdefghijklmnopqrstuvwxyz0123456789 does what']) assert.equal(await W.l.miss('key|a|', bad), false, bad); assert.equal(await W.l.miss(null, 'no caller'), false);
  const V = world(); for (let i = 0; i < 6; i++) await V.l.miss('key|a|', `question number ${i}`); for (let i = 0; i < 6; i++) V.answers.set(`question number ${i}`, got(`answer ${i}`)); V.t += EARLIER.again[0]; await V.l.tick(); const out = []; for (let i = 0; i < 6; i++) out.push((await V.l.take('key|a|', 'z z z'))?.answer); assert.deepEqual(out, ['answer 5', 'answer 4', 'answer 3', 'answer 2', undefined, undefined]);
  const U = world(); await U.l.miss('key|a|', 'the harbour of Dakar', Promise.resolve(got('it is large'))); await wait(); assert.doesNotMatch(JSON.stringify([...(U.kv.m?.entries?.() ?? [])]), /Dakar|it is large/, 'sealed'); U.t += 73 * 3600_000; assert.equal(await U.l.take('key|a|', 'q q q'), null); await U.l.miss('key|a|', 'again one', Promise.resolve(got('yes'))); await wait(); await U.l.drop('key|a|'); assert.equal(await U.l.take('key|a|', 'q q q'), null);
});

say('at the doors');
const N = await nodeOf(), key = (await N.ask('/api/keys/new')).j.key, H = { authorization: `Bearer ${key}` }, q = encodeURIComponent('latest version of leftpad-of-berta on npm');
await proof('the place is down, the agent goes on; the place is back, and the next answer brings the old one along, once', async () => {
  const a = await N.ask(`/brain?q=${q}&fmt=beside&ms=1500`, { headers: H }); assert.equal(a.s, 200); assert.ok(!/^(?:answered|verified)$/.test(a.j.stage), a.x.slice(0, 300)); assert.equal(a.j.earlier, undefined); S.version = '4.5.6'; time.tick(EARLIER.again[0] + 1000); await N.db.later.tick();
  const b = await N.ask('/brain?q=how+to+tie+a+bowline&fmt=beside&ms=600', { headers: H }); assert.ok(b.j.earlier, b.x.slice(0, 400)); assert.match(b.j.earlier.answer, /4\.5\.6/); assert.match(b.j.earlier.task, /leftpad-of-berta/); assert.equal((await N.ask('/brain?q=how+to+tie+a+reef+knot&fmt=beside&ms=600', { headers: H })).j.earlier, undefined);
});
await proof('without a key nothing is kept; with x-mare-thread: off neither; "resume off" takes it away', async () => {
  S.version = null; const n0 = N.db.later.size(); await N.ask(`/brain?q=height+of+the+mast+of+berta+two&fmt=beside&ms=400`); await N.ask(`/brain?q=height+of+the+mast+of+berta+three&fmt=beside&ms=400`, { headers: { ...H, 'x-mare-thread': 'off' } }); assert.equal(N.db.later.size(), n0); await N.ask(`/brain?q=height+of+the+mast+of+berta+four&fmt=beside&ms=400`, { headers: H }); assert.equal(N.db.later.size(), n0 + 1); await N.ask('/resume', { method: 'DELETE', headers: H }); assert.equal(N.db.later.size(), 0);
});
await finish('earlier-proof.mjs', [['handed over again and again', 'node/earlier.mjs', 'rest.filter((x) => x !== hit)', 'rest'], ['a page that merely opened counts', 'node/earlier.mjs', '/^(?:answered|verified)$/', '/./'], ['kept in the open', 'node/earlier.mjs', 'seal(JSON.stringify(list), token, { at: now(), days: EARLIER.hours / 24 })', '{ exp: now() + 1e9, list }'], ['kept without a caller', 'node/earlier.mjs', "const task = who ? wordsOf(goal) : null;", "const task = wordsOf(goal); who ||= 'x';"]]);
