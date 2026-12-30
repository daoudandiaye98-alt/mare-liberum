// Mare Liberum · the payment links of the tariff (since 3.248): config/kasse.json is the one place they stand in, so the operator
// adds one by filling two fields (url and link_id) and no line of code. A slot that is empty, half filled or not of Stripe's form is
// no link at all (null): the page then shows the ways there were before (x402, invoice, the order page), never a dead button.
// What a link sells (price, currency, goods) stands on its SKU in node/shop.mjs; the redemption checks all of it (cardPackPaid).
// A leaf: it imports nothing from the sea.
import { readFileSync } from 'node:fs';

export const KASSE_FILE = new URL('../config/kasse.json', import.meta.url);
export const SLOTS = Object.freeze(['flotte_monat', 'flotte_jahr', 'flotte_gross', 'website_mensch', 'kanzlei_jahr', 'nummer_0800', 'zeugnis', 'guthaben_10', 'guthaben_49']);
const URL_OK = /^https:\/\/buy\.stripe\.com\/[A-Za-z0-9_]{6,64}$/, ID_OK = /^plink_[A-Za-z0-9]{10,64}$/;
export function kasseLinks(raw) {
  const c = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  return Object.freeze(Object.fromEntries(SLOTS.map((s) => { const url = String(c[s]?.url || '').trim(), linkId = String(c[s]?.link_id || '').trim(); return [s, URL_OK.test(url) && ID_OK.test(linkId) ? Object.freeze({ url, linkId }) : null]; })));
}
export function loadKasse(file = KASSE_FILE) { let raw = null; try { raw = JSON.parse(readFileSync(file, 'utf8')); } catch {} return kasseLinks(raw); }
export const KASSE_LINKS = loadKasse();
// the address of a slot with the reference a payment carries (client_reference_id: the signed token of node/seat.mjs), or null
export const kasseUrl = (slot, ref = null, links = KASSE_LINKS) => { const l = links[slot]; return !l ? null : /^[A-Za-z0-9_-]{40,200}$/.test(String(ref || '')) ? `${l.url}?client_reference_id=${ref}` : l.url; };
