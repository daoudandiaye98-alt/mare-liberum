// Proof of what language models cost (since 3.260, node/models.mjs, node/knownread.mjs, node/known.mjs, /facts/model-prices).
//   read     the list of OpenRouter is cut to what is asked: price in and out, from the cache, above a size, as a batch; the window; routers, images and prices of zero are left out
//   asked    a name with its version leads to that model, a longer name never to the shorter one; a line without a version to its newest; a price of something else to nothing
//   book     read every day, the rest of the book once a week; second-hand, so never verified; old after ten days; the table is a page
// Runs without the network: node tools/models-proof.mjs   (exit code 1 when a proof or a control fails)
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { proof, say, finish, noNetwork, nodeOf, ROOT } from './omega-kit.mjs';
noNetwork(() => null);
const { takeModels, sayModel, findModel, MODELSOURCE } = await import('../node/models.mjs'), { createKnown, KNOWN } = await import('../node/known.mjs'), { readKnown } = await import('../node/knownread.mjs'), { againOf, printedOf } = await import('../node/reuse.mjs');
const F = JSON.parse(readFileSync(join(ROOT, 'tools/fixtures/holes/models.json'), 'utf8')), rows = takeModels(F), of = (id) => rows.find((r) => r[0] === id), T0 = JSON.parse(readFileSync(join(ROOT, KNOWN.file), 'utf8')), day0 = '2026-12-24T12:00:00.000Z', T = { ...T0, tables: { ...T0.tables, models: rows }, sources: { ...T0.sources, models: { ...T0.sources.models, at: day0 } } };

say('read');
await proof('one row for each model, its variants inside it; what is no text model, no single model or has no price is left out', () => {
  assert.ok(rows.length >= 24 && rows.every((r) => r.length === 14)); assert.equal(new Set(rows.map((r) => r[0])).size, rows.length); for (const id of ['google/lyria-4', 'openrouter/auto', '~anthropic/claude-opus-latest', 'openai/gpt-5.6-terra:batch', '~unbiased/pareto-latest']) assert.equal(of(id), undefined, id);
  assert.deepEqual(of('openai/gpt-5.6-terra').slice(4, 9), [2, 12, 0.2, [272000, 4, 18], [1, 6]]); assert.deepEqual(takeModels({}), []); assert.deepEqual(takeModels({ data: [{ id: 'a/b', name: 'x', architecture: { output_modalities: ['text'] }, pricing: { prompt: '-1', completion: '-1' }, context_length: 5 }, { id: 5 }] }), []);
});
await proof('the sentence says whose price it is and holds the numbers of the list; every row of the shipped table can be said', () => {
  const s = sayModel(of('openai/gpt-5.6-terra')); assert.equal(s, '$2 in and $12 out for a million tokens, $0.20 for input out of the cache; from 272,000 tokens of input on $4 and $18; as a batch $1 and $6. Window 1,050,000 tokens, up to 128,000 out; takes file, image, text (OpenRouter, where it is openai/gpt-5.6-terra, since 2026-07-09)');
  assert.ok(T0.tables.models.length >= MODELSOURCE.least); for (const r of T0.tables.models) { const t = sayModel(r); assert.doesNotMatch(t, /undefined|NaN|\$0[ ,;.](?!\d)|null/, r[0]); assert.ok(t.length < 420, r[0]); }
});

say('asked');
await proof(`${F.asks.length} questions: the model that was named, the newest of a line without a version, and nothing for another price`, () => { for (const [id, q] of F.asks) assert.equal(findModel(q, rows)?.[0] || '-', id, q); });
await proof('the longer name never stands for the shorter, nor the other way round; a word nobody knows ends it', () => {
  assert.equal(findModel('gpt-5.6 terra pro price', rows)[0], 'openai/gpt-5.6-terra-pro'); assert.equal(findModel('gpt-5.6 terra price', rows)[0], 'openai/gpt-5.6-terra'); assert.equal(findModel('deepseek v4.1 flash 1017 price', rows)[0], 'deepseek/deepseek-v4.1-flash-1017'); assert.equal(findModel('gpt-4o 2024-11-20 price', rows)?.[0], 'openai/gpt-4o-2024-11-20');
  for (const q of ['claude sonnet 5.6 vs opus price', 'gpt-5.6 terra price drop rumor', 'google claude sonnet 5.6 price', 'claude sonnet 5.6', 'price', 'claude price', 'claude opus 4.9 price']) assert.equal(findModel(q, rows), null, q); assert.equal(findModel('claude opus price', null), null);
});

say('book');
await proof('in the book: answered and never verified, with the line that reads the price again; after ten days it is old', async () => {
  const k = createKnown({ tables: T, now: () => Date.parse('2026-12-25T10:00:00Z'), pause: false }); await k.ready(); const r = k.find('claude sonnet 5.6 price per million tokens'); assert.equal(r.id, 'model:anthropic/claude-sonnet-5.6'); assert.equal(k.hitOf(r), 'exact_hit'); assert.equal(againOf(r, printedOf(r)), `curl -s 'https://openrouter.ai/api/v1/models' | jq -r '.data[] | select(.id == "anthropic/claude-sonnet-5.6") | .pricing.prompt'`);
  const later = createKnown({ tables: T, now: () => Date.parse('2027-01-04T10:00:00Z'), pause: false }); await later.ready(); assert.equal(later.hitOf(later.find('claude sonnet 5.6 price per million tokens')), 'stale');
  const sea = await nodeOf({ cfg: { known: k } }), a = (await sea.ask('/brain?fmt=beside&q=context+window+gpt-5.6+terra')).j; assert.match(a.answer, /Window 1,050,000 tokens/); assert.equal(a.stage, 'answered'); const res = (await sea.ask('/brain?fmt=result&q=claude+opus+price')).j; assert.equal(res.status, 'answered'); assert.match(res.answer.task, /Claude Opus 5\.6/);
  const d = (await sea.ask('/facts/model-prices.json')).j; assert.equal(d.count, rows.length); assert.match((await sea.ask('/facts/model-prices', { accept: 'text/html' })).x, /second-hand/);
});
await proof('the prices are read every day, and since 3.283 the ends of support and the limits of services with them; the whole book once a week as before', async () => {
  const asked = [], fetchFn = async (u) => { asked.push(String(u)); return String(u) === MODELSOURCE.uri ? new Response(JSON.stringify({ data: Array.from({ length: 160 }, (_, i) => ({ ...F.data[0], id: `maker/model-${i}`, name: `Maker: Model ${i}` })) })) : new Response('', { status: 503 }); };
  const one = await readKnown({ fetchFn, was: { ...T, full: '2026-12-20T00:00:00.000Z' }, only: (n) => n === 'models', gapMs: 0, now: () => Date.parse('2026-12-25T13:00:00Z') }); assert.equal(asked.length, 1); assert.equal(one.book.full, '2026-12-20T00:00:00.000Z', 'a reading of one table is no reading of the book'); assert.equal(one.book.tables.models.length, 160); assert.deepEqual(one.book.tables.capitals, T.tables.capitals);
  const few = await readKnown({ fetchFn: async () => new Response(JSON.stringify({ data: F.data })), was: T, only: (n) => n === 'models', gapMs: 0 }); assert.equal(few.failed.length, 1, 'a tenth of the list replaces no list'); const src = readFileSync(join(ROOT, 'node/known.mjs'), 'utf8'); assert.match(src, /Date\.parse\(T\.full \|\| T\.at\) > KNOWN\.everyMs\) book\.refresh\(\)/); assert.match(src, /> KNOWN\.dailyMs\) book\.refresh\(\(n\) => n === 'models' \|\| n === 'eol' \|\| n\.startsWith\('limits:'\)\)/);
});

await finish('models-proof.mjs', [
  ['a batch is a model of its own', 'node/models.mjs', "!/^[a-z0-9][\\w.-]*\\/[\\w.-]{1,90}$/i.test(m.id) || ", ''],
  ['the shorter name takes the question', 'node/models.mjs', '!said.every((x) => line.has(x) ||', '!said.some((x) => line.has(x) ||'],
  ['any day in a name will do', 'node/models.mjs', 'has.has(x) ? 2 : -1', 'has.has(x) ? 2 : 0'],
  ['a line without a version is the oldest', 'node/models.mjs', "(r[3] || '') > (r1[3] || '')", "(r[3] || '') < (r1[3] || '')"],
  ['second-hand counts as verified', 'node/known.mjs', "src: 'models', one: true,", "src: 'models',"],
  ['one table counts as the whole book', 'node/knownread.mjs', 'full: only ? was?.full || was?.at || null :', 'full:'],
  ['what is dearer above a size is not said', 'node/models.mjs', "${over ? `; from", "${false ? `; from"],
]);
