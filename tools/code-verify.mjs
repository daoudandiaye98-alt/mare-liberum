// Mare Liberum · tries every entry of the code book and writes config/code.json (since 3.272). The entries stand in tools/code/*.md, each with its own test: the snippet is
// run as it is handed out, in an empty folder, and the test looks at what came of it. What cannot be run here (Docker without a daemon, a workflow of GitHub, a style sheet)
// carries no "tried". Every official page is read through the reader of the sea and has to hold the words the entry stands on.
//   node tools/code-verify.mjs [--only id,id] [--no-sources] [--write]        needs python3 (pandas, requests, pillow, openai, anthropic, mcp), node, git, jq, PostgreSQL
import { readFileSync, writeFileSync, readdirSync, mkdtempSync, rmSync, existsSync } from 'node:fs';
import { spawn, execFileSync } from 'node:child_process';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = fileURLToPath(new URL('..', import.meta.url)), arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; }, has = (n) => process.argv.includes(n), only = arg('--only')?.split(',');
import { parseBook } from './code/parse.mjs';
import { inputOf, thenOf, needsOf } from './code/given.mjs';
const book = readdirSync(join(ROOT, 'tools/code')).filter((f) => f.endsWith('.md')).sort().flatMap((f) => parseBook(readFileSync(join(ROOT, 'tools/code', f), 'utf8')));
const sh = (cmd, args, o = {}) => new Promise((done) => { const c = spawn(cmd, args, { ...o, stdio: ['ignore', 'pipe', 'pipe'] }); let out = ''; c.stdout.on('data', (d) => (out += d)); c.stderr.on('data', (d) => (out += d)); const t = setTimeout(() => c.kill('SIGKILL'), 90_000); c.on('close', (code) => { clearTimeout(t); done({ ok: code === 0, out }); }); c.on('error', (e) => done({ ok: false, out: String(e) })); });
// a server that stands in for the addresses of the examples, and for the two makers of models: the real libraries talk to it
let flaky = 0; const server = createServer(async (req, res) => {
  let b = ''; for await (const x of req) b += x; let j = null; try { j = JSON.parse(b); } catch {} const say = (o, st = 200) => { res.writeHead(st, { 'content-type': 'application/json' }); res.end(JSON.stringify(o)); }, sse = (L) => { res.writeHead(200, { 'content-type': 'text/event-stream' }); for (const [e, d] of L) res.write(`${e ? `event: ${e}\n` : ''}data: ${typeof d === 'string' ? d : JSON.stringify(d)}\n\n`); res.end(); };
  if (req.url.split('?')[0] === '/items') return say(req.method === 'POST' ? { got: j, name: j?.name, type: req.headers['content-type'] } : { items: [] });
  if (req.url === '/flaky') { flaky++; return flaky < 3 ? say({ e: 1 }, 503) : say({ tries: flaky }); }
  if (req.url.endsWith('/responses')) { const text = j.text?.format ? JSON.stringify({ name: 'Dinner', date: '2027-05-03' }) : 'Hello', done = { id: 'r', object: 'response', created_at: 0, status: 'completed', model: 'm', output: [{ type: 'message', id: 'x', role: 'assistant', status: 'completed', content: [{ type: 'output_text', text, annotations: [] }] }], parallel_tool_calls: true, tool_choice: 'auto', tools: [] }; return j.stream ? sse([['response.output_text.delta', { type: 'response.output_text.delta', delta: 'Hello', item_id: 'x', output_index: 0, content_index: 0, sequence_number: 1 }], ['response.completed', { type: 'response.completed', response: done, sequence_number: 2 }]]) : say(done); }
  if (req.url.endsWith('/chat/completions')) return sse([[null, { id: 'c', object: 'chat.completion.chunk', created: 0, model: 'm', choices: [{ index: 0, delta: { content: 'Hello' }, finish_reason: null }] }], [null, '[DONE]']]);
  if (req.url.split('?')[0].endsWith('/messages')) { const m = (content, stop) => ({ id: 'm', type: 'message', role: 'assistant', model: 'm', content, stop_reason: stop, stop_sequence: null, usage: { input_tokens: 1, output_tokens: 1 } });
    if (j.stream) return sse([['message_start', { type: 'message_start', message: m([], null) }], ['content_block_start', { type: 'content_block_start', index: 0, content_block: { type: 'text', text: '' } }], ['content_block_delta', { type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text: 'Hello' } }], ['content_block_stop', { type: 'content_block_stop', index: 0 }], ['message_delta', { type: 'message_delta', delta: { stop_reason: 'end_turn', stop_sequence: null }, usage: { output_tokens: 1 } }], ['message_stop', { type: 'message_stop' }]]);
    const last = j.messages.at(-1).content, r = Array.isArray(last) && last.find((x) => x.type === 'tool_result'); return say(r ? m([{ type: 'text', text: `It is ${/(\d+ C)/.exec(JSON.stringify(r.content))[1]}.` }], 'end_turn') : m([{ type: 'tool_use', id: 't1', name: 'get_weather', input: { city: 'Cologne' } }], 'tool_use')); }
  say({ error: 'no such address' }, 404);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r)); const HOST = `http://127.0.0.1:${server.address().port}`;
// a PostgreSQL of its own, for this run only
let pg = null; async function postgres() {
  if (pg) return pg; const bin = join('/usr/lib/postgresql', readdirSync('/usr/lib/postgresql').sort().at(-1), 'bin'), dir = mkdtempSync(join(tmpdir(), 'code-pg-')); execFileSync('chown', ['postgres', dir]);
  const as = (c) => execFileSync('su', ['postgres', '-s', '/bin/bash', '-c', c], { stdio: 'pipe' }); as(`${bin}/initdb -D ${dir}/d -A trust -U postgres`); as(`${bin}/pg_ctl -D ${dir}/d -o "-p 5599 -k ${dir}" -w -l ${dir}/log start`);
  return (pg = { env: { PGHOST: dir, PGPORT: '5599', PGUSER: 'postgres', PATH: `${bin}:${process.env.PATH}` }, stop: () => { try { as(`${bin}/pg_ctl -D ${dir}/d -m immediate stop`); } catch {} rmSync(dir, { recursive: true, force: true }); } });
}
const PRE = `set -e
export GIT_CONFIG_GLOBAL=/dev/null GIT_AUTHOR_NAME=a GIT_AUTHOR_EMAIL=a@b GIT_COMMITTER_NAME=a GIT_COMMITTER_EMAIL=a@b
repo() { git init -q -b main . ; echo 1 > a; git add a; git commit -qm one; printf 'x.sh\\nt.sh\\norigin.git\\n' >> .git/info/exclude; }
origin() { git init -q --bare origin.git; git remote add origin ./origin.git; }
`;
async function trial(e) {
  if (e.lang === 'yaml') { const r = await sh('python3', ['-c', 'import sys,yaml; d=yaml.safe_load(sys.argv[1]); assert isinstance(d,dict) and d', e.code]); return { ...r, only: 'syntax' }; }
  if (e.test === null) return null;
  const dir = mkdtempSync(join(tmpdir(), 'code-')), here = (s) => (e.serve ? s.replaceAll('https://api.example.com', HOST).replaceAll('"https://"', '"http://"') : s), put = (t, by) => t.replace(/SNIPPET/g, () => by), env = { ...process.env, ...(e.models ? { OPENAI_BASE_URL: `${HOST}/v1`, OPENAI_API_KEY: 'x', ANTHROPIC_BASE_URL: HOST, ANTHROPIC_API_KEY: 'x' } : {}), NO_PROXY: '127.0.0.1,localhost', no_proxy: '127.0.0.1,localhost' }; flaky = 0;
  try {
    if (e.lang === 'python') { writeFileSync(join(dir, 'snippet.py'), `${here(e.code)}\n`); writeFileSync(join(dir, 't.py'), `${put(e.test, here(e.code))}\n`); return await sh('python3', ['-W', 'error::DeprecationWarning:__main__', 't.py'], { cwd: dir, env }); }
    if (e.lang === 'js') { writeFileSync(join(dir, 't.mjs'), `${/import assert/.test(e.code) ? '' : "import assert from 'node:assert/strict';\n"}${put(e.test, here(e.code))}\n`); return await sh('node', ['t.mjs'], { cwd: dir, env }); }
    if (e.lang === 'bash') { const more = e.pg ? (await postgres()).env : {}; writeFileSync(join(dir, 'x.sh'), `${here(e.code)}\n`); writeFileSync(join(dir, 't.sh'), `${PRE}${put(e.test, 'bash -e x.sh')}\n`); return await sh('bash', ['t.sh'], { cwd: dir, env: { ...env, ...more } }); }
    if (e.lang === 'sql') { const p = await postgres(), db = `t_${e.id.replace(/-/g, '_')}`; await sh('createdb', [db], { env: { ...env, ...p.env } }); writeFileSync(join(dir, 't.sql'), `\\set ON_ERROR_STOP 1\n${put(e.test, e.code)}\n`); const r = await sh('psql', ['-q', '-d', db, '-f', 't.sql'], { cwd: dir, env: { ...env, ...p.env } }); await sh('dropdb', ['--force', db], { env: { ...env, ...p.env } }); if (e.id === 'pg-user') await sh('psql', ['-c', 'drop role if exists reader'], { env: { ...env, ...p.env } }); return r; }
    return null;
  } finally { rmSync(dir, { recursive: true, force: true }); }
}
const day = new Date().toISOString().slice(0, 10), first = (c, a) => { try { return execFileSync(c, a, { encoding: 'utf8' }).trim().split('\n')[0]; } catch { return null; } }, lib = (n) => first('python3', ['-c', `import importlib.metadata as m; print(m.version('${n}'))`]);
const ON = { python: `Python ${first('python3', ['-V'])?.split(' ')[1]}`, js: `Node.js ${process.version.slice(1)}`, bash: `Bash ${/(\d+\.\d+)/.exec(first('bash', ['--version']))?.[1]}, Linux`, sql: `PostgreSQL ${/(\d+(?:\.\d+)?)/.exec(first('psql', ['--version']))?.[1]}` }, WITH = [[/^py-(?:csv|df|excel)/, 'pandas'], [/^py-(?:post|retry|timeout|download)/, 'requests'], [/^py-image/, 'pillow'], [/^py-yaml/, 'pyyaml'], [/^py-pytest/, 'pytest'], [/^ai-openai/, 'openai'], [/^ai-anthropic/, 'anthropic'], [/^ai-mcp/, 'mcp']];
const seen = new Map(), text = async (u) => { if (!seen.has(u)) { const r = await sh('curl', ['-s', '-m', '60', '-A', 'MareLiberum-session/1.0', `https://mareliberum.dev/read?url=${encodeURIComponent(u)}`]); seen.set(u, r.out); } return seen.get(u); };
const old = existsSync(join(ROOT, 'config/code.json')) ? new Map(JSON.parse(readFileSync(join(ROOT, 'config/code.json'), 'utf8')).entries.map((e) => [e.id, e])) : new Map(), out = []; let bad = 0;
// --inputs: only what a recipe needs to be run by somebody else; what was tried and read before stays as it is
if (has('--inputs')) { const j = JSON.parse(readFileSync(join(ROOT, 'config/code.json'), 'utf8')), by = new Map(book.map((e) => [e.id, e])), n = {}; for (const x of j.entries) { const e = by.get(x.id); if (!e || (only && !only.includes(x.id))) continue; const g = await inputOf(e, sh), t = thenOf(e), w = needsOf(e, g.given), { given, then, needs, run, code, source, read, tried, ...head } = x; for (const k of Object.keys(x)) delete x[k];
    Object.assign(x, head, g.given ? { given: g.given } : {}, { code: e.code }, t ? { then: t } : {}, w ? { needs: w } : {}, tried && g.run ? { run: g.run } : {}, { source }, read ? { read } : {}, tried ? { tried } : {}); n[g.run] = (n[g.run] || 0) + 1; }
  writeFileSync(join(ROOT, 'config/code.json'), `${JSON.stringify(j, null, 1)}\n`); console.log(n); server.close(); process.exit(0); }
for (const e of book) {
  if (only && !only.includes(e.id)) { if (old.has(e.id)) out.push(old.get(e.id)); continue; }
  // (since 3.282) and once more as somebody else gets it: alone in an empty folder, and where that ends with a name nobody set or a file that is not there, with the lines its test begins with
  const g = has('--no-given') ? { ...(old.get(e.id)?.given ? { given: old.get(e.id).given } : {}), run: old.get(e.id)?.run } : await inputOf(e, sh);
  const r = await trial(e); if (r && !r.ok) { bad++; console.log(`RED  ${e.id}\n${r.out.split('\n').filter(Boolean).slice(-7).map((l) => `       ${l.slice(0, 220)}`).join('\n')}`); }
  let read = old.get(e.id)?.source === e.source ? old.get(e.id).read : null; if (!has('--no-sources')) { const hold = new RegExp(e.proof.split('|').map((p) => p.replace(/[.*+?^${}()[\]\\]/g, '\\$&')).join('|'), 'i'), u = e.source.split('#')[0]; let t = await text(u), ok = hold.test(t) && t.length > 400; if (!ok && t.length > 50_000) { t = (await sh('curl', ['-s', '-m', '60', '-A', 'MareLiberum-session/1.0', `https://mareliberum.dev/read?url=${encodeURIComponent(u)}&mode=focused&q=${encodeURIComponent(e.proof)}`])).out; ok = hold.test(t.split('\n').slice(3).join('\n')); } /* a long page is cut: the part about it is asked for */ read = ok ? day : null; if (!ok) { bad++; console.log(`SRC  ${e.id} ${e.source} [${e.proof}] ${t.length} ${t.slice(0, 130).replace(/\n/g, ' ')}`); } }
  const libn = WITH.find(([re]) => re.test(e.id))?.[1]; out.push({ id: e.id, area: e.area, title: e.title, must: e.must, also: e.also, ...(e.not ? { not: e.not } : {}), ...(e.alone ? { alone: true } : {}), says: e.says, lang: e.lang, ...(g.given ? { given: g.given } : {}), code: e.code, ...(thenOf(e) ? { then: thenOf(e) } : {}), ...(needsOf(e, g.given) ? { needs: needsOf(e, g.given) } : {}), ...(r?.ok && g.run ? { run: g.run } : {}), source: e.source, ...(read ? { read } : {}), ...(r?.ok && !r.only ? { tried: { on: `${ON[e.lang]}${libn ? `, ${libn} ${lib(libn)}` : ''}`, at: day } } : {}) });
}
pg?.stop(); server.close(); console.log(`${out.length} entries, ${out.filter((e) => e.tried).length} tried, ${out.filter((e) => e.read).length} sources read, ${bad} to mend`);
if (has('--write')) writeFileSync(join(ROOT, 'config/code.json'), `${JSON.stringify({ format: 'mare.code/1', at: day, entries: out }, null, 1)}\n`);
process.exit(bad ? 1 : 0);
