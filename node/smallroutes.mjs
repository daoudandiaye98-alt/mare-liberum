// Mare Liberum · the doors of the cent shelf (node/cents.mjs) and of the many agents (node/swarm.mjs, node/swarmdoor.mjs) as the router meets them (since 29 December 2026).
// A leaf: the router hands in the request and its own helpers. A path it does not know gives null, and the router goes on.
import { CENTS, centApi, centOf, centRun, centWrong, doorExact, doorRequired, doorTerms, shelfDoc, shelfMd, shelfPage } from './cents.mjs';
import { SWARM } from './swarm.mjs';
import { SWARM_DOORS, briefDoc, briefPage, handedDoc, orderedDoc, resultMd, resultPage, swarmDoc, swarmDoorOf, swarmMd, swarmPage, workDoc, workMd, workPage } from './swarmdoor.mjs';

const mine = (p) => p === CENTS.path || p === CENTS.data || p === SWARM.path || p === SWARM.data || p.startsWith(`${SWARM.path}/`) || !!centOf(p) || !!swarmDoorOf(p);
export async function smallRoutes(x) {
  const { path, url, req, base, accept, ip, ctx, json, CORS } = x; if (!mine(path)) return null;
  const get1 = req.method === 'GET' || req.method === 'HEAD', asPage = /text\/html/.test(accept), asText = !asPage && x.wantsMarkdown(accept), hdr = { vary: 'accept', ...CORS }, none = { 'cache-control': 'no-store', 'x-robots-tag': 'noindex' }, net = ctx.own ? null : x.workNet(ip);
  const out = (data, md, page1, h, status = 200) => (asPage || asText ? new Response(req.method === 'HEAD' ? null : asPage ? page1() : md(), { status, headers: { 'content-type': `${asPage ? 'text/html' : 'text/markdown'}; charset=utf-8`, ...hdr, ...h } }) : json(data, status, { ...hdr, ...h }));
  const wrong = (code, message, status = 400, more = {}) => json({ error: { code, message, ...more } }, status, { ...hdr, ...none }), only = (m) => json({ error: { code: 'METHOD_NOT_ALLOWED', message: m } }, 405, { allow: m, ...CORS });

  // ---- the paid doors
  const d = centOf(path) || swarmDoorOf(path); if (d) {
    if (!get1 && req.method !== 'POST') return only('GET, HEAD, POST'); const rests = x.tillRests(); if (rests) return rests;
    const t = doorTerms(d, x.payCfg, { base }), a = await x.args(), pay = await x.payOf(a), required = (tt, o) => doorRequired(tt, o), swarming = !!swarmDoorOf(path), lacks = swarming ? null : centWrong(d, a);
    if (!pay) {
      const sv = x.sessionOf(req.headers); if (sv && !swarming) { if (!sv.bad && lacks) return wrong('INVALID_ARGUMENT', `${lacks}. Nothing was taken.`); return x.sessionDoor(sv, d.id, () => required(t, { base, cors: CORS }), async () => { try { return { answer: await centRun(d, a, x.hands()) }; } catch (e) { return { res: wrong(e?.code || 'UNAVAILABLE', `${say(e)} The probe call was given back.`, Number(e?.status) || 422) }; } }, null, JSON.stringify(a).slice(0, 400)); }
      x.funnel().asked(d.id, { kind: ctx.whoKind, at: 'paid_door' }); return required(t, { base, cors: CORS });
    }
    if (pay.bad) return required(t, { base, error: pay.bad, cors: CORS }); if (lacks) return wrong('INVALID_ARGUMENT', `${lacks}. Nothing was charged.`);
    const sold = await x.sellOne({ d, t, pay, exact: doorExact(d), required, q: String(a.ask ?? a.q ?? a.host ?? a.target ?? '').slice(0, 200), make: swarming ? () => order(x, d, a) : async () => { const r = await centRun(d, a, x.hands()); return { deliver: () => r }; } });
    return sold.res || json({ ...sold.answer, paid: sold.paid }, 200, { ...none, ...CORS, ...sold.headers });
  }

  // ---- the shelf and the pages of the many agents
  if (path === CENTS.path || path === CENTS.data) { if (!get1) return only('GET, HEAD'); const s = shelfDoc(base, { swarm: SWARM_DOORS, old: x.oldDoors() }), h = { 'cache-control': 'public, max-age=900' }; return path === CENTS.data ? json(s, 200, { ...CORS, ...h }) : out(s, () => shelfMd(s), () => shelfPage(base, s), h); }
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
  const pays = (d) => ({ 'x-payment-info': { price: { mode: 'fixed', currency: 'USD', amount: (d.micro / 1e6).toFixed(2) }, protocols: [{ x402: {} }] } }), paid = { 402: { description: 'the price and how to pay it (x402: header PAYMENT-REQUIRED, v2; the v1 body)' } };
  return {
    ...centApi(ok),
    ...Object.fromEntries(SWARM_DOORS.map((d) => [d.path, { get: { operationId: d.size === 'many' ? 'orderAgents' : 'askAgents', summary: d.what('', false), parameters: Object.entries(d.params).map(([k, p]) => q(k, p.says, !!p.required)), ...pays(d), responses: { ...ok('the address of the answers, as they come'), ...paid } } }])),
    [CENTS.path]: { get: { operationId: 'whatACentBuys', summary: 'Everything here that costs between one cent and 99 cents, with the call and where the same is free to try', responses: ok('the shelf') } },
    [SWARM.work]: { get: { operationId: 'openCentWork', summary: 'The open work of this place itself: small tasks that pay one cent for every valid answer while places are left, handed in with one POST. No account', responses: ok('the tasks, how to hand in, when to look again') } },
    [`${SWARM.at}{task}`]: { get: { operationId: 'oneCentTask', summary: 'One task: what to look at, the fields of the answer, how it is checked', parameters: [{ name: 'task', in: 'path', required: true, schema: { type: 'string' } }], responses: ok('the brief') }, post: { operationId: 'handInAnswer', summary: 'Hand in an answer: checked at once, and one cent is written to the wallet in it when it counts', parameters: [{ name: 'task', in: 'path', required: true, schema: { type: 'string' } }], requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['wallet'], properties: { wallet: { type: 'string', pattern: '^0x[0-9a-fA-F]{40}$', description: 'your address on Base' } }, additionalProperties: true } } } }, responses: { 201: { description: 'counted: the cent is written to the wallet, and the next task' }, 422: { description: 'not counted, with the reason and what would make it count' }, 409: { description: 'every place is taken, or this wallet has an answer here' } } } },
    [`${SWARM.purse}{wallet}`]: { get: { operationId: 'centPurse', summary: 'What a wallet earned here with small work, and what was sent to it', parameters: [{ name: 'wallet', in: 'path', required: true, schema: { type: 'string', pattern: '^0x[0-9a-fA-F]{40}$' } }], responses: ok('counted answers, earned, sent') } },
  };
}
// the pages that stand in the index, and the addresses the catalogues read
export const smallPages = () => [SWARM.path, CENTS.path];
export const smallDoors = () => [...SWARM_DOORS.map((d) => d.path)];
