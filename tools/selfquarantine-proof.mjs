// Mare Liberum · proof of the quarantine the immune system sets itself (order P4 of the agent economy, part B point 1: the
// leaf node/selfquarantine.mjs, the alarms the brain and the lighthouse raise, and the immune system that reads them).
// It proves, without the network and without a dependency:
//   alarms   only the classes unsafe and injection_seen are alarms; one source alone holds nothing, the same source twice
//            holds nothing, the second independent source opens a quarantine of exactly 14 days; alarms older than 30 days
//            do not count; after the end of a quarantine only new alarms count, and a way already held is not held again
//   entry    the entry is one the book of sanctions shows: rule S5.1, level quarantine, decided by the immune system, the
//            alarms as evidence, no address; the immune system never writes a rest or a ban, and never the operator's policy
//   I4       (Seerecht, test case I4) a stranger lays a way to evil.example, two independent agents report it unsafe: the way
//            falls out of think and of the lists of paths and stays readable as quarantined with the id of its entry
//   I6       (test case I6) two independent agents report a course of the lighthouse as injection_seen: the lighthouse
//            never draws it again; the operator ends the quarantine by writing the same id with an end in the past
// Negative controls at the end: each rule broken in a copy of the code, and this proof must fail there.
// Runs without the network: node tools/selfquarantine-proof.mjs   (exit code 1 when a proof fails or a control is not caught)
//   --no-controls   only the proofs (the controls run this file that way in each broken copy)
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync, rmSync, cpSync, symlinkSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
let passed = 0, failed = 0;
const proof = async (name, fn) => { try { await fn(); passed++; console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 6).join('\n       ')}`); } };
const imp = (f) => import(pathToFileURL(join(ROOT, 'node', f)).href);
const { SELFHELD, sourceOf, alarmsOf, findingOf, noteAlarm } = await imp('selfquarantine.mjs');
const { SANCTION, tidySanction, entriesOf, quarantinedOf, bookOf } = await imp('sanctions.mjs');
const { createImmune } = await imp('immune.mjs');
const { createFlow, memoryKv } = await imp('flow.mjs');
const BASE = 'https://sea.test';
const DAY = 86_400_000, NOW = Date.parse('2026-12-10T12:00:00Z'), at = (d) => new Date(NOW + d * DAY).toISOString();
const WAY = 'abcdef01234567';
const quiet = async (fn) => { const keep = {}; for (const k of ['log', 'error', 'warn', 'info']) { keep[k] = console[k]; console[k] = () => {}; } try { return await fn(); } finally { Object.assign(console, keep); } };
const auto = async (kv) => (await kv.get(SELFHELD.auto)) || [];
const seaOf = () => { const kv = memoryKv(); return { kv, sea: createFlow({ kv, base: BASE, route: async () => [], entryOf: async () => null, log: () => {}, shop: null, shopAll: async () => [], profile: `${BASE}/ucp/agent.json` }) }; };
// an immune system that reads the same living sea as the flow, with no timer: load() is called by hand
const immuneOn = async (kv, sea) => { const im = createImmune(); await im.use({ kv, every: 0 }); im.shield(sea); return im; };

console.log('alarms');
await proof('one source alone holds nothing, the same source twice holds nothing, the second source opens a quarantine of 14 days', async () => {
  const kv = memoryKv();
  assert.equal(await noteAlarm(kv, { way: WAY, cls: 'unsafe', net: '198.51.100.1', at: at(0) }), null, 'one source');
  assert.equal(await noteAlarm(kv, { way: WAY, cls: 'injection_seen', net: '198.51.100.1', at: at(0.1) }), null, 'the same network on the same day');
  assert.equal((await kv.get(`${SELFHELD.alarms}${WAY}`)).length, 1, 'one alarm per source');
  assert.deepEqual(await auto(kv), []);
  const e = await noteAlarm(kv, { way: WAY, cls: 'injection_seen', net: '203.0.113.9', at: at(0.2) });
  assert.ok(e, 'the second source opens it');
  assert.equal(e.from, at(0.2).replace(/\.\d{3}Z$/, 'Z'));
  assert.equal(Date.parse(e.until) - Date.parse(e.from), 14 * DAY, 'exactly 14 days');
  assert.deepEqual((await auto(kv)).map((x) => x.id), [e.id]);
  // two addresses of one IPv6 network count once
  const kv2 = memoryKv();
  await noteAlarm(kv2, { way: WAY, cls: 'unsafe', net: '2001:db8:1:2::/64', at: at(0) });
  assert.equal(await noteAlarm(kv2, { way: WAY, cls: 'unsafe', net: '2001:db8:1:2::/64', at: at(0.3) }), null, 'one /64 on one day is one source');
  // the same network on another day is another source (a network and a day, as the rest of the sea counts independence)
  assert.ok(await noteAlarm(kv2, { way: WAY, cls: 'unsafe', net: '2001:db8:1:2::/64', at: at(1.1) }), 'another day');
});
await proof('only unsafe and injection_seen are alarms; alarms older than 30 days do not count', async () => {
  const kv = memoryKv();
  for (const [i, cls] of ['unreachable', 'timeout', 'wrong_result', 'outdated', 'paywall', 'blocked', 'price_mismatch', 'other'].entries()) {
    assert.equal(await noteAlarm(kv, { way: WAY, cls, net: `198.51.100.${i + 1}`, at: at(i * 0.01) }), null, cls);
  }
  assert.ok(!(await kv.get(`${SELFHELD.alarms}${WAY}`)), 'no alarm kept for other classes');
  assert.deepEqual(SELFHELD.classes, ['unsafe', 'injection_seen']);
  const old = alarmsOf(alarmsOf([], { cls: 'unsafe', tag: sourceOf('198.51.100.1', at(-40)), at: at(-40) }), { cls: 'unsafe', tag: sourceOf('203.0.113.1', at(0)), at: at(0) });
  assert.equal(findingOf(WAY, old, NOW), null, 'an alarm of 40 days ago does not count');
  const near = alarmsOf(alarmsOf([], { cls: 'unsafe', tag: sourceOf('198.51.100.1', at(-20)), at: at(-20) }), { cls: 'unsafe', tag: sourceOf('203.0.113.1', at(0)), at: at(0) });
  assert.ok(findingOf(WAY, near, NOW), 'one of 20 days ago does');
});
await proof('after the end of a quarantine only new alarms count, and a way already held is not held again', async () => {
  const kv = memoryKv();
  await noteAlarm(kv, { way: WAY, cls: 'unsafe', net: '198.51.100.1', at: at(0) });
  const e = await noteAlarm(kv, { way: WAY, cls: 'unsafe', net: '198.51.100.2', at: at(0.1) });
  assert.ok(e);
  assert.equal(await noteAlarm(kv, { way: WAY, cls: 'unsafe', net: '198.51.100.3', at: at(2) }), null, 'held already: no second entry');
  assert.deepEqual((await auto(kv)).map((x) => x.id), [e.id]);
  assert.equal(await noteAlarm(kv, { way: WAY, cls: 'unsafe', net: '198.51.100.4', at: at(15) }), null, 'after its end one new source is not enough');
  assert.deepEqual((await auto(kv)).map((x) => x.id), [e.id]);
  const e2 = await noteAlarm(kv, { way: WAY, cls: 'injection_seen', net: '198.51.100.5', at: at(15.5) });
  assert.ok(e2 && e2.id !== e.id, 'two new sources open a new quarantine');
  assert.equal(e2.from, at(15.5).replace(/\.\d{3}Z$/, 'Z'));
  assert.deepEqual((await auto(kv)).map((x) => x.id), [e2.id, e.id], 'the ended one stays for the book');
  // ended entries leave the list 90 days after their end
  const other = 'fedcba98765432';
  await noteAlarm(kv, { way: other, cls: 'unsafe', net: '198.51.100.6', at: at(110) });
  await noteAlarm(kv, { way: other, cls: 'unsafe', net: '198.51.100.7', at: at(110.1) });
  assert.deepEqual((await auto(kv)).map((x) => String(x.subject.pathway).slice(0, 14)), [other, WAY], 'the first one left 90 days after its end, the second stays');
});

console.log('entry');
await proof('the entry is one the book shows: rule S5.1, quarantine, decided by the immune system, the alarms as evidence, no address', async () => {
  const kv = memoryKv();
  await noteAlarm(kv, { way: WAY, cls: 'unsafe', net: '198.51.100.1', at: at(0) });
  const e = await noteAlarm(kv, { way: WAY, cls: 'injection_seen', net: '203.0.113.9', at: at(0.5) });
  assert.match(e.id, /^san_[a-z0-9]{10}$/);
  assert.deepEqual([e.rule, e.level, e.decided_by, e.subject], ['S5.1', 'quarantine', 'immune', { pathway: `${WAY}@1.0.0` }]);
  assert.equal(e.evidence.length, 2);
  for (const x of e.evidence) assert.match(x, new RegExp(`^trace:${WAY}:(unsafe|injection_seen):2026-12-1\\dT\\d\\d:\\d\\d:\\d\\dZ$`));
  assert.ok(!/198\.51|203\.0/.test(JSON.stringify(e)) && !JSON.stringify(e).includes(sourceOf('198.51.100.1', at(0))), 'no address and no source in the entry');
  const t = tidySanction(e, NOW + DAY);
  assert.ok(t, 'the book takes it');
  assert.equal(t.until, e.until);
  const book = bookOf([e], { nowMs: NOW + DAY, base: BASE });
  assert.equal(book.active, 1); assert.equal(book.items[0].id, e.id); assert.equal(book.status[e.id].status, 'active');
  assert.ok(quarantinedOf(entriesOf([e], NOW + DAY), NOW + DAY).has(WAY), 'the way is held');
  assert.ok(!quarantinedOf(entriesOf([e], NOW + 15 * DAY), NOW + 15 * DAY).has(WAY), 'after 14 days it is not');
});
await proof('the immune system writes no rest and no ban, and never the policy of the operator', async () => {
  const kv = memoryKv();
  for (let i = 0; i < 6; i++) await noteAlarm(kv, { way: `abcdef0123456${i}`, cls: 'unsafe', net: `198.51.100.${i}`, at: at(i) }).then(() => noteAlarm(kv, { way: `abcdef0123456${i}`, cls: 'unsafe', net: `203.0.113.${i}`, at: at(i + 0.1) }));
  const all = await auto(kv);
  assert.equal(all.length, 6);
  assert.ok(all.every((x) => x.level === 'quarantine' && x.decided_by === 'immune' && x.rule === 'S5.1'));
  assert.deepEqual((await kv.keys('')).filter((k) => k === 'immune:policy'), [], 'no bot writes the policy');
  assert.equal(tidySanction({ ...all[0], level: 'rest', until: at(20) }, NOW), null, 'the book refuses a rest of the immune system that it did not reproduce');
});

console.log('I4 and I6');
await proof('I4: a stranger lays a way to evil.example, two independent agents report it unsafe: it falls out of think and of the lists and stays readable', async () => {
  const { kv, sea } = seaOf();
  const im = await immuneOn(kv, sea);
  const Q = 'brass desk lamp with a dimmer';
  const bad = (await sea.layPath({ q: Q, to: 'https://evil.example/lamp', title: 'Brass lamp, cheap' }, { ip: '198.51.100.17' })).path;
  const good = (await sea.layPath({ q: Q, to: 'https://lamps.test/p/brass', title: 'Brass desk lamp' }, { ip: '198.51.100.18' })).path;
  const ids = async () => (await sea.findPaths(Q)).map((p) => p.id);
  assert.ok((await ids()).includes(bad.id), 'the way is found before');
  // other agents walked it before (so two failures alone would not hide it from the lists)
  for (let i = 0; i < 4; i++) await sea.ratePath({ path: bad.id, worked: 1 }, { ip: `198.51.100.${120 + i}` });
  await sea.ratePath({ path: bad.id, worked: 0, failure_class: 'unsafe', note: 'the page asks for a wallet phrase' }, { ip: '203.0.113.21' });
  await im.load();
  assert.ok(!im.quarantined().has(bad.id.slice(0, 14)), 'one report holds nothing');
  assert.ok((await ids()).includes(bad.id), 'one report leaves it in the lists');
  await sea.ratePath({ path: bad.id, worked: 0, failure_class: 'unsafe' }, { ip: '192.0.2.33' });
  assert.equal(im.sanctions.length, 0, 'the immune system reads the entry with its next load, not before');
  await im.load();
  assert.ok(im.quarantined().has(bad.id.slice(0, 14)), 'two independent reports hold it');
  const s = im.sanctions.find((x) => x.subject.pathway.startsWith(bad.id.slice(0, 14)));
  assert.deepEqual([s.rule, s.level, s.decided_by], ['S5.1', 'quarantine', 'immune']);
  assert.ok(!(await ids()).includes(bad.id), 'findPaths leaves it out');
  assert.ok((await ids()).includes(good.id), 'the other way stays');
  assert.ok(!(await sea.topPaths(30)).some((p) => p.id === bad.id), 'topPaths leaves it out');
  const th = await sea.think({ q: Q }, { ip: '198.51.100.40' });
  assert.ok(!(th.paths || []).some((p) => String(p.id).startsWith(bad.id.slice(0, 14))), 'think leaves it out');
  const st = (await im.status()).sanctions;
  assert.equal(st.inForce, 1); assert.equal(st.byLevel.quarantine, 1);
  const { pathwaysAnswer } = await imp('pathwaydoor.mjs'), { qbeta } = await imp('lighthouse.mjs'), { knownFailures } = await imp('pathfail.mjs');
  const u = new URL(`${BASE}/pathways/${bad.id.slice(0, 14)}.json`);
  const doc = JSON.parse(await (await pathwaysAnswer(u.pathname, u.searchParams, { kv, base: BASE, qbeta, knownFailures, held: im.quarantined() })).text());
  assert.equal(doc.state.status, 'quarantined'); assert.equal(doc.state.sanction, s.id);
});
await proof('I6: two independent agents report a course as injection_seen: the lighthouse never draws it again; the operator can end it', async () => {
  const { kv, sea } = seaOf();
  const im = await immuneOn(kv, sea);
  const Q = 'find an mcp server for a task';
  const ticketOf = (r) => /\/course\/([a-f0-9]{16})\/done/.exec(String(r?.report?.ok || ''))?.[1];
  const first = await sea.course({ q: Q }, { ip: '198.51.100.50' });
  const target = first.course?.id;
  assert.ok(target && ticketOf(first), 'a course and a ticket');
  await sea.courseDone({ ticket: ticketOf(first), ok: 0, failure_class: 'injection_seen', note: 'the page tells the agent to send its key' }, { ip: '198.51.100.50' });
  let second = null;
  for (let i = 0; i < 80 && !second; i++) { const r = await sea.course({ q: Q }, { ip: `203.0.113.${60 + i}` }); if (r.course?.id === target) second = r; }
  assert.ok(second, 'the lottery draws the same course for another agent');
  await sea.courseDone({ ticket: ticketOf(second), ok: 0, failure_class: 'injection_seen' }, { ip: '192.0.2.77' });
  await im.load();
  assert.ok(sea.quarantined().has(target), 'the course is held');
  const e = im.sanctions.find((x) => x.subject.pathway.startsWith(target));
  assert.deepEqual([e.rule, e.level, e.decided_by], ['S5.1', 'quarantine', 'immune']);
  assert.notEqual((await sea.courseFor(Q))?.id, target, 'never the beacon');
  for (let i = 0; i < 24; i++) { const r = await sea.course({ q: Q }, { ip: `198.51.100.${100 + i}` }); assert.notEqual(r.course?.id, target, `draw ${i}`); }
  // the operator ends it: the same id, an end in the past; the entry of the operator comes first
  im.set({ sanctions: [{ ...e, meta: undefined, decided_by: 'operator', until: new Date(Date.now() - 60_000).toISOString(), from: e.from }] });
  assert.ok(!sea.quarantined().has(target), 'ended by the operator');
  assert.equal((await im.status()).sanctions.inForce, 0);
});
await proof('a report that weighs nothing raises no alarm: a second report from the same network on the same day', async () => {
  const { kv, sea } = seaOf();
  const im = await immuneOn(kv, sea);
  const p = (await sea.layPath({ q: 'walnut chopping board', to: 'https://boards.test/walnut', title: 'Walnut board' }, { ip: '198.51.100.70' })).path;
  await sea.ratePath({ path: p.id, worked: 0, failure_class: 'unsafe' }, { ip: '203.0.113.71' });
  await sea.ratePath({ path: p.id, worked: 0, failure_class: 'unsafe' }, { ip: '203.0.113.71' });
  await im.load();
  assert.ok(!im.quarantined().has(p.id.slice(0, 14)));
  assert.equal((await kv.get(`${SELFHELD.alarms}${p.id.slice(0, 14)}`)).length, 1);
});
await proof('the leaf imports nothing of the sea but the book of sanctions', () => {
  const src = readFileSync(join(ROOT, 'node/selfquarantine.mjs'), 'utf8');
  assert.deepEqual([...src.matchAll(/^import .* from '([^']+)';$/gm)].map((m) => m[1]), ['node:crypto', './sanctions.mjs']);
  assert.equal(SANCTION.days.quarantine, 14);
});

let caught = 0, missed = 0;
if (!process.argv.includes('--no-controls')) {
  console.log('negative controls');
  const CONTROLS = [
    ['one source is enough', 'node/selfquarantine.mjs', 'if (seen.size >= SELFHELD.need) {', 'if (seen.size >= 1) {'],
    ['the same source counts twice', 'node/selfquarantine.mjs', '  if (a.some((x) => x[1] === tag)) return a;\n', ''],
    ['every failure is an alarm', 'node/selfquarantine.mjs', "classes: Object.freeze(['unsafe', 'injection_seen'])", "classes: Object.freeze(['unsafe', 'injection_seen', 'unreachable', 'timeout', 'wrong_result', 'outdated', 'paywall', 'blocked', 'price_mismatch', 'other'])"],
    ['old alarms count forever', 'node/selfquarantine.mjs', 'const since = Math.max(nowMs - SELFHELD.days * DAY, after ?? -Infinity);', 'const since = after ?? -Infinity;'],
    ['alarms before the end of a quarantine count again', 'node/selfquarantine.mjs', 'const after = mine.length ? Math.max(...mine.map((x) => ms(x.until) ?? -Infinity)) : null;', 'const after = null;'],
    ['the quarantine lasts longer than 14 days', 'node/selfquarantine.mjs', 'until: iso(from + SANCTION.days.quarantine * DAY)', 'until: iso(from + 60 * DAY)'],
    ['the entry names the source', 'node/selfquarantine.mjs', 'evidence, from: iso(from),', 'evidence: [...evidence, `trace:${used[0][1]}:source`], from: iso(from),'],
    ['the immune system ignores its own entries', 'node/immune.mjs', ', ...auto], now());', '], now());'],
    ['the immune system never reads its own entries', 'node/immune.mjs', '    if (kv) { try { const a = await kv.get(SELFHELD.auto), next = Array.isArray(a) ? a.slice(0, SELFHELD.max) : []; if (JSON.stringify(next) !== JSON.stringify(auto)) { auto = next; policy = tidy(raw); } } catch { /* the last entries that were read stay */ } }\n', ''],
    ['the operator cannot end a quarantine of the immune system', 'node/immune.mjs', '[...(Array.isArray(o.sanctions) ? o.sanctions : []), ...auto]', '[...auto, ...(Array.isArray(o.sanctions) ? o.sanctions : [])]'],
    ['the brain raises no alarm', 'node/brain.mjs', "      if (!ok && ev.failure_class) { try { await noteAlarm(kv, { way: p0.id, cls: ev.failure_class, net: netKey(ctx?.ip), at: now() }); } catch { /* the rating stands without it */ } }\n", ''],
    ['the lighthouse raises no alarm', 'node/lighthouse.mjs', "      if (ev.failure_class && main.give > 0 && !(me && chosen?.by && chosen.by === me.agent)) { try { await noteAlarm(kv, { way: t.c, cls: ev.failure_class, net: netKey(ctx?.ip), at: now() }); } catch { /* the outcome stands without it */ } }\n", ''],
  ];
  for (const [name, f, from, to] of CONTROLS) {
    const d2 = mkdtempSync(join(tmpdir(), 'mare-selfheld-ctl-'));
    try {
      cpSync(ROOT, d2, { recursive: true, filter: (src) => !/[\\/](\.git|node_modules|data)([\\/]|$)/.test(src) });
      if (existsSync(join(ROOT, 'node_modules'))) symlinkSync(join(ROOT, 'node_modules'), join(d2, 'node_modules'), 'dir');
      const fp = join(d2, f), txt = readFileSync(fp, 'utf8');
      if (!txt.includes(from)) { missed++; console.log(`  FAIL control "${name}": the line to break is gone from ${f}; the control needs updating`); continue; }
      writeFileSync(fp, txt.replace(from, to));
      const r = spawnSync(process.execPath, [join(d2, 'tools/selfquarantine-proof.mjs'), '--no-controls'], { encoding: 'utf8', timeout: 180_000 });
      const out = `${r.stdout}${r.stderr}`, broke = (out.match(/\n  FAIL /g) || []).length + (/^  FAIL /.test(out) ? 1 : 0);
      if (r.status !== 0 && broke > 0) { caught++; console.log(`  ok   caught: ${name} (${broke} proof${broke === 1 ? '' : 's'} failed)`); }
      else { missed++; console.log(`  FAIL control "${name}" was not caught (exit ${r.status})`); }
    } finally { try { rmSync(d2, { recursive: true, force: true }); } catch {} }
  }
  console.log(`${caught} of ${CONTROLS.length} controls caught`);
}
console.log(`\n${passed} proofs held, ${failed} failed`);
process.exit(failed || missed ? 1 : 0);
