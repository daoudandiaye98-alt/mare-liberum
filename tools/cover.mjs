// Mare Liberum · what a proof really ran through (since 3.250, order G-12). Which files a proof can reach says little here: 184 of 189 load node/core.mjs, and
// that loads everything. So the engine of Node itself writes down which places were run (NODE_V8_COVERAGE), once for each proof while the whole row runs, and
// a later change is held against that: a proof is touched when it ran the very place that changed, or reads a file that is no code and changed.
//   ranThrough(folder, root)      → { 'node/x.mjs': [from, to, from, to, …] } places in the text, of all processes that wrote into the folder
//                                 'reads' beside it: the files the same processes read (tools/readlog.mjs), folders among them
//   changedPlaces(root, a, b)     → { file: { spans: [[from, to], …] of the old text, fresh, text } }; from === to: something was only put in there
//   byMap(map, changed, proofs, text) → { run, why }
// Places and not lines, because a function here is often one long line whose first word runs in every process. What changes nothing by itself is left out: a
// comment, an import, a new function at the outermost level; whoever uses the new name does so at another place that changed too.
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync, rmSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

export function ranThrough(dir, root) {
  const got = new Map(), size = new Map(), reads = new Set();
  for (const f of readdirSync(dir)) { if (f.startsWith('reads-')) { for (const l of readFileSync(join(dir, f), 'utf8').split('\n')) if (l) reads.add(l); continue; } let j; try { j = JSON.parse(readFileSync(join(dir, f), 'utf8')); } catch { continue; }
    for (const s of j.result || []) { if (!s.url?.startsWith('file:')) continue; let p; try { p = relative(root, fileURLToPath(s.url)); } catch { continue; } if (p.startsWith('..') || p.includes('node_modules')) continue;
      if (!size.has(p)) try { size.set(p, readFileSync(join(root, p), 'utf8').length); } catch { continue; } const n = size.get(p); if (n === undefined) continue;
      // outer places first, inner ones over them: the order in which the engine means them
      const ran = new Uint8Array(n); for (const fn of [...s.functions].sort((a, b) => a.ranges[0].startOffset - b.ranges[0].startOffset || b.ranges[0].endOffset - a.ranges[0].endOffset)) for (const r of fn.ranges) ran.fill(r.count > 0 ? 1 : 0, r.startOffset, Math.min(n, r.endOffset));
      const all = got.get(p); if (!all) got.set(p, ran); else for (let i = 0; i < n; i++) all[i] |= ran[i]; } }
  const pack = (a) => { const out = []; let on = 0; for (let i = 0; i <= a.length; i++) { const v = i < a.length ? a[i] : 0; if (v !== on) { out.push(i); on = v; } } return out; };
  return { ...Object.fromEntries([...got].map(([p, a]) => [p, pack(a)])), reads: [...reads].sort() };
}
// a release changes these in every file that names it, and nothing else with it; the proofs that speak about versions are asked all the same (byMap)
const V = /\b\d+\.\d+\.\d+\b/g, ROW = /^\s*(?:export const VERSION = '[\d.]+';.*|\['\d+\.\d+\.\d+', .*\],)$/, SPEAKS = /RELEASES|\bVERSION\b|\/health\b.*version/;
const IMPORT = /^\s*(?:import\s[^;]*from\s*['"][^'"]+['"];?|import\s*['"][^'"]+['"];?|\/\/.*|\*.*|\/\*.*|)\s*(?:\/\/.*)?$/, NEW = /^(?:export )?(?:async )?function\*? \w+\(|^(?:export )?const \w+ = (?:async )?(?:\([^)]*\)|\w+) =>/, CODE = /\.(?:mjs|js|cjs)$/;
export function changedPlaces(root, a, b = 'HEAD') {
  const git = (...x) => execFileSync('git', ['-C', root, ...x], { encoding: 'utf8', maxBuffer: 512e6 }), out = {}, starts = (t) => { const s = [0]; for (let i = t.indexOf('\n'); i !== -1; i = t.indexOf('\n', i + 1)) s.push(i + 1); return s; };
  for (const row of git('diff', '--name-status', '--no-renames', a, b).split('\n').filter(Boolean)) { const [how, p] = row.split('\t'), c = out[p] = { spans: [], fresh: how === 'A', text: !CODE.test(p) }; if (c.text || how !== 'M') { if (how === 'D') c.spans.push([0, 1e9]); else if (how === 'M' && git('show', `${a}:${p}`).replace(V, '') === git('show', `${b}:${p}`).replace(V, '')) c.release = c.only = true; continue; }
    const old = git('show', `${a}:${p}`), neu = git('show', `${b}:${p}`), so = starts(old), sn = starts(neu), cut = (s, t, from, n) => t.slice(s[from - 1] ?? t.length, s[from - 1 + n] ?? t.length);
    for (const m of git('diff', '-U0', '--no-color', '--no-renames', a, b, '--', p).matchAll(/^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/gm)) { const [o, on, n, nn] = [Number(m[1]), m[2] === undefined ? 1 : Number(m[2]), Number(m[3]), m[4] === undefined ? 1 : Number(m[4])];
      const x = on ? cut(so, old, o, on) : '', y = nn ? cut(sn, neu, n, nn) : '', dull = (t) => t.split('\n').every((l) => IMPORT.test(l) || (ROW.test(l) && (c.release = true))); if (dull(x) && dull(y)) continue; // comments and imports on both sides
      if (!on) { const at = so[o] ?? old.length; if (y.split('\n').every((l) => IMPORT.test(l) || NEW.test(l) || /^[\s})\]]/.test(l)) && NEW.test(y.split('\n').find((l) => !IMPORT.test(l)) || '')) continue; c.spans.push([at, at]); continue; }
      const pair = (s, t, at) => { if (s === t) return; let i = 0; while (i < s.length && i < t.length && s[i] === t[i]) i++; let k = 0; while (k < s.length - i && k < t.length - i && s[s.length - 1 - k] === t[t.length - 1 - k]) k++; c.spans.push([at + i, at + s.length - k]); };
      const xs = x.split('\n'), ys = y.split('\n'); if (on === nn) { let at = so[o - 1]; xs.forEach((s, i) => { if (!(dull(s) && dull(ys[i] ?? ''))) pair(s, ys[i] ?? '', at); at += s.length + 1; }); } else pair(x, y, so[o - 1]); } }
  return out;
}
// did any place between from and to run (for a point: the place before it or behind it)
export const ran = (r, from, to) => { const a = from === to ? from - 1 : from, b = from === to ? to + 1 : to; for (let i = 0; i < r.length; i += 2) { if (r[i] < b && r[i + 1] > a) return true; if (r[i] >= b) return false; } return false; };
// map: { proof: { file: places } }, files: { proof: its own file }, text(proof) → its own source
export function byMap(map, changed, files, text) {
  const why = {}; for (const p of Object.keys(files)) { const m = map[p]; if (!m) { why[p] = 'it is not on the map'; continue; }
    for (const [f, c] of Object.entries(changed)) { if (/^(?:docs|artifacts)\//.test(f)) continue; if (f === files[p]) { why[p] = f; break; }
      if (c.release && SPEAKS.test(text(p))) { why[p] = `${f}: the version`; break; } if (c.only) continue;
      if (c.text) { if (m.reads.some((x) => x === f || f.startsWith(`${x}/`))) { why[p] = f; break; } continue; } if (c.fresh) { const d = f.slice(0, Math.max(0, f.lastIndexOf('/'))); if (m.reads.includes(d)) { why[p] = `${f}: new in a folder it lists`; break; } continue; } // else a new file is reached only through a place that changed
      const r = m[f]; if (!r) { if (m.reads.includes(f)) { why[p] = `${f} (read)`; break; } continue; }
      const s = c.spans.find(([x, y]) => ran(r, x, y)); if (s) { why[p] = `${f} at ${s[0]}`; break; } } }
  return { run: Object.keys(why), why };
}
export const cleared = (dir) => rmSync(dir, { recursive: true, force: true });
