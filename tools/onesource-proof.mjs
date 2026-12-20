// Proof of one source (3.132.0, node/core.mjs /api/buy, node/paths.mjs): the price list and the buy door read the same catalog.
//   every     every sku of GET /prices.json is bought at POST /api/buy: none answers unknown_sku or sold_at_door; a sku sold per call
//             at its own door is passed on to that door with the same headers, its placeholders filled from the body
//   0.05      POST /api/buy {"sku":"reader_credit_50"} answers the door's 402: exactly 0.05 USDC (50000) for /reader/credit
//   needs     a door's sku without what the door needs: 400 door_needs naming it
//   paths     /api/session, /api/catalog/skus, /api/skus and /api/stats answer 200 as the door they mean, never 404
// Runs without the network: node tools/onesource-proof.mjs   (exit code 1 when a proof fails or a control is not caught)
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, rmSync, readFileSync, cpSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

for (const k of ['MARE_TOLL', 'MARE_ENGINE', 'MARE_FAIR', 'MARE_X402_FACILITATOR', 'MARE_ROUTE_PRICE_CENTS', 'MARE_STATE', 'MARE_DB_URL', 'MARE_DB_KEY', 'MARE_DB_SECRET']) delete process.env[k];
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
globalThis.fetch = async (u) => { throw new Error(`the proof does not use the network: ${String(u?.url ?? u).slice(0, 80)}`); };
for (const k of ['error', 'warn', 'info']) console[k] = () => {};
const log = (...a) => process.stdout.write(`${a.join(' ')}\n`);

async function run(root, quiet = false) {
  const { handle } = await import(join(root, 'node/core.mjs'));
  const { createMem } = await import(join(root, 'node/mem.mjs'));
  const { payConfig } = await import(join(root, 'node/pay.mjs'));
  const { immune } = await import(join(root, 'node/immune.mjs'));
  let ok = 0, bad = 0;
  const proof = async (name, fn) => { try { await fn(); ok++; if (!quiet) log(`  ok   ${name}`); } catch (e) { bad++; if (!quiet) log(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 4).join('\n       ')}`); } };
  const dir = mkdtempSync(join(tmpdir(), 'mare-one-')), file = join(dir, 'sea.tsv');
  writeFileSync(file, ''); writeFileSync(join(dir, 'build.json'), JSON.stringify({ builtAt: '2026-11-20T10:00:00.000Z', entries: 0, lakes: {} }));
  const BASE = 'https://mare.test', db = createMem({ file, base: BASE }), cfg = { base: BASE, pay: payConfig({ payTo: '0x0CAc7D3c89be4f478E4c8f713C0D3D2D0954678D' }), waitUntil: () => {} };
  immune.set({ mode: 'normal', rest: [], pace: { perMinute: 1_000_000, burst: 1_000_000 } });
  let ip = 10; const call = async (p, o = {}) => { const r = await handle(new Request(`${BASE}${p}`, { method: o.method || 'GET', headers: { accept: 'application/json', 'content-type': 'application/json', 'user-agent': 'onesource-proof/1.0', 'x-forwarded-for': `198.51.100.${ip++ % 250}`, ...(o.h || {}) }, ...(o.body ? { body: JSON.stringify(o.body) } : {}) }), db, cfg); const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch {} return { s: r.status, j, t }; };
  try {
    const key = (await call('/api/keys/new')).j.key, A = { authorization: `Bearer ${key}` };
    await proof('every: every sku of /prices.json is bought at /api/buy, none answers unknown_sku or sold_at_door', async () => {
      const prices = (await call('/prices.json')).j; assert.ok(prices.skus.length >= 8 && prices.skus.length <= 12, `${prices.skus.length} offers`);
      const refused = [];
      for (const s of prices.skus) {
        const r = await call('/api/buy', { method: 'POST', h: A, body: { sku: s.id, method: s.methods.includes('x402_usdc_base') ? 'x402' : 'card', business: true, q: 'a usdc price api', url: 'https://example.com/', site: 'example.com' } });
        const code = r.j?.code || r.j?.error?.code; if (code === 'unknown_sku' || code === 'sold_at_door') refused.push(`${s.id}: ${code}`);
      }
      assert.deepEqual(refused, []);
    });
    await proof('0.05: reader_credit_50 at the buy door answers the door\'s 402, exactly 0.05 USDC for /reader/credit', async () => {
      const r = await call('/api/buy', { method: 'POST', h: A, body: { sku: 'reader_credit_50' } }); assert.equal(r.s, 402, r.t.slice(0, 200));
      assert.equal(r.j.accepts[0].maxAmountRequired, '50000'); assert.equal(r.j.accepts[0].resource, `${BASE}/reader/credit`);
    });
    await proof('needs: a door\'s sku without what its door needs is 400 door_needs, naming it', async () => {
      const r = await call('/api/buy', { method: 'POST', h: A, body: { sku: 'read_page' } }); assert.equal(r.s, 400); assert.equal(r.j.code, 'door_needs'); assert.deepEqual(r.j.needs, ['page']);
    });
    await proof('paths: /api/session, /api/catalog/skus, /api/skus and /api/stats answer 200 as the door they mean', async () => {
      const se = await call('/api/session', { h: A }); assert.equal(se.s, 200, se.t.slice(0, 120)); assert.ok(se.j.id && se.j.state, 'the session of the key');
      for (const p of ['/api/catalog/skus', '/api/skus']) { const r = await call(p); assert.equal(r.s, 200, p); assert.ok(Array.isArray(r.j.skus), `${p}: the skus`); }
      assert.equal((await call('/api/stats')).s, 200);
    });
  } finally { rmSync(dir, { recursive: true, force: true }); }
  return { ok, bad };
}

const r = await run(ROOT);
const CONTROLS = [
  ['a door\'s sku refused at the buy door again', 'node/core.mjs', "  if (!sellsHere(s)) {\n", "  if (!sellsHere(s)) { return no('sold_at_door', { extra: { door: s.door } });\n"],
  ['/api/session 404 again', 'node/paths.mjs', "  '/api/session': '/session',\n", ''],
];
let caught = 0, missed = 0;
for (const [name, f, from, to] of CONTROLS) {
  const copy = mkdtempSync(join(tmpdir(), 'mare-onec-'));
  try {
    for (const d of ['node', 'site', 'data', 'skills', 'homepage', 'public', 'docs', 'config']) { try { cpSync(join(ROOT, d), join(copy, d), { recursive: true }); } catch {} }
    for (const x of ['package.json', 'server.json', 'server-dev.json', 'server-lean.json', 'gemini-extension.json', 'store-pages.json', 'glama.json']) { try { cpSync(join(ROOT, x), join(copy, x)); } catch {} }
    const src = readFileSync(join(copy, f), 'utf8'); assert.ok(src.includes(from), `${name}: the control's line is in ${f}`); writeFileSync(join(copy, f), src.replace(from, to));
    const c = await run(copy, true); if (c.bad > 0) { caught++; log(`  ok   caught: ${name} (${c.bad} proof${c.bad === 1 ? '' : 's'} failed)`); } else { missed++; log(`  MISSED ${name}`); }
  } finally { rmSync(copy, { recursive: true, force: true }); }
}
log(`\none source proof: ${r.ok} ok, ${r.bad} failed · negative controls: ${caught} caught, ${missed} missed`);
process.exit(r.bad || missed ? 1 : 0);
