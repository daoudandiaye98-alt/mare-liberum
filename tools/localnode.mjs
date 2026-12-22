// Mare Liberum · a whole node of its own on this machine for a bench (since 3.251): the tree is copied, its state starts empty, its sea is what the bench gives it,
// and nothing leaves: an outside address answers only where the bench has staged a page for it. A helper for tools/*-bench.mjs, no proof of its own.
import { spawn } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, cpSync, rmSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
// entries: rows of the sea; pages: { 'https://host/path': { type, body } } staged for the node; env: more settings
export async function localNode({ port, entries = [], pages = {}, env = {}, base = `http://127.0.0.1:${port}` }) {
  const dir = mkdtempSync(join(tmpdir(), 'mare-local-')), src = join(dir, 'app'); mkdirSync(join(src, 'data'), { recursive: true }); mkdirSync(join(dir, 'state')); mkdirSync(join(dir, 'home'));
  for (const f of ['serve.mjs', 'package.json', 'node', 'site', 'public', 'config', 'schemas', 'proof', 'data', 'deploy', 'clients']) if (existsSync(join(ROOT, f))) cpSync(join(ROOT, f), join(src, f), { recursive: true });
  const { hayOf, metaOf } = await import('../node/mem.mjs'); writeFileSync(join(src, 'data', 'sea.tsv'), entries.map((r) => `${r.id}\t${metaOf(r)}\t${hayOf(r)}\t${JSON.stringify(r)}\n`).join('')); writeFileSync(join(dir, 'pages.json'), JSON.stringify(pages));
  writeFileSync(join(dir, 'closed.mjs'), `import dns from 'node:dns'; import { readFileSync } from 'node:fs'; const P = JSON.parse(readFileSync(${JSON.stringify(join(dir, 'pages.json'))}, 'utf8')), H = new Set(Object.keys(P).map((u) => new URL(u).hostname));
dns.promises.lookup = async (h, o) => { if (!H.has(h)) throw Object.assign(new Error('no names here'), { code: 'ENOTFOUND' }); const a = { address: '93.184.215.14', family: 4 }; return o?.all ? [a] : a; };
const f = globalThis.fetch; globalThis.fetch = async (u, o) => { const url = new URL(String(u?.url ?? u)); if (url.hostname === '127.0.0.1' || url.hostname === 'localhost') return f(u, o); const p = P[url.origin + url.pathname]; if (p) return new Response(p.body, { status: p.status || 200, headers: { 'content-type': p.type || 'text/html; charset=utf-8' } }); if (H.has(url.hostname)) return new Response('not here', { status: 404 }); throw new Error('no way out here'); };\n`);
  const node = spawn(process.execPath, ['serve.mjs'], { cwd: src, env: { PATH: process.env.PATH, HOME: dir, PORT: String(port), HOST: '127.0.0.1', MARE_STATE: join(dir, 'state'), MARE_BASE: base, MARE_CREW: 'off', MARE_BRIDGE: 'off', MARE_BOOKS: 'off', MARE_ECHO: 'off', ...env, NODE_OPTIONS: `--import=file://${join(dir, 'closed.mjs')}` }, stdio: ['ignore', 'ignore', 'pipe'] });
  let err = ''; node.stderr.on('data', (d) => { err = (err + d).slice(-4000); }); const stop = () => { try { node.kill('SIGKILL'); } catch { /* gone */ } rmSync(dir, { recursive: true, force: true }); };
  for (let i = 0; ; i++) { if (await fetch(`http://127.0.0.1:${port}/health`).then((r) => r.ok, () => false)) break; if (i > 300 || node.exitCode !== null) { const m = err.slice(-600); stop(); throw new Error(`the node did not start: ${m}`); } await new Promise((d) => setTimeout(d, 200)); }
  return { base, dir, stop, stderr: () => err };
}
export const made = (list, host = 'bench.test') => list.map((n, i) => ({ id: `urn:bench:${i}`, display_name: n, type: 'mcp', kind: 'mcp', url: `https://e${i}.${host}/`, description: `${n} for agents, made up for a test`, capabilities: [n], tags: [], queries: [], quality: 50, source: 'bench', source_ref: String(i), endpoints: [{ url: `https://e${i}.${host}/mcp` }], updated_at: '2026-12-01' }));
