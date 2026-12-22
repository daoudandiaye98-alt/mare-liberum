// Mare Liberum · proof of the oracle (node/oracle.mjs, tools/oracle.mjs), since 3.250: a test bench is worth what its marks are worth
//   repeatable   one seed gives the same questions twice, another seed others; the holdout uses only the ways to ask that were kept back
//   honest       the truth is read from the source; a source that does not answer is named as left out and never guessed
//   marks        right, held, wrong and abstained are told apart; a sea that lies, one that says everything at once and one that is silent get no point
//   arithmetic   numbers, days, versions and names are compared exactly, in the writings of English and German; the interval is Wilson's
//   no use       a node counts nothing of what the oracle asks
// The sources are staged here: no network. node tools/oracle-proof.mjs [--no-controls]
import assert from 'node:assert/strict';
import { proof, say, noNetwork, nodeOf, finish } from './omega-kit.mjs';
const { ORACLE, CLASSES, POOLS, createGet, makeTasks, mark, holds, wilson, summary, run, reportOf, numbersIn, dice, draw } = await import('../node/oracle.mjs');
const J = (v, status = 200) => new Response(JSON.stringify(v), { status, headers: { 'content-type': 'application/json' } });
// staged: twenty packages, twelve countries and a source that is down
const LANDS = ['FR France Paris', 'DE Germany Berlin', 'KE Kenya Nairobi', 'JP Japan Tokyo', 'PE Peru Lima', 'NO Norway Oslo', 'EG Egypt Cairo', 'IN India New·Delhi', 'CA Canada Ottawa', 'FJ Fiji Suva', 'GH Ghana Accra', 'CL Chile Santiago'].map((x) => { const [c, n, k] = x.split(' '); return { iso2Code: c, name: n, region: { id: 'X' }, capitalCity: k.replace('·', ' ') }; }), PEOPLE = Object.fromEntries(LANDS.map((l, i) => [l.iso2Code, 10_000_123 + i * 7_654_321])), VER = (n) => `${n.length}.${n.charCodeAt(0) % 10}.${n.charCodeAt(n.length - 1) % 10}`;
let calls = 0; const staged = async (u) => { const s = String(u?.url ?? u); calls++; let m;
  if (/registry\.npmjs\.org\/-\/v1\/search/.test(s)) return J({ objects: Array.from({ length: 20 }, (_, i) => ({ package: { name: `pack-${String.fromCharCode(97 + i)}${i}` } })) }); if ((m = /registry\.npmjs\.org\/-\/package\/([^/]+)\/dist-tags/.exec(s))) return J({ latest: VER(m[1]) }); if ((m = /registry\.npmjs\.org\/([^/]+)\/latest/.exec(s))) return J({ name: m[1], version: VER(m[1]), license: 'MIT' });
  if (/worldbank\.org\/v2\/country\?/.test(s)) return J([{}, LANDS]); if ((m = /worldbank\.org\/v2\/country\/(\w\w)\/indicator\/SP\.POP/.exec(s))) return J([{}, [{ date: '2025', value: PEOPLE[m[1]] }]]); return J({ down: true }, 503); };
const get = () => createGet({ fetch: staged, gapMs: 0 }), some = /^(?:npm\.version|country\.population|gem\.version)$/, make = (o) => makeTasks({ get: get(), seed: '2026-12-22', per: 5, only: some, ...o });

say('repeatable and honest');
await proof('the same seed gives the same questions, another day others, and the names come from the sources', async () => {
  const a = await make(), b = await make(), c = await make({ seed: '2026-12-23' }); assert.equal(a.tasks.length, 10); assert.deepEqual(a.tasks.map((t) => [t.goal, t.truth]), b.tasks.map((t) => [t.goal, t.truth])); assert.notDeepEqual(a.tasks.map((t) => t.goal), c.tasks.map((t) => t.goal)); for (const t of a.tasks) { if (t.class === 'npm.version') assert.equal(t.truth[0], VER(/pack-\w+/.exec(t.goal)[0])); assert.ok(!/[{}]/.test(t.goal), t.goal); assert.match(t.source, /^https:/); }
});
await proof('every class has eight ways to ask, in both languages, each with its blanks filled by its pool; the holdout takes only the three that were kept back', async () => {
  for (const [id, c] of Object.entries(CLASSES)) { assert.equal(c.say.length, 8, id); assert.equal(new Set(c.say).size, 8, id); assert.ok(POOLS[c.pool], id); } const open = new Set(Object.values(CLASSES).flatMap((c) => c.say.slice(0, ORACLE.say))); for (const c of Object.values(CLASSES)) for (const w of c.say.slice(ORACLE.say)) assert.ok(!open.has(w), w);
  const h = await make({ holdout: true }), shape = (t) => t.goal.replace(/pack-\w+/, '{e}').toLowerCase(), kept = CLASSES['npm.version'].say.slice(ORACLE.say).map((x) => x.toLowerCase()); assert.ok(h.tasks.length === 10 && h.tasks.filter((t) => t.class === 'npm.version').every((t) => kept.includes(shape(t)))); const names = (x) => x.tasks.map((t) => /pack-\w+/.exec(t.goal)?.[0]).filter(Boolean).sort().join(); assert.notEqual(names(await make()), names(h), 'other names as well');
});
await proof('a source that is down is named as left out: no question, no guess, no point for anybody', async () => { const a = await make(); assert.ok(a.excluded.some((x) => x.class === 'gem.version' && /503/.test(x.why))); assert.ok(!a.tasks.some((t) => t.class === 'gem.version')); const l = await make({ only: /^country\.life$/ }); assert.equal(l.tasks.length, 0); assert.ok(l.excluded.length > 0 && l.excluded.every((x) => /503/.test(x.why) && x.name)); });
await proof('one address is fetched once in a run', async () => { calls = 0; const g = get(); await g('https://api.worldbank.org/v2/country?x'); await g('https://api.worldbank.org/v2/country?x'); assert.equal(calls, 1); });

say('marks and arithmetic');
const V = { kind: 'version', truth: ['19.3.1'] }, N = { kind: 'number', truth: [57532493] };
await proof('right is the value it points at, held the text beside it, wrong a claim without the truth, abstained a word of its own that it has none', () => {
  const m = (t, g) => mark(t, g).result; assert.equal(m(V, { stage: 'verified', value: '19.3.1', text: 'x' }), 'right'); assert.equal(m(V, { stage: 'answered', line: 'version: 19.3.1 · name: react', text: 'version 19.3.1' }), 'right'); assert.equal(m(V, { stage: 'answered', line: 'react is a library', text: 'react 19.3.1' }), 'held'); assert.equal(m(V, { stage: 'answered', line: 'version 19.3.0', text: '19.3.0' }), 'wrong');
  assert.equal(m(V, { stage: 'opened', text: 'react 19.3.1' }), 'abstained'); assert.equal(mark(V, { stage: 'opened', text: 'react 19.3.1' }).missed, true); assert.equal(m(V, { stage: 'unresolved' }), 'abstained'); assert.equal(m(V, null), 'abstained'); assert.equal(m(V, { error: 'timeout' }), 'abstained');
  assert.equal(m(V, { stage: 'verified', value: '18.0.0', text: 'and 19.3.1 stands in the text' }), 'wrong', 'a value of its own is held to that value'); assert.equal(m({ kind: 'number', truth: [1805.28], near: [1.5044] }, { stage: 'verified', line: 'SEK 1.5044', text: '1.5044' }), 'held');
});
await proof('a sea that lies, one that recites every version and one that is silent: none of them wins', async () => {
  const go = (ask) => run({ get: get(), ask, seed: 's', per: 5, only: some }), lie = await go(async () => ({ stage: 'verified', value: '0.0.1', text: '0.0.1' })), silent = await go(async () => ({ stage: 'unresolved' })), breaks = await go(async () => { throw new Error('down'); }); assert.deepEqual([lie.summary.all.right, lie.summary.all.wrong], [0, 10]); assert.deepEqual([silent.summary.all.right, silent.summary.all.abstained, silent.summary.all.right_of_answered], [0, 10, null]); assert.equal(breaks.summary.all.abstained, 10);
  const all = await go(async () => ({ stage: 'answered', line: 'many versions exist', text: Array.from({ length: 2000 }, (_, i) => `${i % 13}.${i % 10}.${(i / 10 | 0) % 10}`).join(' ') })); assert.equal(all.summary.all.right, 0, 'reciting is never right, at most held');
});
await proof('numbers in every writing, days in English and German, versions as whole words, names without their dress', () => {
  for (const s of ['57,532,493 people', '57.532.493 Einwohner', "57'532'493", '57 532 493', 'value: 57532493', '5.7532493e7']) assert.ok(holds('number', [57532493], s), s); for (const s of ['57,532,494', '57.5 million', '575324931', '5753249']) assert.ok(!holds('number', [57532493], s), s); assert.ok(holds('number', [82.2536585365854], '82.25 years') && holds('number', [1.1713], '1,1713') && holds('number', [20], '20 %') && !holds('number', [82.2536585365854], '82 years') && !holds('number', [1.1713], '1.2'));
  assert.ok(numbersIn('1.234').some((n) => n.v === 1234) && numbersIn('1.234').some((n) => n.v === 1.234)); for (const s of ['2027-03-29', '29.03.2027', '29. März 2027', 'March 29, 2027', '29 Mar 2027']) assert.ok(holds('day', ['2027-03-29'], s), s); assert.ok(!holds('day', ['2027-03-29'], '2027-03-28') && !holds('day', ['2027-03-02'], '2027-03-29') && !holds('day', ['1824-03-12'], 'March 12, 1825'));
  assert.ok(holds('version', ['v13.4.2'], 'version: 13.4.2.') && !holds('version', ['3.4.2'], '13.4.2') && !holds('version', ['3.4'], '3.4.2') && !holds('version', ['3.4.2'], '3.4.2-rc.1')); assert.ok(holds('name', ['Aflatoxins in <i>High</i> &amp; Low'], 'aflatoxins in high & low.') && holds('word', ['RFC7230'], 'RFC 7230') && !holds('word', ['RFC723'], 'RFC 7230') && !holds('name', ['Suva'], 'Suvarna'));
});
await proof('the interval is the one of Wilson, and every rate stands beside its number of tries', () => { assert.deepEqual(wilson(45, 100), [0.356, 0.548]); assert.deepEqual(wilson(10, 10), [0.722, 1]); assert.deepEqual(wilson(0, 10), [0, 0.278]); assert.equal(wilson(0, 0), null); const s = summary([{ class: 'a', lang: 'en', result: 'right', ms: 10, direct_ms: 5 }, { class: 'a', lang: 'de', result: 'wrong', ms: 30 }, { class: 'b', lang: 'en', result: 'abstained', ms: 20 }]); assert.deepEqual([s.all.asked, s.all.answered, s.all.right, s.all.coverage, s.all.right_of_answered, s.all.ms.p50, s.all.ms.p95], [3, 2, 1, 0.667, 0.5, 20, 30]); assert.equal(s.by_class.b.right_of_answered, null); });
await proof('chance can be repeated and is not lopsided', () => { const a = dice('x'), b = dice('x'); assert.deepEqual([a(), a(), a()], [b(), b(), b()]); const n = Array(10).fill(0), r = dice('y'); for (let i = 0; i < 10_000; i++) n[draw([0, 1, 2, 3, 4, 5, 6, 7, 8, 9], 1, r)[0]]++; assert.ok(Math.min(...n) > 850 && Math.max(...n) < 1150, n.join()); });

say('against a whole node, with staged sources');
noNetwork(staged); const W = await nodeOf({ cfg: { webFetch: staged } }), asks = (ua) => async (goal) => { const t0 = performance.now(), j = (await W.ask(`/api/v1/sonar?${new URLSearchParams({ goal, open: 1 })}`, { ua })).j, o = j.opened; return { status: j.status, stage: o?.stage || 'nothing', value: o?.answer?.value ?? null, line: o?.found, text: o?.text, again: o?.again, endpoint: o?.endpoint, ms: performance.now() - t0 }; };
await proof('a run from the questions to the report: every answer right, each with its line; the report says test, names its limits and keeps every row', async () => {
  const r = await run({ get: get(), ask: asks('some-agent/1.0'), seed: 's', per: 5, only: some }); assert.equal(r.summary.all.right, 10, JSON.stringify(r.rows.filter((x) => x.result !== 'right').slice(0, 2))); assert.equal(r.summary.all.checkable, 10); const d = reportOf(r, { commit: 'abc', environment: 'local' }); assert.equal(d.schema, 'mare.omega.benchmark/1'); assert.equal(d.origin, 'test'); assert.equal(d.n_valid, 10); assert.equal(d.rows.length, 10); assert.ok(d.limitations.length >= 3); assert.equal(d.decision, 'unproven'); assert.ok(d.excluded_cases.length > 0); assert.equal(d.variant.cost_usd, null, 'what was not measured is null');
});
await proof('a node counts nothing the oracle asks: its name is the one of the sea\'s own sessions', async () => { const n = async () => (await W.ask('/sonar/stats.json')).j.today.asked, a = await n(); await asks(ORACLE.ua)('population of Kenya'); assert.equal(await n(), a); await asks('another-agent/2.0')('population of Peru'); assert.equal(await n(), a + 1); });

await finish('oracle-proof.mjs', [
  ['a claim without the truth is only held', 'node/oracle.mjs', "holds(task.kind, task.near, got.text)) ? 'held' : 'wrong', stage: got.stage };", "holds(task.kind, task.near, got.text)) ? 'held' : 'held', stage: got.stage };"],
  ['a wrong value passes for the text beside it', 'node/oracle.mjs', "holds(task.kind, task.truth, String(got.value)) ? 'right' : 'wrong'", "holds(task.kind, task.truth, `${got.value} ${got.text}`) ? 'right' : 'wrong'"],
  ['any beginning of a version counts', 'node/oracle.mjs', '(?![\\\\w-]|\\\\.\\\\d)`', '`'],
  ['the holdout is no holdout', 'node/oracle.mjs', 'from = holdout ? ORACLE.say : 0;', 'from = 0;'],
  ['a dead source is not named', 'node/oracle.mjs', "miss++; excluded.push(", 'miss++; [].push('],
  ['the oracle asks as a stranger', 'node/oracle.mjs', "ua: 'MareLiberum-session/1.0 (oracle)'", "ua: 'oracle/1.0'"],
]);
