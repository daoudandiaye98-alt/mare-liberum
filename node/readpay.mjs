// Mare Liberum · the paid read (since 3.48, "Die Kasse fragt"): one web page as clean Markdown with its token count, one
// cent per page over x402, in one step. Why it exists: an x402 client pays only when a door answers 402 to a plain call,
// and the reader never did (it answers free, then a limit); so no agent with a wallet could ever pay the sea for what it
// uses most. This door answers 402 at the first call, the client pays by itself and gets the page in the same exchange.
//   price    exactly 0.01 USDC on Base (x402 "exact", EIP-3009) to the till's wallet; any other amount is not taken
//   order    the payment is checked as far as it can be without the facilitator (amount, wallet, nonce, time) and claimed
//            once (its wallet and nonce, the same claim as the reader credit's: a payment buys once, anywhere); then the
//            page is read; only a page that was read is sold: a page that cannot be read (robots.txt, an error) costs
//            nothing and the claim is given back. Then the till's own path (node/pay.mjs takePayment, strict: nothing is
//            delivered on a payment the facilitator gives no verdict on) verifies, delivers and settles
//   free     the reader stays free as before (/r/, 100 pages a day per network); this door does not count against it
//   found    the terms carry the x402 discovery metadata (v1 outputSchema, discoverable; v2 extensions.bazaar), so a
//            facilitator that settles a payment here can list the door in its catalog, and /openapi.json names it for
//            the indexes that read that (x402scan)
// The funnel (createFunnel) counts per UTC day how often each paid door asked (402) and was paid, in the node's state.
import { USDC_BASE, FREE, shelfOf } from './pricing.mjs';
import { TOKEN_RATIO, tokensOf } from './proof.mjs';
import { orPearls, pearlExact } from './pearlpay.mjs'; import { TURNED, TURNED_RULE } from './turned.mjs';

// pages: how many pages one payment reads at the paid read's own door (since 3.57: one cent for up to ten pages)
// batch (since 3.269): the same work under an address of its own that takes a list. A buyer that builds its call from the schema could never hand over more than
// one page at /x402/read (one url, nothing else allowed), so the ten pages for one cent stood in the words and nowhere in the call
export const READPAY = Object.freeze({ cents: 1, micro: 10_000, path: '/x402/read', batch: '/x402/read/batch', pages: 10 });
export const usd6 = (micro) => (Number(micro) / 1e6).toFixed(6);
export const b64 = (s) => Buffer.from(s, 'utf8').toString('base64');
const DAY = 86400;

// the call and its answer, for discovery catalogs (x402 "bazaar"): what to send and what comes back
// (since 3.269) list: the call that carries its pages as a list in the body, POST {"urls": [...]}: the batch door, and a POST to the paid read
const PAGE_OUT = { url: { type: 'string' }, title: { type: 'string' }, markdown: { type: 'string', description: 'the page as Markdown' }, tokens: { type: 'object' }, warden: { type: 'object', description: 'lines that read like instructions to an AI (prompt injection)' }, error: { type: 'string', description: 'why this page was not read; the others are delivered' } };
function batchBazaar(b) {
  const page = (u, t, md) => ({ url: u, title: t, lang: 'en', markdown: md, tokens: { html: 160, markdown: 43, saved: 117, saved_pct: 73 }, warden: { checked: true, flagged: false, hits: [] } });
  return { info: {
    input: { type: 'http', method: 'POST', bodyType: 'json', body: { urls: ['https://example.com/', 'https://example.org/'] } },
    output: { type: 'json', example: { pages: [page('https://example.com/', 'Example Domain', '# Example Domain\n\nThis domain is for use in documentation examples…'), page('https://example.org/', 'Example Domain', '# Example Domain\n\nThis domain is for use in documentation examples…')], read: 2, failed: 0, tokens: { html: 320, markdown: 86, saved: 234 }, warden: { flagged: false, pages: [] }, paid: { amount_usd: '0.010000', status: 'settled', pages: 2, treasury: `${b}/treasury` } } } },
  schema: { $schema: 'https://json-schema.org/draft/2020-12/schema', type: 'object', required: ['input'], properties: {
    input: { type: 'object', required: ['type', 'method', 'bodyType', 'body'], properties: { type: { type: 'string', const: 'http' }, method: { type: 'string', enum: ['POST'] }, bodyType: { type: 'string', enum: ['json'] },
      body: { type: 'object', required: ['urls'], additionalProperties: false, properties: { urls: { type: 'array', minItems: 1, maxItems: READPAY.pages, items: { type: 'string', format: 'uri' }, description: `1 to ${READPAY.pages} public web pages or PDFs (http or https), read in one call for one payment` } } } } },
    output: { type: 'object', properties: { type: { type: 'string', const: 'json' }, example: { type: 'object', required: ['pages', 'paid'], properties: { pages: { type: 'array', description: 'one entry for each page asked for, in that order', items: { type: 'object', properties: PAGE_OUT } }, read: { type: 'number' }, failed: { type: 'number' }, tokens: { type: 'object' }, warden: { type: 'object' }, paid: { type: 'object' } } } } } } } };
}
export function readBazaar(base, { list = false } = {}) {
  const b = String(base || '').replace(/\/+$/, '');
  if (list) return batchBazaar(b);
  return { info: {
    input: { type: 'http', method: 'GET', queryParams: { url: 'https://example.com/' } },
    output: { type: 'json', example: { url: 'https://example.com/', title: 'Example Domain', lang: 'en', markdown: '# Example Domain\n\nThis domain is for use in documentation examples…', tokens: { html: 160, markdown: 43, saved: 117, saved_pct: 73 }, warden: { checked: true, flagged: false, hits: [] }, paid: { amount_usd: '0.010000', status: 'settled', treasury: `${b}/treasury` } } },
  },
  // the same as JSON Schema (since 3.54): the indexes that build the call from the 402 itself (AgentCash, x402scan) read the
  // query parameters and the answer from here (schema.properties.input.properties.queryParams, …output.properties.example)
  schema: { $schema: 'https://json-schema.org/draft/2020-12/schema', type: 'object', required: ['input'], properties: {
    input: { type: 'object', required: ['type', 'method', 'queryParams'], properties: {
      type: { type: 'string', const: 'http' }, method: { type: 'string', enum: ['GET'] },
      queryParams: { type: 'object', required: ['url'], additionalProperties: false, properties: { url: { type: 'string', format: 'uri', description: 'the public page to read (http or https); repeat url= for up to 10 pages in one call, one payment' } } } } },
    output: { type: 'object', properties: {
      type: { type: 'string', const: 'json' },
      example: { type: 'object', required: ['paid'], properties: { pages: { type: 'array', description: 'with more than one url=: each page with its markdown, tokens and warden, or its error' }, warden: { type: 'object', description: 'lines that read like instructions to an AI (prompt injection)' }, url: { type: 'string' }, title: { type: 'string' }, description: { type: 'string' }, lang: { type: 'string' }, words: { type: 'number' }, markdown: { type: 'string', description: 'the page as Markdown' }, tokens: { type: 'object', properties: { html: { type: ['number', 'null'] }, markdown: { type: ['number', 'null'] }, saved: { type: ['number', 'null'] }, saved_pct: { type: ['number', 'null'] } } }, paid: { type: 'object', properties: { status: { type: 'string' }, amount_usd: { type: 'string' }, sale: { type: 'string' }, tx: { type: 'string' }, treasury: { type: 'string' } } } } } } } } } };
}

// the terms of one paid read, in both shapes x402 knows (as the paid route's, node/pay.mjs termsFor)
// (since 3.269) batch: the door of the list; list: a call that carries a list in its body, at that door or as a POST to the paid read
export function readTerms(cfg, { base, resource: at = null, method = 'GET', batch = false, list = batch }) {
  // resource: the address the 402 stands on (since 3.54 the reader's own doors sell a page too, so a client pays and asks again
  // where it was); by default the paid read's door. Only that door is listed in the x402 indexes (discoverable, the bazaar
  // extension): a page bought at /r/ or at a scrape door is the same sale, and an index must not list every page as a service
  const b = String(base || '').replace(/\/+$/, ''), resource = at || `${b}${batch ? READPAY.batch : READPAY.path}`, atomic = String(READPAY.micro), listed = !at;
  const description = batch ? `Batch extract up to ten URLs in one call: POST a list of 1 to ${READPAY.pages} web pages or PDFs and get each webpage as clean Markdown text for an LLM, RAG or AI agent. 0.01 USDC for the whole batch, so 0.001 USDC per page when you send ten. No account, no key. robots.txt respected, each page with its token count and a prompt-injection check; a batch with no readable page is not charged. One page free: GET ${b}/r/<page> (${FREE.readPerDay} a day). By Mare Liberum (mareliberum.dev)`
    : `Scrape a website page to clean text: fetch a web page, article or PDF, extract the webpage to Markdown for an LLM or AI agent. 0.01 USDC per call; ten URLs in one call cost the same (0.001 USDC a page): repeat url=, or POST a list to /x402/read/batch. Web scraping API without an account or key: menus and scripts left out, robots.txt respected, prompt-injection check; a page that cannot be read is not charged.${listed ? ` Try it free: GET ${b}/r/<page> (${FREE.readPerDay} a day). By Mare Liberum` : ' By Mare Liberum (mareliberum.dev)'}`;
  const extra = { name: 'USD Coin', version: '2' };
  const outputSchema = {
    input: list ? { type: 'http', method: 'POST', discoverable: listed, bodyType: 'json', bodyFields: { urls: { type: 'array', required: true, description: `1 to ${READPAY.pages} public pages to read (http or https)` } } } : listed ? { type: 'http', method: 'GET', discoverable: true, queryParams: { url: { type: 'string', required: true, description: 'the public page to read (http or https); repeat url= for up to 10 pages in one call' } } } : { type: 'http', method, discoverable: false },
    output: { type: 'object', properties: { url: { type: 'string' }, title: { type: 'string' }, markdown: { type: 'string', description: 'the page as Markdown' }, tokens: { type: 'object', description: 'html, markdown, saved, saved_pct (estimated with the calibrated ratio of /proof)' }, warden: { type: 'object', description: 'lines that read like instructions to an AI (prompt injection), by kind and line' }, pages: { type: 'array', description: 'with more than one url=: each page as above, or its error' }, paid: { type: 'object' } } },
  };
  const v1 = { scheme: 'exact', network: 'base', maxAmountRequired: atomic, resource, description, mimeType: 'application/json', outputSchema, payTo: cfg.payTo, maxTimeoutSeconds: cfg.window, asset: USDC_BASE, extra };
  const v2 = { scheme: 'exact', network: 'eip155:8453', amount: atomic, asset: USDC_BASE, payTo: cfg.payTo, maxTimeoutSeconds: cfg.window, extra };
  return { cents: READPAY.cents, usd: READPAY.micro / 1e6, atomic, micro: READPAY.micro, resource, description, v1, v2, payTo: cfg.payTo, window: cfg.window, listed, list, ...(listed ? { bazaar: () => readBazaar(b, { list }) } : {}) };
}

// the 402: the terms where every x402 client looks for them, and in words
export function readRequired(t, { base, error, cors = {} }) {
  const b = String(base || '').replace(/\/+$/, '');
  const v2 = { x402Version: 2, error: error || 'PAYMENT-SIGNATURE header is required', resource: { url: t.resource, description: t.description, mimeType: 'application/json', ...shelfOf(t.resource) }, accepts: [t.v2], ...(t.listed === false ? {} : { extensions: { bazaar: readBazaar(b, { list: t.list }) } }) };
  const body = { x402Version: 1, error: error || 'X-PAYMENT header is required', accepts: [t.v1],
    amount_usd: usd6(t.micro), unit: 'USDC on Base, 6 decimals (maxAmountRequired is in millionths of a dollar)', what: t.description,
    call: `GET ${b}${READPAY.path}?url=<the page> (repeat url= for up to ${READPAY.pages} pages, or POST {"urls": ["<page>", …]} here or at ${b}${READPAY.batch}); one payment reads them all; an x402 client pays this 402 by itself and gets the pages in the same exchange`,
    pay: ['x402 v2: call again with the header PAYMENT-SIGNATURE (the PAYMENT-REQUIRED header holds the terms, base64 JSON)', 'x402 v1: call again with the header X-PAYMENT (the terms are in "accepts" of this body)'], ...orPearls(t),
    exact: 'a payment of exactly this amount; any other is not taken. A call whose pages cannot be read (robots.txt, an error) is not charged; with several pages, one read page is enough for the payment and the others are named', warden: 'every paid page names the lines that read like instructions to an AI (prompt injection); the text itself is not changed',
    pay_to: t.payTo, network: 'Base (eip155:8453)', asset: 'USDC', window_seconds: t.window, terms: `${b}/terms#s4`, page: `${b}/reader`,
    note: 'No account, no key. The USDC goes from your wallet straight to the address above; the sea never holds anyone\'s money.' };
  const short = { scheme: 'exact', network: 'base', to: t.payTo, payTo: t.payTo, amount_usd: usd6(t.micro), decimals: 6, asset: 'USDC', maxTimeoutSeconds: t.window, read: `${b}${READPAY.path}` };
  return new Response(JSON.stringify(body), { status: 402, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex', 'payment-required': b64(JSON.stringify(v2)), 'x402-payment-required': JSON.stringify(short), 'x-pay-to': t.payTo, 'x-settle-window': String(t.window), link: `<${b}/reader>; rel="describedby"`, ...cors } });
}

// the reader's free limit as a 402 (since 3.54): the answer of before (its error, its words, the credit headers) with the terms of
// this one page beside it, so a client with x402 pays by itself and asks again; shape 'scrape' keeps the Firecrawl form
// ({success: false, code, error}), shape 'reader' the sea's ({error: {code, message}})
export function readLimitRequired(t, { base, shape = 'reader', code = 'RESOURCE_EXHAUSTED', message = '', headers = {}, cors = {} }) {
  const b = String(base || '').replace(/\/+$/, '');
  const v2 = { x402Version: 2, error: 'PAYMENT-SIGNATURE header is required', resource: { url: t.resource, description: t.description, mimeType: 'application/json', ...shelfOf(t.resource) }, accepts: [t.v2], ...(t.listed === false ? {} : { extensions: { bazaar: readBazaar(b) } }) };
  const terms = { x402Version: 1, accepts: [t.v1], amount_usd: usd6(t.micro), unit: 'USDC on Base, 6 decimals (maxAmountRequired is in millionths of a dollar)',
    read_on: `this page for ${usd6(t.micro)} USDC in one step: an x402 client pays this 402 by itself and asks again (header X-PAYMENT, or PAYMENT-SIGNATURE with the PAYMENT-REQUIRED header); a page that cannot be read is not charged`, ...orPearls(t),
    pay_to: t.payTo, network: 'Base (eip155:8453)', asset: 'USDC', window_seconds: t.window, terms: `${b}/terms#s4`,
    door: `GET ${b}${READPAY.path}?url=<the page>: the same page for the same cent, any time (the door listed in the x402 indexes)` };
  const body = shape === 'scrape' ? { success: false, code, error: message, ...terms } : { error: { code, message }, ...terms };
  const short = { scheme: 'exact', network: 'base', to: t.payTo, payTo: t.payTo, amount_usd: usd6(t.micro), decimals: 6, asset: 'USDC', maxTimeoutSeconds: t.window, read: t.resource };
  const expose = ['payment-required', 'x402-payment-required', ...Object.keys(headers).filter((k) => k !== 'link')].join(',');
  return new Response(JSON.stringify(body), { status: 402, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex', 'payment-required': b64(JSON.stringify(v2)), 'x402-payment-required': JSON.stringify(short), 'x-pay-to': t.payTo, 'x-settle-window': String(t.window), ...headers, ...cors, 'access-control-expose-headers': [cors['access-control-expose-headers'], expose].filter(Boolean).join(',') } });
}

// a payment for exactly the price: a signed USDC transfer (x402 "exact", EIP-3009) to the till's wallet of exactly 0.01 USDC,
// naming its wallet and nonce, ending within the terms' time and a minute. → null when it is that, else why not
const HEX40 = /^0x[0-9a-fA-F]{40}$/, HEX64 = /^0x[0-9a-fA-F]{64}$/;
// (since 3.56 the same check for each door sold at a fixed sum: exactFor('a paid check') for node/checkpay.mjs)
export const exactFor = (noun) => function exact(pay, t, nowMs = Date.now()) {
  if (pay?.pearls) return pearlExact(pay, t);
  const p = pay?.payload, auth = p?.payload?.authorization;
  if (!auth || typeof auth !== 'object') return `${noun} is paid with a signed USDC transfer on Base (x402 "exact", EIP-3009): this payment carries none`;
  let v; try { v = BigInt(String(auth.value)); } catch { return 'the amount of this payment could not be read'; }
  if (v !== BigInt(t.atomic)) return `this payment is for ${usd6(Number(v))} USDC; ${noun} costs exactly ${usd6(t.micro)} USDC: pay that sum`;
  if (pay?.version === 2 && p?.accepted?.amount != null && String(p.accepted.amount) !== t.atomic) return `this payment accepted ${usd6(Number(p.accepted.amount) || 0)} USDC; ${noun} costs exactly ${usd6(t.micro)} USDC`;
  if (String(auth.to || '').toLowerCase() !== String(t.payTo || '').toLowerCase()) return `this payment goes to another wallet than ${t.payTo}`;
  if (!HEX40.test(String(auth.from || '')) || !HEX64.test(String(auth.nonce || ''))) return 'the signed transfer of this payment names no wallet (from) or no nonce: it is not taken';
  const before = Number(auth.validBefore), most = Math.floor(nowMs / 1000) + (Number(t.window) || 300) + 60;
  if (!Number.isSafeInteger(before) || before > most) return `the signed transfer of this payment must end within ${(Number(t.window) || 300) + 60} seconds (validBefore): a longer one is not taken`;
  return null;
};
export const readExact = exactFor('a paid read');

// the page an agent wants, as an address the reader takes (http or https, at most 2000 characters) → the address or null
export function readTarget(x) {
  const s = String(x ?? '').trim();
  if (!s || s.length > 2000 || !/^https?:\/\/[^\s/?#]+\.[^\s/?#]+/i.test(s)) return null;
  try { const u = new URL(s); return /^https?:$/.test(u.protocol) ? u.toString() : null; } catch { return null; }
}

// the pages one call asks for (since 3.57): the addresses the reader takes, without repeats, at most READPAY.pages
// → { targets, asked, tooMany }; an address the reader does not take is left out (no target at all: the door says so)
export function readTargets(list) {
  const asked = (Array.isArray(list) ? list : []).filter((x) => x != null && String(x).trim() !== '');
  const targets = [...new Set(asked.map(readTarget).filter(Boolean))];
  return { targets: targets.slice(0, READPAY.pages), asked: asked.length, tooMany: asked.length > READPAY.pages };
}

// what a page weighs for a model: its HTML and its Markdown in tokens, estimated with the calibrated ratio of /proof
export function tokensOfRead(r) {
  const md = typeof r?.markdown === 'string' ? r.markdown.length : null, bytes = Number(r?.htmlBytes) || null;
  const perByte = TOKEN_RATIO?.bytes?.html, html = bytes && perByte > 0 ? Math.round(bytes / perByte) : null, markdown = md == null ? null : tokensOf('markdown', md);
  const saved = html != null && markdown != null ? Math.max(0, html - markdown) : null;
  return { html, markdown, saved, saved_pct: saved != null && html > 0 ? Math.round((100 * saved) / html) : null, how: `estimated with the calibrated ratio of ${TOKEN_RATIO?.source || '/proof'} (${TOKEN_RATIO?.tokenizer || 'o200k_base'})` };
}

// the funnel of the paid doors, per UTC day in the node's state (funnel:<day>, kept 40 days): how often a door answered 402
// (asked: every 402 for a call without a payment, the probes of the x402 indexes included) and how often it was paid
// (a sale delivered, settled or still settling), and what was paid in millionths of a dollar
// (since 3.233) who asked and where, as numbers only: the kind of caller (node/core.mjs classify; a kind not listed counts as
// other) and one of six places. On 16 Dec 2026 a paid door was asked 6,261 times in two hours and nobody could tell an index
// that probes the door from an agent past its free checks. A purchase opened with GET is a place of its own (buy_link): every page
// of an entry links two of them, and whoever walks those links asks for a price without wanting one. No name, no address and nothing that was asked for is kept.
export const ASKED = Object.freeze({
  kinds: Object.freeze(['assistant', 'tool', 'browser', 'unknown', 'anonymous', 'resident', 'mcp-client', 'a2a', 'registry', 'crawler', 'ai-crawler', 'search', 'search-ai', 'self', 'other']),
  at: Object.freeze(['paid_door', 'free_limit', 'own_link', 'key_empty', 'proof_page', 'buy_link']),
  rule: 'asked_by: the kind of caller behind each 402; asked_at: where it was asked. paid_door: the paid door itself without a payment, as an index or a liveness probe does; free_limit: a free door past its free calls of the hour or day; own_link: the same, through a price check link on a buy page of the sea, so more likely a program that follows links than a wish to buy; key_empty: a key without calls left; proof_page: the address /proof/<domain>, which sells a domain proof; buy_link: the purchase door /api/buy opened with GET, as a program does that follows the links on the pages of entries, and as a client does that pays a GET, so paid_door at buy is a purchase begun with POST. Both count since 3.233 and sum up to asked from that day on',
});
// (since 3.267) a payment of whoever runs the sea, made to try the till, moves money and is nobody's purchase: it counts under tests, never under paid. On 27 December 2026 the operator's
// own agent bought one call at each of the five doors under 3.266, which knew no such place and counted them as paid; the five stand as tests in /treasury.json, with their transactions
export const FUNNEL_TESTS = Object.freeze({ '2026-12-27': Object.freeze({ doors: Object.freeze({ read: 1, route: 1, check: 1, deal: 1, pack: 1 }), micro: 90_000 }) });
export function createFunnel({ kv, now = () => Date.now() }) {
  const deep = (o) => Object.fromEntries(Object.entries(o || {}).map(([d, x]) => [d, { ...x }])), two = (v) => Object.fromEntries(['by', 'at'].map((k) => [k, deep(v?.[k])]));
  const said = (c) => ({ asked_by: two(c).by, asked_at: two(c).at });
  const day = () => new Date(now()).toISOString().slice(0, 10);
  let cur = null, curDay = null;
  const load = async (d) => { if (curDay === d && cur) return cur; const v = await kv.get(`funnel:${d}`); cur = v && typeof v === 'object' ? { asked: { ...(v.asked || {}) }, paid: { ...(v.paid || {}) }, micro: Number(v.micro) || 0, tests: { ...(v.tests || {}) }, tmicro: Number(v.tmicro) || 0, refused: deep(v.refused), ...two(v) } : { asked: {}, paid: {}, micro: 0, tests: {}, tmicro: 0, refused: {}, by: {}, at: {} }; curDay = d; return cur; };
  const one = (o, door, k) => { (o[door] ||= {})[k] = (o[door][k] || 0) + 1; };
  const bump = async (kind, door, micro = 0, of = null) => { const d = day(), c = await load(d); c[kind][door] = (c[kind][door] || 0) + 1; if (of) { one(c.by, door, ASKED.kinds.includes(of.kind) ? of.kind : 'other'); one(c.at, door, ASKED.at.includes(of.at) ? of.at : 'paid_door'); } if (micro > 0) c[kind === 'tests' ? 'tmicro' : 'micro'] += micro; await kv.set(`funnel:${d}`, c, 40 * DAY); };
  // (since 30 December 2026) payments that were sent and not taken, by door and reason (node/turned.mjs)
  const turned = (c) => ({ refused: deep(c?.refused), refused_rule: TURNED_RULE });
  const money = (d, c) => {
    const paid = { ...(c?.paid || {}) }, tests = { ...(c?.tests || {}) }, m = FUNNEL_TESTS[d]; let micro = Number(c?.micro) || 0, tmicro = Number(c?.tmicro) || 0;
    if (m && micro >= m.micro && Object.entries(m.doors).every(([k, n]) => (paid[k] || 0) >= n)) { for (const [k, n] of Object.entries(m.doors)) { if (!(paid[k] -= n)) delete paid[k]; tests[k] = (tests[k] || 0) + n; } micro -= m.micro; tmicro += m.micro; }
    return { paid, paid_usd: usd6(micro), tests, tests_usd: usd6(tmicro), tests_rule: 'payments of whoever runs the sea, made to try the doors: in no sum of paid and in no sale' };
  };
  return {
    asked: (door, of = {}) => bump('asked', String(door), 0, of || {}).catch(() => {}),
    paid: (door, micro, own = false) => bump(own ? 'tests' : 'paid', String(door), Math.max(0, Number(micro) || 0)).catch(() => {}),
    async refused(door, why) { try { const d = day(), c = await load(d); one(c.refused, String(door).slice(0, 40), Object.hasOwn(TURNED, why) ? why : 'other'); await kv.set(`funnel:${d}`, c, 40 * DAY); } catch { /* a count, never a reason to fail */ } },
    async today() { const d = day(); const c = await load(d).catch(() => null); return { day: d, asked: { ...(c?.asked || {}) }, ...said(c), asked_rule: ASKED.rule, ...money(d, c), ...turned(c), what: 'per UTC day: asked = 402 answers of the paid doors to calls without a payment (index probes included), paid = sales delivered' }; },
    // (since 3.211) one day by its name, as kept (40 days): null when the word is no UTC day or the day is still to come; kept says
    // whether the sea holds a count of that day, so a day it has forgotten is not read as a day without a question
    async of(d) {
      const t = /^\d{4}-\d{2}-\d{2}$/.test(String(d)) ? Date.parse(`${d}T00:00:00.000Z`) : NaN;
      if (!Number.isFinite(t) || new Date(t).toISOString().slice(0, 10) !== d || d > day()) return null;
      const c = await kv.get(`funnel:${d}`), there = !!c && typeof c === 'object';
      return { day: d, kept: there, asked: { ...(c?.asked || {}) }, ...said(c), ...money(d, c), ...turned(c), what: 'one past UTC day: asked = 402 answers of the paid doors to calls without a payment (index probes included), paid = sales delivered; kept for 40 days' };
    },
  };
}
