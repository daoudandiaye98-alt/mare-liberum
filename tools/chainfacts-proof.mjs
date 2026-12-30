// Proof of what a chain says about itself, of the price of a coin and of one measure in another (since 3.283; node/chainfacts.mjs, node/measures.mjs, the holidays of a state in node/homedays.mjs).
//   asked     the words agents use are taken, each with the chain it names; a question that wants something else, names two chains or a test network nobody named is not
//   read      the value is the one the chain gives, never one of our list: another number, another token or silence is no answer, and the second address stands in for the first
//   again     the line beside the answer asks the same thing again, with the body it needs
//   list      every chain in config/chains.json has its number, an address and, where Circle issues there, a token address; no name stands twice
//   measures  definitions, both ways, in English and German; what is no pair of measures is left alone
//   doors     the brain answers them over HTTP, and a crawler starts nothing
// Runs without the network: node tools/chainfacts-proof.mjs   (exit code 1 when a proof or a control fails)
import assert from 'node:assert/strict';
import { proof, say, finish, noNetwork, nodeOf } from './omega-kit.mjs';
const { ask, createExact, againLine } = await import('../node/exact.mjs'), { chainList, textOfWord } = await import('../node/chainfacts.mjs'), { measureAsk, measureSay } = await import('../node/measures.mjs'), { daysAsk, daysSay } = await import('../node/homedays.mjs');
const word = (t) => `0x${'20'.padStart(64, '0')}${t.length.toString(16).padStart(64, '0')}${Buffer.from(t).toString('hex').padEnd(64, '0')}`, num = (n) => `0x${n.toString(16)}`;
// a world of chains: what each method answers, and what was asked
const asked = []; let world = {}; const answer = async (u, o) => {
  const s = String(u); if (/coinbase/.test(s)) return world.coinbase === null ? new Response('no', { status: 429 }) : Response.json({ data: { amount: world.coinbase || '1538.93', base: 'ETH', currency: 'USD' } }); if (/kraken/.test(s)) return Response.json({ error: [], result: { XETHZUSD: { c: ['1540.5', '1'] } } });
  if (/chainid\.network/.test(s)) return Response.json([{ name: 'Lisk', chainId: 1135, nativeCurrency: { symbol: 'ETH' } }, { name: 'Lisk Sepolia Testnet', chainId: 4202, nativeCurrency: { symbol: 'ETH' } }, { name: 'Arbitrum One', chainId: 42161, nativeCurrency: { symbol: 'ETH' } }, { name: 'Polygon Mainnet', chainId: 137, nativeCurrency: { symbol: 'POL' } }]);
  if (/nager/.test(s)) return Response.json([{ date: '2027-01-01', localName: 'Neujahr', name: "New Year's Day", counties: null, types: ['Public'] }, { date: '2027-01-06', localName: 'Heilige Drei Könige', name: 'Epiphany', counties: ['DE-BW', 'DE-BY', 'DE-ST'], types: ['Public'] }, { date: '2027-05-27', localName: 'Fronleichnam', name: 'Corpus Christi', counties: ['DE-NW', 'DE-BY'], types: ['Public'] }]);
  if (!o?.body) return null; const b = JSON.parse(o.body), host = new URL(s).hostname; asked.push([host, b.method, b.params]); assert.equal(o.method, 'POST'); if (world.down?.includes(host)) return new Response('busy', { status: 503 }); const f = world[b.method]; return f === undefined ? Response.json({ error: { code: -32601 } }) : Response.json({ jsonrpc: '2.0', id: 1, result: typeof f === 'function' ? f(b.params) : f }); };
noNetwork(answer); const E = () => createExact({ fetch: (...a) => globalThis.fetch(...a), hedgeMs: 5000 }), get = async (q) => { const x = ask(q); assert.ok(x, `not taken: ${q}`); return E().get(x); };

say('asked');
await proof('the words agents use are taken, each for its fact and its chain', () => {
  for (const [q, id, key] of [['chain id of Tempo mainnet', 'chain.id', 'chain:id:4217'], ['What is the Base chain ID?', 'chain.id', 'chain:id:8453'], ['chainId for Base Sepolia', 'chain.id', 'chain:id:84532'], ['which chain has id 42161', 'chain.name', 'chain:name:42161'], ['chain id of Lisk', 'chain.id', 'chain:id:lisk'], ['USDC contract address on Base', 'token.address', 'token:usdc:8453:at'], ['What is the USDC mint address on Solana?', 'token.address', 'token:usdc:solana:at'], ['EURC address on Base', 'token.address', 'token:eurc:8453:at'],
    ['how many decimals does USDC have on Base', 'token.decimals', 'token:usdc:8453:dec'], ['How many decimals does USDC use?', 'token.decimals', 'token:usdc:8453:dec'], ['rent exempt minimum for a 165 byte token account on Solana', 'solana.rent', 'sol:rent:165'], ['current gas price on Base', 'chain.gas', 'chain:gas:8453'], ['latest block number on Ethereum', 'chain.block', 'chain:block:1:b'], ['public RPC for Base', 'chain.rpc', 'chain:rpc:8453'], ['which token pays gas on Tempo', 'chain.coin', 'chain:coin:4217'], ['ETH price in USD', 'coin.price', 'coin:ETH:USD:1'], ['2.5 SOL in EUR', 'coin.price', 'coin:SOL:EUR:2.5']]) { const x = ask(q); assert.equal(x?.id, id, q); assert.equal(x.key, key, q); assert.ok(x.ways.length >= 1 && x.what && x.name, q); }
});
await proof('what wants something else is left to others: two chains, a test network that was not named, a limit, a fee in dollars, a wallet, a sentence', () => {
  for (const q of ['bridge USDC from Base to Arbitrum', 'chain id of Base and Arbitrum', 'chain id of a testnet', 'Base mainnet RPC rate limit per second', 'what does a USDC transfer cost on Base in dollars', 'how do I estimate gas price on Base in viem', 'Base token price', 'USDC balance of my wallet on Base', 'why does my USDC transfer on Base fail', 'how to add a custom RPC for Base to MetaMask', 'rent a flat in Berlin minimum deposit', 'who founded Solana', 'ETH price prediction 2030', 'history of the bitcoin price', 'USDC address on Dogecoin']) assert.ok(!/^(?:chain|token|solana|coin)\./.test(ask(q)?.id || ''), `${q}: ${ask(q)?.id}`);
});
say('read');
await proof('the value is what the chain says; a chain that names another number, a contract of another token and silence are no answer', async () => {
  world = { eth_chainId: num(8453) }; const a = await get('Base chain id'); assert.equal(a.answer.value, 8453); assert.match(a.found, /^Chain id of Base: 8453 \(hex 0x2105; fees are paid in ETH; public address https:/); assert.equal(a.stage, 'verified'); world = { eth_chainId: num(1) }; const no = await get('Tempo chain id'); assert.equal(no.failed, true); assert.equal(no.answer, undefined);
  world = { eth_call: (p) => (p[0].data === '0x95d89b41' ? word('USDC') : num(6)) }; const t = await get('USDC contract address on Base'); assert.equal(t.answer.value, chainList().chains.find((c) => c.id === 8453).usdc); assert.match(t.found, /calls itself USDC; 6 decimals; the address is the one Circle lists/); world = { eth_call: () => word('USDbC') }; assert.equal((await get('USDC contract address on Arbitrum')).failed, true);
  world = { eth_call: () => num(6) }; assert.equal((await get('USDC decimals on Polygon')).answer.value, 6); world = {}; assert.equal((await get('USDC decimals on Celo')).failed, true);
  world = { getMinimumBalanceForRentExemption: (p) => (p[0] + 128) * 2575 }; const r = await get('Solana rent-exempt minimum in lamports for 200 bytes'); assert.equal(r.answer.value, 328 * 2575); assert.match(r.found, /lamports \(0\.0008446 SOL/); assert.deepEqual(asked.at(-1).slice(1), ['getMinimumBalanceForRentExemption', [200]]);
  world = { getAccountInfo: { value: { data: { parsed: { type: 'mint', info: { decimals: 6 } } } } } }; assert.equal((await get('USDC mint on Solana')).answer.value, chainList().solana[0].usdc); world = { getAccountInfo: { value: null } }; assert.equal((await get('EURC mint on Solana')).failed, true);
});
await proof('gas, blocks and a public address are read at the moment of the question', async () => {
  world = { eth_gasPrice: num(6_000_000), eth_blockNumber: num(76_980_287), eth_chainId: num(10) }; const g = await get('gas price on Base now'); assert.equal(g.answer.value, 0.006); assert.match(g.found, /0\.006 gwei \(a plain transfer of 21,000 gas costs about 0\.000000126 ETH\)/); assert.equal((await get('latest block on Base')).answer.value, 76_980_287); world.eth_getBlockByNumber = { gasLimit: '0x3938700', gasUsed: '0x1c9c380', number: '0x1980102' }; const l = await get('What is the current block gas limit of Ethereum mainnet?'); assert.deepEqual([l.answer.value, l.answer.unit], [60_000_000, 'gas']); assert.match(l.found, /block 26,738,946, 50 % of it used/); assert.equal(ask("what gas limit should I set for a USDC transfer on Base"), null); assert.equal((await get('public RPC for Optimism')).answer.value, chainList().chains.find((c) => c.id === 10).rpc[0]);
  assert.match((await get('chain id of Lisk')).found, /1135 \(Lisk; coin ETH\)/); assert.equal((await get('which chain has id 42161')).answer.value, 'Arbitrum One'); assert.equal((await get('native token of Polygon')).answer.value, 'POL');
});
await proof('the second address stands in for the first, and a coin has two exchanges', async () => {
  const c = chainList().chains.find((x) => x.rpc.length > 1), [one, two] = c.rpc.map((u) => new URL(u).hostname); world = { eth_chainId: num(c.id), down: [one] }; asked.length = 0; const a = await get(`${c.name} chain id`); assert.equal(a.answer.value, c.id); assert.deepEqual(asked.map((x) => x[0]), [one, two]);
  world = {}; const p = await get('ETH price in USD'); assert.equal(p.answer.value, 1538.93); assert.equal(p.answer.unit, 'USD'); assert.match(p.by, /Coinbase/); world = { coinbase: null }; const k = await get('ETH price in USD'); assert.equal(k.answer.value, 1540.5); assert.match(k.by, /Kraken/); world = {}; assert.match((await get('2 ETH in USD')).found, /3,077\.86 USD \(1 ETH = 1538\.93 USD\)/);
});
await proof('a price and a fee are old after a minute, not after ten', async () => { let t = Date.parse('2026-12-30T00:00:00Z'), n = 0; const e = createExact({ now: () => t, fetch: async () => { n++; return Response.json({ data: { amount: String(1000 + n) } }); } }), q = () => e.get(e.ask('ETH price in USD')); assert.equal((await q()).answer.value, 1001); t += 30_000; assert.equal((await q()).answer.value, 1001); t += 61_000; assert.equal((await q()).answer.value, 1002); });
say('again');
await proof('the line that asks again carries the body, and what it prints stands behind it', async () => {
  world = { eth_chainId: num(8453) }; const a = await get('Base chain id'); assert.match(a.again, /^curl -s -H 'content-type: application\/json' -d '\{"jsonrpc":"2\.0","id":1,"method":"eth_chainId","params":\[\]\}' 'https:\/\/[^']+' \| jq -r '\.result'  # 0x2105$/); assert.equal(againLine('https://a.test/x', '.v', 1), "curl -s 'https://a.test/x' | jq -r '.v'  # 1");
  assert.equal(textOfWord(word('USDC')), 'USDC'); assert.equal(textOfWord(`0x${Buffer.from('MKR').toString('hex').padEnd(64, '0')}`), 'MKR'); for (const x of ['0x', null, '0x01', `0x${'ff'.repeat(96)}`]) assert.equal(textOfWord(x), null, String(x));
});
say('list');
await proof('every chain has a number, a name, an address over https and, where Circle issues, a token; no name stands twice', () => {
  const L = chainList(), seen = new Set(); assert.ok(L.chains.length >= 40); for (const c of [...L.chains, ...L.solana]) { assert.ok(c.name && c.say.length && c.rpc.length, c.name); for (const u of c.rpc) assert.match(u, /^https:\/\//); for (const n of c.say) { assert.equal(n, n.toLowerCase()); assert.ok(!seen.has(n), n); seen.add(n); } assert.ok(c.coin || c.fees, c.name); for (const t of [c.usdc, c.eurc]) if (t && c.id) assert.match(t, /^0x[0-9a-fA-F]{40}$/); }
  const by = (id) => L.chains.find((c) => c.id === id); assert.equal(by(8453).usdc, '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913'); assert.equal(by(1).usdc, '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48'); assert.ok(by(4217).fees && !by(4217).coin); assert.match(L.at, /^202\d-\d\d-\d\d$/);
});
say('measures');
await proof('definitions, both ways, in both languages', () => {
  const m = (q) => measureSay(measureAsk(q))?.text; for (const [q, t] of [['how many ounces in a pound', '1 pound = 16 ounces.'], ['convert 5 miles to km', '5 miles = 8.04672 kilometres.'], ['350 F in C', '350 °F = 176.67 °C.'], ['how many wei in an ether', '1 ether = 1,000,000,000,000,000,000 wei.'], ['how many lamports in a SOL', '1 SOL = 1,000,000,000 lamports.'], ['1/2 cup in ml', '0.5 US cups = 118.2941 millilitres.'], ["5'11 in cm", '5 feet 11 inches = 180.34 centimetres.'], ['how many ounces in a cup', '1 US cup = 8 US fluid ounces.'], ['wie viele Esslöffel sind eine Tasse', '1 US-Tasse = 16 US-Esslöffel.'], ['3 Zoll in cm', '3 Zoll = 7,62 Zentimeter.'], ['-10 c to f', '-10 °C = 14 °F.'], ['how many hours in a year', '1 year of 365 days = 8,760 hours (in a leap year 8,784).']]) assert.equal(m(q), t, q);
  assert.match(m('how many MB in a GB'), /1,000 MB .*1,024/); assert.match(m('how many pounds in a ton'), /2,000 pounds \(with the metric ton it is 2,204\.623\)/);
});
await proof('what is no pair of measures is left alone', () => { for (const q of ['1 ETH in USD', 'how many people live in a mile', 'how many calories in a banana', 'what is a foot', 'convert usd to eur', 'how many grams in a cup of flour', '5 minutes of walking', 'how many days until Christmas', 'pound to euro', 'speed limit in km/h on the Autobahn', 'who won in 2 hours', 'a day in the life', '', null]) assert.equal(measureAsk(q), null, String(q)); });
await proof('the public holidays of one state in one year, and only those that hold there', async () => {
  const a = daysAsk('Feiertage in Nordrhein-Westfalen 2027'); assert.deepEqual([a.kind, a.state, a.year], ['holidays', 'NW', 2027]); const r = await daysSay({ ...a, de: true }, { fetch: globalThis.fetch }); assert.match(r.text, /^2 Feiertage 2027 in Nordrhein-Westfalen: Neujahr 1\. Januar; Fronleichnam 27\. Mai\.$/); const b = await daysSay(daysAsk('public holidays in Bavaria 2027'), { fetch: globalThis.fetch }); assert.match(b.text, /^3 public holidays in Bayern in 2027/); assert.equal(daysAsk('when are the school holidays in Bavaria 2027')?.kind, 'school'); assert.equal(daysAsk('things to do on public holidays in Bavaria'), null);
});
say('doors');
const n = await nodeOf(); await proof('the brain answers them, and a crawler starts nothing', async () => {
  world = { eth_chainId: num(4217) }; const a = (await n.ask(`/brain?q=${encodeURIComponent('chain id of Tempo mainnet')}&fmt=beside`)).j; assert.equal(a.value, 4217); assert.match(a.answer, /^Chain id of Tempo: 4217/); assert.equal((await n.ask(`/brain?q=${encodeURIComponent('how many ounces in a pound')}&fmt=beside`)).j.answer, '1 pound = 16 ounces.'); asked.length = 0;
  await n.ask(`/brain?q=${encodeURIComponent('chain id of Arbitrum')}`, { ua: 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)' }); assert.deepEqual(asked, []);
});

await finish('chainfacts-proof.mjs', [
  ['a chain that names another number is believed', 'node/chainfacts.mjs', 'return v === c.id ? { value: v, raw: d.result, more: [`hex', 'return v ? { value: v, raw: d.result, more: [`hex'],
  ['the address of our list goes out unasked', 'node/chainfacts.mjs', '(d) => (textOfWord(d?.result) === T ? {', '(d) => (d ? {'],
  ['a test network is taken for the chain', 'node/chainfacts.mjs', "if (other || (!c.test && /\\s(?:testnet|sepolia|devnet|goerli|holesky|hoodi)\\s/.test(rest))) return null;", 'if (other) return null;'],
  ['two chains are one', 'node/chainfacts.mjs', 'if (other || (!c.test', 'if ((!c.test'],
  ['words that mean something else are passed over', 'node/chainfacts.mjs', "const left = (s, more) => s.trim()", "const left = (s, more) => [] && ''.trim()"],
  ['a price is ten minutes old', 'node/exact.mjs', 'x.free ? Math.min(EXACT.freeMs, x.ttl) : x.ttl', 'x.free ? EXACT.freeMs : x.ttl'],
  ['the line that asks again forgets the body', 'node/exact.mjs', 'a.raw ?? a.value, w.accept, w.post)', 'a.raw ?? a.value, w.accept)'],
  ['nothing is sent with the question', 'node/exact.mjs', "...(way.post ? { method: 'POST', body: JSON.stringify(way.post) } : {}),", ''],
  ['a fluid ounce is an ounce of weight', 'node/measures.mjs', "const swap = (x, y) => (x.id === 'oz' && y.kind === 'vol' ? LIST.find((z) => z.id === 'floz') : x);", 'const swap = (x) => x;'],
  ['words left over do not matter to a measure', 'node/measures.mjs', "!FILL.has(w)); if (left.length) return null;", '!FILL.has(w));'],
  ['a holiday of another state is counted', 'node/homedays.mjs', "l = j.filter((x) => (x.types ? x.types.includes('Public') : true) && (!x.counties || x.counties.includes(`DE-${a.state}`)))", 'l = j'],
]);
