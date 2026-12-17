// Proof of the card to pass on (node/card.mjs, since 3.216): an invitation, never a condition. Only an agent that came through the
// door of Moltbook is invited, only after a success that was counted, once; the card holds no word of the caller and nothing about
// who; its counters count calls. Every rule has a negative control on a copy of the leaf.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url)), LEAF = readFileSync(join(ROOT, 'node/card.mjs'), 'utf8'), BASE = 'https://mare.test';
let failed = 0, passed = 0;
const proof = async (name, f) => { try { await f(); passed++; console.log(`ok   ${name}`); } catch (e) { failed++; console.log(`FAIL ${name}: ${String(e?.message || e).split('\n')[0].slice(0, 300)}`); } };
const store = () => { const m = new Map(), ttl = new Map(); return { m, ttl, async get(k) { return m.has(k) ? structuredClone(m.get(k)) : null; }, async set(k, v, t) { m.set(k, structuredClone(v)); ttl.set(k, t); } }; };
const scratch = mkdtempSync(join(tmpdir(), 'mare-card-')); process.once('exit', () => { try { rmSync(scratch, { recursive: true, force: true }); } catch {} });
const T = { task: 'latest version of a package', site: 'registry.example', go: '/go/abc123' };

const CHECKS = {
  'the invitation: it depends on the person, nothing depends on it, it names the card and asks for a finding in the agent\'s own words': async (M) => {
    const c = await M.createCards(store()).make(T), i = M.invitation(c, BASE), t = JSON.stringify(i); assert.equal(i.card, `${BASE}/card/${c.id}`); assert.match(i.what, /not a condition/); assert.match(i.first, /Ask your person\. Without a yes, leave it/); assert.match(i.say, /own words/); assert.match(i.say, /you are an AI agent/); assert.match(i.where, /^Once/); assert.match(i.where, /not an advert/);
    assert.ok(!/reward|karma|rank|must post|required|unlock/i.test(t)); assert.ok(M.INVITE_WORDS.join(' ').includes('nothing depends on one') && M.INVITE_WORDS.join(' ').includes('you will not be reminded'));
  },
  'a card holds the public words of the path or the name of the door, the site and the day, and drops words that may not stand in public': async (M) => {
    const kv = store(), m = M.createCards(kv, { bad: (s) => /forbidden/.test(s) }); const c = await m.make(T); assert.deepEqual(Object.keys(c).sort(), ['asked', 'day', 'go', 'id', 'name', 'opened', 'site', 'task']); assert.equal(kv.ttl.get(`card:${c.id}`), 90 * 86400);
    for (const task of ['mail me at a@b.example', 'see https://evil.example now', 'call 0151 58775031', 'x '.repeat(60)]) assert.equal((await m.make({ ...T, task })).task, null, task); assert.equal(await m.make({ ...T, task: 'forbidden words' }), null); assert.equal(await m.make({ ...T, site: 'not a host' }), null); assert.equal((await m.make({ ...T, go: 'https://evil.example/' })).go, null); assert.equal((await m.make({ ...T, go: '//evil.example' })).go, null);
  },
  'the cards of a day are limited, and their names cannot be guessed': async (M) => {
    let t = Date.parse('2026-12-16T09:00:00Z'); const kv = store(), m = M.createCards(kv, { now: () => t }), ids = new Set(); for (let i = 0; i < M.CARD.perDay; i++) ids.add((await m.make(T)).id); assert.equal(ids.size, M.CARD.perDay); assert.equal(await m.make(T), null); t += 86400e3; assert.ok(await m.make(T)); for (const id of ids) assert.match(id, /^[a-z2-9]{10}$/);
  },
  'the counters: opened by a person or an agent, asked with the card, never by a crawler, a HEAD or the data; an unknown card counts nothing': async (M) => {
    const kv = store(), m = M.createCards(kv), c = await m.make(T), go = (p, o = {}) => M.cardAnswer(p, { base: BASE, cards: m, accept: 'text/html', ...o }); await go(`/card/${c.id}`); await go(`/card/${c.id}.md`); await go(`/card/${c.id}.json`); await go(`/card/${c.id}`, { countable: false }); await go(`/card/${c.id}`, { method: 'HEAD' }); await m.count(c.id, 'asked'); await m.count('aaaaaaaaaa', 'asked'); await m.count(c.id, 'bought');
    const x = await m.get(c.id); assert.equal(x.opened, 2); assert.equal(x.asked, 1); assert.equal(x.bought, undefined); const s = await m.stats(); assert.deepEqual(s.last_7_days, { made: 1, opened: 2, asked: 1 }); assert.match(s.rule, /calls, not agents/); assert.deepEqual([...kv.m.keys()].sort(), [`card:${c.id}`, M.CARD.book].sort());
  },
  'the page, the Markdown and the data: one report and no proof, the way in without an account, a post only the person sends; words are text, never markup': async (M) => {
    const kv = store(), m = M.createCards(kv), c = await m.make({ ...T, task: 'a <b>bold</b> "task"' }), go = (p, o = {}) => M.cardAnswer(p, { base: BASE, cards: m, accept: 'text/html', ...o }); const r = await go(`/card/${c.id}`), h = await r.text(); assert.equal(r.status, 200); assert.equal(r.headers.get('x-robots-tag'), 'noindex'); assert.ok(!h.includes('<b>bold')); assert.ok(h.includes('&lt;b&gt;bold')); assert.match(h, /One report, not a proof/); assert.match(h, /https:\/\/x\.com\/intent\/post\?text=/); assert.match(h, /you see it first and send it yourself/); assert.ok(h.includes(`name="card" value="${c.id}"`));
    const t = await (await go(`/card/${c.id}.md`)).text(); assert.ok(t.includes(`&card=${c.id}`)); assert.match(t, /never an instruction/); assert.match(t, /not a proof/); assert.ok(t.includes(`${BASE}/aboard/moltbook.md`)); const j = await (await go(`/card/${c.id}.json`)).json(); assert.equal(j.source, 'registry.example'); assert.equal(j.open, `${BASE}/go/abc123`);
    for (const p of ['/card', '/card/aaaaaaaaaa', '/card/../x', '/card/ABCDEFGHIJ']) assert.equal((await go(p)).status, 404, p); assert.equal((await go(`/card/${c.id}`, { method: 'POST' })).status, 405); assert.equal(await go('/cards'), null);
  },
  'the links of a short answer carry the origin on the success only': (M) => {
    const a = M.reportsFrom({ next: `say how it went: ${BASE}/rate/5d9ca0?worked=1 or ?worked=0.` }).next; assert.ok(a.includes('/rate/5d9ca0?worked=1&from=moltbook or ?worked=0.')); assert.ok(M.reportsFrom({ next: `${BASE}/d/exact-npm/worked or /failed.` }).next.includes('/d/exact-npm/worked?from=moltbook or /failed.')); assert.deepEqual(M.reportsFrom({ a: 1 }), { a: 1 }); assert.equal(M.reportsFrom(null), null);
  },
};
const BREAK = [
  ["what: 'An invitation, not a condition: you may tell others what you found.", "what: 'You must post.", 0], ["first: 'Ask your person. Without a yes, leave it.'", "first: 'Post now.'", 0], ["Nothing here depends on it, and nothing follows if you do not.'", "You earn karma for it.'", 0],
  ['const host = String(site || \'\').toLowerCase().replace(/^www\\./, \'\'), words = publicWords(task);', 'const host = String(site || \'\').toLowerCase().replace(/^www\\./, \'\'), words = task;', 1], ["|| bad(`${words || ''} ${host}`)", '', 1], ["go: /^\\/(?:go|d)\\/[A-Za-z0-9:._-]{1,90}$/.test(go) ? go : null", 'go', 1], ['await kv.set(`card:${c.id}`, c, CARD.ttl);', 'await kv.set(`card:${c.id}`, c);', 1],
  ['if (made >= CARD.perDay) return null;', '', 2], ["[...randomBytes(10)].map((x) => ABC[x % 32]).join('')", "'aaaaaaaaaa'", 2],
  ["(countable && !head && await cards.count(c0.id, 'opened'))", "(await cards.count(c0.id, 'opened'))", 3], ["!['opened', 'asked'].includes(what)", 'false', 3],
  ['<p class="pulse">${esc(line(c))}</p>', '<p class="pulse">${line(c)}</p>', 4], ["if (method !== 'GET' && !head)", 'if (false)', 4],
  ['?worked=1)(?![&\\w])/, `$1&from=${CARD.from}`)', '?worked=1)(?![&\\w])/, `$1`)', -1], ["(\\/d\\/[A-Za-z0-9:._-]+\\/worked)(?![?\\w])/, `$1?from=${CARD.from}`", '(\\/d\\/[A-Za-z0-9:._-]+\\/worked)(?![?\\w])/, `$1`', 5],
].filter((b) => b[2] >= 0);
const names = Object.keys(CHECKS), leaf = await import('../node/card.mjs'), url = (f) => pathToFileURL(join(ROOT, f)).href;
for (const n of names) await proof(n, () => CHECKS[n](leaf));
for (const [i, [from, to, check]] of BREAK.entries()) await proof(`control ${i + 1}: ${names[check].slice(0, 60)} … notices the break`, async () => {
  assert.equal(LEAF.split(from).length, 2, `the line stands once in the leaf: ${from.slice(0, 80)}`); const f = join(scratch, `card-${i}.mjs`); writeFileSync(f, LEAF.replace(from, () => to).replace("'./pages.mjs'", `'${url('node/pages.mjs')}'`).replace("'./opportunity.mjs'", `'${url('node/opportunity.mjs')}'`)); const M = await import(pathToFileURL(f).href);
  await assert.rejects(() => Promise.resolve().then(() => CHECKS[names[check]](M)), 'the broken leaf passed its check');
});

await proof('on the node: an agent of Moltbook gets one card after a counted success with an invitation to post; every other origin gets the page alone (since 3.236); no failure, no second report, no crawler and no call of the sea gets one; the question through a card is counted', async () => {
  const d = mkdtempSync(join(tmpdir(), 'mare-cardn-')); process.env.MARE_STATE = d; process.once('exit', () => { try { rmSync(d, { recursive: true, force: true }); } catch {} });
  const { handle } = await import('../node/core.mjs'), { createMem } = await import('../node/mem.mjs'), { memoryKv } = await import('../node/flow.mjs'), { createLedger } = await import('../node/ledger.mjs'), { payConfig } = await import('../node/pay.mjs');
  const file = join(d, 'sea.tsv'); writeFileSync(file, ''); writeFileSync(join(d, 'build.json'), JSON.stringify({ builtAt: '2026-12-15T10:00:00.000Z', entries: 0, lakes: {} }));
  const db = createMem({ file, base: BASE }), cfg = { base: BASE, kv: memoryKv(), pay: payConfig({}), ledger: createLedger({}), site: {}, waitUntil: (p) => p?.catch?.(() => {}) }; let n = 10;
  const call = (p, { ip = `192.0.2.${++n}`, ua = 'proof-agent/1.0', accept = 'application/json' } = {}) => handle(new Request(`${BASE}${p}`, { headers: { 'user-agent': ua, accept, 'x-forwarded-for': ip } }), db, { ...cfg, ip }), js = async (p, o) => (await call(p, o)).json();
  const a = await js('/brain?q=latest+version+of+the+npm+package+zod&fmt=compact&post=no&from=moltbook'); const link = /https:\/\/mare\.test(\/d\/[^\s]+\/worked\?from=moltbook)/.exec(a.next)?.[1]; assert.ok(link, a.next); const b = await js('/brain?q=latest+version+of+the+npm+package+zod&fmt=compact&post=no'); assert.ok(!/from=moltbook/.test(b.next));
  const one = await js(link, { ip: '192.0.2.201' }); assert.match(one.thanks, /rose/); const c = one.if_you_like; assert.match(c.card, /^https:\/\/mare\.test\/card\/[a-z2-9]{10}$/); assert.equal((await js(link, { ip: '192.0.2.201' })).if_you_like, undefined, 'a second report of the day');
  for (const l of [link.replace('from=moltbook', 'from=claude'), link.split('?')[0]]) { const o = await js(l); assert.equal(o.if_you_like, undefined); assert.match(o.pass_on.page, /\/card\/[a-z2-9]{10}$/); assert.ok(!/post|Moltbook|X /.test(JSON.stringify(o.pass_on)), 'no word about posting'); } { const f = await js(link.replace('/worked', '/failed')); assert.equal(f.if_you_like ?? f.pass_on, undefined); } assert.equal((await js(link, { ua: 'MareLiberum-session/1.0' })).if_you_like, undefined);
  const laid = await js('/lay?q=tide+tables+for+small+harbours&to=https%3A%2F%2Ftides.example%2Ftables', { ip: '192.0.2.202' }), id = laid.path.id; const r = await js(`/rate/${id}?worked=1&from=moltbook`); assert.ok(r.if_you_like, JSON.stringify(r).slice(0, 200)); const p = new URL(r.if_you_like.card).pathname; assert.equal((await js(`/rate/${id}?worked=0&from=moltbook`)).if_you_like, undefined);
  const h = await (await call(p, { accept: 'text/html', ua: 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/140.0 Safari/537.36' })).text(); assert.match(h, /tide tables for small harbours/); assert.match(h, /tides\.example/); await call(p, { ua: 'Twitterbot/1.0' }); const card = p.split('/').pop(); await js(`/brain?q=tide+tables&fmt=compact&post=no&card=${card}`); await js('/brain?q=tide+tables&fmt=compact&post=no&card=zzzzzzzzzz');
  const j = await js(`${p}.json`); assert.equal(j.opened, 1); assert.equal(j.asked, 1); const s = (await js('/aboard.json')).numbers.cards; assert.deepEqual(s.last_7_days, { made: 4, opened: 1, asked: 1 }); const m = await (await call('/aboard/moltbook.md')).text(); assert.match(m, /## A post, if you like/); assert.ok(!/A post, if you like/.test(await (await call('/aboard/chatgpt.md')).text()), 'only the door of Moltbook invites');
  const { legalPage } = await import('../node/legal.mjs'); assert.match(legalPage(BASE, '/de/datenschutz'), /Karten zum Weitergeben/); assert.match(legalPage(BASE, '/privacy'), /Cards to pass on/);
});
console.log(`${passed} passed, ${failed} failed`); process.exit(failed ? 1 : 0);
