// Mare Liberum · proof of the bets (node/bets.mjs, config/bets.json), since 3.250 (order G-13). Negative controls at the end. No network.
// node tools/bets-proof.mjs [--no-controls]
import assert from 'node:assert/strict';
import { proof, say, finish, noNetwork, nodeOf } from './omega-kit.mjs';
noNetwork(); const { createBets, badBet, loadBets } = await import('../node/bets.mjs'), { memoryKv } = await import('../node/flow.mjs'), T = (d) => Date.parse(`${d}T12:00:00Z`);
const bet = (o = {}) => ({ id: 'a-bet', made: '2026-12-01', until: '2026-12-10', belief: 'it works', number: 'hits a day', measure: 'm', goal: ['at least', 5], otherwise: 'we stop it', ...o });
say('the bets');
await proof('every bet of the house has a belief, a number, a day after the day it was made, and a consequence', () => { const l = loadBets(); assert.ok(l.length >= 6); for (const b of l) assert.equal(badBet(b), null, b.id); assert.equal(new Set(l.map((b) => b.id)).size, l.length); assert.equal(badBet(bet({ until: '2026-11-01' })), 'until'); assert.equal(badBet(bet({ otherwise: '' })), 'otherwise'); });
await proof('open until its day has ended, then closed once and for good, won or lost; no number is lost', async () => {
  let t = T('2026-12-10'), v = 9; const kv = memoryKv(), b = [bet(), bet({ id: 'low', goal: ['at most', 1.2] }), bet({ id: 'none', measure: 'x' }), bet({ id: 'breaks', measure: 'y' })], x = createBets({ kv, bets: b, measures: { m: async () => v, y: async () => { throw new Error('no'); } }, now: () => t });
  let d = await x.look(); assert.equal(d.open, 4); assert.equal(d.bets[0].there, true); assert.equal(d.bets[2].value, null); t = T('2026-12-11'); d = await x.look(); assert.deepEqual(d.bets.map((y) => y.state), ['won', 'lost', 'lost', 'lost']); v = 0; t = T('2026-12-30'); d = await x.look(); assert.equal(d.bets[0].state, 'won'); assert.equal(d.bets[0].value, 9); assert.equal(d.bets[0].closed_on, '2026-12-11');
  // a day or a goal that is changed afterwards changes nothing
  d = await createBets({ kv, bets: [bet({ until: '2027-06-01' }), bet({ id: 'low', goal: ['at most', 99] })], measures: { m: async () => 0 }, now: () => t }).look(); assert.equal(d.bets[0].state, 'won'); assert.match(d.bets[0].note, /result stands/); assert.equal(d.bets[1].state, 'lost'); assert.deepEqual(d.bets[1].goal, ['at most', 1.2]);
});
await proof('at the door: page and data, no number invented', async () => { const N = await nodeOf(), j = (await N.ask('/bets.json')).j; assert.equal(j.bets.length, loadBets().length); for (const b of j.bets) assert.ok(b.value === null || Number.isFinite(b.value), b.id); const p = await N.ask('/bets', { accept: 'text/html' }); assert.equal(p.s, 200); assert.match(p.x, /no number yet/); });
await finish('bets-proof.mjs', [['closed before its day has ended', 'node/bets.mjs', 'if (today > b.until)', 'if (today >= b.until)'], ['no number is a win', 'node/bets.mjs', 'const meets = (goal, v) => Number.isFinite(v) &&', 'const meets = (goal, v) => v === null ||'], ['a closed bet is looked at again', 'node/bets.mjs', 'if (wrote) await kv.set', 'if (false) await kv.set']]);
