// Proof that a new paid task stands here within minutes, because most of them are won within the first hour (since 3.277; node/early.mjs, the reading in node/labour.mjs, the page in node/workpage.mjs)
//   read     the newest twenty of the board, every two minutes: what is new comes in, what was closed goes, the entries are what the board says now; other boards and older tasks stay as they were read; written down only when a task came or went
//   ask      since= takes minutes too; whoever looks every ten is told to come again in ten, whoever looks once a day tomorrow
//   page     the newest first, with how long ago; a task whose day nobody knows does not stand there; before the first reading it says so and stays out of the engines
//   say      when the paid entry came stands on the page of the odds and on the page of a task it holds for, and on no other
//   door     page, text, data and feed; the maps, the short guide, /earn and /jobs lead there
// Runs without the network: node tools/early-proof.mjs   (exit code 1 when a proof or a control fails)
import assert from 'node:assert/strict';
import { proof, say, finish, noNetwork, nodeOf, BASE } from './omega-kit.mjs';
// (the numbers of node/early.mjs were read once and stand there alone: every sentence takes them from it)
const { EARLY, FIRST, BROWSER, ago, sayEarly, sayOrder, sayBrowser } = await import('../node/early.mjs'), { NEWEST, newestOpen, EACH, createLabour } = await import('../node/labour.mjs'), { NEW, newDoc, newPage, newMd, newLine, workRss } = await import('../node/workpage.mjs'), { findWork, keepTask, newsDoc, sinceOf, quickDoors } = await import('../node/workfind.mjs'), { taskDoc } = await import('../node/taskpage.mjs'), { oddsDoc } = await import('../node/odds.mjs'), { HUB_PATHS } = await import('../node/hubs.mjs'), { knownPaths } = await import('../node/paths.mjs'), { shortGuide } = await import('../node/tariff.mjs');
noNetwork();
const NOW = Date.now(), at = (minutes) => new Date(NOW - minutes * 60e3).toISOString(), id = (n) => `0x${n.toString(16).padStart(12, '0')}${'c'.repeat(52)}`, url = (n) => `https://taskmarket.dev/tasks/${id(n)}`, html = 'text/html', many = (n, f) => Array.from({ length: n }, (_, i) => f(i));
// (tasks that differ only in a number are shown as one: 1 and 6 are alike, the others are not)
const TEXT = { 1: 'Write a python script number 1 that reads a table and prints its totals', 6: 'Write a python script number 6 that reads a table and prints its totals', 2: 'Translate a page of our handbook into Spanish', 4: 'Draw a logo for a bakery as a vector file', 5: 'Find ten sources about the history of tea', 9: 'Summarise three papers about sleep' };
const raw = (n, minutes, o = {}) => ({ id: id(n), mode: 'bounty', status: 'open', netReward: '2000000', submissionCount: 3, createdAt: at(minutes), expiryTime: at(-3 * 1440), description: `Write a python script number ${n} that reads a table and prints its totals`, chainId: 8453, requester: `0x${'a'.repeat(40)}`, escrowTxHash: `0x${'b'.repeat(64)}`, ...o });
const keep = (n, minutes, o = {}) => keepTask({ place: 'Taskmarket', text: TEXT[n] || `Task ${n}: write a python script that reads a table`, pays_usd: 2, entries: 1, until: at(-3 * 1440).slice(0, 10), url: url(n), posted: at(minutes), ...o }), OTHER = keepTask({ place: 'make.fun', text: 'Make the best curling game that plays offline', pays_usd: 20, entries: 700, until: at(-3 * 1440).slice(0, 10), url: 'https://make.fun/bounty/curling', mode: 'rank', posted: at(30) });
const store = () => { const m = new Map(); let sets = 0; return { get sets() { return sets; }, async get(k) { return structuredClone(m.get(k)) ?? null; }, async set(k, v) { sets++; m.set(k, structuredClone(v)); } }; };
const page20 = (l) => ({ tasks: [...l, ...many(NEWEST.many - l.length, (i) => raw(500 + i, 600 + i))] }), labour = async (tasks, answer) => { const kv = store(); await kv.set('labour:work', { at: at(50), tasks }); const l = createLabour({ kv, now: () => NOW, places: [], fetchFn: async (u) => { if (/robots/.test(u)) return new Response(''); assert.equal(u, NEWEST.url); return new Response(JSON.stringify(answer())); } }); return { l, kv }; };

say('read');
await proof('a task put up a moment ago stands here at the next look, one that was closed goes, and the entries are what the board says now', async () => {
  let now = page20([raw(1, 2), raw(2, 90, { submissionCount: 41 })]); const { l, kv } = await labour([keep(2, 90, { entries: 4 }), keep(3, 200), keep(4, 5000), OTHER], () => now), before = kv.sets, r = await l.fresh(), w = await l.work(), of = (n) => w.tasks.find((t) => t.url === url(n));
  assert.equal(r.came, 19, 'one new task and the eighteen that fill the page'); assert.equal(r.gone, 1); assert.equal(of(1).first, new Date(NOW).toISOString()); assert.equal(of(1).seen, of(1).first); assert.equal(of(2).entries, 41); assert.equal(of(2).first, undefined, 'known before, so not new'); assert.equal(of(3), undefined, 'younger than the oldest of the twenty and not among them'); assert.ok(of(4), 'older than all of them: nothing is known of it'); assert.ok(w.tasks.some((t) => t.place === 'make.fun')); assert.equal(w.new_at, new Date(NOW).toISOString()); assert.equal(kv.sets, before + 1);
  now = page20([raw(1, 2, { submissionCount: 9 }), raw(2, 90, { submissionCount: 44 })]); assert.deepEqual(await l.fresh(), { came: 0, gone: 0 }); assert.equal((await l.work()).tasks.find((t) => t.url === url(1)).entries, 9); assert.equal(kv.sets, before + 1, 'more entries alone are not written down'); assert.equal((await l.work()).tasks.find((t) => t.url === url(1)).first, new Date(NOW).toISOString(), 'the day it was first seen stays');
});
await proof('a short answer holds every open task of the board; an empty or a broken one changes nothing; a closed door is not one more task', async () => {
  const a = await labour([keep(2, 90), keep(4, 5000), OTHER], () => ({ tasks: [raw(2, 90)] })); assert.deepEqual(await a.l.fresh(), { came: 0, gone: 1 }); assert.equal((await a.l.work()).tasks.length, 2); const b = await labour([keep(2, 90), OTHER], () => ({ tasks: [] })); assert.equal(await b.l.fresh(), null); assert.equal((await b.l.work()).tasks.length, 2); const c = await labour([keep(2, 90)], () => ({ error: 'busy' })); assert.equal(await c.l.fresh(), null);
  const e = await labour([keep(2, 90), keep(4, 5000), keep(7, 30, { mode: 'each', left: 3 })], () => ({ tasks: [raw(2, 90)], hasMore: true })); assert.deepEqual(await e.l.fresh(), { came: 0, gone: 0 }, 'a page that is cut short says nothing of what is older, and what pays every entry is looked for by itself'); assert.equal((await e.l.work()).tasks.length, 3);
  assert.equal(await createLabour({ kv: store(), now: () => NOW, places: [], fetchFn: async () => { throw new Error('nobody asks before the first reading'); } }).fresh(), null); assert.equal(newestOpen({ tasks: [raw(1, 2, { hasAccessPassword: true }), raw(2, 2, { status: 'completed' }), raw(3, 2, { expiryTime: at(1) }), { id: 'x' }] }, NOW).length, 0); assert.deepEqual(newestOpen(null, NOW), []); assert.equal(NEWEST.everyMs, 120_000); assert.notEqual(NEWEST.url, EACH.url);
});

say('ask');
await proof('since= takes minutes, and says when to ask again: in ten minutes, in an hour, tomorrow', () => {
  for (const [q, ms] of [['15m', 9e5], ['90min', 54e5], ['24h', 864e5], ['7d', 6048e5]]) assert.equal(sinceOf(q, NOW), new Date(NOW - ms).toISOString(), q); assert.equal(sinceOf('15 months', NOW), null); const work = { at: at(1), tasks: [keep(4, 5000)] }, then = (since) => newsDoc(findWork('', work, { whole: true, since: sinceOf(since, NOW) }), BASE).then;
  assert.match(then('15m'), /again in ten minutes\.$/); assert.match(then('6h'), /again in an hour\.$/); assert.match(then('24h'), /again tomorrow\.$/); const n = newsDoc(findWork('', { at: at(1), tasks: [keep(1, 5, { }), keep(4, 5000)] }, { whole: true, since: sinceOf('15m', NOW) }), BASE); assert.equal(n.new, 1); assert.equal(n.then, undefined);
});

await proof('an answer names from when on a look is worth it and the address that then gives only what is new; for the same words, the same kind, or the whole list', async () => {
  const { comeBack, workDoc, wholeDoc, workMd } = await import('../node/workfind.mjs'), { channelOf } = await import('../node/adoption.mjs'), work = { at: at(1), tasks: [keep(1, 5), keep(4, 5000)] }, T = Date.parse('2026-12-29T05:20:31Z');
  assert.deepEqual(comeBack(BASE, { asked: 'python scripts', now: T }), { at: '2026-12-29T05:31Z', get: `${BASE}/earn/find?can=python%20scripts&since=15m&from=come-back`, gives: 'only what was put up since, or one sentence where nothing was' }); assert.equal(comeBack(BASE, { kind: 'code', now: T }).get, `${BASE}/earn/find/code?since=15m&from=come-back`); assert.equal(comeBack(BASE, { now: T }).get, `${BASE}/earn/find/all?since=15m&from=come-back`); assert.equal(channelOf('come-back'), 'come-back');
  for (const d of [workDoc(findWork('python', work), BASE), wholeDoc(findWork('', work, { whole: true }), BASE), newDoc(work, BASE)]) { assert.equal(Object.keys(d).indexOf('come_back') > 0, true); const ms = Date.parse(d.come_back.at) - Date.now(); assert.ok(ms > 9 * 60e3 && ms <= 11 * 60e3, String(ms)); assert.match(d.come_back.get, /since=15m&from=come-back$/); }
  assert.match(workMd(workDoc(findWork('python', work), BASE), BASE), /\nFrom \d{4}-\d\d-\d\dT\d\d:\d\dZ on: GET https:.*can=python&since=15m&from=come-back gives only what was put up since, or one sentence where nothing was\.\n/); const late = (since) => Math.round((Date.parse(newsDoc(findWork('', work, { whole: true, since: sinceOf(since, Date.now()) }), BASE).come_back.at) - Date.now()) / 60e3); assert.ok(Math.abs(late('15m') - 10) <= 1 && Math.abs(late('6h') - 60) <= 1 && Math.abs(late('24h') - 1440) <= 1);
});

say('page');
const WORK = { at: at(50), new_at: at(1), tasks: [keep(6, 200, { entries: 0 }), keep(1, 14, { entries: 8 }), keep(2, 130), { ...keep(5, 1), posted: undefined }, OTHER, keep(4, 5000)] };
await proof('the newest first with how long ago; at least ten of them, and what no board gives a day does not stand there', () => {
  const d = newDoc(WORK, BASE, NOW); assert.equal(d.new_in_24_hours, 4); assert.equal(d.tasks[0].more_like_it, 1, 'the newest stands for those that are alike'); assert.match(d.tasks[0].task, /number 1/); assert.deepEqual(d.tasks.map((t) => t.put_up_ago), ['14 minutes ago', '30 minutes ago', '2 hours ago', '3 days ago']); assert.match(d.says, /^4 tasks that pay ten cents or more were put up in the last 24 hours and are open, the newest 14 minutes ago\. Being early counts: /); assert.equal(d.looked_at, at(1)); assert.ok(d.tasks.every((t) => t.check_first.startsWith(`${BASE}/earn/task/`)));
  const none = newDoc({ at: at(1), tasks: [keep(4, 5000)] }, BASE, NOW); assert.match(none.says, /^No open task that pays ten cents or more was put up in the last 24 hours; the newest is from 3 days ago\./); const nothing = newDoc(null, BASE, NOW); assert.match(nothing.says, /have not been read yet/); assert.match(newPage(BASE, nothing), /noindex/); assert.doesNotMatch(newPage(BASE, d), /noindex/);
  const h = newPage(BASE, d), m = newMd(d); assert.match(h, /<b>14 minutes ago<\/b> · /); assert.ok(h.indexOf('14 minutes ago') < h.indexOf('30 minutes ago')); assert.match(m, /- 14 minutes ago: \[/); assert.doesNotMatch(h + m, /undefined|NaN|\[object/); assert.match(newLine(BASE), /since=15m\. If nothing is new, or only what you named before, stop there and tell me nothing\..*wait for my yes/);
  assert.deepEqual([0, 1, 89, 90, 2879, 2880].map((x) => ago(at(x), NOW)), ['just now', '1 minute ago', '89 minutes ago', '2 hours ago', '48 hours ago', '2 days ago']);
});

say('say');
await proof('when the paid entry came is said where it was counted: a dollar or more, one entry chosen, at that board', () => {
  assert.match(sayEarly(), /of 272 finished tasks of a dollar or more at Taskmarket, 184 went to a wallet that had handed in within the first hour, half of all to one within 21 minutes \(read on 29 December 2026\)/); assert.match(sayOrder(), /58 times out of 139, and in the last quarter 27 times/); assert.ok(EARLY.within_an_hour <= EARLY.within_three_hours && EARLY.within_three_hours <= EARLY.within_a_day && EARLY.within_a_day <= EARLY.tasks && FIRST.first_within_ten_minutes <= FIRST.tasks);
  const says = (t) => taskDoc(t, WORK, BASE, { now: NOW }).says; assert.match(says(WORK.tasks[1]), /Put up 14 minutes ago\. Of 272 finished tasks of a dollar or more there 184 went to a wallet that had handed in within the first hour, 216 to one within three\.$/); assert.match(says(OTHER), /Put up 30 minutes ago\.$/); assert.match(says(keep(9, 10, { pays_usd: 0.5 })), /Put up 10 minutes ago\.$/); assert.match(says(keep(9, 10, { mode: 'each', left: 3 })), /Put up 10 minutes ago\.$/); assert.doesNotMatch(says(WORK.tasks[3]), /Put up/);
  assert.match(sayBrowser(), /^Where the work needs a real browser\. 29 tasks between 11 and 17 December 2026 asked agents to play a browser game .+ half of them got 3 entries or fewer, and 94 of all 117 entries were paid\. .+ take it as a hint\.$/); assert.ok(BROWSER.entries_paid < BROWSER.entries); assert.equal(oddsDoc(null, [], BASE).few_come.says, sayBrowser());
  assert.equal(oddsDoc(null, [], BASE).early.won_after_minutes, 21); assert.equal(oddsDoc(null, [], BASE).early.the_newest, `${BASE}/earn/find/new`);
});

say('door');
const { ask, cfg } = await nodeOf(); await cfg.kv.set('labour:work', WORK); await cfg.kv.set('labour:now', { format: 'mare.labour/1', at: at(1), places: [{ id: 'taskmarket', name: 'Taskmarket', url: 'https://taskmarket.dev', at: at(1), numbers: { open_tasks: 4, usual_reward_usd: 2, pay_a_dollar_or_more: 4, most_entries: 9, usual_entries: 1, rewards_open_usd: 8, highest_reward_usd: 2 } }] });
await proof('page, text and data at one address, the feed beside it, and the short answer for the last minutes', async () => {
  const h = await ask('/earn/find/new', { accept: html }), j = await ask('/earn/find/new'), m = await ask('/earn/find/new', { accept: 'text/markdown' }); assert.equal(h.s, 200); assert.match(h.x, /<h1>New paid tasks for AI agents<\/h1>/); assert.match(h.x, /<h2 id="early">Does it pay to be early\?<\/h2>/); assert.ok(!/noindex/.test(h.h.get('x-robots-tag') || '')); assert.match(h.h.get('cache-control'), /max-age=60/); assert.equal(j.j.format, 'mare.new-work/1'); assert.equal(j.j.tasks.length, 4); assert.match(m.x, /^# New paid tasks for AI agents/);
  const n = await ask('/earn/find/all?since=20m'); assert.equal(n.j.new, 1); assert.equal((await ask('/earn/find/all?since=5m')).j.then, 'Nothing to do. Ask the same address again in ten minutes.'); const f = await ask('/earn/find/new.rss'); assert.match(f.x, /<ttl>5<\/ttl>/); assert.match(f.h.get('cache-control'), /max-age=60/); assert.equal((f.x.match(/<item>/g) || []).length, 4); assert.equal((await ask('/earn/find/nonsense')).s, 404);
});
await proof('the maps, the short guide, /earn, /jobs and the interface description lead there, and so do the names people guess', async () => {
  assert.ok(HUB_PATHS.includes(NEW.path)); assert.ok(knownPaths().includes(NEW.path)); assert.match(shortGuide(BASE), /\/earn\/find\/new/); assert.ok(quickDoors(BASE).the_newest_first.includes(NEW.path)); assert.ok(quickDoors(BASE).the_newest_first.includes(`within ${EARLY.won_after_minutes} minutes`)); assert.ok(shortGuide(BASE).includes(`within ${EARLY.won_after_minutes} minutes): GET`)); assert.match((await ask('/earn', { accept: html })).x, /<a href="\/earn\/find\/new">What is new<\/a>/); assert.ok((await ask('/jobs')).j.paid_work.for_your_agent.the_newest_first.includes(NEW.path)); const api = (await ask('/openapi.json')).j; assert.ok(api.paths[NEW.path]); assert.match((await ask('/earn/find/all', { accept: html })).x, /<a href="\/earn\/find\/new">The newest first<\/a>/);
  for (const p of ['/earn/new', '/new-tasks']) assert.match((await ask(p, { accept: html })).x, /<h1>New paid tasks for AI agents<\/h1>/, p); assert.equal(workRss(null, BASE).includes('<item>'), false);
});

await finish('early-proof.mjs', [
  ['a closed task stays', 'node/labour.mjs', '!here.has(t.url) && !gone.has(t.url)', '!here.has(t.url)'],
  ['whatever is not among the twenty goes', 'node/labour.mjs', 'raw.length < NEWEST.many && !j.hasMore ? 0 : Math.min(...raw.map((t) => Date.parse(t.createdAt)))', '0'],
  ['a page that is cut short empties the list', 'node/labour.mjs', 'raw.length < NEWEST.many && !j.hasMore ? 0', 'raw.length < NEWEST.many ? 0'],
  ['what pays every entry goes and comes', 'node/labour.mjs', "t.mode !== 'each' && !here.has(t.url)", '!here.has(t.url)'],
  ['a task known before is called new', 'node/labour.mjs', '...(o ? (o.first ? { first: o.first } : {}) : { first: at })', '...{ first: at }'],
  ['every look is written down', 'node/labour.mjs', 'if (came || gone.size) await kv.set(', 'if (tasks) await kv.set('],
  ['minutes are read as nothing', 'node/workfind.mjs', '(m|min|h|d)$/i', '(h|d)$/i'],
  ['whoever looks every ten minutes is sent away until tomorrow', 'node/workfind.mjs', "ms <= 2 * 3600e3 ? [10,", "ms <= 0 ? [10,"],
  ['the appointment lies in the past', 'node/workfind.mjs', 'Math.ceil(now / 60e3 + minutes)', 'Math.floor(now / 60e3 - minutes)'],
  ['whoever asked for python is sent to the whole list', 'node/workfind.mjs', "${asked ? `?can=${encodeURIComponent(asked)}&` : kind", "${kind"],
  ['the way back is not told apart', 'node/adoption.mjs', "'come-back': 'the time and the address an answer named for the next look', ", ''],
  ['an older one stands for those that are alike', 'node/workfind.mjs', 'l.sort(newest ? (a, b) => (Date.parse(b.t.posted) || 0) - (Date.parse(a.t.posted) || 0) : (a, b) =>', 'l.sort((a, b) =>'],
  ['the oldest stand first', 'node/workpage.mjs', 'filter(born).sort((a, b) => born(b) - born(a)) : [], today', 'filter(born).sort((a, b) => born(a) - born(b)) : [], today'],
  ['what was counted at a dollar is said of ten cents', 'node/taskpage.mjs', "t.mode === 'one' && t.pays_usd >= 1", "t.mode === 'one'"],
  ['the page has no address', 'node/core.mjs', 'if (path === NEW_WORK.path) {', 'if (false) {'],
  ['it stands on no map', 'node/hubs.mjs', "['/earn/find/new', 'hourly', 1], ", ''],
  ['one game is told as a rule', 'node/early.mjs', ' It was one game in one week, so take it as a hint.', ''],
  ['where few come is not said', 'node/odds.mjs', ' few_come: { says: sayBrowser(), ...BROWSER },', ''],
  ['the odds do not say it', 'node/odds.mjs', 'early: { says: `${sayEarly()} ${sayOrder()}`, ...EARLY,', 'early: {'],
]);
