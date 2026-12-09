// Mare Liberum · proof that the long memory never covers what it could not read (3.167.2). Found on 09.12.: the database
// held 3,169 paths, the list of all paths (brain:all) named 60. A restarted node reads kept names from the database; when
// that read did not come (the database rested, or the flood guard held it back), the reader got "nothing", built a new
// list on it and wrote it through, over the database's list. It proves, without the network:
//   lists     a write built on an unanswered read joins the database's list: every item stays, the new ones come at the end
//   records   anything else (a record, a counter) keeps the database's value; the cache takes it over
//   new       a name the database does not hold is written as it came
//   away      a database that is away while the join waits gets nothing written; the join happens when it is back
//   answered  after an answered read a write goes through as before (a list may shrink: the caps of the brain still work)
//   keep      keep() never copies an unsure value over the database
//   freshen   the list of all paths takes the database's full list back within the hour (a repair needs no restart), and
//             every write of it joins the database's list, so a repair is never undone by the cache's shorter list
//   words     (3.174.1) a word's list of paths (how think finds a path) takes a repaired list back within the hour and is
//             joined on every write too, keeping the brain's cap of 300 (on 09.12. 243 of 3,186 paths had fallen off every word's list)
//   keep      (3.174.1) keep() joins a list with the database's list first: an open POST /durable/keep never copies a cache's
//             shorter list over a repair
//   heal      a path in use (walked or rated) stands on the list of all paths and on the list of its first word again
//   tasks     /sessions.json does not say the brain's count of questions runs "since it began"
// Negative controls at the end: each rule broken in a copy of the code, and this proof must fail there.
// Runs without the network: node tools/longmemory-proof.mjs   (exit code 1 when a proof fails or a control is not caught)
//   --no-controls   only the proofs (the controls run this file that way in each broken copy)
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync, rmSync, cpSync, symlinkSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
for (const k of ['MARE_TOLL', 'MARE_ENGINE', 'MARE_FAIR', 'MARE_X402_FACILITATOR', 'MARE_PAY_TO', 'MARE_STATE', 'MARE_DB_URL', 'MARE_DB_KEY', 'MARE_DB_SECRET', 'MARE_BASE_RPC', 'MARE_CATALOG_ID']) delete process.env[k];
globalThis.fetch = async () => new Response('not here', { status: 404, headers: { 'content-type': 'text/plain' } });
createRequire(import.meta.url)('node:dns').promises.lookup = async () => [{ address: '93.184.216.34', family: 4 }];
for (const k of ['error', 'warn', 'info']) console[k] = () => {};
let passed = 0, failed = 0;
const proof = async (name, fn) => { try { await fn(); passed++; console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 6).join('\n       ')}`); } };
const imp = (f) => import(pathToFileURL(join(ROOT, 'node', f)).href);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const { durableKv } = await imp('durable.mjs');
const { createFlow, memoryKv } = await imp('flow.mjs');
const { sessionsOf } = await imp('sessions.mjs');

const fakeStore = () => { const rows = new Map(); const s = { rows, gets: 0, puts: 0, fail: false,
  async get(ks) { s.gets++; if (s.fail) throw new Error('database away'); const o = {}; for (const k of ks) if (rows.has(k)) o[k] = structuredClone(rows.get(k)); return o; },
  async put(items) { s.puts++; if (s.fail) throw new Error('database away'); for (const x of items) { if (x.v == null) rows.delete(x.k); else rows.set(x.k, structuredClone(x.v)); } return items.length; } }; return s; };
const forgetful = () => { const m = new Map(); return { m, async get(k) { return m.has(k) ? structuredClone(m.get(k)) : null; }, async set(k, v) { m.set(k, structuredClone(v)); } }; };
const settle = async (kv) => { await sleep(15); await kv.settle(); };
const ids = (n, p = 'p') => Array.from({ length: n }, (_, i) => `${p}${i}`);
// the brain's own way of adding to its list (node/brain.mjs indexPath): read, change, write
const addToAll = async (kv, id) => { const cur = await kv.get('brain:all'); const l = Array.isArray(cur) ? cur : []; await kv.set('brain:all', l.includes(id) ? l : [...l, id].slice(-20000), 400 * 86400); };
// a node just restarted: its cache is empty, and the flood guard has no tokens left for this read
const restarted = (s, o = {}) => { const c = forgetful(); return { c, kv: durableKv(c, s, { asksPer10s: 0, ...o }) }; };

await proof('lists: a write built on an unanswered read joins the database\'s list; nothing of the 3,169 is lost', async () => {
  const s = fakeStore(); s.rows.set('brain:all', ids(3169));
  const { c, kv } = restarted(s);
  assert.equal(await kv.get('brain:all'), null);                          // the read did not come: the reader sees nothing
  await addToAll(kv, 'fresh1'); await addToAll(kv, 'fresh2'); await settle(kv);
  const db = s.rows.get('brain:all');
  assert.equal(db.length, 3171, `the database holds ${db.length}`);
  assert.deepEqual(db.slice(0, 3), ['p0', 'p1', 'p2']); assert.deepEqual(db.slice(-2), ['fresh1', 'fresh2']);
  assert.deepEqual(c.m.get('brain:all'), db);                             // the cache took the joined list over
  assert.equal((await kv.state()).unsure, 0);
});
await proof('lists: a word\'s list of paths keeps the paths it had', async () => {
  const s = fakeStore(); s.rows.set('brain:tok:boots', ['a', 'b', 'c']);
  const { kv } = restarted(s);
  const cur = await kv.get('brain:tok:boots'); const l = Array.isArray(cur) ? cur.filter((x) => x !== 'd') : []; l.push('d');
  await kv.set('brain:tok:boots', l.slice(-300), 400 * 86400); await settle(kv);
  assert.deepEqual(s.rows.get('brain:tok:boots'), ['a', 'b', 'c', 'd']);
});
await proof('records and counters: an unsure write keeps the database\'s value, and the cache takes it over', async () => {
  const s = fakeStore(); s.rows.set('brain:stats', { asks: 5000, walks: 900 }); s.rows.set('brain:p:x', { id: 'x', worked: 68, failed: 4 });
  const { c, kv } = restarted(s, { slowMs: 0 });
  assert.equal(await kv.get('brain:stats'), null); assert.equal(await kv.get('brain:p:x'), null);
  await kv.set('brain:stats', { asks: 1 }, 100); await kv.set('brain:p:x', { id: 'x', walks: 1 }, 100); await settle(kv);
  assert.deepEqual(s.rows.get('brain:stats'), { asks: 5000, walks: 900 }); assert.deepEqual(s.rows.get('brain:p:x'), { id: 'x', worked: 68, failed: 4 });
  assert.deepEqual(c.m.get('brain:stats'), { asks: 5000, walks: 900 });
});
await proof('new: a name the database does not hold is written as it came', async () => {
  const s = fakeStore();
  const { kv } = restarted(s);
  assert.equal(await kv.get('brain:p:new'), null);
  await kv.set('brain:p:new', { id: 'new', to: 'https://a.example' }, 100); await settle(kv);
  assert.deepEqual(s.rows.get('brain:p:new'), { id: 'new', to: 'https://a.example' });
});
await proof('away: while the database is away the join waits and writes nothing; when it is back the join happens', async () => {
  const s = fakeStore(); s.rows.set('brain:url:boots', ids(50));
  const c = forgetful(), kv = durableKv(c, s, { restMs: 60 });
  s.fail = true;
  assert.equal(await kv.get('brain:url:boots'), null);                    // the read failed
  await kv.set('brain:url:boots', ['late'], 400 * 86400); await settle(kv); // what a reader built on that nothing
  assert.equal(s.rows.get('brain:url:boots').length, 50);                 // nothing covered while away
  s.fail = false; await sleep(80); await kv.set('rl:x', 1, 10); await kv.get('brain:p:poke'); await settle(kv);
  assert.equal(s.rows.get('brain:url:boots').length, 51); assert.equal(s.rows.get('brain:url:boots').at(-1), 'late');
});
await proof('answered: after an answered read a write goes through as before, also a shorter list (the caps still work)', async () => {
  const s = fakeStore(); s.rows.set('brain:url:x', ids(50));
  const c = forgetful(), kv = durableKv(c, s);
  const l = await kv.get('brain:url:x'); assert.equal(l.length, 50);
  await kv.set('brain:url:x', [...l.slice(1), 'new'], 100); await settle(kv);
  assert.equal(s.rows.get('brain:url:x').length, 50); assert.equal(s.rows.get('brain:url:x')[0], 'p1');
  await kv.set('brain:url:x', ['only'], 100); await settle(kv);
  assert.deepEqual(s.rows.get('brain:url:x'), ['only']);
});
await proof('keep: keep() never copies an unsure value over the database', async () => {
  const s = fakeStore(); s.rows.set('brain:all', ids(10));
  const { c, kv } = restarted(s);
  await kv.get('brain:all'); await c.set('brain:all', ['x']);             // the cache holds something built on nothing
  const r = await kv.keep(['brain:all']);
  assert.equal(r.kept, 0); assert.equal(s.rows.get('brain:all').length, 10);
});

await proof('freshen: the list of all paths takes the database\'s full list back within the hour, without a restart', async () => {
  const s = fakeStore(); s.rows.set('brain:all', ids(5));
  const c = forgetful(), kv = durableKv(c, s, { freshMs: 0 });
  assert.equal((await kv.get('brain:all')).length, 5);                   // read once: cache and database agree
  s.rows.set('brain:all', ids(3169));                                       // a repair wrote the full list into the database
  await c.set('brain:all', [...ids(5), 'fresh1']);                          // the node laid one more meanwhile
  await kv.get('brain:all'); await sleep(20); await settle(kv);
  const cache = c.m.get('brain:all'), db = s.rows.get('brain:all');
  assert.equal(cache.length, 3170, `cache ${cache.length}`); assert.equal(cache.at(-1), 'fresh1'); assert.deepEqual(db, cache);
  const s2 = fakeStore(); s2.rows.set('brain:all', ids(3)); const c2 = forgetful(), kv2 = durableKv(c2, s2, { freshMs: 0 });
  await kv2.get('brain:all'); await c2.set('brain:all', ids(10)); await kv2.get('brain:all'); await sleep(20); await settle(kv2);
  assert.equal(c2.m.get('brain:all').length, 10);                           // never shortened by a shorter database list
});

await proof('repair stays: a path laid after a repair, from a cache that has not seen it, never shortens the database\'s list', async () => {
  const s = fakeStore(); s.rows.set('brain:all', ids(60));
  const c = forgetful(), kv = durableKv(c, s, { freshMs: 3_600_000 });
  await kv.get('brain:all');                                                // the node holds the short list (answered read)
  s.rows.set('brain:all', ids(3169));                                       // the repair in the database
  await addToAll(kv, 'laid-after'); await settle(kv);
  const db = s.rows.get('brain:all');
  assert.equal(db.length, 3170, `the database holds ${db.length}`); assert.equal(db.at(-1), 'laid-after');
});

await proof('words: a word\'s list of paths takes a repaired list back within the hour, and a write never undoes the repair', async () => {
  const s = fakeStore(); s.rows.set('brain:tok:boots', ['a', 'b']);
  const c = forgetful(), kv = durableKv(c, s, { freshMs: 0 });
  assert.deepEqual(await kv.get('brain:tok:boots'), ['a', 'b']);           // answered read: cache and database agree
  s.rows.set('brain:tok:boots', ['lost1', 'lost2', 'a', 'b']);              // the repair puts the lost paths back in the database
  await kv.get('brain:tok:boots'); await sleep(20); await settle(kv);
  assert.deepEqual(c.m.get('brain:tok:boots'), ['lost1', 'lost2', 'a', 'b'], 'the cache took the repair over');
  const s2 = fakeStore(); s2.rows.set('brain:tok:hike', ['a']);
  const c2 = forgetful(), kv2 = durableKv(c2, s2, { freshMs: 3_600_000 });
  const l = await kv2.get('brain:tok:hike');                                // the node holds the short list
  s2.rows.set('brain:tok:hike', ['lost1', 'a']);                            // the repair, not yet seen by the cache
  await kv2.set('brain:tok:hike', [...l, 'laid-after'], 400 * 86400); await settle(kv2);
  assert.deepEqual(s2.rows.get('brain:tok:hike'), ['lost1', 'a', 'laid-after']);
});
await proof('caps: a joined word\'s list keeps the newest 300 paths, the list of all paths 20,000', async () => {
  const s = fakeStore(); s.rows.set('brain:tok:x', ids(300, 'old'));
  const c = forgetful(), kv = durableKv(c, s, { freshMs: 3_600_000 });
  const l = await kv.get('brain:tok:x'); s.rows.set('brain:tok:x', [...ids(5, 'lost'), ...ids(300, 'old')].slice(-300));
  await kv.set('brain:tok:x', [...l.slice(1), 'new'], 400 * 86400); await settle(kv);
  const db = s.rows.get('brain:tok:x');
  assert.equal(db.length, 300, `a word's list holds ${db.length}`); assert.equal(db.at(-1), 'new'); assert.equal(db[0], 'old1');
});
await proof('keep: keep() joins a list with the database\'s list first and never shortens a repair', async () => {
  const s = fakeStore(); s.rows.set('brain:all', ids(60)); s.rows.set('brain:tok:boots', ['a']);
  const c = forgetful(), kv = durableKv(c, s, { freshMs: 3_600_000 });
  await kv.get('brain:all'); await kv.get('brain:tok:boots');               // answered reads: the node holds the short lists
  s.rows.set('brain:all', ids(3186)); s.rows.set('brain:tok:boots', ['lost1', 'a']);   // the repair in the database
  await c.set('brain:all', [...ids(60), 'laid-after']);
  const r = await kv.keep(['brain:all', 'brain:tok:boots', 'brain:p:none']);
  assert.equal(r.kept, 2);
  assert.equal(s.rows.get('brain:all').length, 3187, `the database holds ${s.rows.get('brain:all').length}`); assert.equal(s.rows.get('brain:all').at(-1), 'laid-after');
  assert.deepEqual(s.rows.get('brain:tok:boots'), ['lost1', 'a']);
});

// ---- the brain: a path in use stands on its lists again
const BASE = 'https://sea.test';
const fresh = () => { const kv = memoryKv(); return { kv, sea: createFlow({ kv, base: BASE, route: async () => [], entryOf: async () => null, log: () => {}, shop: null, shopAll: async () => [], profile: async () => null }) }; };
await proof('heal: a path walked or rated stands on the list of all paths and on its first word\'s list again', async () => {
  const { kv, sea } = fresh();
  const a = (await sea.layPath({ q: 'waterproof hiking boots', to: 'https://boots.test/p/storm', title: 'Storm boots' }, { ip: '198.51.100.9' })).path;
  const b = (await sea.layPath({ q: 'trail running shoes', to: 'https://shoes.test/p/ridge', title: 'Ridge shoes' }, { ip: '198.51.100.9' })).path;
  const pa = await kv.get(`brain:p:${a.id}`), t0 = pa.toks[0];
  assert.ok((await kv.get('brain:all')).includes(a.id));
  await kv.set('brain:all', [b.id]); await kv.set(`brain:tok:${t0}`, []);  // what the night left
  await sea.walk(a.id, {}, { ip: '203.0.113.5' });
  assert.ok((await kv.get('brain:all')).includes(a.id), 'walked: on the list of all paths again');
  assert.ok((await kv.get(`brain:tok:${t0}`)).includes(a.id), 'walked: on its first word\'s list again');
  await kv.set('brain:all', [b.id]);
  await sea.ratePath({ path: a.id, worked: 1 }, { ip: '203.0.113.6' });
  assert.ok((await kv.get('brain:all')).includes(a.id), 'rated: on the list again');
  assert.equal((await sea.brainStats()).pathways, 2);
});
await proof('tasks: /sessions.json does not say the brain\'s count runs "since it began", and keeps tasks apart', () => {
  const j = sessionsOf({ work: { today: 3, yesterday: 4, hostedToday: 0, best: null, ladder: [], days: [], families: {}, doors: {} }, brain: { questions: 27 } }, BASE);
  assert.ok(!/since it began/.test(j.tasks.what)); assert.match(j.tasks.what, /never added to sessions/); assert.equal(j.tasks.brain_questions, 27); assert.equal(j.today, 3);
});

let caught = 0, missed = 0;
if (!process.argv.includes('--no-controls')) {
  console.log('\nnegative controls: each rule broken in a copy, the proof must fail there');
  const CONTROLS = [
    ['an unanswered read is not unsure', 'node/durable.mjs', 'if (v === SKIP) { doubt(k); return null; }', 'if (v === SKIP) { return null; }'],
    ['a failed read is not unsure', 'node/durable.mjs', 'let v; try { v = await ask(k); } catch (e) { doubt(k); await failed(e); return null; }', 'let v; try { v = await ask(k); } catch (e) { await failed(e); return null; }'],
    ['an unsure write covers the database', 'node/durable.mjs', 'write(k, v, ttl, unsure.has(k) || FRESH.test(k));', 'write(k, v, ttl, FRESH.test(k));'],
    ['lists replaced instead of joined', 'node/durable.mjs', 'return [...db, ...v.filter((x) => !has.has(JSON.stringify(x)))]; }', 'return v; }'],
    ['records taken from the cache', 'node/durable.mjs', '  return db;\n}', '  return v;\n}'],
    ['the list of all paths never freshened', 'node/durable.mjs', 'hold(freshen(k).catch(() => 0)); }', '}'],
    ['the list of all paths written over a repair', 'node/durable.mjs', 'write(k, v, ttl, unsure.has(k) || FRESH.test(k));', 'write(k, v, ttl, unsure.has(k));'],
    ['keep() copies unsure values', 'node/durable.mjs', '.filter((k) => KEPT.test(k) && !unsure.has(k))', '.filter((k) => KEPT.test(k))'],
    ['the words\' lists not kept fresh', 'node/durable.mjs', 'const FRESH = /^brain:(all$|tok:)/;', 'const FRESH = /^brain:all$/;'],
    ['a joined word\'s list not capped', 'node/durable.mjs', "export const capOf = (k) => (k === 'brain:all' ? 20000 : 300);", 'export const capOf = () => 20000;'],
    ['keep() copies a short list over a repair', 'node/durable.mjs', 'for (const x of lists) x.v = keptJoin(db[x.k], x.v).slice(-capOf(x.k)); }', '}'],
    ['no healing on a walk', 'node/brain.mjs', '        try { await heal(p); } catch { /* the walk stands without it */ }', ''],
    ['no healing of the first word', 'node/brain.mjs', 'if (t && !(Array.isArray(l) && l.includes(p.id))) { await indexPath(p); n++; }', ''],
    ['the count said to run since it began', 'node/sessions.mjs', "since its count last began (the count can begin again after a loss of the long memory; a session", "since it began (a session"],
  ];
  for (const [name, f, from, to] of CONTROLS) {
    const d2 = mkdtempSync(join(tmpdir(), 'mare-longmemory-ctl-'));
    try {
      cpSync(ROOT, d2, { recursive: true, filter: (src) => !/[\\/](\.git|node_modules|data)([\\/]|$)/.test(src) });
      if (existsSync(join(ROOT, 'node_modules'))) symlinkSync(join(ROOT, 'node_modules'), join(d2, 'node_modules'), 'dir');
      const fp = join(d2, f), txt = readFileSync(fp, 'utf8');
      if (!txt.includes(from)) { missed++; console.log(`  FAIL control "${name}": the line to break is gone from ${f}; the control needs updating`); continue; }
      writeFileSync(fp, txt.replace(from, to));
      const r = spawnSync(process.execPath, [join(d2, 'tools/longmemory-proof.mjs'), '--no-controls'], { encoding: 'utf8', timeout: 240_000 });
      const out = `${r.stdout}${r.stderr}`, broke = (out.match(/\n  FAIL /g) || []).length + (/^  FAIL /.test(out) ? 1 : 0);
      if (r.status !== 0 && broke > 0) { caught++; console.log(`  ok   caught: ${name} (${broke} proof${broke === 1 ? '' : 's'} failed)`); }
      else { missed++; console.log(`  FAIL control "${name}" was not caught (exit ${r.status})`); }
    } finally { try { rmSync(d2, { recursive: true, force: true }); } catch {} }
  }
  console.log(`${caught} of ${CONTROLS.length} controls caught`);
}
console.log(`\n${passed} proofs held, ${failed} failed`);
process.exit(failed || missed ? 1 : 0);
