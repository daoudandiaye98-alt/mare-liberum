#!/usr/bin/env node
// Mare Liberum · all proofs of the repository in one run (since 3.222): what a paid runner did before, on the machine you are on.
//   node tools/prove.mjs                  every script proof:* of package.json but "proof" (it asks the live catalogues of strangers)
//   node tools/prove.mjs toll shop doors  only these
//   node tools/prove.mjs --report <n>     and hangs the result on change <n> at the dock (tools/dock.mjs)
//   node tools/prove.mjs a b --report <n> --base <commit>   only these ran anew, the others held at <commit>, whose row stands at the change
//   node tools/prove.mjs --touched <commit> --report <n>    (since 3.250) only what the change since that commit can touch, by the map of that commit; the
//                                         others are carried over (tools/cover.mjs; the map is written whenever the whole row runs)
//   --resume --logs <folder>              (since 3.264) goes on where a row was cut off, as when the machine was started anew on 25 December after 121 of 274:
//                                         what held at this very commit is not asked again, what was red or not reached is
//   --lanes 3 · --logs <folder>           how many at once (the cores, 2 to 4) · where each proof writes what it said
// A row that ran whole names no base, also where --touched chose all of it (since 3.253: change 340 was refused for a base it did not need).
// The two long ones start first. A proof that measures time can fail on a busy machine: those few are asked once more, alone.
// Exit code 0 only when every proof held. The commit is noted at the start and has to be the same, and clean, at the end.
import { readFileSync, mkdtempSync, mkdirSync, openSync, closeSync, appendFileSync, existsSync } from 'node:fs';
import { spawn, execFileSync } from 'node:child_process';
import { cpus, tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { gzipSync } from 'node:zlib';
import { writeFileSync } from 'node:fs';
import { choose, mapFile } from './touched.mjs';
import { ranThrough, cleared } from './cover.mjs';
import { lost, said } from './controls.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), argv = process.argv.slice(2), take = (k) => { const i = argv.indexOf(k); return i < 0 ? undefined : argv.splice(i, 2)[1]; };
const resume = argv.includes('--resume'); if (resume) argv.splice(argv.indexOf('--resume'), 1);
const report = take('--report'), touchedSince = take('--touched'), base = take('--base') || touchedSince, lanes = Math.min(8, Math.max(1, Number(take('--lanes')) || Math.min(4, Math.max(2, cpus().length)))), logs = take('--logs') || mkdtempSync(join(tmpdir(), 'mare-prove-')), root = process.env.MARE_PROVE_ROOT || ROOT; mkdirSync(logs, { recursive: true });
const all = Object.keys(JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).scripts).filter((s) => s.startsWith('proof:')).map((s) => s.slice(6)), chosen = touchedSince ? choose(root, touchedSince) : null, want = argv.length ? argv.map((s) => s.replace(/^proof:/, '')) : chosen ? all.filter((s) => chosen.run.includes(s)) : all, unknown = want.filter((s) => !all.includes(s)); if (unknown.length) { console.error(`no such proof: ${unknown.join(', ')}`); process.exit(2); }
if (report && want.length < all.length && !base) { console.error('a change needs the whole row, or --base <commit> whose row stands at it'); process.exit(2); }
const git = (...a) => execFileSync('git', ['-C', root, ...a], { encoding: 'utf8' }).trim(), commit = git('rev-parse', 'HEAD'), dirty = () => git('status', '--porcelain', '--untracked-files=no'); if (report && dirty()) { console.error('the tree has changes that are not committed: a result belongs to a commit'); process.exit(2); }
// (since 3.255) results are carried over only from the row that stands at the same change. A new change has none, so its first row runs whole: change 342 ran 237 of
// 239 for two hours and its report was refused
if (report && base && want.length < all.length) {
  const at = await (await import('./dock.mjs')).standing(report), from = git('rev-parse', base);
  if (at !== from) { const why = `the results at change ${report} are of ${at ? at.slice(0, 9) : 'no commit yet'}, not of ${from.slice(0, 9)}`; if (!touchedSince) { console.error(`${why}: nothing can be carried over`); process.exit(2); } console.log(`${why}: the whole row runs`); want.splice(0, want.length, ...all); chosen.all = 'nothing to carry over'; }
}
// (since 3.282) a control that breaks a line which no longer stands makes its proof red after its whole run: a second of comparing text says so before the row begins
if (want.length === all.length) { const gone = lost(root); if (gone.length) { console.error(`the row is not begun: ${gone.length} controls break a line that no longer stands\n${said(gone)}`); process.exit(2); } }
if (chosen) console.log(`${want.length} of ${all.length} proofs can see what changed${chosen.all ? ` (all: ${chosen.all})` : ''}`);
// the whole row, clean, and nobody said no: every proof writes down what it ran through, for the changes that come after this commit
const mapping = want.length === all.length && !dirty() && !process.env.MARE_PROVE_NOMAP, map = {}; if (mapping) mkdirSync(join(logs, 'ran'), { recursive: true });
const LONG = ['toll', 'shop'], TIMED = new Set(['immune', 'commission', 'lean', 'worksessions', 'server', 'selfquarantine']), MS = Number(process.env.MARE_PROVE_MS || (mapping ? 120 : 60) * 60e3); // the map makes the two long ones slower
let plain = false; const run = (s, again = '') => new Promise((done) => { const t0 = Date.now(); if (mapping && !plain) mkdirSync(join(logs, 'ran', s), { recursive: true }); const fd = openSync(join(logs, `${s}${again}.log`), 'w'), c = spawn('npm', ['run', '-s', `proof:${s}`], { cwd: root, stdio: ['ignore', fd, fd], detached: true, ...(mapping && !plain ? { env: { ...process.env, NODE_V8_COVERAGE: join(logs, 'ran', s), MARE_READ_ROOT: root, MARE_READ_LOG: join(logs, 'ran', s), NODE_OPTIONS: `${process.env.NODE_OPTIONS || ''} --import=${pathToFileURL(join(ROOT, 'tools/readlog.mjs')).href}`.trim() } } : {}) }), t = setTimeout(() => { try { process.kill(-c.pid, 'SIGKILL'); } catch {} }, MS); const end = (code) => { clearTimeout(t); closeSync(fd); if (mapping && !plain) { try { map[s] = ranThrough(join(logs, 'ran', s), root); } catch {} cleared(join(logs, 'ran', s)); } done([s, code === 0, Math.round((Date.now() - t0) / 1000)]); }; c.on('close', end); c.on('error', () => end(1)); });
// (since 3.264) every result stands in the folder of the row as soon as it is known, with the commit it belongs to
const book = join(logs, 'row.ndjson'), out = new Map(), had = []; if (resume) { for (const l of existsSync(book) ? readFileSync(book, 'utf8').split('\n') : []) { let x; try { x = JSON.parse(l); } catch { continue; } if (x.commit !== commit || !want.includes(x.s)) continue; if (x.ok) { out.set(x.s, [x.s, true, x.secs]); if (x.map) map[x.s] = x.map; else delete map[x.s]; } else out.delete(x.s); } had.push(...out.keys()); console.log(`${had.length} of ${want.length} held at ${commit.slice(0, 9)} before the row was cut off`); }
const write = (r) => appendFileSync(book, `\n${JSON.stringify({ commit, s: r[0], ok: r[1], secs: r[2], at: new Date().toISOString(), ...(map[r[0]] ? { map: map[r[0]] } : {}) })}\n`);
const t0 = Date.now(), queue = [...LONG.filter((s) => want.includes(s)), ...want.filter((s) => !LONG.includes(s))].filter((s) => !out.has(s));
await Promise.all(Array.from({ length: lanes }, async () => { while (queue.length) { const r = await run(queue.shift()); out.set(r[0], r); write(r); console.log(`${r[1] ? 'ok  ' : 'RED '} ${r[0]} ${r[2]}s (${out.size}/${want.length})`); } }));
// a red one that measures time, or that ran while the map was made (which slows it and stands in its environment), is asked once more, alone and as it is; what is
// green only then stays off the map and is asked at every change
for (const r of [...out.values()].filter((x) => !x[1] && (TIMED.has(x[0]) || mapping))) { delete map[r[0]]; plain = true; const x = await run(r[0], '.again'); console.log(`${x[1] ? 'ok  ' : 'RED '} ${x[0]} alone ${x[2]}s`); out.set(x[0], x); write(x); }
const list = want.map((s) => out.get(s)), red = list.filter((x) => !x[1]).map((x) => x[0]), same = git('rev-parse', 'HEAD') === commit && (!report || !dirty());
console.log(JSON.stringify({ commit, held: list.length - red.length, of: list.length, red, ...(had.length ? { went_on_after: had.length } : {}), secs: Math.round((Date.now() - t0) / 1000), logs }));
if (!same) { console.error('the tree changed while the proofs ran: this result belongs to no commit'); process.exit(3); }
// a proof that stayed red, or was green only when asked alone, is not on the map: it is asked at every change until a whole row maps it
if (mapping && Object.keys(map).length) { const f = mapFile(root, commit); mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, gzipSync(JSON.stringify(map))); console.log(`the map of ${commit.slice(0, 9)} is written`); }
if (report) { const { api } = await import('./dock.mjs'), r = await api({ op: 'proofs', n: Number(report), result: { commit, of: all.length, ...(base && want.length < all.length ? { base: git('rev-parse', base) } : {}), secs: Math.round((Date.now() - t0) / 1000), list } }); console.log(`noted at change ${r.change.n}`); }
process.exit(red.length ? 1 : 0);
