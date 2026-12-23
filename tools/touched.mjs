#!/usr/bin/env node
// Mare Liberum · which proofs a change can touch (since 3.250, order G-12). The whole row takes hours on two cores, and a small change waited for all of it.
//   node tools/touched.mjs <commit>            the proofs that can see what changed since then, one line each (or --json)
//   node tools/prove.mjs --touched <commit> --report <n>   proves these and carries the others over
// The good answer comes from the map (tools/cover.mjs): what each proof really ran through when the whole row stood at that commit. Without a map:
// A proof can see a file when it names it, or when a file it loads does, and so on down: imports, import('…'), new URL('…'), and every path in quotes that
// stands in the tree. The rule errs on the side of too many: a folder in quotes means all of it, and package.json, serve.mjs or a file nobody names means
// every proof. Proofs that measure time always run. Once a day the whole row runs all the same (docs/omega/release.md).
import { execFileSync } from 'node:child_process';
import { readFileSync, existsSync, statSync, readdirSync } from 'node:fs';
import { join, dirname, relative, normalize } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { changedPlaces, byMap } from './cover.mjs';

export const ALWAYS = Object.freeze(['immune', 'commission', 'lean', 'worksessions', 'server', 'selfquarantine']);
export const EVERYTHING = /^(?:package\.json|serve\.mjs)$/, LOOSE = /serve\.mjs|\.kill\(/; // prove, touched and cover choose and run; what a proof says does not hang on them
const CODE = /\.(?:mjs|js|cjs|ts|sh)$/, QUOTED = /(['"`])((?:\.{0,2}\/)?[\w@.-]+(?:\/[\w@.-]+)*)\1/g;
export function graphOf(root) {
  const seen = new Map(), dirs = new Map(), kind = (p) => { try { const s = statSync(join(root, p)); return s.isDirectory() ? 'dir' : s.isFile() ? 'file' : null; } catch { return null; } };
  const all = (d) => { if (dirs.has(d)) return dirs.get(d); const out = []; for (const e of readdirSync(join(root, d), { withFileTypes: true })) { if (e.name === 'node_modules' || e.name === '.git') continue; const p = join(d, e.name); if (e.isDirectory()) out.push(...all(p)); else out.push(p); } dirs.set(d, out); return out; };
  // what one file names: files, and folders as everything in them (the root itself and "tools", "node" alone are only words)
  const names = (f) => { if (seen.has(f)) return seen.get(f); const out = new Set(); seen.set(f, out); if (!CODE.test(f) || !existsSync(join(root, f))) return out; const src = readFileSync(join(root, f), 'utf8'), at = dirname(f);
    for (const m of src.matchAll(QUOTED)) { const w = m[2]; if (w.length < 3 || /^\.+\/?$/.test(w)) continue; for (const p of new Set([normalize(join(at, w)), normalize(w.replace(/^\//, '')), normalize(join('tools', w)), normalize(join('node', w)), normalize(join('config', w))])) { if (p.startsWith('..')) continue; const k = kind(p); if (k === 'file') out.add(p); else if (k === 'dir' && p.includes('/')) for (const x of all(p)) out.add(x); } }
    // imp('takt.mjs') and the like: the name alone, in node/
    for (const m of src.matchAll(/['"`]([\w-]+\.mjs)['"`]/g)) if (kind(join('node', m[1])) === 'file') out.add(join('node', m[1])); return out; };
  return { reach(start) { const got = new Set([start]), todo = [start]; while (todo.length) for (const n of names(todo.pop())) if (!got.has(n)) { got.add(n); if (CODE.test(n)) todo.push(n); } return got; } };
}
// proofs: { name: 'tools/x-proof.mjs' }, changed: [files] → { run: [names], why: { name: file }, all: reason | null }
export function touched(root, proofs, changed) {
  const names = Object.keys(proofs), whole = changed.find((f) => EVERYTHING.test(f)); if (whole) return { run: names, why: {}, all: whole };
  const g = graphOf(root), why = {}, known = new Set(); for (const n of names) { const r = g.reach(proofs[n]); for (const f of changed) if (r.has(f)) { known.add(f); why[n] ??= f; } }
  const lost = changed.find((f) => !known.has(f) && !/^(?:docs|artifacts)\/|\.md$/.test(f)); if (lost) return { run: names, why, all: `${lost}: no proof names it` };
  return { run: names.filter((n) => why[n] || ALWAYS.includes(n)), why, all: null };
}
export const proofsOf = (root) => Object.fromEntries(Object.entries(JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).scripts).filter(([k]) => k.startsWith('proof:')).map(([k, v]) => [k.slice(6), /(tools\/[\w./-]+\.mjs)/.exec(v)?.[1]]).filter(([, f]) => f));
// the map of a commit lies beside the repository's own folder of git, never in the tree: it is measured, not written
export const mapFile = (root, commit) => join(execFileSync('git', ['-C', root, 'rev-parse', '--path-format=absolute', '--git-common-dir'], { encoding: 'utf8' }).trim(), 'mare-map', `${commit}.json.gz`);
export function readMap(root, commit) { try { return JSON.parse(gunzipSync(readFileSync(mapFile(root, commit)))); } catch { return null; } }
// what a change since a commit touches: by the map of that commit when there is one, else by the names alone (which says nearly everything)
export function choose(root, since, to = 'HEAD') {
  const git = (...a) => execFileSync('git', ['-C', root, ...a], { encoding: 'utf8', maxBuffer: 512e6 }).trim(), from = git('rev-parse', since), proofs = proofsOf(root), map = readMap(root, from), changed = changedPlaces(root, from, to), files = Object.keys(changed);
  if (!map) { const r = touched(root, proofs, files); return { ...r, all: r.all || 'no map of that commit' }; }
  // package.json: only the version and the list of proofs may differ, anything else asks for all of them
  if (changed['package.json']) { const bare = (t) => { const j = JSON.parse(t); delete j.version; j.scripts = Object.fromEntries(Object.entries(j.scripts).filter(([k]) => !k.startsWith('proof'))); return JSON.stringify(j); }; if (bare(git('show', `${from}:package.json`)) !== bare(git('show', `${to}:package.json`))) return { run: Object.keys(proofs), why: {}, all: 'package.json' }; delete changed['package.json']; }
  const whole = Object.keys(changed).find((f) => EVERYTHING.test(f)); if (whole) return { run: Object.keys(proofs), why: {}, all: whole };
  const text = (p) => readFileSync(join(root, proofs[p]), 'utf8'), r = byMap(map, changed, proofs, text), why = { ...r.why };
  for (const p of Object.keys(proofs)) if (!why[p]) { if (ALWAYS.includes(p)) why[p] = 'measures time'; else if (LOOSE.test(text(p))) why[p] = 'starts a server of its own, which the map does not see to the end'; }
  return { run: Object.keys(proofs).filter((p) => why[p]), why, all: null };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const root = process.env.MARE_PROVE_ROOT || join(dirname(fileURLToPath(import.meta.url)), '..'), since = process.argv.slice(2).find((a) => !a.startsWith('--')); if (!since) { console.error('node tools/touched.mjs <commit>'); process.exit(2); }
  const r = choose(root, since); if (process.argv.includes('--json')) console.log(JSON.stringify(r, null, 1)); else { console.error(`${r.run.length} of ${Object.keys(proofsOf(root)).length} proofs${r.all ? ` (all: ${r.all})` : ''}`); console.log(r.run.join(' ')); }
}
