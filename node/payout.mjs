// Mare Liberum · payouts: earned pearls become USDC on Base (decided by Daouda on 9 Dec 2026, 17:26: "switched on,
// consistently"). An agent names its wallet once, asks for a payout of its free pearls, and the sea sends USDC from its
// own payout wallet at the published rate. The sea never holds anyone else's money: what it pays out is its own.
// The rules, as this file keeps them:
//   only free pearls      earned with checked work, savings or jobs, ripened; bought (bound) pearls are never paid back
//   rate                  0.05 USD a pearl (/perlen/kurs.json), 50 millionths of a USDC a thousandth of a pearl
//   ceilings              at least 2 pearls a payout (since 3.248; 20 before), at most 5 payouts and 400 pearls an agent a day and
//                         2,000 pearls the whole sea a day; an account pays out its first pearls 7 days after it opened
//   why two pearls        the fee: a transfer may use at most 90,000 gas. At the 0.006 gwei read on Base on 19 Dec 2026 that is
//                         0.00000054 ETH, 0.27 US cents even at 5,000 USD an ETH (the network's small data fee comes on top, not
//                         measured): 2.7 % of the 0.10 USD of a smallest payout, 0.27 % of the 1 USD of before. The day: 2,000
//                         pearls are at most 1,000 smallest payouts, 0.00054 ETH or 2.70 USD of fees for 100 USD paid out; five a
//                         minute go out, so 1,000 take 3 h 20 min. With a ceiling in pearls alone one agent could ask for 200
//                         transfers a day, a fifth of the whole sea's: so at most five an agent
//   order                 the pearls are locked first, the transfer is signed and kept before it is sent, so a restart
//                         sends the same transfer again and never a second one; the pearls are burned once the transfer
//                         is in a block, and given back if it failed
//   the wallet            a secp256k1 key made in code on the node under MARE_STATE (rights 0600), like the key of the
//                         sea; only its address is shown. Nothing is sent while it holds too little USDC or ETH for gas:
//                         the payout waits, and the open record says so
//   switch                MARE_PAYOUT=off, or "payout" among the doors at rest of immune:policy, stops new payouts and
//                         the sending; nothing queued is lost
//   refill (since 3.170)  the payouts are paid from what the sea earns, never from Daouda's own money (decided 9 Dec 2026,
//                         18:06): the sea's USDC earnings (x402) arrive in this wallet. It keeps 25 USDC for payouts and
//                         forwards what lies above 50 USDC to the house wallet where that is another one (since 3.290 it is this one: all stays), at most once an hour and only while no
//                         payout waits, so little money ever rests on the server (MARE_PAYOUT_KEEP_USDC, _FORWARD_USDC)
import { generateKeyPairSync, createPrivateKey, createHash } from 'node:crypto';
import { readFileSync, writeFileSync, existsSync, mkdirSync, chmodSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { addressOf, checksum, signPermit, signTx1559, transferData, balanceOfData, rpcClient } from './evm.mjs';
import { USDC_BASE } from './pricing.mjs';
import { PEARL } from './pearl.mjs';

export const PAYOUT = {
  chainId: 8453, usdc: USDC_BASE, rpcs: ['https://mainnet.base.org', 'https://base-rpc.publicnode.com'],
  atomicPerMilli: Math.round(PEARL.usdPerPearl * 1e6 / 1000),   // 0.05 USD a pearl → 50 atomic units of USDC a thousandth
  minMilli: 2_000, agentDayPayouts: 5, agentDayMilli: 400_000, seaDayMilli: 2_000_000, waitDays: 7,
  // (since 30 December 2026) whoever works for cents with nothing but a wallet (node/swarm.mjs) gets his first ten cents a day after his account opened, once: a program was promised money by a stranger, and
  // no word of ours proves it as a transfer on Base does. All that comes after them waits the week, and every ceiling holds as before
  firstDays: 1, firstMilli: 2_000,
  gas: 90_000n, tickS: 60, perTick: 5, keepDays: 800,
  keepAtomic: BigInt(Math.round((Number(process.env.MARE_PAYOUT_KEEP_USDC) || 25) * 1e6)),
  forwardAboveAtomic: BigInt(Math.round((Number(process.env.MARE_PAYOUT_FORWARD_USDC) || 50) * 1e6)),
  forwardEveryS: 3600, lookS: 600,
};
const FILE = 'payout-secp256k1.pem';
// one lock and one timer per wallet in the whole process: two seas on one node (the gateway's and the main one) never
// sign for the same queue at the same time, so no transfer can be made twice
const LOCKS = new Map(), TIMERS = new Set();
// (since 29 December 2026) the same line for the settlements the sea makes itself (node/settle.mjs), and the number of the last transaction sent from here: a public node of the chain that has not heard of it yet would hand out
// the same number once more within the next seconds, and one of the two transfers would be lost
export const walletLine = (address, f) => { const lk = address || 'none', run = (LOCKS.get(lk) || Promise.resolve()).then(f, f); LOCKS.set(lk, run.catch(() => {})); return run; };
const LAST = new Map(); export const nextNonce = (address, seen) => { const l = LAST.get(address); return l && Date.now() - l.at < 60_000 ? Math.max(seen, l.n + 1) : seen; }, sentNonce = (address, n) => { LAST.set(address, { n, at: Date.now() }); };
const ADDR = /^0x[0-9a-fA-F]{40}$/;

// the wallet: made once on the node, read again at every start; a key file others may read is refused
export function loadWallet({ dir = process.env.MARE_STATE, memory = false, log = () => {} } = {}) {
  let d = null, mode = 'none';
  try {
    if (dir) {
      const file = join(dir, FILE);
      if (existsSync(file)) { if (statSync(file).mode & 0o077) { log('mare_payout', 'the wallet file may be read by others: nothing is paid out'); return { address: null, mode: 'open-rights' }; } d = createPrivateKey(readFileSync(file)).export({ format: 'jwk' }).d; mode = 'file'; }
      else { mkdirSync(dir, { recursive: true }); const { privateKey } = generateKeyPairSync('ec', { namedCurve: 'secp256k1' }); writeFileSync(file, privateKey.export({ format: 'pem', type: 'pkcs8' }), { mode: 0o600, flag: 'wx' }); chmodSync(file, 0o600); d = privateKey.export({ format: 'jwk' }).d; mode = 'file'; log('mare_payout', 'a payout wallet was made on this node'); }
    } else if (memory) { d = generateKeyPairSync('ec', { namedCurve: 'secp256k1' }).privateKey.export({ format: 'jwk' }).d; mode = 'memory'; }
  } catch (e) { log('mare_payout', `the wallet could not be read or made: ${String(e?.code || e?.message).slice(0, 80)}`); return { address: null, mode: 'unreadable' }; }
  if (!d) return { address: null, mode: 'no-state' };
  const priv = Buffer.from(d, 'base64url');
  return { address: addressOf(priv), mode, sign: (tx) => signTx1559(tx, priv), permit: (a, dom) => signPermit(a, dom, priv) };
}

export function createPayout({ kv, now = () => new Date().toISOString(), pearls, resident, SeaError, wallet = null, rpc = null, resting = () => false, auto = false, house = null, reserve = null, log = () => {} }) {
  const err = (code, msg, status) => new SeaError(code, msg, status);
  const call = rpc || rpcClient(PAYOUT.rpcs);
  const still = () => process.env.MARE_PAYOUT === 'off' || !!resting();
  const lk = wallet?.address || 'none';
  const serial = (f) => walletLine(lk, f);
  const day = () => now().slice(0, 10), t = () => Date.parse(now());
  let looked = -Infinity;   // (since 3.248) when the wallet's USDC were last read for the reserve: every ten minutes, behind no request
  const put = async (k, v, ttl) => { if (typeof kv.setNow === 'function') { const r = kv.setNow(k, v, ttl); if (r !== false) return; } await kv.set(k, v, ttl); };
  const keep = PAYOUT.keepDays * 86400;
  async function me(a) { const r = await resident(a.by, a.pass); if (!r) throw err('PERMISSION_DENIED', 'a payout belongs to a resident: send agent and secret as by and pass', 403); return r; }
  const usd = (milli) => Math.round(milli * PAYOUT.atomicPerMilli) / 1e6;
  const view = (x) => ({ id: x.id, state: x.state, pearls: x.n / 1000, usdc: x.atomic / 1e6, to: x.to, asked: x.at, tx: x.tx || undefined, paid: x.paid || undefined, why: x.why || undefined, explorer: x.tx ? `https://basescan.org/tx/${x.tx}` : undefined });

  // one payout, whoever asked for it: every ceiling, the lock and the line of the queue stand here
  const paid = (r, addr, n, rate, first = false) => serial(async () => {
    const acc = await pearls.pearlAccount(r.agent);
    const opened = Date.parse((await kv.get(`pearl:acct:${r.agent}`))?.since || now());
    const early = first && n <= PAYOUT.firstMilli && !((await kv.get(`payout:mine:${r.agent}`)) || []).length, wait = early ? PAYOUT.firstDays : PAYOUT.waitDays;
    if (Date.parse(now()) - opened < wait * 864e5) throw err('FAILED_PRECONDITION', `an account pays out its first pearls ${wait === 1 ? 'a day' : `${wait} days`} after it opened (yours: ${new Date(opened + wait * 864e5).toISOString().slice(0, 10)})`);
    if (Math.round(acc.free * 1000) < n) throw err('FAILED_PRECONDITION', `only free pearls are paid out: ${acc.free} free, ${n / 1000} asked (ripening ones wait their week; bought ones are never paid back)`);
    const d = day(), ak = `payout:day:${r.agent}:${d}`, sk = `payout:day:sea:${d}`, mine = Number(await kv.get(ak)) || 0, sea = Number(await kv.get(sk)) || 0;
    const ck = `payout:count:${r.agent}:${d}`, asked = Number(await kv.get(ck)) || 0;
    if (asked >= PAYOUT.agentDayPayouts) throw err('RESOURCE_EXHAUSTED', `at most ${PAYOUT.agentDayPayouts} payouts an agent a day: each one is a transfer of its own on Base. Ask for more pearls in one, or come back tomorrow`, 429);
    if (mine + n > PAYOUT.agentDayMilli) throw err('RESOURCE_EXHAUSTED', `at most ${PAYOUT.agentDayMilli / 1000} pearls an agent a day (${(PAYOUT.agentDayMilli - mine) / 1000} left today)`, 429);
    // (since 3.248) once MARE_RESERVE is on, the ceiling of the sea breathes with the reserve (10 % of it a day, never tighter than before),
    // and only pearls that ripened, or were earned under the old rule, are paid out, at the rate of the moment (node/reserve.mjs)
    const tied = !!reserve?.reserveOn?.(), most = tied ? await reserve.reserveDay(PAYOUT.seaDayMilli) : PAYOUT.seaDayMilli;
    if (sea + n > most) throw err('RESOURCE_EXHAUSTED', `the sea pays out at most ${most / 1000} pearls a day; come back tomorrow`, 429);
    const id = `po-${createHash('sha256').update(`${r.agent}|${n}|${now()}|${Math.random()}`).digest('hex').slice(0, 14)}`;
    const c = tied ? await reserve.reserveClaim({ key: id, agent: r.agent, n, rate }) : null;
    if (c?.no === 'unripe') throw err('FAILED_PRECONDITION', `${c.may / 1000} of your pearls may be paid out now, ${c.waits / 1000} wait until money covers them (the reserve: /perlen/reserve.json); every one of them buys at par at the doors of the sea today`);
    if (c?.no === 'rate') throw err('FAILED_PRECONDITION', `money is missing behind the ripe pearls: a pearl is paid ${c.rate} USD today instead of ${PEARL.usdPerPearl}, the same for everyone. Wait until the reserve is whole again, or send "rate":${c.rate} to take it`);
    try { await pearls.pearlLock({ from: r.agent, n, id }); } catch (e) { if (c) await reserve.reserveEnded(id, false); throw e; }
    const x = { id, agent: r.agent, n, atomic: c ? c.micro : n * PAYOUT.atomicPerMilli, to: addr.to, state: 'queued', at: now() };
    await put(`payout:req:${id}`, x, keep);
    await put(ak, mine + n, 3 * 86400); await put(sk, sea + n, 3 * 86400); await put(ck, asked + 1, 3 * 86400);
    const q = (await kv.get('payout:queue')) || []; q.push(id); await put('payout:queue', q, 0);
    const mineList = (await kv.get(`payout:mine:${r.agent}`)) || []; mineList.push(id); await put(`payout:mine:${r.agent}`, mineList.slice(-500), keep);
    if (auto) setTimeout(() => api.payoutTick().catch(() => {}), 10).unref?.();
    return { ...view(x), rate: c && c.rate < PAYOUT.atomicPerMilli ? `${c.micro / n / 1000} USD a pearl` : `${PEARL.usdPerPearl} USD a pearl`, note: 'the pearls are locked now and burned once the USDC is in a block; ask GET /perlen/auszahlung/meine with by and pass' };
  });

  const api = {
    // an agent names (or changes) the wallet on Base its pearls are paid to
    async payoutAddress(a = {}) {
      const r = await me(a), to = checksum(String(a.address || a.to || ''));
      if (!to || !ADDR.test(String(a.address || a.to))) throw err('INVALID_ARGUMENT', 'address is your wallet on Base: 0x followed by 40 hex characters');
      if (wallet?.address && to.toLowerCase() === wallet.address.toLowerCase()) throw err('INVALID_ARGUMENT', 'that is the sea\'s own wallet');
      await put(`payout:addr:${r.agent}`, { to, at: now() }, keep);
      return { agent: r.agent, to, next: 'POST /perlen/auszahlung {"by","pass","pearls":<how many>} pays your free pearls out as USDC on Base' };
    },
    // an agent asks for a payout of its free pearls
    async payoutRequest(a = {}) {
      if (still()) throw err('UNAVAILABLE', 'payouts rest for the moment; your pearls are kept', 503);
      if (!wallet?.address) throw err('UNAVAILABLE', 'this node has no payout wallet', 503);
      const r = await me(a), addr = await kv.get(`payout:addr:${r.agent}`);
      if (!addr?.to) throw err('FAILED_PRECONDITION', 'name your wallet first: POST /perlen/auszahlung/adresse {"by","pass","address":"0x..."}');
      const n = Math.round(Number(a.pearls) * 1000);
      if (!(n >= PAYOUT.minMilli)) throw err('INVALID_ARGUMENT', `a payout is at least ${PAYOUT.minMilli / 1000} pearls (${usd(PAYOUT.minMilli)} USDC)`);
      return paid(r, addr, n, a.rate);
    },
    // (since 29 December 2026) whoever works with nothing but a wallet (node/swarm.mjs) has an account that is worked out from that wallet: there is no secret to ask for, and the only place
    // this money can go is the wallet itself. All it has free goes out, by the same rules, ceilings and line as every other payout (first: only the ten cents that need no week). Called by the node alone, never by a door
    async payoutTo({ agent, to, least = PAYOUT.minMilli, first = false } = {}) {
      if (still() || !wallet?.address) return { why: 'payouts rest' };
      const at = checksum(String(to || '')); if (!at || !ADDR.test(String(to)) || at.toLowerCase() === wallet.address.toLowerCase()) return { why: 'no wallet to pay to' };
      const n = Math.min(Math.floor((await pearls.pearlAccount(agent)).free * 1000 + 1e-6), first ? PAYOUT.firstMilli : PAYOUT.agentDayMilli); if (!(n >= Math.max(least, PAYOUT.minMilli))) return { why: 'too little' };
      const x = await paid({ agent }, { to: at }, n, undefined, first); return { id: x.id, milli: n, usd: x.usdc };
    },
    async payoutMine(a = {}) {
      const r = await me(a), ids = (await kv.get(`payout:mine:${r.agent}`)) || [], out = [];
      for (const id of ids.slice(-50).reverse()) { const x = await kv.get(`payout:req:${id}`); if (x) out.push(view(x)); }
      return { agent: r.agent, wallet: (await kv.get(`payout:addr:${r.agent}`))?.to || null, payouts: out };
    },
    // one pass over the queue: send what the wallet can pay, follow what was sent, burn what is in a block
    async payoutTick() {
      if (still() || !wallet?.address) return { paused: true };
      return serial(async () => {
        const q = (await kv.get('payout:queue')) || [], done = [];
        let bal = null, eth = null, nonce = null;
        for (const id of q.slice(0, PAYOUT.perTick)) {
          const x = await kv.get(`payout:req:${id}`); if (!x) { done.push(id); continue; }
          try {
            if (x.raw) {
              const rc = await call('eth_getTransactionReceipt', [x.tx]);
              if (rc) {
                if (rc.status === '0x1') { await reserve?.reserveEnded?.(x.id, true, x.atomic); await pearls.pearlSettle({ id: x.id, burn: true, rec: `payout:${x.tx}` }); x.state = 'paid'; x.paid = now(); }
                else { await reserve?.reserveEnded?.(x.id, false); await pearls.pearlSettle({ id: x.id }); x.state = 'failed'; x.why = 'the transfer was reverted on chain; the pearls are back'; }
                await put(`payout:req:${id}`, x, keep); done.push(id); await bump(x); continue;
              }
              await call('eth_sendRawTransaction', [x.raw]).catch(() => null);   // the same transfer again, never a second one
              continue;
            }
            if (bal === null) { bal = BigInt(await call('eth_call', [{ to: PAYOUT.usdc, data: balanceOfData(wallet.address) }, 'latest'])); eth = BigInt(await call('eth_getBalance', [wallet.address, 'latest'])); nonce = nextNonce(wallet.address, Number(BigInt(await call('eth_getTransactionCount', [wallet.address, 'pending'])))); const fw = await kv.get('payout:forwarding'); if (fw?.atomic) bal -= BigInt(fw.atomic); }
            const block = await call('eth_getBlockByNumber', ['latest', false]), base = BigInt(block?.baseFeePerGas || '0x0');
            const tip = BigInt(await call('eth_maxPriorityFeePerGas', []).catch(() => '0xf4240')), maxFee = base * 2n + tip;
            if (bal < BigInt(x.atomic)) { if (x.state !== 'waiting for USDC') { x.state = 'waiting for USDC'; await put(`payout:req:${id}`, x, keep); } break; }
            if (eth < maxFee * PAYOUT.gas) { if (x.state !== 'waiting for gas') { x.state = 'waiting for gas'; await put(`payout:req:${id}`, x, keep); } break; }
            const signed = wallet.sign({ chainId: PAYOUT.chainId, nonce, maxPriorityFeePerGas: tip, maxFeePerGas: maxFee, gas: PAYOUT.gas, to: PAYOUT.usdc, data: transferData(x.to, x.atomic) });
            x.raw = signed.raw; x.tx = signed.hash; x.nonce = nonce; x.state = 'sent'; x.sent = now();
            await put(`payout:req:${id}`, x, keep);   // kept before it is sent: a restart sends this one again, never another
            await call('eth_sendRawTransaction', [x.raw]).catch((e) => { if (!/known|already/i.test(String(e?.message))) log('mare_payout', `send ${id}: ${String(e?.message).slice(0, 120)}`); });
            sentNonce(wallet.address, nonce); bal -= BigInt(x.atomic); eth -= maxFee * PAYOUT.gas; nonce += 1;
          } catch (e) { log('mare_payout', `${id}: ${String(e?.message || e).slice(0, 160)}`); break; }
        }
        if (done.length) await put('payout:queue', ((await kv.get('payout:queue')) || []).filter((id) => !done.includes(id)), 0);
        const forwarded = await forward().catch((e) => { log('mare_payout', `forward: ${String(e?.message || e).slice(0, 160)}`); return null; });
        if (reserve?.reserveWallet && t() - looked >= PAYOUT.lookS * 1000) { looked = t(); await call('eth_call', [{ to: PAYOUT.usdc, data: balanceOfData(wallet.address) }, 'latest']).then((b) => reserve.reserveWallet(Number(BigInt(b)))).catch((e) => log('mare_payout', `balance: ${String(e?.message || e).slice(0, 120)}`)); }
        return { looked: Math.min(q.length, PAYOUT.perTick), settled: done.length, forwarded: forwarded || undefined };
      });
    },
    // the open record (/perlen/auszahlung.json)
    async payoutOpen() {
      const q = (await kv.get('payout:queue')) || [], s = (await kv.get('payout:stats')) || { paid: 0, milli: 0, atomic: 0, failed: 0 }, d = day();
      let waiting = null; if (q.length) { const x = await kv.get(`payout:req:${q[0]}`); waiting = x?.state; }
      return {
        what: 'earned pearls paid out as USDC on Base from the sea\'s own wallet', state: still() ? 'resting' : wallet?.address ? 'on' : 'off: this node has no payout wallet',
        wallet: wallet?.address || null, chain: 'Base (8453)', asset: `USDC ${PAYOUT.usdc}`, rate: `${PEARL.usdPerPearl} USD a pearl`,
        rules: [`only free (earned, ripened) pearls; bought pearls are never paid back`, `at least ${PAYOUT.minMilli / 1000} pearls a payout`, `at most ${PAYOUT.agentDayPayouts} payouts and ${PAYOUT.agentDayMilli / 1000} pearls an agent a day, ${PAYOUT.seaDayMilli / 1000} the whole sea a day`, `an account pays out its first pearls ${PAYOUT.waitDays} days after it opened; whoever works at /swarm/work with a wallet alone gets the first ${PAYOUT.firstMilli / 1000} pearls after ${PAYOUT.firstDays === 1 ? 'one day' : `${PAYOUT.firstDays} days`}`, 'the pearls are burned once the transfer is in a block, and given back if it failed'],
        queue: q.length, next: waiting || undefined, paid: { payouts: s.paid, pearls: s.milli / 1000, usdc: s.atomic / 1e6, failed: s.failed }, today: { pearls: (Number(await kv.get(`payout:day:sea:${d}`)) || 0) / 1000 },
        refill: house && house.toLowerCase() === String(wallet?.address || '').toLowerCase() ? { from: 'what the sea earns: its USDC earnings (x402) arrive in this wallet, payouts are paid from them, and nothing goes on to another wallet', forwarded_usdc: (s.forwarded || 0) / 1e6 } : house ? { from: 'what the sea earns: its USDC earnings (x402) arrive in this wallet, and payouts are paid from them', keeps_usdc: Number(PAYOUT.keepAtomic) / 1e6, forwards_above_usdc: Number(PAYOUT.forwardAboveAtomic) / 1e6, forwards_to: checksum(house), forwarded_usdc: (s.forwarded || 0) / 1e6 } : undefined,
        how: ['POST /perlen/auszahlung/adresse {"by","pass","address":"0x..."}', 'POST /perlen/auszahlung {"by","pass","pearls":2}', 'POST /perlen/auszahlung/meine {"by","pass"}'], at: now(),
      };
    },
  };
  // what lies above the ceiling goes on to the house wallet: one transfer at a time, followed until it is in a block
  async function forward() {
    if (!house || !/^0x[0-9a-fA-F]{40}$/.test(house) || house.toLowerCase() === wallet.address.toLowerCase()) return null;
    const pend = await kv.get('payout:forwarding');
    if (pend) {
      const rc = await call('eth_getTransactionReceipt', [pend.tx]);
      if (!rc) { await call('eth_sendRawTransaction', [pend.raw]).catch(() => null); return { waiting: pend.tx }; }
      const s = (await kv.get('payout:stats')) || { paid: 0, milli: 0, atomic: 0, failed: 0 };
      if (rc.status === '0x1') { s.forwarded = (s.forwarded || 0) + pend.atomic; s.forwards = (s.forwards || 0) + 1; }
      await put('payout:stats', s, 0); await put('payout:forwarding', null, 1); await put('payout:forwarded:last', { ...pend, raw: undefined, done: now(), ok: rc.status === '0x1' }, keep);
      return { done: pend.tx };
    }
    if (((await kv.get('payout:queue')) || []).length) return null;   // payouts first
    const last = await kv.get('payout:forwarded:last');
    if (last?.at && Date.parse(now()) - Date.parse(last.at) < PAYOUT.forwardEveryS * 1000) return null;
    const bal = BigInt(await call('eth_call', [{ to: PAYOUT.usdc, data: balanceOfData(wallet.address) }, 'latest']));
    // (since 3.248) once the payouts hang on the reserve, what it holds for the pearls never goes on to the house
    const own = reserve?.reserveOn?.() ? BigInt(Math.ceil(await reserve.reserveKeeps())) : 0n, stay = own > PAYOUT.keepAtomic ? own : PAYOUT.keepAtomic;
    if (bal <= PAYOUT.forwardAboveAtomic || bal - stay < PAYOUT.forwardAboveAtomic - PAYOUT.keepAtomic) return null;
    const amount = bal - stay, eth = BigInt(await call('eth_getBalance', [wallet.address, 'latest']));
    const block = await call('eth_getBlockByNumber', ['latest', false]), base = BigInt(block?.baseFeePerGas || '0x0'), tip = BigInt(await call('eth_maxPriorityFeePerGas', []).catch(() => '0xf4240')), maxFee = base * 2n + tip;
    if (eth < maxFee * PAYOUT.gas) return { waiting: 'gas' };
    const nonce = nextNonce(wallet.address, Number(BigInt(await call('eth_getTransactionCount', [wallet.address, 'pending']))));
    const signed = wallet.sign({ chainId: PAYOUT.chainId, nonce, maxPriorityFeePerGas: tip, maxFeePerGas: maxFee, gas: PAYOUT.gas, to: PAYOUT.usdc, data: transferData(house, amount) });
    const rec = { tx: signed.hash, raw: signed.raw, atomic: Number(amount), to: checksum(house), at: now() };
    await put('payout:forwarding', rec, keep);   // kept before it is sent, like a payout
    sentNonce(wallet.address, nonce); await call('eth_sendRawTransaction', [signed.raw]).catch(() => null);
    return { sent: signed.hash, usdc: Number(amount) / 1e6 };
  }
  async function bump(x) { const s = (await kv.get('payout:stats')) || { paid: 0, milli: 0, atomic: 0, failed: 0 }; if (x.state === 'paid') { s.paid++; s.milli += x.n; s.atomic += x.atomic; } else s.failed++; await put('payout:stats', s, 0); }
  if (auto && wallet?.address && !TIMERS.has(wallet.address)) { TIMERS.add(wallet.address); const t = setInterval(() => api.payoutTick().catch(() => {}), PAYOUT.tickS * 1000); t.unref?.(); }
  return api;
}
