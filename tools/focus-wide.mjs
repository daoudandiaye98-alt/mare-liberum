#!/usr/bin/env node
// Mare Liberum · does the cut reading keep the answer? Asked with questions strangers wrote (since 3.250)
//   The 28 questions of tools/read-bench.mjs helped to build the cut, so they prove little. SQuAD 1.1 holds 10,570 questions that crowd workers wrote about 48
//   Wikipedia articles, each with the words that answer it (Rajpurkar et al. 2016, CC BY-SA 4.0). Here one article is one page with all its paragraphs; the cut is asked
//   with the stranger's question and has to hold the paragraph's answer. Three things are counted: the answer is still there, in the right paragraph, and how many tokens are left.
//   Every twentieth question was used to choose two numbers (how long the cut may be, how weak a passage may be); --but 20 asks all the others, which were never
//   looked at. The file is not part of this repository.
//   node tools/focus-wide.mjs --squad <dev-v1.1.json> [--every 1 | --but 20] [--budget 2000] [--out artifacts/omega/focus-wide-<day>]
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { focus, evidence, FOCUS } from '../node/readmodes.mjs';
import { tokensOf } from '../node/proof.mjs';
const arg = (k, d = null) => { const i = process.argv.indexOf(k); return i < 0 ? d : process.argv[i + 1]; }, raw = readFileSync(arg('--squad')), every = Number(arg('--every', 1)), but = Number(arg('--but', 0)), budget = Number(arg('--budget', FOCUS.tokens)), out = arg('--out'), tok = (s) => tokensOf('markdown', s.length);
const wilson = (k, n, z = 1.96) => { const p = k / n, d = 1 + z * z / n, c = p + z * z / (2 * n), w = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)); return [(c - w) / d, (c + w) / d]; }, norm = (s) => s.toLowerCase().replace(/\s+/g, ' ').trim();
const n = { asked: 0, kept: 0, right: 0, proof: 0, whole: 0 }, share = [], ms = [], misses = [], pages = [];
for (const a of JSON.parse(raw).data) {
  const title = a.title.replace(/_/g, ' '), paras = a.paragraphs.map((p) => p.context.replace(/\s*\n\s*/g, ' ').trim()), md = `# ${title}\n\n${paras.join('\n\n')}`, all = tok(md); pages.push(all); let i = 0;
  for (const [k, p] of a.paragraphs.entries()) for (const q of p.qas) { const at0 = i++; if (at0 % every || (but && at0 % but === 0)) continue; const t = performance.now(), f = focus(md, q.question, { title, budget }), text = norm(f.markdown || md); ms.push(performance.now() - t); const answers = [...new Set(q.answers.map((x) => norm(x.text)))]; n.asked++; if (f.mode !== 'focused') { n.whole++; } share.push(f.mode === 'focused' ? f.tokens / all : 1);
    // the answer in the paragraph it belongs to: the words around it have to be there, a "1970" somewhere else is no answer
    const at = norm(paras[k]), near = answers.some((x) => { const j = at.indexOf(x); return j >= 0 && text.includes(at.slice(Math.max(0, j - 25), Math.min(at.length, j + x.length + 25))); }); if (answers.some((x) => text.includes(x))) n.kept++; if (near) n.right++; else if (misses.length < 400) misses.push({ page: title, q: q.question, answer: q.answers[0].text });
    if (evidence(md, q.question, { title }).some((e) => answers.some((x) => norm(e.quote).includes(x)))) n.proof++; }
}
const med = (l, p = 0.5) => [...l].sort((x, y) => x - y)[Math.min(l.length - 1, Math.floor(l.length * p))], pc = (x) => `${(x * 100).toFixed(1)} %`, ci = (k) => wilson(k, n.asked).map((x) => Math.round(x * 1e4) / 1e4);
const r = { $type: 'mare.measure/1', what: 'the cut reading (mode=focused) and the single sentences (mode=evidence_only) asked with questions strangers wrote', at: new Date().toISOString(), set: 'SQuAD 1.1 dev, one article as one page', sha256: createHash('sha256').update(raw).digest('hex'), used_for_building: but ? `no: every ${but}th question, which chose two numbers, is left out` : every === 20 ? 'yes: this share chose two numbers' : 'partly: it holds the share that chose two numbers', budget, pages: pages.length, tokens_of_a_page: { median: med(pages), least: Math.min(...pages), most: Math.max(...pages) }, asked: n.asked, answer_in_its_paragraph: { n: n.right, share: n.right / n.asked, ci95: ci(n.right) }, answer_anywhere: { n: n.kept, share: n.kept / n.asked, ci95: ci(n.kept) }, sentences_hold_it: { n: n.proof, share: n.proof / n.asked, ci95: ci(n.proof) }, tokens_left: { median: med(share), p90: med(share, 0.9), mean: share.reduce((x, y) => x + y, 0) / share.length }, whole_page_given: n.whole, ms: { p50: med(ms), p95: med(ms, 0.95) }, limits: 'encyclopedia articles only, in English; tokens by the node\'s own estimate', misses: misses.slice(0, 60) };
console.log(`${n.asked} questions on ${pages.length} pages (median ${med(pages)} tokens), budget ${budget}\nthe answer in its paragraph ${pc(n.right / n.asked)} · anywhere ${pc(n.kept / n.asked)} · one of the eight sentences ${pc(n.proof / n.asked)}\ntokens left: median ${pc(med(share))}, mean ${pc(r.tokens_left.mean)} · ${r.ms.p50.toFixed(1)} ms, p95 ${r.ms.p95.toFixed(1)} ms`); if (process.argv.includes('--misses')) for (const m of misses.slice(0, 25)) console.log(`  ${m.page}: ${m.q} → ${m.answer}`);
if (out) { mkdirSync(out, { recursive: true }); writeFileSync(join(out, 'report.json'), `${JSON.stringify(r, null, 1)}\n`); }
