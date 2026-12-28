// The reader of Mare Liberum, asked for a list of pages. Nothing is read in this Actor itself: robots.txt, the cleaning, the cut to a task and the look for
// orders to an AI are done by the sea's own reader (https://mareliberum.dev/fleet).
const BASE = (process.env.MARE_BASE || 'https://mareliberum.dev').replace(/\/+$/, ''), UA = 'Apify Actor mare-web-research/1.0', HOW = 10, WAIT = 60_000;
const headers = (more = {}) => ({ 'user-agent': UA, accept: 'application/json', ...(process.env.ACTOR_RUN_ID ? { 'x-apify-run': process.env.ACTOR_RUN_ID } : {}), ...(process.env.MARE_KEY ? { authorization: `Bearer ${process.env.MARE_KEY}` } : {}), ...more });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const BATCH = HOW;

// asked again once when the sea says "later" or does not answer; never more often
async function ask(path, init = {}, tries = 2) {
  for (let i = 1; ; i++) {
    let r = null; try { r = await fetch(`${BASE}${path}`, { ...init, headers: headers(init.headers), signal: AbortSignal.timeout(WAIT) }); } catch (e) { if (i >= tries) throw new Error('the reader did not answer'); }
    if (r && r.status !== 429 && r.status < 500) return r; if (r && i >= tries) return r;
    await sleep(Math.min(30, Math.max(1, Number(r?.headers.get('retry-after')) || 3)) * 1000); await r?.body?.cancel().catch(() => {});
  }
}

export const WHY = { robots: 'robots.txt does not allow it', unreadable: 'no readable text (gone, blocked, needs a login or a browser)', time: 'the time for this call was over', limit: 'the reader has no pages left for this run', cap: 'the reader has no pages left for this run' };
// x-mare-missed: "robots https://… | unreadable https://…" → Map(address → why)
export function missedOf(h) { const m = new Map(); for (const x of String(h || '').split(' | ')) { const [, why, url] = /^(\w+) (https?:\/\/.+)$/.exec(x) || []; if (url) m.set(url, why); } return m; }

// one result per address, in the order they were given. A page that was not read says why
export async function readPages(urls, task, now = () => new Date().toISOString()) {
  let r; try { r = await ask('/fleet/apify/load', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ urls, ...(task ? { task } : {}) }) }); } catch (e) { return urls.map((url) => ({ url, why: e.message })); }
  const at = now(); if (r.status !== 200) { await r.body?.cancel().catch(() => {}); return urls.map((url) => ({ url, why: r.status === 402 || r.status === 429 ? WHY.limit : `the reader answered ${r.status}` })); }
  const list = await r.json().catch(() => []), got = new Map((Array.isArray(list) ? list : []).map((d) => [d?.metadata?.source, d])), missed = missedOf(r.headers.get('x-mare-missed'));
  return urls.map((url) => { const d = got.get(url), m = d?.metadata; return d?.page_content ? { url, at, title: m.title || null, content: d.page_content, cut: m.cut === 'passages' ? 'passages' : 'whole page', tokens: m.tokens ?? about(d.page_content), of: m.tokens_of_page ?? about(d.page_content), description: m.description || null, language: m.language || null, orders: m.instructions_to_ai && m.instructions_to_ai !== 'none seen' ? m.instructions_to_ai : null } : { url, why: WHY[missed.get(url)] || WHY.unreadable }; });
}
const about = (s) => Math.round(s.length / 4);

// open sources for a task, when no address was given: at most n, each host once
export async function findPages(task, n) {
  const r = await ask(`/fleet/apify/search?q=${encodeURIComponent(task)}&format=json`), j = r.status === 200 ? await r.json().catch(() => null) : null, hosts = new Set(), out = [];
  for (const x of j?.results || []) { let h; try { h = new URL(x.url).hostname; } catch { continue; } if (hosts.has(h) || !/^https?:/.test(x.url)) continue; hosts.add(h); out.push(x.url); if (out.length >= n) break; }
  return out;
}

// the shared brain: ways other agents used for this kind of task. Free, never charged, and left out when it has nothing or does not answer in time
export async function waysFor(task) {
  try { const r = await ask(`/fleet/apify/brain?q=${encodeURIComponent(task)}&fmt=compact`, {}, 1), j = r.status === 200 ? await r.json() : null; return (j?.paths || []).slice(0, 3).map((p) => ({ title: p.title, site: p.site, open: p.go, confirmed: p.why })); } catch { return []; }
}

// Markdown → plain text: the words stay, the marks go
export const plain = (md) => String(md).replace(/^```.*$/gm, '').replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/^#{1,6}\s+/gm, '').replace(/^\s*>\s?/gm, '').replace(/^\|?[\s:|-]+\|[\s:|-]*$/gm, '').replace(/^\|(.*)\|\s*$/gm, (_, x) => x.split('|').map((c) => c.trim()).join('\t')).replace(/(\*\*|__|`)(.+?)\1/g, '$2').replace(/\n{3,}/g, '\n\n').trim();

// what an event costs this user. A price with store discounts stands in the run as a list by plan (seen on 28 December 2026), which Apify's package reads as 0: then the
// highest of them counts, so that a budget is never overrun; whoever pays less has the rest of it left
export function pricesOf(info, raw) {
  let events = {}; try { events = JSON.parse(raw || '{}')?.pricingPerEvent?.actorChargeEvents || {}; } catch {} const out = {};
  for (const e of new Set([...Object.keys(info?.perEventPrices || {}), ...Object.keys(events)])) out[e] = info?.perEventPrices?.[e] || events[e]?.eventPriceUsd || Math.max(0, ...Object.values(events[e]?.eventTieredPricingUsd || {}).map((t) => Number(t?.tieredEventPriceUsd) || 0));
  return out;
}
// how many more of an event fit into the most this run may cost
export function roomFor(event, { prices, most, count }) {
  if (!(prices[event] > 0) || !Number.isFinite(most)) return Infinity; const spent = Object.entries(prices).reduce((a, [e, p]) => a + p * (Number(count(e)) || 0), 0); return Math.max(0, Math.floor((most - spent) / prices[event] + 1e-6));
}
