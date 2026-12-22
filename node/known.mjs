// Mare Liberum · the book of known answers (since 3.250, orders OMEGA-01, G-01 and G-02). Until 3.249 the shared brain knew ways, never answers: who
// asked for the population of Nigeria for the thousandth time was sent to the World Bank for the thousandth time. Here stand the answers themselves,
// each with the source that was read, the time, and the day it stops being good. Three doors read this one book:
//   /brain?q=…&fmt=result     the answer beside the pathways, with what kind of hit it is (reuse, below)
//   /brain/quiet/<2 to 8 hex> the same without the sea hearing the question (node/quiet.mjs)
//   /offline/…                the whole book as one signed file, for no call at all (node/bottle.mjs)
// A row is one fact or one way:
//   id    what it is about, always the same ("wb:NG:SP.POP.TOTL")        for   the task in plain words, so that who finds it by a key sees whether it is his
//   a     the answer, or nothing where it moves every day (a version): then at and f are the way    at, f   the address that holds it, and the field in it
//   src   which source of the tables said so    until   the day from which it is called stale    also   what another witness says, when the two do not agree
// The five words of a hit (OMEGA-01), and none of them is a guess:
//   exact_hit     the key of the task is the key of a row that is still good
//   stale         the same, but its day is over: the answer is given with its age, never as fresh, and never thrown away
//   conflicting   two witnesses say different things: both are given, the sea chooses none
//   partial_hit   no row, but a way that agents confirmed or a door made for this kind of task
//   miss          nothing
// A key that would lead to two rows leads to none (ambiguous): no answer is better than one of two.
import { readFileSync, writeFileSync, renameSync, mkdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { keyOf, keyOfWords, wordsOf } from './quietkey.mjs';
import { breathe, slowly, spent } from './wordix.mjs';
import { STATUS } from './facts.mjs';
import { EOL_ALIASES, EOL_PRODUCT } from './everyday.mjs';
import { readKnown, FIGURES, HOLIDAY_LANDS } from './knownread.mjs';

export const KNOWN = Object.freeze({ file: 'config/known/tables.json', days: { figure: 180, countries: 180, eol: 30, http: 365, vat: 30, way: 45 }, everyMs: 7 * 864e5, live: 4000, liveMs: 600_000, words: 14 });
const plus = (iso, days) => new Date(Date.parse(iso) + days * 864e5).toISOString().slice(0, 10), group = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
const nice = (v, u) => (u === '%' ? `${Math.round(v * 100) / 100} %` : u === 'years' ? `${Math.round(v * 10) / 10} years` : `${Math.abs(v) >= 1000 ? group(Math.round(v)) : Math.round(v * 100) / 100}${u ? ` ${u}` : ''}`);
const plain = (s) => String(s).normalize('NFKD').replace(/\p{M}/gu, '').replace(/ß/g, 'ss'), umlaut = (s) => s.replace(/[äöüÄÖÜß]/g, (c) => ({ ä: 'ae', ö: 'oe', ü: 'ue', Ä: 'Ae', Ö: 'Oe', Ü: 'Ue', ß: 'ss' })[c]);
// how a word beyond ASCII is written: as it stands, with a small first letter, without its marks, with ae for ä. ASCII words have one form
const forms = (s) => (/[^\x00-\x7f]/.test(s) ? [...new Set([s, s.toLowerCase(), plain(s), umlaut(s)])] : [s]);

// ---------------------------------------------------------------- the wordings, by language: a German word stands beside the German name of a country, never beside the French.
// Small words are left out, the rule drops them (node/quietkey.mjs). class → [unit, { en, de, fr, es }]
const SAYS = {
  'SP.POP.TOTL': ['people', { en: 'population|total population|population size|people|number people|how many people live|inhabitants|number inhabitants|people there|people living|people living in there|populous|population figure|total population figure|size population|total number people', de: 'bevölkerung|einwohner|einwohnerzahl|einwohneranzahl|anzahl einwohner|bevölkerungszahl|menschen leben|menschen wohnen|leute leben|leute wohnen|menschen|groß bevölkerung|größe bevölkerung|gesamtbevölkerung', fr: 'population|population totale|habitants|nombre habitants|d habitants', es: 'población|población total|habitantes|número habitantes|personas viven' }],
  'NY.GDP.MKTP.CD': ['USD', { en: 'gdp|gdp usd|gdp dollars|total gdp|nominal gdp|gross domestic product|gdp us dollars|gdp billion|economic output', de: 'bip|bruttoinlandsprodukt|gdp|höhe bruttoinlandsprodukt', fr: 'pib|produit intérieur brut', es: 'pib|producto interior bruto|producto interno bruto' }],
  'NY.GDP.PCAP.CD': ['USD', { en: 'gdp per capita|gdp per person|gdp per head|gdp capita|gdp per capita usd|gross domestic product per capita', de: 'bip pro kopf|bip pro einwohner|bruttoinlandsprodukt pro kopf', fr: 'pib par habitant', es: 'pib per cápita|pib por habitante' }],
  'SP.DYN.LE00.IN': ['years', { en: 'life expectancy|average life expectancy|life expectancy birth|long people live|long people live average|average lifespan|lifespan', de: 'lebenserwartung|durchschnittliche lebenserwartung', fr: 'espérance vie', es: 'esperanza vida' }],
  'FP.CPI.TOTL.ZG': ['%', { en: 'inflation|inflation rate|price inflation|consumer price inflation|cpi inflation', de: 'inflation|inflationsrate|jährliche inflation', fr: 'inflation|taux inflation|taux d inflation', es: 'inflación|tasa inflación' }],
  'SL.UEM.TOTL.ZS': ['%', { en: 'unemployment|unemployment rate|unemployment figures|jobless rate', de: 'arbeitslosenquote|arbeitslosigkeit|arbeitslosenrate', fr: 'chômage|taux chômage', es: 'desempleo|tasa desempleo|paro' }],
  'AG.LND.TOTL.K2': ['km²', { en: 'land area|area|surface area|size|how big|how large|area km2|area square kilometers|square kilometers|square kilometres|size square kilometers|big square kilometers|land area square kilometers', de: 'fläche|größe|wie groß|landfläche|fläche quadratkilometer|fläche quadratkilometern|fläche km2', fr: 'superficie|surface', es: 'superficie|área' }],
  'EN.GHG.CO2.MT.CE.AR5': ['Mt CO2e', { en: 'co2 emissions|total co2 emissions|annual co2 emissions|carbon emissions|carbon dioxide emissions|co2 emission|co2 emit|co2 emitted|co2 output', de: 'co2-emissionen|co2-ausstoß|co2 emissionen|co2 ausstoß', fr: 'émissions co2', es: 'emisiones co2' }],
  capital: ['', { en: 'capital|capital city|name capital', de: 'hauptstadt|name hauptstadt', fr: 'capitale', es: 'capital|ciudad capital' }],
  iso: ['', { en: 'iso code|iso country code|iso 3166 code|iso 3166|iso 3166 alpha-2 code|iso 3166 alpha-2|iso 3166-1 alpha-2|iso 3166-1 alpha-2 code|iso 3166 country code|iso 3166 alpha-3 code|two letter country code|two letter iso code|2 letter country code|alpha-2 country code|alpha-3 country code|three letter iso code|alpha-2 code|iso alpha-2|three letter country code|alpha-3 code|iso alpha-3', de: 'iso code|iso-code|iso-ländercode|iso ländercode', fr: 'code iso', es: 'código iso' }],
  vat: ['%', { en: 'vat|vat rate|vat rates|standard vat rate|standard vat|vat percentage|vat charge|how high vat|value added tax|value added tax rate|value added tax percentage', de: 'mehrwertsteuer|mehrwertsteuersatz|mehrwertsteuersätze|mwst|mwst satz|mwst-satz|umsatzsteuer|umsatzsteuersatz', fr: 'tva|taux tva', es: 'iva|tipo iva|tasa iva' }],
  holidays: ['', { en: 'public holidays|holidays|bank holidays|national holidays|list public holidays|dates public holidays|legal holidays|federal holidays|when public holidays|when holidays|when bank holidays|when federal holidays|which days public holidays|holiday calendar|public holiday calendar', de: 'feiertage|gesetzliche feiertage|liste feiertage|feiertag|bundesweite feiertage', fr: 'jours fériés|liste jours fériés', es: 'días festivos|festivos' }],
  eol: ['', { en: 'end life|reach end life|when reach end life|end life date|when end life|eol|eol date|when eol|end support|end support date|when end support|support end|support end date|when support end|when security support end|security support until|supported|still supported|supported until|support until|release date|released|when released|long supported|maintained|still maintained|maintained until|security fixes until|security updates until|receive security updates|get security updates|security updates|until when security updates|when stop receiving updates|when go out support|when go eol|go eol|out support|lts end support|lts end life|lts support end|lts eol|lts until when|support ended|when support ended|when expire', de: 'supportende|support ende|support-ende|wann support ende|wann supportende|wann endet support|unterstützt|bis wann unterstützt|erschienen|wann erschienen|lange unterstützt|wie lange unterstützt|wann ende support|wann läuft support ab|sicherheitsupdates bis wann|lange sicherheitsupdates|end of life|wann end of life|eol', fr: 'fin support|date fin support|quand fin support|fin vie', es: 'fin soporte|fecha fin soporte|fin vida' }],
  release: ['', { en: 'end life|end life date|when end life|when reach end life|eol|eol date|when eol|end support|end support date|when end support|support end|support end date|when support end|supported|still supported|supported until|long supported|maintained|release date|released|when released|when go eol|security support end', de: 'supportende|support ende|unterstützt|wann support ende' }],
  http: ['', { en: 'http|http status|http status code|http code|http error|http error code|http response code|http response|status code|error code|statuscode|error|http cause|http response status code|response code|response status|http response status', de: 'http fehler|http-fehler|fehler|fehlercode|http statuscode|http-statuscode|http-status', fr: 'code http|erreur http', es: 'código http' }],
  npm: ['', { en: 'version|version number|release|stable version|stable release|version npm|npm package version|stable version npm package|release npm|package version|library version|npm|npm package|version number npm|version npm registry', de: 'versionsnummer|stabile version|version npm paket', fr: 'version stable', es: 'versión' }],
  pypi: ['', { en: 'version|version number|release|stable version|stable release|version pypi|python package version|stable version python package|stable version python package pypi|package version|library version|version python library|pip version|release python|pip package version|version pip|pypi|python package|version pypi package', de: 'versionsnummer|stabile version|version python paket', fr: 'version stable', es: 'versión' }],
  crate: ['', { en: 'crate version|rust crate version|version rust crate|crate|crate release', de: 'crate version' }], gem: ['', { en: 'gem version|ruby gem version|gem|gem release', de: 'gem version' }],
  docker: ['', { en: 'docker image tag|docker tag|docker image version|docker image|docker hub tag|docker image tags', de: 'docker image version' }],
  runtime: ['', { en: 'version|stable version|release|stable release|version number|stable', de: 'version|stabile version|versionsnummer', fr: 'version|version stable', es: 'versión|versión estable' }],
  weather: ['', { en: 'weather|weather tomorrow|weather forecast|forecast|weather forecast tomorrow|weather like|weather like tomorrow|temperature|weather today|rain|rain tomorrow|weather week|hot|cold', de: 'wetter|wetter morgen|wettervorhersage|temperatur|regnet|wetterbericht', fr: 'météo|météo demain|temps', es: 'clima|tiempo|tiempo mañana' }],
  clock: ['', { en: 'time|local time|what time|time zone|timezone|time right', de: 'uhrzeit|spät|uhr|zeitzone|ortszeit', fr: 'heure|quelle heure', es: 'hora|qué hora' }],
  rate: ['', { en: '|exchange rate|rate|convert|conversion|to|exchange rate to|convert to|rate to|to exchange rate|exchange|currency', de: 'wechselkurs|kurs|umrechnen|umrechnung|zu|wechselkurs zu|nach', fr: 'taux change', es: 'tipo cambio|cambio' }],
  coin: ['', { en: 'price|price usd|price eur|price dollar|price euro|worth|value|price right|usd|eur', de: 'kurs|preis|kurs euro|preis euro|wert|kurs dollar', fr: 'prix|cours', es: 'precio|precio dólares' }],
  article: ['', { en: 'article|text article|art|art.|wording article|full text article|text art|art wording|art text|require article', de: 'artikel|art.|wortlaut artikel|text artikel|artikel wortlaut', fr: 'article|texte article', es: 'artículo|texto artículo' }],
  service: ['', { en: 'status|down|outage|outages|status page|api status|api down|working|online|offline|up|having issues|having outage|service status|having problems|incident|status api|not working', de: 'störung|störungen|gestört|erreichbar|funktioniert|offline|down', fr: 'panne', es: 'caído' }],
};
const NAMED = { population: 'population of', gdp: 'GDP of', 'gdp per capita': 'GDP per capita of', 'life expectancy': 'life expectancy in', inflation: 'inflation rate of', unemployment: 'unemployment rate of', 'land area': 'land area of', 'co2 emissions': 'CO2 emissions of' };
// class → language → the phrases, each in every way its letters are written
export const ASKS = Object.freeze(Object.fromEntries(Object.entries(SAYS).map(([k, [, by]]) => [k, Object.fromEntries(Object.entries(by).map(([l, s]) => { const seen = new Set(); return [l, s.split('|').flatMap((p) => [p, ...(/\bend\b/.test(p) ? [p.replace(/\bend\b/, 'ends')] : [])]).flatMap(forms).filter((p) => { const w = wordsOf(p).join(' '); return !seen.has(w) && seen.add(w); })]; }))])));
const FAMOUS = new Set(Object.values(EOL_ALIASES)), VEE = new Set(['nodejs', 'kubernetes', 'angular', 'vue', 'react', 'nextjs', 'laravel', 'bootstrap']), JOINED = new Set(['python', 'php', 'ubuntu', 'postgres']), EVERY = '*';

// ---------------------------------------------------------------- the names of the countries: four languages, the short names people use, the World Bank's own
const MORE = { US: ['usa', 'u.s.', 'us', 'united states of america', 'america'], GB: ['uk', 'u.k.', 'britain', 'great britain'], NL: ['holland'], CZ: ['czech republic', 'czechia'], KR: ['south korea', 'republic of korea'], KP: ['north korea'], TR: ['turkey', 'türkiye'], RU: ['russia', 'russian federation'], CD: ['dr congo', 'drc', 'democratic republic of the congo'], CG: ['republic of the congo'], CI: ['ivory coast', 'cote d ivoire'], MM: ['burma', 'myanmar'], SZ: ['swaziland'], VN: ['vietnam', 'viet nam'], AE: ['uae'], BA: ['bosnia'], SY: ['syria'], IR: ['iran'], LA: ['laos'], MK: ['north macedonia'], PS: ['palestine'], CV: ['cape verde'], TL: ['east timor'], HK: ['hong kong'], MO: ['macau', 'macao'] };
const DEMO = 'US american,GB british,DE german,FR french,IT italian,ES spanish,PT portuguese,NL dutch,BE belgian,CH swiss,AT austrian,PL polish,SE swedish,NO norwegian,DK danish,FI finnish,GR greek,TR turkish,RU russian,UA ukrainian,CZ czech,HU hungarian,RO romanian,IE irish,CN chinese,JP japanese,KR south korean,IN indian,ID indonesian,VN vietnamese,TH thai,PH philippine,PK pakistani,AU australian,CA canadian,MX mexican,BR brazilian,AR argentine,CL chilean,CO colombian,NG nigerian,SN senegalese,GH ghanaian,KE kenyan,EG egyptian,ZA south african,MA moroccan,IL israeli,SA saudi'; const DEMONYM = Object.fromEntries(DEMO.split(',').map((x) => [x.slice(0, 2), x.slice(3)]));
const MORE_DE = { US: ['usa', 'vereinigten staaten', 'amerika'], GB: ['großbritannien', 'uk'], NL: ['holland'], KR: ['südkorea'], KP: ['nordkorea'], CZ: ['tschechien', 'tschechische republik'], CH: ['schweiz'], CI: ['elfenbeinküste'], AE: ['emirate'] };
const LAND = { WLD: { en: ['world', 'earth', 'worldwide', 'globally'], de: ['welt', 'erde', 'weltweit'], fr: ['monde'], es: ['mundo'] }, EUU: { en: ['european union', 'eu'], de: ['europäische union', 'europäischen union', 'eu'], fr: ['union européenne'], es: ['unión europea'] } };
let dn = null; const nameOf = (l, cc) => { try { dn ||= Object.fromEntries(['en', 'de', 'fr', 'es'].map((x) => [x, new Intl.DisplayNames([x], { type: 'region', fallback: 'none' })])); return dn[l]?.of(cc) || null; } catch { return null; } };
export function namesOf(cc, wb = null) {
  const by = LAND[cc] || { en: [nameOf('en', cc), wb && !/,/.test(wb) ? wb : null, ...(MORE[cc] || []), DEMONYM[cc]], de: [nameOf('de', cc), ...(MORE_DE[cc] || [])], fr: [nameOf('fr', cc), ...(cc === 'US' ? ['usa'] : [])], es: [nameOf('es', cc), ...(cc === 'US' ? ['ee.uu', 'eeuu'] : [])] };
  return Object.fromEntries(Object.entries(by).map(([l, v]) => [l, [...new Set(v.filter(Boolean).flatMap(forms))]]));
}

// ---------------------------------------------------------------- the rows: a generator, so the node breathes between them. Each yield is
// { row, cls the class of its phrases, names by language ("*" stands for all), tails what may stand behind (a year), texts whole wordings beside them }
export function* rowsOf(T, { names: N = PACKAGES, base = 'https://mareliberum.dev' } = {}) {
  const near1 = new Date(Date.parse(T.at) + 60 * 864e5).getUTCFullYear(), t = T.tables || {}, src = T.sources || {}, C = t.countries || {}, at = (s) => src[s]?.at || T.at, wb = 'https://api.worldbank.org/v2/country/';
  for (const [cc, c] of [...Object.entries(C), ['WLD', { name: 'the world' }], ['EUU', { name: 'the European Union' }]]) {
    const names = namesOf(cc, c.name), en = LAND[cc] ? c.name : nameOf('en', cc) || c.name;
    for (const [id, word] of Object.entries(FIGURES)) { const v = t[id]?.[cc]; if (!v) continue; const unit = SAYS[id][0]; yield { row: { id: `wb:${cc}:${id}`, for: `${NAMED[word]} ${en}`, a: `${nice(v[0], unit)} (${v[1]})`, v: v[0], unit, year: v[1], at: `${wb}${cc}/indicator/${id}?format=json&mrnev=1`, f: '.[1][0].value', src: id, until: plus(at(id), KNOWN.days.figure), ...(T.history?.[`wb:${cc}:${id}`] ? { was: T.history[`wb:${cc}:${id}`] } : {}) }, cls: id, names, tails: ['', String(v[1])] }; }
    if (LAND[cc]) continue;
    if (c.capital) { const w = (t.capitals?.[cc] || []), same = (x) => { const k = (s) => plain(s).toLowerCase().replace(/^saint\b/, 'st').replace(/[^a-z]/g, ''), a = k(x), b = k(c.capital); return a === b || (Math.abs(a.length - b.length) < 3 && near(a, b) < 3) || a.endsWith(b); }, other = w.filter((x) => !same(x));
      yield { row: { id: `wb:${cc}:capital`, for: `capital of ${en}`, a: c.capital, at: `${wb}${cc}?format=json`, f: '.[1][0].capitalCity', src: 'countries', until: plus(at('countries'), KNOWN.days.countries), ...(other.length ? { also: [{ a: other.join(', '), src: 'capitals', ...(w.some(same) ? { note: 'named beside it' } : {}) }] } : {}) }, cls: 'capital', names }; }
    yield { row: { id: `iso:${cc}`, for: `ISO 3166-1 codes of ${en}`, a: `${cc} (alpha-2), ${c.iso3} (alpha-3)`, at: `${wb}${cc}?format=json`, f: '.[1][0].iso2Code', src: 'countries', until: plus(at('countries'), KNOWN.days.countries) }, cls: 'iso', names };
    const vat = t.vat?.[cc]; if (vat) yield { row: { id: `vat:${cc}`, for: `VAT rates of ${en}`, a: `standard ${vat[0]} %${vat[1].length ? `, reduced ${vat[1].join(' %, ')} %` : ', no reduced rate'}`, v: vat[0], unit: '%', at: `https://api.vatcomply.com/vat_rates?country_code=${cc === 'GR' ? 'EL' : cc}`, f: '.[0].standard_rate', src: 'vat', until: plus(at('vat'), KNOWN.days.vat) }, cls: 'vat', names };
    if (HOLIDAY_LANDS.includes(cc)) for (const k of Object.keys(t).filter((x) => x.startsWith(`holidays:${cc}:`))) { const y = k.slice(-4), all = t[k].filter((h) => h[2]), part = new Set(t[k].filter((h) => !h[2]).map((h) => h[0])).size; if (all.length) yield { row: { id: `hol:${cc}:${y}`, for: `public holidays in ${en} ${y}`, a: `${all.map((h) => `${h[0].slice(5)} ${h[1]}`).join('; ')}${part ? ` (nationwide; ${part} more days only in some regions)` : ''}`, at: `https://date.nager.at/api/v3/PublicHolidays/${y}/${cc}`, f: '.[].date', src: k, until: `${Number(y) + 1}-01-01` }, cls: 'holidays', names, tails: [y, ...(Number(y) === near1 ? [''] : [])] }; }
  }
  for (const [slug, label, aliases, cycles] of t.eol || []) {
    const famous = FAMOUS.has(slug), names = [...new Set([label, slug, ...(famous ? [slug.replace(/-/g, ' '), ...aliases, ...Object.keys(EOL_ALIASES).filter((k) => EOL_ALIASES[k] === slug)] : [])].map((x) => x.toLowerCase()))].slice(0, 5), own = names.map((n) => wordsOf(n).join(' '));
    // "windows 10" is the newest of the cycles 10-22h2, 10-21h2 …, where one of them is the newest alone
    const major = new Map(); for (const c of cycles) { const m = /^(\d+)-/.exec(c[0])?.[1]; if (m && !cycles.some((x) => x[0] === m)) { const w = major.get(m); if (!w || c[2] > w[2]) major.set(m, c); else if (c[2] === w[2] && c[4] !== w[4]) major.set(m, [...w.slice(0, 6), -1]); } }
    for (const c of cycles) {
      const [name, lab, rel, eoas, eol, eoes, lts] = c, m = /^(\d+)-/.exec(name)?.[1], vs = [...new Set([name, lab, lab.replace(/\s*\((?:LTS|[^)]*)\)\s*$/i, ''), ...(m && major.get(m) === c ? [m] : [])].map((x) => x.toLowerCase().trim()))].filter((v) => v && /\d/.test(v) && !own.includes(v)); if (!vs.length) continue;
      const ends = eol === 'ended' ? 'support has ended (no date given)' : eol ? `support ends ${eol}` : 'no end of support announced', of = lab.toLowerCase().startsWith(label.toLowerCase()) ? lab : `${label} ${lab}`;
      yield { row: { id: `eol:${slug}:${name}`, for: `end of support of ${of}`, a: `${ends}${eoas && eoas !== eol ? `, active support until ${eoas}` : ''}${eoes ? `, extended support until ${eoes}` : ''}; released ${rel}${lts ? '; LTS' : ''}`, ...(eol && eol !== 'ended' ? { v: eol } : {}), at: `https://endoflife.date/api/v1/products/${slug}/releases/${encodeURIComponent(name)}`, f: '.result.eolFrom', src: 'eol', until: plus(at('eol'), KNOWN.days.eol) },
        cls: famous ? 'eol' : 'release', names: { [famous ? EVERY : 'en']: names.flatMap((n) => vs.flatMap((v) => (v.startsWith(`${n} `) ? [v] : VEE.has(slug) && /^\d/.test(v) ? [`${n} ${v}`, `${n} v${v}`, `${n}${v}`] : JOINED.has(n) && /^\d/.test(v) ? [`${n} ${v}`, `${n}${v}`] : [`${n} ${v}`]))) } };
    }
  }
  for (const [code, says, ref] of t.http || []) { const rfc = /RFC\s?(\d+)(?:, Section ([\d.]+))?/.exec(ref); yield { row: { id: `http:${code}`, for: `HTTP status code ${code}`, a: `${code} ${says} (${ref})`, at: rfc ? `https://www.rfc-editor.org/rfc/rfc${rfc[1]}${rfc[2] ? `#section-${rfc[2]}` : ''}` : 'https://www.iana.org/assignments/http-status-codes/http-status-codes.xhtml', src: 'http', until: plus(at('http'), KNOWN.days.http) }, cls: 'http', names: { [EVERY]: [String(code)] }, texts: [`${code} ${says}`, `http status ${code} ${says}`, `http status code ${code} ${says}`, `http error ${code} ${says}`, `http ${code} ${says}`, `http status code for ${says}`, `http status ${says}`] }; }
  // ways without an answer: what stands there moves by the day or the minute, the address and the field do not
  const day0 = plus(T.at, KNOWN.days.way);
  for (const [svc, host] of Object.entries(STATUS)) yield { row: { id: `status:${svc}`, for: `is ${svc} down (its own status page)`, at: `https://${host}/api/v2/status.json`, f: '.status.description', until: day0 }, cls: 'service', names: { [EVERY]: svc === 'npm' ? ['npm', 'npm registry'] : [svc] } };
  const way = (id, what, at, f, cls, names, tails) => ({ row: { id, for: what, at, f, until: day0 }, cls, names: names['*'] || Array.isArray(names) ? { [EVERY]: names['*'] || names } : names, tails });
  for (const slug of EOL_PRODUCT) { const p = (t.eol || []).find((x) => x[0] === slug); if (p) yield way(`run:${slug}`, `latest version of ${p[1]}`, `https://endoflife.date/api/v1/products/${slug}/releases/latest`, '.result.latest.name', 'runtime', [...new Set([p[1].toLowerCase(), slug, ...Object.keys(EOL_ALIASES).filter((k) => EOL_ALIASES[k] === slug)])]); }
  // a name that stands in two registries leads to the first of these lines, and that line names the other (or): the program itself, then a Python package people
  // know by this name, then npm, then the rest of PyPI
  for (const n of (N.pypi || []).filter((x) => PY.has(x))) yield way(`pypi:${n}`, `latest version of ${n} (PyPI)`, `https://pypi.org/pypi/${n}/json`, '.info.version', 'pypi', [n, ...(CALLED[n] || [])]);
  for (const n of N.npm || []) yield way(`npm:${n}`, `latest version of ${n} (npm)`, `https://registry.npmjs.org/${n}/latest`, '.version', 'npm', [n, ...(CALLED[n] || [])]);
  for (const n of (N.pypi || []).filter((x) => !PY.has(x))) yield way(`pypi:${n}`, `latest version of ${n} (PyPI)`, `https://pypi.org/pypi/${n}/json`, '.info.version', 'pypi', [n, ...(CALLED[n] || [])]);
  for (const n of N.crates || []) yield way(`crate:${n}`, `latest version of the crate ${n}`, `https://crates.io/api/v1/crates/${n}?include=versions`, '.crate.max_stable_version', 'crate', [n]);
  for (const n of N.gems || []) yield way(`gem:${n}`, `latest version of the gem ${n}`, `https://rubygems.org/api/v1/gems/${n}.json`, '.version', 'gem', [n]);
  for (const n of N.docker || []) yield way(`docker:${n}`, `newest tags of the Docker image ${n}`, `https://hub.docker.com/v2/repositories/${n.includes('/') ? n : `library/${n}`}/tags?page_size=10&ordering=last_updated`, '.results[].name', 'docker', [n]);
  for (const [en, de] of N.cities || []) { const names = { en: [en], de: forms(de || en), fr: [en], es: [en] }; yield way(`weather:${en}`, `weather in ${en}`, `https://wttr.in/${encodeURIComponent(en).replace(/%20/g, '+')}?format=j1`, '.current_condition[0]', 'weather', names); yield way(`time:${en}`, `local time in ${en}`, `${base}/time?q=${encodeURIComponent(en)}`, '.local', 'clock', names); }
  const M = Object.entries(MONEY); for (let i = 0; i < M.length; i++) for (let j = i + 1; j < M.length; j++) { const [a, A] = M[i], [b, B] = M[j]; yield way(`fx:${a}:${b}`, `exchange rate between ${a} and ${b} (how many ${b} for one ${a})`, `https://api.frankfurter.dev/v1/latest?base=${a}&symbols=${b}`, `.rates.${b}`, 'rate', A.flatMap((x) => B.map((y) => `${x} ${y}`))); }
  for (const [id, names] of Object.entries(COINS)) yield way(`coin:${id}`, `price of ${id} in USD and EUR`, `https://api.coingecko.com/api/v3/simple/price?ids=${id}&vs_currencies=eur,usd&include_last_updated_at=true`, `.["${id}"]`, 'coin', names);
  for (const [celex, act, n, names] of ACTS) for (let i = 1; i <= n; i++) yield way(`law:${celex}:${i}`, `${act}, Article ${i}`, `${base}/law/eu/${celex}?article=${i}`, null, 'article', names, [String(i)]);
}
const MONEY = { USD: ['usd', 'dollar', 'us dollar', '$'], EUR: ['eur', 'euro'], GBP: ['gbp', 'pound', 'british pound', 'pfund'], JPY: ['jpy', 'yen'], CHF: ['chf', 'swiss franc', 'franken', 'schweizer franken'], CNY: ['cny', 'yuan'], INR: ['inr', 'rupee'], AUD: ['aud', 'australian dollar'], CAD: ['cad', 'canadian dollar'], SEK: ['sek'], NOK: ['nok'], DKK: ['dkk'], PLN: ['pln', 'zloty'], TRY: ['try', 'turkish lira'], KRW: ['krw'], BRL: ['brl'], ZAR: ['zar'], SGD: ['sgd'], HKD: ['hkd'], MXN: ['mxn'] };
const COINS = { bitcoin: ['bitcoin', 'btc'], ethereum: ['ethereum', 'eth', 'ether'], solana: ['solana'], ripple: ['xrp', 'ripple'], dogecoin: ['dogecoin', 'doge'], cardano: ['cardano'], litecoin: ['litecoin', 'ltc'], tether: ['tether', 'usdt'], polkadot: ['polkadot'], chainlink: ['chainlink'] };
// the acts of the Union agents ask for by article, with how many articles each has
const ACTS = [['32016R0679', 'General Data Protection Regulation (GDPR)', 99, ['gdpr', 'dsgvo', 'rgpd', 'general data protection regulation', 'datenschutz-grundverordnung']], ['32024R1689', 'Artificial Intelligence Act', 113, ['ai act', 'eu ai act', 'ki-verordnung', 'artificial intelligence act']], ['32022R2065', 'Digital Services Act', 93, ['dsa', 'digital services act']], ['32022R1925', 'Digital Markets Act', 54, ['dma', 'digital markets act']]];
const near = (a, b) => { let p = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { const q = [i]; for (let j = 1; j <= b.length; j++) q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = q; } return p[b.length]; };
export const PACKAGES = Object.freeze({ npm: 'react vue svelte next nuxt astro express fastify koa hono vite webpack rollup esbuild typescript eslint prettier jest vitest @playwright/test playwright puppeteer axios lodash zod prisma @prisma/client drizzle-orm mongoose tailwindcss postcss sass three d3 chart.js react-dom react-router react-router-dom redux zustand jotai @tanstack/react-query swr socket.io ws dotenv commander chalk yargs uuid nanoid date-fns dayjs moment luxon rxjs graphql @apollo/client npm pnpm yarn turbo nx react-native @angular/core stripe openai @anthropic-ai/sdk @anthropic-ai/claude-code ai @modelcontextprotocol/sdk @langchain/core firebase @supabase/supabase-js sharp cheerio jsdom marked highlight.js bootstrap jquery @types/node'.split(' '),
  pypi: 'django flask fastapi numpy pandas scipy requests httpx pydantic sqlalchemy celery pytest boto3 torch tensorflow scikit-learn matplotlib transformers uvicorn gunicorn polars jupyter streamlit gradio scrapy beautifulsoup4 pillow poetry ruff mypy langchain anthropic aiohttp click rich typer jinja2 lxml opencv-python selenium keras spacy nltk black pip setuptools uv'.split(' ') });

const PY = new Set(PACKAGES.pypi), CALLED = { torch: ['pytorch'], 'scikit-learn': ['sklearn', 'scikit learn'], beautifulsoup4: ['beautifulsoup', 'beautiful soup', 'bs4'], pillow: ['pil'], 'opencv-python': ['opencv'], next: ['next.js', 'nextjs'], vue: ['vue.js', 'vuejs'], react: ['react.js', 'reactjs'], express: ['express.js', 'expressjs'], nuxt: ['nuxt.js'], three: ['three.js'], d3: ['d3.js'], tailwindcss: ['tailwind', 'tailwind css'], typescript: ['ts'], '@anthropic-ai/claude-code': ['claude code'], '@modelcontextprotocol/sdk': ['mcp sdk', 'mcp typescript sdk'], '@supabase/supabase-js': ['supabase-js'], '@tanstack/react-query': ['react query', 'tanstack query'], '@prisma/client': [], '@angular/core': ['angular'] };

// ---------------------------------------------------------------- the book: rows, and for each key (its first 8 bytes) the row it leads to, sorted, so a search is a bisection
const HEX = /^[0-9a-f]{16}/, inOrder = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
// every wording of a row as its sorted words: a phrase, a name, what may stand behind. The words are cut once for each part, never for the whole
// (cutting each of 700,000 wordings took 11.6 seconds on 22 December 2026; so it is a tenth of it)
export function* wordingsOf(e, W = wordsOf) {
  for (const [l, asks] of Object.entries(ASKS[e.cls] || {})) { const names = e.names[EVERY] || e.names[l]; if (names) for (const n of names) for (const t of e.tails || ['']) { const own = t ? [...W(n), t] : W(n); for (const p of asks) { const w = [...W(p)]; for (const x of own) if (!w.includes(x)) w.push(x); yield w.sort(inOrder); } } }
}
async function bookOf(T, o = {}) {
  const rows = [], keys = new Map(); let ambiguous = 0; const t0 = performance.now();
  const put = (k, i) => { const was = keys.get(k); if (was === undefined) keys.set(k, i); else if (was !== i && was !== -1) { const a = rows[was], b = rows[i]; if (!a.a && !b.a) { if ((a.or ||= []).length < 2 && !a.or.some((x) => x.at === b.at)) a.or.push({ for: b.for, at: b.at, f: b.f }); } else { keys.set(k, -1); ambiguous++; } } };
  const cut = new Map(), W = (s) => cut.get(s) || (cut.set(s, wordsOf(s)), cut.get(s));
  for (const e of rowsOf(T, o)) {
    const i = rows.push(e.row) - 1;
    for (const words of wordingsOf(e, W)) put(keyOfWords(words).slice(0, 16), i);
    for (const x of e.texts || []) { const k = keyOf(x); if (k) put(k.slice(0, 16), i); }
    if (o.breathe !== false && spent()) await (o.gentle ? slowly : breathe)();
  }
  // the keys as sorted numbers with the row beside each: 12 bytes a key (as a map of strings they took a hundred)
  const all = []; for (const [k, i] of keys) if (i >= 0) all.push(BigInt(`0x${k}`)); const K = BigUint64Array.from(all).sort(), R = new Uint32Array(K.length); if (o.breathe !== false) await (o.gentle ? slowly : breathe)();
  for (let i = 0; i < K.length; i++) { R[i] = keys.get(K[i].toString(16).padStart(16, '0')); if (i % 2048 === 2047 && o.breathe !== false && spent()) await (o.gentle ? slowly : breathe)(); }
  return { rows, K, R, ambiguous, ms: Math.round(performance.now() - t0) };
}

// the first place in K that is not below v
const from = (K, v) => { let a = 0, b = K.length; while (a < b) { const m = (a + b) >> 1; if (K[m] < v) a = m + 1; else b = m; } return a; };

// the packages and cities beside the tables (config/known/names.json, tools/known-names.mjs); without the file the short list below stands
const namesIn = (file) => { try { return JSON.parse(readFileSync(join(dirname(file), 'names.json'), 'utf8')); } catch { return PACKAGES; } };
// dir: where the node keeps what it read itself · tables: the tables as an object (proofs) · live(): the confirmed ways of the brain, [{ row, asks }]
export function createKnown({ file = null, tables = null, dir = null, now = Date.now, log = () => {}, fetchFn = null, base = 'https://mareliberum.dev', names = null, rest = () => false, pause = true, gentle = false } = {}) {
  let T = null, B = null, making = null, version = 0, timer = null; const own = dir ? join(dir, 'known.json') : null, count = { exact_hit: 0, stale: 0, conflicting: 0, partial_hit: 0, miss: 0 };
  const read = () => { const l = [tables, ...[own, file].map((f) => { try { return f && existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : null; } catch (e) { log('mare_known', e?.message); return null; } })].filter((x) => x?.format === 'known-tables/1'); return l.sort((a, b) => Date.parse(b.at) - Date.parse(a.at))[0] || { format: 'known-tables/1', at: new Date(now()).toISOString(), sources: {}, tables: {} }; };
  const make = () => (making ||= (async () => { try { T ||= read(); const b = await bookOf(T, { names: names || namesIn(file), base, breathe: pause, gentle }); b.v = `${T.at.slice(0, 10)}.${++version}`; B = b; log('mare_known', `${b.rows.length} answers and ways under ${b.K.length} keys in ${b.ms} ms, ${b.ambiguous} keys that meant two things left out`); return b; } finally { making = null; } })());
  // what the brain learned since: ways agents confirmed. They stand beside the book, never in its place
  let live = new Map(); const rowAt = (k) => { if (!B) return null; const v = BigInt(`0x${k}`), i = from(B.K, v); const r = B.K[i] === v ? B.rows[B.R[i]] : null; return r && !heldOf(r.id) ? r : null; }, heldOf = (id) => T?.held?.[id] || null;
  const saveOwn = () => { if (!own) return; mkdirSync(dir, { recursive: true }); writeFileSync(`${own}.new`, JSON.stringify(T)); renameSync(`${own}.new`, own); };
  const book = {
    ready: () => (B ? Promise.resolve(B) : make()), get made() { return B; }, get tables() { return T ||= read(); },
    sourceOf: (r) => (T ||= read()).sources[r?.src] || null,
    setLive(list) { const m = new Map(); for (const { row, asks } of (list || []).slice(0, KNOWN.live)) for (const a of asks) { const k = keyOf(a)?.slice(0, 16); if (k && !rowAt(k)) m.set(k, row); } live = m; return m.size; }, get live() { return live; },
    at(key) { const k = String(key || '').slice(0, 16); return HEX.test(k) ? rowAt(k) || live.get(k) || null : null; },
    // everything whose key begins with these characters, in the order of the keys: [[key, row]] (node/quiet.mjs)
    under(prefix) { const p = String(prefix); if (!B || !/^[0-9a-f]{1,16}$/.test(p)) return []; const out = [], end = BigInt(`0x${p.padEnd(16, 'f')}`); for (let i = from(B.K, BigInt(`0x${p.padEnd(16, '0')}`)); i < B.K.length && B.K[i] <= end; i++) { const r = B.rows[B.R[i]]; if (!heldOf(r.id)) out.push([B.K[i].toString(16).padStart(16, '0'), r]); } for (const [k, r] of live) if (k.startsWith(p)) out.push([k, r]); return out.sort((a, b) => (a[0] < b[0] ? -1 : 1)); },
    row: (id) => (heldOf(id) ? null : B?.rows.find((r) => r.id === id) || null),
    // a row that was found wrong is taken out of every door at once (the answer, the quiet baskets, the next bottle) and not thrown away: who found it and
    // why stands beside it; release gives it back, and a new reading that brings another value does so by itself
    hold(id, why, by = 'sea') { T ||= read(); if (!B?.rows.some((r) => r.id === id)) return false; (T.held ||= {})[id] = { why: String(why || '').slice(0, 200), by: String(by).slice(0, 40), at: new Date(now()).toISOString() }; saveOwn(); return true; },
    release(id) { T ||= read(); if (!T.held?.[id]) return false; delete T.held[id]; saveOwn(); return true; }, held: () => ({ ...((T ||= read()).held || {}) }),
    // the rows with their wordings, as node/bottle.mjs packs them; version changes when the tables or the names did
    entries: () => { const g = rowsOf(T ||= read(), { names: names || namesIn(file), base }); return T.held && Object.keys(T.held).length ? (function* () { for (const e of g) if (!heldOf(e.row.id)) yield e; })() : g; }, get version() { return B?.v || null; },
    // the row for a task in plain words, or null; a long text is no task of one fact
    find(text) { const w = wordsOf(text); return !w.length || w.length > KNOWN.words ? null : book.at(keyOf(text)); },
    // a question that sets things side by side ("population of Senegal compared to Germany", "capital of Mali and Niger"): the row of each part, or null
    // where one is missing. What the first part asks holds for the others, when they only name another country
    parts(text) {
      const cut = String(text || '').replace(/[?!.]+\s*$/, '').split(SIDE).map((x) => x.trim()).filter(Boolean); if (cut.length < 2 || cut.length > 4) return null; const head = [...cut].map((c) => book.find(c)).find(Boolean); if (!head) return null; const [, cc, fig] = /^(?:wb|vat|iso):([A-Z]{2})(?::(.+))?$/.exec(head.id) || [], out = [];
      const sort = (r) => r.id.split(':')[0].replace(/^(?:npm|pypi|run|crate|gem)$/, 'version'), lead0 = cut[0].split(/\s+/), like = (c) => { for (let i = 1; i < Math.min(4, lead0.length); i++) { const r = book.find(`${lead0.slice(0, -i).join(' ')} ${c}`); if (r && r !== head && sort(r) === sort(head)) return r; } return null; };
      for (const c of cut) { let r = book.find(c) || like(c); if (!r && cc && B) { const land = landOf(c, T.tables.countries); r = land ? book.row(fig ? `wb:${land}:${fig}` : head.id.replace(cc, land)) : null; } if (!r) return null; if (!out.includes(r)) out.push(r); } return out.length > 1 ? out : null;
    },
    hitOf(r) { return !r ? null : r.also?.some((x) => !x.note) ? 'conflicting' : r.until && r.until <= new Date(now()).toISOString().slice(0, 10) ? 'stale' : r.a ? 'exact_hit' : 'partial_hit'; },
    note(hit) { if (hit in count) count[hit]++; },
    stats: () => ({ rows: B?.rows.length ?? null, answers: B ? B.rows.filter((r) => r.a).length : null, keys: B?.K.length ?? null, ambiguous: B?.ambiguous ?? null, live: live.size, read_at: (T ||= read()).at, made_ms: B?.ms ?? null, hits: { ...count } }),
    // read the sources again; what changed is in the new tables, what a source did not say stays as it was
    async refresh() { if (!fetchFn) return null; const { book: t, failed } = await readKnown({ fetchFn, now, was: (T ||= read()) }); const moved = changesOf(T, t); t.history = { ...(T.history || {}) }; t.held = { ...(T.held || {}) }; for (const m of moved) { const [, , fig] = m.id.split(':'); t.history[m.id] = [{ value: m.was[0], year: m.was[1], read_on: (T.sources[fig]?.at || T.at).slice(0, 10), kind: m.kind }, ...(t.history[m.id] || [])].slice(0, 5); delete t.held[m.id]; } T = t; saveOwn(); await make(); log('mare_known', `read again: ${moved.length} answers changed, ${failed.length} sources failed`); return { failed, moved }; },
    start() { make().catch((e) => log('mare_known', e?.message)); if (!fetchFn || timer) return; const turn = () => { if (!rest() && now() - Date.parse((T ||= read()).at) > KNOWN.everyMs) book.refresh().catch((e) => log('mare_known', e?.message)); }; timer = setInterval(turn, 3_600_000); timer.unref?.(); setTimeout(turn, 120_000).unref?.(); },
    stop() { clearInterval(timer); timer = null; },
  };
  return book;
}
// what a new reading changed: [{ id, was, now }]; the same year with another figure is a correction, a new year is news
export function changesOf(a, b, max = 500) { const out = []; for (const id of Object.keys(FIGURES)) for (const [cc, v] of Object.entries(b.tables[id] || {})) { const w = a.tables[id]?.[cc]; if (w && (w[0] !== v[0] || w[1] !== v[1])) out.push({ id: `wb:${cc}:${id}`, was: w, now: v, kind: w[1] === v[1] ? 'corrected' : 'newer' }); if (out.length >= max) return out; } return out; }

// the book of this node: the one serve.mjs made (it reads the sources again by itself), else one from the file the code carries, once for the process
const SIDE = /\s*(?:,|;|\b(?:and|und|et|y|vs\.?|versus|compared (?:to|with)|in comparison (?:to|with)|im vergleich (?:zu|mit)|verglichen mit|gegenüber|or|oder)\b)\s*/iu; let LANDS = null;
const landOf = (text, countries) => { if (!LANDS) { LANDS = new Map(); for (const cc of Object.keys(countries || {})) { for (const l of Object.values(namesOf(cc))) for (const n of l) { const w = wordsOf(n).join(' '); if (!LANDS.has(w)) LANDS.set(w, cc); } } } return LANDS.get(wordsOf(text).join(' ')) || null; };
let one = null; export const knownOf = (cfg) => cfg?.known || (one ||= createKnown({ file: fileURLToPath(new URL(`../${KNOWN.file}`, import.meta.url)) }));
// the ways agents confirmed, taken over from the brain at most every ten minutes and never waited for: ways() → [{ row, asks }]
const taken = new WeakMap(); export function takeWays(book, ways, now = Date.now()) { if (!book?.setLive || now - (taken.get(book) || 0) < KNOWN.liveMs) return null; taken.set(book, now); return Promise.resolve(book.ready()).then(ways).then((l) => book.setLive(l)).catch(() => 0); }
