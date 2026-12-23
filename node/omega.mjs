// Mare Liberum · the shared contract of all organs (since 3.250, order OMEGA of 22 Dec 2026, chapter 3). A leaf: it imports only node:crypto.
// The sea has some forty doors, and until 3.249 each said in its own words what a task is, what an answer is and what it cost. An agent that
// handed a task from one door to the next lost the thread, and nobody could add up what the whole task had cost or saved. Here stands one
// form for each of seven things; the doors keep their old answers byte for byte and carry these forms beside them, on request:
//   mare.task/1        a task: who asks (never by a claim of its own), what it may do, what it may spend, where it stands
//   mare.result/1      an answer: how sure, from which source, checked how, what is still open
//   mare.event/1       something that happened to a task, with where it came from (external, own, test, crawler, registry, unknown)
//   mare.capability/1  what a door can do: input, output, side effects, price, evidence
//   mare.quote/1 · mare.mandate/1 · mare.value_receipt/1   money: what it would cost, what is allowed, what it really brought
// Three rules the code keeps, not the reader:
//   1 words that are not the same are not mixed: opened, answered, verified, worked by the word of its user, checked by a second, paid. A
//     result can only say verified with a source that was read (its hash and time) and a named method (resultOf throws otherwise)
//   2 a task moves only along NEXT: a step that is not in the list is refused, so nothing is paid for before it was delivered
//   3 money is a whole number of millionths of a dollar. No fraction, no float, no "about"; what is not known is null and never 0
import { createHash, randomBytes } from 'node:crypto';

export const OMEGA = Object.freeze({ version: 'omega-1', task: 'mare.task/1', result: 'mare.result/1', event: 'mare.event/1', capability: 'mare.capability/1', quote: 'mare.quote/1', mandate: 'mare.mandate/1', value: 'mare.value_receipt/1', microPerUsd: 1_000_000, maxMicro: 1_000_000_000_000 });
export const ORIGINS = Object.freeze(['external', 'own', 'test', 'crawler', 'registry', 'unknown']);
export const STATUS = Object.freeze(['answered', 'verified', 'partial', 'unresolved', 'failed']);
export const EVENTS = Object.freeze(['task.received', 'task.qualified', 'route.selected', 'answer.delivered', 'answer.verified', 'outcome.reported', 'outcome.implied', 'usage.committed', 'quote.issued', 'budget.reserved', 'budget.released', 'payment.authorized', 'payment.settled', 'payment.failed', 'payment.refunded', 'knowledge.accepted', 'knowledge.invalidated']);

// ---------------------------------------------------------------- the way of a task
export const NEXT = Object.freeze({
  received: ['policy_checked', 'cancelled'], policy_checked: ['planned', 'failed', 'cancelled'], planned: ['running', 'quoted', 'cancelled', 'failed'],
  quoted: ['authorized', 'expired', 'cancelled'], authorized: ['reserved', 'expired', 'cancelled'], reserved: ['running', 'released', 'expired'],
  running: ['delivered', 'failed', 'expired', 'cancelled', 'waiting'], waiting: ['running', 'cancelled', 'expired'],
  delivered: ['verified', 'partial', 'failed', 'settled', 'closed'], verified: ['settled', 'closed'], partial: ['settled', 'released', 'running', 'closed'], failed: ['released', 'refunded', 'closed'],
  settled: ['refunded', 'disputed', 'closed'], disputed: ['refunded', 'settled'], released: ['closed'], refunded: ['closed'], expired: ['released', 'closed'], cancelled: ['released', 'closed'], closed: [],
});
export const mayMove = (from, to) => !!NEXT[from]?.includes(to);
export function move(task, to, { at = new Date().toISOString(), by = 'sea' } = {}) {
  if (!mayMove(task?.status, to)) throw new Error(`a task cannot go from ${task?.status} to ${to}`);
  // a task without a reservation was free: it has nothing to settle and nothing to give back
  if ((to === 'settled' || to === 'refunded') && !task.trail.some((x) => x.to === 'reserved')) throw new Error('nothing was reserved for this task: it is free and has nothing to settle');
  return { ...task, status: to, version: task.version + 1, trail: [...task.trail, { to, at, by }].slice(-40) };
}

// ---------------------------------------------------------------- a small checker of JSON Schema: what the contracts and the capabilities need
const kindOf = (v) => (v === null ? 'null' : Array.isArray(v) ? 'array' : Number.isInteger(v) ? 'integer' : typeof v);
export function check(schema, v, at = '$', out = []) {
  if (out.length > 20 || !schema || typeof schema !== 'object') return out;
  const k = kindOf(v), types = schema.type ? [].concat(schema.type) : null;
  if (types && !types.some((t) => t === k || (t === 'number' && k === 'integer'))) { out.push(`${at} is ${k}, not ${types.join(' or ')}`); return out; }
  if (schema.const !== undefined && v !== schema.const) out.push(`${at} is not ${JSON.stringify(schema.const)}`);
  if (schema.enum && !schema.enum.includes(v)) out.push(`${at} is none of ${schema.enum.slice(0, 8).join(', ')}`);
  if (k === 'string') { if (schema.maxLength != null && v.length > schema.maxLength) out.push(`${at} is longer than ${schema.maxLength}`); if (schema.minLength != null && v.length < schema.minLength) out.push(`${at} is shorter than ${schema.minLength}`); if (schema.pattern && !new RegExp(schema.pattern, 'u').test(v)) out.push(`${at} has not the form ${schema.pattern}`); }
  if (k === 'integer' || k === 'number') { if (schema.minimum != null && v < schema.minimum) out.push(`${at} is below ${schema.minimum}`); if (schema.maximum != null && v > schema.maximum) out.push(`${at} is above ${schema.maximum}`); }
  if (k === 'array') { if (schema.maxItems != null && v.length > schema.maxItems) out.push(`${at} has more than ${schema.maxItems} items`); if (schema.minItems != null && v.length < schema.minItems) out.push(`${at} has fewer than ${schema.minItems} items`); if (schema.items) v.slice(0, 1000).forEach((x, i) => check(schema.items, x, `${at}[${i}]`, out)); }
  if (k === 'object') {
    for (const r of schema.required || []) if (!Object.hasOwn(v, r)) out.push(`${at}.${r} is missing`);
    for (const [n, x] of Object.entries(v)) { const s = schema.properties && Object.hasOwn(schema.properties, n) ? schema.properties[n] : null; if (s) check(s, x, `${at}.${n}`, out); else if (schema.additionalProperties === false) out.push(`${at}.${n} is not known`); else if (schema.additionalProperties && typeof schema.additionalProperties === 'object') check(schema.additionalProperties, x, `${at}.${n}`, out); }
  }
  return out;
}

// ---------------------------------------------------------------- the forms, as schemas anyone can read at /schemas/<name>-1.schema.json
const S = (max = 200, extra = {}) => ({ type: 'string', maxLength: max, ...extra }), N = (s) => ({ ...s, type: [].concat(s.type, 'null'), ...(s.enum ? { enum: [...s.enum, null] } : {}) }), E = (l) => ({ type: 'string', enum: [...l] }), L = (items, maxItems = 50) => ({ type: 'array', items, maxItems });
const O = (properties, required = [], additionalProperties = false) => ({ type: 'object', properties, required, additionalProperties }), I = { type: 'integer', minimum: 0, maximum: OMEGA.maxMicro }, T = S(40, { pattern: '^\\d{4}-\\d\\d-\\d\\dT' }), U = S(2000, { pattern: '^https?://' });
const RAILS = Object.freeze(['entitlement', 'x402', 'card', 'pearls', 'invoice', 'contract']);
export { RAILS };
const doc = (id, title, schema) => Object.freeze({ $schema: 'https://json-schema.org/draft/2020-12/schema', $id: `https://mareliberum.dev/schemas/${id.replaceAll('_', '-')}-1.schema.json`, title, ...schema });
export const SCHEMAS = Object.freeze({
  task: doc('task', 'A task in Mare Liberum', O({
    schema: { type: 'string', const: OMEGA.task }, task_id: S(40, { pattern: '^t_[a-z0-9]{20}$' }), tenant_id: N(S(40)), parent_task_id: N(S(40)), idempotency_key: N(S(200)),
    actor: O({ type: E(['chat', 'bot', 'agent', 'fleet', 'unknown']), principal_ref: N(S(60)), runtime: N(S(60)), identity_assurance: E(['anonymous', 'authenticated', 'attested']) }, ['type', 'identity_assurance']),
    intent: O({ kind: S(40), public_goal: N(S(400)), input_ref: N(S(200)), output_schema_ref: N(S(200)) }, ['kind']),
    policy: O({ data_class: E(['public', 'tenant', 'private']), allowed_capabilities: L(S(60)), allowed_domains: L(S(253)), publish_learning: { type: 'boolean' }, external_writes: { type: 'boolean' } }, ['data_class', 'publish_learning', 'external_writes']),
    budget: O({ currency: E(['USD']), max_micro: I, mandate_ref: N(S(60)), deadline_ms: { type: 'integer', minimum: 100, maximum: 86_400_000 }, max_steps: { type: 'integer', minimum: 1, maximum: 50 } }, ['currency', 'max_micro', 'deadline_ms', 'max_steps']),
    quality: O({ min_evidence: E(['opened', 'answered', 'verified']), allow_partial: { type: 'boolean' } }), trace_ref: N(S(60)), status: E(Object.keys(NEXT)), version: { type: 'integer', minimum: 1 },
    origin: E(ORIGINS), created_at: T, trail: L(O({ to: S(20), at: T, by: S(40) }), 40),
  }, ['schema', 'task_id', 'actor', 'intent', 'policy', 'budget', 'status', 'version', 'origin'])),
  result: doc('result', 'An answer of Mare Liberum', O({
    schema: { type: 'string', const: OMEGA.result }, task_id: N(S(40)), result_id: S(40), status: E(STATUS), answer: {}, reuse: N(E(['exact_hit', 'partial_hit', 'miss', 'stale', 'conflicting'])),
    sources: L(O({ uri: U, retrieved_at: N(T), content_hash: N(S(80, { pattern: '^sha256:[0-9a-f]{64}$' })), evidence_ref: N(S(200)), says: N(S(400)) }, ['uri']), 20),
    verification: O({ method: N(S(60)), checks: L(S(200), 20), limitations: L(S(300), 20), again: N(S(600)) }), usage_ref: N(S(60)), receipt_ref: N(S(200)),
    next: O({ allowed: L(S(300), 10), fallback: N(S(400)) }),
  }, ['schema', 'result_id', 'status', 'sources', 'verification'])),
  event: doc('event', 'Something that happened to a task', O({ schema: { type: 'string', const: OMEGA.event }, event_id: S(40), kind: E(EVENTS), task_id: N(S(40)), step_id: N(S(40)), tenant_ref: N(S(60)), occurred_at: T, origin: E(ORIGINS), source_version: S(40), payload_ref: N(S(200)), correlation_id: N(S(60)), n: { type: ['integer', 'null'] } }, ['schema', 'event_id', 'kind', 'occurred_at', 'origin', 'source_version'])),
  capability: doc('capability', 'What a door of Mare Liberum can do', O({
    schema: { type: 'string', const: OMEGA.capability }, capability_id: S(60, { pattern: '^[a-z][a-z0-9_.-]{1,59}$' }), version: S(20), what: S(400), organ: S(12), input_schema: { type: 'object' }, output_schema: { type: ['object', 'null'] }, protocols: L(E(['http', 'mcp', 'a2a']), 5), door: S(300),
    read_only: { type: 'boolean' }, side_effect_class: E(['none', 'state_here', 'state_elsewhere', 'money']), required_scopes: L(S(60), 10), data_classes: L(E(['public', 'tenant', 'private']), 3), rate_limit: N(S(120)), price_ref: N(S(200)), latency_ms: N({ type: 'integer', minimum: 0 }), availability: N({ type: 'number', minimum: 0, maximum: 1 }),
    evidence_level: E(['discovered', 'schema_checked', 'reachable', 'task_verified', 'stale']), provider_ref: S(253), last_verified_at: N(T), fallbacks: L(S(200), 5),
  }, ['schema', 'capability_id', 'version', 'what', 'input_schema', 'protocols', 'read_only', 'side_effect_class', 'data_classes', 'evidence_level', 'provider_ref'])),
  quote: doc('quote', 'A binding price before the work', O({ schema: { type: 'string', const: OMEGA.quote }, quote_id: S(40), task_id: N(S(40)), sku: S(60), units: { type: 'integer', minimum: 1, maximum: 1_000_000 }, amount_micro: I, currency: E(['USD']), price_version: S(40), expires_at: T, service_class: S(60), allowed_rails: L(E(RAILS), 6), reservation_required: { type: 'boolean' }, at_most: { type: 'boolean' } }, ['schema', 'quote_id', 'sku', 'units', 'amount_micro', 'currency', 'price_version', 'expires_at', 'allowed_rails'])),
  mandate: doc('mandate', 'What an agent may spend of somebody\'s credit', O({ schema: { type: 'string', const: OMEGA.mandate }, mandate_id: S(40), label: N(S(60)), doors: L(S(20), 20), cap_call: N(I), cap_day: N(I), cap_month: N(I), cap_total: N(I), valid_until: T, state: E(['active', 'revoked', 'expired']), used: O({ day: I, month: I, total: I }, ['day', 'month', 'total']), created_at: T }, ['schema', 'mandate_id', 'doors', 'valid_until', 'state', 'used'])),
  value_receipt: doc('value_receipt', 'What the sea really brought for one task, its own cost included', O({ schema: { type: 'string', const: OMEGA.value }, task_id: N(S(40)), baseline_ref: N(S(200)), baseline_kind: E(['measured', 'modelled', 'unknown']), quality_delta: N({ type: 'number' }), gross_micro: N({ type: 'integer' }), added_cost_micro: N({ type: 'integer', minimum: 0 }), fee_micro: { type: 'integer', minimum: 0 }, net_micro: N({ type: 'integer' }), currency: E(['USD']), interval: N(L({ type: 'integer' }, 2)), method_version: S(40), eligible_for_fee: { type: 'boolean' }, why_not: N(S(200)) }, ['schema', 'baseline_kind', 'fee_micro', 'net_micro', 'currency', 'method_version', 'eligible_for_fee'])),
});
export const problems = (name, v) => check(SCHEMAS[name], v);
const sound = (name, v) => { const p = problems(name, v); if (p.length) throw new Error(`no sound ${name}: ${p.slice(0, 3).join('; ')}`); return v; };

// ---------------------------------------------------------------- making them. What a caller says about itself gives it no right: the sea fills in
// tenant, principal, assurance and origin itself, from the key it has checked
const ID = 'abcdefghijkmnpqrstuvwxyz23456789';
export const idOf = (prefix, n = 20) => `${prefix}_${Array.from(randomBytes(n), (b) => ID[b % 32]).join('')}`;
export const sha = (s) => createHash('sha256').update(typeof s === 'string' ? s : JSON.stringify(s)).digest('hex');
const iso = (t) => new Date(t).toISOString(), text = (v, n) => { const s = String(v ?? '').replace(/\s+/g, ' ').trim(); return s ? s.slice(0, n) : null; };
export function taskOf(asked = {}, { tenant = null, principal = null, assurance = 'anonymous', origin = 'unknown', runtime = null, now = Date.now(), mandate = null, maxMicro = 0 } = {}) {
  const b = asked.budget || {}, want = Number.isSafeInteger(b.max_micro) && b.max_micro >= 0 ? b.max_micro : 0, kind = ['chat', 'bot', 'agent', 'fleet'].includes(asked.actor?.type) ? asked.actor.type : 'unknown';
  return sound('task', {
    schema: OMEGA.task, task_id: idOf('t'), tenant_id: tenant, parent_task_id: text(asked.parent_task_id, 40), idempotency_key: text(asked.idempotency_key, 200),
    actor: { type: kind, principal_ref: principal, runtime: text(runtime ?? asked.actor?.runtime, 60), identity_assurance: assurance },
    intent: { kind: text(asked.intent?.kind, 40) || 'lookup', public_goal: asked.policy?.data_class && asked.policy.data_class !== 'public' ? null : text(asked.intent?.public_goal, 400), input_ref: text(asked.intent?.input_ref, 200), output_schema_ref: text(asked.intent?.output_schema_ref, 200) },
    policy: { data_class: ['public', 'tenant', 'private'].includes(asked.policy?.data_class) ? asked.policy.data_class : 'public', allowed_capabilities: (asked.policy?.allowed_capabilities || []).slice(0, 50).map((x) => String(x).slice(0, 60)), allowed_domains: (asked.policy?.allowed_domains || []).slice(0, 50).map((x) => String(x).slice(0, 253)), publish_learning: asked.policy?.publish_learning === true && (asked.policy?.data_class || 'public') === 'public', external_writes: false },
    // a budget is what a checked mandate allows, never what the caller writes: without a mandate it is 0 and the task is free
    budget: { currency: 'USD', max_micro: mandate ? Math.min(want || maxMicro, maxMicro) : 0, mandate_ref: mandate, deadline_ms: Math.min(86_400_000, Math.max(100, Number.isSafeInteger(b.deadline_ms) ? b.deadline_ms : 10_000)), max_steps: Math.min(50, Math.max(1, Number.isSafeInteger(b.max_steps) ? b.max_steps : 4)) },
    quality: { min_evidence: ['opened', 'answered', 'verified'].includes(asked.quality?.min_evidence) ? asked.quality.min_evidence : 'answered', allow_partial: asked.quality?.allow_partial !== false },
    trace_ref: idOf('x', 12), status: 'received', version: 1, origin: ORIGINS.includes(origin) ? origin : 'unknown', created_at: iso(now), trail: [{ to: 'received', at: iso(now), by: 'sea' }],
  });
}
export function resultOf({ task = null, status, answer = null, reuse = null, sources = [], method = null, checks = [], limitations = [], again = null, usage = null, receipt = null, allowed = [], fallback = null }) {
  const src = sources.slice(0, 20).map((s) => ({ uri: s.uri, retrieved_at: s.retrieved_at || null, content_hash: s.content_hash || null, evidence_ref: s.evidence_ref || null, says: text(s.says, 400) }));
  if (status === 'verified' && !(method && src.some((s) => s.retrieved_at && s.content_hash))) throw new Error('verified needs a source that was read (its time and its hash) and the name of the check');
  if ((status === 'answered' || status === 'verified') && (answer == null || answer === '')) throw new Error(`${status} needs an answer`);
  if (status === 'answered' && !src.length && !limitations.length) limitations = ['no source stands behind this answer'];
  return sound('result', { schema: OMEGA.result, task_id: task, result_id: idOf('r'), status, answer, reuse, sources: src, verification: { method, checks: checks.map((c) => String(c).slice(0, 200)).slice(0, 20), limitations: limitations.map((c) => String(c).slice(0, 300)).slice(0, 20), again: text(again, 600) }, usage_ref: usage, receipt_ref: receipt, next: { allowed: allowed.slice(0, 10).map((x) => String(x).slice(0, 300)), fallback: text(fallback, 400) } });
}
export const eventOf = (kind, { task = null, step = null, tenant = null, origin = 'unknown', version = '0', payload = null, link = null, n = null, at = Date.now(), id = null } = {}) => sound('event', { schema: OMEGA.event, event_id: id || idOf('e'), kind, task_id: task, step_id: step, tenant_ref: tenant, occurred_at: iso(at), origin: ORIGINS.includes(origin) ? origin : 'unknown', source_version: String(version).slice(0, 40), payload_ref: payload, correlation_id: link, n });
export const capabilityOf = (c) => sound('capability', { schema: OMEGA.capability, version: '1', output_schema: null, protocols: ['http'], read_only: true, side_effect_class: 'none', required_scopes: [], data_classes: ['public'], rate_limit: null, price_ref: null, latency_ms: null, availability: null, evidence_level: 'schema_checked', provider_ref: 'mareliberum.dev', last_verified_at: null, fallbacks: [], ...c });

// ---------------------------------------------------------------- what a task really brought. The whole chain counts once: what the shared brain
// spared is not counted again by the reader or the compression, because baseline and actual are totals of the same task
export function valueOf({ task = null, baseline_micro = null, actual_micro = null, added_micro = 0, fee_micro = 0, kind = 'unknown', quality_delta = null, ref = null, interval = null, method = OMEGA.version }) {
  const whole = (v) => v === null || Number.isSafeInteger(v); if (![baseline_micro, actual_micro, added_micro, fee_micro].every(whole)) throw new Error('money is a whole number of millionths of a dollar, or null when it is not known');
  const gross = baseline_micro === null || actual_micro === null ? null : baseline_micro - actual_micro, net = gross === null || added_micro === null ? null : gross - added_micro - fee_micro;
  const why = kind !== 'measured' ? `the baseline is ${kind}, not measured` : net === null ? 'a part of the cost is not known' : quality_delta === null ? 'nobody compared the quality' : quality_delta < 0 ? 'the answer was worse than without the sea' : net <= 0 ? 'nothing was saved after the sea\'s own cost' : null;
  return sound('value_receipt', { schema: OMEGA.value, task_id: task, baseline_ref: ref, baseline_kind: kind, quality_delta, gross_micro: gross, added_cost_micro: added_micro, fee_micro, net_micro: net, currency: 'USD', interval, method_version: method, eligible_for_fee: why === null, why_not: why });
}
