// Mare Liberum · proof of briefs as workflows with inputs, output and rules a machine carries out (node/workflow.mjs; OMEGA-04), since 3.250
//   manifest   every kind has one: sound inputs with a default each, steps in an order, checks apart from what a reader has to judge, a version
//   check      the same text gives the same verdict; a broken rule is named with what to do; nothing handed in is kept, and nothing in it is run
// Negative controls at the end. No network. node tools/workflow-proof.mjs [--no-controls]
import assert from 'node:assert/strict';
import { proof, say, finish, noNetwork, nodeOf } from './omega-kit.mjs';
noNetwork(); const { workflowOf, checkWork, rangeOf } = await import('../node/workflow.mjs'), { BRIEF_KINDS, briefFor } = await import('../node/brief.mjs'), { check, problems } = await import('../node/omega.mjs'), n = await nodeOf();
const MAIL = `Subject: The queue in front of your shop on Saturdays

Hello Ms Berger,

on Saturday at nine I stood in your queue on Venloer Straße for twenty minutes, and four people in front of me went away without bread. Your website has no way to order ahead, so everybody has to stand there.

I build small order pages for bakeries. A customer chooses the evening before, pays, and picks the bag up at the second door. The bakery Klein in Ehrenfeld has used one since March, and you can look at it there: https://example.org/klein

Would you like to see it on your own phone? If you answer yes, I send you a page with your bread on it by Thursday, and you owe me nothing for it.

Kind regards
Daouda
`;
say('the manifest');
await proof(`each of the ${BRIEF_KINDS.length} kinds has a sound manifest: inputs with defaults, steps in order, a check for everything the kind must hold`, () => { const seen = new Set(); for (const { kind } of BRIEF_KINDS) { const w = workflowOf(kind, { base: 'https://mare.test' }), p = w.inputs.properties; assert.equal(w.schema, 'mare.workflow/1'); assert.match(w.version, /^[0-9a-f]{12}$/); assert.ok(!seen.has(w.version), kind); seen.add(w.version); for (const [k, x] of Object.entries(p)) if (k !== 'task') assert.ok(x.default && x.description, `${kind}.${k}`); assert.deepEqual(check(w.inputs, { task: 'do it', ...Object.fromEntries(Object.entries(p).filter(([, x]) => x.default).map(([k, x]) => [k, x.default])) }), [], kind); assert.ok(w.steps.length >= 3 && w.steps.every((s, i) => (i ? s.after[0] === `s${i}` : !s.after.length))); assert.ok(w.checks.length >= 9 && w.judge.length >= 1); assert.equal(w.needs.runs_code, false); } });
await proof('the version follows the content and not the host it is read from', () => { assert.equal(workflowOf('cold-email', { base: 'https://a.test' }).version, workflowOf('cold-email', { base: 'https://b.test' }).version); assert.equal(workflowOf('no-such-kind'), null); });
say('the check');
await proof('a good mail holds, a bad one is told rule by rule what to do, and the same text always gets the same verdict', () => {
  const good = checkWork('cold-email', { inputs: { task: 'write a cold email to a bakery', length: '80–150 words' }, output: MAIL }); assert.equal(good.status, 200); assert.deepEqual(problems('result', good.body), []); assert.equal(good.body.answer.passed, true, JSON.stringify(good.body.answer.failed)); assert.ok(good.body.answer.held.includes('length as asked')); assert.equal(good.body.status, 'answered', 'never verified: a machine cannot say that it is good'); assert.ok(good.body.answer.still_to_judge.length > 2); assert.ok(good.body.answer.assumed.tone);
  const bad = checkWork('cold-email', { inputs: { task: 'write a cold email to a bakery', length: '80–150 words' }, output: 'Dear [name], I hope this email finds you well. 12 + 30 = 41. We are' }).body.answer; assert.equal(bad.passed, false); for (const c of ['no placeholders', 'no filler phrases', 'arithmetic checks out', 'length as asked', 'a subject line']) assert.ok(bad.failed.some((f) => f.check === c && f.do), c); const twice = [0, 1].map(() => checkWork('cold-email', { inputs: { task: 'x y z' }, output: MAIL }).body.answer); assert.deepEqual(twice[0], twice[1]); assert.match(twice[0].artifact, /^sha256:[0-9a-f]{64}$/);
});
await proof('an unknown input, a missing task or an empty output is refused with the place where the form stands', () => { for (const b of [{ inputs: { task: 'write a mail', colour: 'red' }, output: 'x' }, { inputs: {}, output: 'x' }, { inputs: { task: 'write a mail' } }, { inputs: { task: 'write a mail' }, output: 'x'.repeat(60_001) }, {}]) { const r = checkWork('cold-email', b, { base: 'https://mare.test' }); assert.equal(r.status, 422); assert.match(r.body.manifest, /fmt=manifest/); } });
await proof('the range of a length is read in words, English and German, and nothing else is taken for one', () => { assert.deepEqual(rangeOf('80–130 words; subject line under 45 characters'), [80, 130]); assert.deepEqual(rangeOf('1.200 bis 1.500 Wörter'), [1200, 1500]); assert.deepEqual(rangeOf('under 200 words'), [0, 200]); assert.equal(rangeOf('one page'), null); assert.equal(rangeOf('2-3 pages'), null); });
say('the doors');
await proof('over HTTP: the manifest, the check, and the brief as it always was', async () => {
  const w = await n.ask('/brief/cold-email.json?fmt=manifest'); assert.equal(w.j.workflow_id, 'brief:cold-email'); const c = await n.ask('/brief/cold-email/check', { method: 'POST', body: { inputs: { task: 'write a cold email' }, output: `${MAIL} secret-word-4711` } }); assert.equal(c.s, 200); assert.equal(c.j.schema, 'mare.result/1'); let dump = ''; for (const k of n.cfg.kv.keys('')) dump += JSON.stringify(await n.cfg.kv.get(k)); assert.doesNotMatch(dump, /secret-word-4711/); assert.equal((await n.ask('/brief/nothing-here/check', { method: 'POST', body: { output: 'x' } })).s, 404); const old = await n.ask('/brief/cold-email.json'); assert.ok(!('workflow_id' in old.j)); assert.equal(old.j.kind, briefFor('', { kind: 'cold-email' }).kind); assert.equal((await n.ask('/brief/cold-email/check')).j.workflow_id, 'brief:cold-email');
});
await proof('a work carries the checksum of its text: the author gets it when it is taken, a reader with the text, and one changed letter shows', async () => {
  const { createWorks, sumOfWork } = await import('../node/works.mjs'), was = globalThis.fetch, store = new Map(); globalThis.fetch = async (u, o) => { const fn = String(u).split('/').pop(), b = JSON.parse(o.body); if (fn === 'mare_works_put') { store.set('abc123def', { id: 'abc123def', at: '2026-12-22', up: 0, down: 0, ...b.w }); return new Response('"abc123def"'); } return new Response(JSON.stringify(fn === 'mare_works_get' ? [store.get(b.i)] : [])); };
  try { class E extends Error {} const W = createWorks({ url: 'https://store.example', key: 'k', secret: 's', kv: null, allow: async () => {}, SeaError: E, clean: (x) => x }), put = await W.publishWork({ kind: 'cold-email', title: 'A mail to a bakery', task: 'write a cold email to a bakery that has no way to order ahead', body: MAIL, license: 'CC0 1.0' }, {}), got = await W.work('abc123def');
    assert.match(put.checksum.sha256, /^[0-9a-f]{64}$/); assert.deepEqual(got.checksum, put.checksum); assert.deepEqual(sumOfWork(got.body), put.checksum); store.get('abc123def').body += '.'; assert.notEqual((await W.work('abc123def')).checksum.sha256, put.checksum.sha256); assert.equal(sumOfWork(''), undefined, 'a work that is only an address has no text to sum'); } finally { globalThis.fetch = was; }
});
await finish('workflow-proof.mjs', [
  ['the checksum of a work says nothing', 'node/works.mjs', "update(String(body))", "update('')"],
  ['an unknown input passes', 'node/workflow.mjs', "inputs: { type: 'object', required: ['task'], additionalProperties: false,", "inputs: { type: 'object', required: ['task'],"],
  ['the machine says the work is good', 'node/workflow.mjs', "passed: !issues.length, artifact", 'passed: true, artifact'],
  ['the length is not counted', 'node/workflow.mjs', 'if (range) { const ok', 'if (false) { const ok'],
  ['the version follows the host', 'node/workflow.mjs', "sha(jcs({ ...m, check: null, examples: null }))", 'sha(jcs(m))'],
]);
