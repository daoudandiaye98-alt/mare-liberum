#!/usr/bin/env node
// Mare Liberum · are the negative controls still aimed at something? (since 3.259). A control breaks one line of the code and wants its proof to fail; when the line was rewritten, the control breaks
// nothing any more, and that came to light only after hours, in the whole row: three times in the night of 24 December 2026. This reads every control that names a file and a line as a plain
// string, and says in a second which line stands there no more. It runs nothing and judges no proof.
//   node tools/controls.mjs [--check]     --check ends red when a line is gone
import { readdirSync, readFileSync, existsSync } from 'node:fs'; import { join, dirname } from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url'; import vm from 'node:vm';
const STR = String.raw`'(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"|` + '`(?:[^`\\\\$]|\\\\.|\\$(?!\\{))*`', FILE = String.raw`(?:node|tools|config|site|clients|plugins)\/[\w./-]+`;
const CONTROL = new RegExp(`\\[\\s*(?:${STR}),\\s*(?:'(${FILE})'|([A-Z][A-Z0-9_]*)),\\s*(${STR}),(?!\\s*'(?:${FILE})')`, 'g'), NAMES = new RegExp(`(?:const |, )([A-Z][A-Z0-9_]*) = '(${FILE})'`, 'g');
// → { read: how many were found, gone: [{ proof, file, line }] }
export function controlsOf(root, proofs = readdirSync(join(root, 'tools')).filter((f) => f.endsWith('-proof.mjs'))) {
  const text = new Map(), codeOf = (f) => { if (!text.has(f)) text.set(f, existsSync(join(root, f)) ? readFileSync(join(root, f), 'utf8') : null); return text.get(f); }, gone = []; let read = 0;
  for (const proof of proofs) { const s = readFileSync(join(root, 'tools', proof), 'utf8'), names = Object.fromEntries([...s.matchAll(NAMES)].map((m) => [m[1], m[2]]));
    for (const m of s.matchAll(CONTROL)) { const file = m[1] || names[m[2]], code = file && codeOf(file); if (!code) continue; let line; try { line = vm.runInNewContext(m[3], {}, { timeout: 50 }); } catch { continue; } if (typeof line !== 'string' || !line) continue; read++; if (!code.includes(line)) gone.push({ proof, file, line }); } }
  return { read, gone };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) { const { read, gone } = controlsOf(join(dirname(fileURLToPath(import.meta.url)), '..')); for (const g of gone) console.log(`${g.proof} · ${g.file} · ${g.line.replace(/\s+/g, ' ').slice(0, 160)}`); console.log(`${read} controls read, ${gone.length} without their line`); process.exit(gone.length && process.argv.includes('--check') ? 1 : 0); }
