// Mare Liberum · the bets (since 3.250, order G-13): every larger piece of work of this house is entered before anyone knows how it goes: what we believe, the
// number that shows it, the day, and what is done when the number does not come. The sea reads the number itself; on the day the result is written down once
// and stays, the lost ones as well. No number on the day is a lost bet: what nobody can measure has not worked.
import { readFileSync } from 'node:fs';
import { page, esc } from './pages.mjs';

export const BETS = Object.freeze({ door: '/bets', key: 'bets:closed', states: ['open', 'won', 'lost'] });
export const loadBets = () => JSON.parse(readFileSync(new URL('../config/bets.json', import.meta.url), 'utf8')).bets;
const DAY = /^\d{4}-\d\d-\d\d$/;
export function badBet(b) { if (!/^[a-z0-9-]{3,40}$/.test(b?.id || '')) return 'id'; for (const k of ['belief', 'number', 'measure', 'otherwise']) if (typeof b[k] !== 'string' || b[k].length < (k === 'measure' ? 1 : 3) || b[k].length > 240) return k; if (!['at least', 'at most'].includes(b.goal?.[0]) || !Number.isFinite(b.goal[1])) return 'goal'; if (!DAY.test(b.made) || !DAY.test(b.until) || b.until <= b.made) return 'until'; return null; }
const meets = (goal, v) => Number.isFinite(v) && (goal[0] === 'at least' ? v >= goal[1] : v <= goal[1]);
// measures: { name: async () => number | null }; closed on the first look after the day has ended (UTC)
export function createBets({ kv, bets, measures = {}, now = () => Date.now() }) {
  let chain = Promise.resolve(); const serial = (fn) => { const p = chain.then(fn, fn); chain = p.then(() => {}, () => {}); return p; }, read = async (m) => { try { const v = await measures[m]?.(); return Number.isFinite(v) ? Math.round(v * 1000) / 1000 : null; } catch { return null; } };
  return { look: () => serial(async () => { const today = new Date(now()).toISOString().slice(0, 10), done = (await kv.get(BETS.key)) || {}, out = []; let wrote = false;
    for (const b of bets) { let end = done[b.id]; if (end && end.until !== b.until) end = { ...end, moved: b.until }; if (!end) { const v = await read(b.measure); if (today > b.until) { end = done[b.id] = { value: v, state: meets(b.goal, v) ? 'won' : 'lost', on: today, until: b.until, goal: b.goal }; wrote = true; } else { out.push({ ...b, state: 'open', value: v, there: meets(b.goal, v) }); continue; } } out.push({ ...b, goal: end.goal, state: end.state, value: end.value, closed_on: end.on, ...(end.moved ? { note: `the day was changed to ${end.moved} after the bet was closed; the result stands` } : {}) }); }
    if (wrote) await kv.set(BETS.key, done, 4000 * 86_400); return { what: 'What this house believes about its own work, the number that shows it, and how it went. Lost bets stay here.', bets: out, open: out.filter((b) => b.state === 'open').length, won: out.filter((b) => b.state === 'won').length, lost: out.filter((b) => b.state === 'lost').length }; }) };
}
export function betsPage(base, d) {
  const say = (b) => (b.state === 'open' ? `open until ${b.until}` : b.state), rows = d.bets.map((b) => `<tr><td>${esc(b.belief)}</td><td>${esc(b.number)}: ${esc(b.goal[0])} ${b.goal[1]}</td><td>${b.value === null || b.value === undefined ? 'no number yet' : b.value}</td><td>${esc(say(b))}</td><td>${esc(b.otherwise)}</td></tr>`).join('');
  return page(base, BETS.door, 'Bets on our own work, lost ones included · Mare Liberum', 'What this house believes about its own work, the number that shows it, the day it is decided, and what happens when the number does not come.', `<h1>Bets on our own work</h1><p class="lead">Before we build something larger we say what we believe, which number shows it and by when. On the day the sea reads the number itself. Lost bets stay here.</p><p class="pulse"><b>${d.open}</b> open · <b>${d.won}</b> won · <b>${d.lost}</b> lost</p><div class="tw"><table class="tbl"><thead><tr><th>We believe</th><th>The number</th><th>Now</th><th>State</th><th>If it does not come</th></tr></thead><tbody>${rows}</tbody></table></div><p><small>No number on the day is a lost bet. <a href="${BETS.door}.json">As data</a></small></p>`);
}
