// Mare Liberum · proof of the two halves (node/halves.mjs, halvesdoor.mjs), since 3.250 (order OMEGA-23, G-14): drawn by lot, weighed with the customer's
// own bill, bounds that hold on made-up fleets with a known truth, a share only after a yes, never paid twice.
// Negative controls at the end. No network. node tools/halves-proof.mjs [--no-controls]
import assert from 'node:assert/strict';
import { proof, say, finish, noNetwork, nodeOf } from './omega-kit.mjs';
noNetwork(); const { weigh, drawn, numbers, HALVES } = await import('../node/halves.mjs'), { check, SCHEMAS } = await import('../node/omega.mjs'), G = numbers('a proof');
const norm = () => { let u = 0; while (!u) u = G(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * G()); };
const fleet = (seed, n, cut, q = 0.9, qw = q) => drawn(seed, n).map((half) => { const tasks = 40 + Math.floor(G() * 40); let solved = 0; for (let i = 0; i < tasks; i++) if (G() < (half === 'with' ? qw : q)) solved++; return { half, tasks, solved, micro: Math.round(tasks * Math.exp(norm() * 0.5) * 0.05 * (half === 'with' ? 1 - cut : 1) * 1e6) }; });
say('two halves');
await proof('the draw is by lot, equal to one unit, the same again from its seed, and favours nobody', () => {
  for (const n of [10, 11, 37]) { const a = drawn('x', n), w = a.filter((h) => h === 'with').length; assert.ok(Math.abs(2 * w - n) <= 1); assert.deepEqual(a, drawn('x', n)); }
  let first = 0; for (let i = 0; i < 2000; i++) first += drawn(`s${i}`, 11)[0] === 'with'; assert.ok(first > 900 && first < 1100, String(first));
});
await proof('the bounds hold: where nothing is saved, and where 30 % is, the lower bound stands above the truth at most once in 20 times', () => {
  for (const n of [10, 20, 60]) for (const cut of [0, 0.3]) { let above = 0, inside = 0; const N = 800; for (let k = 0; k < N; k++) { const seed = `${n}:${cut}:${k}`, rows = fleet(seed, n, cut), e = weigh({ seed, rows }), w = rows.filter((r) => r.half === 'with').reduce((a, r) => a + r.solved, 0), truth = ((Math.exp(0.125) * 0.05) / 0.9) * cut * w * 1e6; if (e.interval_micro[0] > truth) above++; else if (e.interval_micro[1] >= truth) inside++; } say(`       ${n} units, ${cut * 100} % saved: too high ${((above / N) * 100).toFixed(1)} %, inside ${((inside / N) * 100).toFixed(1)} %`); assert.ok(above / N <= 0.05, `${n} ${cut} ${above / N}`); assert.ok(inside / N >= 0.88); }
});
await proof('by hand: cost of a solved task, the sea\'s own price taken off; too few units or tasks say nothing', () => {
  const rows = Array.from({ length: 10 }, (_, i) => ({ half: i < 5 ? 'with' : 'without', tasks: 10, solved: 8, micro: i < 5 ? 600_000 : 1_000_000 })), e = weigh({ seed: 'z', rows, addedMicro: 500_000 });
  assert.equal(e.net_micro, 1_500_000); assert.deepEqual(e.interval_micro, [1_500_000, 1_500_000]); assert.equal(e.with.usd_per_solved, 0.075); assert.equal(e.without.usd_per_solved, 0.125); assert.equal(weigh({ seed: 'z', rows: rows.slice(1) }).enough, false); assert.equal(weigh({ seed: 'z', rows: rows.map((r) => ({ ...r, tasks: 5, solved: 5 })) }).net_micro, null);
});
const N = await nodeOf(), post = (b) => N.ask('/halves', { method: 'POST', body: b }), week = (d, f) => d.units.map((u) => f(u.half === 'with'));
await proof('at the door: names are not kept, a line that says another half is refused, nothing is asked without a yes', async () => {
  const d = (await post({ units: Array.from({ length: 12 }, (_, i) => `agent-of-berta-${i}`) })).j; assert.match(d.draw, /^h[0-9a-f]{15}$/); assert.ok(!JSON.stringify(await N.cfg.kv.get(`halves:${d.draw}`)).includes('berta'));
  const rows = week(d, (w) => ({ tasks: 50, solved: 45, cost_usd: w ? 3 : 5 })), r = await post({ draw: d.draw, rows, sea_cost_usd: 1 }); assert.equal(r.s, 200, r.x); assert.equal(r.j.agreed, null); assert.equal(r.j.value.fee_micro, 0); assert.equal(r.j.value.net_micro, 11_000_000); assert.deepEqual(check(SCHEMAS.value_receipt, r.j.value), []);
  assert.equal(r.j.offer.lower_bound_usd, 11); assert.equal(r.j.offer.would_be_usd, 1.65); assert.equal((await post({ draw: d.draw, rows: rows.map((x, i) => ({ ...x, half: d.units[i].half === 'with' ? 'without' : 'with' })) })).s, 422); assert.equal((await post({ draw: d.draw, rows: rows.slice(1) })).s, 422); assert.equal((await post({ draw: 'h000000000000000', rows })).s, 404);
  for (const accept of [{ share: 0.15, cap_usd: 5 }, { yes: true, share: 0.5, cap_usd: 5 }, { yes: true, share: 0.15 }]) assert.equal((await post({ draw: d.draw, rows, accept })).s, 422); assert.equal((await post({ draw: d.draw, rows, plan: true, accept: { yes: true, share: 0.15, cap_usd: 5 } })).s, 409);
  const kept = JSON.stringify(await N.cfg.kv.get(`halves:${d.draw}`)); assert.ok(!/solved|cost/.test(kept), 'no bill is kept');
});
await proof('a yes makes one receipt, at most the limit, at most a fifth, and the same one again; the pay door asks for exactly this sum', async () => {
  const d = (await post({ units: 12 })).j, rows = week(d, (w) => ({ tasks: 50, solved: 45, cost_usd: w ? 3 : 5 })), yes = (cap, share = 0.2) => post({ draw: d.draw, rows, accept: { yes: true, share, cap_usd: cap } }), a = (await yes(1.5)).j; assert.equal(a.agreed.fee_usd, 1.5); assert.ok(a.agreed.you_keep_at_least >= 0.8); assert.equal(a.value.net_micro, 10_500_000); assert.equal(a.value.eligible_for_fee, true);
  const b = (await yes(100)).j; assert.equal(b.agreed.receipt, a.agreed.receipt); assert.equal(b.agreed.fee_usd, 1.5); const s = await N.ask(`/fair/r/${a.agreed.receipt}.json`); assert.equal(s.j.fair_share_usd.mid, '1.500000'); assert.equal(s.j.comparison, d.draw); assert.equal((await N.ask(`/fair/r/${a.agreed.receipt}`, { accept: 'text/html' })).s, 200);
});
await proof('worse answers with the sea are no saving; a loss is shown as one', async () => {
  const d = (await post({ units: 12 })).j, r = (await post({ draw: d.draw, rows: week(d, (w) => ({ tasks: 50, solved: w ? 40 : 45, cost_usd: w ? 1 : 5 })) })).j; assert.equal(r.value.eligible_for_fee, false); assert.match(r.value.why_not, /worse/); assert.equal(r.offer, null);
  const l = (await post({ draw: d.draw, rows: week(d, (w) => ({ tasks: 50, solved: 45, cost_usd: w ? 6 : 5 })) })).j; assert.ok(l.net_micro < 0); assert.equal(l.offer, null); assert.equal(l.value.eligible_for_fee, false);
});
await proof('the pages in both languages, the data, and every contract as a schema', async () => {
  for (const [p, l] of [['/halves', 'en'], ['/de/vergleich', 'de']]) { const r = await N.ask(p, { accept: 'text/html' }); assert.equal(r.s, 200); assert.match(r.x, new RegExp(`<html[^>]*lang="${l}"`)); const js = [...r.x.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]); for (const c of js) new Function(c); }
  assert.equal((await N.ask('/halves')).j.price, 'nothing'); const all = (await N.ask('/schemas')).j.schemas; assert.equal(all.length, 1 + Object.keys(SCHEMAS).length); for (const u of all.slice(1)) { const r = await N.ask(new URL(u).pathname); assert.equal(r.s, 200, u); assert.match(r.j.$schema || '', /json-schema/, u); assert.ok(!/"additionalProperties": false/.test(r.x) && /ignore what you do not know/.test(r.j.$comment), `${u}: a new field breaks nobody`); assert.equal(r.j.$id, u.replace(/^https:\/\/[^/]+/, 'https://mareliberum.dev'), u); }
});
await finish('halves-proof.mjs', [['the paper of a form refuses new fields', 'node/halvesdoor.mjs', "x === false ? true : opened(x)", 'opened(x)'], ['the bounds are not widened for few units', 'node/halves.mjs', '* Math.sqrt((df + 1) / df)', '* 0.5'], ['a share without a yes', 'node/halves.mjs', '&& accept.yes === true', ''], ['a second yes makes a second receipt', 'node/halves.mjs', 'if (cur.receipt) return', 'if (false) return'], ['worse answers count as a saving', 'node/halves.mjs', '&& e.quality_delta >= 0 &&', '&&'], ['the price of the sea is forgotten', 'node/halves.mjs', 'net = saved(w, o) - addedMicro', 'net = saved(w, o)']]);
