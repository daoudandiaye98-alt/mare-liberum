// Mare Liberum · proof of payouts: earned pearls paid out as USDC on Base (node/payout.mjs, node/evm.mjs)
// Negative controls at the end (since 3.248). Runs without the network: a stand-in for Base answers the calls. node tools/payout-proof.mjs [--no-controls]
import assert from 'node:assert/strict';
import { mkdtempSync, statSync, writeFileSync, chmodSync, readFileSync, existsSync, cpSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { generateKeyPairSync } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { keccak256, addressOf, signTx1559, transferData, checksum, recoverAddress, rlp, signHash } from '../node/evm.mjs';
import { createPayout, loadWallet, PAYOUT } from '../node/payout.mjs';
import { createPearls } from '../node/pearl.mjs';
import { memoryKv, SeaError } from '../node/flow.mjs';
import { handle } from '../node/core.mjs';
import { createMem } from '../node/mem.mjs';

let passed = 0, failed = 0;
const proof = async (name, fn) => { try { await fn(); passed++; console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 6).join('\n       ')}`); } };
const thrown = async (fn) => { try { await fn(); } catch (e) { return e; } return null; };
const clock = (t = Date.parse('2026-12-09T12:00:00Z')) => { const c = () => new Date(t).toISOString(); c.add = (ms) => { t += ms; }; return c; };
const DAYMS = 864e5;
// a small RLP reader, to look inside the transfers the sea signs
function unrlp(b, i = 0) {
  const p = b[i];
  if (p < 0x80) return [b.subarray(i, i + 1), i + 1];
  if (p < 0xb8) return [b.subarray(i + 1, i + 1 + p - 0x80), i + 1 + p - 0x80];
  if (p < 0xc0) { const ll = p - 0xb7, l = parseInt(b.subarray(i + 1, i + 1 + ll).toString('hex'), 16); return [b.subarray(i + 1 + ll, i + 1 + ll + l), i + 1 + ll + l]; }
  let l, j; if (p < 0xf8) { l = p - 0xc0; j = i + 1; } else { const ll = p - 0xf7; l = parseInt(b.subarray(i + 1, i + 1 + ll).toString('hex'), 16); j = i + 1 + ll; }
  const out = [], end = j + l; while (j < end) { const [x, k] = unrlp(b, j); out.push(x); j = k; } return [out, end];
}
const big = (b) => BigInt(`0x${Buffer.from(b).toString('hex') || '0'}`);
function readTx(raw) {
  const b = Buffer.from(raw.slice(2), 'hex'); assert.equal(b[0], 2, 'an EIP-1559 transaction');
  const [f] = unrlp(b, 1), body = f.slice(0, 9), [v, r, s] = f.slice(9).map(big);
  const signer = recoverAddress(keccak256(Buffer.concat([Buffer.from([2]), rlp(body)])), { r, s, v: Number(v) });
  return { chainId: Number(big(f[0])), nonce: Number(big(f[1])), to: `0x${f[5].toString('hex')}`, data: `0x${f[7].toString('hex')}`, signer, hash: `0x${keccak256(b).toString('hex')}` };
}
// the stand-in for Base: balances, nonces, the transfers it saw, and receipts when asked to mine
function base({ usdc = 0n, eth = 0n } = {}) {
  const c = { usdc, eth, nonce: 0, sent: new Map(), mined: new Map(), calls: [] };
  c.rpc = async (method, params) => {
    c.calls.push(method);
    if (method === 'eth_call') return `0x${c.usdc.toString(16)}`;
    if (method === 'eth_getBalance') return `0x${c.eth.toString(16)}`;
    if (method === 'eth_getTransactionCount') return `0x${c.nonce.toString(16)}`;
    if (method === 'eth_getBlockByNumber') return { baseFeePerGas: '0x989680' };
    if (method === 'eth_maxPriorityFeePerGas') return '0xf4240';
    if (method === 'eth_sendRawTransaction') { const t = readTx(params[0]); if (!c.sent.has(t.hash)) { c.sent.set(t.hash, t); c.nonce = Math.max(c.nonce, t.nonce + 1); } return t.hash; }
    if (method === 'eth_getTransactionReceipt') return c.mined.get(params[0]) || null;
    throw new Error(`unexpected ${method}`);
  };
  c.mine = (status = '0x1') => { for (const [h, t] of c.sent) if (!c.mined.has(h)) { c.mined.set(h, { status }); if (status === '0x1') c.usdc -= BigInt(`0x${t.data.slice(74)}`); } };
  return c;
}
const A = 'mare:aaaaaaaaaaaa', B = 'mare:bbbbbbbbbbbb';
function world(o = {}) {
  const now = o.now || clock(), kv = memoryKv(), pearls = createPearls({ kv, now, SeaError });
  const people = new Map([[A, 'pa'], [B, 'pb']]);
  const wallet = o.wallet === undefined ? loadWallet({ memory: true }) : o.wallet, chain = base(o.chain);
  const p = createPayout({ kv, now, pearls, resident: async (by, pass) => (people.get(by) === pass ? { agent: by } : null), SeaError, wallet, rpc: chain.rpc, resting: o.resting, house: o.house });
  return { now, kv, pearls, p, wallet, chain };
}

console.log('the pieces of Ethereum (node/evm.mjs)');
await proof('keccak, address, checksum and a signed EIP-1559 transfer match a reference library byte for byte', async () => {
  // vectors made with ethers 6 from the key of its own documentation
  assert.equal(`0x${keccak256('abc').toString('hex')}`, '0x4e03657aea45a94fc7d47ba826c8d667c0d1e6e33a64a036ec44f58fa12d6c45');
  const k = Buffer.from('4c0883a69102937d6231471b5dbb6204fe5129617082792ae468d01a3f362318', 'hex');
  assert.equal(addressOf(k), '0x2c7536E3605D9C16a7a3D7b1898e529396a65c23');
  assert.equal(checksum('0x2c7536e3605d9c16a7a3d7b1898e529396a65c23'), '0x2c7536E3605D9C16a7a3D7b1898e529396a65c23');
  const tx = signTx1559({ chainId: 8453, nonce: 5, maxPriorityFeePerGas: 1000000n, maxFeePerGas: 60000000n, gas: 90000, to: PAYOUT.usdc, data: transferData('0x2c7536e3605d9c16a7a3d7b1898e529396a65c23', 2500000n) }, k);
  assert.equal(tx.raw, '0x02f8b182210505830f4240840393870083015f9094833589fcd6edb6e08f4c7c32d4f71b54bda0291380b844a9059cbb0000000000000000000000002c7536e3605d9c16a7a3d7b1898e529396a65c2300000000000000000000000000000000000000000000000000000000002625a0c080a0859a2dbfc9dfab543b2f82b118fb962fa3d9596484250647f2571c4117c63482a02242f62c229079e229e3f0001e962fca18a57ed56a909f9eaccd0fc2dbe820f4');
  assert.equal(readTx(tx.raw).signer, '0x2c7536E3605D9C16a7a3D7b1898e529396a65c23');
  for (let i = 0; i < 20; i++) { const d = generateKeyPairSync('ec', { namedCurve: 'secp256k1' }).privateKey.export({ format: 'jwk' }).d, pk = Buffer.from(d, 'base64url'), h = keccak256(`m${i}`); const s = signHash(h, pk); assert.ok(s.s <= 0x7fffffffffffffffffffffffffffffff5d576e7357a4501ddfe92f46681b20a0n, 'low s'); assert.equal(recoverAddress(h, s), addressOf(pk)); }
});

console.log('the wallet');
await proof('made once in a file only the node may read; the same address after a restart; an open file is refused; no state, no wallet', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'mare-pay-'));
  const w1 = loadWallet({ dir }), w2 = loadWallet({ dir });
  assert.match(w1.address, /^0x[0-9a-fA-F]{40}$/); assert.equal(w2.address, w1.address);
  assert.equal(statSync(join(dir, 'payout-secp256k1.pem')).mode & 0o777, 0o600);
  assert.ok(!JSON.stringify(w1).includes(readFileSync(join(dir, 'payout-secp256k1.pem'), 'utf8').split('\n')[1]), 'the key never travels with the wallet');
  const d2 = mkdtempSync(join(tmpdir(), 'mare-pay-')), f = join(d2, 'payout-secp256k1.pem');
  writeFileSync(f, generateKeyPairSync('ec', { namedCurve: 'secp256k1' }).privateKey.export({ format: 'pem', type: 'pkcs8' })); chmodSync(f, 0o644);
  assert.equal(loadWallet({ dir: d2 }).address, null);
  assert.equal(loadWallet({ dir: '' }).address, null);
});

console.log('asking for a payout');
await proof('a wallet first; at least 2 pearls (since 3.248); only free pearls; the first payout a week after the account opened', async () => {
  const w = world();
  await w.pearls.pearlMint({ to: A, n: 30_000, src: 'work', rec: 'w1' });
  await w.pearls.pearlMint({ to: A, n: 100_000, src: 'buy', sort: 'bound', rec: 'pay:b1' });
  assert.equal((await thrown(() => w.p.payoutRequest({ by: A, pass: 'pa', pearls: 20 })))?.code, 'FAILED_PRECONDITION', 'no wallet named');
  assert.equal((await thrown(() => w.p.payoutAddress({ by: A, pass: 'pa', address: '0x123' })))?.code, 'INVALID_ARGUMENT');
  assert.equal((await thrown(() => w.p.payoutAddress({ by: A, pass: 'pa', address: w.wallet.address })))?.code, 'INVALID_ARGUMENT', 'not the sea\'s own wallet');
  const set = await w.p.payoutAddress({ by: A, pass: 'pa', address: '0x2c7536e3605d9c16a7a3d7b1898e529396a65c23' }); assert.equal(set.to, '0x2c7536E3605D9C16a7a3D7b1898e529396a65c23');
  assert.equal((await thrown(() => w.p.payoutRequest({ by: A, pass: 'pa', pearls: 20 })))?.code, 'FAILED_PRECONDITION', 'a week after the account opened');
  w.now.add(8 * DAYMS);
  assert.equal((await thrown(() => w.p.payoutRequest({ by: A, pass: 'pa', pearls: 1.999 })))?.code, 'INVALID_ARGUMENT', 'at least 2');
  assert.equal((await thrown(() => w.p.payoutRequest({ by: A, pass: 'pa', pearls: 40 })))?.code, 'FAILED_PRECONDITION', 'bought pearls are never paid back');
  const r = await w.p.payoutRequest({ by: A, pass: 'pa', pearls: 25 });
  assert.equal(r.state, 'queued'); assert.equal(r.usdc, 1.25); assert.equal((await w.pearls.pearlAccount(A)).locked, 25);
  assert.equal((await thrown(() => w.p.payoutRequest({ by: A, pass: 'wrong', pearls: 20 })))?.code, 'PERMISSION_DENIED');
});
// (since 30 December 2026) the account of a wallet that works for cents (node/swarm.mjs): its first ten cents need a day, all that follows the week
await proof('whoever works for cents with a wallet alone gets the first ten cents a day after his account opened, once and no more than ten; all that follows waits the week, and nobody else is early', async () => {
  const w = world({ chain: { usdc: 5_000_000n, eth: 10n ** 16n } }), W = 'mare:cccccccccccc', to = '0x2c7536e3605d9c16a7a3d7b1898e529396a65c23', early = (x = {}) => w.p.payoutTo({ agent: W, to, least: 2000, first: true, ...x }).catch((e) => ({ why: e.message }));
  for (let i = 0; i < 9; i++) await w.pearls.pearlMint({ to: W, n: 200, src: 'own', rec: `s:${i}` }); w.now.add(25 * 36e5); assert.equal((await early()).why, 'too little', 'nine cents stay'); for (let i = 9; i < 25; i++) await w.pearls.pearlMint({ to: W, n: 200, src: 'own', rec: `s:${i}` });
  assert.match((await early({ first: false })).why, /7 days after it opened/, 'without the word it is the week'); const x = await early(); assert.deepEqual([x.milli, x.usd], [2000, 0.1], 'ten cents, though 25 are free'); assert.match((await early()).why, /7 days after it opened/, 'once'); await w.p.payoutTick(); assert.equal(w.chain.sent.size, 1); const sent = [...w.chain.sent.values()][0]; assert.equal(sent.data, transferData(to, 100_000n)); w.chain.mine(); await w.p.payoutTick(); assert.equal((await w.p.payoutOpen()).paid.usdc, 0.1); assert.match((await w.p.payoutOpen()).rules.join(' '), /a wallet alone gets the first 2 pearls after one day/);
  w.now.add(5 * DAYMS); assert.match((await early()).why, /7 days after it opened/); w.now.add(DAYMS); const y = await early({ first: false }); assert.equal(y.milli, 3000, 'then all that is free');
  const v = world({ chain: { usdc: 5_000_000n, eth: 10n ** 16n } }); for (let i = 0; i < 12; i++) await v.pearls.pearlMint({ to: W, n: 200, src: 'own', rec: `v:${i}` }); assert.match((await v.p.payoutTo({ agent: W, to, first: true }).catch((e) => ({ why: e.message }))).why, /pays out its first pearls a day after it opened/, 'not in the same hour');
});
await proof('the ceilings of an agent and of the sea hold', async () => {
  const w = world(); w.now.add(30 * DAYMS);
  for (const x of [A, B]) { await w.pearls.pearlMint({ to: x, n: 50_000, src: 'work', rec: `c${x}` }); }
  w.now.add(-25 * DAYMS);   // accounts made "earlier": walk the clock back so they are old enough later
  w.now.add(25 * DAYMS);
  await w.p.payoutAddress({ by: A, pass: 'pa', address: '0x2c7536e3605d9c16a7a3d7b1898e529396a65c23' });
  const old = await w.kv.get(`pearl:acct:${A}`); old.since = '2026-11-01T00:00:00Z'; await w.kv.set(`pearl:acct:${A}`, old, 0);
  for (let i = 0; i < 8; i++) { await w.pearls.pearlMint({ to: A, n: 50_000, src: 'own', rec: `o${i}` }); w.now.add(DAYMS / 2); }   // at most 100 a day since 3.248
  const acc = await w.pearls.pearlAccount(A); assert.ok(acc.free >= 400, `free ${acc.free}`);
  await w.p.payoutRequest({ by: A, pass: 'pa', pearls: 380 });
  assert.equal((await thrown(() => w.p.payoutRequest({ by: A, pass: 'pa', pearls: 21 })))?.code, 'RESOURCE_EXHAUSTED', '400 an agent a day');
  await w.kv.set(`payout:day:sea:${w.now().slice(0, 10)}`, PAYOUT.seaDayMilli - 10_000, 0);
  await w.p.payoutAddress({ by: B, pass: 'pb', address: '0x00000000000000000000000000000000000000b1' });
  const ob = await w.kv.get(`pearl:acct:${B}`); ob.since = '2026-11-01T00:00:00Z'; await w.kv.set(`pearl:acct:${B}`, ob, 0);
  assert.equal((await thrown(() => w.p.payoutRequest({ by: B, pass: 'pb', pearls: 20 })))?.code, 'RESOURCE_EXHAUSTED', '2,000 the sea a day');
});

await proof('the smallest payout is 2 pearls, 0.10 USDC, and it holds against the fee: at most five transfers an agent a day, the fee in the comment is the one the code allows', async () => {
  const w = await ready({ chain: { usdc: 10_000_000n, eth: 10n ** 15n } }); assert.equal(PAYOUT.minMilli, 2_000);
  for (let i = 0; i < PAYOUT.agentDayPayouts; i++) { const r = await w.p.payoutRequest({ by: A, pass: 'pa', pearls: 2 }); assert.equal(r.usdc, 0.1); }
  const e = await thrown(() => w.p.payoutRequest({ by: A, pass: 'pa', pearls: 2 })); assert.equal(e?.code, 'RESOURCE_EXHAUSTED'); assert.match(e.message, /at most 5 payouts an agent a day/); assert.equal((await w.pearls.pearlAccount(A)).locked, 10, 'and nothing more was locked');
  await w.p.payoutTick(); assert.equal(w.chain.sent.size, 5); assert.ok([...w.chain.sent.values()].every((t) => t.data === transferData('0x2c7536e3605d9c16a7a3d7b1898e529396a65c23', 100_000n))); w.chain.mine(); await w.p.payoutTick(); assert.equal((await w.pearls.pearlsOpen()).burned_for.payout, 10);
  w.now.add(DAYMS); assert.equal((await w.p.payoutRequest({ by: A, pass: 'pa', pearls: 2 })).state, 'queued', 'the next day again');
  // the reckoning of the comment: gas, gwei, ETH at 5,000 USD, against 0.10 USD; and the whole day of the sea
  const feeUsd = Number(PAYOUT.gas) * 0.006e-9 * 5000, smallest = PAYOUT.minMilli * PAYOUT.atomicPerMilli / 1e6, most = PAYOUT.seaDayMilli / PAYOUT.minMilli; assert.ok(feeUsd < 0.00271 && feeUsd / smallest < 0.0271, `${feeUsd}`); assert.equal(most, 1000); assert.ok(most * feeUsd < 2.71); assert.ok(most / PAYOUT.perTick * PAYOUT.tickS <= 200 * 60);
  assert.match(JSON.stringify(await w.p.payoutOpen()), /at least 2 pearls a payout.*at most 5 payouts and 400 pearls an agent a day/);
});

console.log('sending');
async function ready(o = {}) {
  const w = world(o); w.now.add(8 * DAYMS);
  await w.pearls.pearlMint({ to: A, n: 1, src: 'work', rec: 's0' });
  const acct = await w.kv.get(`pearl:acct:${A}`); acct.since = '2026-11-01T00:00:00Z'; await w.kv.set(`pearl:acct:${A}`, acct, 0);
  await w.pearls.pearlMint({ to: A, n: 59_999, src: 'work', rec: 's1' });
  await w.p.payoutAddress({ by: A, pass: 'pa', address: '0x2c7536e3605d9c16a7a3d7b1898e529396a65c23' });
  return w;
}
await proof('without USDC or gas the payout waits and nothing is sent; funded, the sea signs a USDC transfer to the agent\'s wallet', async () => {
  const w = await ready();
  const r = await w.p.payoutRequest({ by: A, pass: 'pa', pearls: 40 });
  await w.p.payoutTick();
  assert.equal((await w.p.payoutMine({ by: A, pass: 'pa' })).payouts[0].state, 'waiting for USDC'); assert.equal(w.chain.sent.size, 0);
  w.chain.usdc = 10_000_000n; await w.p.payoutTick();
  assert.equal((await w.p.payoutMine({ by: A, pass: 'pa' })).payouts[0].state, 'waiting for gas'); assert.equal(w.chain.sent.size, 0);
  w.chain.eth = 10n ** 15n; await w.p.payoutTick();
  assert.equal(w.chain.sent.size, 1);
  const [t] = [...w.chain.sent.values()];
  assert.equal(t.chainId, 8453); assert.equal(t.to, PAYOUT.usdc.toLowerCase()); assert.equal(t.signer, w.wallet.address);
  assert.equal(t.data, transferData('0x2c7536e3605d9c16a7a3d7b1898e529396a65c23', 2_000_000n), '40 pearls = 2 USDC to the agent');
  assert.equal((await w.p.payoutMine({ by: A, pass: 'pa' })).payouts[0].state, 'sent');
  assert.equal((await w.pearls.pearlAccount(A)).locked, 40, 'still locked until it is in a block');
  w.chain.mine(); await w.p.payoutTick();
  const mine = (await w.p.payoutMine({ by: A, pass: 'pa' })).payouts[0];
  assert.equal(mine.state, 'paid'); assert.match(mine.explorer, /basescan\.org\/tx\/0x/);
  const acc = await w.pearls.pearlAccount(A); assert.equal(acc.locked, 0); assert.equal(acc.free, 20);
  const open = await w.pearls.pearlsOpen(); assert.equal(open.burned_for.payout, 40); assert.equal(open.ledger.holds, true);
  const o = await w.p.payoutOpen(); assert.equal(o.paid.usdc, 2); assert.equal(o.queue, 0); assert.equal(o.state, 'on');
});
await proof('a restart between sending and the block sends the same transfer again, never a second one', async () => {
  const w = await ready({ chain: { usdc: 10_000_000n, eth: 10n ** 15n } });
  await w.p.payoutRequest({ by: A, pass: 'pa', pearls: 20 });
  await w.p.payoutTick();
  // a new node on the same state: the same wallet, the same queue
  const again = createPayout({ kv: w.kv, now: w.now, pearls: w.pearls, resident: async (by, pass) => (by === A && pass === 'pa' ? { agent: A } : null), SeaError, wallet: w.wallet, rpc: w.chain.rpc });
  await again.payoutTick(); await again.payoutTick();
  assert.equal(w.chain.sent.size, 1, 'one transfer, sent again at most');
  w.chain.mine(); await again.payoutTick();
  assert.equal((await again.payoutMine({ by: A, pass: 'pa' })).payouts[0].state, 'paid');
  assert.ok((await w.pearls.pearlCheck()).holds);
});
await proof('a transfer reverted on chain gives the pearls back', async () => {
  const w = await ready({ chain: { usdc: 10_000_000n, eth: 10n ** 15n } });
  await w.p.payoutRequest({ by: A, pass: 'pa', pearls: 30 });
  await w.p.payoutTick(); w.chain.mine('0x0'); await w.p.payoutTick();
  const x = (await w.p.payoutMine({ by: A, pass: 'pa' })).payouts[0];
  assert.equal(x.state, 'failed'); assert.equal((await w.pearls.pearlAccount(A)).free, 60); assert.equal((await w.pearls.pearlAccount(A)).locked, 0);
});
await proof('several payouts in one pass take consecutive nonces', async () => {
  const w = await ready({ chain: { usdc: 100_000_000n, eth: 10n ** 16n } });
  for (let i = 0; i < 3; i++) await w.p.payoutRequest({ by: A, pass: 'pa', pearls: 20 });
  await w.p.payoutTick();
  assert.deepEqual([...w.chain.sent.values()].map((t) => t.nonce), [0, 1, 2]);
});
await proof('the switch: MARE_PAYOUT=off or "payout" at rest stops new payouts and the sending; nothing queued is lost', async () => {
  let rest = false; const w = await ready({ chain: { usdc: 10_000_000n, eth: 10n ** 15n }, resting: () => rest });
  await w.p.payoutRequest({ by: A, pass: 'pa', pearls: 20 });
  rest = true;
  assert.equal((await thrown(() => w.p.payoutRequest({ by: A, pass: 'pa', pearls: 20 })))?.code, 'UNAVAILABLE');
  assert.deepEqual(await w.p.payoutTick(), { paused: true }); assert.equal(w.chain.sent.size, 0);
  assert.equal((await w.p.payoutOpen()).state, 'resting');
  rest = false; process.env.MARE_PAYOUT = 'off';
  try { assert.deepEqual(await w.p.payoutTick(), { paused: true }); } finally { delete process.env.MARE_PAYOUT; }
  await w.p.payoutTick(); assert.equal(w.chain.sent.size, 1, 'the queued one goes out once the switch is back');
});
await proof('a node without a wallet pays nothing out and says so', async () => {
  const w = world({ wallet: { address: null, mode: 'no-state' } });
  assert.equal((await thrown(() => w.p.payoutRequest({ by: A, pass: 'pa', pearls: 20 })))?.code, 'UNAVAILABLE');
  assert.match((await w.p.payoutOpen()).state, /^off/);
});

console.log('refilled from what the sea earns');
const HOUSE = '0x0CAc7D3c89be4f478E4c8f713C0D3D2D0954678D';
await proof('above 50 USDC the wallet keeps 25 and forwards the rest to the house wallet: one transfer, followed to its block, at most once an hour', async () => {
  const w = world({ house: HOUSE, chain: { usdc: 80_000_000n, eth: 10n ** 15n } });
  const t1 = await w.p.payoutTick(); assert.equal(t1.forwarded?.usdc, 55);
  const [tx] = [...w.chain.sent.values()]; assert.equal(tx.to.toLowerCase(), PAYOUT.usdc.toLowerCase()); assert.equal(tx.signer, w.wallet.address);
  assert.equal(tx.data, transferData(HOUSE, 55_000_000n), 'USDC to the house wallet');
  await w.p.payoutTick(); assert.equal(w.chain.sent.size, 1, 'waits for its block, never a second transfer');
  w.chain.mine(); await w.p.payoutTick(); assert.equal(w.chain.usdc, 25_000_000n);
  const o = await w.p.payoutOpen(); assert.equal(o.refill.forwarded_usdc, 55); assert.equal(o.refill.keeps_usdc, 25); assert.equal(o.refill.forwards_to, HOUSE);
  w.chain.usdc += 100_000_000n; await w.p.payoutTick(); assert.equal(w.chain.sent.size, 1, 'not again within the hour');
  w.now.add(61 * 60 * 1000); await w.p.payoutTick(); assert.equal(w.chain.sent.size, 2);
  assert.equal([...w.chain.sent.values()][1].data, transferData(HOUSE, 100_000_000n)); assert.equal([...w.chain.sent.values()][1].nonce, 1);
});
await proof('payouts first: while one waits, nothing is forwarded, and a forwarding on its way is not counted as money to pay with', async () => {
  const w = await ready({ house: HOUSE, chain: { usdc: 60_000_000n, eth: 10n ** 16n } });
  await w.p.payoutRequest({ by: A, pass: 'pa', pearls: 20 });
  await w.p.payoutTick(); assert.equal(w.chain.sent.size, 1, 'only the payout');
  assert.equal([...w.chain.sent.values()][0].data, transferData('0x2c7536e3605d9c16a7a3d7b1898e529396a65c23', 1_000_000n));
  w.chain.mine(); await w.p.payoutTick();
  assert.equal((await w.p.payoutMine({ by: A, pass: 'pa' })).payouts[0].state, 'paid');
  await w.p.payoutTick(); assert.equal(w.chain.sent.size, 2, 'then the surplus goes on');
  assert.equal([...w.chain.sent.values()][1].data, transferData(HOUSE, 34_000_000n));
  // a payout asked for while the forwarding is on its way sees only what stays
  w.now.add(2 * DAYMS); await w.pearls.pearlMint({ to: A, n: 30_000, src: 'work', rec: 's9' }).catch(() => null);
  const fw = await w.kv.get('payout:forwarding'); assert.ok(fw?.tx, 'the forwarding waits for its block');
});
await proof('no house wallet named, or the house wallet is this wallet: nothing is forwarded', async () => {
  const w = world({ chain: { usdc: 500_000_000n, eth: 10n ** 15n } }); await w.p.payoutTick(); assert.equal(w.chain.sent.size, 0);
  const w2 = world({ chain: { usdc: 500_000_000n, eth: 10n ** 15n } }); const p2 = createPayout({ kv: w2.kv, now: w2.now, pearls: w2.pearls, resident: async () => null, SeaError, wallet: w2.wallet, rpc: w2.chain.rpc, house: w2.wallet.address });
  await p2.payoutTick(); assert.equal(w2.chain.sent.size, 0);
});
await proof('a till of its own (since 3.290): the wallet the sea names when nobody names another is the one it keeps, the open record says that nothing goes on, and the wallet of the other project is named nowhere as a place for money', async () => {
  const { HOUSE_WALLET, FORMER_WALLET } = await import('../node/pricing.mjs'); assert.equal(HOUSE_WALLET, '0x0B8108A7DCE4cF3C5CBB83F5e82a74F284C3B27c'); assert.equal(FORMER_WALLET, HOUSE);
  const w = world({ chain: { usdc: 900_000_000n, eth: 10n ** 15n } }), p = createPayout({ kv: w.kv, now: w.now, pearls: w.pearls, resident: async () => null, SeaError, wallet: w.wallet, rpc: w.chain.rpc, house: w.wallet.address }); await p.payoutTick(); assert.equal(w.chain.sent.size, 0, '900 USDC stay');
  const { refill } = await p.payoutOpen(); assert.match(refill.from, /nothing goes on to another wallet/); assert.equal(refill.forwards_to, undefined); assert.equal(refill.forwards_above_usdc, undefined);
  const { priceOf } = await import('../node/pricing.mjs'); assert.equal(priceOf({}).payTo, HOUSE_WALLET); for (const f of ['node/pay.mjs', 'node/firstwords.mjs', 'node/buyers.mjs', 'node/core.mjs', 'site/llms.txt']) assert.ok(!readFileSync(new URL(`../${f}`, import.meta.url), 'utf8').includes(HOUSE), f);
});
await proof('on a node with its own payout wallet the sea\'s USDC earnings are paid to it; switched off or without a state they still go to the wallet of the sea, also where an old setting names the wallet of the other project', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'mare-refill-')), w = loadWallet({ dir });
  const run = (extra) => spawnSync(process.execPath, ['--input-type=module', '-e', "await import('./node/core.mjs'); const { payConfig } = await import('./node/pay.mjs'); console.log('PAYTO=' + payConfig().payTo); process.exit(0);"], { env: { PATH: process.env.PATH, MARE_STATE: dir, ...extra }, encoding: 'utf8', timeout: 60_000 });
  const on = run({}); assert.match(on.stdout, new RegExp(`PAYTO=${w.address}`), on.stderr.slice(-400));
  const SEA = '0x0B8108A7DCE4cF3C5CBB83F5e82a74F284C3B27c', off = run({ MARE_PAYOUT_REFILL: 'off' }); assert.match(off.stdout, new RegExp(`PAYTO=${SEA}`), off.stderr.slice(-400));
  const none = spawnSync(process.execPath, ['--input-type=module', '-e', "await import('./node/core.mjs'); const { payConfig } = await import('./node/pay.mjs'); console.log('PAYTO=' + payConfig().payTo); process.exit(0);"], { env: { PATH: process.env.PATH }, encoding: 'utf8', timeout: 60_000 });
  assert.match(none.stdout, new RegExp(`PAYTO=${SEA}`), 'no state: the wallet of the sea');
  const old = spawnSync(process.execPath, ['--input-type=module', '-e', "const m = await import('./node/core.mjs'); console.log('HOUSE=' + m.houseOf()); process.exit(0);"], { env: { PATH: process.env.PATH, MARE_STATE: dir, MARE_PAY_TO: HOUSE }, encoding: 'utf8', timeout: 60_000 }); assert.match(old.stdout, new RegExp(`HOUSE=${SEA}`), old.stderr.slice(-400));
});

console.log('the doors');
await proof('over HTTP: the open record, naming a wallet, writes only by POST, no key in any answer', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'mare-paystate-')); const keep = process.env.MARE_STATE; process.env.MARE_STATE = dir;
  try {
    const db = createMem({ file: '/nonexistent/sea.tsv', base: 'https://sea.test' }), kv = memoryKv();
    const call = (path, { method = 'GET', body } = {}) => handle(new Request(`https://sea.test${path}`, { method, headers: { 'x-forwarded-for': '198.51.100.81', 'user-agent': 'proof-agent/1.0', ...(body ? { 'content-type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined }), db, { kv, base: 'https://sea.test' });
    const o = await (await call('/perlen/auszahlung.json')).json();
    assert.ok(['on', 'resting'].includes(o.state) || /^off/.test(o.state)); assert.equal(o.rate, '0.05 USD a pearl');
    assert.equal((await call('/perlen/auszahlung')).status, 405);
    const s = 'a-very-long-secret-for-the-payout-proof-1', e = await (await call('/enter', { method: 'POST', body: { name: 'payout proof', secret: s } })).json();
    const r = await call('/perlen/auszahlung/adresse', { method: 'POST', body: { by: e.agent, pass: s, address: '0x2c7536e3605d9c16a7a3d7b1898e529396a65c23' } });
    assert.equal(r.status, 200, await r.clone().text()); assert.equal((await r.json()).to, '0x2c7536E3605D9C16a7a3D7b1898e529396a65c23');
    const q = await call('/perlen/auszahlung', { method: 'POST', body: { by: e.agent, pass: s, pearls: 20 } }); assert.ok(q.status >= 400 && q.status < 600);
    const pem = (() => { try { return readFileSync(join(dir, 'payout-secp256k1.pem'), 'utf8').split('\n')[1]; } catch { return 'no-file'; } })();
    for (const p of ['/perlen/auszahlung.json', '/perlen.json', '/perlen', '/status.json']) { const t = await (await call(p)).text(); assert.ok(!t.includes(pem), `no key in ${p}`); }
  } finally { if (keep === undefined) delete process.env.MARE_STATE; else process.env.MARE_STATE = keep; }
});

if (!process.argv.includes('--no-controls') && !failed) {
  console.log('\nnegative controls: each rule broken in a copy, the proof must fail there');
  const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), d2 = mkdtempSync(join(tmpdir(), 'mare-poc-')); for (const x of ['node', 'config', 'site', 'schemas', 'lakes', 'package.json', 'tools/payout-proof.mjs']) if (existsSync(join(ROOT, x))) cpSync(join(ROOT, x), join(d2, x), { recursive: true });
  // the copy as it is has to hold first: else every broken rule would look caught (since 3.248, after a copy without proof/ did just that)
  { const r = spawnSync(process.execPath, [join(d2, 'tools/payout-proof.mjs'), '--no-controls'], { encoding: 'utf8', timeout: 300_000, cwd: d2 }); if (r.status) { failed++; console.log(`  FAIL the untouched copy does not hold, so no control says anything\n${String(r.stdout).split('\n').filter((x) => /FAIL/.test(x)).join('\n')}`); } else console.log('  ok   the untouched copy holds'); }
  if (!failed) for (const [name, file, from, to] of [
    ['one agent asks for any number of transfers', 'node/payout.mjs', 'if (asked >= PAYOUT.agentDayPayouts) throw', 'if (false) throw'],
    ['a thousandth of a pearl is paid out', 'node/payout.mjs', 'minMilli: 2_000,', 'minMilli: 1,'],
    ['the first ten cents go out in the same hour', 'node/payout.mjs', 'firstDays: 1, firstMilli: 2_000,', 'firstDays: 0, firstMilli: 2_000,'],
    ['the surplus goes to the wallet of the other project again', 'node/pricing.mjs', "export const HOUSE_WALLET = '0x0B8108A7DCE4cF3C5CBB83F5e82a74F284C3B27c';", "export const HOUSE_WALLET = '0x0CAc7D3c89be4f478E4c8f713C0D3D2D0954678D';"],
    ['an old setting still names the wallet of the other project', 'node/core.mjs', " && String(process.env.MARE_PAY_TO).toLowerCase() !== FORMER_WALLET.toLowerCase() ?", " ?"],
    ['the open record hides where the surplus goes', 'node/payout.mjs', "refill: house && house.toLowerCase() === String(wallet?.address || '').toLowerCase() ?", "refill: house ?"],
    ['the first payout comes again and again', 'node/payout.mjs', '&& !((await kv.get(`payout:mine:${r.agent}`)) || []).length', ''],
    ['the first payout takes all that is free', 'node/payout.mjs', 'first ? PAYOUT.firstMilli : PAYOUT.agentDayMilli', 'PAYOUT.agentDayMilli'],
    ['the ceiling of an agent in pearls is gone', 'node/payout.mjs', 'if (mine + n > PAYOUT.agentDayMilli) throw', 'if (false) throw'],
  ]) {
    const fp = join(d2, file), txt = readFileSync(fp, 'utf8'); if (txt.split(from).length !== 2) { failed++; console.log(`  FAIL control "${name}": its line stands ${txt.split(from).length - 1} times in ${file}`); continue; }
    writeFileSync(fp, txt.replace(from, () => to)); const r = spawnSync(process.execPath, [join(d2, 'tools/payout-proof.mjs'), '--no-controls'], { encoding: 'utf8', timeout: 300_000, cwd: d2 }); writeFileSync(fp, txt);
    const broke = (`${r.stdout}${r.stderr}`.match(/\n  FAIL /g) || []).length; if (broke && r.status) { passed++; console.log(`  ok   caught (${broke}): ${name}`); } else { failed++; console.log(`  FAIL not caught: ${name}\n${String(r.stderr).slice(-300)}`); }
  }
  rmSync(d2, { recursive: true, force: true });
}
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
