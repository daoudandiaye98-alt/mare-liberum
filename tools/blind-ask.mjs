// Mare Liberum · questions written before they are asked (since 3.257). A bench everybody has seen measures how well one has prepared for it. Each set here is forty questions an
// agent looks up, written down with what a right answer has to hold BEFORE the first of them was asked, and never changed afterwards. Once a set was used to improve the
// node it is a regression set; what counts for the improvement is the next one, written after the work was done.
//   node tools/blind-ask.mjs [base] [set.json …]     asks one after the other at GET /brain?fmt=beside, 0.4 s apart, and writes what came back beside the verdict
//   right     it claims an answer and the answer holds what it has to         WRONG   it claims one and does not
//   open …    it says itself that it found no answer; with or without the thing in the text it hands over      way / nothing
// The verdict is a pattern, not a judge: it can call a poor answer right when the word stands in it, so read the lines and not only the sum.
import { readFileSync, readdirSync } from 'node:fs';
const dir = new URL('../docs/omega2/blind/', import.meta.url), [base = 'https://mareliberum.dev', ...files] = process.argv.slice(2), sets = files.length ? files : readdirSync(dir).filter((f) => /^set-\d+\.json$/.test(f)).sort().map((f) => new URL(f, dir));
for (const file of sets) {
  const { rows } = JSON.parse(readFileSync(file, 'utf8')), n = {}, ms = [], out = [];
  for (const [kind, q, want] of rows) {
    const t = performance.now(); let j = null; try { j = await (await fetch(`${base}/brain?fmt=beside&q=${encodeURIComponent(q)}`, { headers: { 'user-agent': 'MareLiberum-session/1.0', accept: 'application/json' }, signal: AbortSignal.timeout(12_000) })).json(); } catch { /* counted as nothing */ }
    const took = Math.round(performance.now() - t), all = JSON.stringify(j || {}).replace(JSON.stringify(q), ''), hit = new RegExp(want, 'i').test(`${j?.answer || ''} ${j?.value ?? ''} ${j?.text || ''}`), claimed = !!j?.answer && /^(?:answered|verified)$/.test(j.stage), v = claimed ? (hit ? 'right' : 'WRONG') : hit ? 'open, holds it' : new RegExp(want, 'i').test(all) ? 'names the way' : j?.text ? 'open, without it' : 'nothing';
    n[v] = (n[v] || 0) + 1; ms.push(took); out.push([v, took, kind, q, String(j?.answer || j?.text || '').replace(/\s+/g, ' ').slice(0, 120)]); await new Promise((r) => setTimeout(r, 400));
  }
  for (const [v, t, kind, q, a] of out) console.log(`${v.padEnd(17)} ${String(t).padStart(5)} ${kind} | ${q} | ${a}`); ms.sort((a, b) => a - b); console.log(String(file).split('/').pop(), JSON.stringify(n), `p50 ${ms[ms.length >> 1]} ms, p95 ${ms[Math.floor(ms.length * 0.95)]} ms\n`);
}
