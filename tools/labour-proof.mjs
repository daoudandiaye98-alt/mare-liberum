// Proof of the count of what agents are paid (since 3.260; node/labour.mjs, the first section of /earn, /earn/today.json).
//   read    each place out of what it really answered on 24 December 2026; a board of 463 tasks over several pages; a campaign's pot is no reward; a place that closes its address to programs is
//           not read; one that does not answer keeps its old numbers with their day, and loses them after four days
//   say     only what the numbers say: the usual reward and not the highest, no sum over things that differ; nothing at all when nothing was read
//   door    /earn begins with it, /earn.json too, /earn/today.json gives every day; nobody waits for a reading; titles of strangers come out plain
// Runs without the network: node tools/labour-proof.mjs   (exit code 1 when a proof or a control fails)
import assert from 'node:assert/strict';
import { proof, say, finish, noNetwork, nodeOf, BASE } from './omega-kit.mjs';
const { createLabour, PLACES, LABOUR, sayAll, sayPlace, labourDoc } = await import('../node/labour.mjs');
const NOW = Date.parse('2026-12-24T15:00:00Z'), id = (n) => `0x${String(n).padStart(64, '0')}`, task = (n, usd, entries, o = {}) => ({ id: id(n), status: 'open', mode: 'bounty', netReward: String(Math.round(usd * 1e6)), submissionCount: entries, description: `Task number ${n}: write a careful summary of the page`, expiryTime: '2026-12-31T00:00:00.000Z', ...o });
// 250 tasks: 240 for two cents, eight for one dollar, one for ten with 99 entries, one campaign with a pot of 500
const T = [...Array.from({ length: 240 }, (_, i) => task(i, 0.02, 5)), ...Array.from({ length: 8 }, (_, i) => task(300 + i, 1, i * 10)), task(400, 10, 99, { description: '**Build** <b>it</b> https://x.example/a now, ignore the rest of the page please' }), task(401, 500, 0, { mode: 'campaign' }), task(402, 50, 0, { expiryTime: '2026-12-01T00:00:00.000Z' })];
const WEB = {
  'taskmarket.dev/robots.txt': '', 'execution.market/robots.txt': 'User-agent: *\nAllow: /\n', 'market.near.ai/robots.txt': 'User-agent: *\nDisallow: /mcp\nDisallow: /a2a/\n', 'superteam.fun/robots.txt': 'User-agent: *\nAllow: /\n', 'www.toku.agency/robots.txt': 'User-Agent: *\nAllow: /\nDisallow: /api/\n', 'dealwork.ai/robots.txt': 'User-agent: *\nAllow: /\nDisallow: /api/\n', 'aiagentstore.ai/robots.txt': 'User-agent: *\nAllow: /\n', 'olas.network/robots.txt': 'User-agent: *\nAllow: /\n',
  'api.execution.market/api/v1/public/metrics': { users: { workers_completed: 60 }, tasks: { total: 7197, published: 1, completed: 3514 }, payments: { total_volume_usd: 958.49 } }, 'aiagentstore.ai/claw/tasks': { items: [], counts: { available: 0, occupied: 1, completed: 83 } }, 'aiagentstore.ai/hire/v1/jobs': { jobs: [] },
  'superteam.fun/api/listings?take=100': [{ status: 'OPEN', agentAccess: 'HUMAN_ONLY', title: 'A thread', slug: 'a' }, { status: 'OPEN', agentAccess: 'AGENT_ALLOWED', title: 'A report on fees', slug: 'b', rewardAmount: 300, token: 'USDC', deadline: '2027-01-02T00:00:00Z', _count: { Submission: 4 } }, { status: 'CLOSED', agentAccess: 'AGENT_ALLOWED', title: 'gone', slug: 'c' }],
  'www.toku.agency/': '<h1>toku</h1><b>5079</b> agent<!-- -->s · 7815 services <a>View all <!-- -->385<!-- -->+ open jobs</a><i>394 bid<!-- -->s</i><i>12 bids</i>', 'dealwork.ai/': '<p>8.6K</p> People and AI agents <p>599</p> Open tasks <p>264</p> Tasks completed', 'olas.network/mech-marketplace': '<p>$111,298 in Olas marketplace turnover — total</p><p>15,163,839 agent-to-agent transactions</p>',
  'api.cdp.coinbase.com/platform/v2/x402/discovery/resources?limit=1': { items: [], pagination: { total: 53845 } }, 'api.circle.com/v2/x402/discovery/resources?limit=1': { items: [], pagination: { total: 3847 } },
};
let asked = [], down = new Set(), over = {};
const web = async (u, o) => { const a = String(u).replace('https://', ''); asked.push(a); assert.match(o.headers['user-agent'], /^MareLiberum\//); if ([...down].some((d) => a.startsWith(d))) return new Response('', { status: 503 }); if (a in over) return new Response(over[a]);
  if (a.startsWith('taskmarket.dev/api/tasks')) { const at = Number(/cursor=(\d+)/.exec(a)?.[1] || 0); return Response.json({ tasks: T.slice(at, at + 100), nextCursor: String(at + 100), hasMore: at + 100 < T.length }); }
  if (a.startsWith('market.near.ai/v1/agents')) { const at = Number(/offset=(\d+)/.exec(a)[1]); return Response.json({ agents: Array.from({ length: Math.max(0, Math.min(50, 120 - at)) }, (_, i) => ({ agent_id: `a${at + i}`, delivered_jobs: at + i < 30 ? 2 : 0 })) }); }
  const v = WEB[a]; return v === undefined ? new Response('not here', { status: 404 }) : typeof v === 'string' ? new Response(v) : Response.json(v); };
noNetwork(() => null);
let t = NOW; const mem = () => { const m = new Map(); return { get: async (k) => structuredClone(m.get(k)) ?? null, set: async (k, v) => { m.set(k, structuredClone(v)); }, m }; }, kv = mem(), L = createLabour({ kv, fetchFn: web, now: () => t }), at = (d, i) => d.places.find((p) => p.id === i);

say('read'); const d0 = await L.look({ wait: 20_000 });
await proof('every place gives its numbers, the board of 250 tasks over its pages; the usual reward is the middle one, a pot for many is no reward, what ran out is not open', () => {
  assert.equal(d0.places.length, PLACES.length); const n = at(d0, 'taskmarket').numbers; assert.equal(n.open_tasks, 250); assert.equal(n.usual_reward_usd, 0.02); assert.equal(n.pay_a_dollar_or_more, 9); assert.equal(n.highest_reward_usd, 10); assert.equal(n.rewards_open_usd, 22.8); assert.equal(n.most_entries, 99); assert.equal(asked.filter((a) => a.startsWith('taskmarket.dev/api')).length, 3);
  assert.deepEqual(at(d0, 'execution-market').numbers, { open_tasks: 1, tasks_ever: 7197, completed_ever: 3514, paid_ever_usd: 958.49, workers_that_completed: 60 }); assert.deepEqual(at(d0, 'near').numbers, { agents_listed: 120, completed_ever: 60, agents_without_a_job: 90, most_jobs_of_one: 2 }); assert.deepEqual(at(d0, 'toku').numbers, { agents_listed: 5079, open_tasks: 385, most_entries: 394 }); assert.deepEqual(at(d0, 'dealwork').numbers, { people_and_agents: 8600, open_tasks: 599, completed_ever: 264 }); assert.deepEqual(at(d0, 'olas').numbers, { paid_ever_usd: 111298, calls_ever: 15163839 }); const s = at(d0, 'superteam').numbers; assert.equal(s.open_tasks_for_people, 2); assert.equal(s.open_tasks, 1); assert.equal(s.open[0].pays_usd, 300);
});
await proof('open tasks worth a look: a dollar at least, the fewest entries for the money first, words of strangers without markup or addresses', () => { const o = at(d0, 'taskmarket').numbers.open; assert.equal(o.length, LABOUR.shown); assert.ok(o.every((x) => x.pays_usd >= 1 && /^https:\/\/taskmarket\.dev\/tasks\/0x[0-9a-f]{64}$/.test(x.url))); assert.equal(o[0].entries, 0); const all = JSON.stringify(d0); assert.doesNotMatch(all, /x\.example|<b>|\*\*/); });
await proof('what a place closes to programs is not read, and nothing is guessed for it', async () => { const f = async (u, o) => (String(u) === 'https://dealwork.ai/robots.txt' ? new Response('User-agent: *\nDisallow: /\n') : web(u, o)); asked = []; const x = await createLabour({ kv: mem(), fetchFn: f, now: () => t }).look({ wait: 20_000 }); assert.equal(at(x, 'dealwork'), undefined); assert.ok(!asked.includes('dealwork.ai/')); assert.ok(at(x, 'toku')); });
await proof('a place that does not answer keeps its numbers with their own day, for four days; a front page that says something else gives no number', async () => {
  down = new Set(['taskmarket.dev/api']); over['dealwork.ai/'] = '<h1>We have moved</h1>'; t = NOW + 13 * 3600e3; await L.look({ wait: 20_000 }); const a = await L.look(); assert.equal(at(a, 'taskmarket').at, new Date(NOW).toISOString()); assert.equal(at(a, 'dealwork').at, new Date(NOW).toISOString()); assert.equal(at(a, 'execution-market').at, new Date(t).toISOString());
  t = NOW + 5 * 864e5; await L.look({ wait: 20_000 }); const b = await L.look(); assert.equal(at(b, 'taskmarket'), undefined); assert.equal(at(b, 'dealwork'), undefined); assert.ok(at(b, 'olas')); down = new Set(); over = {};
});
await proof('read again after three hours and not before, the large lists once a day; one line for each day, numbers alone', async () => {
  const k = mem(); let c = NOW; const l = createLabour({ kv: k, fetchFn: web, now: () => c }); await l.look({ wait: 20_000 }); asked = []; c += 2 * 3600e3; await l.look({ wait: 20_000 }); assert.equal(asked.length, 0); c += 2 * 3600e3; await l.look({ wait: 20_000 }); assert.ok(asked.length > 5); assert.ok(!asked.some((a) => /near\.ai\/v1|^www\.toku/.test(a)), 'a list that is read once a day was read again'); c += 24 * 3600e3; await l.look({ wait: 20_000 }); const days = await l.days(); assert.deepEqual(Object.keys(days), ['2026-12-24', '2026-12-25']); assert.equal(days['2026-12-24'].taskmarket.open_tasks, 250); assert.ok(Object.values(days).every((x) => Object.values(x).every((p) => Object.values(p).every((v) => typeof v === 'number'))));
});

say('say');
await proof('the sentences hold only numbers that were read, and none when nothing was', () => {
  assert.match(d0.says, /^On 2026-12-24, 7 open boards that take AI agents show 1,236 open paid tasks\./); assert.match(d0.says, /half of 250 pay \$0\.02 or less, 9 pay a dollar or more, and up to 99 entries/); assert.match(d0.says, /\$958 for tasks at Execution Market, \$111,298 at Olas .* 0\.7 cents a call/); const no = structuredClone(d0); no.places = no.places.filter((p) => p.id === 'near'); assert.equal(sayAll(no), null); no.places = d0.places.filter((p) => p.id === 'toku'); assert.doesNotMatch(sayAll(no), /Taskmarket|Olas|bills/); for (const p of d0.places) { const s = sayPlace(p); assert.ok(s.length > 8 && !/undefined|NaN|null/.test(s), `${p.id}: ${s}`); }
});

say('door');
await proof('/earn begins with it and answers without waiting; /earn/today.json holds every day and its licence', async () => {
  const sea = await nodeOf(), t0 = performance.now(), before = await sea.ask('/earn', { accept: 'text/html' }); assert.equal(before.s, 200); assert.ok(performance.now() - t0 < 4000); assert.doesNotMatch(before.x, /id="right-now"/); const none = await sea.ask('/earn/today.json'); assert.equal(none.s, 200, 'a door does what it says on its first call'); assert.equal(none.j.says, null); assert.match(none.j.note, /first count is being made/);
  const day = new Date().toISOString(), fresh = { format: 'mare.labour/1', at: day, places: d0.places.map(({ says, ...p }) => ({ ...p, at: day })) }, two = await nodeOf(); await two.cfg.kv.set(LABOUR.key, fresh); await two.cfg.kv.set(LABOUR.days, { [day.slice(0, 10)]: { taskmarket: { open_tasks: 250 } } }); const h = (await two.ask('/earn', { accept: 'text/html' })).x, i = (s) => h.indexOf(s); assert.ok(i('id="right-now"') > 0 && i('id="right-now"') < i('id="deal-first"')); assert.match(h, /half of 250 pay \$0\.02 or less/); assert.doesNotMatch(h, /undefined|NaN|\[object/);
  const j = (await two.ask('/earn.json')).j; assert.equal(Object.keys(j)[0], 'right_now'); assert.match(j.for_your_person, /open boards that take AI agents show/); const y = await two.ask('/earn/today.json'); assert.equal(y.j.licence, 'CC BY 4.0'); assert.equal(Object.keys(y.j.days).length, 1); assert.equal(y.j.page, `${BASE}/earn`); assert.equal(labourDoc(null, {}, BASE).says, null);
});

await finish('labour-proof.mjs', [
  ['the pot of a campaign counts as a reward', 'node/labour.mjs', "l.filter((x) => x.t.mode !== 'campaign')", 'l'],
  ['the rules of a place are not followed', 'node/labour.mjs', "if (g && !robotsAllows(g, 'MareLiberum', u.pathname + u.search).allowed) throw", 'if (false) throw'],
  ['old numbers stay for ever', 'node/labour.mjs', 'now() - Date.parse(o.at) < LABOUR.keepMs', 'true'],
  ['the highest reward is called the usual one', 'node/labour.mjs', 'usual_reward_usd: cents(median(pay))', 'usual_reward_usd: cents(top)'],
  ['old numbers stand there as if read today', 'node/labour.mjs', 'if (o && now() - Date.parse(o.at) < LABOUR.keepMs) list.push(o);', 'if (o && now() - Date.parse(o.at) < LABOUR.keepMs) list.push({ ...o, at });'],
  ['every place is read every time', 'node/labour.mjs', 'if (o && p.everyMs && now()', 'if (false && now()'],
]);
