// Proof of the first minute after a start (since 3.262; order OMEGA III, L0.1). On 24 December 2026 at 23:28, the minute 3.260 started, the home page said "0 pathways in the shared brain"; 7,900 lay
// in the database, which had not answered yet. What is not known is not nothing.
//   unknown   while the database has not answered, no door says 0: null in the data, a dash on the page, and nobody keeps that page for longer than three seconds
//   last      where the numbers were read before, those stand there, with their time and marked as old
//   known     once it answers, every door says the same number; a brain that is really empty still says 0
//   nothing   lost: what is written in that minute is joined with what the database holds
// Runs without the network: node tools/coldstart-proof.mjs   (exit code 1 when a proof or a control fails)
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { proof, say, finish, noNetwork, nodeOf } from './omega-kit.mjs';
const { durableKv } = await import('../node/durable.mjs'), { memoryKv } = await import('../node/flow.mjs');
noNetwork();
const HOME = { '/': { type: 'text/html; charset=utf-8', body: readFileSync(new URL('../site/index.html', import.meta.url), 'utf8') } };
// a database that holds 7,900 pathways and can be told to stay silent
const base7900 = () => { const rows = new Map([['brain:all', Array.from({ length: 7900 }, (_, i) => `p${i}`)], ['brain:stats', { walks: 5353, asks: 3005, ratings: 1687, minds: 4, memories: 9 }]]), s = { rows, silent: true, async get(ks) { if (s.silent) throw new Error('no answer yet'); const o = {}; for (const k of ks) if (rows.has(k)) o[k] = structuredClone(rows.get(k)); return o; }, async put(items) { if (s.silent) throw new Error('no answer yet'); for (const x of items) rows.set(x.k, structuredClone(x.v)); return items.length; } }; return s; };
const started = async (store, disk = memoryKv()) => { const kv = durableKv(disk, store, { restMs: 1 }); return { sea: await nodeOf({ cfg: { kv, site: HOME } }), kv, disk }; };
const paths = (html) => /<b class="snd" data-k="paths"[^>]*>([^<]*)<\/b>/.exec(html)?.[1];

say('unknown');
await proof('while the long memory has not answered, no door says 0 pathways: null as data, a dash on the page, kept for three seconds', async () => {
  const { sea } = await started(base7900()), o = (await sea.ask('/open.json')).j; assert.equal(o.brain.pathways, null); assert.equal(o.brain.walks, null); assert.equal(o.brain.loading, true); const b = (await sea.ask('/brain?format=json')).j; assert.equal(b.pathways, null, JSON.stringify(b).slice(0, 200));
  const h = await sea.ask('/', { accept: 'text/html', ua: 'Mozilla/5.0 (Windows NT 10.0) Chrome/131.0 Safari/537.36' }); assert.equal(h.s, 200); assert.equal(paths(h.x), '–'); assert.equal(h.h.get('cache-control'), 'public, max-age=3'); assert.doesNotMatch(h.x, />0<\/b><span>pathways|\b0 pathways/); assert.doesNotMatch((await sea.ask('/open', { accept: 'text/html' })).x, /<b>0<\/b>[^<]*<[^>]*>pathways|\b0 pathways/);
});
say('last');
await proof('what was read before stands there with its time, marked as old, and is replaced as soon as the database answers', async () => {
  const store = base7900(), disk = memoryKv(); store.silent = false; const one = await started(store, disk); assert.equal((await one.sea.ask('/open.json')).j.brain.pathways, 7900); const kept = await disk.get('brain:last'); assert.equal(kept.pathways, 7900); assert.match(kept.as_of, /^\d{4}-/);
  // the next start: the disk still has the numbers put aside, the kept names themselves are not on it
  store.silent = true; const next = memoryKv(); await next.set('brain:last', kept, 1e6); const two = await started(store, next), o = (await two.sea.ask('/open.json')).j; assert.equal(o.brain.pathways, 7900); assert.equal(o.brain.walks, 5353); assert.equal(o.brain.stale, true); assert.equal(o.brain.as_of, kept.as_of); const h = await two.sea.ask('/', { accept: 'text/html', ua: 'Mozilla/5.0 (Windows NT 10.0) Chrome/131.0 Safari/537.36' }); assert.equal(paths(h.x), '7,900'); assert.equal(h.h.get('cache-control'), 'public, max-age=3');
  store.silent = false; store.rows.get('brain:all').push('p7900'); await new Promise((r) => setTimeout(r, 30)); const n = (await two.sea.ask('/brain?format=json')).j; assert.equal(n.pathways, 7901); assert.equal(n.stale, undefined);
});
say('known');
await proof('every door says the same number once it is known, and an empty brain still says 0', async () => {
  const store = base7900(); store.silent = false; const { sea } = await started(store), a = (await sea.ask('/open.json')).j.brain.pathways, b = (await sea.ask('/brain?format=json')).j.pathways, h = await sea.ask('/', { accept: 'text/html', ua: 'Mozilla/5.0 (Windows NT 10.0) Chrome/131.0 Safari/537.36' }); assert.deepEqual([a, b, paths(h.x)], [7900, 7900, '7,900']); assert.equal(h.h.get('cache-control'), 'public, max-age=60');
  const empty = base7900(); empty.rows.clear(); empty.silent = false; const e = await started(empty); assert.equal((await e.sea.ask('/open.json')).j.brain.pathways, 0); const bare = await nodeOf({ cfg: { site: HOME } }); assert.equal((await bare.ask('/open.json')).j.brain.pathways, 0);
});
say('nothing lost');
await proof('a pathway laid in that minute is joined with what the database holds, never written over it', async () => {
  const store = base7900(), { kv } = await started(store), cur = await kv.get('brain:all'); assert.equal(cur, null); assert.equal(kv.isUnsure('brain:all'), true); assert.equal(kv.isUnsure('session:x'), false); await kv.set('brain:all', ['new'], 1e6); store.silent = false; for (let i = 0; i < 40 && store.rows.get('brain:all').length < 7901; i++) { await new Promise((r) => setTimeout(r, 20)); await kv.settle?.(); await kv.get('brain:all'); } const l = store.rows.get('brain:all'); assert.equal(l.length, 7901); assert.ok(l.includes('p0') && l.includes('new'));
});

say('ahead');
await proof('who holds the offices of the states is read ahead: every question of the list is one the node reads from its source, one after the other, none while many wait; the server does it only where it keeps a state', async () => {
  const { warmGoals, createWarm, WARM } = await import('../node/warm.mjs'), { ask: exact } = await import('../node/exact.mjs'), l = warmGoals(); assert.ok(l.length > 80 && new Set(l).size === l.length, String(l.length)); const none = l.filter((g) => !JSON.stringify(exact(g) || '').includes('country.head')); assert.deepEqual(none, []);
  let now = 0, most = 0, waits = 0; const seen = [], w = createWarm({ goals: l.slice(0, 5), busy: () => seen.length === 2 && waits < 3, sleep: async (ms) => { assert.equal(ms, WARM.paceMs); waits++; }, ask: async (p) => { now++; most = Math.max(most, now); await new Promise((r) => setTimeout(r, 2)); now--; seen.push(p); if (seen.length === 3) throw new Error('gone'); return { answer: 'x' }; } });
  const [a, b] = await Promise.all([w.round(), w.round()]); assert.equal(a, b, 'one round at a time'); assert.equal(most, 1); assert.deepEqual([a.asked, a.held, a.left], [4, 3, 1]); assert.match(seen[0], /^\/brain\?fmt=beside&ms=6000&q=who%20is%20the%20prime%20minister%20of%20France$/); assert.match(WARM.ua, /^MareLiberum-/);
  const s = (await import('node:fs')).readFileSync(new URL('../serve.mjs', import.meta.url), 'utf8'); assert.match(s, /if \(ownDir && process\.env\.MARE_WARM !== 'off'\)/);
});

await finish('coldstart-proof.mjs', [
  ['all are asked at once', 'node/warm.mjs', 'await sleep(paceMs); } last =', '} last ='],
  ['it asks on while many wait', 'node/warm.mjs', 'if (busy())', 'if (false)'],
  ['what is not known counts as nothing', 'node/brain.mjs', 'if (lost) {', 'if (false) {'],
  ['the last numbers are not put aside', 'node/brain.mjs', "await kv.set('brain:last',", "if (false) await kv.set('brain:last',"],
  ['old numbers stand there as if read now', 'node/brain.mjs', 'asksToday: null, stale: true }', 'asksToday: null }'],
  ['the open numbers turn null into 0', 'node/open.mjs', 'pathways: brain.pathways ?? null', 'pathways: brain.pathways || 0'],
  ['a loading home page is kept for a minute', 'node/core.mjs', "not?.loading || not?.stale ? 'public, max-age=3' : 'public, max-age=60'", "'public, max-age=60'"],
  ['an empty brain says unknown', 'node/durable.mjs', 'isUnsure: (k) => KEPT.test(k) && unsure.has(k),', 'isUnsure: (k) => KEPT.test(k),'],
]);
