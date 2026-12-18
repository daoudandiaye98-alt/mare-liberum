// Mare Liberum · packs the skills of the open shelves: node tools/goldmine/skillpack.mjs <work folder> <out.bin.gz>
import { createReadStream, readFileSync, writeFileSync, existsSync } from 'node:fs'; import { createInterface } from 'node:readline'; import { createGunzip } from 'node:zlib'; import { createHash } from 'node:crypto';
import { termsOf } from '../../node/repowords.mjs'; import { packStore } from '../../node/repostore.mjs'; import { skillCare, skillHead } from '../../node/skillcare.mjs';
const D = `${process.argv[2] || '.'}/`, AT = process.env.GOLD_DAY || new Date().toISOString().slice(0, 10), LIC = new Map(), ARCH = new Set(); for (const f of ['raw.ndjson', 'stars.ndjson', 'stars2.ndjson']) if (existsSync(D + f)) for (const l of readFileSync(D + f, 'utf8').split('\n')) if (l) { const r = JSON.parse(l); LIC.set(r.n, r.lic && r.lic !== 'NOASSERTION' ? r.lic : null); if (r.a) ARCH.add(r.n); }
const N = { read: 0, nohead: 0, out: {}, care: {}, twin: 0, short: 0, nonlatin: 0 }, by = new Map(), seen = new Map();
for await (const l of createInterface({ input: createReadStream(D + 'skills_raw.ndjson.gz').pipe(createGunzip()), crlfDelay: Infinity })) {
  let a; try { a = JSON.parse(l); } catch { continue; } const [repo, stars, sha, path, body] = a; N.read++;
  const h = skillHead(body); if (!h?.name || !h.description) { N.nohead++; continue; }
  const d = h.description.replace(/[\p{Cc}\p{Cf}]/gu, ' ').replace(/\s+/g, ' ').trim(); if (d.length < 30) { N.short++; continue; }
  const c = skillCare(body); if (c.out) { N.out[c.out] = (N.out[c.out] || 0) + 1; continue; }
  // the same skill on many shelves is one skill: the shelf with the most stars is named, the others are counted
  const k = createHash('sha1').update(`${h.name.toLowerCase()}|${d.slice(0, 160).toLowerCase()}`).digest('hex'), was = seen.get(k), rec = { repo, stars, sha, path, name: h.name.replace(/[\p{Cc}\p{Cf}]/gu, ' ').trim(), d, lic: h.licence, tools: h.tools, care: c.care, size: Buffer.byteLength(body), heads: (body.match(/^#{1,3}\s+.+$/gm) || []).slice(0, 24).join(' ').replace(/[#*`]/g, ' '), twins: 0 };
  if (was) { N.twin++; if (stars > was.stars) { rec.twins = was.twins + 1; Object.assign(was, rec); } else was.twins++; continue; }
  for (const x of c.care) N.care[x] = (N.care[x] || 0) + 1; seen.set(k, rec);
}
const every = [...seen.values()], shelf = new Map(); for (const s of every) shelf.set(s.repo, (shelf.get(s.repo) || 0) + 1);
// a shelf of thousands that nobody else carries, seldom starred, says little about any one skill on it
const all = every.filter((s) => s.twins || shelf.get(s.repo) <= 60 || (shelf.get(s.repo) <= 400 ? s.stars >= 300 : s.stars >= 1500)); N.mass = every.length - all.length;
const rows = all.map((s) => {
  const terms = new Map(), add = (w, v) => { if (v > (terms.get(w) || 0)) terms.set(w, v); };
  for (const [w] of termsOf(s.name.replace(/[-_:/.]/g, ' '))) add(w, 1); add(s.name.toLowerCase(), 1);
  for (const [w, c] of termsOf(s.d.slice(0, 700))) add(w, Math.min(.85, (s.d.length > 420 ? .6 : .72) * (c > 1 ? 1.15 : 1)));
  for (const [w] of termsOf(s.heads)) if (!w.includes('_')) add(w, .24);
  add(s.repo.split('/')[0].toLowerCase(), .5); add(s.repo.split('/')[1].toLowerCase(), .4);
  const st = Math.log10(Math.max(s.stars, 1)), many = shelf.get(s.repo), prior = Math.max(0, Math.min(1, (st - 1.8) / 3.4 * .6 * (many > 400 ? .55 : many > 120 ? .75 : 1) + Math.min(.22, Math.log10(1 + s.twins) * .13) + (many <= 40 ? .08 : 0) + (/^(?:anthropics|openai|microsoft|google-gemini|googleworkspace|vercel-labs|huggingface|stripe|cloudflare|supabase|nvidia|github|figma|expo|getsentry|firebase|aws|hashicorp|trailofbits|remotion-dev)\//i.test(s.repo) ? .18 : 0) - (s.care.length ? .05 : 0) - (ARCH.has(s.repo) ? .2 : 0)));
  return { s, terms, prior };
});
const cf = new Map(); for (const r of rows) for (const w of r.terms.keys()) cf.set(w, (cf.get(w) || 0) + 1); for (const r of rows) for (const [w, v] of r.terms) if (cf.get(w) < 2 && (v < .5 || w.includes('_'))) r.terms.delete(w);
rows.sort((a, b) => b.prior - a.prior);
const gz = packStore({ fields: ['at', 'name', 'does', 'repo', 'stars', 'licence', 'care', 'commit', 'bytes', 'others'], head: { at: AT, what: 'skills', read: N.read, left_out: N.out, repositories: shelf.size }, rows: rows.map(({ s, terms, prior }) => ({ terms, prior, row: [`${s.repo}/${s.path}`, s.name.slice(0, 80), s.d.slice(0, 320), s.repo, s.stars, s.lic || LIC.get(s.repo) || null, s.care, s.sha.slice(0, 12), s.size, s.twins] })) });
writeFileSync(process.argv[3] || `${D}skills.bin.gz`, gz); console.log(JSON.stringify(N), 'kept', rows.length, 'repos', shelf.size, 'gz', gz.length);
