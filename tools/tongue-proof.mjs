// Mare Liberum · proof of a question in German, French or Spanish (node/tongue.mjs), since 3.254
//   words    a word is found as it stands, without its ending, as a German compound, and as two words that mean one thing
//   silent   an English question stays as it is: no sentence of the open lists but a handful is taken for another language
//   both     the index is asked in both wordings and the better place of an entry counts; a shop in the asker's language goes before a foreign one
//   same     for an English question the answer is the one it was, entry for entry
// Negative controls at the end. No network. node tools/tongue-proof.mjs [--no-controls]
import assert from 'node:assert/strict';
import { writeFileSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { proof, finish, noNetwork, ROOT } from './omega-kit.mjs';
noNetwork(); const { inEnglish, wordIn, TONGUE } = await import('../node/tongue.mjs'), { createMem, hayOf, metaOf, bothWays } = await import('../node/mem.mjs'), { search, toTsq } = await import('../node/core.mjs');
const toks = (q) => toTsq(q).split('|').map((t) => t.trim().replace(/:\*$/, '')).filter(Boolean), en = (q) => (inEnglish(toks(q)) || []).join(' ');
await proof('a question in three languages comes out in the words tools use: whole words, endings, compounds, two words for one thing; names and short forms stay', () => {
  for (const [q, want] of [['Rechnung als PDF erstellen', 'invoice pdf create'], ['kann man damit E-Rechnungen prüfen', 'invoice check'], ['kann man damit E-Rechnungen pruefen', 'invoice check'], ['Wettervorhersage für eine Stadt', 'weather forecast city'], ['Aktienkurse abrufen', 'stock price get'], ['Produktbilder in Berlin', 'product image berlin'], ['Hotels in Köln buchen', 'hotel cologne book'], ['künstliche Intelligenz für Bilder', 'ai image'],
    ['créer une facture en pdf', 'create invoice pdf'], ['interroger une base de données sql', 'query database sql'], ['chercher des vols pas chers', 'search flight cheap'], ["capture d'écran d'un site web", 'screenshot website'], ['buscar vuelos baratos a Madrid', 'search flight cheap madrid'], ['generar una contraseña', 'generate password'], ['tipo de cambio de divisas', 'exchange rate currency']]) assert.equal(en(q), want, q);
  assert.equal(wordIn('Donaudampfschiff'), null); assert.equal(wordIn(''), null); assert.equal(wordIn(null), null); assert.ok(TONGUE.meanings >= 390 && TONGUE.words >= 1900, JSON.stringify(TONGUE));
});
await proof('an English question stays as it is, also with words another language shares; of 21,217 English sentences of the open lists no more than six are taken for another language', () => {
  for (const q of ['search cheap flights', 'brief note for a customer', 'gift card balance api', 'handy tool for die casting', 'la times news', 'control plane commands', 'firmware for a router', 'stripe mcp server', 'page web design tools', 'plants of the garden', 'client support chat', 'agentmail', 'kontent.ai', 'legal documents', '', 'mcp']) assert.equal(inEnglish(toks(q)), null, q);
  assert.equal(inEnglish([]), null);
  const l = gunzipSync(readFileSync(join(ROOT, 'lakes/open-lists.ndjson.gz'))).toString().split('\n').filter(Boolean).map((x) => JSON.parse(x).text).filter(Boolean), taken = l.filter((t) => inEnglish(toks(t))); assert.ok(l.length > 20000 && taken.length <= 6, `${taken.length} of ${l.length}: ${taken.slice(0, 8).join(' / ')}`);
});
const REG = 'urn:air:registry.modelcontextprotocol.io', row = (id, name, description, o = {}) => ({ id, display_name: name, type: 'application/mcp-server-card+json', kind: 'mcp', url: 'https://x.example.org/', publisher: id.split(':')[2], source: 'mcp-registry', quality: 0, tags: ['mcp'], description, endpoints: [{ transport: 'http', url: 'https://x.example.org/mcp' }], ...o });
const shop = (host, name, description) => row(`urn:air:${host}:ucp:shop`, name, description, { type: 'application/ucp+json', kind: 'merchant', source: 'ucp-stores', tags: [] });
const ROWS = [row(`${REG}:com.bill:pdf`, 'bill-maker', 'Create an invoice as PDF for your customer'), row(`${REG}:de.lotse:r`, 'Rechnungslotse', 'Eine Rechnung als PDF erstellen und prüfen'), row(`${REG}:com.sky:flights`, 'sky', 'Search cheap flights of all airlines'), row(`${REG}:com.db:sql`, 'asker', 'Query a SQL database with a plain question'), ...Array.from({ length: 60 }, (_, i) => row(`${REG}:com.odd${i}:x`, `odd${i}`, `PDF tool number ${i} for text and search`, { source: `s${i}` })),
  shop('shoes.example', 'Shoe World', 'Sells shoes for women. Free shipping'), shop('schuhe.example', 'Schuhhaus', 'Sells Schuhe, Damen und Herren. Versand frei'), shop('garten.example', 'Garten Paul', 'Sells Rasen. Versand frei')];
const dir = mkdtempSync(join(tmpdir(), 'mare-tongue-')); process.on('exit', () => rmSync(dir, { recursive: true, force: true })); writeFileSync(join(dir, 'sea.tsv'), [...ROWS].sort((a, b) => (a.id < b.id ? -1 : 1)).map((r) => `${r.id}\t${metaOf(r)}\t${hayOf(r)}\t${JSON.stringify(r)}\n`).join('')); const db = createMem({ file: join(dir, 'sea.tsv'), base: 'https://m.test' }); await db.words.ready;
const ask = async (q, o = {}) => (await search(db, { query: { text: q, filter: o.kind ? { kind: o.kind } : {} }, pageSize: 5, federation: 'none', ...o }, 'https://m.test')).results, name = (l) => l.map((e) => e.displayName);
await proof('a German, French or Spanish question finds what describes itself in English, and what speaks its own language is still there', async () => {
  for (const q of ['günstige Flüge suchen', 'chercher des vols pas chers', 'buscar vuelos baratos']) assert.equal(name(await ask(q))[0], 'sky', q); for (const q of ['Datenbank mit SQL abfragen', 'interroger une base de données SQL', 'consultar una base de datos SQL']) assert.equal(name(await ask(q))[0], 'asker', q);
  const r = name(await ask('Rechnung als PDF erstellen')); assert.equal(r[0], 'Rechnungslotse', r.join()); assert.equal(r[1], 'bill-maker', r.join()); assert.equal(new Set(r).size, r.length, 'each entry once');
  const f = (await db('mare_search', { tsq: toTsq('günstige Flüge suchen'), limit: 1, fit: true })).results[0]; assert.ok(f.fit.cover > 0.9 && f.fit.words >= 3, JSON.stringify(f.fit));
  { const one = name(await ask('Rechnung als PDF erstellen', { pageSize: 2 })), two = name(await ask('Rechnung als PDF erstellen', { pageSize: 2, pageToken: '2' })); assert.deepEqual([...one, ...two], name(await ask('Rechnung als PDF erstellen', { pageSize: 4 })), 'the pages follow each other'); }
});
await proof('a shop in the language of the question goes before one that only the English wording finds; the English question gets the English shop; nothing changes for an English question', async () => {
  const r = name(await ask('Schuhe Damen', { kind: 'merchant' })); assert.deepEqual(r.slice(0, 2), ['Schuhhaus', 'Shoe World'], r.join()); assert.equal(name(await ask('shoes women', { kind: 'merchant' }))[0], 'Shoe World');
  assert.deepEqual(bothWays([[500, 1], [300, 2]], [[600, 2], [500, 3], [900, 4]], (h) => h[1] === 4), [[630, 4], [600, 2], [500, 1], [500, 3]]); assert.deepEqual(bothWays([[500, 1]], [[400, 1]], () => false), [[500, 1]]);
  assert.match(JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')).scripts['proof:tongue'] || '', /tongue-proof/);
});
await finish('tongue-proof.mjs', [
  ['no ending is taken off', 'node/tongue.mjs', "ENDS.reduce((x, e) => x || (e !== 't' && f.endsWith(e) && f.length - e.length >= 3 ? whole(f.slice(0, -e.length)) : null), null) || BARE.get(bare(f)) || BARE.get(bare(flat(f)))", 'null'],
  ['a compound is not cut', 'node/tongue.mjs', 'if (f.length < 8) return null;', 'return null;'],
  ['two words for one thing stay two', 'node/tongue.mjs', 'const two = i + 1 < l.length ? PAIRS', 'const two = i > 999 ? PAIRS'],
  ['a word that is English too shows another language', 'node/tongue.mjs', '&& !BOTH.has(x.f) && !SAID.has(x.f)) shows++', ') shows++'],
  ['English words that only look alike are put into something', 'node/tongue.mjs', '|| NEVER.has(f) || /\\d/', '|| /\\d/'],
  ['one word is enough in a long sentence', 'node/tongue.mjs', 'Math.max(1, plain, Math.ceil(toks.length / 6))', '1'],
  ['the index is asked in one wording', 'node/mem.mjs', 'other = en ? await said(en) : null', 'other = null'],
  ['only the English wording counts', 'node/mem.mjs', "bothWays(own.top, other.top", "bothWays([], other.top"],
  ['a foreign shop counts like one of the own language', 'node/mem.mjs', 'export const ABROAD = 0.7', 'export const ABROAD = 1.3'],
  ['the fit is read from the first wording alone', 'node/mem.mjs', 'l.sort((a, b) => b.cover - a.cover)[0]', 'l[0]'],
]);
