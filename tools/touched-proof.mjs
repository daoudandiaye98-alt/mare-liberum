// Mare Liberum · proof of the choice of proofs (tools/touched.mjs, cover.mjs, readlog.mjs, prove.mjs --touched), since 3.250 (order G-12).
// A small repository of its own is built, its whole row run, and then changed in one place after the other: exactly the proofs that ran through the place are
// asked again, never fewer. Negative controls at the end. No network. node tools/touched-proof.mjs [--no-controls]
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync, cpSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { proof, say, finish, noNetwork } from './omega-kit.mjs';
noNetwork(); const { ran } = await import('./cover.mjs'); const TOOLS = dirname(fileURLToPath(import.meta.url)), R = mkdtempSync(join(tmpdir(), 'mare-touched-')), clean = { ...process.env }; for (const k of ['NODE_V8_COVERAGE', 'NODE_OPTIONS', 'MARE_READ_LOG', 'MARE_READ_ROOT', 'MARE_PROVE_ROOT', 'MARE_PROVE_NOMAP']) delete clean[k];
const git = (...a) => execFileSync('git', ['-C', R, '-c', 'user.name=t', '-c', 'user.email=t@t', ...a], { encoding: 'utf8' }).trim(), put = (f, t) => { mkdirSync(dirname(join(R, f)), { recursive: true }); writeFileSync(join(R, f), t); }, run = (...a) => { const r = spawnSync(process.execPath, a, { cwd: R, env: clean, encoding: 'utf8' }); return { code: r.status, out: r.stdout + r.stderr }; };
process.on('exit', () => rmSync(R, { recursive: true, force: true }));
for (const f of ['prove.mjs', 'touched.mjs', 'cover.mjs', 'readlog.mjs', 'controls.mjs']) cpSync(join(TOOLS, f), join(R, 'tools', f));
const CORE = "import { one } from './a.mjs';\nimport { readFileSync } from 'node:fs';\nexport const VERSION = '1.0.0';\nexport const first = (x) => { if (x > 1) return one(x) + 1; return 0; }; export const second = (x) => { return x * 2; };\nexport function third() { return JSON.parse(readFileSync(new URL('../config/three.json', import.meta.url), 'utf8')).n; }\n";
put('node/a.mjs', 'export const one = (x) => x;\n'); put('node/core.mjs', CORE); put('config/three.json', '{"n":3}\n'); put('config/card.json', '{"version": "1.0.0", "n": 1}\n');
const P = (name, body) => put(`tools/${name}-proof.mjs`, `import assert from 'node:assert/strict';\nimport * as c from '../node/core.mjs';\n${body}\n`);
P('one', 'assert.equal(c.first(2), 3);'); P('two', 'assert.equal(c.second(2), 4);'); P('three', 'assert.equal(c.third(), 3);'); P('ver', "import { readFileSync as r } from 'node:fs'; assert.equal(JSON.parse(r(new URL('../config/card.json', import.meta.url), 'utf8')).version, c.VERSION);");
const pack = (more = {}, v = '1.0.0') => put('package.json', JSON.stringify({ name: 't', type: 'module', version: v, scripts: { ...Object.fromEntries(['one', 'two', 'three', 'ver'].map((n) => [`proof:${n}`, `node tools/${n}-proof.mjs`])), ...more } })); pack();
git('init', '-q', '-b', 'main'); git('add', '-A'); git('commit', '-qm', 'a'); const A = git('rev-parse', 'HEAD');
const after = (change) => { change(); git('add', '-A'); git('commit', '-qm', 'x'); const r = run('tools/touched.mjs', A, '--json'); git('reset', '-q', '--hard', A); const j = JSON.parse(r.out); return j.all ? `all: ${j.all}` : j.run.join(' '); }, core = (a, b) => () => { assert.ok(CORE.includes(a)); put('node/core.mjs', CORE.replace(a, b)); };
say('the choice of proofs');
await proof('without a map every proof that can name the file is asked; the whole row writes the map, a part of it does not', () => {
  assert.match(after(core('x * 2', 'x + x')), /^all: no map/); let r = run('tools/prove.mjs', 'one', '--lanes', '1'); assert.equal(r.code, 0, r.out); assert.ok(!existsSync(join(R, '.git/mare-map', `${A}.json.gz`)));
  r = run('tools/prove.mjs', '--lanes', '2'); assert.equal(r.code, 0, r.out); assert.match(r.out, /the map of/); assert.ok(existsSync(join(R, '.git/mare-map', `${A}.json.gz`)));
});
await proof('two functions on one line: only the proof that ran the one that changed; a place nobody ran asks nobody', () => {
  assert.equal(after(core('x * 2', 'x + x')), 'two'); assert.equal(after(core('one(x) + 1', 'one(x) + 2 - 1')), 'one'); assert.equal(after(core('return 0;', 'return 7;')), ''); assert.equal(after(core('return x * 2', 'if (!x) return 0; return x * 2')), 'two');
  assert.deepEqual([ran([4, 10], 10, 10), ran([4, 10], 4, 4), ran([4, 10], 11, 11), ran([4, 10], 10, 12), ran([4, 10], 9, 12)], [true, true, false, false, true], 'something put in at the very edge belongs to both sides');
  assert.equal(after(() => put('node/a.mjs', 'export const one = (x) => 0 + x;\n')), 'one');
});
await proof('a file that is only read counts where it was read; a comment, an import, a new function count nowhere; a place run at loading counts everywhere', () => {
  assert.equal(after(() => put('config/three.json', '{"n": 3}\n')), 'three'); assert.equal(after(core("import { one } from './a.mjs';", "import { one } from './a.mjs'; // the one\nimport { cpus } from 'node:os';")), ''); assert.equal(after(core('export function third', 'export const fourth = (x) => x;\nexport function third')), '');
  assert.equal(after(core('export function third', 'globalThis.x = 1;\nexport function third')), 'one two three ver'); assert.equal(after(() => put('tools/two-proof.mjs', "import assert from 'node:assert/strict'; assert.ok(1);\n")), 'two');
});
await proof('a release asks only the proofs that speak of versions; a new proof is asked, another word in package.json asks all', () => {
  assert.equal(after(() => { put('node/core.mjs', CORE.replace("'1.0.0'", "'1.1.0'")); put('config/card.json', '{"version": "1.1.0", "n": 1}\n'); pack({}, '1.1.0'); }), 'ver'); assert.equal(after(() => put('config/card.json', '{"version": "1.1.0", "n": 2}\n')), 'ver');
  assert.equal(after(() => { P('five', ''); pack({ 'proof:five': 'node tools/five-proof.mjs' }); }), 'five'); assert.match(after(() => pack({ start: 'node x' })), /^all: package\.json/);
});
await proof('prove.mjs --touched runs just these, and is red when one of them is', () => {
  put('node/core.mjs', CORE.replace('x * 2', 'x * 3')); git('add', '-A'); git('commit', '-qm', 'x'); const r = run('tools/prove.mjs', '--touched', A, '--lanes', '1'); git('reset', '-q', '--hard', A); assert.equal(r.code, 1); assert.match(r.out, /1 of 4 proofs can see/); assert.match(r.out, /RED {2}two/); assert.ok(!/ok {3}one/.test(r.out));
});
await proof('a row that was cut off goes on: what held at this commit is not asked again, what was red or not reached is, and nothing of another commit counts', () => {
  const L = mkdtempSync(join(tmpdir(), 'mare-row-')), book = join(L, 'row.ndjson'); let r = run('tools/prove.mjs', '--lanes', '1', '--logs', L); assert.equal(r.code, 0, r.out); const lines = readFileSync(book, 'utf8').split('\n').filter(Boolean); assert.equal(lines.length, 4); assert.ok(lines.every((l) => JSON.parse(l).commit === A && JSON.parse(l).map));
  const part = lines.slice(0, 2), names = part.map((l) => JSON.parse(l).s), third = JSON.parse(lines[2]).s; writeFileSync(book, `${part.join('\n')}\n${JSON.stringify({ commit: A, s: third, ok: false, secs: 1 })}\n${JSON.stringify({ commit: 'f'.repeat(40), s: JSON.parse(lines[3]).s, ok: true, secs: 1 })}\n{"commit":"torn`);
  rmSync(join(R, '.git/mare-map'), { recursive: true, force: true }); r = run('tools/prove.mjs', '--lanes', '1', '--resume', '--logs', L); assert.equal(r.code, 0, r.out); assert.match(r.out, /2 of 4 held at/); for (const n of names) assert.ok(!r.out.includes(`ok   ${n} `), n); assert.match(r.out, new RegExp(`ok   ${third} .*3/4`)); const end = JSON.parse(r.out.split('\n').find((l) => l.startsWith('{"commit"'))); assert.deepEqual([end.held, end.of, end.went_on_after], [4, 4, 2]); assert.ok(existsSync(join(R, '.git/mare-map', `${A}.json.gz`)), 'the map is whole again');
  // the same folder without --resume: everything is asked
  r = run('tools/prove.mjs', '--lanes', '1', '--logs', L); assert.match(r.out, /ok {3}\w+ \d+s \(1\/4\)/); assert.ok(!/before the row was cut off/.test(r.out)); rmSync(L, { recursive: true, force: true });
});
await proof('a control whose line is gone is told before the row begins, in seconds; one that is put together or stands is left alone', () => {
  const ctl = (line) => () => { P('two', `assert.equal(c.second(2), 4); export const C = [['twice is thrice', 'node/core.mjs', ${JSON.stringify(line)}, 'return x * 3;'], ['made while it runs', 'node/core.mjs', \`return \${1}\`, ''], ['node/a.mjs', 'config/three.json', 'node/core.mjs']];`); git('add', '-A'); git('commit', '-qm', 'x'); };
  ctl('return x * 2;')(); let r = run('tools/controls.mjs'); assert.equal(r.code, 0, r.out); r = run('tools/prove.mjs', '--lanes', '2'); assert.equal(r.code, 0, r.out); git('reset', '-q', '--hard', A);
  ctl('return x + x;')(); r = run('tools/controls.mjs'); assert.equal(r.code, 1); assert.match(r.out, /two: gone from node\/core\.mjs: "return x \+ x;"/); assert.equal(run('tools/controls.mjs', 'one').code, 0);
  r = run('tools/prove.mjs', '--lanes', '2'); assert.equal(r.code, 2, r.out); assert.match(r.out, /not begun: 1 controls/); assert.ok(!/ok {3}/.test(r.out)); r = run('tools/prove.mjs', 'one', '--lanes', '1'); assert.equal(r.code, 0, r.out); git('reset', '-q', '--hard', A);
});
await finish('touched-proof.mjs', [['a row begins although a control breaks nothing', 'tools/prove.mjs', 'if (gone.length) {', 'if (false) {'], ['every string counts as standing', 'tools/controls.mjs', '!read(c.file).includes(c.line)', 'false'], ['what held at another commit counts', 'tools/prove.mjs', 'if (x.commit !== commit ||', 'if ('], ['what was red counts as held', 'tools/prove.mjs', 'if (x.ok) { out.set(x.s', 'if (true) { out.set(x.s'], ['the place before a point is not looked at', 'tools/cover.mjs', 'const a = from === to ? from - 1 : from', 'const a = from === to ? from + 1 : from'], ['files that were read are not asked', 'tools/cover.mjs', 'm.reads.some((x) => x === f', 'm.reads.some((x) => x === null'], ['a map is written by a part of the row', 'tools/prove.mjs', 'const mapping = want.length === all.length &&', 'const mapping ='], ['the version counts for nobody', 'tools/cover.mjs', 'if (c.release && SPEAKS', 'if (false && SPEAKS']]);
