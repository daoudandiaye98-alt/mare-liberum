// Mare Liberum · packs the chart of repositories: node tools/goldmine/pack.mjs <work folder> <out.bin.gz> [measure.json]
import { readFileSync, writeFileSync, createReadStream, existsSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import { cutWords, termsOf } from '../../node/repowords.mjs';
import { packStore } from '../../node/repostore.mjs';
import { priorOf, readFunctions, ROW, sorter, tidyLine, unwanted, WEIGHT } from '../../node/repoderive.mjs';
const D = process.argv[2] || '.', out = process.argv[3] || `${D}/repos.bin.gz`, measure = process.argv[4] ? JSON.parse(readFileSync(process.argv[4], 'utf8')) : undefined, AT = process.env.GOLD_DAY || new Date().toISOString().slice(0, 10);
const lines = async (f, fn) => { if (existsSync(`${D}/${f}`)) for await (const l of createInterface({ input: createReadStream(`${D}/${f}`), crlfDelay: Infinity })) if (l) fn(JSON.parse(l)); };
const FN = readFunctions(readFileSync(fileURLToPath(new URL('./functions.txt', import.meta.url)), 'utf8')), sort = sorter(FN), R = new Map(), X = new Map();
for (const f of ['raw.ndjson', 'stars.ndjson', 'stars2.ndjson', 'extra.ndjson', 'paperrepos.ndjson']) await lines(f, (r) => { if (!R.has(r.id)) R.set(r.id, r); }); await lines('derived.ndjson', ([id, x]) => X.set(id, x));
// research that names its code: the title says what was reached
const PAPER = new Map(); await lines('papers.ndjson', (p) => { const k = p.n.toLowerCase(); if (!PAPER.has(k)) PAPER.set(k, p); });
const OUT = new Set(JSON.parse(readFileSync(fileURLToPath(new URL('../../config/goldmine/out.json', import.meta.url)), 'utf8')).names.map((x) => x.toLowerCase()));
const REG = JSON.parse(readFileSync(`${D}/registry.json`, 'utf8')), day = Date.parse(AT), rows = [], left = [];
for (const r of R.values()) {
  const pap = PAPER.get(r.n.toLowerCase()), young = r.why?.[0] === 'paper'; if (r.fk || (r.s < 100 && !young)) continue; if (unwanted(r.n, r.d, r.t) || OUT.has(r.n.toLowerCase()) || OUT.has(r.n.split('/')[0].toLowerCase())) { left.push(r.n); continue; } const x = X.get(r.id) || { cmd: [], w: [], lead: '', need: [], fl: [], ag: [] }, [owner, name] = r.n.split('/');
  const s = sort({ owner, name, does: String(r.d || (young ? pap?.title : '') || ''), topics: r.t || [], lead: x.lead }), add = (t, v) => { for (const [w, c] of termsOf(t)) if ((s.terms.get(w) || 0) < v) s.terms.set(w, Math.min(1, v * (c > 1 ? 1.15 : 1))); }, rw = new Map(); for (const [w, c] of x.w) for (const k of cutWords(w)) rw.set(k, (rw.get(k) || 0) + c);
  if (pap) { add(pap.title, .5); add(pap.kw.join(' . '), .5); add(pap.sum, .3); }
  // an install line of pip or npm stands here only when the registry does not point to somebody else; "sure" when it points here
  const cmds = []; let week = null, ver = null;
  for (const [kind, pkg, line, near] of x.cmd) { const g = REG.pk[`${kind}|${pkg}|${r.id}`]; if (kind === 'pypi' || kind === 'npm') { if (!g || g.dep || (g.other && !g.own)) continue; cmds.push([kind, pkg, line, g.own ? 1 : 0]); if (g.own) { const d = REG.dl[`${kind}|${pkg}`]; if (d && d > (week || 0)) week = d; ver ||= g.v; } } else cmds.push([kind, pkg, line, near >= 2 ? 1 : 0]); }
  for (const kind of ['pypi', 'npm']) if (!cmds.some((c) => c[3] && (c[0] === 'pypi' || c[0] === 'npm'))) { const nm = kind === 'pypi' ? name.toLowerCase().replace(/[^a-z0-9\-_.]/g, '-') : name.toLowerCase(), g = REG.pk[`${kind}|${nm}|${r.id}`]; if (g?.own && !g.dep) { cmds.unshift([kind, nm, kind === 'pypi' ? `pip install ${nm}` : `npm install ${nm}`, 1]); const d = REG.dl[`${kind}|${nm}`]; if (d && d > (week || 0)) week = d; ver ||= g.v; } }
  rows.push({ r, x, s, pap, young, cmds, week, ver, read: [...rw], prior: priorOf({ stars: r.s, week, ageDays: (day - Date.parse(r.p || r.c)) / 864e5, sure: cmds.some((c) => c[3]), archived: r.a, list: s.list, course: s.course }) });
}
// of the README only the telling words are kept, and only as words to be found by
const df = new Map(), N = rows.length; for (const q of rows) for (const [w] of q.read) df.set(w, (df.get(w) || 0) + 1);
for (const q of rows) { const t = q.s.terms, best = q.read.filter(([w]) => (df.get(w) || 0) >= 3 && !t.has(w)).map(([w, c]) => [w, (1 + Math.log(c)) * Math.log(N / df.get(w))]).sort((a, b) => b[1] - a[1]).slice(0, q.r.s >= 5000 ? 70 : 44), m = best[0]?.[1] || 1; for (const [w, s] of best) t.set(w, WEIGHT.read * (q.s.list ? .5 : 1) * (.5 + .5 * s / m)); }
const cf = new Map(); for (const q of rows) for (const w of q.s.terms.keys()) cf.set(w, (cf.get(w) || 0) + 1);
for (const q of rows) for (const [w, v] of q.s.terms) if (cf.get(w) < (v < .45 || w.includes('_') ? 3 : 2) && (v < .5 || w.includes('_'))) q.s.terms.delete(w);
rows.sort((a, b) => b.r.s - a.r.s);
const gz = packStore({ fields: ROW, functions: FN, head: { at: AT, what: 'repositories', left_out: left.length, ...(measure ? { measure } : {}) }, rows: rows.map((q) => ({ terms: q.s.terms, prior: q.prior, row: [q.r.n, q.r.s, q.r.l, q.r.lic && q.r.lic !== 'NOASSERTION' ? q.r.lic : null, tidyLine(q.r.d || (q.young ? q.pap?.title : ''), 220), q.r.p, q.r.c, q.s.functions, q.cmds.slice(0, 2), q.x.run ? tidyLine(q.x.run, 160) : null, q.x.need, q.x.fl, q.x.ag, /^https?:\/\//.test(q.r.h || '') ? tidyLine(q.r.h, 120) : null, q.week, q.ver, q.r.a ? 1 : 0, q.pap ? (q.young ? [q.pap.id, q.pap.at] : [q.pap.id, q.pap.at, tidyLine(q.pap.title, 200)]) : null] })) });
writeFileSync(out, gz); writeFileSync(`${D}/left-out.txt`, left.join('\n')); console.log('with a paper', rows.filter((q) => q.pap).length, 'of them only known by it', rows.filter((q) => q.young).length); console.log('left out', left.length, 'repositories', rows.length, 'packed', gz.length, 'with a function', rows.filter((q) => q.s.functions.length).length, 'with an install line', rows.filter((q) => q.cmds.length).length, 'named by the registry', rows.filter((q) => q.cmds.some((c) => c[3])).length);
