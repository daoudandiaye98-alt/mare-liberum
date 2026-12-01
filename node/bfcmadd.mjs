// Mare Liberum · adding a page to the weekend balance (since 3.91, "Anmelden bis Cyber Monday"). An assistant whose person waits
// for Cyber Monday can add the product page it watches: GET /seen/bfcm-2026?add=<product page>. The page is measured at once on
// the store's own page (a deal check of that agent, with its open record) and again every day until Cyber Monday, so on Tuesday
// the weekend balance (node/bfcm.mjs) shows whether waiting paid off for that very page.
//   pages    only a store's own product page over https (…/products/<handle>, as the record book visits it), never a cart, a
//            checkout or an Amazon page; a page that gives no price on its own page is not added
//   limits   at most BFCM_ADD.perNet pages a day per network (the network only as an HMAC of the node's key, like the contact
//            book), at most BFCM_ADD.max pages in all; crawlers read the balance, they add nothing
//   days     open to the end of Cyber Monday (UTC); after that an add is answered "closed"
//   honest   a page added without a price measured on Black Friday is shown apart ("Measured over the weekend") and never
//            counted as cheaper, dearer or unchanged
//   counted  the adds of a day by the name the caller gives itself (the census names), never an address: /seen.json bfcm.adds
//   after    (since 3.101, "Das Urteil am Dienstag") once adding is closed the same places name the measured answer instead: the
//            fixed address /seen/bfcm (a 301 to this year's balance) and one sentence an assistant can act on; who reads the
//            balance is counted per UTC day by the name the caller gives itself (/seen.json bfcm.reads), never an address
// This module is a leaf: it imports nothing, so node/pages.mjs may name the call without a circle through the deal check.

export const BFCM_ADD = Object.freeze({ path: '/seen/bfcm-2026', param: 'add', until: '2026-11-30', perNet: 3, max: 200, names: 24 });
// (since 3.101) the address that stays the same every year: it answers 301 to the balance of the year (and .json to its JSON)
export const BFCM_FIXED = Object.freeze({ path: '/seen/bfcm', to: BFCM_ADD.path, keepSeconds: 9 * 86400 });

// whether a page may be added on `day` (UTC, YYYY-MM-DD): to the end of Cyber Monday
export const bfcmAddOpen = (day) => /^\d{4}-\d{2}-\d{2}$/.test(String(day || '')) && day <= BFCM_ADD.until;

// the call, and the sentence an assistant can act on (the same words on /for/bots, in the skill and in llms.txt)
export const bfcmAddCall = (base) => `GET ${String(base || '').replace(/\/+$/, '')}${BFCM_ADD.path}?${BFCM_ADD.param}=<product page>`;
export const bfcmAddSentence = (base) => `Your person is waiting for Cyber Monday? Add the product page: ${bfcmAddCall(base)}. It is measured on the store's own page every day until 30 Nov 2026; on Tuesday the balance shows whether waiting paid off. Free, no account, at most ${BFCM_ADD.perNet} pages a day.`;

// (since 3.101) after Cyber Monday: the sentence that points an assistant at the measured answer, on /for/bots and in llms.txt
export const bfcmAskedSentence = (base) => { const b = String(base || '').replace(/\/+$/, ''); return `Asked whether Cyber Monday was cheaper than Black Friday? GET ${b}${BFCM_FIXED.path}.json: measured on stores' own product pages, with the method. Is it still cheaper now? GET ${b}/deal?url=<product page>. Free, no account.`; };

// (since 3.101) who reads the balance, per UTC day (YYYY-MM-DD), by the label the caller is counted under (node/poppy.mjs
// poppyLabel: the census name for assistants, AI crawlers and search engines, else the kind of caller); the sea's own calls give
// no label and are not counted; at most BFCM_ADD.names labels a day, any further one under "other"; a store that fails never
// stops the page
export async function bfcmReadCount(kv, label, day) {
  if (!kv || !label || !/^\d{4}-\d{2}-\d{2}$/.test(String(day || ''))) return false;
  const key = `bfcm:read:${day}`;
  try {
    const had = (await kv.get(key)) || {}, by = had && typeof had === 'object' && !Array.isArray(had) ? { ...had } : {};
    const name = label in by || Object.keys(by).length < BFCM_ADD.names ? String(label).slice(0, 40) : 'other';
    by[name] = (Number(by[name]) || 0) + 1;
    await kv.set(key, by, BFCM_FIXED.keepSeconds);
    return true;
  } catch { return false; }
}
// the reads of a day as data: how many, and by name, most first
export async function bfcmReadsOf(kv, day) {
  let by = {};
  try { const had = kv ? await kv.get(`bfcm:read:${day}`) : null; if (had && typeof had === 'object' && !Array.isArray(had)) by = had; } catch { /* no store: zero */ }
  const rows = Object.entries(by).map(([name, n]) => [name, Number(n) || 0]).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
  return { day, reads: rows.reduce((s, [, n]) => s + n, 0), by: Object.fromEntries(rows), note: 'reads of the weekend balance (page and JSON) per UTC day by the name the caller gives itself; the sea\'s own calls are not counted' };
}

// the answer to an add that worked: what happens now, the price of today and its record
export function bfcmAddedLine(x) {
  const today = x?.today && Number.isFinite(x.today.price) ? ` Today: ${x.today.price} ${x.today.currency}` : '';
  const rec = x?.record ? `, record ${x.record}` : '';
  if (x?.already === 'black-friday') return 'Already measured: this page has a Black Friday price and is measured on the store\'s own page every day until Cyber Monday (30 Nov 2026).';
  if (x?.already === 'added') return 'Already added: this page is measured on the store\'s own page every day until Cyber Monday (30 Nov 2026).';
  return `Added: this page is measured on the store's own page each day until Cyber Monday (30 Nov 2026); the balance on Tuesday will show it.${today}${today ? rec : ''}.`;
}
