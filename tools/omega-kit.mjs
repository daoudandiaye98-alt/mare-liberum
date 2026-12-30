// Mare Liberum · what every proof of the order OMEGA needs (since 3.250): the counter, a node in this process without a network, and the
// negative controls (one rule is broken in a copy of the tree, the proof must fail there). A helper, no proof of its own.
import { mkdtempSync, readFileSync, writeFileSync, cpSync, rmSync, readdirSync, symlinkSync, mkdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), BASE = 'https://mare.test';
const log0 = console.log.bind(console); for (const k of ['log', 'error', 'warn']) console[k] = (...a) => { const s = a.map(String).join(' '); if (!/^mare_/.test(s)) log0(...a); };
let passed = 0, failed = 0;
export const say = (s) => log0(s);
export const proof = async (name, f) => { try { await f(); passed++; log0(`  ok   ${name}`); } catch (e) { failed++; log0(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 6).join('\n       ')}`); if (process.argv.includes('--first')) process.exit(1); /* (since 30 December 2026) a copy with a broken rule has said all it has to say with its first red proof */ } };
// nothing leaves the machine in a proof: answer(url, init) may give a Response for an address the proof expects
export function noNetwork(answer = () => null) { globalThis.fetch = async (u, o) => { const s = String(u?.url ?? u), r = await answer(s, o); if (r) return r; throw new Error(`no network in this proof: ${s.slice(0, 90)}`); }; }
// a clock a proof can push: tick(ms)
let shift = 0; const D0 = globalThis.Date;
export function clock() { globalThis.Date = class extends D0 { constructor(...a) { if (a.length) super(...a); else super(D0.now() + shift); } static now() { return D0.now() + shift; } }; return { tick: (ms) => { shift += ms; }, set: (iso) => { shift = D0.parse(iso) - D0.now(); } }; }
// a node in this process: ask(path, { method, body, ip, ua, accept, headers }) → { s status, j JSON or null, x text, h headers }
export async function nodeOf({ cfg = {}, sea = '' } = {}) {
  const { handle } = await import('../node/core.mjs'), { createMem } = await import('../node/mem.mjs'), { memoryKv } = await import('../node/flow.mjs'), { immune } = await import('../node/immune.mjs');
  const dir = mkdtempSync(join(tmpdir(), 'mare-omega-')); writeFileSync(join(dir, 'sea.tsv'), sea); process.on('exit', () => rmSync(dir, { recursive: true, force: true }));
  const db = createMem({ file: join(dir, 'sea.tsv'), base: BASE }), c = { base: BASE, kv: memoryKv(), openMemoMs: 0, ...cfg };
  const ask = async (path, { method = 'GET', body, ip = '203.0.113.9', ua = 'some-agent/1.0', accept = 'application/json', headers = {} } = {}) => {
    const h = { 'user-agent': ua, accept, 'x-forwarded-for': ip, 'x-real-ip': ip, ...(body !== undefined ? { 'content-type': 'application/json' } : {}), ...headers };
    const r = await handle(new Request(`${BASE}${path}`, { method, headers: h, ...(body !== undefined ? { body: typeof body === 'string' ? body : JSON.stringify(body) } : {}) }), db, c), x = await r.text(); let j = null; try { j = JSON.parse(x); } catch {}
    return { s: r.status, j, x, h: r.headers };
  };
  await ask('/stats'); immune.set({ mode: 'normal', rest: [], pace: { perMinute: 1_000_000, burst: 1_000_000 } });
  return { ask, db, cfg: c, dir };
}
// controls: [[name, file, from, to], …]; each runs this proof in a copy of the tree with one line changed, and it has to fail there
export async function finish(me, controls = []) {
  // (since 3.263) a proof that is red as it stands is red in every copy too: its controls looked caught, and four of them had never caught anything (3.262)
  if (failed && controls.length && !process.argv.includes('--no-controls')) say(`\nthe proof itself is red: its ${controls.length} controls would prove nothing and were not run`);
  else if (controls.length && !process.argv.includes('--no-controls')) {
    say('\nnegative controls: each rule broken in a copy, the proof must fail there'); let caught = 0;
    for (const [name, file, from, to] of controls) {
      const src = readFileSync(join(ROOT, file), 'utf8'); if (!src.includes(from)) { say(`  MISS ${name}: the line is not in ${file} any more`); continue; }
      const dir = mkdtempSync(join(tmpdir(), 'mare-omegac-')); try {
        for (const f of readdirSync(ROOT)) { if (f === '.git' || f === 'artifacts') continue; if (['node', 'tools', 'config', 'site', 'clients', file.split('/')[0] /* (since 3.269) a control in deploy/ was written through the link: the original lost its rule */].includes(f)) cpSync(join(ROOT, f), join(dir, f), { recursive: true }); else symlinkSync(join(ROOT, f), join(dir, f)); }
        rmSync(join(dir, file), { force: true }); // (since 3.252) a file at the root is a link into the tree: written through it, the control broke the original
        writeFileSync(join(dir, file), src.replace(from, () => to));
        const r = spawnSync(process.execPath, [join(dir, 'tools', me), '--no-controls', '--first'], { encoding: 'utf8', timeout: 240_000 }), n = (r.stdout.match(/^ {2}FAIL/gm) || []).length;
        const ran = n || /AssertionError|assert\./.test(r.stderr) || r.error?.code === 'ETIMEDOUT' || r.signal || r.status === 13; // (since 3.256) a copy that cannot start proves nothing about the rule
        if (r.status !== 0 && ran) { caught++; say(`  ok   caught: ${name} (${n ? 'a proof failed' : r.signal || r.status === 13 ? 'it hung' : 'it stopped at the rule'})`); } else if (r.status !== 0) say(`  MISS ${name}: the copy did not start: ${String(r.stderr).split('\n').find((x) => /Error/.test(x))?.slice(0, 160) || r.status}`); else say(`  MISS ${name}: nobody noticed`);
      } finally { rmSync(dir, { recursive: true, force: true }); }
    }
    say(`\n${caught} of ${controls.length} controls caught`); if (caught < controls.length) failed++;
  }
  say(`\n${passed} proofs held, ${failed} failed`); process.exit(failed ? 1 : 0);
}
