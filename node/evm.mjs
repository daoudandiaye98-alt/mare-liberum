// Mare Liberum · the few pieces of Ethereum the sea needs to pay out on Base, without any package:
// keccak-256, secp256k1 signatures (RFC 6979, low s), addresses with their checksum, RLP, a signed EIP-1559 transaction,
// the call data of an ERC-20 transfer, and a small JSON-RPC client that tries a second provider when the first refuses.
// Checked against known vectors and a reference library in tools/payout-proof.mjs.
import { createHmac, createHash } from 'node:crypto';

// ---------------------------------------------------------------- keccak-256 (the original Keccak padding, not SHA3-256)
const RC = [0x0000000000000001n, 0x0000000000008082n, 0x800000000000808an, 0x8000000080008000n, 0x000000000000808bn, 0x0000000080000001n, 0x8000000080008081n, 0x8000000000008009n, 0x000000000000008an, 0x0000000000000088n, 0x0000000080008009n, 0x000000008000000an, 0x000000008000808bn, 0x800000000000008bn, 0x8000000000008089n, 0x8000000000008003n, 0x8000000000008002n, 0x8000000000000080n, 0x000000000000800an, 0x800000008000000an, 0x8000000080008081n, 0x8000000000008080n, 0x0000000080000001n, 0x8000000080008008n];
const ROT = [0, 1, 62, 28, 27, 36, 44, 6, 55, 20, 3, 10, 43, 25, 39, 41, 45, 15, 21, 8, 18, 2, 61, 56, 14];
const M64 = (1n << 64n) - 1n;
const rotl = (x, n) => (n === 0 ? x : ((x << BigInt(n)) | (x >> BigInt(64 - n))) & M64);
function keccakF(s) {
  for (let r = 0; r < 24; r++) {
    const C = [0, 1, 2, 3, 4].map((x) => s[x] ^ s[x + 5] ^ s[x + 10] ^ s[x + 15] ^ s[x + 20]);
    for (let x = 0; x < 5; x++) { const D = C[(x + 4) % 5] ^ rotl(C[(x + 1) % 5], 1); for (let y = 0; y < 25; y += 5) s[x + y] ^= D; }
    const B = new Array(25);
    for (let x = 0; x < 5; x++) for (let y = 0; y < 5; y++) B[y + 5 * ((2 * x + 3 * y) % 5)] = rotl(s[x + 5 * y], ROT[x + 5 * y]);
    for (let x = 0; x < 5; x++) for (let y = 0; y < 5; y++) s[x + 5 * y] = B[x + 5 * y] ^ (~B[((x + 1) % 5) + 5 * y] & M64 & B[((x + 2) % 5) + 5 * y]);
    s[0] ^= RC[r];
  }
}
export function keccak256(data) {
  const msg = typeof data === 'string' ? Buffer.from(data, 'utf8') : Buffer.from(data), rate = 136;
  const padded = Buffer.alloc(Math.ceil((msg.length + 1) / rate) * rate); msg.copy(padded); padded[msg.length] ^= 0x01; padded[padded.length - 1] ^= 0x80;
  const s = new Array(25).fill(0n);
  for (let off = 0; off < padded.length; off += rate) { for (let i = 0; i < rate / 8; i++) s[i] ^= padded.readBigUInt64LE(off + i * 8); keccakF(s); }
  const out = Buffer.alloc(32); for (let i = 0; i < 4; i++) out.writeBigUInt64LE(s[i], i * 8);
  return out;
}

// ---------------------------------------------------------------- secp256k1
const P = 0xfffffffffffffffffffffffffffffffffffffffffffffffffffffffefffffc2fn;
const N = 0xfffffffffffffffffffffffffffffffebaaedce6af48a03bbfd25e8cd0364141n;
const G = [0x79be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798n, 0x483ada7726a3c4655da4fbfc0e1108a8fd17b448a68554199c47d08ffb10d4b8n];
const mod = (a, m = P) => { const r = a % m; return r >= 0n ? r : r + m; };
function inv(a, m = P) { let [lo, hi, x0, x1] = [mod(a, m), m, 1n, 0n]; while (lo > 1n) { const q = hi / lo; [lo, hi] = [hi - q * lo, lo]; [x0, x1] = [x1 - q * x0, x0]; } return mod(x0, m); }
// points in Jacobian form: one inverse per scalar multiplication, not one per step
function jDouble([X, Y, Z]) { if (Y === 0n) return [0n, 1n, 0n]; const S = mod(4n * X * Y * Y), M = mod(3n * X * X), X3 = mod(M * M - 2n * S), Y3 = mod(M * (S - X3) - 8n * Y ** 4n), Z3 = mod(2n * Y * Z); return [X3, Y3, Z3]; }
function jAdd(p, q) {
  if (p[2] === 0n) return q; if (q[2] === 0n) return p;
  const [X1, Y1, Z1] = p, [X2, Y2, Z2] = q, Z1Z1 = mod(Z1 * Z1), Z2Z2 = mod(Z2 * Z2), U1 = mod(X1 * Z2Z2), U2 = mod(X2 * Z1Z1), S1 = mod(Y1 * Z2 * Z2Z2), S2 = mod(Y2 * Z1 * Z1Z1);
  if (U1 === U2) return S1 === S2 ? jDouble(p) : [0n, 1n, 0n];
  const H = mod(U2 - U1), R = mod(S2 - S1), HH = mod(H * H), HHH = mod(H * HH), V = mod(U1 * HH), X3 = mod(R * R - HHH - 2n * V), Y3 = mod(R * (V - X3) - S1 * HHH), Z3 = mod(H * Z1 * Z2);
  return [X3, Y3, Z3];
}
function mul(k, [x, y] = G) { let R = [0n, 1n, 0n], Q = [x, y, 1n]; while (k > 0n) { if (k & 1n) R = jAdd(R, Q); Q = jDouble(Q); k >>= 1n; } if (R[2] === 0n) return null; const zi = inv(R[2]), zi2 = mod(zi * zi); return [mod(R[0] * zi2), mod(R[1] * zi2 * zi)]; }
const big = (b) => BigInt(`0x${Buffer.from(b).toString('hex') || '0'}`);
const b32 = (x) => Buffer.from(x.toString(16).padStart(64, '0'), 'hex');
export const publicOf = (priv) => mul(typeof priv === 'bigint' ? priv : big(priv));
export const addressOf = (priv) => { const [x, y] = publicOf(priv); return checksum(`0x${keccak256(Buffer.concat([b32(x), b32(y)])).subarray(12).toString('hex')}`); };
export function checksum(a) { const h = String(a).toLowerCase().replace(/^0x/, ''); if (!/^[0-9a-f]{40}$/.test(h)) return null; const k = keccak256(h).toString('hex'); return `0x${[...h].map((c, i) => (parseInt(k[i], 16) >= 8 ? c.toUpperCase() : c)).join('')}`; }
// RFC 6979 deterministic k with HMAC-SHA256, low s (EIP-2), the parity of R as recovery bit
export function signHash(hash32, priv) {
  const d = typeof priv === 'bigint' ? priv : big(priv), h = Buffer.from(hash32), x = b32(d), z = b32(mod(big(h), N));
  let V = Buffer.alloc(32, 1), K = Buffer.alloc(32, 0);
  const hm = (key, ...parts) => createHmac('sha256', key).update(Buffer.concat(parts)).digest();
  K = hm(K, V, Buffer.from([0]), x, z); V = hm(K, V); K = hm(K, V, Buffer.from([1]), x, z); V = hm(K, V);
  for (;;) {
    V = hm(K, V); const k = big(V);
    if (k > 0n && k < N) {
      const R = mul(k); const r = mod(R[0], N);
      if (r !== 0n) { let s = mod(inv(k, N) * (big(h) + r * d), N), v = Number(R[1] & 1n); if (s > N / 2n) { s = N - s; v ^= 1; } if (s !== 0n) return { r, s, v }; }
    }
    K = hm(K, V, Buffer.from([0])); V = hm(K, V);
  }
}
// recover the address that signed a hash (used by the proof to check every signature the other way round)
export function recoverAddress(hash32, { r, s, v }) {
  const x = r, y2 = mod(x ** 3n + 7n), y0 = powMod(y2, (P + 1n) / 4n), y = (y0 & 1n) === BigInt(v) ? y0 : P - y0;
  const e = big(hash32), ri = inv(r, N), u1 = mod(-e * ri, N), u2 = mod(s * ri, N);
  const Q = addJ(mul(u1), mul(u2, [x, y]));
  return checksum(`0x${keccak256(Buffer.concat([b32(Q[0]), b32(Q[1])])).subarray(12).toString('hex')}`);
}
function powMod(b, e, m = P) { let r = 1n; b = mod(b, m); while (e > 0n) { if (e & 1n) r = mod(r * b, m); b = mod(b * b, m); e >>= 1n; } return r; }
function addJ(a, b) { if (!a) return b; if (!b) return a; const R = jAdd([a[0], a[1], 1n], [b[0], b[1], 1n]); const zi = inv(R[2]), zi2 = mod(zi * zi); return [mod(R[0] * zi2), mod(R[1] * zi2 * zi)]; }

// ---------------------------------------------------------------- RLP and the EIP-1559 transaction
const bytesOfInt = (n) => { const x = BigInt(n); if (x === 0n) return Buffer.alloc(0); const h = x.toString(16); return Buffer.from(h.length % 2 ? `0${h}` : h, 'hex'); };
const lenPrefix = (len, short, long) => { if (len < 56) return Buffer.from([short + len]); const l = bytesOfInt(len); return Buffer.concat([Buffer.from([long + l.length]), l]); };
export function rlp(x) {
  if (Array.isArray(x)) { const body = Buffer.concat(x.map(rlp)); return Buffer.concat([lenPrefix(body.length, 0xc0, 0xf7), body]); }
  const b = Buffer.isBuffer(x) ? x : typeof x === 'string' ? Buffer.from(x.replace(/^0x/, ''), 'hex') : bytesOfInt(x);
  if (b.length === 1 && b[0] < 0x80) return b;
  return Buffer.concat([lenPrefix(b.length, 0x80, 0xb7), b]);
}
export function signTx1559({ chainId, nonce, maxPriorityFeePerGas, maxFeePerGas, gas, to, value = 0n, data = '0x' }, priv) {
  const body = [bytesOfInt(chainId), bytesOfInt(nonce), bytesOfInt(maxPriorityFeePerGas), bytesOfInt(maxFeePerGas), bytesOfInt(gas), Buffer.from(to.replace(/^0x/, ''), 'hex'), bytesOfInt(value), Buffer.from(String(data).replace(/^0x/, ''), 'hex'), []];
  const hash = keccak256(Buffer.concat([Buffer.from([2]), rlp(body)]));
  const { r, s, v } = signHash(hash, priv);
  const raw = Buffer.concat([Buffer.from([2]), rlp([...body, bytesOfInt(v), bytesOfInt(r), bytesOfInt(s)])]);
  return { raw: `0x${raw.toString('hex')}`, hash: `0x${keccak256(raw).toString('hex')}`, signingHash: hash };
}
// (since 30 December 2026) a payment in USDC that somebody else carries to the chain: the words of EIP-3009 (TransferWithAuthorization), hashed as EIP-712 wants it. Checked against a reference library in tools/summon-proof.mjs
const said = (s) => keccak256(Buffer.from(s, 'utf8')), slot = (x) => Buffer.from((typeof x === 'string' && x.startsWith('0x') ? x.slice(2).toLowerCase() : BigInt(x).toString(16)).padStart(64, '0'), 'hex');
export function permitHash({ from, to, value, validAfter, validBefore, nonce }, { name = 'USD Coin', version = '2', chainId = 8453, token }) {
  const domain = keccak256(Buffer.concat([said('EIP712Domain(string name,string version,uint256 chainId,address verifyingContract)'), said(name), said(version), slot(chainId), slot(token)]));
  return keccak256(Buffer.concat([Buffer.from([0x19, 0x01]), domain, keccak256(Buffer.concat([said('TransferWithAuthorization(address from,address to,uint256 value,uint256 validAfter,uint256 validBefore,bytes32 nonce)'), slot(from), slot(to), slot(value), slot(validAfter), slot(validBefore), slot(nonce)]))]));
}
export const signPermit = (a, dom, priv) => { const { r, s, v } = signHash(permitHash(a, dom), priv); return `0x${b32(r).toString('hex')}${b32(s).toString('hex')}${(27 + v).toString(16)}`; };
export const transferData = (to, amount) => `0xa9059cbb${String(to).toLowerCase().replace(/^0x/, '').padStart(64, '0')}${BigInt(amount).toString(16).padStart(64, '0')}`;
export const balanceOfData = (who) => `0x70a08231${String(who).toLowerCase().replace(/^0x/, '').padStart(64, '0')}`;

// ---------------------------------------------------------------- JSON-RPC with a second provider
export function rpcClient(urls, { timeoutMs = 15_000, fetchImpl = globalThis.fetch } = {}) {
  let id = 0;
  return async function call(method, params = []) {
    let last = null;
    for (const url of urls) {
      try {
        const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), timeoutMs);
        const res = await fetchImpl(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: ++id, method, params }), signal: ctl.signal }).finally(() => clearTimeout(t));
        const j = await res.json();
        if (j.error) { last = new Error(`${method}: ${j.error.message || j.error.code}`); if (method === 'eth_sendRawTransaction' && /known|already|nonce too low/i.test(j.error.message || '')) throw last; continue; }
        return j.result;
      } catch (e) { last = e; if (method === 'eth_sendRawTransaction' && /known|already|nonce too low/i.test(String(e?.message))) throw e; }
    }
    throw last || new Error(`${method}: no provider answered`);
  };
}
export const sha256hex = (s) => createHash('sha256').update(s).digest('hex');
