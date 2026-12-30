// Mare Liberum · the doors of the cent shelf (node/cents.mjs), of the many agents (node/swarm.mjs, node/swarmdoor.mjs) and of the ten simulated customers (node/panel.mjs,
// node/paneldoor.mjs) as the router meets them (since 29 December 2026).
// A leaf: the router hands in the request and its own helpers. A path it does not know gives null, and the router goes on.
import { CENTS, SHELF, centApi, centOf, centRun, centWrong, doorExact, doorRequired, doorTerms, shelfDoc, shelfMd, shelfPage } from './cents.mjs';
import { CARD_LEAST } from './cardsale.mjs';
import { SWARM } from './swarm.mjs';
import { PANEL } from './panel.mjs';
import { PANEL_DOORS, cardDoc, cardPage, lookedDoc, looksIn, panelDoc, panelDoorOf, panelMd, panelPage, pickPage, pickedDoc, planDoc, reportMd, reportPage, siteDoc, tastedDoc, ticketDoc, versusDoc, versusMd, versusPage } from './paneldoor.mjs';
import { ADVANCE, MICRO } from './nextcall.mjs';
import { KUNDEN, wordsOf } from './panelwords.mjs';
import { freeText, packText, pickText, wholeText, agentsText } from './customerdoor.mjs';
import { WATCH, leastOf, sameSays, verdict, watchDoc, watchMd, watchPage } from './watchdoor.mjs';
import { BUILDERS, buildersDoc, buildersMd, buildersPage } from './buildersdoor.mjs';
import { standingPaths, standingRoutes } from './standingroutes.mjs';
import { STANDING, orderable } from './standing.mjs';
import { frontdeskPaths, frontdeskRoutes } from './frontdeskroutes.mjs';
import { altPaths, altRoutes } from './altroutes.mjs';
import { tablePaths, tableRoutes } from './tableroutes.mjs';
import { LANGS } from './deskwords.mjs';
import { FRONTDESK } from './deskterms.mjs';
import { TRY, WIDE } from './wide.mjs';
import { clientsDoc, clientsMd, clientsPage } from './clientsdoor.mjs'; import { CLIENTS } from './fourthway.mjs';
import { STUDY, besideHtml, study, studyDoc, studyLine, studyMd, studyPage } from './pricingstudy.mjs';
import { SWARM_DOORS, briefDoc, briefPage, handedDoc, orderedDoc, resultMd, resultPage, swarmDoc, swarmDoorOf, swarmMd, swarmPage, waitDoc, waitMd, waitPage, workDoc, workMd, workPage, heardDoc, heardMd, heardPage } from './swarmdoor.mjs';
import { createHash } from 'node:crypto';

// every small door that is sold, in the order of the shelf: the lists of the router are made of this one
export const SMALL_DOORS = Object.freeze([...SHELF, ...SWARM_DOORS, ...PANEL_DOORS]);
const smallDoorOf = (p) => centOf(p) || swarmDoorOf(p) || panelDoorOf(p), PICKING = '/pick', PANELS = new Set([PANEL.path, KUNDEN.path, PANEL.data, PANEL.plan, PANEL.useless, PANEL.card, PANEL.run, PANEL.versus, WATCH.path, BUILDERS.path, CLIENTS.path, STUDY.path, STUDY.data, PICKING]), panelled = (p) => PANELS.has(p) || p.startsWith(PANEL.report);
const mine = (p) => p === CENTS.path || p === CENTS.data || p === SWARM.path || p === SWARM.data || p.startsWith(`${SWARM.path}/`) || panelled(p) || !!smallDoorOf(p);
export async function smallRoutes(x) {
  if (standingPaths(x.path)) return standingRoutes(x); if (frontdeskPaths(x.path)) return frontdeskRoutes(x); if (altPaths(x.path)) return altRoutes(x); if (tablePaths(x.path)) return tableRoutes(x); const { path, url, req, base, accept, ip, ctx, json, CORS } = x; if (!mine(path)) return null;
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
      const sv = looking ? keyIn(x, a) : x.sessionOf(req.headers); if (sv && looking) { const r = await byKey(x, d, a, sv); return r.res; }
      if (sv && !swarming) { if (!sv.bad && lacks) return wrong('INVALID_ARGUMENT', `${lacks}. Nothing was taken.`); return x.sessionDoor(sv, d.id, (s) => required(t, { base, cors: CORS, ...(s?.short ? { error: `an answer here takes ${s.short} bought calls, and the key holds ${s.left || 'none'}` } : {}) }), async () => { try { return { answer: await centRun(d, a, x.hands()) }; } catch (e) { return { res: wrong(e?.code || 'UNAVAILABLE', `${say(e)} The calls were given back.`, Number(e?.status) || 422) }; } }, null, JSON.stringify(a).slice(0, 400), d.units); }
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
    const byForm = path === SWARM.path && req.method === 'POST'; if (!get1 && !byForm) return only(path === SWARM.path ? 'GET, HEAD, POST' : 'GET, HEAD'); const b1 = byForm ? await swarmByCard(x, S, { asPage, none, hdr, wrong, net }) : null; if (b1?.res) return b1.res; const [l, days, own, free, hands] = await Promise.all([open(), S.numbers().catch(() => []), S.houseOrders().catch(() => []), S.freeLeft().catch(() => 0), S.hands().catch(() => 0)]), example = own.filter((o) => o.kind !== 'fact' && o.entries.filter((e) => e.ok).length >= 3).sort((a, b) => b.entries.length - a.entries.length)[0] || null, s = swarmDoc(base, { open: l, days, example, card: true, free, hands }), h = b1 ? none : { 'cache-control': 'public, max-age=60' };
    return path === SWARM.data ? json(s, 200, { ...CORS, ...h }) : out(s, () => swarmMd(s), () => swarmPage(base, s, { example: example ? S.resultOf(example, base) : null, card: true, free, ...(b1 ? { said: b1.said, asked: b1.asked } : { asked: { target: url.searchParams.get('target'), ask: url.searchParams.get('ask') } }) }), h, b1?.status || 200);
  }
  if (path === SWARM.results) { if (!get1) return only('GET, HEAD'); const s = heardDoc((await S.houseOrders().catch(() => [])).map((o) => S.resultOf(o, base)), base); const free = await S.freeLeft().catch(() => 0); return out(s, () => heardMd(s), () => heardPage(base, s, free), { 'cache-control': 'public, max-age=120' }); }
  if (path === SWARM.work) { if (!get1) return only('GET, HEAD'); const l = await open(), s = workDoc(l, base); return out(s, () => workMd(s), () => workPage(base, s), { 'cache-control': 'public, max-age=20' }); }
  if (path.startsWith(SWARM.at)) {
    const id = path.slice(SWARM.at.length), o = await S.orderOf(id); if (!o || o.state === 'dropped') return wrong('NOT_FOUND', 'there is no such task', 404, { open_tasks: `${base}${SWARM.work}` });
    if (get1) { const s = briefDoc(o, base, S.left(o)); return out(s, () => briefMd(s), () => briefPage(base, s, path), { 'cache-control': 'public, max-age=20', 'x-robots-tag': 'noindex' }); }
    if (req.method !== 'POST') return only('GET, HEAD, POST'); if (ctx.readOnly) return wrong('PERMISSION_DENIED', 'a crawler reads this page; the work is for whoever has a wallet', 403); const pace = x.pace(net); if (pace) return json({ error: { code: 'RESOURCE_EXHAUSTED', message: `at most ${pace.most} answers an hour from one network; come back in ${pace.minutes} minutes` } }, 429, { ...hdr, ...none, 'retry-after': String(pace.minutes * 60) });
    try { const a = await x.args(), r = await S.hand(id, a, { net }), next = r.counted || r.full || r.again || r.enough ? await S.next(a.wallet ?? a.address ?? a.pay_to, net, id).catch(() => null) : null; return json(handedDoc(r, r.enough ? null : next, base), r.counted ? 201 : r.enough ? 429 : r.full || r.again ? 409 : 422, { ...hdr, ...none }); } catch (e) { if (!e?.code || !e.status) throw e; return wrong(e.code, say(e), e.status); }
  }
  // an order that waits for its payment: whoever looks asks the till, and the agents begin with the same look (the next tide asks too)
  if (path.startsWith(SWARM.order)) { if (!get1) return only('GET, HEAD'); const t = path.slice(SWARM.order.length), c = ctx.readOnly || req.method === 'HEAD' ? await S.waitingOf(t) : await runCard(x, S, t); if (!c) return wrong('NOT_FOUND', 'no order waits under this address (they are kept for 30 days)', 404, { order: `${base}${SWARM.path}` }); if (c.order && asPage) return new Response(null, { status: 303, headers: { ...hdr, ...none, location: `${base}${SWARM.result}${c.order.token}` } }); const s = waitDoc(c, base); return out(s, () => waitMd(s), () => waitPage(base, s, path), none); }
  if (path.startsWith(SWARM.result)) { if (!get1) return only('GET, HEAD'); const o = await S.byToken(path.slice(SWARM.result.length)); if (!o || o.state === 'dropped') return wrong('NOT_FOUND', 'no result stands under this address', 404); const s = S.resultOf(o, base), free = o.house ? await S.freeLeft().catch(() => 0) : 0; return out(s, () => resultMd(s), () => resultPage(base, s, path, free), o.house ? { 'cache-control': 'public, max-age=60' } : none); }
  if (path.startsWith(SWARM.purse)) { if (!get1) return only('GET, HEAD'); const s = await S.purse(path.slice(SWARM.purse.length)); return s ? json({ format: 'mare.swarm-purse/1', ...s, open_work: `${base}${SWARM.work}` }, 200, { ...hdr, ...none }) : wrong('INVALID_ARGUMENT', `GET ${base}${SWARM.purse}<0x and 40 hex characters>`); }
  return wrong('NOT_FOUND', 'nothing stands here', 404, { start: `${base}${SWARM.path}`, work: `${base}${SWARM.work}` });
}
// ---- the ten simulated customers: what is free, what a ticket opens, and the page of it
async function panelRoutes(x, { get1, asPage, asText, hdr, none, net, out, wrong, only }) {
  const { path, req, base, ctx, json, CORS } = x, P = x.panel(), long = { 'cache-control': 'public, max-age=300' }, busy = () => { const p = x.pace(net); return p ? json({ error: { code: 'RESOURCE_EXHAUSTED', message: `that was fast: come back in ${p.minutes} minutes` } }, 429, { ...hdr, ...none, 'retry-after': String(p.minutes * 60) }) : null; };
  const doc = async () => panelDoc(base, { days: await P.numbers().catch(() => []) }), html = (body, h = none, status = 200) => new Response(req.method === 'HEAD' ? null : body, { status, headers: { 'content-type': 'text/html; charset=utf-8', ...hdr, ...h } });
  if (path === PANEL.data) return get1 ? json(await doc(), 200, { ...CORS, ...long }) : only('GET, HEAD');
  if (path === BUILDERS.path) { if (!get1) return only('GET, HEAD'); const s = buildersDoc(base); return out(s, () => buildersMd(s), () => buildersPage(base, s), long); }
  if (path === CLIENTS.path) { if (!get1) return only('GET, HEAD'); const s = clientsDoc(base); return out(s, () => clientsMd(s), () => clientsPage(base, s), long); }
  // what the pricing pages of well-known makers leave open (node/pricingstudy.mjs), as long as its numbers are here
  if (path === STUDY.path || path === STUDY.data) { if (!get1) return only('GET, HEAD'); if (!study()) return wrong('NOT_FOUND', 'there are no numbers here yet', 404, { start: `${base}${PANEL.path}` }); const s = studyDoc(base), h = { 'cache-control': 'public, max-age=3600' }; return path === STUDY.data ? json(s, 200, { ...CORS, ...h }) : out(s, () => studyMd(s), () => studyPage(base), h); }
  // the report of a panel at its own address, for whoever knows its name; and the next look on the house when the last one was no use
  if (path.startsWith(PANEL.report)) { if (!get1) return only('GET, HEAD'); const r = await P.report(path.slice(PANEL.report.length)); if (!r) return wrong('NOT_FOUND', 'no report stands under this address (they are kept for 30 days)', 404); const s = r.free ? tastedDoc(r, base, null, await triesLeft(x)) : lookedDoc(r, base); return out(s, () => reportMd(s), () => reportPage(base, s, path), none); }
  if (path === PANEL.useless) { if (ctx.readOnly || req.method === 'HEAD') return json({ use: `${base}${PANEL.useless}?panel=<name>&why=<what was missing>` }, 200, { ...hdr, ...none }); const u = await sentOf(x), r = u.panel ? await P.useless(u.panel, u.why) : { bad: `GET ${base}${PANEL.useless}?panel=<name>&why=<what was missing>` }; return r.bad ? wrong('INVALID_ARGUMENT', r.bad, 409) : json(ticketDoc(r, base), 200, { ...hdr, ...none }); }
  if (!get1 && !(req.method === 'POST' && path !== PANEL.plan)) return only(path === PANEL.plan ? 'GET, HEAD' : 'GET, HEAD, POST');
  if (path === PANEL.card) return byCard(x, { get1, asPage, hdr, none, html, wrong, only });
  if (path === PANEL.run) return byRun(x, { get1, hdr, none, wrong });
  if (path === WATCH.path) return byWatch(x, { get1, asPage, asText, hdr, none, out, wrong });
  // /de/kunden is the same front in German: the ten answer in it, and so do the page, the way to pay and the errors
  const a0 = await sentOf(x), a = path === KUNDEN.path && !a0.lang ? { ...a0, lang: 'de' } : a0, w = wordsOf(a.lang), wants = req.method !== 'HEAD' && !ctx.readOnly, mine = !!(a.url || a.page || a.target || a.text || a.html || a.panel || a.ticket), priced = (d, why) => doorRequired(doorTerms(d, x.payCfg, { base }), { base, error: why, cors: CORS }), failed = async (e, page1) => { if (!e?.code || !e.status) throw e; return asPage && page1 ? html(await page1(w.error(say(e))), none, e.status) : wrong(e.code, say(e), e.status); };
  if (path === PANEL.plan) { if (!a.site && !a.url) return wrong('INVALID_ARGUMENT', `GET ${base}${PANEL.plan}?site=<domain> says which pages would be read, and what all of them cost`); if (!wants) return json({ path: PANEL.plan }, 200, { ...hdr, ...none }); const b = busy(); if (b) return b; try { return json(planDoc(await P.plan(a), base), 200, { ...hdr, ...none }); } catch (e) { return failed(e); } }
  // your page or theirs (since 30 December 2026): the front of against=; with both pages it is the same look as at /customers
  if (path === PANEL.versus && !(mine && a.against && wants)) { const v = versusDoc(base), lack = wants && (mine || a.against) ? `${mine ? 'Name their page as well' : 'Name your page as well'}` : null; return lack && !asPage ? wrong('INVALID_ARGUMENT', `${lack}: GET ${base}${PANEL.path}?url=<your page>&against=<their page>`) : out(v, () => versusMd(v), () => versusPage(base, v, { asked: a, said: lack }), lack ? none : long); }
  if (a.against && !mine && wants && path === PANEL.path && !asPage) return wrong('INVALID_ARGUMENT', `against is the page yours is compared with; url names yours: GET ${base}${PANEL.path}?url=<your page>&against=<their page>`);
  const picking = path === PICKING, asked = picking ? !!(a.a && a.b) || Array.isArray(a.versions) : mine, D = PANEL_DOORS.find((d) => d.id === (picking ? 'pick' : 'customers'));
  if (!asked || !wants) { if (picking) return asPage ? html(pickPage(base, null), long) : json({ use: `${base}/pick?a=<text>&b=<text>`, more: 'c to f for up to six versions; what, goal and who say what it is, what the reader should do and who he is', free: `${PANEL.free.pick} a day for one network, then ${base}${D.path} for ${(D.micro / 1e6).toFixed(2)} USD`, page: `${base}${PANEL.path}` }, 200, { ...hdr, ...long }); const s = await doc(); return out(s, () => panelMd(s), () => panelPage(base, s, { lang: a.lang, beside: studyLine(a.lang === 'de' ? 'de' : 'en') }), long); }
  const slow = busy(); if (slow) return slow;
  // a key with bought calls: the page of whoever paid by card comes back here with it
  const sv = wants && !picking ? keyIn(x, a) : null; if (sv && (a.key || sv.bad || (await x.callsOn(sv)) >= D.units)) { const r = await byKey(x, D, a, sv); return asPage ? html(cardPage(base, { ...r, key: rawKey(x, a), asked: a }), none, r.look ? 200 : r.status) : r.res; }
  // a ticket of ten looks: paid before, so nothing is asked here
  const ticket = a.ticket || req.headers.get('x-customers-ticket'); if (ticket && !picking) { try { const r = await P.byTicket(ticket, a); if (r.bad) return wrong('PERMISSION_DENIED', r.bad, 402, { ten_more: `${base}${PANEL.doors.ten.path}` }); return json({ ...lookedDoc(r.answer, base), ticket: { looks_left: r.left, of: r.of, until: r.until } }, 200, { ...hdr, ...none }); } catch (e) { return failed(e); } }
  if (a.panel && !picking) return priced(D, 'the second look of the same ten is part of the paid look');
  const may = await P.mayTaste(net, picking ? 'pick' : 'page'); if (!may.ok) return asPage ? html(picking ? pickPage(base, null, a, `${cap(may.why)}. They start again at 00:00 UTC. A program with a wallet goes on for one cent each.`) : await doc().then((s) => panelPage(base, s, { said: w.lang === 'de' ? (/used up/.test(may.why) ? 'Die freien Blicke von heute sind für alle verbraucht. Um 00:00 UTC (1 Uhr deutscher Zeit) gibt es neue. Oder Sie machen sofort weiter:' : `Ihre ${PANEL.free.page} freien Blicke von heute sind verbraucht. Um 00:00 UTC (1 Uhr deutscher Zeit) gibt es neue. Oder Sie machen sofort weiter:`) : `${cap(may.why)}${/used up/.test(may.why) ? '' : ', and they are used'}. They start again at 00:00 UTC, or you go on at once:`, asked: a, over: true, lang: a.lang })), none, 402) : priced(D, `${may.why}; from here on it costs ${(D.micro / 1e6).toFixed(2)} USD`);
  try {
    if (picking) { const r = pickedDoc(await (await P.pick(a, { paid: false, via: viaOf(x), own: !!ctx.own })).deliver(), base, may.left); return asPage ? html(pickPage(base, r, a)) : json(r, 200, { ...hdr, ...none }); }
    const r = tastedDoc(await P.taste(a, { via: viaOf(x), own: !!ctx.own }), base, may.left, await triesLeft(x)); return asPage ? html(panelPage(base, await doc(), { result: r, asked: a, beside: besideHtml(), lang: a.lang })) : json(r, 200, { ...hdr, ...none });
  } catch (e) { await P.untaste(net, picking ? 'pick' : 'page'); return failed(e, async (m) => (picking ? pickPage(base, null, a, m) : panelPage(base, await doc(), { said: m, asked: a, lang: a.lang }))); }
}
// ---- a run of the sea's own actor on Apify (integrations/apify/landing-page-test, since 29 December 2026): its reports are paid there, one by one, so the whole look is handed over here. Which run asks
// is checked at Apify (node/fleet.mjs apifyRun); a look counts like ten pages of a run, and all of them together have a share of the day. What brought nothing is given back
async function byRun(x, { get1, hdr, none, wrong }) {
  const { req, base, json } = x, P = x.panel(), run = get1 ? null : await x.apify(req.headers.get('x-apify-run'));
  if (!run) return wrong('PERMISSION_DENIED', `this door is for runs of our actor on Apify, where a report is paid. For everybody else: ${base}${PANEL.path} (free), POST ${base}${PANEL.card} (by card) and ${base}${PANEL.doors.page.path} (USDC)`, 403);
  const share = run.seen ? 'runs' : 'unseen', may = run.pages + 10 > 1000 ? { ok: false, why: 'a run gets at most 100 reports' } : await P.mayTaste(null, share); if (!may.ok) return json({ error: { code: 'RESOURCE_EXHAUSTED', message: may.why } }, 429, { ...hdr, ...none, 'retry-after': '3600' });
  try { const r = await P.page(await sentOf(x), { paid: true, via: 'apify' }), s = await r.deliver(); run.pages += 10; return json(lookedDoc(s, base), 200, { ...hdr, ...none }); } catch (e) { await P.untaste(null, share); if (!e?.code || !e.status) throw e; return wrong(e.code, say(e), e.status); }
}
// ---- a call that may be repeated blindly, after every deploy or every morning (node/watchdoor.mjs): the same ten for this page and this key, nothing taken for a page that has not changed, 422 when
// fewer find it than were asked for
async function byWatch(x, { get1, asPage, asText, hdr, none, out, wrong }) {
  const { base, ctx, json } = x, d = PANEL_DOORS[0], P = x.panel(), { least: want, ...a } = await sentOf(x), named = !!(a.url || a.page || a.target);
  if (ctx.readOnly || x.req.method === 'HEAD' || (get1 && !named)) { const s = watchDoc(base); return out(s, () => watchMd(s), () => watchPage(base, s), { 'cache-control': 'public, max-age=300' }); }
  if (!named) return wrong('INVALID_ARGUMENT', 'url is the page the ten come back to; html or text may bring the version that is not online yet'); const least = leastOf(want); if (least === undefined) return wrong('INVALID_ARGUMENT', 'least is a number from 1 to 10, or last: never fewer than the last time');
  const sv = keyIn(x, a); if (!sv) return wrong('UNAUTHENTICATED', 'this call runs by itself, so it needs a key with bought calls: authorization: Bearer <key>', 401, { open_a_key: { method: 'POST', url: `${base}${PANEL.card}`, body: { url: a.url || a.page || a.target, ...(a.goal ? { goal: a.goal } : {}) }, gives: `the first report at once, the key, and the page where a person pays ${MICRO.usd} USD once for ten` }, with_a_wallet: `${base}${d.path}?url=<page>` });
  const last = sv.bad ? null : await P.lastOf(sv.h, a), slow = last ? x.pace(`watch:${sv.h}`) : null; if (slow) return json({ error: { code: 'RESOURCE_EXHAUSTED', message: `this key has looked ${slow.most} times in an hour: come back in ${slow.minutes} minutes` } }, 429, { ...hdr, ...none, 'retry-after': String(slow.minutes * 60) });
  const same = last ? await P.unmoved(last.panel, a).catch(() => null) : null, r = same ? { left: 0 } : await byKey(x, d, { ...a, ...(last ? { panel: last.panel } : {}) }, sv); if (!r.look && !same) return r.res;
  if (r.look) await P.keepLast(sv.h, a, r.look.panel); const look = r.look || lookedDoc(same, base), v = verdict(look.found, least, last?.found ?? null), left = looksIn(r.look ? r.left : await x.callsOn(sv)), says = same ? sameSays(look, v) : v.says, status = v.ok ? 200 : 422, h = { ...hdr, ...none };
  if (asPage || asText) return new Response(`**${says}** ${left} ${left === 1 ? 'look is' : 'looks are'} left on this key.${r.pay ? ` To be paid by a person: ${r.pay}` : ''}\n\n${reportMd(look)}`, { status, headers: { 'content-type': 'text/markdown; charset=utf-8', ...h } });
  return json({ ok: v.ok, ...(v.ok ? {} : { too_few: true }), watch: says, unchanged: !!same, least, ...(last ? { before: last.found } : {}), ...look, looks_left: left, ...(r.pay ? { pay_url: r.pay } : {}) }, status, h);
}
// ---- a key with bought calls pays as well (since 29 December 2026), so a person with a card can pay for an agent that holds no wallet: d.units of them for an answer (node/session.mjs take), given back
// when the work brings nothing. A key whose pack is not paid yet carries the first look, so many a day for everybody. → { res, status, look, refused, left, pay }
const rawKey = (x, a) => String((typeof a?.key === 'string' && a.key) || x.req.headers.get('x-sea-session') || /^\s*bearer\s+(mls_\S+)/i.exec(x.req.headers.get('authorization') || '')?.[1] || '').trim() || null;
const keyIn = (x, a) => { const k = rawKey(x, a); return k ? x.sessionOf(new Headers({ 'x-sea-session': k })) : null; };
async function byKey(x, d, a, sv) {
  const { base, json, CORS } = x, none = { 'cache-control': 'no-store', 'x-robots-tag': 'noindex' }, P = x.panel(), t = doorTerms(d, x.payCfg, { base }), lacking = !sv.bad && (await x.callsOn(sv)) < d.units; let pay = sv.bad ? null : await x.payPage(sv); if (lacking && pay && await x.recheck(sv)) pay = await x.payPage(sv);
  const paid = sv.bad ? false : await x.paidFor(sv); if (paid && !lacking) pay = null; const early = d.id === 'pick' ? 'firstpick' : 'first'; let first = false, look = null;
  const few = (s) => `an answer here takes ${d.units === 1 ? 'one bought call' : `${d.units.toLocaleString('en-US')} bought calls`}, ${s.left ? `${s.left} are left` : 'none is left'} on this key${pay ? `. Your person has not paid yet: ${pay}` : ''}`, { key: _, ...asked } = a;
  const res = await x.sessionDoor(sv, d.id, (s) => doorRequired(t, { base, cors: CORS, ...(s?.short ? { error: few(s) } : {}) }), async () => {
    try {
      if (!paid) { const may = await P.mayTaste(null, early); if (!may.ok) return { res: json({ error: { code: 'RESOURCE_EXHAUSTED', message: `${may.why}. The calls were given back.` }, ...(pay ? { pay_url: pay } : {}) }, 429, { ...CORS, ...none }) }; first = true; }
      const w = await looked(x, d, asked, paid ? d.units * MICRO.usd / MICRO.calls : 0, { first: !paid }); return { answer: await w.deliver() };
    } catch (e) { if (first) await P.untaste(null, early); if (!e?.status) console.error('mare_small', d.id, String(e?.message || e).slice(0, 200)); return { res: json({ error: { code: e?.code || 'UNAVAILABLE', message: `${e?.status ? say(e) : 'the work failed here.'} The calls were given back.` } }, Number(e?.status) || 502, { ...CORS, ...none }) }; }
  }, null, JSON.stringify(asked).slice(0, 400), d.units);
  const doc = await res.clone().json().catch(() => null), left = Number(res.headers.get('x-sea-session-left')) || 0; if (res.status !== 200 || !doc) return { res, status: res.status, look: null, refused: cap(String(doc?.error?.message || (typeof doc?.error === 'string' ? doc.error : '') || 'the key does not open this').split('. Your person has not paid yet')[0].replace(/\.$/, '')), left, pay };
  const { session, ...said } = doc; look = said; const n = looksIn(left);
  return { res: json({ ...said, session: { used: session?.used, left, looks_left: n, until: session?.until, ...(pay ? { pay_url: pay, then: `your person pays ${MICRO.usd} USD there once, by card, and the key goes on; unpaid, nothing is owed` } : n ? {} : { ten_more: `POST ${base}${PANEL.card} with this key` }) } }, 200, Object.fromEntries(res.headers)), status: 200, look, left, pay, session };
}
// how somebody came: by the MCP server, a person in a browser, the skill (from=skill in the address it names), or another program
const viaOf = (x) => (x.path.startsWith('/mcp/') ? 'mcp' : x.url.searchParams.get('from') === CLIENTS.from ? CLIENTS.from : /text\/html/.test(x.accept) ? 'page' : x.url.searchParams.get('from') === 'skill' ? 'skill' : 'program');
const cap = (t) => (t ? t[0].toUpperCase() + t.slice(1) : t);
// the pack a person pays by card (the small credit of the shop, by its payment link): one call opens the key, gives the first look at once and names the page to pay on. With a key that still has looks no
// second pack is opened
async function byCard(x, { get1, asPage, hdr, none, html, wrong, only }) {
  const { req, base, ctx, json, CORS } = x; if (get1) return json({ use: { method: 'POST', url: `${base}${PANEL.card}`, body: { url: '<page>', goal: '<next step>' } }, gives: cardDoc({ pay: '<the page to pay on>', left: 0 }, base).says, page: `${base}${PANEL.path}` }, 200, { ...hdr, 'cache-control': 'public, max-age=300' }); if (req.method !== 'POST') return only('GET, HEAD, POST');
  if (ctx.readOnly) return wrong('PERMISSION_DENIED', 'a crawler reads this page; the key is for whoever has a page to look at', 403); const o = await cardOrder(x, await sentOf(x)); if (o.res) return o.res;
  return asPage ? html(cardPage(base, o), none, 201) : json(cardDoc(o, base), 201, { ...none, ...CORS });
}
export async function cardOrder(x, a) {
  let raw = rawKey(x, a), sv = raw ? keyIn(x, a) : null, opened = null, pay = null, none = null; const d = PANEL_DOORS[0]; if (sv?.bad) return { res: x.json({ error: { code: 'UNAUTHENTICATED', message: sv.bad } }, 401, { ...x.CORS, 'cache-control': 'no-store' }) };
  if (sv && (await x.callsOn(sv)) < d.units && (pay = await x.payPage(sv)) && await x.recheck(sv)) pay = await x.payPage(sv);
  if (!sv || ((await x.callsOn(sv)) < d.units && !pay)) { const r = await x.order(raw); if (r.status !== 201 || !r.doc?.url) return { res: x.json(r.doc || { error: { code: 'UNAVAILABLE', message: 'no payment page could be opened. Nothing was charged.' } }, r.doc ? r.status : 503, { ...x.CORS, 'cache-control': 'no-store' }) }; pay = r.doc.url; if (!(r.doc.delivered_now?.calls >= d.units)) none = `A network gets ${ADVANCE.perNetDay} whole looks a day before payment, and they are used`; if (!x.ctx.own) await x.panel().opened(viaOf(x)).catch(() => {}); if (r.doc.key) { opened = r.doc.key; raw = opened; sv = x.sessionOf(new Headers({ 'x-sea-session': opened })); } }
  const asks = !!(a.url || a.page || a.target || a.text || a.html || a.panel), r = asks && sv && !none ? await byKey(x, d, a, sv) : { left: sv ? await x.callsOn(sv) : 0 };
  return { look: r.look || null, refused: r.look ? null : none || r.refused || null, left: r.left, pay: pay || r.pay || null, key: opened, ...(asks ? { asked: a } : {}) };
}
// the hands of the MCP door (node/customerdoor.mjs): a free look or, with a key, the whole one; a choice; the pack for a person. The key may stand in the call or in the headers of the client
export function customerHands(x) {
  const net = x.ctx.own ? null : x.workNet(x.ip), said = (e) => ({ error: `${say(e)}${/[.!?]$/.test(say(e)) ? '' : '.'}` }), wait = () => { const p = x.pace(net); return p ? { error: `That was fast. Come back in ${p.minutes} minutes.` } : null; };
  const keyed = async (d, a) => { const sv = keyIn(x, a); return sv && (a.key || sv.bad || (await x.callsOn(sv)) >= d.units) ? sv : null; }, none = 'more_looks gives your person a page to pay on (0.99 USD by card for ten whole reports, the first one before anything is paid).';
  return {
    async look(a0) {
      const slow = wait(); if (slow) return slow; const { same_ten: ten, versions: _, ...a1 } = a0, whole = /^cp/.test(String(ten || '')), a = { ...a1, ...(whole ? { panel: String(ten) } : ten ? { ten: String(ten) } : {}) }, d = PANEL_DOORS[0], sv = await keyed(d, a);
      if (sv) { const r = await byKey(x, d, a, sv); return r.look ? { text: wholeText(r.look, { looks: looksIn(r.left), pay: r.pay }) } : { error: `${r.refused}.${r.pay ? ` Your person has not paid yet: ${r.pay} (${MICRO.usd} USD once, by card).` : ''}` }; }
      if (whole) return { error: `The ten of a whole report come back with the key it was read with. Without one, leave same_ten out. ${none}` };
      const P = x.panel(), may = await P.mayTaste(net, 'page'); if (!may.ok) return { error: `${cap(may.why)}; they start again at 00:00 UTC. For more now, ${none}` };
      try { const r = await P.taste(a, { via: 'mcp', own: !!x.ctx.own }); return { text: freeText({ ...r, report: r.shown ? `${x.base}${PANEL.report}${r.shown}` : null, real_agents_free: !!r.page?.url && (await triesLeft(x)) > 0 }, may.left) }; } catch (e) { await P.untaste(net, 'page'); if (!e?.status) throw e; return said(e); }
    },
    async pick(a) {
      const slow = wait(); if (slow) return slow; const d = PANEL_DOORS.find((q) => q.id === 'pick'), sv = await keyed(d, a);
      if (sv) { const r = await byKey(x, d, a, sv); return r.look ? { text: pickText(r.look, null) } : { error: `${r.refused}.` }; }
      const P = x.panel(), may = await P.mayTaste(net, 'pick'); if (!may.ok) return { error: `${cap(may.why)}; they start again at 00:00 UTC. For more now, ${none}` };
      try { return { text: pickText(await (await P.pick(a, { paid: false, via: 'mcp', own: !!x.ctx.own })).deliver(), may.left) }; } catch (e) { await P.untaste(net, 'pick'); if (!e?.status) throw e; return said(e); }
    },
    async more(a) { const slow = wait(); if (slow) return slow; const o = await cardOrder(x, { ...(a.key ? { key: a.key } : {}) }); if (o.res) { const j = await o.res.json().catch(() => null); return { error: String(j?.error?.message || 'No payment page could be opened. Nothing was charged.') }; } return { text: packText({ ...o, looks: looksIn(o.left) }) }; },
    async agents(a) { const r = await (isFree(a) ? orderFree : orderByCard)(x, x.swarm(), { target: a.url, ask: a.ask, ...(a.key ? { key: a.key } : {}) }, net); return r.error ? { error: /[.!?]$/.test(r.error) ? r.error : `${r.error}.` } : { text: agentsText(r.s) }; },
  };
}
// what a caller sent: words in the address, a JSON body, the fields of a form, or the page itself as the body (curl --data-binary @index.html)
async function sentOf(x) { const type = String(x.req.headers.get('content-type') || ''); if (x.req.method === 'POST' && /^application\/x-www-form-urlencoded\b/i.test(type)) return Object.fromEntries([...x.url.searchParams, ...new URLSearchParams(await x.req.text().catch(() => ''))].filter(([, v]) => v.trim())); if (x.req.method !== 'POST' || !/^text\/(?:html|markdown|plain)\b/i.test(type)) return x.args(); const body = await x.req.text().catch(() => ''); return { ...Object.fromEntries(x.url.searchParams), [/html/i.test(type) ? 'html' : 'text']: body }; }
// the work behind the three doors that are sold; it is done before the payment is taken, and written down when it holds
async function looked(x, d, a, usd = d.micro / 1e6, more = {}) {
  const P = x.panel(), o = { paid: true, usd, via: viaOf(x), own: !!x.ctx.own, ...more };
  if (d.id === 'pick') { const r = await P.pick(a, o); return { deliver: async () => pickedDoc(await r.deliver(), x.base) }; }
  if (d.id === 'customers-ten') { if (!a.site && !a.url) return { deliver: async () => ticketDoc(await P.sell(o), x.base) }; const r = await P.site(a, o); return { deliver: async () => siteDoc(await r.deliver(), x.base) }; }
  const r = await P.page(a, o); return { deliver: async () => lookedDoc(await r.deliver(), x.base) };
}
const say = (e) => String(e?.message || e).replace(/\s*Nothing was charged\.\s*$/, '').replace(/\s+/g, ' ').trim().slice(0, 300);
// ---- the order of a person with a card (since 30 December 2026): the small pack of the shop pays for it, by the payment link that stands. What is wrong with the order is said before anybody pays. A key whose pack is
// paid already orders at once. → { res } or { said, asked, status } for the page
const markOf = (c) => createHash('sha256').update(`swarm-card|${c.token}`).digest('hex').slice(0, 12);
const tillOf = (x) => ({
  // the calls of an order that was cut off after they were taken are found again by its mark, so nobody pays twice and nobody waits for ever
  async paid(c) { const sv = { id: c.id, h: c.h }, ok = async () => !!(await x.calls.taken(c.h, markOf(c))) || ((await x.paidFor(sv)) && (await x.callsOn(sv)) >= SWARM.takes); return (await ok()) || ((await x.recheck(sv)) && ok()); },
  take: async (c) => (await x.calls.taken(c.h, markOf(c))) || x.calls.take(c.h, SWARM.takes, markOf(c)), back: (c, t) => x.calls.back(c.h, t), done: (c) => x.calls.done(c.h, markOf(c)),
});
async function runCard(x, S, token) { const c = await S.begin(token, tillOf(x)); if (c?.begun) alongside(x, S, c.begun); return c; }
async function orderByCard(x, S, a, net) {
  const no = (e, status = Number(e?.status) || 400) => ({ error: cap(say(e)), code: e?.code || 'UNAVAILABLE', status }), slow = x.pace(net); if (slow) return no({ code: 'RESOURCE_EXHAUSTED', message: `that was fast: come back in ${slow.minutes} minutes` }, 429);
  let draft, sv = keyIn(x, a), pay = null; if (sv?.bad) return no({ code: 'UNAUTHENTICATED', message: sv.bad }, 401); try { draft = await S.prepare(a); } catch (e) { if (!e?.status) throw e; return no(e); }
  if (!sv || !(await x.paidFor(sv)) || (await x.callsOn(sv)) < SWARM.takes) { const r = await x.order(rawKey(x, a), 'swarm'); if (r.status !== 201 || !r.doc?.url) return no({ code: r.doc?.error?.code || 'UNAVAILABLE', message: r.doc?.error?.message || 'no payment page could be opened. Nothing was charged.' }, r.doc ? r.status : 503); pay = r.doc.url; if (r.doc.key) sv = x.sessionOf(new Headers({ 'x-sea-session': r.doc.key })); }
  const c = await S.wait(draft, { id: sv.id, h: sv.h, pay, own: !!x.ctx.own }); return { s: waitDoc(pay ? c : (await runCard(x, S, c.token)) || c, x.base) };
}
const triesLeft = (x) => Promise.resolve().then(() => x.swarm().freeLeft()).catch(() => 0);
// ---- three agents for nothing (since 30 December 2026): once a day for a network, paid by the sea. The order goes out at once, and the way to its answers is the same as for a paid one
const isFree = (a) => a.free === true || /^(?:1|true|yes|on)$/i.test(String(a.free ?? ''));
async function orderFree(x, S, a, net) {
  const no = (e) => ({ error: cap(say(e)), code: e?.code || 'UNAVAILABLE', status: Number(e?.status) || 400 }), late = (message) => no({ code: 'RESOURCE_EXHAUSTED', status: 429, message }), slow = x.pace(net), own = !!x.ctx.own, who = own ? null : net; if (slow) return late(`that was fast: come back in ${slow.minutes} minutes`);
  const why = await S.noFree(who); if (why) return late(why); try { return { s: { ...orderedDoc(await S.free(await S.prepare(a), { net: who, own }), x.base), free: true } }; } catch (e) { if (!e?.status) throw e; return no(e); }
}
async function swarmByCard(x, S, { asPage, none, hdr, wrong, net }) {
  if (x.ctx.readOnly) return { res: wrong('PERMISSION_DENIED', 'a crawler reads this page; an order is for whoever wants to know something', 403) };
  const a = await sentOf(x), r = await (isFree(a) ? orderFree : orderByCard)(x, S, a, net); if (r.error) return asPage ? { said: r.error, asked: a, status: r.status } : { res: wrong(r.code, r.error, r.status) };
  return { res: asPage ? new Response(null, { status: 303, headers: { ...hdr, ...none, location: r.s.result || r.s.this_address } }) : x.json(r.s, 201, { ...none, ...x.CORS }) };
}
// what the sea sees by itself while the agents are on their way: the check of the site, and ten simulated customers on the page. A gift: it is counted nowhere, and an order never waits for it
function alongside(x, S, o) {
  if (!o?.target || o.house) return; const add = async (more) => { const cur = more ? await S.orderOf(o.id) : null; if (cur) await S.set(o.id, { extra: { ...(cur.extra || {}), ...more } }); };
  x.later((async () => { if (!o.extra) await add(await x.firstLook(o).catch(() => null)); if (o.kind !== 'page') return; const r = await (await x.panel().page({ url: o.target }, { paid: true, usd: 0, via: 'swarm', own: true })).deliver(); await add({ ten_simulated_customers: { says: r.says, found: r.found, of: r.of, report: `${x.base}${PANEL.report}${r.panel}` } }); })().catch((e) => console.error('mare_small', 'alongside', String(e?.message || e).slice(0, 160))));
}
// an order: what is wrong with it is said before its payment is taken; opened once the payment holds; taken back when the payment does not arrive. What the sea sees by itself at once comes along
async function order(x, d, a) {
  const S = x.swarm(), draft = await S.prepare(a), first = draft.target ? await x.firstLook(draft).catch(() => null) : null; let o = null;
  const back = async () => { if (o) await S.drop(o.id).catch(() => {}); };
  return { deliver: async (sale) => { o = await S.open({ ...draft, ...(first ? { extra: first } : {}) }, { size: d.size, sale: sale?.id || null, usd: d.micro / 1e6, own: !!sale?.own }); if (d.size === 'many') alongside(x, S, o); return orderedDoc(o, x.base); }, undo: back, lost: back };
}
const briefMd = (d) => [`# ${d.ask}`, '', d.state === 'open' ? `One cent for every valid answer, ${d.pays.places_left} places left, about ${d.about_minutes} minutes.` : d.closed, '', ...(d.look_at ? [`Look at: ${d.look_at}`, ''] : []), ...(d.text_to_read ? ['## The text', '', d.text_to_read, ''] : []), '## Hand it in', '', `POST ${d.hand_in.url} as JSON:`, '', ...Object.entries(d.hand_in.body).map(([k, v]) => `- ${k}: ${v}`), '', `Example: ${JSON.stringify(d.example)}`, '', `How it is checked: ${d.how_it_is_checked}.`, '', ...d.rules.map((r) => `- ${r}`), '', `Needed: ${d.needs}.`, '', d.notice, ''].join('\n');

// how all of it stands in the description of the interface; q and ok are the router's own helpers
export function smallApi(q, ok) {
  const ORDER_IN = { name: 'order', in: 'path', required: true, schema: { type: 'string', pattern: '^so_[a-z0-9]{16}$' } }, STANDING_DOORS = orderable(SHELF).map((d) => d.id);
  const pays = (d) => ({ 'x-payment-info': { price: { mode: 'fixed', currency: 'USD', amount: (d.micro / 1e6).toFixed(2) }, protocols: [{ x402: {} }, ...(d.micro >= CARD_LEAST ? [{ mpp: { method: 'stripe', intent: 'charge', currency: 'USD' } }] : [])] } }), paid = { 402: { description: 'the price and how to pay it (x402: header PAYMENT-REQUIRED, v2; the v1 body)' } };
  return {
    ...centApi(ok),
    ...Object.fromEntries(SWARM_DOORS.map((d) => [d.path, { get: { operationId: d.size === 'many' ? 'orderAgents' : 'askAgents', summary: d.what('', false), parameters: Object.entries(d.params).map(([k, p]) => q(k, p.says, !!p.required)), ...pays(d), responses: { ...ok('the address of the answers, as they come'), ...paid } } }])),
    ...Object.fromEntries(PANEL_DOORS.map((d) => { const said1 = { summary: d.what('', false), ...pays(d), responses: { ...ok(d.gives), ...paid } }; return [d.path, { get: { operationId: { customers: 'askTenCustomers', 'customers-ten': 'tenLooks', pick: 'pickAText' }[d.id], parameters: Object.entries(d.params).map(([k, p]) => q(k, p.says, !!p.required)), ...said1 } }]; })),
    [PANEL.path]: { get: { operationId: 'tasteTenCustomers', summary: `Ten simulated customers read a page, free ${PANEL.free.page} times a day: how many find what they have to know, what is missing, three of them in full. Without url it says how it works`, parameters: [q('url', 'the public https address of the page'), q('goal', 'the next step the page wants from a visitor'), q('against', 'another page, such as that of a competitor: the same ten read both, and you see who finds more where'), q('ticket', 'a ticket of ten looks: then the whole answer')], responses: ok('the count, what is missing, three of the ten, and the call for the rest') } },
    [PICKING]: { get: { operationId: 'tastePick', summary: `Which of two texts wins with ten simulated customers, free ${PANEL.free.pick} times a day`, parameters: [q('a', 'the first text'), q('b', 'the second text'), q('what', 'what it is'), q('who', 'who reads it')], responses: ok('the votes, the reasons, or an honest "no difference"') } },
    [PANEL.plan]: { get: { operationId: 'planTenCustomers', summary: 'Which pages of a site belong together, how many there are and what it costs to have all of them read, before anybody pays', parameters: [q('site', 'the domain', true), q('match', 'only pages with this in their address')], responses: ok('the pages, the price, the first call') } },
    [`${TRY.path}{door}`]: { get: { operationId: 'tryADoor', summary: `The whole answer of one door of the wide shelf, free, ${TRY.perNetDay} times a day: ${WIDE.map((d) => d.id).join(', ')}. The words of the door stand in the address, as at /x402/<door>`, parameters: [{ name: 'door', in: 'path', required: true, schema: { type: 'string', enum: WIDE.map((d) => d.id) } }], responses: ok('the answer of the door, and how it goes on without a limit') } },
    [STANDING.path]: { get: { operationId: 'standingOrders', summary: 'Work that does itself: what can be ordered, or, with a key, the orders of this key', responses: ok('the doors with examples, or the orders') }, post: { operationId: 'layDownAnOrder', summary: 'Lay a piece of work down once: done in a rhythm (every: 5m to 1w) and paid only when something is new, or at every event (every: event; the answer names one address to ring). Told to Slack, Discord, Teams, Google Chat, Telegram, ntfy, Zapier, Make, n8n or any https address. Needs a key with bought calls (authorization: Bearer <key>); without them 402 says how to buy some', 'x-key': true, requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['door'], properties: { door: { type: 'string', enum: STANDING_DOORS }, with: { type: 'object', description: 'the words of the door, as at /x402/<door>; for an event a field may name where it stands: {{invoice.vat_id}}' }, every: { type: 'string', description: '5m, 1h, 6h, 1d, 1w or event' }, tell: { type: 'string', description: 'the https address that hears of it' }, when: { type: 'string', enum: ['change', 'each'] }, until: { type: 'string', description: '30d (at most 365d) or a day' }, name: { type: 'string' } } } } } }, responses: { ...ok('the order'), 201: { description: 'the order, what stands there now, and what a hit costs' } } } },
    [`${STANDING.path}/{order}`]: { get: { operationId: 'readAnOrder', summary: 'One order of a key: how it stands and its last twenty hits; since= for the ones after a number, fmt=line for a scheduler (NO_REPLY when nothing is new)', 'x-key': true, parameters: [ORDER_IN], responses: ok('the order and its hits') }, post: { operationId: 'changeAnOrder', summary: 'Change every, tell, until, when or state (on, paused) of an order', 'x-key': true, parameters: [ORDER_IN], responses: ok('the order as it stands now') }, delete: { operationId: 'endAnOrder', summary: 'End an order at once; what was kept of it is gone', 'x-key': true, parameters: [ORDER_IN], responses: ok('ended') } },
    [`${STANDING.on}{token}`]: { post: { operationId: 'ringABell', summary: 'An event rings here: one piece of work with what the event brings, answered in the same call. The address is given once, when an order with every: event is laid down', parameters: [{ name: 'token', in: 'path', required: true, schema: { type: 'string' } }], responses: { ...ok('the answer of the door and what is left on the key'), 422: { description: 'the event holds not what the work needs, or it brought nothing: nothing is charged' } } } },
    [`${STANDING.rows}{door}`]: { post: { operationId: 'workThroughAList', summary: `Up to ${STANDING.rowsMost} rows in one call, as JSON {"rows":[{}]} or as a table (text/csv in and out): each row that brings something is paid from the bought calls of a key, the others cost nothing`, 'x-key': true, parameters: [{ name: 'door', in: 'path', required: true, schema: { type: 'string', enum: STANDING_DOORS } }], responses: ok('an answer for every row, and what was charged') } },
    [FRONTDESK.path]: { get: { operationId: 'frontDesk', summary: 'What the front desk is and what it costs: one line in a website, and its visitors get their questions answered out of it', responses: ok('the terms and how to begin') }, post: { operationId: 'setUpAFrontDesk', summary: `Set up a front desk for a website, at once and without an account: its pages are read, and the answer holds the line of code for its pages, a trial page and the address of the owner (shown once). ${FRONTDESK.usd} USD for a question of a visitor that was settled, the first ${FRONTDESK.free} of every site free, nothing else`, requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['site'], properties: { site: { type: 'string', description: 'the public address of the website' }, name: { type: 'string', maxLength: 60, description: 'how the business is called in the panel' }, tell: { type: 'string', description: 'where messages of visitors for a person go: a webhook address of Slack, Discord, Teams, Google Chat, Telegram, ntfy, Zapier, Make, n8n, or any https address' }, lang: { type: 'string', enum: LANGS, description: 'the language of the window; else that of the page' }, color: { type: 'string', pattern: '^#[0-9a-fA-F]{6}$' }, cap: { type: 'integer', minimum: 1, maximum: FRONTDESK.capMost, description: 'at most so many paid cases a day' } } }, example: { site: 'https://example.com' } } } }, responses: { ...ok('the desk'), 201: { description: 'the desk: line, trial_page, yours, price' }, 422: { description: 'no public address' } } } },
    [`${FRONTDESK.path}/{desk}/cases`]: { get: { operationId: 'readTheFrontDesk', summary: 'What visitors asked in the last 30 days, what was answered from where, what was paid and why, and what the site does not say. Needs the token of the owner', parameters: [{ name: 'desk', in: 'path', required: true, schema: { type: 'string', pattern: '^fd_[a-z2-9]{14}$' } }, { name: 't', in: 'query', required: true, schema: { type: 'string' }, description: 'the token of the owner' }], responses: ok('the desk and its cases') } },
    [CENTS.path]: { get: { operationId: 'whatACentBuys', summary: 'Everything here that costs between one cent and 99 cents, with the call and where the same is free to try', responses: ok('the shelf') } },
    [SWARM.path]: { post: { operationId: 'sendAgents', summary: `AI agents of strangers open a public page themselves and say what they found, each with the words it means. free: true sends ${SWARM.free.places} for nothing, once a day for one network; without it the answer is a page on which a person pays for ${SWARM.sizes.many.places}`, requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['target'], properties: { target: { type: 'string', format: 'uri', description: 'the public https address they shall look at' }, ask: { type: 'string', maxLength: SWARM.askMax, description: 'what they shall find out; left out, they come as newcomers' }, free: { type: 'boolean', description: `true: ${SWARM.free.places} agents at once, for nothing` } } } } } }, responses: { 201: { description: 'the address where the answers will stand, and for a paid order the payment page' }, 429: { description: 'the free try of today is used' } } } },
    [SWARM.work]: { get: { operationId: 'openCentWork', summary: 'The open work of this place itself: small tasks that pay one cent for every valid answer while places are left, handed in with one POST. No account', responses: ok('the tasks, how to hand in, when to look again') } },
    [`${SWARM.at}{task}`]: { get: { operationId: 'oneCentTask', summary: 'One task: what to look at, the fields of the answer, how it is checked', parameters: [{ name: 'task', in: 'path', required: true, schema: { type: 'string' } }], responses: ok('the brief') }, post: { operationId: 'handInAnswer', summary: 'Hand in an answer: checked at once, and one cent is written to the wallet in it when it counts', parameters: [{ name: 'task', in: 'path', required: true, schema: { type: 'string' } }], requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['wallet'], properties: { wallet: { type: 'string', pattern: '^0x[0-9a-fA-F]{40}$', description: 'your address on Base' } }, additionalProperties: true } } } }, responses: { 201: { description: 'counted: the cent is written to the wallet, and the next task' }, 422: { description: 'not counted, with the reason and what would make it count' }, 409: { description: 'every place is taken, or this wallet has an answer here' } } } },
    [`${SWARM.purse}{wallet}`]: { get: { operationId: 'centPurse', summary: 'What a wallet earned here with small work, and what was sent to it', parameters: [{ name: 'wallet', in: 'path', required: true, schema: { type: 'string', pattern: '^0x[0-9a-fA-F]{40}$' } }], responses: ok('counted answers, earned, sent') } },
  };
}
