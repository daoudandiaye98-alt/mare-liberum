// Proof of the pages of EU law (3.187.0, node/eulaw.mjs, node/pages.mjs lawArticlePage/lawActPage/lawListPage, node/core.mjs /law/eu):
//   read      the act is asked for at the EU Publications Office as XHTML in English, once a day, never at EUR-Lex
//   pages     /law/eu lists the acts; /law/eu/<CELEX> lists the articles with their headings; /law/eu/<CELEX>/<n> is one article
//             with its neighbours, the source and structured data (Legislation); these pages are open to search engines
//   forms     the same article as JSON (.json) and as Markdown (?article=<n> for an agent that asks for no HTML), both noindex
//             with the page as canonical; a missing article is 404, a wrong number 400, the archive silent 502; nothing made up
//   map       /sitemaps/law.xml names the list, each act the archive gave and each of its articles; the map of maps names it;
//             IndexNow is told /law/eu every day
// Runs without the network: node tools/law-proof.mjs   (exit code 1 when a proof fails)
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
for (const k of ['MARE_TOLL', 'MARE_ENGINE', 'MARE_FAIR', 'MARE_STATE', 'MARE_DB_URL', 'MARE_DB_KEY', 'MARE_DB_SECRET']) delete process.env[k];
let passed = 0, failed = 0;
const proof = async (name, fn) => { try { await fn(); passed++; console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 6).join('\n       ')}`); } };
const imp = (f) => import(pathToFileURL(join(ROOT, 'node', f)).href);

// a piece of the Official Journal for the GDPR (three articles), and nothing for any other act
const OJ = '<html><head><title>L_2016119EN</title></head><body>'
  + '<div class="eli-subdivision" id="art_16"><p class="oj-ti-art">Article 16</p><div class="eli-title" id="art_16.tit_1"><p class="oj-sti-art">Right to rectification</p></div><p class="oj-normal">The data subject may have data rectified.</p></div>'
  + '<div class="eli-subdivision" id="art_17"><p class="oj-ti-art">Article 17</p><div class="eli-title" id="art_17.tit_1"><p class="oj-sti-art">Right to erasure</p></div><div id="017.001"><p class="oj-normal">1. The data subject shall have the right to erasure where:</p>'
  + '<table><tr><td><p>(a)</p></td><td><p>the data are no longer necessary;</p></td></tr></table></div></div>'
  + '<div class="eli-subdivision" id="art_18"><p class="oj-ti-art">Article 18</p><div class="eli-title" id="art_18.tit_1"><p class="oj-sti-art">Right to restriction of processing</p></div><p class="oj-normal">The data subject may restrict processing.</p></div></body></html>';
const asked = [];
globalThis.fetch = async (u, o = {}) => {
  const s = String(u?.url ?? u); asked.push({ url: s, accept: o.headers?.accept, lang: o.headers?.['accept-language'] });
  if (s === 'https://publications.europa.eu/resource/celex/32016R0679') return new Response(OJ, { headers: { 'content-type': 'application/xhtml+xml;charset=UTF-8' } });
  if (s.startsWith('https://publications.europa.eu/')) return new Response('', { status: 202 });
  throw new Error(`the proof does not use the network: ${s.slice(0, 80)}`);
};
createRequire(import.meta.url)('node:dns').promises.lookup = async () => [{ address: '93.184.216.34', family: 4 }];
for (const k of ['error', 'warn', 'info']) console[k] = () => {};
const log = console.log; console.log = (...a) => { if (typeof a[0] === 'string' && /^mare_/.test(a[0])) return; log(...a); };

const BASE = 'https://mare.test';
const core = await imp('core.mjs'), { createMem } = await imp('mem.mjs'), { memoryKv } = await imp('flow.mjs');
const { createLedger } = await imp('ledger.mjs'), { payConfig } = await imp('pay.mjs'), { immune } = await imp('immune.mjs');
const { articlesOf, EU_ACTS } = await imp('eulaw.mjs');
const dir = mkdtempSync(join(tmpdir(), 'mare-law-')), file = join(dir, 'sea.tsv');
process.once('exit', () => { try { rmSync(dir, { recursive: true, force: true }); } catch {} });
writeFileSync(file, ''); writeFileSync(join(dir, 'build.json'), JSON.stringify({ builtAt: '2026-12-10T05:59:45.676Z', entries: 0, lakes: {} }));
const db = createMem({ file, base: BASE }), kv = memoryKv();
const cfg = { base: BASE, kv, ledger: createLedger({}), pay: payConfig({}), site: {}, waitUntil: () => {}, creditSweepMs: 0 };
let net = 0;
const call = async (path, accept = 'text/html') => {
  const res = await core.handle(new Request(BASE + path, { headers: { 'user-agent': 'Mozilla/5.0', 'x-forwarded-for': `198.51.100.${(net++ % 250) + 1}`, accept } }), db, cfg);
  const text = res.body ? Buffer.from(await res.arrayBuffer()).toString('utf8') : '';
  let j = null; try { j = JSON.parse(text); } catch {}
  return { status: res.status, h: Object.fromEntries(res.headers), text, j };
};
immune.set({ mode: 'normal', rest: [], pace: { perMinute: 1_000_000, burst: 1_000_000 } });

await proof('read: the act is asked for at the Publications Office as XHTML in English, never at EUR-Lex; its articles with their headings', async () => {
  assert.deepEqual(articlesOf(OJ), [{ n: 16, title: 'Right to rectification' }, { n: 17, title: 'Right to erasure' }, { n: 18, title: 'Right to restriction of processing' }]);
  await call('/law/eu/32016R0679/17');
  const a = asked.filter((x) => x.url.includes('32016R0679'));
  assert.ok(a.length >= 1); assert.ok(a.every((x) => /application\/xhtml\+xml/.test(x.accept) && x.lang === 'en'), JSON.stringify(a));
  assert.ok(!asked.some((x) => x.url.includes('eur-lex.europa.eu')));
});
await proof('pages: the list, the act with its articles, one article with its neighbours, the source and Legislation data; open to search engines', async () => {
  const list = await call('/law/eu'), act = await call('/law/eu/32016R0679'), one = await call('/law/eu/32016R0679/17');
  for (const r of [list, act, one]) { assert.equal(r.status, 200); assert.match(r.h['content-type'], /text\/html/); assert.equal(r.h['x-robots-tag'], undefined); }
  assert.ok(EU_ACTS.every((x) => list.text.includes(`href="/law/eu/${x.celex}"`)));
  assert.ok(act.text.includes('<a href="/law/eu/32016R0679/17">Article 17</a> – Right to erasure'));
  assert.match(one.text, /<title>GDPR Article 17 – Right to erasure \(official text\)<\/title>/);
  assert.ok(one.text.includes('href="/law/eu/32016R0679/16">← Article 16') && one.text.includes('href="/law/eu/32016R0679/18">Article 18 →'));
  assert.ok(one.text.includes('(a) the data are no longer necessary;') && !one.text.includes('restrict processing'));
  assert.ok(one.text.includes('"@type":"Legislation"') && one.text.includes('"legislationIdentifier":"CELEX:32016R0679"'));
  assert.ok(one.text.includes('rel="canonical" href="https://mare.test/law/eu/32016R0679/17"'));
});
await proof('forms: JSON and Markdown say the same text, noindex, with the page as canonical; 404, 400 and 502 are said, nothing made up', async () => {
  const j = await call('/law/eu/32016R0679/17.json'), m = await call('/law/eu/32016R0679?article=17', '*/*');
  assert.equal(j.j.article, 17); assert.equal(j.j.heading, 'Right to erasure'); assert.equal(j.j.prev, 16); assert.equal(j.j.next, 18);
  assert.equal(j.h['x-robots-tag'], 'noindex'); assert.equal(j.h.link, '<https://mare.test/law/eu/32016R0679/17>; rel="canonical"');
  assert.match(m.h['content-type'], /text\/markdown/); assert.ok(m.text.includes('(a) the data are no longer necessary;') && m.text.includes('Source: the official text'));
  assert.equal((await call('/law/eu/32016R0679/99')).status, 404); assert.equal((await call('/law/eu/NONSENSE', '*/*')).status, 400);
  assert.equal((await call('/law/eu/32024R1689/5')).status, 502, 'the archive gave nothing: said, not made up');
});
await proof('map: the list, the act and its articles; an act the archive did not give stays out; the map of maps names it; IndexNow is told /law/eu', async () => {
  const r = await call('/sitemaps/law.xml', 'application/xml');
  const locs = [...r.text.matchAll(/<loc>([^<]+)<\/loc>/g)].map((x) => x[1]);
  assert.deepEqual(locs, ['https://mare.test/law/eu', 'https://mare.test/law/eu/32016R0679', 'https://mare.test/law/eu/32016R0679/16', 'https://mare.test/law/eu/32016R0679/17', 'https://mare.test/law/eu/32016R0679/18']);
  assert.ok((await call('/sitemap.xml', 'application/xml')).text.includes('https://mare.test/sitemaps/law.xml'));
  assert.ok(core.INDEX_LISTS().includes('/law/eu'));
});

console.log(`\n${passed} proofs held, ${failed} failed`);
process.exit(failed ? 1 : 0);
