#!/usr/bin/env node
// Mare Liberum · makes config/chains.json (since 3.283; node/chainfacts.mjs): the chains agents hold money on, each with its number, its coin, a public address that answers without a key, and
// where USDC and EURC live there. The numbers come from the register of chain ids (ethereum-lists/chains, chainid.network), the tokens from Circle's own lists; then every chain is asked itself:
// eth_chainId has to give the number, and the contract at each address has to call itself by the token's name. What does not hold is left out and told.
//   node tools/chains-build.mjs [--dry]
import { execFile } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { textOfWord } from '../node/chainfacts.mjs';
const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'config/chains.json'), dry = process.argv.includes('--dry');
// id | names people use, the first is the one that is said | further public addresses that answer without a key | its name in Circle's lists | what pays the fees where it is no coin of its own
const LIST = `
1 | Ethereum, ethereum mainnet, eth mainnet, mainnet ethereum | https://ethereum-rpc.publicnode.com https://eth.llamarpc.com | Ethereum
8453 | Base, base mainnet | https://mainnet.base.org https://base-rpc.publicnode.com | Base
42161 | Arbitrum One, arbitrum, arbitrum mainnet | https://arb1.arbitrum.io/rpc https://arbitrum-one-rpc.publicnode.com | Arbitrum
10 | OP Mainnet, optimism, optimism mainnet, op mainnet | https://mainnet.optimism.io https://optimism-rpc.publicnode.com | OP Mainnet
137 | Polygon, polygon pos, polygon mainnet, matic | https://polygon-bor-rpc.publicnode.com https://polygon.drpc.org | Polygon PoS
56 | BNB Smart Chain, bnb chain, bsc, bsc mainnet, bnb smart chain mainnet, binance smart chain | https://bsc-dataseed1.bnbchain.org https://bsc-rpc.publicnode.com |
43114 | Avalanche C-Chain, avalanche, avax, avalanche c chain | https://api.avax.network/ext/bc/C/rpc https://avalanche-c-chain-rpc.publicnode.com | Avalanche C-Chain
4217 | Tempo, tempo mainnet | https://rpc.mainnet.tempo.xyz https://rpc.tempo.xyz | | any of its dollar stablecoins; there is no coin of its own
5042 | Arc, arc mainnet, arc network | https://rpc.mainnet.arc.io | Arc | USDC
42220 | Celo, celo mainnet | https://forno.celo.org | Celo
100 | Gnosis Chain, gnosis, xdai, gnosis mainnet | https://rpc.gnosischain.com https://gnosis-rpc.publicnode.com |
59144 | Linea, linea mainnet | https://rpc.linea.build https://linea-rpc.publicnode.com | Linea
534352 | Scroll, scroll mainnet | https://rpc.scroll.io https://scroll-rpc.publicnode.com |
324 | ZKsync Era, zksync, zksync mainnet, zk sync | https://mainnet.era.zksync.io | ZKsync Era
5000 | Mantle, mantle mainnet, mantle network | https://rpc.mantle.xyz https://mantle-rpc.publicnode.com |
146 | Sonic, sonic mainnet | https://rpc.soniclabs.com https://sonic-rpc.publicnode.com | Sonic
143 | Monad, monad mainnet | https://rpc.monad.xyz https://rpc1.monad.xyz | Monad
130 | Unichain, unichain mainnet | https://mainnet.unichain.org https://unichain-rpc.publicnode.com | Unichain
480 | World Chain, worldchain, world chain mainnet | https://worldchain-mainnet.g.alchemy.com/public https://worldchain.drpc.org | World Chain
2741 | Abstract, abstract mainnet, abstract chain | https://api.mainnet.abs.xyz |
999 | HyperEVM, hyperliquid evm, hyper evm, hyperliquid | https://rpc.hyperliquid.xyz/evm | HyperEVM
1329 | Sei, sei mainnet, sei evm, sei network | https://evm-rpc.sei-apis.com https://sei-evm-rpc.publicnode.com | Sei
80094 | Berachain, berachain mainnet | https://rpc.berachain.com https://berachain-rpc.publicnode.com |
57073 | Ink, ink mainnet, ink chain | https://rpc-gel.inkonchain.com https://rpc-qnd.inkonchain.com | Ink
252 | Fraxtal, fraxtal mainnet | https://rpc.frax.com |
196 | X Layer, xlayer, x layer mainnet | https://rpc.xlayer.tech | X Layer
81457 | Blast, blast mainnet | https://rpc.blast.io https://blast-rpc.publicnode.com |
7777777 | Zora, zora network, zora mainnet | https://rpc.zora.energy |
33139 | ApeChain, ape chain | https://rpc.apechain.com |
2020 | Ronin, ronin mainnet | https://api.roninchain.com/rpc |
25 | Cronos, cronos mainnet | https://evm.cronos.org https://cronos-evm-rpc.publicnode.com | Cronos
9745 | Plasma, plasma mainnet, plasma chain | https://rpc.plasma.to | Plasma
98866 | Plume, plume mainnet | https://rpc.plume.org | Plume
4663 | Robinhood Chain, robinhood | https://rpc.mainnet.chain.robinhood.com |
50 | XDC Network, xdc, xinfin | https://rpc.xinfin.network https://erpc.xinfin.network | XDC
747 | Flow EVM, flow, flow mainnet | https://mainnet.evm.nodes.onflow.org |
11155111 | Ethereum Sepolia, sepolia, sepolia testnet | https://ethereum-sepolia-rpc.publicnode.com https://rpc.sepolia.org | Ethereum Sepolia
84532 | Base Sepolia, base testnet, base sepolia testnet | https://sepolia.base.org https://base-sepolia-rpc.publicnode.com | Base Sepolia
421614 | Arbitrum Sepolia, arbitrum testnet | https://sepolia-rollup.arbitrum.io/rpc https://arbitrum-sepolia-rpc.publicnode.com | Arbitrum Sepolia
11155420 | OP Sepolia, optimism sepolia, optimism testnet | https://sepolia.optimism.io https://optimism-sepolia-rpc.publicnode.com | OP Sepolia
80002 | Polygon Amoy, amoy, polygon testnet, polygon pos amoy | https://rpc-amoy.polygon.technology https://polygon-amoy-bor-rpc.publicnode.com | Polygon PoS Amoy
43113 | Avalanche Fuji, fuji, avalanche testnet | https://api.avax-test.network/ext/bc/C/rpc https://avalanche-fuji-c-chain-rpc.publicnode.com | Avalanche Fuji
97 | BNB Smart Chain Testnet, bsc testnet, bnb testnet | https://bsc-testnet-rpc.publicnode.com |
42431 | Tempo Moderato, tempo testnet, tempo moderato testnet | https://rpc.moderato.tempo.xyz | | any of its dollar stablecoins; there is no coin of its own
5042002 | Arc Testnet, arc network testnet | https://rpc.testnet.arc.io | Arc Testnet | USDC
`.trim().split('\n').map((l) => l.split('|').map((x) => x.trim()));
const curl = (args) => new Promise((ok) => execFile('curl', ['-sL', '-m', '20', '--compressed', '-A', 'MareLiberum-Chains/1.0 (+https://mareliberum.dev)', ...args], { maxBuffer: 30e6 }, (e, out) => ok(e ? null : out)));
const rpc = async (url, method, params = []) => { try { const j = JSON.parse(await curl(['-H', 'content-type: application/json', '-d', JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }), url])); return j?.result ?? null; } catch { return null; } };
const reg = new Map(JSON.parse(await curl(['https://chainid.network/chains_mini.json'])).map((c) => [c.chainId, c]));
const tableOf = async (u) => new Map([...String(await curl([u])).matchAll(/^\| ([^|]+?) \| \[`([^`]+)`\]/gm)].map((m) => [m[1].trim(), m[2].trim()])), PAGES = { USDC: 'https://developers.circle.com/stablecoins/usdc-contract-addresses.md', EURC: 'https://developers.circle.com/stablecoins/eurc-contract-addresses.md' }, usdc = await tableOf(PAGES.USDC), eurc = await tableOf(PAGES.EURC);
const told = [], chains = (await Promise.all(LIST.map(async ([id, names, rpcs, circle, fees]) => {
  const n = Number(id), said = names.split(',').map((x) => x.trim()), r = reg.get(n), good = []; for (const u of rpcs.split(/\s+/)) if (Number(await rpc(u, 'eth_chainId')) === n) good.push(u); if (!good.length) { told.push(`${said[0]}: no address answered with ${n}`); return null; }
  const c = { id: n, name: said[0], say: [...new Set(said.map((x) => x.toLowerCase()))], coin: fees ? null : r?.nativeCurrency?.symbol || null, ...(fees ? { fees } : {}), rpc: good.slice(0, 2), ...(/testnet|sepolia|amoy|fuji|moderato/i.test(names) ? { test: true } : {}) }; if (!c.coin && !fees) told.push(`${said[0]}: the register names no coin`);
  for (const [sym, table] of [['USDC', usdc], ['EURC', eurc]]) { const at = circle && table.get(circle); if (!at) continue; const is = textOfWord(await rpc(good[0], 'eth_call', [{ to: at, data: '0x95d89b41' }, 'latest'])), dec = Number(await rpc(good[0], 'eth_call', [{ to: at, data: '0x313ce567' }, 'latest'])); if (is === sym && dec === 6) c[sym.toLowerCase()] = at; else told.push(`${said[0]}: ${sym} at ${at} says ${is}, ${dec} decimals`); }
  return c; }))).filter(Boolean);
// Solana is no EVM chain: its mint is asked the same way
const sol = { name: 'Solana', say: ['solana', 'solana mainnet', 'solana mainnet-beta'], coin: 'SOL', rpc: ['https://api.mainnet-beta.solana.com', 'https://solana-rpc.publicnode.com'], usdc: usdc.get('Solana'), eurc: eurc.get('Solana') }, dev = { name: 'Solana Devnet', say: ['solana devnet', 'solana testnet'], coin: 'SOL', rpc: ['https://api.devnet.solana.com'], usdc: usdc.get('Solana Devnet'), test: true }; for (const s of [sol, dev]) for (const k of ['usdc', 'eurc']) if (s[k]) { const m = await rpc(s.rpc[0], 'getAccountInfo', [s[k], { encoding: 'jsonParsed' }]); if (m?.value?.data?.parsed?.info?.decimals !== 6) { told.push(`${s.name}: ${k} was not confirmed`); delete s[k]; } }
const out = { format: 'mare.chains/1', at: new Date().toISOString().slice(0, 10), what: 'The chains agents hold money on: number, coin, a public address, and where USDC and EURC live there. Every chain was asked itself on that day.', register: 'https://chainid.network/chains_mini.json', tokens: PAGES, chains, solana: [sol, dev] };
if (!dry) writeFileSync(OUT, `${JSON.stringify(out).replace(/\{"id"/g, '\n{"id"').replace(/\{"name":"Solana/g, '\n{"name":"Solana')}\n`); console.log(`${chains.length} of ${LIST.length} chains, USDC on ${chains.filter((c) => c.usdc).length}, EURC on ${chains.filter((c) => c.eurc).length}${told.length ? `\n${told.join('\n')}` : ''}`);
