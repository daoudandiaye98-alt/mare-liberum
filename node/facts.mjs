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
  ['EN.GHG.CO2.MT.CE.AR5', /(?<![\p{L}])(?:annual |total )?(?:co2|co₂|carbon dioxide|carbon)[\s-]?(?:emissions?|emissionen|ausstoß)(?![\p{L}])/iu], ['', /(?<![\p{L}])(?:iso(?: 3166(?:-1)?)? )?(?:country codes?|ländercodes?|länderkürzel)(?![\p{L}])|(?<![\p{L}])iso codes?(?![\p{L}])/iu],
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

// (since 3.246) one name, one address. On 19 December 2026 the sonar was asked eighty things agents need every day, and for fourteen of them it
// led past the place that knows: a Rust crate to the release cycles of Rust, a DOI to a search, "is GitHub down" to GitHub's issues. Each of
// these names exactly one thing, and one open address answers it. A task that names nothing of the kind gives an empty list.
// the status pages that answer /api/v2/status.json in one shape, each opened and read before it was put here
export const STATUS = Object.freeze({ github: 'www.githubstatus.com', openai: 'status.openai.com', chatgpt: 'status.openai.com', claude: 'status.claude.com', anthropic: 'status.claude.com', cloudflare: 'www.cloudflarestatus.com', npm: 'status.npmjs.org', vercel: 'www.vercel-status.com', discord: 'discordstatus.com', reddit: 'www.redditstatus.com', supabase: 'status.supabase.com', netlify: 'www.netlifystatus.com', digitalocean: 'status.digitalocean.com', atlassian: 'status.atlassian.com', dropbox: 'status.dropbox.com', zoom: 'www.zoomstatus.com', twilio: 'status.twilio.com', sendgrid: 'status.sendgrid.com', figma: 'status.figma.com', notion: 'www.notion-status.com', linear: 'linearstatus.com', perplexity: 'status.perplexity.com', render: 'status.render.com', pypi: 'status.python.org', hashicorp: 'status.hashicorp.com', mongodb: 'status.mongodb.com', circleci: 'status.circleci.com' });
const SVC = Object.keys(STATUS).join('|'), DOWN = new RegExp(`(?<![\\p{L}])(?:(?:is|ist|are)\\s+(?:the\\s+)?(${SVC})(?:['’]s)?\\s+(?:api\\s+|website\\s+)?(?:down|up|working|online|offline|gestört|erreichbar|having\\s+(?:an?\\s+)?(?:issues?|problems?|outages?))|(?:status|uptime|outages?|störung(?:en)?)\\s+(?:page\\s+)?(?:of|for|at|bei|von)\\s+(?:the\\s+)?(${SVC})|(${SVC})\\s+(?:api\\s+)?(?:status(?:\\s+page)?|outages?|störung|incidents?))(?![\\p{L}])`, 'iu');
const CRATE = [/\bcrate\s+(?:named\s+|called\s+)?([a-z][a-z0-9_-]{1,63})\b/i, /\b([a-z][a-z0-9_-]{1,63})\s+(?:rust\s+)?crate\b/i], IMAGE = [/\bdocker(?:\s+hub)?\s+(?:images?|tags?)\s+(?:tags?\s+)?(?:(?:of|for|named)\s+)?(?:the\s+)?([a-z0-9][a-z0-9._-]{1,63}(?:\/[a-z0-9][a-z0-9._-]{1,63})?)\b/i, /\b([a-z0-9][a-z0-9._-]{1,63}(?:\/[a-z0-9][a-z0-9._-]{1,63})?)\s+docker\s+(?:image|tags?)\b/i];
const named = (list, s) => list.map((rx) => (rx.exec(s)?.[1] || '').toLowerCase()).find((x) => x && !NONAME.has(x)) || '';
const WANTS = /\b(?:latest|current|newest|version|versions|tags?|licen[cs]e|info|details|downloads)\b/i, NONAME = new Set('for that which with to of the a an rust docker image images tag tags version latest current newest official best small good any and or on in from my this crate'.split(' '));
const DOI = /\b(10\.\d{4,9}\/[-._;()/:A-Za-z0-9]*[A-Za-z0-9])/, REPO = /(?<![\w./-])([A-Za-z0-9][A-Za-z0-9-]{0,38}\/[A-Za-z0-9._-]{1,100})(?![\w/])/, RELEASE = /\b(?:latest|newest|last|current|recent|neueste[snr]?|letzte[snr]?)\b.*\breleases?\b|\brelease notes?\b/i;
const OWNED = /(?<![\p{L}])(?:who (?:owns|registered|runs)|owner|registrar|registered|registration|whois|rdap|expir\w*|wem gehört|registriert|inhaber)(?![\p{L}])/iu, ARCHIVED = /(?<![\p{L}])(?:archived?|wayback|snapshots?|(?:old|older|earlier|previous|past) (?:version|copy)|archivierte?|alte version)(?![\p{L}])/iu, DNS = /(?<![\p{L}])(dns|mx|txt|cname|aaaa|ns|soa|caa|spf|dmarc|name ?servers?|a)[\s-]+(?:records?|lookup|einträge?|eintrag)(?![\p{L}])|(?<![\p{L}])(name ?servers?|spf|dmarc)(?![\p{L}])/iu;
const QUAKE = /(?<![\p{L}])(?:earthquakes?|erdbeben|terremotos?)(?![\p{L}])/iu, TRIAL = /(?<![\p{L}])(?:clinical (?:trials?|stud(?:y|ies))|klinische studien?)(?![\p{L}])/iu, OPENAPI = /\b(?:openapi|open api|swagger)\b(?:\s+(?:description|spec|specs|specification|document|definition|file|schema|json|yaml))?\s+(?:of|for|from)\s+(?:the\s+)?([a-z0-9][a-z0-9.-]{1,60}?)(?:['’]s)?(?:\s+apis?)?\s*$|^(?:find |get |the )*([a-z0-9][a-z0-9.-]{1,60})(?:['’]s)?\s+(?:apis?\s+)?(?:openapi|swagger)\b/i;
const DRUG = /(?<![\p{L}])(?:drug label|package insert|side effects?|contra-?indications?|drug interactions?|boxed warning|nebenwirkungen|gegenanzeigen)(?:\s+(?:of|for|with|von|bei|für))?\s+(?:the\s+drug\s+)?([a-z][a-z-]{3,40})(?![\p{L}])/iu, LICENCE = /\blicen[cs]e\s+of\s+(?:the\s+)?(?:(npm|pypi|python|node(?:\.?js)?|javascript)\s+)?(?:package|library|module)?\s*(@?[a-z0-9][a-z0-9._/-]{1,100})/i;
const ENC = encodeURIComponent, hostIn = (t) => String(t?.domains?.[0] || (t?.urls?.[0] ? (() => { try { return new URL(t.urls[0]).hostname; } catch { return ''; } })() : '')).toLowerCase().replace(/^www\./, '');
export function onePlace(text, t = {}) {
  const s = String(text || '').replace(/["“”„«»`]/g, ' ').replace(/[?!]+\s*$/, '').replace(/\s+/g, ' ').trim(), out = [], put = (id, value, score = 16.4) => out.push({ id, value, score }), host = hostIn(t);
  const svc = DOWN.exec(s); if (svc) put('exact-status', STATUS[(svc[1] || svc[2] || svc[3]).toLowerCase()]);
  const crate = WANTS.test(s) || /\bcrates\.io\b/i.test(s) ? named(CRATE, s) : ''; if (crate) put('exact-crate', crate);
  const img = WANTS.test(s) ? named(IMAGE, s) : ''; if (img) put('exact-docker', img.includes('/') ? img : `library/${img}`);
  const doi = DOI.exec(s)?.[1]; if (doi) put('exact-doi', doi.split('/').map(ENC).join('/'));
  const repo = REPO.exec(s.replace(/https?:\/\/(?:www\.)?github\.com\//gi, ''))?.[1]; if (repo && !/\.(?:com|org|net|io|dev|de)\//i.test(`${repo}/`.replace(/^([^/]*)\/.*/, '$1/')) && RELEASE.test(s)) put('exact-release', repo.replace(/\.git$/, ''));
  if (host) { const d = DNS.exec(s); if (d) { const k = (d[1] || d[2] || '').toLowerCase().replace(/\s/g, ''), type = /^(?:spf|dmarc|txt)$/.test(k) ? 'TXT' : /^nameservers?$/.test(k) ? 'NS' : /^dns$/.test(k) ? 'A' : k.toUpperCase(); put('exact-dns', `name=${k === 'dmarc' ? '_dmarc.' : ''}${host}&type=${type}`); } else if (OWNED.test(s)) put('exact-domain', host); else if (ARCHIVED.test(s)) put('exact-archive', ENC(t.urls?.[0] || host)); }
  if (QUAKE.test(s) && (/(?<![\p{L}])(?:today|now|latest|recent|current|last|this|heute|aktuelle?|letzte[nr]?|live)(?![\p{L}])/iu.test(s) || s.split(' ').length < 3)) put('exact-quakes', /\b(?:week|days|woche)\b/i.test(s) ? '4.5_week' : '4.5_day');
  if (TRIAL.test(s)) { const about = s.replace(TRIAL, ' ').replace(/(?<![\p{L}])(?:find|list|search|show|on|of|for|about|in|with|the|a|recruiting|current|ongoing|zu|über|für|bei)(?![\p{L}])/giu, ' ').replace(/\s+/g, ' ').trim(); if (about.length > 2) put('exact-trials', ENC(about)); }
  const api = OPENAPI.exec(s), who = (api?.[1] || api?.[2] || '').toLowerCase().replace(/\.$/, ''); if (who && !NONAME.has(who) && !/^(?:api|apis|rest|web|free|open|public|format|standard)$/.test(who)) put('exact-openapi', /\./.test(who) ? who : `${who}.com`);
  const drug = DRUG.exec(s)?.[1]; if (drug && !/^(?:vaccines?|medication|medicine|drugs?|taking|using|being|having|treatment|therapy)$/i.test(drug)) put('exact-druglabel', ENC(drug.toLowerCase()));
  const l = LICENCE.exec(s); if (l && !/^(?:package|library|module|the|a)$/i.test(l[2])) { const py = /^(?:pypi|python)$/i.test(l[1] || ''); if (/^[A-Za-z0-9][A-Za-z0-9-]*\/[\w.-]+$/.test(l[2])) put('exact-github', l[2]); else if (l[1] || /\b(?:npm|pypi|package|library|module)\b/i.test(s)) put(py ? 'exact-pypi' : 'exact-npm', l[2].toLowerCase()); }
  return out;
}
