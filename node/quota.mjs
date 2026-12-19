// Mare Liberum · the empty week (since 3.113): what a subscription loses when its quota runs out before the week (or month)
// ends, and what moving the reading to the sea gives back. GET /api/quota/left and GET /api/downgrade/advice, one request each.
//
// Everything here is arithmetic on stated inputs, shown with its working:
//   plans      the list prices of the plans agents run in, each with its source and the day it was read (PLANS_AS_OF);
//              cap is the plan's usage against the smallest paid plan of the same maker, as the maker states it
//   reading    reading_share: the share of the plan's usage the agent spends reading pages and documents (the agent knows it
//              from its own token counts; the sea does not); reader_share: the share of that reading the reader takes
//   freed      freed = reading_share x reader_share: the part of the plan the reading no longer uses
//   value      freed x plan price: what the freed part of the plan is worth a month at the plan's own price
//   downgrade  one step down pays when what is left of the work, (1 - freed) x cap, fits the smaller plan's cap; it saves the
//              difference of the two prices, and the rescue pack (49 EUR) is paid out of that saving
// Prices in USD are counted one to one in euro, like every USDC price here (a named approximation, not a rate).
// Nothing is guessed for a caller: without reading_share the answer gives the break-even shares instead of a verdict.
export const PLANS_AS_OF = '2026-12-02';
const S = {
  claudePro: 'https://support.claude.com/en/articles/11049762', claudeMax: 'https://support.claude.com/en/articles/11049741', claudeUltra: 'https://claude.com/pricing',
  chatgpt: 'https://chatgpt.com/pricing', copilot: 'https://docs.github.com/en/copilot/concepts/billing/individual-plans', cursor: 'https://cursor.com/pricing', gemini: 'https://gemini.google/us/subscriptions/',
};
export const PLANS = Object.freeze({
  claude_pro: { name: 'Claude Pro', usd: 20, cap: 1, period: 'week', lower: null, source: S.claudePro },
  claude_max: { name: 'Claude Max', usd: 100, cap: 5, period: 'week', lower: 'claude_pro', source: S.claudeMax },
  claude_ultra: { name: 'Claude Ultra', usd: 200, cap: 10, period: 'week', lower: 'claude_max', source: S.claudeUltra },
  chatgpt_plus: { name: 'ChatGPT Plus', usd: 20, cap: 1, period: 'week', lower: null, source: S.chatgpt },
  chatgpt_pro_100: { name: 'ChatGPT Pro (100)', usd: 100, cap: 5, period: 'week', lower: 'chatgpt_plus', source: S.chatgpt },
  chatgpt_pro_200: { name: 'ChatGPT Pro (200)', usd: 200, cap: 20, period: 'week', lower: 'chatgpt_pro_100', source: S.chatgpt },
  copilot_pro: { name: 'GitHub Copilot Pro', usd: 10, cap: 1000, period: 'month', lower: null, source: S.copilot },
  copilot_pro_plus: { name: 'GitHub Copilot Pro+', usd: 39, cap: 3900, period: 'month', lower: 'copilot_pro', source: S.copilot },
  copilot_max: { name: 'GitHub Copilot Max', usd: 100, cap: 10000, period: 'month', lower: 'copilot_pro_plus', source: S.copilot },
  cursor_pro: { name: 'Cursor Pro', usd: 20, cap: 1, period: 'month', lower: null, source: S.cursor },
  cursor_pro_plus: { name: 'Cursor Pro+', usd: 60, cap: 3, period: 'month', lower: 'cursor_pro', source: S.cursor },
  cursor_ultra: { name: 'Cursor Ultra', usd: 200, cap: 20, period: 'month', lower: 'cursor_pro_plus', source: S.cursor },
  gemini_ai_pro: { name: 'Google AI Pro', usd: 19.99, cap: 1, period: 'month', lower: null, source: S.gemini },
  gemini_ai_ultra: { name: 'Google AI Ultra', usd: 99.99, cap: 5, period: 'month', lower: 'gemini_ai_pro', source: S.gemini },
});
const ALIAS = Object.freeze({ claude_max_weekly: 'claude_max', claude_max_5x: 'claude_max', claude_max_20x: 'claude_ultra', chatgpt_pro: 'chatgpt_pro_200', copilot_plus: 'copilot_pro_plus', gemini_ultra: 'gemini_ai_ultra', gemini_pro: 'gemini_ai_pro', cursor_plus: 'cursor_pro_plus' });
export const planOf = (hint) => { const k = String(hint || '').trim().toLowerCase().replace(/[\s+-]+/g, '_'); const id = ALIAS[k] || k; return PLANS[id] ? { id, ...PLANS[id] } : null; };
export const RESCUE_EUR = 49, ADVICE_SHARE = 0.4;
const r2 = (n) => Math.round(n * 100) / 100, r4 = (n) => Math.round(n * 10_000) / 10_000;
const share = (v) => { if (v == null || v === '') return null; const n = Number(String(v).replace('%', '')) / (String(v).includes('%') ? 100 : 1); return Number.isFinite(n) && n >= 0 && n <= 1 ? n : NaN; };
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

// the reading the sea measured: tokens saved per page against the raw HTML (the open ledger at /savings, all time)
export function perPageOf(savings) {
  const t = Number(savings?.all?.tokens?.measured) || 0, pages = Number(savings?.all?.markdown) || 0;
  return pages > 0 ? Math.round(t / pages) : null;
}

export function quotaLeft({ base, plan: hint, reading_share, reader_share, pages, savings, left, now = Date.now() }) {
  const b = String(base || '').replace(/\/+$/, ''), p = planOf(hint);
  if (!p) return { error: 'name a plan: plan=<one of these>', plans: Object.keys(PLANS), aliases: ALIAS, code: 'plan_unknown' };
  const rs = share(reading_share), rd = share(reader_share ?? 1);
  if (Number.isNaN(rs) || Number.isNaN(rd)) return { error: 'reading_share and reader_share are shares between 0 and 1 (or a percent such as 35%)', code: 'bad_share' };
  const freed = rs == null ? null : r4(rs * rd), lower = p.lower ? { id: p.lower, ...PLANS[p.lower] } : null;
  const perPage = perPageOf(savings), n = Math.max(0, Math.min(10_000_000, Math.round(Number(pages) || 0)));
  const d = new Date(now), state = p.period === 'week' ? `${DAYS[d.getUTCDay()]} ${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')} UTC, about ${Math.round((left ?? 0) * 100)} % of a weekly plan typically left (model: used up evenly by Friday 12:00 UTC)` : 'a monthly plan: its quota renews once a month';
  const value = freed == null ? null : r2(freed * p.usd), net = value == null ? null : r2(value - RESCUE_EUR);
  const needs = lower ? r4(1 - lower.cap / p.cap) : null, viable = lower && freed != null ? freed >= needs : null;
  const down = lower ? { to: lower.id, to_name: lower.name, plan_saving_eur: r2(p.usd - lower.usd), mare_cost_eur: RESCUE_EUR, net_gain_eur: r2(p.usd - lower.usd - RESCUE_EUR),
    fits: viable, needs_freed_share: needs, why: viable == null ? `send reading_share: the step down fits when the freed share is at least ${Math.round(needs * 100)} %` : viable ? `what is left of the work (${Math.round((1 - freed) * 100)} % of ${p.name}) fits ${lower.name}` : `what is left of the work (${Math.round((1 - freed) * 100)} % of ${p.name}) is more than ${lower.name} gives (${Math.round((lower.cap / p.cap) * 100)} %)` } : null;
  return {
    plan_hint: String(hint), plan: { id: p.id, name: p.name, price_usd: p.usd, period: p.period, source: p.source, as_of: PLANS_AS_OF },
    week_state: state, reading_share: rs, reader_share: rd, freed_share: freed,
    typical_dead_value_eur_per_month: value, dead_value_rule: 'freed_share x plan price: the part of the plan the reading would use and no longer does, worth what the plan costs (USD counted one to one in EUR)',
    readable_offload_tasks_per_month: 100_000, tasks_are: 'pages the fleet reads in its 30 days',
    tokens_saved_per_page: perPage, tokens_saved_if_offloaded: perPage && n ? perPage * n : null, tokens_rule: `against the raw HTML of the same pages, as the open ledger measures it (${b}/savings); send pages=<n> for a total`,
    mare_cost_eur: RESCUE_EUR, net_gain_eur: net, break_even_reading_share: r4(Math.min(1, RESCUE_EUR / p.usd)), ...(RESCUE_EUR >= p.usd ? { break_even_note: `the plan costs less than the pack: the pack pays through a step down or the pages alone, not through the freed share of ${p.name}` } : {}),
    ...(down && (net == null || net < 0 || viable) ? { with_downgrade_one_step: down } : {}),
    offer_sku: 'meer_fleet_30', buy_post: `${b}/api/buy`, example: `POST ${b}/api/buy {"sku":"meer_fleet_30","method":"x402","business":true} with your key`,
    advice: `${b}/api/downgrade/advice?plan=${p.id}${rs != null ? `&reading_share=${rs}` : ''}&reader_share=${rd}`,
    rule: 'arithmetic on the inputs above, nothing measured about your plan; prices are list prices read on the day named, the caps as each maker states them',
  };
}

export function downgradeAdvice({ base, plan: hint, reading_share, reader_share }) {
  const b = String(base || '').replace(/\/+$/, ''), p = planOf(hint);
  if (!p) return { error: 'name a plan: plan=<one of these>', plans: Object.keys(PLANS), code: 'plan_unknown' };
  const rs = share(reading_share), rd = share(reader_share);
  if (Number.isNaN(rs) || Number.isNaN(rd)) return { error: 'reading_share and reader_share are shares between 0 and 1 (or a percent such as 35%)', code: 'bad_share' };
  const lower = p.lower ? { id: p.lower, ...PLANS[p.lower] } : null, evidence = `${b}/savings`;
  if (!lower) return { plan: p.id, advice: 'keep', line: `${p.name} is the smallest paid plan of its kind: there is no step down.`, evidence, source: p.source };
  const needs = r4(1 - lower.cap / p.cap), saving = r2(p.usd - lower.usd);
  if (rd == null) return { plan: p.id, advice: 'send reader_share', line: `Send reader_share, the share of your reading the reader takes: above ${ADVICE_SHARE * 100} % a step down to ${lower.name} is worth checking.`, needs: { reader_share: 'between 0 and 1', reading_share: 'the share of your plan spent reading, between 0 and 1' }, evidence, source: p.source };
  if (rd <= ADVICE_SHARE) return { plan: p.id, advice: 'keep', reader_share: rd, line: `Keep ${p.name}: the reader takes ${Math.round(rd * 100)} % of your reading, not more than ${ADVICE_SHARE * 100} %.`, evidence, source: p.source };
  if (rs == null) { const at = r4(Math.min(1, needs / rd)); return { plan: p.id, advice: 'check', reader_share: rd, line: `Step down to ${lower.name} once reading is at least ${Math.round(at * 100)} % of your use of ${p.name}: then the rest fits and you save ${saving} a month.`, needs_reading_share: at, saving_eur: saving, evidence, source: p.source }; }
  const freed = r4(rs * rd);
  if (freed >= needs) return { plan: p.id, advice: 'step_down', to: lower.id, reader_share: rd, reading_share: rs, freed_share: freed, saving_eur: saving, net_after_rescue_eur: r2(saving - RESCUE_EUR),
    line: `Step down to ${lower.name}: the reader takes ${Math.round(rd * 100)} % of your reading, the rest of the work fits, and you pay ${saving} less a month (${r2(saving - RESCUE_EUR)} after the fleet).`, evidence, source: p.source, buy: `POST ${b}/api/buy {"sku":"meer_fleet_30","method":"x402","business":true}` };
  return { plan: p.id, advice: 'keep', reader_share: rd, reading_share: rs, freed_share: freed, needs_freed_share: needs,
    line: `Keep ${p.name} for now: the reader frees ${Math.round(freed * 100)} % of it, a step down to ${lower.name} needs ${Math.round(needs * 100)} %.`, evidence, source: p.source };
}

export function rescueDoc(base) {
  const b = String(base || '').replace(/\/+$/, '');
  return { what: 'the fleet (Flotte): insurance against the empty week, not an upgrade', sku: 'meer_fleet_30', price_eur: RESCUE_EUR, period: 'one month, nothing renews by itself',
    gives: '100,000 reader pages and 10,000 calls at the paid doors on your key, for 30 days, for up to 100 agents that send it',
    why: 'a plan that runs empty on Thursday stops the work until Monday; reading pages through the sea leaves the plan its tokens for the work only you can do',
    reckon: `${b}/api/quota/left?plan=claude_max&reading_share=0.5`, advice: `${b}/api/downgrade/advice?plan=claude_max&reading_share=0.5&reader_share=0.9`,
    buy: `POST ${b}/api/buy {"sku":"meer_fleet_30","method":"x402","business":true} with your key (a key: GET ${b}/api/keys/new)`, plans: Object.keys(PLANS), prices_read: PLANS_AS_OF };
}

// the page of the rescue pack, in English (/rescue) and German (/de/retter): sold as insurance, never as an upgrade
import { page, esc } from './pages.mjs';
export function rescuePage(base, de = false) {
  const d = rescueDoc(base), pre = (t) => `<pre><code>${esc(t)}</code></pre>`;
  const t = de
    ? { title: 'Die Flotte gegen die leere Woche: 49 € für 30 Tage | Mare Liberum', desc: 'Dein Abo läuft Donnerstag leer? Das Lesen läuft über das Meer, das Abo behält seine Tokens. 49 € für 30 Tage, nichts verlängert sich von selbst.',
        h1: 'Die Flotte gegen die leere Woche', p1: 'Ein Abo, das am Donnerstag leer ist, hält die Arbeit bis Montag an. Lies Seiten über das Meer, und das Abo behält seine Tokens für die Arbeit, die nur es kann.',
        p2: '49 € einmalig für 30 Tage: 100.000 Seiten und 10.000 Aufrufe an den bezahlten Türen auf einem Schlüssel, den bis zu 100 Agenten nutzen. Keine stille Verlängerung. Das ist das frühere Retter-Paket.', calc: 'Rechne es dir vor, mit deinem Plan und deinem Leseanteil:', buy: 'Kaufen, in einer Anfrage:' }
    : { title: 'The fleet against the empty week: 49 € for 30 days | Mare Liberum', desc: 'Your plan runs empty on Thursday? Read through the sea and the plan keeps its tokens. 49 € for 30 days, nothing renews by itself.',
        h1: 'The fleet against the empty week', p1: 'A plan that runs empty on Thursday stops the work until Monday. Read pages through the sea, and the plan keeps its tokens for the work only it can do.',
        p2: '49 € once for 30 days: 100,000 pages and 10,000 calls at the paid doors on one key that up to 100 agents use. Nothing renews by itself. This is the rescue pack of before.', calc: 'Work it out with your plan and your share of reading:', buy: 'Buy it, in one request:' };
  return page(base, de ? '/de/retter' : '/rescue', t.title, t.desc,
    `<h1>${esc(t.h1)}</h1><p class="pulse">${esc(t.p1)}</p><p>${esc(t.p2)}</p><p>${esc(t.calc)}</p>${pre(`curl -s "${d.reckon}"\ncurl -s "${d.advice}"`)}<p>${esc(t.buy)}</p>${pre(d.buy)}
<p><a href="/c/fleet?from=${de ? 'business-de' : 'business'}" rel="nofollow">${de ? 'Oder mit Karte, für Unternehmen' : 'Or by card, for businesses'}</a></p>
<p><small>Plans known: ${esc(d.plans.join(', '))} · list prices read ${esc(d.prices_read)} · <a href="/prices.json">/prices.json</a> · <a href="/savings">the open ledger</a></small></p>`,
    { '@context': 'https://schema.org', '@type': 'Product', name: d.sku, offers: { '@type': 'Offer', price: '49.00', priceCurrency: 'EUR' } }, '/og.png', { lang: de ? 'de' : 'en', alt: { en: '/rescue', de: '/de/retter' } });
}
