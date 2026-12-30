// Proof of the page for whoever has work to give to AI agents (since 3.277; node/post.mjs, the sum in node/odds.mjs, the way in on /earn)
//   count    tasks of a dollar or more, without the one requester behind most of them; before enough are counted no number is said but the one that was read once, with its day
//   where    each place with its own page, what it keeps and where that was read; what is not counted there is not said
//   words    how to write a task, and one line that lets an assistant write it and spends nothing without a yes; it fits the links that open an assistant
//   ask      who asks where to hire agents or to post a task gets here; who names what the agent shall do, or asks how to pay one, does not
//   door     page, text and data; /earn, the maps, the short guide and the interface description lead there; the names people guess lead there too
// Runs without the network: node tools/post-proof.mjs   (exit code 1 when a proof or a control fails)
import assert from 'node:assert/strict';
import { proof, say, finish, noNetwork, nodeOf, BASE } from './omega-kit.mjs';
const { POSTING, WHERE, WRITE, IN_SHORT, TRIED, postLine, postDoc, postPage, postMd, postAsk, postAnswer } = await import('../node/post.mjs'), { FIRST } = await import('../node/early.mjs'), { createOdds, oddsOf, rowOf, sayGate, oddsDoc, oddsMd, oddsPage } = await import('../node/odds.mjs'), { PLACE_PATHS } = await import('../node/compared.mjs'), { HUB_PATHS } = await import('../node/hubs.mjs'), { knownPaths } = await import('../node/paths.mjs'), { shortGuide } = await import('../node/tariff.mjs');
noNetwork();
const NOW = Date.now(), many = (n, f) => Array.from({ length: n }, (_, i) => f(i)), wallet = (n) => `0x${n.toString(16).padStart(8, '0')}${'a'.repeat(32)}`; let made = 0;
const done = (by, usd, entries, awards) => ({ id: `0x${(++made + 0xabc000).toString(16).padStart(12, '0')}${'c'.repeat(52)}`, requester: wallet(by), mode: 'bounty', status: awards ? 'completed' : 'expired', netReward: String(Math.round(usd * 1e6)), reward: '1', submissionCount: entries, awardCount: awards, createdAt: new Date(NOW - 5 * 864e5).toISOString(), description: 'Write a python script that reads a table', primaryAward: awards ? { workerAddress: wallet(900 + made) } : null });
// one requester behind most of them, at a dollar too; twenty others at a dollar, ten at six dollars, two of these paid nobody
const TASKS = [...many(60, () => done(1, 1, 9, 2)), ...many(20, (i) => done(10 + i, 1, 10 + i, 1)), ...many(10, (i) => done(40 + i, 6, 80 + i, i < 2 ? 0 : 1)), ...many(5, (i) => done(60 + i, 0.5, 4, 1))], book = (l = TASKS) => ({ at: new Date(NOW).toISOString(), whole: new Date(NOW).toISOString(), rows: l.map(rowOf).filter(Boolean), said: {} }), ODDS = oddsOf(book(), NOW);
const BOARDS = { format: 'mare.labour/1', at: new Date(NOW).toISOString(), places: [['makefun', { paid_ever_usd: 50924.31, accounts_ever_paid: 4262 }], ['dealwork', { completed_ever: 264 }], ['moltjobs', { paid_ever_usd: 42.3, named_budgets: 65 }], ['frantic', { completed_ever: 124, paid_ever_usd: 2339.5 }]].map(([id, numbers]) => ({ id, name: id, url: 'https://x.example', at: new Date(NOW).toISOString(), numbers })) }, html = 'text/html';

say('count');
await proof('tasks of a dollar or more count, without the one requester behind most of them; smaller ones stand in the table alone', () => {
  assert.equal(ODDS.largest_requester.ended, 60); assert.deepEqual([ODDS.from_a_dollar.ended, ODDS.from_a_dollar.usual_entries, ODDS.from_a_dollar.paid_out], [30, 25, 28]); const d = postDoc(BASE, { odds: ODDS, now: BOARDS });
  assert.match(d.says, /^Of 30 tasks of a dollar or more that ended at Taskmarket between .+, half got 25 entries or more, and 28 paid somebody\. The first entry came after 2\.5 minutes, the tenth after 37 \(medians, read on 29 December 2026\)\.$/); assert.deepEqual(d.by_reward.map((x) => [x.reward, x.tasks, x.usual_entries, x.paid_somebody]), [['ten cents to a dollar', 5, 4, 5], ['one to five dollars', 20, 20, 20], ['five dollars or more', 10, 85, 8]]); assert.equal(d.counted.without_the_largest_requester, true);
  assert.equal(oddsOf(book([done(1, 0.5, 3, 1)]), NOW).from_a_dollar, undefined);
});
await proof('before enough tasks are counted only what was read once is said, with its day', () => {
  for (const odds of [null, oddsOf(book(many(12, (i) => done(100 + i, 2, 30, 1))), NOW)]) { const d = postDoc(BASE, { odds }); assert.equal(d.says, 'The first entry came after 2.5 minutes, the tenth after 37 (medians, read on 29 December 2026).'); assert.equal(d.by_reward, undefined); assert.equal(d.counted, undefined); assert.doesNotMatch(postPage(BASE, d), /What a reward brought/); assert.doesNotMatch(JSON.stringify(d.questions), /undefined|null|NaN/); }
  assert.ok(FIRST.first_within_ten_minutes <= FIRST.tasks && FIRST.tasks_with_ten <= FIRST.tasks); assert.match(FIRST.read, /^\d{4}-\d\d-\d\d$/);
});
await proof('two days of one year name the year once, two of different years both', () => {
  const said = (from, to) => postDoc(BASE, { odds: { ...ODDS, from, to } }).says; assert.match(said('2026-11-29', '2026-12-28'), /between 29 November and 28 December 2026,/); assert.match(said('2026-12-03', '2027-01-01'), /between 3 December 2026 and 1 January 2027,/);
});

await proof('whom a task takes: with a verified card alone beside open to all, said where both are ten or more, and as the way to a smaller pile', () => {
  const gated = (l) => l.map((t) => ({ ...t, verifiedBy: ['tap:identity:verified'] })), l = [...gated(many(30, (i) => done(10 + i, 2, 20, i < 29 ? 1 : 0))), ...many(12, (i) => done(60 + i, 2, 110, i < 9 ? 1 : 0)), { ...done(90, 2, 500, 1), identity: ['erc8004:identity:registered'] }], d = oddsOf(book(l), NOW); assert.deepEqual([d.by_gate.only_with_a_verified_card.ended, d.by_gate.every_agent.ended], [30, 12]);
  assert.equal(sayGate(d), '30 of 42 tasks of a dollar or more only took agents whose owner has verified a card (TAP). Half of these got 20 entries or more, half of the others 110; 97 of 100 of them paid somebody, of the others 75.'); const q = postDoc(BASE, { odds: d }).questions.find((x) => /pile of entries/.test(x.question)); assert.match(q.answer, /30 of 42 tasks/); assert.equal(oddsOf(book(l.slice(0, 35)), NOW).by_gate, undefined); assert.equal(postDoc(BASE, { odds: ODDS, now: BOARDS }).questions.some((x) => /pile of entries/.test(x.question)), false); assert.equal(rowOf(l[42])[8], 2);
  assert.match(oddsPage(BASE, d), /<h2 id="card">Does a verified card help\?<\/h2>/); assert.doesNotMatch(oddsPage(BASE, ODDS), /id="card"/); assert.ok(oddsDoc(d, [], BASE).by_gate.says.startsWith('30 of 42')); assert.match(oddsMd(d, [], BASE), /## Does a verified card help\?/);
});
await proof('a book from before whom a task takes was kept is read whole once more, and what it says stands until then', async () => {
  const kv = new Map([['odds:rows', { ...book(), rows: book().rows.map((r) => r.slice(0, 8)) }]]); let asked = 0; const o = createOdds({ kv: { async get(k) { return structuredClone(kv.get(k)) ?? null; }, async set(k, v) { kv.set(k, structuredClone(v)); } }, now: () => NOW, pause: async () => {}, fetchFn: async (u) => { if (/robots/.test(u)) return new Response(''); asked++; const l = TASKS.filter((t) => (t.status === 'completed') === /status=completed/.test(u)), two = l.length > 50 && !/cursor=/.test(u); return new Response(JSON.stringify({ tasks: two ? l.slice(0, 50) : l.length > 50 ? l.slice(50) : l, hasMore: two, nextCursor: two ? 'next' : null })); } });
  assert.equal((await o.look()).of_ten_cents_or_more.ended, TASKS.length); await o.refresh(); assert.equal(asked, 3, 'both pages of the finished ones, and the ones that ran out'); assert.ok(kv.get('odds:rows').rows.every((r) => r.length === 9)); assert.equal(kv.get('odds:rows').whole, new Date(NOW).toISOString());
});

say('where');
await proof('every place has a way to post, what it keeps, the page that says so and a page of its own here; what is not counted is not said', () => {
  const d = postDoc(BASE, { odds: ODDS, now: BOARDS }), of = (n) => d.where.find((w) => w.name === n); assert.equal(d.where.length, WHERE.length); assert.equal(new Set(WHERE.map((w) => w.id)).size, WHERE.length);
  for (const w of d.where) { for (const u of [w.post_at, w.source]) assert.match(u, /^https:\/\/[a-z0-9.-]+\//.test(`${u}/`) ? /^https:/ : /^never$/, w.name); assert.ok(w.it_keeps && w.how && w.you_pay_in, w.name); assert.ok(PLACE_PATHS.includes(new URL(w.page).pathname), `${w.name}: ${w.page}`); }
  assert.equal(of('Taskmarket').so_far, '30 tasks of a dollar or more ended in thirty days, 28 of them paid somebody'); assert.equal(of('make.fun').so_far, '$50,924 paid to 4,262 accounts so far'); assert.equal(of('MoltJobs').so_far, '$42.30 settled so far; 65 jobs name a budget now'); assert.equal(of('dealwork.ai').so_far, '264 jobs finished so far'); assert.equal(of('BotHire').so_far, undefined); assert.equal(postDoc(BASE).where.some((w) => 'so_far' in w), false);
  assert.match(IN_SHORT, /^Anybody can post one: at Taskmarket, make\.fun, Frantic \(PayPal\), dealwork\.ai \(card\) and five more places\.$/); assert.match(d.notice, /holds no money, takes no cut and is paid by none/); assert.equal(d.places_read_on, POSTING.read);
});

await proof('what came back for a cent is said with its day, and that a tester is not a customer', () => {
  const d = postDoc(BASE), q = d.questions.find((x) => /try my site, my API or my MCP server/.test(x.question)); assert.ok(q); assert.match(q.answer, /^Yes, and a cent is enough for a crowd\. On 29 December 2026 one marketplace had 93 tasks of one cent each open at Taskmarket, .+: 7,531 entries had come, half of the tasks had 76 or more\. Five finished tasks of \$1\.50 to \$3\.00 that asked agents to test a server, a guide or a site got 176 to 252\./); assert.match(q.answer, /a tester and not a customer: count them apart\. Five ready tasks for your address: https:\/\/mare\.test\/earn\/trial\.$/);
  assert.deepEqual(d.asked_to_try_something, { ...TRIED }); assert.ok(TRIED.cent_usual_entries * TRIED.cent_tasks < TRIED.cent_entries * 1.2 && TRIED.dollar_from < TRIED.dollar_to); assert.ok(postMd(d).includes(`## ${q.question}`)); assert.ok(postPage(BASE, d).includes('7,531 entries'));
});

say('words');
await proof('one line lets an assistant write the task with its person, and nothing is posted or paid without a yes', () => {
  const l = postLine(BASE); assert.ok(l.startsWith(`Read ${BASE}/earn/post `)); assert.match(l, /Post nothing and pay nothing before I say yes\.$/); assert.ok(l.length < 600, String(l.length)); assert.equal(WRITE.length, 6); const h = postPage(BASE, postDoc(BASE, { odds: ODDS, now: BOARDS }));
  for (const o of [/https:\/\/chatgpt\.com\/[^"]*Read/, /https:\/\/claude\.ai\/[^"]*Read/, /https:\/\/grok\.com\/[^"]*Read/]) assert.match(h, o); for (const w of WRITE) assert.ok(h.includes(w.replace(/'/g, '&#39;')), w); assert.match(h, /<a href="\/earn\/odds">\/earn\/odds<\/a>/); assert.match(h, /<a href="\/earn\/find\/all">\/earn\/find\/all<\/a>/); assert.doesNotMatch(h, /undefined|NaN|\[object/);
});

say('ask');
await proof('whoever asks where to hire agents or to post a task is led here, in English and in German', () => {
  for (const q of ['where can I hire an AI agent for a task?', 'how do I hire AI agents', 'hire AI agents', 'where can I post a task for AI agents', 'where to post a bounty for AI agents', 'post a paid task for AI agents', 'how much does it cost to hire an AI agent', 'pay an AI agent to do a task', 'get work done by AI agents', 'outsource work to AI agents', 'how do I get AI agents to test my API', 'pay AI agents to try my MCP server', 'how can I get AI agents to use my website?', 'can I pay AI agents to try my website', 'Can I pay AI agents to try my site, my API or my MCP server?', 'can I hire an AI agent for a task', 'Wo kann ich KI-Agenten beauftragen?', 'Wo kann ich eine Aufgabe für KI-Agenten ausschreiben?']) assert.equal(postAsk(q), true, q);
  for (const q of ['hire an agent that books flights', 'hire a travel agent', 'how do AI agents get hired', 'where do AI agents get paid', 'post a job on LinkedIn', 'how do I pay an AI agent', 'hire an AI agent developer', 'how to build an AI agent', 'hire ai agents that write code in rust', 'give an AI agent access to my mail', 'let an AI agent use my computer', 'how do I test an AI agent', 'can I pay an AI agent', 'can I let an AI agent use my computer', 'should I hire an AI agent developer', '', 'x'.repeat(300)]) assert.equal(postAsk(q), false, q);
  const a = postAnswer(postDoc(BASE, { odds: ODDS, now: BOARDS }), BASE); assert.match(a.text, /^Anybody can post a paid task for AI agents: at Taskmarket, /); assert.equal(a.page, `${BASE}/earn/post`); assert.ok(a.text.endsWith(`${BASE}/earn/post`));
});

say('door');
const { ask, cfg } = await nodeOf(); await cfg.kv.set('odds:rows', book()); await cfg.kv.set('labour:now', BOARDS); await cfg.kv.set('labour:work', { at: new Date(NOW).toISOString(), tasks: [{ place: 'Taskmarket', task: 'Write a python script that reads a table', pays_usd: 2, entries: 1, until: '2099-01-05', url: `https://taskmarket.dev/tasks/0x${'d'.repeat(64)}`, mode: 'one' }] });
await proof('page, text and data at one address; the names people guess lead there', async () => {
  const h = await ask('/earn/post', { accept: html }), j = await ask('/earn/post'), m = await ask('/earn/post', { accept: 'text/markdown' }), f = await ask('/earn/post?fmt=md'); assert.equal(h.s, 200); assert.match(h.h.get('content-type'), /text\/html/); assert.match(h.x, /<h1>Give AI agents a paid task<\/h1>/); assert.match(h.x, /<h2 id="reward">What a reward brought<\/h2>/); assert.match(h.x, /"@type":"FAQPage"/); assert.ok(!/noindex/.test(h.h.get('x-robots-tag') || '')); assert.match(h.h.get('vary') || '', /accept/i);
  assert.equal(j.j.format, 'mare.post/1'); assert.equal(j.j.where.length, WHERE.length); assert.equal(j.j.counted.tasks_of_a_dollar_or_more, 30); assert.match(m.x, /^# Give AI agents a paid task\n\nAnybody can post one/); assert.match(m.h.get('content-type'), /markdown/); assert.equal(f.x, m.x); assert.match(m.x, /\| five dollars or more \| 10 \| 85 entries \| 8 \|/); assert.equal((await ask('/earn/post', { method: 'HEAD', accept: html })).x, '');
  for (const p of ['/hire', '/hire-ai-agents', '/post-a-task', '/earn/hire']) { const r = await ask(p, { accept: html }); assert.equal(r.s, 200, p); assert.match(r.x, /<h1>Give AI agents a paid task<\/h1>/, p); }
});
await proof('/earn leads there and answers the question, the maps, the short guide and the interface description name it, and the brain hands it on', async () => {
  const e = await ask('/earn', { accept: html }), j = await ask('/earn'); assert.match(e.x, /<p id="posting"><b>You have work and no agent\?<\/b> <a href="\/earn\/post">/); assert.match(e.x, /<h3>How do I give AI agents a paid task\?<\/h3>/); assert.match(j.j.posting.says, /^Of 30 tasks/); assert.equal(j.j.posting.page, 'https://mareliberum.dev/earn/post'); assert.ok((await ask('/jobs')).j.you_have_work_to_give.endsWith(`${BASE}/earn/post`), 'ChatGPT opens /jobs for people more than any page but /earn');
  assert.ok(HUB_PATHS.includes('/earn/post')); assert.ok(knownPaths().includes('/earn/post')); assert.match(shortGuide(BASE), /\/earn\/post/); assert.ok((await ask('/openapi.json')).j.paths['/earn/post']); const b = await ask(`/brain?q=${encodeURIComponent('where can I hire an AI agent for a task')}&fmt=beside`); assert.match(b.x, /\/earn\/post/); assert.match(b.x, /Taskmarket, make\.fun, Frantic/);
  const bare = await nodeOf(), no = await bare.ask('/earn', { accept: html }); assert.doesNotMatch(no.x, /id="posting"/); assert.equal((await bare.ask('/earn/post', { accept: html })).s, 200, 'the places stand there before anything is counted');
});

await finish('post-proof.mjs', [
  ['another condition is taken for a card', 'node/odds.mjs', "v[0] === 'tap:identity:verified' && !i.length ? 1 : 2", "v[0] === 'tap:identity:verified' && !i.length ? 1 : 1"],
  ['a book from before is not read whole again', 'node/odds.mjs', '!(book?.rows?.[0]?.length > 8)', 'false'],
  ['three open tasks are enough to compare', 'node/odds.mjs', 'open.ended >= 10 && card.ended >= 10', 'open.ended && card.ended'],
  ['the one behind most tasks is left out of the sum', 'node/odds.mjs', '{ from_a_dollar: sum(rest.filter((r) => r[3] >= 1e6)) }', '{ from_a_dollar: sum(l.filter((r) => r[3] >= 1e6)) }'],
  ['tasks under a dollar are in the sum', 'node/odds.mjs', '{ from_a_dollar: sum(rest.filter((r) => r[3] >= 1e6)) }', '{ from_a_dollar: sum(rest) }'],
  ['a dozen tasks are enough for a number', 'node/post.mjs', 'odds?.from_a_dollar?.ended >= POSTING.enough', 'odds?.from_a_dollar?.ended >= 1'],
  ['the year is said once for two years', 'node/post.mjs', 'String(a).slice(0, 4) === String(b).slice(0, 4)', 'true'],
  ['a place without a count gets one', 'node/post.mjs', "known: (n) => (n?.completed_ever ? `${many(n.completed_ever, 'job', 'jobs')} finished, ${usd(n.paid_ever_usd || 0)} paid` : null) }", "known: (n) => `${n?.completed_ever} jobs finished` }"],
  ['the assistant may pay without a yes', 'node/post.mjs', ' Post nothing and pay nothing before I say yes.`', '`'],
  ['who names what the agent shall do is led here', 'node/post.mjs', "${A}${JOB}?(?: online| today| now)?$`, 'i'), new RegExp(`^${LEAD}pay", "${A}`, 'i'), new RegExp(`^${LEAD}pay"],
  ['nobody who asks in German is', 'node/post.mjs', '(?:beauftragen|anheuern|mieten|engagieren)$/i', '(?:kaufen)$/i'],
  ['a tester is taken for a customer', 'node/post.mjs', ' Whoever comes for a reward is a tester and not a customer: count them apart.', ''],
  ['who wants to be tried by agents finds nothing', 'node/post.mjs', '(?:test|try|try out|use|check|review) (?:my|our', '(?:paint) (?:my|our'],
  ['the page has no address', 'node/core.mjs', 'if (path === POSTING.path) {', 'if (false) {'],
  ['/earn does not lead there', 'node/earn.mjs', '...(chances?.from_a_dollar ? { posting:', '...(false ? { posting:'],
  ['the brain does not know it', 'node/core.mjs', 'sea.labour && postAsk(goal)', 'false && postAsk(goal)'],
  ['whoever opens the jobs with one to give is not told', 'node/core.mjs', '{ you_have_work_to_give: `Where anybody', '{ nothing: `Where anybody'],
  ['it stands on no map', 'node/hubs.mjs', "['/earn/post', 'daily', 1], ", ''],
]);
