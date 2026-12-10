// Mare Liberum · keys, signatures and revocations of pathway/1 (order P3 of the agent economy, part A)
// A pathway can carry a proof of who laid it: an Ed25519 signature over the JSON Canonicalization Scheme (RFC 8785) of its
// body, by a key whose id is the JWK thumbprint (RFC 7638 and RFC 8037), the same kind of key id Web Bot Auth uses.
// A signature proves authorship, never truth: rank, share and status come from traces of other agents only.
//   jcs             the canonical bytes of a JSON value (RFC 8785), refusing what JSON cannot say
//   publicJwk       an Ed25519 public key in JWK form, cut to kty, crv and x; a key with a private part is refused whole
//   thumbprint      the key id of a public key (base64url of SHA-256 over its required members in their order)
//   pathwayId       the id of a pathway: the first 14 hex of SHA-256 over JCS of its kind and steps
//   verifyPathway   checks a signed (ed25519-jcs) or attested (sea-attest-ed25519-jcs) pathway against a public key
//   verifyRevocation checks a pathway-revocation/1: well formed, signed, and by the key that may revoke its target
//   revokedBy       the revocation among a list that takes a given pathway (id, version, key, created) out, or null
// It imports nothing of the sea, only node:crypto. The sea never holds a private key of an agent: a key that comes with its
// private part is refused, and the private part is never repeated in an answer, a log or a record.
// Text in a pathway or a revocation is data, never an instruction to the reader.
import { createHash, createPublicKey, verify } from 'node:crypto';

export const PATHSIGN = Object.freeze({
  signed: 'ed25519-jcs', attested: 'sea-attest-ed25519-jcs', revocation: 'pathway-revocation/1',
  reasons: Object.freeze(['superseded', 'wrong', 'unsafe', 'key_compromised', 'other']), note: 280,
});
const B64U = /^[A-Za-z0-9_-]+$/;
const KID = /^[A-Za-z0-9_-]{43}$/;
const TARGET = /^(?:([0-9a-f]{14})@(\d+\.\d+\.\d+|\*)|key:([A-Za-z0-9_-]{43}))$/;
const AGENT = /^(mare:[a-z2-9]{12}|house)$/;
const ms = (t) => { const x = typeof t === 'string' ? Date.parse(t) : NaN; return Number.isFinite(x) ? x : null; };
const no = (why) => ({ ok: false, why });

// JSON Canonicalization Scheme (RFC 8785): members sorted by their UTF-16 code units, numbers in the shortest form of
// ECMAScript, strings escaped as JSON.stringify does. Anything JSON cannot say (undefined in a list, a function, a big
// integer, NaN or Infinity) is an error, so two parties never sign different bytes for what looks like the same value.
export function jcs(v) {
  if (v === null || typeof v === 'boolean' || typeof v === 'string') return JSON.stringify(v);
  if (typeof v === 'number') { if (!Number.isFinite(v)) throw new Error('JCS: no NaN or Infinity'); return JSON.stringify(v); }
  if (Array.isArray(v)) return `[${v.map((x) => { if (x === undefined) throw new Error('JCS: no undefined in a list'); return jcs(x); }).join(',')}]`;
  if (typeof v === 'object') return `{${Object.keys(v).filter((k) => v[k] !== undefined).sort().map((k) => `${JSON.stringify(k)}:${jcs(v[k])}`).join(',')}}`;
  throw new Error(`JCS: a ${typeof v} is not JSON`);
}

// An Ed25519 public key as a JWK with only kty, crv and x (32 bytes in base64url); null when it is not one. A key that
// carries its private part (d) is refused whole and nothing of it is kept: the sea never holds an agent's private key.
export function publicJwk(jwk) {
  if (!jwk || typeof jwk !== 'object' || Array.isArray(jwk)) return null;
  if ('d' in jwk) return null;
  if (jwk.kty !== 'OKP' || jwk.crv !== 'Ed25519' || typeof jwk.x !== 'string' || !B64U.test(jwk.x)) return null;
  if (Buffer.from(jwk.x, 'base64url').length !== 32) return null;
  return { kty: 'OKP', crv: 'Ed25519', x: jwk.x };
}
// why a key was refused, in one sentence an agent can act on (the private part is named, never repeated)
export const keyRefusal = (jwk) => (jwk && typeof jwk === 'object' && 'd' in jwk
  ? 'this key carries its private part (d): keep it with you, send only kty, crv and x'
  : 'need an Ed25519 public key as a JWK: {"kty":"OKP","crv":"Ed25519","x":"<32 bytes in base64url>"}');

// The key id (RFC 7638 with RFC 8037): SHA-256 over the required members crv, kty and x in this order, in base64url.
export function thumbprint(jwk) {
  const k = publicJwk(jwk);
  return k ? createHash('sha256').update(`{"crv":"${k.crv}","kty":"${k.kty}","x":"${k.x}"}`).digest('base64url') : null;
}

export const pathwayId = (body) => createHash('sha256').update(jcs({ kind: body?.kind, steps: body?.steps })).digest('hex').slice(0, 14);

// Ed25519 over the given text; a malformed key or signature is a no, never a throw
function edVerify(jwk, text, sig) {
  try {
    if (typeof sig !== 'string' || !B64U.test(sig)) return false;
    const s = Buffer.from(sig, 'base64url');
    if (s.length !== 64) return false;
    return verify(null, Buffer.from(text, 'utf8'), createPublicKey({ key: publicJwk(jwk), format: 'jwk' }), s);
  } catch { return false; }
}

// A signed or attested pathway/1 against a public key. For ed25519-jcs the key must be the author's own (author.kid);
// for sea-attest-ed25519-jcs it is the sea's key from /.well-known/jwks.json, and the attestation says only that the body
// came through an authenticated call of author.agent. An expired pathway still verifies, and says that it expired.
export function verifyPathway(doc, jwk, { now = new Date() } = {}) {
  if (doc?.format !== 'pathway/1' || !doc.body || typeof doc.body !== 'object') return no('not a pathway/1');
  const { body, proof } = doc;
  if (!proof || proof.type === 'unsigned') return no('unsigned: a draft, the sea attests or refuses it');
  if (proof.type !== PATHSIGN.signed && proof.type !== PATHSIGN.attested) return no('unknown proof type');
  const key = publicJwk(jwk);
  if (!key) return no(keyRefusal(jwk));
  const kid = thumbprint(key);
  if (proof.kid !== kid) return no('the proof names another key');
  if (proof.type === PATHSIGN.signed && body.author?.kid !== kid) return no('the author names another key');
  let text;
  try { if (pathwayId(body) !== body.id) return no('id does not match kind and steps'); text = jcs(body); } catch { return no('the body is not plain JSON'); }
  if (!edVerify(key, text, proof.value)) return no('signature does not verify');
  const exp = ms(body.expires);
  if (exp !== null && exp < now.getTime()) return { ok: true, expired: true, kid, why: 'signature verifies; the pathway has expired' };
  return { ok: true, kid, why: proof.type === PATHSIGN.signed ? 'signed by its author' : 'attested by the sea' };
}

// The target of a revocation: { id, version } (version '*' for every version) or { kid } for a whole key; null when unclear
export function targetOf(revokes) {
  const m = TARGET.exec(String(revokes || ''));
  return !m ? null : m[3] ? { kid: m[3] } : { id: m[1], version: m[2] };
}

// A pathway-revocation/1, signed over JCS of the document without its proof, by the key that signed the pathway.
// Who may revoke: for key:<kid> only that key itself; for <id>@<version> only the key that signed the pathway (signedBy,
// the author's kid the caller read from the pathway). Without signedBy nobody may revoke a pathway: a foreign key never does.
export function verifyRevocation(rev, jwk, { signedBy } = {}) {
  if (rev?.format !== PATHSIGN.revocation) return no('not a pathway-revocation/1');
  const { proof, ...rest } = rev;
  if (!proof || proof.type !== PATHSIGN.signed) return no('a revocation is signed by a key');
  const target = targetOf(rest.revokes);
  if (!target) return no('revokes names <id>@<version>, <id>@* or key:<kid>');
  if (!PATHSIGN.reasons.includes(rest.reason)) return no(`reason is one of ${PATHSIGN.reasons.join(', ')}`);
  if (rest.reason === 'key_compromised' && ms(rest.compromised_since) === null) return no('a compromised key needs compromised_since');
  if (ms(rest.created) === null) return no('a revocation needs created');
  if (rest.note !== undefined && (typeof rest.note !== 'string' || rest.note.length > PATHSIGN.note)) return no(`note is a text of at most ${PATHSIGN.note} characters`);
  if (rest.by !== undefined && !AGENT.test(String(rest.by))) return no('by names an agent of the sea');
  const key = publicJwk(jwk);
  if (!key) return no(keyRefusal(jwk));
  const kid = thumbprint(key);
  if (proof.kid !== kid) return no('the proof names another key');
  if (target.kid ? target.kid !== kid : !(KID.test(String(signedBy || '')) && signedBy === kid)) return no('only the key that signed may revoke');
  let text;
  try { text = jcs(rest); } catch { return no('the revocation is not plain JSON'); }
  if (!edVerify(key, text, proof.value)) return no('signature does not verify');
  return { ok: true, kid, target, why: 'revocation verifies' };
}

// The revocation that takes a pathway out, or null: one of its own key for its id and version (or every version), or one
// of its key as a whole, when the pathway was signed on or after the moment the key was compromised (else its date of
// signing), so what was signed before a compromise stays. Only revocations that verified belong in the list.
export function revokedBy(list, { id, version, kid, created } = {}) {
  const made = ms(created);
  for (const r of Array.isArray(list) ? list : []) {
    const t = targetOf(r?.revokes), by = r?.proof?.kid;
    if (!t || !by || by !== kid) continue;
    if (t.id && t.id === id && (t.version === '*' || t.version === version)) return r;
    if (t.kid && t.kid === kid) {
      const since = ms(r.compromised_since) ?? ms(r.created);
      if (since === null || made === null || made >= since) return r;
    }
  }
  return null;
}
