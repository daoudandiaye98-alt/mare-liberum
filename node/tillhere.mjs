// Mare Liberum · a credit is paid where it is used (since 30 December 2026). Until then whoever wanted to pay by card bought a key on one page and had to copy it into another. Here the place itself (a front desk)
// opens an order: a new key, and the page on which a person pays. The key is laid down there and counts from the moment the payment has come; unpaid it holds nothing, and nothing is owed.
//   openTill(x, pack, via)   → { key, pay: { h, id, url, sku, usd, … } } or { res }, the answer that says why not
//   lookForPay(x, pays)      asks the till once whether one of the open payments has come, also when the buyer closed the window before he was sent back
//   tillBox(…)               the button to the payment page; the page looks every ten seconds and goes on by itself
//   pursesOf(keys, units, …) the credits that lie at one place r: r.key pays first, r.more wait behind it, r.pays are open at the till
// An open payment page is shown for a day and watched for a month, as long as its key lives: somebody may have left the window open and pay the day after. A second page never takes the place of the first, for whoever pays either of them has paid.
// A leaf: the router hands in its own helpers (node/smallroutes.mjs).
import { esc } from './pages.mjs';

export const WATCHED = 30 * 86_400_000, OPENMOST = 8, KEYSMOST = 400;
// the open payments a page still shows, and whether one more may be opened here
// what would be lost if this place were ended now: the credit that lies here, and a page on which somebody may be paying at this moment. Its credit would find nobody here, only the key beside the button holds it
export const atStake = (left, pays, what) => { const n = pays?.length || 0; return left > 0 || n ? `${left > 0 ? `credit for ${left} ${left === 1 ? what : `${what}s`} still lies here, and afterwards it is reached only with the key that was shown when it was paid` : ''}${left > 0 && n ? '; and ' : ''}${n ? `${n === 1 ? 'a payment page is' : `${n} payment pages are`} still open: what is paid there now is reached only with the key that stood beside the button` : ''}. Say "anyway": true to end it all the same` : null; };
export const openNow = (pays, payMs, t = Date.now()) => (pays || []).filter((p) => t - p.at <= payMs);
export const mayOpen = (pays, payMs, t = Date.now()) => openNow(pays, payMs, t).length < OPENMOST && (pays || []).length < 3 * OPENMOST;
export const laidOpen = (pays, pay) => [...(pays || []).filter((p) => p.id !== pay.id), pay];

// a key laid down by hand pays from now on; what the one before it still holds is not lost, it waits behind it. None is ever dropped to make room: until 30 December 2026 the oldest of twenty went, with what was on it.
// Where so many lie that no other one is taken, the caller is told (noRoom), and lays it down when some are used up
export const noRoom = (r, key) => !!key && (r.more?.length || 0) >= KEYSMOST && r.key !== key && !r.more.includes(key);
export const layKey = (r, key) => { if (!key) { delete r.key; delete r.more; return r; } const l = [r.key, ...(r.more || [])].filter((k) => k && k !== key); r.key = key; if (l.length) r.more = [...new Set(l)]; else delete r.more; return r; };

export function pursesOf(keys, units, payMs, now) {
  const bought = (key) => Promise.resolve(keys.bought(key)).catch(() => 0), holds = async (key) => (key ? Math.floor((await bought(key)) / units) : 0), credit = async (r) => { let n = 0; for (const k of [r.key, ...(r.more || [])]) n += await holds(k); return n; };
  // a credit somebody is paying for by card right now is laid down by itself as soon as calls stand on its key; the first key that holds enough for one piece of work pays, the others wait. Says whether anything changed
  async function tilled(r) {
    let hit = false; if (r.pays?.length) { const open = []; for (const p of r.pays) { if ((await bought(p.h)) > 0) { hit = true; if (r.key) (r.more ||= []).push(p.h); else r.key = p.h; } else if (now() - p.at > WATCHED) hit = true; else open.push(p); } if (open.length) r.pays = open; else delete r.pays; }
    while (r.more?.length && (await holds(r.key)) < 1) { r.key = r.more.shift(); hit = true; } if (r.more && !r.more.length) delete r.more; return hit;
  }
  return { holds, credit, tilled };
}

export async function openTill(x, pack, via) {
  const no = (status, message) => ({ res: x.json({ error: { code: status === 429 ? 'RESOURCE_EXHAUSTED' : 'UNAVAILABLE', message } }, status, { ...x.CORS, 'cache-control': 'no-store', 'x-robots-tag': 'noindex' }), message }), rests = x.tillRests(); if (rests) return { res: rests, message: 'The till rests for a moment. Nothing was charged.' };
  const o = await Promise.resolve(x.order(null, { sku: pack.sku, via, advance: false })).catch(() => null), raw = o?.doc?.key, sv = raw ? x.sessionOf(new Headers({ 'x-sea-session': raw })) : null;
  if (o?.status !== 201 || !/^https:\/\//.test(String(o.doc?.url || '')) || !sv || sv.bad) return no(o?.status === 429 ? 429 : 503, o?.status === 429 ? 'Too many payment pages were opened from here. Try again in some minutes. Nothing was charged.' : 'No payment page could be opened just now. Nothing was charged.');
  return { key: raw, pay: { h: sv.h, id: sv.id, url: o.doc.url, sku: pack.sku, usd: pack.usd, at: Date.now() } };
}
// (the till is asked for all of them at once; for a page that is older than a day once an hour)
const LATE = new Map();
export async function lookForPay(x, pays, payMs = 26 * 3_600_000, t = Date.now()) {
  const due = (pays || []).filter((p) => { if (!p.at || t - p.at <= payMs) return true; if (t - (LATE.get(p.id) || 0) < 3_600_000) return false; LATE.delete(p.id); LATE.set(p.id, t); if (LATE.size > 5000) LATE.delete(LATE.keys().next().value); return true; });
  return (await Promise.all(due.slice(-3 * OPENMOST).map(async (p) => (await Promise.resolve(x.paidFor(p)).catch(() => false)) || (await Promise.resolve(x.recheck(p)).catch(() => false))))).some(Boolean);
}

const W = {
  de: { go: (u) => `Jetzt ${u} $ bezahlen`, how: 'Karte, Apple Pay, Google Pay oder Link, einmal, kein Abo. Die Zahlung öffnet sich in einem neuen Fenster. Danach liegt das Guthaben von selbst hier; diese Seite sieht alle zehn Sekunden nach.', show: 'Schlüssel zu diesem Guthaben zeigen', key: 'Hier brauchen Sie ihn nicht. Er ist für Sie, falls Sie das Guthaben auch anderswo nutzen wollen, und wird nur auf dieser Seite gezeigt:' },
  en: { go: (u) => `Pay ${u} USD now`, how: 'Card, Apple Pay, Google Pay or Link, once, no subscription. The payment opens in a new window. The credit then lies here by itself; this page looks every ten seconds.', show: 'Show the key to this credit', key: 'You do not need it here. It is for you in case you want to use the credit elsewhere as well, and it is shown on this page only:' },
};
export const cents = (n, lang) => (lang === 'de' ? n.toFixed(2).replace('.', ',') : n.toFixed(2));
// ask: the address whose JSON says waits_for_a_payment as long as nothing has come; then: the page that goes on
export const tillBox = (lang, { pay, key, ask, then, box = '', btn = '' }) => `<div style="${box}"><p><a href="${esc(pay.url)}" target="_blank" rel="noopener" style="${btn};display:inline-block;text-decoration:none;background:#f4f8fc;color:#04182f;border-radius:999px">${esc(W[lang].go(cents(pay.usd, lang)))}</a></p><p><small>${esc(W[lang].how)}</small></p><details><summary>${esc(W[lang].show)}</summary><p><small>${esc(W[lang].key)}</small></p><code style="user-select:all;-webkit-user-select:all;overflow-wrap:anywhere">${esc(key)}</code></details></div><script>(function(){var n=0;(function look(){if(n++<180)setTimeout(function(){fetch(${JSON.stringify(ask).replace(/</g, '\\u003c')},{headers:{accept:"application/json"}}).then(function(r){return r.json()}).then(function(d){if(d.waits_for_a_payment)look();else location.href=${JSON.stringify(then).replace(/</g, '\\u003c')}}).catch(look)},10000)})()})()</script>`;
export const payForms = (act, hid, packs, label, btn = '') => `<div style="display:flex;flex-wrap:wrap;gap:.6rem">${packs.map((c) => `<form method="post" action="${act}" style="margin:0">${hid}<input type="hidden" name="pay" value="${esc(c.sku)}"><button style="${btn}">${esc(label(c))}</button></form>`).join('')}</div>`;
