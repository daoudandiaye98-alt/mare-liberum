// Proof of what this place says about itself (since 3.283; node/ourselves.mjs, countedWord and guideSays in node/core.mjs).
//   asked    what an agent asks about the place is taken, in its own words; the book of 1609, a ship, a law and an address of ours inside another task are not
//   says     every number comes from the module that charges it, every address in it is one of this place, and what it says of privacy stands in the privacy notice
//   honest   asked whether it is safe, it sends whoever asks to what can be checked and does not praise itself
//   doors    the same answer at /brain, over MCP, at the short door and over A2A, and the word about a shop goes to all of them now
//   guide    what no rule holds is looked for in the long guide; without a model that read it, it is handed out as a passage and not as the answer
// Runs without the network: node tools/ourselves-proof.mjs   (exit code 1 when a proof or a control fails)
import assert from 'node:assert/strict';
import { proof, say, finish, noNetwork, nodeOf, BASE } from './omega-kit.mjs';
const { selfAsk, selfAnswer, nearest } = await import('../node/ourselves.mjs'), { privacyPage } = await import('../node/legal.mjs'), { FREE } = await import('../node/pricing.mjs'), { doorsOf } = await import('../node/tariff.mjs'), { SELLER } = await import('../node/offers.mjs'), { BESIDE } = await import('../node/beside.mjs'), { GUIDES } = await import('../node/guides.mjs').then((m) => ({ GUIDES: m.GUIDES || m.guides || [] }));
noNetwork(() => null);
const TOPICS = ['what', 'who', 'key', 'price', 'limits', 'safe', 'data', 'earn', 'connect', 'delta', 'up'], of = (t) => selfAnswer({ topic: t }, BASE, { pace: 700 });

say('asked');
await proof('questions about the place are taken, each for what it wants to know', () => {
  for (const [q, t] of [['What is mareliberum.dev?', 'what'], ['Does Mare Liberum need an API key?', 'key'], ['What does the header x-sea-delta mean?', 'delta'], ['Is mareliberum.dev safe to use for my agent?', 'safe'], ['How many requests per day are free at mareliberum.dev?', 'limits'], ['who runs mareliberum.dev', 'who'], ['how much does Mare Liberum cost for AI agents', 'price'], ['does the Mare Liberum brain store my questions', 'data'],
    ['What does Mare Liberum do with my IP address?', 'data'], ['how do I connect Mare Liberum to Claude Code', 'connect'], ['is mareliberum.dev down right now', 'up'], ['mare liberum mcp server rate limit', 'limits'], ['wer betreibt mareliberum.dev', 'who'], ['What is Mare Liberum?', 'what'], ['mareliberum.dev mandate how does it work', 'else'], ['Can my agent earn money at mareliberum.dev?', 'earn']]) assert.equal(selfAsk(q)?.topic, t, q);
});
await proof('the book, the ship, the law of the sea and an address of ours inside another task are left to others', () => {
  for (const q of ['who wrote Mare Liberum', 'What is Mare Liberum by Hugo Grotius?', 'what does mare liberum mean in Latin', 'is the Mare Liberum book free to read', 'what is the Mare Liberum ship', 'what is mare liberum in international law', 'Mare Liberum by Hugo Grotius summary', 'Mare Liberum ship Aegean', 'What year was Mare Liberum published?', 'mare liberum vs mare clausum law of the sea', `Read ${BASE.replace('mare.test', 'mareliberum.dev')}/r/https://example.com/ and sum it up`, 'https://mareliberum.dev/earn/find what is it', 'population of Nigeria', 'Mare Liberum rescue vessel crew', '', null]) assert.equal(selfAsk(q), null, String(q));
});
say('says');
await proof('it is short, whole, and leads only to pages of this place and to its public source', () => {
  for (const t of TOPICS) { const a = of(t); assert.ok(a.text.length <= 600 && a.text.length > 100, `${t}: ${a.text.length}`); assert.ok(a.value.length <= 200, t); assert.doesNotMatch(`${a.value}${a.text}`, /undefined|null|NaN|\[object/, t); for (const u of `${a.page} ${a.text}`.match(/https:\/\/[^\s),;]+/g)) assert.ok(u.startsWith(BASE) || u.startsWith('https://github.com/daoudandiaye98-alt/mare-liberum'), u); }
  assert.equal(selfAnswer({ topic: 'else' }, BASE), null);
});
await proof('the numbers are those of the modules that charge, and the pace is the one the guard holds now', () => {
  const d = Object.fromEntries(doorsOf(BASE).map((x) => [x.door, x])); for (const t of ['limits', 'price']) { const x = of(t).text; assert.ok(x.includes(`${FREE.readPerDay} pages a day`) && x.includes(`${FREE.checkPerHour} website checks`) && x.includes(`${d.read.by_call_usd} USD`) && x.includes(`${d.pack.by_call_usd} USD`), t); assert.match(x, /up to 700 requests a minute/); }
  assert.doesNotMatch(selfAnswer({ topic: 'limits' }, BASE).text, /requests a minute/); assert.ok(of('who').text.includes(SELLER.address) && of('who').text.includes(SELLER.email));
});
await proof('what it says of a question stands in the privacy notice, word for word where it counts', () => {
  const p = privacyPage(BASE).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '), x = of('data').text; for (const w of ['three hours to sixty days', 'mind=no', 'without any link to who asked']) assert.ok(p.includes(w) && x.includes(w), w); assert.match(p, /at most 120 characters/); assert.match(p, /for 90 days/); assert.match(x, /for 90 days .+ at most 120 characters/); assert.match(p, /Hetzner Online GmbH, which runs the model in the EU/);
});
say('honest');
await proof('asked whether it is safe it does not vouch for itself', () => { const a = of('safe'); assert.match(a.value, /check it, do not take its word/); assert.match(a.text, /^This is the place itself speaking/); assert.doesNotMatch(`${a.value}${a.text}`, /\b(?:is|are) (?:completely |perfectly |totally )?(?:safe|secure|trustworthy)\b/i); for (const p of ['/impressum', '/security']) assert.ok(a.text.includes(`${BASE}${p}`)); });

say('doors');
const n = await nodeOf(), rpc = async (path, name, args) => { const r = await n.ask(path, { method: 'POST', body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } }), headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream' } }); return r.x; }, KEY = 'Does Mare Liberum need an API key?', SAYS = /need neither an account nor a key/;
await proof('the same answer at every door, with the page it stands on', async () => {
  const b = (await n.ask(`/brain?q=${encodeURIComponent(KEY)}&fmt=beside`)).j; assert.equal(b.value, 'no'); assert.match(b.answer, SAYS); assert.equal(b.source, `${BASE}/llms.txt`); const w = (await n.ask(`/brain?q=${encodeURIComponent(KEY)}`)).j.answer; assert.equal(w.value, 'no'); assert.match(w.text, SAYS);
  for (const [p, t, a] of [['/mcp', 'think', { task: KEY }], ['/mcp/lean', 'think', { task: KEY }]]) assert.match(await rpc(p, t, a), SAYS, p); assert.match((await n.ask(`/answer?q=${encodeURIComponent('who runs mareliberum.dev')}`, { accept: 'text/plain' })).x, /Oroboros Design/);
  const a = await n.ask('/a2a', { method: 'POST', body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'message/send', params: { message: { role: 'user', messageId: 'm1', parts: [{ kind: 'text', text: KEY }] } } }), headers: { 'content-type': 'application/json' } }); assert.match(a.x, SAYS);
});
await proof('a crawler gets its old page', async () => { const c = await n.ask(`/brain?q=${encodeURIComponent(KEY)}`, { ua: 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)' }); assert.doesNotMatch(c.x, SAYS); });
await proof('the word about a shop goes to every door', async () => {
  const at = new Date().toISOString(); await n.cfg.kv.set('market:s:shop.example.com', { at, page: { read: true, ok: true }, age: { since: '2009-03-01', source: 'rdap', of: 'example.com' }, ucp: { ok: true }, use: { worked: 3, failed: 0 } }); await n.cfg.kv.set('market:o:shop.example.com', { at, url: 'https://shop.example.com/impressum', company: 'Beispiel GmbH', entry: 'HRB 1, Amtsgericht Köln' });
  for (const x of [(await n.ask(`/brain?q=${encodeURIComponent('is shop.example.com legit')}&fmt=beside`)).x, await rpc('/mcp', 'think', { task: 'is shop.example.com legit' }), (await n.ask('/a2a', { method: 'POST', body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'message/send', params: { message: { role: 'user', messageId: 'm2', parts: [{ kind: 'text', text: 'is shop.example.com legit' }] } } }), headers: { 'content-type': 'application/json' } })).x]) assert.match(x, /nothing found against it/);
});
say('guide');
await proof('what no rule holds comes out of the guide as a passage, and says that nobody has read it yet', async () => {
  const lines = (n, w) => Array.from({ length: n }, (_, i) => `Line ${i} is about ${w} number ${i}.`).join('\n\n'), g = await nodeOf({ cfg: { site: { '/llms.txt': { body: '# short' }, '/guide.txt': { body: `# The guide\n\n${lines(60, 'weather')}\n\n## The mandate\n\nA mandate is one key with a limit for each agent of a business. An agent past its limit gets a 402.\n\n${lines(60, 'cooking')}` } } } });
  const e = (await g.ask(`/brain?q=${encodeURIComponent('mareliberum.dev mandate how does it work for a business')}&fmt=beside`)).j; assert.match(e.text, /one key with a limit for each agent/); assert.ok(e.source.startsWith(BASE)); assert.equal(e.stage, 'opened'); assert.equal(e.answer ?? null, null); assert.match(e.lacks, /nobody has read yet/); assert.doesNotMatch(e.text, /cooking number 40/);
  assert.equal(nearest('One thing.\nA blue whale eats krill. It is large.\nAnother thing.', ['whale', 'krill'], 60), 'A blue whale eats krill.'); assert.equal(nearest('One thing.', ['whale']), null); assert.equal(nearest('', ['x']), null);
});

await finish('ourselves-proof.mjs', [
  ['the book counts as this place', 'node/ourselves.mjs', "if (!host && !own && OTHER.test(t)) return null;", ''],
  ['an address of ours inside a task counts as a question', 'node/ourselves.mjs', "if (/https?:\\/\\/(?:www\\.)?mareliberum\\.dev\\/\\S/i.test(t)) return null;", ''],
  ['the pace is made up', 'node/ourselves.mjs', "${n(pace)} requests a minute", '900 requests a minute'],
  ['the pages a day are written by hand', 'node/ourselves.mjs', "${n(FREE.readPerDay)} pages a day as Markdown (/r/)", '250 pages a day as Markdown (/r/)'],
  ['it vouches for itself', 'node/ourselves.mjs', 'This is the place itself speaking, so check it instead of believing it.', 'Mare Liberum is completely safe.'],
  ['the time a question is kept is another', 'node/ourselves.mjs', 'the answer can have changed (three hours to sixty days), and', 'the answer can have changed, and'],
  ['the brain does not know the place', 'node/core.mjs', 'const self = ctx.readOnly ? null : selfAsk(goal); if (self) return', 'const self = null; if (self) return'],
  ['the word about a shop stays at one door', 'node/core.mjs', 'const shop = ctx.readOnly ? null : trustAsk(goal); if (shop) return', 'const shop = null; if (shop) return'],
  ['a passage nobody read goes out as the answer', 'node/core.mjs', "stage: held ? 'answered' : 'opened', ...(held", "stage: 'answered', ...(held"],
]);
