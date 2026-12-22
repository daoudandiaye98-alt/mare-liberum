// Mare Liberum · which files a process read (since 3.250, order G-12): loaded with NODE_OPTIONS=--import by tools/prove.mjs while the map is made, never on
// the server. It wraps the ways of reading, lets everything through unchanged, and writes the names down when the process ends.
import fs from 'node:fs';
import { syncBuiltinESMExports } from 'node:module';
import { join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = process.env.MARE_READ_ROOT, dir = process.env.MARE_READ_LOG, seen = new Set();
if (root && dir) {
  const note = (p) => { try { if (p instanceof URL) p = fileURLToPath(p); else if (Buffer.isBuffer(p)) p = String(p); if (typeof p !== 'string') return; const f = resolve(p); if (f.startsWith(root + sep) && !f.includes('node_modules')) seen.add(f.slice(root.length + 1)); } catch {} };
  const wrap = (o, k) => { const was = o[k]; if (typeof was !== 'function') return; const f = function (...a) { note(a[0]); return was.apply(this, a); }; Object.defineProperties(f, { name: { value: was.name }, length: { value: was.length } }); for (const s of Object.getOwnPropertySymbols(was)) f[s] = was[s]; o[k] = f; };
  const write = fs.writeFileSync; for (const k of ['readFileSync', 'readFile', 'openSync', 'open', 'createReadStream', 'copyFileSync', 'copyFile', 'cpSync', 'readdirSync', 'readdir', 'opendirSync']) wrap(fs, k); for (const k of ['readFile', 'open', 'copyFile', 'cp', 'readdir', 'opendir']) wrap(fs.promises, k); syncBuiltinESMExports();
  process.on('exit', () => { try { write(join(dir, `reads-${process.pid}-${Date.now()}.txt`), [...seen].join('\n')); } catch {} });
}
