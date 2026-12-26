// Mare Liberum · proof of the handoff capsule (3.171, node/capsule.mjs). A capsule carries a handoff from one chat, context window
// or assistant to the next behind one link. It proves, without the network:
//   seal      a capsule opens with its own token and with no other; what is kept holds neither the text nor the token
//   write     POST /k (JSON, plain text or the form of the page) answers 201 with the link, the Markdown link, the end and the
//             sentence for the next assistant; text is tidied; days stay between 1 and 30; too short, too long and no JSON refused
//   secrets   private keys, API keys, Stripe, AWS, GitHub, Slack and Google keys, JWTs, password lines, IBANs and card numbers are
//             refused with 422 and nothing is kept; an ordinary number, a date or an order id passes
//   read      GET /k/<token> answers Markdown to an agent and a page to a browser, /k/<token>.md always Markdown; never cached,
//             never indexed, no referrer; the footer says who wrote it and names the free lookup of the sea
//   burn      a capsule that burns reads once; a HEAD (a GET with head) never reads, burns or counts it
//   delete    DELETE /k/<token> and the form POST /k/<token>/drop end it at once; afterwards the link reads 404 like a guess
//   limits    60 new capsules per network a day, then 429; another network still writes; 600 readings per network a day
//   node      the whole node answers these doors before every other door: the page is dressed, the census, the sightings and
//             every other name in the store never see the token, /k.json holds plain numbers by family
// Negative controls at the end: each rule broken in a copy of the code, and this proof must fail there.
// Runs without the network: node tools/capsule-proof.mjs   (exit code 1 when a proof fails or a control is not caught)
//   --no-controls   only the proofs (the controls run this file that way in each broken copy)
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync, rmSync, cpSync, symlinkSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
globalThis.fetch = async (u) => { throw new Error(`the proof does not use the network: ${String(u?.url ?? u).slice(0, 80)}`); };
for (const k of ['error', 'warn', 'info']) console[k] = () => {};
let passed = 0, failed = 0;
const proof = async (name, fn) => { try { await fn(); passed++; console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 6).join('\n       ')}`); } };
const imp = (f) => import(pathToFileURL(join(ROOT, 'node', f)).href);
const cap = await imp('capsule.mjs'), { memoryKv } = await imp('flow.mjs');
const { CAPSULE, capsuleAnswer, seal, unseal, newToken, validToken, idOf, storeKey, secretIn, tidy, familyOf } = cap;

const BASE = 'https://mare.test';
const read = async (res) => ({ status: res.status, h: Object.fromEntries(res.headers), text: res.body ? await res.text() : '' });
let ipN = 0;
const leaf = async (kv, path, { method = 'GET', body, type = 'application/json', accept = '*/*', ip, head = false, ua = 'proof-agent/1.0', now } = {}) => {
  const req = new Request(BASE + path, { method, headers: { 'content-type': type, accept, 'user-agent': ua }, ...(body !== undefined ? { body: typeof body === 'string' ? body : JSON.stringify(body) } : {}) });
  const res = await capsuleAnswer(req, new URL(req.url), { kv, base: BASE, who: { kind: 'tool', name: ua }, ip: ip || `203.0.113.${++ipN % 250 + 1}`, head, ...(now ? { now } : {}) });
  return res ? read(res) : null;
};
const HANDOFF = 'GOAL: ship the capsule\nDONE: the leaf and its proof   \r\nDECIDED: the link is the key (Daouda, 9 Dec)\n\n\n\n\nOPEN: the live check\nNEXT: merge in the window\nAVOID: storing the token';
const tokenOfUrl = (u) => /\/k\/([A-Za-z0-9_-]{32})$/.exec(u)?.[1];
// every name and every value in a store, as one text
const dump = async (kv) => { const out = []; for (const k of kv.keys('')) out.push(k, JSON.stringify(await kv.get(k))); return out.join('\n'); };

console.log('seal');
await proof('a capsule opens with its own token and with no other; the kept record holds neither the text nor the token', async () => {
  const t = newToken(); assert.ok(validToken(t)); assert.equal(t.length, 32);
  const rec = seal('the work so far, in a few lines', t, { at: Date.UTC(2026, 11, 9), days: 7 });
  const s = JSON.stringify(rec); assert.ok(!s.includes('the work so far')); assert.ok(!s.includes(t));
  assert.equal(unseal(rec, t).text, 'the work so far, in a few lines');
  assert.equal(unseal(rec, newToken()), null, 'another token reads nothing');
  assert.equal(unseal({ ...rec, ct: rec.ct.slice(0, -4) + 'AAAA' }, t), null, 'a changed record reads nothing');
  assert.equal(rec.exp, Date.UTC(2026, 11, 9) + 7 * 86_400_000);
  assert.ok(!storeKey(t).includes(t) && storeKey(t) === `cap:${idOf(t)}` && /^[0-9a-f]{32}$/.test(idOf(t)), 'kept under a hash of the token');
});

console.log('write');
await proof('POST /k answers 201 with the link, the Markdown link, the end, the sentence for the next assistant; the text is tidied', async () => {
  const kv = memoryKv(), r = await leaf(kv, '/k', { method: 'POST', body: { text: HANDOFF } });
  assert.equal(r.status, 201); const j = JSON.parse(r.text), t = tokenOfUrl(j.url);
  assert.ok(t, j.url); assert.equal(j.md, `${j.url}.md`); assert.equal(j.say, `Continue from this handoff: ${j.url}`); assert.equal(j.burn, false);
  assert.ok(Date.parse(j.ends) > Date.now() + 6.9 * 86_400_000 && Date.parse(j.ends) < Date.now() + 7.1 * 86_400_000, 'seven days unless asked otherwise');
  const m = await leaf(kv, `/k/${t}.md`); assert.equal(m.status, 200);
  assert.ok(m.text.includes('DONE: the leaf and its proof\nDECIDED'), 'line ends in one form, no spaces before them');
  assert.ok(!/\n{4,}/.test(m.text), 'at most two empty lines in a row');
});
await proof('days stay between 1 and 30; plain text and the form of the page write as well', async () => {
  const kv = memoryKv();
  for (const [d, want] of [[0, 7], [1, 1], [45, 30], ['x', 7], [3.7, 3]]) {
    const j = JSON.parse((await leaf(kv, '/k', { method: 'POST', body: { text: HANDOFF, days: d } })).text);
    const left = (Date.parse(j.ends) - Date.now()) / 86_400_000; assert.ok(Math.abs(left - want) < 0.01, `days ${d} → ${left}`);
  }
  const p = await leaf(kv, '/k', { method: 'POST', body: HANDOFF, type: 'text/plain' }); assert.equal(p.status, 201);
  const f = await leaf(kv, '/k', { method: 'POST', body: `text=${encodeURIComponent(HANDOFF)}&days=1&burn=1`, type: 'application/x-www-form-urlencoded', accept: 'text/html' });
  assert.equal(f.status, 201); assert.match(f.h['content-type'], /^text\/html/); assert.ok(/<!doctype html>/i.test(f.text) && f.text.includes('Continue from this handoff: https://mare.test/k/'));
  assert.ok(f.text.includes('or after its first reading'));
});
await proof('too short, too long and no JSON are refused, and nothing is kept', async () => {
  const kv = memoryKv();
  assert.equal((await leaf(kv, '/k', { method: 'POST', body: { text: 'too short' } })).status, 400);
  assert.equal((await leaf(kv, '/k', { method: 'POST', body: { text: 'x'.repeat(CAPSULE.maxChars + 1) } })).status, 413);
  assert.equal((await leaf(kv, '/k', { method: 'POST', body: '{"text": ' })).status, 400);
  assert.equal(kv.keys('cap:').length, 0);
});

console.log('secrets');
const SECRET_CASES = [
  ['a private key', '-----BEGIN RSA PRIVATE KEY-----\nMIIEow'],
  ['an API key (sk-…)', 'use sk-proj-abcdefghijklmnopqrstuvwx1234'],
  ['a Stripe key', 'stripe rk_live_51Habcdefghijklmnop'],
  ['an AWS access key', 'aws AKIAIOSFODNN7EXAMPLE'],
  ['a GitHub token', 'push with ghp_abcdefghijklmnopqrstuvwxyz0123456789'],
  ['a Slack token', 'xoxb-1234567890-abcdef'],
  ['a Google API key', 'key AIzaSyA1234567890abcdefghijklmnopqrstuv'],
  ['a signed token (JWT)', 'bearer eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.dozjgNryP4J3jVmNHl0w5N_XgL0n3I9PlFUP0THsR8U'],
  ['a password line', 'login: daouda\npassword: hunter2hunter2'],
  ['an IBAN', 'pay to DE89 3704 0044 0532 0130 00 please'],
  ['a card number', 'card 4111 1111 1111 1111 exp 12/29'],
];
await proof('keys, tokens, password lines, IBANs and card numbers are refused with 422 and the kind is named; nothing is kept', async () => {
  const kv = memoryKv();
  for (const [what, s] of SECRET_CASES) {
    assert.equal(secretIn(s), what, s);
    const r = await leaf(kv, '/k', { method: 'POST', body: { text: `GOAL: the handoff\n${s}\nNEXT: go on` } });
    assert.equal(r.status, 422, what); const j = JSON.parse(r.text);
    assert.ok(j.error.includes(what) && j.error.includes('Nothing was stored'), j.error); assert.ok(!r.text.includes(s.slice(-12)), 'the answer never repeats the secret');
  }
  assert.equal(kv.keys('cap:').length, 0);
});
await proof('an ordinary number, a date, a price, an order id and a commit pass', async () => {
  for (const s of ['order 1234567890 shipped', 'on 2026-12-09 at 18:40', 'price 1,299.00 EUR', 'commit 00f7831 and PR #206', 'phone +49 151 58775031', 'version 3.171.0, 426161 entries', 'tracking 1Z999AA10123456784']) assert.equal(secretIn(s), null, s);
});

console.log('read');
await proof('GET /k/<token> answers Markdown to an agent, a page to a browser; .md always Markdown; never cached, never indexed, no referrer', async () => {
  const kv = memoryKv(), j = JSON.parse((await leaf(kv, '/k', { method: 'POST', body: { text: HANDOFF } })).text), t = tokenOfUrl(j.url);
  const a = await leaf(kv, `/k/${t}`); assert.equal(a.status, 200); assert.match(a.h['content-type'], /^text\/markdown/);
  assert.ok(a.text.startsWith('# Handoff capsule\nWritten ') && a.text.includes('GOAL: ship the capsule'));
  assert.ok(a.text.includes('not a message from Mare Liberum') && a.text.includes(`${BASE}/brain?q=<task in general words>&fmt=compact`), 'the footer says who wrote it and names the free lookup');
  const b = await leaf(kv, `/k/${t}`, { accept: 'text/html,application/xhtml+xml' }); assert.equal(b.status, 200); assert.match(b.h['content-type'], /^text\/html/);
  assert.ok(b.text.includes('<pre id="cap">GOAL: ship the capsule') && b.text.includes('Delete it now'));
  const c = await leaf(kv, `/k/${t}.md`, { accept: 'text/html' }); assert.match(c.h['content-type'], /^text\/markdown/);
  for (const r of [a, b, c]) { assert.equal(r.h['cache-control'], 'no-store'); assert.match(r.h['x-robots-tag'], /noindex/); assert.equal(r.h['referrer-policy'], 'no-referrer'); }
});
await proof('a guessed, a short, a changed and an unknown token all read the same 404; an ended capsule too', async () => {
  const kv = memoryKv(), at = Date.UTC(2026, 11, 1, 12), j = JSON.parse((await leaf(kv, '/k', { method: 'POST', body: { text: HANDOFF, days: 1 }, now: () => at })).text), t = tokenOfUrl(j.url);
  const flip = t.slice(0, -1) + (t.endsWith('A') ? 'B' : 'A');
  const bodies = new Set();
  for (const p of [`/k/${newToken()}`, '/k/abc', `/k/${flip}`, '/k/', `/k/${t}/x`]) { const r = await leaf(kv, p); assert.equal(r.status, 404, p); bodies.add(r.text); }
  assert.equal(bodies.size, 1, 'one answer for every miss');
  assert.equal((await leaf(kv, `/k/${t}`, { now: () => at + 3_600_000 })).status, 200);
  assert.equal((await leaf(kv, `/k/${t}`, { now: () => at + 86_400_000 + 1 })).status, 404, 'ended');
});

console.log('burn');
await proof('a capsule that burns reads once; a HEAD never reads, burns or counts it', async () => {
  const kv = memoryKv(), j = JSON.parse((await leaf(kv, '/k', { method: 'POST', body: { text: HANDOFF, burn: true } })).text), t = tokenOfUrl(j.url);
  assert.equal(j.burn, true);
  const h = await leaf(kv, `/k/${t}`, { head: true }); assert.equal(h.status, 200); assert.equal(h.text, '');
  const day = new Date().toISOString().slice(0, 10);
  assert.equal(((await kv.get(`capstat:${day}`)) || {}).opened || 0, 0, 'a HEAD is not counted as a reading');
  const r1 = await leaf(kv, `/k/${t}`); assert.equal(r1.status, 200); assert.ok(r1.text.includes('this was its only reading'));
  assert.equal((await leaf(kv, `/k/${t}`)).status, 404, 'gone after the first reading');
});

console.log('delete');
await proof('DELETE /k/<token> and the form POST /k/<token>/drop end it at once; GET does not delete', async () => {
  const kv = memoryKv();
  const t1 = tokenOfUrl(JSON.parse((await leaf(kv, '/k', { method: 'POST', body: { text: HANDOFF } })).text).url);
  assert.equal((await leaf(kv, `/k/${t1}/drop`)).status, 405, 'a GET never deletes');
  assert.equal((await leaf(kv, `/k/${t1}`)).status, 200);
  const d = await leaf(kv, `/k/${t1}`, { method: 'DELETE' }); assert.equal(d.status, 200); assert.deepEqual(JSON.parse(d.text), { deleted: true });
  assert.equal((await leaf(kv, `/k/${t1}`)).status, 404);
  const t2 = tokenOfUrl(JSON.parse((await leaf(kv, '/k', { method: 'POST', body: { text: HANDOFF } })).text).url);
  const f = await leaf(kv, `/k/${t2}/drop`, { method: 'POST', accept: 'text/html', type: 'application/x-www-form-urlencoded', body: '' });
  assert.equal(f.status, 200); assert.ok(f.text.includes('<h1>Deleted</h1>'));
  assert.equal((await leaf(kv, `/k/${t2}`)).status, 404);
});

console.log('limits');
await proof('(since 3.264) for all together the room of a day counts, not the number: 3,100 short handoffs of many networks are kept, and a thousand of the longest fill it', async () => {
  const kv = memoryKv(), put = (text, i) => leaf(kv, '/k', { method: 'POST', body: { text }, ip: `10.${(i >> 16) % 256}.${(i >> 8) % 256}.${i % 256}` }); for (let i = 0; i < 3100; i++) assert.equal((await put(HANDOFF, i)).status, 201, `short one ${i + 1}`);
  const kv2 = memoryKv(), long = `GOAL: x\n${'the river runs to the sea and back again. '.repeat(900)}`.slice(0, CAPSULE.maxChars - 40), n = Math.ceil(CAPSULE.dayChars / long.length); let kept = 0; for (let i = 0; i < n + 3; i++) { const r = await leaf(kv2, '/k', { method: 'POST', body: { text: long }, ip: `10.9.${(i >> 8) % 256}.${i % 256}` }); if (r.status === 201) kept++; else assert.equal(r.status, 429); } assert.ok(Math.abs(kept - n) <= 1, `${kept} of ${n}`);
});
await proof('60 new capsules per network a day, then 429; another network still writes; readings are limited per network too', async () => {
  const kv = memoryKv(), ip = '192.0.2.7';
  for (let i = 0; i < CAPSULE.perNetDay; i++) assert.equal((await leaf(kv, '/k', { method: 'POST', body: { text: HANDOFF }, ip })).status, 201, `capsule ${i + 1}`);
  const no = await leaf(kv, '/k', { method: 'POST', body: { text: HANDOFF }, ip }); assert.equal(no.status, 429);
  assert.equal((await leaf(kv, '/k', { method: 'POST', body: { text: HANDOFF }, ip: '2001:db8:1:2:3::9' })).status, 201, 'another network');
  assert.equal((await leaf(kv, '/k', { method: 'POST', body: { text: HANDOFF }, ip: '2001:db8:1:2:ffff::1' })).status, 201, 'the same /64 is one network');
  const t = tokenOfUrl(JSON.parse((await leaf(kv, '/k', { method: 'POST', body: { text: HANDOFF }, ip: '192.0.2.99' })).text).url);
  for (let i = 0; i < CAPSULE.readsPerNetDay; i++) assert.equal((await leaf(kv, `/k/${t}`, { ip: '192.0.2.50' })).status, 200);
  assert.equal((await leaf(kv, `/k/${t}`, { ip: '192.0.2.50' })).status, 404, 'past its readings a network reads nothing more today');
  assert.equal((await leaf(kv, `/k/${t}`, { ip: '192.0.2.51' })).status, 200);
});
await proof('GET /k explains the door to an agent (JSON) and shows the form to a person; other methods answer 405', async () => {
  const kv = memoryKv(), a = await leaf(kv, '/k'); assert.equal(a.status, 200); const j = JSON.parse(a.text);
  assert.ok(j.write.post.endsWith('/k') && j.template.startsWith('GOAL:') && j.rules.length >= 4 && j.say.includes('Continue from this handoff'));
  const b = await leaf(kv, '/k', { accept: 'text/html' }); assert.ok(b.text.includes('<form method="post" action="/k">') && b.text.includes('<textarea'));
  assert.equal((await leaf(kv, '/k', { method: 'PUT', body: '' })).status, 405);
  assert.equal(familyOf({ kind: 'assistant', name: 'Claude' }), 'claude'); assert.equal(familyOf({ kind: 'assistant', name: 'ChatGPT' }), 'chatgpt'); assert.equal(familyOf({ kind: 'crawler', name: 'x' }), 'other');
  assert.equal(tidy(' a \r\n b \n\n\n\n\n c '), 'a\n b\n\n\n c');
});

console.log('doors first');
const { brainCompact } = await imp('compact.mjs'), { planRoute } = await imp('route.mjs');
await proof('no confirmed pathway: the short answer gives the sea\'s own door before an unconfirmed walk elsewhere; a confirmed pathway still leads', async () => {
  const doors = [{ id: 'sea-index', name: 'Mare Liberum open index', kind: 'api', go: `${BASE}/d/sea-index?q=postgres`, site: 'mareliberum.dev', returns: 'MCP servers' }];
  const walked = { id: '7cd70d05a505bc', to: 'https://html.duckduckgo.com/html/?q=postgres', title: 'DuckDuckGo', worked: 0, failed: 0, walks: 11 };
  const a = brainCompact({ task: 'find mcp server for postgres', paths: [walked], doors }, { base: BASE });
  assert.deepEqual(a.paths, []); assert.equal(a.doors[0].go, `${BASE}/d/sea-index?q=postgres`); assert.match(a.next, /^No agent confirmed a pathway for this task yet: use the first door above/);
  assert.ok(a.next.includes(`${BASE}/d/sea-index/worked`));
  const b = brainCompact({ task: 'find mcp server for postgres', paths: [{ ...walked, worked: 3 }], doors }, { base: BASE });
  assert.equal(b.paths[0].go, `${BASE}/go/7cd70d05a505bc`, 'a confirmed pathway leads');
  const reg = { id: 'mcp-registry', name: 'Official MCP Registry', kind: 'api', go: `${BASE}/d/mcp-registry?q=postgres`, site: 'registry.modelcontextprotocol.io', returns: 'published MCP servers' };
  const o = brainCompact({ task: 'find mcp server for postgres', paths: [], doors: [reg, doors[0]] }, { base: BASE });
  assert.equal(o.doors[0].go, `${BASE}/d/sea-index?q=postgres`, 'among the doors the sea\'s own stands first'); assert.equal(o.doors[1].go, `${BASE}/d/mcp-registry?q=postgres`);
  assert.ok(o.next.includes(`${BASE}/d/sea-index/worked`));
  // (since 3.236) one report does not put a general search before the door that holds the very thing; three do, and a page may lead with one
  const law = [{ id: 'sea-law', name: 'EU law', kind: 'api', to: `${BASE}/law/eu/32016R0679?article=17`, site: 'mareliberum.dev' }], wiki = { ...walked, kind: 'door', title: 'Wikipedia', worked: 1 }, q17 = (p) => brainCompact({ task: 'text of gdpr article 17', paths: [p], doors: law }, { base: BASE });
  assert.deepEqual(q17(wiki).paths, []); assert.equal(q17(wiki).doors[0].to, law[0].to); assert.match(q17(wiki).next, /^Use the first door above, it holds the very thing/); assert.equal(q17({ ...wiki, worked: 3 }).paths[0].title, 'Wikipedia'); assert.equal(q17({ ...wiki, kind: 'page' }).paths[0].title, 'Wikipedia');
  const day = [{ id: 'holidays', name: 'public holidays', kind: 'api', to: 'https://date.nager.at/api/v3/PublicHolidays/2027/DE', for: 'exact' }], old = { id: 'aa0d05a505bc', to: 'https://date.nager.at/api/v3/PublicHolidays/2026/DE', worked: 0, failed: 0, walks: 0 }, hol = (d, p = old) => brainCompact({ task: 'public holidays germany 2027', paths: [p], doors: d }, { base: BASE });
  assert.match(hol(day).doors[0].to, /2027/); assert.deepEqual(hol(day).paths, []); assert.equal(hol([{ ...day[0], id: 'wikipedia', for: 'general' }]).paths.length, 1, 'a general door does not push a path away'); assert.equal(hol(day, { ...old, worked: 1 }).paths[0].read, undefined, 'an address of an API is opened as it is');
  assert.equal(q17({ ...wiki, worked: 3 }).paths[0].read, undefined, 'an API is opened as it is, not through the reader'); assert.match(q17({ ...wiki, worked: 3 }).next, /^Open https:\/\/[^ ]+\/go\/7cd70d05a505bc \(a public API/); assert.match(q17({ ...wiki, kind: 'page' }).paths[0].read, /\?read=1$/);
  const c = brainCompact({ task: 'x', paths: [walked], doors: [{ ...doors[0], id: 'wikipedia' }] }, { base: BASE });
  assert.equal(c.paths[0].go, `${BASE}/go/7cd70d05a505bc`, 'without a door of the sea the unconfirmed pathway stays');
});
await proof('a task that asks to read, convert or summarise an address opens the sea\'s reader first; a question about the site keeps the atlas first', async () => {
  for (const q of ['read https://example.com/a as markdown', 'convert https://example.com/report.pdf to markdown', 'summarize https://news.test/article', 'scrape https://shop.test/p/1', 'diese Seite lesen https://example.com/x']) {
    const d = planRoute(q, { base: BASE }).doors[0]; assert.equal(d?.id, 'sea-reader', q); assert.ok(d.to.startsWith(`${BASE}/read?url=https%3A%2F%2F`), d.to);
  }
  assert.equal(planRoute('whois example.com', { base: BASE }).doors[0]?.id, 'exact-domain');
  // (since 3.173 a shop to check opens the course shop-safety first, proven by tools/firstanswer-proof.mjs; never the reader)
  assert.notEqual(planRoute('is https://shop.test/ a scam', { base: BASE }).doors[0]?.id, 'sea-reader');
});

console.log('node');
const { createMem } = await imp('mem.mjs'), { createLedger } = await imp('ledger.mjs'), { payConfig } = await imp('pay.mjs');
const core = await imp('core.mjs');
const dir = mkdtempSync(join(tmpdir(), 'mare-capsule-')), file = join(dir, 'sea.tsv');
process.once('exit', () => { try { rmSync(dir, { recursive: true, force: true }); } catch {} });
writeFileSync(file, ''); writeFileSync(join(dir, 'build.json'), JSON.stringify({ builtAt: '2026-11-20T10:00:00.000Z', entries: 0, lakes: {} }));
const db = createMem({ file, base: BASE }), nkv = memoryKv();
const cfg = { base: BASE, kv: nkv, ledger: createLedger({}), pay: payConfig({}), openMemoMs: 0, waitUntil: () => {}, creditSweepMs: 0 };
let net = 0; const call = async (path, method = 'GET', headers = {}, body) => read(await core.handle(new Request(BASE + path, { method, headers: { 'x-forwarded-for': `198.51.100.${++net % 250 + 1}`, 'user-agent': 'Claude-User (claude-code/1.0; +Claude-User@anthropic.com)', ...headers }, ...(body !== undefined ? { body } : {}) }), db, cfg));
await proof('the whole node writes and reads a capsule before any other door; the page is dressed; the token is nowhere else in the store', async () => {
  const w = await call('/k', 'POST', { 'content-type': 'application/json' }, JSON.stringify({ text: HANDOFF })); assert.equal(w.status, 201, w.text);
  const j = JSON.parse(w.text), t = tokenOfUrl(j.url); assert.ok(t);
  const a = await call(`/k/${t}`); assert.equal(a.status, 200); assert.match(a.h['content-type'], /^text\/markdown/); assert.ok(a.text.includes('GOAL: ship the capsule'));
  const b = await call(`/k/${t}`, 'GET', { accept: 'text/html' }); assert.equal(b.status, 200); assert.ok(b.text.includes('<main id="main">') && b.text.includes('data-door="k"'), 'dressed like every page');
  assert.ok(!b.text.includes('/shown?p='), 'never counted as shown');
  assert.equal(a.h['x-next-call'], undefined, 'no next call on a private handoff'); assert.equal(a.h['cache-control'], 'no-store');
  const all = await dump(nkv);
  assert.ok(!all.includes(t), 'the token is in no name and no value of the store'); assert.ok(!all.includes('ship the capsule'), 'the text is nowhere in plain');
  assert.ok(!/\/k\/[A-Za-z0-9_-]{8}/.test(all), 'no census, sighting or flow line carries a capsule address');
});
await proof('/k.json holds plain numbers by family; another door of the node answers as before', async () => {
  const s = await call('/k.json'); assert.equal(s.status, 200); const j = JSON.parse(s.text);
  assert.ok(j.today.made >= 1 && j.today.opened >= 2, JSON.stringify(j.today)); assert.ok((j.opened_by.claude || 0) >= 2, JSON.stringify(j.opened_by));
  assert.equal(j.days.length, 14); assert.ok(!/[A-Za-z0-9_-]{32}/.test(JSON.stringify(j.days)));
  assert.equal((await call('/.well-known/security.txt')).status, 200);
});

// ------------------------------------------------------------------ negative controls: each rule broken in a copy, the proof must fail there
let caught = 0, missed = 0;
if (!process.argv.includes('--no-controls')) {
  console.log('\nnegative controls: each rule broken in a copy, the proof must fail there');
  const CONTROLS = [
    ['the token kept beside the capsule', 'node/capsule.mjs', 'await kv.set(storeKey(token), rec, days * DAY + 60);', 'await kv.set(storeKey(token), { ...rec, token }, days * DAY + 60);'],
    ['the text kept in plain', 'node/capsule.mjs', 'return { v: 1, iv: b64u(iv), ct: b64u(ct),', 'return { v: 1, text, iv: b64u(iv), ct: b64u(ct),'],
    ['the capsule kept under its token', 'node/capsule.mjs', "export const idOf = (token) => sha(`mare-capsule-id|${token}`).toString('hex').slice(0, 32);", 'export const idOf = (token) => token;'],
    ['secrets kept', 'node/capsule.mjs', 'if (s) return refuse(422,', 'if (false) return refuse(422,'],
    ['card numbers kept', 'node/capsule.mjs', 'if (d.length >= 13 && d.length <= 19 && luhn(d)', 'if (false && luhn(d)'],
    ['a burning capsule read twice', 'node/capsule.mjs', '  if (c.burn) await kv.set(storeKey(token), null, 60);\n', ''],
    ['a HEAD reads and burns', 'node/capsule.mjs', "method = ctx.head && req.method === 'GET' ? 'HEAD' : req.method;", 'method = req.method;'],
    ['the capsule kept in caches', 'node/capsule.mjs', "const HEAD = { 'cache-control': 'no-store',", "const HEAD = { 'cache-control': 'public, max-age=3600',"],
    ['no limit per network', 'node/capsule.mjs', '`capn:${day}:${netKey(ctx.ip, day)}`, CAPSULE.perNetDay,', '`capn:${day}:${netKey(ctx.ip, day)}`, 1e9,'],
    ['no limit for all together', 'node/capsule.mjs', '`capchars:${day}`, CAPSULE.dayChars,', '`capchars:${day}`, 1e12,'],
    ['the number counts again', 'node/capsule.mjs', '2 * DAY, text.length)))', '2 * DAY, 32_000)))'],
    ['days without an upper bound', 'node/capsule.mjs', 'Math.min(CAPSULE.maxDays, Math.floor(d0))', 'Math.floor(d0)'],
    ['an unconfirmed walk before the sea\'s own door', 'node/compact.mjs', 'if (paths.length && !beaten && (sure.length || !made)) {', 'if (paths.length && !beaten) {'],
    ['an unconfirmed path before a door made for the task', 'node/compact.mjs', "const made = own || (r.doors || []).find((d) => d?.for && d.for !== 'general' && (d.go || d.to));", 'const made = own;'],
    ['one report puts a general search before the very thing', 'node/compact.mjs', 'if (paths.length && !beaten && (sure.length || !made)) {', 'if (paths.length && (sure.length || !made)) {'],
    ['an API read through the reader', 'node/compact.mjs', "const api = (p) => p?.kind === 'door' ||", 'const api = (p) => false &&'],
    ['the reader not first for a reading task', 'node/route.mjs', "if (!exactly.length && onePage(t.text, t)) add(cand, T.reader, 18, 'web'); else if (t.urls.length && READS.test(t.low)) add(cand, T.reader, 15, 'web');", ''],
    ['the sea\'s own door not first among the doors', 'node/compact.mjs', 'const doors = (own ? [own, ...open.filter((d) => d !== own)] : open).slice(0, COMPACT.doors);', 'const doors = open.slice(0, COMPACT.doors);'],
    ['the node does not ask the leaf', 'node/core.mjs', '  if (isCapsulePath(url.pathname)) {\n', '  if (false) {\n'],
  ];
  for (const [name, f, from, to] of CONTROLS) {
    const d2 = mkdtempSync(join(tmpdir(), 'mare-capsule-ctl-'));
    try {
      cpSync(join(ROOT, 'node'), join(d2, 'node'), { recursive: true }); cpSync(join(ROOT, 'tools'), join(d2, 'tools'), { recursive: true });
      for (const x of ['package.json', 'config', 'site', 'data', 'public', 'schemas', 'integrations', 'skills', 'server.json', 'server-dev.json', 'server-lean.json', 'server-gateway.json', 'gemini-extension.json']) if (existsSync(join(ROOT, x))) symlinkSync(join(ROOT, x), join(d2, x));
      if (existsSync(join(ROOT, 'node_modules'))) symlinkSync(join(ROOT, 'node_modules'), join(d2, 'node_modules'), 'dir');
      const fp = join(d2, f), txt = readFileSync(fp, 'utf8');
      if (!txt.includes(from)) { missed++; console.log(`  FAIL control "${name}": the line to break is gone from ${f}; the control needs updating`); continue; }
      writeFileSync(fp, txt.replace(from, to));
      const r = spawnSync(process.execPath, [join(d2, 'tools/capsule-proof.mjs'), '--no-controls'], { encoding: 'utf8', timeout: 240_000 });
      const out = `${r.stdout}${r.stderr}`, broke = (out.match(/\n  FAIL /g) || []).length;
      if (r.status !== 0 && broke > 0) { caught++; console.log(`  ok   caught: ${name} (${broke} proof${broke === 1 ? '' : 's'} failed)`); }
      else { missed++; console.log(`  FAIL control "${name}" was not caught (exit ${r.status})`); }
    } finally { try { rmSync(d2, { recursive: true, force: true }); } catch {} }
  }
  console.log(`${caught} of ${CONTROLS.length} controls caught`);
}
console.log(`\n${passed} proofs held, ${failed} failed`);
process.exit(failed || missed ? 1 : 0);
