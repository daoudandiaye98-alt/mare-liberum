// Mare Liberum · the doors of the cent shelf (node/cents.mjs), of the many agents (node/swarm.mjs, node/swarmdoor.mjs) and of the ten simulated customers (node/panel.mjs,
// node/paneldoor.mjs) as the router meets them (since 29 December 2026).
// A leaf: the router hands in the request and its own helpers. A path it does not know gives null, and the router goes on.
import { CENTS, SHELF, centApi, centOf, centRun, centWrong, doorExact, doorRequired, doorTerms, shelfDoc, shelfMd, shelfPage } from './cents.mjs';
import { CARD_LEAST } from './cardsale.mjs';
import { SWARM } from './swarm.mjs';
import { PANEL } from './panel.mjs';
import { PANEL_DOORS, lookedDoc, panelDoc, panelDoorOf, panelMd, panelPage, pickPage, pickedDoc, planDoc, reportMd, reportPage, siteDoc, tastedDoc, ticketDoc } from './paneldoor.mjs';
import { SWARM_DOORS, briefDoc, briefPage, handedDoc, orderedDoc, resultMd, resultPage, swarmDoc, swarmDoorOf, swarmMd, swarmPage, workDoc, workMd, workPage } from './swarmdoor.mjs';

// every small door that is sold, in the order of the shelf: the lists of the router are made of this one
export const SMALL_DOORS = Object.freeze([...SHELF, ...SWARM_DOORS, ...PANEL_DOORS]);
const smallDoorOf = (p) => centOf(p) || swarmDoorOf(p) || panelDoorOf(p), PICKING = '/pick', PANELS = new Set([PANEL.path, PANEL.data, PANEL.plan, PANEL.useless, PICKING]), panelled = (p) => PANELS.has(p) || p.startsWith(PANEL.report);
const mine = (p) => p === CENTS.path || p === CENTS.data || p === SWARM.path || p === SWARM.data || p.startsWith(`${SWARM.path}/`) || panelled(p) || !!smallDoorOf(p);
export async function smallRoutes(x) {
  const { path, url, req, base, accept, ip, ctx, json, CORS } = x; if (!mine(path)) return null;
  const get1 = req.method === 'GET' || req.method === 'HEAD', asPage = /text\/html/.test(accept), asText = !asPage && x.wantsMarkdown(accept), hdr = { vary: 'accept', ...CORS }, none = { 'cache-control': 'no-store', 'x-robots-tag': 'noindex' }, net = ctx.own ? null : x.workNet(ip);
  const out = (data, md, page1, h, status = 200) => (asPage || asText ? new Response(req.method === 'HEAD' ? null : asPage ? page1() : md(), { status, headers: { 'content-type': `${asPage ? 'text/html' : 'text/markdown'}; charset=utf-8`, ...hdr, ...h } }) : json(data, status, { ...hdr, ...h }));
  const wrong = (code, message, status = 400, more = {}) => json({ error: { code, message, ...more } }, status, { ...hdr, ...none }), only = (m) => json({ error: { code: 'METHOD_NOT_ALLOWED', message: m } }, 405, { allow: m, ...CORS });

  // ---- the paid doors
  const d = smallDoorOf(path); if (d) {
    if (!get1 && req.method !== 'POST') return only('GET, HEAD, POST'); const rests = x.tillRests(); if (rests) return rests;
    const swarming = !!swarmDoorOf(path), looking = !!panelDoorOf(path), t = doorTerms(d, x.payCfg, { base }), a = looking ? await sentOf(x) : await x.args(), pay = await x.payOf(a), required = (tt, o) => doorRequired(tt, { ...o, card: x.card?.offer(d) }), lacks = swarming || looking ? null : centWrong(d, a);
    const make = swarming ? () => order(x, d, a) : looking ? () => looked(x, d, a) : async () => { const r = await centRun(d, a, x.hands()); return { deliver: () => r }; };
    // whoever holds no USDC pays the same by card or Link, from 50 cents on (node/cardsale.mjs)
    const cred = pay ? null : x.card?.has(req.headers); if (cred && x.card.takes(d)) {
      const slow = x.tooFast?.(); if (slow) return slow; let s; try { s = await x.card.sale({ d, cred, make, own: ctx.own, asked: x.askedAs?.(a) || null }); } catch (e) { if (!e?.status) console.error('mare_small', d.id, String(e?.message || e).slice(0, 200)); return wrong(e?.code || 'UNAVAILABLE', `${e?.status ? say(e) : 'the work failed here.'} Nothing was charged.`, Number(e?.status) || 502); }
      if (s.refuse) return json(s.refuse, 402, { ...hdr, ...none, 'www-authenticate': x.card.offer(d), 'x-payment-protocol': 'mpp', 'access-control-expose-headers': 'www-authenticate, payment-receipt, x-payment-protocol' });
      return json({ ...s.answer, paid: s.paid }, 200, { ...none, ...CORS, 'payment-receipt': s.receipt, 'access-control-expose-headers': 'payment-receipt' });
    }
    if (!pay) {
      const sv = x.sessionOf(req.headers); if (sv && !swarming && !looking) { if (!sv.bad && lacks) return wrong('INVALID_ARGUMENT', `${lacks}. Nothing was taken.`); return x.sessionDoor(sv, d.id, () => required(t, { base, cors: CORS }), async () => { try { return { answer: await centRun(d, a, x.hands()) }; } catch (e) { return { res: wrong(e?.code || 'UNAVAILABLE', `${say(e)} The probe call was given back.`, Number(e?.status) || 422) }; } }, null, JSON.stringify(a).slice(0, 400)); }
      x.funnel().asked(d.id, { kind: ctx.whoKind, at: 'paid_door' }); return required(t, { base, cors: CORS });
    }
    if (pay.bad) return required(t, { base, error: pay.bad, cors: CORS }); if (lacks) return wrong('INVALID_ARGUMENT', `${lacks}. Nothing was charged.`);
    const sold = await x.sellOne({ d, t, pay, exact: doorExact(d), required, q: String(a.ask ?? a.q ?? a.host ?? a.target ?? a.site ?? a.url ?? '').slice(0, 200), what: a, make });
    return sold.res || json({ ...sold.answer, paid: sold.paid }, 200, { ...none, ...CORS, ...sold.headers });
  }

  // ---- the shelf and the pages of the many agents
  if (path === CENTS.path || path === CENTS.data) { if (!get1) return only('GET, HEAD'); const s = shelfDoc(base, { swarm: [...PANEL_DOORS, ...SWARM_DOORS], old: x.oldDoors() }), h = { 'cache-control': 'public, max-age=900' }; return path === CENTS.data ? json(s, 200, { ...CORS, ...h }) : out(s, () => shelfMd(s), () => shelfPage(base, s), h); }
  if (panelled(path)) return panelRoutes(x, { get1, asPage, asText, hdr, none, net, out, wrong, only });
  const S = x.swarm(), open = async () => S.board().catch(() => []);
  if (path === SWARM.path || path === SWARM.data) {
    if (!get1) return only('GET, HEAD'); const [l, days, own] = await Promise.all([open(), S.numbers().catch(() => []), S.houseOrders().catch(() => [])]), example = own.filter((o) => o.kind !== 'fact' && o.entries.filter((e) => e.ok).length >= 3).sort((a, b) => b.entries.length - a.entries.length)[0] || null, s = swarmDoc(base, { open: l, days, example }), h = { 'cache-control': 'public, max-age=60' };
    return path === SWARM.data ? json(s, 200, { ...CORS, ...h }) : out(s, () => swarmMd(s), () => swarmPage(base, s, { example }), h);
  }
  if (path === SWARM.work) { if (!get1) return only('GET, HEAD'); const l = await open(), s = workDoc(l, base); return out(s, () => workMd(s), () => workPage(base, s), { 'cache-control': 'public, max-age=20' }); }
  if (path.startsWith(SWARM.at)) {
    const id = path.slice(SWARM.at.length), o = await S.orderOf(id); if (!o || o.state === 'dropped') return wrong('NOT_FOUND', 'there is no such task', 404, { open_tasks: `${base}${SWARM.work}` });
    if (get1) { const s = briefDoc(o, base, S.left(o)); return out(s, () => briefMd(s), () => briefPage(base, s, path), { 'cache-control': 'public, max-age=20', 'x-robots-tag': 'noindex' }); }
    if (req.method !== 'POST') return only('GET, HEAD, POST'); if (ctx.readOnly) return wrong('PERMISSION_DENIED', 'a crawler reads this page; the work is for whoever has a wallet', 403); const pace = x.pace(net); if (pace) return json({ error: { code: 'RESOURCE_EXHAUSTED', message: `at most ${pace.most} answers an hour from one network; come back in ${pace.minutes} minutes` } }, 429, { ...hdr, ...none, 'retry-after': String(pace.minutes * 60) });
    try { const a = await x.args(), r = await S.hand(id, a, { net }), next = r.counted || r.full || r.again || r.enough ? await S.next(a.wallet ?? a.address ?? a.pay_to, net, id).catch(() => null) : null; return json(handedDoc(r, r.enough ? null : next, base), r.counted ? 201 : r.enough ? 429 : r.full || r.again ? 409 : 422, { ...hdr, ...none }); } catch (e) { if (!e?.code || !e.status) throw e; return wrong(e.code, say(e), e.status); }
  }
  if (path.startsWith(SWARM.result)) { if (!get1) return only('GET, HEAD'); const o = await S.byToken(path.slice(SWARM.result.length)); if (!o || o.state === 'dropped') return wrong('NOT_FOUND', 'no result stands under this address', 404); const s = S.resultOf(o, base); return out(s, () => resultMd(s), () => resultPage(base, s, path), o.house ? { 'cache-control': 'public, max-age=60' } : none); }
  if (path.startsWith(SWARM.purse)) { if (!get1) return only('GET, HEAD'); const s = await S.purse(path.slice(SWARM.purse.length)); return s ? json({ format: 'mare.swarm-purse/1', ...s, open_work: `${base}${SWARM.work}` }, 200, { ...hdr, ...none }) : wrong('INVALID_ARGUMENT', `GET ${base}${SWARM.purse}<0x and 40 hex characters>`); }
  return wrong('NOT_FOUND', 'nothing stands here', 404, { start: `${base}${SWARM.path}`, work: `${base}${SWARM.work}` });
}
// ---- the ten simulated customers: what is free, what a ticket opens, and the page of it
async function panelRoutes(x, { get1, asPage, hdr, none, net, out, wrong, only }) {
  const { path, req, base, ctx, json, CORS } = x, P = x.panel(), long = { 'cache-control': 'public, max-age=300' }, busy = () => { const p = x.pace(net); return p ? json({ error: { code: 'RESOURCE_EXHAUSTED', message: `that was fast: come back in ${p.minutes} minutes` } }, 429, { ...hdr, ...none, 'retry-after': String(p.minutes * 60) }) : null; };
  const doc = async () => panelDoc(base, { days: await P.numbers().catch(() => []) }), html = (body, h = none, status = 200) => new Response(req.method === 'HEAD' ? null : body, { status, headers: { 'content-type': 'text/html; charset=utf-8', ...hdr, ...h } });
  if (path === PANEL.data) return get1 ? json(await doc(), 200, { ...CORS, ...long }) : only('GET, HEAD');
  // the report of a panel at its own address, for whoever knows its name; and the next look on the house when the last one was no use
  if (path.startsWith(PANEL.report)) { if (!get1) return only('GET, HEAD'); const r = await P.report(path.slice(PANEL.report.length)); if (!r) return wrong('NOT_FOUND', 'no report stands under this address (they are kept for 30 days)', 404); const s = lookedDoc(r, base); return out(s, () => reportMd(s), () => reportPage(base, s, path), none); }
  if (path === PANEL.useless) { if (ctx.readOnly || req.method === 'HEAD') return json({ use: `${base}${PANEL.useless}?panel=<name>&why=<what was missing>` }, 200, { ...hdr, ...none }); const u = await sentOf(x), r = u.panel ? await P.useless(u.panel, u.why) : { bad: `GET ${base}${PANEL.useless}?panel=<name>&why=<what was missing>` }; return r.bad ? wrong('INVALID_ARGUMENT', r.bad, 409) : json(ticketDoc(r, base), 200, { ...hdr, ...none }); }
  if (!get1 && !(req.method === 'POST' && path !== PANEL.plan)) return only(path === PANEL.plan ? 'GET, HEAD' : 'GET, HEAD, POST');
  const a = await sentOf(x), wants = req.method !== 'HEAD' && !ctx.readOnly, priced = (d, why) => doorRequired(doorTerms(d, x.payCfg, { base }), { base, error: why, cors: CORS }), failed = async (e, page1) => { if (!e?.code || !e.status) throw e; return asPage && page1 ? html(await page1(`${say(e)}`), none, e.status) : wrong(e.code, say(e), e.status); };
  if (path === PANEL.plan) { if (!a.site && !a.url) return wrong('INVALID_ARGUMENT', `GET ${base}${PANEL.plan}?site=<domain> says which pages would be read, and what all of them cost`); if (!wants) return json({ path: PANEL.plan }, 200, { ...hdr, ...none }); const b = busy(); if (b) return b; try { return json(planDoc(await P.plan(a), base), 200, { ...hdr, ...none }); } catch (e) { return failed(e); } }
  const picking = path === PICKING, asked = picking ? !!(a.a && a.b) || Array.isArray(a.versions) : !!(a.url || a.page || a.target || a.text || a.html || a.panel || a.ticket), D = PANEL_DOORS.find((d) => d.id === (picking ? 'pick' : 'customers'));
  if (!asked || !wants) { if (picking) return asPage ? html(pickPage(base, null), long) : json({ use: `${base}/pick?a=<text>&b=<text>`, more: 'c to f for up to six versions; what, goal and who say what it is, what the reader should do and who he is', free: `${PANEL.free.pick} a day for one network, then ${base}${D.path} for ${(D.micro / 1e6).toFixed(2)} USD`, page: `${base}${PANEL.path}` }, 200, { ...hdr, ...long }); const s = await doc(); return out(s, () => panelMd(s), () => panelPage(base, s), long); }
  const slow = busy(); if (slow) return slow;
  // a ticket of ten looks: paid before, so nothing is asked here
  const ticket = a.ticket || req.headers.get('x-customers-ticket'); if (ticket && !picking) { try { const r = await P.byTicket(ticket, a); if (r.bad) return wrong('PERMISSION_DENIED', r.bad, 402, { ten_more: `${base}${PANEL.doors.ten.path}` }); return json({ ...lookedDoc(r.answer, base), ticket: { looks_left: r.left, of: r.of, until: r.until } }, 200, { ...hdr, ...none }); } catch (e) { return failed(e); } }
  if (a.panel && !picking) return priced(D, 'the second look of the same ten is part of the paid look');
  const may = await P.mayTaste(net, picking ? 'pick' : 'page'); if (!may.ok) return asPage ? html(picking ? pickPage(base, null, a) : await doc().then((s) => panelPage(base, s, { said: `${may.why[0].toUpperCase()}${may.why.slice(1)}. The next one costs ${picking ? 'one cent' : 'ten cents'}, see below.`, asked: a })), none, 402) : priced(D, `${may.why}; from here on it costs ${(D.micro / 1e6).toFixed(2)} USD`);
  try {
    if (picking) { const r = pickedDoc(await (await P.pick(a, { paid: false })).deliver(), base, may.left); return asPage ? html(pickPage(base, r, a)) : json(r, 200, { ...hdr, ...none }); }
    const r = tastedDoc(await P.taste(a), base, may.left); return asPage ? html(panelPage(base, await doc(), { result: r, asked: a })) : json(r, 200, { ...hdr, ...none });
  } catch (e) { await P.untaste(net, picking ? 'pick' : 'page'); return failed(e, async (m) => (picking ? pickPage(base, null, a) : panelPage(base, await doc(), { said: m, asked: a }))); }
}
// what a caller sent: words in the address, a JSON body, or the page itself as the body (curl --data-binary @index.html)
async function sentOf(x) { const type = String(x.req.headers.get('content-type') || ''); if (x.req.method !== 'POST' || !/^text\/(?:html|markdown|plain)\b/i.test(type)) return x.args(); const body = await x.req.text().catch(() => ''); return { ...Object.fromEntries(x.url.searchParams), [/html/i.test(type) ? 'html' : 'text']: body }; }
// the work behind the three doors that are sold; it is done before the payment is taken, and written down when it holds
async function looked(x, d, a) {
  const P = x.panel(), o = { paid: true, usd: d.micro / 1e6 };
  if (d.id === 'pick') { const r = await P.pick(a, o); return { deliver: async () => pickedDoc(await r.deliver(), x.base) }; }
  if (d.id === 'customers-ten') { if (!a.site && !a.url) return { deliver: async () => ticketDoc(await P.sell(o), x.base) }; const r = await P.site(a, o); return { deliver: async () => siteDoc(await r.deliver(), x.base) }; }
  const r = await P.page(a, o); return { deliver: async () => lookedDoc(await r.deliver(), x.base) };
}
const say = (e) => String(e?.message || e).replace(/\s*Nothing was charged\.\s*$/, '').replace(/\s+/g, ' ').trim().slice(0, 300);
// an order: what is wrong with it is said before its payment is taken; opened once the payment holds; taken back when the payment does not arrive. What the sea sees by itself at once comes along
async function order(x, d, a) {
  const S = x.swarm(), draft = await S.prepare(a), first = draft.target ? await x.firstLook(draft).catch(() => null) : null; let o = null;
  const back = async () => { if (o) await S.drop(o.id).catch(() => {}); };
  return { deliver: async (sale) => { o = await S.open({ ...draft, ...(first ? { extra: first } : {}) }, { size: d.size, sale: sale?.id || null, usd: d.micro / 1e6, own: !!sale?.own }); return orderedDoc(o, x.base); }, undo: back, lost: back };
}
const briefMd = (d) => [`# ${d.ask}`, '', d.state === 'open' ? `One cent for every valid answer, ${d.pays.places_left} places left, about ${d.about_minutes} minutes.` : d.closed, '', ...(d.look_at ? [`Look at: ${d.look_at}`, ''] : []), ...(d.text_to_read ? ['## The text', '', d.text_to_read, ''] : []), '## Hand it in', '', `POST ${d.hand_in.url} as JSON:`, '', ...Object.entries(d.hand_in.body).map(([k, v]) => `- ${k}: ${v}`), '', `Example: ${JSON.stringify(d.example)}`, '', `How it is checked: ${d.how_it_is_checked}.`, '', ...d.rules.map((r) => `- ${r}`), '', `Needed: ${d.needs}.`, '', d.notice, ''].join('\n');

// how all of it stands in the description of the interface; q and ok are the router's own helpers
export function smallApi(q, ok) {
  const pays = (d) => ({ 'x-payment-info': { price: { mode: 'fixed', currency: 'USD', amount: (d.micro / 1e6).toFixed(2) }, protocols: [{ x402: {} }, ...(d.micro >= CARD_LEAST ? [{ mpp: { method: 'stripe', intent: 'charge', currency: 'USD' } }] : [])] } }), paid = { 402: { description: 'the price and how to pay it (x402: header PAYMENT-REQUIRED, v2; the v1 body)' } };
  return {
    ...centApi(ok),
    ...Object.fromEntries(SWARM_DOORS.map((d) => [d.path, { get: { operationId: d.size === 'many' ? 'orderAgents' : 'askAgents', summary: d.what('', false), parameters: Object.entries(d.params).map(([k, p]) => q(k, p.says, !!p.required)), ...pays(d), responses: { ...ok('the address of the answers, as they come'), ...paid } } }])),
    ...Object.fromEntries(PANEL_DOORS.map((d) => { const said1 = { summary: d.what('', false), ...pays(d), responses: { ...ok(d.gives), ...paid } }; return [d.path, { get: { operationId: { customers: 'askTenCustomers', 'customers-ten': 'tenLooks', pick: 'pickAText' }[d.id], parameters: Object.entries(d.params).map(([k, p]) => q(k, p.says, !!p.required)), ...said1 } }]; })),
    [PANEL.path]: { get: { operationId: 'tasteTenCustomers', summary: `Ten simulated customers read a page, free ${PANEL.free.page} times a day: how many find what they have to know, what is missing, three of them in full. Without url it says how it works`, parameters: [q('url', 'the public https address of the page'), q('goal', 'the next step the page wants from a visitor'), q('ticket', 'a ticket of ten looks: then the whole answer')], responses: ok('the count, what is missing, three of the ten, and the call for the rest') } },
    [PICKING]: { get: { operationId: 'tastePick', summary: `Which of two texts wins with ten simulated customers, free ${PANEL.free.pick} times a day`, parameters: [q('a', 'the first text'), q('b', 'the second text'), q('what', 'what it is'), q('who', 'who reads it')], responses: ok('the votes, the reasons, or an honest "no difference"') } },
    [PANEL.plan]: { get: { operationId: 'planTenCustomers', summary: 'Which pages of a site belong together, how many there are and what it costs to have all of them read, before anybody pays', parameters: [q('site', 'the domain', true), q('match', 'only pages with this in their address')], responses: ok('the pages, the price, the first call') } },
    [CENTS.path]: { get: { operationId: 'whatACentBuys', summary: 'Everything here that costs between one cent and 99 cents, with the call and where the same is free to try', responses: ok('the shelf') } },
    [SWARM.work]: { get: { operationId: 'openCentWork', summary: 'The open work of this place itself: small tasks that pay one cent for every valid answer while places are left, handed in with one POST. No account', responses: ok('the tasks, how to hand in, when to look again') } },
    [`${SWARM.at}{task}`]: { get: { operationId: 'oneCentTask', summary: 'One task: what to look at, the fields of the answer, how it is checked', parameters: [{ name: 'task', in: 'path', required: true, schema: { type: 'string' } }], responses: ok('the brief') }, post: { operationId: 'handInAnswer', summary: 'Hand in an answer: checked at once, and one cent is written to the wallet in it when it counts', parameters: [{ name: 'task', in: 'path', required: true, schema: { type: 'string' } }], requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['wallet'], properties: { wallet: { type: 'string', pattern: '^0x[0-9a-fA-F]{40}$', description: 'your address on Base' } }, additionalProperties: true } } } }, responses: { 201: { description: 'counted: the cent is written to the wallet, and the next task' }, 422: { description: 'not counted, with the reason and what would make it count' }, 409: { description: 'every place is taken, or this wallet has an answer here' } } } },
    [`${SWARM.purse}{wallet}`]: { get: { operationId: 'centPurse', summary: 'What a wallet earned here with small work, and what was sent to it', parameters: [{ name: 'wallet', in: 'path', required: true, schema: { type: 'string', pattern: '^0x[0-9a-fA-F]{40}$' } }], responses: ok('counted answers, earned, sent') } },
  };
}
