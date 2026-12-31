// Mare Liberum · the shop (since 3.103): every price as data and one door that sells all of it without a browser
// An agent goes from "curious" to "paid and holding the goods" in one HTTP request, no form, no e-mail:
//   prices   GET /prices.json: every SKU of the house in one list (the euro offers of /pricing, their USDC price, the seat and
//            the path bundles, and every door that is paid per call with its own USDC amount), each with its methods, the
//            door that sells it (buy_post), a request to copy, what is delivered and where it is explained. One source: the
//            constants the till already sells with (node/checkout.mjs, node/pricing.mjs, node/credit.mjs, node/mpp.mjs …);
//            nothing here invents a price.
//   buy      POST /api/buy {"sku","method"} with the key (Authorization: Bearer mls_…, x-sea-session, or "key" in the body):
//            x402    402 with the terms of exactly this SKU (USDC on Base, the till's x402 shapes), then the same call with
//                    the payment: 201 and the goods (reader pages credited on the same key and as a token, a seat, an order)
//            invoice 201 at once, the goods delivered, 7 days to pay; unpaid, the pages pause from the 8th day (a business
//                    buys on invoice: "business": true; at most 5 open invoices per key, since 3.123)
//            card    202: the checkout link for a person (Stripe) and, where one exists, the door an agent wallet pays (MPP)
//            400     the first line says what is wrong in plain words, "see" the anchor of /api/buy/help that explains it
//   receipt  every order has a receipt_url (an HMAC-signed address, no key in it): seller, item, amount, § 19 UStG, status
// The USDC price of an offer in euro is the same number (as the till's USD packs already are: 10 $ and 49 $ for the pages of
// 10 € and 49 €); a payment in USDC is a purchase in USD and open to everyone for the reader's pages, while the services of
// a person stay with businesses (§ 14 BGB) as every offer in euro does.
import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { Buffer } from 'node:buffer';
import { TILL, NODE } from './checkout.mjs';
import { SEAT, FLEET, DEFAULT_CENTS, CREDIT as ON_CREDIT, USDC_BASE } from './pricing.mjs';
import { KASSE_LINKS } from './kasselinks.mjs';
import { PUB, PROOF_IS } from './publishers.mjs';
import { CREDIT as READ_CREDIT } from './credit.mjs';
import { MPP_DOOR } from './mpp.mjs';
import { READPAY } from './readpay.mjs';
import { CHECKPAY } from './checkpay.mjs';
import { PACKPAY } from './packpay.mjs';
import { DEAL } from './deal.mjs';
import { MICRO, CREDITS, FIRST } from './nextcall.mjs';
import { PLAN, PULL_ID } from './pullplan.mjs';
import { orPearls } from './pearlpay.mjs';
import { LINE, CERT } from './provider.mjs';

export const SHOP = Object.freeze({ door: '/api/buy', help: '/api/buy/help', prices: '/prices.json', dueDays: ON_CREDIT.dueDays, perKeyOpen: ON_CREDIT.perKey, window: 300, smallInvoiceEur: 250 });
// when the list of prices last changed (a release that changes a price changes this line)
export const PRICES_UPDATED = '2026-12-19T20:00:00+01:00';
export const METHODS = Object.freeze(['card_browser', 'x402_usdc_base', 'invoice_seven_days']);
const ASKED = Object.freeze({ x402: 'x402_usdc_base', card: 'card_browser', invoice: 'invoice_seven_days' });
const DAY = 86_400_000;
const eur = (cents) => Math.round(cents) / 100;
const fix = (n, d = 2) => Number(Number(n).toFixed(d));

// ------------------------------------------------------------------ the catalog
const sku = (o) => Object.freeze({ price_eur: null, validity_days: null, quota_pages: null, quota_paths: null, needs: null, combo_of: [], ...o });
const num = (n) => n.toLocaleString('en-US');
// ---- the tariff (since 3.248, the order of 19 Dec 2026). Until 3.247 the list held 46 offers at 32 prices, and the ladder jumped:
// 1,000 calls cost 0.99 USD, 500 cost 3, 50,000 cost 199 while the rescue pack gave up to a million for 49. In six days the doors
// named a price 104,659 times and nobody but the operator bought. Now the list holds at most twelve offers (tools/tarif-proof.mjs),
// each with one sentence of use (benefit), and the price of a thousand units falls on every rung (ladderTable).
// One unit outside: the Takt, 0.001 USD (takte on every offer that carries any); node/takt.mjs says the whole tariff.
export const LISTED_MAX = 12;
// the fleet: one key for a business's agents. month: 100,000 pages and 10,000 calls at the paid doors; the year holds twelve months;
// large: 1,000,000 pages and 50,000 calls. The brain, the sonar and the search take nothing from it
const FLEET_KEY = 'the brain, the sonar and the search take nothing from it (fair use)';
const fleet = ({ id, name, eur: price, days, pages, calls, agents, cta, takte, benefit }) => sku({ id, name, kind: 'fleet', price_eur: price, price_usdc: price, billing: 'once', validity_days: days, quota_pages: pages, quota_paths: calls, takte, benefit,
  audience: { eur: 'business', usdc: 'everyone' }, methods: METHODS, card: `/c/${cta}`, grant: `${num(pages)} pages of the reader and ${num(calls)} calls at the paid doors (route, read, check, deal, pack) on one key, for up to ${num(agents)} agents that send it, ${days} days; ${FLEET_KEY}`,
  delivery: `on the key at once: ${num(pages)} pages of the reader (and a token, mlc_) and ${num(calls)} calls at the paid doors, ${days} days. Paid once; nothing renews by itself`, docs: '/pricing#fleet' });
const FLEETS = [
  fleet({ id: 'meer_fleet_30', name: 'Flotte (fleet), 30 days', eur: FLEET.eur, days: 30, pages: FLEET.pages, calls: FLEET.calls, agents: FLEET.agents, cta: 'fleet', takte: 200_000, benefit: 'Up to 100 agents read and route for a month on one key and one bill.' }),
  fleet({ id: 'meer_fleet_365', name: 'Flotte (fleet), one year', eur: FLEET.yearEur, days: 365, pages: FLEET.pages * 12, calls: FLEET.calls * 12, agents: FLEET.agents, cta: 'fleetyear', takte: 2_400_000, benefit: 'The fleet for twelve months at the price of ten, bought once.' }),
  fleet({ id: 'meer_fleet_large_30', name: 'Flotte Groß (large fleet), 30 days', eur: FLEET.largeEur, days: 30, pages: FLEET.largePages, calls: FLEET.largeCalls, agents: FLEET.largeAgents, cta: 'fleetlarge', takte: 1_500_000, benefit: 'A million pages for up to 1,000 agents, at three hundredths of a cent a page.' }),
];
export const RETURN_DAYS = 30;
export const PROOF = Object.freeze({ first: 50_000, price: 1, then: 3, keepDays: 400 });
// the small credit. Its thousand units are Takte from now on. Until the tariff is switched on one unit is one page or one call at a
// paid door; with the tariff a page stays one and a call takes ten. What was bought before that day keeps one unit a call
const TAKT_RULE = 'one unit is one page of the reader past the free 100 a day, or one call at a paid door; when the tariff (GET /takt) starts to charge, a call takes ten, and credit bought before that day keeps one unit a call';
const SMALL = [
  sku({ id: FIRST.sku, name: `First calls: ${FIRST.calls} calls for a key`, kind: 'paths', price_usdc: FIRST.usd, billing: 'once', validity_days: FIRST.days, quota_paths: FIRST.calls, takte: FIRST.calls, benefit: 'The smallest purchase there is: one request, and the answer holds the key.', audience: { usdc: 'everyone' }, methods: ['x402_usdc_base'],
    requires: 'nothing: bought without a key, the paid request opens one and the answer names it once', price_rule: `${TAKT_RULE}; {"q":"<task>"} in the same request answers the task at once`,
    delivery: `${FIRST.calls} calls at the paid doors of the sea on the key's seat at once (a seat is opened for them when there is none), ${FIRST.days} days`, docs: '/pricing#small' }),
  sku({ id: MICRO.sku, name: `Small credit: ${num(MICRO.calls)} Takte for a key`, kind: 'paths', price_usdc: MICRO.usd, billing: 'once', validity_days: MICRO.days, quota_paths: MICRO.calls, takte: MICRO.calls, benefit: 'A thousand more pages or calls for less than a dollar; your human may pay by card.', audience: { usdc: 'everyone' }, methods: ['x402_usdc_base', 'card_browser'], card: '/c/micro',
    requires: 'nothing: bought without a key, the paid request opens one and the answer names it once', price_rule: `${TAKT_RULE}; {"q":"<task>"} in the same request answers the task at once`,
    delivery: `${num(MICRO.calls)} calls at the paid doors of the sea on the key's seat at once (a seat is opened for them when there is none), ${MICRO.days} days`, docs: '/pricing#small' }),
];
// one call, paid at the door it stands at (x402 at that address; an x402 client pays the 402 by itself)
const DOORS = [
  sku({ id: 'route_call', name: 'One call at a paid door', kind: 'door', price_usdc: null, billing: 'per_call', takte: 10, benefit: 'Pay for exactly this answer and nothing else: no key, no account.', audience: { usdc: 'everyone' }, methods: ['x402_usdc_base'], door: 'POST /route?q=<task>', example: "POST /route?q=find+a+usdc+price+api (then the same call with PAYMENT-SIGNATURE)", delivery: 'the 10 best agent paths for exactly the task, ranked with reasons; the first 3 free with &free=true. The other doors stand in "doors"', docs: '/pay/howto' }),
];
const WORK = [
  sku({ id: 'meer_website', name: 'Website-Paket (agent-readiness kit)', kind: 'service', price_eur: 149, price_usdc: null, billing: 'once', benefit: 'AI assistants can read your website: the finished files, made from your own pages, right after paying.', audience: { eur: 'business', usdc: 'business' }, methods: ['card_browser'], card: '/c/fix',
    delivery: 'robots.txt, llms.txt, structured data and sitemap for one website, with the steps for its platform and the score before and after; shown right after paying, kept 400 days. A free preview first: /fix', docs: '/fix' }),
  sku({ id: 'meer_kanzlei_365', name: 'Kanzlei-Hafen: one office, twelve months, setup included', kind: 'service', price_eur: 990, price_usdc: 990, billing: 'once', validity_days: 365, returns_days: RETURN_DAYS, benefit: 'A tax or law firm asks AI about its own approved knowledge, and no client file leaves the house.', audience: { eur: 'business', usdc: 'business' }, methods: METHODS, card: '/c/law',
    delivery: `the knowledge store on the firm's own machine: the guided setup, empty and without access to client data, or at once with the self-install kit (the node at /download, the harbour lines at /install, what stays in the house at /kanzlei.json); checked updates, help by e-mail within a working day and two dates a year, for one office. Paid once for twelve months; ${RETURN_DAYS} days to return it ({"order_id","return":true})`, docs: '/de/kanzleien' }),
  ...NODE.terms.map((t) => sku({ id: t.id === 'reederei' ? 'meer_node_90' : 'meer_node_365', name: `Eigener Knoten (your own node), ${t.days === 365 ? '12 months' : '90 days'}`, kind: 'service', price_eur: eur(t.cents), price_usdc: eur(t.cents), billing: 'once', validity_days: t.days, benefit: 'Your own reader on your own server in the EU, with no shared daily limit.', audience: { eur: 'business', usdc: 'business' }, methods: METHODS, card: `/c/${t.id}`,
    ...(t.days === 365 ? {} : { also: [{ sku: 'meer_node_365', days: 365, price_eur: eur(NODE.terms[1].cents) }] }),
    delivery: 'the reader on a server of your own in the EU: its own address, no shared daily limit, the warden and PDF reading; set up within 48 hours of payment, its address on the order (receipt_url)', docs: '/reader/node' })),
];
// what the provider of a service pays for, so that an agent pays nothing and notices nothing (since 3.248): the 0800 line for a host
// (node/freeline.mjs) and an address measured every hour (node/zeugnis.mjs). Neither changes an order, an odds or a score
const PROVIDER = [
  sku({ id: LINE.sku, name: `0800 number for a service, ${LINE.days} days`, kind: 'provider', price_eur: LINE.eur, price_usdc: LINE.eur, billing: 'once', validity_days: LINE.days, quota_carried: LINE.calls, benefit: 'Agents reach your service through the sea for free: you pay, they notice nothing.', audience: { eur: 'business', usdc: 'business' }, methods: METHODS, card: '/c/line', slot: LINE.slot,
    needs: { target: 'the host of your service (example.com); everything under it is covered too' }, requires: `nothing: no key and no account over x402; try it first, ${LINE.trialDays} days free: POST ${LINE.path} {"host":"example.com"}`,
    delivery: `at once: for ${LINE.days} days and up to ${num(LINE.calls)} calls, reading, checking and opening pages of the host through the sea costs an agent nothing and takes nothing from its free limit; the answer says who pays. It moves the host in no order. Paid once; nothing renews by itself`, docs: LINE.path }),
  sku({ id: CERT.sku, name: `Zeugnis: one address measured every hour, ${CERT.days} days`, kind: 'provider', price_eur: CERT.eur, price_usdc: CERT.eur, billing: 'once', validity_days: CERT.days, benefit: 'See how often and how fast your service answers, and the one repair that helps most.', audience: { eur: 'business', usdc: 'business' }, methods: METHODS, card: '/c/zeugnis', slot: CERT.slot,
    needs: { target: 'one public https address of your service (https://api.example.com/health)' }, requires: `nothing: no key and no account over x402; what the sea measured by itself is free to read: GET ${CERT.path}/<host>`,
    delivery: `from the next minute on: the address opened once an hour for ${CERT.days} days, with uptime, median and slowest time, the last failures and the one repair that helps most, open at ${CERT.path}/<host>. Bad results are shown too. It changes neither the odds nor any order. Paid once; nothing renews by itself`, docs: CERT.path }),
];
// what the list shows, in the order a buyer reads it
export const CATALOG = Object.freeze([...DOORS, ...SMALL, ...FLEETS, ...WORK.filter((s) => s.id !== 'meer_node_365'), ...PROVIDER]);

// ---- sold at a place of its own and not in the list: each has its page or door that names its price (the other paid doors, the seat a
// chat host hands its human, the rooms for teams, a person's check and report, the proofs, the broker)
const ASIDE = [
  ...WORK.filter((s) => s.id === 'meer_node_365'),
  // (since 29 December 2026) the small credit in two larger sizes (node/nextcall.mjs CREDITS)
  ...CREDITS.map((c) => sku({ id: c.sku, name: `Credit: ${num(c.calls)} Takte for a key`, kind: 'paths', price_usdc: c.usd, billing: 'once', validity_days: c.days, quota_paths: c.calls, takte: c.calls, benefit: `${num(c.calls / 490)} settled questions at a front desk, or ${num(c.calls / 10)} pieces of work of a cent, valid for a year.`, audience: { usdc: 'everyone' }, methods: ['x402_usdc_base', ...(KASSE_LINKS[c.slot] ? ['card_browser'] : [])], ...(KASSE_LINKS[c.slot] ? { card: `/c/${c.cta}` } : {}),
    requires: 'nothing: bought without a key, the paid request opens one and the answer names it once', price_rule: TAKT_RULE, delivery: `${num(c.calls)} calls at the paid doors of the sea on the key's seat at once (a seat is opened for them when there is none), ${c.days} days`, docs: '/frontdesk' })),
  sku({ id: 'read_page', name: 'One page read past the free limit', kind: 'door', price_usdc: READPAY.cents / 100, billing: 'per_call', audience: { usdc: 'everyone' }, methods: ['x402_usdc_base'], door: `GET ${READPAY.path}?url=<page>`, example: `GET ${READPAY.path}?url=https://example.com (then the same call with PAYMENT-SIGNATURE)`, delivery: `the page as Markdown, paid only when it was read; up to ${READPAY.pages} pages in one call`, docs: '/reader' }),
  sku({ id: 'check_site', name: 'How agents see a site, past the free checks', kind: 'door', price_usdc: CHECKPAY.cents / 100, billing: 'per_call', audience: { usdc: 'everyone' }, methods: ['x402_usdc_base'], door: `GET ${CHECKPAY.path}?site=<domain>`, example: `GET ${CHECKPAY.path}?site=example.com`, delivery: 'the check of the site with its score', docs: '/check' }),
  sku({ id: 'deal_check', name: 'Price check of a product page', kind: 'door', price_usdc: DEAL.cents / 100, billing: 'per_call', audience: { usdc: 'everyone' }, methods: ['x402_usdc_base'], door: `GET ${DEAL.path}?url=<product page>`, example: `GET ${DEAL.path}?url=https://shop.example/products/x`, delivery: 'the product, its offers elsewhere and the cheapest', docs: '/deal' }),
  sku({ id: 'pack_site', name: 'A site read for one question (pack)', kind: 'door', price_usdc: PACKPAY.cents / 100, billing: 'per_call', audience: { usdc: 'everyone' }, methods: ['x402_usdc_base'], door: `GET ${PACKPAY.path}?url=<site>&q=<question>`, example: `GET ${PACKPAY.path}?url=example.com&q=pricing`, delivery: 'the pages of the site that answer the question', docs: '/pack' }),
  sku({ id: 'reader_credit_50', name: 'Reader credit 50 pages', kind: 'door', price_usdc: READ_CREDIT.micro / 1e6, billing: 'once', validity_days: READ_CREDIT.days, quota_pages: READ_CREDIT.pages, audience: { usdc: 'everyone' }, methods: ['x402_usdc_base'], door: 'POST /reader/credit', example: 'POST /reader/credit (then the same call with PAYMENT-SIGNATURE)', delivery: 'a token (mlc_) for 50 pages, 30 days', docs: '/reader#credit' }),
  sku({ id: 'reader_card_500', name: 'Reader credit 500 pages by card or Link (MPP)', kind: 'door', price_usdc: null, price_usd: 0.5, billing: 'once', validity_days: 30, quota_pages: 500, audience: { usdc: 'everyone' }, methods: ['card_browser'], door: `POST ${MPP_DOOR}`, example: `mpp pay https://mareliberum.dev${MPP_DOOR}`, delivery: 'a token (mlc_) for 500 pages, 30 days', docs: MPP_DOOR }),
  sku({ id: 'seat_30d', name: `A seat for an agent: ${SEAT.days} days, ${num(SEAT.paths)} paths`, kind: 'seat', price_usdc: SEAT.cents / 100, billing: 'once', validity_days: SEAT.days, quota_paths: SEAT.paths, audience: { usdc: 'everyone' }, methods: METHODS, card: '/c/seat',
    delivery: `the key holds a seat at once: ${num(SEAT.paths)} agent paths at the paid doors for ${SEAT.days} days, beyond them ${(SEAT.overCents / 100).toFixed(2)} USD a path, counted and shown, not collected`, docs: '/pricing.md#seat' }),
  sku({ id: 'team_harbour_dev', name: 'Team harbour for coding agents', kind: 'subscription', price_eur: 49, price_usdc: 49, billing: 'month', validity_days: 30, audience: { eur: 'business', usdc: 'business' }, methods: METHODS, needs: { target: 'the id of your harbour (open one free at /harbour); it may follow later with {"order_id","target"}' }, card: '/c/teams',
    delivery: 'ten times the room of a free harbour (2,000 sources, 10 million characters) and a direct line, set on your harbour by a person, as a rule the same working day; by card the first month is free and it renews monthly; over x402 and on invoice one order is one month', docs: '/teams' }),
  sku({ id: 'team_harbour_agency', name: 'Team harbour for agencies', kind: 'subscription', price_eur: 79, price_usdc: 79, billing: 'month', validity_days: 30, audience: { eur: 'business', usdc: 'business' }, methods: METHODS, needs: { target: 'the id of your harbour (open one free at /harbour); it may follow later with {"order_id","target"}' }, card: '/c/agency',
    delivery: '2,000 sources and 10 million characters instead of 200 and 1 million, the first harbour set up together and a direct line; by card the first month is free and it renews monthly; over x402 and on invoice one order is one month', docs: '/de/agenturen' }),
  sku({ id: 'owner_check', name: 'Owner check', kind: 'service', price_eur: 19, price_usdc: 19, billing: 'once', validity_days: 365, audience: { eur: 'business', usdc: 'business' }, methods: METHODS, needs: { target: 'the domain of the listing in the open index (example.com)' }, card: '/c/owner',
    delivery: 'a person confirms that you control the domain and checks the listing against the live service; when it passes, the line "Owner checked" with the date, held 12 months. The outcome can be negative; it changes no order and adds no level of the verified market. The result stands on the order (receipt_url)', docs: '/claim' }),
  sku({ id: 'ai_visibility_report', name: 'AI-visibility report', kind: 'service', price_eur: 29, price_usdc: 29, billing: 'once', audience: { eur: 'business', usdc: 'business' }, methods: METHODS, needs: { target: 'the address of the website (https://example.com)' }, card: '/c/report',
    delivery: 'how AI agents read the site, checked by a person: up to 10 pages, every AI agent in robots.txt, three competitors, the fixes with ready files, a re-check after 14 days; the report stands on the order (receipt_url)', docs: '/offers' }),
  // (since 3.106) the owner check and the report in one pass over the same domain, instead of the two side by side (Phase 2.2)
  sku({ id: 'owner_plus_report_39', name: 'Owner check and AI-visibility report (the owner pack)', kind: 'service', price_eur: 39, price_usdc: 39, billing: 'once', validity_days: 365, audience: { eur: 'business', usdc: 'business' }, methods: ['x402_usdc_base', 'invoice_seven_days'], needs: { target: 'the domain (example.com)' },
    combo_of: ['owner_check', 'ai_visibility_report'], replaces: ['owner_check', 'ai_visibility_report'],
    delivery: 'one pass over the same domain, both results on the order (receipt_url): the owner check (the line "Owner checked" with the date, 12 months, the outcome can be negative) and the AI-visibility report (up to 10 pages, every AI agent in robots.txt, three competitors, the fixes with ready files, a re-check after 14 days)', docs: '/pricing#more' }),
  sku({ id: 'domain_proof_1', name: 'Domain proof: is this site readable for AI agents', kind: 'proof', price_eur: PROOF.price, price_usdc: PROOF.price, billing: 'once', validity_days: PROOF.keepDays,
    audience: { eur: 'everyone', usdc: 'everyone' }, methods: ['x402_usdc_base'], needs: { target: 'the domain (example.com)' }, price_rule: `${PROOF.price} € for the first ${num(PROOF.first)} proofs, then ${PROOF.then} € by itself`,
    grant: 'one proof of the domain, at its own address, shareable, no login', hook: 'the one-euro proof: LESBAR or not, with the files that fix it',
    delivery: 'at once: the verdict LESBAR or NICHT LESBAR with its reasons, what agents will most likely not find there, ready robots.txt and llms.txt lines (with the Mare Liberum beacon), the Markdown of the home page, and a shareable address /proof/<domain>/<id>; also sold in one request at GET /proof/<domain>', docs: '/pricing#proof' }),
  // (since 3.231) the pull contract: 10,000 pulls in 30 days under one id, paid beforehand; it begins when the money is seen to arrive
  // (node/pullplan.mjs). (since 3.248) not in the list: a fleet key pulls past the free limit too, for half the price; whoever runs a
  // contract goes on with it and may renew it at its own door (the buy door takes the name only with the id it is for)
  sku({ id: PLAN.sku, name: `Pull contract: ${num(PLAN.pulls)} pulls in ${PLAN.days} days`, kind: 'pull', price_usdc: PLAN.cents / 100, billing: 'once', validity_days: PLAN.days, quota_pulls: PLAN.pulls,
    audience: { usdc: 'everyone' }, methods: ['x402_usdc_base', 'card_browser'], card: '/c/pull',
    needs: { target: 'the id you pull with (as=): 16 to 80 letters, digits, - or _', role: 'customer (you pull for your own work) or provider (you deliver to the sea)' },
    requires: `nothing: no key and no account; try it first for ${PLAN.trialDays} days free with GET /pull?feed=versions&q=npm:<package>&as=<id>&plan=trial&role=customer`,
    delivery: `${num(PLAN.pulls)} pulls of GET /pull under your id for ${PLAN.days} days, from the moment the payment arrived; paid once, it does not renew by itself`, docs: '/pull/contract' }),
  // (since 3.149, block 5) the share of a computed saving: 3 % of what a media recommendation saves per accepted asset (node/media.mjs),
  // between 0.01 and 0.50 USD, over x402, for the recommendation it names (target m_<id>); reading the recommendation stays free
  sku({ id: 'media_share', name: 'Share of a computed rendering saving', kind: 'share', price_usdc: 0.01, billing: 'per_recommendation', audience: { usdc: 'everyone' }, methods: ['x402_usdc_base'], needs: { target: 'the recommendation it pays for (m_<id>, from GET /media/recommend)' },
    price_rule: '3 % of the saving per accepted asset that GET /media/recommend computed for the field (at least 0.01, at most 0.50 USD); the price stands in the 402', delivery: 'the recommendation named, marked as paid on its record; nothing else is delivered', docs: '/media' }),
  // (since 3.113) live: the broker (node/orderh.mjs) hands an open need to a key that has quota left; the taker pays one cent
  sku({ id: 'quota_broker_fee', name: 'Broker fee per task handed on', kind: 'fee', price_eur: 0.01, price_usdc: 0.01, billing: 'per_task', audience: { eur: 'everyone', usdc: 'everyone' }, methods: ['x402_usdc_base'],
    needs: { target: 'the id of an open need (n_…) from GET /api/broker/open' },
    price_rule: 'since 3.124: 3 % of the budget the need names (budget_usd), 0.01 USDC at least',
    grant: 'one task from another agent, handed to your key', hook: 'quota you have left does work for an agent that has none',
    delivery: 'at once: the task of the need, handed to your key and taken off the open list (GET /api/broker/open, POST /api/broker/match {"need":"n_…"} with your key)', docs: '/pricing#rescue' }),
  // (since 3.125, the order of 2 Dec, block 3) the proof of a publisher's traffic (node/publishers.mjs): three sizes, to businesses,
  // on invoice or over x402; the target names the domain (the office: up to 25, comma separated)
  ...PUB.tiers.map((t) => sku({ id: t.sku, name: t.name, kind: 'traffic', price_eur: t.eur, price_usdc: t.eur, billing: 'once', validity_days: t.days, quota_domains: t.domains,
    audience: { eur: 'business', usdc: 'business' }, methods: ['x402_usdc_base', 'invoice_seven_days'], needs: { target: t.domains > 1 ? `the domains, comma separated (up to ${t.domains})` : 'the domain (example.com)' },
    delivery: `${PROOF_IS}; for ${t.days} days from the purchase, at a signed address per domain (proof_urls in the answer)`, docs: '/api/publisher/offers' })),
];
export const UNLISTED = Object.freeze(ASIDE);
// the doors a single call is paid at, beside the route: named in the list's row of the one call
const DOOR_PRICES = UNLISTED.filter((s) => s.kind === 'door' && s.billing === 'per_call');

// ---- no longer sold (since 3.248): what each was, for the orders, receipts and payment links that still name it, and the offer its
// name leads to (to). What was bought keeps its pages, calls and days; the old payment links are redeemed as they were
const was = (id, name, to, p, q = {}) => Object.freeze({ ...sku({ id, name, price_eur: p.eur ?? null, price_usdc: p.usdc ?? p.eur, billing: 'once', audience: { ...(p.eur != null ? { eur: 'business' } : {}), usdc: p.eur != null && q.kind !== 'reader' ? 'business' : 'everyone' }, methods: [], docs: '/pricing', status: 'retired', ...q,
  delivery: q.delivery || [q.quota_pages ? `${num(q.quota_pages)} pages of the reader` : '', q.quota_paths ? `${num(q.quota_paths)} calls at the paid doors` : ''].filter(Boolean).join(' and ') + (q.validity_days ? `, ${q.validity_days} days` : '') }), to });
export const RETIRED = Object.freeze([
  ...[['reader_credit_10k', 'reader', 'Reader credit 10,000 pages', MICRO.sku], ['kutter_100k', 'kutter', 'Reader pack Kutter, 100,000 pages', 'meer_fleet_30'], ['kutter_year', 'kutterjahr', 'Reader pack Kutter, one year', 'meer_fleet_365'],
    ['fregatte_500k', 'fregatte', 'Reader pack Fregatte, 500,000 pages', 'meer_fleet_large_30'], ['fregatte_year', 'fregattejahr', 'Reader pack Fregatte, one year', 'meer_fleet_365'], ['flotte_1m', 'flotte', 'Reader pack Flotte, 1,000,000 pages', 'meer_fleet_large_30'], ['flotte_year', 'flottejahr', 'Reader pack Flotte, one year', 'meer_fleet_365'],
  ].map(([id, tillId, name, to]) => { const t = TILL.find((x) => x.id === tillId); return was(id, name, to, { eur: eur(t.cents) }, { kind: 'reader', quota_pages: t.pages, validity_days: t.days }); }),
  was('agent_pack_250k', 'Agent pack 99: 250,000 pages', 'meer_fleet_30', { usdc: 99 }, { kind: 'reader', quota_pages: 250_000, validity_days: 30 }),
  was('paths_500', '500 agent paths for a key', MICRO.sku, { usdc: 3 }, { kind: 'paths', quota_paths: 500, validity_days: 30 }),
  was('paths_2000', '2,000 agent paths for a key', MICRO.sku, { usdc: 9 }, { kind: 'paths', quota_paths: 2_000, validity_days: 30 }),
  was('paths_50000', '50,000 agent paths for a key', 'meer_fleet_30', { usdc: 199 }, { kind: 'paths', quota_paths: 50_000, validity_days: 90 }),
  was('paths_500000', '500,000 agent paths for a key', 'meer_fleet_large_30', { usdc: 1499 }, { kind: 'paths', quota_paths: 500_000, validity_days: 365 }),
  was('rescue_pack_monthly', 'Rescue pack against the empty week', 'meer_fleet_30', { eur: 49 }, { kind: 'rescue', quota_pages: 100_000, quota_paths: 1_000_000, validity_days: 30 }),
  was('year_pack_490', 'Year pack: the rescue pack for twelve months', 'meer_fleet_365', { eur: 490 }, { kind: 'rescue', quota_pages: 1_200_000, quota_paths: 12_000_000, validity_days: 365 }),
  was('agency_pack_monthly', 'Agency pack: five keys with the rescue pack', 'meer_fleet_large_30', { eur: 249 }, { kind: 'agency', quota_pages: 500_000, quota_paths: 5_000_000, validity_days: 30 }),
  was('kanzlei_setup', 'Kanzlei harbour: setup', 'meer_kanzlei_365', { eur: 750 }, { kind: 'service', delivery: 'the knowledge store set up on the firm\'s own machine, empty and without access to client data' }),
  was('kanzlei_year', 'Kanzlei harbour: a year of care per office', 'meer_kanzlei_365', { eur: 990 }, { kind: 'subscription', validity_days: 365, delivery: 'checked updates, help by e-mail within a working day and two dates a year, for one office' }),
  was('kanzlei_harbour', 'Kanzlei harbour: setup and the first year', 'meer_kanzlei_365', { eur: 1740 }, { kind: 'service', validity_days: 365, delivery: 'setup and the first year' }),
  was('kanzlei_instant_990', 'Kanzlei instant start: self-install and a year of care', 'meer_kanzlei_365', { eur: 990 }, { kind: 'service', validity_days: 365, returns_days: RETURN_DAYS, delivery: 'the self-install kit and a year of care for one office' }),
  was('framework_setup', 'Framework agreement: setup of a pilot', 'meer_node_90', { eur: 15000 }, { kind: 'service', delivery: 'a node of your own, the volume, the terms and the support worked out together' }),
  was('framework_month', 'Framework agreement: a month of use', 'meer_node_90', { eur: 1500 }, { kind: 'subscription', validity_days: 30, delivery: 'a month of the framework' }),
  was('framework_pilot', 'Framework agreement: setup and the first month', 'meer_node_90', { eur: 16500 }, { kind: 'service', validity_days: 30, delivery: 'the setup and the first month together' }),
  was('reederei_90d', 'Reederei: your own reader node, 90 days', 'meer_node_90', { eur: 2900 }, { kind: 'service', validity_days: 90, delivery: 'the reader on a server of your own in the EU' }),
  was('reederei_year', 'Reederei: your own reader node, 12 months', 'meer_node_365', { eur: 9900 }, { kind: 'service', validity_days: 365, delivery: 'the reader on a server of your own in the EU' }),
]);

// ---- by card: the payment links that book themselves at /seat/confirm. The small credit, the fleets of config/kasse.json (a slot
// without a link is no row), and the packs and the pull contract of before, redeemed as they were and no longer offered
const FLEET_SLOTS = [['meer_fleet_30', 'fleet', 'flotte_monat'], ['meer_fleet_365', 'fleetyear', 'flotte_jahr'], ['meer_fleet_large_30', 'fleetlarge', 'flotte_gross']];
export const FLEET_PACKS = Object.freeze(FLEET_SLOTS.filter(([, , slot]) => KASSE_LINKS[slot]).map(([sku, cta, slot]) => Object.freeze({ sku, cta, slot, linkId: KASSE_LINKS[slot].linkId })));
export const PROVIDER_PACKS = Object.freeze(PROVIDER.filter((s) => KASSE_LINKS[s.slot]).map((s) => Object.freeze({ sku: s.id, cta: s.card.slice(3), slot: s.slot, linkId: KASSE_LINKS[s.slot].linkId })));
export const CARD_PACKS = Object.freeze([
  ['micro_pack_1000', 'micro', 'plink_1UiWns4IVkazyZLzJwFFkFrS'],
  ...CREDITS.filter((c) => KASSE_LINKS[c.slot]).map((c) => [c.sku, c.cta, KASSE_LINKS[c.slot].linkId, c.slot]),
].map(([sku, cta, linkId, slot]) => Object.freeze({ sku, cta, linkId, ...(slot ? { slot } : {}) })));
// (since 30 December 2026, Daouda Ndiaye) the same credit under the name of what was ordered: who orders 25 agents at /swarm reads that on the page of Stripe and on the invoice, and not "1,000 agent calls". The payment
// books itself like the micro pack, and the order takes 900 of its Takte (node/swarm.mjs)
export const SWARM_PACK = Object.freeze({ sku: 'micro_pack_1000', cta: 'agents', linkId: 'plink_1UsHyj4IVkazyZLzC5KgtNXc' });
export const OLD_PACKS = Object.freeze([
  ['paths_500', 'paths500', 'plink_1UiWoD4IVkazyZLzWWc1XzlH'],
  ['paths_2000', 'paths2000', 'plink_1UiWoE4IVkazyZLzl91czW99'],
  ['paths_50000', 'paths50k', 'plink_1UiWoF4IVkazyZLzjsebQ4sL'],
  ['paths_500000', 'paths500k', 'plink_1UiWoG4IVkazyZLzTOGfBXDr'],
].map(([sku, cta, linkId]) => Object.freeze({ sku, cta, linkId })));
// (since 3.231) the pull contract by card (node/pullplan.mjs): its payment link stands with the others in node/seo.mjs OFFER, behind the
// order door /c/pull; 99 USD once, account Oroboros
export const PULL_PACK = Object.freeze({ sku: PLAN.sku, cta: 'pull', linkId: 'plink_1UnPkw4IVkazyZLzydTVVoIu' });
const ALL_PACKS = [...CARD_PACKS, SWARM_PACK, ...FLEET_PACKS, ...PROVIDER_PACKS, ...OLD_PACKS, PULL_PACK];
// (since 3.135, the order of 3 Dec, 12:16) "method":"link": one call, 201 with the order and the Stripe payment link itself, booked
// by itself once paid (/seat/confirm). Only where the payment books itself and no order page stands before it (an offer in euro is for a
// business and goes through its order page, so a fleet is bought with "method":"card")
export const linkOf = (id) => (id === MICRO.sku ? 'micro' : CREDITS.some((c) => c.sku === id && KASSE_LINKS[c.slot]) ? CREDITS.find((c) => c.sku === id).cta : id === PLAN.sku ? 'pull' : id === 'seat_30d' ? 'seat' : null);
const KNOWN = [...CATALOG, ...UNLISTED];
// a name a SKU had before still finds its offer: the packs of before 3.248 the offer their name leads to (since 3.107:
// owner_plus_report is owner_plus_report_39)
export const ALIAS = Object.freeze({ owner_plus_report: 'owner_plus_report_39', ...Object.fromEntries(RETIRED.map((r) => [r.id, r.to])) });
export const skuOf = (id) => { const k = String(id || '').trim().toLowerCase(); return KNOWN.find((s) => s.id === (Object.hasOwn(ALIAS, k) ? ALIAS[k] : k)) || null; };
// what an order, a receipt or an old payment link names: the offer as it was, then the offer as it is
export const skuThen = (id) => { const k = String(id || '').trim().toLowerCase(); return RETIRED.find((s) => s.id === k) || skuOf(k); };
// (since 3.248) the old name an agent asks with: what it was, what it is now, and whether the new one costs more. An old name never
// leads into a dearer purchase by itself: the buy door answers then with the new offer in words and takes nothing (sku_moved)
export function movedOf(id) {
  const k = String(id || '').trim().toLowerCase(), pull = k === PLAN.sku, o = pull ? skuOf(k) : RETIRED.find((s) => s.id === k); if (!o) return null;
  const n = pull ? skuOf('meer_fleet_30') : skuOf(k), price = (s) => `${s.price_eur != null ? `${num(s.price_eur)} EUR` : `${num(s.price_usdc)} USD`}`, gives = (s) => [s.quota_pulls ? `${num(s.quota_pulls)} pulls` : '', s.quota_pages ? `${num(s.quota_pages)} pages` : '', s.quota_paths ? `${num(s.quota_paths)} calls` : ''].filter(Boolean).join(' and ') + (s.validity_days ? `${s.quota_pages || s.quota_paths ? ', ' : ''}${s.validity_days} days` : '');
  const say = (s) => [price(s), gives(s)].filter(Boolean).join(' for ');
  return { asked: o.id, was: say(o), now: n.id, costs: say(n), dearer: n.price_usdc > o.price_usdc, note: `${o.id} is ${pull ? 'only renewed, with the id it runs on (target)' : 'no longer sold (since 3.248)'}. What was bought under it stays valid. It is now ${n.id}: ${n.name}, ${say(n)}` };
}
// what /api/buy sells itself (the doors sell at their own address)
export const sellsHere = (s) => !!s && s.kind !== 'door' && s.status !== 'retired';
export const SOLD = Object.freeze(KNOWN.filter(sellsHere).map((s) => s.id));
// (since 3.134) the card pack a payment link sells, with its terms read from the SKU (the price stands in one place); null for any
// other link. (since 3.248) a fleet is paid in euro and holds pages beside its calls
export function cardPackOf(linkId) {
  const p = ALL_PACKS.find((x) => x.linkId === linkId), s = p ? skuThen(p.sku) : null; if (!s) return null;
  const inEur = s.kind === 'fleet' || s.kind === 'provider', many = CREDITS.find((c) => c.sku === p.sku)?.many;
  return { ...p, ...(many ? { many } : {}), cents: Math.round((inEur ? s.price_eur : s.price_usdc) * 100), currency: inEur ? 'eur' : 'usd', paths: s.quota_paths, days: s.validity_days, name: s.name, ...(s.quota_pages ? { pages: s.quota_pages } : {}), ...(s.kind === 'pull' ? { pulls: s.quota_pulls } : {}), ...(s.kind === 'provider' ? { provider: true } : {}) };
}
// how many of a pack one payment bought: one, or as many as its link lets the buyer choose (many); null when the amount is none of these
export const packTimes = (s, p) => { const n = Number(s?.amount_total) / p.cents; return Number.isInteger(n) && n >= 1 && n <= (p.many || 1) ? n : null; };
// null when this Checkout Session paid for exactly this pack, else why not (in words for the buyer)
export function cardPackPaid(s, p = s && typeof s === 'object' ? cardPackOf(s.payment_link) : null) {
  if (!s || typeof s !== 'object') return 'the payment could not be read';
  if (!p || s.payment_link !== p.linkId) return 'this payment was not made through the link of a pack';
  if (s.mode !== 'payment') return 'this is not a one-time payment';
  if (s.status !== 'complete' || s.payment_status !== 'paid') return 'this payment is not complete yet; if you have just paid, open the same link again in a minute';
  if (!packTimes(s, p) || String(s.currency || '').toLowerCase() !== p.currency) return `this payment is not for exactly ${p.currency.toUpperCase()} ${(p.cents / 100).toFixed(2)}${p.many ? `, or up to ${p.many} times as much` : ''}`;
  return null;
}

// the route price is set by the operator (node/pricing.mjs priceOf); it is filled in where the list is served
export function pricesDoc(base, { routeUsd = DEFAULT_CENTS / 100, version = null, charging = null } = {}) {
  const b = String(base || '').replace(/\/+$/, '');
  const abs = (p) => (p && p.startsWith('/') ? `${b}${p}` : p);
  const row = (s) => {
    const here = sellsHere(s), usdc = s.id === 'route_call' ? routeUsd : s.price_usdc, way = s.methods.includes('x402_usdc_base') ? 'x402' : 'card';
    const ex = here ? { sku: s.id, method: way, key: '<mls_ key>' } : null;
    return {
      id: s.id, name: s.name, benefit: s.benefit, price_eur: s.price_eur, price_usdc: usdc, ...(s.takte ? { takte: s.takte } : {}), kind: s.kind, billing: s.billing, validity_days: s.validity_days,
      ...(s.quota_pages != null ? { quota_pages: s.quota_pages } : {}), ...(s.quota_paths != null ? { quota_paths: s.quota_paths } : {}), ...(s.quota_carried ? { quota_carried_calls: s.quota_carried } : {}), ...(s.needs && s.kind === 'provider' ? { needs: s.needs } : {}),
      audience: s.price_eur != null ? s.audience.eur : s.audience.usdc, ...(s.price_eur != null && s.audience.usdc !== s.audience.eur ? { audience_usdc: s.audience.usdc } : {}), methods: s.methods,
      buy_post: here ? `${b}${SHOP.door}` : `${b}${String(s.door).replace(/^(GET|POST) /, '').replace(/\?.*$/, '')}`,
      ...(here && way === 'x402' ? { buy_get_x402: `${b}${SHOP.door}?sku=${s.id}` } : s.door ? { door: s.door } : {}),
      example_request: here ? `POST ${SHOP.door} ${JSON.stringify({ ...ex, ...(s.audience.usdc === 'business' ? { business: true } : {}), ...(s.kind === 'provider' ? { target: s.id === CERT.sku ? 'https://api.example.com/health' : 'example.com' } : {}) })}` : (s.example || null),
      ...(s.id === 'route_call' ? { doors: DOOR_PRICES.map((d) => ({ door: d.door, price_usdc: d.price_usdc, gives: d.delivery })) } : {}),
      ...(s.requires ? { requires: s.requires } : {}), ...(s.price_rule ? { price_rule: s.price_rule } : {}), ...(s.returns_days ? { returns_days: s.returns_days } : {}), ...(s.also ? { also: s.also } : {}),
      delivery: s.delivery,
      ...(s.card ? { card_url: `${abs(s.card)}${s.card.includes('?') ? '&' : '?'}from=api` } : {}),
      docs: abs(s.docs), combo_of: s.combo_of,
    };
  };
  return {
    currency_default: 'EUR', updated: PRICES_UPDATED, ...(version ? { price_version: version } : {}), methods: METHODS,
    unit: { takt_usd: 0.001, what: 'the one unit of the tariff: a page of the reader past the free ones is one Takt, a call at a paid door ten', tariff: `${b}/takt`, charged: charging || 'nothing is charged by the minute at the moment: the minutes are only counted and shown' },
    buy: { post: `${b}${SHOP.door}`, body: { sku: '<id>', method: 'x402 | invoice | card (x402 when left out)', key: '<mls_ key> (or Authorization: Bearer <key>, or x-sea-session)', business: 'true when you buy for a business (every offer in euro, every invoice)', target: 'what a service is for', order_id: 'pay or complete an order you hold' },
      key: `GET ${b}/api/keys/new (one call, no account; the key carries free probe calls)`, help: `${b}${SHOP.help}`, one_request: `curl -s -X POST ${b}${SHOP.door} -H 'content-type: application/json' -d '{"sku":"${MICRO.sku}","method":"x402"}'` },
    rules: { x402: 'the 402 names exactly the SKU\'s USDC amount on Base; the same call again with PAYMENT-SIGNATURE (x402 v2) or X-PAYMENT (v1) answers 201 with the goods. A payment buys once.',
      invoice: `201 at once with the goods; payable within ${SHOP.dueDays} days (x402 with {"order_id","method":"x402"}); unpaid, the pages pause from day ${SHOP.dueDays + 1}. For businesses ("business": true), at most ${SHOP.perKeyOpen} open invoices per key.`,
      card: '202 with the order page for a person, which leads to Stripe.',
      usdc: 'An offer in euro costs the same number in USDC. Paid in USDC, the fleet is open to everyone; what a person does for you is for businesses only.',
      old_names: 'a name the list had before 3.248 leads to the offer of today; when that one costs more, the answer says so and nothing is bought',
      ranking: 'No payment changes any order: not in search results, not in answers to agents, not in the verified market.' },
    skus: CATALOG.map(row),
    ladder: ladderTable({ routeUsd }), partner: partnerTerms(b), headers: ABO_MODEL, returns: `${RETURN_DAYS} days on the offers that name returns_days: POST ${b}${SHOP.door} {"order_id":"<order>","return":true} with the same key`,
    metered: { toll: { what: 'the lossless levers of the engine past 10,000 saved tokens per network and UTC day', price: '20 % of the tokens saved, at USD 2 per million, settled over x402 from USD 0.05', docs: `${b}/engine#toll` }, overage: { what: 'paths past a seat\'s paths', price_usd: SEAT.overCents / 100, collected: false } },
    elsewhere: { what: 'sold at a page of its own, each with its price there', larger_credits: CREDITS.map((c) => ({ sku: c.sku, price_usd: c.usd, calls: c.calls, days: c.days, by_card: `${b}/c/${c.cta}` })), work_from_one_cent: `${b}/cents.json`, many_agents: `${b}/swarm.json`, simulated_customers: `${b}/customers.json`, tables: `${b}/table.json`, alt_texts: `${b}/alt.json`, front_desk: `${b}/frontdesk.json`, standing_orders: `${b}/orders.json`, seat_for_a_chat_host: `${b}/seats`, rooms_for_teams: [`${b}/teams`, `${b}/de/agenturen`], a_persons_check: [`${b}/claim`, `${b}/offers`], proof_of_a_domain: `${b}/proof/<domain>`, proof_of_traffic: `${b}/api/publisher/offers`, institutions: `${b}/c/talk?from=prices` },
    seller: { name: 'Daouda Ndiaye, Oroboros Design', address: 'Eulenbergstraße 22, 51065 Köln, Germany', mail: 'oroborosdesign@gmail.com', imprint: `${b}/impressum` },
    tax: 'Gemäß § 19 UStG wird keine Umsatzsteuer berechnet (small business, no VAT). Prices are final.',
    terms: `${b}/terms#s5b`, page: `${b}/pricing`,
  };
}

// (since 3.105) the reader's limit leads to the first purchase in one request. (since 3.248) the small credit (before: 10,000 pages for
// 10 USDC): each of its thousand units reads a page past the free ones
export const READER_PACK = MICRO.sku;
export const readerOffer = (base) => ({ sku: READER_PACK, get_x402: `${String(base || '').replace(/\/+$/, '')}${SHOP.door}?sku=${READER_PACK}` });

// ------------------------------------------------------------------ the x402 terms of one SKU (the shapes of node/pay.mjs)
const b64 = (s) => Buffer.from(s, 'utf8').toString('base64');
const usd6 = (micro) => (Number(micro) / 1e6).toFixed(6);
export function buyTerms(cfg, s, { base, resource, usdc = s.price_usdc, what = null }) {
  const micro = Math.round(Number(usdc) * 1e6), atomic = String(micro), window = Number(cfg.window) || SHOP.window;
  const description = what || `Mare Liberum: ${s.name}, ${usd6(micro)} USDC on Base`;
  const extra = { name: 'USD Coin', version: '2' };
  const outputSchema = { input: { type: 'http', method: 'POST', discoverable: true, bodyType: 'json', bodyFields: { sku: { type: 'string', required: true, description: 'the id of the offer (GET /prices.json)' }, method: { type: 'string', required: false, description: 'x402' } } }, output: { type: 'object', properties: { order_id: { type: 'string' }, sku: { type: 'string' }, credited: { type: 'object' }, token: { type: 'string' }, receipt_url: { type: 'string' }, balance: { type: 'object' } } } };
  const v1 = { scheme: 'exact', network: 'base', maxAmountRequired: atomic, resource, description, mimeType: 'application/json', outputSchema, payTo: cfg.payTo, maxTimeoutSeconds: window, asset: USDC_BASE, extra };
  const v2 = { scheme: 'exact', network: 'eip155:8453', amount: atomic, asset: USDC_BASE, payTo: cfg.payTo, maxTimeoutSeconds: window, extra };
  return { cents: Math.round(micro / 10_000), usd: micro / 1e6, micro, atomic, resource, description, v1, v2, payTo: cfg.payTo, window };
}
// (since 3.248) what pearls buy here: the goods the sea makes by itself and sells to everyone (pages, paths, seats, the fleets, the pull
// contract, the domain proof). Money only: what a person does, what is sold to businesses, what may be returned for its money, a share or a
// fee of a sum of money, and every invoice
const PEARL_KINDS = new Set(['reader', 'paths', 'seat', 'fleet', 'pull', 'proof']);
export const pearlsBuy = (s) => PEARL_KINDS.has(s?.kind) && s.audience?.usdc === 'everyone' && !s.returns_days;
// the 402 of one SKU: the terms in every place an x402 client looks, and in words
export function buyRequired(t, { base, s, error = null, cors = {}, order = null, renamed = null }) {
  const b = String(base || '').replace(/\/+$/, '');
  const v2 = { x402Version: 2, error: error || 'PAYMENT-SIGNATURE header is required', resource: { url: t.resource, description: t.description, mimeType: 'application/json' }, accepts: [t.v2] };
  // (since 3.248) the terms, the offer and what it needs; how else it is paid stands in the wall around it (node/wall.mjs)
  const body = { ...(renamed ? { renamed } : {}), x402Version: 1, error: error || 'X-PAYMENT header is required', accepts: [t.v1],
    sku: s.id, name: s.name, amount_usdc: usd6(t.micro), ...(s.price_eur != null ? { price_eur: s.price_eur } : {}), ...(order ? { order_id: order } : {}),
    ...(!order && pearlsBuy(s) ? orPearls(t) : {}), ...(s.needs ? { needs: { ...s.needs, with_payment: 'in the same request as the payment; nothing is taken without it' } } : {}) };
  const short = { scheme: 'exact', network: 'base', to: t.payTo, payTo: t.payTo, amount_usd: usd6(t.micro), decimals: 6, asset: 'USDC', maxTimeoutSeconds: t.window, sku: s.id };
  return new Response(JSON.stringify(body), { status: 402, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex', 'payment-required': b64(JSON.stringify(v2)), 'x402-payment-required': JSON.stringify(short), 'x-pay-to': t.payTo, 'x-settle-window': String(t.window), link: `<${b}${SHOP.help}>; rel="describedby"`, ...cors } });
}

// ------------------------------------------------------------------ the words of every refusal (400 and its kin)
export const CODES = Object.freeze({
  bad_json: 'The body is not a JSON object. Send {"sku":"<id>","method":"x402"} with content-type: application/json.',
  no_sku: 'Name what you buy: "sku" is one of the ids of GET /prices.json.',
  unknown_sku: 'This sku is not sold here. The ids stand in GET /prices.json.',
  sku_moved: 'This offer is no longer sold, and the offer it leads to costs more: nothing was bought and nothing was charged. "now" names it with its price; send that name if you want it.',
  sold_at_door: 'This one is paid per call at its own door (its x402 answer there), not through /api/buy: the door stands in "door" of GET /prices.json.',
  door_needs: 'This sku is sold per call at its own door, and the buy door passes the call on: send what the door needs in the same body (q for a task, url for a page, site for a domain).',
  bad_method: 'method is x402, invoice or card (x402 when left out).',
  method_not_offered: 'This sku is not sold with this method: its "methods" in GET /prices.json say which.',
  business_required: 'This is sold to businesses only (Unternehmer, § 14 BGB): send "business": true when you buy for a business. Every invoice is a purchase by a business. The fleet paid in USDC is open to everyone.',
  target_required: 'This service is for something: send "target" (what "needs" in GET /prices.json describes), for example the domain of the listing.',
  bad_target: 'target is a domain or an address of at most 200 characters, without spaces.',
  bad_billing: 'billing is an object {"name","address"} of at most 200 characters each.',
  key_required: 'This needs your key: Authorization: Bearer <mls_ key> (or x-sea-session, or "key" in the body). One call gives one: GET /api/keys/new.',
  small_key: 'This key has a limit and was cut from another one (/mandate): it spends credit, it does not buy. Buy with the key that holds the credit. Nothing was charged.',
  key_unknown: 'This key is not known here (never given, or its days are over). A new one: GET /api/keys/new.',
  key_bad: 'The key could not be read: it is mls_ and 32 characters, as GET /api/keys/new gives it.',
  invoice_limit: 'This key holds the open invoices it may hold. Pay one ({"order_id":"…","method":"x402"}) and buy on.',
  order_unknown: 'No order with this id is known for this key.',
  order_paid: 'This order is paid; nothing is due.',
  order_not_payable: 'This order is not waiting for a payment.',
  payment_bad: 'The payment could not be read or is not exactly the amount of the terms; the terms stand in the 402 of this same call.',
  payment_used: 'This payment bought before: a payment buys once.',
  payment_refused: 'The payment was not taken; nothing was charged. The words of the facilitator stand in "why".',
  till_rests: 'The till rests for the moment; nothing is sold and nothing is charged.',
  too_fast: 'This address buys at a calmer pace (120 paid moves an hour). Nothing was charged.',
  card_not_here: 'This sku has no checkout link for a person yet; buy it over x402 or on invoice.',
  link_not_here: 'This sku has no payment link that books itself; "method":"link" sells the small credit and the seat. Buy this one over x402, by card ("method":"card") or on invoice.',
  site_unreadable: 'The site could not be read for the proof (it does not answer, or its name leads to no public website). Nothing was charged.',
  not_returnable: 'This order cannot be returned: only the offers that name returns_days can, within that many days of the order.',
  returned: 'This order was returned already.',
  need_unknown: 'No open need is known under this id: GET /api/broker/open lists them. Nothing was charged.',
  need_taken: 'This need was taken already, or it is your own. Nothing was charged.',
  bad_pull_id: 'target is the id you pull with (as= of GET /pull): 16 to 80 letters, digits, - or _, random, and kept to yourself. Nothing was charged.',
  role_required: 'Say who pulls before a contract begins: "role":"customer" (for your own work) or "role":"provider" (you deliver to the sea). Nothing was charged.',
  bad_host: 'target is the public name of your service (example.com); a name that many share (co.uk, github.io) cannot have a line. Nothing was charged.',
  bad_address: 'target is one public https address of your service (https://api.example.com/health), without a login or a key in it. "why" says what is wrong. Nothing was charged.',
  target_fixed: 'This order is bound to the host or the address it was bought for; it cannot be moved to another one.',
  bad_district: 'district is the chamber district (Kammerbezirk) of the office, a name of at most 60 characters, e.g. "Köln".',
  not_partner: 'This key is not a partner and no partner\'s sub-key: "method":"partner" is for the keys of a partner (POST /api/partner makes one).',
  partner_limit: 'This partner holds the open partner orders it may hold until its first payment. Pay one ({"order_id":"…","method":"x402"}) and buy on.',
  partner_keys_today: 'This partner opened the sub-keys it may open today; tomorrow again.',
  partner_already: 'This key is a partner already.',
});
export function refusal(base, code, { status = 400, extra = {} } = {}) {
  const b = String(base || '').replace(/\/+$/, ''), line = CODES[code] || 'The request could not be done.';
  // a header carries Latin-1 at most: the line as plain ASCII there (the body keeps it whole)
  return { status, body: { error: line, code, see: `${b}${SHOP.help}#${code}`, ...extra }, headers: { 'x-mare-error': line.replace(/…/g, '...').replace(/§/g, 'par.').replace(/[^\x20-\x7e]/g, '').slice(0, 200) } };
}
export function helpText(base) {
  const b = String(base || '').replace(/\/+$/, '');
  return [
    '# /api/buy · buying from Mare Liberum without a browser',
    '',
    `One request from curiosity to the goods. Prices: ${b}${SHOP.prices} · Terms: ${b}/terms#s5b`,
    '',
    '```',
    `KEY=$(curl -s ${b}/api/keys/new | jq -r .key)`,
    `curl -si -X POST ${b}${SHOP.door} -H "authorization: Bearer $KEY" -H 'content-type: application/json' -d '{"sku":"micro_pack_1000","method":"x402"}'`,
    '# 402: pay the terms with an x402 client (the same request again with PAYMENT-SIGNATURE) → 201 {"order_id","sku","credited","token","receipt_url","balance"}',
    '```',
    '',
    '- **x402**: 402 with exactly the SKU\'s amount in USDC on Base; the same call with the payment answers 201.',
    `- **invoice** (businesses, "business": true): 201 at once, the goods delivered, ${SHOP.dueDays} days to pay; unpaid, the pages pause from day ${SHOP.dueDays + 1}. At most ${SHOP.perKeyOpen} open invoices per key. Pay with {"order_id":"…","method":"x402"}.`,
    '- **card**: 202 with the checkout link for a person (Stripe) and, for the packs that have one, the MPP door an agent wallet pays (`mpp pay …`).',
    '- **complete an order**: {"order_id":"…","target":"…"} or {"order_id":"…","billing":{"name":"…","address":"…"}} with the same key.',
    `- **your orders**: GET ${b}${SHOP.door}/orders with your key; each order has its receipt_url.`,
    '',
    '## The answers that say no',
    '',
    ...Object.entries(CODES).flatMap(([k, v]) => [`<a id="${k}"></a>`, `### ${k}`, '', v, '']),
  ].join('\n');
}

// ------------------------------------------------------------------ the orders
// shop:o:<id> → the order; shop:k:<key id> → its order ids (newest first); shop:kc:<key id> → the reader credit the key holds
// (token hashes, never a token); shop:list → the last 500 orders without key, target or billing (for the open numbers)
const ID_RE = /^ord_[0-9a-z]{6,12}_[0-9a-f]{8}$/;
export const isOrderId = (s) => ID_RE.test(String(s || ''));
export function createShop({ kv, now = () => Date.now(), secret = randomBytes(32) }) {
  const chains = new Map();
  const serial = (k, fn) => { const prev = chains.get(k) || Promise.resolve(); const run = prev.then(fn, fn); const tail = run.then(() => {}, () => {}); chains.set(k, tail); tail.then(() => { if (chains.get(k) === tail) chains.delete(k); }); return run; };
  const KEEP = 400 * 86_400;
  const rkey = createHmac('sha256', secret).update('mare-shop-receipt-v1').digest();
  const sig = (id) => createHmac('sha256', rkey).update(String(id)).digest('hex').slice(0, 20);
  const O = (id) => `shop:o:${id}`, K = (k) => `shop:k:${k}`, KC = (k) => `shop:kc:${k}`;
  const shop = {
    receiptOf: (id) => `${id}.${sig(id)}`,
    readReceipt(s) {
      const m = /^(ord_[0-9a-z]{6,12}_[0-9a-f]{8})\.([0-9a-f]{20})$/.exec(String(s || ''));
      if (!m) return null;
      const want = Buffer.from(sig(m[1])), got = Buffer.from(m[2]);
      return want.length === got.length && timingSafeEqual(want, got) ? m[1] : null;
    },
    async create(o) {
      const t = now(), id = `ord_${t.toString(36)}_${randomBytes(4).toString('hex')}`;
      const rec = { v: 1, id, at: new Date(t).toISOString(), ...o };
      await serial(O(id), () => kv.set(O(id), rec, KEEP));
      if (rec.key_id) await serial(K(rec.key_id), async () => { const l = (await kv.get(K(rec.key_id))) || []; await kv.set(K(rec.key_id), [id, ...l].slice(0, 200), KEEP); });
      // (since 3.248) an order paid in pearls is no money: it stands with its key and its receipt, but never in the list every sum of the
      // till is made from (stats, the week, the day's goals); how many there were is counted on its own
      if (rec.pearls) { await serial('shop:pearls', async () => { const c = (await kv.get('shop:pearls')) || { orders: 0, pearls: 0 }; await kv.set('shop:pearls', { orders: c.orders + 1, pearls: fix(c.pearls + rec.pearls, 3) }, KEEP); }); return rec; }
      await serial('shop:list', async () => { const l = (await kv.get('shop:list')) || []; await kv.set('shop:list', [listRow(rec), ...l].slice(0, 500), KEEP); });
      return rec;
    },
    get: async (id) => (isOrderId(id) ? (await kv.get(O(id))) || null : null),
    // a change of one order (and of its line in the list)
    set(id, patch) {
      return serial(O(id), async () => {
        const rec = await kv.get(O(id)); if (!rec) return null;
        const next = { ...rec, ...patch }; await kv.set(O(id), next, KEEP);
        await serial('shop:list', async () => { const l = (await kv.get('shop:list')) || []; const i = l.findIndex((x) => x.id === id); if (i >= 0) { l[i] = listRow(next); await kv.set('shop:list', l, KEEP); } });
        return next;
      });
    },
    async byKey(keyId) { const ids = (await kv.get(K(keyId))) || []; const out = []; for (const id of ids.slice(0, 50)) { const o = await kv.get(O(id)); if (o) out.push(o); } return out; },
    async openInvoices(keyId) { return (await shop.byKey(keyId)).filter((o) => o.method === 'invoice' && o.status === 'invoiced'); },
    // the reader credit a key holds: oldest first, so the pack bought first is read first
    link(keyId, h, s) { return serial(KC(keyId), async () => { const l = (await kv.get(KC(keyId))) || []; if (!l.some((x) => x.h === h)) l.push({ h, sku: s.id, at: new Date(now()).toISOString() }); await kv.set(KC(keyId), l.slice(-50), KEEP); }); },
    async links(keyId) { return (await kv.get(KC(keyId))) || []; },
    async list() { return (await kv.get('shop:list')) || []; },
    async inPearls() { return (await kv.get('shop:pearls')) || { orders: 0, pearls: 0 }; },
    // (since 3.106) partners: partner:<key id> → { id, name, at, paid_at? }; partner:sub:<key id> → the partner's key id;
    // partner:keys:<partner id> → its sub-keys, newest first; partner:day:<partner id>:<day> → sub-keys opened that day
    async partner(id) { return (await kv.get(`partner:${id}`)) || null; },
    async partnerOf(keyId) { const own = await kv.get(`partner:${keyId}`); if (own) return { partner: own, sub: false }; const p = await kv.get(`partner:sub:${keyId}`); if (!p) return null; const rec = await kv.get(`partner:${p}`); return rec ? { partner: rec, sub: true } : null; },
    makePartner(id, name) { return serial(`partner:${id}`, async () => { if (await kv.get(`partner:${id}`)) return { again: true }; const rec = { id, name: name || null, at: new Date(now()).toISOString() }; await kv.set(`partner:${id}`, rec, KEEP); return { rec }; }); },
    partnerPaid(id) { return serial(`partner:${id}`, async () => { const rec = await kv.get(`partner:${id}`); if (!rec || rec.paid_at) return; rec.paid_at = new Date(now()).toISOString(); await kv.set(`partner:${id}`, rec, KEEP); }); },
    addSubKey(pid, keyId, day) { return serial(`partner:keys:${pid}`, async () => { const l = (await kv.get(`partner:keys:${pid}`)) || []; await kv.set(`partner:keys:${pid}`, [keyId, ...l].slice(0, 5000), KEEP); await kv.set(`partner:sub:${keyId}`, pid, KEEP); const n = (Number(await kv.get(`partner:day:${pid}:${day}`)) || 0) + 1; await kv.set(`partner:day:${pid}:${day}`, n, 2 * 86_400); return n; }); },
    async keysToday(pid, day) { return Number(await kv.get(`partner:day:${pid}:${day}`)) || 0; },
    async subKeys(pid) { return (await kv.get(`partner:keys:${pid}`)) || []; },
    // (since 3.106) the Kanzlei harbour in the fourth quarter: the offices that took the free setup, per chamber district
    district(slug) { return serial(`shop:kz:${slug}`, async () => { const n = (Number(await kv.get(`shop:kz:${slug}`)) || 0) + 1; await kv.set(`shop:kz:${slug}`, n, KEEP); const all = (await kv.get('shop:kz:all')) || {}; all[slug] = n; await kv.set('shop:kz:all', all, KEEP); return n; }); },
    async districts() { return (await kv.get('shop:kz:all')) || {}; },
    // (since 3.107) the domain proofs sold: the price rises from 1 to 3 euro after the first 50,000
    async proofsSold() { return Number(await kv.get('shop:proofs')) || 0; },
    proofSold() { return serial('shop:proofs', async () => { const n = (Number(await kv.get('shop:proofs')) || 0) + 1; await kv.set('shop:proofs', n, KEEP); return n; }); },
    async districtCount(slug) { return Number(await kv.get(`shop:kz:${slug}`)) || 0; },
  };
  return shop;
}
const listRow = (o) => ({ id: o.id, at: o.at, sku: o.sku, method: o.method, status: o.status, eur: o.eur ?? null, usdc: o.usdc ?? null, ...(o.test ? { test: true } : {}), ...(o.paid_at ? { paid_at: o.paid_at } : {}), ...(o.due ? { due: o.due } : {}), ...(o.key_id ? { key_id: o.key_id } : {}), ...(o.partner ? { partner: o.partner } : {}), ...(o.promo ? { promo: o.promo } : {}) });

// the open numbers of the shop: orders by sku, method and status (no key, no target, no billing), tests apart
export function shopStats(list, day = new Date().toISOString().slice(0, 10)) {
  const real = list.filter((o) => !o.test), by = (f) => real.reduce((m, o) => { const k = f(o); m[k] = (m[k] || 0) + 1; return m; }, {});
  const paid = real.filter((o) => o.status === 'paid'), today = real.filter((o) => String(o.at).startsWith(day));
  return { orders: real.length, today: today.length, by_sku: by((o) => o.sku), by_method: by((o) => o.method), by_status: by((o) => o.status),
    paid_usdc: fix(paid.reduce((a, o) => a + (Number(o.usdc) || 0), 0)), invoiced_open_eur: fix(real.filter((o) => o.status === 'invoiced').reduce((a, o) => a + (Number(o.eur ?? o.usdc) || 0), 0)), tests: list.length - real.length,
    note: 'orders through /api/buy; paid = a payment the till took (USDC) or an invoice paid; invoiced = delivered, payment due' };
}

// ------------------------------------------------------------------ bundles, promotions, the volume table, partners (since 3.106)
// (until 3.247 the Kanzlei harbour's setup was waived for the first ten offices per chamber district; since 3.248 it is part of the year
// for every office. A district an order names is still kept on the order)
export const districtOf = (v) => { const s = String(v ?? '').normalize('NFKC').trim().toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, ''); return s && s.length <= 60 ? s : null; };
// (since 3.248) the ladder as an agent works it out: what a thousand units cost on each rung (a unit is a page of the reader or a call at
// a paid door), the number falls from rung to rung and never jumps (tools/tarif-proof.mjs). Before: 20.00, 6.00, 4.80, 4.50, 3.98, 3.00,
// 0.99 and 0.05 in no order. Euro and USDC count the same number, as every price here
export function ladderTable({ routeUsd = DEFAULT_CENTS / 100 } = {}) {
  const row = (s, price, units) => ({ sku: s.id, price, units, per_1000: Number(((price / units) * 1000).toFixed(3)) });
  return { what: 'the price of a thousand units: a unit is one page of the reader past the free ones, or one call at a paid door', rungs: CATALOG.filter((s) => s.takte).map((s) => (s.kind === 'door' ? row(s, routeUsd, 1) : row(s, s.price_eur ?? s.price_usdc, (s.quota_pages || 0) + (s.quota_paths || 0)))).sort((x, y) => y.per_1000 - x.per_1000) };
}
// partners (Phase 2.5): a business that resells the sea to its own customers; its sub-keys buy at 80 % of the list (a margin of 20 %),
// billed together to the partner
export const PARTNER = Object.freeze({ share: 0.8, maxKeysPerDay: 100, openBeforeFirstPayment: 10, dueDays: SHOP.dueDays });
export function partnerTerms(base) {
  const b = String(base || '').replace(/\/+$/, '');
  return { what: 'resellers: a partner key opens sub-keys for its customers; their purchases cost 80 % of the list (a margin of 20 %) and are billed together to the partner', become: `POST ${b}/api/partner {"business":true,"name":"<company>"} with your key`, keys: `POST ${b}/api/partner/keys (a new sub-key) · GET ${b}/api/partner/keys`, usage: `GET ${b}/api/partner/usage`, buy: `a sub-key buys with "method":"partner": 201 at once, at 80 % of the list, on the partner's bill (${PARTNER.dueDays} days after the month ends)`, limits: `up to ${PARTNER.maxKeysPerDay} sub-keys a day; up to ${PARTNER.openBeforeFirstPayment} open partner orders until the partner's first payment` };
}
// the paid report where the pain shows (Phase 2.3): a site the agents cannot read carries the offer to its owner in its own row
export function monetizationOf(base, domain, why) {
  const b = String(base || '').replace(/\/+$/, ''), s = skuOf('ai_visibility_report');
  return { sku: s.id, price_eur: s.price_eur, price_usdc: s.price_usdc, why, for: 'the owner of this site', buy_post: `${b}${SHOP.door}`, body: { sku: s.id, method: 'x402', business: true, target: domain }, or: `${b}${SHOP.door} {"sku":"owner_plus_report_39",...} 39 € with the owner check`, rule: 'No payment changes any order.' };
}
// the owner check offered to the verified stores (Phase 2.4), a fixed number of stores more each day, no mail: the line stands in
// the store's own row of the verified market. A store is in once the share of the day reaches its place (a hash of its host)
export const OWNER_INVITE = Object.freeze({ from: '2026-12-02', perDay: 300 });
export function ownerInviteOf(base, host, total, now = Date.now()) {
  const days = Math.floor((now - Date.parse(`${OWNER_INVITE.from}T00:00:00Z`)) / 86_400_000) + 1; if (days < 1 || !host) return null;
  const share = Math.min(1, (days * OWNER_INVITE.perDay) / Math.max(1, Number(total) || 1)), place = parseInt(createHash('sha256').update(`owner-invite|${String(host).toLowerCase()}`).digest('hex').slice(0, 8), 16) / 0x1_0000_0000;
  if (place >= share) return null;
  const b = String(base || '').replace(/\/+$/, ''), s = skuOf('owner_check');
  return { line: `Is this your store? An owner check (${s.price_eur} €) confirms you control ${host} and checks this line against your live shop: "Owner checked" with the date, 12 months. It changes no order.`, sku: s.id, price_eur: s.price_eur, buy_post: `${b}${SHOP.door}`, body: { sku: s.id, method: 'x402', business: true, target: host }, card: `${b}/c/owner?from=market`, with_report: `owner_plus_report_39, 39 €` };
}

// ------------------------------------------------------------------ the receipt (a Kleinbetragsrechnung up to 250 €)
export function receiptDoc(o, base) {
  const b = String(base || '').replace(/\/+$/, ''), s = skuThen(o.sku);
  const billed = o.method === 'invoice' || o.method === 'partner';
  const amount = billed ? { amount_eur: o.eur ?? o.usdc, currency: o.eur != null ? 'EUR' : 'USD' } : o.pearls ? { amount_pearls: o.pearls, currency: 'pearls (no money moved)' } : { amount_usdc: o.usdc, currency: 'USDC' };
  const big = billed && Number(o.eur ?? o.usdc) > SHOP.smallInvoiceEur;
  return {
    kind: billed ? 'Rechnung (invoice)' : 'Quittung (receipt)', number: o.id, date: o.at.slice(0, 10), ...(o.partner ? { partner: o.partner } : {}), ...(o.promo ? { promo: o.promo, district: o.district } : {}),
    seller: { name: 'Daouda Ndiaye, Oroboros Design', address: 'Eulenbergstraße 22, 51065 Köln, Germany', mail: 'oroborosdesign@gmail.com' },
    buyer: o.billing ? { name: o.billing.name, address: o.billing.address } : (big ? { note: `for an invoice with your name and address send {"order_id":"${o.id}","billing":{"name":"…","address":"…"}} with the same key` } : { note: 'Kleinbetragsrechnung (§ 33 UStDV): no name needed' }),
    item: { sku: o.sku, name: s?.name || o.sku, quantity: 1, delivery: s?.delivery || null, ...(o.target ? { for: o.target } : {}) },
    ...amount, tax: 'Gemäß § 19 UStG wird keine Umsatzsteuer berechnet.',
    status: o.status, method: o.method, ...(o.due ? { due: o.due } : {}), ...(o.paid_at ? { paid_at: o.paid_at } : {}), ...(o.sale ? { sale: o.sale } : {}), ...(o.tx ? { tx: o.tx } : {}),
    ...(o.result ? { result: o.result } : {}), ...(o.test ? { test: true } : {}),
    // (since 3.144) a link order keeps the call its price stood in: once booked, that call again with the key is the purchase's answer
    ...(o.resume ? { resume: o.resume, then: o.status === 'booked' || o.status === 'paid' ? 'paid: send resume again with the key the purchase landed on' : 'not paid yet: this receipt says booked once the human paid; then send resume again with the key' } : {}),
    ...(o.status === 'invoiced' || o.status === 'billed' ? { pay: { x402: `POST ${b}${SHOP.door} {"order_id":"${o.id}","method":"x402"} with the same key, then the payment`, note: `due ${String(o.due).slice(0, 10)}; unpaid, the pages pause from the day after` } } : {}),
    terms: `${b}/terms#s5b`,
  };
}

// ------------------------------------------------------------------ the cost of one answer, in its headers
// X-Mare-Tokens-In (what the caller sent), -Out (this answer), -Saved-Raw-Html (the raw HTML of the pages read against this
// answer), -Cost-Eur (what this answer cost the caller), -Balance-Pages, -Plan and -Next-Step (the whole address that opens the
// next purchase). Euro and USDC count the same number, as the prices do.
export const MARE_EXPOSE = 'x-mare-tokens-in,x-mare-tokens-out,x-mare-tokens-saved,x-mare-tokens-saved-raw-html,x-mare-abo-wert-gesichert-eur,x-mare-cost-eur,x-mare-balance-pages,x-mare-plan,x-mare-quota-left-typisch,x-mare-next-step';
// (since 3.107) what the tokens a call spared are worth to a subscription, and how much of a weekly plan is typically left now.
// Both are models, named as such on /prices.json: the tokens at the workhorse list price of input tokens (USD 2 per million,
// node/open.mjs savings price), counted one to one in euro like every USDC price here; the weekly plan as the order describes it,
// used up evenly from Monday 00:00 UTC to Friday 12:00 UTC (empty "Thursday evening or Friday morning"), full again on Monday
export const ABO = Object.freeze({ eurPerMTok: 2, weekStartDay: 1, emptyAfterH: 4.5 * 24 });
export const aboValueEur = (saved) => (Math.max(0, Number(saved) || 0) * ABO.eurPerMTok) / 1e6;
export function quotaLeftTypical(now = Date.now()) {
  const d = new Date(now), sinceMon = ((d.getUTCDay() + 6) % 7) * 24 + d.getUTCHours() + d.getUTCMinutes() / 60;
  return Math.max(0, Math.round((1 - sinceMon / ABO.emptyAfterH) * 100) / 100);
}
export const ABO_MODEL = Object.freeze({ 'x-mare-abo-wert-gesichert-eur': `the tokens this call spared (x-mare-tokens-saved-raw-html) at USD ${ABO.eurPerMTok} per million input tokens, counted one to one in euro: a model of what they are worth to a subscription, not a bill`,
  'x-mare-quota-left-typisch': 'the share of a weekly plan typically left at this moment, if it is used up evenly from Monday 00:00 UTC to Friday 12:00 UTC: a model, not your plan' });
// what to buy next after a purchase: one SKU, the one that serves the same buyer with the same need further
// the ladder X-Mare-Next-Step climbs: from the free pages to the next offer
export const LADDER = Object.freeze([MICRO.sku, 'meer_fleet_30', 'meer_fleet_365', 'meer_fleet_large_30']);
export const NEXT_BEST = Object.freeze({ [FIRST.sku]: MICRO.sku, [MICRO.sku]: 'meer_fleet_30', seat_30d: 'meer_fleet_30', meer_fleet_30: 'meer_fleet_365', meer_fleet_365: 'meer_fleet_large_30', meer_fleet_large_30: 'meer_node_90', meer_node_90: 'meer_node_365',
  domain_proof_1: 'meer_website', owner_check: 'owner_plus_report_39', ai_visibility_report: 'owner_plus_report_39', owner_plus_report_39: 'meer_website', team_harbour_dev: 'meer_fleet_30', team_harbour_agency: 'meer_fleet_30', [LINE.sku]: CERT.sku, [CERT.sku]: LINE.sku });
export function nextBestOf(base, id) {
  const n = skuOf(NEXT_BEST[id] || LADDER[0]); if (!n) return null; const b = String(base || '').replace(/\/+$/, '');
  return { sku: n.id, name: n.name, price_eur: n.price_eur, price_usdc: n.price_usdc, buy: `POST ${b}${SHOP.door} {"sku":"${n.id}","method":"${n.methods.includes('x402_usdc_base') ? 'x402' : 'card'}"${n.methods.includes('x402_usdc_base') && n.audience.usdc === 'business' ? ',"business":true' : ''}}` };
}
export function nextSkuOf(plan) {
  const m = /^credit:([a-z0-9_]+)$/.exec(String(plan || ''));
  if (!m) return LADDER[0];
  const i = LADDER.indexOf(skuOf(m[1])?.id);
  return i < 0 ? LADDER[0] : LADDER[Math.min(i + 1, LADDER.length - 1)];
}
export const nextStepUrl = (base, plan) => `${String(base || '').replace(/\/+$/, '')}${SHOP.door}?sku=${nextSkuOf(plan)}`;
export function costHeaders({ base, tokensIn = 0, tokensOut = 0, saved = 0, costEur = 0, balance = null, plan = 'free' }) {
  return {
    'x-mare-tokens-in': String(Math.max(0, Math.round(tokensIn) || 0)),
    'x-mare-tokens-out': String(Math.max(0, Math.round(tokensOut) || 0)),
    // (since 3.113) the short name the traffic order asks for, the same number
    'x-mare-tokens-saved': String(Math.max(0, Math.round(saved) || 0)),
    'x-mare-tokens-saved-raw-html': String(Math.max(0, Math.round(saved) || 0)),
    'x-mare-abo-wert-gesichert-eur': aboValueEur(saved).toFixed(4),
    'x-mare-cost-eur': (Math.max(0, Number(costEur) || 0)).toFixed(4),
    'x-mare-balance-pages': balance == null ? 'unknown' : String(Math.max(0, Math.round(balance))),
    'x-mare-plan': String(plan || 'free').slice(0, 60),
    'x-mare-quota-left-typisch': quotaLeftTypical().toFixed(2),
    'x-mare-next-step': nextStepUrl(base, plan),
  };
}
// a sha for logs that must not hold a key
export const shortHash = (s) => createHash('sha256').update(String(s)).digest('hex').slice(0, 12);
export const DUE_MS = SHOP.dueDays * DAY;
// (since 3.231) how an order names the id of a pull contract: its last four signs, never the id
export const pullIdOf = (v) => { const s = String(v ?? '').trim(); return PULL_ID.test(s) ? s : null; };
export const pullIdShown = (id) => `pull id …${String(id).slice(-4)}`;
