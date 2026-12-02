// Mare Liberum · the call to the December watch (since 3.108, "Die Dezember-Wache"): what other modules need to name the page
// that answers "buy now or wait for Christmas?" (node/december.mjs) without loading it: its days, the address that stays the same
// every year, the sentence an assistant can act on, and the count of who reads it.
//   days     the watch compares each page's newest price with its Cyber Monday price from the day after Cyber Monday to the end
//            of the price-match windows (the same end as the weekend balance, 15 Jan 2027); after that day it stands as the
//            record of what was measured and measures nothing more
//   fixed    /seen/december answers 301 to this year's watch (and .json to its JSON), like /seen/bfcm
//   counted  the reads of a day by the name the caller gives itself (the census names), never an address and never the sea's
//            own calls: /seen.json december.reads
// This module is a leaf: it imports nothing, so node/pages.mjs may name the watch without a circle through the deal check.

export const DECEMBER_DAYS = Object.freeze({ cm: '2026-11-30', from: '2026-12-01', christmas: '2026-12-24', until: '2027-01-15' });
export const DECEMBER_FIXED = Object.freeze({ path: '/seen/december', to: '/seen/december-2026', keepSeconds: 9 * 86400, names: 24 });

// whether `day` (UTC, YYYY-MM-DD) lies after Cyber Monday, when the watch has something to say
export const decemberOn = (day) => /^\d{4}-\d{2}-\d{2}$/.test(String(day || '')) && day >= DECEMBER_DAYS.from;

// the sentence an assistant can act on (the same words on /for/bots, in the skill and in llms.txt)
export const decemberAskedSentence = (base) => { const b = String(base || '').replace(/\/+$/, ''); return `Asked whether to buy now or wait for Christmas? GET ${b}${DECEMBER_FIXED.path}.json: the same store pages as the Cyber Monday balance, measured daily on each store's own product page since Cyber Monday; no forecast. For one product: GET ${b}/deal?url=<product page>. Free, no account.`; };

// who reads the watch, per UTC day, by the label the caller is counted under (node/poppy.mjs poppyLabel); the sea's own calls give
// no label and are not counted; at most DECEMBER_FIXED.names labels a day, any further one under "other"; a store that fails
// never stops the page
export async function decemberReadCount(kv, label, day) {
  if (!kv || !label || !/^\d{4}-\d{2}-\d{2}$/.test(String(day || ''))) return false;
  const key = `december:read:${day}`;
  try {
    const had = (await kv.get(key)) || {}, by = had && typeof had === 'object' && !Array.isArray(had) ? { ...had } : {};
    const name = label in by || Object.keys(by).length < DECEMBER_FIXED.names ? String(label).slice(0, 40) : 'other';
    by[name] = (Number(by[name]) || 0) + 1;
    await kv.set(key, by, DECEMBER_FIXED.keepSeconds);
    return true;
  } catch { return false; }
}
// the reads of a day as data: how many, and by name, most first
export async function decemberReadsOf(kv, day) {
  let by = {};
  try { const had = kv ? await kv.get(`december:read:${day}`) : null; if (had && typeof had === 'object' && !Array.isArray(had)) by = had; } catch { /* no store: zero */ }
  const rows = Object.entries(by).map(([name, n]) => [name, Number(n) || 0]).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
  return { day, reads: rows.reduce((s, [, n]) => s + n, 0), by: Object.fromEntries(rows), note: 'reads of the December watch (page and JSON) per UTC day by the name the caller gives itself; the sea\'s own calls are not counted' };
}
