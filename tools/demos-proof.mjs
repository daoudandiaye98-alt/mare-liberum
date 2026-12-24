// Proof of the five jobs done twice (since 3.261, order OMEGA II, §5.3; node/demos.mjs, tools/demos.mjs, config/demos.json).
//   file    what stands there was measured: whole numbers or nothing, the day, the version, what was opened; a file with a made-up field is no file
//   page    both ways side by side, also where the sea does not win; no word of the page asks for money or an account; the line to run it is there; JSON for programs
//   tool    the sign of the answer is fixed before anything is asked, a page counts as its text, the calls bear the name of the sea, nothing is bought
// Runs without the network: node tools/demos-proof.mjs   (exit code 1 when a proof or a control fails)
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { proof, say, finish, noNetwork, nodeOf, ROOT, BASE } from './omega-kit.mjs';
noNetwork(() => null);
const { badDemos, demosDoc, demosPage, loadDemos, DEMOS } = await import('../node/demos.mjs'), D = loadDemos(), twist = (f) => { const d = structuredClone(D); f(d); return badDemos(d); };

say('file');
await proof('five jobs, each with both ways measured; the ones that need none say so with null', () => { assert.equal(badDemos(D), null); assert.deepEqual(D.demos.map((x) => x.id), ['coding-error', 'which-tool', 'research', 'continuity', 'purchase']); for (const x of D.demos) { assert.ok(x.sea.holds, `${x.id}: what the sea gave did not hold the answer on the day it was measured`); assert.match(x.run, /^curl -s /); } });
await proof('a number that is no number, a missing day, a way without its places: no file, and the page says nothing', () => {
  for (const f of [(d) => { d.demos[0].sea.ms = 'fast'; }, (d) => { d.demos[1].usual.tokens = -3; }, (d) => { d.demos[2].sea.tokens = null; }, (d) => { d.demos[2].sea.at = []; }, (d) => { delete d.demos[3].price; }, (d) => { d.measured = 'today'; }, (d) => { d.node = null; }, (d) => { d.demos = []; }, (d) => { d.demos[4].usual.holds = 'yes'; }]) assert.ok(twist(f)); assert.equal(demosDoc(BASE, { ...D, node: 'x' }), null);
});

say('page');
const lost = structuredClone(D); lost.demos[0].sea.ms = 90_000; lost.demos[0].sea.holds = false;
await proof('both ways stand side by side with the same four numbers, also where the sea is slower or has nothing', () => { const h = demosPage(BASE, demosDoc(BASE, lost)); assert.match(h, /90\.00 s/); assert.match(h, /<b>no<\/b>/); for (const x of D.demos) { assert.ok(h.includes(`id="${x.id}"`)); assert.ok(h.includes(x.sea.tokens.toLocaleString('en-US')), x.id); } assert.equal((h.match(/<b>usual<\/b>/g) || []).length, 5); assert.equal((h.match(/<b>by the sea<\/b>/g) || []).length, 5); assert.match(h, /finding it is not counted/); { const b = lost.demos.filter((x) => x.usual.ms !== null), k = b.filter((x) => x.sea.ms > x.usual.ms).length, u = b.reduce((a, x) => a + x.usual.tokens, 0), w = b.reduce((a, x) => a + x.sea.tokens, 0); assert.ok(k > 0 && h.includes(`One call takes longer by the sea in ${k} of ${b.length}`), 'where the sea is slower the page says so'); assert.ok(h.includes(`${Math.round((1 - w / u) * 1000) / 10} % fewer`)); } assert.match(h, /no stranger has paid for anything yet/); assert.doesNotMatch(h, /undefined|\[object|NaN/); });
await proof('at the door: a page for people, JSON for programs, the addresses of this node, in the list of the hubs', async () => {
  const sea = await nodeOf(), j = await sea.ask('/demos'), h = await sea.ask('/demos', { accept: 'text/html' }); assert.equal(j.j.format, DEMOS.format); assert.equal(j.j.demos.length, 5); assert.ok(j.j.demos[0].run.includes(BASE) && !j.x.includes('https://mareliberum.dev/reef')); assert.match(h.h.get('content-type'), /text\/html/); assert.match(h.x, /<h1>Five jobs, each done twice<\/h1>/); assert.equal((await sea.ask('/demos.json', { accept: 'text/html' })).j.format, DEMOS.format); const { HUB_PATHS } = await import('../node/hubs.mjs'); assert.ok(HUB_PATHS.includes('/demos')); assert.ok((await sea.ask('/openapi.json')).j.paths['/demos.json']);
});

say('tool');
await proof('the measuring tool fixes the signs beforehand, reads a page as its text, comes under the own name, deletes the handoff it left and buys nothing', () => { const s = readFileSync(join(ROOT, 'tools/demos.mjs'), 'utf8'); assert.match(s, /UA = 'MareLiberum-session/); assert.match(s, /s\.accept === 'text\/html' \? textOf\(r\.text\)/); assert.match(s, /method: 'DELETE'/); assert.doesNotMatch(s, /\/api\/buy|x-payment|authorization/i); assert.match(s, /holds: runs\.every/); });

await finish('demos-proof.mjs', [
  ['any word is a number', 'node/demos.mjs', "if (w[k] !== null && !(Number.isInteger(w[k]) && w[k] >= 0)) return x.id;", 'if (w[k] === undefined) return x.id;'],
  ['where the sea has nothing the page says yes', 'node/demos.mjs', "w.holds ? 'yes' : '<b>no</b>'", "'yes'"],
  ['the source of a page counts as its text', 'tools/demos.mjs', "s.accept === 'text/html' ? textOf(r.text) : r.text", 'r.text'],
  ['the file is shown whatever stands in it', 'node/demos.mjs', 'if (!d || badDemos(d)) return null;', 'if (!d) return null;'],
]);
