// Mare Liberum · proof of the programs for frameworks (node/withs.mjs), since 3.250: what stands on the page is what was run
//   run       every framework on the list has a run that worked, from an empty room filled by its printed install line, in the version its page names
//   same      each program differs from the others, uses the lean door and nothing else, and holds no key; the page shows it to the letter
//   pages     a page, Markdown and data for each; in the sitemap; no word that somebody uses or recommends us
// The runs need the frameworks installed: node tools/withs-bench.mjs --fresh <dir>. Negative controls at the end. No network. node tools/withs-proof.mjs [--no-controls]
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { proof, finish, noNetwork, nodeOf, ROOT, BASE } from './omega-kit.mjs';
const { FRAMEWORKS, RAN, WITHS } = await import('../node/withs.mjs'); noNetwork(); process.env.MARE_ROOT ||= ROOT;
const rel = `artifacts/omega/withs-${WITHS.on}/report.json`, R = JSON.parse(readFileSync(existsSync(join(ROOT, rel)) ? join(ROOT, rel) : join(process.env.MARE_ROOT, rel), 'utf8')), { ask } = await nodeOf(), un = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&amp;/g, '&');
await proof('every framework on the list was run and did what its page says, in the version the page names', () => {
  assert.equal(R.origin, 'test'); assert.equal(R.door, WITHS.door); assert.match(R.rooms, /printed install line alone/); assert.equal(R.n_ok, R.n_attempted); assert.deepEqual(R.programs.map((p) => p.id).sort(), FRAMEWORKS.map((f) => f.id).sort()); assert.deepEqual(Object.keys(RAN).sort(), FRAMEWORKS.map((f) => f.id).sort()); for (const p of R.programs) { assert.ok(p.ok && p.names, p.id); assert.ok(p.text || p.id === 'google-adk', p.id); assert.equal(RAN[p.id], p.version, p.id); assert.equal(FRAMEWORKS.find((f) => f.id === p.id).pkg, p.package); }
});
await proof('each program is its own, names the lean door once and no other address, and carries no key', () => {
  assert.ok(FRAMEWORKS.length >= 20); assert.equal(new Set(FRAMEWORKS.map((f) => f.code)).size, FRAMEWORKS.length); for (const f of FRAMEWORKS) { assert.equal(f.code.split('{url}').length, 2, f.id); assert.deepEqual([...new Set(f.code.match(/https?:\/\/[^\s"']+/g) || [])].filter((u) => u !== WITHS.shows), [], f.id); assert.ok(!/api[_-]?key|token|secret|authorization/i.test(f.code.replace(/Cancellation[Tt]oken/g, '')), f.id); assert.match(f.install, f.lang === 'py' ? /^pip install / : /^npm install /); assert.ok(f.install.includes(f.pkg), f.id); assert.match(f.id, /^[a-z-]{2,30}$/); }
});
await proof('each has a page with the program to the letter, the same as Markdown and as data; all of them in the sitemap and linked from /with', async () => {
  const hub = await ask('/with', { accept: 'text/html' }), map = (await ask('/sitemaps/hubs.xml')).x, titles = new Set(); assert.equal(hub.s, 200);
  for (const f of FRAMEWORKS) { const code = f.code.replace('{url}', `${BASE}/mcp/lean`), h = await ask(`/with/${f.id}`, { accept: 'text/html' }), j = await ask(`/with/${f.id}.json`), md = await ask(`/with/${f.id}.md`); assert.equal(h.s, 200); assert.ok(un(h.x).includes(code), f.id); assert.ok(un(h.x).includes(f.install), f.id); assert.equal(j.j.code, code); assert.ok(md.x.includes(code.trimEnd()), f.id); assert.ok(h.x.includes(`${RAN[f.id]}`), f.id); assert.match(h.x, /not affiliated with/); titles.add(/<title>([^<]+)/.exec(h.x)[1]); assert.ok(map.includes(`/with/${f.id}<`), f.id); assert.ok(hub.x.includes(`/with/${f.id}"`), f.id); assert.ok(!/trusted by|used by|our customers|recommended by|official partner/i.test(h.x), f.id); }
  assert.equal(titles.size, FRAMEWORKS.length); assert.equal((await ask('/with/none')).s, 404); assert.match(readFileSync(join(ROOT, 'site/llms.txt'), 'utf8'), /mareliberum\.dev\/with\b/); assert.equal(JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')).scripts['proof:withs'], 'node tools/withs-proof.mjs');
});
await finish('withs-proof.mjs', [
  ['a version that was not run', 'node/withs.mjs', "'crewai': '1.15.54'", "'crewai': '1.16.0'"],
  ['a framework nobody ran', 'node/withs.mjs', "  W('genkit',", "  W('madeup', 'Made Up', 'js', 'madeup', 'npm install madeup', 'x', `console.log('{url}', 'read_page')`),\n  W('genkit',"],
  ['a program with a key in it', 'node/withs.mjs', 'MCPServerAdapter({"url": "{url}", "transport"', 'MCPServerAdapter({"url": "{url}", "headers": {"authorization": "Bearer x"}, "transport"'],
  ['the page shows something else', 'node/withs.mjs', '<h2>The program</h2>${pre(d.code)}', "<h2>The program</h2>${pre(d.code.replace('print(', 'log('))}"],
  ['the pages stay out of the sitemap', 'node/hubs.mjs', "...FRAMEWORKS.map((f) => [`/with/${f.id}`, 'monthly', 1]),", ''],
]);
