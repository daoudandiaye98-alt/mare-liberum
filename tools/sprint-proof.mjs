// Mare Liberum · proof of the sprint report of the order OMEGA III (tools/sprint.mjs), since 3.262
//   fields    every field the order names is there; what was not read is null and never 0
//   others    the operator's own purchase is no sale, no payer and no revenue; tests are nobody's debt
//   gates     a gate is not passed without evidence, a file it names exists, the first payment of a stranger is not passed while nobody paid, 33 requirements stay 33
//   numbers   the fee of a rail, the least bundle and the table of cases are whole arithmetic; a share of nothing earns nothing
//   page      the page in the repository is the page of its file
// Negative controls at the end. No network. node tools/sprint-proof.mjs [--no-controls]
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { proof, finish, noNetwork, ROOT } from './omega-kit.mjs';
noNetwork(); const S = await import('./sprint.mjs'), gates = JSON.parse(readFileSync(join(ROOT, 'docs/omega3/gates.json'), 'utf8')), now = '2026-12-25T01:00:00.000Z';
const FIELDS = 'version commit deployed_at source measurement_window tasks latency_ms test_origin independent_external_tasks returns paid_orders confirmed_cash_by_currency earned_revenue_eur open_receivables refunds unit_margin load qualified_sessions payer_principals authorized_billable_units settled_micro_orders recurring_cohort_cash sponsored_units free_units variable_cost_per_1000_tasks fee_ratio cap_headroom mf_gate_status blockers next_action owner_approval_needed economy requirements'.split(' ');
const treasury = { from_others: { count: 0, usd: 0 }, own_payments: { count: 1, usd: 0.99 }, credits: { by_agents: { open_usd: 72 }, past_due: { usd: 72 }, tests: 5 } }, adoption = { steps: [{ step: 'install', last_7_days: 2138 }, { step: 'first_call', today: 4, last_7_days: 217 }, { step: 'return', last_7_days: 49 }, { step: 'first_benefit', last_7_days: 0 }] };
await proof('every field the order names is there; a source that did not answer leaves null and never 0', () => {
  const d = S.sprintOf({ now }); for (const f of FIELDS) assert.ok(f in d, f); for (const f of ['version', 'tasks', 'paid_orders', 'confirmed_cash_by_currency', 'earned_revenue_eur', 'open_receivables', 'load', 'payer_principals', 'refunds', 'free_units']) assert.equal(d[f], null, f); assert.equal(d.returns.last_7_days, null); assert.equal(d.economy.remaining_eur, null, 'nobody knows what is missing while the till was not read'); const p = S.pageOf(d); assert.match(p, /Zahlungen von anderen \| nicht gemessen/); assert.doesNotMatch(p, /undefined|NaN|\[object/);
});
await proof('the own purchase is nobody else\'s: no sale, no payer, no revenue; open claims stand apart and are not expected', () => {
  const d = S.sprintOf({ now, treasury, adoption }); assert.deepEqual([d.paid_orders, d.payer_principals, d.confirmed_cash_by_currency.USD, d.earned_revenue_eur, d.operator_own_payments_usd], [0, 0, 0, 0, 0.99]); assert.deepEqual([d.open_receivables.usd, d.open_receivables.expected], [72, 0]); assert.equal(d.independent_external_tasks.last_7_days, 217); assert.match(d.installed.what, /no proof of use/); assert.equal(d.economy.remaining_eur, 500_000); assert.ok(d.economy.needed_eur_a_day > 71_000 && d.economy.needed_eur_a_day < 73_000);
  const e = S.sprintOf({ now, treasury: { from_others: { count: 3, usd: 2.97 } } }); assert.equal(e.paid_orders, 3); assert.equal(e.earned_revenue_eur, null, 'dollars are not euros'); assert.equal(e.payer_principals, null, 'three payments may be one payer');
});
await proof('a gate says no more than its evidence, and the list keeps its 33', () => {
  const d = S.sprintOf({ now, treasury, gates }); assert.deepEqual(S.faultsOf(d), []); assert.deepEqual(d.mf_gate_status.map((g) => g.id), ['MF0', 'MF1', 'MF2', 'MF3', 'MF4', 'MF5', 'MF6']); assert.equal(d.requirements.length, 33); assert.equal(new Set(d.requirements.map((r) => r.id)).size, 33);
  const bad = (f, rx) => { const g = structuredClone(gates); f(g); assert.match(S.faultsOf(S.sprintOf({ now, treasury, gates: g })).join('\n'), rx); }; bad((g) => { g.gates[3].state = 'passed'; g.gates[3].evidence = ['node/till.mjs']; }, /no payment of anybody else/); bad((g) => { g.gates[4].state = 'passed'; }, /without evidence/); bad((g) => { g.gates[0].evidence = ['node/nowhere.mjs']; }, /is not there/); bad((g) => { g.requirements.pop(); }, /32 requirements/); bad((g) => { g.gates[1].state = 'fast fertig'; }, /no state/); bad((g) => { g.requirements[0].missing = ''; }, /what is missing/);
});
await proof('fees and cases are plain arithmetic: a card keeps 31 % of the smallest pack, 5 % from 7.15 EUR on; no payer, no money', () => {
  assert.equal(S.feeRatio(0.85), 0.3091); assert.equal(S.leastBundle(0.05), 7.15); assert.ok(S.feeRatio(S.leastBundle(0.05)) <= 0.05); assert.equal(S.feeRatio(0), null); const l = S.scenarios(), m = l.find((x) => x.sessions_a_day === 24_000_000).eur_a_day; assert.deepEqual([m['0%'], m['10%'], m['20%']], [0, 48_000, 96_000]); assert.equal(l.find((x) => x.sessions_a_day === 100).eur_a_day['1%'], 0.02);
});
await proof('the page in the repository is the page of its file, and package.json runs this proof', () => { const d = JSON.parse(readFileSync(join(ROOT, 'docs/omega3/sprint.json'), 'utf8')); assert.equal(S.pageOf(d), readFileSync(join(ROOT, 'docs/omega3/SPRINT.md'), 'utf8')); assert.deepEqual(S.faultsOf(d), []); assert.match(readFileSync(join(ROOT, 'package.json'), 'utf8'), /"proof:sprint": "node tools\/sprint-proof\.mjs"/); });
await finish('sprint-proof.mjs', [
  ['what was not read is zero', 'tools/sprint.mjs', "num = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null);", "num = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : 0);"],
  ['a gate passes without evidence', 'tools/sprint.mjs', "if (g.state === 'passed' && !g.evidence?.length)", 'if (false)'],
  ['the first payment passes while nobody paid', 'tools/sprint.mjs', "?.state === 'passed' && !d.paid_orders", "?.state === 'gone'"],
  ['dollars are euros', 'tools/sprint.mjs', 'earned_revenue_eur: usd === 0 ? 0 : null', 'earned_revenue_eur: usd'],
  ['the fixed part of the fee is forgotten', 'tools/sprint.mjs', 'r.fixed_eur / eur + r.share', 'r.share'],
]);
