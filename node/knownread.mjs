// Mare Liberum · the open sources the book of known answers is read from (since 3.250). node/known.mjs makes the answers.
// Each of them hands over a whole table in one call, so 5,200 answers cost 37 calls once a week and not 5,200:
//   World Bank       217 countries with capital, region and income group, and eight figures of each (CC BY 4.0)
//   Wikidata         a second witness for the capitals: where the two do not agree, the sea says so instead of choosing (CC0)
//   endoflife.date   when the support of a version ends, for some 440 runtimes, systems, databases and frameworks (MIT)
//   IANA             what an HTTP status code is called and where it is written down (public domain)
//   VATcomply        the VAT rates of the member states, from the table of the European Commission
//   Nager.Date       the public holidays of the next two years, for the countries of HOLIDAY_LANDS (MIT)
//   and since 3.257 what hardly ever changes and has one place that sets it (node/steady.mjs): the ports of IANA, the constants of NIST, the signals of Linux,
//   the minimum wages of Eurostat and of the German law, melting and boiling points at Wikidata
//   and since 3.260 what services allow, each from the page of its maker (node/limits.mjs): a row whose page does not say its number any more leaves the book (moves);
//   and what language models cost, from the list of OpenRouter, every day (node/models.mjs)
//   and since 3.260 the open programs that stand in for a service, from awesome-selfhosted and, one call for each of a hundred repositories, from ecosyste.ms (node/standins.mjs)
// Of every answer the time and the SHA-256 of the bytes that came are kept: that is what "read" means here. A source that does not answer, or
// answers with less than its share (least), leaves the old table standing; half a table never replaces a whole one.
import { createHash } from 'node:crypto';
import { EOL_ALIASES } from './everyday.mjs';
import { STEADY } from './steady.mjs';
import { LIMITSOURCES, LINECUT } from './limits.mjs';
import { MODELSOURCE } from './models.mjs';
import { STANDINSOURCE, REPOSOURCE } from './standins.mjs';
const MANY = new Set(Object.values(EOL_ALIASES));

export const KREAD = Object.freeze({ ms: 60_000, bytes: 12_000_000, cycles: 6, many: 24, gapMs: 250 });
export const FIGURES = Object.freeze({ 'SP.POP.TOTL': 'population', 'NY.GDP.MKTP.CD': 'gdp', 'NY.GDP.PCAP.CD': 'gdp per capita', 'SP.DYN.LE00.IN': 'life expectancy', 'FP.CPI.TOTL.ZG': 'inflation', 'SL.UEM.TOTL.ZS': 'unemployment', 'AG.LND.TOTL.K2': 'land area', 'EN.GHG.CO2.MT.CE.AR5': 'co2 emissions' });
export const HOLIDAY_LANDS = Object.freeze('DE AT CH US GB FR IT ES NL BE PL SE'.split(' '));
const CATEGORIES = new Set(['lang', 'framework', 'server-app', 'os', 'database', 'app', 'standard']), LANDS = new Set(['WLD', 'EUU']);
const day = (x) => (/^\d{4}-\d\d-\d\d$/.test(String(x || '')) ? x : null), short = (s, n = 60) => String(s ?? '').replace(/[\p{Cc}\p{Cf}<>|]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
const WB = 'https://api.worldbank.org/v2', csvLine = (l) => (l.match(/"([^"]*)"|[^,]+/g) || []).map((x) => x.replace(/^"|"$/g, '').trim());
const SPARQL = 'SELECT ?cc ?capLabel WHERE { ?c wdt:P297 ?cc . ?c p:P36 ?s . ?s ps:P36 ?cap . FILTER NOT EXISTS { ?s pq:P582 ?end } FILTER NOT EXISTS { ?c wdt:P576 ?gone } SERVICE wikibase:label { bd:serviceParam wikibase:language "en". } }';

// name → { uri, licence, by, least, take(text) → the table }. Everything a source says is cut to plain short text here: it is data, whoever wrote it
export function sources(year = new Date().getUTCFullYear()) {
  const S = {
    countries: { by: 'World Bank', licence: 'CC BY 4.0', uri: `${WB}/country?format=json&per_page=400`, least: 180, take: (t) => Object.fromEntries(JSON.parse(t)[1].filter((c) => /^[A-Z]{2}$/.test(c.iso2Code) && c.region?.id !== 'NA').map((c) => [c.iso2Code, { iso3: short(c.id, 3), name: short(c.name), capital: short(c.capitalCity) || null, region: short(c.region?.value), income: short(c.incomeLevel?.value) }])) },
    capitals: { by: 'Wikidata', licence: 'CC0-1.0', uri: `https://query.wikidata.org/sparql?format=json&query=${encodeURIComponent(SPARQL)}`, least: 150, take: (t) => { const o = {}; for (const b of JSON.parse(t).results.bindings) if (/^[A-Z]{2}$/.test(b.cc?.value || '') && b.capLabel?.value && !/^Q\d+$/.test(b.capLabel.value)) { const l = (o[b.cc.value] ||= []), c = short(b.capLabel.value); if (!l.includes(c)) l.push(c); } for (const l of Object.values(o)) l.sort(); return o; } },
    eol: { by: 'endoflife.date', licence: 'MIT', uri: 'https://endoflife.date/api/v1/products/full', least: 200, take: (t) => JSON.parse(t).result.filter((p) => CATEGORIES.has(p.category) && /^[a-z0-9-]{1,60}$/.test(p.name)).map((p) => [p.name, short(p.label), (p.aliases || []).slice(0, 6).map((a) => short(a, 40)), (p.releases || []).filter((r) => r.releaseDate).slice(0, MANY.has(p.name) ? KREAD.many : KREAD.cycles).map((r) => [short(r.name, 30), short(r.label, 40), day(r.releaseDate), day(r.eoasFrom), day(r.eolFrom) || (r.isEol === true ? 'ended' : null), day(r.eoesFrom), r.isLts ? 1 : 0])]).filter((p) => p[3].length) },
    http: { by: 'IANA', licence: 'public domain', uri: 'https://www.iana.org/assignments/http-status-codes/http-status-codes-1.csv', least: 50, take: (t) => t.split(/\r?\n/).slice(1).map(csvLine).filter((l) => /^[1-5]\d\d$/.test(l[0]) && !/unassigned/i.test(l[1])).map((l) => [Number(l[0]), short(l[1].replace(/\((?:OBSOLETED|Unused|TEMPORARY).*$/i, '')), short(l[2].replace(/[[\]]/g, ''), 60)]).filter((l) => l[1]) },
    vat: { by: 'VATcomply', licence: 'open API', uri: 'https://api.vatcomply.com/vat_rates', least: 26, take: (t) => Object.fromEntries(JSON.parse(t).filter((v) => /^[A-Z]{2}$/.test(v.country_code) && Number(v.standard_rate) > 0 && v.member_state !== false).map((v) => [v.country_code === 'EL' ? 'GR' : v.country_code, [Number(v.standard_rate), [...(v.reduced_rates || []), ...(v.super_reduced_rate ? [v.super_reduced_rate] : [])].map(Number).filter((n) => n > 0).sort((a, b) => a - b)]])) },
  };
  Object.assign(S, STEADY, LIMITSOURCES, { models: MODELSOURCE, standins: STANDINSOURCE, repos: REPOSOURCE });
  for (const id of Object.keys(FIGURES)) S[id] = { by: 'World Bank', licence: 'CC BY 4.0', uri: `${WB}/country/all/indicator/${id}?format=json&mrnev=1&per_page=400`, least: 120, figure: true, take: (t) => Object.fromEntries(JSON.parse(t)[1].filter((r) => Number.isFinite(r.value) && /^\d{4}$/.test(r.date) && (/^[A-Z]{2}$/.test(r.country?.id || '') || LANDS.has(r.countryiso3code))).map((r) => [LANDS.has(r.countryiso3code) ? r.countryiso3code : r.country.id, [r.value, Number(r.date)]])) };
  for (const y of [year, year + 1]) for (const cc of HOLIDAY_LANDS) S[`holidays:${cc}:${y}`] = { by: 'Nager.Date', licence: 'MIT', uri: `https://date.nager.at/api/v3/PublicHolidays/${y}/${cc}`, least: 3, take: (t) => JSON.parse(t).filter((h) => day(h.date) && (h.types || ['Public']).includes('Public')).map((h) => [h.date, short(h.name), h.global ? 1 : 0]) };
  return S;
}
const sizeOf = (d) => (Array.isArray(d) ? d.length : Object.keys(d || {}).length);

// read them all, one after the other. was: the book as it stands → the new one; nothing is thrown, what failed stands in failed
export async function readKnown({ fetchFn = fetch, now = Date.now, was = null, only = null, ua = 'MareLiberum-session/1.0 (+https://mareliberum.dev)', gapMs = KREAD.gapMs } = {}) {
  const year = new Date(now()).getUTCFullYear(), out = { format: 'known-tables/1', at: new Date(now()).toISOString(), full: only ? was?.full || was?.at || null : new Date(now()).toISOString(), sources: { ...(was?.sources || {}) }, tables: { ...(was?.tables || {}) }, ...(was?.lost ? { lost: was.lost } : {}), linecut: !only || only('limits:') ? LINECUT : was?.linecut || 1 }, failed = [];
  for (const [name, s] of Object.entries(sources(year))) {
    if (only && !only(name)) continue;
    try {
      // a source that is asked for one row at a time (each): a row that does not come stays as it was
      if (s.each) { const old = out.tables[name] || {}, t = {}; for (const [k, path] of s.each) { try { const r = await fetchFn(`${s.uri}${path}`, { headers: { 'user-agent': ua, accept: 'application/json' }, signal: AbortSignal.timeout(KREAD.ms) }); if (!r.ok) throw new Error(String(r.status)); const v = s.one(k, await r.text()); if (v) t[k] = v; } catch { if (old[k]) t[k] = old[k]; } if (gapMs) await new Promise((ok) => setTimeout(ok, gapMs)); }
        if (sizeOf(t) < s.least) throw new Error(`only ${sizeOf(t)} rows, ${s.least} expected`); out.tables[name] = t; out.sources[name] = { by: s.by, uri: s.uri, licence: s.licence, at: new Date(now()).toISOString(), hash: `sha256:${createHash('sha256').update(JSON.stringify(t)).digest('hex')}`, rows: sizeOf(t) }; continue; }
      const r = await fetchFn(s.uri, { headers: { 'user-agent': ua, accept: s.html ? 'text/html, */*;q=0.1' : 'application/json, text/csv;q=0.9, */*;q=0.1', ...(s.html ? { 'accept-language': 'en' } : {}) }, signal: AbortSignal.timeout(KREAD.ms) }); if (!r.ok) throw new Error(`status ${r.status}`);
      const b = Buffer.from(await r.arrayBuffer()); if (b.length > KREAD.bytes) throw new Error('too long');
      const t = s.take(s.open ? await s.open(b) : b.toString('utf8')), n = sizeOf(t), before = sizeOf(out.tables[name]); if (!s.moves && (n < s.least || n < before * 0.8)) throw new Error(`only ${n} rows, ${Math.max(s.least, Math.ceil(before * 0.8))} expected`);
      if (s.moves) { const lost = { ...(out.lost || {}) }; for (const id of Object.keys(t)) delete lost[id]; for (const id of Object.keys(out.tables[name] || {})) if (!t[id]) lost[id] = out.at.slice(0, 10); out.lost = lost; }
      out.tables[name] = t; out.sources[name] = { by: s.by, uri: s.uri, licence: s.licence, at: new Date(now()).toISOString(), hash: `sha256:${createHash('sha256').update(b).digest('hex')}`, rows: n };
    } catch (e) { failed.push({ name, why: String(e?.message || e).slice(0, 120) }); }
    if (gapMs) await new Promise((r) => setTimeout(r, Math.max(gapMs, s.rest || 0)));
  }
  // the holidays of a year that is over leave the book
  for (const k of Object.keys(out.tables)) if (/^holidays:/.test(k) && Number(k.slice(-4)) < year) { delete out.tables[k]; delete out.sources[k]; }
  return { book: out, failed };
}
