// The ten simulated customers of Mare Liberum, asked for a list of pages. Nothing is judged in this Actor itself: reading the page (robots.txt is followed), the ten people,
// the check that an answer really stands on the page, and the count are done by the sea (https://mareliberum.dev/customers).
const BASE = (process.env.MARE_BASE || 'https://mareliberum.dev').replace(/\/+$/, ''), UA = 'Apify Actor landing-page-test/1.0', WAIT = 100_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const line = (s) => String(s ?? '').replace(/\s*(?:Nothing was charged|The calls were given back)\.?\s*/g, ' ').replace(/\s+/g, ' ').trim();

const addressOf = (u) => { const full = /^https?:\/\//i.test(u) ? u : /^[\w-]+(?:\.[\w-]+)+(?:[/?#]|$)/.test(u) ? `https://${u}` : u; return URL.canParse(full) && /^https?:$/.test(new URL(full).protocol) ? full : null; };

// what is asked: a page, a draft, or the same ten again, each beside a page of somebody else when one is named. → [{ url?, text?, panel?, goal?, who?, against? }], and what cannot be asked with the reason
export function asksOf(input) {
  const s = (v, n) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n), goal = s(input?.goal, 160), who = s(input?.audience, 200), draft = String(input?.text ?? '').trim(), other = s(input?.compareWith, 600), against = other ? addressOf(other) : null, more = { ...(goal ? { goal } : {}), ...(who ? { who } : {}), ...(against ? { against } : {}) };
  const list = (v) => [...new Set((Array.isArray(v) ? v : v ? [v] : []).map((x) => String(x?.url ?? x ?? '').trim()).filter(Boolean))].slice(0, 50), asks = [], bad = [];
  for (const u of list(input?.urls)) { const full = addressOf(u); if (full) asks.push({ url: full, ...more }); else bad.push({ url: u, reason: 'not an address with http or https' }); }
  const panels = list(input?.panels), good = panels.filter((p) => /^cp[a-z2-9]{12}$/.test(p)); for (const p of panels) if (!good.includes(p)) bad.push({ url: null, panel: p, reason: 'this is no panel name: it begins with cp and stands in every report' });
  // one name and a draft belong together: the ten who know the page read what it is to become
  if (draft && good.length === 1) asks.push({ panel: good[0], text: draft, ...more }); else { if (draft) asks.push({ text: draft, ...more }); for (const p of good) asks.push({ panel: p, ...more }); }
  // a comparison nobody can make is no plain report either: nothing is tested, and it is said
  if (other && !against) return { asks: [], bad: [...asks.map((a) => ({ url: a.url || null, ...(a.panel ? { panel: a.panel } : {}), reason: 'compareWith is not an address with http or https' })), ...bad] };
  return { asks, bad };
}

// one look of the ten → { ok, report } or { ok: false, reason, over } (over: nothing more will come today). Asked again once when the sea says "later" or does not answer, and
// up to four times while Apify has not yet told it that this run is one of ours
export async function look(ask, { tries = 2, wait = sleep, get = fetch } = {}) {
  for (let i = 1; ; i++) {
    let r = null, j = null; try { r = await get(`${BASE}/customers/run`, { method: 'POST', headers: { 'user-agent': UA, accept: 'application/json', 'content-type': 'application/json', ...(process.env.ACTOR_RUN_ID ? { 'x-apify-run': process.env.ACTOR_RUN_ID } : {}) }, body: JSON.stringify(ask), signal: AbortSignal.timeout(WAIT) }); j = await r.json().catch(() => null); } catch { r = null; }
    if (r?.status === 200 && Number.isInteger(j?.found)) return ask.against && !j.against ? { ok: false, reason: 'the page to compare with was left out: run it again later' } : { ok: true, report: j };
    const said = line(j?.error?.message), over = r?.status === 429 && /used up for today|at most \d+ reports/.test(said), unknown = r?.status === 403 && /for runs of our actor/.test(said);
    if (unknown) { if (i < 5) { await wait(6000); continue; } return { ok: false, reason: 'Apify has not confirmed this run to the ten yet: run it again in a minute' }; }
    if (r && r.status < 500 && r.status !== 429) return { ok: false, reason: said || `the ten answered ${r.status}` };
    if (over || i >= tries) return { ok: false, over, reason: over ? 'the ten have read enough for today; they go on at 00:00 UTC' : said || 'the ten did not answer in time' };
    await wait(Math.min(20, Math.max(2, Number(r?.headers.get('retry-after')) || 4)) * 1000);
  }
}

// a report as one flat item of the dataset
export const NONE = Object.freeze({ found: null, of: null, says: null, stillOpen: null, changeFirst: null, customers: null, sinceLastTime: null, comparedWith: null, goal: null, panel: null, reportUrl: null });
export function itemOf(ask, r) {
  const t = r.since_last_time, x = r.against, change = (c) => ({ helps: c.helps, ...(c.put_behind ? { putBehind: c.put_behind } : {}), text: c.text, ...(c.fill_in ? { fillIn: c.fill_in } : {}), ...(c.confirm ? { confirm: c.confirm } : {}), why: c.why }), one = (p) => ({ who: p.who, question: p.has_to_know, found: p.found, ...(p.words_on_the_page ? { wordsOnThePage: p.words_on_the_page } : {}), thinks: p.thinks });
  return { url: r.page?.url || ask.url || null, status: 'tested', found: r.found, of: r.of, says: line(r.says), stillOpen: r.still_open || [], changeFirst: (r.change_first || []).map(change), customers: (r.people || []).map(one), sinceLastTime: t ? { before: t.before, now: t.now, won: t.won || [], lost: t.lost || [] } : null, comparedWith: x ? { url: x.url, foundThere: x.found, moreOnYourPage: x.more_on_your_page, moreOnTheirPage: x.more_on_their_page, theSame: x.the_same, ahead: x.ahead, theyAnswerAndYouDoNot: (x.they_answer_and_you_do_not || []).map((g) => ({ question: g.question, theirWords: g.their_words })) } : null, goal: r.next_step || null, panel: r.panel || null, reportUrl: r.panel ? `${BASE}/customers/r/${r.panel}` : null, reason: null };
}

// ---- the money of a run. A price by plan is read as 0 by the package of Apify: then the highest of its tiers counts, so that no report is made that could not be handed over
export function pricesOf(info, raw) {
  let events = {}; try { events = JSON.parse(raw || '{}')?.pricingPerEvent?.actorChargeEvents || {}; } catch { /* no prices known */ } const out = {};
  for (const e of new Set([...Object.keys(info?.perEventPrices || {}), ...Object.keys(events)])) { const n = Number(info?.perEventPrices?.[e]) || Number(events[e]?.eventPriceUsd) || Math.max(0, ...Object.values(events[e]?.eventTieredPricingUsd || {}).map((t) => Number(t?.tieredEventPriceUsd) || 0)); if (n > 0) out[e] = n; }
  return out;
}
export function roomFor(event, { prices, most, count }) { const price = prices[event]; if (!price || !Number.isFinite(most)) return Infinity; const spent = Object.entries(prices).reduce((n, [e, p]) => n + p * (Number(count(e)) || 0), 0); return Math.max(0, Math.floor((most - spent) / price + 1e-9)); }
