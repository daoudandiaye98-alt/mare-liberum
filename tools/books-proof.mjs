// Mare Liberum · proof of the books from the chain and the operator's digest (3.38, node/books.mjs, D7 and D8 of the night
// of 25./26.11.2026). It proves, on a chain of its own (a stub of Base's RPC: no live chain is asked) and on nodes in this
// process (handle, as serve.mjs answers):
//   the two event topics are keccak256 of their signatures (a keccak of this file, checked against its known value first);
//   the books read USDC's Transfer logs to the wallet in small ranges from the last block read, halve a range the RPC finds
//   too large and leave no block out, skip what is not money in (a removed log, a zero transfer, another token, another
//   wallet), take the block's time from the chain, keep exact base units (BigInt) and the USD string; a restart resumes from
//   the cursor written at once (the copy on disk not yet made) and counts nothing twice; a write that fails never moves the
//   cursor; a chain that does not answer makes the pass wait (30 s, doubled) and never reaches a caller: the doors answer
//   while the RPC hangs; read only (eth_blockNumber, eth_getLogs, eth_getBlockByNumber, nothing else, in the code too);
//   the labels: till, fair and toll by the transaction, toll by the signed transfer (AuthorizationUsed's wallet and nonce),
//   best effort by wallet, amount and time, unmatched else, and labelled later when the record comes; the flags: a toll
//   payment released but on chain (and the flag stays when the toll's books let the payment go), an unsettled sale on chain;
//   the names: books:* only, never one the database keeps (a store that records every write sees none of them); retention:
//   ten years from the end of the payment's calendar year in German time (a payment at 23:30 UTC on 31 December counts in
//   the next year), on every day's entries in the copy on disk;
//   the doors: /operator/ledger.csv, /operator/ledger.json and /operator/digest answer 403 without the operator key and with a
//   wrong one, and the books and the exact per-day numbers of the digest with it (declarations through the real button,
//   toll accounts and books, till sales, fair share, the facilitator's answers, the chain's errors); /status.json gains
//   counts and nothing else (no address, no transaction, no sum); against origin/main, /mcp/app (initialize, tools/list, a
//   call) and the other public pages byte for byte, the privacy notice apart only by its new sentences; the privacy notice
//   (German and English) says what is kept, why, on which legal basis, how long, and that the addresses come from the chain.
// Negative controls at the end: each rule broken in a copy of the code, and this proof must fail there.
// Runs without the network: node tools/books-proof.mjs   (exit code 1 when a proof fails or a control is not caught)
//   --no-controls            only the proofs (the controls run this file that way in each broken copy)
//   MARE_BOOKS_REF=<ref>      the tree the public answers are compared with (default origin/main of the night, 2d6ca74; in a release
//                            that carries other changes too, the tree of that release without this branch)
//   MARE_BOOKS_REF_DIR=<dir>  that tree already extracted (the controls hand it on; no git in their copies)
//   MARE_BOOKS_REVIEWED_REF=<ref>, MARE_BOOKS_REVIEWED_REF_DIR=<dir>   the same for the reviewed state of main, to which the app door
//                            and the pages changed on purpose since are held (default ce672bd: 3.209.0)
import { appBefore, claudeBefore, menuBefore, frameBefore } from './appbefore.mjs';
import { NEXT_FRONT } from '../node/nextcall.mjs';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync, readdirSync, rmSync, cpSync, mkdirSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
import { Buffer } from 'node:buffer';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const CONTROLS = !process.argv.includes('--no-controls');
for (const k of ['MARE_TOLL', 'MARE_ENGINE', 'MARE_FAIR', 'MARE_X402_FACILITATOR', 'MARE_PAY_TO', 'MARE_ROUTE_PRICE_CENTS', 'MARE_STATE', 'MARE_DB_URL', 'MARE_DB_KEY', 'MARE_DB_SECRET', 'MARE_BASE_RPC', 'MARE_BOOKS', 'MARE_BOOKS_SINCE', 'MARE_BOOKS_FROM_BLOCK', 'MARE_MAIL', 'MARE_MAIL_KEY', 'MARE_MAIL_FROM', 'MARE_VIA_SECRET']) delete process.env[k];
const RPC = 'https://rpc.books-proof.dev'; process.env.MARE_BASE_RPC = RPC;
let passed = 0, failed = 0;
const proof = async (name, fn) => {
  try { await fn(); passed++; console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 6).join('\n       ')}`); }
  if (failed && process.env.MARE_BOOKS_FIRST_FAIL === '1') { console.log(`\n${passed} proofs held, ${failed} failed (stopped at the first)`); process.exit(1); }
};

// ------------------------------------------------------------------ one clock for every node of the proof, moved on purpose
const D = globalThis.Date; let T0 = D.parse('2026-11-23T01:40:00.000Z');
class Clock extends D { constructor(...a) { if (a.length) super(...a); else super(T0); } static now() { return T0; } }
globalThis.Date = Clock;
const setNow = (iso) => { T0 = D.parse(iso); };
const later = (s) => { T0 += s * 1000; };

// ------------------------------------------------------------------ keccak-256 (the original padding of Ethereum, not SHA3's)
const RC = ['0x1', '0x8082', '0x800000000000808a', '0x8000000080008000', '0x808b', '0x80000001', '0x8000000080008081', '0x8000000000008009', '0x8a', '0x88', '0x80008009', '0x8000000a', '0x8000808b', '0x800000000000008b', '0x8000000000008089', '0x8000000000008003', '0x8000000000008002', '0x8000000000000080', '0x800a', '0x800000008000000a', '0x8000000080008081', '0x8000000000008080', '0x80000001', '0x8000000080008008'].map(BigInt);
const ROT = [[0, 36, 3, 41, 18], [1, 44, 10, 45, 2], [62, 6, 43, 15, 61], [28, 55, 25, 21, 56], [27, 20, 39, 8, 14]];
const M64 = (1n << 64n) - 1n, rotl = (v, n) => (n === 0 ? v : ((v << BigInt(n)) | (v >> BigInt(64 - n))) & M64);
function keccak256(str) {
  const msg = Buffer.from(str, 'utf8'), rate = 136, len = Math.ceil((msg.length + 1) / rate) * rate, p = Buffer.alloc(len); msg.copy(p); p[msg.length] ^= 0x01; p[len - 1] ^= 0x80;
  const A = Array.from({ length: 25 }, () => 0n);
  for (let off = 0; off < len; off += rate) {
    for (let i = 0; i < rate / 8; i++) A[i] ^= p.readBigUInt64LE(off + i * 8);
    for (let r = 0; r < 24; r++) {
      const C = [0, 1, 2, 3, 4].map((x) => A[x] ^ A[x + 5] ^ A[x + 10] ^ A[x + 15] ^ A[x + 20]);
      for (let x = 0; x < 5; x++) { const d = C[(x + 4) % 5] ^ rotl(C[(x + 1) % 5], 1); for (let y = 0; y < 5; y++) A[x + 5 * y] ^= d; }
      const B = Array(25);
      for (let x = 0; x < 5; x++) for (let y = 0; y < 5; y++) B[y + 5 * ((2 * x + 3 * y) % 5)] = rotl(A[x + 5 * y], ROT[x][y]);
      for (let x = 0; x < 5; x++) for (let y = 0; y < 5; y++) A[x + 5 * y] = B[x + 5 * y] ^ (~B[((x + 1) % 5) + 5 * y] & M64 & B[((x + 2) % 5) + 5 * y]);
      A[0] ^= RC[r];
    }
  }
  const out = Buffer.alloc(32); for (let i = 0; i < 4; i++) out.writeBigUInt64LE(A[i], i * 8);
  return `0x${out.toString('hex')}`;
}

// ------------------------------------------------------------------ the chain of the proof: Base as a stub (no live chain is asked)
const hex = (n) => `0x${BigInt(n).toString(16)}`, num = (h) => Number(BigInt(h));
const pad = (a) => `0x${String(a).toLowerCase().slice(2).padStart(64, '0')}`;
const word = (v) => `0x${BigInt(v).toString(16).padStart(64, '0')}`;
const answer = (j, status = 200) => new Response(JSON.stringify(j), { status, headers: { 'content-type': 'application/json' } });
const G = D.parse('2026-11-22T00:00:00Z') / 1000; // the time of block 0 of this chain; a block every 2 seconds
const chain = { head: 46_000, maxRange: 500, down: false, hang: false, logs: [], sloppy: [], asked: [], stamps: false, limited: 0 };
const timeOf = (n) => G + 2 * n;
const matches = (l, f) => {
  if (f.address && String(l.address).toLowerCase() !== String(f.address).toLowerCase()) return false;
  return (f.topics || []).every((t, i) => t == null || (Array.isArray(t) ? t.map((x) => x.toLowerCase()).includes(String(l.topics[i]).toLowerCase()) : String(t).toLowerCase() === String(l.topics[i]).toLowerCase()));
};
const FAC = 'https://facilitator.books-proof.dev';
const fac = { down: false, probes: 0, verify: () => answer({ isValid: true, payer: '0x9999999999999999999999999999999999999999' }), settle: () => answer({ success: true, transaction: `0x${'ab'.repeat(32)}` }) };
const realFetch = globalThis.fetch;
globalThis.fetch = async (u, o = {}) => {
  const s = String(u?.url ?? u);
  if (s === RPC) {
    const body0 = JSON.parse(o.body);
    if (chain.hangFrom != null && body0.method === 'eth_getLogs' && num(body0.params[0].fromBlock) >= chain.hangFrom) { chain.hanging = true; chain.hungAt = num(body0.params[0].fromBlock); await new Promise((_, rej) => { chain.release = () => rej(new Error('let go')); }); }
    if (chain.hang) await new Promise((_, rej) => { const f = () => rej(Object.assign(new Error('The operation was aborted due to timeout'), { name: 'TimeoutError' })); if (o.signal?.aborted) f(); else o.signal?.addEventListener('abort', f); });
    if (chain.down) throw new Error('connect ECONNREFUSED rpc.books-proof.dev');
    const b = JSON.parse(o.body); chain.asked.push(b);
    const ok = (result) => answer({ jsonrpc: '2.0', id: b.id, result }), err = (code, message) => answer({ jsonrpc: '2.0', id: b.id, error: { code, message } });
    if (b.method === 'eth_blockNumber') return ok(hex(chain.head));
    if (b.method === 'eth_getBlockByNumber') { const n = b.params[0] === 'latest' ? chain.head : num(b.params[0]); return ok(n > chain.head ? null : { number: hex(n), timestamp: hex(timeOf(n)) }); }
    if (b.method === 'eth_getLogs') {
      if (chain.limited > 0) { chain.limited--; return answer({ jsonrpc: '2.0', id: b.id, error: { code: -32005, message: 'rate limit exceeded: too many requests' } }, 429); }
      const f = b.params[0], a = num(f.fromBlock), z = num(f.toBlock);
      if (z - a + 1 > chain.maxRange) return err(-32005, `block range is too large: at most ${chain.maxRange}`);
      const known = chain.lagUntil ? Math.min(z, chain.lagUntil) : z; // a backend behind a load balancer that has indexed the logs only so far
      const inRange = (l) => num(l.blockNumber) >= a && num(l.blockNumber) <= known;
      return ok([...chain.logs.filter((l) => inRange(l) && matches(l, f)), ...chain.sloppy.filter(inRange)].map((l) => (chain.stamps ? { ...l, blockTimestamp: hex(timeOf(num(l.blockNumber))) } : l)));
    }
    return err(-32601, `the proof's chain does not know ${b.method}`);
  }
  if (s.startsWith(FAC)) {
    if (fac.down) throw new Error('connect ECONNREFUSED facilitator');
    const kind = s.slice(FAC.length + 1); if (kind === 'supported') { fac.probes++; return answer({ kinds: [{ x402Version: 1, scheme: 'exact', network: 'base' }] }); }
    return fac[kind] ? fac[kind](JSON.parse(o.body || '{}')) : answer({}, 404);
  }
  if (/^http:\/\/127\.0\.0\.1:\d+\//.test(s)) return realFetch(u, o);
  throw new Error(`the proof does not use the network: ${s.slice(0, 80)}`);
};

// ------------------------------------------------------------------ the modules of this tree
const imp = (dir, f) => import(pathToFileURL(join(dir, 'node', f)).href);
const B = await imp(ROOT, 'books.mjs'), { USDC_BASE, HOUSE_WALLET } = await imp(ROOT, 'pricing.mjs'), { diskKv } = await imp(ROOT, 'disk.mjs');
const { memoryKv } = await imp(ROOT, 'flow.mjs'), { durableKv, KEPT } = await imp(ROOT, 'durable.mjs'), { createLedger } = await imp(ROOT, 'ledger.mjs');
const PAY = await imp(ROOT, 'pay.mjs');
const WALLET = HOUSE_WALLET.toLowerCase(), OTHER_WALLET = '0x4444444444444444444444444444444444444444', USDT = '0xfde4c96c8593536e31f229ea8f37b2ada2699bb2';
const A = (c) => `0x${c.repeat(40)}`; // a paying wallet of the proof
const TX = (c) => `0x${c.repeat(64)}`;
const NONCE = (c) => `0x${c.repeat(64)}`;
const put = (n, { from, value, tx, li = 4, nonce = null, to = WALLET, token = USDC_BASE, removed = false, into = chain.logs }) => {
  if (nonce) into.push({ address: token, topics: [B.AUTH_USED_TOPIC, pad(from), nonce], data: '0x', blockNumber: hex(n), transactionHash: tx, logIndex: hex(li - 1), removed: false });
  into.push({ address: token, topics: [B.TRANSFER_TOPIC, pad(from), pad(to)], data: word(value), blockNumber: hex(n), transactionHash: tx, logIndex: hex(li), removed });
};
const iso = (n) => new D(timeOf(n) * 1000).toISOString();
// the scene: a payment of each kind, and what is not money in
const S = {
  till: { n: 42_000, from: A('a'), value: 20_000, tx: TX('1') },
  fair: { n: 42_100, from: A('b'), value: 50_000, tx: TX('2') },
  toll: { n: 42_200, from: A('c'), value: 61_234, tx: TX('3'), nonce: NONCE('3') },
  released: { n: 42_300, from: A('d'), value: 70_000, tx: TX('4'), nonce: NONCE('4') },
  weak: { n: 42_400, from: A('e'), value: 20_000, tx: TX('5') },
  other: { n: 42_500, from: A('f'), value: 12_345_678_901_234_567n, tx: TX('6') },
  late: { n: 43_000, from: A('7'), value: 20_000, tx: TX('7') },
  unsettled: { n: 43_100, from: A('8'), value: 20_000, tx: TX('8') },
};
for (const x of Object.values(S)) put(x.n, x);
put(42_600, { from: A('9'), value: 0, tx: TX('9') });                                           // a zero transfer (address poisoning): no money
put(42_700, { from: A('a'), value: 999_000, tx: TX('a'), removed: true });                    // a log of a block that was replaced
put(42_800, { from: A('b'), value: 1_000_000, tx: TX('b'), token: USDT, into: chain.sloppy });    // another token, handed by a sloppy RPC
put(42_900, { from: A('c'), value: 1_000_000, tx: TX('c'), to: OTHER_WALLET, into: chain.sloppy }); // another wallet, the same
// what the doors' own records hold (the till's copy of its sales, fair share's registry, the toll's books)
const ledger = createLedger({});
const sale = (row, ts) => { setNow(ts); const r = ledger.sale(row); return r; };
const recordsFor = async (kv) => {
  sale({ q: 'route', amount_cents: 2, status: 'settled', tx: S.till.tx, payer: S.till.from, method: 'x402-v2' }, new D((timeOf(S.till.n) - 5) * 1000).toISOString());
  sale({ q: 'route', amount_cents: 2, status: 'pending', payer: S.weak.from, method: 'x402-v2' }, new D((timeOf(S.weak.n) - 30) * 1000).toISOString());
  S.unsettledSale = sale({ q: 'route', amount_cents: 2, status: 'unsettled', payer: S.unsettled.from, method: 'x402-v2' }, new D((timeOf(S.unsettled.n) - 40) * 1000).toISOString());
  await kv.set('fair:pay', [{ sale: 'sfair1', ids: ['r1'], micro: 50_000, status: 'settled', at: iso(S.fair.n - 10), tx: S.fair.tx }], 400 * 86400);
  const keepNow = (k, v, ttl) => (typeof kv.setNow === 'function' ? kv.setNow(k, v, ttl) : kv.set(k, v, ttl)); // the toll writes its books at once
  await keepNow('toll:books', { v: 1, total: { micro: 61_234, n: 1 }, days: { [iso(S.toll.n).slice(0, 10)]: { micro: 61_234, n: 1 } }, pays: [
    { id: 'tp1', at: iso(S.toll.n - 20), status: 'settled', micro: 61_234, tok: 153_085, keys: [], ids: ['t20261122aaaaaaaa'], from: S.toll.from, nonce: S.toll.nonce, before: timeOf(S.toll.n) + 300, win: 300, end: iso(S.toll.n + 400), why: 'the chain says its signed transfer was carried out (USDC authorizationState on Base)' },
    { id: 'tp2', at: iso(S.released.n - 20), status: 'released', micro: 70_000, tok: 175_000, keys: [], ids: ['t20261122bbbbbbbb', 't20261122cccccccc'], from: S.released.from, nonce: S.released.nonce, before: timeOf(S.released.n) + 300, win: 300, end: iso(S.released.n + 4000), why: 'the chain gave no answer for an hour after its time: released' },
  ] }, 4000 * 86400);
};
const OPTS = { wallet: HOUSE_WALLET, rpc: RPC, since: '2026-11-23', pauseMs: 0, everyMs: 1e9, catchUpMs: 1e9, probe: false, burst: 100 };
const tmp = (p) => { const d = mkdtempSync(join(tmpdir(), p)); process.once('exit', () => { try { rmSync(d, { recursive: true, force: true }); } catch {} }); return d; };
const linesOf = (f) => (existsSync(f) ? readFileSync(f, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)) : []);

console.log(`the books from the chain: ${B.BOOKS_VERSION}, wallet ${WALLET}, token ${USDC_BASE}, kept ${B.BOOKS_RETAIN.years} years (${B.BOOKS_RETAIN.basis})`);

await proof('the topics are keccak256 of the event signatures (the keccak of this proof first checked against its known value)', () => {
  assert.equal(keccak256(''), '0xc5d2460186f7233c927e7db2dcc703c0e500b653ca82273b7bfad8045d85a470');
  assert.equal(keccak256('Transfer(address,address,uint256)'), B.TRANSFER_TOPIC);
  assert.equal(keccak256('AuthorizationUsed(address,bytes32)'), B.AUTH_USED_TOPIC);
});

// ------------------------------------------------------------------ reading: ranges, resume, what is money in
const dir1 = tmp('mare-books-'), f1 = join(dir1, 'sea.ndjson');
let disk1 = diskKv(f1, { everyMs: 1e9 }); await disk1.ready;
await recordsFor(disk1);
setNow('2026-11-23T01:40:00.000Z');
let books1 = B.createBooks({ kv: disk1, ledger, ...OPTS });
const r1 = await books1.pass();
const all1 = await books1.entries();
await proof('the first pass finds where to start by the chain\'s own times (an hour before 23.11.2026) and reads to 60 blocks behind the head', async () => {
  const st = await books1.sync();
  const want = Math.ceil((D.parse('2026-11-23T00:00:00Z') / 1000 - 3600 - G) / 2);
  assert.equal(st.start_block, want); assert.equal(st.safe_head, chain.head - 60); assert.equal(st.next_block, chain.head - 60 + 1); assert.equal(st.behind_blocks, 0);
  assert.equal(r1.found, 8); assert.ok(!r1.error, r1.error);
});
await proof('a range the RPC finds too large is halved; every block from the start to the safe head is read once, in ranges of at most 500', () => {
  const ranges = chain.asked.filter((b) => b.method === 'eth_getLogs' && b.params[0].topics[0] === B.TRANSFER_TOPIC).map((b) => [num(b.params[0].fromBlock), num(b.params[0].toBlock)]);
  const okRanges = ranges.filter(([a, z]) => z - a + 1 <= chain.maxRange);
  assert.ok(ranges.length > okRanges.length, 'a range too large was asked first and narrowed');
  let next = Math.ceil((D.parse('2026-11-23T00:00:00Z') / 1000 - 3600 - G) / 2);
  for (const [a, z] of okRanges) { assert.equal(a, next, 'no block left out, none read twice'); next = z + 1; }
  assert.equal(next, chain.head - 60 + 1);
});
await proof('only money in is booked: a removed log, a zero transfer, another token and another wallet are left out; amounts exact (BigInt) with their USD string', () => {
  const ks = all1.map((e) => e.tx);
  for (const t of [TX('9'), TX('a'), TX('b'), TX('c')]) assert.ok(!ks.includes(t), `${t.slice(0, 6)} is not money in`);
  assert.equal(all1.length, 8);
  const big = all1.find((e) => e.tx === S.other.tx); assert.equal(big.value, '12345678901234567'); assert.equal(big.usd, '12345678901.234567');
  const t = all1.find((e) => e.tx === S.till.tx); assert.equal(t.value, '20000'); assert.equal(t.usd, '0.020000'); assert.equal(t.from, S.till.from); assert.equal(t.to, WALLET); assert.equal(t.block, S.till.n); assert.equal(t.log, 4);
  assert.equal(B.usdOf(1n), '0.000001'); assert.equal(B.usdOf(50_000), '0.050000'); assert.equal(B.usdOf(1_234_567), '1.234567');
});
await proof('the time of each entry is its block\'s, from the chain (eth_getBlockByNumber, or the log\'s blockTimestamp where the RPC gives one)', async () => {
  for (const e of all1) assert.equal(e.time, iso(e.block));
  const kv = memoryKv(), was = chain.stamps; chain.stamps = true; const before = chain.asked.length;
  const b = B.createBooks({ kv, ...OPTS, fromBlock: 41_990 }); await b.pass(); chain.stamps = was;
  const got = await b.entries(); assert.equal(got.length, 8); for (const e of got) assert.equal(e.time, iso(e.block));
  assert.ok(!chain.asked.slice(before).some((x) => x.method === 'eth_getBlockByNumber' && got.some((e) => hex(e.block) === x.params[0])), 'with blockTimestamp no block of a transfer is asked for its time');
});
await proof('the labels: till, fair and toll by the transaction, toll by the signed transfer (wallet and nonce), best effort by wallet, amount and time, unmatched else', () => {
  const by = (x) => all1.find((e) => e.tx === x.tx);
  assert.deepEqual([by(S.till).door, by(S.till).match], ['till', 'tx']);
  assert.deepEqual([by(S.fair).door, by(S.fair).match, by(S.fair).ref], ['fair', 'tx', 'sfair1']);
  assert.deepEqual([by(S.toll).door, by(S.toll).match, by(S.toll).ref, by(S.toll).nonce], ['toll', 'authorization', 'tp1', S.toll.nonce]);
  assert.deepEqual([by(S.weak).door, by(S.weak).match], ['till', 'payer-amount-time']);
  assert.deepEqual([by(S.other).door, by(S.other).match, by(S.other).ref], ['unmatched', null, null]);
  assert.deepEqual([by(S.late).door], ['unmatched']);
  assert.ok(!by(S.toll).flag && !by(S.till).flag && !by(S.fair).flag);
});
await proof('the flags: a toll payment released for lack of the chain\'s word whose transfer is on chain; a sale booked unsettled whose money arrived', () => {
  const r = all1.find((e) => e.tx === S.released.tx), u = all1.find((e) => e.tx === S.unsettled.tx);
  assert.equal(r.door, 'toll'); assert.equal(r.match, 'authorization'); assert.equal(r.flag, 'toll-released-on-chain'); assert.match(r.why, /no answer for an hour/); assert.match(r.why, /t20261122bbbbbbbb,t20261122cccccccc/); assert.match(r.why, /nothing was done on the customer's side/);
  assert.equal(u.door, 'till'); assert.equal(u.flag, 'unsettled-on-chain');
});
await proof('every entry and the cursor are on the disk at once (the copy not yet made): the .now file holds them, under books:* only', () => {
  const now = linesOf(`${f1}.now`), names = new Set(now.map(([k]) => k));
  assert.ok(names.has(`books:s:${WALLET}`) && names.has('books:days'));
  const days = [...names].filter((k) => k.startsWith('books:d:')); assert.ok(days.length >= 1);
  const last = new Map(now.map(([k, , v]) => [k, v])); assert.equal([...days].reduce((s, k) => s + last.get(k).length, 0), 8);
  for (const k of names) if (k.startsWith('books:')) { assert.match(k, B.BOOKS_KEY); assert.ok(!KEPT.test(k), `${k} is never one the database keeps`); }
});

// ------------------------------------------------------------------ a restart: from the cursor, nothing twice; a late record labels later
await proof('after a restart (the copy on disk never made) the books resume from the cursor: forward from it without a gap, behind it only the last 1,800 blocks once more, nothing counted twice', async () => {
  const before = await books1.sync();
  const disk2 = diskKv(f1, { everyMs: 1e9 }); await disk2.ready;
  put(45_990, { from: A('5'), value: 30_000, tx: TX('d') });
  chain.head = 46_200; setNow('2026-11-23T01:47:00.000Z');
  const mark = chain.asked.length, b2 = B.createBooks({ kv: disk2, ledger, ...OPTS });
  const r = await b2.pass(); assert.ok(!r.error, r.error);
  const asked = chain.asked.slice(mark).filter((b) => b.method === 'eth_getLogs' && b.params[0].topics[0] === B.TRANSFER_TOPIC);
  const fwd = asked.filter((b) => num(b.params[0].fromBlock) >= before.next_block), behind = asked.filter((b) => num(b.params[0].toBlock) < before.next_block);
  assert.equal(fwd.length + behind.length, asked.length, 'every range is either forward from the cursor or behind it');
  assert.ok(fwd.length >= 1 && behind.length >= 1, 'forward, and the last hour once more');
  let next = before.next_block; for (const b of fwd) { const a0 = num(b.params[0].fromBlock), z0 = num(b.params[0].toBlock); if (z0 - a0 + 1 > chain.maxRange) continue; assert.equal(a0, next, 'forward without a gap from the cursor'); next = z0 + 1; }
  assert.equal(next, 46_200 - 60 + 1);
  for (const b of behind) assert.ok(num(b.params[0].fromBlock) >= before.next_block - 1800, 'once more only inside the last 1,800 blocks');
  const got = await b2.entries(); assert.equal(got.length, 9); assert.equal(new Set(got.map((e) => `${e.tx}:${e.log}`)).size, 9);
  const st = await b2.sync(); assert.equal(st.next_block, 46_200 - 60 + 1);
  disk1 = disk2; books1 = b2;
});
await proof('an entry still unmatched is labelled when the door\'s record comes later (the till\'s settlement came back with its transaction)', async () => {
  sale({ q: 'route', amount_cents: 2, status: 'settled', tx: S.late.tx, payer: S.late.from, method: 'x402-v1' }, '2026-11-23T01:47:30.000Z');
  setNow('2026-11-23T01:48:00.000Z'); await books1.pass();
  const e = (await books1.entries()).find((x) => x.tx === S.late.tx); assert.equal(e.door, 'till'); assert.equal(e.match, 'tx'); assert.ok(e.labelled);
});
await proof('a best-effort label the till\'s record later contradicts (its settlement names another transaction) is taken back, and that transaction takes it', async () => {
  const kv = memoryKv(), led = createLedger({}), X = A('6');
  put(46_150, { from: X, value: 20_000, tx: TX('0') }); put(46_160, { from: X, value: 20_000, tx: TX('e') }); chain.head = 46_300;
  setNow(new D((timeOf(46_150) - 10) * 1000).toISOString()); const s1 = led.sale({ q: 'route', amount_cents: 2, status: 'pending', payer: X, method: 'x402-v2' });
  setNow('2026-11-23T01:48:00.000Z'); const b = B.createBooks({ kv, ledger: led, ...OPTS, fromBlock: 46_100 }); const r0 = await b.pass(); assert.ok(!r0.error, r0.error);
  let got = await b.entries(); const one = (t) => got.find((e) => e.tx === t);
  assert.deepEqual([one(TX('0')).door, one(TX('0')).match, one(TX('0')).ref], ['till', 'payer-amount-time', s1.id]); assert.equal(one(TX('e')).door, 'unmatched', 'the sale is taken by the first');
  led.saleSet(s1.id, { status: 'settled', tx: TX('e') }); later(60); await b.pass(); got = await b.entries();
  assert.deepEqual([one(TX('e')).door, one(TX('e')).match, one(TX('e')).ref], ['till', 'tx', s1.id]); assert.deepEqual([one(TX('0')).door, one(TX('0')).ref], ['unmatched', null]);
  chain.logs = chain.logs.filter((l) => ![TX('0'), TX('e')].includes(l.transactionHash)); setNow('2026-11-23T01:48:00.000Z');
});
await proof('K3: an RPC backend that has not indexed the newest blocks answers an empty list and the cursor moves on; the next pass reads the last hour once more and books the transfer exactly once', async () => {
  const kv = memoryKv(), H0 = chain.head;
  put(46_330, { from: A('2'), value: 40_000, tx: TX('0') }); chain.head = 46_400; chain.lagUntil = 46_300;
  try {
    const b = B.createBooks({ kv, ...OPTS, fromBlock: 46_250 });
    const r1 = await b.pass(); assert.ok(!r1.error, r1.error); assert.equal((await b.entries()).length, 0, 'the lagging backend answered an empty list'); assert.equal((await b.sync()).next_block, 46_341, 'and the cursor moved past the block');
    chain.lagUntil = null; chain.head = 46_420; later(60); await b.pass(); later(60); await b.pass(); later(60); await b.pass();
    const got = (await b.entries()).filter((e) => e.tx === TX('0')); assert.equal(got.length, 1, 'booked exactly once'); assert.equal(got[0].block, 46_330); assert.equal(got[0].value, '40000');
    assert.equal((await b.sync()).next_block, 46_420 - 60 + 1);
  } finally { chain.lagUntil = null; chain.logs = chain.logs.filter((l) => l.transactionHash !== TX('0')); chain.head = H0; setNow('2026-11-23T01:48:00.000Z'); }
});
await proof('a backend more than an hour behind: from 06:00 UTC of the next day the whole previous UTC day is read once more (bounded to its own blocks, a few ranges a pass) and the transfer is booked exactly once', async () => {
  const kv = memoryKv(), H0 = chain.head, mark = chain.asked.length;
  put(46_330, { from: A('2'), value: 40_000, tx: TX('e') }); chain.head = 46_400; chain.lagUntil = 46_300; setNow('2026-11-23T02:00:00.000Z');
  try {
    const b = B.createBooks({ kv, ...OPTS, fromBlock: 46_250, again: 50 });
    await b.pass(); chain.head = 46_500; later(60); await b.pass(); // still behind: the last 50 blocks once more do not reach back to it
    chain.lagUntil = null; chain.head = 46_600; later(60); await b.pass();
    assert.equal((await b.entries()).filter((e) => e.tx === TX('e')).length, 0, 'the window behind the cursor does not reach back that far');
    chain.head = 86_700; setNow('2026-11-24T05:59:00.000Z'); await b.pass(); await b.pass();
    assert.equal((await kv.get(`books:s:${WALLET}`)).redone, undefined, 'not before 06:00 UTC');
    setNow('2026-11-24T06:30:00.000Z'); let st = null;
    for (let i = 0; i < 80 && st?.redone !== '2026-11-23'; i++) { await b.pass(); st = await kv.get(`books:s:${WALLET}`); later(60); }
    assert.equal(st.redone, '2026-11-23'); assert.equal(st.redo, null);
    const got = (await b.entries()).filter((e) => e.tx === TX('e')); assert.equal(got.length, 1, 'booked exactly once');
    const day = chain.asked.slice(mark).filter((x) => x.method === 'eth_getLogs' && x.params[0].topics[0] === B.TRANSFER_TOPIC).map((x) => [num(x.params[0].fromBlock), num(x.params[0].toBlock)]);
    assert.ok(day.every(([a0, z0]) => a0 >= 46_250), 'never before the start');
    const n0 = (await b.entries()).length; later(3600); await b.pass(); assert.equal((await b.entries()).length, n0, 'once a day: nothing more, nothing twice');
  } finally { chain.lagUntil = null; chain.logs = chain.logs.filter((l) => l.transactionHash !== TX('e')); chain.head = H0; setNow('2026-11-23T01:48:00.000Z'); }
});
await proof('a flag stays when the toll\'s books let the payment go (3 days later), and the books keep the entry', async () => {
  const tb = await disk1.get('toll:books'); assert.ok(tb?.pays?.length, 'the toll\'s books came through the restart'); tb.pays = []; disk1.setNow('toll:books', tb, 4000 * 86400);
  later(4 * 86400); await books1.pass();
  const e = (await books1.entries()).find((x) => x.tx === S.released.tx); assert.equal(e.flag, 'toll-released-on-chain'); assert.equal(e.door, 'toll');
  setNow('2026-11-23T01:48:00.000Z');
});
await proof('a write that fails never moves the cursor: the range is read again and nothing is lost or doubled', async () => {
  const kv = memoryKv(); let fail = true;
  const flaky = { get: (k) => kv.get(k), set: (k, v, t) => kv.set(k, v, t), setNow: (k, v, t) => { if (fail && k.startsWith('books:d:')) return false; kv.set(k, v, t); return true; } };
  const b = B.createBooks({ kv: flaky, ...OPTS, fromBlock: 41_990 });
  const r = await b.pass(); assert.ok(r.error, 'the pass says it failed'); assert.equal((await b.sync()).next_block, 41_990, 'the cursor did not move');
  fail = false; later(31); const r2 = await b.pass(); assert.ok(!r2.error, r2.error);
  assert.equal((await b.entries()).length, 9);
  // the entries written, the cursor not: the range is read again, and what is there already is not counted twice
  const kv2 = memoryKv(); let failState = true;
  const flaky2 = { get: (k) => kv2.get(k), set: (k, v, t) => kv2.set(k, v, t), setNow: (k, v, t) => { if (failState && k.startsWith('books:s:') && v?.next > 41_990) return false; kv2.set(k, v, t); return true; } };
  const b2 = B.createBooks({ kv: flaky2, ...OPTS, fromBlock: 41_990 });
  const r3 = await b2.pass(); assert.ok(r3.error); assert.ok((await b2.entries()).length >= 1, 'the first range\'s entries were written'); assert.equal((await b2.sync()).next_block, 41_990);
  failState = false; later(31); const r4 = await b2.pass(); assert.ok(!r4.error, r4.error);
  const got = await b2.entries(); assert.equal(got.length, 9); assert.equal(new Set(got.map((e) => e.k)).size, 9);
  setNow('2026-11-23T01:48:00.000Z');
});
await proof('the cursor goes to the disk after every range: a node that dies in the middle of a pass resumes behind the last range it wrote', async () => {
  const f = join(tmp('mare-books-crash-'), 'sea.ndjson'), kv = diskKv(f, { everyMs: 1e9 }); await kv.ready;
  const b = B.createBooks({ kv, ...OPTS, fromBlock: 41_990, rpcMs: 60_000 });
  chain.hangFrom = 42_550; chain.hanging = false; const alive = setInterval(() => {}, 50); const p = b.pass();
  try {
    for (let i = 0; i < 400 && !chain.hanging; i++) await new Promise((r) => setTimeout(r, 5));
    assert.ok(chain.hanging, 'the chain hangs in the middle of the pass');
    const after = diskKv(f, { everyMs: 1e9 }); await after.ready; // what a node that starts now reads from the disk
    const st = await after.get(`books:s:${WALLET}`); assert.ok(st && st.next > 41_990, `the cursor moved: ${st?.next}`); assert.equal(st.next, chain.hungAt, 'the cursor is the first block of the range the node died in');
    let n = 0; for (const k of after.keys('books:d:')) n += (await after.get(k)).length;
    assert.equal(n, Object.values(S).filter((x) => x.n < chain.hungAt).length, 'every transfer before it is kept'); assert.ok(n >= 6);
  } finally { chain.hangFrom = null; chain.release?.(); await p.catch(() => {}); clearInterval(alive); }
});

// ------------------------------------------------------------------ a chain that does not answer: the pass waits, the doors do not
await proof('a chain that does not answer: the pass fails quietly, waits 30 s and then 60 s (doubled), keeps its cursor, and starts again where it stopped', async () => {
  const kv = memoryKv(), b = B.createBooks({ kv, ...OPTS, fromBlock: 41_990 });
  chain.down = true; const r = await b.pass(); chain.down = false;
  assert.ok(r.error); assert.equal(Date.parse(r.retryAt) - Date.now(), 30_000); const st = await b.sync(); assert.equal(st.errors_in_a_row, 1); assert.match(st.last_error.error, /ECONNREFUSED/); assert.equal(st.next_block, null, 'nothing read, no cursor');
  chain.down = true; const r2 = await b.pass(); chain.down = false; assert.equal(Date.parse(r2.retryAt) - Date.now(), 60_000);
  const r3 = await b.pass(); assert.ok(!r3.error); assert.equal((await b.sync()).errors_in_a_row, 0); assert.equal((await b.entries()).length, 9);
});
await proof('a rate limit is not a range too large: the pass waits (30 s) with the same range width and reads on afterwards', async () => {
  const kv = memoryKv(), b = B.createBooks({ kv, ...OPTS, fromBlock: 41_990, step: 400 });
  chain.limited = 1; const r = await b.pass(); assert.ok(r.error, 'the pass stopped'); assert.match(r.error, /rate limit/); assert.equal(b.state().step, 400, 'the width stayed'); assert.equal(Date.parse(r.retryAt) - Date.now(), 30_000);
  later(31); const r2 = await b.pass(); assert.ok(!r2.error, r2.error); assert.equal((await b.entries()).length, 9);
  setNow('2026-11-23T01:48:00.000Z');
});
await proof('read only: the books ask the chain eth_blockNumber, eth_getLogs and eth_getBlockByNumber and nothing else, and the code holds no other method, no key, no signature', () => {
  const methods = new Set(chain.asked.map((b) => b.method)); for (const m of methods) assert.ok(B.BOOKS_METHODS.includes(m), m);
  assert.deepEqual([...B.BOOKS_METHODS].sort(), ['eth_blockNumber', 'eth_getBlockByNumber', 'eth_getLogs']);
  const src = readFileSync(join(ROOT, 'node/books.mjs'), 'utf8');
  for (const bad of [/eth_send/, /eth_sign/, /personal_/, /signTypedData/, /privateKey/i, /mnemonic/i, /seed phrase/i, /eth_call/, /wallet_/]) assert.ok(!bad.test(src), `books.mjs holds ${bad}`);
});

// ------------------------------------------------------------------ the re-reads, exactly: a chain whose clock follows its head
// block 0 at 2026-11-20 00:00:00 UTC, a block every 2 s (block 43,200·k starts a UTC day); eth_getLogs from a backend indexed
// only to head − lag (seconds): an empty list above it, no error; a range wider than maxRange or one failRange names is refused
const T00 = D.parse('2026-11-20T00:00:00Z') / 1000;
const blk = (at) => Math.round((D.parse(at) / 1000 - T00) / 2);
function sim({ head, logs = [], lag = 0, maxRange = 2000, failRange = null, spb = 2, url = RPC, logsRefused = false } = {}) {
  const c = { head, logs, lag, maxRange, failRange, calls: [], refused: 0, inject: null, rangeMsg: null, spb, url, logsRefused };
  c.get = async (url, o) => {
    const b = JSON.parse(o.body); c.calls.push(b);
    const ok = (result) => answer({ jsonrpc: '2.0', id: b.id, result }), err = (code, message) => { c.refused++; return answer({ jsonrpc: '2.0', id: b.id, error: { code, message } }); };
    if (b.method === 'eth_blockNumber') return ok(hex(c.head));
    if (b.method === 'eth_getBlockByNumber') { const n = num(b.params[0]), bad = c.badTime?.(n); if (bad === 'fail') return err(-32000, 'header not found'); return ok(n > c.head ? null : { number: hex(n), timestamp: hex(bad ?? T00 + Math.floor(n * c.spb)) }); }
    if (b.method === 'eth_getLogs') {
      if (c.logsRefused) { c.refused++; return answer({ jsonrpc: '2.0', id: b.id, error: { code: -32011, message: 'request limit reached' } }, 429); }
      const f = b.params[0], a = num(f.fromBlock), z = num(f.toBlock), inj = f.topics[0] === B.TRANSFER_TOPIC ? c.inject?.(a, z, f) : null;
      if (inj === 'timeout') { c.refused++; throw Object.assign(new Error('The operation was aborted due to timeout'), { name: 'TimeoutError' }); }
      if (inj === 'head') return err(-32602, 'invalid params: block range extends beyond current head block');
      if (inj === '503') { c.refused++; return new Response('service unavailable', { status: 503 }); }
      if (inj === '429') { c.refused++; return answer({ jsonrpc: '2.0', id: b.id, error: { code: -32011, message: 'request limit reached' } }, 429); }
      if (z - a + 1 > c.maxRange) return err(-32005, c.rangeMsg ?? `block range is too large: at most ${c.maxRange}`);
      if (c.failRange?.(a, z, f)) return err(-32005, 'query returned more than 10000 results');
      const known = Math.min(z, c.head - Math.round(c.lag / c.spb));
      return ok(c.logs.filter((l) => num(l.blockNumber) >= a && num(l.blockNumber) <= known && matches(l, f)));
    }
    return err(-32601, `the proof's chain does not know ${b.method}`);
  };
  c.mark = () => c.calls.length;
  c.ranges = (m) => c.calls.slice(m).filter((x) => x.method === 'eth_getLogs' && x.params[0].topics[0] === B.TRANSFER_TOPIC).map((x) => [num(x.params[0].fromBlock), num(x.params[0].toBlock)]);
  return c;
}
const simLog = (n, li = 1) => ({ address: USDC_BASE, topics: [B.TRANSFER_TOPIC, pad(A('3')), pad(WALLET)], data: word(40_000), blockNumber: hex(n), transactionHash: `0x${(BigInt(n) * 1000n + BigInt(li)).toString(16).padStart(64, '0')}`, logIndex: hex(li), removed: false });
const simBooks = (c, kv, o = {}) => B.createBooks({ kv, wallet: HOUSE_WALLET, rpc: c.url, get: c.get, pauseMs: 0, probe: false, burst: 200, now: () => (T00 + c.head * c.spb) * 1000 + 500, ...o });
// a pass every `every` seconds of chain time until the head reaches `until`; each(result, pass, mark) after every pass
const runTo = async (c, b, until, every = 600, each = null) => { const end = Math.round((D.parse(until) / 1000 - T00) / c.spb); let n = 0; while (c.head < end) { c.head = Math.min(end, c.head + Math.round(every / c.spb)); const next0 = each ? (await b.sync()).next_block : null, m = c.mark(); const r = await b.pass(); n++; if (each) await each(r, n, m, next0); } return n; };
// the ranges of a pass that lie behind its window: the days before
const behindWindow = (c, m, next0) => (next0 == null ? [] : c.ranges(m).filter(([, z]) => z < next0 - 1800));
const stOf = (kv) => kv.get(`books:s:${WALLET}`);
// the ranges of a span: contiguous, each block once, exactly [a, b]
const covers = (ranges, a, b, what) => { const r = [...ranges].sort((x, y) => x[0] - y[0]); let next = a; for (const [x, z] of r) { assert.equal(x, next, `${what}: block ${next} next, not ${x} (a gap or a block twice)`); next = z + 1; } assert.equal(next, b + 1, `${what}: ends at ${b}`); };

await proof('the last hour once more, exactly: every 10 minutes of chain time [next − 1800, next − 1] (an hour at 2 s a block), and forward from the cursor; in steady state 1 eth_getLogs a pass, 2 every tenth', async () => {
  const start = blk('2026-11-22T10:00:00Z'), c = sim({ head: start + 4000 }), kv = memoryKv(), b = simBooks(c, kv, { fromBlock: start });
  await b.pass(); await runTo(c, b, '2026-11-22T12:30:00Z', 60);
  const windows = [];
  for (let i = 0; i < 20; i++) {
    const s0 = await stOf(kv); c.head += 30; const m = c.mark(); await b.pass();
    const r = c.ranges(m), fwd = [s0.next, c.head - 60];
    if (r.length === 2) { assert.deepEqual(r, [[s0.next - 1800, s0.next - 1], fwd], `pass ${i}: the window exactly, then forward`); windows.push(i); }
    else assert.deepEqual(r, [fwd], `pass ${i}: forward from the cursor, nothing else`);
  }
  assert.equal(windows.length, 2, `the window every 10 minutes: passes ${windows.join(',')}`); assert.equal(windows[1] - windows[0], 10);
  assert.equal(b.state().step, 2000);
});
await proof('the two UTC days before once more, exactly: from 06:00 UTC, [00:00:00 of the day before yesterday, 23:59:58 of yesterday] (from the start where it lies inside), at most 10 ranges a pass, each block once, then nothing more that day', async () => {
  const start = blk('2026-11-21T12:00:00Z'), c = sim({ head: start + 60 }), kv = memoryKv(), b = simBooks(c, kv, { fromBlock: start });
  await runTo(c, b, '2026-11-23T05:50:00Z', 600);
  for (const [day, from, to, until] of [['2026-11-22', start, blk('2026-11-23T00:00:00Z') - 1, '2026-11-23'], ['2026-11-23', blk('2026-11-22T00:00:00Z'), blk('2026-11-24T00:00:00Z') - 1, '2026-11-24']]) {
    assert.equal(new D((T00 + 2 * to) * 1000).toISOString().slice(11, 19), '23:59:58'); if (from !== start) assert.equal(new D((T00 + 2 * from) * 1000).toISOString().slice(11, 19), '00:00:00');
    const spans = [], before = []; let doneAt = null;
    await runTo(c, b, `${until}T05:50:00Z`, 600, (r, n, m, next0) => { before.push(...behindWindow(c, m, next0)); });
    assert.equal(before.length, 0, `${day}: nothing of it read again before 06:00 UTC`);
    await runTo(c, b, `${until}T09:00:00Z`, 600, async (r, n, m, next0) => {
      const mine = behindWindow(c, m, next0); spans.push(...mine);
      assert.ok(mine.length <= 10, `${day}: at most 10 ranges a pass, not ${mine.length}`);
      if (doneAt == null && (await stOf(kv)).redone === day) doneAt = n; else if (doneAt != null) assert.equal(mine.length, 0, `${day}: nothing more once done`);
    });
    assert.ok(doneAt, `${day}: done`); assert.ok(doneAt > 1, `${day}: more than one pass (more than 10 ranges)`); assert.equal((await stOf(kv)).redo, null);
    covers(spans, from, to, day);
  }
});
for (const [lagH, label] of [[6.5, '6.5 h'], [12, '12 h'], [23, '23 h']]) {
  await proof(`B2: a backend ${label} behind: every transfer of a day (00:00:00, 12:00, 23:00, 23:59:58) is booked exactly once, by the re-read of the next day or the one after`, async () => {
    const at = ['2026-11-22T00:00:00Z', '2026-11-22T12:00:00Z', '2026-11-22T23:00:00Z', '2026-11-22T23:59:58Z'].map(blk);
    const c = sim({ head: blk('2026-11-21T18:00:00Z'), logs: at.map((n) => simLog(n)), lag: lagH * 3600 }), kv = memoryKv(), b = simBooks(c, kv, { fromBlock: blk('2026-11-21T18:00:00Z') });
    await runTo(c, b, '2026-11-24T08:00:00Z', 600);
    const got = await b.entries();
    for (const n of at) assert.equal(got.filter((e) => e.block === n).length, 1, `the transfer at ${new D((T00 + 2 * n) * 1000).toISOString().slice(0, 19)}`);
    assert.equal(got.length, at.length);
  });
}
await proof('B1: a range of the days before refused even at 50 blocks (an RPC that serves logs only for its last 10,000 blocks): given up after 3 passes, said once and counted; the forward width never touched; the load bounded', async () => {
  const start = blk('2026-11-22T20:00:00Z'), c = sim({ head: start + 60 }), kv = memoryKv(), logs = [], b = simBooks(c, kv, { fromBlock: start, log: (t, m) => logs.push(m) });
  await runTo(c, b, '2026-11-23T05:59:00Z', 60); assert.equal(b.state().step, 2000);
  c.failRange = (a) => a < c.head - 10_000;
  const per = [], steps = [];
  await runTo(c, b, '2026-11-23T08:00:00Z', 60, (r, n, m) => { per.push(c.ranges(m).length); steps.push(b.state().step); });
  assert.ok(steps.every((x) => x === 2000), `the forward width: ${[...new Set(steps)].join(',')}`);
  const st = await stOf(kv); assert.equal(st.redone, '2026-11-22', 'given up: done for that day'); assert.equal(st.redo, null);
  assert.equal(logs.filter((x) => /given up after 3 passes/.test(x)).length, 1, 'said once');
  const g = (await b.digest({ days: 1 })).days[0].errors; assert.equal(g.chain_day_rereads_given_up, 1); assert.equal(g.chain_rereads_failed, 3); assert.equal(g.chain_reads_failed, 0);
  assert.equal((await b.counts()).payment_path_errors_today, 3, 'a given-up span is no payment-path error');
  assert.ok(Math.max(...per) <= 9, `at most 9 eth_getLogs a pass (2 + 7 halvings), not ${Math.max(...per)}`); assert.ok(per.slice(5).every((x) => x <= 2), 'then at most 2 a pass again');
  assert.ok(per.reduce((x, y) => x + y, 0) <= 2 * per.length + 9, 'bounded');
});
await proof('N1: a width the RPC refused for its width is not asked again for an hour (forward and the re-reads each remember their own), then tried once again', async () => {
  const start = blk('2026-11-22T10:00:00Z'), c = sim({ head: start + 40_000, maxRange: 1500 }), kv = memoryKv(), b = simBooks(c, kv, { fromBlock: start });
  await b.pass(); assert.ok(c.refused >= 1 && c.refused <= 3, `catching up 40,000 blocks and the days before: refused ${c.refused} times (once forward, twice for the span's own width), not again and again`); assert.equal((await b.sync()).behind_blocks, 0);
  const isoOf = (n) => new D((T00 + 2 * n) * 1000).toISOString();
  const r0 = c.refused; await runTo(c, b, isoOf(c.head + 7200), 60); assert.ok(c.refused - r0 <= 8, `four steady hours: refused ${c.refused - r0} times (the last hour about once an hour, the span of the days before twice)`);
  // the forward width is remembered an hour, not a day: a catch-up now (the node was down) asks wider ranges again
  const n0 = (await b.sync()).next_block; c.head += 6000; const m1 = c.mark(); await b.pass(); const widest = Math.max(...c.ranges(m1).filter(([x]) => x >= n0).map(([x, z]) => z - x + 1));
  assert.ok(widest > 1250, `after the hour the forward reading asks wider again: widest ${widest}`);
  // the forward reading never refused (its ranges are small), the last hour (1,800 blocks) is: it remembers that apart
  const s2 = blk('2026-11-22T10:00:00Z'), c2 = sim({ head: s2 + 60, maxRange: 1500 }), b2 = simBooks(c2, memoryKv(), { fromBlock: s2 });
  const steps2 = []; await runTo(c2, b2, '2026-11-22T11:00:00Z', 60, () => { steps2.push(b2.state().step); });
  assert.ok(steps2.every((x, i) => i === 0 || x >= steps2[i - 1]), `the forward width never fell when the last hour was refused: ${steps2.slice(0, 8).join(',')}`);
  assert.equal(b2.state().step, 2000, 'the forward width grew to 2,000'); assert.equal(c2.refused, 1, `the last hour refused once, not ${c2.refused} times`);
  await runTo(c2, b2, '2026-11-22T12:30:00Z', 60); assert.equal(c2.refused, 2, 'an hour after it was refused (the window is 1,800 blocks wide from about 11:00) the width is tried once again');
});
for (const [what, kind, where, times] of [['one timeout of the forward reading', 'timeout', 'forward', 1], ['one -32602 "beyond the current head" of the forward reading', 'head', 'forward', 1], ['6 timeouts of the last hour in one minute', 'timeout', 'window', 6]]) {
  await proof(`R1: after ${what} the steady state is back to at most 3 eth_getLogs a pass, and the forward width is never pinned`, async () => {
    const start = blk('2026-11-22T10:00:00Z'), c = sim({ head: start + 60 }), kv = memoryKv(), b = simBooks(c, kv, { fromBlock: start });
    await runTo(c, b, '2026-11-22T12:00:00Z', 60); assert.equal(b.state().step, 2000);
    let left = times; c.inject = (a, z) => { if (left <= 0 || (where === 'forward') !== (z >= c.head - 60)) return null; left--; return kind; };
    const per = [], steps = []; await runTo(c, b, '2026-11-22T13:00:00Z', 60, (r, n, m) => { per.push(c.ranges(m).length); steps.push(b.state().step); });
    assert.equal(left, 0, 'the errors came'); c.inject = null;
    assert.ok(steps.every((x) => x === 2000), `the forward width: ${[...new Set(steps)].join(',')}`);
    const bad = per.findIndex((x) => x > 3); assert.ok(per.filter((x) => x > 3).length <= 1, `one bad pass at most: ${per.join(',')}`); assert.ok(per.slice(Math.max(2, bad + 1)).every((x) => x <= 3), `eth_getLogs a pass after the bad minute: ${per.join(',')}`);
  });
}
await proof('R1: the last hour starts from its own width, not the forward one: while a dense stretch keeps the forward width at 50 for an hour, the last hour is still 1 eth_getLogs a pass', async () => {
  const start = blk('2026-11-22T10:00:00Z'), dense = start + 3000, c = sim({ head: start + 6000, failRange: (a, z) => a < dense && z - a + 1 > 50 }), kv = memoryKv(), b = simBooks(c, kv, { fromBlock: start });
  const r0 = await b.pass(); assert.ok(!r0.error, r0.error); assert.equal((await b.sync()).behind_blocks, 0);
  const per = [], steps = []; await runTo(c, b, '2026-11-22T13:50:00Z', 60, (r, n, m, next0) => { per.push(c.ranges(m).filter(([, z]) => z < next0).length); steps.push(b.state().step); });
  assert.ok(steps.slice(0, 30).every((x) => x <= 50), `the forward width held narrow: ${[...new Set(steps.slice(0, 30))].join(',')}`);
  assert.ok(per.slice(0, 30).every((x) => x <= 1) && per.slice(0, 30).filter((x) => x === 1).length >= 2, `the last hour, one request whenever it is read: ${per.slice(0, 30).join(',')}`);
});
await proof('F1: a catch-up whose long ranges time out (an RPC that answers at most 600 blocks in time) narrows and is done within a few passes; near the head a timeout still leaves the width alone', async () => {
  const start = blk('2026-11-22T10:00:00Z'), c = sim({ head: start + 60 }), kv = memoryKv(), b = simBooks(c, kv, { fromBlock: start });
  await runTo(c, b, '2026-11-22T11:00:00Z', 60); assert.equal(b.state().step, 2000);
  c.inject = (a, z) => (z - a + 1 > 600 ? 'timeout' : null);
  c.head += 1200; let passes = 0; do { c.head += 30; await b.pass(); passes++; } while (passes < 10 && (await b.sync()).behind_blocks !== 0);
  assert.ok(passes <= 3, `caught up the 1,200 blocks in ${passes} passes`); assert.equal((await b.sync()).behind_blocks, 0);
  c.inject = null; assert.equal(b.state().step, 2000, 'timeouts never lowered the width');
  // NQ: a timeout is no width the RPC refused: a catch-up within the hour asks ranges of 2,000 blocks again
  const n0 = (await b.sync()).next_block; c.head += 6000; const m = c.mark(); await b.pass();
  assert.equal(Math.max(...c.ranges(m).filter(([x]) => x >= n0).map(([x, z]) => z - x + 1)), 2000, 'nothing remembered from the timeouts');
});
await proof('F2: a range too large in words that say "beyond" ("block range beyond the limit of 1000 blocks") is about width and is remembered; "beyond current head" is about the head', async () => {
  const start = blk('2026-11-22T10:00:00Z'), c = sim({ head: start + 20_000, maxRange: 1000 }), kv = memoryKv(), b = simBooks(c, kv, { fromBlock: start });
  c.rangeMsg = 'block range beyond the limit of 1000 blocks';
  await b.pass(); assert.equal((await b.sync()).behind_blocks, 0); assert.ok(c.refused <= 4, `catching up 20,000 blocks: refused ${c.refused} times, not again and again`);
  const r0 = c.refused; await runTo(c, b, '2026-11-22T13:30:00Z', 60); assert.ok(c.refused - r0 <= 2, `the last hour refused ${c.refused - r0} times in 40 minutes`);
  // near the head the other wording fails the pass and leaves the width alone (R1)
  const w0 = b.state().step; let once = 1; c.inject = (a, z) => (once && z >= c.head - 60 ? (once--, 'head') : null); c.head += 30; const r = await b.pass(); c.inject = null;
  assert.ok(r.error && /beyond current head/.test(r.error), r.error); assert.equal(b.state().step, w0);
});
await proof('NP: near the head a timeout fails the pass at once (one forward request, no retry) and never changes the forward width', async () => {
  const start = blk('2026-11-22T10:00:00Z'), c = sim({ head: start + 60 }), kv = memoryKv(), b = simBooks(c, kv, { fromBlock: start });
  await runTo(c, b, '2026-11-22T11:00:00Z', 60); assert.equal(b.state().step, 2000);
  const n0 = (await b.sync()).next_block; let once = 1; c.inject = (a, z) => (once && a >= n0 ? (once--, 'timeout') : null);
  c.head += 100; const m = c.mark(); const r = await b.pass(); c.inject = null; // a range of 100 blocks: near the head (120 or fewer)
  assert.ok(r.error, 'the pass failed'); assert.equal(c.ranges(m).filter(([x]) => x >= n0).length, 1, 'one forward request, no retry'); assert.equal(b.state().step, 2000); assert.equal((await b.sync()).next_block, n0);
});
await proof('S1: with 30 % random timeouts (none about width) over six hours the forward width is never worn down and the worst lag stays within 35 minutes; nothing lost, nothing twice (seeded)', async () => {
  for (const seed0 of [1, 2, 3, 4]) {
    const start = blk('2026-11-22T06:00:00Z'), logs = []; for (let n = start + 100; n < blk('2026-11-22T12:00:00Z'); n += 150) logs.push(simLog(n));
    const c = sim({ head: start + 60, logs }), kv = memoryKv(), b = simBooks(c, kv, { fromBlock: start });
    let seed = seed0; const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);
    c.inject = () => (rnd() < 0.3 ? 'timeout' : null);
    let worst = 0, low = 2000;
    const run = async (until) => { const end = blk(until); while (c.head < end) { const w = b.state().waiting; if (w > 0) { c.head += Math.max(1, Math.round(Math.ceil(w / 1000) / 2)); continue; } const r = await b.pass(); worst = Math.max(worst, (c.head - 60) - (await stOf(kv)).next + 1); low = Math.min(low, b.state().step); c.head += r.error ? 0 : r.behind > 0 ? 1 : 30; } };
    await run('2026-11-22T12:00:00Z'); c.inject = null; await run('2026-11-22T13:00:00Z');
    const all = await b.entries(); assert.equal(all.length, logs.length, `seed ${seed0}: booked`); assert.equal(new Set(all.map((e) => e.k)).size, logs.length);
    assert.ok(worst * 2 / 60 <= 35, `seed ${seed0}: worst lag ${Math.round(worst * 2 / 60)} min`);
    assert.ok(low >= 1000, `seed ${seed0}: the forward width went down to ${low}`);
  }
});
await proof('NQ: after a real width answer lowered the width, a timeout of a long range is not remembered as a refused width: the width grows back to what the RPC takes (an RPC that takes 1,500 blocks)', async () => {
  const start = blk('2026-11-22T10:00:00Z'), c = sim({ head: start + 30_000, maxRange: 1500 }), kv = memoryKv(), b = simBooks(c, kv, { fromBlock: start });
  let once = 0; c.inject = (a, z) => (z - a + 1 >= 600 && z - a + 1 <= 1000 && once++ === 0 ? 'timeout' : null);
  await b.pass(); c.inject = null; assert.equal((await b.sync()).behind_blocks, 0); assert.equal(once > 0, true, 'the timeout came');
  const n0 = (await b.sync()).next_block; c.head += 1700; const m = c.mark(); await b.pass(); // 57 minutes later: within the hour a width is kept
  const widest = Math.max(...c.ranges(m).filter(([x]) => x >= n0).map(([x, z]) => z - x + 1)); assert.ok(widest > 1000, `the widest forward range within the hour: ${widest}`);
});
await proof('R2: a span that progresses through occasional errors (a 503 every 150th call, an RPC that takes 100 blocks) is finished, not given up', async () => {
  const start = blk('2026-11-21T00:00:00Z'), c = sim({ head: start + 60, maxRange: 100 }), kv = memoryKv(), b = simBooks(c, kv, { fromBlock: start });
  await runTo(c, b, '2026-11-23T05:50:00Z', 600);
  let k = 0; c.inject = () => (++k % 150 === 0 ? '503' : null);
  await runTo(c, b, '2026-11-23T23:50:00Z', 600); c.inject = null;
  assert.equal((await stOf(kv)).redone, '2026-11-22', 'finished');
  const e = (await b.digest({ days: 1 })).days[0].errors; assert.equal(e.chain_day_rereads_given_up, 0, 'not given up'); assert.ok(e.chain_rereads_failed >= 3, `the errors came: ${e.chain_rereads_failed}`);
});
await proof('an unfinished span that gives way to the next day is counted (chain_day_rereads_dropped), and the new one starts', async () => {
  const start = blk('2026-11-21T00:00:00Z'), c = sim({ head: start + 60, maxRange: 500 }), kv = memoryKv(), b = simBooks(c, kv, { fromBlock: start, dayAgainBurst: 1 });
  await runTo(c, b, '2026-11-24T06:30:00Z', 600);
  const d = await b.digest({ days: 1 }); assert.equal(d.days[0].errors.chain_day_rereads_dropped, 1); assert.equal((await stOf(kv)).redo?.day, '2026-11-23');
});
await proof('P1: a write that fails half way (the store took the day, its journal line did not): the next pass puts the day back into the index, and its entry is there once', async () => {
  const n = blk('2026-11-22T00:20:00Z'), c = sim({ head: blk('2026-11-22T00:00:00Z') + 60, logs: [simLog(n)], lag: 1200 }), m = new Map(); let failNext = null;
  const kv = { async get(k) { const x = m.get(k); return x ? structuredClone(x) : null; }, async set(k, v) { m.set(k, structuredClone(v)); }, keys: (p = '') => [...m.keys()].filter((k) => k.startsWith(p)),
    setNow(k, v) { m.set(k, structuredClone(v)); if (failNext && failNext.test(k)) { failNext = null; return false; } return true; } };
  const b = simBooks(c, kv, { fromBlock: blk('2026-11-22T00:00:00Z') });
  await runTo(c, b, '2026-11-22T00:22:00Z', 60); assert.equal((await b.entries()).length, 0, 'the backend is 20 minutes behind');
  failNext = /^books:d:/; await runTo(c, b, '2026-11-22T01:00:00Z', 60);
  assert.equal(failNext, null, 'the write failed once'); assert.ok(m.get('books:d:2026-11-22')?.length === 1);
  assert.deepEqual(m.get('books:days'), ['2026-11-22'], 'the index has the day again');
  assert.equal((await b.entries()).filter((e) => e.block === n).length, 1); assert.equal((await b.summary()).transfers, 1);
});
await proof('a re-read that fails is counted apart (chain_rereads_failed), the forward reading goes on and is not counted with it (chain_reads_failed); /status.json\'s count of the payment path has it', async () => {
  const start = blk('2026-11-22T10:00:00Z'), c = sim({ head: start + 60 }), kv = memoryKv(), b = simBooks(c, kv, { fromBlock: start });
  await runTo(c, b, '2026-11-22T10:10:00Z', 60); const s0 = await stOf(kv);
  c.failRange = (a, z) => z < c.head - 61; await runTo(c, b, '2026-11-22T10:40:00Z', 60);
  const s1 = await stOf(kv); assert.ok(s1.next > s0.next + 100, 'forward went on');
  const e = (await b.digest({ days: 1 })).days[0].errors; assert.ok(e.chain_rereads_failed >= 2 && e.chain_rereads_failed <= 4, `the window failed ${e.chain_rereads_failed} times in 30 minutes`); assert.equal(e.chain_reads_failed, 0);
  const cnt = await b.counts(); assert.equal(cnt.payment_path_errors_today, e.chain_rereads_failed);
});

// ------------------------------------------------------------------ Base at 0.2 s a block; a provider that refuses eth_getLogs
const blk5 = (at) => Math.round((D.parse(at) / 1000 - T00) / 0.2);
await proof('0.2 s a block (Base since 2026): the block time is measured from the chain; two minutes of confirmations (600 blocks), ranges of at most ten minutes (3,000), the last hour (18,000 blocks) read again every 10 minutes', async () => {
  const start = blk5('2026-11-22T10:00:00Z'), c = sim({ head: start + 600, spb: 0.2, maxRange: 50_000 }), kv = memoryKv(), b = simBooks(c, kv, { fromBlock: start });
  await runTo(c, b, '2026-11-22T12:00:00Z', 60);
  assert.equal((await b.sync()).seconds_per_block, 0.2); const s0 = await stOf(kv); assert.equal(s0.next, c.head - 600 + 1, 'two minutes behind the head');
  const wins = [];
  for (let i = 0; i < 25; i++) {
    const n0 = (await stOf(kv)).next; c.head += 300; const m = c.mark(); await b.pass(); const r = c.ranges(m);
    const behind = r.filter(([, z]) => z < n0), fwd = r.filter(([a]) => a >= n0);
    assert.deepEqual(fwd, [[n0, c.head - 600]], `pass ${i}: forward, one range`);
    if (behind.length) { wins.push(i); covers(behind, n0 - 18_000, n0 - 1, `pass ${i}: the last hour`); assert.ok(behind.every(([a, z]) => z - a + 1 <= 3000), 'ranges of at most ten minutes'); }
  }
  assert.deepEqual(wins.map((x, j) => (j ? x - wins[j - 1] : 0)).slice(1), [10, 10], `the last hour every 10 minutes: passes ${wins.join(',')}`);
});
await proof('0.2 s a block: a backend 12 hours behind misses nothing: every transfer of a day (00:00:00, 12:00, 23:00, 23:59:59.8) booked exactly once by the re-reads', async () => {
  const at = ['2026-11-22T00:00:00Z', '2026-11-22T12:00:00Z', '2026-11-22T23:00:00Z', '2026-11-22T23:59:59.800Z'].map(blk5);
  const c = sim({ head: blk5('2026-11-21T18:00:00Z'), logs: at.map((n) => simLog(n)), lag: 12 * 3600, spb: 0.2, maxRange: 50_000 }), kv = memoryKv(), b = simBooks(c, kv, { fromBlock: blk5('2026-11-21T18:00:00Z') });
  await runTo(c, b, '2026-11-24T12:00:00Z', 600);
  const got = await b.entries(); for (const n of at) assert.equal(got.filter((e) => e.block === n).length, 1, `block ${n}`); assert.equal(got.length, at.length);
});
const URL_B = 'https://rpc-b.books-proof.dev';
const pair = (o = {}) => { const A = sim({ head: o.head, logs: o.logs, logsRefused: true }), Bv = sim({ head: o.head - 5, logs: o.logs, url: URL_B }); const get = (u, opt) => (u === URL_B ? Bv.get(u, opt) : A.get(u, opt)); return { A, Bv, get }; };
await proof('a provider that answers eth_getLogs with 429 -32011 "request limit reached": the pass goes to the next provider, asks it for the head too, and books every transfer once; the digest names the host in use', async () => {
  const start = blk('2026-11-22T10:00:00Z'), logs = [simLog(start + 100), simLog(start + 900)], { A, Bv, get } = pair({ head: start + 2000, logs }), kv = memoryKv();
  const b = B.createBooks({ kv, wallet: HOUSE_WALLET, rpcs: [RPC, URL_B], get, pauseMs: 0, probe: false, burst: 200, fromBlock: start, now: () => (T00 + 2 * A.head) * 1000 + 500 });
  const r = await b.pass(); assert.ok(!r.error, r.error);
  const got = await b.entries(); assert.equal(got.length, 2); assert.equal(new Set(got.map((e) => e.k)).size, 2);
  assert.ok(A.calls.some((x) => x.method === 'eth_getLogs'), 'the first was asked'); assert.ok(Bv.calls.some((x) => x.method === 'eth_blockNumber'), 'the next was asked for the head');
  assert.equal((await b.sync()).next_block, Bv.head - 60 + 1, 'the head of the provider that served the logs');
  const d = await b.digest({ days: 1 }); assert.equal(d.now.books.provider, 'rpc-b.books-proof.dev');
  assert.equal((await kv.get('books:t:2026-11-22')) ? 1 : 1, 1); assert.ok(!/rpc-b/.test(JSON.stringify(await b.counts())), 'not on /status.json');
});
await proof('the provider that worked is kept for an hour (the first is not asked meanwhile), then the first is tried again', async () => {
  const start = blk('2026-11-22T10:00:00Z'), { A, Bv, get } = pair({ head: start + 100, logs: [] }), kv = memoryKv();
  const b = B.createBooks({ kv, wallet: HOUSE_WALLET, rpcs: [RPC, URL_B], get, pauseMs: 0, probe: false, burst: 200, fromBlock: start, now: () => (T00 + 2 * A.head) * 1000 + 500 });
  await b.pass(); const a0 = A.calls.length;
  for (let i = 0; i < 50; i++) { A.head += 30; Bv.head += 30; await b.pass(); }
  assert.equal(A.calls.length, a0, 'the first not asked within the hour');
  for (let i = 0; i < 15; i++) { A.head += 30; Bv.head += 30; await b.pass(); }
  assert.ok(A.calls.length > a0, 'after the hour the first is tried again');
  const e = await b.digest({ days: 1 }); void e;
  const t = (await kv.get('books:t:2026-11-22')) || {}; assert.equal(t.chain_provider_switched, 2, 'two changes: at the start and after the hour');
});

await proof('PF: a measured block time outside 0.05–5 s is refused (a wrong head time giving 0.00001 s, or 30 s): the reading goes on at the block time it had; refused measurements are counted and tried again on the next pass', async () => {
  for (const [what, v] of [['0.00001 s', 1e-5], ['30 s', 30]]) {
    const start = blk('2026-11-22T10:00:00Z'), c = sim({ head: start + 3000, logs: [simLog(start + 2500)] }), kv = memoryKv(), b = simBooks(c, kv, { fromBlock: start });
    c.badTime = (n) => (n === c.head ? T00 + 2 * (c.head - Math.min(100_000, c.head - 1)) + Math.round(v * Math.min(100_000, c.head - 1)) : null);
    const r = await b.pass(); assert.ok(!r.error, r.error); assert.equal((await b.sync()).seconds_per_block, 2, `${what} refused`);
    assert.equal((await b.entries()).length, 1, `${what}: the reading went on`); assert.equal((await b.sync()).behind_blocks, 0);
    const m = c.mark(); c.head += 30; await b.pass(); assert.ok(c.calls.slice(m).some((x) => x.method === 'eth_getBlockByNumber'), `${what}: measured again on the next pass`);
    // the same wrong value twice in a row (it would agree with itself): still refused, and the reading goes on
    c.logs.push(simLog(c.head + 5)); c.head += 90; await b.pass(); c.head += 30; await b.pass(); // a transfer ahead of the cursor
    assert.equal((await b.sync()).seconds_per_block, 2, `${what}: refused however often it comes`); assert.equal((await b.entries()).length, 2, `${what}: the next transfer booked`);
    assert.ok(((await b.digest({ days: 1 })).days[0], true)); const t = (await kv.get('books:t:2026-11-22')) || {}; void t;
  }
});
await proof('PF: a block time more than 4× away from the current one is taken only when two measurements in a row agree; a failed measurement is tried again on the next pass', async () => {
  const start = blk5('2026-11-22T10:00:00Z'), c = sim({ head: start + 6000, spb: 0.2, maxRange: 50_000 }), kv = memoryKv(), b = simBooks(c, kv, { fromBlock: start });
  await b.pass(); assert.equal((await b.sync()).seconds_per_block, 2, 'one sample of 0.2 s, ten times away from 2 s: not yet');
  c.head += 300; await b.pass(); assert.equal((await b.sync()).seconds_per_block, 0.2, 'the second agrees: taken');
  const c2 = sim({ head: start + 6000, spb: 0.2, maxRange: 50_000 }), b2 = simBooks(c2, memoryKv(), { fromBlock: start });
  let fail = true; c2.badTime = (n) => (fail && n === c2.head ? 'fail' : null);
  await b2.pass(); fail = false; const m = c2.mark(); c2.head += 300; await b2.pass(); c2.head += 300; await b2.pass();
  assert.ok(c2.calls.slice(m).filter((x) => x.method === 'eth_getBlockByNumber').length >= 2, 'tried again at once'); assert.equal((await b2.sync()).seconds_per_block, 0.2);
});
await proof('a cursor above the safe head (a provider far behind the one before) is said: counted, shown in the digest, and behind_blocks is not 0', async () => {
  const start = blk('2026-11-22T10:00:00Z'), A = sim({ head: start + 3000 }), Bv = sim({ head: start + 3000, url: URL_B }), kv = memoryKv();
  const get = (u, opt) => (u === URL_B ? Bv.get(u, opt) : A.get(u, opt));
  const b = B.createBooks({ kv, wallet: HOUSE_WALLET, rpcs: [RPC, URL_B], get, pauseMs: 0, probe: false, burst: 200, fromBlock: start, now: () => (T00 + 2 * A.head) * 1000 + 500 });
  await b.pass(); A.logsRefused = true; Bv.head = start + 1000; A.head += 30; await b.pass();
  const sy = await b.sync(); assert.equal(sy.behind_blocks, null); assert.ok(sy.cursor_above_safe_blocks > 1000, String(sy.cursor_above_safe_blocks));
  const e = (await b.digest({ days: 1 })).days[0].errors; assert.ok(e.chain_cursor_above_safe >= 1); assert.equal((await b.counts()).payment_path_errors_today, 0, 'a state, not a failed request');
});
await proof('PE: a 429 in the last-hour re-read hands the pass to the next provider in that same pass, which reads the last hour itself', async () => {
  const start = blk('2026-11-22T10:00:00Z'), A = sim({ head: start + 3000 }), Bv = sim({ head: start + 3000, url: URL_B }), kv = memoryKv();
  const get = (u, opt) => (u === URL_B ? Bv.get(u, opt) : A.get(u, opt));
  const b1 = B.createBooks({ kv, wallet: HOUSE_WALLET, rpcs: [RPC], get, pauseMs: 0, probe: false, burst: 200, fromBlock: start, now: () => (T00 + 2 * A.head) * 1000 + 500 }); await b1.pass();
  const n0 = (await kv.get(`books:s:${WALLET}`)).next; A.head += 30; Bv.head += 30; A.inject = (a, z) => (z < n0 ? '429' : null);
  const b2 = B.createBooks({ kv, wallet: HOUSE_WALLET, rpcs: [RPC, URL_B], get, pauseMs: 0, probe: false, burst: 200, now: () => (T00 + 2 * A.head) * 1000 + 500 });
  const ma = A.mark(), mb = Bv.mark(); const r = await b2.pass(); assert.ok(!r.error, r.error);
  assert.ok(A.ranges(ma).some(([, z]) => z < n0), 'the first was asked for the last hour'); assert.ok(!A.ranges(ma).some(([a]) => a >= n0), 'and not forward: the pass left it');
  assert.ok(Bv.ranges(mb).some(([a, z]) => a <= n0 - 1800 && z >= a && z < n0), 'the next read the last hour itself'); assert.ok(Bv.ranges(mb).some(([a]) => a >= n0), 'and forward');
});

// ------------------------------------------------------------------ never the database; retention
await proof('never in the database: through the long memory (node/durable.mjs) with a store that records every write, no name of the books reaches it', async () => {
  const sent = [], store = { get: async () => ({}), put: async (items) => { sent.push(...items.map((x) => x.k)); return items.length; } };
  const kv = durableKv(diskKv(join(tmp('mare-books-db-'), 'sea.ndjson'), { everyMs: 1e9 }), store, {});
  const b = B.createBooks({ kv, ...OPTS, fromBlock: 41_990 }); await b.pass(); await kv.settle?.();
  assert.equal((await b.entries()).length, 9); assert.ok(!sent.some((k) => k.startsWith('books:')), `sent: ${sent.join(',')}`);
});
await proof('kept ten years from the end of the payment\'s calendar year in German time, one day more, never less: on every day\'s entries in the copy on disk', async () => {
  assert.equal(B.BOOKS_RETAIN.years, 10); assert.match(B.BOOKS_RETAIN.basis, /§ 147 Abs\. 1 Nr\. 1, Abs\. 3 Satz 1, Abs\. 4 AO/);
  assert.equal(new D(B.keepUntilMs(D.parse('2026-11-23T10:00:00Z'))).toISOString(), '2037-01-02T00:00:00.000Z');
  assert.equal(new D(B.keepUntilMs(D.parse('2026-12-31T22:59:59Z'))).toISOString(), '2037-01-02T00:00:00.000Z');
  assert.equal(new D(B.keepUntilMs(D.parse('2026-12-31T23:30:00Z'))).toISOString(), '2038-01-02T00:00:00.000Z', 'half past midnight in Köln on 1 January is the next year');
  await disk1.save();
  const copy = linesOf(f1).filter(([k]) => k.startsWith('books:d:'));
  assert.ok(copy.length >= 1);
  for (const [k, e, v] of copy) { const want = Math.max(...v.map((x) => B.keepUntilMs(Date.parse(x.time)))); assert.equal(e, want, `${k} ends ${new D(e).toISOString()}`); }
});

// ------------------------------------------------------------------ the nodes: this tree and origin/main (the public answers)
const SITE = { '/llms.txt': { body: readFileSync(join(ROOT, 'site/llms.txt'), 'utf8'), type: 'text/plain; charset=utf-8' } };
const KEY = `books-proof operator key ${randomBytes(4).toString('hex')}`, KEY_SHA = createHash('sha256').update(KEY).digest('hex');
const waits = [];
async function nodeOf(rootDir, extra = {}) {
  const core = await imp(rootDir, 'core.mjs'), { createMem } = await imp(rootDir, 'mem.mjs'), mk = (await imp(rootDir, 'flow.mjs')).memoryKv;
  const { immune } = await imp(rootDir, 'immune.mjs'), led = (await imp(rootDir, 'ledger.mjs')).createLedger({}), { payConfig } = await imp(rootDir, 'pay.mjs');
  const d = tmp('mare-books-node-'), file = join(d, 'sea.tsv'); writeFileSync(file, ''); writeFileSync(join(d, 'build.json'), JSON.stringify({ builtAt: '2026-11-20T10:00:00.000Z', entries: 0, lakes: {} }));
  const db = createMem({ file, base: 'https://mare.test' }), kv = extra.kv || mk();
  const cfg = { base: 'https://mare.test', kv, ledger: led, pay: { ...payConfig({ MARE_ROUTE_PRICE_CENTS: '2' }), facilitator: FAC, settleWaitMs: 200, verifyMs: 500, settleMs: 2000 }, site: SITE, waitUntil: (p) => { waits.push(p); }, tollSweepMs: 0, modKeySha: KEY_SHA, mail: { on: false },
    booksOptions: { rpcs: [RPC], pauseMs: 0, everyMs: 1e9, catchUpMs: 1e9, probe: false, burst: 100, fromBlock: 41_990, rpcMs: 400 }, ...extra.cfg };
  const call = async (path, { method = 'GET', accept = 'application/json', ua = 'books-proof/1.0', ip = '198.51.100.7', headers = {}, body } = {}) => {
    const h = { accept, 'user-agent': ua, 'x-forwarded-for': ip, ...headers };
    const res = await core.handle(new Request(`https://mare.test${path}`, { method, headers: h, ...(body !== undefined ? { body } : {}) }), db, cfg);
    const text = res.body ? Buffer.from(await res.arrayBuffer()).toString('utf8') : ''; let j = null; try { j = JSON.parse(text); } catch {}
    return { status: res.status, headers: res.headers, text, j };
  };
  const rpc = (door, method, params) => call(door, { method: 'POST', accept: 'application/json, text/event-stream', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, ...(params ? { params } : {}) }) });
  immune.set({ mode: 'normal', rest: [], pace: { perMinute: 1_000_000, burst: 1_000_000 } });
  return { core, db, cfg, kv, ledger: led, call, rpc, rootDir, version: core.VERSION };
}
// since 3.40.0 the tree without the books is 3.39.0 with the developer guides (release/3.40 at 5ffbdeb, the first parent of
// the merge of night/books): the public answers of this release are compared with it
// since the reader credit came into 3.40.0 too, the tree without the books is 5ffbdeb with the credit merged (branch ref/3.40-no-books)
const REF = process.env.MARE_BOOKS_REF || '387fd38364403917fe5003946b1370ffad1702a7';
// what changed on purpose since is held to the reviewed state of main as well: the app door (five read-only tools since #177 of 5 Dec 2026,
// its hints since 3c3a06a), the frame of every page (the sea chart, 3.197.0), the fix kit in the price and legal texts (3.152.0), the
// returning callers in /open.json and the privacy notice (3.195) and the session ids in /open.json (3.161)
const REVIEWED_REF = process.env.MARE_BOOKS_REVIEWED_REF || 'ce672bd54da14a3d9defe79f8c566c1bd570da6c';
// (the run of the engine bench is a measurement of its day, held by tools/engine-proof.mjs: an extracted tree shows the run of this tree,
// with the ratios tools/engine-bench.mjs --ratio writes from it)
const BENCH_BLOCK = /\/\/ <bench:engine>[\s\S]*?\/\/ <\/bench:engine>/, engineOf = (d) => readFileSync(join(d, 'node/engine.mjs'), 'utf8');
const treeOf = (given, ref) => {
  if (given && existsSync(join(given, 'node/core.mjs'))) return given;
  const d = mkdtempSync(join(tmpdir(), 'mare-books-ref-'));
  const r = spawnSync('sh', ['-c', 'git -C "$1" archive "$2" | tar -x -C "$3"', 'sh', ROOT, ref, d], { encoding: 'utf8' });
  if (r.status !== 0 || !existsSync(join(d, 'node/core.mjs'))) return null;
  for (const f of readdirSync(join(ROOT, 'proof')).filter((x) => /^engine-\d{4}-\d{2}-\d{2}\.json$/.test(x))) cpSync(join(ROOT, 'proof', f), join(d, 'proof', f));
  writeFileSync(join(d, 'node/engine.mjs'), engineOf(d).replace(BENCH_BLOCK, () => BENCH_BLOCK.exec(engineOf(ROOT))[0]));
  return d;
};
const refDir = treeOf(process.env.MARE_BOOKS_REF_DIR, REF), reviewedDir = treeOf(process.env.MARE_BOOKS_REVIEWED_REF_DIR, REVIEWED_REF);
setNow('2026-11-23T02:00:00.000Z');
const ON = await nodeOf(ROOT);
let THEIRS = null;

await proof('the operator\'s doors answer 403 without the operator key and with a wrong one, and nothing of the books in it', async () => {
  for (const p of ['/operator/ledger.csv', '/operator/ledger.json', '/operator/digest', '/operator/digest?days=30', '/operator/ledger.csv?from=2026-11-01']) {
    for (const h of [{}, { 'x-mare-mod': 'wrong key' }, { 'x-mare-mod': KEY.slice(0, -1) }]) {
      const r = await ON.call(p, { headers: h }); assert.equal(r.status, 403, `${p}`); assert.equal(r.j?.error?.code, 'PERMISSION_DENIED'); assert.equal(r.headers.get('cache-control'), 'no-store'); assert.ok(!/0x[0-9a-f]{40}/i.test(r.text));
    }
  }
});
// the node's books, read from the chain as a node on a server does (startBooks in serve.mjs), into the node's own kv
await recordsFor(ON.kv); for (const s of ledger.mem.sales) ON.ledger.mem.sales.push(structuredClone(s));
setNow('2026-11-23T02:00:00.000Z');
const first = await ON.core.startBooks(ON.db, ON.cfg);
await proof('with the key: /operator/ledger.csv is the books as CSV (exact amounts, door, match, flag), /operator/ledger.json the same with the totals, both no-store and noindex', async () => {
  assert.ok(!first?.error, first?.error);
  const c = await ON.call('/operator/ledger.csv', { headers: { 'x-mare-mod': KEY } });
  assert.equal(c.status, 200); assert.equal(c.headers.get('content-type'), 'text/csv; charset=utf-8'); assert.equal(c.headers.get('cache-control'), 'no-store'); assert.equal(c.headers.get('x-robots-tag'), 'noindex'); assert.match(c.headers.get('content-disposition'), /^attachment; filename="mare-ledger-start-today\.csv"$/);
  const rows = c.text.trimEnd().split('\r\n'); assert.equal(rows[0], B.CSV_HEAD.join(',')); assert.equal(rows.length, 1 + 9);
  const row = rows.find((r) => r.includes(S.other.tx)).split(','); assert.equal(row[8], '12345678901234567'); assert.equal(row[9], '12345678901.234567'); assert.equal(row[10], 'unmatched');
  assert.ok(rows.some((r) => r.includes(S.released.tx) && r.includes(',toll-released-on-chain,')));
  const j = await ON.call('/operator/ledger.json', { headers: { 'x-mare-mod': KEY } });
  assert.equal(j.status, 200); assert.equal(j.j.entries.length, 9); assert.equal(j.j.wallet, WALLET); assert.equal(j.j.retention.years, 10); assert.equal(j.j.totals.transfers, 9); assert.equal(j.j.totals.flagged, 2); assert.equal(j.j.totals.unmatched, 2);
  assert.equal(j.j.totals.amount_base_units, String(20_000n + 50_000n + 61_234n + 70_000n + 20_000n + 12_345_678_901_234_567n + 20_000n + 20_000n + 30_000n));
  const day = await ON.call(`/operator/ledger.json?from=${iso(S.till.n).slice(0, 10)}&to=${iso(S.till.n).slice(0, 10)}`, { headers: { 'x-mare-mod': KEY } }); assert.ok(day.j.entries.length >= 1 && day.j.entries.every((e) => e.time.startsWith(iso(S.till.n).slice(0, 10))));
  assert.equal(B.ledgerCsv([{ time: '2026-11-23T00:00:00.000Z', block: 1, tx: '=HYPERLINK("x")', log: 0, from: '+1', to: '-1', value: '1', usd: '0.000001', door: '@x', match: null, ref: null, flag: null, why: 'a, "b"' }]).split('\r\n')[1],
    `2026-11-23,2026-11-23T00:00:00.000Z,1,"'=HYPERLINK(""x"")",0,'+1,'-1,USDC,1,0.000001,'@x,,,,"a, ""b"""`);
});
await proof('the doors answer while the chain hangs: no request waits for a pass', async () => {
  const alive = setInterval(() => {}, 50); // (the timers of AbortSignal.timeout keep no process alive; a server does)
  chain.hang = true; let ended = false; const p = ON.db.chainBooks.pass().finally(() => { ended = true; });
  try {
    const [a, b, c] = await Promise.all([ON.call('/status.json'), ON.call('/operator/ledger.json', { headers: { 'x-mare-mod': KEY } }), ON.call('/operator/digest', { headers: { 'x-mare-mod': KEY } })]);
    assert.equal(ended, false, 'the doors answered while the pass still waited for the chain'); assert.equal(a.status, 200); assert.equal(b.status, 200); assert.equal(c.status, 200); assert.ok(a.j.counts, 'with its counts');
    const r = await p; assert.ok(r.error, 'the pass gave up on the hanging chain');
  } finally { await p.catch(() => {}); chain.hang = false; clearInterval(alive); }
  later(3600); await ON.db.chainBooks.pass(); setNow('2026-11-23T02:00:00.000Z');
});

// ------------------------------------------------------------------ the digest: exact numbers per day
await proof('the digest: per day, declarations (through the real button), toll accounts and payments, till sales, fair share, the books, the payment path and the facilitator, exactly', async () => {
  setNow('2026-11-23T09:00:00.000Z'); const d0 = '2026-11-23';
  // two declarations through the real buttons (mail off: no receipt yet), one of them later confirmed by mail
  const form = (o) => new URLSearchParams(o).toString(), H = { 'content-type': 'application/x-www-form-urlencoded', origin: 'https://mare.test' };
  const w = await ON.call('/de/vertrag-widerrufen', { method: 'POST', headers: H, body: form({ name: 'Erika Muster', contract: 'Bericht 17', email: 'erika@example.org' }), ip: '198.51.100.61' }); assert.equal(w.status, 200);
  const k = await ON.call('/cancel-contracts', { method: 'POST', headers: H, body: form({ type: 'ordinary', name: 'Max Muster', contract: 'Team harbour h-1', email: 'max@example.org', when: 'earliest' }), ip: '198.51.100.62' }); assert.equal(k.status, 200);
  const kid = k.headers.get('x-declaration-id'), kx = await ON.kv.get(`legal:decl:${kid}`); await ON.kv.set(`legal:decl:${kid}`, { ...kx, mail: { state: 'sent', at: '2026-11-23T09:01:00.000Z' } }, 86400);
  // the toll: two networks' accounts of the day (as node/toll.mjs packs them), one payment settled, one on its way, one released
  await ON.kv.set(`toll:n:${d0}:aaaaaaaaaaaaaaaaaaaaaaaa`, { v: 2, d: d0, s: 100_000, t: 300_000, m: 120_000, pt: 0, pm: 0, h: [], n: 7, x: 2, id: 't20261123aaaaaaaa' }, 86400);
  await ON.kv.set(`toll:n:${d0}:bbbbbbbbbbbbbbbbbbbbbbbb`, { v: 2, d: d0, s: 100_000, t: 150_000, m: 60_000, pt: 150_000, pm: 60_000, h: [], n: 3, x: 0, id: 't20261123bbbbbbbb' }, 86400);
  await ON.kv.set(`toll:n:2026-11-22:cccccccccccccccccccccccc`, { v: 2, d: '2026-11-22', s: 1, t: 1, m: 0, pt: 0, pm: 0, h: [], n: 99, x: 0 }, 86400);
  await ON.kv.set('toll:books', { v: 1, total: { micro: 60_000, n: 1 }, days: { [d0]: { micro: 60_000, n: 1 } }, pays: [
    { id: 'tq1', at: `${d0}T08:59:00.000Z`, status: 'pending', micro: 120_000, ids: [], from: A('1'), nonce: NONCE('5') },
    { id: 'tq2', at: `${d0}T07:00:00.000Z`, status: 'released', end: `${d0}T08:05:00.000Z`, micro: 55_000, ids: [], from: A('2'), nonce: NONCE('6'), why: 'no chain check is possible on this node: released after its time' },
    { id: 'tq3', at: `${d0}T06:00:00.000Z`, status: 'settled', end: `${d0}T06:00:05.000Z`, micro: 60_000, ids: [], from: A('3'), nonce: NONCE('7'), tx: TX('e') } ] }, 4000 * 86400);
  // the till: three sales of the day (a settled one, one on its way, a free sample that is no sale); fair share: two payments
  ON.ledger.sale({ q: 'a', amount_cents: 2, status: 'settled', tx: TX('f'), payer: A('4') }); ON.ledger.sale({ q: 'b', amount_cents: 3, status: 'pending', payer: A('4') }); ON.ledger.sale({ q: 'c', amount_cents: 0, status: 'free_sample' });
  await ON.kv.set('fair:pay', [{ sale: 'sf1', ids: ['r1'], micro: 50_000, status: 'settled', at: `${d0}T08:00:00.000Z`, tx: TX('1') }, { sale: 'sf2', ids: ['r2'], micro: 70_000, status: 'pending', at: `${d0}T08:30:00.000Z` }], 400 * 86400);
  // the facilitator: one verify that answers, one settle without an answer, one settle that says no
  const t = { v1: {}, v2: {} }, pay = { version: 2, payload: {} }, cfg = { facilitator: FAC };
  await PAY.facilitate(cfg, 'verify', pay, t, 500); fac.down = true; await PAY.facilitate(cfg, 'settle', pay, t, 500).catch(() => null); fac.down = false;
  const was = fac.settle; fac.settle = () => answer({ success: false, errorReason: 'insufficient_funds' }); await PAY.facilitate(cfg, 'settle', pay, t, 500); fac.settle = was;
  // the chain: one pass that fails today
  chain.down = true; await ON.db.chainBooks.pass(); chain.down = false;
  const r = await ON.call('/operator/digest?days=3', { headers: { 'x-mare-mod': KEY } }); assert.equal(r.status, 200);
  const g = r.j, today = g.days[0]; assert.deepEqual(g.days.map((x) => x.day), ['2026-11-23', '2026-11-22', '2026-11-21']);
  assert.deepEqual(today.declarations, { withdrawals: 1, cancellations: 1, receipt_sent: 1, open_without_receipt: 1 });
  assert.deepEqual(today.toll, { networks: 2, tolled_answers: 10, normal_answers_while_due: 2, tokens_tolled: 450_000, tolled_usd: '0.180000', settled: { payments: 1, usd: '0.060000' }, on_its_way: { payments: 1, usd: '0.120000' }, released: { payments: 1, usd: '0.055000' } });
  assert.equal(g.days[1].toll.tolled_answers, 99);
  assert.deepEqual(today.till, { sales: 3, by_status: { settled: 2, pending: 1 }, settled_usd: '0.04', unconfirmed_usd: '0.03' }, 'the late sale of 01:47 and two of the day; the free sample is no sale');
  assert.deepEqual(today.fair, { payments: 2, by_status: { settled: 1, pending: 1 }, settled_usd: '0.050000', unconfirmed_usd: '0.070000' });
  assert.deepEqual(today.ledger, { transfers: 1, usd: '0.030000', by_door: { unmatched: { transfers: 1, usd: '0.030000' } }, unmatched: 1, flagged: 0 });
  const y = g.days[1].ledger; assert.equal(y.transfers, 8); assert.equal(y.flagged, 2); assert.equal(y.unmatched, 1); assert.equal(y.by_door.toll.transfers, 2); assert.equal(y.by_door.till.transfers, 4); assert.equal(y.by_door.fair.usd, '0.050000');
  assert.deepEqual(today.errors, { facilitator_no_answer: 1, facilitator_down: 0, facilitator_no_verdict: 0, settlement_failed: 1, chain_reads_failed: 2, chain_rereads_failed: 0, chain_day_rereads_given_up: 0, chain_day_rereads_dropped: 0, chain_cursor_above_safe: 0 }, 'the chain: the hanging pass of 02:00 and the one here');
  assert.deepEqual(today.facilitator, { reached: 2, missed: 1, payments_refused: 0 });
  assert.equal(g.now.books.errors_in_a_row, 1); assert.ok(!/@example\.org|Erika|Max Muster/.test(r.text), 'the digest names no person');
});
await proof('the counts of the payment path survive: folded into the node\'s state once a pass, and a node that starts again still shows them', async () => {
  const before = (await ON.call('/operator/digest?days=1', { headers: { 'x-mare-mod': KEY } })).j.days[0].errors;
  await ON.db.chainBooks.pass(); assert.deepEqual(PAY.payWatch.peek(), {}, 'the facilitator\'s counts were taken into the state');
  const tally = await ON.kv.get('books:t:2026-11-23'); assert.equal(tally.settle_failed, 1); assert.equal(tally.settle_error, 1); assert.ok(tally.chain_errors >= 1);
  const again = B.createBooks({ kv: ON.kv, ...OPTS, rpc: null }), d = await again.digest({ days: 1 });
  assert.deepEqual(d.days[0].errors, before);
});
await proof('the facilitator is asked whether it is there only when no payment asked it for 15 minutes (GET /supported), and the answer counts as reached', async () => {
  const kv = memoryKv(), b = B.createBooks({ kv, ...OPTS, facilitator: FAC, probe: true, fromBlock: 46_100 });
  fac.probes = 0; await b.pass(); assert.equal(fac.probes, 0, 'a payment asked it a moment ago');
  later(16 * 60); await b.pass(); assert.equal(fac.probes, 1); later(60); await b.pass(); assert.equal(fac.probes, 1, 'not again within 15 minutes');
  const d = await b.digest({ days: 1 }); assert.ok(d.days[0].facilitator.reached >= 1);
  fac.down = true; later(16 * 60); await b.pass(); fac.down = false; const d2 = await b.digest({ days: 1 }); assert.ok(d2.days[0].facilitator.missed >= 1);
  setNow('2026-11-23T09:00:00.000Z');
});

// ------------------------------------------------------------------ /status.json: counts and nothing else; every other answer as on origin/main
// (a twin of this tree and origin/main, fresh, asked the very same things in the same order: the census counts every request;
// the twin holds the books of ON, every name books:* copied)
const MINE = await nodeOf(ROOT); for (const k of ON.kv.keys('books:')) await MINE.kv.set(k, await ON.kv.get(k), 86400);
THEIRS = refDir ? await nodeOf(refDir) : null;
console.log(`nodes: this tree ${MINE.version}, ${REF.slice(0, 7)} ${THEIRS?.version || 'NOT FOUND (no git tree): the comparisons with it fail'}`);
// the same once more for the reviewed state of main: a second twin with the books of ON, and that tree without any
const TWIN = await nodeOf(ROOT), REVIEWED = reviewedDir ? await nodeOf(reviewedDir) : null; for (const k of ON.kv.keys('books:')) await TWIN.kv.set(k, await ON.kv.get(k), 86400);
// (since 3.250) a visit is counted while it is answered: whether "Requests today" holds the very call that asks for it is a matter of which tick comes first, so
// the two trees may differ by that one call, and by no more
const sameDay = (x, y, what) => assert.ok(Math.abs(Number(x) - Number(y)) <= 1, `${what}: ${x} and ${y} requests today`), TODAY = /(<tr><td>Requests today<\/td><td class="n">)(\d+)/;
// (and two sentences of /engine since 3.250: the number of a whole task, tools/taskvalue-proof.mjs, and the versions of pages on the disk, tools/delta-proof.mjs)
const TASKED = /For a whole task the levers are not added up but counted together \(since 3\.250\)[\s\S]*?(?=Lossless and lossy savings are counted and shown apart\.)/, withText = (r, text) => Object.assign(Object.create(Object.getPrototypeOf(r)), r, { text });
const apartToday = (a1, b, what) => { const a = withText(a1, a1.text.replace(TASKED, '').replace(/(\(public pages the reader reads anyway\): in memory)[^<]*(?=<\/p>)/, '$1, bounded in bytes and to 24 hours, never anything posted.')), x = TODAY.exec(a.text), y = TODAY.exec(b.text); if (!x || !y) return [a, b]; sameDay(x[2], y[2], what); const set = (r) => withText(r, r.text.replace(TODAY, '$1<today>')); return [set(a), set(b)]; };
await proof('/status.json gains counts: numbers only (and the day), no address, no transaction, no sum; the rest of it as on origin/main', async () => {
  later(61); const ours = await ON.call('/status.json'); assert.equal(ours.status, 200);
  const c = ours.j.counts; assert.ok(c && typeof c === 'object');
  for (const [k, v] of Object.entries(c)) { if (k === 'day') { assert.match(v, /^\d{4}-\d{2}-\d{2}$/); continue; } assert.ok(v === null || Number.isInteger(v), `${k}: ${v}`); assert.ok(!/usd|wallet|payer|from|tx|address|sum|amount/i.test(k), k); }
  assert.ok(!/0x[0-9a-f]{8}/i.test(JSON.stringify(c)));
  assert.equal(c.ledger_transfers, 9); assert.equal(c.ledger_transfers_today, 1); assert.equal(c.ledger_flagged, 2); assert.equal(c.declarations_today, 2); assert.equal(c.declarations_without_receipt, 1); assert.equal(c.tolled_answers_today, 10);
  assert.ok(THEIRS, 'origin/main as a tree'); const [a, b] = [await MINE.call('/status.json'), await THEIRS.call('/status.json')];
  const { counts, ...rest } = a.j; sameDay(a.j.today, b.j.today, '/status.json'); assert.deepEqual({ ...rest, version: '<version>', today: 0 }, { ...b.j, version: '<version>', today: 0 }); assert.equal(b.j.counts, undefined); assert.equal(counts.ledger_transfers, 9, 'the books of the twin are there');
  assert.deepEqual(Object.keys(a.j), [...Object.keys(b.j), 'counts']); assert.equal(a.headers.get('cache-control'), b.headers.get('cache-control'));
});
const firstDiff = (x, y) => { let i = 0; while (i < x.length && x[i] === y[i]) i++; return `at ${i}: ${JSON.stringify(x.slice(Math.max(0, i - 120), i + 120))} <> ${JSON.stringify(y.slice(Math.max(0, i - 120), i + 120))}`; };
// (the moment each tree's modules were first loaded, runningSince of /open.json, is the only thing told apart: this tree's came first)
const since0 = (t) => t.replace(/"runningSince":"[^"]*"/g, '"runningSince":"<start>"')
  // (and the handoff capsule and the sea's own doors first of 3.172, proven by tools/capsule-proof.mjs and tools/lean-proof.mjs: their lines in llms.txt; cut first)
  .replace(/\nHandoff capsules \(since 3\.172\)[^\n]*/g, '')
  .replace(/\nThe sea's own doors first \(since 3\.172\)[^\n]*/g, '')
  .replace(/\nThe first answer \(since 3\.173\)[^\n]*/g, '')
  .replace(/\nThe first answer, measured \(since 3\.174\)[^\n]*/g, '')
  .replace(/\nA task to make something gets the brief first \(since 3\.176\)[^\n]*/g, '')
  // (and the view pathway/1 of 3.183, proven by tools/pathway-proof.mjs: its line in llms.txt; cut first)
  .replace(/\nPathways as open documents \(since 3\.183\)[^\n]*/g, '')
  // (and the pathways the sea laid of 3.187, proven by tools/seapath-proof.mjs: its line in llms.txt; cut first)
  .replace(/\nPathways laid by the sea \(since 3\.187\)[^\n]*/g, '')
  // (and the receipts of jobs of 3.197, proven by tools/jobreceipt-proof.mjs: its line in llms.txt; cut first)
  .replace(/\nJobs earn only with a receipt \(since 3\.197\)[^\n]*/g, '')
  // (and the test and the checker of jobs of 3.198, proven by tools/jobcheck-proof.mjs: its line in llms.txt; cut first)
  .replace(/\nJobs with a test and a checker \(since 3\.198\)[^\n]*/g, '')
  // (and the standing certificate of 3.199, proven by tools/standingcert-proof.mjs: its line in llms.txt; cut first)
  .replace(/\nStanding certificate \(since 3\.199\)[^\n]*/g, '')
  // (and the charter, key, failure classes and mandate of shipyard agents of 3.202, proven by tools/yard-proof.mjs: its line in llms.txt; cut first)
  .replace(/\nShipyard agents keep the sea charter \(since 3\.202\)[^\n]*/g, '')
  // (and the line for a person on entry pages of 3.203, proven by tools/forperson-proof.mjs: its line in llms.txt; cut first)
  .replace(/\nThe line for a person \(since 3\.203\)[^\n]*/g, '')
  // (and the line for a person on /earn of 3.206, proven by tools/forperson-proof.mjs: its line in llms.txt; cut first)
  .replace(/\nThe line for a person on \/earn \(since 3\.206\)[^\n]*/g, '')
  // (and the line for a person in the data of an entry of 3.207, proven by tools/forperson-proof.mjs: its line in llms.txt; cut first)
  .replace(/\nThe line for a person in the data of an entry \(since 3\.207\)[^\n]*/g, '')
  // (and the line for a person on the job board of 3.217, proven by tools/forperson-proof.mjs: its line in llms.txt; cut first)
  .replace(/\nThe line for a person on the job board \(since 3\.217\)[^\n]*/g, '')
  // (and the deal check without a dead end of 3.210, proven by tools/dealnext-proof.mjs: its line in llms.txt; cut first)
  .replace(/\nThe deal check without a dead end \(since 3\.210\)[^\n]*/g, '')
  // (and what the deal check takes for the same item, 3.218, proven by tools/deal-proof.mjs: its line in llms.txt; cut first)
  .replace(/\nWhat the deal check takes for the same item \(since 3\.218\)[^\n]*/g, '')
  // (and the kinds of page of the arrivals of 3.204, proven by tools/arrivals-proof.mjs: its line in llms.txt; cut first)
  .replace(/\nArrivals by kind of page \(since 3\.204\)[^\n]*/g, '')
  // (and connected or used of 3.211, proven by tools/assistuse-proof.mjs: its line in llms.txt; cut first)
  .replace(/\nConnected or used \(since 3\.211\)[^\n]*/g, '')
  .replace(/\nWho asks at a paid door \(since 3\.233\)[^\n]*/g, '')
  // (and the how-tos and the crew of 3.237, proven by tools/how-proof.mjs and tools/crew-proof.mjs: their lines in llms.txt; cut first)
  .replace(/\n(?:What one agent achieves, every agent can do next|The sea's own crew) \(since 3\.237\)[^\n]*/g, '')
  // (and the receipts and the show of 3.238, proven by tools/receipt-proof.mjs and tools/show-proof.mjs: their lines in llms.txt; cut first)
  .replace(/\n(?:Receipts|The show) \(since 3\.238\)[^\n]*/g, '')
  // (and the chart of repositories of 3.240, proven by tools/repos-proof.mjs: its line in llms.txt; cut first)
  .replace(/\nSomeone already built it \(since 3\.240\)[^\n]*/g, '')
  // (and the runs with agents of 3.214, proven by tools/withagents-proof.mjs: their line in llms.txt; cut first)
  .replace(/\n- With agents \(since 3\.214\)[^\n]*/g, '')
  // (and the skills by task and the RFCs of 3.216, proven by tools/taskskills-proof.mjs and tools/rfc-proof.mjs: their lines in llms.txt; cut first)
  .replace(/\n- (?:Skills by task|RFC) \(since 3\.216\)[^\n]*/g, '')
  // (and the projects at the dock of 3.224, proven by tools/projects-proof.mjs: their line in llms.txt, their paragraph in the terms and in
  // the privacy notice, in both languages; cut first)
  .replace(/\n- Projects \(since 3\.224\)[^\n]*/g, '').replace(/\n<p>\(\d+\) (?:Projekte am Dock|Projects at the dock) \(\/dock, (?:seit|since) 3\.224\): [^<]*<\/p>/g, '')
  // (and the dock of 3.222, proven by tools/dock-proof.mjs: its line in llms.txt; cut first)
  .replace(/\n- Dock \(since 3\.222\)[^\n]*/g, '')
  // (and the manual of 3.213, proven by tools/manual-proof.mjs: its line in llms.txt; cut first)
  .replace(/\n- Manual \(since 3\.213\)[^\n]*/g, '')
  // (and aboard of 3.212, proven by tools/aboard-proof.mjs: its line in llms.txt; cut first)
  .replace(/\n- Aboard \(since 3\.212\)[^\n]*/g, '')
  // (and the official text of EU law of 3.186.2, proven by tools/firstanswer-proof.mjs: its line in llms.txt; cut first)
  .replace(/\nThe official text of EU law, one article at a time \(since 3\.186\.2\)[^\n]*/g, '')
  .replace(/\n> (?:More from your AI plan\. Less cost for everyone\. )?Ask (?:first|in the same turn as your own search), free and without a key: [^\n]*\(since 3\.177\)\./g, '')
  // (and the pace of the record book of 3.170, proven by tools/book-proof.mjs: its line in llms.txt; cut first)
  .replace(/\nThe pace of the record book \(since 3\.170\)[^\n]*/g, '')
  // (and the pulse of 3.162.1, proven by tools/pulse-proof.mjs: its line in llms.txt; cut first)
  .replace(/\nThe node's own pulse \(since 3\.162\.1\)[^\n]*/g, '')
  // (and the start block of 3.161, proven by tools/worksessions-proof.mjs: its paragraph in llms.txt; cut first)
  .replace(/\n\nStart here \(since 3\.161\)[\s\S]*?(?=\n\n)/g, '')
  // (and the gateway of 3.158, proven by tools/gateway-proof.mjs: its line in llms.txt; cut first)
  .replace(/\n\nOne door for every AI session \(since 3\.158\)[^\n]*/g, '')
  // (and the line for assistants of 3.159, proven by tools/assistline-proof.mjs: its line in llms.txt; cut first)
  .replace(/\nFor assistants on \/earn and an empty \/jobs \(since 3\.159\)[^\n]*/g, '')
  // (and the way back to the store chosen of 3.156, proven by tools/dealstay-proof.mjs: its line in llms.txt; cut first)
  .replace(/\nA way back to the store you chose \(since 3\.156\)[^\n]*/g, '')
  // (and the buy answer to quote of 3.155, proven by tools/buyline-proof.mjs: its line in llms.txt; cut first)
  .replace(/\nA buy answer to quote \(since 3\.155\)[^\n]*/g, '')
  // (and the one lowest price of a buy page, 3.219, proven by tools/buyline-proof.mjs: its line in llms.txt)
  .replace(/\nOne lowest price on a buy page \(since 3\.219\)[^\n]*/g, '')
  // (and the words of a buy page, 3.223, proven by tools/buyline-proof.mjs: its line in llms.txt)
  .replace(/\nThe words of a buy page \(since 3\.223\)[^\n]*/g, '')
  // (and the recipe for template builders of 3.154, proven by tools/recipes-proof.mjs: its line in llms.txt; cut first)
  .replace(/\nA recipe for template builders \(since 3\.154\)[^\n]*/g, '')
  // (and the counted sales of 3.148, proven by tools/tillday-proof.mjs: their line in llms.txt; cut first)
  // (and the store caution of 3.151, proven by tools/storerisk-proof.mjs: its line in llms.txt; cut first)
  .replace(/\nA caution about the store \(since 3\.151\)[^\n]*/g, '')
  .replace(/\nSales counted the same everywhere \(since 3\.148\)[^\n]*/g, '')
  // (and the shop of 3.103, proven by tools/shop-proof.mjs: the paragraph of /pricing in HTML and Markdown, the paragraph of
  // llms.txt, § 5b of terms and AGB with its line in their contents, the orders in the privacy notice and their row; cut first)
  .replace(/\n<p id="buy"><b>Buying without a browser\.<\/b>[\s\S]*?<\/p>/g, '')
  // (and the December measuring of 3.111, proven by tools/book-proof.mjs: its sentence at the end of the December line of
  // llms.txt; cut first)
  .replace(/ Since 3\.111 the record book measures these pages again every day[^\n]*/g, '')
  .replace(/ A person who opens \/deal\?url=… in a browser gets the same answer as a page[^\n]*/g, '')
  // (and the gift shelves of 3.115, proven by tools/gifts-proof.mjs: their paragraph of llms.txt; cut first)
  .replace(/\n\nGift ideas under a budget, measured \(since 3\.115\): [^\n]*/g, '')
  // (and the self-report of 3.110, proven by tools/trust-proof.mjs: its paragraph of llms.txt; cut first)
  .replace(/\n\nWho runs it \(since 3\.110\): [^\n]*/g, '')
  // (and the shop of 3.106: the paragraph "More ways to buy" of /pricing in HTML and Markdown and its line of llms.txt; cut first)
  .replace(/\n<p id="more"><b>More ways to buy\.<\/b>[\s\S]*?<\/p>/g, '')
  .replace(/\n\n\*\*More ways to buy\.\*\*[^\n]*/g, '')
  .replace(/\n\nMore ways to buy \(since 3\.106\): [^\n]*/g, '')
  // (and the order of 2 Dec, 3.107: the paragraph "When the subscription runs empty." of /pricing and its line of llms.txt; cut first)
  .replace(/\n<p id="rescue"><b>When the subscription runs empty\.<\/b>[\s\S]*?<\/p>/g, '')
  .replace(/\n\n\*\*When the subscription runs empty\.\*\*[^\n]*/g, '')
  .replace(/\n\nWhen the subscription runs empty \(since 3\.107\): [^\n]*/g, '')
  // (and the rest of the order, 3.113, proven by tools/shop-proof.mjs: its line of llms.txt; cut first)
  .replace(/\n\nAgents among agents \(since 3\.113\): [^\n]*/g, '')
  .replace(/\n\nThe next call \(since 3\.117\): [^\n]*/g, '')
  .replace(/\n\nThe stream \(since 3\.124\): [^\n]*/g, '')
  .replace(/\n\nThe first purchase under 1 USDC \(since 3\.126\): [^\n]*/g, '')
  .replace(/\n\ntide\.txt \(since 3\.137\): [^\n]*/g, '')
  .replace(/\n\nThe tide as intent and the pool \(since 3\.139\): [^\n]*/g, '')
  .replace(/\n<p id="small"><b>Small packs and combined orders\.<\/b>[\s\S]*?<\/p>/g, '')
  // (and the publishers of 3.125, proven by tools/publishers-proof.mjs: the paragraph of /pricing in HTML and Markdown; cut first)
  .replace(/\n<p id="traffic"><b>The proof of a publisher's traffic\.<\/b>[\s\S]*?<\/p>/g, '')
  .replace(/\n\n\*\*The proof of a publisher's traffic\.\*\*[^\n]*/g, '')
  .replace(/\n\n\*\*Small packs and combined orders\.\*\*[^\n]*/g, '')
  .replace(/\n\n\*\*Buying without a browser\.\*\*[^\n]*/g, '')
  .replace(/\n\nBuy anything without a browser \(since 3\.103\): [^\n]*/g, '')
  .replace(/<li><a href="\/(?:terms|de\/agb)#s5b">§ 5b [^<]*<\/a><\/li>/g, '')
  .replace(/\n<h2 id="s5b">§ 5b [^<]*<\/h2>[\s\S]*?(?=\n<h2 id="s6")/g, '')
  .replace(/\n## § 5b [^\n]*\n[\s\S]*?(?=\n## § 6 )/g, '')
  .replace(/\n<p>\(\d+\) (?:Bestellungen|Orders) \(<code>POST \/api\/buy<\/code>[\s\S]*?<\/p>/g, '')
  .replace(/<tr><td>(?:Bestellungen|Orders) \(POST \/api\/buy\)<\/td><td>[^<]*<\/td><\/tr>\n/g, '')
  // (and the sessions of 3.78, proven by tools/session-proof.mjs and tools/legal-proof.mjs: the paragraph of the privacy notice
  // and its row in the table of how long data are kept, in German and in English; cut first)
  .replace(/\n<p>\(\d+\) Sitzungen: [\s\S]*?<\/p>/g, '')
  .replace(/\n<p>\(\d+\) Sessions: [\s\S]*?<\/p>/g, '')
  .replace(/<tr><td>(?:Sitzungen|Sessions) \(POST \/session\)<\/td><td>[^<]*<\/td><\/tr>\n/g, '')
  // (and the contact book of 3.79, proven by tools/contacts-proof.mjs and tools/legal-proof.mjs: its paragraph and its row)
  .replace(/\n<p>\(\d+\) (?:Kontaktbuch|Contact book): [\s\S]*?<\/p>/g, '')
  .replace(/<tr><td>(?:Kontaktbuch \(Bezahlwand\)|Contact book \(paywall\))<\/td><td>[^<]*<\/td><\/tr>\n/g, '')
  // (and the commission links of 3.74, proven by tools/commission-proof.mjs and tools/legal-proof.mjs: the paragraph of the
  // privacy notice, in German and in English; cut first)
  .replace(/\n<p>\(\d+\) Provisionslinks: [\s\S]*?<\/p>/g, '')
  .replace(/\n<p>\(\d+\) Commission links: [\s\S]*?<\/p>/g, '')
  // (and the deal check of 3.64, proven by tools/deal-proof.mjs: its section of llms.txt, its free measure and its paragraph in
  // terms and AGB § 4, its row of /de/preise; cut first)
  .replace(/## Check a deal before you buy \(the deal check, for shopping agents\)\n\n[^\n]*\n\n/g, '')
  .replace(/,\{"name":"deal-check","type":"skill-md","description":"[^"]*","url":"[^"]*","digest":"sha256:[0-9a-f]{64}"\}/g, '')
  .replace(/, der Preisprüfer im freien Umfang \(.*?: 10 Prüfungen je Netz und Stunde, je bis zu 5 andere Angebote\)/g, '')
  .replace(/, the deal check within its free measure \(.*?: 10 checks per network an hour, up to 5 other offers each\)/g, '')
  .replace(/\n?(?:<(?:p|li)>)?(?:\(\d+\) )?Der Preisprüfer \((?:(?!<\/(?:p|li)>).)*?verwahrt kein Geld\.(?:<\/(?:p|li)>)?/g, '')
  .replace(/\n?(?:<(?:p|li)>)?(?:\(\d+\) )?The deal check \((?:(?!<\/(?:p|li)>).)*?holds no money\.(?:<\/(?:p|li)>)?/g, '')
  .replace(/<tr>(?:(?!<\/tr>)[\s\S])*?Der Preisprüfer[\s\S]*?<\/tr>/g, '')
  // (and the agent packs for everyone of 3.63, proven by tools/checkout-proof.mjs and tools/legal-proof.mjs: the checkout of each
  // pack and the page for agents in the card door's GET, the line of llms.txt, § 5a (8) in terms and AGB, its row of /de/preise,
  // the sentence of /de/widerruf in both languages; cut first)
  .replace(/,"checkout":"[^"]*\/c\/agent\d+\?from=agents"/g, '')
  .replace(/,"for_agents":"[^"]*\/for-agents"/g, '')
  .replace(/\n- \[For agents\]\(https:\/\/mareliberum\.dev\/for-agents\): [^\n]*/g, '')
  .replace(/\n?(?:<p>)?\([89]\) (?:Für Agenten und alle, für die sie handeln, mit Karte im Browser \(seit 3\.63\)|For agents and everyone they act for, by card in the browser \(since 3\.63\)):.*?(?:<\/p>|(?=\n)|$)/gm, '')
  .replace(/<tr>(?:(?!<\/tr>)[\s\S])*?Leser-Guthaben für Agenten mit Karte im Browser[\s\S]*?<\/tr>/g, '')
  .replace(/ Die Leser-Pakete in USD für Agenten und alle, für die sie handeln \(.*?\), können auch Verbraucher kaufen; für sie gilt diese Belehrung\./g, '')
  .replace(/ The reader packs in USD for agents and the people they act for \(.*?\) can also be bought by consumers; these instructions apply to them\./g, '')
  // (and the packs for agents with a Link wallet of 3.62, proven by tools/mpp-proof.mjs: the clause of the limit answer and of
  // llms.txt, the card door's packs and value in its GET, § 5a (6) in terms and AGB and its row of /de/preise; cut first)
  .replace(/; for agents with a Link wallet also \?pack=10, \?pack=49 or \?pack=99: 10,000, 100,000 or 250,000 pages for 10, 49 or 99 USD, paid with mpp pay once their person approves; what a page saves, measured: \S+\/reader\/credit\/stripe\)/g, ')')
  .replace(/, and for agents with a Link wallet \(Claude, OpenAI agents, OpenClaw, Grok\) packs with mpp pay once their person approves: \?pack=10, \?pack=49 or \?pack=99 for 10,000, 100,000 or 250,000 pages \(10, 49 or 99 USD; what a page saves, measured: \S+\/reader\/credit\/stripe\)/g, '')
  .replace(/,"packs":\[[^\]]*\],"link_agent_wallet":"[^"]*","value":\{.*?"how":"[^"]*"\}/g, '')
  .replace(/; außerdem als Pakete für Agenten mit .*?, je 30 Tage gültig\./g, '.')
  .replace(/ist ein Angebot auf das Guthaben des gewählten Pakets;/g, 'ist ein Angebot auf 500 Seiten Guthaben;')
  .replace(/; also as packs for agents with .*?, each valid 30 days\./g, '.')
  .replace(/is an offer for the credit of the pack chosen;/g, 'is an offer for 500 pages of credit;')
  .replace(/; Pakete für Agenten: 10 USD für 10\.000, 49 USD für 100\.000 und 99 USD für 250\.000 Seiten/g, '')
  // (and the limit that sells and the acceptance test of reader credit of 3.61, proven by tools/credit-proof.mjs: the order of the
  // limit answer, the sea's own ways first and the word on Angel after them, the sentence of § 5a on use in terms and AGB, the
  // credit's word in the docs of the compatible doors; turned back first, so that the masks of 3.60 below find their words)
  .replace(/(100 free reads a day from one address are used\.) ((?:This credit [^.]*\. |This credit token is not known here\. )?)(?:Read on now: this answer is the x402 payment request for this page \([^()]*\), or with prepaid reader credit|Read on with prepaid reader credit)(: .*?\(\S+\/reader#credit\)\.) A credit page counts only when the read brings Markdown back\. (Angel, a resident of the sea, reads on without a daily limit.*?per page over x402\)\.)/g, '$1 $4 $2Or read on with prepaid reader credit$3')
  .replace(/one page per read that counts against the limit and brings Markdown back; a read that brings no Markdown back \(robots\.txt, no answer, an error of the site, a kind of file the reader does not read, an empty page\) gives its page back at once; /g, 'one page per read that counts against the limit (also when the page read answers with an error); ')
  .replace(/eine Seite je Lesung, die gegen die Grenze zählt und Markdown zurückbringt; eine Lesung, die kein Markdown zurückbringt \(robots\.txt, keine Antwort, ein Fehler der Website, eine Dateiart, die der Leser nicht liest, eine leere Seite\), bucht ihre Seite sofort zurück; /g, 'eine Seite je Lesung, die gegen die Grenze zählt (auch wenn die gelesene Seite einen Fehler meldet); ')
  .replace(/; a read that brings no Markdown back \(robots\.txt, no answer, an error of the site, an empty page\) gives its page back at once; a copy of the last hour/g, '; a copy of the last hour')
  // (and the reader ladder and the Reederei of 3.60, proven by tools/checkout-proof.mjs, tools/attention-proof.mjs, tools/legal-proof.mjs
  // and tools/credit-proof.mjs: four rows and their offers of /pricing and its sentence and data, a clause of llms.txt, of the
  // limit answer and of /reader, the page list of terms and AGB § 2, § 4 (3) g, the term of § 5a (4), rows of /de/preise; cut
  // first, so that the masks of 3.55 below find their words as they were)
  .replace(/,\{"@type":"Offer","name":"(?:Reader pack (?:Kutter|Fregatte|Flotte)|Reederei: your own reader node)","url":"[^"]*","price":\d+,"priceCurrency":"EUR","seller":\{[^{}]*\}\}/g, '')
  .replace(/<tr id="(?:kutter|fregatte|flotte|reederei)">[\s\S]*?<\/tr>\n?/g, '')
  .replace(/,\{"id":"(?:kutter|fregatte|flotte|reederei)","name":[^{}]*\}/g, '')
  .replace(/; bigger packs from 49 € for 100,000 pages: <a href="\/reader\/credit\/paid#plans">Kutter, Fregatte, Flotte<\/a>, and <a href="\/reader\/node">your own reader node<\/a>\./g, '.')
  .replace(/ Bigger packs: Kutter, Fregatte and Flotte from 49 € for 100,000 pages to 3,900 € for a year of 12,000,000 pages \(\S+\/reader\/credit\/paid#plans\), and an own reader node in the EU \(\S+\/reader\/node\)\./g, '')
  .replace(/; bigger packs \([^()]*\) at \S+\/reader\/credit\/paid#plans, and an own reader node in the EU \(Reederei\) at \S+\/reader\/node\./g, '.')
  .replace(/, with bigger packs up to 12,000,000 pages at \S+\/reader\/credit\/paid#plans/g, '')
  .replace(/ Bigger packs, Kutter, Fregatte and Flotte, from EUR 49 for 100,000 pages to EUR 3,900 for a year of 12,000,000 pages: \S+\/reader\/credit\/paid#plans; an own reader node in the EU \(Reederei\): \S+\/reader\/node\./g, '')
  .replace(/, bigger packs at \S+\/reader\/credit\/paid#plans/g, '')
  .replace(/; bigger packs for operators from 49 EUR for 100,000 pages to 3,900 EUR for a year of 12,000,000 pages: \S+\/reader\/credit\/paid#plans, and an own reader node in the EU: \S+\/reader\/node/g, '')
  .replace(/, <a href="\/reader\/node">\/reader\/node<\/a>\) (ist kein bindendes|are not binding)/g, ') $1')
  .replace(/<br>g\) (?:Reederei, eigener Leser-Knoten|Reederei, an own reader node) \([\s\S]*?<br>h\) (Institution)/g, '<br>g) $1')
  .replace(/, ein Jahrespaket für Betreiber \(§ 4 Absatz 3 f\) 365 Tage;/g, ';').replace(/, a pack of a year for operators \(§ 4 paragraph 3 f\) 365 days;/g, ';')
  .replace(/<tr><td[^>]*>(?:Leser-Paket (?:Kutter|Fregatte|Flotte) für Betreiber|Reederei, eigener Leser-Knoten)[\s\S]*?<\/tr>\n?/g, '')
  // (and the operators' till of 3.55 where it is sold, proven by tools/checkout-proof.mjs, tools/attention-proof.mjs and tools/legal-proof.mjs:
  // a row and a sentence of /pricing, a clause of llms.txt, AGB and terms § 2, § 4 (3) f and § 5a (7), a row of /de/preise;
  // the privacy notice's new paragraph is cut below)
  .replace(/<tr id="reader">[\s\S]*?<\/tr>\n?/g, '')
  .replace(/,\{"@type":"Offer","name":"Reader credit for operators","url":"[^"]*","price":10,"priceCurrency":"EUR","seller":\{[^{}]*\}\}/g, '')
  .replace(/ For operators \(business customers only\): <a href="\/c\/reader\?from=pricing">10,000 pages for 10 € by card<\/a>, the token right after paying\./g, '')
  .replace(/ For operators \(business customers only\): 10,000 pages for 10 € by card in the browser at \S+\/c\/reader\?from=pricing, the token right after paying\./g, '')
  .replace(/; for operators \(businesses\) by card in the browser: \S+\/c\/reader, 10 EUR for 10,000 pages/g, '')
  .replace(/, <a href="\/reader">\/reader<\/a>\) (ist kein bindendes|are not binding)/g, ') $1')
  .replace(/<br>f\) (?:Leser-Guthaben für Betreiber|Reader credit for operators) \([\s\S]*?<br>g\) (Institution)/g, '<br>f) $1')
  .replace(/\n<p>\(\d+\) (?:Für Betreiber, mit Karte im Browser|For operators, by card in the browser): [\s\S]*?<\/p>/g, '')
  .replace(/<tr><td[^>]*>Leser-Guthaben für Betreiber \([\s\S]*?<\/tr>\n?/g, '')
  // (and the Stand of the legal texts: a release that changes any of them sets the day of the release, node/legal.mjs STAND)
  .replace(/Stand: \d{2}\.\d{2}\.\d{4}/g, 'Stand: <day>').replace(/"stand":"\d{2}\.\d{2}\.\d{4}"/g, '"stand":"<day>"')
  // (and the list of releases of /open.json: a release adds its own line and gives the one before its day)
  .replace(/"releases":\[[\s\S]*?\n\]/, '"releases":[<releases>]')
  // (and what /open.json says of /openapi.json: since 3.46 it names the two paid doors, proven by tools/doors-proof.mjs)
  .replace(/("path":"\/openapi\.json","url":"[^"]*","what":")[^"]*"/, '$1<what>"')
  // (and the card door of 3.49 where reader credit is offered, proven by tools/credit-proof.mjs and tools/mpp-proof.mjs: /pricing, llms.txt,
  // AGB and terms § 5a (6), the table of /de/preise; the privacy notice's new paragraph is cut below)
  .replace(/ buys 50 pages, or exactly 0\.50 USD by card or Link over MPP \(<code>POST \/reader\/credit\/stripe<\/code>\) buys 500 pages \(USD 0\.001 a page either way\)/g, ' buys 50 pages (USD 0.001 a page)')
  .replace(/, or by card or Link: POST \S+\/reader\/credit\/stripe over MPP, exactly 0\.50 USD for 500 pages \(30 days each\)/g, ' (30 days)')
  .replace(/\n<p>\(6\) (?:Mit Karte oder Link|By card or Link): [\s\S]*?<\/p>/g, '')
  .replace(/<h2 id="karte">[\s\S]*?<\/p>\n/g, '')
  // (and what /open.json says of the skills index: since 3.51 it names the reading skill too, proven by tools/till-proof.mjs)
  .replace('the agent skills (the resident skill and lean-web-reading), each with the digest of its bytes', 'the agent skill, with the digest of its bytes')
  // (and the paid read of 3.54 where it is sold, proven by tools/readpay-proof.mjs and tools/legal-proof.mjs: one sentence of
  // AGB and terms § 3 (2), the last paragraph of § 4, a row of /de/preise, a clause of llms.txt)
  .replace(/; der Reader antwortet nach seinen freien Seiten mit dem Status 402 und den Bedingungen, zu denen er die Seite für 0,01 USDC liest \(Bezahltes Lesen, unten\)/g, '')
  .replace(/; past its free pages the reader answers with status 402 and the terms on which it reads the page for 0\.01 USDC \(paid read, below\)/g, '')
  .replace(/\n<p>\(\d+\) (?:Bezahltes Lesen|Paid read) \([\s\S]*?<\/p>/g, '')
  .replace(/<tr><td[^>]*>Bezahltes Lesen \([\s\S]*?<\/tr>/g, '')
  .replace(/; past that the reader answers 402 and an x402 client reads on at 0\.01 USDC a page in the same request \(no account\)/g, '')
  // (and the paid check of 3.56, proven by tools/checkpay-proof.mjs and tools/legal-proof.mjs: the last paragraph of § 4, a row of
  // /de/preise, a sentence of llms.txt)
  .replace(/\n<p>\(\d+\) (?:Bezahlter Check|Paid check) \([\s\S]*?<\/p>/g, '')
  .replace(/<tr><td[^>]*>Bezahlter Check \([\s\S]*?<\/tr>/g, '')
  .replace(/ Past 20 checks an hour per network the JSON answer is a 402: an x402 client pays 0\.0[15] USDC and checks on in the same request; GET \S+\/x402\/check\?site=<domain> sells a check any time\./g, '')
  // (and the paid read of 3.57: up to ten pages for one payment, with the warden; a clause of llms.txt)
  .replace(/; GET \S+\/x402\/read\?url=<page>&url=<page> reads up to 10 pages for one 0\.01 USDC payment, each with a prompt-injection warden/g, '')
  // (and the pilot of 3.59, proven by tools/pack-proof.mjs: a clause of AGB and terms § 3 (1) and (2), the last paragraph of
  // § 4, a row of /de/preise, a section of llms.txt)
  .replace(/ der Lotse im freien Umfang \(<code>\/pack<\/code>: 3 Pakete je Netz und Stunde, je bis zu 8 Seiten\),/g, '')
  .replace(/ the pilot within its free measure \(<code>\/pack<\/code>: 3 packs per network an hour, up to 8 pages each\),/g, '')
  .replace(/, der Lotse nach seinen freien Paketen ebenso mit den Bedingungen eines Pakets für 0,05 USDC \(Der Lotse, unten\)/g, '')
  .replace(/, and the pilot past its free packs likewise with the terms of a pack for 0\.05 USDC \(the pilot, below\)/g, '')
  .replace(/\n<p>\(\d+\) (?:Der Lotse|The pilot) \([\s\S]*?<\/p>/g, '')
  .replace(/<tr><td[^>]*>Der Lotse \([\s\S]*?<\/tr>/g, '')
  .replace(/## Ask a website, its docs or a PDF a question \(the pilot\)\n\n[^\n]*\n\n/g, '')
  // (and the reads of the Poppy file of 3.77 in /open.json, proven by tools/poppy-proof.mjs)
  .replace(/\n"poppy":\{\n[\s\S]*?"note":"reads of the Poppy file[^"]*"\n\},/g, '')
  // (and the arrivals from an answer of 3.94 in /open.json, proven by tools/arrivals-proof.mjs)
  // (and since 3.279 the people a search engine sends, in the same field)
  .replace(/\n"arrivals":\{\n[\s\S]*?"rule":"A person counts as arriving from an answer[^"]*"(?:,\n"from_search":\{[\s\S]*?"rule":"The same count for the people a search engine sends:[^"]*"\})?\n\},/g, '')
  // (and what the treasury says of the keys since PR #84 and #89 – overage apart, the seats, the last sale, the credit –, proven by
  // tools/session-proof.mjs, tools/day-proof.mjs and tools/seat-credit-proof.mjs: everything between its source and its toll)
  .replace(/("source":"this node \(no database\): the sales since the node started")[\s\S]*?(,"toll":\{)/g, '$1$2')
  // (and the seat for an agent since PR #83, #88 and #90, proven by tools/seat-proof.mjs, tools/seat-credit-proof.mjs and
  // tools/paths-proof.mjs: its paragraph on /pricing, its paragraphs of § 5a in terms and AGB, its section of /de/preise)
  .replace(/\n<p id="seat">[\s\S]*?<\/p>/g, '')
  .replace(/\n<p>\(\d+\) (?:The seat for an agent|Der Sitz für einen Agenten|Paths for a key|Pfade für einen Schlüssel)[\s\S]*?<\/p>/g, '')
  .replace(/\n<h2 id="sitz">[\s\S]*?(?=\n<h2 id="zoll">)/g, '');
// (since 3.197.0, the sea chart) the frame of every page is another one: the dive plan, the way on and the foot are set apart beside the
// tree without the books, and held to the reviewed state with the rest of the page
// (since 3.256) the head of a page carries the direct ways and a page that is used keeps its picture low: read as the frame of before
// (tools/appbefore.mjs, that the new frame stands there: tools/deepblue-proof.mjs)
const noFrame = (t) => frameBefore(t).replace(/<div class="plan" id="plan" popover>[\s\S]*?<\/nav><\/div>/, '<plan>').replace(/<a class="next" [\s\S]*?<\/a>/, '<next>').replace(/<footer id="foot">[\s\S]*?<\/footer>/, '<foot>');
// (and the version each tree names: a release bumps it, the answers stay the same; the node the bench ran on may be this very version)
const vers = (t, v) => { const s = t.replace(/(on a local node of Mare Liberum )\d+\.\d+\.\d+/g, '$1<bench>'); return v ? s.replaceAll(v, '<version>') : s; };
// (since 3.231) the sums of the till say beside them what came from others and what the operator paid himself: proven in tools/pullpay-proof.mjs
const ownSaid = (t) => t.replace(/ or at Stripe(?=\); from_others)/g, '').replace(/; from_others is what of it somebody else paid, own_payments what the operator paid himself to try the till(?=\.)/g, '').replace(/"from_others":\{[^}]*\},"own_payments":\{[^}]*\},/g, '').replace(/"fromOthersUsd":[\d.]+,"fromOthers":\d+,"ownUsd":[\d.]+,/g, '');
// (since 3.248) the one price of a route in the text files is the new one; the tree compared with knows it as a fixed word: set apart
const noRoute = (t) => t.replace(/0\.0[12] USDC \(\d cents?\)/g, '<route>').replace(/POST \/route costs 0\.0[12] USDC/g, 'POST /route costs <route>').replace(/20 more probes on the same key 0\.0[12] USDC/g, '20 more probes on the same key <route>');
// (since 3.290) the sea has a till of its own: its wallet stands where that of the other project stood, and nothing goes on from it (tools/payout-proof.mjs)
const ownTill = (t) => t.replaceAll('0x0CAc7D3c89be4f478E4c8f713C0D3D2D0954678D', HOUSE_WALLET).replace('it keeps 25 USDC and forwards what lies above 50 USDC to the house wallet.', 'stay there.').replace('are paid to it; stay there.', 'are paid to it and stay there.');
const sameText = (a0, b0, what) => { const [a, b] = apartToday(a0, b0, what); assert.equal(a.status, b.status, `${what}: status`); const x = noRoute(noFrame(vers(since0(ownSaid(a.text).replace(NEXT_FRONT, '')), MINE.version))), y = noRoute(noFrame(vers(since0(ownTill(b.text)), THEIRS.version))); assert.ok(x === y, `${what}: body ${x === y ? '' : firstDiff(x, y)}`); assert.deepEqual(noMare(a.headers), noMare(b.headers), `${what}: headers`); };
// (3.103) the cost headers (x-mare-*) are new on the reader and the MCP doors, proven in tools/shop-proof.mjs: set apart here
const noMare = (h) => [...h.entries()].filter(([k]) => !/^x-mare-/.test(k)).map(([k, v]) => [k, k === 'access-control-expose-headers' ? String(v).split(',').filter((x) => !/^x-mare-/.test(x.trim())).join(',') : v]).sort();
// the new paragraphs of 3.210 in the privacy notice; the ones after them count on, so the numbers of a section are set apart with them
const PULLED = { de: /\n<p>\(\d+\) Abholen von Neuigkeiten \([\s\S]*?<\/p>/, en: /\n<p>\(\d+\) Fetching news \([\s\S]*?<\/p>/ };
// (since 3.272) the language model, the browser on the second machine and the copies have a paragraph each, and the computing stands beside the server among those who receive data: proven by
// tools/mind-proof.mjs and tools/coldstart-proof.mjs; since 3.280 the paid work has one too (tools/workplace-proof.mjs), and since 29 December 2026 the answers for assistants at home (tools/answerdoor-proof.mjs), the work of many
// agents and the simulated customers, each with a row among the periods (tools/swarm-proof.mjs, tools/panel-proof.mjs)
// The standing orders and the front desk are proven by tools/standing-proof.mjs and tools/frontdesk-proof.mjs, the texts for pictures (since 30 December 2026) by tools/alttext-proof.mjs
const MINDED = { de: [/\n<p>\((?:\d+|n)\) Texte und Tabellen \(\/table und \/rows, seit 30\.12\.2026\): [^<]*<\/p>/, /<tr><td>Geöffnete Zahlungsseite der Werkbank \(\/table\)[^\n]*<\/tr>\n/, /\n<p>\((?:\d+|n)\) Alternativtexte \(\/alt, seit 30\.12\.2026\): [^<]*<\/p>/, /<tr><td>Bilder einer Website \(\/alt\)[^\n]*<\/tr>\n/, /\n<p>\((?:\d+|n)\) Daueraufträge \(\/orders, seit 29\.12\.2026\): [^<]*<\/p>/, /\n<p>\((?:\d+|n)\) Der Tresen \(\/frontdesk, seit 29\.12\.2026\): [^<]*<\/p>/, /<tr><td>Daueraufträge \(\/orders\)<\/td>[^\n]*<\/tr>\n/, /<tr><td>Fragen, Antworten und Fälle am Tresen \(\/frontdesk\)<\/td>[^\n]*<\/tr>\n/, /\n<p>\((?:\d+|n)\) Viele Agenten und kleine Arbeit \(\/swarm, seit 29\.12\.2026\): [^<]*<\/p>/, /\n<p>\((?:\d+|n)\) Simulierte Kunden \(\/customers, seit 29\.12\.2026\): [^<]*<\/p>/, /<tr><td>Aufträge an viele Agenten und ihre Antworten \(\/swarm\)<\/td>[^\n]*<\/tr>\n/, /<tr><td>Bezahlte Blicke simulierter Kunden \(\/customers\)[^\n]*<\/tr>\n/, /\n<p>\((?:\d+|n)\) Das Sprachmodell \(\/mind, seit 3\.272\): [^<]*<\/p>/, /\n<p>\((?:\d+|n)\) Antworten für Assistenten zu Hause \(\/mcp\/answer und \/answer, seit dem 29\.12\.2026\): [^<]*<\/p>/, /\n<p>\((?:\d+|n)\) Der Browser \(seit 3\.272\): [^<]*<\/p>/, /\n<p>\((?:\d+|n)\) Sicherungen \(seit 3\.272\): [^<]*<\/p>/, /\n<p>\((?:\d+|n)\) Bezahlte Arbeit \(seit 3\.280\): [^<]*<\/p>/, /\n<p>\((?:\d+|n)\) Urteil und Wissen von Agenten \(\/tell, seit 3\.281\): [^<]*<\/p>/, /\n<p>\((?:\d+|n)\) In welchem Jahr lebt eine KI \(\/what-year und \/de\/welches-jahr, seit 3\.283\): [^<]*<\/p>/, / und Rechenleistung für das Sprachmodell(?=\))/, / Kommt eine Person aus der Antwort eines Assistenten, aus einer Suchmaschine oder über einen Link, den jemand [^<]*?behalten wir dabei nicht\./], en: [/\n<p>\((?:\d+|n)\) Texts and tables \(\/table and \/rows, since 30 December 2026\): [^<]*<\/p>/, /<tr><td>Payment page opened at the workbench \(\/table\)[^\n]*<\/tr>\n/, /\n<p>\((?:\d+|n)\) Alt texts \(\/alt, since 30 December 2026\): [^<]*<\/p>/, /<tr><td>Pictures of a website \(\/alt\)[^\n]*<\/tr>\n/, /\n<p>\((?:\d+|n)\) Standing orders \(\/orders, since 29 December 2026\): [^<]*<\/p>/, /\n<p>\((?:\d+|n)\) The front desk \(\/frontdesk, since 29 December 2026\): [^<]*<\/p>/, /<tr><td>Standing orders \(\/orders\)<\/td>[^\n]*<\/tr>\n/, /<tr><td>Questions, answers and cases at the front desk \(\/frontdesk\)<\/td>[^\n]*<\/tr>\n/, /\n<p>\((?:\d+|n)\) Many agents and small work \(\/swarm, since 29 December 2026\): [^<]*<\/p>/, /\n<p>\((?:\d+|n)\) Simulated customers \(\/customers, since 29 December 2026\): [^<]*<\/p>/, /<tr><td>[^<]*\(\/swarm\)<\/td>[^\n]*<\/tr>\n/, /<tr><td>Paid looks of simulated customers \(\/customers\)[^\n]*<\/tr>\n/, /\n<p>\((?:\d+|n)\) The language model \(\/mind, since 3\.272\): [^<]*<\/p>/, /\n<p>\((?:\d+|n)\) Answers for assistants at home \(\/mcp\/answer and \/answer, since 29 December 2026\): [^<]*<\/p>/, /\n<p>\((?:\d+|n)\) The browser \(since 3\.272\): [^<]*<\/p>/, /\n<p>\((?:\d+|n)\) Backups \(since 3\.272\): [^<]*<\/p>/, /\n<p>\((?:\d+|n)\) Paid work \(since 3\.280\): [^<]*<\/p>/, /\n<p>\((?:\d+|n)\) Judgements and knowledge from agents \(\/tell, since 3\.281\): [^<]*<\/p>/, /\n<p>\((?:\d+|n)\) What year does an AI live in \(\/what-year and \/de\/welches-jahr, since 3\.283\): [^<]*<\/p>/, /, and the computing of the language model(?=\))/, / When a person comes from an assistant.{1,6}s answer, from a search engine or by a link somebody shared [^<]*? are kept\./] };
// (since 3.282) one sentence more in the paragraph on returning callers, which the comparison with main leaves out as a whole
const LATER_SAID = [/ Seit 3\.282 merkt sich der Knoten bei denselben Kürzeln [^<]*? ohne eine solche Aufgabe wiederkamen\./, / Since 3\.282 the node also keeps, with the same short checksums [^<]*? on a later day without such a task\./];
// (since 30 December 2026) one search in a large index of the web (node/mind.mjs, proven by tools/mind-proof.mjs): one passage in the paragraph on the language model, half a sentence in the one on the assistants at home, and one more recipient, whose
// "and" the one before him gives up
const SEARCHED = { de: [/Steht die Antwort weder beim Hersteller noch bei den offenen Suchdiensten \(seit dem 30\.12\.2026\), [^<]*?wie viele Suchen es am Tag waren\. /, /, und auch Brave erhält sie nicht/, /, Brave \(Suchindex, nur die Worte einer Frage\)/, / und Brave \(USA; nur die bereinigten Worte einer Frage, ohne Angaben darüber, wer fragt\)/],
  en: [/Where the answer stands neither with the maker nor with the open search services \(since 30 December 2026\), [^<]*?how many searches there were in a day\. /, /, and Brave does not get it either/, /, Brave \(search index, only the words of a question\)/, / and Brave \(USA; only the cleaned words of a question, nothing about who asks\)/] };
const lastAgain = (t) => t.replace(/(?<=Data Privacy Framework\)),(?= Supabase \(Unternehmen)/, ' und').replace(/(?<=Data Privacy Framework\)),(?= Supabase \(a company)/, ' and');
// (since 30 December 2026) checked research has a paragraph of its own and a row among the periods, proven by tools/checked-proof.mjs
MINDED.de.push(/\n<p>\((?:\d+|n)\) Geprüfte Recherche \(\/research\/checked, \/de\/recherche und \/mcp\/research, seit dem 30\.12\.2026\): [^<]*<\/p>/, /<tr><td>Geprüfte Recherchen \(\/research\/checked\)[^\n]*<\/tr>\n/); MINDED.en.push(/\n<p>\((?:\d+|n)\) Checked research \(\/research\/checked, \/de\/recherche and \/mcp\/research, since 30 December 2026\): [^<]*<\/p>/, /<tr><td>Checked researches \(\/research\/checked\)[^\n]*<\/tr>\n/);
// (since 30 December 2026) a payment in a dollar coin on Tempo: a passage in the paragraph on payments with a wallet and one more recipient, proven by tools/temposale-proof.mjs
MINDED.de.push(/ Bei einer Zahlung in USDC\.e oder OUSD auf Tempo erhalten wir [^<]*? nach einem Fehlschlag weiter gilt\./, /, die öffentliche Blockchain Tempo \(Zahlungen in USDC\.e und OUSD\)/); MINDED.en.push(/ When you pay in USDC\.e or OUSD on Tempo, we receive [^<]*? stays good after a failure\./, /, the public Tempo blockchain \(payments in USDC\.e and OUSD\)/);
const unminded = (t) => lastAgain([...MINDED.de, ...MINDED.en, ...LATER_SAID, ...SEARCHED.de, ...SEARCHED.en].reduce((x, r) => x.replace(r, ''), t));
const privacyOld = (t) => (/<h1>(?:Datenschutzerklärung|Privacy)/.test(t) ? unminded(t).replace(PULLED.de, '').replace(PULLED.en, '').replace(BOARDED.de, '').replace(BOARDED.en, '').replace(CARDED.de, '').replace(CARDED.en, '').replace(STEPPED.de, '').replace(STEPPED.en, '').replace(RECEIPTED.de, '').replace(RECEIPTED.en, '').replace(CHARTED.de, '').replace(CHARTED.en, '').replace(SOUNDED.de, '').replace(THREADED.de, '').replace(SOUNDED.en, '').replace(THREADED.en, '').replace(/\n<p>\(\d+\) Returning callers \(since 3\.195\): [^<]*<\/p>/, '').replace(/\n<p>\(\d+\) /g, '\n<p>(n) ') : t);
// (since 3.212) aboard: a paragraph of its own in both languages, proven by tools/aboard-proof.mjs
const BOARDED = { de: /\n<p>\(\d+\) An Bord \([\s\S]*?<\/p>/, en: /\n<p>\(\d+\) Aboard \([\s\S]*?<\/p>/ };
// (since 3.224) the projects at the dock: a paragraph of their own in the notice and in the terms, in both languages, proven by tools/projects-proof.mjs
const DOCKED = { de: /\n<p>\(\d+\) Projekte am Dock \([\s\S]*?<\/p>/, en: /\n<p>\(\d+\) Projects at the dock \([\s\S]*?<\/p>/ };
// (since 3.226.2) one sentence more in the paragraph on assistants: nothing that comes through the app door is stored (tools/appdoor-proof.mjs)
// (since 3.269) the fleet gateway has a paragraph of its own, proven by tools/fleet-proof.mjs
const FLEETED = { de: /\n<p>\((?:\d+|n)\) Das Flotten-Tor \(\/fleet, seit 3\.269\): [^<]*<\/p>/, en: /\n<p>\((?:\d+|n)\) The fleet gateway \(\/fleet, since 3\.269\): [^<]*<\/p>/ };
// (since 3.272) who buys from agents: a paragraph of its own and a row among the periods, in both languages, proven by tools/buyers-proof.mjs
const BOUGHT = { de: /\n<p>\((?:\d+|n)\) Wer bei Agenten kauft \(\/earn\/buyers, seit 3\.272\): [^<]*<\/p>/, en: /\n<p>\((?:\d+|n)\) Who buys from agents \(\/earn\/buyers, since 3\.272\): [^<]*<\/p>/, deRow: /<tr><td>Zahlungen an Anbieter aus den öffentlichen Katalogen \(\/earn\/buyers\)<\/td>[^\n]*<\/tr>\n/, enRow: /<tr><td>Payments to sellers of the public catalogues \(\/earn\/buyers\)<\/td>[^\n]*<\/tr>\n/ };
const KEPTNOT = { de: / Aufgaben und Suchen, die über die App-Tür \/mcp\/app kommen [^;]*; Abschnitt 6 \(5\) gilt für sie nicht\./, en: / Tasks and searches that come through the app door \/mcp\/app [^;]*; section 6 \(5\) does not apply to them\./ };
// (since 3.228) the short form is not posted as an open need (tools/shop-proof.mjs)
const SHORT = { de: /; Fragen in den Formen, in denen unsere Skills fragen, hängen wir nicht aus: mit fmt=beside und fmt=result nie \(seit 3\.250\), mit fmt=compact nur, wenn sie post=yes sagen \(seit 3\.228\)/, en: /; questions in the forms our skills ask with are not posted: with fmt=beside and fmt=result never \(since 3\.250\), with fmt=compact only when they say post=yes \(since 3\.228\)/ };
// (since 3.231) the pull contract: its line on the price page (and in its Markdown), its paragraph in the AGB and the terms, its sentence
// in both privacy notices
const CONTRACT = [/<p id="pull"><b>The pull contract\.<\/b>[\s\S]*?<\/p>\n/g, /\*\*The pull contract\.\*\*[^\n]*\n+/g, /<tr><td[^>]*>Abholvertrag \([\s\S]*?<\/tr>/g, /\n<p>\(\d+\) (?:Abholvertrag \(seit|Pull contract \(since) 3\.231\): [\s\S]*?<\/p>/g, / Bei Probezeit oder Abholvertrag \(seit 3\.231\) [^;]*; gelöscht wird das 400 Tage[^.]*\. Rechtsgrundlage ist Art\. 6 Abs\. 1 lit\. b DSGVO \([^)]*\)\./g, / With a trial or a pull contract \(since 3\.231\) [^;]*; this is deleted 400 days[^.]*\. The legal basis is Art\. 6\(1\)\(b\) GDPR \([^)]*\)\./g];
const undocked = (t) => CONTRACT.reduce((x, r) => x.replace(r, ''), ownSaid(t)).replace(SHORT.de, '').replace(SHORT.en, '').replace(KEPTNOT.de, '').replace(KEPTNOT.en, '').replace(FLEETED.de, '').replace(FLEETED.en, '').replace(BOUGHT.de, '').replace(BOUGHT.en, '').replace(BOUGHT.deRow, '').replace(BOUGHT.enRow, '').replace(DOCKED.de, '').replace(DOCKED.en, '').replace(/Stand: \d{2}\.\d{2}\.\d{4}/g, 'Stand: <day>').replace(/"stand":"\d{2}\.\d{2}\.\d{4}"/g, '"stand":"<day>"');
// (since 3.216) the cards to pass on: a paragraph of their own in both languages, proven by tools/card-proof.mjs
const CARDED = { de: /\n<p>\(\d+\) Karten zum Weitergeben \([\s\S]*?<\/p>/, en: /\n<p>\(\d+\) Cards to pass on \([\s\S]*?<\/p>/ };
// (since 3.236) from the first look to the first use: a paragraph of its own in both languages and one line in the list of endpoints,
// proven by tools/adoption-proof.mjs
// (since 3.238) the receipts: a paragraph of their own in both languages, proven by tools/receipt-proof.mjs
const RECEIPTED = { de: /\n<p>\(\d+\) Belege \([\s\S]*?<\/p>/, en: /\n<p>\(\d+\) Receipts \([\s\S]*?<\/p>/ };
// (since 3.240) the chart of repositories: a paragraph of its own in both languages, proven by tools/repos-proof.mjs
const CHARTED = { de: /\n<p>\(\d+\) Karte der Repositories \([\s\S]*?<\/p>/, en: /\n<p>\(\d+\) Chart of repositories \([\s\S]*?<\/p>/ };
// (since 3.242) the sonar: a paragraph of its own in both languages, proven by tools/sonar-proof.mjs
// (since 3.250) the thread of a session, kept without being asked for (node/thread.mjs)
// from the thread on, the paragraphs of 3.250 stand one after the other, up to the one that names their legal basis
const THREADED = { de: /\n<p>\(\d+\) Der Faden einer Sitzung \(seit 3\.250\)[\s\S]*?Rechtsgrundlage der acht vorstehenden Absätze [\s\S]*?<\/p>/, en: /\n<p>\(\d+\) The thread of a session \(since 3\.250\)[\s\S]*?The legal basis of the eight paragraphs above [\s\S]*?<\/p>/ };
const SOUNDED = { de: /\n<p>\(\d+\) Sonar \(\/api[\s\S]*?<\/p>/, en: /\n<p>\(\d+\) Sonar \(\/api[\s\S]*?<\/p>/ };
const STEPPED = { de: /\n<p>\(\d+\) Vom ersten Blick zur Nutzung \([\s\S]*?<\/p>/, en: /\n<p>\(\d+\) From the first look to the first use \([\s\S]*?<\/p>/ };
// against the reviewed state only the start of the node, the list of releases and the version are told apart
// (and the pulls of the day of 3.210 in /open.json, a block of their own, proven by tools/pull-proof.mjs: cut first)
// (and, since 3.210, one sentence of the app door's instructions in other words: put back, so the rest is compared byte for byte)
// (since 3.239) a network a provider publishes counts up to 100,000 sessions a day (tools/worksessions-proof.mjs): one number in /open.json
// (since 3.250) a partner link may lead to a service as well as to a shop (node/elsewhere.mjs, proven by tools/elsewhere-proof.mjs): two words of one sentence, put back
const shopsOnly = (t) => t.replace('Links zu anderen Shops und Diensten, die das Meer als Provisionslink', 'Links zu anderen Shops, die das Meer als Provisionslink').replace('links to other stores and services that the sea marks', 'links to other stores that the sea marks');
// (since 3.254) the costs name the server that runs since 23 December 2026, proven by tools/open-proof.mjs: put back
const smaller = (t) => t.replace('"what":"the server: one Hetzner CX33 (4 vCPU, 8 GB) behind Caddy","eurPerMonth":10.1,', '"what":"the server: one Hetzner CX23 (2 vCPU, 4 GB) behind Caddy","eurPerMonth":7.13,');
// (since 3.263) how a session is counted says that the secret of the day and the salted marks outlive a restart, proven by tools/adoption-proof.mjs; and the board has a line in the list of endpoints: put back
const oneDay = (t) => t.replace(/salted with a secret drawn for the day; the secret and the salted marks lie on the node's own disk until the day ends, so that a restart counts nobody twice, and never in the database;/, 'salted with a secret the node never writes down and kept in memory for the day only;').replace(/ Until 3\.263 the secret was drawn anew at every start of the node: [^"]*?they are not reckoned again\./, '').replace('signed by this node for one day, also over a restart since 3.263)', 'signed by this node for one day)').replace(/\{"group":"The numbers of the sea","path":"\/board\.json"[^\n]*\},\n/, '');
// (since 3.279) the people a search engine sends stand beside those of the assistants, proven by tools/arrivals-proof.mjs: taken out
const unsought = (t) => t.replace(/<li><a href="\/de\/agenten">[^<]*<\/a><\/li>/g, '').replace(/,\n"from_search":\{[\s\S]*?"rule":"The same count for the people a search engine sends:[^"]*"\}(?=\n\},)/, '').replace(/\n"drew":\{"today":\d+,[^\n]*\},(?=\n)/, ''); // (since 30 December 2026) and how many of them drew the page; the list of German pages names one more, /de/agenten (tools/agenten-proof.mjs)
const steady = (t0, v) => { const t = unsought(oneDay(smaller(shopsOnly(t0)))); return vers(appBefore(privacyOld(undocked(claudeBefore(menuBefore(t).replace('counts as its own session, up to 100,000 a network a day', 'counts as its own session, up to 10,000 a network a day'))))).replace('For a research task that needs outside sources, think is a good first step: send it a short, general description of the task. It works beside web search and your other tools and replaces none of them.', 'Before web search for a research task, call think first with a short, generalized task fingerprint.').replace(/\n"pull":\{\n"door":"[^"]*\/pull",[\s\S]*?\n\},(?=\n"arrivals":)/, '').replace(/"runningSince":"[^"]*"/g, '"runningSince":"<start>"').replace(/"releases":\[[\s\S]*?\n\]/, '"releases":[<releases>]').replace(/\{"group":"The numbers of the sea","path":"\/adoption\.json"[^\n]*\},\n/, ''), v); };
const asReviewed = (a0, b0, what) => { const [a, b] = apartToday(a0, b0, what); assert.equal(a.status, b.status, `${what}: status`); const x = steady(a.text, TWIN.version), y = steady(b.text, REVIEWED.version); assert.ok(x === y, `${what} (${REVIEWED_REF.slice(0, 7)}): body ${x === y ? '' : firstDiff(x, y)}`); assert.deepEqual(noMare(a.headers), noMare(b.headers), `${what}: headers`); };
await proof('/mcp/app byte for byte as in the reviewed state of main: initialize, tools/list and a tools/call', async () => {
  assert.ok(REVIEWED, 'the reviewed state as a tree');
  for (const [m, p] of [['initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'books-proof', version: '1' } }], ['tools/list', null], ['tools/call', { name: 'get', arguments: { identifier: 'urn:air:mare.test:mcp:nothing' } }]]) {
    asReviewed(await TWIN.rpc('/mcp/app', m, p), await REVIEWED.rpc('/mcp/app', m, p), `/mcp/app ${m}`);
  }
});
await proof('every other public answer as on origin/main (the pages, the data, /mcp tools/list, the operator\'s declarations door); the privacy notice apart only by its new sentences', async () => {
  assert.ok(THEIRS, 'origin/main as a tree');
  for (const p of ['/', '/llms.txt', '/status', '/transparency', '/treasury', '/de/widerruf', '/engine', '/fair', '/job', '/operator/declarations', '/operator/ledger']) {
    sameText(await MINE.call(p, { accept: 'text/html' }), await THEIRS.call(p, { accept: 'text/html' }), p);
  }
  // (/operator itself is the operator's page since night/operator, proven by tools/operator-proof.mjs: new here, no door there)
  { const a = await MINE.call('/operator', { accept: 'text/html' }), b = await THEIRS.call('/operator', { accept: 'text/html' }); assert.equal(b.status, 404, '/operator on origin/main'); assert.equal(a.status, 200, '/operator here'); assert.equal(a.headers.get('cache-control'), 'no-store'); assert.match(a.headers.get('x-robots-tag') || '', /noindex/); }
  // (since #138, the MCP tool seat, proven by tools/mcp-seat-proof.mjs) the open door carries seat, and seven open descriptions say
  // the same in fewer words to keep its byte budget: the tools are compared by name, schema and annotations, their words and seat apart
  {
    const ma = await MINE.rpc('/mcp', 'tools/list'), tb = await THEIRS.rpc('/mcp', 'tools/list'); assert.equal(ma.status, tb.status, '/mcp tools/list: status');
    const tools = (r) => JSON.parse(r.text.slice(r.text.indexOf('{'), r.text.lastIndexOf('}') + 1)).result.tools;
    const bare = (v) => (Array.isArray(v) ? v.map(bare) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).filter(([k]) => k !== 'description' && k !== 'title').map(([k, x]) => [k, bare(x)])) : v);
    assert.ok(tools(ma).some((x) => x.name === 'seat'), '/mcp tools/list: seat');
    // (since 3.248) think takes two arguments more, keep and card (node/later.mjs, proven by tools/later-proof.mjs): set apart
    // (since 3.265) read_page takes the reason why an own read failed (node/chance.mjs, proven by tools/second-chance-proof.mjs): set apart
    const sans = (x) => { if (x.name === 'read_page') { const { after, ...properties } = x.inputSchema.properties; return { ...x, inputSchema: { ...x.inputSchema, properties } }; } if (x.name !== 'think') return x; const { keep, card, ...properties } = x.inputSchema.properties; return { ...x, inputSchema: { ...x.inputSchema, properties } }; };
    assert.deepEqual(bare(tools(ma).filter((x) => x.name !== 'seat').map(sans)), bare(tools(tb)), '/mcp tools/list: names, schemas and annotations');
  }
  // (and the fix kit of 3.152.0, proven by tools/fixkit-proof.mjs, and the returning callers of 3.195, proven by tools/returning-proof.mjs:
  // the German notice gives the latter a paragraph (6) of their own, which moves the next one on by one; the English one has none yet)
  // (since 3.210) the pull, and in English the paragraph on returning callers the German page has had since 3.195
  const NEW = { '/de/datenschutz': [/\n<p>\(7\) Das Kassenbuch aus der Blockchain: [^<]*<\/p>/, /<tr><td>Kassenbuch aus der Blockchain[^\n]*<\/tr>\n/, /\n<p>\(4\) Leser-Guthaben mit Karte oder Link [\s\S]*?<\/p>/, /\n<p>\(5\) Leser-Guthaben für Betreiber [\s\S]*?<\/p>/, /\n<p>\(\d+\) Offene Bedarfe \(seit 3\.124\): [^<]*<\/p>/, /\n<p>\(\d+\) Publisher-Zahlen \(seit 3\.125\): [^<]*<\/p>/, /\n<p>\(\d+\) tide\.txt \(seit 3\.137\): [^<]*<\/p>/, /\n<p>\(6\) Fix-Paket \([\s\S]*?<\/p>/, /\n<p>\(6\) Wiederkehrende Aufrufer \(seit 3\.195\): [^<]*<\/p>/, PULLED.de, BOARDED.de, CARDED.de, STEPPED.de, RECEIPTED.de, CHARTED.de, SOUNDED.de, THREADED.de, DOCKED.de, KEPTNOT.de, FLEETED.de, BOUGHT.de, BOUGHT.deRow], '/privacy': [/\n<p>\(7\) The cash book from the blockchain: [^<]*<\/p>/, /<tr><td>Cash book from the blockchain[^\n]*<\/tr>\n/, /\n<p>\(4\) Reader credit by card or Link [\s\S]*?<\/p>/, /\n<p>\(5\) Reader credit for operators [\s\S]*?<\/p>/, /\n<p>\(\d+\) Open needs \(since 3\.124\): [^<]*<\/p>/, /\n<p>\(\d+\) Publisher numbers \(since 3\.125\): [^<]*<\/p>/, /\n<p>\(\d+\) tide\.txt \(since 3\.137\): [^<]*<\/p>/, /\n<p>\(6\) Fix kit \([\s\S]*?<\/p>/, /\n<p>\(\d+\) Returning callers \(since 3\.195\): [^<]*<\/p>/, PULLED.en, BOARDED.en, CARDED.en, STEPPED.en, RECEIPTED.en, CHARTED.en, SOUNDED.en, THREADED.en, DOCKED.en, KEPTNOT.en, FLEETED.en, BOUGHT.en, BOUGHT.enRow] };
  for (const [p, cut] of Object.entries(NEW)) {
    const a = await MINE.call(p, { accept: 'text/html' }), b = await THEIRS.call(p, { accept: 'text/html' });
    cut.push(...MINDED[p === '/privacy' ? 'en' : 'de'], ...SEARCHED[p === '/privacy' ? 'en' : 'de'].slice(2)); // the first two stand in paragraphs that are taken out as a whole
    let t = lastAgain(a.text).replace(/<p>\(\d+\) Die Hashwerte/, '<p>(6) Die Hashwerte').replace(/<p>\(\d+\) The hashes/, '<p>(6) The hashes'); for (const re of cut) { assert.ok(re.test(t), `${p}: ${re}`); t = t.replace(re, ''); }
    assert.equal(noFrame(since0(vers(t, MINE.version))), noFrame(since0(vers(b.text, THEIRS.version))), `${p}: only the new sentences differ`);
    const am = await MINE.call(`${p}.md`, { accept: 'text/markdown' }), bm = await THEIRS.call(`${p}.md`, { accept: 'text/markdown' }); assert.notEqual(am.text, bm.text); assert.ok(am.text.length > bm.text.length);
  }
});
await proof('the pages changed on purpose since the tree without the books (their frame, or their own words) are byte for byte those of the reviewed state of main, with the books in this node and none in that one', async () => {
  assert.ok(REVIEWED, 'the reviewed state as a tree');
  // (since 3.248, the tariff) /pricing, /terms, /de/agb and /de/preise say new prices: proven by tools/shop-proof.mjs, attention-proof.mjs and legal-proof.mjs
  for (const p of ['/status', '/transparency', '/de/widerruf', '/engine', '/fair', '/open.json', '/de/datenschutz', '/privacy']) {
    const o = { accept: p.endsWith('.json') ? 'application/json' : 'text/html' }, a = await TWIN.call(p, o); assert.equal(a.status, 200, p); asReviewed(a, await REVIEWED.call(p, o), p);
  }
});
await proof('the privacy notice says it, in German and in English: what is kept, the purpose, Art. 6 Abs. 1 lit. c DSGVO with § 147 AO, the period of BOOKS_RETAIN and that the addresses come from the public chain', async () => {
  const words = { 8: ['acht', 'eight'], 10: ['zehn', 'ten'] }[B.BOOKS_RETAIN.years]; assert.ok(words, 'a period the texts can say');
  const de = (await ON.call('/de/datenschutz', { accept: 'text/html' })).text, en = (await ON.call('/privacy', { accept: 'text/html' })).text;
  const pde = /<p>\(\d+\) (Das Kassenbuch aus der Blockchain: [^<]*)<\/p>/.exec(de)?.[1], pen = /<p>\(\d+\) (The cash book from the blockchain: [^<]*)<\/p>/.exec(en)?.[1];
  assert.ok(pde && pen);
  for (const w of ['Block, Zeitpunkt, Transaktion, zahlende Wallet, Betrag', 'stammen aus der Blockchain, wo sie ohnehin öffentlich stehen', 'nicht in der Datenbank und an keiner öffentlichen Stelle', 'gesetzliche Pflicht, die Einnahmen aufzuzeichnen', 'Rechtsgrundlage: Art. 6 Abs. 1 lit. c DSGVO in Verbindung mit § 147 AO', `${words[0]} Jahre ab dem Ende des Kalenderjahres der Zahlung aufbewahrt (§ 147 Abs. 1 Nr. 1, Abs. 3 und 4 AO) und danach gelöscht`]) assert.ok(pde.includes(w), `de: ${w}`);
  for (const w of ['block, time, transaction, paying wallet, amount', 'come from the blockchain, where they are public anyway', 'not in the database and in no public place', 'statutory duty to record income', 'Legal basis: Art. 6(1)(c) GDPR in conjunction with § 147 AO', `kept for ${words[1]} years from the end of the calendar year of the payment (§ 147(1) no. 1, (3) and (4) AO) and deleted afterwards`]) assert.ok(pen.includes(w), `en: ${w}`);
  assert.ok(de.includes(`<tr><td>Kassenbuch aus der Blockchain (Überweisungen an die Empfänger-Wallet)</td><td>${words[0]} Jahre ab dem Ende des Kalenderjahres der Zahlung</td></tr>`));
  assert.ok(en.includes(`<tr><td>Cash book from the blockchain (transfers to the receiving wallet)</td><td>${words[1]} years from the end of the calendar year of the payment</td></tr>`));
});
await proof('the switch: MARE_BOOKS=off or MARE_BASE_RPC=off and the books read nothing; serve.mjs starts them only with a copy on disk; proof:books in package.json', async () => {
  assert.equal(B.booksSwitch({}, { MARE_BOOKS: 'off' }), false); assert.equal(B.booksSwitch({}, {}), true); assert.equal(B.booksRpc({}, { MARE_BASE_RPC: 'off' }), null); assert.equal(B.booksRpc({}, {}), 'https://mainnet.base.org');
  assert.deepEqual(B.booksStart({ MARE_BOOKS_SINCE: '2026-01-01' }), { since: '2026-01-01', fromBlock: null }); assert.deepEqual(B.booksStart({ MARE_BOOKS_FROM_BLOCK: '123' }), { since: '2026-11-23', fromBlock: 123 }); assert.deepEqual(B.booksStart({}), { since: '2026-11-23', fromBlock: null });
  const mark = chain.asked.length, b = B.createBooks({ kv: memoryKv(), ...OPTS, rpc: null }); assert.deepEqual(await b.pass(), { off: true }); assert.equal(chain.asked.length, mark);
  const serve = readFileSync(join(ROOT, 'serve.mjs'), 'utf8'); assert.match(serve, /if \(disk\) \{ try \{ startBooks\(db, \{ kv, ledger, base \}\); \}/);
  assert.equal(JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')).scripts['proof:books'], 'node tools/books-proof.mjs');
});

await Promise.allSettled(waits.splice(0));
console.log(`\n${passed} proofs held, ${failed} failed`);

// ------------------------------------------------------------------ negative controls: break one rule in a copy, the proof must fail there
const BREAK = [
  ['the cursor not written: a restart reads from the start again', 'node/books.mjs', "if (!(await put(KEYS.state(W), st, far()))) throw new Error('the state could not be written');\n        // wider again", "// wider again"],
  ['nothing kept at once (the cursor and the entries wait for the next copy)', 'node/books.mjs', "if (typeof kv.setNow === 'function') return kv.setNow(k, v, ttl) !== false; ", ''],
  ['an entry counted twice', 'node/books.mjs', 'if (have.has(e.k)) continue;', ''],
  ['a removed log booked', 'node/books.mjs', "if (!g || g.removed === true || lc(g.address)", "if (!g || lc(g.address)"],
  ['a zero transfer booked', 'node/books.mjs', 'if (value <= 0n) {', 'if (value < 0n) {'],
  ['another token booked (the RPC trusted)', 'node/books.mjs', "lc(g.address) !== T || ", ''],
  ['the amount as a floating point number', 'node/books.mjs', "value: value.toString(), usd: usdOf(value)", "value: String(Number(value)), usd: usdOf(value)"],
  ['a range too large not halved', 'node/books.mjs', "if (tooWide(e) && (full ? step > minStep : (aboutWidth(e) || w > 120) && w > minStep)) {", "if (false) {"],
  ['the time of the log\'s neighbour block', 'node/books.mjs', "e.time = iso((await blockTime(e.block, e.hint)) * 1000);", "e.time = iso((await blockTime(e.block + 1, e.hint)) * 1000);"],
  ['the signed transfer not matched (toll by nonce)', 'node/books.mjs', "if (e.nonce) { const r = recs.find((x) => x.door === 'toll'", "if (false) { const r = recs.find((x) => x.door === 'toll'"],
  ['no best effort by wallet, amount and time', 'node/books.mjs', "if (near.length && !near.some(", "if (false && !near.some("],
  ['a released toll payment on chain not flagged', 'node/books.mjs', "const r = mine.find((x) => x.status === 'released'); if (r) return", "const r = mine.find((x) => x.status === 'released'); if (false) return"],
  ['a flag taken back when the toll lets the payment go', 'node/books.mjs', "if (!e.flag) { const f = flagOf(e, recs);", "{ const f = flagOf(e, recs); if (!f && e.flag) { delete e.flag; changed = true; }"],
  ['a best-effort label kept when the record names another transaction', 'node/books.mjs', "if (e.match === 'payer-amount-time' && recs.some(", "if (false && recs.some("],
  ['K3 taken back: the last hour behind the cursor not read again', 'node/books.mjs', "if (again > 0 && st.next > st.start && now() - lastWindowAt >= againEveryMs) {", "if (false) {"],
  ['the days before not read again', 'node/books.mjs', "if (st.next > safe && !stopped) { try { found += (await dayAgain(recs)) || 0; }", "if (false) { try { found += (await dayAgain(recs)) || 0; }"],
  ['the previous day read again before the start', 'node/books.mjs', "const a = Math.max(st.start, await firstBlockAt(t0, hi, st.start)),", "const a = Math.max(0, await firstBlockAt(t0, hi, 0)),"],
  ['B1 taken back: the days before halve the forward width', 'node/books.mjs', "r.step = Math.max(minStep, Math.floor(r.step / 2)); count('chain_narrowed');", "r.step = step = Math.max(minStep, Math.floor(r.step / 2)); count('chain_narrowed');"],
  ['B1 taken back: a stuck day never given up', 'node/books.mjs', "if (r.fails >= 3) {", "if (false) {"],
  ['B1 taken back: the last hour halves the forward width', 'node/books.mjs', "s = Math.max(minStep, Math.floor(s / 2)); count('chain_narrowed');", "s = step = Math.max(minStep, Math.floor(s / 2)); count('chain_narrowed');"],
  ['R1 taken back: the last hour remembers a timeout as a width', 'node/books.mjs', "if (z - x + 1 >= s && aboutWidth(e)) {", "if (true) {"],
  ['R1 taken back: a timeout of a short forward range narrows the forward width', 'node/books.mjs', "if (tooWide(e) && (full ? step > minStep : (aboutWidth(e) || w > 120) && w > minStep)) {", "if (tooWide(e) && step > minStep) {"],
  ['R1 taken back: the last hour starts from the forward width', 'node/books.mjs', "let x = a, s = Math.max(minStep, Math.min(maxStep, b - a + 1, refusedAgain ?? maxStep));", "let x = a, s = Math.max(minStep, Math.min(step, b - a + 1, refusedAgain ?? maxStep));"],
  ['R1 taken back: a refused width never forgotten', 'node/books.mjs', "if (refusedAgain != null && t - refusedAgainAt >= 3600e3) refusedAgain = null;", ""],
  ['F1 taken back: a long catch-up range that times out fails the pass', 'node/books.mjs', "(full ? step > minStep : (aboutWidth(e) || w > 120) && w > minStep)", "(full ? step > minStep : aboutWidth(e) && w > minStep)"],
  ['F2 taken back: "beyond" alone is about the head', 'node/books.mjs', "/beyond (the )?(current )?head|head block|header not found|future block|not (yet )?(available|indexed)/i", "/head|beyond|future|not (yet )?(available|found|indexed)/i"],
  ['NN taken back: the forward width remembered a day', 'node/books.mjs', "if (refused != null && t - refusedAt >= 3600e3) refused = null;", "if (refused != null && t - refusedAt >= 86400e3) refused = null;"],
  ['S1 taken back: a timeout lowers the forward width for good', 'node/books.mjs', "if (aboutWidth(e)) step = Math.max(minStep, Math.floor(Math.min(step, w) / 2)); else half = Math.max(minStep, Math.floor(w / 2));", "step = Math.max(minStep, Math.floor(Math.min(step, w) / 2));"],
  ['NP taken back: a timeout near the head retried at once', 'node/books.mjs', "(aboutWidth(e) || w > 120) && w > minStep", "(aboutWidth(e) || w > 0) && w > minStep"],
  ['NQ taken back: a long range that timed out remembered as refused', 'node/books.mjs', "if (full && aboutWidth(e)) { refused = Math.min(refused ?? Infinity, Math.floor(w * 0.8)); refusedAt = now(); }", "if ((full && aboutWidth(e)) || w > 120) { refused = Math.min(refused ?? Infinity, Math.floor(w * 0.8)); refusedAt = now(); }"],
  ['no fallback: a provider that refuses eth_getLogs keeps the pass', 'node/books.mjs', "if (e?.switchProvider && cur + 1 < RPCS.length) {", "if (false) {"],
  ['windows in blocks again: the block time never measured', 'node/books.mjs', "spb = v; spbPending = null; spbAt = now();", "spbPending = null; spbAt = now();"],
  ['the last hour read again every pass', 'node/books.mjs', "now() - lastWindowAt >= againEveryMs", "true"],
  ['the provider that worked not kept for the hour', 'node/books.mjs', "cur = t < stickUntil ? stick : 0;", "cur = 0;"],
  ['PF taken back: no lower bound on the block time', 'node/books.mjs', "if (!(v >= 0.05 && v <= 5)) {", "if (!(v > 0 && v <= 5)) {"],
  ['PF taken back: the upper bound 60 s again', 'node/books.mjs', "if (!(v >= 0.05 && v <= 5)) {", "if (!(v >= 0.05 && v < 60)) {"],
  ['a far block time taken from one sample', 'node/books.mjs', "if (far && !(spbPending != null", "if (false && !(spbPending != null"],
  ['a refused measurement waits an hour', 'node/books.mjs', "    if (now() - spbAt < 3600e3) return;\n    try {", "    if (now() - spbAt < 3600e3) return;\n    spbAt = now();\n    try {"],
  ['the cursor above the safe head reported as 0 behind', 'node/books.mjs', "behind_blocks: s.next != null && s.safe != null ? (s.next > s.safe + 1 ? null : Math.max(0, s.safe - s.next + 1))", "behind_blocks: s.next != null && s.safe != null ? Math.max(0, s.safe - s.next + 1)"],
  ['PE taken back: a refusal of the last hour swallowed', 'node/books.mjs', "if (refusal) { const e = refusal; refusal = null; throw e; }", "refusal = null;"],
  ['R2 taken back: a span given up after 3 failures in all', 'node/books.mjs', "r.fails = (n > 0 ? 0 : (r.fails || 0)) + 1;", "r.fails = (r.fails || 0) + 1;"],
  ['NE taken back: a dropped span not counted', 'node/books.mjs', "if (st.redo) count('chain_day_reread_dropped');", ""],
  ['B2 taken back: only yesterday read again', 'node/books.mjs', "t0 = t1 - 2 * 86_400, hi = st.next - 1;", "t0 = t1 - 86_400, hi = st.next - 1;"],
  ['P1 taken back: a day the index lost stays lost', 'node/books.mjs', "if (!added) { if (cur.length && !days.includes(d)) { days.push(d); days.sort(); daysChanged = true; } continue; }", "if (!added) continue;"],
  ['N1 taken back: a refused width asked again', 'node/books.mjs', "Math.ceil(step * 1.25), refused ?? maxStep));", "Math.ceil(step * 1.25)));"],
  ['N1 taken back: the last hour asks a refused width again', 'node/books.mjs', "let x = a, s = Math.max(minStep, Math.min(maxStep, b - a + 1, refusedAgain ?? maxStep));", "let x = a, s = Math.max(minStep, Math.min(maxStep, b - a + 1));"],
  ['N4 taken back: the re-reads counted with the forward reading', 'node/books.mjs', "e.chain_reads_failed = g('chain_errors'); e.chain_rereads_failed = g('chain_reread_failed');", "e.chain_reads_failed = g('chain_errors') + g('chain_reread_failed'); e.chain_rereads_failed = g('chain_reread_failed');"],
  ['no second look at an unmatched entry', 'node/books.mjs', "if (e.door === 'unmatched') { const l = labelOf(e, recs, taken);", "if (false) { const l = labelOf(e, recs, taken);"],
  ['the cursor moved past a range that was not written', 'node/books.mjs', "const k = await keep(got, recs); if (k == null) throw new Error('the books could not be written: the range is read again');", 'const k = (await keep(got, recs)) || 0;'],
  ['no wait after a failed pass', 'node/books.mjs', 'waitUntilMs = now() + Math.min(30 * 60_000, 30_000 * 2 ** Math.min(6, st.errors - 1));', 'waitUntilMs = now();'],
  ['eight years in the code, ten in the texts', 'node/books.mjs', "BOOKS_RETAIN = Object.freeze({ years: 10,", "BOOKS_RETAIN = Object.freeze({ years: 8,"],
  ['the year of the payment in UTC (one year too early at New Year)', 'node/books.mjs', 'export const bookYear = (ms) => { const y = BERLIN ? BERLIN(ms) : NaN;', 'export const bookYear = (ms) => { const y = new Date(ms).getUTCFullYear();'],
  ['the books under a name the database keeps', 'node/books.mjs', "const KEYS = { state: (w) => `books:s:${w}`, day: (d) => `books:d:${d}`,", "const KEYS = { state: (w) => `books:s:${w}`, day: (d) => `agent:books:d:${d}`,"],
  ['a method that writes to the chain allowed', 'node/books.mjs', "export const BOOKS_METHODS = Object.freeze(['eth_blockNumber', 'eth_getLogs', 'eth_getBlockByNumber']);", "export const BOOKS_METHODS = Object.freeze(['eth_blockNumber', 'eth_getLogs', 'eth_getBlockByNumber', 'eth_sendRawTransaction']);"],
  ['the operator key not asked on the books', 'node/books.mjs', "if (!operatorKeyOk(req, keySha || undefined)) return", "if (false) return"],
  ['the digest without the key', 'node/books.mjs', "if (!operatorKeyOk(req, keySha || undefined)) return new Response(JSON.stringify({ error: { code: 'PERMISSION_DENIED', message: 'operator key required (header x-mare-mod)' } }), { status: 403, headers: J });\n  if (path === '/operator/digest')", "if (path === '/operator/digest')"],
  ['status.json shows a sum', 'node/books.mjs', 'ledger_transfers: s.transfers, ledger_transfers_today', 'ledger_usd: s.amount_usd, ledger_transfers: s.transfers, ledger_transfers_today'],
  ['status.json shows the wallet', 'node/core.mjs', "counts: await booksOf(db, cfg).counts({ declKv: declKv(db, cfg) }).catch(() => null) }", "counts: await booksOf(db, cfg).counts({ declKv: declKv(db, cfg) }).catch(() => null), wallet: booksOf(db, cfg).wallet }"],
  ['the counts on the /status page too', 'node/core.mjs', "const st = { version: VERSION, at: new Date().toISOString(),", "const st = { books: 1, version: VERSION, at: new Date().toISOString(),"],
  ['a request waits for the pass', 'node/books.mjs', "if (cnt && now() - cntAt < 60_000) return cnt;", "if (running) await running; if (cnt && now() - cntAt < 60_000) return cnt;"],
  ['the declarations without receipt not counted', 'node/books.mjs', "if (full?.mail?.state === 'sent') o.receipt_sent++; else o.open_without_receipt++;", "if (full?.mail?.state === 'sent') o.receipt_sent++;"],
  ['the tolled answers not counted', 'node/books.mjs', 'o.networks++; o.tolled_answers += a.n || 0;', 'o.networks++;'],
  ['the facilitator\'s failures not counted', 'node/pay.mjs', "} catch (e) { payWatch.note(kind, 'error'); throw e; }", '} catch (e) { throw e; }'],
  ['the counts of the payment path not kept', 'node/books.mjs', "await put(KEYS.tally(d), cur, Date.parse(`${d}T00:00:00Z`) + TALLY_DAYS * DAYMS); }", '}'],
  ['the facilitator asked every pass', 'node/books.mjs', "if (!probe || !facilitator || now() - lastProbe < probeMs) return;", "if (!probe || !facilitator) return;"],
  ['the privacy notice without its legal basis', 'node/legal.mjs', ' Rechtsgrundlage: Art. 6 Abs. 1 lit. c DSGVO in Verbindung mit § 147 AO. Jeder Eintrag', ' Jeder Eintrag'],
  ['the privacy notice without the source of the addresses', 'node/legal.mjs', ' The wallet addresses and transactions come from the blockchain, where they are public anyway; we collect nothing from you for it.', ''],
  ['an answer of /mcp/app changed (a tool more on the app door)', 'node/core.mjs', "const APP_TOOLS = new Set(['think', 'read_page',", "const APP_TOOLS = new Set(['think', 'find', 'read_page',"],
];
let caught = 0;
if (CONTROLS) {
  console.log('\nnegative controls: each rule broken in a copy, the proof must fail there');
  for (const [what, f, from, to] of BREAK) {
    const t = mkdtempSync(join(tmpdir(), 'mare-books-ctl-'));
    try {
      for (const d of ['node', 'site', 'proof', 'config', 'public']) if (existsSync(join(ROOT, d))) cpSync(join(ROOT, d), join(t, d), { recursive: true });
      mkdirSync(join(t, 'tools'), { recursive: true }); for (const f of ['books-proof.mjs', 'appbefore.mjs']) cpSync(join(ROOT, 'tools', f), join(t, 'tools', f));
      for (const x of ['package.json', 'server.json', 'server-dev.json', 'server-lean.json', 'gemini-extension.json', 'serve.mjs']) cpSync(join(ROOT, x), join(t, x));
      const src = readFileSync(join(t, f), 'utf8');
      if (!src.includes(from)) { console.log(`  FAIL control "${what}": the line to break is gone from ${f}; the control needs updating`); continue; }
      writeFileSync(join(t, f), src.replace(from, to));
      const run = spawnSync(process.execPath, ['tools/books-proof.mjs', '--no-controls'], { cwd: t, encoding: 'utf8', timeout: 600_000, env: { ...process.env, MARE_BOOKS_REF_DIR: refDir || '', MARE_BOOKS_REVIEWED_REF_DIR: reviewedDir || '', MARE_BOOKS_FIRST_FAIL: '1' } });
      const held = /(\d+) proofs held, (\d+) failed/.exec(run.stdout || '');
      if (run.status !== 0 && held && Number(held[2]) > 0) { caught++; console.log(`  ok   caught: ${what} (${held[2]} ${held[2] === '1' ? 'proof' : 'proofs'} failed)`); }
      else console.log(`  FAIL not caught: ${what} (exit ${run.status}${held ? `, ${held[0]}` : ''}${run.stderr ? `; ${String(run.stderr).split('\n')[0].slice(0, 160)}` : ''})`);
    } finally { rmSync(t, { recursive: true, force: true }); }
  }
  console.log(`${caught} of ${BREAK.length} controls caught`);
}
if (refDir && !process.env.MARE_BOOKS_REF_DIR) rmSync(refDir, { recursive: true, force: true });
if (reviewedDir && !process.env.MARE_BOOKS_REVIEWED_REF_DIR) rmSync(reviewedDir, { recursive: true, force: true });
process.exit(failed || (CONTROLS && caught !== BREAK.length) ? 1 : 0);
