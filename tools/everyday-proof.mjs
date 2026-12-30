// Proof of the everyday doors (3.197.0, node/everyday.mjs, node/route.mjs exactOf, SEA_EXACT in node/doors.mjs): asks agents
// bring every day, where an A/B run on 11.12. found the first door of a fresh brain wrong (5 of 12 right).
//   answers  /time gives the local time of a city or zone from the clock of the node; /iban checks an IBAN (ISO 13616, mod 97)
//            without the network and says what the check does not show; both as JSON, HEAD without a body, POST refused
//   routes   the brain opens the right first door for the time of a place, an IBAN, the support cycles of a runtime, a
//            repository named without its owner, a rate said in words, the weather (no brief for a forecast), a runtime's
//            latest version (never the npm package of its name), an EU VAT number (VIES), a place to geocode, a package's
//            dependencies
//   narrow   the readers do not misfire: the best time to visit, a time spent somewhere, an order number, one currency in a
//            budget, a broken repo, a financial forecast and a README to write keep their doors
//   honest   asking the time or checking an IBAN is no working session; the IBAN answer never says the account exists
// Runs without the network: node tools/everyday-proof.mjs   (exit code 1 when a proof or a control fails)
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, rmSync, readFileSync, cpSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';

const ROOT = process.env.EVERYDAY_ROOT || join(dirname(fileURLToPath(import.meta.url)), '..');
for (const k of ['MARE_TOLL', 'MARE_ENGINE', 'MARE_FAIR', 'MARE_STATE', 'MARE_DB_URL', 'MARE_DB_KEY', 'MARE_DB_SECRET']) delete process.env[k];
let passed = 0, failed = 0;
const proof = async (name, fn) => { try { await fn(); passed++; console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 5).join('\n       ')}`); } };
const imp = (f) => import(pathToFileURL(join(ROOT, 'node', f)).href);
globalThis.fetch = async (u) => { throw new Error(`the proof does not use the network: ${String(u?.url ?? u).slice(0, 80)}`); };
for (const k of ['error', 'warn', 'info']) console[k] = () => {};
const log = console.log; console.log = (...a) => { if (typeof a[0] === 'string' && /^mare_/.test(a[0])) return; log(...a); };

const BASE = 'https://mare.test';
const core = await imp('core.mjs'), { createMem } = await imp('mem.mjs'), { memoryKv } = await imp('flow.mjs');
const { createLedger } = await imp('ledger.mjs'), { payConfig } = await imp('pay.mjs'), { immune } = await imp('immune.mjs');
const { timeOf, ibanOf, timePlaceOf, ibanIn, eolOf, repoNameOf, vatIn } = await imp('everyday.mjs');
const { planRoute, readTask } = await imp('route.mjs');
const dir = mkdtempSync(join(tmpdir(), 'mare-everyday-')), file = join(dir, 'sea.tsv');
process.once('exit', () => { try { rmSync(dir, { recursive: true, force: true }); } catch {} });
writeFileSync(file, ''); writeFileSync(join(dir, 'build.json'), JSON.stringify({ builtAt: '2026-12-11T05:59:45.676Z', entries: 0, lakes: {} }));
const db = createMem({ file, base: BASE }), kv = memoryKv();
const cfg = { base: BASE, kv, openMemoMs: 0, ledger: createLedger({}), pay: payConfig({}), site: {}, waitUntil: () => {}, creditSweepMs: 0 };
immune.set({ mode: 'normal', rest: [], pace: { perMinute: 1_000_000, burst: 1_000_000 } });
let net = 0;
const call = async (path, { method = 'GET', accept = 'application/json' } = {}) => {
  const res = await core.handle(new Request(BASE + path, { method, headers: { 'user-agent': 'everyday-proof-agent/1.0', 'x-forwarded-for': `198.51.100.${(net++ % 250) + 1}`, accept } }), db, cfg);
  const text = res.body ? Buffer.from(await res.arrayBuffer()).toString('utf8') : '';
  let j = null; try { j = JSON.parse(text); } catch {}
  return { status: res.status, h: Object.fromEntries(res.headers), text, j };
};
const first = (q) => planRoute(q, { base: BASE }).doors[0];

await proof('answers: /time from the clock of the node, /iban checked by the sea; JSON, HEAD without a body, POST refused', async () => {
  const at = new Date('2026-12-11T07:30:00Z');
  assert.deepEqual(timeOf('Tokyo', at), { status: 200, place: 'Tokyo', zone: 'Asia/Tokyo', local: '2026-12-11T16:30:00+09:00', weekday: 'Friday', utc_offset: '+09:00', utc: '2026-12-11T07:30:00Z', unix: 1796974200, next_change: null, source: 'the clock of the Mare Liberum node with the IANA time zone database of its runtime' });
  // (since 3.257) when the clocks change there next, and with a year all changes of it
  assert.deepEqual(timeOf('Berlin', at).next_change, { day: '2027-03-28', clock: '02:00 → 03:00', forward: true, utc: '2027-03-28T01:00:00Z' }); assert.deepEqual(timeOf('New York', at, '2027').changes.map((c) => [c.day, c.forward]), [['2027-03-14', true], ['2027-11-07', false]]); assert.equal((await call('/time?q=Berlin&year=2030')).j.changes.length, 2); assert.equal(timeOf('Berlin', at, 'x').changes, undefined);
  assert.equal(timeOf('New York', at).local, '2026-12-11T02:30:00-05:00'); assert.equal(timeOf('Köln', at).zone, 'Europe/Berlin'); assert.equal(timeOf('Europe/Lisbon', at).utc_offset, '+00:00');
  assert.equal(timeOf('Atlantis', at).status, 404);
  const t = await call('/time?q=Tokyo'); assert.equal(t.status, 200); assert.equal(t.j.zone, 'Asia/Tokyo'); assert.equal(t.h['cache-control'], 'no-store'); assert.equal(t.h['access-control-allow-origin'], '*');
  assert.ok(Math.abs(Date.parse(t.j.local) - Date.now()) < 120_000, t.j.local);
  assert.equal((await call('/time.json?city=Sydney')).j.zone, 'Australia/Sydney'); assert.equal((await call('/time?q=Atlantis')).status, 404);
  const ok = await call('/iban?q=DE89%203704%200044%200532%200130%2000'); assert.equal(ok.status, 200);
  assert.equal(ok.j.valid, true); assert.equal(ok.j.iban, 'DE89 3704 0044 0532 0130 00'); assert.equal(ok.j.bank_code, '37040044'); assert.equal(ok.j.account, '0532013000');
  assert.match(ok.j.note, /does not show that the account exists, or whose it is/);
  assert.equal(ibanOf('GB82WEST12345698765432').valid, true); assert.equal(ibanOf('FR1420041010050500013M02606').valid, true);
  const bad = ibanOf('DE88370400440532013000'); assert.equal(bad.valid, false); assert.equal(bad.checksum_ok, false); assert.match(bad.note, /check digits are wrong/);
  assert.match(ibanOf('DE8937040044053201300').note, /length is wrong for DE: 21 instead of 22/); assert.equal(ibanOf('hello').status, 400);
  assert.equal((await call('/iban?q=XX')).status, 400);
  const hd = await call('/iban?q=DE89370400440532013000', { method: 'HEAD' }); assert.equal(hd.status, 200); assert.equal(hd.text, '');
  assert.equal((await call('/time?q=Tokyo', { method: 'POST' })).status, 405);
});

await proof('routes: the brain opens the right first door for the everyday asks of the A/B run', async () => {
  const want = [
    ['current time in Tokyo', 'sea-time', `${BASE}/time?q=Tokyo`], ['what time is it in New York?', 'sea-time', `${BASE}/time?q=New%20York`],
    ['validate the iban DE89370400440532013000', 'sea-iban', `${BASE}/iban?q=DE89370400440532013000`],
    ['latest LTS version of node.js', 'exact-eol', 'https://endoflife.date/api/nodejs.json'], ['is python 3.8 end of life', 'exact-eol', 'https://endoflife.date/api/python.json'],
    ['github repository of fastapi', 'exact-github-name', 'https://api.github.com/search/repositories?q=fastapi+in:name&sort=stars&order=desc&per_page=3'],
    ['read the readme of the react repository', 'exact-github-name', 'q=react+in:name'],
    ['exchange rate euro to us dollar today', 'frankfurter', 'base=EUR&symbols=USD'], ['weather forecast berlin tomorrow', 'wttr', 'wttr.in/'],
    ['latest version of kubernetes', 'exact-eol', 'https://endoflife.date/api/kubernetes.json'], ['check if VAT number DE123456789 is valid', 'exact-vies', 'https://ec.europa.eu/taxation_customs/vies/rest-api/ms/DE/vat/123456789'],
    ['USt-IdNr DE 811 569 869 prüfen', 'exact-vies', '/ms/DE/vat/811569869'], ['geocode Brandenburger Tor', 'exact-geocode', 'search?q=Brandenburger%20Tor&format=jsonv2'],
    ['dependencies of express', 'exact-npm', 'https://registry.npmjs.org/express/latest'], ['wie spät ist es in Tokio', 'sea-time', `${BASE}/time?q=Tokio`], ['unix timestamp now', 'sea-time', `${BASE}/time?q=UTC`],
  ];
  for (const [q, id, part] of want) { const d = first(q); assert.equal(d?.id, id, `${q}: ${planRoute(q, { base: BASE }).doors.map((x) => x.id).join(' ')}`); assert.ok(String(d.to).includes(part), `${q}: ${d.to}`); }
  assert.ok(!planRoute('weather forecast berlin tomorrow', { base: BASE }).doors.some((d) => d.id === 'sea-brief'), 'no brief for the weather');
  const c = await call('/brain?q=current+time+in+Tokyo&fmt=compact'); assert.equal(c.status, 200); assert.ok(c.text.includes(`${BASE}/time?q=Tokyo`), c.text.slice(0, 300));
});

await proof('narrow: the readers do not misfire on asks that only look alike', async () => {
  for (const q of ['best time to visit Tokyo', 'spend time in Paris with kids', 'best time in Tokyo', 'time in the office', 'time in Atlantis']) assert.equal(timePlaceOf(q), null, q);
  for (const q of ['order 12345 shipped', 'AB12 3456 7890 1234', 'the CVE-2021-44228']) assert.equal(ibanIn(q), null, q);
  assert.equal(ibanIn('is DE89 3704 0044 0532 0130 00 valid'), 'DE89370400440532013000');
  for (const q of ['what is lts', 'latest version of react']) assert.equal(eolOf(q, q.split(' ').pop()), null, q);
  for (const q of ['clone the repository', 'my repo is broken', 'write a README for my open source library']) assert.equal(repoNameOf(q), null, q);
  const b = readTask('hiking backpack under 500 euros'); assert.equal(b.cur2, undefined); assert.ok(b.budget, 'one currency in a budget stays a budget');
  assert.equal(readTask('convert 100 euros to dollars').cur, 'EUR'); assert.equal(readTask('convert 100 euros to dollars').cur2, 'USD');
  assert.equal(first('build a revenue forecast spreadsheet for my bakery')?.id, 'sea-brief'); assert.equal(first('write a README for my open source library')?.id, 'sea-brief');
  for (const q of ['what is my vat number', 'the DE team won the vat']) assert.equal(vatIn(q), null, q);
  assert.equal(first('current version of django')?.id, 'exact-pypi'); assert.equal(first('latest version of react')?.id, 'exact-npm'); assert.equal(first('github repo stars for vercel/next.js')?.id, 'exact-github');
});

await proof('honest: asking the time or checking an IBAN is no working session, and the sea never says an account exists', async () => {
  const work = async () => (await call('/open.json')).j?.work?.today ?? -1;
  await new Promise((r) => setTimeout(r, 30)); const w0 = await work();
  for (let i = 0; i < 4; i++) { await call('/time?q=Tokyo'); await call('/iban?q=DE89370400440532013000'); await call('/time.json?q=Berlin'); }
  assert.equal(await work(), w0, 'nothing counted');
  await call('/brain?q=current+time+in+Tokyo&fmt=compact'); assert.equal(await work(), w0 + 1, 'asking the brain is a working session');
  const src = readFileSync(join(ROOT, 'node/everyday.mjs'), 'utf8'); assert.ok(!/fetch\(/.test(src), 'the leaf uses no network');
  for (const q of ['DE89370400440532013000', 'DE88370400440532013000', 'GB82WEST12345698765432']) assert.ok(!/account exists(?!, or)/.test(JSON.stringify(ibanOf(q))), q);
});

// negative controls: each change must turn a proof red
const CONTROLS = [
  ['the check digits read wrong', 'node/everyday.mjs', 'const checksumOk = rem === 1,', 'const checksumOk = rem === 0,'],
  ['the limit of the check dropped', 'node/everyday.mjs', "'well formed: the check digits and the length are right. This does not show that the account exists, or whose it is.'", "'valid account'"],
  ['the time read anywhere in a task', 'node/everyday.mjs', "  /^(?:what(?:'s| is)\\s+)?(?:the\\s+)?(?:current", "  /(?:what(?:'s| is)\\s+)?(?:the\\s+)?(?:current"],
  ['the weather read as work', 'node/route.mjs', ' || WEATHER_ASK.test(t.low);', ';'],
  ['a runtime read as an npm package', 'node/route.mjs', "meant = at0 && (name || depName) && !NOT_PKG.has((name || depName).toLowerCase()) && !eol?.product\n    ? meantPackage(text, name && name !== said ? name : at0[1], last ? { from: start, to: start + at0[1].length } : { from: Math.min(start, end), to: end }) : null;", 'meant = at0 && (name || depName) ? { name: name || depName, registry: null } : null;'],
  ['currencies by name not read', 'node/route.mjs', 'for (const c of curNamed) if (!curs.includes(c)) curs.push(c);', ''],
  ['the time counted as a working session', 'node/core.mjs', "const WORK_PATH = /^\\/(ask|decide|", "const WORK_PATH = /^\\/(time|iban|ask|decide|"],
];
if (!process.argv.includes('--no-controls') && !process.env.EVERYDAY_ROOT) {
  let caught = 0;
  for (const [what, f, from, to] of CONTROLS) {
    const w = mkdtempSync(join(tmpdir(), 'mare-everyday-ctl-'));
    for (const d of ['node', 'tools', 'site', 'skills', 'config', 'schemas', 'package.json', 'server.json']) { try { cpSync(join(ROOT, d), join(w, d), { recursive: true }); } catch {} }
    try { execFileSync('ln', ['-s', join(ROOT, 'node_modules'), join(w, 'node_modules')]); } catch {}
    const src = readFileSync(join(w, f), 'utf8'); if (!src.includes(from)) { log(`  FAIL control "${what}": the line to break is gone from ${f}`); failed++; continue; }
    writeFileSync(join(w, f), src.replace(from, to));
    try { execFileSync(process.execPath, [join(ROOT, 'tools/everyday-proof.mjs'), '--no-controls'], { env: { ...process.env, EVERYDAY_ROOT: w }, stdio: 'pipe', timeout: 240_000 }); log(`  FAIL control "${what}" was not caught`); failed++; }
    catch { caught++; }
    rmSync(w, { recursive: true, force: true });
  }
  log(`negative controls caught ${caught} of ${CONTROLS.length}`);
}
console.log(`\n${passed} proofs held, ${failed} failed`);
process.exit(failed ? 1 : 0);
