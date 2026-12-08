// Mare Liberum · the step to the store (since 3.128, "Der Kaufschritt"). On 3 Dec 2026 people opened the price check from the buy
// pages 53 times before six in the morning (GET /deal, today.people.opened_by_people) and nobody could say what they did next: the
// page showed the stores, but a click on a store's link leaves the sea, and nothing counted it. Now the page for people carries one
// button on top to the cheapest store checked (node/dealpage.mjs), and a click on any store link of that page tells the sea the
// store's host, once, by a beacon (POST /out). The link itself stays the store's own: no redirect, no parameter added.
//   who      a person's browser on the sea's own deal page: a browser by its name that names no driver, a same-origin beacon
//            (sec-fetch-site same-origin, no navigation, no document), its Origin the sea's own and its Referer the page /deal;
//            the sea's own calls, crawlers, programs and driven browsers count nowhere
//   what     only the door (deal), the store's host, whether the click was the button on top, and the place of the link in the
//            page's list; never the address, the client string, the product page, the query or anything about the person
//   once     a click counts once per network (an IPv4 address or an IPv6 /64), store and UTC day, held in memory as an HMAC
//            under a key the process draws for itself and never writes down
//   kept     counts of a day (out:day:<YYYY-MM-DD>, nine days): clicks, clicks on the button on top, other clicks, and clicks
//            by store host (at most DEAL_OUT.hosts hosts a day)
//   shown    GET /deal, today.people.to_store, and /funnel.json, field to_store (today, the last seven days, one line)
//   buy      (since 3.133) the buy pages (/buy/<need>) send the same beacon with the door buy from their own address, and say
//            whether the link was a checkout link (node/buystep.mjs); counted by the same rule, apart by door (from.deal,
//            from.buy) and by kind (checkout); a beacon's door must be the page it came from
//   verdict  (since 3.156) the price check page also sends the word of its verdict (cheaper-elsewhere, lowest-found …), one of
//            a fixed list, and a click on the page checked itself (place 0) is counted apart: today.by_verdict and
//            today.page_checked say whether people go to a store after a check, and to which one, by what the check found
// This module imports only the network key of the guard; nothing leads to the flow or to the commission.
import { createHmac, randomBytes } from 'node:crypto';
import { netKey } from './guard.mjs';

export const DEAL_OUT = Object.freeze({
  path: '/out',
  doors: Object.freeze(['deal', 'buy']),
  // (since 3.133) the address of a buy page, the only page the door buy may come from
  buyPage: /^\/buy\/[a-z0-9-]{2,80}\/?$/,
  // the place of a link in the page's list: 0 is the page checked itself, 1 the first other store …
  maxRank: 50,
  // at most this many store hosts are kept a day, and a line names the busiest few
  hosts: 200,
  lineMax: 5,
  body: 400,
  keepSeconds: 9 * 86400,
  days: 7,
  // at most this many network clicks a day are held in memory; past that no more clicks are counted that day
  limit: 50000,
  // (since 3.156) the words of a check's verdict a beacon of the price check page may name (node/deal.mjs); any other word is dropped
  words: Object.freeze(['cheaper-elsewhere', 'lowest-found', 'offers-found', 'no-comparison', 'nothing-to-compare']),
});

export const DEAL_OUT_RULE = 'A click on a store link of the price check page for people (GET /deal?url=… opened in a browser) or of a buy page (/buy/<need>, since 3.133) is counted by the store\'s host, the page it came from, whether it was the button on top or a checkout link, the word of the check\'s verdict (since 3.156), and the UTC day: once per network, page kind, store and day, sent by the page itself as a beacon to POST /out. The link is the store\'s own and unchanged, no redirect; the address, the product page and anything about the person are never kept.';

const HOST = /^(?=.{3,120}$)[a-z0-9](?:[a-z0-9-]{0,62}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,62}[a-z0-9])?)+$/;

// Whether a request is the beacon of the sea's own deal page in a person's browser. m: { kind, driven, own, readOnly, site,
// mode, dest, origin, self (the sea's own origin), referer }
export function outFromPage(m) {
  if (!m || m.own || m.readOnly || m.kind !== 'browser' || m.driven) return false;
  if (m.site !== 'same-origin' || !['no-cors', 'cors', 'same-origin'].includes(m.mode) || (m.dest && m.dest !== 'empty')) return false;
  let ref = null; try { ref = m.referer ? new URL(String(m.referer)) : null; } catch { ref = null; }
  return !!m.self && m.origin === m.self && !!ref && ref.origin === m.self && /^\/deal\/?$/.test(ref.pathname);
}

// (since 3.133) the same beacon from a buy page: the same rule, with a buy page of the sea as its Referer instead of /deal
export function outFromBuy(m) {
  let ref = null; try { ref = m?.referer ? new URL(String(m.referer)) : null; } catch { ref = null; }
  if (!ref || !DEAL_OUT.buyPage.test(ref.pathname)) return false;
  return outFromPage({ ...m, referer: `${ref.origin}/deal` });
}
// the rule of a beacon's door: a door must be the page it came from
const fromItsPage = (m, door) => (door === 'buy' ? outFromBuy(m) : outFromPage(m));

// What a beacon says, read strictly: { door, host, rank, top } or null. A host is a store's host name (lower case, without www.).
export function outOf(text) {
  const s = String(text ?? '');
  if (!s || s.length > DEAL_OUT.body) return null;
  let o = null; try { o = JSON.parse(s); } catch { return null; }
  if (!o || typeof o !== 'object' || Array.isArray(o)) return null;
  const door = String(o.door || ''), host = String(o.host || '').toLowerCase().replace(/^www\./, ''), rank = Number(o.rank);
  if (!DEAL_OUT.doors.includes(door) || !HOST.test(host) || !Number.isInteger(rank) || rank < 0 || rank > DEAL_OUT.maxRank) return null;
  // (since 3.156) the verdict's word only from the fixed list and only from the price check page; anything else is no word
  const word = door === 'deal' && DEAL_OUT.words.includes(o.word) ? o.word : null;
  return { door, host, rank, top: o.top === true, checkout: o.kind === 'checkout', word };
}

const blank = () => ({ clicks: 0, top: 0, other: 0, deal: 0, buy: 0, checkout: 0, page: 0, words: {}, hosts: {} });
const mergeDay = (a, b) => {
  const o = blank();
  for (const src of [a, b]) {
    if (!src || typeof src !== 'object') continue;
    o.clicks += Number(src.clicks) || 0; o.top += Number(src.top) || 0; o.other += Number(src.other) || 0;
    // a day kept before 3.133 knew only the price check page: its clicks count as clicks from there
    o.deal += src.deal == null && src.buy == null ? Number(src.clicks) || 0 : Number(src.deal) || 0; o.buy += Number(src.buy) || 0; o.checkout += Number(src.checkout) || 0;
    o.page += Number(src.page) || 0;
    for (const [w, n] of Object.entries(src.words || {})) if (DEAL_OUT.words.includes(w) && Number(n) > 0) o.words[w] = (o.words[w] || 0) + Number(n);
    for (const [h, n] of Object.entries(src.hosts || {})) if (HOST.test(h) && Number(n) > 0 && (h in o.hosts || Object.keys(o.hosts).length < DEAL_OUT.hosts)) o.hosts[h] = (o.hosts[h] || 0) + Number(n);
  }
  return o;
};
const busiest = (hosts, n) => Object.entries(hosts || {}).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, n).map(([host, clicks]) => ({ host, clicks }));

// The one line a person and the Lotse read.
export function outLine(day) {
  const d = mergeDay(day), top = busiest(d.hosts, DEAL_OUT.lineMax);
  return `People who opened a store from the price check page or a buy page today: ${d.clicks} (the button on top ${d.top}, other store links ${d.other}; from price checks ${d.deal}, from buy pages ${d.buy}, checkout links ${d.checkout})${top.length ? `; by store: ${top.map((x) => `${x.host} ${x.clicks}`).join(', ')}` : ''}.`;
}

// The counter of one node. kv: the node's store; now: the clock (ISO); key: the HMAC key for the networks of a day.
export function createDealOut(kv, { now = () => new Date().toISOString(), key = randomBytes(32), limit = DEAL_OUT.limit } = {}) {
  let day0 = '', held = new Set(), pend = {}, chain = Promise.resolve();
  const dayKey = (d) => `out:day:${d}`;
  const flush = () => (chain = chain.then(async () => {
    const snap = pend; pend = {};
    for (const [d, b] of Object.entries(snap)) {
      try { await kv.set(dayKey(d), mergeDay(await kv.get(dayKey(d)), b), DEAL_OUT.keepSeconds); } catch { pend[d] = mergeDay(pend[d], b); }
    }
  }).catch(() => {}));
  return {
    // m: what outFromPage reads and the address (ip); o: what outOf read from the beacon
    count(m, o) {
      if (!kv || !o || !fromItsPage(m, o.door)) return false;
      const d = now().slice(0, 10);
      if (d !== day0) { day0 = d; held = new Set(); }
      const h = createHmac('sha256', key).update(`${d}|${netKey(m.ip)}|${o.door}|${o.host}`).digest('base64url').slice(0, 22);
      if (held.has(h) || held.size >= limit) return false;
      held.add(h);
      const b = (pend[d] ||= blank());
      b.clicks += 1; if (o.top) b.top += 1; else b.other += 1;
      if (o.door === 'buy') b.buy += 1; else b.deal += 1;
      if (o.checkout) b.checkout += 1;
      // (since 3.156) the verdict the click followed, and a click on the page checked itself (place 0 of the price check page)
      if (o.word) b.words[o.word] = (b.words[o.word] || 0) + 1;
      if (o.door === 'deal' && o.rank === 0) b.page += 1;
      b.hosts[o.host] = (b.hosts[o.host] || 0) + 1;
      flush();
      return true;
    },
    settle: () => chain,
    async stats() {
      await chain;
      const today = now().slice(0, 10), days = Array.from({ length: DEAL_OUT.days }, (_, i) => new Date(Date.parse(today) - i * 86400e3).toISOString().slice(0, 10));
      const got = await Promise.all(days.map((d) => Promise.resolve(kv?.get(dayKey(d))).catch(() => null)));
      const per = days.map((d, i) => mergeDay(got[i], pend[d]));
      return {
        today: { clicks: per[0].clicks, first_offer: per[0].top, other: per[0].other, from: { deal: per[0].deal, buy: per[0].buy }, checkout: per[0].checkout, page_checked: per[0].page, by_verdict: { ...per[0].words }, stores: busiest(per[0].hosts, 10) },
        last_7_days: { clicks: per.reduce((s, x) => s + x.clicks, 0), days: days.map((d, i) => ({ day: d, clicks: per[i].clicks })) },
        line: outLine(per[0]), rule: DEAL_OUT_RULE,
      };
    },
    // what GET /deal adds to today.people
    async today() { const s = await this.stats(); return { ...s.today, line: s.line }; },
    // (since 3.135, "Der Kreislauf") the stores people chose over the last seven days, host → clicks (www. dropped): the search
    // lifts them a little (node/flow.mjs, lifts). Counts only, by the same rule; nothing about a person
    async chosen() {
      await chain;
      const today = now().slice(0, 10), out = {};
      for (let i = 0; i < DEAL_OUT.days; i++) {
        const d = new Date(Date.parse(today) - i * 86400e3).toISOString().slice(0, 10);
        const b = mergeDay(await Promise.resolve(kv?.get(dayKey(d))).catch(() => null), pend[d]);
        for (const [h, n] of Object.entries(b.hosts || {})) { const k = h.replace(/^www\./, ''); out[k] = (out[k] || 0) + Number(n || 0); }
      }
      return out;
    },
  };
}
const INST = new WeakMap();
export const dealOutOf = (kv) => { if (!kv) return null; let a = INST.get(kv); if (!a) INST.set(kv, (a = createDealOut(kv))); return a; };
