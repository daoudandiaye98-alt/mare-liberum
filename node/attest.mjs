// Mare Liberum · the attesting key of the sea (Seerecht, section 6, decided 8 Dec 2026)
// The node makes its own Ed25519 key pair the first time it starts without one, in code, like the writer secret.
// No person, no session and no bot ever sees the private part: it lives in one file under the node's state directory
// (MARE_STATE, /var/lib/mare on the server) with the rights 0600, and never in the repository, the database, a log, a
// status page, a commit or an answer. Only the public key is published, as a JWK with its thumbprint as kid, at
// /.well-known/jwks.json; a copy of the public keys is kept in the database (attest:jwks) so that old attestations stay
// checkable after a move of the server. The key signs only what the rules allow: attestations of pathways, entries of
// the book of sanctions, standing certificates and the daily root of the pearl ledger. A signature says who wrote, never
// that what was written is true. MARE_ATTEST=off, or "attest" in the doors at rest of immune:policy, stops all signing;
// everything else keeps running and says "unsigned".
import { generateKeyPairSync, createPrivateKey, createPublicKey, createHash, sign as edSign, verify as edVerify } from 'node:crypto';
import { readFileSync, writeFileSync, existsSync, mkdirSync, chmodSync, statSync } from 'node:fs';
import { join } from 'node:path';

const b64u = (buf) => Buffer.from(buf).toString('base64url');
const FILE = 'attest-ed25519.pem';

// the thumbprint of an Ed25519 JWK after RFC 7638 and RFC 8037: the required members in lexical order, hashed with SHA-256
export function thumbprint(jwk) {
  return b64u(createHash('sha256').update(JSON.stringify({ crv: jwk.crv, kty: jwk.kty, x: jwk.x })).digest());
}

// the public half as a JWK, with its thumbprint as kid
function publicJwk(pub) {
  const j = pub.export({ format: 'jwk' });
  const jwk = { kty: 'OKP', crv: 'Ed25519', x: j.x };
  return { ...jwk, kid: thumbprint(jwk), use: 'sig', alg: 'EdDSA' };
}

// loadAttest({ dir, off }) -> { kid, jwk, sign(bytes) -> base64url | null, verify, file, mode }
// dir is the node's state directory. Without one (a serverless instance, a laptop) the node signs nothing, because a key
// that is new at every start would sign roots nobody can check later; proofs ask for a key in memory with memory: true.
// A key file that others may read is refused: the sea signs nothing rather than sign with a key that leaked.
// name (since 3.272): the file of another key of this node, made and guarded in the same way (node/nexus.mjs)
export function loadAttest({ dir = process.env.MARE_STATE, off = process.env.MARE_ATTEST === 'off', memory = false, log = () => {}, name = FILE } = {}) {
  let priv = null, file = null, mode = 'memory';
  if (dir) {
    file = join(dir, name);
    try {
      if (existsSync(file)) {
        const rights = statSync(file).mode & 0o777;
        if (rights & 0o077) { log('mare_attest', `the key file may be read by others (${rights.toString(8)}): nothing is signed`); return dead(file, 'open-rights'); }
        priv = createPrivateKey(readFileSync(file));
        mode = 'file';
      } else {
        mkdirSync(dir, { recursive: true });
        const { privateKey } = generateKeyPairSync('ed25519');
        writeFileSync(file, privateKey.export({ format: 'pem', type: 'pkcs8' }), { mode: 0o600, flag: 'wx' });
        chmodSync(file, 0o600);
        priv = privateKey;
        mode = 'file';
        log('mare_attest', 'a new attesting key was made on this node');
      }
    } catch (e) { log('mare_attest', `the key could not be read or made: ${String(e?.code || e?.message || e).slice(0, 80)}`); return dead(file, 'unreadable'); }
  } else if (memory) {
    priv = generateKeyPairSync('ed25519').privateKey;
  } else return dead(null, 'no-state');
  const pub = createPublicKey(priv), jwk = publicJwk(pub);
  return {
    kid: jwk.kid, jwk, file, mode, off,
    // the signature of exactly these bytes, or null when signing is switched off
    sign(bytes) { if (off) return null; return b64u(edSign(null, Buffer.from(bytes), priv)); },
    verify: (bytes, sig) => verifyWith(jwk, bytes, sig),
  };
}

// a node that cannot sign says so and goes on with everything else
function dead(file, why) {
  return { kid: null, jwk: null, file, mode: why, off: true, sign: () => null, verify: () => false };
}

// does this signature hold for these bytes under this public JWK? (anyone can check with the published key)
export function verifyWith(jwk, bytes, sig) {
  try {
    if (!jwk?.x || !sig) return false;
    const key = createPublicKey({ key: { kty: 'OKP', crv: 'Ed25519', x: jwk.x }, format: 'jwk' });
    return edVerify(null, Buffer.from(bytes), key, Buffer.from(String(sig), 'base64url'));
  } catch { return false; }
}

// the published key set: the key in use and the retired ones kept in the database, never a private member
export function jwksOf(attest, kept = []) {
  const keys = [];
  if (attest?.jwk) keys.push({ ...attest.jwk });
  for (const k of Array.isArray(kept) ? kept : []) if (k?.kid && k.kid !== attest?.jwk?.kid && k.x && !k.d) keys.push({ kty: 'OKP', crv: 'Ed25519', x: k.x, kid: k.kid, use: 'sig', alg: 'EdDSA', retired: k.retired || undefined });
  return { keys };
}
