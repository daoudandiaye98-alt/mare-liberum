#!/usr/bin/env node
// Mare Liberum · proof of finding a note again (node/recall.mjs), since 3.250
//   two voices   another word of the same meaning, a rare word, a name as it is written and three words in a row each bring the note; together more than alone
//   nothing      a question that fits no note gets none; no question and no notes neither; what is odd in a note breaks nothing
//   the mind     GET /m/<key>?q= answers with both voices, tags count, what was replaced stays out
//   the count    the reports of tools/recall-wide.mjs were made with this code and leave out what chose it
// Negative controls at the end. No network. node tools/recall-proof.mjs [--no-controls]
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { proof, finish, noNetwork, nodeOf, ROOT } from './omega-kit.mjs';
noNetwork(); const { recall, RECALL } = await import('../node/recall.mjs'), { rank } = await import('../node/sense.mjs'), J = (f) => JSON.parse(readFileSync(join(ROOT, f), 'utf8'));
const N = ['The user likes trail shoes in a wide fit.', 'Invoices go to billing@example.org on the first of the month.', 'nginx: client_max_body_size was raised to 40m for the uploads.', 'Der Hund heißt Balu und verträgt kein Huhn.', 'The meeting with the tax office is on 14 January 2027.', 'The staging server runs in Helsinki, the backup in Falkenstein.', 'Deploys are allowed between five and thirty five minutes past the hour.', 'The colour of the brand is a deep sea blue, #0b2a4a.'];
const first = (q, l = N) => recall(q, l)[0]?.i, five = (q, l) => recall(q, l).slice(0, 5).map((x) => x.i);
await proof('the same meaning in another word or language, a name as it is written, three words in a row: the note comes first', () => {
  assert.equal(first('what footwear does the person prefer'), 0); assert.equal(first('Wann ist der Termin beim Finanzamt'), 4); assert.equal(first('client_max_body_size'), 2); assert.equal(first('where does the backup live'), 5); assert.equal(first('what does the dog not tolerate'), 3); assert.equal(first('when are deploys allowed'), 6); assert.equal(first('brand color'), 7);
  // the wording decides between notes that share their words, the meaning between notes that share none
  const L = ['the limit of the api is 60 calls a minute', 'a minute of calls costs the api nothing up to the limit', 'the api calls it a limit']; assert.equal(first('limit of the api', L), 0); assert.ok(recall('x', L).length === 0);
});
await proof('nothing fits: nothing comes; no question, no notes, odd notes: an empty list or the rest of the list, never an error; the same twice', () => {
  assert.deepEqual(recall('quantum chromodynamics lattice', N), []); assert.deepEqual(recall('', N), []); assert.deepEqual(recall('dog', []), []); assert.deepEqual(recall('   ', N), []); assert.equal(first('dog', ['', null, undefined, 7, 'the dog sleeps'].map((x) => ({ text: String(x ?? '') }))), 4); assert.deepEqual(recall('which server and where', N), recall('which server and where', N)); assert.equal(first('groceries', [{ text: 'milk and bread', tag: 'groceries' }, { text: 'a book', tag: 'gift' }]), 0, 'a tag counts');
  const many = Array.from({ length: 300 }, (_, i) => `Note ${i}: ${N[i % N.length]} ${'word '.repeat(40)}`), t = performance.now(); recall('where does the backup live and what is the dog called', many); assert.ok(performance.now() - t < 1500, 'three hundred long notes');
});
await proof('no worse on the two lists of the house, and better on questions of strangers by the reports, which leave out what chose the sum', () => {
  const M = J('config/known/memory-bench.json'); for (const k of ['items', 'items2']) { const L = M[k], T = L.map((x) => x[0]), at = (f) => L.filter(([, q], i) => f(q, T).slice(0, 5).some((x) => x.i === i)).length; assert.ok(at(recall) >= at((q, n) => rank(q, n, { least: 0.05 })), k); assert.ok(at(recall) >= (k === 'items' ? 48 : 27)); }
  for (const [f, least] of [['recall-wide-rest', 0.945], ['recall-wide-many', 0.93]]) { const R = J(`artifacts/omega/${f}/report.json`); assert.match(R.used_for_building, /^no:/); assert.ok(R.asked > 1500); assert.ok(R.now.among_five.share >= least, `${f}: ${R.now.among_five.share}`); assert.ok(R.now.among_five.share > R.until_3_250.among_five.share && R.now.first.share > R.until_3_250.first.share, f); }
});
const { ask } = await nodeOf();
await proof('the mind answers with both voices; a tag counts, a replaced note stays out, the notes stay behind their key', async () => {
  const at = `/m/${(await ask('/m/new')).j.mind.split('/m/')[1]}`; for (const n of N) assert.equal((await ask(`${at}/add?note=${encodeURIComponent(n)}`)).s, 200); const get = async (q) => (await ask(`${at}?q=${encodeURIComponent(q)}`)).j.notes.map((n) => n.text);
  assert.equal((await get('where does the backup live'))[0], N[5]); assert.equal((await get('client_max_body_size'))[0], N[2]); assert.equal((await get('when are deploys allowed'))[0], N[6]); assert.deepEqual(await get('quantum chromodynamics lattice'), []);
  const old = (await ask(at)).j.notes.find((n) => n.text === N[5]); await ask(`${at}/add?note=${encodeURIComponent('The backup moved to Nuremberg.')}&replaces=${old.id}`); const now = await get('where does the backup live'); assert.equal(now[0], 'The backup moved to Nuremberg.'); assert.ok(!now.includes(N[5]));
  assert.match(J('package.json').scripts['proof:recall'], /recall-proof/); assert.equal(RECALL.least, 0.05);
});
await finish('recall-proof.mjs', [
  ['only the meaning speaks', 'node/recall.mjs', 's: a[i] + b[i] / top,', 's: a[i],'],
  ['only the wording speaks', 'node/recall.mjs', 's: a[i] + b[i] / top,', 's: b[i] / top,'],
  ['everything comes, whatever is asked', 'node/recall.mjs', '.filter((x) => x.m >= least || x.w >= RECALL.wording)', ''],
  ['the mind asks one voice', 'node/brain.mjs', 'const notes = q ? recall(q, live.map((n) => ({ text: n.text,', 'const notes = q ? recall(q.split(" ")[0], live.map((n) => ({ text: n.text,'],
]);
