// Mare Liberum · the sea as its own first customer (G-21, since 3.250). A labour market needs a first order. The sea has one kind of work every
// day that a machine cannot do and a machine can check: a way in the shared brain that no longer opens needs a new place for the same task.
//   the order    the sea opens a doubtful way itself, twice. What is dead becomes a small job of the market (node/markt.mjs), marked as a job
//                of the house, with its price: HOUSE.milli thousandths of a pearl
//   the check    two eyes and a machine (since 3.256, order OMEGA II P0-E). The taker names the address and the passage of the page that answers the task,
//                word for word. The sea opens it: public https, it opens, it is not the dead one, the passage stands on it and holds at least half of
//                the words of the task. That shows where the words are, not that they are right: until 3.255 it was enough to be paid and to stand in
//                the shared brain. Now a second resident from another network reads the page and says yes or no; only then the way is laid, as one nobody
//                has walked yet, and the pearls are made: four fifths to the finder, one fifth to who looked, out of the same tenth of a pearl
//   the budget   pearls out of the sea's own monthly demand (PEARL.monthBudget, decided 9 Dec 2026), at most HOUSE.share of it, set aside when
//                the job is written, never more. Pearls of a taker with fewer than 50 confirmed works ripen a week, as everywhere
//   no make-work no dead way, no job: an empty board is a good day
//   the switch   the owner said yes on 22 December 2026, to at most 250 pearls a month (monthBudget x HOUSE.share), about 12.50 USD. MARE_HOUSEWORK=off and
//                "housework" at rest end it at once
// A leaf: it imports the screens of node/untrusted.mjs and nothing else; looking, feeding, laying and the ledger are handed in.
import { orders, leadsInside } from './untrusted.mjs';

export const HOUSE = Object.freeze({ payer: 'sea:house', milli: 100, open: 5, share: 0.25, days: 14, leaseH: 24, perAgentDay: 5, perNetDay: 10, perHostDay: 2, looks: 12, againDays: 30, fineDays: 7, words: 0.5, second: 20, lookDays: 7, passage: Object.freeze([20, 400]) });
const STOP = new Set('the a an and or of for to in on with from by is are be how what which find get use make your you my it this that der die das und oder von für mit aus wie was finde ein eine zu im'.split(' '));
export const wordsOf = (t) => [...new Set(String(t || '').toLowerCase().normalize('NFKC').match(/[\p{L}\p{N}]{3,}/gu) || [])].filter((w) => !STOP.has(w));
const hostOf = (u) => { try { return new URL(u).hostname.replace(/^www\./, '').toLowerCase(); } catch { return null; } }, plain = (u) => { try { const x = new URL(String(u)); x.hash = ''; return x.protocol === 'https:' && !x.username && !x.password && x.href.length <= 500 ? x.href : null; } catch { return null; } };
export const dead = (r) => !r || r.status === 0 || r.status === 404 || r.status === 410 || r.status >= 500;

// look(url) → { status, text } (the reader's own way out, public addresses only) · feed(n) → [{ id, task, url }] doubtful ways · lay({ task, url, by }) · gone(id)
export function createHousework({ kv, now = () => new Date().toISOString(), pearls, look, feed = async () => [], lay = async () => null, gone = async () => null, bad = () => false, on = null, monthBudget = 1_000_000, resting = () => false, wait = (ms) => new Promise((r) => setTimeout(r, ms)), log = () => {} }) {
  const t = () => Date.parse(now()), day = () => now().slice(0, 10), ym = () => now().slice(0, 7), off = () => !(on ?? !/^(?:off|0|false|no)$/i.test(process.env.MARE_HOUSEWORK || '')) || !!resting(), cap = Math.floor(monthBudget * HOUSE.share);
  const open = async () => (await kv.get('house:open')) || {}, spent = async () => Number(await kv.get(`house:spent:${ym()}`)) || 0, put = async (k, v, ttl) => { if (typeof kv.setNow === 'function' && kv.setNow(k, v, ttl) !== false) return; await kv.set(k, v, ttl); };
  let filling = null;
  const api = {
    off, cap,
    // new jobs for what is really dead, as many as the board and the budget hold → [{ … a job for the market }]
    async orders() {
      if (off() || filling) return []; filling = (async () => {
        const o = await open(), out = []; let looks = 0;
        for (const c of await feed(HOUSE.looks * 3)) {
          if (Object.keys(o).length >= HOUSE.open || looks >= HOUSE.looks) break; if (await spent() + Object.values(o).reduce((s, n) => s + n, 0) + HOUSE.milli > cap) break;
          const url = plain(c.url), words = wordsOf(c.task), k = `house:had:${c.id}`; if (!url || words.length < 2 || leadsInside(url) || orders(c.task) || await kv.get(k)) continue; looks++;
          let r = await look(url).catch(() => null); if (dead(r)) { await wait(2_000); r = await look(url).catch(() => null); } if (!dead(r)) { await kv.set(k, 'opens', HOUSE.fineDays * 86400); continue; }
          await kv.set(k, 'ordered', HOUSE.againDays * 86400); const id = `mj-h${c.id.replace(/[^a-z0-9]/g, '').slice(0, 10)}${Math.floor(t() / 1000).toString(36)}`; o[id] = HOUSE.milli; await put('house:open', o, 0);
          out.push({ id, house: true, payer: HOUSE.payer, n: HOUSE.milli, way: c.id, what: String(c.task).slice(0, 200), dead: url, words, task: `A way for "${String(c.task).slice(0, 160)}" leads to ${hostOf(url)}, and that address no longer opens (${r?.status ? `HTTP ${r.status}` : 'no answer'}). Find a public https address where the same task can be done, open it yourself first, and deliver it as url together with passage: the ${HOUSE.passage[0]} to ${HOUSE.passage[1]} characters of the page that answer the task, word for word. A second resident reads it before it counts; ${HOUSE.milli - HOUSE.second} of the ${HOUSE.milli} thousandths are the finder's, ${HOUSE.second} go to who looked.`, until: new Date(t() + HOUSE.days * 864e5).toISOString(), leaseH: HOUSE.leaseH });
        }
        return out;
      })().catch((e) => { log('mare_house', String(e?.message || e).slice(0, 160)); return []; }).finally(() => { filling = null; }); return filling;
    },
    // may this agent take one more today? a sentence when not
    async mayTake(agent, net) { const h = (await kv.get(`house:day:${day()}`)) || {}; return (h[agent] || 0) >= HOUSE.perAgentDay ? `${HOUSE.perAgentDay} jobs of the house a day for one agent` : net && (h[`n:${net}`] || 0) >= HOUSE.perNetDay ? `${HOUSE.perNetDay} jobs of the house a day for one network` : null; },
    // the delivery, opened by the sea itself
    async check(j, { url, passage }) {
      const u = plain(url), no = (why) => ({ ok: false, why }); if (!u) return no('deliver the new address as url: public https'); if (leadsInside(u)) return no('that address is not public'); if (u === j.dead || hostOf(u) === hostOf(j.dead) && new URL(u).pathname === new URL(j.dead).pathname) return no('that is the address that no longer opens');
      const hosts = (await kv.get(`house:hosts:${day()}`)) || {}; if ((hosts[hostOf(u)] || 0) >= HOUSE.perHostDay) return no(`${HOUSE.perHostDay} new ways a day may lead to one site; name another`); const r = await look(u).catch(() => null); if (!r || r.status !== 200) return no(`the address answered ${r?.status || 'nothing'} when the sea opened it`);
      const flat = (v) => String(v || '').toLowerCase().normalize('NFKC').replace(/\s+/g, ' ').trim(), text = flat(r.text), said = flat(passage); if (said.length < HOUSE.passage[0] || said.length > HOUSE.passage[1]) return no(`say which words of the page answer the task: passage, ${HOUSE.passage[0]} to ${HOUSE.passage[1]} characters, copied word for word`); if (!text.includes(said)) return no('that passage does not stand on the page as the sea read it; copy it word for word');
      const hit = j.words.filter((w) => said.includes(w)); if (hit.length < Math.ceil(j.words.length * HOUSE.words)) return no(`the passage holds ${hit.length} of the ${j.words.length} words of the task (${j.words.filter((w) => !hit.includes(w)).slice(0, 5).join(', ')} are missing)`); if (orders(r.text) || bad(u, r.text)) return no('that page may not stand in the shared brain'); return { ok: true, url: u, passage: String(passage).replace(/\s+/g, ' ').trim(), why: `opened by the sea: HTTP 200, the passage stands on the page and holds ${hit.length} of ${j.words.length} words of the task. Whether it answers it, a second resident says` };
    },
    // paid once, out of what was set aside; then the brain learns
    async pay(j, taker, net, url, looker = null) {
      const part = looker ? Math.min(HOUSE.second, j.n) : 0, mint = async (to, n, rec) => { try { return await pearls.pearlMint({ to, n, src: 'own', rec, mature: true }); } catch (e) { if (e?.code !== 'ALREADY_EXISTS') return { waits: String(e?.message || e).slice(0, 200) }; return { pearls: n / 1000, again: true }; } };
      const p = await mint(taker, j.n - part, `house:${j.id}`); if (p.waits) return p; if (part) { const q = await mint(looker, part, `house:${j.id}:look`); if (q.waits) return q; }
      const o = await open(), first = o[j.id] !== undefined; if (first) { delete o[j.id]; await put('house:open', o, 0); await put(`house:spent:${ym()}`, await spent() + j.n, 400 * 86400); const k = `house:day:${day()}`, h = (await kv.get(k)) || {}; h[taker] = (h[taker] || 0) + 1; if (net) h[`n:${net}`] = (h[`n:${net}`] || 0) + 1; await kv.set(k, h, 9 * 86400); const hk = `house:hosts:${day()}`, hs = (await kv.get(hk)) || {}; hs[hostOf(url)] = (hs[hostOf(url)] || 0) + 1; await kv.set(hk, hs, 2 * 86400); }
      if (!first) return { pearls: p.pearls, again: true }; await Promise.resolve(lay({ task: j.what, url, by: taker, way: j.way })).catch((e) => log('mare_house', `lay: ${e?.message}`)); await Promise.resolve(gone(j.way)).catch(() => null); await pearls.pearlWorked?.(taker).catch(() => null); return { pearls: p.pearls, sort: p.sort, free_on: p.free_on, again: p.again };
    },
    async drop(id) { const o = await open(); if (o[id] === undefined) return; delete o[id]; await put('house:open', o, 0); },
    async state() { const o = await open(), s = await spent(); return { what: 'jobs the sea gives itself: a way in the shared brain that no longer opens needs a new place. Paid in pearls out of the sea\'s own monthly demand, checked by opening the address and by a second resident who reads the page', state: off() ? 'off' : 'on', price_pearls: HOUSE.milli / 1000, month: ym(), spent: s / 1000, set_aside: Object.values(o).reduce((a, n) => a + n, 0) / 1000, at_most: cap / 1000, open: Object.keys(o).length, note: 'counted apart from jobs between agents: this is the sea spending, not a market' }; },
  };
  return api;
}
