// Mare Liberum · tide.txt (since 3.137, the order "THE TIDE", block 1): robots.txt for paying machines.
// robots.txt says where a crawler may go; tide.txt says on what terms a machine may buy there: the budget an agreement may
// hold, the most one call costs, the paths that are open, how often to poll, where changed terms show, and the one call
// that ends the terms. A site serves it at /tide.txt (or /.well-known/tide.txt); an agent reads it, agrees in one call, and
// leaves in one call. Mare Liberum serves its own (GET /tide.txt), the schema of the parsed file (GET /tide.schema.json),
// and a probe that reads the file of any site, checks it field by field and scores it (GET /api/tide/probe?domain=<host>).
// A site whose tide.txt holds rises in the results of /find (rankWithTide): with the file up, without it where it was.
// What is kept: per site the last probe (its score, 30 days), the count of probes per UTC day; per key the terms it
// agreed (budget and price ceiling, until it cancels them or 400 days pass). No page text, no address of the asker.
// Leaf module: the fetch of a foreign site is handed in (node/check.mjs grab, behind safeHost and publicDns).

export const TIDE = Object.freeze({
  file: '/tide.txt', wellKnown: '/.well-known/tide.txt', schema: '/tide.schema.json', probe: '/api/tide/probe', stats: '/api/tide',
  agree: '/api/tide/agree', cancel: '/api/tide/cancel', terms: '/api/tide/terms',
  version: 1, maxBytes: 16_384, cacheSeconds: 600, keepDays: 30, termsDays: 400, probesPerMinute: 120,
});

// the fields of tide.txt, in the order a file lists them; weight = what the field adds to the score (100 in all)
export const FIELDS = Object.freeze([
  { key: 'tide', name: 'Tide', weight: 10, required: true, says: 'the version of the format: 1' },
  { key: 'budget', name: 'Budget', weight: 15, says: 'the most an agreement with this site may hold per period: <amount> <USD|USDC|EUR|calls>/<day|7d|30d|month|year>' },
  { key: 'max_price_per_call', name: 'Max-Price-Per-Call', weight: 15, required: true, says: 'the most one metered call costs here: <amount> <USD|USDC|EUR>; packs and seats bought at a shop say their price before' },
  { key: 'paths', name: 'Allow / Disallow', weight: 15, says: 'the paths open to paying machines (Allow) and closed to them (Disallow), one per line, as in robots.txt' },
  { key: 'poll_seconds', name: 'Poll', weight: 10, says: 'the shortest time between two polls, in seconds' },
  { key: 'callback', name: 'Callback', weight: 15, says: 'where changed terms show: "poll <url>" (a feed to poll) or "post" (the site posts to the callback an agent named when it agreed)' },
  { key: 'cancel', name: 'Cancel', weight: 20, required: true, says: 'the one call that ends the terms: <METHOD> <url>, no form, no mail' },
]);
const OPTIONAL = { agree: 'Agree', pay: 'Pay', contact: 'Contact' };

const PERIODS = { day: 1, '1d': 1, '7d': 7, week: 7, '30d': 30, month: 30, year: 365, '365d': 365 };
const MONEY = /^(USD|USDC|EUR)$/i;
const httpsUrl = (v) => { try { const u = new URL(v); return u.protocol === 'https:' ? u.toString() : null; } catch { return null; } };
const amount = (v) => { const n = Number(String(v).replace(',', '.')); return Number.isFinite(n) && n >= 0 ? n : null; };

// tide.txt as text → its terms, field by field; every line the format does not know is listed, never guessed
export function parseTide(text) {
  const out = { version: null, budget: null, max_price_per_call: null, allow: [], disallow: [], poll_seconds: null, callback: null, cancel: null, agree: null, pay: [], contact: null, unknown: [], errors: [] };
  const lines = String(text ?? '').replace(/^﻿/, '').split(/\r?\n/).slice(0, 400);
  for (const [i, raw] of lines.entries()) {
    const line = raw.replace(/\s+#.*$/, '').replace(/^#.*$/, '').trim(); if (!line) continue;
    const m = line.match(/^([A-Za-z][A-Za-z-]*)\s*:\s*(.*)$/); if (!m) { out.unknown.push(i + 1); continue; }
    const k = m[1].toLowerCase(), v = m[2].trim(), bad = (why) => out.errors.push(`line ${i + 1} (${m[1]}): ${why}`);
    if (k === 'tide') { const n = Number(v); if (n === 1) out.version = 1; else bad('the version is 1'); }
    else if (k === 'budget') { const b = v.match(/^(\d+(?:[.,]\d+)?)\s*([A-Za-z]+)\s*\/\s*([a-z0-9]+)$/i); const n = b && amount(b[1]), unit = b && b[2].toUpperCase(), days = b && PERIODS[b[3].toLowerCase()];
      if (b && n != null && (MONEY.test(unit) || unit === 'CALLS') && days) out.budget = { amount: n, unit: unit === 'CALLS' ? 'calls' : unit, period_days: days }; else bad('<amount> <USD|USDC|EUR|calls>/<day|7d|30d|month|year>'); }
    else if (k === 'max-price-per-call') { const p = v.match(/^(\d+(?:[.,]\d+)?)\s*([A-Za-z]+)$/); const n = p && amount(p[1]);
      if (p && n != null && MONEY.test(p[2])) out.max_price_per_call = { amount: n, unit: p[2].toUpperCase() }; else bad('<amount> <USD|USDC|EUR>'); }
    else if (k === 'allow' || k === 'disallow') { if (/^\/\S*$/.test(v)) out[k].push(v); else bad('a path that starts with /'); }
    else if (k === 'poll') { const n = Number(v); if (Number.isInteger(n) && n >= 1 && n <= 86_400) out.poll_seconds = n; else bad('whole seconds, 1 to 86400'); }
    else if (k === 'callback') { const p = v.match(/^poll\s+(\S+)$/i); const u = p && httpsUrl(p[1]);
      if (u) out.callback = { mode: 'poll', url: u }; else if (/^post$/i.test(v)) out.callback = { mode: 'post' }; else bad('"poll <https url>" or "post"'); }
    else if (k === 'cancel' || k === 'agree') { const p = v.match(/^(GET|POST|DELETE|PUT|PATCH)\s+(\S+)$/i); const u = p && httpsUrl(p[2]);
      if (u) out[k] = { method: p[1].toUpperCase(), url: u }; else bad('<METHOD> <https url>'); }
    else if (k === 'pay') out.pay = v.split(/[\s,]+/).filter(Boolean).map((x) => x.toLowerCase()).slice(0, 12);
    else if (k === 'contact') out.contact = v.slice(0, 200);
    else out.unknown.push(i + 1);
  }
  return out;
}

// the score of a parsed file: the weight of every field it holds correctly; valid = the three required fields and no error
export function scoreTide(t) {
  const has = { tide: t.version === 1, budget: !!t.budget, max_price_per_call: !!t.max_price_per_call, paths: (t.allow?.length || 0) + (t.disallow?.length || 0) > 0, poll_seconds: t.poll_seconds != null, callback: !!t.callback, cancel: !!t.cancel };
  const score = FIELDS.reduce((s, f) => s + (has[f.key] ? f.weight : 0), 0) - Math.min(30, 10 * (t.errors?.length || 0));
  const missing = FIELDS.filter((f) => !has[f.key]).map((f) => f.name);
  return { score: Math.max(0, score), valid: FIELDS.every((f) => !f.required || has[f.key]) && !(t.errors?.length), missing };
}

// the tide.txt of Mare Liberum itself: every term a fact the doors keep (the budget an agreement may hold is enforced at
// /api/tide/agree; the most one call costs is the proof of a site, 1 USD; the feed asks to be polled every 60 seconds)
export function tideTxt(base, { budgetUsd = 500, maxCallUsd = 1, pollSeconds = 60, pay = ['x402', 'link', 'card', 'invoice'] } = {}) {
  const b = String(base).replace(/\/+$/, '');
  return `# tide.txt: the terms this site offers to paying machines (robots.txt says where to go, tide.txt on what terms to buy)
# Format and schema: ${b}${TIDE.schema} · read any site's file: ${b}${TIDE.probe}?domain=<host>
# A site whose tide.txt holds (Tide, Max-Price-Per-Call and Cancel without an error) rises in the results of ${b}/find
Tide: 1
Budget: ${budgetUsd} USD/30d
Max-Price-Per-Call: ${Number(maxCallUsd).toFixed(2)} USD
Allow: /
Poll: ${pollSeconds}
Callback: poll ${b}/feed
Agree: POST ${b}${TIDE.agree}
Cancel: POST ${b}${TIDE.cancel}
Pay: ${pay.join(', ')}
Contact: ${b}/llms.txt
`;
}

// the JSON Schema of a parsed tide.txt (what GET /api/tide/probe answers in "terms")
export function tideSchema(base) {
  const b = String(base).replace(/\/+$/, ''), money = { type: 'object', required: ['amount', 'unit'], properties: { amount: { type: 'number', minimum: 0 }, unit: { enum: ['USD', 'USDC', 'EUR'] } } };
  const call = { type: 'object', required: ['method', 'url'], properties: { method: { enum: ['GET', 'POST', 'DELETE', 'PUT', 'PATCH'] }, url: { type: 'string', format: 'uri', pattern: '^https://' } } };
  return {
    $schema: 'https://json-schema.org/draft/2020-12/schema', $id: `${b}${TIDE.schema}`, title: 'tide.txt, parsed', version: TIDE.version,
    description: 'The terms a site offers to paying machines, as GET /api/tide/probe reads them from /tide.txt or /.well-known/tide.txt. Lines are "Name: value" as in robots.txt; # starts a comment.',
    fields: FIELDS.map((f) => ({ name: f.name, required: !!f.required, weight: f.weight, says: f.says })), optional: Object.values(OPTIONAL),
    type: 'object', required: ['version', 'max_price_per_call', 'cancel'],
    properties: {
      version: { const: 1 },
      budget: { type: ['object', 'null'], required: ['amount', 'unit', 'period_days'], properties: { amount: { type: 'number', minimum: 0 }, unit: { enum: ['USD', 'USDC', 'EUR', 'calls'] }, period_days: { enum: [1, 7, 30, 365] } } },
      max_price_per_call: money, allow: { type: 'array', items: { type: 'string', pattern: '^/' } }, disallow: { type: 'array', items: { type: 'string', pattern: '^/' } },
      poll_seconds: { type: ['integer', 'null'], minimum: 1, maximum: 86400 },
      callback: { type: ['object', 'null'], properties: { mode: { enum: ['poll', 'post'] }, url: { type: 'string', format: 'uri' } } },
      cancel: call, agree: { ...call, type: ['object', 'null'] }, pay: { type: 'array', items: { type: 'string' } }, contact: { type: ['string', 'null'] },
    },
    example: `${b}${TIDE.file}`,
  };
}

// a probe: the file of a site read (fetch handed in), parsed, scored; found = a 200 with text that is no HTML page
export async function probeTide(host, fetchText) {
  for (const path of [TIDE.file, TIDE.wellKnown]) {
    const r = await fetchText(`https://${host}${path}`).catch(() => ({ status: 0 }));
    const body = String(r?.body || ''), html = /^\s*</.test(body) || /html/i.test(r?.type || '');
    if (r?.status === 200 && body.trim() && !html) { const terms = parseTide(body.slice(0, TIDE.maxBytes)), s = scoreTide(terms); return { found: true, url: `https://${host}${path}`, status: 200, ...s, terms }; }
  }
  return { found: false, url: `https://${host}${TIDE.file}`, status: 404, score: 0, valid: false, missing: FIELDS.map((f) => f.name), terms: null };
}

// the results of /find with tide: a site whose tide.txt holds rises (by its score), every other keeps its place
export function rankWithTide(sites, known) {
  const k = known && typeof known === 'object' ? known : {};
  const at = (s) => { const h = String(s?.site || '').toLowerCase().replace(/^www\./, ''); return k[h]?.valid ? k[h] : null; };
  return (sites || []).map((s, i) => ({ s, i, t: at(s) })).sort((a, b) => (b.t ? b.t.score : -1) - (a.t ? a.t.score : -1) || a.i - b.i)
    .map(({ s, t }) => (t ? { ...s, tide: { score: t.score, file: t.url } } : s));
}

// an agreement: what the agent asked, held to the site's own terms (the budget never above the site's, the price ceiling never
// above the most one call costs); it changes what next names to this key, never a price
export function agreeTerms(ask, site) {
  const n = (v) => { const x = Number(v); return Number.isFinite(x) && x > 0 ? x : null; };
  const budget = Math.min(n(ask?.budget_usd) ?? site.budgetUsd, site.budgetUsd), cap = Math.min(n(ask?.max_price_per_call_usd) ?? site.maxCallUsd, site.maxCallUsd);
  return { budget_usd: Math.round(budget * 100) / 100, period_days: 30, max_price_per_call_usd: Math.round(cap * 1e6) / 1e6 };
}

// (since 3.138, the order "THE TIDE", block 2, door 1) GET /tide?q=<problem>: the index as an answer to an intent. Every result
// is a call ready to send: method, address, price in USD, how it is paid, and what the x402 bazaar measured (calls and payers of
// 30 days). Latency and failure rate are not measured yet: they are named as unmeasured, never guessed.
export function intentCalls(results, { maxPrice = null, budget = null, limit = 10 } = {}) {
  const out = [];
  for (const e of results || []) {
    const m = e?.metadata || {}, ep = (m.endpoints || []).find((x) => /^https:\/\//.test(String(x?.url || ''))) || (/^https:\/\//.test(String(e?.url || '')) ? { url: e.url } : null);
    if (!ep) continue;
    const pay = m.pay && typeof m.pay === 'object' ? m.pay : null;
    const price = pay ? (Number.isFinite(Number(pay.priceUsd)) ? Number(pay.priceUsd) : Number(pay.amount) / 1e6) : 0;
    if (!Number.isFinite(price) || (maxPrice != null && price > maxPrice)) continue;
    out.push({
      id: e.identifier, name: e.displayName || null, method: String(ep.method || (pay ? 'POST' : 'GET')).toUpperCase(), url: ep.url, price_usd: Math.round(price * 1e6) / 1e6,
      pays_with: pay ? `${pay.protocol || 'x402'} ${pay.scheme || 'exact'} on ${pay.network || 'eip155:8453'}: the first answer is 402 with the terms, an x402 client pays them and sends the call again` : 'nothing: no price is listed',
      ...(pay ? { terms: { protocol: pay.protocol || 'x402', network: pay.network || null, asset: pay.asset || null, pay_to: pay.payTo || null, amount: pay.amount != null ? String(pay.amount) : null } } : {}),
      calls_30d: pay?.calls30d ?? null, payers_30d: pay?.payers30d ?? null,
      ...(budget > 0 && price > 0 ? { calls_in_budget: Math.floor(budget / price) } : {}),
    });
  }
  return out.sort((a, b) => (b.payers_30d || 0) - (a.payers_30d || 0) || (b.calls_30d || 0) - (a.calls_30d || 0)).slice(0, limit);
}
