// Mare Liberum · one figure, one door (since 3.238). "current bitcoin price" opened a search for coins, "population of Nigeria" a search in
// an encyclopedia: both doors held, and neither said the figure. A receipt showed it. So a task that asks for exactly one figure opens the
// address that holds exactly this figure: the price of a coin (CoinGecko), or one indicator of one country (World Bank). Only a task that
// asks for nothing else counts: whatever is left when the country, the figure and the small words are taken out sends it back to the shelves.
const COINS = { bitcoin: 'btc', ethereum: 'eth|ether', solana: 'sol', ripple: 'xrp', cardano: 'ada', dogecoin: 'doge', 'usd-coin': 'usdc', tether: 'usdt', litecoin: 'ltc', polkadot: 'dot', binancecoin: 'bnb', 'avalanche-2': 'avalanche|avax', chainlink: 'link', tron: 'trx', monero: 'xmr', 'bitcoin-cash': 'bch', stellar: 'xlm', dai: '', arbitrum: 'arb', optimism: '' };
const SHORT = /^(?:link|dot|sol|ada|dai|arb|optimism|ether)$/, NAMES = new Map(Object.entries(COINS).flatMap(([id, more]) => [id.replace(/-\d$|-/g, ' ').trim(), ...more.split('|').filter(Boolean)].map((n) => [n, id])));
const CUR = { eur: 'eur', euro: 'eur', euros: 'eur', '€': 'eur', usd: 'usd', dollar: 'usd', dollars: 'usd', $: 'usd', gbp: 'gbp', pound: 'gbp', pounds: 'gbp', chf: 'chf', franken: 'chf', jpy: 'jpy', yen: 'jpy', cny: 'cny', inr: 'inr', aud: 'aud', cad: 'cad' };
const SMALL = new Set('a an the of in on for is are what whats which how much many does do did has have it its to from and at current currently today todays now right latest live actual exact please tell me give show get find was were year total number figure value data crypto cryptocurrency coin krypto kryptowährung statistics stats der die das des dem den ein eine von vom im in für ist sind was wie viel viele hat haben zur zeit aktuell aktuelle aktueller aktuelles aktuellen heute jetzt gerade der jahr bitte nenne zeig mir gesamt zahl wert daten'.split(' '));
const MONEY = /^(?:price|prices|preis|preise|kurs|worth|cost|costs|kostet|kosten|rate|quote|value|wert|trading|spot|market|convert|umrechnen)$/;
const wordsOf = (s) => String(s || '').toLowerCase().replace(/['’]s(?![\p{L}])/gu, '').match(/[\p{L}\p{M}]+(?:[-.][\p{L}\p{M}]+)*|\d+(?:[.,]\d+)*|[€$]/gu) || [];

// "current bitcoin price", "1 btc in eur", "what is ethereum worth": the price of the coins named, at most three
export function coinPrice(text) {
  const w = wordsOf(String(text || '').replace(/\b(?:bitcoin|btc) cash\b/gi, 'bch').replace(/\busd coin\b/gi, 'usdc')), coins = [], cur = []; let asks = false, amount = false;
  for (let i = 0; i < w.length; i++) { const x = w[i], id = NAMES.get(x); if (id && (!SHORT.test(x) || x === 'sol' || /^[A-Z]{3,4}$/.test((String(text).match(new RegExp(`\\b${x}\\b`, 'i')) || [''])[0]))) { if (!coins.includes(id)) coins.push(id); } else if (CUR[x]) { if (!cur.includes(CUR[x])) cur.push(CUR[x]); } else if (MONEY.test(x)) asks = true; else if (/^\d/.test(x)) amount = true; else if (!SMALL.has(x)) return null; }
  if (!coins.length || coins.length > 3 || !(asks || (cur.length && amount) || (cur.length && coins.length === 1 && /\b(?:in|to|zu)\b/i.test(text)))) return null;
  return `ids=${coins.sort().join(',')}&vs_currencies=${(cur.length ? cur : ['usd', 'eur']).sort().join(',')}`;
}

const FIGURES = [
  ['NY.GDP.PCAP.CD', /\b(?:gdp|bip|gross domestic product|bruttoinlandsprodukt)\s+(?:per capita|per head|per person|pro kopf)(?![\p{L}])/iu], ['NY.GDP.MKTP.CD', /(?<![\p{L}])(?:gdp|bip|gross domestic product|bruttoinlandsprodukt)(?![\p{L}])/iu],
  ['SP.POP.TOTL', /(?<![\p{L}])(?:population|inhabitants|people live|people are there|einwohner|einwohnerzahl|bevölkerung|bevölkerungszahl|menschen leben)(?![\p{L}])/iu], ['SP.DYN.LE00.IN', /(?<![\p{L}])(?:average )?(?:life expectancy|lebenserwartung)(?![\p{L}])/iu],
  ['FP.CPI.TOTL.ZG', /(?<![\p{L}])(?:annual )?(?:inflation rate|inflation|inflationsrate)(?![\p{L}])/iu], ['SL.UEM.TOTL.ZS', /(?<![\p{L}])(?:unemployment rate|unemployment|arbeitslosenquote|arbeitslosigkeit)(?![\p{L}])/iu], ['', /(?<![\p{L}])(?:capital city|capital(?= of\b)|hauptstadt)(?![\p{L}])/iu],
];
// every country by its English and German name, as the node's own tables say it, and the names people use
let byName = null;
function countries() {
  if (byName) return byName; byName = new Map(); const put = (n, c) => { const k = String(n || '').toLowerCase(); if (k.length > 3 && !byName.has(k)) byName.set(k, c); };
  try { for (const l of ['en', 'de']) { const d = new Intl.DisplayNames([l], { type: 'region', fallback: 'none' }); for (let a = 65; a < 91; a++) for (let b = 65; b < 91; b++) { const c = String.fromCharCode(a, b); if (/^(?:E[UZ]|UN|X[A-Z]|Z[ZR]|Q[M-Z]|A[AC]|[DF]X|SU|DD|YU|BU|TP|NT|CP|DG|EA|IC|TA|UK|TW|VA|EH)$/.test(c)) continue; put(d.of(c), c); } } } catch { /* a node without the table knows only these */ }
  for (const [n, c] of Object.entries({ usa: 'US', 'u.s.': 'US', america: 'US', 'united states of america': 'US', britain: 'GB', 'great britain': 'GB', england: 'GB', großbritannien: 'GB', holland: 'NL', czechia: 'CZ', 'czech republic': 'CZ', turkey: 'TR', türkei: 'TR', 'south korea': 'KR', südkorea: 'KR', 'ivory coast': 'CI', russia: 'RU', vietnam: 'VN', myanmar: 'MM', 'dr congo': 'CD' })) byName.set(n, c);
  return byName;
}
// "population of Nigeria", "Einwohnerzahl von Japan", "gdp of Germany 2020", "capital of Australia": one indicator of one country
export function countryFigure(text) {
  const s = ` ${String(text || '').toLowerCase().replace(/[?!,;:"“”„]/g, ' ').replace(/['’]s(?![\p{L}])/gu, '').replace(/\s+/g, ' ').trim()} `, fig = FIGURES.find(([, re]) => re.test(s)); if (!fig) return null;
  let rest = s.replace(fig[1], ' '), cc = null, best = ''; for (const [n, c] of countries()) if (n.length > best.length && rest.includes(` ${n} `)) { best = n; cc = c; } if (!cc) return null;
  rest = rest.replace(` ${best} `, '  '); const year = /(?<!\d)(19[6-9]\d|20\d\d)(?!\d)/.exec(rest)?.[1]; if (year) rest = rest.replace(year, ' ');
  if (wordsOf(rest).some((x) => !SMALL.has(x) && !/^(?:live|lives|leben|there|country|land|annual|average|rate|size|people|menschen|es|gibt)$/.test(x))) return null;
  return fig[0] ? `${cc}/indicator/${fig[0]}?format=json&${year ? `date=${year}` : 'mrnev=1'}` : `${cc}?format=json`;
}
