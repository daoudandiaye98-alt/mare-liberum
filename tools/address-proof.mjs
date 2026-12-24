#!/usr/bin/env node
// Mare Liberum · proof of what an address says (node/paths.mjs, since 3.259). An agent writes addresses by hand: letters that are not UTF-8, a stray per cent sign, .json behind a task.
//   words   caf%E9 is café, 100% stays 100%; a right address is read as before
//   doors   no door under any known path answers "the node hit an error" to such an address, in the languages of a program and of a browser
//   ending  /brain/web-scraping.json asks what /brain/web-scraping asks; package.json stays the file it is
import assert from 'node:assert/strict';
import { proof, finish, nodeOf, noNetwork } from './omega-kit.mjs';
import { plain, askedOf, knownPaths } from '../node/paths.mjs';
noNetwork(); const err = console.error; console.error = () => {}; const { ask, db } = await nodeOf({ cfg: { webFetch: async () => { throw new Error('no network'); }, dns: async () => [{ address: '203.0.113.1', family: 4 }] } }); void db;

await proof('an address that is not UTF-8 is read as the letters it means, a stray % stays, a right one is read as before', () => {
  for (const [a, b] of [['caf%C3%A9', 'café'], ['caf%E9', 'café'], ['100%', '100%'], ['100%25', '100%'], ['a%20b', 'a b'], ['%E0%A4%A', 'à¤%A'], ['', '']]) assert.equal(plain(a), b, a);
});
await proof('the ending .json behind a task is no part of the question; a file that bears it as its name keeps it', () => {
  for (const [a, b] of [['/brain/web-scraping.json', 'web scraping'], ['/brain/web-scraping', 'web scraping'], ['/brain/weather.json', 'weather'], ['/brain/package.json', 'package.json'], ['/brain/tsconfig.json', 'tsconfig.json'], ['/brain/fix-my-package.json', 'fix my package'], ['/brain/parse%20a.json', 'parse a.json'], ['/brain/caf%E9-in-Paris/', 'café in Paris'], ['/brain/node.js', 'node.js']]) assert.equal(askedOf(a), b, a);
});
await proof('/brain/<task>.json gives the same places as /brain/<task>', async () => {
  const lay = await ask('/lay', { method: 'POST', body: { task: 'web scraping of product prices', to: 'https://www.rfc-editor.org/rfc/rfc9309', title: 'robots.txt, the rule' } }); assert.ok(lay.s < 500, lay.x.slice(0, 200));
  const a = await ask('/brain/web-scraping', { ip: '203.0.113.31' }), b = await ask('/brain/web-scraping.json', { ip: '203.0.113.32' }); assert.equal(a.s, 200); assert.equal(b.s, 200); assert.equal(b.j.task, 'web scraping'); assert.equal(b.j.task, a.j.task); assert.deepEqual((b.j.paths || []).map((p) => p.id), (a.j.paths || []).map((p) => p.id));
});
await proof('no door says "the node hit an error" to a malformed address, neither to a program nor to a browser', async () => {
  const fronts = new Set(['/brain/', '/brain/plan/', '/ask/', '/job/', '/law/eu/', '/works/', '/works/by/', '/go/', '/rate/', '/mind/', '/e/', '/r/', '/read/', '/site/', '/check/', '/maker/', '/api/publisher/proof/', '/facts/', '/proof/', '/omega/', '/value/', '/d/', '/via/', '/reef/', '/zeugnis/', '/seen/', '/history/', '/deal/', '/atlas/', '/index/', '/guides/', '/agents/', '/with/', '/topics/', '/course/', '/wait/', '/brief/', '/bottle/', '/capsule/', '/delta/']);
  for (const p of knownPaths()) if (!/[{}:]/.test(p) && p.length > 1) fronts.add(`${p.replace(/\/+$/, '')}/`);
  const bad = []; let n = 0; for (const f of fronts) for (const accept of ['application/json', 'text/html']) { const r = await ask(`${f}caf%E9-100%25`, { accept, ip: `203.0.${n % 250}.${1 + (n >> 8)}` }); n++; if (r.s >= 500 && /hit an error|INTERNAL/.test(r.x)) bad.push(`${f} ${accept}`); }
  assert.ok(n > 300, `${n} asked`); assert.deepEqual(bad, []);
});

console.error = err;
await finish('address-proof.mjs', [
  ['the words read without a net', 'node/paths.mjs', "try { return decodeURIComponent(s); } catch { return String(s)", "{ return decodeURIComponent(s); } { return String(s)"],
  ['the ending kept in the question', 'node/paths.mjs', "(m && !/[ .]/.test(m[1]) && !FILE.test(m[1]) ? m[1] : raw)", '(raw)'],
  ['a file robbed of its name', 'node/paths.mjs', ' && !FILE.test(m[1])', ''],
  ['a mind read without a net', 'node/core.mjs', 'const id = plain(path.slice(5)), host = /^mare', 'const id = decodeURIComponent(path.slice(5)), host = /^mare'],
  ['a maker read without a net', 'node/makerdoor.mjs', 'makerHost(plain(path.slice(', 'makerHost(decodeURIComponent(path.slice('],
]);
