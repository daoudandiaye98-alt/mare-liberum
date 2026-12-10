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
