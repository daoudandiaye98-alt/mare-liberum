// Mare Liberum · freeze a plugin into the release the node hands out (node/plugrepo.mjs): clients/plug/<name>@<version>.json
//   node tools/plugpack.mjs            every plugin whose version is not frozen yet; says which ones changed under a version that is
//   node tools/plugpack.mjs --again    also freeze a version anew: only before it was ever live. Afterwards a change needs a new version,
//                                      because programs out there already hold the commit of the old one
import { readFileSync, writeFileSync, readdirSync, mkdirSync, existsSync } from 'node:fs';
import { join, dirname, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
export const FROM = { 'openclaw-mare': 'clients/openclaw-search', 'hermes-mare': 'clients/hermes-search', 'claude-code-mare': 'clients/claude-code-hook' };
// the files of a plugin as they are installed, and the version its own manifest names
export function packed(name, root = ROOT) {
  const dir = join(root, FROM[name]), files = {}; const walk = (d) => { for (const e of readdirSync(d, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))) { if (/^(?:__pycache__|node_modules|reports|\.DS_Store|\.git)$|\.pyc$/.test(e.name)) continue; const p = join(d, e.name); if (e.isDirectory()) walk(p); else files[relative(dir, p).split(sep).join('/')] = readFileSync(p, 'utf8'); } }; walk(dir);
  const version = files['.claude-plugin/plugin.json'] ? JSON.parse(files['.claude-plugin/plugin.json']).version : files['plugin.yaml'] ? /^version:\s*"?([\d.]+)/m.exec(files['plugin.yaml'])[1] : JSON.parse(files['package.json']).version;
  return { name, version, files };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const again = process.argv.includes('--again'), out = join(ROOT, 'clients/plug'); mkdirSync(out, { recursive: true }); let bad = 0;
  for (const name of Object.keys(FROM)) {
    const p = packed(name), f = join(out, `${name}@${p.version}.json`), was = existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : null, same = was && JSON.stringify(was.files) === JSON.stringify(p.files);
    if (same) { console.log(`as it was   ${name} ${p.version}`); continue; } if (was && !again) { bad++; console.log(`CHANGED     ${name} ${p.version} is frozen and the folder says something else: raise its version`); continue; }
    writeFileSync(f, `${JSON.stringify({ name, version: p.version, at: new Date(Math.floor(Date.now() / 1000) * 1000).toISOString(), files: p.files }, null, 1)}\n`); console.log(`frozen      ${name} ${p.version} (${Object.keys(p.files).length} files)`);
  }
  process.exit(bad ? 1 : 0);
}
