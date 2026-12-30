// Mare Liberum · proof of the claim at 402 Index, since 30 December 2026 (node/echo.mjs createClaim, claim402; node/core.mjs)
//   way      the node asks for the hash itself, shows it at /.well-known/402index-verify.txt, and only then has the domain looked at; once it is confirmed nothing is asked again
//   token    what the list gives beside the hash can change our entries: it lies in one file of its own that only the node may read, and stands in no answer, no state, no page and no line of the log
//   shelf    our doors in that list are put where an agent looks for them: by the owner of the domain alone, one call for a door, a few in one turn, not again within a week; the token goes to that address and to no other
//   no       a list that refuses, or gives nonsense, or anything to show that is not the hash of its token: nothing is kept and nothing is shown; one try in half an hour, and a claim that ran out is asked for anew
// Negative controls at the end. No network. node tools/claim402-proof.mjs [--no-controls]
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, statSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { proof, say, finish, noNetwork, nodeOf } from './omega-kit.mjs';
noNetwork(() => null);
const { ECHO, SURFACES, CLAIM402, createEcho, createClaim } = await import('../node/echo.mjs'), { memoryKv } = await import('../node/flow.mjs'), HOST = 'mare.test', TOKEN = 'tok_0123456789abcdef0123456789abcdef', HASH = createHash('sha256').update(TOKEN).digest('hex'), place = SURFACES.find((p) => p.id === '402index');
const dirs = []; process.once('exit', () => { for (const d of dirs) rmSync(d, { recursive: true, force: true }); });
async function world({ patch = () => ({ status: 200, j: {} }), claim = () => ({ status: 201, j: { verification_token: TOKEN, verification_hash: HASH } }), verify = () => ({ status: 200, j: { status: 'verified', services_count: 7 } }), listed = [], shows = true } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'mare-claim-')); dirs.push(dir); const kv = memoryKv(), c = createClaim(dir), said = [], calls = []; let t = Date.parse('2026-12-30T09:00:00Z'); const N = await nodeOf({ cfg: { claim402: c } });
  const get = async (url, q = {}) => { calls.push({ url, method: q.method || 'GET', body: q.body }); const r = /\/claim$/.test(url) ? claim() : /\/claim\/verify$/.test(url) ? verify() : /\/services\?/.test(url) ? { status: 200, j: { services: listed, total: listed.length } } : q.method === 'PATCH' ? patch(url, q.body) : { status: 404 }; return { status: r.status, j: r.j ?? null, text: JSON.stringify(r.j ?? null) }; };
  const e = createEcho({ base: `https://${HOST}`, version: '1.0.0', kv, host: HOST, name: 'test.mare', repo: 'a/b', skills: [], claim: c, get, inner: async (p) => { if (!shows) return { status: 404, text: '' }; const r = await N.ask(p); return { status: r.s, text: r.x }; }, now: () => t, log: (...x) => said.push(x.join(' ')), rest: () => false });
  return { dir, kv, c, e, N, calls, said, pass: (ms) => { t += ms; }, look: () => e.look(place), posts: () => calls.filter((x) => x.method === 'POST').map((x) => x.url.replace(CLAIM402.api, '')) };
}

say('way');
await proof('the hash is asked for, shown, and then looked at; the page of the worker says that the domain is confirmed, and nothing is asked a second time', async () => {
  const w = await world(); assert.equal((await w.N.ask(CLAIM402.file)).s, 404, 'nothing to show before'); const r = await w.look(); assert.equal(r.state, 'found'); assert.match(r.repair, /the domain is confirmed there/); assert.deepEqual(w.posts(), ['/claim', '/claim/verify']); assert.deepEqual(w.calls.filter((x) => x.method === 'POST').map((x) => x.body), [{ domain: HOST }, { domain: HOST }], 'the name of the domain and nothing else');
  const f = await w.N.ask(CLAIM402.file); assert.equal(f.s, 200); assert.equal(f.x, HASH); assert.match(String(f.h.get('content-type')), /^text\/plain/); w.pass(ECHO.againMs + 1); const again = await w.look(); assert.equal(again.state, 'found'); assert.match(again.detail, /confirmed since 2026-12-30, its doors wait for the list/); assert.equal(w.posts().length, 2);
  const l = await world({ listed: [{ id: 'a', url: `https://${HOST}/x402/pick`, category: 'tools/web-audit' }, { id: 'b', url: `https://other.test/${HOST}` }] }); await l.look(); l.pass(ECHO.againMs + 1); const one = await l.look(); assert.equal(one.state, 'found'); assert.match(one.detail, /1 door listed$/);
});
await proof('as long as the hash does not stand in the open the domain is not looked at', async () => { const w = await world({ shows: false }), r = await w.look(); assert.equal(r.state, 'missing'); assert.match(r.repair, /does not stand at/); assert.deepEqual(w.posts(), ['/claim']); });

say('shelf');
await proof('a confirmed domain puts its doors on the shelves they belong on, a few in one turn, a door that is listed twice under one number once, and leaves alone what stands right, what it does not know and what belongs to others', async () => {
  const L = [...Object.keys(CLAIM402.shelves).map((p, i) => ({ id: `d${i}`, url: `https://${HOST}${p}`, category: 'uncategorized' })), { id: 'd0', url: `https://${HOST}/x402/swarm`, category: 'uncategorized' }, { id: 'right', url: `https://${HOST}/x402/pick`, category: 'tools/web-audit' }, { id: 'new', url: `https://${HOST}/x402/unknown`, category: 'uncategorized' }, { id: 'theirs', url: 'https://other.test/x402/swarm', category: 'uncategorized' }, { id: '../claim/revoke', url: `https://${HOST}/x402/pick`, category: 'uncategorized' }], N = Object.keys(CLAIM402.shelves).length;
  const w = await world({ listed: L, patch: (url, b) => { const s = L.find((x) => url.endsWith(`/services/${x.id}`)); s.category = b.category; return { status: 200, j: s }; } }); await w.look(); assert.equal(w.calls.filter((x) => x.method === 'PATCH').length, 0, 'not before the domain is confirmed'); w.pass(ECHO.againMs + 1); const r = await w.look(), sent = () => w.calls.filter((x) => x.method === 'PATCH'); assert.equal(sent().length, CLAIM402.atOnce); assert.match(r.repair, new RegExp(`^${CLAIM402.atOnce} of ${N} put on their shelf`));
  w.pass(ECHO.againMs + 1); await w.look(); assert.equal(sent().length, N); w.pass(ECHO.againMs + 1); const last = await w.look(); assert.equal(sent().length, N, 'each once'); assert.equal(last.state, 'found'); assert.ok(!/shelf/.test(last.detail)); assert.deepEqual([...new Set(sent().map((x) => x.url))].sort(), Object.keys(CLAIM402.shelves).map((_, i) => `${CLAIM402.api}/services/d${i}`).sort()); for (const x of sent()) { assert.deepEqual(Object.keys(x.body).sort(), ['category', 'domain', 'verification_token']); assert.equal(x.body.domain, HOST); assert.equal(x.body.verification_token, TOKEN); assert.match(x.body.category, /^[a-z0-9-]+\/[a-z0-9-]+$/); }
  assert.ok(w.calls.filter((x) => JSON.stringify(x).includes(TOKEN)).every((x) => x.method === 'PATCH' && x.url.startsWith(`${CLAIM402.api}/services/`)), 'the token goes nowhere else'); for (const x of [JSON.stringify([...(w.kv.m || w.kv.dump?.() || [])]), JSON.stringify(await w.e.view()), JSON.stringify(await w.e.state()), w.said.join('\n')]) assert.ok(!x.includes(TOKEN));
});
await proof('a list that does not take a shelf is not asked again for that door within a week', async () => {
  const w = await world({ listed: [{ id: 'a', url: `https://${HOST}/x402/pick`, category: 'uncategorized' }], patch: () => ({ status: 403 }) }); await w.look(); w.pass(ECHO.againMs + 1); const r = await w.look(), n = () => w.calls.filter((x) => x.method === 'PATCH').length; assert.match(r.repair, /did not take the shelves \(403\)/); assert.equal(n(), 1); w.pass(ECHO.againMs + 1); await w.look(); assert.equal(n(), 1); w.pass(CLAIM402.shelfMs + 1); await w.look(); assert.equal(n(), 2);
});

say('token');
await proof('the token lies in one file only the node may read, and nowhere else', async () => {
  const w = await world(); await w.look(); const f = join(w.dir, '402index.json'); assert.equal(statSync(f).mode & 0o777, 0o600); assert.equal(JSON.parse(readFileSync(f, 'utf8')).token, TOKEN); const c = createClaim(w.dir); assert.equal(c.hash, HASH); assert.equal(c.verified, '2026-12-30T09:00:00.000Z'); assert.equal(c.token, undefined);
  const page = await w.N.ask(CLAIM402.file), all = [JSON.stringify([...(w.kv.m || w.kv.dump?.() || [])]), JSON.stringify(await w.e.view()), JSON.stringify(await w.e.state()), JSON.stringify(w.calls), w.said.join('\n'), page.x, JSON.stringify(c)]; for (const x of all) assert.ok(!x.includes(TOKEN) && !x.includes(TOKEN.slice(4)));
});

say('no');
await proof('a list that refuses or gives nonsense leaves nothing behind, and is asked once in half an hour', async () => {
  const REFUSED = /the list did not take the claim/, OTHER = /not the hash of its token/; for (const [claim, says] of [[() => ({ status: 429 }), REFUSED], [() => ({ status: 409, j: { error: 'taken' } }), REFUSED], [() => ({ status: 0 }), REFUSED], [() => ({ status: 201, j: {} }), REFUSED], [() => ({ status: 201, j: { verification_token: TOKEN, verification_hash: '<b>x</b>' } }), OTHER], [() => ({ status: 201, j: { verification_token: TOKEN, verification_hash: `sha256:${TOKEN}` } }), OTHER]]) { const w = await world({ claim }), r = await w.look(); assert.equal(r.state, 'missing'); assert.match(r.repair, says); assert.ok(!existsSync(join(w.dir, '402index.json'))); assert.equal((await w.N.ask(CLAIM402.file)).s, 404); await w.look(); assert.equal(w.posts().length, 1); w.pass(ECHO.publishMs + 1); await w.look(); assert.equal(w.posts().length, 2); }
});
await proof('a domain that is not confirmed is tried again with the same hash, and a claim that ran out is asked for anew', async () => {
  let ok = 422; const w = await world({ verify: () => ({ status: ok, j: {} }) }); assert.match((await w.look()).repair, /did not confirm the domain \(422\)/); w.pass(ECHO.publishMs + 1); await w.look(); assert.deepEqual(w.posts(), ['/claim', '/claim/verify', '/claim/verify']); w.pass(CLAIM402.keptMs); ok = 200; assert.equal((await w.look()).state, 'found'); assert.deepEqual(w.posts().slice(3), ['/claim', '/claim/verify']);
});
await finish('claim402-proof.mjs', [
  ['the token is shown in place of the hash', 'node/echo.mjs', 'k.keep({ token: t, hash: v, at', 'k.keep({ token: t, hash: t, at'],
  ['everybody on the machine reads the token', 'node/echo.mjs', 'writeFileSync(f, JSON.stringify(c), { mode: 0o600 })', 'writeFileSync(f, JSON.stringify(c), { mode: 0o644 })'],
  ['it is looked at before it stands there', 'node/echo.mjs', "if (line?.status !== 200 || line.text.trim() !== k.hash)", 'if (false)'],
  ['a confirmed domain is claimed again', 'node/echo.mjs', 'return c.claim?.verified ? { ...found(', 'return false ? { ...found('],
  ['a claim that ran out is kept', 'node/echo.mjs', '!k.hash || !(now() - Date.parse(k.at) < CLAIM402.keptMs)', '!k.hash'],
  ['whatever the list gives is shown', 'node/echo.mjs', "if (v !== createHash('sha256').update(t).digest('hex')) return", 'if (false) return'],
  ['doors of others are put on a shelf', 'node/echo.mjs', 'return new URL(s.url).hostname === h.host;', 'return Boolean(new URL(s.url).hostname);'],
  ['a number that leads elsewhere is called', 'node/echo.mjs', '&& /^[\\w-]{1,64}$/.test(String(s.id)) ', ''],
  ['a shelf that was refused is asked for at every turn', 'node/echo.mjs', '&& !(now() - Date.parse(had[s.id]) < CLAIM402.shelfMs)', ''],
  ['all doors in one turn', 'node/echo.mjs', 'bare.slice(0, CLAIM402.atOnce)', 'bare'],
  ['a door that stands right is moved', 'node/echo.mjs', 'shelf(s) && s.category !== shelf(s)', 'shelf(s)'],
  ['a claim without a token is kept', 'node/echo.mjs', "!/^[\\x21-\\x7e]{16,400}$/.test(String(t || ''))", 'false'],
]);
