// Mare Liberum · the purchase counts everywhere (Plan D of the Werft, Lotse 1 (a)+(b) of 3 Dec 2026). A leaf without imports.
// The first sale of the till (a micro pack by card, 3 Dec 2026, 12:04) stood in /open.json and in /funnel.json, read from the
// database, but /status.json said 0 sales today: its count came from the memory of the node that answered, and the sale had
// been booked on another path. tillDay takes the larger of the two numbers, so no door says less than the database knows.
// The door of the shop (POST /api/buy) is counted by the status of its answers only, per UTC day: how many were asked to pay,
// how many opened an order or a payment link, how many paid at once, how many were refused or asked to come again.
export const TILL_DAY = Object.freeze({
  // how long /status.json waits for the database before it answers from memory
  waitMs: 400,
  // the answers of /api/buy are kept as counts for three days
  keepSeconds: 3 * 86400,
  kinds: Object.freeze(['paid', 'opened', 'asked', 'again', 'refused', 'failed']),
});
export const TILL_DAY_RULE = 'Sales today: the larger of the node\'s memory and the database for the UTC day (since 3.144, the same number as /open.json money.till). The door POST /api/buy is counted by the status of its answers only: paid (200), opened (201: an order, an invoice or a payment link), asked (402: asked to pay), again (409, 429), refused (other 4xx), failed (5xx). No key, address, order or amount is kept.';

const whole = (n) => { const x = Math.floor(Number(n)); return Number.isFinite(x) && x > 0 ? x : 0; };

// the sales of the day from the node's memory (memSales) and the database (treasury: what ledger.treasury() answers, or null)
export function tillDay(memSales, treasury) {
  const mem = whole(memSales);
  if (!treasury || typeof treasury !== 'object') return { sales: mem, usd: null, source: 'memory' };
  const usd = Number(treasury.today_usd);
  return { sales: Math.max(mem, whole(treasury.today_paid)), usd: Number.isFinite(usd) && usd > 0 ? Math.round(usd * 1e6) / 1e6 : 0, source: 'database' };
}

// ledger.treasury() within waitMs: null when there is no ledger, when it throws or when it takes longer
export async function treasuryWithin(ledger, ms = TILL_DAY.waitMs) {
  if (typeof ledger?.treasury !== 'function') return null;
  let tm = null;
  try {
    return await Promise.race([Promise.resolve().then(() => ledger.treasury()), new Promise((r) => { tm = setTimeout(() => r(null), ms); tm.unref?.(); })]);
  } catch { return null; } finally { if (tm) clearTimeout(tm); }
}

// the kind of an answer of /api/buy, by its status only
export function buyKind(status) {
  const s = Number(status) || 0;
  if (s === 200) return 'paid';
  if (s === 201) return 'opened';
  if (s === 402) return 'asked';
  if (s === 409 || s === 429) return 'again';
  if (s >= 400 && s < 500) return 'refused';
  if (s >= 500) return 'failed';
  return null;
}

const blank = () => Object.fromEntries(TILL_DAY.kinds.map((k) => [k, 0]));
const merge = (a, b) => { const o = blank(); for (const k of TILL_DAY.kinds) o[k] = whole(a?.[k]) + whole(b?.[k]); return o; };
export const buyLine = (d) => { const n = TILL_DAY.kinds.reduce((x, k) => x + d[k], 0); return n ? `${n} answers of /api/buy today: ${TILL_DAY.kinds.filter((k) => d[k]).map((k) => `${d[k]} ${k}`).join(', ')}` : 'no answer of /api/buy today yet'; };

// the counts of the door, per UTC day; a write that fails stays in memory and goes with the next one
export function createBuyStatus(kv, { now = () => new Date().toISOString() } = {}) {
  let pend = {}, chain = Promise.resolve();
  const dayKey = (d) => `buy:status:${d}`;
  const flush = () => (chain = chain.then(async () => {
    const snap = pend; pend = {};
    for (const [d, b] of Object.entries(snap)) {
      try { await kv.set(dayKey(d), merge(await kv.get(dayKey(d)), b), TILL_DAY.keepSeconds); } catch { pend[d] = merge(pend[d], b); }
    }
  }).catch(() => {}));
  return {
    // one answer of the door: its status only
    count(status) {
      const k = buyKind(status);
      if (!kv || !k) return false;
      const d = now().slice(0, 10);
      (pend[d] ||= blank())[k] += 1;
      flush();
      return true;
    },
    settle: () => chain,
    async today() {
      await chain;
      const d = now().slice(0, 10);
      const v = merge(await Promise.resolve(kv?.get(dayKey(d))).catch(() => null), pend[d]);
      return { day: d, ...v, line: buyLine(v) };
    },
    async stats() { const t = await this.today(); return { today: t, line: t.line, rule: TILL_DAY_RULE }; },
  };
}
const INST = new WeakMap();
export const buyStatusOf = (kv) => { if (!kv) return null; let a = INST.get(kv); if (!a) INST.set(kv, (a = createBuyStatus(kv))); return a; };
