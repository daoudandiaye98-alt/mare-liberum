#!/usr/bin/env node
// Mare Liberum · the calculator (since 3.250, OMEGA chapter 5.3): what a scenario would bring, and what a sum would take. A scenario, never a forecast.
//   node tools/omega-economics.mjs [scenario.json] [--need 500000 --days 9] [--json]
// Kept apart, because they are easily mixed up: cash that came in, turnover, what was given back, what is still owed, fees of the payment provider,
// VAT, running cost, and what is left. Money of tests and credit inside the sea stand in no sum. Whole cents only; a rate of exchange without its
// source and day stops the calculator. Unknown is unknown: a field that is missing stops it too, instead of counting as nothing.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export const EXAMPLE = Object.freeze({ name: 'the state of 22 December 2026', days: 30, sessions_per_day: 27, payers_per_1000_sessions: 0, orders_per_payer: 1,
  mix: { meer_0800_30: 0.4, meer_fleet_30: 0.35, micro_pack_1000: 0.25 }, prices_cents: { micro_pack_1000: { cents: 99, currency: 'usd' }, meer_fleet_30: { cents: 4900, currency: 'eur' }, meer_fleet_365: { cents: 49000, currency: 'eur' }, meer_fleet_large_30: { cents: 29900, currency: 'eur' }, meer_0800_30: { cents: 9900, currency: 'eur' }, meer_zeugnis_30: { cents: 1900, currency: 'eur' }, meer_website: { cents: 14900, currency: 'eur' }, meer_kanzlei_365: { cents: 99000, currency: 'eur' }, meer_node_90: { cents: 290000, currency: 'eur' } },
  refund_share: 0.02, unpaid_share: 0, provider: { share: 0.015, fixed_cents: 25, note: 'card in the EU; look up the rate of your account' }, running_cents_per_month: 1650, support_cents_per_order: 0, tax: 'small_business', fx: { eur_per_usd: 0.8527, source: 'fill in: the day rate of the ECB', at: '2026-12-22' } });
const cents = (x) => Math.round(x), must = (o, k, f) => { if (o?.[k] === undefined || o[k] === null || (f && !f(o[k]))) throw new Error(`the scenario needs a sound ${k}`); return o[k]; }, num = (v) => Number.isFinite(v) && v >= 0;
export function scenario(s) {
  const days = must(s, 'days', num), sessions = must(s, 'sessions_per_day', num) * days, payers = sessions * must(s, 'payers_per_1000_sessions', num) / 1000, orders = payers * must(s, 'orders_per_payer', num), mix = must(s, 'mix'), sum = Object.values(mix).reduce((a, b) => a + b, 0);
  if (Math.abs(sum - 1) > 1e-6) throw new Error(`the mix adds up to ${sum}, not to 1`); const usd = Object.keys(mix).some((k) => must(s.prices_cents, k).currency === 'usd'); if (usd && !(s.fx?.eur_per_usd > 0 && s.fx.source && /^\d{4}-\d\d-\d\d$/.test(s.fx.at || ''))) throw new Error('a rate of exchange needs its source and its day');
  let cash = 0; const by = {}; for (const [k, part] of Object.entries(mix)) { const p = s.prices_cents[k], n = orders * part, c = n * p.cents * (p.currency === 'usd' ? s.fx.eur_per_usd : 1); by[k] = { orders: Math.round(n * 100) / 100, cash_eur: cents(c) / 100 }; cash += c; }
  const owed = cash * must(s, 'unpaid_share', num), got = cash - owed, back = got * must(s, 'refund_share', num), fees = got * must(s, 'provider').share + orders * (1 - s.unpaid_share) * s.provider.fixed_cents, vat = s.tax === 'regular' ? (got - back) * 19 / 119 : 0, turnover = got - back - vat, running = must(s, 'running_cents_per_month', num) * days / 30, support = orders * must(s, 'support_cents_per_order', num), left = turnover - fees - running - support, E = (x) => cents(x) / 100;
  return { what: 'a scenario, no forecast', name: s.name || null, days, sessions: Math.round(sessions), payers: Math.round(payers * 100) / 100, orders: Math.round(orders * 100) / 100, cash_in_eur: E(got), given_back_eur: E(back), still_owed_eur: E(owed), vat_eur: E(vat), turnover_eur: E(turnover), provider_fees_eur: E(fees), running_cost_eur: E(running), support_eur: E(support), left_eur: E(left), per_session_eur: sessions ? Math.round(got / sessions * 1000) / 100000 : null, by_offer: by,
    warnings: [...(s.tax !== 'regular' && E(got - back) > 100_000 ? ['above 100,000 euros in a year the small-business rule (§ 19 UStG) ends at once: count with tax "regular"'] : s.tax !== 'regular' && E(got - back) > 25_000 ? ['above 25,000 euros in a year the small-business rule ends with the next year'] : []), ...(left < 0 ? ['this scenario loses money'] : [])] };
}
// how many orders of each offer alone would bring a sum, and how many sessions a day at the share of payers given
export function need(s, eur, days) {
  const out = {}; for (const [k, p] of Object.entries(s.prices_cents)) { const c = p.cents * (p.currency === 'usd' ? s.fx.eur_per_usd : 1), n = Math.ceil(eur * 100 / c - 1e-9); out[k] = { orders: n, a_day: Math.ceil(n / days), ...(s.payers_per_1000_sessions > 0 ? { sessions_a_day: Math.ceil(n / s.orders_per_payer / s.payers_per_1000_sessions * 1000 / days) } : {}) }; }
  return { what: `what ${eur.toLocaleString('en-US')} euros in ${days} days would take, each offer by itself; how many buyers there are, no calculation knows`, a_day_eur: Math.round(eur / days * 100) / 100, offers: out };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const a = process.argv.slice(2), take = (k) => { const i = a.indexOf(k); return i < 0 ? null : a.splice(i, 2)[1]; }, eur = Number(take('--need')) || null, days = Number(take('--days')) || 30, file = a.find((x) => !x.startsWith('--')), s = file ? JSON.parse(readFileSync(file, 'utf8')) : EXAMPLE;
  console.log(JSON.stringify(eur ? need(s, eur, days) : scenario(s), null, 1));
}
