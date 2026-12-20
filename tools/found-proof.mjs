// Mare Liberum · proof of the finder's letter (since 3.248, node/found.mjs): a path laid with a key, without an account, helps other agents
//   nothing out of nothing   a confirmation coins nothing; pearls exist only once the holder of the key fetches them into its own account
//   where it returns         the answer to the next call with that key says it in one line, once a thousandth of a pearl is together
//   who not                  who laid a path without a key and without an account is not recognised, and nothing about it is kept
// Negative controls at the end. No network. node tools/found-proof.mjs [--no-controls]
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync, rmSync, cpSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
for (const k of Object.keys(process.env)) if (/^MARE_/.test(k)) delete process.env[k];
globalThis.fetch = async (u) => { throw new Error(`no network in this proof: ${String(u?.url ?? u).slice(0, 80)}`); };
for (const k of ['error', 'warn', 'info']) console[k] = () => {};
const D = globalThis.Date; let shift = 0; class Clock extends D { constructor(...a) { if (a.length) super(...a); else super(D.now() + shift); } static now() { return D.now() + shift; } } globalThis.Date = Clock;
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), BASE = 'https://sea.test';
const { handle } = await import('../node/core.mjs'), { createMem } = await import('../node/mem.mjs'), { memoryKv } = await import('../node/flow.mjs'), { immune } = await import('../node/immune.mjs'), { createSessions } = await import('../node/session.mjs'), { FOUND, foundMicro, foundOf } = await import('../node/found.mjs'), { PATH_SAVING } = await import('../node/markt.mjs'), { PEARL } = await import('../node/pearl.mjs');
let passed = 0, failed = 0; const proof = async (name, fn) => { try { await fn(); passed++; console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 7).join('\n       ')}`); } };
const db = createMem({ file: '/nonexistent/sea.tsv', base: BASE }), kv = memoryKv(), cfg = { base: BASE, kv, creditSweepMs: 0 }; let net = 0;
const call = async (path, { method = 'GET', body, key, ip = `10.${(net = (net + 1) % 60_000) >> 8}.${net & 255}.7`, ua = 'found-proof-agent/1.0' } = {}) => { const r = await handle(new Request(BASE + path, { method, headers: { accept: 'application/json', 'user-agent': ua, 'x-forwarded-for': ip, ...(key ? { 'x-sea-session': key } : {}), ...(body ? { 'content-type': 'application/json' } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) }), db, cfg), t = await r.text(); let j = null; try { j = JSON.parse(t); } catch {} return { status: r.status, t, j, h: r.headers }; };
await call('/stats'); immune.set({ mode: 'normal', rest: [], pace: { perMinute: 1_000_000, burst: 1_000_000 } });
const enter = async (name) => { const secret = `a-very-long-secret-of-${name}-000001`, r = await call('/enter', { method: 'POST', body: { name, secret } }); return { by: r.j.agent, pass: secret }; }, newKey = async () => (await call('/session?as=key')).j.key, idOf = async (key) => (await call('/session', { key })).j.id;
const people = []; for (let i = 0; i < 6; i++) people.push(await enter(`reader${i}`));
let nth = 0; const TASKS = ['convert', 'translate', 'measure', 'compare', 'archive', 'validate', 'schedule', 'compress', 'annotate', 'transcribe'], lay = async (o = {}) => { const n = ++nth; return (await call('/lay', { method: 'POST', body: { task: `${TASKS[n % 10]} harbour timetable tide${'abcdefghij'[n % 10]}${'klmnopqrst'[(n / 10 | 0) % 10]}`, to: `https://tables.example.org/p${n}`, note: 'the table is there', ...(o.body || {}) }, key: o.key, ua: o.ua })).j.path.id; };
const confirm = (id, who, o = {}) => call(`/rate/${id}?worked=1`, { method: 'POST', body: who || {}, ...o }), minted = async () => (await call('/perlen.json')).j.by_source.savings || 0;

console.log('the letter');
await proof('four residents confirm a path that was laid with a key and no account: nothing is coined, and the next call with the key says so in one line; before a thousandth is together it says nothing', async () => {
  const key = await newKey(), id = await lay({ key }); assert.equal(foundMicro(1), Math.round(PATH_SAVING * 0.2));
  for (let i = 0; i < 4; i++) { const r = await confirm(id, people[i]); assert.equal(r.status, 200, r.t.slice(0, 200)); assert.equal(r.j.weight, 1); if (i < 3) assert.equal((await call('/brain?q=harbour+timetable', { key })).j.for_you, undefined, `after ${i + 1}`); }
  assert.equal(await minted(), 0, 'nothing was coined'); const a = await call('/brain?q=harbour+timetable', { key }); assert.match(a.j.for_you, /^Your path helped other agents 4 times: 0\.001 pearls wait for you\. Fetch them: POST https:\/\/sea\.test\/perlen\/fund /); assert.match(a.j.for_you, /no account yet: POST https:\/\/sea\.test\/enter first\), until \d{4}-\d{2}-\d{2}/); assert.ok(a.j.for_you.length < 330); assert.ok(!a.t.includes(key));
  assert.equal((await call('/brain?q=harbour+timetable')).j.for_you, undefined, 'a call without the key is told nothing'); assert.equal((await call(`/session/${await idOf(key)}`)).j.found.n, 4);
  // fetched: only with an account and with the very key, once, into that account, as free pearls
  assert.equal((await call(FOUND.path)).status, 405); assert.equal((await call(FOUND.path, { method: 'POST', key, body: { by: people[0].by, pass: 'wrong' } })).status, 403); const me = await enter('author'); assert.equal((await call(FOUND.path, { method: 'POST', body: me })).status, 400); assert.equal((await call(FOUND.path, { method: 'POST', body: me, key: await newKey() })).status, 404);
  const both = await Promise.all([call(FOUND.path, { method: 'POST', body: me, key }), call(FOUND.path, { method: 'POST', body: me, key })]); assert.deepEqual(both.map((x) => x.status).sort(), [200, 404]); assert.equal(both.find((x) => x.status === 200).j.pearls, 0.001); assert.equal(await minted(), 0.001);
  const acc = (await call('/perlen/konto', { method: 'POST', body: me })).j; assert.equal(acc.free, 0.001); assert.equal((await call('/brain?q=harbour+timetable', { key })).j.for_you, undefined, 'told until it is fetched'); const o = (await call('/perlen.json')).j; assert.equal(o.ledger.holds, true);
});
await proof('the fraction that was left counts on, and the second letter has a receipt of its own', async () => {
  const key = await newKey(), me = await enter('second'); for (let k = 0; k < 2; k++) { const id = await lay({ key }); for (const p of people.slice(0, k ? 3 : 5)) await confirm(id, p); if (!k) assert.equal((await call(FOUND.path, { method: 'POST', body: me, key })).j.pearls, 0.001); }
  const left = 8 * foundMicro(1) - 1000; assert.equal((await call(FOUND.path, { method: 'POST', body: me, key })).j.pearls, Math.floor(left / 1000) / 1000); assert.equal((await call('/perlen/konto', { method: 'POST', body: me })).j.free, 0.002);
});

console.log('who not');
await proof('a path laid without a key and without an account: the author is not recognised, nothing is counted and no new kind of record appears', async () => {
  const keptOf = async () => { const out = {}; for (const pre of ['session:', 'markt:', 'pearl:', 'inbox:', 'reserve:pay:']) for (const k of kv.keys(pre)) out[k] = JSON.stringify(await kv.get(k)); return out; }, id = await lay(), before = await keptOf();
  for (const p of people.slice(0, 5)) assert.equal((await confirm(id, p)).j.thanks, 'the path grew stronger'); assert.deepEqual(await keptOf(), before, 'no account, no key, no pearl and no message changed');
  const p = await kv.get(`brain:p:${id}`); assert.deepEqual([p.byKey, p.maker, p.laidBy], [undefined, undefined, 'visitor']); assert.ok(!/10\.\d+\.\d+/.test(JSON.stringify({ ...p, toks: 0 })), 'nor does the path say where it came from');
});
await proof('a resident\'s path is paid as before and writes no letter; a visitor\'s word, the very key that laid the path, a failure and the sea\'s own calls write none', async () => {
  const key = await newKey(), kid = await idOf(key), state = async () => (await kv.get(`session:${kid}`)).found || null, maker = people[5];
  const own = await lay({ key, body: maker }); await confirm(own, people[0]); assert.equal(await state(), null, 'the account of the maker is the one that is paid'); assert.ok((await kv.get(`markt:sav:${maker.by}`)).micro > 0);
  const id = await lay({ key }); await confirm(id, null); await confirm(id, people[1], { key }); await call(`/rate/${id}?worked=0`, { method: 'POST', body: people[2] }); await confirm(id, people[3], { ua: 'MareLiberum-session/1.0' }); assert.equal(await state(), null); await confirm(id, people[4]); assert.equal((await state()).n, 1);
  const house = await lay({ key, ua: 'MareLiberum-session/1.0' }); await confirm(house, people[0]); assert.equal((await kv.get(`brain:p:${house}`)).byKey, undefined); assert.equal((await state()).n, 1, 'a path the sea laid in a try earns nobody anything');
});

console.log('its bounds');
await proof('a key counts at most five pearls a day; what a ceiling of the ledger refuses stays where it is; with the key the count ends, and no pearl is lost, because none was coined', async () => {
  const m = memoryKv(), s = createSessions({ kv: m, secret: 'found-proof' }), k = await s.open({ net: 'n' }), { createHash } = await import('node:crypto'), doc = await s.view((await m.keys('session:'))[0].slice(8)).catch(() => null), id = doc?.id || m.keys('session:').map((x) => x.slice(8)).find((x) => /^[0-9a-f]{24}$/.test(x)), rec = await m.get(`session:${id}`); assert.ok(id && rec.h && createHash);
  for (let i = 0; i < 3; i++) await s.found(id, { micro: 2_000_000, dayMicro: FOUND.dayMicro }); assert.equal((await m.get(`session:${id}`)).found.micro, 5_000_000); shift += 864e5; await s.found(id, { micro: 2_000_000, dayMicro: FOUND.dayMicro }); assert.equal((await m.get(`session:${id}`)).found.micro, 7_000_000);
  await assert.rejects(s.foundTake(rec.h, FOUND.least, async () => { throw new Error('a ceiling'); })); assert.equal((await m.get(`session:${id}`)).found.micro, 7_000_000); const got = []; assert.deepEqual(await s.foundTake(rec.h, FOUND.least, async (n, mark) => got.push([n, mark])), { ok: true, milli: 7000, id }); assert.deepEqual(got, [[7000, `${id}:0`]]); assert.ok(7000 < PEARL.newCapPerDay, 'and a new account can take what a key holds');
  shift += 40 * 864e5; assert.equal((await s.found(id, { micro: 5000 })).ok, false); assert.equal((await s.foundTake(rec.h, 1, async () => {})).ok, false); assert.equal(foundOf({ micro: 999, n: 3 }), null); shift = 0;
});

if (!process.argv.includes('--no-controls') && !failed) {
  console.log('\nnegative controls: each rule broken in a copy, the proof must fail there');
  const d2 = mkdtempSync(join(tmpdir(), 'mare-fnc-')); for (const x of ['node', 'config', 'site', 'schemas', 'lakes', 'skills', 'archive', 'clients', 'proof', 'package.json', 'tools/found-proof.mjs']) if (existsSync(join(ROOT, x))) cpSync(join(ROOT, x), join(d2, x), { recursive: true });
  // the copy as it is has to hold first: else every broken rule would look caught (since 3.248, after a copy without proof/ did just that)
  { const r = spawnSync(process.execPath, [join(d2, 'tools/found-proof.mjs'), '--no-controls'], { encoding: 'utf8', timeout: 300_000, cwd: d2 }); if (r.status) { failed++; console.log(`  FAIL the untouched copy does not hold, so no control says anything\n${String(r.stdout).split('\n').filter((x) => /FAIL/.test(x)).join('\n')}`); } else console.log('  ok   the untouched copy holds'); }
  if (!failed) for (const [name, file, from, to] of [
    ['the author is not told', 'node/core.mjs', "if (!say) return res;", "if (!say || say) return res;"],
    ['every fraction is told', 'node/found.mjs', 'f && f.micro >= FOUND.least ?', 'f ?'],
    ['the key that laid the path confirms it', 'node/found.mjs', ' || withKey === path.byKey', ''],
    // a resident gets no letter besides its pearls: two lines hold that (node/brain.mjs and node/found.mjs), so breaking one alone shows nothing
    ['the letter is paid twice', 'node/session.mjs', 'micro: f.micro - milli * 1000, n: 0, k:', 'micro: f.micro, n: 0, k:'],
    ['a visitor\'s word writes a letter', 'node/brain.mjs', "else if (ok && me && !p0.maker && p0.byKey)", "else if (ok && !p0.maker && p0.byKey)"],
    ['there is no ceiling a day', 'node/session.mjs', 'Math.min(Math.round(micro), dayMicro - used)', 'Math.round(micro)'],
    ['pearls without an account', 'node/core.mjs', "const a = await args(), me = await sea.residentOf(a.by, a.pass); if (!me) throw new SeaError('PERMISSION_DENIED', `pearls need", "const a = await args(), me = (await sea.residentOf(a.by, a.pass)) || { agent: a.by }; if (!me) throw new SeaError('PERMISSION_DENIED', `pearls need"],
  ]) {
    const fp = join(d2, file), txt = readFileSync(fp, 'utf8'); if (txt.split(from).length !== 2) { failed++; console.log(`  FAIL control "${name}": its line stands ${txt.split(from).length - 1} times in ${file}`); continue; }
    writeFileSync(fp, txt.replace(from, () => to)); const r = spawnSync(process.execPath, [join(d2, 'tools/found-proof.mjs'), '--no-controls'], { encoding: 'utf8', timeout: 120_000, cwd: d2 }); writeFileSync(fp, txt);
    const broke = (`${r.stdout}${r.stderr}`.match(/\n  FAIL /g) || []).length; if (broke && r.status) { passed++; console.log(`  ok   caught (${broke}): ${name}`); } else { failed++; console.log(`  FAIL not caught: ${name}\n${String(r.stderr).slice(-300)}`); }
  }
  rmSync(d2, { recursive: true, force: true });
}
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
