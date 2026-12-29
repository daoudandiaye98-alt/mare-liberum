#!/usr/bin/env node
// Mare Liberum · do the lines still stand that the negative controls break? (since 3.282)
//   node tools/controls.mjs [toll shop …]     exit code 1 when one is gone
// A control names a file, a line in it and what to put there instead. When a change rewrites that line, the control breaks nothing any more and the proof says so,
// but only after it has run whole: change 381 lost an hour each to two of them, and the quick pass with --no-controls cannot see it. This only compares text, for
// all proofs in seconds, and tools/prove.mjs asks it before a whole row. It reads what stands plainly in the source, as [name, file, line, instead] or
// [file, line, instead]; a line that is put together while the proof runs is left to the proof.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const FILE = /^(?:[\w.-]+\/)*[\w.-]+\.(?:mjs|js|json|md|html|css|py|sh|txt)$/;
// one string as it stands in the source at i: what it says and where it ends; null for anything else, also for one with ${…} in it
function text(s, i) {
  const q = s[i]; if (q !== "'" && q !== '"' && q !== '`') return null; let j = i + 1;
  for (; j < s.length && s[j] !== q; j++) { if (s[j] === '\\') j++; else if (s[j] === '\n' && q !== '`') return null; else if (q === '`' && s[j] === '$' && s[j + 1] === '{') return null; }
  try { return [Function(`"use strict"; return ${s.slice(i, j + 1)}`)(), j + 1]; } catch { return null; }
}
const past = (s, i) => { while (/\s/.test(s[i] || '')) i++; return i; };
// the controls that stand plainly in one source: [{ file, line }]
export function controlsOf(source, has = () => true) {
  const out = [];
  for (let i = source.indexOf('['); i >= 0; i = source.indexOf('[', i + 1)) {
    const v = []; let j = past(source, i + 1);
    while (v.length < 4) { const t = text(source, j); if (!t) break; v.push(t[0]); j = past(source, t[1]); if (source[j] !== ',') break; j = past(source, j + 1); }
    const at = v.findIndex((x, k) => k < 2 && FILE.test(x) && has(x)); if (at < 0 || v.length < at + 3 || source[j] !== ']') continue;
    if (v[at + 1].length > 5 && !/^[\w./-]+$/.test(v[at + 1]) && v[at + 1] !== v[at + 2]) out.push({ file: v[at], line: v[at + 1] });
  }
  return out;
}
// the lines that are gone: [{ proof, file, line }]
export function lost(root, only = []) {
  const held = new Map(), read = (f) => { if (!held.has(f)) held.set(f, readFileSync(join(root, f), 'utf8')); return held.get(f); };
  return (existsSync(join(root, 'tools')) ? readdirSync(join(root, 'tools')) : []).filter((f) => f.endsWith('-proof.mjs') && (!only.length || only.includes(f.slice(0, -10)))).flatMap((f) => controlsOf(read(`tools/${f}`), (x) => existsSync(join(root, x)))
    .filter((c) => !read(c.file).includes(c.line)).map((c) => ({ proof: f.slice(0, -10), ...c })));
}
export const said = (l) => l.map((x) => `  ${x.proof}: gone from ${x.file}: ${JSON.stringify(x.line).slice(0, 160)}`).join('\n');

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const root = process.env.MARE_PROVE_ROOT || join(dirname(fileURLToPath(import.meta.url)), '..'), l = lost(root, process.argv.slice(2));
  console.log(l.length ? `${l.length} controls break a line that no longer stands\n${said(l)}` : 'every line that a control breaks still stands'); process.exit(l.length ? 1 : 0);
}
