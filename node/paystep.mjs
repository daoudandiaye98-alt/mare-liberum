// Mare Liberum · the step before paying (order OMEGA-25, since 3.259). A shopping agent compares, its person says yes to 19.99 EUR, and minutes or hours later the agent pays what the page
// says by then. GET /deal?url=<product page>&was=19.99 EUR reads the page once more and answers first whether what the person agreed to still stands:
//   go     the page states the same price or a lower one, in the same currency, and does not say that it is sold out
//   ask    the price rose, is in another currency, is a "from" price of several variants, or could not be read: the person decides again
//   stop   the page says it is sold out, or the address leads to no product any more
// What the page does not say is said to be unsaid. It is a reading and no promise: the sum at the checkout is the one that counts, and nothing here pays or holds money. A leaf: it imports nothing.
const SIGN = Object.freeze({ '€': 'EUR', '£': 'GBP', '¥': null, $: null }), CUR = '[A-Za-z]{3}|[€£$¥]';
// "19.99 EUR", "EUR 1.299,00", "€19", "1,299" → { price, currency } (currency null when the words name none that is certain) or null
export function agreedOf(was) {
  const m = new RegExp(`^\\s*(${CUR})?\\s*(\\d[\\d.,'’ \\u00a0]*)\\s*(${CUR})?\\s*$`).exec(String(was ?? '').slice(0, 40)); if (!m || (m[1] && m[3])) return null;
  let t = m[2].replace(/['’ \u00a0]/g, '').replace(/[.,]$/, ''); const last = Math.max(t.lastIndexOf('.'), t.lastIndexOf(',')), after = last < 0 ? 0 : t.length - last - 1, marks = (t.match(/[.,]/g) || []).length, both = t.includes('.') && t.includes(',');
  // one mark with three digits behind it parts thousands (1,299), any other last mark is the decimal one (19.99, 1.299,00)
  t = last >= 0 && (both || (marks === 1 && after !== 3)) ? `${t.slice(0, last).replace(/[.,]/g, '')}.${t.slice(last + 1)}` : t.replace(/[.,]/g, ''); const price = Number(t); if (!Number.isFinite(price) || !(price > 0) || price > 1e9) return null;
  const c = m[1] || m[3] || ''; return { price: Math.round(price * 100) / 100, currency: c.length === 3 ? c.toUpperCase() : SIGN[c] ?? null };
}
const money = (p, c) => `${p.toFixed(2)}${c ? ` ${c}` : ''}`;
export function payStep(ans, was, at = new Date().toISOString()) {
  const agreed = agreedOf(was), p = ans?.product || null, page = ans?.page || null, lines = []; let word = 'go'; const to = (w, line) => { if (w === 'stop' || (w === 'ask' && word === 'go')) word = w; lines.push(line); };
  if (!page) return { word: 'ask', lines: ['Give the product page: was= is compared with what one page states now (url=…).'], read_at: at };
  if (!agreed) to('ask', 'was= holds no price: write the sum your person agreed to and its currency, such as was=19.99 EUR.');
  const now = { price: Number.isFinite(p?.price) ? p.price : null, currency: p?.currency || null, in_stock: p?.in_stock ?? null };
  if (!page.read) to('ask', `The page could not be read now (${page.blocked ? 'its robots.txt does not let the reader in' : page.error || 'no answer'}): open it yourself before you pay.`);
  else if (!p) to('stop', 'The address leads to no product any more: the page read now states none.');
  else {
    if (now.in_stock === false) to('stop', 'The page says it is not in stock.');
    if (now.price === null) to('ask', 'The page states no price now: read the sum at the checkout to your person.');
    else if (agreed) {
      if (p.price_is) to('ask', `The page states only a price from ${money(now.price, now.currency)}: the variant decides, so read the sum at the checkout to your person.`);
      if (agreed.currency && now.currency && agreed.currency !== now.currency) to('ask', `The page now states ${money(now.price, now.currency)}, and your person agreed to ${money(agreed.price, agreed.currency)}: another currency is another price.`);
      else if (now.price > agreed.price) to('ask', `The price rose: ${money(now.price, now.currency)} now, ${money(Math.round((now.price - agreed.price) * 100) / 100, now.currency)} more than agreed.`);
      else to('go', now.price < agreed.price ? `The price fell: ${money(now.price, now.currency)} now, ${money(Math.round((agreed.price - now.price) * 100) / 100, now.currency)} less than agreed.` : `The page still states ${money(now.price, now.currency)}.`);
      if (!agreed.currency && now.currency) lines.push(`was= named no certain currency; it was read as ${now.currency}, the page's own.`);
    }
    if (now.in_stock === null) lines.push('The page does not say whether it is in stock.');
  }
  return { word, item: p?.name || null, agreed: agreed ? { price: agreed.price, currency: agreed.currency || now.currency } : null, now, lines, read_at: at, note: 'go: what was agreed still stands on the page. ask: tell your person first. stop: do not pay. The checkout states the sum that counts, with shipping and tax; if it is higher than agreed, ask again.' };
}
// the address to ask right before paying, for an answer that states a price
export function beforePaying(ans, base) { const p = ans?.product, u = ans?.page?.read && Number.isFinite(p?.price) && p.price > 0 && !p.price_is && p.currency ? ans.page.url : null; return u ? `${String(base || '').replace(/\/+$/, '')}/deal?url=${encodeURIComponent(u)}&was=${encodeURIComponent(`${p.price} ${p.currency}`)}` : null; }
