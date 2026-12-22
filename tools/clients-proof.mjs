// Mare Liberum · proof of the list "tried with" (node/testedwith.mjs, OMEGA-11), since 3.251: it holds what the runs say, and nothing more
//   list      every line stands in all four reports as one that worked, with the version tried; 20 or more; "called" only where a tool was called
//   page      both languages show it, say what was tried and on which day, and call nobody a user
//   reports   made on this machine against a node of its own (origin test), and counted right
// The runs themselves need the programs of other people installed: node tools/clients-bench.mjs --rooms <dir>. Negative controls at the end. No network.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { proof, finish, noNetwork, nodeOf, ROOT } from './omega-kit.mjs';
const { CLIENTS, TESTED, testedHtml } = await import('../node/testedwith.mjs');
noNetwork();
const at = (d) => join(ROOT, `artifacts/omega/clients-${d}-${TESTED.on}/report.json`), R = ['mcp', 'lean', 'sonar', 'app'].map((d) => JSON.parse(readFileSync(existsSync(at(d)) ? at(d) : at(d).replace(ROOT, process.env.MARE_ROOT || ROOT), 'utf8')));
await proof('the reports: a node of its own, four doors, counted right', () => {
  assert.deepEqual(R.map((r) => r.door), TESTED.doors); for (const r of R) { assert.equal(r.origin, 'test'); assert.equal(r.environment, 'local'); assert.equal(r.n_attempted, r.clients.length); assert.equal(r.n_ok, r.clients.filter((c) => c.ok).length); assert.equal(r.called, r.clients.filter((c) => c.ok && c.called !== false).length); assert.match(r.note, /not a number of users/); for (const c of r.clients) if (c.tools) assert.ok(c.tools > 0 && c.tools < 100, c.client); }
});
await proof('the list: each one worked at all four doors in the version named, 20 or more, called only where a tool was called', () => {
  assert.ok(CLIENTS.length >= 20); assert.equal(new Set(CLIENTS.map((c) => c[0])).size, CLIENTS.length); assert.equal(CLIENTS.length, R[0].clients.length, 'none is left out');
  for (const [id, , , v, kind, called] of CLIENTS) for (const r of R) { const c = r.clients.find((x) => x.client === id); assert.ok(c?.ok, `${id} at ${r.door}`); assert.equal(c.version, v, id); assert.equal(c.called === false ? 0 : 1, called, id); assert.equal({ 'command line': 'cli', javascript: 'js', python: 'py' }[c.kind], kind, id); }
});
const { ask } = await nodeOf();
await proof('both pages show it with the day, and say tried, never used', async () => {
  for (const [p, day, tried] of [['/mcp-server', '22 December 2026', /Tried with 30 clients/], ['/de/mcp-server', '22. Dezember 2026', /Mit 30 Programmen ausprobiert/]]) { const a = await ask(p, { accept: 'text/html' }); assert.equal(a.s, 200); assert.match(a.x, tried); assert.ok(a.x.includes(day), p); const part = a.x.slice(a.x.indexOf('id="tested"')).split('</table>')[0]; for (const c of CLIENTS) assert.ok(part.includes(`${c[1]} ${c[3]}`), c[1]); assert.match(part, new RegExp(`${CLIENTS.filter((c) => c[5]).length} (?:also called a tool|haben auch ein Werkzeug aufgerufen)`)); assert.ok(!/\b(?:users|customers|Nutzer|Kunden|trusted by|partner)\b/i.test(part), p); }
  assert.ok(testedHtml('en').includes('through a model'));
});
await proof('package.json runs this proof', () => { assert.equal(JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')).scripts['proof:clients'], 'node tools/clients-proof.mjs'); });
process.env.MARE_ROOT ||= ROOT;
await finish('clients-proof.mjs', [
  ['a version nobody tried', 'node/testedwith.mjs', "'fastmcp', '4.2.11'", "'fastmcp', '4.2.12'"],
  ['a connection told as a call', 'node/testedwith.mjs', "'2.1.356', 'cli', 0]", "'2.1.356', 'cli', 1]"],
  ['one that was not tried', 'node/testedwith.mjs', "  ['inspector',", "  ['cursor', 'Cursor', 'cursor', '3.0', 'cli', 0],\n  ['inspector',"],
  ['the page keeps quiet about it', 'node/seo.mjs', '${testedHtml(lang)}\n', ''],
  ['tried told as used', 'node/testedwith.mjs', 'All of them connected', 'All of them are customers'],
]);
