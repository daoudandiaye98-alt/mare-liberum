// Mare Liberum · proof of the bounties on /earn (since 3.217): the count of the bounty label is repeated only when examples
// stand under it. GitHub counts issues it does not hand out (on 2026-12-16: 705 counted, one shown on the newest page), so a
// thin page asks once more by last update, and a thin answer gives way to the last good one with the time it was taken.
//   leaf     every issue once, newest first, at most two per project, no project that calls itself a test; amounts as before
//   earn     one question when the page is good, two when it is thin, never three; the last good answer after that; memory
//   page     /earn and /earn.json: the count is called what it is, with the warning, and the line for a person stays silent
//            about a thin count
//   controls each rule broken in a copy; the proof must fail there
// Runs without the network: node tools/bounties-proof.mjs   (exit code 1 when a proof fails)
import assert from 'node:assert/strict';
import { mkdtempSync, cpSync, readFileSync, writeFileSync, rmSync, symlinkSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { BOUNTIES, bountiesOf, enoughToCount, testProject } from '../node/bounties.mjs';
import { createEarn } from '../node/earn.mjs';
import { earnPage } from '../node/pages.mjs';
import { earnLine } from '../node/forperson.mjs';
import { memoryKv } from '../node/flow.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
let passed = 0, failed = 0;
const proof = async (name, fn) => { try { await fn(); passed++; console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 4).join('\n       ')}`); } };
const issue = (repo, n, day, title = `Fix ${repo} ${n}`) => ({ title, html_url: `https://github.com/${repo}/issues/${n}`, repository_url: `https://api.github.com/repos/${repo}`, created_at: `${day}T08:00:00Z`, comments: n, body: '' });
const THIN = { total_count: 705, items: [issue('someone/bounty-pipeline-e2e-verify', 1, '2026-11-24', '💎 Bounty $50: parse_duration')] };
const GOOD = { total_count: 700, items: [issue('a/one', 1, '2024-01-01', 'Old $1,200 work'), issue('a/one', 2, '2026-01-02'), issue('a/one', 3, '2025-01-02'), issue('b/two', 4, '2026-03-01'), issue('c/three', 5, '2026-02-01', 'Pay 80 USDC'), issue('d/four', 6, '2025-06-01')] };
const AT = '2026-12-16T05:00:00.000Z';

console.log('the leaf');
await proof('every issue once, newest first, at most two per project, the amount read from the title', () => {
  const b = bountiesOf([GOOD, GOOD], AT);
  assert.deepEqual(b.items.map((x) => x.url.split('/').pop()), ['4', '5', '2', '6', '3']);
  assert.equal(b.items[1].amount, '80 USDC'); assert.equal(b.items[0].amount, undefined);
  assert.equal(bountiesOf([{ total_count: 1, items: [GOOD.items[0]] }], AT).items[0].amount, '$1,200');
  assert.deepEqual([b.total, b.listed, b.projects, b.via, b.at], [700, 5, 4, BOUNTIES.via, AT]); assert.ok(enoughToCount(b));
});
await proof('a project that calls itself a test is no example; a word that only contains "test" is fine', () => {
  for (const r of ['someone/bounty-pipeline-e2e-verify', 'x/test', 'x/my_tests', 'demo-org/app', 'x/sandbox.js']) assert.ok(testProject(r), r);
  for (const r of ['x/latest', 'contest/app', 'x/testify', 'x/democracy', '', undefined]) assert.ok(!testProject(r), String(r));
  assert.deepEqual(bountiesOf([THIN], AT).items, []);
});
await proof('four examples, or five from two projects, do not carry a count; a missing page counts for nothing', () => {
  assert.ok(!enoughToCount({ listed: 4, projects: 4 }) && !enoughToCount({ listed: 5, projects: 2 }) && enoughToCount({ listed: 5, projects: 3 }) && !enoughToCount(null));
  assert.deepEqual([bountiesOf([THIN, null], AT).total, bountiesOf([THIN, null], AT).listed], [705, 0]);
  assert.equal(bountiesOf([null, { message: 'rate limit' }], AT).total, undefined);
});

console.log('earn');
// GitHub as a script of answers by the order it is asked for; every other address stays unreachable
const asked = [];
let script = {};
globalThis.fetch = async (u) => {
  const x = new URL(String(u)); if (x.hostname !== 'api.github.com') throw new Error('the proof does not use the network');
  assert.equal(x.searchParams.get('q'), BOUNTIES.query); const s = x.searchParams.get('sort'); asked.push(s);
  return script[s] ? new Response(JSON.stringify(script[s]), { status: 200 }) : new Response('{}', { status: 403 });
};
// a memory whose hour can be let run out by hand
const desk = () => { const kv = memoryKv(); return { kv, earn: createEarn({ kv, sea: null, SeaError: Error }), hourLater: () => kv.set('earn:bounties:2', null, 1) }; };
const live = async (d, sc, a = {}) => { script = sc; asked.length = 0; return (await d.earn.earn(a)).live.bounties; };
await proof('a good newest page is one question, and the next reader within the hour asks nothing', async () => {
  const d = desk(), b = await live(d, { created: GOOD });
  assert.deepEqual(asked, ['created']); assert.deepEqual([b.total, b.listed, b.projects, b.open.length, b.check], [700, 5, 4, 5, BOUNTIES.check]);
  const c = await live(d, {}); assert.deepEqual(asked, []); assert.deepEqual(c, b);
});
await proof('a thin newest page asks once more by last update; the count stays the one of the first page', async () => {
  const d = desk(), b = await live(d, { created: THIN, updated: GOOD });
  assert.deepEqual(asked, ['created', 'updated']); assert.deepEqual([b.total, b.listed], [705, 5]);
});
await proof('thin twice, or no answer at all: the last good answer stands with its own time; without one the thin answer is shown as thin', async () => {
  const d = desk(), good = await live(d, { created: GOOD });
  await d.hourLater(); const thin = await live(d, { created: THIN, updated: THIN }); assert.deepEqual(asked, ['created', 'updated']); assert.deepEqual(thin, good);
  await d.hourLater(); const none = await live(d, {}); assert.deepEqual(asked, ['created']); assert.deepEqual(none, good);
  const t = await live(desk(), { created: THIN, updated: THIN }); assert.deepEqual([t.total, t.listed, t.projects, t.open], [705, 0, 0, []]);
  const n = await live(desk(), {}); assert.deepEqual(n, { note: 'bounty feed unavailable right now' });
});
await proof('?limit= shortens the examples, never the number of them the sentence rests on', async () => {
  const b = await live(desk(), { created: GOOD }, { limit: 1 }); assert.deepEqual([b.open.length, b.listed, b.projects], [1, 5, 4]);
});

console.log('the page and the line');
await proof('/earn calls the count what it is, with the warning; the line repeats a carried count and is silent about a thin one', async () => {
  const of = async (sc) => { script = sc; const r = await desk().earn.earn({}); return { html: earnPage('https://mare.test', { ...r, free_start: null, connect: null }), line: earnLine({ places: r.places, checked: r.checked, bounties: r.live.bounties, day: '2026-12-16' }).line }; };
  const g = await of({ created: GOOD }), t = await of({ created: THIN, updated: THIN });
  assert.ok(g.html.includes('700 open issues on GitHub carry the label') && g.html.includes('Anyone can set this label'), 'the page');
  assert.ok(g.line.includes('700 open issues on GitHub carried a bounty label on ') && g.line.includes('a label is no promise of pay.'), g.line);
  assert.ok(!t.line.includes('bounty') && !t.line.includes('705') && !t.html.includes('705') && !t.html.includes('e2e-verify'), t.line);
});

if (!process.argv.includes('--no-controls')) {
  console.log('\nnegative controls: each rule broken in a copy, the proof must fail there');
  const CONTROLS = [
    ['test projects are examples again', 'node/bounties.mjs', ' || testProject(repo)) continue;', ') continue;'],
    ['an issue is listed twice', 'node/bounties.mjs', 'seen.has(i.html_url) || ', ''],
    ['one project fills the list', 'node/bounties.mjs', 'perProject: 2,', 'perProject: 99,'],
    ['the order of the pages, not of the days', 'node/bounties.mjs', '.sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)))', ''],
    ['one example carries the count', 'node/bounties.mjs', 'fewest: 5,', 'fewest: 1,'],
    ['one project carries the count', 'node/bounties.mjs', 'projects: 3,', 'projects: 1,'],
    ['a thin page is not asked again', 'node/earn.mjs', 'if (now && !enoughToCount(now)) now =', 'if (false) now ='],
    ['a good page is asked again', 'node/earn.mjs', 'if (now && !enoughToCount(now)) now =', 'if (now) now ='],
    ['the last good answer is forgotten', 'node/earn.mjs', "(await kv.get('earn:bounties:good').catch(() => null)) || now", 'now'],
    ['a thin answer is kept as the good one', 'node/earn.mjs', "if (now && enoughToCount(now)) await kv.set('earn:bounties:good'", "if (now) await kv.set('earn:bounties:good'"],
    ['every reader asks GitHub', 'node/earn.mjs', "if (now) await kv.set('earn:bounties:2'", "if (false) await kv.set('earn:bounties:2'"],
    ['the answer hides how many examples there are', 'node/earn.mjs', 'listed: b.listed, ', ''],
    ['the page drops the warning', 'node/pages.mjs', "${esc(b.check || '')} ", ''],
    ['the line repeats a thin count', 'node/forperson.mjs', 'bounties.listed >= 5 && bounties.projects >= 3', 'true'],
  ];
  let caught = 0;
  for (const [name, file, from, to] of CONTROLS) {
    const d2 = mkdtempSync(join(tmpdir(), 'mare-bounties-ctl-'));
    try {
      for (const x of ['node', 'config', 'site', 'package.json']) cpSync(join(ROOT, x), join(d2, x), { recursive: true });
      cpSync(join(ROOT, 'tools/bounties-proof.mjs'), join(d2, 'tools/bounties-proof.mjs'));
      symlinkSync(join(ROOT, 'node_modules'), join(d2, 'node_modules'));
      const t = readFileSync(join(d2, file), 'utf8'); assert.equal(t.split(from).length, 2, `${name}: the line to break stands exactly once in ${file}`);
      writeFileSync(join(d2, file), t.replace(from, () => to));
      const r = spawnSync(process.execPath, [join(d2, 'tools/bounties-proof.mjs'), '--no-controls'], { encoding: 'utf8', timeout: 120_000 });
      if (r.status !== 0 && /FAIL/.test(r.stdout)) { caught++; console.log(`  ok   caught: ${name}`); } else { failed++; console.log(`  FAIL not caught: ${name}\n       ${(r.stderr || '').slice(0, 300)}`); }
    } catch (e) { failed++; console.log(`  FAIL ${name}: ${e.message}`); } finally { rmSync(d2, { recursive: true, force: true }); }
  }
  console.log(`  ${caught}/${CONTROLS.length} controls caught`);
}
console.log(`\n${passed} proofs passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
