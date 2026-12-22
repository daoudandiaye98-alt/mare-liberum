// Mare Liberum · proof of the shared contract (node/omega.mjs), since 3.250
//   task     what a caller says about itself gives it no right: no budget without a checked mandate, no assurance, no tenant, no learning from a private task
//   way      a task moves only along the list; nothing is settled that was not reserved
//   result   "verified" needs a source that was read and a named check; "answered" needs an answer
//   value    money is whole; what is unknown stays null; only a measured, equal and positive saving may carry a fee
//   schemas  every form is a sound schema and refuses unknown fields
// Negative controls at the end. No network. node tools/omega-proof.mjs [--no-controls]
import assert from 'node:assert/strict';
import { proof, say, finish, noNetwork } from './omega-kit.mjs';
noNetwork(); const O = await import('../node/omega.mjs');

say('the task');
await proof('a caller gives itself no budget, no tenant, no assurance and no origin', () => {
  const t = O.taskOf({ tenant_id: 'somebody', actor: { type: 'fleet', identity_assurance: 'attested', principal_ref: 'root' }, budget: { max_micro: 9_000_000, mandate_ref: 'm_mine' }, policy: { external_writes: true }, origin: 'external' });
  assert.equal(t.budget.max_micro, 0); assert.equal(t.budget.mandate_ref, null); assert.equal(t.tenant_id, null); assert.equal(t.actor.identity_assurance, 'anonymous'); assert.equal(t.actor.principal_ref, null); assert.equal(t.origin, 'unknown'); assert.equal(t.policy.external_writes, false); assert.equal(t.actor.type, 'fleet');
  const m = O.taskOf({ budget: { max_micro: 9_000_000 } }, { mandate: 'm_1', maxMicro: 50_000, assurance: 'authenticated', tenant: 'k1', origin: 'external' }); assert.equal(m.budget.max_micro, 50_000); assert.equal(O.taskOf({ budget: { max_micro: 7 } }, { mandate: 'm_1', maxMicro: 50_000 }).budget.max_micro, 7);
  assert.equal(new Set(Array.from({ length: 500 }, () => O.taskOf().task_id)).size, 500);
});
await proof('the words of a private task stand nowhere in it, and it never teaches the open brain', () => {
  const t = O.taskOf({ intent: { public_goal: 'the salary list of ACME' }, policy: { data_class: 'private', publish_learning: true } }); assert.equal(t.intent.public_goal, null); assert.equal(t.policy.publish_learning, false); assert.doesNotMatch(JSON.stringify(t), /salary/);
  assert.equal(O.taskOf({ intent: { public_goal: 'react version' }, policy: { publish_learning: true } }).policy.publish_learning, true); assert.equal(O.taskOf({}).policy.publish_learning, false);
});
await proof('a task moves only along the list, a free one has nothing to settle, and every state can end', () => {
  let t = O.taskOf(); for (const s of ['policy_checked', 'planned', 'running', 'delivered']) t = O.move(t, s); assert.equal(t.version, 5); assert.throws(() => O.move(t, 'settled'), /nothing was reserved/); assert.throws(() => O.move(O.taskOf(), 'delivered')); assert.throws(() => O.move(O.taskOf(), 'settled'));
  let p = O.taskOf(); for (const s of ['policy_checked', 'planned', 'quoted', 'authorized', 'reserved', 'running', 'delivered', 'settled', 'refunded', 'closed']) p = O.move(p, s); assert.equal(p.status, 'closed'); assert.throws(() => O.move(p, 'running'));
  const ends = (s, seen = new Set()) => s === 'closed' || (!seen.has(s) && seen.add(s) && O.NEXT[s].some((n) => ends(n, seen))); for (const s of Object.keys(O.NEXT)) assert.ok(ends(s), `${s} never ends`); for (const l of Object.values(O.NEXT)) for (const s of l) assert.ok(O.NEXT[s], s);
});

say('the answer');
await proof('verified needs a source that was read and a named check; answered needs an answer; an answer without a source says so', () => {
  const src = { uri: 'https://example.org/a', retrieved_at: '2026-12-22T10:00:00Z', content_hash: `sha256:${'a'.repeat(64)}` };
  assert.throws(() => O.resultOf({ status: 'verified', answer: 1, sources: [src] })); assert.throws(() => O.resultOf({ status: 'verified', answer: 1, method: 'primary_source', sources: [{ uri: src.uri }] })); assert.throws(() => O.resultOf({ status: 'answered' }));
  const v = O.resultOf({ status: 'verified', answer: { version: '19.3.1' }, method: 'primary_source', sources: [src], again: 'curl …' }); assert.equal(v.status, 'verified'); assert.deepEqual(O.problems('result', v), []);
  assert.match(O.resultOf({ status: 'answered', answer: 'x' }).verification.limitations[0], /no source/); assert.equal(O.resultOf({ status: 'unresolved' }).answer, null);
});

say('the money');
await proof('a fee needs a measured baseline, an equal answer and something left after the cost of the sea', () => {
  const ok = O.valueOf({ baseline_micro: 1000, actual_micro: 300, added_micro: 100, fee_micro: 60, kind: 'measured', quality_delta: 0 }); assert.equal(ok.net_micro, 540); assert.equal(ok.eligible_for_fee, true);
  for (const x of [{ kind: 'modelled' }, { quality_delta: null }, { quality_delta: -0.1 }, { added_micro: 900 }, { actual_micro: null }, { baseline_micro: null }]) { const v = O.valueOf({ baseline_micro: 1000, actual_micro: 300, added_micro: 100, fee_micro: 60, kind: 'measured', quality_delta: 0, ...x }); assert.equal(v.eligible_for_fee, false, JSON.stringify(x)); assert.ok(v.why_not); }
  assert.equal(O.valueOf({ baseline_micro: null, actual_micro: 3 }).net_micro, null, 'unknown is null, not 0'); assert.throws(() => O.valueOf({ baseline_micro: 1.5, actual_micro: 1 })); assert.throws(() => O.valueOf({ baseline_micro: NaN, actual_micro: 1 }));
});
await proof('every form is a schema that refuses what it does not know', () => {
  assert.deepEqual(Object.keys(O.SCHEMAS), ['task', 'result', 'event', 'capability', 'quote', 'mandate', 'value_receipt']);
  for (const [n, s] of Object.entries(O.SCHEMAS)) { assert.equal(s.additionalProperties, false, n); assert.ok(s.$id.endsWith(`/${n.replaceAll('_', '-')}-1.schema.json`)); assert.ok(O.problems(n, {}).length, n); for (const r of s.required) assert.ok(s.properties[r], `${n}.${r}`); }
  const e = O.eventOf('answer.delivered', { origin: 'my own words' }); assert.equal(e.origin, 'unknown'); assert.throws(() => O.eventOf('money.rain')); assert.ok(O.problems('event', { ...e, prompt: 'secret' }).some((p) => /prompt is not known/.test(p)));
  assert.throws(() => O.capabilityOf({ capability_id: 'X Y', what: 'x', input_schema: {} })); assert.equal(O.capabilityOf({ capability_id: 'think', what: 'x', input_schema: { type: 'object' } }).side_effect_class, 'none');
  assert.deepEqual(O.check({ type: 'array', items: { type: 'integer', minimum: 1 } }, [1, 0, 'a']).length, 2);
});
await proof('a name is looked up once for all who ask in the same minute; an inner address never becomes a public one; an error of the machine is not kept', async () => {
  const { publicDns } = await import('../node/check.mjs'); let n = 0, t = 0; const now = () => t, lookup = async () => { n++; await new Promise((r) => setTimeout(r, 5)); return [{ address: '93.184.216.34' }]; };
  assert.ok((await Promise.all(Array.from({ length: 50 }, () => publicDns('one.example.org', { lookup, now })))).every(Boolean)); assert.equal(n, 1); t = 59_000; await publicDns('one.example.org', { lookup, now }); assert.equal(n, 1); t = 61_000; assert.equal(await publicDns('one.example.org', { lookup: async () => [{ address: '93.184.216.34' }, { address: '10.0.0.1' }], now }), false);
  let m = 0; const odd = async () => { m++; throw Object.assign(new Error('busy'), { code: 'EMFILE' }); }; await publicDns('two.example.org', { lookup: odd, now }); await publicDns('two.example.org', { lookup: odd, now }); assert.equal(m, 2);
});
await finish('omega-proof.mjs', [
  ['a caller writes its own budget', 'node/omega.mjs', 'max_micro: mandate ? Math.min(want || maxMicro, maxMicro) : 0', 'max_micro: want'],
  ['a private task keeps its words', 'node/omega.mjs', "asked.policy.data_class !== 'public' ? null : text(asked.intent?.public_goal, 400)", "asked.policy.data_class !== 'public' ? text(asked.intent?.public_goal, 400) : text(asked.intent?.public_goal, 400)"],
  ['settled without a reservation', 'node/omega.mjs', "if ((to === 'settled' || to === 'refunded')", "if (false && (to === 'settled' || to === 'refunded')"],
  ['verified without a source', 'node/omega.mjs', "if (status === 'verified' && !(method", "if (status === 'nothing' && !(method"],
  ['unknown counted as nothing', 'node/omega.mjs', "baseline_micro === null || actual_micro === null ? null : baseline_micro - actual_micro", "(baseline_micro || 0) - (actual_micro || 0)"],
  ['a fee on a modelled saving', 'node/omega.mjs', "kind !== 'measured' ? `the baseline is ${kind}, not measured` : net", 'net'],
  ['a name is looked up for everyone', 'node/check.mjs', 'if (had && had.until > now()) return had.p;', ''],
]);
