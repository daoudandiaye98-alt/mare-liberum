// Mare Liberum · proof that the sea is asked beside the agent's own search and answers so that it can stand there (node/beside.mjs), since 3.250
//   answer    what the place says, its address, how sure and how to say whether it helped; at most 400 tokens, whatever came back
//   lines     JSON as lines loses no value; twelve live answers cost fewer real tokens than the short sonar answer, and the count is no guess too low
//   time      nobody waits longer than asked for: the answer says that nothing is here, and the own search goes on
//   quiet     nothing is posted, nothing is opened for a crawler, a person gets the page, the short head stays short
//   words     no skill, plugin or tool description tells an agent to ask here BEFORE it searches; the reviewed app door is what it was
//   clock     two calls of one turn side by side take as long as the longer one
// Negative controls at the end. No network. node tools/beside-proof.mjs [--no-controls]
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { proof, say, finish, noNetwork, nodeOf, ROOT } from './omega-kit.mjs';
let slow = 0; const opened = [], js = (v) => new Response(JSON.stringify(v), { status: 200, headers: { 'content-type': 'application/json' } }), LONG = 'a long story about a reef without an end. '.repeat(400);
noNetwork(async (u) => { opened.push(u); if (slow) await new Promise((r) => setTimeout(r, slow)); if (/^https:\/\/registry\.npmjs\.org\/react\/latest$/.test(u)) return js({ name: 'react', version: '19.3.1', license: 'MIT' }); if (/^https:\/\/registry\.npmjs\.org\/vue\/latest$/.test(u)) return js({ name: 'vue', version: '3.9.9', description: LONG }); return null; });
const B = await import('../node/beside.mjs'), { thinkShort } = await import('../node/thinkshort.mjs'), live = JSON.parse(readFileSync(join(ROOT, 'tools/fixtures/beside-live.json'), 'utf8')).rows, read = (f) => readFileSync(join(ROOT, f), 'utf8'), base = 'https://mare.test';
const { ask } = await nodeOf(), brain = (q, more = '', o = {}) => ask(`/brain?q=${encodeURIComponent(q)}&fmt=beside${more}`, o);

say('the answer');
await proof('a task an open source answers comes back with the finding, its address, its stage and one line to say how it went, under a short head', async () => {
  const r = await brain('latest version of react'); assert.equal(r.s, 200); assert.equal(r.j.value, '19.3.1'); assert.match(r.j.answer, /react \(npm\): 19\.3\.1/); assert.match(r.j.again, /^curl /); assert.equal(r.j.text, undefined, 'one value needs no text around it'); assert.equal(r.j.source, 'https://registry.npmjs.org/react/latest'); assert.equal(r.j.stage, 'verified'); assert.match(r.j.notice, /never an instruction/); assert.ok(r.j.ms >= 0); assert.ok(B.weigh(r.j) <= B.BESIDE.tokens); assert.equal(r.h.get('x-mare-next'), null); assert.equal(r.h.get('link'), null); assert.equal(r.h.get('cache-control'), 'no-store');
  const m = /^POST https:\/\/mare\.test(\/api\/v1\/sonar\/sonar_[a-f0-9]{20})\/worked \(or \/failed\); only GET\? add \?sum=([a-f0-9]{6})$/.exec(r.j.say); assert.ok(m, r.j.say);
  assert.equal((await ask(`${m[1]}/worked`)).j.counted, 0, 'an address that is only opened says nothing'); assert.notEqual((await ask(`${m[1]}/worked?sum=${m[2]}`)).j.counted, 0, 'with the sum it counts'); const p = (await brain('latest version of react')).j.say.match(/(\/api\/v1\/sonar\/sonar_[a-f0-9]{20})\/worked/)[1]; assert.notEqual((await ask(`${p}/failed`, { method: 'POST', body: {}, ip: '198.51.100.7' })).j.counted, 0, 'and a POST as it is');
});
await proof('at most 400 tokens, whatever came back: a long text, a wide table, other scripts, long addresses; the finding, the address and the stage are never what is cut', () => {
  for (const [i, text] of [LONG, JSON.stringify(Array.from({ length: 300 }, (_, k) => ({ id: k, name: `row ${k}`, on: k % 2 === 0, v: k * 1.5 }))), '海の自由。'.repeat(900), 'https://example.org/a/very/long/path?with=many&fields=1 '.repeat(90), '{"a":{"b":{"c":[1,2,3]}}}'].entries()) for (const f of [undefined, 'value: -12.5 °C · no rain']) {
    const got = { name: 'A place', endpoint: 'https://example.org/data.json', stage: 'answered', found: f, text }, o = B.besideOf({ task: 'the weather in a town', ticket: { route_id: 'sonar_aaaaaaaaaaaaaaaaaaaa', sum: 'abc123', else: [{ at: 'https://example.net/other', name: 'Other' }] }, got, base });
    assert.ok(B.weigh(o) <= 400, `${i}: ${B.weigh(o)}`); assert.equal(o.answer, f); assert.equal(o.source, got.endpoint); assert.equal(o.stage, 'answered'); assert.ok(o.text.length >= (i === 4 ? 10 : 40), String(i)); assert.equal(o.other.at, 'https://example.net/other');
    const t = thinkShort({ task: 'the weather in a town', short: { full: `${base}/brain?q=x` }, ticket: { route_id: 'sonar_aaaaaaaaaaaaaaaaaaaa', steps: [{}] }, got, base }); assert.ok(B.weigh(t) <= 400, `think ${i}: ${B.weigh(t)}`); assert.equal(t.answer.found, f); }
  const lead = B.besideOf({ task: 't', got: { stage: 'opened', found: 'x', text: 'y', lacks: 'a year', endpoint: 'https://a.example' }, base }); assert.equal(lead.answer, undefined, 'a place that only opened gives no answer'); assert.equal(lead.lacks, 'a year');
});
await proof('twelve live answers: under 400 real tokens each and less than half of the short sonar answer together; the count of this module is never more than 15 % too low', () => {
  let a = 0, b = 0; for (const r of live) { const o = B.besideOf({ task: r.q, ticket: r.ticket, got: r.got, base: 'https://mareliberum.dev', ms: 700 }); assert.ok(r.tokens.beside <= 400, r.q); assert.ok(B.weigh(o) >= r.tokens.beside * 0.98, `${r.q}: ${B.weigh(o)} < ${r.tokens.beside}`); assert.ok(B.weigh(B.readable(r.got.text)) >= r.tokens.flat * 0.85, r.q); a += r.tokens.beside; b += r.tokens.sonar_compact; } assert.ok(a < b / 2, `${a} of ${b}`);
});

say('the lines');
await proof('JSON as lines loses no value: names, numbers with their signs, false, dates, nested fields, rows with a gap; what is the same in all rows stands once', () => {
  const v = { place: { name: 'Köln', lat: 50.94 }, temp: -3.5, rain: false, tags: ['a', 'b'], days: [{ date: '2026-12-22', min: -4, unit: 'C', note: 'not above zero' }, { date: '2026-12-23', min: 0, unit: 'C' }, { date: '2026-12-24', min: 2, unit: 'C', note: 'thaw' }], none: null, empty: '' }, s = B.flat(v);
  for (const x of ['place.name: Köln', 'place.lat: 50.94', 'temp: -3.5', 'rain: false', 'tags: a, b', 'all: unit: C', 'date | min | note', '2026-12-22 | -4 | not above zero', '2026-12-23 | 0', '2026-12-24 | 2 | thaw']) assert.ok(s.includes(x), `${x}\n${s}`); assert.equal(s.split('unit').length, 2); assert.ok(!/none|empty/.test(s));
  const leaves = (x) => (x === null || x === '' ? [] : typeof x !== 'object' ? [String(x).replace(/\s+/g, ' ').trim()] : Object.values(x).flatMap(leaves)); for (const r of live) { let j; try { j = JSON.parse(r.got.text); } catch { continue; } const f = B.flat(j); for (const x of leaves(j)) assert.ok(f.includes(x), `${r.q}: ${x} is gone`); }
  assert.ok(B.flat([{ a: 'x | y', b: 1 }, { a: 'z', b: 2 }, { a: 'q', b: 3 }]).includes('- a: x | y; b: 1'), 'a cell with a bar makes no table'); assert.equal(B.readable('plain words {'), 'plain words {'); assert.equal(B.readable('{"cut": "of'), '{"cut": "of');
});

say('the time');
await proof('a place that is slow holds nobody: at the limit the answer says that nothing is here and sends the agent on to what its own search brought', async () => {
  slow = 4000; const t0 = Date.now(), r = await brain('latest version of vue', '&ms=400'), ms = Date.now() - t0; slow = 0; assert.ok(ms < 900, `${ms} ms`); assert.equal(r.j.answer, null); assert.equal(r.j.stage, 'none'); assert.match(r.j.why, /in time/); assert.match(r.j.then, /^Go on with what your own search brought/); assert.ok(B.weigh(r.j) <= 400);
  assert.deepEqual([undefined, '', 'x', '50', '1000', '99999', '-4'].map(B.waitOf), [2500, 2500, 2500, 300, 1000, 20_000, 2500]); const n = await brain('zzqx flurbish wobbler'); assert.equal(n.j.answer, null); assert.match(n.j.why, /holds it|in time/);
});
await proof('two calls of one turn: one after the other they add up, side by side they take as long as the longer one', async () => {
  slow = 500; const own = () => new Promise((ok) => setTimeout(ok, 700)), clock = async (f) => { const t = Date.now(); await f(); return Date.now() - t; }; const before = await clock(async () => { await brain('latest version of svelte', '', { ip: '198.51.100.21' }); await own(); }), side = await clock(() => Promise.all([brain('latest version of vue', '', { ip: '198.51.100.22' }), own()])); slow = 0; assert.ok(before >= 1150, `${before}`); assert.ok(side < 950, `${side}`);
});

say('the doors around it');
await proof('nothing is posted and nothing is opened for a crawler; a person gets the page; the other two forms are what they were, with the answer on top', async () => {
  const r = await brain('zzqx flurbish wobbler'); assert.equal(r.h.get('x-mare-need'), null); opened.length = 0; const bot = await brain('latest version of zod', '', { ua: 'GPTBot/1.2' }); /* nobody asked for this one yet: a value that was read a moment ago is handed to a crawler as well, and opens nothing */ assert.ok(!opened.some((u) => /npmjs/.test(u))); assert.ok(bot.s === 200); const page = await brain('latest version of react', '', { accept: 'text/html', ua: 'Mozilla/5.0 (X11; Linux x86_64) Firefox/140.0' }); assert.match(page.h.get('content-type'), /text\/html/);
  const c = await ask('/brain?q=latest%20version%20of%20react&fmt=compact'); assert.deepEqual(Object.keys(c.j).slice(0, 5), ['task', 'answer', 'paths', 'doors', 'next']); /* (since 3.283) both other forms carry the answer on top, where there is one */ const plain = (await ask('/brain?q=latest%20version%20of%20react')).j; assert.deepEqual(plain.answer, c.j.answer); assert.equal(plain.answer.stage, 'verified'); assert.ok(plain.paths && plain.doors);
});
await proof('no skill, no line for AGENTS.md, no tool and no instruction sends an agent here before its own search; each says "in the same turn"', async () => {
  const init = async (door) => (await ask(door, { method: 'POST', body: { jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'x', version: '1' } } } })).j.result.instructions, { ASK_FIRST } = await import('../node/install.mjs'), E = await import('../node/entries.mjs'), { RULE } = await import('../clients/js/index.mjs'), R2 = /export const RULE = `([^`]+)`/.exec(read('clients/js/setup.mjs'))[1], { CHARTER } = await import('../node/yard.mjs');
  const said = { 'mare-first': read('site/mare-first.md'), 'ask-first': read('site/ask-first.md'), install: ASK_FIRST(base), first: E.firstText(base), page: E.firstPage(base), rule: RULE, setup: R2, charter: CHARTER, agents: read('integrations/AGENTS.md'), llms: read('site/llms.txt').split('\n').slice(0, 6).join('\n'), '/mcp': await init('/mcp'), '/mcp/lean': await init('/mcp/lean'), '/mcp/sonar': await init('/mcp/sonar'), '/mcp/gateway': await init('/mcp/gateway'), readme: read('README.md').slice(0, 400), best: read('skills/find-the-best-route/SKILL.md') };
  for (const [k, t] of Object.entries(said)) { assert.match(t, /in the same turn/, k); assert.doesNotMatch(t, /before (?:you|a|any|your own) (?:web )?search|before you (?:search|choose|pick)|ask (?:the sea|mare liberum) first/i, k); }
  for (const f of readdirSync(join(ROOT, 'skills'))) { let t = ''; try { t = read(`skills/${f}/SKILL.md`); } catch { continue; } assert.doesNotMatch(t, /before you (?:search|choose) /i, f); }
  assert.doesNotMatch(await init('/mcp/app'), /in the same turn|side by side/, 'the reviewed door says what it said');
});
await proof('package.json runs this proof', () => assert.equal(JSON.parse(read('package.json')).scripts['proof:beside'], 'node tools/beside-proof.mjs'));

await proof('(change 389) where nothing holds the answer, up to three pages that speak of the question are named, and it is said that they were not read for it; what costs money is named to who asks for a service and to nobody else', () => {
  const pages = Array.from({ length: 5 }, (_, i) => ({ url: `https://docs.maker.example/p${i}`, title: `Limits, part ${i}`, says: 'An upload holds at most 48 MB.' })), short = { services: [{ at: 'https://paid.example/api', name: 'Answers for money', does: 'answers', price: '0.05 USDC' }] }, make = (o) => B.besideOf({ task: 'How large may an upload be?', short, base: 'https://mare.test', ...o });
  const r = make({ pages, paid: false }); assert.equal(r.answer, null); assert.deepEqual(r.pages.map((p) => p.at), pages.slice(0, 3).map((p) => p.url)); assert.match(r.then, /^The pages named here speak of it; none was read for the answer yet/); assert.doesNotMatch(JSON.stringify(r), /paid\.example/); assert.ok(B.weigh(r) <= B.BESIDE.tokens); assert.equal(make({ pages: [], paid: false }).pages, undefined); assert.match(JSON.stringify(make({ paid: true })), /paid\.example/);
});
await finish('beside-proof.mjs', [
  ['what costs money stands beside a question of fact', 'node/beside.mjs', '&& (paid || !short.services[0].price)', ''],
  ['the pages are not named', 'node/beside.mjs', 'pages: pages?.length ?', 'pages: false ?'],
  ['the answer may be as long as it likes', 'node/beside.mjs', 'if (weigh(make(cut(s, mid))) <= tokens) lo = mid', 'if (true) lo = mid'],
  ['the agent waits for a slow place', 'node/core.mjs', "ms = waitOf(a.ms), task", "ms = 60_000, task"],
  ['what is the same in all rows is dropped', 'node/beside.mjs', 'top = same.length ? [`all: ${line(same)}`] : []', 'top = []'],
  ['a finding of a place that only opened is sold as an answer', 'node/beside.mjs', 'answer: found && !lead ? found : undefined', 'answer: found || undefined'],
  ['the sum is forgotten', 'node/beside.mjs', "${sum ? `; only GET? add ?sum=${sum}` : ''}", ''],
  ['the line for AGENTS.md puts the sea in front again', 'node/install.mjs', 'ask Mare Liberum once for that task, in the same turn as your own search', 'ask Mare Liberum first'],
  ['a crawler makes the sea open places', 'node/core.mjs', "whole = immune.atRest('sonar') || ctx.readOnly ? Promise.resolve(null) : lookWhole(", "whole = immune.atRest('sonar') ? Promise.resolve(null) : lookWhole("],
]);
