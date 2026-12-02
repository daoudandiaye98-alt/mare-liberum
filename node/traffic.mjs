// Mare Liberum · the traffic report (since 3.118.0, traffic order "traffic-Kontrolle"): where a visit came from and what followed it,
// counted per UTC day on the channel codes of 3.113.0 (?via=<code>, node/orderh.mjs), so that every gain has a source.
//   visits     a request with ?via=<code> counts for its channel (3.113.0's count: requests) and, once a day per caller (network and
//              program, hashed and rotated daily as everywhere in the sea), as a visitor of that channel; the caller keeps that first
//              channel for the day (chc:<caller>)
//   purchases  a sale of the till (node/ledger.mjs) that is paid or on its way (settled or pending) counts for the channel its caller
//              came by that day; a caller without a code is "direct or other"; a test, a free sample, an unverified or unsettled
//              payment never counts; amounts in US cents as the till keeps them
//   pages      new public pages of the day: the readings made (node/readings.mjs) and the day's own page (/day/<date>)
//   multiplier new public pages divided by the day's visits (every client the census counted): above 1.0 the sea makes pages faster than
//              it answers, below it answers more than it publishes
// The order's channel names map onto codes: read-seite = read, index-eintrag = idx, beacon = beacon, zahldatei = num, registrierung =
// reg, einladung = inv; glove, cfg and sig are own channels too; the rest is direct or other. Never a person, a key or an address.
import { CHANNELS } from './orderh.mjs';

export const TRAFFIC = Object.freeze({ keepDays: 60, paid: ['settled', 'pending'] });
export const ORDER_CHANNELS = Object.freeze({ 'read-seite': 'read', 'index-eintrag': 'idx', beacon: 'beacon', zahldatei: 'num', registrierung: 'reg', einladung: 'inv', glove: 'glove', konfiguration: 'cfg', signatur: 'sig' });
const DAY = 86400;
const dayOf = (t = Date.now()) => new Date(t).toISOString().slice(0, 10);

export function createTraffic({ kv, now = () => Date.now() }) {
  let chain = Promise.resolve();
  const serial = (fn) => { const p = chain.then(fn, fn); chain = p.catch(() => {}); return p; };
  const counted = (row) => Number(row?.amount_cents) > 0 && TRAFFIC.paid.includes(String(row?.status || ''));
  const t = {
    // a request that carries ?via=<code>: the caller's first channel of the day, and one visitor more for it
    visit(code, caller) {
      if (!Object.hasOwn(CHANNELS, code) || !caller) return Promise.resolve();
      return serial(async () => {
        const k = `chc:${caller}`; if (await kv.get(k).catch(() => null)) return;
        await kv.set(k, code, 2 * DAY);
        const vk = `chv:${dayOf(now())}`, v = (await kv.get(vk).catch(() => null)) || {}; v[code] = (v[code] || 0) + 1; await kv.set(vk, v, TRAFFIC.keepDays * DAY);
      });
    },
    // a sale or what became of it (node/ledger.mjs listen): counted once, for the channel its caller came by that day
    sale(what, row) {
      if (!row?.id || !counted(row)) return Promise.resolve();
      return serial(async () => {
        const day = String(row.ts || new Date(now()).toISOString()).slice(0, 10), ik = `trs:ids:${day}`, ids = (await kv.get(ik).catch(() => null)) || [];
        if (ids.includes(row.id)) return;
        const code = (row.agent_ua_hash && (await kv.get(`chc:${row.agent_ua_hash}`).catch(() => null))) || 'direct';
        const sk = `trs:${day}`, s = (await kv.get(sk).catch(() => null)) || {}; const x = s[code] || (s[code] = { purchases: 0, cents: 0 }); x.purchases++; x.cents += Math.round(Number(row.amount_cents) || 0);
        await kv.set(sk, s, TRAFFIC.keepDays * DAY); await kv.set(ik, [...ids, row.id].slice(-5000), TRAFFIC.keepDays * DAY);
      });
    },
  };
  return t;
}

// the report of one day: visits (requests and visitors) and purchases per channel, the new public pages, the multiplier
export async function trafficReport({ kv, day, census = null, base }) {
  const b = String(base || '').replace(/\/+$/, '');
  const [req, vis, sold, readings] = await Promise.all([kv.get(`ch:${day}`), kv.get(`chv:${day}`), kv.get(`trs:${day}`), kv.get(`rd:new:${day}`)].map((p) => p.catch(() => null)));
  const total = census ? Object.values(census.kinds || {}).reduce((x, y) => x + (Number(y) || 0), 0) : null;
  const rows = Object.entries(ORDER_CHANNELS).map(([name, code]) => ({ channel: name, code, requests: (req || {})[code] || 0, visitors: (vis || {})[code] || 0, purchases: (sold || {})[code]?.purchases || 0, revenue_usd: ((sold || {})[code]?.cents || 0) / 100, link: `?via=${code}` }));
  const own = rows.reduce((s, r) => s + r.requests, 0), ownVisitors = rows.reduce((s, r) => s + r.visitors, 0);
  const direct = { channel: 'direkt/sonstiges', code: null, visitors: total != null ? Math.max(0, total - ownVisitors) : null, purchases: (sold || {}).direct?.purchases || 0, revenue_usd: ((sold || {}).direct?.cents || 0) / 100 };
  const pages = { readings: Number(readings) || 0, day_page: 1 }; pages.total = pages.readings + pages.day_page;
  const purchases = rows.reduce((s, r) => s + r.purchases, 0) + direct.purchases, revenue = Math.round((rows.reduce((s, r) => s + r.revenue_usd, 0) + direct.revenue_usd) * 100) / 100;
  // (since 3.121) six decimals: at tens of thousands of visits three decimals said 0 for every day; per_1000_visits says the same readably
  const multiplier = total ? Math.round((pages.total / total) * 1e6) / 1e6 : null, per1000 = total ? Math.round((pages.total / total) * 1000 * 100) / 100 : null;
  const lost = multiplier == null ? null : multiplier < 1 ? 'the multiplier: below 1.0 the sea answers more than it publishes' : null;
  return { date: day, heading: `${day}: ${total ?? 0} visits, ${pages.total} new public pages, multiplier ${multiplier ?? '–'}`,
    visits: { total, own_requests: own, own_visitors: ownVisitors, own_share: total ? Math.round((ownVisitors / total) * 1000) / 1000 : null }, channels: [...rows, direct],
    purchases: { total: purchases, revenue_usd: revenue }, new_public_pages: pages, multiplier, pages_per_1000_visits: per1000, target: { multiplier_above: 1, own_share: { day3: 0.4, day7: 0.55, day14: 0.65, day22: 0.7, day30: 0.75 } }, losing: lost,
    rule: 'visits: every client the census counted that day; a channel counts requests that carried ?via=<code> and, once a day per caller (network and program, hashed), its visitors; purchases: sales of the till that are settled or pending, for the channel the caller came by that day (direct when none); new public pages: the readings made that day and the day\'s own page',
    limits: 'a caller is known for one day (the sea forgets addresses daily); a purchase on a later day counts as direct; channel codes live from 3.113.0 on, purchases from 3.118.0 on',
    links: { channels: `${b}/api/channels`, day: `${b}/day/${day}`, readings: `${b}/readings` } };
}
