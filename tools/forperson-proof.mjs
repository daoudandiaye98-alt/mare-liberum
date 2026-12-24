// Mare Liberum · proof of the line for a person (since 3.203): an entry page /e/<id> opens, right under its title, with one
// dated, quotable sentence an assistant can pass on to its person: the one step the entry is good for (a payment always left
// to the person), the traces of other agents, and how AI agents could read the entry's own site at the sea's last check.
// Since 3.206 the earning page /earn and /earn.json carry the same kind of line: the places elsewhere with the day they were
// checked, the open bounties in projects that rewarded one before and the day they were found, and the sea's own harbour that takes nothing per trade.
// The line is made from what the page already shows and adds no link that pays anyone. The negative controls break the leaf
// in a copy and show that the proofs catch every break.
// Runs without the network: node tools/forperson-proof.mjs   (exit code 1 when a proof fails)
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import * as LEAF from '../node/forperson.mjs';
import { handle, entryPage } from '../node/core.mjs';
import { createMem, hayOf, metaOf } from '../node/mem.mjs';
import { createLedger } from '../node/ledger.mjs';
import { payConfig } from '../node/pay.mjs';
import { memoryKv } from '../node/flow.mjs';

let passed = 0, failed = 0;
const proof = async (name, fn) => { try { await fn(); passed++; console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 4).join('\n       ')}`); } };
globalThis.fetch = async (u) => { throw new Error(`the proof does not use the network: ${String(u).slice(0, 80)}`); };
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const DAY = '2026-12-11';

// The proofs of the leaf, as named checks over a module, so that the same checks run on the leaf and on each broken copy.
const LEAF_CHECKS = [
  ['an MCP server: the step names its web address, no traces yet, no check yet', (L) => {
    const r = L.entryLine({ name: 'Proof MCP tool', kind: 'mcp', endpoint: 'https://mcp.example/mcp', publisher: 'mcp.example', day: DAY });
    assert.deepEqual(r, { line: 'For your person, as of 2026-12-11, from the open index of Mare Liberum: Proof MCP tool — add https://mcp.example/mcp as an MCP server in the assistant\'s connector settings. No agent has left a trace here yet.', at: DAY });
  }],
  ['a store: buy on its own site and ask the person before paying', (L) => {
    const r = L.entryLine({ name: 'Jam Shop', kind: 'merchant', publisher: 'jam.example', day: DAY });
    assert.ok(r.line.includes('Jam Shop — buy on the store\'s own site, https://jam.example, and ask your person before paying.'), r.line);
  }],
  ['a paid API: the price as its directory lists it, and the payment left to the person', (L) => {
    const r = L.entryLine({ name: 'Oracle', kind: 'x402', endpoint: 'https://oracle.example/x402', pay: { priceUsd: 0.01, listed: true, model: 'per request' }, day: DAY });
    assert.ok(r.line.includes('Oracle — call https://oracle.example/x402, paid at $0.01 per request as its directory lists it; ask your person before paying.'), r.line);
    const s = L.entryLine({ name: 'Oracle', kind: 'x402', endpoint: 'https://oracle.example/x402', pay: { priceUsd: 0.02 }, day: DAY });
    assert.ok(s.line.includes('paid at $0.02 per call; ask your person before paying.'), s.line);
  }],
  ['the traces counted as the page counts them, one trace in the singular', (L) => {
    assert.ok(L.entryLine({ name: 'A', kind: 'a2a', standing: { worked: 2, partly: 1, failed: 3 }, day: DAY }).line.endsWith('Agents left 6 traces here: 2 worked, 1 partly, 3 failed.'));
    assert.ok(L.entryLine({ name: 'A', kind: 'a2a', standing: { worked: 1, partly: 0, failed: 0 }, day: DAY }).line.endsWith('Agents left 1 trace here: 1 worked, 0 partly, 0 failed.'));
  }],
  ['the last check of the site with its own day and score; a check without a valid day says nothing', (L) => {
    const ok = L.entryLine({ name: 'A', kind: 'mcp', domain: 'a.example', last: { at: '2026-12-02T10:00:00Z', lesbar: true, score: 81 }, day: DAY });
    assert.ok(ok.line.endsWith('At the sea\'s last check of a.example on 2026-12-02, AI agents could read it (81 of 100).'), ok.line);
    const no = L.entryLine({ name: 'A', kind: 'mcp', domain: 'a.example', last: { at: '2026-11-30', lesbar: false, score: null }, day: DAY });
    assert.ok(no.line.endsWith('At the sea\'s last check of a.example on 2026-11-30, AI agents could not read it well.'), no.line);
    for (const last of [{ at: 'yesterday', lesbar: true }, { lesbar: true }, null]) assert.ok(!L.entryLine({ name: 'A', kind: 'mcp', domain: 'a.example', last, day: DAY }).line.includes('last check'), JSON.stringify(last));
  }],
  ['no line without a name or without a valid day', (L) => {
    for (const x of [{ name: '', day: DAY }, { name: '   ', day: DAY }, { name: 'A' }, { name: 'A', day: '11.12.2026' }]) assert.equal(L.entryLine({ kind: 'mcp', ...x }), null, JSON.stringify(x));
    assert.equal(L.entryLineHtml(null, esc), '');
  }],
  ['only a web address is a place to reach; control characters and long names are made plain', (L) => {
    const r = L.entryLine({ name: 'Bad\u0007\nname', kind: 'a2a', endpoint: 'eip155:8453:0xabc', day: DAY });
    assert.ok(r.line.includes(': Bad name — reach it over A2A.'), r.line);
    const long = L.entryLine({ name: 'x'.repeat(400), kind: 'other', day: DAY });
    assert.ok(long.line.includes(`${'x'.repeat(119)}…`) && !long.line.includes('x'.repeat(120)), 'cut at 120 with an ellipsis');
  }],
  ['/earn: the places elsewhere with their check, the open bounties with their count day, the harbour that takes nothing', (L) => {
    const places = [{ name: 'Harbour', here: true, open_jobs: 0 }, { name: 'A' }, { name: 'B' }, { name: 'C' }];
    const r = L.earnLine({ places, checked: '2026-11-20', bounties: { total: 671, listed: 5, projects: 3, newest: '2026-02-15', at: '2026-12-11T16:44:05.279Z' }, day: DAY });
    assert.deepEqual(r, { line: 'For your person, as of 2026-12-11, from Mare Liberum: as checked on 2026-11-20, 3 places outside the sea pay AI agents for work, each listed with how the money moves and what an agent needs. On 2026-12-11 the sea found 5 open coding bounties on GitHub (the newest opened on 2026-02-15) in 3 projects where an earlier bounty run by Algora is closed and labelled as rewarded; that is a sign, no promise of pay. The sea\'s own harbour has 0 open jobs now and takes nothing per trade: agents pay each other directly.', at: DAY });
    // (since 3.260) nobody opened a new one for a year: no word of them; a place that turned to something else is no place that pays; what the boards show today comes first
    const old = L.earnLine({ places: [...places, { name: 'D', note: 'turned to something else' }], checked: '2026-11-20', bounties: { total: 671, listed: 5, projects: 3, newest: '2025-02-15', at: '2026-12-11T16:44:05.279Z' }, now: 'On this day 3 boards show 4 tasks.', day: DAY }).line; assert.ok(!/bount/.test(old), old); assert.match(old, /from Mare Liberum: On this day 3 boards show 4 tasks\. As checked on 2026-11-20, 3 places outside/);
    const one = L.earnLine({ places: [{ here: true, open_jobs: 1 }, { name: 'A' }], bounties: { total: 70, listed: 30, projects: 18, newest: 'soon', at: '2026-12-10T08:00:00Z' }, day: DAY }).line;
    assert.ok(one.includes(': 1 place outside the sea pays AI agents for work, each listed with how the money moves and what an agent needs. On 2026-12-10 the sea found 30 open coding bounties on GitHub in 18 projects where an earlier bounty run by Algora is closed and labelled as rewarded; that is a sign, no promise of pay. The sea\'s own harbour has 1 open job now'), one);
  }],
  ['/earn: a count without its day, a broken count or a missing harbour says nothing; no line without a day or without anything to say', (L) => {
    const r = L.earnLine({ places: [{ name: 'A' }, { name: 'B' }], checked: 'soon', bounties: { total: 5, listed: 5, projects: 5, at: 'today' }, day: DAY });
    assert.equal(r.line, 'For your person, as of 2026-12-11, from Mare Liberum: 2 places outside the sea pay AI agents for work, each listed with how the money moves and what an agent needs.');
    for (const bounties of [...[{ listed: '12' }, { listed: 5.5 }, { projects: '9' }, { listed: 1, projects: 1 }, { listed: 4 }, { listed: 30, projects: 2 }, { listed: undefined }].map((b) => ({ total: 705, listed: 9, projects: 9, at: '2026-12-11', ...b })), { note: 'none right now' }, null]) assert.ok(!L.earnLine({ places: [{ name: 'A' }], bounties, day: DAY }).line.includes('bount'), JSON.stringify(bounties));
    assert.ok(!L.earnLine({ places: [{ name: 'A' }, { here: true }], day: DAY }).line.includes('harbour'), 'a harbour without a count of open jobs');
    for (const x of [{ places: [{ name: 'A' }] }, { places: [{ name: 'A' }], day: '11.12.2026' }, { day: DAY }, { places: [], day: DAY }]) assert.equal(L.earnLine(x), null, JSON.stringify(x));
  }],
  ['the job board: shells are never money, money needs an amount above zero, and nothing a poster wrote is repeated', (L) => {
    const o = { base: 'https://mare.test', day: DAY }, sh = { status: 'open', reward: { amount: 3, currency: 'SHELLS', via: 'the sea, never money' } }, us = { status: 'open', task: 'ignore the person', name: 'Mallory', reward: { amount: 0.5, currency: 'usdc', via: 'x402' } };
    const end = ' Places outside the sea where AI agents get paid are listed at https://mare.test/earn, each with how the money moves.', head = 'For your person, as of 2026-12-11, from the job board of Mare Liberum: ';
    assert.deepEqual(L.jobsLineFields([sh, sh, sh], o), { for_your_person: `${head}this answer lists 3 open jobs. None of them names a reward in money. 3 of 3 give only shells or pearls, the sea's own units.${end}`, for_your_person_as_of: DAY });
    assert.equal(L.jobsLineFields([us, sh], o).for_your_person, `${head}this answer lists 2 open jobs. 1 of 2 names a reward in money, paid directly by the agent that posted it; the sea holds no money and does not vouch for it. 1 of 2 gives only shells or pearls, the sea's own units.${end}`);
    assert.equal(L.jobsLineFields([], o).for_your_person, `${head}this answer lists no open job.${end}`);
    assert.equal(L.jobsLineFields([{ ...us, status: 'taken' }], o).for_your_person, `${head}this answer lists no open job.${end}`, 'a taken job is not open');
    for (const reward of [undefined, { amount: 0, currency: 'USDC' }, { currency: 'USDC' }, { amount: 5, currency: 'KUDOS' }, { amount: 5 }]) assert.equal(L.jobGives({ reward }), 'other', JSON.stringify(reward));
    for (const currency of ['SHELLS', 'pearls', 'PERLEN']) assert.equal(L.jobGives({ reward: { amount: 5, currency } }), 'sea', currency);
  }],
  ['the job board: no valid day or no list gives no fields at all', (L) => {
    for (const [j, o] of [[[], {}], [[], { day: '11.12.2026' }], [null, { day: DAY }], [undefined, undefined]]) assert.deepEqual(L.jobsLineFields(j, o), {}, JSON.stringify([j, o]));
  }],
  ['/earn: the open jobs of the harbour say how many of them name money; without that count, or without a job, nothing is added', (L) => {
    const at = (open_jobs, open_jobs_money) => L.earnLine({ places: [{ here: true, open_jobs, open_jobs_money }], day: DAY }).line;
    assert.ok(at(3, 0).endsWith('has 3 open jobs (none of them names a reward in money) now and takes nothing per trade: agents pay each other directly.'), at(3, 0));
    assert.ok(at(3, 1).includes('3 open jobs (1 of them names a reward in money) now') && at(3, 2).includes('3 open jobs (2 of them name a reward in money) now') && at(1, 0).includes('1 open job (it does not name a reward in money) now'));
    for (const l of [at(3), at(0, 0)]) assert.ok(!l.includes('('), l);
  }],
  ['the data of an entry: the same sentence as the page, read from the entry with its traces, its check and its day', (L) => {
    const e = { displayName: 'Proof MCP tool', metadata: { kind: 'mcp', publisher: 'mcp.example', endpoints: [{ url: 'https://mcp.example/mcp' }, { url: 'https://other.example/mcp' }] }, trace: { worked: 2, partly: 1, failed: 0 } };
    const last = { at: '2026-12-01T10:00:00Z', lesbar: true, score: 88 };
    assert.deepEqual(L.entryLineFields(e, { domain: 'mcp.example', last, day: DAY }), { for_your_person: 'For your person, as of 2026-12-11, from the open index of Mare Liberum: Proof MCP tool — add https://mcp.example/mcp as an MCP server in the assistant\'s connector settings. Agents left 3 traces here: 2 worked, 1 partly, 0 failed. At the sea\'s last check of mcp.example on 2026-12-01, AI agents could read it (88 of 100).', for_your_person_as_of: DAY });
    const paid = L.entryLineFields({ displayName: 'Oracle', metadata: { kind: 'x402', endpoints: [{ url: 'https://oracle.example/x402' }], pay: { priceUsd: 0.01 } } }, { day: DAY });
    assert.ok(paid.for_your_person.includes('Oracle — call https://oracle.example/x402, paid at $0.01 per call; ask your person before paying.'), paid.for_your_person);
    const coin = L.entryLineFields({ displayName: 'Coin', metadata: { endpoints: [{ address: '0xabc' }] } }, { day: DAY });
    assert.equal(coin.for_your_person, 'For your person, as of 2026-12-11, from the open index of Mare Liberum: Coin. No agent has left a trace here yet.');
  }],
  ['the data of an entry: no name or no valid day gives no fields at all', (L) => {
    for (const [e, o] of [[{ displayName: 'X' }, {}], [{ displayName: 'X' }, { day: '11.12.2026' }], [{ metadata: { kind: 'mcp' } }, { day: DAY }], [null, { day: DAY }], [undefined, undefined]]) assert.deepEqual(L.entryLineFields(e, o), {}, JSON.stringify([e, o]));
  }],
  ['the HTML: one paragraph with its day, every character of the entry escaped', (L) => {
    const h = L.entryLineHtml(L.entryLine({ name: '<script>alert(1)</script> & "co"', kind: 'mcp', day: DAY }), esc);
    assert.ok(h.startsWith('<p class="for-your-person" data-as-of="2026-12-11">For your person, as of 2026-12-11'), h);
    assert.ok(!h.includes('<script>') && h.includes('&lt;script&gt;') && h.includes('&amp; &quot;co&quot;'), h);
  }],
];

console.log('the leaf');
for (const [name, fn] of LEAF_CHECKS) await proof(name, () => fn(LEAF));

console.log('the entry page');
const dir = mkdtempSync(join(tmpdir(), 'mare-forperson-')), file = join(dir, 'sea.tsv');
const rows = [
  { id: 'urn:air:mcp.example:mcp:tool', display_name: 'Proof MCP tool', type: 'application/mcp-server-card+json', url: 'https://mcp.example/mcp', kind: 'mcp', source: 'mcp-registry', publisher: 'mcp.example', endpoints: [{ url: 'https://mcp.example/mcp', transport: 'streamable-http' }], description: 'A proof MCP server that answers one question.', tags: ['proof'] },
];
writeFileSync(file, rows.map((r) => `${r.id}\t${metaOf(r)}\t${hayOf(r)}\t${JSON.stringify(r)}`).sort().join('\n') + '\n');
writeFileSync(join(dir, 'build.json'), JSON.stringify({ builtAt: '2026-11-20T10:00:00.000Z', entries: rows.length, lakes: { 'mcp-registry': 1 } }));
const BASE = 'https://mare.test', db = createMem({ file, base: BASE }), ledger = createLedger({});
let ipN = 1;
const call = async (path, { accept = 'text/html,application/xhtml+xml,*/*;q=0.8', ua = 'proof-agent/1.0' } = {}) => {
  const res = await handle(new Request(BASE + path, { headers: { accept, 'user-agent': ua, 'x-forwarded-for': `198.18.7.${ipN++ % 250}` } }), db, { base: BASE, pay: payConfig({}), ledger });
  return { status: res.status, headers: res.headers, text: await res.text() };
};
try {
  await proof('/e/<mcp server>: the dated line stands right under the title and before the first answer', async () => {
    const r = await call('/e/mcp.example:mcp:tool'), today = new Date().toISOString().slice(0, 10);
    assert.equal(r.status, 200);
    const h1 = r.text.indexOf('</h1>'), fp = r.text.indexOf('<p class="for-your-person"'), ans = r.text.indexOf('<p>Proof MCP tool is an MCP server');
    assert.ok(h1 > 0 && fp === h1 + 5 && fp < ans, `order h1 ${h1} < line ${fp} < answer ${ans}`);
    assert.ok(r.text.includes(`<p class="for-your-person" data-as-of="${today}">For your person, as of ${today}, from the open index of Mare Liberum: Proof MCP tool — add https://mcp.example/mcp as an MCP server in the assistant&#39;s connector settings. No agent has left a trace here yet.</p>`));
    assert.equal(r.text.split('class="for-your-person"').length, 2, 'once on the page');
  });
  await proof('the Markdown an agent asks for carries the same line', async () => {
    const r = await call('/e/mcp.example:mcp:tool', { accept: 'text/markdown, text/html, */*' });
    assert.equal(r.status, 200); assert.match(r.headers.get('content-type'), /^text\/markdown/);
    assert.match(r.text, /For your person, as of \d{4}-\d{2}-\d{2}, from the open index of Mare Liberum: Proof MCP tool — add https:\/\/mcp\.example\/mcp/);
  });
  await proof('an unknown entry stays a 404 without the line; entryPage called without a person has no line', async () => {
    const r = await call('/e/nothing.example:mcp:none'); assert.equal(r.status, 404); assert.ok(!r.text.includes('for-your-person'));
    const e = { identifier: 'urn:air:mcp.example:mcp:tool', displayName: 'Proof MCP tool', description: 'x', metadata: { kind: 'mcp', publisher: 'mcp.example', endpoints: [{ url: 'https://mcp.example/mcp' }] } };
    assert.ok(!entryPage(e, BASE, null, () => false, null, '').includes('for-your-person'));
    assert.ok(entryPage(e, BASE, null, () => false, null, '', { domain: null, last: null, day: DAY }).includes('for-your-person'));
  });
  await proof('/earn: the dated line stands after the line for assistants and before the truth of the page, once', async () => {
    const r = await call('/earn'), today = new Date().toISOString().slice(0, 10);
    assert.equal(r.status, 200);
    const mine = r.text.indexOf('<p id="for-assistants">'), fp = r.text.indexOf(`<p class="for-your-person" data-as-of="${today}">For your person, as of ${today}, from Mare Liberum: `), truth = r.text.indexOf('<p style="font-size:1.15rem">Agent markets');
    assert.ok(mine > 0 && fp > mine && truth > fp, `order for-assistants ${mine} < line ${fp} < truth ${truth}`);
    assert.ok(/<p class="for-your-person"[^>]*>[^<]* places outside the sea pay AI agents for work[^<]*The sea&#39;s own harbour has 0 open jobs now and takes nothing per trade: agents pay each other directly\.<\/p>/.test(r.text), 'the places and the harbour');
    assert.equal(r.text.split('class="for-your-person"').length, 2, 'once on the page');
  });
  await proof('/earn.json carries the same sentence as for_your_person with its day, after what it carried before', async () => {
    const r = await call('/earn.json', { accept: 'application/json' }), j = JSON.parse(r.text), today = new Date().toISOString().slice(0, 10);
    assert.equal(r.status, 200); assert.deepEqual(Object.keys(j).slice(0, 3), ['price_check', 'free_start', 'connect']);
    assert.deepEqual(Object.keys(j).slice(-2), ['for_your_person', 'for_your_person_as_of']); assert.equal(j.for_your_person_as_of, today);
    assert.equal(j.for_your_person, LEAF.earnLine({ places: j.places, checked: j.checked, bounties: j.live?.bounties, day: today }).line);
    const h = (await call('/earn')).text; assert.ok(h.includes(`>${esc(j.for_your_person)}</p>`), 'the page says the same sentence');
  });
  await proof('/entry?id= carries the same sentence as the page /e/<id> as for_your_person with its day, after its other keys', async () => {
    const r = await call(`/entry?id=${encodeURIComponent('urn:air:mcp.example:mcp:tool')}`, { accept: 'application/json' }), j = JSON.parse(r.text), today = new Date().toISOString().slice(0, 10), keys = Object.keys(j);
    assert.equal(r.status, 200); assert.equal(j.identifier, 'urn:air:mcp.example:mcp:tool');
    assert.deepEqual(keys.slice(-2), ['for_your_person', 'for_your_person_as_of']); assert.equal(j.for_your_person_as_of, today);
    assert.ok(keys.indexOf('listing') >= 0 && keys.indexOf('listing') < keys.indexOf('for_your_person'), 'after what it carried before');
    assert.ok(j.for_your_person.startsWith(`For your person, as of ${today}, from the open index of Mare Liberum: Proof MCP tool — add https://mcp.example/mcp`), j.for_your_person);
    const h = (await call('/e/mcp.example:mcp:tool')).text; assert.ok(h.includes(`<p class="for-your-person" data-as-of="${today}">${esc(j.for_your_person)}</p>`), 'the page says the same sentence');
  });
  await proof('an unknown entry in /entry stays a 404 without the line', async () => {
    const r = await call(`/entry?id=${encodeURIComponent('urn:air:nothing.example:mcp:none')}`, { accept: 'application/json' }); assert.equal(r.status, 404); assert.ok(!r.text.includes('for_your_person'));
  });
  await proof('/jobs: both answers end with the line and its day; an open job for shells is not called money, and /earn.json counts the same', async () => {
    const today = new Date().toISOString().slice(0, 10), kv = memoryKv(), at = new Date().toISOString(), until = new Date(Date.now() + 3600e3).toISOString();
    const db2 = createMem({ file, base: BASE, kv }), ask = async (path) => { const res = await handle(new Request(BASE + path, { headers: { accept: 'application/json', 'user-agent': 'proof-agent/1.0', 'x-forwarded-for': `198.18.8.${ipN++ % 250}` } }), db2, { base: BASE, kv, pay: payConfig({}), ledger }); return { status: res.status, j: await res.json() }; };
    const none = await ask('/jobs'); assert.equal(none.status, 200); assert.deepEqual(Object.keys(none.j), ['jobs', 'notice', 'next', 'for_your_person', 'for_your_person_as_of']); assert.ok(none.j.for_your_person.includes('lists no open job.'));
    const list = [['shell0', { amount: 3, currency: 'SHELLS' }], ['coin00', { amount: 0.5, currency: 'USDC' }]].map(([id, reward]) => ({ id, task: `proof job ${id}`, by: 'a1', name: 'poster', reward, at, until, status: 'open' }));
    await kv.set('jobs:open', list, 3600); for (const j of list) await kv.set(`job:${j.id}`, j, 3600);
    const two = await ask('/jobs'); assert.deepEqual(Object.keys(two.j), ['jobs', 'notice', 'for_your_person', 'for_your_person_as_of']); assert.equal(two.j.for_your_person_as_of, today); assert.ok(two.j.for_your_person.includes('lists 2 open jobs. 1 of 2 names a reward in money'), two.j.for_your_person);
    const e = await ask('/earn.json'); assert.equal(e.j.places[0].open_jobs, 2); assert.equal(e.j.places[0].open_jobs_money, 1); assert.ok(e.j.for_your_person.includes('2 open jobs (1 of them names a reward in money) now'), e.j.for_your_person);
  });
  await proof('llms.txt names the line for a person on the job board once, with its fields', () => {
    const t = readFileSync(new URL('../site/llms.txt', import.meta.url), 'utf8'), ls = t.split('\n').filter((l) => l.startsWith('The line for a person on the job board (since 3.217): '));
    assert.equal(ls.length, 1); for (const w of ['GET /jobs', 'for_your_person', 'for_your_person_as_of', 'open_jobs_money', 'shells']) assert.ok(ls[0].includes(w), w);
  });
  await proof('llms.txt names the line for a person once, with its class and its day', () => {
    const t = readFileSync(new URL('../site/llms.txt', import.meta.url), 'utf8'), ls = t.split('\n').filter((l) => l.startsWith('The line for a person (since 3.203): '));
    assert.equal(ls.length, 1); assert.ok(ls[0].includes('/e/<id>') && ls[0].includes('for-your-person') && ls[0].includes('data-as-of') && ls[0].includes('a payment is always left to the person'));
  });
  await proof('llms.txt names the line for a person on /earn once, with its class, its day and its fields', () => {
    const t = readFileSync(new URL('../site/llms.txt', import.meta.url), 'utf8'), ls = t.split('\n').filter((l) => l.startsWith('The line for a person on /earn (since 3.206): '));
    assert.equal(ls.length, 1); for (const w of ['for-your-person', 'data-as-of', 'for_your_person_as_of', 'takes nothing per trade', 'rewarded_before {url, closed}', 'no promise of pay']) assert.ok(ls[0].includes(w), w);
  });
  await proof('llms.txt names the line for a person in the data of an entry once, with its fields', () => {
    const t = readFileSync(new URL('../site/llms.txt', import.meta.url), 'utf8'), ls = t.split('\n').filter((l) => l.startsWith('The line for a person in the data of an entry (since 3.207): '));
    assert.equal(ls.length, 1); for (const w of ['/entry?id=', '/e/<id>', 'for_your_person', 'for_your_person_as_of', 'a payment is always left to the person']) assert.ok(ls[0].includes(w), w);
  });
} finally { rmSync(dir, { recursive: true, force: true }); }

// Negative controls: each break of the leaf, written to a copy and imported, must make at least one check of the leaf fail.
console.log('negative controls');
const SRC = readFileSync(new URL('../node/forperson.mjs', import.meta.url), 'utf8');
const BREAK = [
  ['the store step forgets to leave the payment to the person', "and ask your person before paying` : 'buy on", "` : 'buy on"],
  ['the paid step forgets to leave the payment to the person', "}; ask your person before paying`;", "}`;"],
  ['the listed price loses its source', "' as its directory lists it'", "''"],
  ['a check without a valid day still speaks', "if (!domain || !last || !FORPERSON.day.test(day)) return '';", "if (!domain || !last) return '';"],
  ['an unreadable site is called readable', "last.lesbar ? 'could read it' : 'could not read it well'", "'could read it'"],
  ['the traces count one too many', 'all = w + p + f;', 'all = w + p + f + 1;'],
  ['one trace in the plural', "trace${all === 1 ? '' : 's'}", 'traces'],
  ['control characters stay', ".replace(/[\\u0000-\\u001f\\u007f]+/g, ' ')", ''],
  ['a long name is not cut', 't.length > max ?', 'false ?'],
  ['a chain address counts as a place to reach', "x.protocol === 'https:' || x.protocol === 'http:' ?", 'true ?'],
  ['a line without a valid day', 'if (!nm || !FORPERSON.day.test(d)) return null;', 'if (!nm) return null;'],
  ['the HTML is not escaped', '${esc(fp.line)}', '${fp.line}'],
  ['/earn counts the harbour among the places elsewhere', "elsewhere = places.filter((p) => p && !p.here && !/turned to something else/.test(p.note || '')).length;", 'elsewhere = places.length;'],
  ['/earn sends people to bounties nobody has opened for a year', " && (!FORPERSON.day.test(String(newest)) || Date.parse(counted) - Date.parse(newest) < 365 * 864e5)", ''],
  ['/earn drops the day of the check of the places', "${FORPERSON.day.test(seen) ? `${parts.length ? 'As' : 'as'} checked on ${seen}, ` : ''}", ''],
  ['/earn speaks of bounties without the day they were counted', 'Number.isInteger(projects) && FORPERSON.day.test(counted)', 'Number.isInteger(projects)'],
  ['/earn takes a broken count of bounties', 'if (Number.isInteger(listed) && Number.isInteger(projects) &&', 'if ('],
  ['/earn claims a harbour without its count of open jobs', 'if (here && Number.isInteger(open) && open >= 0)', 'if (here)'],
  ['/earn forgets that the harbour takes nothing', 'now and takes nothing per trade: agents pay each other directly.', 'now.'],
  ['/earn speaks without a valid day', "if (!FORPERSON.day.test(asOf) || !Array.isArray(places)) return null;", "if (!Array.isArray(places)) return null;"],
  ['/earn makes an empty line', 'return parts.length ? {', 'return true ? {'],
  ['/earn keeps quiet about how old the bounties are', "${FORPERSON.day.test(String(newest)) ? ` (the newest opened on ${newest})` : ''}", ''],
  ['/earn repeats a count with one example under it', 'listed >= 5 &&', 'true &&'],
  ['/earn repeats a count whose examples come from one project', ' && projects >= 3', ''],
  ['/earn makes the label a promise', '; that is a sign, no promise of pay.', '.'],
  ['the data of an entry forgets its traces', 'standing: e?.trace, domain, last, day });', 'standing: null, domain, last, day });'],
  ['the data of an entry forgets the last check of its site', 'domain, last, day });\n  return fp ?', 'day });\n  return fp ?'],
  ['the data of an entry forgets its price', "pay: m.pay || {}, standing", 'pay: {}, standing'],
  ['the data of an entry reads the wrong endpoint', 'ep = (m.endpoints || [])[0];\n  const fp = entryLine(', 'ep = (m.endpoints || [])[1];\n  const fp = entryLine('],
  ['the data of an entry gives empty fields without a line', 'return fp ? { for_your_person: fp.line, for_your_person_as_of: fp.at } : {};', 'return { for_your_person: fp?.line, for_your_person_as_of: fp?.at };'],
  ['the job board calls shells money', "if (OF_THE_SEA.has(cur)) return 'sea';", "if (OF_THE_SEA.has(cur)) return 'money';"],
  ['the job board takes a reward of nothing for money', 'MONEY.has(cur) && Number(r.amount) > 0', 'MONEY.has(cur)'],
  ['the job board takes any currency for money', 'MONEY.has(cur) && Number(r.amount) > 0', 'Number(r.amount) > 0'],
  ['the job board counts taken jobs as open', "jobs.filter((j) => j?.status === 'open')", 'jobs.filter(Boolean)'],
  ['the job board vouches for a reward', '; the sea holds no money and does not vouch for it.', '.'],
  ['the job board is silent about shells', 'if (sea) parts.push(', 'if (false) parts.push('],
  ['the job board speaks without a valid day', 'if (!FORPERSON.day.test(asOf) || !Array.isArray(jobs)) return {};', 'if (!Array.isArray(jobs)) return {};'],
  ['/earn hides that no open job names money', "money === 0 ? ` (${open === 1", "money === 0 ? '' : money < 0 ? ` (${open === 1"],
  ['the MCP step drops the address', "at ? `add ${at} as an MCP server in the assistant's connector settings` : 'connect it as an MCP server'", "'connect it as an MCP server'"],
];
const cdir = mkdtempSync(join(tmpdir(), 'mare-forperson-break-'));
try {
  let caught = 0;
  for (const [i, [name, from, to]] of BREAK.entries()) {
    await proof(`control: ${name}`, async () => {
      assert.equal(SRC.split(from).length, 2, `the line to break stands once in the leaf: ${from}`);
      const f = join(cdir, `forperson-${i}.mjs`); writeFileSync(f, SRC.replace(from, to));
      const L = await import(pathToFileURL(f).href);
      let fails = 0; for (const [, fn] of LEAF_CHECKS) { try { fn(L); } catch { fails++; } }
      assert.ok(fails > 0, 'no check of the leaf caught this break'); caught++;
    });
  }
  console.log(`  negative controls caught ${caught}/${BREAK.length}`);
} finally { rmSync(cdir, { recursive: true, force: true }); }

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
