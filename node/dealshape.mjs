// Mare Liberum · who opens the price check (since 3.130, Bauliste 50, "Wer öffnet die Prüfseite?"). On 3 Dec 2026 the price check
// page for people was opened 59 times before eight in the morning, 53 times from the buy pages, mostly once per network, in the
// American evening, with no arrival from an answer, and once eight checks of one buy page's links in five minutes. Some of these
// "people" are most likely agents in real browsers: ChatGPT Atlas looks like Chrome and carries no token of its own, ChatGPT agent
// signs its requests (Signature-Agent), a cloud browser drives a list. Whether the sea builds first for people (the page in their
// language) or for agents in browsers (the button they can read) depends on who it is. Now the sea counts, openly, how many
// openings and store clicks carry the marks of an agent's browser, and shows everyone the same page.
//   when     each opening of the price check that the next step counts in checks (GET /deal?url=… in a person's browser,
//            node/onward.mjs), and each store click the beacon counts (POST /out, node/dealout.mjs)
//   marks    signed: the request names a Signature-Agent (its name from a fixed list, else other); no_client_hints: a Chrome
//            client string without sec-ch-ua, which Chrome itself always sends over https; no_referer: no Referer at all;
//            series: one of three or more openings from one network within ten minutes; hours_utc: the hour of the opening
//   kept     counts of a day only (shape:day:<YYYY-MM-DD>, nine days); never a header, an address, a client string or a page.
//            A network of a series is held in memory as an HMAC under a key the process draws for itself and never writes down
//   same     the page itself is the same for everyone: a mark changes no byte of what is answered
//   shown    GET /deal, today.people.shape, and /funnel.json, field deal_shape (today, one line, the rule)
// This module imports only the network key of the guard; nothing leads to the flow or to the commission.
import { createHmac, randomBytes } from 'node:crypto';
import { netKey } from './guard.mjs';

export const DEAL_SHAPE = Object.freeze({
  // the names a Signature-Agent may carry, by the host it names; any other host counts as other
  signers: Object.freeze({ 'chatgpt.com': 'chatgpt-agent' }),
  other: 'other',
  seriesOf: 3,
  seriesMs: 10 * 60_000,
  keepSeconds: 9 * 86400,
  // at most this many networks a day are held in memory for the series; past that no more series are found that day
  limit: 50000,
});

export const DEAL_SHAPE_RULE = 'Each opening of the price check page that a person\'s browser makes (GET /deal?url=…, counted in today.people.opened_by_people) and each store click from it (POST /out) is counted by its marks only: signed (a Signature-Agent header, named from a fixed list), no client hints (a Chrome client string without sec-ch-ua), no referrer, in a series (three or more openings from one network within ten minutes) and the UTC hour. Everyone gets the same page; no header, address, client string or page is kept.';

// The name a Signature-Agent header gives (a quoted https origin, as Cloudflare's Web Bot Auth writes it): a name from the fixed
// list, other for any other value, null when there is none.
export function signerOf(v) {
  const s = String(v ?? '').trim().replace(/^"|"$/g, '');
  if (!s) return null;
  let host = ''; try { host = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`).hostname.toLowerCase().replace(/^www\./, ''); } catch { host = ''; }
  return DEAL_SHAPE.signers[host] || DEAL_SHAPE.other;
}

// The marks of one request: h(k) reads a header (lower-case name); { signed, noHints, noReferer }
export function marksOf(h) {
  const ua = String(h('user-agent') || '');
  const chrome = /\bChrome\/\d/.test(ua) && !/\b(?:Firefox|FxiOS|CriOS)\//.test(ua);
  return { signed: signerOf(h('signature-agent')), noHints: chrome && !String(h('sec-ch-ua') || '').trim(), noReferer: !String(h('referer') || '').trim() };
}

const blank = () => ({ openings: 0, signed: {}, no_client_hints: 0, no_referer: 0, series: 0, hours_utc: Array(24).fill(0), clicks: { total: 0, signed: 0, no_client_hints: 0 } });
const num = (v) => (Number(v) > 0 ? Number(v) : 0);
const mergeDay = (a, b) => {
  const o = blank();
  for (const src of [a, b]) {
    if (!src || typeof src !== 'object') continue;
    o.openings += num(src.openings); o.no_client_hints += num(src.no_client_hints); o.no_referer += num(src.no_referer); o.series += num(src.series);
    for (const [k, n] of Object.entries(src.signed || {})) if ((Object.values(DEAL_SHAPE.signers).includes(k) || k === DEAL_SHAPE.other) && num(n)) o.signed[k] = (o.signed[k] || 0) + num(n);
    if (Array.isArray(src.hours_utc)) for (let i = 0; i < 24; i++) o.hours_utc[i] += num(src.hours_utc[i]);
    o.clicks.total += num(src.clicks?.total); o.clicks.signed += num(src.clicks?.signed); o.clicks.no_client_hints += num(src.clicks?.no_client_hints);
  }
  return o;
};
const signedSum = (d) => Object.values(d.signed || {}).reduce((s, n) => s + num(n), 0);

// The one line a person and the Lotse read.
export function shapeLine(day) {
  const d = mergeDay(day);
  return `Of ${d.openings} openings of the price check page today: ${signedSum(d)} signed agents, ${d.no_client_hints} without client hints, ${d.series} in series of ${DEAL_SHAPE.seriesOf} or more from one network, ${d.no_referer} with no referrer. Store clicks: ${d.clicks.total} (${d.clicks.signed} signed, ${d.clicks.no_client_hints} without client hints).`;
}

// What a day shows: the counts, the signed by name, the hours, one line.
export const shapeView = (day) => { const d = mergeDay(day); return { openings: d.openings, signed: { total: signedSum(d), by_name: d.signed }, no_client_hints: d.no_client_hints, no_referer: d.no_referer, series: d.series, hours_utc: d.hours_utc, clicks: d.clicks, line: shapeLine(d) }; };

// The counter of one node. kv: the node's store; now: the clock (ISO); key: the HMAC key for the networks of a day.
export function createDealShape(kv, { now = () => new Date().toISOString(), key = randomBytes(32), limit = DEAL_SHAPE.limit } = {}) {
  let day0 = '', nets = new Map(), pend = {}, chain = Promise.resolve();
  const dayKey = (d) => `shape:day:${d}`;
  const flush = () => (chain = chain.then(async () => {
    const snap = pend; pend = {};
    for (const [d, b] of Object.entries(snap)) {
      try { await kv.set(dayKey(d), mergeDay(await kv.get(dayKey(d)), b), DEAL_SHAPE.keepSeconds); } catch { pend[d] = mergeDay(pend[d], b); }
    }
  }).catch(() => {}));
  const roll = (d) => { if (d !== day0) { day0 = d; nets = new Map(); } return (pend[d] ||= blank()); };
  return {
    // an opening the next step counted (node/onward.mjs): mk what marksOf read, ip the address
    open(mk, ip) {
      if (!kv || !mk) return false;
      const at = now(), d = at.slice(0, 10), t = Date.parse(at), b = roll(d);
      b.openings += 1; b.hours_utc[new Date(t).getUTCHours()] += 1;
      if (mk.signed) b.signed[mk.signed] = (b.signed[mk.signed] || 0) + 1;
      if (mk.noHints) b.no_client_hints += 1;
      if (mk.noReferer) b.no_referer += 1;
      // a series: every opening among three or more from one network within ten minutes counts once
      const h = createHmac('sha256', key).update(`${d}|${netKey(ip)}`).digest('base64url').slice(0, 22);
      let seen = nets.get(h);
      if (!seen && nets.size < limit) nets.set(h, (seen = []));
      if (seen) {
        seen.push({ t, c: false });
        while (seen.length && t - seen[0].t > DEAL_SHAPE.seriesMs) seen.shift();
        if (seen.length >= DEAL_SHAPE.seriesOf) for (const s of seen) if (!s.c) { s.c = true; b.series += 1; }
      }
      flush();
      return true;
    },
    // a store click the beacon counted (node/dealout.mjs)
    click(mk) {
      if (!kv || !mk) return false;
      const b = roll(now().slice(0, 10));
      b.clicks.total += 1; if (mk.signed) b.clicks.signed += 1; if (mk.noHints) b.clicks.no_client_hints += 1;
      flush();
      return true;
    },
    settle: () => chain,
    async today() {
      await chain;
      const d = now().slice(0, 10);
      return shapeView(mergeDay(await Promise.resolve(kv?.get(dayKey(d))).catch(() => null), pend[d]));
    },
    async stats() { const t = await this.today(); return { today: t, line: t.line, rule: DEAL_SHAPE_RULE }; },
  };
}
const INST = new WeakMap();
export const dealShapeOf = (kv) => { if (!kv) return null; let a = INST.get(kv); if (!a) INST.set(kv, (a = createDealShape(kv))); return a; };
