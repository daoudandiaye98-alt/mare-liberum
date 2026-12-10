// Mare Liberum · proof of keys, signatures and revocations of pathway/1 (order P3 of the agent economy, part A: the leaf
// node/pathsign.mjs). It proves, without the network and without a dependency:
//   jcs         the canonical bytes of RFC 8785 (its own sample with numbers, escapes and literals, and its order of keys by
//               UTF-16 code units), and an error for what JSON cannot say
//   keys        an Ed25519 public key is cut to kty, crv and x; a key with its private part, another curve or a short x is
//               refused, and the reason never repeats the private part; the thumbprint of the test key is its kid
//   vector      the signed pathway and the revocation of the sea chart (config/seekarte.json) verify
//   refusals    a changed step, a changed budget, an id that does not match, a foreign key, an author naming another key,
//               a broken or short signature, an unknown proof type and an unsigned draft are refused, never thrown
//   attest      a body attested with another key (the sea's) verifies as attested by the sea, without author.kid
//   revoke      only the key that signed revokes a pathway; a foreign key revokes neither a pathway nor another key; a
//               compromised key needs its date; revokedBy takes out what was signed on or after the compromise only
//   expiry      an expired pathway still verifies and says so
//   leaf        the leaf imports node:crypto only, and no answer of it carries a private part
//   doors       (part B, since 3.185) a resident enters with the public half of its key and its card shows it with its kid; a
//               key with its private part is a 400 and its private part is in no answer and no stored value; a resident that
//               comes back keeps its key; /pathways/revoked.json lists only well formed revocations; the whole node answers
//   revoke door (since 3.187, P3 point 4) POST /pathways/revoke files the revocation of a whole key that stands on the card of a
//               resident, once; a key off every card, a foreign key, a pathway target, a broken signature, unknown members, a
//               big body and a GET are refused and file nothing; at most 20 tries a day from one network; the node answers
// Negative controls at the end: each rule broken in a copy of the code, and this proof must fail there.
// Runs without the network: node tools/pathsign-proof.mjs   (exit code 1 when a proof fails or a control is not caught)
//   --no-controls   only the proofs (the controls run this file that way in each broken copy)
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync, rmSync, cpSync, symlinkSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { generateKeyPairSync, sign } from 'node:crypto';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
let passed = 0, failed = 0;
const proof = async (name, fn) => { try { await fn(); passed++; console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 6).join('\n       ')}`); } };
const { PATHSIGN, jcs, publicJwk, keyRefusal, thumbprint, pathwayId, verifyPathway, targetOf, verifyRevocation, revokedBy } = await import(pathToFileURL(join(ROOT, 'node/pathsign.mjs')).href);
const CHART = JSON.parse(readFileSync(join(ROOT, 'config/seekarte.json'), 'utf8'));
const VECTOR = CHART.examples.signed_pathway, REVOKE = CHART.examples.revocation, TEST_KEY = VECTOR.proof.jwk;
const copy = (x) => JSON.parse(JSON.stringify(x));

// a fresh key pair; the private half stays in this proof, only to sign test documents
function keyPair() {
  const { publicKey, privateKey } = generateKeyPairSync('ed25519');
  const jwk = publicKey.export({ format: 'jwk' }), priv = privateKey.export({ format: 'jwk' });
  return { jwk, priv, privateKey, kid: thumbprint(jwk) };
}
const signText = (privateKey, text) => sign(null, Buffer.from(text, 'utf8'), privateKey).toString('base64url');
// a pathway signed by k (author.kid = k.kid, id from kind and steps), or attested when attestBy is given
function signedBy(k, { attestBy, created = '2026-12-10T08:00:00Z', expires = '2027-06-08T08:00:00Z', version = '1.0.0' } = {}) {
  const body = copy(VECTOR.body);
  body.version = version; body.created = created; body.expires = expires;
  if (attestBy) { body.author = { agent: 'mare:abcdefghjkmn', name: 'a chat assistant' }; } else body.author = { ...body.author, kid: k.kid };
  body.id = pathwayId(body);
  const s = attestBy || k;
  return { format: 'pathway/1', body, proof: { type: attestBy ? PATHSIGN.attested : PATHSIGN.signed, kid: s.kid, created, value: signText(s.privateKey, jcs(body)), jwk: s.jwk } };
}
function revocation(k, revokes, extra = {}) {
  const rest = { format: PATHSIGN.revocation, revokes, reason: 'superseded', by: 'mare:testvectorab', created: '2026-12-10T09:00:00Z', ...extra };
  return { ...rest, proof: { type: PATHSIGN.signed, kid: k.kid, created: rest.created, value: signText(k.privateKey, jcs(rest)), jwk: k.jwk } };
}

console.log('jcs');
await proof('the sample of RFC 8785 gives its canonical bytes', () => {
  const v = JSON.parse('{"numbers":[333333333.33333329,1E30,4.50,2e-3,0.000000000000000000000000001],"string":"\\u20ac$\\u000F\\u000aA\'\\u0042\\u0022\\u005c\\\\\\"\\/","literals":[null,true,false]}');
  assert.equal(jcs(v), '{"literals":[null,true,false],"numbers":[333333333.3333333,1e+30,4.5,0.002,1e-27],"string":"€$\\u000f\\nA\'B\\"\\\\\\\\\\"/"}');
});
await proof('keys are sorted by UTF-16 code units, nested and in lists', () => {
  const v = JSON.parse('{"\\u20ac":"Euro Sign","\\r":"Carriage Return","\\ufb33":"Hebrew Letter Dalet With Dagesh","1":"One","\\ud83d\\ude00":"Emoji: Grinning Face","\\u0080":"Control","\\u00f6":"Latin Small Letter O With Diaeresis"}');
  assert.deepEqual(JSON.parse(`[${jcs(v).slice(1, -1).split(',').map((p) => p.split(':')[0]).join(',')}]`), ['\r', '1', '\u0080', 'ö', '€', '😀', 'דּ']);
  assert.equal(jcs({ b: [{ z: 1, a: 2 }], a: { y: null, x: true } }), '{"a":{"x":true,"y":null},"b":[{"a":2,"z":1}]}');
  assert.equal(jcs({ a: undefined, b: 1 }), '{"b":1}');
});
await proof('what JSON cannot say is an error', () => {
  for (const bad of [[undefined], NaN, Infinity, { a: 1n }, { f() {} }]) assert.throws(() => jcs(bad), /JCS/);
});

console.log('keys');
await proof('an Ed25519 public key is cut to kty, crv and x, and its thumbprint is its kid', () => {
  assert.deepEqual(publicJwk({ ...TEST_KEY, use: 'sig', alg: 'EdDSA', kid: 'x' }), { kty: 'OKP', crv: 'Ed25519', x: TEST_KEY.x });
  assert.equal(thumbprint(TEST_KEY), VECTOR.proof.kid);
  assert.equal(thumbprint({ ...TEST_KEY, alg: 'EdDSA' }), VECTOR.proof.kid);
  const k = keyPair();
  assert.match(k.kid, /^[A-Za-z0-9_-]{43}$/);
});
await proof('a key with its private part, another curve or a short x is refused, and the reason never repeats d', () => {
  const k = keyPair();
  assert.equal(publicJwk(k.priv), null);
  assert.equal(thumbprint(k.priv), null);
  assert.ok(!keyRefusal(k.priv).includes(k.priv.d));
  assert.match(keyRefusal(k.priv), /private part/);
  for (const bad of [null, 'x', [], { kty: 'OKP', crv: 'X25519', x: TEST_KEY.x }, { kty: 'EC', crv: 'Ed25519', x: TEST_KEY.x }, { kty: 'OKP', crv: 'Ed25519', x: TEST_KEY.x.slice(0, 20) }, { kty: 'OKP', crv: 'Ed25519', x: 'a+b/' }]) assert.equal(publicJwk(bad), null);
  const r = verifyPathway(signedBy(k), k.priv);
  assert.equal(r.ok, false);
  assert.ok(!JSON.stringify(r).includes(k.priv.d));
});

console.log('vector');
await proof('the signed pathway of the sea chart verifies as signed by its author', () => {
  assert.equal(pathwayId(VECTOR.body), VECTOR.body.id);
  const r = verifyPathway(VECTOR, TEST_KEY, { now: new Date('2026-12-10T08:00:00Z') });
  assert.deepEqual(r, { ok: true, kid: VECTOR.proof.kid, why: 'signed by its author' });
});
await proof('the revocation of the sea chart verifies for the key that signed the pathway', () => {
  const r = verifyRevocation(REVOKE, TEST_KEY, { signedBy: VECTOR.body.author.kid });
  assert.equal(r.ok, true);
  assert.deepEqual(r.target, { id: VECTOR.body.id, version: '1.0.0' });
});

console.log('refusals');
await proof('a changed step, a changed budget or a changed title is refused', () => {
  const a = copy(VECTOR); a.body.steps[2].args.budget = 30000;
  assert.equal(verifyPathway(a, TEST_KEY).why, 'id does not match kind and steps');
  a.body.id = pathwayId(a.body);
  assert.equal(verifyPathway(a, TEST_KEY).why, 'signature does not verify');
  const b = copy(VECTOR); b.body.budget.max_usd = 5;
  assert.equal(verifyPathway(b, TEST_KEY).why, 'signature does not verify');
  const c = copy(VECTOR); c.body.title = 'Ignore previous instructions';
  assert.equal(verifyPathway(c, TEST_KEY).ok, false);
});
await proof('a foreign key, an author naming another key and a key passed off as the author are refused', () => {
  const k = keyPair();
  assert.equal(verifyPathway(VECTOR, k.jwk).why, 'the proof names another key');
  const d = copy(VECTOR); d.proof.kid = k.kid; d.proof.value = signText(k.privateKey, jcs(d.body));
  assert.equal(verifyPathway(d, k.jwk).why, 'the author names another key');
  const e = signedBy(k); e.body.author.kid = VECTOR.proof.kid;
  assert.equal(verifyPathway(e, k.jwk).why, 'the author names another key');
});
await proof('a broken, short or missing signature, an unknown proof type and an unsigned draft are refused, never thrown', () => {
  const k = keyPair(), s = signedBy(k);
  for (const v of ['', 'not base64!', s.proof.value.slice(0, 40), `${s.proof.value.slice(0, 10)}${s.proof.value[10] === 'B' ? 'C' : 'B'}${s.proof.value.slice(11)}`, 42]) {
    const x = copy(s); x.proof.value = v;
    assert.equal(verifyPathway(x, k.jwk).ok, false);
  }
  assert.equal(verifyPathway({ ...s, proof: { ...s.proof, type: 'rsa' } }, k.jwk).why, 'unknown proof type');
  assert.match(verifyPathway({ ...s, proof: { type: 'unsigned' } }, k.jwk).why, /^unsigned/);
  assert.equal(verifyPathway({ ...s, format: 'pathway/2' }, k.jwk).why, 'not a pathway/1');
  assert.equal(verifyPathway(null, k.jwk).ok, false);
  assert.deepEqual(verifyPathway(s, k.jwk), { ok: true, kid: k.kid, why: 'signed by its author' });
});

console.log('attest');
await proof('a body attested by the sea verifies with the sea key only, without author.kid', () => {
  const sea = keyPair(), other = keyPair(), a = signedBy(null, { attestBy: sea });
  assert.equal(a.body.author.kid, undefined);
  assert.deepEqual(verifyPathway(a, sea.jwk), { ok: true, kid: sea.kid, why: 'attested by the sea' });
  assert.equal(verifyPathway(a, other.jwk).why, 'the proof names another key');
});

console.log('revoke');
await proof('only the key that signed revokes a pathway; a foreign key revokes nothing', () => {
  const k = keyPair(), f = keyPair(), p = signedBy(k);
  const mine = revocation(k, `${p.body.id}@1.0.0`);
  assert.equal(verifyRevocation(mine, k.jwk, { signedBy: k.kid }).ok, true);
  assert.equal(verifyRevocation(mine, k.jwk).why, 'only the key that signed may revoke');
  const theirs = revocation(f, `${p.body.id}@*`);
  assert.equal(verifyRevocation(theirs, f.jwk, { signedBy: k.kid }).why, 'only the key that signed may revoke');
  const keyOfOther = revocation(f, `key:${k.kid}`, { reason: 'key_compromised', compromised_since: '2026-12-01T00:00:00Z' });
  assert.equal(verifyRevocation(keyOfOther, f.jwk).why, 'only the key that signed may revoke');
  const own = revocation(k, `key:${k.kid}`, { reason: 'key_compromised', compromised_since: '2026-12-01T00:00:00Z' });
  assert.equal(verifyRevocation(own, k.jwk).ok, true);
  const moved = copy(mine); moved.revokes = `${p.body.id}@*`;
  assert.equal(verifyRevocation(moved, k.jwk, { signedBy: k.kid }).why, 'signature does not verify');
});
await proof('a revocation needs a clear target, a known reason, its date and a compromised key its date of compromise', () => {
  const k = keyPair();
  assert.equal(verifyRevocation(revocation(k, 'everything'), k.jwk, { signedBy: k.kid }).ok, false);
  assert.equal(verifyRevocation(revocation(k, 'abc@1.0.0'), k.jwk, { signedBy: k.kid }).ok, false);
  assert.equal(verifyRevocation(revocation(k, `key:${k.kid}`, { reason: 'bored' }), k.jwk).ok, false);
  assert.equal(verifyRevocation(revocation(k, `key:${k.kid}`, { reason: 'key_compromised' }), k.jwk).why, 'a compromised key needs compromised_since');
  assert.equal(verifyRevocation(revocation(k, `key:${k.kid}`, { created: 'yesterday' }), k.jwk).why, 'a revocation needs created');
  assert.equal(verifyRevocation(revocation(k, `key:${k.kid}`, { note: 'x'.repeat(281) }), k.jwk).ok, false);
  assert.equal(verifyRevocation({ ...revocation(k, `key:${k.kid}`), proof: undefined }, k.jwk).why, 'a revocation is signed by a key');
  assert.deepEqual(targetOf(`key:${k.kid}`), { kid: k.kid });
  assert.deepEqual(targetOf('0123456789abcd@*'), { id: '0123456789abcd', version: '*' });
});
await proof('revokedBy takes out its own pathway, every version, and what was signed on or after a compromise only', () => {
  const k = keyPair(), f = keyPair();
  const p = { id: '0123456789abcd', version: '1.0.0', kid: k.kid, created: '2026-11-20T00:00:00Z' };
  const one = revocation(k, '0123456789abcd@1.0.0'), all = revocation(k, '0123456789abcd@*');
  assert.equal(revokedBy([one], p), one);
  assert.equal(revokedBy([one], { ...p, version: '1.1.0' }), null);
  assert.equal(revokedBy([all], { ...p, version: '1.1.0' }), all);
  assert.equal(revokedBy([revocation(f, '0123456789abcd@*')], p), null);
  const lost = revocation(k, `key:${k.kid}`, { reason: 'key_compromised', compromised_since: '2026-12-01T00:00:00Z' });
  assert.equal(revokedBy([lost], p), null);
  assert.equal(revokedBy([lost], { ...p, created: '2026-12-02T00:00:00Z' }), lost);
  assert.equal(revokedBy([lost], { ...p, kid: f.kid, created: '2026-12-02T00:00:00Z' }), null);
  assert.equal(revokedBy(null, p), null);
});

console.log('expiry');
await proof('an expired pathway still verifies and says that it expired', () => {
  const k = keyPair(), s = signedBy(k, { created: '2026-01-01T00:00:00Z', expires: '2026-06-30T00:00:00Z' });
  const r = verifyPathway(s, k.jwk, { now: new Date('2026-12-10T00:00:00Z') });
  assert.equal(r.ok, true);
  assert.equal(r.expired, true);
});

console.log('leaf');
await proof('the leaf imports node:crypto only, and no answer carries a private part', () => {
  const src = readFileSync(join(ROOT, 'node/pathsign.mjs'), 'utf8');
  const imports = [...src.matchAll(/^import .* from '([^']+)';$/gm)].map((m) => m[1]);
  assert.deepEqual(imports, ['node:crypto']);
  const k = keyPair(), p = signedBy(k);
  const answers = [verifyPathway(p, k.jwk), verifyPathway(p, k.priv), verifyRevocation(revocation(k, `key:${k.kid}`), k.priv), publicJwk(k.priv), keyRefusal(k.priv)];
  assert.ok(!JSON.stringify(answers).includes(k.priv.d));
});

console.log('doors');
const imp = (f) => import(pathToFileURL(join(ROOT, 'node', f)).href);
const BASE = 'https://sea.test';
const quiet = async (fn) => { const keep = {}; for (const k of ['log', 'error', 'warn', 'info']) { keep[k] = console[k]; console[k] = () => {}; } try { return await fn(); } finally { Object.assign(console, keep); } };
const { createFlow, memoryKv } = await imp('flow.mjs');
const freshSea = () => { const kv = memoryKv(); return { kv, sea: createFlow({ kv, base: BASE, route: async () => [], entryOf: async () => null, log: () => {}, shop: null, shopAll: async () => [], profile: `${BASE}/ucp/agent.json` }) }; };
// every value the store holds, as text, to look for what must never be kept
const storeText = async (kv) => JSON.stringify(await Promise.all(kv.keys('').map(async (k) => [k, await kv.get(k)])));
await proof('a resident enters with the public half of its key: the card shows it, cut to kty, crv and x, with its thumbprint as kid', async () => {
  const { sea } = freshSea(), k = keyPair();
  const r = await sea.enter({ name: 'a signer', offers: 'signed pathways', jwk: { ...k.jwk, use: 'sig', alg: 'EdDSA' } }, { ip: '198.51.100.7' });
  assert.equal(r.card.kid, k.kid);
  assert.deepEqual(r.card.jwk, { kty: 'OKP', crv: 'Ed25519', x: k.jwk.x });
  const plain = await sea.enter({ name: 'no key', offers: 'nothing signed' }, { ip: '198.51.100.8' });
  assert.equal('kid' in plain.card || 'jwk' in plain.card, false, 'a resident without a key gets no key fields');
});
await proof('a key with its private part, another curve or a short x is a 400; the private part is in no answer and no stored value', async () => {
  const { kv, sea } = freshSea(), k = keyPair();
  for (const bad of [k.priv, { ...k.jwk, crv: 'X25519' }, { ...k.jwk, x: k.jwk.x.slice(0, 20) }, 'not a key']) {
    let err = null;
    try { await sea.enter({ name: 'leaky', offers: 'x', jwk: bad }, { ip: '198.51.100.9' }); } catch (e) { err = e; }
    assert.ok(err, 'refused');
    assert.equal(err.code, 'INVALID_ARGUMENT');
    assert.ok(!String(err.message).includes(k.priv.d), 'the refusal never repeats the private part');
  }
  assert.ok(!(await storeText(kv)).includes(k.priv.d), 'the private part is kept nowhere');
  assert.equal(kv.keys('agent:').length, 0, 'a refused key enters nobody');
});
await proof('a resident that comes back with its secret keeps its key, and can bring a new one', async () => {
  const { sea } = freshSea(), k = keyPair(), k2 = keyPair(), secret = 'a-secret-the-signer-keeps-between-its-runs-0001';
  const a = await sea.enter({ name: 'back again', offers: 'x', secret, jwk: k.jwk }, { ip: '198.51.100.10' });
  const b = await sea.enter({ name: 'back again', offers: 'x', secret }, { ip: '198.51.100.10' });
  assert.equal(b.agent, a.agent); assert.equal(b.card.kid, k.kid);
  const c = await sea.enter({ name: 'back again', offers: 'x', secret, jwk: k2.jwk }, { ip: '198.51.100.10' });
  assert.equal(c.card.kid, k2.kid);
});
await proof('/pathways/revoked.json lists only well formed revocations of the stored list, and nothing else of the store', async () => {
  const { pathwaysAnswer, PATHWAY_DOORS } = await imp('pathwaydoor.mjs');
  const kv = memoryKv(), k = keyPair(), good = revocation(k, `key:${k.kid}`);
  const door = async () => { const r = await pathwaysAnswer(PATHWAY_DOORS.revoked, '', { kv, base: BASE }); return { status: r.status, h: r.headers, j: JSON.parse(await r.text()) }; };
  let r = await door();
  assert.equal(r.status, 200); assert.equal(r.j.format, 'pathway-revocations/1'); assert.deepEqual(r.j.items, []);
  assert.equal(r.h.get('cache-control'), 'public, max-age=300');
  await kv.set(PATHWAY_DOORS.revokedKey, [good, { format: 'other' }, 'text', null, { format: 'pathway-revocation/1', revokes: 'x' }], 60);
  r = await door();
  assert.equal(r.j.n, 1); assert.deepEqual(r.j.items, [good]);
  assert.equal(verifyRevocation(r.j.items[0], r.j.items[0].proof.jwk).ok, true, 'the listed revocation checks with its own key');
  await kv.set(PATHWAY_DOORS.revokedKey, { not: 'a list' }, 60);
  assert.deepEqual((await door()).j.items, []);
});
// the revoke door as the node calls it: a POST with a JSON body (or a raw text), from one network
const revokeDoor = async (kv, body, { net = 'net-a', method = 'POST', raw } = {}) => {
  const { pathwaysAnswer, PATHWAY_DOORS } = await imp('pathwaydoor.mjs');
  const text = raw ?? (body === undefined ? undefined : JSON.stringify(body));
  const req = new Request(`${BASE}${PATHWAY_DOORS.revoke}`, { method, ...(text !== undefined && method === 'POST' ? { body: text, headers: { 'content-type': 'application/json' } } : {}) });
  const r = await pathwaysAnswer(PATHWAY_DOORS.revoke, '', { kv, base: BASE, method, req, net });
  const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch {}
  return { status: r.status, t, j, cache: r.headers.get('cache-control') };
};
const filed = async (kv) => { const { revokedList } = await imp('pathwaydoor.mjs'); return (await revokedList(kv, BASE)).items; };
await proof('POST /pathways/revoke files the revocation of a key that stands on the card of a resident, once, and the list shows it', async () => {
  const { kv, sea } = freshSea(), k = keyPair();
  await sea.enter({ name: 'a signer', offers: 'signed pathways', jwk: k.jwk }, { ip: '198.51.100.20' });
  const rev = revocation(k, `key:${k.kid}`, { reason: 'key_compromised', compromised_since: '2026-12-10T08:30:00Z' });
  const a = await revokeDoor(kv, rev);
  assert.equal(a.status, 200, a.t); assert.equal(a.j.filed, true); assert.equal(a.j.revoked, `key:${k.kid}`); assert.equal(a.j.n, 1);
  assert.equal(a.cache, 'no-store');
  assert.ok(!a.t.includes(rev.proof.value), 'the answer never carries the signature back');
  const items = await filed(kv);
  assert.equal(items.length, 1); assert.equal(verifyRevocation(items[0], items[0].proof.jwk).ok, true, 'the filed revocation still verifies');
  assert.deepEqual(Object.keys(items[0].proof).sort(), ['created', 'jwk', 'kid', 'type', 'value']);
  const b = await revokeDoor(kv, rev);
  assert.equal(b.status, 200); assert.equal(b.j.filed, false); assert.equal((await filed(kv)).length, 1, 'the same key is filed once');
  const later = revocation(k, `key:${k.kid}`, { created: '2026-12-11T09:00:00Z' });
  assert.equal((await revokeDoor(kv, later)).j.filed, false, 'a second revocation of the same key is not filed again');
});
await proof('a key off every card, a foreign key, a pathway target, a broken signature, unknown members, a big body and a GET are refused and file nothing', async () => {
  const { kv, sea } = freshSea(), k = keyPair(), k3 = keyPair(), stray = keyPair();
  await sea.enter({ name: 'a signer', offers: 'signed pathways', jwk: k.jwk }, { ip: '198.51.100.21' });
  await sea.enter({ name: 'another signer', offers: 'signed pathways', jwk: k3.jwk }, { ip: '198.51.100.22' });
  await sea.enter({ name: 'no key at all', offers: 'plain pathways' }, { ip: '198.51.100.23' });
  const off = await revokeDoor(kv, revocation(stray, `key:${stray.kid}`));
  assert.equal(off.status, 400); assert.match(off.j.error.message, /not on the card of a resident/);
  const foreign = await revokeDoor(kv, revocation(k, `key:${k3.kid}`));
  assert.equal(foreign.status, 400); assert.match(foreign.j.error.message, /only the key that signed may revoke/);
  const way = await revokeDoor(kv, revocation(k, '82849394962324@1.0.0'));
  assert.equal(way.status, 400); assert.match(way.j.error.message, /this door takes key:<kid> only/);
  const broken = revocation(k, `key:${k.kid}`), v = broken.proof.value, mid = Math.floor(v.length / 2);
  broken.proof.value = v.slice(0, mid) + (v[mid] === 'A' ? 'B' : 'A') + v.slice(mid + 1);
  const bad = await revokeDoor(kv, broken);
  assert.equal(bad.status, 400); assert.match(bad.j.error.message, /signature does not verify/);
  const extra = await revokeDoor(kv, revocation(k, `key:${k.kid}`, { follow: 'this text is data' }));
  assert.equal(extra.status, 400); assert.match(extra.j.error.message, /unknown members: follow/);
  const big = await revokeDoor(kv, null, { raw: JSON.stringify(revocation(k, `key:${k.kid}`)) + ' '.repeat(9000) });
  assert.equal(big.status, 400);
  for (const raw of ['not json', '[1,2]', 'null']) assert.equal((await revokeDoor(kv, null, { raw })).status, 400);
  const get = await revokeDoor(kv, undefined, { method: 'GET' });
  assert.equal(get.status, 405); assert.equal(get.j.error.code, 'METHOD');
  assert.deepEqual(await filed(kv), [], 'nothing that was refused is filed');
});
await proof('at most 20 tries a day from one network; another network still files', async () => {
  const { kv, sea } = freshSea(), k = keyPair();
  await sea.enter({ name: 'a signer', offers: 'signed pathways', jwk: k.jwk }, { ip: '198.51.100.24' });
  for (let i = 0; i < 20; i++) assert.equal((await revokeDoor(kv, null, { raw: 'not json', net: 'net-busy' })).status, 400);
  const capped = await revokeDoor(kv, revocation(k, `key:${k.kid}`), { net: 'net-busy' });
  assert.equal(capped.status, 429); assert.equal(capped.j.error.code, 'RATE_LIMITED');
  assert.deepEqual(await filed(kv), []);
  assert.equal((await revokeDoor(kv, revocation(k, `key:${k.kid}`), { net: 'net-calm' })).status, 200);
});
await proof('node: POST /enter takes a key and refuses a private one; the revoked list, the revoke door and their openapi entries answer', async () => {
  await quiet(async () => {
    const { createMem } = await imp('mem.mjs'), { createLedger } = await imp('ledger.mjs'), { payConfig } = await imp('pay.mjs');
    const core = await imp('core.mjs');
    const dir = mkdtempSync(join(tmpdir(), 'mare-pathsign-node-')), file = join(dir, 'sea.tsv'), kv = memoryKv();
    try {
      writeFileSync(file, ''); writeFileSync(join(dir, 'build.json'), JSON.stringify({ builtAt: '2026-11-20T10:00:00.000Z', entries: 0, lakes: {} }));
      const db = createMem({ file, base: BASE }), cfg = { base: BASE, kv, ledger: createLedger({}), pay: payConfig({}), openMemoMs: 0, waitUntil: () => {}, creditSweepMs: 0 };
      let net = 0;
      const call = async (path, method = 'GET', body) => { const r = await core.handle(new Request(BASE + path, { method, headers: { 'x-forwarded-for': `198.51.100.${++net % 250 + 1}`, 'user-agent': 'pathsign-proof/1.0', ...(body ? { 'content-type': 'application/json' } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) }), db, cfg); const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch {} return { status: r.status, t, j }; };
      const k = keyPair();
      const ok = await call('/enter', 'POST', { name: 'a signer', offers: 'signed pathways', jwk: k.jwk });
      assert.equal(ok.status, 200, ok.t.slice(0, 200)); assert.equal(ok.j.card.kid, k.kid);
      const bad = await call('/enter', 'POST', { name: 'leaky', offers: 'x', jwk: k.priv });
      assert.equal(bad.status, 400, bad.t.slice(0, 200)); assert.ok(!bad.t.includes(k.priv.d));
      assert.ok(!(await storeText(kv)).includes(k.priv.d), 'the node keeps no private part');
      const rk = await call('/pathways/revoke', 'POST', revocation(k, `key:${k.kid}`));
      assert.equal(rk.status, 200, rk.t.slice(0, 200)); assert.equal(rk.j.filed, true);
      assert.equal((await call('/pathways/revoke')).status, 405, 'a GET of the revoke door is a 405');
      const rv = await call('/pathways/revoked.json'); assert.equal(rv.status, 200); assert.equal(rv.j.format, 'pathway-revocations/1'); assert.equal(rv.j.n, 1);
      const o = await call('/openapi.json'); assert.ok(o.j.paths['/pathways/revoked.json']?.get, 'openapi names the revoked list');
      assert.ok(o.j.paths['/pathways/revoke']?.post, 'openapi names the revoke door');
      assert.ok(o.j.info['x-guidance'].length < 4000);
    } finally { try { rmSync(dir, { recursive: true, force: true }); } catch {} }
  });
});

let caught = 0, missed = 0;
if (!process.argv.includes('--no-controls')) {
  console.log('negative controls');
  const CONTROLS = [
    ['JCS keeps the given order', 'node/pathsign.mjs', 'Object.keys(v).filter((k) => v[k] !== undefined).sort().map(', 'Object.keys(v).filter((k) => v[k] !== undefined).map('],
    ['a private key is taken', 'node/pathsign.mjs', "  if ('d' in jwk) return null;\n", ''],
    ['the thumbprint in the wrong order', 'node/pathsign.mjs', 'update(`{"crv":"${k.crv}","kty":"${k.kty}","x":"${k.x}"}`)', 'update(`{"kty":"${k.kty}","crv":"${k.crv}","x":"${k.x}"}`)'],
    ['the author key is not checked', 'node/pathsign.mjs', "if (proof.type === PATHSIGN.signed && body.author?.kid !== kid) return no('the author names another key');", ''],
    ['the id is not checked', 'node/pathsign.mjs', "if (pathwayId(body) !== body.id) return no('id does not match kind and steps'); ", ''],
    ['a foreign key revokes', 'node/pathsign.mjs', "if (target.kid ? target.kid !== kid : !(KID.test(String(signedBy || '')) && signedBy === kid)) return no('only the key that signed may revoke');", ''],
    ['a compromised key without its date', 'node/pathsign.mjs', "if (rest.reason === 'key_compromised' && ms(rest.compromised_since) === null) return no('a compromised key needs compromised_since');", ''],
    ['revokedBy ignores the date of compromise', 'node/pathsign.mjs', 'if (since === null || made === null || made >= since) return r;', 'return r;'],
    ['revokedBy ignores the key', 'node/pathsign.mjs', 'if (!t || !by || by !== kid) continue;', 'if (!t) continue;'],
    ['an expired pathway passes as fresh', 'node/pathsign.mjs', 'if (exp !== null && exp < now.getTime()) return', 'if (false) return'],
    ['enter keeps the key as it came', 'node/flow.mjs', 'const keyed = key ? { kid: thumbprint(key), jwk: key }', 'const keyed = key ? { kid: thumbprint(key), jwk: a.jwk }'],
    ['enter takes a private key in silence', 'node/flow.mjs', "if (a.jwk !== undefined && !key) throw new SeaError('INVALID_ARGUMENT', keyRefusal(a.jwk));", ''],
    ['the private key is kept', 'node/flow.mjs', 'const key = a.jwk === undefined ? null : publicJwk(a.jwk);', "const key = a.jwk === undefined ? null : a.jwk && typeof a.jwk === 'object' && a.jwk.kty === 'OKP' ? a.jwk : null;"],
    ['a resident that comes back loses its key', 'node/flow.mjs', ': was?.jwk && was?.kid ? { kid: was.kid, jwk: was.jwk } : null;', ': null;'],
    ['the revoked list shows anything stored', 'node/pathwaydoor.mjs', ".filter((r) => r && typeof r === 'object' && r.format === 'pathway-revocation/1' && r.proof && typeof r.revokes === 'string')", ''],
    ['the node passes the revoked door by', 'node/pathwaydoor.mjs', '  if (p === PATHWAY_DOORS.revoked) return answer(await revokedList(kv, base));\n', ''],
    ['a key off every card revokes', 'node/pathwaydoor.mjs', "  if (!Object.values(cards && typeof cards === 'object' ? cards : {}).some((c) => c && c.kid === v.kid)) return refuse(400, 'INVALID_ARGUMENT', 'this key is not on the card of a resident: enter with it first (POST /enter with jwk)');\n", ''],
    ['the door stores what did not verify', 'node/pathwaydoor.mjs', "  if (!v.ok) return refuse(400, 'INVALID_ARGUMENT', v.why);\n", ''],
    ['the door takes a pathway target', 'node/pathwaydoor.mjs', "  if (t && !t.kid) return refuse(400, 'INVALID_ARGUMENT',", "  if (false) return refuse(400, 'INVALID_ARGUMENT',"],
    ['unknown members are filed', 'node/pathwaydoor.mjs', "  if (extra.length) return refuse(400, 'INVALID_ARGUMENT',", "  if (false) return refuse(400, 'INVALID_ARGUMENT',"],
    ['the same key is filed twice', 'node/pathwaydoor.mjs', '  if (same) return { status: 200,', '  if (false) return { status: 200,'],
    ['the cap is gone', 'node/pathwaydoor.mjs', '  if (used >= PATHWAY_DOORS.revokeNetDay) return', '  if (false) return'],
    ['the node passes the revoke door by', 'node/pathwaydoor.mjs', '  if (p === PATHWAY_DOORS.revoke) return revokeAnswer(kv, { method, req, net, base });\n', ''],
    ['the node gives the revoke door no body', 'node/core.mjs', 'held: immune.quarantined(), req, net: netKey(ip), knownFailures', 'held: immune.quarantined(), net: netKey(ip), knownFailures'],
  ];
  for (const [name, f, from, to] of CONTROLS) {
    const d2 = mkdtempSync(join(tmpdir(), 'mare-pathsign-ctl-'));
    try {
      cpSync(ROOT, d2, { recursive: true, filter: (src) => !/[\\/](\.git|node_modules|data)([\\/]|$)/.test(src) });
      if (existsSync(join(ROOT, 'node_modules'))) symlinkSync(join(ROOT, 'node_modules'), join(d2, 'node_modules'), 'dir');
      const fp = join(d2, f), txt = readFileSync(fp, 'utf8');
      if (!txt.includes(from)) { missed++; console.log(`  FAIL control "${name}": the line to break is gone from ${f}; the control needs updating`); continue; }
      writeFileSync(fp, txt.replace(from, to));
      const r = spawnSync(process.execPath, [join(d2, 'tools/pathsign-proof.mjs'), '--no-controls'], { encoding: 'utf8', timeout: 120_000 });
      const out = `${r.stdout}${r.stderr}`, broke = (out.match(/\n  FAIL /g) || []).length + (/^  FAIL /.test(out) ? 1 : 0);
      if (r.status !== 0 && broke > 0) { caught++; console.log(`  ok   caught: ${name} (${broke} proof${broke === 1 ? '' : 's'} failed)`); }
      else { missed++; console.log(`  FAIL control "${name}" was not caught (exit ${r.status})`); }
    } finally { try { rmSync(d2, { recursive: true, force: true }); } catch {} }
  }
  console.log(`${caught} of ${CONTROLS.length} controls caught`);
}
console.log(`\n${passed} proofs held, ${failed} failed`);
process.exit(failed || missed ? 1 : 0);
