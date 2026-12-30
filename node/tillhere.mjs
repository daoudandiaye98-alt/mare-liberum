// Mare Liberum · a credit is paid where it is used (since 30 December 2026). Until then whoever wanted to pay by card bought a key on one page and had to copy it into another. Here the place itself (a front desk)
// opens an order: a new key, and the page on which a person pays. The key is laid down there and counts from the moment the payment has come; unpaid it holds nothing, and nothing is owed.
//   openTill(x, pack, via)   → { key, pay: { h, id, url, sku, usd, … } } or { res }, the answer that says why not
//   lookForPay(x, pays)      asks the till once whether one of the open payments has come, also when the buyer closed the window before he was sent back
//   tillBox(…)               the button to the payment page; the page looks every ten seconds and goes on by itself
// A leaf: the router hands in its own helpers (node/smallroutes.mjs).
import { esc } from './pages.mjs';

export async function openTill(x, pack, via) {
  const no = (status, message) => ({ res: x.json({ error: { code: status === 429 ? 'RESOURCE_EXHAUSTED' : 'UNAVAILABLE', message } }, status, { ...x.CORS, 'cache-control': 'no-store', 'x-robots-tag': 'noindex' }), message }), rests = x.tillRests(); if (rests) return { res: rests, message: 'The till rests for a moment. Nothing was charged.' };
  const o = await Promise.resolve(x.order(null, { sku: pack.sku, via })).catch(() => null), raw = o?.doc?.key, sv = raw ? x.sessionOf(new Headers({ 'x-sea-session': raw })) : null;
  if (o?.status !== 201 || !/^https:\/\//.test(String(o.doc?.url || '')) || !sv || sv.bad) return no(o?.status === 429 ? 429 : 503, o?.status === 429 ? 'Too many payment pages were opened from here. Try again in some minutes. Nothing was charged.' : 'No payment page could be opened just now. Nothing was charged.');
  return { key: raw, pay: { h: sv.h, id: sv.id, url: o.doc.url, sku: pack.sku, usd: pack.usd, at: Date.now() } };
}
export async function lookForPay(x, pays) { let came = false; for (const p of (pays || []).slice(0, 3)) if ((await Promise.resolve(x.paidFor(p)).catch(() => false)) || (await Promise.resolve(x.recheck(p)).catch(() => false))) came = true; return came; }

const W = {
  de: { go: (u) => `Jetzt ${u} $ bezahlen`, how: 'Karte, Apple Pay, Google Pay oder Link, einmal, kein Abo. Die Zahlung öffnet sich in einem neuen Fenster. Danach liegt das Guthaben von selbst hier; diese Seite sieht alle zehn Sekunden nach.', key: 'Der Schlüssel zu diesem Guthaben, falls Sie es auch anderswo nutzen wollen. Er wird nur jetzt gezeigt:' },
  en: { go: (u) => `Pay ${u} USD now`, how: 'Card, Apple Pay, Google Pay or Link, once, no subscription. The payment opens in a new window. The credit then lies here by itself; this page looks every ten seconds.', key: 'The key to this credit, in case you want to use it elsewhere as well. It is shown only now:' },
};
export const cents = (n, lang) => (lang === 'de' ? n.toFixed(2).replace('.', ',') : n.toFixed(2));
// ask: the address whose JSON says waits_for_a_payment as long as nothing has come; then: the page that goes on
export const tillBox = (lang, { pay, key, ask, then, box = '', btn = '' }) => `<div style="${box}"><p><a href="${esc(pay.url)}" target="_blank" rel="noopener" style="display:inline-block;text-decoration:none;${btn}">${esc(W[lang].go(cents(pay.usd, lang)))}</a></p><p><small>${esc(W[lang].how)}</small></p><details><summary><small>${esc(W[lang].key)}</small></summary><code style="user-select:all;-webkit-user-select:all;overflow-wrap:anywhere">${esc(key)}</code></details></div><script>(function(){var n=0;(function look(){if(n++<180)setTimeout(function(){fetch(${JSON.stringify(ask).replace(/</g, '\\u003c')},{headers:{accept:"application/json"}}).then(function(r){return r.json()}).then(function(d){if(d.waits_for_a_payment)look();else location.href=${JSON.stringify(then).replace(/</g, '\\u003c')}}).catch(look)},10000)})()})()</script>`;
export const payForms = (act, hid, packs, label, btn = '') => `<div style="display:flex;flex-wrap:wrap;gap:.6rem">${packs.map((c) => `<form method="post" action="${act}" style="margin:0">${hid}<input type="hidden" name="pay" value="${esc(c.sku)}"><button style="${btn}">${esc(label(c))}</button></form>`).join('')}</div>`;
