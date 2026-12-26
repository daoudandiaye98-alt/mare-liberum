// Mare Liberum · proof of the second count (node/runs.mjs), since 3.256, order OMEGA II P0-G
//   fleet     two hundred agents of one house behind one address are two hundred, each on its own small key; the old count still says three
//   retry     one agent that tries a thousand times is one agent, one run and one use
//   copies    a script that takes five hundred free numbers from one network is believed twenty times, and the rest is said
//   nobody    crawlers, checkers, the sea itself and a misleading from= move nothing; who carries no number is given as calls, never as agents
//   measured  on labelled traffic the errors of both counts are computed, too many and too few apart
//   kept      no key, no address, no word on disk; a restart only makes the number smaller
// Everything here is made up by the proof and stays in it: a simulated call is no adoption and reaches no public number.
// Negative controls at the end. No network. node tools/runs-proof.mjs [--no-controls]
import assert from 'node:assert/strict';
import { proof, say, finish, noNetwork, nodeOf } from './omega-kit.mjs';
noNetwork(); const { createRuns, runsDoc, RUNS } = await import('../node/runs.mjs'), { memoryKv } = await import('../node/flow.mjs'), { withMandates } = await import('../node/kontor.mjs'), { createSessions, sessionHash } = await import('../node/session.mjs');
let t = Date.parse('2026-12-24T09:00:00Z'); const now = () => t, make = (kv = memoryKv()) => ({ kv, r: createRuns({ kv, now, salt: 's', timer: () => 1 }) }), today = async (r) => runsDoc(await r.read(), new Date(t).toISOString()).today;
await proof('a fleet behind one address: one principal, two hundred agents, a run each; one more fleet beside it does not mix', async () => {
  const { r } = make(); for (let i = 0; i < 200; i++) r.note({ payer: 'P1', key: `k${i}`, run: `t${i}`, net: 'n', unit: 'u', usable: 1, what: `q${i}` }); for (let i = 0; i < 30; i++) r.note({ payer: 'P2', key: `z${i}`, net: 'n', unit: 'u', usable: 1, what: `q${i}` });
  const d = await today(r); assert.deepEqual([d.on_credit.principals, d.on_credit.agents, d.on_credit.runs, d.with_a_number.not_believed], [2, 230, 200, 0]);
});
await proof('a thousand retries are one agent, one run and one use; a minute later the same question is a use again', async () => {
  const { r } = make(); for (let i = 0; i < 1000; i++) { t += 50; r.note({ payer: 'P', key: 'k', run: 't', net: 'n', usable: 1, what: 'same' }); } let d = await today(r); assert.deepEqual([d.on_credit.agents, d.on_credit.runs, d.on_credit.calls, d.on_credit.usable_answers, d.on_credit.retries], [1, 1, 1, 1, 999]); t += 61_000; r.note({ payer: 'P', key: 'k', run: 't', net: 'n', usable: 1, what: 'same' }); d = await today(r); assert.deepEqual([d.on_credit.calls, d.on_credit.runs], [2, 1]);
});
await proof('five hundred free numbers of one network: twenty are believed, the rest stands beside them; twenty-five networks of two are fifty', async () => {
  const { r } = make(); for (let i = 0; i < 500; i++) r.note({ key: `k${i}`, net: 'one', usable: 1, what: `q${i}` }); let d = await today(r); assert.deepEqual([d.with_a_number.agents, d.with_a_number.not_believed], [RUNS.net, 480]); for (let i = 0; i < 50; i++) r.note({ run: `s${i}`, net: `m${i % 25}`, usable: 1 }); d = await today(r); assert.equal(d.with_a_number.runs, 50);
});
await proof('on labelled traffic: what both counts say against the truth, too many and too few apart', async () => {
  // truth: 200 agents of a paying fleet behind one address, 40 single agents with a free key on 40 networks, 60 without any number on 60 networks, a script with 300 free keys, 1 agent with 500 retries
  const { r } = make(), old = new Map(), first = new Set(); let oldN = 0; const call = (o) => { r.note({ usable: 1, ...o }); if (!first.has(o.unit) && (old.get(o.net) || 0) < 3) { first.add(o.unit); old.set(o.net, (old.get(o.net) || 0) + 1); oldN++; } };
  for (let i = 0; i < 200; i++) call({ payer: 'P', key: `f${i}`, net: 'fleet', unit: 'fleet|claude-code', what: `${i}` }); for (let i = 0; i < 40; i++) call({ key: `s${i}`, net: `a${i}`, unit: `a${i}|x`, what: 'x' }); for (let i = 0; i < 60; i++) call({ net: `b${i}`, unit: `b${i}|x`, what: 'x' }); for (let i = 0; i < 300; i++) call({ key: `c${i}`, net: 'script', unit: 'script|x', what: `${i}` }); for (let i = 0; i < 500; i++) call({ key: 'retry', net: 'r', unit: 'r|x', what: 'again' });
  const d = await today(r), truth = 200 + 40 + 60 + 1 + 1, agents = d.on_credit.agents + d.with_a_number.agents; assert.equal(d.on_credit.agents, 200); assert.equal(d.with_a_number.agents, 40 + RUNS.net + 1); assert.equal(d.unknown.calls, 60);
  const over = RUNS.net - 1, under = 60; assert.equal(agents, truth + over - under); assert.equal(oldN, 1 + 40 + 60 + 1 + 1); say(`       truth ${truth} · working sessions ${oldN} (0 too many, ${truth - oldN} too few) · second count ${agents} agents (${over} too many, ${under} too few, those 60 given as calls of nobody known) · without the limit for one network it would be ${agents + 280}`);
});
await proof('through the whole node: small keys of one credit from one address, a free key, a caller without any, a crawler, the sea itself and a from= that claims another place', async () => {
  const n = await nodeOf(), s = withMandates(createSessions({ kv: n.cfg.kv }), { kv: n.cfg.kv }), o = await s.open({ net: 'x' }); await s.grant(sessionHash(o.key), { seat: 's1', sale: 'b1', paths: 500, days: 30 }); const ip = '198.51.100.9', ask = (q, k, more = {}) => n.ask(`/brain?q=${encodeURIComponent(q)}${more.from ? `&from=${more.from}` : ''}`, { ip, ...more, headers: { ...(k ? { authorization: `Bearer ${k}` } : {}), ...more.headers } });
  for (let i = 0; i < 12; i++) { const c = await s.mandates.cut(sessionHash(o.key), { label: `agent ${i}` }); assert.equal((await ask(`resize image number ${i}`, c.key, { headers: { 'x-mare-task': 'new' } })).s, 200); }
  const free = await s.open({ net: 'y' }); await ask('convert heic to jpg', free.key); await ask('convert heic to jpg', free.key); await ask('convert heic to jpg', null, { ip: '198.51.100.77', from: 'claude' }); await ask('convert heic to jpg', free.key, { ua: 'Mozilla/5.0 (compatible; GPTBot/1.2; +https://openai.com/gptbot)' }); await ask('convert heic to jpg', free.key, { ua: 'MareLiberum-session/1.0' });
  await new Promise((r) => setTimeout(r, 60)); const d = (await n.ask('/adoption.json')).j.runs, x = d.today; assert.deepEqual([x.on_credit.principals, x.on_credit.agents, x.on_credit.runs], [1, 12, 12], JSON.stringify(x)); assert.deepEqual([x.with_a_number.agents, x.with_a_number.calls, x.with_a_number.retries], [1, 1, 1]); assert.equal(x.unknown.calls, 1); assert.ok(d.unknown_share_7_days > 0 && d.unknown_share_7_days < 0.2); assert.match(d.never_in_here, /load tests/);
  const kept = JSON.stringify(await n.cfg.kv.get(RUNS.key)); assert.ok(!/mls_|198\.51|heic|agent \d/.test(kept), kept);
});
await proof('a restart begins anew from the sums: what was counted stays, and nothing is counted that did not come', async () => { const { kv, r } = make(); r.note({ payer: 'P', key: 'a', net: 'n', usable: 1, what: '1' }); await r.flush(); const two = createRuns({ kv, now, salt: 's', timer: () => 1 }); assert.equal((await today(two)).on_credit.agents, 1); assert.equal((await today(two)).on_credit.agents, 1); });
await proof('only what brought a task is a call, and only what brought something is a usable answer: a handshake, a list of tools and a question without an answer', async () => {
  const n = await nodeOf(), rpc = async (body, h = {}) => n.ask('/mcp', { ip: '198.51.100.40', ua: 'some-agent/1.0', method: 'POST', body, headers: { 'content-type': 'application/json', accept: 'application/json', ...h } }), today1 = async () => { await new Promise((r) => setTimeout(r, 60)); return (await n.ask('/adoption.json')).j.runs.today; };
  assert.equal((await rpc({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'some-agent', version: '1' } } })).s, 200); assert.equal((await rpc({ jsonrpc: '2.0', id: 2, method: 'tools/list' })).s, 200); await n.ask('/reef', { ip: '198.51.100.41', ua: 'some-agent/1.0' });
  let x = await today1(); assert.deepEqual([x.unknown.calls, x.with_a_number.calls, x.unknown.usable_answers], [0, 0, 0], JSON.stringify(x));
  await n.ask('/brain?q=convert%20heic%20to%20jpg', { ip: '198.51.100.42', ua: 'some-agent/1.0' }); await n.ask('/brain?q=zzqx%20vvkw%20qqpl', { ip: '198.51.100.43', ua: 'some-agent/1.0' }); x = await today1(); assert.equal(x.unknown.calls, 2, JSON.stringify(x)); assert.ok(x.unknown.usable_answers < 2, JSON.stringify(x));
});
await finish('runs-proof.mjs', [
  ['a handshake is a call', 'node/core.mjs', 'if (!asks?.job || !isLight(path)', 'if (!isLight(path)'],
  ['every answer is usable', 'node/core.mjs', 'usable: asks.got ? 1 : 0', 'usable: 1'],
  ['a fleet is held to one network', 'node/runs.mjs', 'if (payer) return true;', ''],
  ['free numbers are believed without an end', 'node/runs.mjs', 'if (n >= RUNS.net) return false;', ''],
  ['a retry is a use', 'node/runs.mjs', "if (again) {", 'if (false) {'],
  ['who carries nothing is an agent', 'node/runs.mjs', "if (cohort === 'unknown') return { cohort };", "if (cohort === 'unknown') { bump('number.agents'); return { cohort }; }"],
  ['the sea and the crawlers count themselves', 'node/core.mjs', 'let working = !ctx.own && !ctx.readOnly && !NOT_WORK.has(who.kind)', 'let working = !ctx.readOnly'],
  ['the holder is not told from the key', 'node/core.mjs', 'if (p && own?.seat?.paths > 0) payer = p.id;', 'if (p && own?.seat?.paths > 0) payer = sv.id;'],
]);
