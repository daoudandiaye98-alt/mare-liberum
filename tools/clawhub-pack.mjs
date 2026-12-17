// Packs a skill for ClawHub (since 3.236): the folder of the repository, byte for byte, but the channel in the first call says clawhub
// instead of skill, so that /activity can tell where a session came from. Nothing else changes, and the pack says what it did:
//   node tools/clawhub-pack.mjs mare-liberum /tmp/pack      then: clawhub skill publish /tmp/pack/mare-liberum …
import { cpSync, mkdirSync, readFileSync, writeFileSync, readdirSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
const [name, to] = process.argv.slice(2); if (!/^[a-z0-9-]+$/.test(name || '') || !to) { console.error('node tools/clawhub-pack.mjs <skill> <folder>'); process.exit(2); }
const from = new URL(`../skills/${name}/`, import.meta.url), dir = join(resolve(to), name); rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true }); cpSync(from, dir, { recursive: true });
let n = 0; for (const f of readdirSync(dir)) { const p = join(dir, f), t = readFileSync(p, 'utf8'), u = t.replaceAll('from=skill', 'from=clawhub'); if (u !== t) { n += t.split('from=skill').length - 1; writeFileSync(p, u); } }
console.log(JSON.stringify({ skill: name, dir, files: readdirSync(dir), channel_named: n }));
