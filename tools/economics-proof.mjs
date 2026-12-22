// Mare Liberum · proof of the calculator (tools/omega-economics.mjs), since 3.250: every sum by hand, nothing missing taken for nothing, a scenario called one.
// Negative controls at the end. No network. node tools/economics-proof.mjs [--no-controls]
import assert from 'node:assert/strict';
import { proof, say, finish, noNetwork } from './omega-kit.mjs';
noNetwork(); const { scenario, need, EXAMPLE } = await import('./omega-economics.mjs');
const S = { ...EXAMPLE, days: 30, sessions_per_day: 1000, payers_per_1000_sessions: 10, mix: { meer_fleet_30: 1 }, refund_share: 0.1, unpaid_share: 0.2, provider: { share: 0.01, fixed_cents: 25 }, running_cents_per_month: 1650 };
say('the calculator');
await proof('300 orders at 49 euros by hand, with refunds, open bills, fees, running cost, and with VAT', () => {
  const r = scenario(S); assert.deepEqual([r.sessions, r.orders, r.cash_in_eur, r.still_owed_eur, r.given_back_eur, r.turnover_eur, r.provider_fees_eur, r.running_cost_eur, r.left_eur], [30_000, 300, 11_760, 2_940, 1_176, 10_584, 177.6, 16.5, 10_389.9]);
  const v = scenario({ ...S, tax: 'regular' }); assert.equal(v.vat_eur, 1689.88); assert.equal(v.turnover_eur, 8894.12); assert.equal(r.what, 'a scenario, no forecast');
});
await proof('today is a loss and says so; the line of the tax law is named; the four numbers of the order OMEGA are found again', () => {
  const t = scenario(EXAMPLE); assert.equal(t.cash_in_eur, 0); assert.equal(t.left_eur, -16.5); assert.match(t.warnings.join(), /loses money/); assert.match(scenario({ ...S, sessions_per_day: 10_000 }).warnings.join(), /100,000/);
  const n = need({ ...EXAMPLE, prices_cents: { ...EXAMPLE.prices_cents, node: { cents: 990_000, currency: 'eur' } } }, 500_000, 9).offers; assert.deepEqual([n.meer_fleet_30.orders, n.meer_fleet_365.orders, n.meer_fleet_large_30.orders, n.node.orders], [10_205, 1_021, 1_673, 51]);
});
await proof('what is missing stops it: a price, a share, a mix that is no whole, a rate without its day', () => {
  for (const bad of [{ days: undefined }, { refund_share: null }, { mix: { meer_fleet_30: 0.5 } }, { mix: { nothing: 1 } }, { sessions_per_day: -1 }, { mix: { micro_pack_1000: 1 }, fx: { eur_per_usd: 0.9 } }]) assert.throws(() => scenario({ ...S, ...bad }), undefined, JSON.stringify(bad));
});
await finish('economics-proof.mjs', [['open bills count as cash', 'tools/omega-economics.mjs', 'got = cash - owed', 'got = cash'], ['a missing field counts as nothing', 'tools/omega-economics.mjs', "throw new Error(`the scenario needs a sound ${k}`); return o[k]", 'return 0; return o[k]'], ['VAT on top instead of inside', 'tools/omega-economics.mjs', '* 19 / 119', '* 19 / 100']]);
