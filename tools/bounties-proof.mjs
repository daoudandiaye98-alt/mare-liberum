// Mare Liberum · proof of the bounties on /earn (since 3.220): only projects where an earlier bounty was rewarded are examples.
// Anyone can set the bounty label, so an open issue is shown only when Algora's bot commented on it and an earlier issue of the
// same project that the bot followed is closed and labelled as rewarded; each example links to that earlier one.
//   leaf     the questions; every issue once, the latest reward first, at most two per project, no test project, none without reward
//   earn     two questions for the issues, one per eight projects, none again within the hour; what is known of a project stands
//            for the day, what GitHub did not answer does not; the last good list stands in for a thin one
//   page     /earn and /earn.json: the list, its proof and the warning; the line for a person stays silent about a thin list
//   controls each rule broken in a copy; the proof must fail there
// Runs without the network: node tools/bounties-proof.mjs   (exit code 1 when a proof fails)
import assert from 'node:assert/strict';
import { mkdtempSync, cpSync, readFileSync, writeFileSync, rmSync, symlinkSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { BOUNTIES, bountiesOf, enoughToCount, projectsOf, rewardedIn, rewardedQuestions, testProject } from '../node/bounties.mjs';
import { createEarn } from '../node/earn.mjs';
import { earnPage } from '../node/pages.mjs';
import { earnLine } from '../node/forperson.mjs';
import { memoryKv } from '../node/flow.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
let passed = 0, failed = 0;
const proof = async (name, fn) => { try { await fn(); passed++; console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 4).join('\n       ')}`); } };
const issue = (repo, n, day, title = `Fix ${repo} ${n}`) => ({ title, html_url: `https://github.com/${repo}/issues/${n}`, repository_url: `https://api.github.com/repos/${repo}`, created_at: `${day}T08:00:00Z`, comments: n, body: '' });
const THIN = { total_count: 242, items: [issue('bait/bounty-hunters', 1, '2026-05-15', '[ Bounty $4k ] Fix the vault'), issue('someone/bounty-pipeline-e2e-verify', 1, '2026-11-24', '💎 Bounty $50: parse_duration')] };
const GOOD = { total_count: 240, items: [issue('a/one', 1, '2024-01-01', 'Old $1,200 work'), issue('a/one', 2, '2026-01-02'), issue('a/one', 3, '2025-01-02'), issue('b/two', 4, '2026-03-01'), issue('c/three', 5, '2026-02-01', 'Pay 80 USDC'), issue('d/four', 6, '2025-06-01'), issue('bait/bounty-hunters', 1, '2026-05-15', '[ Bounty $4k ] Fix the vault')] };
const won = (repo, n, closed) => ({ ...issue(repo, n, '2023-01-01'), closed_at: closed && `${closed}T09:00:00Z` });
const PAID = { total_count: 6, items: [won('a/one', 90, '2025-11-30'), won('a/one', 91, '2024-02-02'), won('b/two', 92, '2023-08-17'), won('c/three', 93, '2025-12-15'), won('d/four', 94, '2025-07-04'), won('bait/bounty-hunters', 95, null)] };
const AT = '2026-12-16T05:00:00.000Z', WHO = ['a/one', 'b/two', 'c/three', 'd/four', 'bait/bounty-hunters'], REWARDED = rewardedIn(PAID, WHO);

console.log('the leaf');
await proof('an earlier reward counts only when it is closed, the one closed last is named, and a project nobody asked for is left out', () => {
  assert.deepEqual(REWARDED['a/one'], { url: 'https://github.com/a/one/issues/90', closed: '2025-11-30' });
  assert.equal(REWARDED['bait/bounty-hunters'], null, 'the label on an open issue is no reward');
  assert.deepEqual(rewardedIn({ items: [...PAID.items].reverse() }, ['a/one']), { 'a/one': REWARDED['a/one'] });
  assert.deepEqual(rewardedIn(null, ['x/y']), { 'x/y': null });
});
await proof('the questions: Algora\'s bot in both, no archived project, eight projects at a time and at most three questions', () => {
  for (const w of ['commenter:app/algora-pbc', 'archived:false', 'state:open', '-label:"💰 Rewarded"']) assert.ok(BOUNTIES.query.includes(w), w);
  for (const w of ['commenter:app/algora-pbc', 'state:closed', 'label:"💰 Rewarded"']) assert.ok(BOUNTIES.rewarded.includes(w), w);
  const many = Array.from({ length: 30 }, (_, n) => `o/r${n}`), qs = rewardedQuestions(many);
  assert.deepEqual(qs.map((x) => x.of.length), [8, 8, 8]); assert.equal(qs[1].q, `${BOUNTIES.rewarded} ${many.slice(8, 16).map((r) => `repo:${r}`).join(' ')}`);
  assert.deepEqual(rewardedQuestions([]), []);
});
await proof('the projects of the pages: each once, no test project, and nothing that is not owner/name gets into a question', () => {
  const odd = { items: [{ repository_url: 'https://api.github.com/repos/x/y label:z' }, { repository_url: 'https://api.github.com/repos/x' }, {}, null] };
  assert.deepEqual(projectsOf([GOOD, THIN, odd, null]), WHO);
});
await proof('every issue once, the latest reward first, at most two per project, none without an earlier reward, the amount read from the title', () => {
  const b = bountiesOf([GOOD, GOOD], AT, REWARDED);
  assert.deepEqual(b.items.map((x) => x.url.split('/').pop()), ['5', '2', '3', '6', '4']);
  assert.equal(b.items[0].amount, '80 USDC'); assert.equal(b.items[1].amount, undefined); assert.deepEqual(b.items.map((x) => x.rewarded_before?.closed), ['2025-12-15', '2025-11-30', '2025-11-30', '2025-07-04', '2023-08-17']);
  assert.equal(bountiesOf([{ total_count: 1, items: [GOOD.items[0]] }], AT, REWARDED).items[0].amount, '$1,200');
  assert.deepEqual([b.total, b.listed, b.projects, b.newest, b.via, b.at], [240, 5, 4, '2026-03-01', BOUNTIES.via, AT]); assert.ok(enoughToCount(b));
  assert.deepEqual(bountiesOf([GOOD], AT).items, [], 'without a word about rewards nothing is listed');
});
await proof('a project that calls itself a test is no example, rewarded or not; a word that only contains "test" is fine', () => {
  for (const r of ['someone/bounty-pipeline-e2e-verify', 'x/test', 'x/my_tests', 'demo-org/app', 'x/sandbox.js']) assert.ok(testProject(r), r);
  for (const r of ['x/latest', 'contest/app', 'x/testify', 'x/democracy', '', undefined]) assert.ok(!testProject(r), String(r));
  assert.deepEqual(bountiesOf([THIN], AT, { 'someone/bounty-pipeline-e2e-verify': { url: 'https://x.test', closed: '2026-01-01' } }).items, []);
});
await proof('four examples, or five from two projects, are too few to speak of; a missing page counts for nothing', () => {
  assert.ok(!enoughToCount({ listed: 4, projects: 4 }) && !enoughToCount({ listed: 5, projects: 2 }) && enoughToCount({ listed: 5, projects: 3 }) && !enoughToCount(null));
  assert.deepEqual([bountiesOf([THIN, null], AT, REWARDED).total, bountiesOf([THIN, null], AT, REWARDED).listed], [242, 0]);
  assert.equal(bountiesOf([null, { message: 'rate limit' }], AT, REWARDED).total, undefined);
});

console.log('earn');
// GitHub as a script of answers: created and updated for the two orders of the open issues, paid for the earlier rewards (only
// those of the projects the question names); every other address stays unreachable
const asked = [];
let script = {};
globalThis.fetch = async (u) => {
  const x = new URL(String(u)); if (x.hostname !== 'api.github.com') throw new Error('the proof does not use the network');
  const q = x.searchParams.get('q'), repos = [...q.matchAll(/ repo:(\S+)/g)].map((m) => m[1]);
  if (!repos.length) assert.equal(q, BOUNTIES.query);
  const s = repos.length ? 'paid' : x.searchParams.get('sort'); asked.push(s); let a = script[s];
  if (a && s === 'paid') a = { ...a, items: a.items.filter((i) => repos.includes(i.repository_url.split('/repos/')[1])) };
  return a ? new Response(JSON.stringify(a), { status: 200 }) : new Response('{}', { status: 403 });
};
// a memory whose hour can be let run out by hand
const desk = () => { const kv = memoryKv(); return { kv, earn: createEarn({ kv, sea: null, SeaError: Error }), hourLater: () => kv.set('earn:bounties:3', null, 1) }; };
const live = async (d, sc, a = {}) => { script = sc; asked.length = 0; return (await d.earn.earn(a)).live.bounties; };
const ALL = { created: THIN, updated: GOOD, paid: PAID };
await proof('two questions for the issues and one for the rewards; the next reader within the hour asks nothing', async () => {
  const d = desk(), b = await live(d, ALL);
  assert.deepEqual(asked, ['created', 'updated', 'paid']); assert.deepEqual([b.total, b.listed, b.projects, b.newest, b.open.length, b.check], [242, 5, 4, '2026-03-01', 5, BOUNTIES.check]);
  assert.ok(!JSON.stringify(b).includes('bait/'), 'a project that never rewarded one is not shown');
  const c = await live(d, {}); assert.deepEqual(asked, []); assert.deepEqual(c, b);
});
await proof('an hour later the rewards are known for the day and are not asked again; a new project is', async () => {
  const d = desk(); await live(d, ALL); await d.hourLater();
  await live(d, ALL); assert.deepEqual(asked, ['created', 'updated']);
  await d.hourLater(); const more = { ...GOOD, items: [...GOOD.items, issue('e/five', 7, '2026-04-01')] }, b = await live(d, { created: THIN, updated: more, paid: { items: [won('e/five', 96, '2026-06-06')] } });
  assert.deepEqual(asked, ['created', 'updated', 'paid']); assert.deepEqual([b.listed, b.projects, b.open[0].repo], [6, 5, 'e/five']);
});
await proof('no answer about the rewards: nothing is guessed, the last good list stands, and the next hour asks again', async () => {
  const none = await live(desk(), { created: THIN, updated: GOOD }); assert.deepEqual([none.listed, none.open], [0, []]);
  const d = desk(); await live(d, { created: THIN, updated: GOOD }); await d.hourLater();
  const b = await live(d, ALL); assert.deepEqual(asked, ['created', 'updated', 'paid']); assert.equal(b.listed, 5);
});
await proof('a thin list, or no answer at all: the last good one stands with its own time; without one the thin list is shown as thin', async () => {
  const d = desk(), good = await live(d, ALL);
  await d.hourLater(); const thin = await live(d, { created: THIN, updated: THIN, paid: PAID }); assert.deepEqual(thin, good);
  await d.hourLater(); const none = await live(d, {}); assert.deepEqual(asked, ['created', 'updated']); assert.deepEqual(none, good);
  const t = await live(desk(), { created: THIN, updated: THIN, paid: PAID }); assert.deepEqual([t.total, t.listed, t.projects, t.open], [242, 0, 0, []]);
  const n = await live(desk(), {}); assert.deepEqual(n, { note: 'bounty feed unavailable right now' });
});
await proof('a full list is kept for an hour, a thin one for ten minutes', async () => {
  const kept = async (sc) => { const d = desk(), set = d.kv.set, ttl = []; d.kv.set = (k, v, s) => { if (k === 'earn:bounties:3') ttl.push(s); return set(k, v, s); }; await live(d, sc); return ttl; };
  assert.deepEqual([await kept(ALL), await kept({ created: THIN, updated: GOOD })], [[3600], [600]]);
});
await proof('?limit= shortens the examples, never the number of them the sentence rests on', async () => {
  const b = await live(desk(), ALL, { limit: 1 }); assert.deepEqual([b.open.length, b.listed, b.projects], [1, 5, 4]);
});

console.log('the page and the line');
await proof('/earn shows each example with its earlier reward and the warning, and the line repeats the list; both are silent about a thin one', async () => {
  const of = async (sc) => { script = sc; const r = await desk().earn.earn({}); return { html: earnPage('https://mare.test', { ...r, free_start: null, connect: null }), line: earnLine({ places: r.places, checked: r.checked, bounties: r.live.bounties, day: '2026-12-16' }).line }; };
  const g = await of(ALL), t = await of({ created: THIN, updated: THIN, paid: PAID });
  assert.ok(g.html.includes('5 open issues in 4 projects') && g.html.includes('a sign, no promise of pay'), 'the page');
  assert.equal(g.html.split('<a href="https://github.com/c/three/issues/93" rel="nofollow">a bounty rewarded here</a>, closed 2025-12-15').length, 2, 'the earlier reward with its day');
  assert.ok(g.html.includes('opened 2026-02-01 · 5 comments · '), 'how many are there already');
  assert.ok(g.line.includes(' the sea found 5 open coding bounties on GitHub (the newest opened on 2026-03-01) in 4 projects ') && g.line.includes('that is a sign, no promise of pay.'), g.line);
  assert.ok(!g.html.includes('242') && !t.line.includes('bount') && !t.html.includes('242') && !t.html.includes('bait/') && !t.html.includes('e2e-verify'), t.line);
});

if (!process.argv.includes('--no-controls')) {
  console.log('\nnegative controls: each rule broken in a copy, the proof must fail there');
  const CONTROLS = [
    ['a project without a reward is an example', 'node/bounties.mjs', 'if (!rewarded[repo]) continue;', ''],
    ['the label on an open issue counts as a reward', 'node/bounties.mjs', "/^\\d{4}-\\d\\d-\\d\\d$/.test(closed) && closed > (out[repo]?.closed || '')", "closed >= (out[repo]?.closed || '')"],
    ['any closed reward is named, not the last', 'node/bounties.mjs', "closed > (out[repo]?.closed || '')", 'true'],
    ['the label is enough, the bot need not have spoken', 'node/bounties.mjs', "archived:false commenter:app/algora-pbc'", "archived:false'"],
    ['one question names every project', 'node/bounties.mjs', 'batch: 8,', 'batch: 99,'],
    ['anything gets into a question', 'node/bounties.mjs', "return REPO.test(r) ? r : '';", 'return r;'],
    ['test projects are examples again', 'node/bounties.mjs', ' || testProject(repo)) continue;', ') continue;'],
    ['an issue is listed twice', 'node/bounties.mjs', 'seen.has(i.html_url) || ', ''],
    ['one project fills the list', 'node/bounties.mjs', 'perProject: 2,', 'perProject: 99,'],
    ['the order of the pages, not of the rewards', 'node/bounties.mjs', '.sort((a, b) => key(b).localeCompare(key(a)))', ''],
    ['one example is enough to speak of', 'node/bounties.mjs', 'fewest: 5,', 'fewest: 1,'],
    ['one project is enough to speak of', 'node/bounties.mjs', 'projects: 3,', 'projects: 1,'],
    ['what is known for the day is asked again', 'node/earn.mjs', 'repos.filter((r) => !(r in known))', 'repos'],
    ['no answer is written down as no reward', 'node/earn.mjs', 'return p ? rewardedIn(p, of) : {};', 'return rewardedIn(p, of);'],
    ['only the newest page is read', 'node/earn.mjs', "issues(BOUNTIES.query, 'updated')", 'null'],
    ['the last good answer is forgotten', 'node/earn.mjs', "(await kv.get('earn:bounties:good:3').catch(() => null)) || now", 'now'],
    ['a thin answer is kept as the good one', 'node/earn.mjs', "if (fresh) await kv.set('earn:bounties:good:3'", "if (now) await kv.set('earn:bounties:good:3'"],
    ['a thin answer stands for an hour', 'node/earn.mjs', 'fresh ? 3600 : 600', '3600'],
    ['every reader asks GitHub', 'node/earn.mjs', "if (now) await kv.set('earn:bounties:3'", "if (false) await kv.set('earn:bounties:3'"],
    ['the answer hides how many examples there are', 'node/earn.mjs', 'listed: b.listed, ', ''],
    ['the page drops the warning', 'node/pages.mjs', "${esc(b.check || '')} ", ''],
    ['the page drops the earlier reward', 'node/pages.mjs', ', closed ${esc(i.rewarded_before.closed)}', ''],
    ['the page hides how many are there already', 'node/pages.mjs', "${i.comments ? ` · ${esc(String(i.comments))} comments` : ''}", ''],
    ['the answer hides the age of the list', 'node/earn.mjs', 'newest: b.newest, ', ''],
    ['the line speaks of a thin list', 'node/forperson.mjs', 'listed >= 5 && projects >= 3', 'true'],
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
