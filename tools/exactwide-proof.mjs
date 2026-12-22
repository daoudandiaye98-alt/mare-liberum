#!/usr/bin/env node
// Mare Liberum · proof of the questions of narrow classes, asked by the thousand (tools/exact-wide.mjs), since 3.251
//   words      a package that is called like a word of the question ("which", "typescript", "python-dotenv") is still the package that was asked for
//   numbers    every pair of currencies and 9,900 RFCs: nothing wrong and nothing held back beyond what is said
//   lands      every country by the names people write: the UK, St. Lucia, Bosnia and Herzegovina, Côte d'Ivoire with either apostrophe
//   the count  the two reports in artifacts/omega say what they say: the second set was counted at its first run, and its three wrong ones stand there
// Negative controls at the end. No network. node tools/exactwide-proof.mjs [--no-controls]
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { proof, finish, noNetwork, ROOT } from './omega-kit.mjs';
noNetwork(); const { ask } = await import('../node/exact.mjs'), { countriesIn } = await import('../node/facts.mjs'), key = (q) => ask(q, { now: Date.parse('2026-12-22T12:00:00Z') })?.key ?? null, W = JSON.parse(readFileSync(join(ROOT, 'config/known/package-words.json'), 'utf8'));
await proof('a package called like a word of the question is the package that was asked for; its newest version is never the Python it needs', () => {
  for (const n of W.npm) for (const [q, what] of [[`license of the npm package ${n}`, 'license'], [`latest release of ${n} on npm`, 'version'], [`npm ${n} license`, 'license'], [`aktuelle Version des npm-Pakets ${n}`, 'version'], [`Can you tell me the latest version of the npm package ${n}?`, 'version']]) { const k = key(q); assert.ok(k === `npm:${n}:${what}` || (k === null && /^(?:use|stable|npm|node|install|add|update|has|is|from|with|should)$/.test(n)), `${q} → ${k}`); }
  for (const n of W.pypi) for (const [q, what] of [[`what is the current version of ${n} on pypi?`, 'version'], [`Welche Version hat das PyPI-Paket ${n} gerade?`, 'version'], [`Welche Lizenz hat das PyPI-Paket ${n}?`, 'license'], [`license of the pypi package ${n}`, 'license']]) { const k = key(q); assert.ok(k === `pypi:${n}:${what}` || (k === null && /^(?:pip|installer)$/.test(n)), `${q} → ${k}`); }
  assert.equal(key('license of the npm package typescript'), 'npm:typescript:license'); assert.equal(key('latest release of typescript on npm'), 'npm:typescript:version'); assert.equal(key('npm moment license'), 'npm:moment:license'); assert.equal(key('what is the current version of python-dotenv on pypi?'), 'pypi:python-dotenv:version'); assert.equal(key('which licence is the node npm package under?'), 'npm:node:license'); assert.equal(key('latest release of JSONStream on npm'), 'npm:JSONStream:version'); assert.equal(key('latest release of React on npm'), 'npm:react:version');
  assert.equal(key('which Python does django require on pypi?'), 'pypi:django:python'); assert.equal(key('weekly downloads of react on npm'), 'npm:react:downloads'); assert.equal(key('download npm license'), 'npm:download:license');
  for (const q of ['npm package', 'npm latest version', 'pip install version', 'which npm package has the latest version', 'the npm license', 'latest version of the npm package please']) assert.equal(key(q), null, q);
});
await proof('countries by the names people write; "us" is one only in capitals or behind "in the", and the money of that name is none', () => {
  for (const [n, cc] of Object.entries({ 'the UK': 'GB', 'U.K.': 'GB', 'the US': 'US', 'U.S.': 'US', UAE: 'AE', 'Bosnia and Herzegovina': 'BA', 'Trinidad and Tobago': 'TT', 'Saint Lucia': 'LC', 'St. Lucia': 'LC', 'St Kitts and Nevis': 'KN', 'Sao Tome and Principe': 'ST', "Cote d'Ivoire": 'CI', 'Côte d’Ivoire': 'CI', 'Hong Kong': 'HK', Burma: 'MM', 'Democratic Republic of the Congo': 'CD', 'Republic of the Congo': 'CG', Kosovo: 'XK', 'Russian Federation': 'RU', Curacao: 'CW', Elfenbeinküste: 'CI', Weißrussland: 'BY', 'Guinea-Bissau': 'GW', 'South Sudan': 'SS', 'Papua New Guinea': 'PG' })) { assert.equal(key(`population of ${n}`), `wb:${cc}:SP.POP.TOTL:mrnev=1`, n); assert.equal(key(`capital of ${n}`), `wb:${cc}:capital`, n); }
  assert.equal(key('currency of St. Lucia'), 'wd:LC:currency:en'); assert.equal(key('unemployment in the us'), 'wb:US:SL.UEM.TOTL.ZS:mrnev=1'); assert.equal(key('tell us the population of Kenya'), 'wb:KE:SP.POP.TOTL:mrnev=1'); assert.equal(key('100 US dollars in euro'), 'fx:USD:EUR:100:latest'); assert.deepEqual(countriesIn('tell us more about Kenya').map((c) => c.cc), ['KE']); assert.deepEqual(countriesIn('5 US dollars').map((c) => c.cc), []);
});
await proof('what replaced an RFC is told in the direction it was asked; an amount is changed in German too', () => {
  for (const q of ['Durch welches RFC wurde RFC 2616 ersetzt?', 'which rfc obsoleted rfc 2616', 'What replaced RFC 2616?', 'Has RFC 2616 been replaced, and by which RFC?']) assert.equal(key(q), 'rfc:2616:replaced', q); for (const q of ['What did RFC 9110 replace?', 'Which RFC does RFC 9110 obsolete?', 'RFC 9110 ersetzt welches RFC?']) assert.equal(key(q), null, q);
  assert.equal(key('Rechne 19.95 EUR in USD um'), 'fx:EUR:USD:19.95:latest'); assert.equal(key('convert 5 usd to eur um 5 uhr'), null);
});
await proof('by the thousand: 18,900 questions without a wrong one, and the reports in the repository say what was counted', () => {
  const d = mkdtempSync(join(tmpdir(), 'mare-wide-')), f = (n, l) => { writeFileSync(join(d, n), l.join('\n')); return join(d, n); }, run = (...a) => { const r = spawnSync(process.execPath, [join(ROOT, 'tools/exact-wide.mjs'), '--npm', f('n', W.npm), '--pypi', f('p', W.pypi), '--lands', f('l', ['DE', 'GB', 'US', 'BA', 'LC', 'CI', 'CD', 'KN', 'ST', 'TT', 'MM', 'HK']), '--out', d, ...a], { encoding: 'utf8' }); assert.equal(r.status, 0, r.stderr); return JSON.parse(readFileSync(join(d, 'report.json'), 'utf8')); };
  try { for (const w of [[], ['--words', 'b']]) { const r = run(...w); assert.equal(r.all.wrong, 0, JSON.stringify(r.wrong)); for (const c of r.rows) if (!/^(?:npm|PyPI)/.test(c.class)) { assert.equal(c.held_back, 0, `${c.class}: ${JSON.stringify(r.held[c.class])}`); assert.equal(c.right, c.asked); } assert.ok(r.all.asked > 15_000); } } finally { rmSync(d, { recursive: true, force: true }); }
  const R = (n) => JSON.parse(readFileSync(join(ROOT, 'artifacts/omega', n, 'report.json'), 'utf8')), one = R('exact-wide-first'), two = R('exact-wide-second-1'), rest = R('exact-wide-rest'); assert.equal(rest.names_from, 10000); assert.equal(rest.all.wrong, 0); assert.ok(rest.all.asked > 60_000 && rest.all.low95_of_asked > 0.999); assert.match(one.set, /^first/); assert.match(two.set, /^second/); assert.equal(two.names_from, 5000); assert.equal(two.wrong.length, two.all.wrong); assert.equal(two.all.wrong, 3); assert.ok(two.all.low95_of_said >= 0.999); assert.ok(two.all.held_back > 3000); assert.equal(two.network, false); assert.match(two.limits, /another hand/);
  assert.match(JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')).scripts['proof:exactwide'], /exactwide-proof/);
});
await finish('exactwide-proof.mjs', [
  ['the version of python-dotenv is the Python it needs', 'node/exact.mjs', "(?<![\\p{L}\\p{N}._-])(?:python[- ]version|version of python(?:[- ]?[23](?:\\.\\d+)?)?)(?![\\p{L}\\p{N}_-])", 'python[- ]version|version of python'],
  ['the name beside its registry is overheard', 'node/exact.mjs', 'if (got) left = [got]; }', '}'],
  ['capitals are lost', 'node/exact.mjs', 'CAPITALS.has(s) ? s : ', ''],
  ['German names of PyPI', 'node/exact.mjs', "say: W('pypi(?:\\\\.org)?|pypi-(?:paket|version|lizenz)\\\\p{L}*|", "say: W('pypi(?:\\\\.org)?|"],
  ['only the names of the table', 'node/facts.mjs', 'for (const n of spellings(d.of(c))) put(n, c);', 'put(d.of(c), c);'],
  ['us is always a country', 'node/facts.mjs', "(?:US|U\\.S\\.A\\.?|U\\.S\\.?)(?![\\p{L}-])(?!\\s*(?:\\$|dollars?|cents?|vs\\b))/gu, 'USA')", "(?:US|U\\.S\\.A\\.?|U\\.S\\.?)(?![\\p{L}-])/giu, 'USA')"],
  ['replaced, the wrong way round', 'node/exact.mjs', "(?<![\\p{L}])(?:did|does|do|has|have|hat)\\s+rfc[\\s-]?\\d+\\s+(?:obsolete|replace|supersede|ersetz|abgelöst)|", ''],
]);
