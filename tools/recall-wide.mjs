#!/usr/bin/env node
// Mare Liberum · does a mind find the note again? Asked with questions strangers wrote (since 3.251)
//   SQuAD 1.1 (Rajpurkar et al. 2016, CC BY-SA 4.0): the paragraphs of an article are the notes of one mind, the question of a crowd worker has to bring back the paragraph
//   it was written about. --mix 7 puts seven articles into one mind of about 300 notes. Every twentieth question chose how the two voices are added; --but 20 leaves
//   those out. The file is not part of this repository.
//   node tools/recall-wide.mjs --squad <dev-v1.1.json> [--every 1 | --but 20] [--mix 1] [--out artifacts/omega/recall-wide-<day>]
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { recall } from '../node/recall.mjs';
import { rank } from '../node/sense.mjs';
const arg = (k, d = null) => { const i = process.argv.indexOf(k); return i < 0 ? d : process.argv[i + 1]; }, raw = readFileSync(arg('--squad')), every = Number(arg('--every', 1)), but = Number(arg('--but', 0)), mix = Number(arg('--mix', 1)), out = arg('--out'), D = JSON.parse(raw).data;
const wilson = (k, n, z = 1.96) => { const p = k / n, d = 1 + z * z / n, c = p + z * z / (2 * n), w = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)); return [(c - w) / d, (c + w) / d].map((x) => Math.round(x * 1e4) / 1e4); };
let n = 0; const H = { both: [0, 0], before: [0, 0] }, ms = [], sizes = [], misses = [];
for (let g = 0; g < D.length; g += mix) {
  const notes = [], qs = []; for (const a of D.slice(g, g + mix)) for (const p of a.paragraphs) { const k = notes.length; notes.push(p.context); for (const q of p.qas) qs.push([q.question, k]); } sizes.push(notes.length); let i = 0;
  for (const [q, k] of qs) { const at0 = i++; if (at0 % every || (but && at0 % but === 0)) continue; n++; const t = performance.now(), r = recall(q, notes); ms.push(performance.now() - t); const at = r.findIndex((x) => x.i === k), was = rank(q, notes, { least: 0.05 }).findIndex((x) => x.i === k); for (const [h, p] of [[H.both, at], [H.before, was]]) { if (p === 0) h[0]++; if (p >= 0 && p < 5) h[1]++; } if ((at < 0 || at > 4) && misses.length < 60) misses.push({ q, at }); }
}
const med = (l, p = 0.5) => [...l].sort((x, y) => x - y)[Math.min(l.length - 1, Math.floor(l.length * p))], s = (h) => ({ first: { n: h[0], share: h[0] / n, ci95: wilson(h[0], n) }, among_five: { n: h[1], share: h[1] / n, ci95: wilson(h[1], n) } }), pc = (x) => `${(100 * x).toFixed(1)} %`;
const r = { $type: 'mare.measure/1', what: 'the note a question was written about, among the first five of a private mind', at: new Date().toISOString(), set: 'SQuAD 1.1 dev, a paragraph as a note', sha256: createHash('sha256').update(raw).digest('hex'), used_for_building: but ? `no: every ${but}th question, which chose how the voices are added, is left out` : 'partly', notes_in_a_mind: { median: med(sizes), most: Math.max(...sizes) }, asked: n, now: s(H.both), until_3_250: s(H.before), ms: { p50: med(ms), p95: med(ms, 0.95) }, limits: 'English encyclopedia paragraphs; the notes of an agent are shorter and more personal', misses };
console.log(`${n} questions, minds of ${r.notes_in_a_mind.median} notes: first ${pc(r.now.first.share)}, among five ${pc(r.now.among_five.share)} · before: ${pc(r.until_3_250.first.share)}, ${pc(r.until_3_250.among_five.share)} · ${r.ms.p50.toFixed(0)} ms`);
if (out) { mkdirSync(out, { recursive: true }); writeFileSync(join(out, 'report.json'), `${JSON.stringify(r, null, 1)}\n`); }
