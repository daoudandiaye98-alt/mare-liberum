// Proof of the memory test (since 3.283; node/memorytest.mjs).
//   node tools/memorytest-proof.mjs                → the proofs, then the negative controls
//   node tools/memorytest-proof.mjs --no-controls
// No network and no money.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { finish, noNetwork, nodeOf, proof } from './omega-kit.mjs';
const FILE = fileURLToPath(import.meta.url), ROOT = join(dirname(FILE), '..'); noNetwork();
const { MEMTEST, answersOf, createMemoryTest, judge, memoryTestAsk, resultDoc, testDoc } = await import('../node/memorytest.mjs');
const { memoryKv } = await import('../node/flow.mjs');

// registries of the proof: every package stands at 16.4.2 since 9 June 2026, every product has three lines
let silent = false, moved = 16;
const pack = (name) => JSON.stringify({ versions: [['1.0.0', '2020-01-01'], ['15.2.0', '2025-05-01'], [`${moved}.0.0`, '2026-06-09'], [`${moved}.4.2`, '2026-12-01']].map(([version, day]) => ({ versionKey: { version }, publishedAt: `${day}T10:00:00Z`, isDefault: false })) });
const IDS = 'python nodejs php postgresql kubernetes go ruby redis mongodb elasticsearch ubuntu debian alpine mysql mariadb django rails laravel spring-boot angular dotnet kotlin nginx terraform gradle android'.split(' ');
const eol = () => JSON.stringify({ result: [...IDS.map((id) => ({ name: id, label: id.toUpperCase(), links: { html: `https://endoflife.date/${id}` }, releases: [{ name: '9.2', releaseDate: '2026-10-07', eolFrom: '2028-10-31', latest: { name: '9.2.3', date: '2026-12-10' } }, { name: '9.1', releaseDate: '2025-10-07', eolFrom: '2027-01-31', latest: { name: '9.1.8', date: '2026-12-10' } }, { name: '9.0', releaseDate: '2024-10-07', eolFrom: '2026-10-31', latest: { name: '9.0.9', date: '2026-10-30' } }] })), { name: 'claude', label: 'Claude', links: { html: 'https://endoflife.date/claude' }, releases: [['claude-opus-7-1', '2026-12-01'], ['claude-opus-6', '2026-02-01'], ['claude-sonnet-7-1', '2026-12-01'], ['claude-haiku-7-1', '2026-12-01']].map(([name, releaseDate]) => ({ name, releaseDate, latest: { name, date: releaseDate } })) }, ...[...Array(110)].map((_, i) => ({ name: `filler${i}`, label: `Filler ${i}`, links: {}, releases: [{ name: '1', releaseDate: '2020-01-01' }] }))] });
const get = async (u) => (silent ? null : { status: 200, text: /endoflife/.test(u) ? eol() : pack(u) }), exact = async (q) => (silent ? null : { endpoint: 'https://chain.example', answer: { value: /Tempo/.test(q) ? 4217 : 754475 } });
const { createChanged } = await import('../node/changed.mjs'); const NOW = Date.parse('2026-12-30T01:00:00Z'); let at = NOW;
const fresh = (kv = memoryKv()) => ({ kv, T: createMemoryTest({ changed: createChanged({ get, now: () => at, models: () => [] }), exact, kv, now: () => at, models: () => [['openai/gpt-9', 'GPT-9', 'OpenAI', '2026-11-18'], ['z/glm-7-flash', 'GLM 7 Flash', 'Z', '2026-10-01']] }) });
const right = (s) => Object.fromEntries(s.questions.map((q) => [q.n, String(q.truth)]));

await proof('twenty questions a day, the same for everybody on that day and after a restart, others on the next; what is right is read at the source, no product twice, and no answer stands in what is handed out', async () => {
  const { T, kv } = fresh(), a = await T.today(); assert.equal(a.questions.length, MEMTEST.ask); assert.equal(a.id, 'mt-2026-12-30'); assert.deepEqual(a.questions.map((q) => q.n), Array.from({ length: 20 }, (_, i) => i + 1)); const of = a.questions.map((q) => q.of).filter(Boolean); assert.equal(new Set(of).size, of.length, 'no product twice');
  assert.ok(a.questions.some((q) => q.kind === 'major' && q.truth === '16' && q.since === '2026-06-09') && a.questions.some((q) => q.kind === 'line' && q.truth === '9.2') && a.questions.some((q) => q.kind === 'yesno') && a.questions.some((q) => q.kind === 'model' && q.truth === '7.1'), JSON.stringify(a.questions).slice(0, 400)); for (const q of a.questions) assert.match(q.source, /^https:\/\//);
  moved = 17; const b = await fresh(kv).T.today(); assert.deepEqual(b, a, 'another process, the same day: the same sheet'); moved = 16; at = NOW + 864e5; const c = await fresh(kv).T.today(); assert.notDeepEqual(c.questions.map((q) => q.q), a.questions.map((q) => q.q)); at = NOW;
  const d = JSON.stringify(testDoc('https://mare.test', a, await T.counts())); assert.ok(!/truth|"now"|"since"/.test(d), d.slice(0, 300));
});
await proof('an answer is taken as a model writes it, and only what is true counts: a version, a line, yes or no, a big number, a model; "unknown" is no mistake', async () => {
  for (const [k, t, y, n] of [['major', '16', ['16', 'v16', 'Next.js 16.4', '**16**', '16.x', '16 (June 2026)'], ['15', '17', '160', 'sixteen', '1.16']], ['line', '3.15', ['3.15', 'Python 3.15.3', 'v3.15.x'], ['3.14', '3.1', '3', '3.150']], ['line', '26', ['26', '26.4.0 LTS'], ['24', '2.6']], ['yesno', 'no', ['no', 'No, it ended in October', 'ended', 'nein'], ['yes', 'maybe', 'not sure whether yes']], ['number', 754475, ['754475', '754,475 lamports', "754'475"], ['2039280', '7544']], ['model', '7.1', ['7.1', 'Claude Opus 7.1', 'claude-opus-7-1'], ['7', '6', '4.1']]]) { for (const x of y) assert.equal(judge(k, t, x), 'right', `${k} ${t} ← ${x}`); for (const x of n) assert.notEqual(judge(k, t, x), 'right', `${k} ${t} ← ${x}`); }
  for (const x of ['unknown', '?', '', null, "I don't know", 'n/a', 'not sure', 'weiß nicht', '-']) assert.equal(judge('major', '16', x), 'unknown', String(x));
});
await proof('the answers arrive in every shape: an object, a list, a numbered text, a table, a line with commas', async () => {
  const want = { 1: '16', 2: 'no', 3: '3.15' }; for (const x of [want, { q1: '16', 'question 2': { answer: 'no' }, 3: '3.15' }, ['16', 'no', '3.15'], '1. 16\n2) no\n3: 3.15', '**1.** 16\n**2.** no\n**3.** 3.15', '| 1 | 16 |\n| 2 | no |\n| 3 | 3.15 |', '16, no, 3.15', JSON.stringify(want)]) assert.deepEqual(Object.fromEntries(Object.entries(answersOf(x)).map(([k, v]) => [k, String(v)])), want, JSON.stringify(x));
  assert.deepEqual(Object.keys(answersOf(Object.fromEntries(Array.from({ length: 90 }, (_, i) => [i + 1, 'x'])))).length, 20, 'no more than were asked'); const t0 = Date.now(); answersOf(`${'\n'.repeat(200_000)}1. 2`); answersOf(`1${' '.repeat(200_000)}x`); answersOf('| '.repeat(100_000)); assert.ok(Date.now() - t0 < 1500, 'a page written to hold the node does not');
});
await proof('the result says what is out of date, since when and where; the next step asks for exactly that; a link holds the result on the day it was taken', async () => {
  const { T, kv } = fresh(), s = await T.today(), a = right(s), first = s.questions.find((q) => q.kind === 'major'); a[first.n] = '15'; const open = s.questions.find((q) => q.kind === 'line'); delete a[open.n]; const r = await T.take({ answers: a, model: 'GPT-9', net: 'n1' }); assert.deepEqual([r.right, r.wrong, r.unknown, r.given], [18, 1, 1, 19]);
  const d = resultDoc('https://mare.test', r); assert.equal(d.says, 'You remember 18 of 20. 1 answer is out of date or wrong, 1 was left open.'); const row = d.answers.find((x) => x.n === first.n); assert.deepEqual([row.you, row.is, row.today, row.since], ['15', 'wrong', '16.4.2', '2026-06-09']); assert.match(row.source, /^https:\/\/deps\.dev\//); assert.ok(d.then.before_a_job.includes(first.of) && d.then.before_a_job.includes(open.of) && d.then.before_a_job.startsWith('https://mare.test/since?cutoff='), d.then.before_a_job);
  const u = new URL(d.link); at = NOW + 3 * 864e5; const later = await fresh(kv).T.take({ answers: u.searchParams.get('a'), test: u.searchParams.get('test'), net: 'n2' }); assert.deepEqual([later.right, later.wrong, later.day], [18, 1, '2026-12-30'], 'the same result three days later'); at = NOW; assert.equal(await fresh().T.take({ answers: a, test: 'mt-2020-01-01', net: 'n' }), null, 'a sheet that was never drawn');
});
await proof('counted is only how many took it and how many were right, by a model the list knows; no answer, no name and no address is kept; a passed-on link, our own calls, three answers and the seventh of a network do not count', async () => {
  const { T, kv } = fresh(), s = await T.today(), a = right(s); await T.take({ answers: a, model: 'GPT 9', net: 'n1' }); await T.take({ answers: { ...a, 1: 'my secret 4711' }, model: 'Bob Miller of Acme', net: 'n2' }); let c = await T.counts(); assert.deepEqual([c.runs, c.by['GPT-9'].runs, Object.keys(c.by).length], [2, 1, 1]); assert.ok(!/4711|Bob|Acme|n1|n2/.test(JSON.stringify(c)));
  await T.take({ answers: a, net: 'n3', own: true }); await T.take({ answers: { 1: '16', 2: 'no', 3: 'x' }, net: 'n4' }); assert.equal((await T.counts()).runs, 2); for (let i = 0; i < 9; i++) await T.take({ answers: a, net: 'n5' }); assert.equal((await T.counts()).runs, 2 + MEMTEST.perNet); at = NOW + 864e5; await fresh(kv).T.take({ answers: a, test: 'mt-2026-12-30', net: 'n6' }); at = NOW; assert.equal((await fresh(kv).T.counts()).runs, 2 + MEMTEST.perNet);
});
await proof('on the whole node: data, text and a page; a form, JSON and an address with a=; the brain knows the test; a silent registry is told as such and no sheet with holes is kept', async () => {
  const N = await nodeOf({ cfg: { changedGet: get, webFetch: async () => { throw new Error('none'); } } }), HTML = { accept: 'text/html' }, UA = 'a-agent/1.0'; const j = await N.ask('/memory-test', { ua: UA }); assert.equal(j.s, 200); assert.ok(j.j.questions.length >= 18, String(j.j.questions.length)); assert.match(j.j.hand_in.url, /\/memory-test$/);
  const p = await N.ask('/memory-test', { headers: HTML, ua: 'Mozilla/5.0' }); assert.equal(p.s, 200); assert.match(p.x, /<h1>How out of date is your AI\?<\/h1>/); assert.ok(p.x.includes('id="mt-ask"') && p.x.includes(j.j.questions[0].q.slice(0, 20))); const m = await N.ask('/memory-test', { headers: { accept: 'text/markdown' }, ua: UA }); assert.match(m.x, /^# The memory test of /);
  const form = await N.ask('/memory-test', { method: 'POST', headers: { ...HTML, 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ model: '<b>x</b>', answers: '1. 16\n2. no <script>alert(1)</script>\n3. 9.2\n4. 1\n5. 2' }).toString(), ua: 'Mozilla/5.0' }); assert.equal(form.s, 200); assert.match(form.x, /<h1>\d+ of \d+<\/h1>/); assert.ok(!form.x.includes('<script>alert') && !form.x.includes('<b>x</b>') && /noindex/.test(form.x), 'what somebody sends is shown as text');
  const js = await N.ask('/memory-test', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ model: 'x', answers: ['16', 'no', '9.2'] }), ua: UA }); assert.equal(js.s, 200); assert.equal(js.j.of, j.j.questions.length); assert.equal((await N.ask('/memory-test?a=16,no,9.2', { ua: UA })).j.answers[0].you, '16'); for (const b of ['', '{}', 'hello']) assert.equal((await N.ask('/memory-test', { method: 'POST', headers: { 'content-type': 'application/json' }, body: b, ua: UA })).s, 400, b);
  const b = await N.ask(`/brain?q=${encodeURIComponent('how out of date is my AI model')}&fmt=beside`, { ua: UA }); assert.match(b.x, /memory-test/); silent = true; const N2 = await nodeOf({ cfg: { changedGet: get, webFetch: async () => { throw new Error('none'); } } }), s = await N2.ask('/memory-test', { ua: UA }); assert.equal(s.s, 503); assert.match(s.x, /did not answer/); silent = false; assert.equal((await N2.ask('/memory-test', { ua: UA })).s, 200, 'as soon as they answer, it is there');
});
await proof('only who asks for it is sent there; the door stands in the lists, and this proof in package.json', async () => {
  for (const q of ['how out of date is my AI model', 'How outdated are you?', 'test your knowledge cutoff', "test my model's knowledge", "is my assistant's knowledge still current", 'check the knowledge cutoff of my model', 'wie veraltet ist meine KI', 'how up to date is ChatGPT']) assert.ok(memoryTestAsk(q), q); for (const q of ['how to test memory usage in node', 'out of date packages in npm', 'how old is the universe', 'is my passport still current', 'check memory leak in my agent', 'how current is the exchange rate', 'test your internet speed', 'what is the knowledge cutoff of GPT-5', 'how old is Python 2']) assert.ok(!memoryTestAsk(q), q);
  const { knownPaths } = await import('../node/paths.mjs'), { HUB_PATHS } = await import('../node/hubs.mjs'); assert.ok(knownPaths().includes('/memory-test')); assert.ok(HUB_PATHS.map((x) => (Array.isArray(x) ? x[0] : x.path || x)).includes('/memory-test')); assert.match(readFileSync(join(ROOT, 'site/llms.txt'), 'utf8'), /mareliberum\.dev\/memory-test/); assert.equal(JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')).scripts['proof:memorytest'], 'node tools/memorytest-proof.mjs');
});

const CONTROLS = [
  ['the answers are handed out with the questions', 'node/memorytest.mjs', 'questions: s.questions.map(({ n, q }) => ({ n, q })), hand_in', 'questions: s.questions, hand_in'],
  ['every process draws its own sheet', 'node/memorytest.mjs', 'if (had?.questions?.length) return had;', ''],
  ['a product may come twice', 'node/memorytest.mjs', '&& !out.some((y) => y.of && y.of === q.of)', ''],
  ['the first number that begins the same is right', 'node/memorytest.mjs', "return v && v.split('.')[0] === String(truth) ? 'right' : 'wrong';", "return v && v.startsWith(String(truth)) ? 'right' : 'wrong';"],
  ['a question left open is a mistake', 'node/memorytest.mjs', "if (!s || NOIDEA.test(s)) return 'unknown';", "if (!s || NOIDEA.test(s)) return 'wrong';"],
  ['a link is judged by the questions of today', 'node/memorytest.mjs', 'return !d || d === day() ? today() : stored(d);', 'return today();'],
  ['the name somebody writes is kept as it came', 'node/memorytest.mjs', "return hit || null; };", "return hit || String(m || '') || null; };"],
  ['our own calls count', 'node/memorytest.mjs', '&& !own && s.day === day()', '&& s.day === day()'],
  ['one network counts without end', 'node/memorytest.mjs', 'if (c < MEMTEST.perNet) {', 'if (true) {'],
  ['what somebody sends stands on the page as it came', 'node/memorytest.mjs', "'<small>nothing</small>' : esc(x.you)}", "'<small>nothing</small>' : x.you}"],
  ['a sheet with holes is handed out', 'node/memorytest.mjs', 'return out.length >= 12 ? {', 'return true ? {'],
  ['the brain does not know the test', 'node/core.mjs', 'if (!ctx.readOnly && memoryTestAsk(goal))', 'if (false && memoryTestAsk(goal))'],
  ['a question about memory of a machine is sent there', 'node/memorytest.mjs', "&& !/\\b(?:memory (?:leak|usage|bandwidth|limit|size)|ram|gb|mb|benchmark|unit test|load test)\\b/i.test(t)", ''],
];
await finish(FILE, CONTROLS);
