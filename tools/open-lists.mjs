// Mare Liberum · draw the open lists of people (node/openlists.mjs) into lakes/open-lists.ndjson.gz. By hand, now and then; the build only reads the file.
//   node tools/open-lists.mjs                       from the repositories the lists live in
//   node tools/open-lists.mjs --from <folder>       from files named <list>.md
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { gzipSync, gunzipSync } from 'node:zlib';
import { join } from 'node:path';
import { LISTS, OPENLISTS, recordsOf } from '../node/openlists.mjs';
const from = process.argv.includes('--from') ? process.argv[process.argv.indexOf('--from') + 1] : null, out = [], seen = new Set();
for (const [id, l] of Object.entries(LISTS)) {
  const page = async (f) => { const r = await fetch(`https://raw.githubusercontent.com/${l.repo}/HEAD/${f}`, { signal: AbortSignal.timeout(60_000) }); if (!r.ok) throw new Error(`${l.repo}/${f}: ${r.status}`); return r.text(); };
  let md = from ? readFileSync(join(from, `${id}.md`), 'utf8') : await page('README.md'); if (!from && l.parts) { const files = [...new Set(md.match(l.parts))]; md = (await Promise.all(files.map(page))).join('\n'); }
  const rows = recordsOf(md, id);
  let n = 0; for (const r of rows) { const k = `${r.kind} ${r.url.toLowerCase()} ${r.name.toLowerCase()}`; if (seen.has(k)) continue; seen.add(k); out.push(r); n++; } console.log(`${id}: ${n} lines of ${md.split('\n').length}`);
}
const was = existsSync(OPENLISTS.file) ? gunzipSync(readFileSync(OPENLISTS.file)).toString('utf8').split('\n').filter(Boolean).length : 0;
if (out.length < was * 0.7) { console.error(`only ${out.length} lines, ${was} before: a list has changed its shape, nothing written`); process.exit(1); }
writeFileSync(OPENLISTS.file, gzipSync(`${out.map((r) => JSON.stringify(r)).join('\n')}\n`, { level: 9 })); console.log(`${out.length} lines in ${OPENLISTS.file}, ${was} before`);
