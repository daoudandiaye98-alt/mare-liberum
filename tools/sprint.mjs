#!/usr/bin/env node
// Mare Liberum · the report of a sprint in one file (since 3.262, order OMEGA III, §8 and §5.6): what was asked for by name, for programs, and a short page for people.
//   node tools/sprint.mjs            reads the live sea, docs/omega3/outside.json, blind.json, load.json and gates.json, and writes docs/omega3/sprint.json and SPRINT.md
//   node tools/sprint.mjs --check    asks nobody: ends red when the page is not the page of sprint.json, a file it names is missing or a gate says more than its evidence
// What was not read or not measured is null and never 0. What the sea or its operator did himself stands apart from what others did. A plan is no result.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), at = (p) => join(ROOT, 'docs/omega3', p), num = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null);
export const GOAL = Object.freeze({ eur: 500_000, until: '2026-12-31T23:59:00+01:00' }), GATE_STATES = ['passed', 'partly', 'open', 'waits_for_others'];
// what a rail keeps of a sum: a fixed part and a share (Stripe's list price for cards of the European Economic Area, read on 25 December 2026 at stripe.com/de/pricing)
export const RAIL = Object.freeze({ card: { fixed_eur: 0.25, share: 0.015, source: 'https://stripe.com/de/pricing' } });
export const feeRatio = (eur, r = RAIL.card) => (num(eur) && eur > 0 ? Math.round((r.fixed_eur / eur + r.share) * 1e4) / 1e4 : null), leastBundle = (ratio, r = RAIL.card) => Math.ceil((r.fixed_eur / (ratio - r.share)) * 100) / 100;
// sessions a day × share that pays × net revenue of such a session. A table to look things up in, never a forecast
export const scenarios = (sessions = [100, 10_000, 100_000, 1_000_000, 24_000_000], shares = [0, 0.001, 0.01, 0.05, 0.1, 0.2], eur = 0.02) => sessions.map((q) => ({ sessions_a_day: q, eur_per_paying_session: eur, eur_a_day: Object.fromEntries(shares.map((f) => [`${Math.round(f * 1000) / 10}%`, Math.round(q * f * eur * 100) / 100])) }));

export function sprintOf({ now, health = null, open = null, adoption = null, treasury = null, line = null, takt = null, outside = null, blind = null, load = null, gates = null, commit = null }) {
  const step = (s) => adoption?.steps?.find((x) => x.step === s) || null, others = treasury?.from_others || null, sales = num(others?.count), usd = num(others?.usd), left = Math.max(0, Date.parse(GOAL.until) - Date.parse(now)) / 864e5, cost = open?.costs ? open.costs.reduce((s, x) => s + (num(x.eurPerMonth) || 0), 0) : null, days = (open?.work?.days || []).filter((d) => d.recorded), last = days.filter((d) => d.day < now.slice(0, 10)).at(-1) || null, fam = {}; for (const d of days.slice(-7)) for (const [k, v] of Object.entries(d.doors || {})) fam[k] = (fam[k] || 0) + v;
  return {
    schema: 'mare.sprint/1', what: 'the report of one sprint of the order OMEGA III; null means not read or not measured, never zero', at: now,
    version: health?.version || open?.version || null, commit, deployed_at: open?.node?.runningSince || null, source: 'https://mareliberum.dev', measurement_window: 'the last seven full days for use, the moment of reading for money',
    tasks: blind ? { attempted: blind.asked, correct: blind.right, wrong_and_claimed: blind.wrong, abstained: blind.asked - blind.right - blind.wrong, node: blind.node, set: blind.set } : null,
    latency_ms: outside ? { doors_p50: outside.p50_ms, doors_p95: outside.p95_ms, answer_p50: num(blind?.p50_ms), answer_p95: num(blind?.p95_ms) } : null, tokens_and_cost: 'docs/omega2/comparison.md',
    outside: outside ? { held: outside.held, of: outside.of, version: outside.version, at: outside.at } : null, test_origin: 'the operator: own questions, own calls, none of them counted as use',
    independent_external_tasks: { last_7_days: num(step('first_call')?.last_7_days), what: 'working sessions of others that brought a task' }, reported_benefit: { last_7_days: num(step('first_benefit')?.last_7_days) }, returns: { last_7_days: num(step('return')?.last_7_days) }, installed: { last_7_days: num(step('install')?.last_7_days), what: 'host programs that opened a door, no proof of use' },
    // the way from the first look to the money, step by step (node/adoption.mjs); a step the node does not count yet is null
    chain_7_days: Object.fromEntries(['discovery', 'install', 'first_call', 'usable_result', 'first_benefit', 'return', 'quote', 'order', 'payment', 'delivery'].map((k) => [k, step(k) ? num(k === 'payment' ? step(k).in_total : step(k).last_7_days) : null])), why_they_stop_7_days: adoption?.where_they_stop?.why ? Object.fromEntries(Object.entries(adoption.where_they_stop.why).map(([k, v]) => [k, num(v.last_7_days)])) : null,
    qualified_sessions: { last_full_day: num(last?.sessions), day: last?.day || null, by_channel_7_days: days.length ? fam : null },
    paid_orders: sales, payer_principals: sales === 0 ? 0 : null, confirmed_cash_by_currency: usd === null ? null : { USD: usd }, earned_revenue_eur: usd === 0 ? 0 : null, operator_own_payments_usd: num(treasury?.own_payments?.usd), open_receivables: treasury?.credits ? { usd: num(treasury.credits.by_agents?.open_usd), past_due_usd: num(treasury.credits.past_due?.usd), expected: 0, why: 'purchases on credit by keys nobody is known behind; the seat ended on the day it was due' } : null, refunds: sales === 0 ? 0 : null,
    authorized_billable_units: { takt: takt ? num(takt.said_yes ?? takt.law?.said_yes) ?? 0 : null }, settled_micro_orders: sales, recurring_cohort_cash: sales === 0 ? 0 : null, sponsored_units: num(line?.calls_carried ?? line?.today?.calls), free_units: num(step('first_call')?.today),
    unit_margin: null, variable_cost_per_1000_tasks: null, fixed_cost_eur_a_month: cost, fee_ratio: { smallest_card_pack_0_85_eur: feeRatio(0.85), fleet_49_eur: feeRatio(49), least_bundle_for_5_percent_eur: leastBundle(0.05), rail: RAIL.card },
    cap_headroom: { takt: 'not charging: shadow until seven closed days, a published first day, a yes and the word of the owner', canary: { payers: 20, usd_a_day: 1 } },
    load: load ? { served_2xx: load.served, turned_away_503: load.refused, other: load.other, rate: load.rate, where: load.where, version: load.version } : null,
    economy: { goal_eur: GOAL.eur, until: GOAL.until, days_left: Math.round(left * 100) / 100, remaining_eur: usd === 0 ? GOAL.eur : null, needed_eur_a_day: usd === 0 && left > 0 ? Math.round(GOAL.eur / left) : null, scenarios: scenarios(), scenarios_are: 'arithmetic, no forecast' },
    mf_gate_status: gates?.gates || null, requirements: gates?.requirements || null, blockers: gates?.blockers || [], next_action: gates?.next_action || null, owner_approval_needed: gates?.owner_approval_needed || [],
  };
}
const de = (v, d = 0) => (num(v) === null ? 'nicht gemessen' : v.toLocaleString('de-DE', { minimumFractionDigits: d, maximumFractionDigits: d })), cell = (s) => String(s ?? '').replace(/\|/g, '\\|').replace(/\s+/g, ' ');
const STATE = { passed: 'bestanden', partly: 'teilweise', open: 'offen', waits_for_others: 'wartet auf andere' };
export function pageOf(d) {
  const req = d.requirements || [], n = (s) => req.filter((r) => r.state === s).length;
  return `# OMEGA III · Sprintbericht

Erzeugt von \`tools/sprint.mjs\` am ${d.at.slice(0, 16).replace('T', ' ')} UTC, Fassung ${d.version || 'nicht gelesen'}. Was nicht gelesen wurde, steht als „nicht gemessen“ und nie als Null. Eigene Aufrufe und eigene Zahlungen zählen nirgends mit.

## Geld
| | |
|---|---|
| Zahlungen von anderen | ${de(d.paid_orders)} |
| Geldeingang von anderen | ${d.confirmed_cash_by_currency ? `${de(d.confirmed_cash_by_currency.USD, 2)} USD` : 'nicht gemessen'} |
| offene Forderungen | ${d.open_receivables ? `${de(d.open_receivables.usd, 2)} USD, überfällig und nicht zu erwarten` : 'nicht gemessen'} |
| feste Kosten im Monat | ${de(d.fixed_cost_eur_a_month, 2)} EUR |
| Ziel | ${de(d.economy.goal_eur)} EUR bis 31.12.2026, es fehlen ${de(d.economy.remaining_eur)} EUR, das sind ${de(d.economy.needed_eur_a_day)} EUR am Tag |
| Gebühr der Karte beim kleinsten Paket | ${de(d.fee_ratio.smallest_card_pack_0_85_eur * 100, 1)} %, unter 5 % ab ${de(d.fee_ratio.least_bundle_for_5_percent_eur, 2)} EUR je Kauf |

## Nutzung durch andere, sieben Tage
| Schritt | Zahl |
|---|---|
| Programme, die eine Tür öffneten | ${de(d.installed.last_7_days)} |
| Sitzungen mit einer Aufgabe | ${de(d.independent_external_tasks.last_7_days)} |
| davon wiedergekommen | ${de(d.returns.last_7_days)} |
| sagten, dass es half | ${de(d.reported_benefit.last_7_days)} |

## Güte und Türen
| | |
|---|---|
| neue Fragen, vorher nie gestellt | ${d.tasks ? `${d.tasks.correct} von ${d.tasks.attempted} richtig, ${d.tasks.wrong_and_claimed} falsch behauptet, ${d.tasks.abstained} offen gelassen (${d.tasks.node}, ${d.tasks.set})` : 'nicht gemessen'} |
| Türen von außen | ${d.outside ? `${d.outside.held} von ${d.outside.of} hielten (${d.outside.version})` : 'nicht gemessen'} |
| Last | ${d.load ? `${de(d.load.rate)} Anfragen in der Sekunde ${cell(d.load.where)}: ${de(d.load.served_2xx)} bedient, ${de(d.load.turned_away_503)} abgewiesen` : 'nicht gemessen'} |

## Tore
| Tor | Stand | Beleg | Grenze | nächster Schritt |
|---|---|---|---|---|
${(d.mf_gate_status || []).map((g) => `| ${g.id} ${cell(g.name)} | ${STATE[g.state]} | ${cell(g.evidence.join(', '))} | ${cell(g.limit)} | ${cell(g.next)} |`).join('\n')}

## Die 33 offenen Anforderungen
${req.length ? `${n('passed')} bestanden, ${n('partly')} teilweise, ${n('open')} offen, ${n('waits_for_others')} warten auf andere.\n\n| Nr. | Anforderung | Stand | Beleg | was fehlt |\n|---|---|---|---|---|\n${req.map((r) => `| ${r.id} | ${cell(r.name)} | ${STATE[r.state]} | ${cell(r.evidence.join(', ')) || '–'} | ${cell(r.missing)} |`).join('\n')}` : 'nicht gelesen'}

## Was im Weg steht
${d.blockers.map((b) => `- ${cell(b)}`).join('\n') || '- nichts'}

## Was nur der Eigentümer freigeben kann
${d.owner_approval_needed.map((b) => `- ${cell(b)}`).join('\n') || '- nichts'}

Nächster Schritt: ${cell(d.next_action)}
`;
}
// what is wrong with the gates: a state nobody knows, a passed one without evidence, a file that is not there, an own purchase as somebody else's
export function faultsOf(d) {
  const out = []; for (const g of [...(d.mf_gate_status || []), ...(d.requirements || [])]) { if (!GATE_STATES.includes(g.state)) out.push(`${g.id}: ${g.state} is no state`); if (g.state === 'passed' && !g.evidence?.length) out.push(`${g.id}: passed without evidence`); for (const e of g.evidence || []) if (!/^https:/.test(e) && !existsSync(join(ROOT, e))) out.push(`${g.id}: ${e} is not there`); if (g.state !== 'passed' && !(g.limit || g.missing)) out.push(`${g.id}: does not say what is missing`); }
  if ((d.mf_gate_status || []).find((g) => g.id === 'MF3')?.state === 'passed' && !d.paid_orders) out.push('MF3: no payment of anybody else is known'); if (d.requirements && d.requirements.length !== 33) out.push(`${d.requirements.length} requirements, not 33`); return out;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const read = (p) => { try { return JSON.parse(readFileSync(at(p), 'utf8')); } catch { return null; } };
  if (process.argv.includes('--check')) { const d = read('sprint.json'), page = existsSync(at('SPRINT.md')) ? readFileSync(at('SPRINT.md'), 'utf8') : '', faults = [...(d ? faultsOf(d) : ['no sprint.json']), ...(d && pageOf(d) !== page ? ['the page is not the page of sprint.json'] : [])]; console.log(faults.join('\n') || 'the sprint file holds'); process.exit(faults.length ? 1 : 0); }
  const get = async (p) => { try { const r = await fetch(`https://mareliberum.dev${p}`, { headers: { 'user-agent': 'MareLiberum-session/1.0', accept: 'application/json' }, signal: AbortSignal.timeout(20_000) }); return r.ok ? await r.json() : null; } catch { return null; } };
  const [health, open, adoption, treasury, line, takt] = await Promise.all(['/health', '/open.json', '/adoption.json', '/treasury', '/0800.json', '/takt.json'].map(get)); let commit = null; try { commit = execFileSync('git', ['-C', ROOT, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(); } catch { /* no repository here */ }
  const d = sprintOf({ now: new Date().toISOString(), health, open, adoption, treasury, line, takt, outside: read('outside.json'), blind: read('blind.json'), load: read('load.json'), gates: read('gates.json'), commit }); writeFileSync(at('sprint.json'), `${JSON.stringify(d, null, 1)}\n`); writeFileSync(at('SPRINT.md'), pageOf(d)); const f = faultsOf(d); console.log(f.join('\n') || `written: ${d.version}, ${d.paid_orders} payments of others`); process.exit(f.length ? 1 : 0);
}
