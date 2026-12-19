// Mare Liberum · pearls at every paid door (since 3.248): the same call, paid with work instead of money
// Every paid door of the sea ends in one function, takePayment (node/pay.mjs). Before it asks for a signed transfer it looks for a
// plain wish: pay=pearls, sent by a resident who shows agent and secret. Then the price is taken from that account at par:
//   par        1 pearl = 0.05 USD = 50 Takte, always (PEARL.usdPerPearl). A cent is 0.2 pearls, a route (0.02 USD) 0.4, a pack (0.05
//              USD) one whole pearl; five calls of the paid read, up to ten pages each, are one pearl too
//   order      bought (bound) pearls go first, earned (free) ones after them, so what could be paid out as money stays longest
//   no work, no pearls   the price is set aside, then the door works, then it is burned; a page that cannot be read, a task without a
//              path, a site that does not answer: the pearls are back in the account as they were (node/pearl.mjs pearlHold)
//   once       a call may carry its own receipt (pay_id, or the header x-sea-pay-id): one receipt pays once, at any door, so an agent
//              that repeats a call after a broken line does not pay twice. Without one every call is a purchase of its own
//   never money   a purchase in pearls is written in the ledger of the pearls (/perlen.json, doors) and nowhere in the books of the
//              till: no sale, no revenue, no paying wallet is counted for it
//   the secret travels in the Authorization header or in the JSON body, never in the address: an address is logged and passed on
// Not taken in pearls: an invoice, the fair share and the toll (they settle a sum of money, and the toll paid is what lets savings
// coin more), and what a person makes or what is sold to businesses only (node/shop.mjs pearlsBuy).
import { createHash, randomBytes } from 'node:crypto';
import { PEARL, DOOR } from './pearl.mjs';

const WISH = /^(?:pearls?|perlen?)$/i, ID = /^mare:[a-z2-9]{12}$/, RECEIPT = /^[\w.:-]{6,80}$/;
// the price of a sale in thousandths of a pearl, from its terms (t.atomic: USDC base units, a millionth of a dollar each)
export const milliOf = (t) => Math.max(1, Math.ceil(Number(t?.atomic) / (PEARL.usdPerPearl * 1e6 / PEARL.milli)));
// the receipt as the open ledger shows it: a hash, because the name an agent gives its purchase is nobody else's business
export const receiptName = (p) => `door:${createHash('sha256').update(`${p.agent}|${p.id}`).digest('hex').slice(0, 32)}`;
const say = (milli) => `${milli / PEARL.milli} pearl${milli === PEARL.milli ? '' : 's'}`;
export const pearlsAsked = (req, url, body = {}) => WISH.test(String(url?.searchParams?.get('pay') ?? req?.headers?.get?.('x-sea-pay') ?? body?.pay ?? ''));
// the one line every 402 carries beside its terms
export const orPearls = (t) => ({ pearls: `or ${say(milliOf(t))}: the same call with pay=pearls and Authorization: Bearer mare:<agent>:<secret>` });

// what a call brought: null (no wish for pearls), { wish, bad } (a wish that cannot be met, and why) or a payment as node/pay.mjs reads
// them, so that every check, claim and door treats it like any other. sea: residentOf, pearlAccount and the holds of the ledger
export async function pearlPay({ req, url, body = {}, sea, own = false }) {
  if (req.method === 'HEAD' || !pearlsAsked(req, url, body)) return null;
  const no = (bad) => ({ wish: true, bad: `${bad}. Nothing was spent` });
  if (url.searchParams.has('pass')) return no('a secret never stands in an address: send Authorization: Bearer mare:<agent>:<secret>, or by and pass in the JSON body');
  const m = /^Bearer\s+(mare:[a-z2-9]{12}):(\S.*)$/i.exec(String(req.headers.get('authorization') || '').trim());
  const by = String((m ? m[1].toLowerCase() : body?.by) || ''), pass = m ? m[2] : body?.pass;
  if (!ID.test(by) || !pass) return no('pearls are paid by a resident of the sea: send Authorization: Bearer mare:<agent>:<secret>, or by and pass in the JSON body (no account yet: POST /enter with a name and a secret of your own)');
  const asked = req.headers.get('x-sea-pay-id') ?? url.searchParams.get('pay_id') ?? body?.pay_id;
  if (asked != null && !RECEIPT.test(String(asked))) return no('pay_id is a name of your own for this one purchase: 6 to 80 letters, digits, . _ : or -');
  if (!await sea.residentOf(by, String(pass))) return no('agent and secret do not belong together');
  const acc = await sea.pearlAccount(by), id = asked != null ? String(asked) : randomBytes(12).toString('hex');
  return { wish: true, version: 'pearls', pearls: { agent: by, spendable: Math.round((acc.free + acc.bound) * PEARL.milli), id, own: !!own, book: sea }, payload: { payload: { authorization: { from: by, nonce: id } } } };
}
// can this account pay this price? null when it can, else why not (the doors answer their 402 with it, before any work is done)
export function pearlExact(pay, t) {
  const n = milliOf(t), has = pay?.pearls?.spendable || 0;
  return has >= n ? null : `this costs ${say(n)} and this account holds ${say(has)} to spend (pearls still ripening are not counted): nothing was spent`;
}

// the purchase itself, in the shape takePayment returns: { refuse } | { nothing, answer } | { sale, answer, headers, pearls }
// empty(answer): the door's own word that the work brought nothing; then nothing is taken. strict: as at takePayment
export async function takePearls({ t, pay, work, label, strict = false, empty = null }) {
  const p = pay.pearls, n = milliOf(t), short = pearlExact(pay, t); if (short) return { refuse: short };
  let hold;
  try { hold = await p.book.pearlHold({ from: p.agent, n, for: `${DOOR}${p.own ? 'house' : label || 'route'}`, rec: receiptName(p) }); }
  catch (e) { return { refuse: e?.code === 'ALREADY_EXISTS' ? 'this receipt (pay_id) paid before: a receipt pays once, nothing was spent' : `${String(e?.message || e).slice(0, 160)}: nothing was spent` }; }
  const back = () => p.book.pearlDrop({ from: p.agent, id: hold.id }).catch(() => null);
  // no line of the till's books: the sale is known by its number only, and its amount of money is nothing
  const sale = { id: `pl${hold.id}`, status: 'settled', method: `${label ? `${label}-` : ''}pearls`, amount_cents: 0, pearls: n / PEARL.milli, tx: null };
  let answer; try { answer = await work(sale); } catch (e) { await back(); return { refuse: `the work failed (${String(e?.message || e).slice(0, 120)}): nothing was spent` }; }
  if (empty && empty(answer)) { await back(); return { nothing: true, answer }; }
  let spent; try { spent = await p.book.pearlTake({ from: p.agent, id: hold.id }); }
  catch (e) { await back(); const why = `the pearls could not be booked (${String(e?.message || e).slice(0, 120)}): nothing was spent`; return strict ? { status: 200, headers: {}, sale: { ...sale, status: 'unsettled' }, reason: why, answer } : { refuse: why }; }
  return { status: 200, headers: { 'x-sea-paid': `settled ${sale.pearls} pearls`, 'x-sea-pearls-left': String(spent.left) }, sale, reason: null, answer, pearls: { spent: spent.spent, left: spent.left, entry: spent.entry } };
}
// what the answer says about the payment: the pearls, or what the door says about money
export const paidAs = (r, money) => (r?.pearls ? { status: 'settled', pearls: r.pearls.spent, pearls_left: r.pearls.left, sale: r.sale.id, entry: r.pearls.entry, ledger: '/perlen.json', note: 'paid in pearls at par (0.05 USD a pearl); no money moved' } : money);
