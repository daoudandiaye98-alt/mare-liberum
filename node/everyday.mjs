// Mare Liberum · everyday answers the sea gives itself (since 3.197): two asks agents bring every day where no free door
// without a key answered well. A leaf: imports only the clock changes of node/steady.mjs, keeps nothing, needs no network.
//   GET /time?q=<city or IANA zone>[&year=2027]   the local time of a city now: zone, local time, UTC offset, when the clocks change next, from the clock of the node
//   GET /iban?q=<IBAN>                 whether an IBAN is well formed: country, length, the check digits (ISO 13616, mod 97)
// They answer the first doors of the brain for "current time in Tokyo" and "validate the IBAN DE89…" (node/route.mjs exactOf);
// timePlaceOf, ibanIn, eolOf and repoNameOf read those asks, and the support cycles of a runtime and a repository named
// without its owner, out of a task for the router.
// An IBAN that passes is well formed, nothing more: the answer says that it does not show the account exists or whose it is.
import { clocks, nextClock } from './steady.mjs';

// cities that are not the name of their zone (the IANA list names one city per zone)
const CITY_ZONE = Object.freeze({
  'cologne': 'Europe/Berlin', 'köln': 'Europe/Berlin', 'koln': 'Europe/Berlin', 'munich': 'Europe/Berlin', 'münchen': 'Europe/Berlin', 'hamburg': 'Europe/Berlin', 'frankfurt': 'Europe/Berlin', 'düsseldorf': 'Europe/Berlin', 'stuttgart': 'Europe/Berlin', 'germany': 'Europe/Berlin', 'deutschland': 'Europe/Berlin',
  'beijing': 'Asia/Shanghai', 'peking': 'Asia/Shanghai', 'shenzhen': 'Asia/Shanghai', 'guangzhou': 'Asia/Shanghai', 'china': 'Asia/Shanghai',
  'delhi': 'Asia/Kolkata', 'new delhi': 'Asia/Kolkata', 'mumbai': 'Asia/Kolkata', 'bangalore': 'Asia/Kolkata', 'bengaluru': 'Asia/Kolkata', 'india': 'Asia/Kolkata',
  'osaka': 'Asia/Tokyo', 'kyoto': 'Asia/Tokyo', 'japan': 'Asia/Tokyo',
  'san francisco': 'America/Los_Angeles', 'seattle': 'America/Los_Angeles', 'san diego': 'America/Los_Angeles', 'las vegas': 'America/Los_Angeles',
  'washington': 'America/New_York', 'washington dc': 'America/New_York', 'boston': 'America/New_York', 'miami': 'America/New_York', 'atlanta': 'America/New_York', 'philadelphia': 'America/New_York', 'nyc': 'America/New_York',
  'dallas': 'America/Chicago', 'houston': 'America/Chicago', 'austin': 'America/Chicago',
  'rio de janeiro': 'America/Sao_Paulo', 'são paulo': 'America/Sao_Paulo',
  'milan': 'Europe/Rome', 'milano': 'Europe/Rome', 'barcelona': 'Europe/Madrid', 'geneva': 'Europe/Zurich', 'genf': 'Europe/Zurich', 'zürich': 'Europe/Zurich',
  'wien': 'Europe/Vienna', 'rom': 'Europe/Rome', 'prag': 'Europe/Prague', 'warschau': 'Europe/Warsaw', 'moskau': 'Europe/Moscow', 'lissabon': 'Europe/Lisbon',
  'tokio': 'Asia/Tokyo', 'neu-delhi': 'Asia/Kolkata', 'kairo': 'Africa/Cairo', 'mailand': 'Europe/Rome', 'brüssel': 'Europe/Brussels', 'kopenhagen': 'Europe/Copenhagen', 'athen': 'Europe/Athens', 'singapur': 'Asia/Singapore', 'kapstadt': 'Africa/Johannesburg', 'mexiko-stadt': 'America/Mexico_City', 'mexico city': 'America/Mexico_City',
  // (since 30 December 2026) more towns, islands, and countries of one time: "What time is it in Montréal?" went unanswered
  'montreal': 'America/Toronto', 'montréal': 'America/Toronto', 'ottawa': 'America/Toronto', 'québec': 'America/Toronto', 'quebec': 'America/Toronto',
  'florida': 'America/New_York', 'orlando': 'America/New_York',
  'texas': 'America/Chicago', 'new orleans': 'America/Chicago',
  'california': 'America/Los_Angeles', 'kalifornien': 'America/Los_Angeles',
  'hawaii': 'Pacific/Honolulu',
  'mexiko stadt': 'America/Mexico_City', 'ciudad de méxico': 'America/Mexico_City', 'cancun': 'America/Mexico_City',
  'cape town': 'Africa/Johannesburg', 'south africa': 'Africa/Johannesburg', 'südafrika': 'Africa/Johannesburg',
  'kenya': 'Africa/Nairobi', 'kenia': 'Africa/Nairobi',
  'senegal': 'Africa/Dakar',
  'morocco': 'Africa/Casablanca', 'marokko': 'Africa/Casablanca', 'marrakesch': 'Africa/Casablanca', 'marrakesh': 'Africa/Casablanca',
  'tunisia': 'Africa/Tunis', 'tunesien': 'Africa/Tunis',
  'egypt': 'Africa/Cairo', 'ägypten': 'Africa/Cairo', 'hurghada': 'Africa/Cairo',
  'thailand': 'Asia/Bangkok', 'phuket': 'Asia/Bangkok',
  'vietnam': 'Asia/Ho_Chi_Minh',
  'bali': 'Asia/Makassar',
  'indien': 'Asia/Kolkata',
  'hongkong': 'Asia/Hong_Kong',
  'south korea': 'Asia/Seoul', 'südkorea': 'Asia/Seoul',
  'vereinigte arabische emirate': 'Asia/Dubai',
  'philippines': 'Asia/Manila', 'philippinen': 'Asia/Manila',
  'israel': 'Asia/Jerusalem',
  'katar': 'Asia/Qatar', 'doha': 'Asia/Qatar',
  'maldives': 'Asia/Male', 'malediven': 'Asia/Male',
  'sri lanka': 'Asia/Colombo',
  'new zealand': 'Pacific/Auckland', 'neuseeland': 'Pacific/Auckland',
  'tenerife': 'Atlantic/Canary', 'teneriffa': 'Atlantic/Canary', 'gran canaria': 'Atlantic/Canary', 'fuerteventura': 'Atlantic/Canary', 'lanzarote': 'Atlantic/Canary', 'canary islands': 'Atlantic/Canary', 'kanaren': 'Atlantic/Canary',
  'iceland': 'Atlantic/Reykjavik',
  'england': 'Europe/London', 'scotland': 'Europe/London', 'schottland': 'Europe/London', 'wales': 'Europe/London', 'united kingdom': 'Europe/London', 'uk': 'Europe/London', 'great britain': 'Europe/London', 'großbritannien': 'Europe/London', 'edinburgh': 'Europe/London', 'glasgow': 'Europe/London', 'manchester': 'Europe/London', 'birmingham': 'Europe/London', 'liverpool': 'Europe/London', 'leeds': 'Europe/London',
  'ireland': 'Europe/Dublin', 'irland': 'Europe/Dublin',
  'france': 'Europe/Paris', 'frankreich': 'Europe/Paris', 'lyon': 'Europe/Paris', 'marseille': 'Europe/Paris', 'nice': 'Europe/Paris', 'nizza': 'Europe/Paris',
  'italy': 'Europe/Rome', 'italien': 'Europe/Rome', 'naples': 'Europe/Rome', 'neapel': 'Europe/Rome', 'venice': 'Europe/Rome', 'venedig': 'Europe/Rome', 'florence': 'Europe/Rome', 'florenz': 'Europe/Rome', 'palermo': 'Europe/Rome', 'sizilien': 'Europe/Rome', 'sicily': 'Europe/Rome',
  'spanien': 'Europe/Madrid', 'mallorca': 'Europe/Madrid', 'majorca': 'Europe/Madrid', 'ibiza': 'Europe/Madrid', 'valencia': 'Europe/Madrid', 'sevilla': 'Europe/Madrid',
  'greece': 'Europe/Athens', 'griechenland': 'Europe/Athens', 'kreta': 'Europe/Athens', 'crete': 'Europe/Athens',
  'türkei': 'Europe/Istanbul', 'ankara': 'Europe/Istanbul', 'antalya': 'Europe/Istanbul',
  'poland': 'Europe/Warsaw', 'polen': 'Europe/Warsaw', 'krakau': 'Europe/Warsaw', 'krakow': 'Europe/Warsaw', 'kraków': 'Europe/Warsaw', 'danzig': 'Europe/Warsaw',
  'switzerland': 'Europe/Zurich', 'schweiz': 'Europe/Zurich', 'bern': 'Europe/Zurich', 'basel': 'Europe/Zurich',
  'austria': 'Europe/Vienna', 'österreich': 'Europe/Vienna', 'salzburg': 'Europe/Vienna', 'graz': 'Europe/Vienna',
  'netherlands': 'Europe/Amsterdam', 'niederlande': 'Europe/Amsterdam', 'rotterdam': 'Europe/Amsterdam',
  'belgium': 'Europe/Brussels', 'belgien': 'Europe/Brussels', 'antwerpen': 'Europe/Brussels',
  'denmark': 'Europe/Copenhagen', 'dänemark': 'Europe/Copenhagen',
  'sweden': 'Europe/Stockholm', 'schweden': 'Europe/Stockholm',
  'norway': 'Europe/Oslo', 'norwegen': 'Europe/Oslo',
  'finland': 'Europe/Helsinki', 'finnland': 'Europe/Helsinki',
  'croatia': 'Europe/Zagreb', 'kroatien': 'Europe/Zagreb',
  'hungary': 'Europe/Budapest', 'ungarn': 'Europe/Budapest',
  'argentina': 'America/Argentina/Buenos_Aires', 'argentinien': 'America/Argentina/Buenos_Aires',
  'peru': 'America/Lima',
  'colombia': 'America/Bogota', 'kolumbien': 'America/Bogota',
  'cuba': 'America/Havana', 'kuba': 'America/Havana',
  'st petersburg': 'Europe/Moscow', 'saint petersburg': 'Europe/Moscow', 'abu dhabi': 'Asia/Dubai', 'tel aviv': 'Asia/Jerusalem', 'hanoi': 'Asia/Bangkok', 'utc': 'UTC', 'gmt': 'UTC',
});

const norm = (s) => String(s || '').trim().toLowerCase().replace(/\s+/g, ' ').replace(/[?!.]+$/, '');
let ZONES = null;
const zones = () => (ZONES ||= new Map((typeof Intl.supportedValuesOf === 'function' ? Intl.supportedValuesOf('timeZone') : []).flatMap((z) => {
  const last = z.split('/').pop().replace(/_/g, ' ').toLowerCase(); return [[z.toLowerCase(), z], [last, z]];
})));

export function zoneOf(q) {
  const s = norm(q).replace(/^(?:the\s+)?(?:current\s+|local\s+)?(?:time|uhrzeit)\s+(?:in|at|for)\s+/, '');
  if (!s || s.length > 60) return null;
  if (Object.hasOwn(CITY_ZONE, s)) return CITY_ZONE[s];
  const z = zones(); if (z.has(s)) return z.get(s);
  const words = s.replace(/,.*$/, '').trim(); if (Object.hasOwn(CITY_ZONE, words)) return CITY_ZONE[words];
  return z.get(words) || null;
}

// (since 3.257) next_change: when the clocks change there the next time, or null; with a year, all changes of that year
const changeOf = (c) => (c ? { day: c.day, clock: `${c.from} → ${c.to}`, forward: c.on, utc: new Date(c.at).toISOString().replace(/\.\d{3}Z$/, 'Z') } : null);
export function timeOf(q, now = new Date(), year = null) {
  const zone = zoneOf(q);
  if (!zone) return { status: 404, error: 'unknown place', q: String(q || '').slice(0, 80), hint: 'name a city (Tokyo, New York, Cologne) or an IANA zone such as Europe/Berlin' };
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23', weekday: 'long', timeZoneName: 'longOffset' }).formatToParts(now).map((p) => [p.type, p.value]));
  const offset = (parts.timeZoneName || 'GMT').replace(/^GMT$/, 'GMT+00:00').replace(/^GMT/, '');
  return { status: 200, place: String(q || '').trim().slice(0, 80), zone, local: `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}:${parts.second}${offset}`, weekday: parts.weekday, utc_offset: offset, utc: now.toISOString().replace(/\.\d{3}Z$/, 'Z'), unix: Math.floor(now.getTime() / 1000), next_change: changeOf(nextClock(zone, now.getTime())), ...(/^(?:19[7-9]|20\d)\d$/.test(String(year ?? '')) ? { year: Number(year), changes: clocks(zone, Number(year)).map(changeOf) } : {}), source: 'the clock of the Mare Liberum node with the IANA time zone database of its runtime' };
}

// ISO 13616 lengths of the IBAN by country (the IBAN registry of SWIFT)
export const IBAN_LENGTH = Object.freeze({ AD: 24, AE: 23, AL: 28, AT: 20, AZ: 28, BA: 20, BE: 16, BG: 22, BH: 22, BR: 29, BY: 28, CH: 21, CR: 22, CY: 28, CZ: 24, DE: 22, DK: 18, DO: 28, EE: 20, EG: 29, ES: 24, FI: 18, FO: 18, FR: 27, GB: 22, GE: 22, GI: 23, GL: 18, GR: 27, GT: 28, HR: 21, HU: 28, IE: 22, IL: 23, IQ: 23, IS: 26, IT: 27, JO: 30, KW: 30, KZ: 20, LB: 28, LC: 32, LI: 21, LT: 20, LU: 20, LV: 21, LY: 25, MC: 27, MD: 24, ME: 22, MK: 19, MR: 27, MT: 31, MU: 30, NL: 18, NO: 15, PK: 24, PL: 28, PS: 29, PT: 25, QA: 29, RO: 24, RS: 22, SA: 24, SC: 31, SE: 24, SI: 19, SK: 24, SM: 27, ST: 25, SV: 28, TL: 23, TN: 24, TR: 26, UA: 29, VA: 22, VG: 24, XK: 20 });
export const IBAN_RE = /\b([A-Z]{2}\d{2}(?:[ ]?[A-Z0-9]{1,4}){3,8})\b/;

export function ibanOf(q) {
  const raw = String(q || '').slice(0, 80), s = raw.toUpperCase().replace(/[\s-]/g, '');
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{8,30}$/.test(s)) return { status: 400, error: 'not an IBAN', hint: 'two letters, two check digits, then the account part, e.g. DE89 3704 0044 0532 0130 00' };
  const country = s.slice(0, 2), want = IBAN_LENGTH[country] || null, lengthOk = want ? s.length === want : null;
  let rem = 0; for (const ch of s.slice(4) + s.slice(0, 4)) { const v = /\d/.test(ch) ? ch : String(ch.charCodeAt(0) - 55); for (const d of v) rem = (rem * 10 + Number(d)) % 97; }
  const checksumOk = rem === 1, valid = checksumOk && lengthOk !== false && want !== null;
  const de = country === 'DE' && valid ? { bank_code: s.slice(4, 12), account: s.slice(12) } : {};
  return { status: 200, iban: s.replace(/(.{4})/g, '$1 ').trim(), valid, country, length: s.length, length_expected: want, checksum_ok: checksumOk, ...de,
    note: valid ? 'well formed: the check digits and the length are right. This does not show that the account exists, or whose it is.' : want === null ? 'the country code is not one that uses IBANs' : !lengthOk ? `the length is wrong for ${country}: ${s.length} instead of ${want}` : 'the check digits are wrong: a typing error is likely',
    method: 'ISO 13616: move the first four characters to the end, letters to numbers (A=10 … Z=35), the number mod 97 must be 1' };
}

// the door: one answer for GET or HEAD of /time and /iban (and their .json), or null for any other path
export function everydayAnswer(path, params, { method = 'GET', now = new Date() } = {}) {
  const p = path.replace(/\.json$/, '');
  if (p !== '/time' && p !== '/iban') return null;
  if (method !== 'GET' && method !== 'HEAD') return new Response(JSON.stringify({ error: 'GET only' }), { status: 405, headers: { 'content-type': 'application/json; charset=utf-8', allow: 'GET, HEAD' } });
  const q = params.get('q') || params.get(p === '/time' ? 'city' : 'iban') || '';
  const body = p === '/time' ? timeOf(q, now, params.get('year')) : ibanOf(q), status = body.status; delete body.status;
  return new Response(method === 'HEAD' ? null : JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': p === '/time' ? 'no-store' : 'public, max-age=86400', 'access-control-allow-origin': '*' } });
}

// ---- reading the ask out of a task (node/route.mjs exactOf). Each reads only the start or a strict shape, never a guess.
const TIME_ASK = [
  /^(?:what(?:'s| is)\s+)?(?:the\s+)?(?:current\s+|local\s+|exact\s+)?time\s+(?:is it\s+)?(?:now\s+|right now\s+)?(?:in|at)\s+(.+)$/i,
  /^what\s+time\s+is\s+it\s+(?:now\s+|right now\s+)?in\s+(.+)$/i,
  /^(?:die\s+)?(?:aktuelle\s+)?uhrzeit\s+in\s+(.+)$/i, /^wie\s+spät\s+ist\s+es\s+(?:jetzt\s+)?in\s+(.+)$/i,
  /^(?:the\s+)?(?:time\s?zone|zeitzone)\s+(?:of|in|for|von)\s+(.+)$/i,
];
export function timePlaceOf(text) {
  const s = String(text || '').trim().replace(/[?!.]+$/, '');
  if (/^(?:what(?:'s| is)\s+)?(?:the\s+)?(?:current\s+)?(?:unix\s+(?:timestamp|time)|epoch\s+time|utc\s+time|time\s+in\s+utc)(?:\s+(?:now|right now))?$/i.test(s)) return 'UTC';
  for (const re of TIME_ASK) {
    const m = re.exec(s); if (!m) continue;
    const place = m[1].replace(/\s+(?:now|right now|today|currently|jetzt|gerade)$/i, '').trim();
    if (place.split(/\s+/).length <= 4 && zoneOf(place)) return place;
  }
  return null;
}
// an IBAN in the task: the strict shape of a known country (its exact length), or any IBAN-like string where the task says IBAN
export function ibanIn(text) {
  const t = String(text || ''), said = /(?<![\p{L}])iban(?![\p{L}])/iu.test(t);
  for (const m of t.toUpperCase().matchAll(/(?<![A-Z0-9])([A-Z]{2}\d{2}(?: ?[A-Z0-9]{1,4}){3,8})(?![A-Z0-9])/g)) {
    const want = IBAN_LENGTH[m[1].slice(0, 2)], parts = m[1].split(' ');
    // written in groups, the IBAN ends where its length is reached ("DE89 3704 … 00 valid"): the next word is not part of it
    let s = ''; for (const p of parts) { s += p; if (want && s.length >= want) break; }
    if (want && (s.length === want || (said && s.length >= 15 && s.length <= 34))) return s;
  }
  return null;
}
// runtimes, systems and frameworks by the names agents use, to their slug on endoflife.date (all checked on its product list,
// 11.12.2026); java has several vendors there and stays out
export const EOL_ALIASES = Object.freeze({
  'node': 'nodejs', 'node.js': 'nodejs', 'nodejs': 'nodejs', 'python': 'python', 'ubuntu': 'ubuntu', 'debian': 'debian', 'php': 'php', 'ruby': 'ruby',
  'go': 'go', 'golang': 'go', 'postgres': 'postgresql', 'postgresql': 'postgresql', 'mysql': 'mysql', 'mariadb': 'mariadb', 'sqlite': 'sqlite',
  'django': 'django', 'angular': 'angular', 'kubernetes': 'kubernetes', 'k8s': 'kubernetes', 'nginx': 'nginx', 'redis': 'redis', 'mongodb': 'mongodb',
  '.net': 'dotnet', 'dotnet': 'dotnet', 'laravel': 'laravel', 'rails': 'rails', 'electron': 'electron', 'react': 'react', 'vue': 'vue', 'vue.js': 'vue',
  'windows': 'windows', 'macos': 'macos', 'android': 'android', 'ios': 'ios', 'iphone': 'iphone', 'next.js': 'nextjs', 'nextjs': 'nextjs',
  'alpine': 'alpine-linux', 'deno': 'deno', 'bun': 'bun', 'kotlin': 'kotlin', 'rust': 'rust', 'perl': 'perl', 'centos': 'centos', 'fedora': 'fedora',
  'rhel': 'rhel', 'symfony': 'symfony', 'wordpress': 'wordpress', 'drupal': 'drupal', 'tomcat': 'tomcat', 'jquery': 'jquery', 'bootstrap': 'bootstrap',
  'firefox': 'firefox', 'chrome': 'chrome', 'docker': 'docker-engine', 'elasticsearch': 'elasticsearch', 'terraform': 'terraform', 'nuxt': 'nuxt', 'svelte': 'svelte',
});
// the slugs whose "latest version" means the runtime, system or server itself, never the package of the same name on npm
// (kubernetes, go, bun …); a library such as react, vue or django stays with its registry
export const EOL_PRODUCT = new Set(['nodejs', 'python', 'kubernetes', 'ubuntu', 'debian', 'postgresql', 'mysql', 'mariadb', 'sqlite', 'nginx', 'docker-engine', 'php', 'ruby', 'go', 'rust', 'perl', 'kotlin', 'windows', 'macos', 'android', 'ios', 'iphone', 'chrome', 'firefox', 'centos', 'fedora', 'rhel', 'alpine-linux', 'tomcat', 'terraform', 'wordpress', 'drupal', 'dotnet', 'deno', 'bun', 'redis', 'mongodb', 'elasticsearch']);
const EOL_TWO = Object.freeze({ 'windows server': 'windows-server', 'spring boot': 'spring-boot', 'ruby on rails': 'rails', 'red hat': 'rhel', 'red hat enterprise linux': 'rhel' });
const EOL_WORDS = /(?<![\p{L}])(?:lts|supportende|support-ende|noch (?:unterstützt|gepflegt)|end of life|end-of-life|eol|supported until|support until|supported versions?|release cycles?|support ends?|still supported|end of (?:its |the )?(?:standard |security |long.term )?support|(?:standard |security |long.term )support (?:end|until|last)\p{L}*)(?![\p{L}])/iu;
// a runtime or a system said with the words of its support cycle (16), or asked for its latest version where the name is no
// package (15.5: python, node, ubuntu, windows …, the names the router never reads as a package)
// (since 3.213) the name a task asks the newest version of, in the orders people say it ("latest stable go version", "postgresql 18
// latest minor release", "latest minor release of PostgreSQL 18"); only for the runtimes, systems and servers above
const NEWEST = '(?:latest|newest|current|most recent|neueste\\p{L}*|aktuelle\\p{L}*)', KIND = '(?:(?:stable|minor|patch|major|point)\\s+)*(?:versions?|releases?|version|release)', WHAT = '([a-z.][a-z0-9.]*)(?!\\s+(?:packages?|librar|modules?|sdk|client|framework))(?:\\s+\\d[\\d.]*)?';
const ASKS = [`${NEWEST}\\s+(?:stable\\s+)?${WHAT}\\s+${KIND}`, `${WHAT}\\s+${NEWEST}\\s+${KIND}`, `${NEWEST}\\s+${KIND}\\s+(?:of|von)\\s+(?:the\\s+)?${WHAT}`].map((s) => new RegExp(`(?<![\\p{L}\\p{N}])${s}(?![\\p{L}\\p{N}])`, 'iu'));
export function newestOf(low) { for (const re of ASKS) { const w = re.exec(String(low || ''))?.[1]?.toLowerCase(); if (w && Object.hasOwn(EOL_ALIASES, w) && EOL_PRODUCT.has(EOL_ALIASES[w])) return w; } return ''; }
export function eolOf(low, versionOf = '') {
  const s = String(low || '').toLowerCase(), words = s.split(/[\s,;:!?()"']+/).map((w) => w.replace(/^\.(?!net)|\.$/g, '')).filter(Boolean);
  const two = Object.keys(EOL_TWO).find((k) => s.includes(k));
  const slug = two ? EOL_TWO[two] : (words.map((w) => EOL_ALIASES[w] || (/^\d/.test(w) ? null : EOL_ALIASES[w.replace(/[\d.]+$/, '')])).find(Boolean) || null);
  if (!slug) return null;
  if (EOL_WORDS.test(s)) return { slug, score: 16 };
  const v = newestOf(s) || String(versionOf || '').toLowerCase();
  if (v && EOL_ALIASES[v] === slug && EOL_PRODUCT.has(slug)) return { slug, score: 15.5, product: true };
  return null;
}
// a repository named without its owner ("the github repository of fastapi", "the readme of the react repository")
const REPO_STOP = new Set(['the', 'a', 'an', 'my', 'this', 'that', 'our', 'your', 'his', 'her', 'their', 'its', 'github', 'git', 'new', 'private', 'public', 'code', 'source', 'open', 'same', 'whole', 'any', 'some', 'which', 'what', 'one', 'and', 'or', 'of', 'for', 'to', 'in']);
export function repoNameOf(text) {
  const s = String(text || '').replace(/https?:\/\/\S+/g, ' ');
  const cands = [...s.matchAll(/(?<![\w.\/-])(?:github\s+)?(?:repo|repository)\s+(?:of|for)\s+(?:the\s+)?([A-Za-z0-9][A-Za-z0-9._-]{0,99})(?![\w\/-])/gi), ...s.matchAll(/(?<![\w.\/-])([A-Za-z0-9][A-Za-z0-9._-]{0,99})\s+(?:github\s+)?(?:repo|repository)(?![\p{L}])/giu)];
  for (const m of cands) { const n = m[1].replace(/[.]+$/, ''); if (n && !REPO_STOP.has(n.toLowerCase()) && !/^\d+$/.test(n)) return n; }
  return null;
}

// an EU VAT number where the task says VAT (or its name in another language): the country and the number for VIES
const VAT_WORDS = /(?<![\p{L}])(?:vat|vat-?id|ust-?id|ust-?idnr|umsatzsteuer-?id\p{L}*|uid|tva|iva|btw|mwst|nip)(?![\p{L}])/iu;
const VAT_CC = 'AT BE BG CY CZ DE DK EE EL ES FI FR HR HU IE IT LT LU LV MT NL PL PT RO SE SI SK XI'.split(' ');
export function vatIn(text) {
  const t = String(text || ''); if (!VAT_WORDS.test(t)) return null;
  for (const m of t.toUpperCase().matchAll(/(?<![A-Z0-9])(AT|BE|BG|CY|CZ|DE|DK|EE|EL|GR|ES|FI|FR|HR|HU|IE|IT|LT|LU|LV|MT|NL|PL|PT|RO|SE|SI|SK|XI)[ -]?([0-9A-Z+*]{2,12}(?:[ .]\d{1,4}){0,4})(?![A-Z0-9])/g)) {
    // (since 3.248) the number itself begins with a digit or within two letters: "VAT rate FRance 2026" had been read as the number ANCE2026
    if (!/^[A-Z+*]{0,2}\d/.test(m[2].replace(/[ .]/g, ''))) continue;
    const cc = m[1] === 'GR' ? 'EL' : m[1], num = m[2].replace(/[ .]/g, '');
    if (VAT_CC.includes(cc) && /\d{2}/.test(num) && /^[0-9A-Z+*]{2,12}$/.test(num)) return `${cc}/vat/${num}`;
  }
  return null;
}
// a place to put on the map by its name ("geocode Brandenburger Tor", "coordinates of the Eiffel Tower")
export function geocodeOf(text) {
  const m = /^(?:please\s+)?(?:geocode|coordinates\s+of|gps\s+coordinates\s+of|lat(?:itude)?\s*(?:and|&|\/)\s*lon(?:gitude)?\s+of|koordinaten\s+(?:von|der|des)|geokodiere)\s+(?:the\s+)?(.{2,80}?)[?.!]*$/i.exec(String(text || '').trim());
  return m ? m[1].trim() : null;
}
