// Mare Liberum · proof of meaning without a model (node/sense.mjs; G-17), of private minds that only their key can read (node/mindseal.mjs) and of
// taking them along and deleting them (OMEGA-05), since 3.250
//   ways       the second voice finds ways the words miss, on 48 other wordings; nothing wrong, nothing for lookalikes; where words fit, nothing changes
//   memory     a note is found by a question in other words more often than before, on a set of forty written after the last change
//   sealed     the store and the database hold no word of a note; another key, a changed byte: nothing; an old plain record is read and sealed
//   yours      export and import give the same mind; deleted means gone from memory, cache and database; no mind sees another
// Negative controls at the end. No network. node tools/sense-proof.mjs [--no-controls]
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { proof, say, finish, noNetwork, nodeOf, clock, ROOT } from './omega-kit.mjs';
noNetwork(); const time = clock(); const { rank, stem, alike, siblings, termsOf } = await import('../node/sense.mjs'), { seal, open } = await import('../node/mindseal.mjs'), { durableKv } = await import('../node/durable.mjs'), { memoryKv } = await import('../node/flow.mjs');
const J = (f) => JSON.parse(readFileSync(join(ROOT, 'config/known', f), 'utf8')), S = J('sense-set.json'), MEM = J('memory-bench.json'), goals = ['sonar-bench.json', 'sonar-bench-2.json'].flatMap((f) => JSON.parse(readFileSync(join(ROOT, 'config', f), 'utf8')).goals.map((g) => g.goal));

say('the parts');
await proof('endings, meanings in four languages, typing errors, compounds; and numbers are never merely alike', () => { assert.equal(stem('Rechnungen'), stem('Rechnung')); assert.equal(stem('invoices'), stem('invoice')); const near = (a, b) => rank(a, [b], { least: 0 })[0].s; assert.ok(near('Rechnung', 'invoice') > 0.79); assert.ok(near('facture', 'invoice') > 0.79); assert.ok(near('adress', 'address') > 0.4); assert.ok(near('Schuhgröße', 'shoe size') > 0.5); assert.ok(near('training', 'train ticket') < near('training', 'sport day')); assert.equal(alike('postgres15', 'postgres16'), 0); assert.ok(near('invoice', 'dog') < 0.1); assert.ok(siblings('photo').includes('image')); assert.deepEqual(rank('', ['x']), []); assert.ok(termsOf('a the of').length === 0); });

say('ways');
const n = await nodeOf(), lay = async (g) => (await n.ask(`/lay?q=${encodeURIComponent(g)}&to=${encodeURIComponent(`https://p${goals.indexOf(g)}.example/x`)}`, { ip: `198.18.${goals.indexOf(g) >> 6}.${goals.indexOf(g) & 63}` })).j?.path;
const laid = new Map(); for (const g of goals) { const p = await lay(g).catch(() => null); if (p) laid.set(p.id, g); }
await proof(`of ${S.pairs.length} other wordings the two voices find at least 13 and none leads astray; ${S.not.length} lookalikes get nothing`, async () => {
  const find = (q) => n.db.flow.findPaths(q, 3); let right = 0; const wrong = []; for (const [g, q] of S.pairs) { const l = await find(q); if (l.some((p) => laid.get(p.id) === g || p.task === g)) right++; else if (l.length) wrong.push(`${q} → ${l[0].task}`); } assert.deepEqual(wrong, []); assert.ok(right >= 13, String(right)); for (const q of S.not) assert.deepEqual((await find(q)).map((p) => p.task), [], q); say(`       ${right} of ${S.pairs.length}`);
});
await proof('where the words fit, the second voice is not asked: the same ways in the same order', async () => { const l = await n.db.flow.findPaths('remove the background of a photo', 8); assert.equal(l[0].task, 'remove the background of a photo'); assert.equal(l.length, 1); });

say('memory');
await proof('forty questions in other words: the note stands among the first five for at least 25, where the words alone found 20', () => { const T = MEM.items2.map((x) => x[0]); let r = 0; MEM.items2.forEach(([, q], i) => { if (rank(q, T, { least: 0.05 }).slice(0, 5).some((x) => x.i === i)) r++; }); assert.ok(r >= 25, String(r)); say(`       ${r} of ${T.length}`); });
const get = (p, o) => n.ask(p, o), fresh = async () => (await get('/m/new', { ip: `192.0.2.${++fresh.n}` })).j.mind.split('/m/')[1]; fresh.n = 0;
await proof('through the door: found by meaning; a replaced note and one past its day stay out of the answer and in the mind', async () => {
  const k = await fresh(), add = (s) => get(`/m/${k}/add?${new URLSearchParams(s)}`); const a = (await add({ note: 'The office is in Venloer Str. 12', kind: 'fact' })).j.kept; await add({ note: 'Anna is allergic to nuts' }); await add({ note: 'The invoice for Meyer is open', until: '2020-01-01' }); const b = (await add({ note: 'The office moved to Aachener Str. 5', replaces: a.id })).j.kept; assert.equal(b.replaces, a.id);
  assert.equal((await get(`/m/${k}?q=Büro+Adresse`)).j.notes?.length ?? 0, 0, 'office is no word of the table: honest'); assert.match((await get(`/m/${k}?q=allergie`)).j.notes[0].text, /Anna/); const all = (await get(`/m/${k}`)).j; assert.deepEqual(all.notes.map((x) => x.text.slice(0, 16)), ['The office moved', 'Anna is allergic']); assert.equal((await get(`/m/${k}?all=1`)).j.notes.length, 4); assert.deepEqual(Object.keys(all.notes[1]).sort(), ['at', 'id', 'text']);
});

say('sealed');
await proof('no word of a note stands in the store; the wrong key and a changed byte open nothing', async () => { const k = await fresh(); await get(`/m/${k}/add?note=${encodeURIComponent('the merger with Contoso is secret')}`); let dump = ''; for (const x of n.cfg.kv.keys('mind:')) dump += `${x} ${JSON.stringify(await n.cfg.kv.get(x))}\n`; assert.doesNotMatch(dump, /Contoso|merger/); assert.ok(!dump.includes(k)); assert.match((await get(`/m/${k}`)).x, /Contoso/); const s = seal(k, [{ id: '1', text: 'x' }]); assert.deepEqual(open(k, s), [{ id: '1', text: 'x' }]); assert.throws(() => open(`${k.slice(0, -1)}${k.endsWith('0') ? '1' : '0'}`, s)); assert.throws(() => open(k, s.slice(0, -2) + (s.endsWith('AA') ? 'BB' : 'AA'))); assert.notEqual(seal(k, []), seal(k, [])); });
await proof('an old plain record is read as before and sealed with its next note; what an older node wrote beside a seal is not lost', async () => { const k = await fresh(), { createHash } = await import('node:crypto'), at = `mind:${createHash('sha256').update(`mind|${k}`).digest('hex').slice(0, 32)}`; await n.cfg.kv.set(at, { at: '2026-11-01T00:00:00Z', notes: [{ id: 'aaaaaaaa', text: 'an old plain note', at: '2026-11-01T00:00:00Z' }] }); assert.equal((await get(`/m/${k}`)).j.notes[0].text, 'an old plain note'); await get(`/m/${k}/add?note=second`); const r = await n.cfg.kv.get(at); assert.deepEqual(r.notes, []); assert.ok(r.sealed); assert.equal((await get(`/m/${k}`)).j.count, 2); await n.cfg.kv.set(at, { ...r, notes: [{ id: 'bbbbbbbb', text: 'from an older node', at: '2026-12-23T00:00:00Z' }] }); assert.equal((await get(`/m/${k}`)).j.count, 3); await get(`/m/${k}/add?note=fourth`); assert.equal((await get(`/m/${k}`)).j.count, 4); });

say('yours');
await proof('exported and put into another mind it is the same; twice changes nothing; nobody reads the mind of another', async () => { const a = await fresh(), b = await fresh(); for (const t of ['one', 'two', 'three']) { await get(`/m/${a}/add?note=${t}&tag=x`); time.tick(1000); } const e = (await get(`/m/${a}/export`)).j; assert.equal(e.format, 'mare.mind/1'); assert.equal(e.count, 3); assert.equal((await get(`/m/${b}`)).j.count, 0); const put = () => get(`/m/${b}/import`, { method: 'POST', body: e }); assert.equal((await put()).j.taken, 3); assert.equal((await put()).j.taken, 0); assert.deepEqual((await get(`/m/${b}`)).j.notes, (await get(`/m/${a}`)).j.notes); assert.equal((await get(`/m/${b}/import`, { method: 'POST', body: { notes: 'x' } })).s, 400); assert.equal((await get('/m/ffffffffffffffffffffffffffffffff')).s, 404); });
await proof('delete asks once, then the mind is gone from the cache and the database, for reading, adding and searching', async () => {
  const rows = new Map(), store = { async get(ks) { return Object.fromEntries(ks.filter((k) => rows.has(k)).map((k) => [k, rows.get(k)])); }, async put(items) { for (const { k, v } of items) if (v == null) rows.delete(k); else rows.set(k, structuredClone(v)); return items.length; } }, kv = durableKv(memoryKv(), store), m = await nodeOf({ cfg: { kv } }); const k = (await m.ask('/m/new')).j.mind.split('/m/')[1]; await m.ask(`/m/${k}/add?note=remember+me`); await kv.settle(); const mine = () => [...rows.keys()].filter((x) => x.startsWith('mind:')); assert.equal(mine().length, 1); assert.doesNotMatch(JSON.stringify([...rows]), /remember me/);
  const ask = (await m.ask(`/m/${k}/delete`)).j; assert.equal(ask.deleted, false); assert.equal(ask.holds, 1); assert.equal((await m.ask(`/m/${k}`)).s, 200); const bot = await m.ask(`/m/${k}/delete?confirm=delete`, { ua: 'GPTBot/1.2' }); assert.equal(bot.s, 403); assert.equal((await m.ask(`/m/${k}/delete?confirm=delete`)).j.deleted, true); await kv.settle(); assert.equal(mine().length, 0); for (const p of ['', '/add?note=x', '/export', '?q=remember']) assert.equal((await m.ask(`/m/${k}${p}`)).s, 404, p);
});

await finish('sense-proof.mjs', [
  ['the notes lie open', 'node/mindseal.mjs', "notes: [], sealed: seal(key, notes)", 'notes'],
  ['the second voice names what is only near', 'node/brain.mjs', 'near: 0.6 }', 'near: 0.2 }'],
  ['a deleted mind stays in the database', 'node/brain.mjs', "if (typeof kv.del === 'function') await kv.del(k); else await kv.set(k, null, 60); return", 'return'],
  ['crawlers may delete', 'node/brain.mjs', "async mindDelete(key, a = {}, ctx) {\n      if (ctx?.readOnly) throw", 'async mindDelete(key, a = {}, ctx) {\n      if (false) throw'],
  ['a replaced note is told as true', 'node/brain.mjs', 'all.filter((n) => !n.replaced_by && ', 'all.filter((n) => '],
]);
