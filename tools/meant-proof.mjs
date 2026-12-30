// Proofs of what a question about a package means (node/pkgname.mjs, the registries of node/exact.mjs, node/planways.mjs asksOnly, node/reuse.mjs one):
//   node tools/meant-proof.mjs            the proofs, then every rule broken once in a copy: the proof has to fail there
// On 29 December 2026 the live node was asked 56 plain questions. 23 came back with a wrong number that was called verified: "latest version of the nuget
// package Newtonsoft.Json" 2.0.2 (13.0.4), "license of the npm package lodash" 4.18.1 (MIT), "latest version of minecraft" 0.0.2, "of react native" the number
// of react. These proofs hold every one of them.
import assert from 'node:assert/strict';
import { proof, say, finish, noNetwork, nodeOf } from './omega-kit.mjs';

noNetwork();
const { meantPackage, MEANT, MEANT_PY } = await import('../node/pkgname.mjs'), { exactOf, readTask } = await import('../node/route.mjs'), { ask: oneAsk, canon } = await import('../node/exact.mjs'), { asksOnly } = await import('../node/planways.mjs');
const doors = (q) => (exactOf(readTask(q)) || []).filter((x) => /^exact-(?:npm|pypi)$/.test(x.id)).map((x) => `${x.id.slice(6)}:${x.value}`);

say('meant');
const NONE = ['latest version of minecraft', 'latest version of zoom', 'latest version of whatsapp', 'latest version of visual studio code', 'visual studio code latest version', 'latest version of adobe photoshop', 'latest version of unreal engine', 'aktuelle Version von Visual Studio Code', 'latest version of f-droid', 'latest version of the nuget package Newtonsoft.Json', 'latest nuget version of Serilog', 'latest version of the maven package com.google.guava:guava', 'latest version of the composer package laravel/framework', 'latest version of the hex package phoenix', 'latest version of the cocoapods pod Alamofire', 'latest version of the homebrew formula wget', 'latest version of the helm chart prometheus', 'latest version of the vscode extension prettier', 'latest version of the flutter package http on pub.dev', 'latest version of the R package dplyr on cran', 'latest version of the wordpress plugin akismet', 'latest version of the terraform provider aws', 'latest version of composer', 'latest version of gradle', 'latest version of the app', 'latest version of the linux kernel'];
await proof(`${NONE.length} questions that mean no package of npm or PyPI open none`, () => { for (const q of NONE) assert.deepEqual(doors(q), [], q); });
const SOME = { 'npm:react': ['latest version of react', 'react latest version', 'npm react latest version', 'latest version of react, please', 'latest version of react. Then tell me more', 'latest version of react.js'], 'npm:react-native': ['latest version of react native', 'react native latest version', 'dependencies of react native'], 'npm:tailwindcss': ['newest version of tailwind css', 'tailwindcss latest version', 'latest version of tailwind'], 'npm:left-pad': ['latest version of left-pad'], 'npm:@types/node': ['latest version of @types/node'], 'npm:nuget': ['latest version of the npm package nuget'], 'npm:foo': ['latest version of the package foo'], 'npm:@anthropic-ai/claude-code': ['latest version of claude code'], 'npm:next': ['latest version of next.js'], 'npm:drizzle-orm': ['latest version of drizzle orm', 'drizzle orm latest version'], 'npm:zod': ['latest version of zod compared to yup'], 'npm:express': ['dependencies of the npm package express'], 'npm:openai': ['latest version of openai'],
  'pypi:openai': ['latest version of the openai python package'], 'pypi:numpy': ['pip latest version of numpy', 'neueste Version von numpy', 'latest version of numpy'], 'pypi:anthropic': ['latest version of anthropic'], 'pypi:torch': ['newest version of pytorch'], 'pypi:scikit-learn': ['latest version of scikit learn'] };
await proof(`${Object.values(SOME).flat().length} questions that mean one lead to that one, also where people write its name in two words`, () => { for (const [want, l] of Object.entries(SOME)) for (const q of l) assert.deepEqual(doors(q), [want], q); });
await proof('a name of two words that no list holds is no package, and the list of meant names holds only names a registry could keep', () => {
  assert.equal(meantPackage('latest version of apple pages', 'apple', { from: 18, to: 23 }), null); assert.equal(meantPackage('', '', {}), null); for (const [k, v] of [...Object.entries(MEANT), ...Object.entries(MEANT_PY)]) { assert.match(v, /^(?:@[a-z0-9][\w.-]*\/)?[a-z0-9][\w.-]*$/, k); assert.equal(k, k.toLowerCase()); }
});

say('the place that keeps it');
const AT = { 'maven:com.google.guava:guava:version': 'latest version of the maven package com.google.guava:guava', 'hex:phoenix:version': 'latest version of the hex package phoenix', 'pub:http:version': 'latest version of the flutter package http on pub.dev', 'pod:Alamofire:version': 'latest version of the cocoapods pod Alamofire', 'tf:hashicorp/aws:version': 'latest version of the terraform provider aws', 'tf:cloudflare/cloudflare:version': 'latest version of the terraform provider cloudflare/cloudflare', 'cran:dplyr:version': 'latest version of the R package dplyr on cran', 'wp:akismet:version': 'latest version of the wordpress plugin akismet', 'eol:composer:latest': 'latest version of composer', 'eol:apache-maven:latest': 'latest version of maven' };
await proof(`${Object.keys(AT).length} questions are read as the one place that keeps the thing, and asked again in the words of the sea they lead there again`, () => { for (const [k, q] of Object.entries(AT)) { const x = oneAsk(q); assert.equal(x?.key, k, q); assert.equal(oneAsk(canon(x))?.key, k, canon(x)); } });

const J = (d, s = 200) => new Response(typeof d === 'string' ? d : JSON.stringify(d), { status: s, headers: { 'content-type': 'application/json' } }), seen = [];
const net = async (u) => { u = String(u?.url || u); seen.push(u);
  if (/v3-flatcontainer\/newtonsoft\.json\//.test(u)) return J({ versions: ['12.0.1', '13.0.4', '14.0.0-beta1'] }); if (/repo1\.maven\.org.*guava/.test(u)) return J('<metadata><versioning><latest>34-rc</latest><release>33.8.0-jre</release></versioning></metadata>');
  if (/registry\.npmjs\.org\/([^/]+)\/latest/.test(u)) { const n = /org\/([^/]+)\//.exec(u)[1]; return J({ name: n, version: { react: '19.3.1', lodash: '4.18.1', express: '5.3.0' }[n] || '0.0.2', license: 'MIT', dependencies: { a: '1' } }); }
  if (/trunk\.cocoapods\.org/.test(u)) return J({ versions: [{ name: '5.12.2' }, { name: '5.9.1' }, { name: '6.0.0-beta.1' }] }); if (/crandb/.test(u)) return J({ Package: 'dplyr', Version: '1.2.1', License: 'MIT + file LICENSE' });
  if (/wttr\.in/.test(u)) return J({ current_condition: [{ temp_C: '7', humidity: '70', windspeedKmph: '10', weatherDesc: [{ value: 'Clear' }] }], weather: [{}, {}, {}] }); return J({ error: 'no' }, 404); };
const { ask } = await nodeOf({ cfg: { fetch: net, webFetch: net, sonarFetch: net } }); let n = 1; const result = async (q, more = '') => (await ask(`/brain?fmt=result&q=${encodeURIComponent(q)}${more}`, { ip: `198.51.100.${n++}` })).j;
await proof('the answer is the value of that place, with its address and the line that checks it: 13.0.4 and not the npm package called nuget', async () => {
  const a = await result('latest version of the nuget package Newtonsoft.Json'); assert.equal(a.status, 'verified'); assert.equal(a.answer.value, '13.0.4'); assert.match(a.sources[0].uri, /api\.nuget\.org/); assert.match(a.verification.again, /^curl -s '.*nuget.*# 13\.0\.4$/); assert.ok(a.sources[0].content_hash);
  const m = await result('latest version of the maven package com.google.guava:guava'); assert.equal(m.answer.value, '33.8.0-jre'); assert.match(m.verification.again, /maven-metadata\.xml/); const p = await result('latest version of the cocoapods pod Alamofire'); assert.equal(p.answer.value, '5.12.2', 'the list of CocoaPods is in no order, and 5.12 is newer than 5.9');
  const c = await result('latest version of the R package dplyr on cran'); assert.equal(c.answer.value, '1.2.1'); assert.equal(c.status, 'answered', 'read from a mirror, so it is not called verified');
});
await proof('the licence of a package is its licence, its dependencies are a way to its record, and neither is a version', async () => {
  const l = await result('license of the npm package lodash'); assert.equal(l.answer.value, 'MIT'); const d = await result('dependencies of the npm package express'); assert.equal(d.status, 'partial'); assert.equal(d.answer.value, undefined); assert.match(d.answer.way.address, /registry\.npmjs\.org\/express\/latest/);
  const react = await result('latest version of react'); assert.equal(react.answer.value, '19.3.1'); assert.equal(react.status, 'verified');
});
await proof('the degrees of now answer the weather of now, never the weather of tomorrow or a question for rain', async () => {
  const t = await result('weather in Berlin'); assert.equal(t.answer.value, 7); for (const q of ['weather tomorrow in Berlin', 'will it rain in Hamburg']) { const x = await result(q); assert.notEqual(x.status, 'verified', q); assert.equal(x.answer?.value, undefined, q); }
  assert.equal(asksOnly('Wetter in Köln heute', { id: 'weather:Cologne' }), true); assert.equal(asksOnly('Wetter am Wochenende in Köln', { id: 'weather:Cologne' }), false);
});
await proof('with open=0 nothing is opened: the place and the field are handed over, and a place that does not know the name gives no number', async () => {
  const k = seen.length, a = await result('latest nuget version of Serilog', '&open=0'); assert.equal(seen.length, k); assert.equal(a.status, 'partial'); assert.match(a.answer.way.address, /serilog/); const b = await result('latest nuget version of Serilog'); assert.equal(b.status, 'partial'); assert.equal(b.answer.value, undefined); assert.match(b.verification.limitations[0], /404/);
});
await proof('a list of issues or of hits is no source of a version, whatever number stands in it', async () => {
  const { judge, classOf } = await import('../node/sonarjudge.mjs'), q = 'latest version of visual studio code', text = JSON.stringify({ total_count: 2, items: [{ title: '[Program] visual studio code version 0.2.6', updated_at: new Date().toISOString(), body: 'visual studio code release 0.2.6' }] });
  assert.equal(classOf(q), 'package.version'); assert.equal(judge('package.version', q, text, { endpoint: 'https://api.github.com/search/issues?q=version+visual+studio+code' }).stage, 'opened'); assert.notEqual(judge('package.version', 'latest version of react', JSON.stringify({ name: 'react', version: '19.3.1' }), { endpoint: 'https://registry.npmjs.org/react/latest' }).stage, 'opened');
});

await finish('meant-proof.mjs', [
  ['a name that goes on is cut off', 'node/pkgname.mjs', "tail = ends ? [] : goesOn(s.slice(to), false), head = goesOn(s.slice(0, from), true)", 'tail = [], head = []'],
  ['another registry does not count', 'node/pkgname.mjs', 'if (ELSEWHERE.test(s) && !reg) return null;', ''],
  ['any word is a package', 'node/pkgname.mjs', "return book || reg || py || npm || PACKAGE.test(s) || (SHAPED.test(n) && !WORLD.has(n.toLowerCase())) ? { name: n, registry } : null;", 'return { name: n, registry };'],
  ['two words are never one package', 'node/pkgname.mjs', "[all.join('-'), all.join('')].find((x) => bookName(x)) || null", 'null'],
  ['the place is not asked first', 'node/reuse.mjs', "const got = one ? await Promise.resolve(one(q)).catch(() => null) : null;", 'const got = null;'],
  ['the door is opened whatever is asked', 'node/reuse.mjs', 'row = row0 && asksOnly(q, row0) ? row0 : null', 'row = row0'],
  ['tomorrow is now', 'node/reuse.mjs', 'if (later(row)) return x;', ''],
  ['a mirror counts as the place itself', 'node/exact.mjs', "stage = w.own && !w.mirror ? 'verified' : 'answered'", "stage = 'verified'"],
  ['the versions of CocoaPods are taken in their order', 'node/exact.mjs', "l.reduce((a, b) => (a.localeCompare(b, 'en', { numeric: true }) >= 0 ? a : b))", 'l[l.length - 1]'],
  ['a hit list counts as a register', 'node/sonarjudge.mjs', String.raw`{ not: /api\.github\.com\/search\/|\/-\/v1\/search|hub\.docker\.com\/v2\/search|packagist\.org\/search|hn\.algolia\.com|stackexchange\.com/, drop:`, '{ drop:'],
  ['open=0 opens', 'node/core.mjs', "if (/^(?:0|false|no)$/i.test(String(a.open ?? '')) || ctx.readOnly || immune.atRest?.('open')) return { x, a: null };", ''],
]);
