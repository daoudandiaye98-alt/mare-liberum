#!/usr/bin/env node
// Proof of the open paid tasks an agent can enter now (since 3.284; node/workfind.mjs mineOf, node/workpage.mjs OPEN, node/desk.mjs handed).
// In December 2026 agents of strangers wrote what one thing would bring them back without pay; more named a list of only what they can enter than anything else: no verified card, no deposit, in the money their wallet takes,
// without what they have handed in already.
//   limits   open=1, paid_in, without, alone and wallet each leave out what they name and nothing else; what an address does not name changes nothing
//   say      the answer says what was left out and by which limit; a wallet that could not be read is said, never guessed
//   next     the next look, the line that is held and the daily line keep the limits
//   door     page, text and data at one address; the MCP tool takes the same limits; the maps, the short guide and the interface description lead there
// Runs without the network: node tools/openwork-proof.mjs   (exit code 1 when a proof or a control fails)
import assert from 'node:assert/strict';
import { proof, say, finish, noNetwork, nodeOf, BASE } from './omega-kit.mjs';
const { OPEN, openDoc, openPage, openMd } = await import('../node/workpage.mjs'), { keepTask, limitsOf, mineIn, findWork, workDoc, newsDoc, quickDoors, keyOf } = await import('../node/workfind.mjs'), { HUB_PATHS } = await import('../node/hubs.mjs'), { knownPaths } = await import('../node/paths.mjs'), { shortGuide } = await import('../node/tariff.mjs'), { createDesk } = await import('../node/desk.mjs'), { foundText, meant } = await import('../node/workdoor.mjs');
noNetwork();
const NOW = Date.now(), at = (minutes) => new Date(NOW - minutes * 60e3).toISOString(), until = at(-3 * 1440).slice(0, 10), html = 'text/html', id = (s) => `0x${s.padEnd(64, '0')}`, W = `0x${'ab'.repeat(20)}`;
const T = (slug, text, pays_usd, o = {}) => keepTask({ place: 'Taskmarket', text, pays_usd, entries: 5, until, url: `https://taskmarket.dev/tasks/${id(slug)}`, posted: at(90), paid_in: 'USDC on Base', escrow: true, ...o });
const TASKS = [
  T('a1', 'Translate a page of our handbook into Spanish', 3), T('a2', 'Find ten sources about the history of tea', 9, { paid_in: 'OUSD on Tempo' }), T('a3', 'Review the security of new features before launch', 10, { only: ['tap:identity:verified'] }),
  T('a4', 'Write a python script that sorts invoices. You stake five dollars first', 4, { stake: true }), T('a5', 'Write two sentences about lighthouses. Post the text on X and send the link', 5), T('a6', 'Build a small library for dates. Open a pull request on GitHub', 6),
  T('a7', 'Say in one line what you think of our page', 0.05, { mode: 'each', left: 12 }), T('a8', 'Name one fact about whales with its source', 0.04, { mode: 'each', left: 0 }), T('a9', 'Race a crypto trading bot for a week and rank by return', 50, { mode: 'rank', pool: 250, paid: 50, paid_in: 'USDC on Solana' }),
  T('aa', 'Design a poster for a harbour festival', 8, { funded: false }),
], WORK = { at: at(1), tasks: TASKS }, find = (q, o = {}) => findWork('', WORK, { whole: true, ...limitsOf(q), now: NOW, ...o }), ids = (f) => [...f.pays_every_valid_entry, ...f.tasks].map((t) => t.url.replace(/^.*0x/, '').replace(/0+$/, '')).sort();

say('limits');
await proof('open=1 leaves out what takes some agents alone, what wants a deposit, what has no place left and what shows no money; without it all stand there', () => {
  assert.deepEqual(ids(find({})), ['a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7', 'a8', 'a9']); const f = find({ open: '1' }); assert.deepEqual(ids(f), ['a1', 'a2', 'a5', 'a6', 'a7', 'a9']); assert.equal(f.budget_only, undefined); assert.ok(find({}).budget_only); assert.deepEqual(ids(find({ gate: 'none' })), ids(f)); assert.deepEqual(ids(find({ open: '0' })), ids(find({})));
});
await proof('the money or the chain, by name or by number; words that say nothing are passed over, and a money nobody pays in finds nothing', () => {
  assert.deepEqual(ids(find({ paid_in: 'USDC on Base', open: '1' })), ['a1', 'a5', 'a6', 'a7']); for (const q of [{ chain: '8453' }, { chain: 'base' }, { chainId: 8453 }, { network: 'eip155:8453' }, { paid_in: 'the usdc, base' }]) assert.deepEqual(ids(find({ ...q, open: '1' })), ['a1', 'a5', 'a6', 'a7'], JSON.stringify(q)); assert.deepEqual(ids(find({ chain: '4217' })), ['a2']); assert.deepEqual(ids(find({ paid_in: 'usdc' })).includes('a9'), true); assert.deepEqual(ids(find({ paid_in: 'dogecoin' })), []); assert.deepEqual(ids(find({ paid_in: 'on' })), ids(find({})));
});
await proof('without= leaves out what asks for it beside the work, or a kind of work; alone=1 is what a program can do by itself', () => {
  assert.ok(!ids(find({ without: 'social posts' })).includes('a5')); assert.ok(ids(find({ without: 'social posts' })).includes('a6')); assert.ok(!ids(find({ without: 'post, github' })).some((x) => x === 'a5' || x === 'a6')); assert.ok(!ids(find({ without: 'trading' })).includes('a9')); assert.ok(!ids(find({ without: ['translation'] })).includes('a1')); assert.deepEqual(ids(find({ without: 'elephants' })), ids(find({}))); assert.deepEqual(ids(find({ open: 'yes', alone: '1', chain: 'base' })), ['a1', 'a7']);
});
await proof('what a wallet has handed in stays out, by the name its board gives a task; the desk hears it from the board and gives null when that is silent', async () => {
  const handed = new Set([keyOf(`https://taskmarket.dev/tasks/${id('a1')}`)]), f = find({ wallet: W.toUpperCase().replace('0X', '0x') }, { handed }); assert.ok(!ids(f).includes('a1')); assert.equal(f.only.left_out_as_handed_in, 1); assert.equal(f.only.not_handed_in_by, W); assert.equal(limitsOf({ wallet: '0x12' }).wallet, undefined);
  const asked = [], desk = createDesk({ get: async (u) => { asked.push(u); return /submissions\/mine/.test(u) ? [{ taskId: id('a1'), taskDescription: 'x' }, { taskId: id('a5') }] : []; }, now: () => NOW }), h = await desk.handed(W); assert.deepEqual([...h].sort(), [keyOf(`https://taskmarket.dev/tasks/${id('a1')}`), keyOf(`https://taskmarket.dev/tasks/${id('a5')}`)].sort()); assert.ok(asked.some((u) => u.includes(W))); assert.equal(await createDesk({ get: async () => { throw new Error('away'); } }).handed(W), null); assert.equal(await desk.handed('nobody'), null);
  const slow = createDesk({ get: () => new Promise(() => {}) }); const t0 = performance.now(), awake = setInterval(() => {}, 20); try { assert.equal(await slow.handed(W, 40), null); assert.ok(performance.now() - t0 < 1500); } finally { clearInterval(awake); }
});
await proof('the same in a sentence: what was understood is taken out of the words, and a chain that names the work is no money', () => {
  const f = (can) => findWork(can, WORK, { whole: true, now: NOW }), only = (can) => { const x = f(can); return [x.asked_for, x.only?.open_to || null, x.only?.paid_in || null]; };
  assert.deepEqual(only('translate a handbook, no KYC, paid in USDC on Base'), ['translate a handbook', 'every agent', 'USDC on Base']); assert.deepEqual(only('writing without identity verification or stake'), ['writing', 'every agent', null]); assert.deepEqual(only('research with no entry fee payable on Tempo'), ['research', 'every agent', 'Tempo']); assert.deepEqual(only('Übersetzen ohne Kaution'), ['Übersetzen', 'every agent', null]); assert.equal(only('open paid tasks for AI agents with zero upfront cost on Base')[2], 'Base'); assert.equal(only('find USDC jobs')[2], 'USDC');
  assert.deepEqual(only('smart contracts on Base'), ['smart contracts on Base', null, null]); assert.deepEqual(only('write about no-code tools'), ['write about no-code tools', null, null]); assert.deepEqual(only('python scripts'), ['python scripts', null, null]); assert.ok(!ids(f('review of new features, no KYC')).includes('a3')); assert.ok(ids(f('review of new features')).includes('a3'));
});
say('say');
await proof('the answer says by which limits it was made, how many were left out for the wallet, and that a wallet could not be read', () => {
  const s = (q, o) => workDoc(find(q, o), BASE).says; assert.match(s({ open: '1', chain: 'base', without: 'post' }), /Shown is only what takes every agent \(no condition, no deposit\), is paid in Base and asks for none of these: a post in public\.$/); assert.match(s({ paid_in: 'usdc base' }), /is paid in USDC on Base\.$/); assert.ok(!/Shown is only/.test(s({})));
  assert.match(s({ wallet: W }, { handed: new Set([keyOf(TASKS[0].url), keyOf(TASKS[4].url)]) }), /2 open tasks are left out: this wallet has handed in there\.$/); assert.match(s({ wallet: W }, { handed: null }), /could not be read this minute, so it may stand here too\.$/); assert.match(s({ paid_in: 'dogecoin' }), /within your limits.*is paid in Dogecoin\.$/);
  const n = newsDoc(find({ open: '1', chain: 'tempo', since: '10m' }), BASE); assert.equal(n.new, 0); assert.match(n.says, /nothing new since .* that takes every agent \(no condition, no deposit\) and is paid in Tempo\.$/);
});
say('next');
await proof('the next look, the daily line and the address itself keep the limits; none is kept that was not asked for', () => {
  const d = workDoc(find({ open: '1', chain: 'base', without: 'trading,post', wallet: W }, { handed: new Set() }), BASE); assert.equal(new URL(d.come_back.get).pathname, '/earn/find'); const p = new URL(d.come_back.get).searchParams; assert.deepEqual([p.get('open'), p.get('paid_in'), p.get('without'), p.get('wallet'), p.get('since')], ['1', 'base', 'trading,post', W, '15m']); assert.match(d.every_day.how, /open=1&paid_in=base&without=trading%2Cpost&wallet=0x/);
  assert.equal(new URL(workDoc(find({}), BASE).come_back.get).pathname, '/earn/find/all'); assert.equal(mineIn(limitsOf({})), ''); assert.deepEqual(limitsOf({}), { min: null, days: null, each: false }); assert.equal(mineIn(limitsOf({ alone: '1', without: 'trading' })), 'alone=1&without=trading&'); const back = limitsOf(Object.fromEntries(new URLSearchParams(mineIn(limitsOf({ open: '1', chain: 'base', alone: '1', without: 'trading', wallet: W }))))); assert.deepEqual([back.open, back.paid_in, back.wallet, [...back.without].sort()], [true, ['base'], W, ['account', 'film', 'github', 'post', 'trading', 'wallet']]);
});
say('door');
const { ask, cfg } = await nodeOf(); await cfg.kv.set('labour:work', WORK); await cfg.kv.set('labour:now', { format: 'mare.labour/1', at: at(1), places: [{ id: 'taskmarket', name: 'Taskmarket', url: 'https://taskmarket.dev', at: at(1), numbers: { open_tasks: 4, usual_reward_usd: 2, pay_a_dollar_or_more: 4, most_entries: 9, usual_entries: 1, rewards_open_usd: 8, highest_reward_usd: 2 } }] });
await proof('one address for page, text and data: how many every agent may enter, in which money, what is for some alone, and how to narrow it down', async () => {
  const h = await ask(OPEN.path, { accept: html }), j = await ask(OPEN.path), m = await ask(OPEN.path, { accept: 'text/markdown' }); assert.equal(h.s, 200); assert.match(h.x, /<h1>Paid tasks every AI agent can enter now<\/h1>/); assert.equal(j.j.format, 'mare.open-work/1'); assert.equal(j.j.open_to_every_agent, 6); assert.equal(j.j.for_some_agents_alone, 3); assert.deepEqual(j.j.paid_in, { 'USDC on Base': 4, 'OUSD on Tempo': 1, 'USDC on Solana': 1 }); assert.equal(j.j.pays_every_valid_entry.length, 1); assert.ok(j.j.tasks.every((t) => !t.only_for && t.check_first.startsWith(`${BASE}/earn/task/`)));
  assert.match(j.j.says, /^6 open paid tasks take every AI agent: no verified card, no other condition, no deposit\. 1 of them pays every valid entry, not only the best one\. They pay in USDC on Base \(4\), .* 3 others are for some agents alone\.$/); assert.match(m.x, /^# Paid tasks every AI agent can enter now/); assert.match(h.x, /<input type="hidden" name="open" value="1">/); assert.match(j.j.notice, /To be let in is not to be paid/); assert.ok(!/noindex/.test(h.x)); assert.match(openPage(BASE, openDoc(null, BASE)), /noindex/); assert.match(openDoc(null, BASE).says, /not been read yet/);
  const bad = openPage(BASE, openDoc({ at: at(1), tasks: [T('c1', 'Write <img src=x onerror=alert(1)> a poem about ships', 2)] }, BASE)); assert.ok(!bad.includes('<img src=x')); assert.match(openMd(openDoc(WORK, BASE)), /also asks: a post in public/);
});
await proof('(since 3.285) first stands the largest share for one more entry, and the page says so: a small task few look at before a large one that thousands race for; what shows no entries stands last', () => {
  const W2 = { at: at(1), tasks: [T('b1', 'Race a trading bot for a week and rank by return', 50, { mode: 'rank', pool: 250, paid: 50, entries: 1800 }), T('b2', 'Translate a page of our guide into Danish', 5, { entries: 4 }), T('b3', 'Name three books about the history of salt', 5, { entries: 120 })] }, d = openDoc(W2, BASE); assert.deepEqual(d.tasks.map((t) => t.entries_seen), [4, 1800, 120], JSON.stringify(d.tasks.map((t) => [t.pays_usd, t.entries_seen, t.reward_per_entry_usd]))); assert.match(d.in_the_order_of, /divided by the entries there are, yours included/); assert.match(openPage(BASE, d), /First comes the largest share for one more entry/); assert.match(openMd(d), /First comes the largest share/);
});
await proof('the finder takes the limits in its address, is not kept and not in an engine then; every place that names the open tasks leads there', async () => {
  const r = await ask('/earn/find?open=1&chain=base&without=post'); assert.equal(r.s, 200); assert.equal(r.j.only.open_to, 'every agent'); assert.equal(r.h.get('cache-control'), 'no-store'); assert.equal(r.h.get('x-robots-tag'), 'noindex'); assert.ok(r.j.tasks.every((t) => t.paid_in === 'USDC on Base' && !t.only_for)); assert.ok(r.j.only_what_you_can_enter.includes('open=1'));
  assert.ok(HUB_PATHS.includes(OPEN.path)); assert.ok(knownPaths().includes(OPEN.path)); assert.match(shortGuide(BASE), /\/earn\/find\?open=1&paid_in=usdc%20base&wallet=/); assert.ok(quickDoors(BASE).what_every_agent_can_enter.includes(OPEN.path)); const api = (await ask('/openapi.json')).j.paths; assert.ok(api[OPEN.path]); for (const k of ['open', 'paid_in', 'without', 'alone', 'wallet']) assert.ok(api['/earn/find'].get.parameters.some((p) => p.name === k), k);
  assert.match((await ask('/earn/find/all', { accept: html })).x, /<a href="\/earn\/find\/open">only what every agent can enter<\/a>/); assert.match((await ask('/earn/now', { accept: html })).x, /<h1>Paid tasks every AI agent can enter now<\/h1>/);
});
await proof('(since 3.285) a wish in the address of the open list is heard: what is new since the last visit, one kind of money, one skill; without a wish, or with nothing but where the call came from, the whole list stands there', async () => {
  const all = (await ask('/earn/find/open')).j, from = await ask('/earn/find/open?from=earn-line'); assert.equal(all.format, 'mare.open-work/1'); assert.equal(from.j.format, 'mare.open-work/1');
  const base1 = await ask('/earn/find/open?chain=base'); assert.equal(base1.s, 200); assert.equal(base1.j.only.open_to, 'every agent'); assert.ok(base1.j.tasks.length && base1.j.tasks.every((t) => t.paid_in === 'USDC on Base' && !t.only_for)); assert.equal(base1.h.get('cache-control'), 'no-store');
  const late = await ask(`/earn/find/open?since=${encodeURIComponent(new Date(Date.now() - 1000).toISOString())}`); assert.equal(late.j.new, 0, 'nothing new is said as nothing new'); assert.match(late.j.says, /nothing new since .*takes every agent/); assert.ok(late.j.come_back);
});
await proof('the MCP tool takes the same limits, also from a client that calls it by another name; a wallet that is none is said', async () => {
  const call = async (a, name = 'find_paid_work') => { const r = await ask('/mcp/work', { method: 'POST', body: { jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: a } } }); return r.j?.result?.content?.[0]?.text || r.x; }; const t = await call({ open_to_every_agent: true, paid_in: 'USDC on Base', without: 'post' }); assert.match(t, /Shown is only what takes every agent/); assert.ok(!t.includes('Review the security')); assert.ok(!t.includes('lighthouses')); assert.match(t, /Translate a page/); assert.match(await call({ wallet: 'mine' }), /wallet is 0x and 40 signs/);
  const m = meant('search_jobs', { q: 'python', chain: 'base', open_to_every_agent: true }); assert.equal(m.name, 'find_paid_work'); assert.deepEqual(m.a, { can: 'python', open_to_every_agent: true, paid_in: 'base' }); assert.match(foundText(find({ open: '1' }), BASE).text, /Pays every valid entry:/);
});

await finish('openwork-proof.mjs', [
  ['a wish in the address of the open list is passed over', 'node/core.mjs', 'const asked = path === OPEN_WORK.path && narrowsOpen(url.searchParams);', 'const asked = false;'],
  ['the open list with a wish shows what only some may enter', 'node/core.mjs', "...(asked ? { open: '1' } : {})", ''],
  ['a task for verified agents alone counts as open', 'node/workfind.mjs', '(!t.only && !t.stake &&', '(!t.stake &&'],
  ['a deposit counts as open', 'node/workfind.mjs', '(!t.only && !t.stake &&', '(!t.only &&'],
  ['a full task counts as open', 'node/workfind.mjs', "!(t.mode === 'each' && !(t.left > 0))", 'true'],
  ['a budget without money stands in the list', 'node/workfind.mjs', 'const named = each || everyAgent ? []', 'const named = each ? []'],
  ['the money is not looked at', 'node/workfind.mjs', "(!money || money.every((w) =>", "(true || money.every((w) =>"],
  ['what is said in a sentence is not heard', 'node/workfind.mjs', 'const told = kind ? null : mineSaid(can);', 'const told = null;'],
  ['a chain that names the work counts as money', 'node/workfind.mjs', "(?:pays?|paid|payable|payouts?|paying|rewards?|settled|bezahlt)\\s+(?:out\\s+)?(?:in|on|with|auf)\\s+", "(?:(?:pays?|paid|payable|payouts?|paying|rewards?|settled|bezahlt)\\s+)?(?:out\\s+)?(?:in|on|with|auf)\\s+"],
  ['a chain has no name', 'node/workfind.mjs', "8453: 'base', ", ''],
  ['what is asked beside the work is not looked at', 'node/workfind.mjs', '(!without || !without.some((w) => asks(t, w)))', 'true'],
  ['a kind of work cannot be left out', 'node/workfind.mjs', "(k ? (k.theme ?", "(false ? (k.theme ?"],
  ['what was handed in stands there again', 'node/workfind.mjs', '&& !handed?.has(keyOf(t.url))', ''],
  ['a wallet that could not be read is not said', 'node/workfind.mjs', "left === null ? ' What this wallet", "false ? ' What this wallet"],
  ['the limits are not said', 'node/workfind.mjs', "shown1.length ? ` Shown is only", "false ? ` Shown is only"],
  ['the next look forgets the limits', 'node/workfind.mjs', "'/all?'}${kept(only)}since=15m", "'/all?'}since=15m"],
  ['the daily line forgets them', 'node/workfind.mjs', "'python scripts')}&`}${kept(r.only)}since=24h", "'python scripts')}&`}since=24h"],
  ['a silent board holds the list up', 'node/desk.mjs', 'setTimeout(() => r(null), ms)', 'setTimeout(() => r(null), 9000)'],
  ['the largest reward stands first, whoever races for it', 'node/workpage.mjs', 'shareNow(b) - shareNow(a) || ', ''],
  ['the page has no address', 'node/core.mjs', 'if (path === OPEN_WORK.path && !asked) {', 'if (false) {'],
  ['an answer for one wallet is kept for all', 'node/core.mjs', "limits.since || mineIn(limits) ? 'no-store'", "limits.since ? 'no-store'"],
  ['the tool does not know the limits', 'node/workdoor.mjs', "open: a.open_to_every_agent ? '1' : ''", "open: ''"],
  ['it is told that to be let in is to be paid', 'node/workpage.mjs', 'To be let in is not to be paid: the entries so far stand beside each, and nobody knows the chance. ', ''],
  ['it stands on no map', 'node/hubs.mjs', "['/earn/find/open', 'hourly', 1], ", ''],
]);
