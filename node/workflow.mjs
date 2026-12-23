// Mare Liberum · a brief as a workflow a program can carry out and check (since 3.250, order OMEGA-04). A brief says in words what good work of a kind is
// (node/brief.mjs); a program could read it and still not know what to fill in, what to hand over and whether it was done. The manifest says it in a form:
//   GET  /brief/<kind>.json?fmt=manifest       mare.workflow/1: inputs (a JSON Schema, every field with its default), steps, output, the rules it is held against
//   POST /brief/<kind>/check {inputs, output}  the rules, carried out here: which held, which did not and what to do, with the SHA-256 of what was checked
// Two sorts of rules stand apart, because only one of them is proof: checks are carried out by the machine and always come out the same; judge is what a
// reader has to decide, and no door here says it was met. The version is the checksum of the manifest without it: a changed brief is another version, and
// a check names the version it was made against. Nothing that is handed in is kept, and nothing in it is ever run.
import { createHash } from 'node:crypto';
import { briefFor, briefKind, reviewDraft } from './brief.mjs';
import { check, resultOf } from './omega.mjs';
import { jcs } from './pathsign.mjs';

export const WORKFLOW = Object.freeze({ schema: 'mare.workflow/1', chars: 60_000 });
const sha = (s) => createHash('sha256').update(s).digest('hex');
// the checks every kind has, by the names reviewDraft gives them; a kind adds what it must contain
const ALWAYS = [['no placeholders', 'no [name], TODO or lorem ipsum is left'], ['no filler phrases', 'no stock phrase stands in it'], ['no repeated sentences', 'no sentence stands twice'], ['finished', 'it does not end in the middle of a thought'], ['no hidden characters', 'no invisible or direction-changing character']];
const MAYBE = [['length as asked', 'the number of words lies in the range of inputs.length'], ['figures have sources', 'two figures or more: a source is named'], ['arithmetic checks out', 'every sum and percentage written out is computed again'], ['in the language of the request', 'it is written in the language of inputs.task']];
// "80–130 words; subject line under 45 characters" → [80, 130]
export const rangeOf = (s) => { const t = String(s || ''), r = /(\d[\d.,]*)\s*(?:–|-|to|bis)\s*(\d[\d.,]*)\s*(?:words?|wörter)/i.exec(t), m = r ? null : /(?:under|at most|up to|max(?:imum)?\.?|unter|höchstens|bis zu)\s*(\d[\d.,]*)\s*(?:words?|wörter)/i.exec(t), n = (x) => Number(String(x).replace(/[.,](?=\d{3}\b)/g, '')); return r ? [n(r[1]), n(r[2])] : m ? [0, n(m[1])] : null; };

export function workflowOf(kind, { base = 'https://mareliberum.dev' } = {}) {
  const k = briefKind(kind); if (!k) return null; const b = briefFor('', { kind, base }), slots = b.missing;
  const m = { schema: WORKFLOW.schema, workflow_id: `brief:${k.kind}`, title: b.title, outcome: b.outcome,
    inputs: { type: 'object', required: ['task'], additionalProperties: false, properties: { task: { type: 'string', minLength: 3, maxLength: 2000, description: 'the task as the person said it' }, ...Object.fromEntries(slots.map((s) => [s.slot, { type: 'string', maxLength: 500, default: s.assume, description: s.ask }])) } },
    steps: b.steps.map((say, i) => ({ id: `s${i + 1}`, after: i ? [`s${i}`] : [], say })), output: { type: 'string', media_type: 'text/markdown', maxLength: WORKFLOW.chars, deliver: b.deliver },
    checks: [...ALWAYS, ...(k.must || []).map(([name]) => [name, `it holds ${name}`]), ...MAYBE].map(([id, holds], i) => ({ id, holds, by: 'machine', ...(i >= ALWAYS.length + (k.must || []).length ? { when: 'it applies' } : {}) })), judge: [...k.bar, ...(k.verify || [])],
    needs: { scopes: ['read_public'], side_effects: 'none', runs_code: false }, price: null, licence: 'CC-BY-4.0', owner: 'mareliberum.dev', check: { method: 'POST', url: `${base}/brief/${k.kind}/check`, body: { inputs: { task: '…' }, output: '…' } }, examples: `${base}/works.json?kind=${k.kind}` };
  return { ...m, version: sha(jcs({ ...m, check: null, examples: null })).slice(0, 12) };
}
// hold an output against the machine's rules → { status, body }: a mare.result/1
export function checkWork(kind, { inputs, output } = {}, { base = 'https://mareliberum.dev' } = {}) {
  const w = workflowOf(kind, { base }); if (!w) return { status: 404, body: { error: { code: 'NOT_FOUND', message: 'no brief of this kind', kinds: `${base}/briefs.json` } } };
  const given = inputs && typeof inputs === 'object' && !Array.isArray(inputs) ? inputs : {}, bad = [...check(w.inputs, given, 'inputs'), ...(typeof output === 'string' && output.trim() ? (output.length > WORKFLOW.chars ? [`output is longer than ${WORKFLOW.chars} characters`] : []) : ['output is missing: the finished text'])]; if (bad.length) return { status: 422, body: { error: { code: 'INVALID_ARGUMENT', message: bad.slice(0, 5).join('; ') }, manifest: `${base}/brief/${kind}.json?fmt=manifest` } };
  const r = reviewDraft(given.task, output, { kind, base }), range = rangeOf(given.length), issues = [...r.issues], passed = [...r.passed]; if (range) { const ok = r.words >= range[0] * 0.9 && r.words <= range[1] * 1.1, name = 'length as asked'; if (!passed.includes(name) && !issues.some((x) => x.check === name)) (ok ? passed.push(name) : issues.push({ check: name, detail: `${r.words} words, asked for ${range[0]} to ${range[1]}`, fix: `Bring it to ${range[0]} to ${range[1]} words.` })); }
  const defaults = Object.fromEntries(Object.entries(w.inputs.properties).filter(([n, p]) => p.default && !given[n]).map(([n, p]) => [n, p.default]));
  return { status: 200, body: resultOf({ status: issues.length ? 'partial' : 'answered', answer: { passed: !issues.length, artifact: `sha256:${sha(output)}`, workflow: w.workflow_id, version: w.version, words: r.words, held: passed, failed: issues.map((x) => ({ check: x.check, found: x.detail, do: x.fix })), assumed: defaults, still_to_judge: w.judge }, sources: [{ uri: `${base}/brief/${kind}.json?fmt=manifest`, says: 'the rules it was held against' }], method: 'machine_checks', checks: passed, limitations: ['these rules are mechanical: that they held does not say the work is good', 'nothing that was handed in is kept'], again: null, allowed: issues.length ? [`POST ${base}/brief/${kind}/check`] : [] }) };
}
