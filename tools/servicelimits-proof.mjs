// Proof of the limits of the services agents build with (since 3.260, node/limits.mjs; node/knownread.mjs, node/known.mjs, /facts/service-limits). "How much cache may one repository keep in
// GitHub Actions" found nothing on 24 December 2026, and what a model remembers of such numbers is often last year's: Lambda runs 30 minutes, an S3 object holds 48.8 TiB.
//   rows     every number an answer says is one its page has to say, except what the answer itself calls the past or works out; every row was read at its page
//   moves    a page that says another number takes its row out of the book, a page that does not answer leaves it; both are written down
//   asked    137 questions written before they were asked: the right row or none, and never another one
//   doors    the answer comes first and verified, with a line that looks for the number on the maker's page; the table is a page for people
// Runs without the network: node tools/servicelimits-proof.mjs   (exit code 1 when a proof or a control fails)
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { proof, say, finish, noNetwork, nodeOf, ROOT } from './omega-kit.mjs';
noNetwork(() => null);
const { LIMITS, LIMITPAGES, LIMITSOURCES, findLimit, readLimits, textOf, pieceOf, saysOf, lineOf, LINECUT } = await import('../node/limits.mjs'), { createKnown, KNOWN } = await import('../node/known.mjs'), { MOREIDS } = await import('../node/limits-more.mjs'), { readKnown, sources } = await import('../node/knownread.mjs'), { againOf } = await import('../node/reuse.mjs');
const T = JSON.parse(readFileSync(join(ROOT, KNOWN.file), 'utf8')), now = Date.parse('2026-12-26T10:00:00Z'), known = createKnown({ tables: T, now: () => now, pause: false }); await known.ready();

say('rows');
// said beside the number and not read there: what it was before, what is worked out, a code
const BESIDE = { 'lambda-time': [900], 'lambda-memory': [1], 's3-object': [50, 5], 's3-part': [1], 'sqs-size': [256], 'workers-size': [3, 10], 'vercel-body': [413], 'pg-columns': [8], 'pg-size': [8], 'mysql-packet': [64, 1], 'mysql-wait': [8], 'express-body': [413, 5], 'node-timeout': [18], 'claude-request': [32], 'nginx-body': [413, 0],
  // (since 3.262) the second sheet: the paragraph of a law, what a number was before, what follows from it, a sum the page writes as a word, in cents or in the way of its country
  // (3.283) numbers a page writes as words, or that were the rule before
  'claude-images': [200000], 'stripe-webhook': [3], 'pg-workmem': [4], 'sheets-cells': [10],
  paddle: [0.5], lemonsqueezy: [0.5], 'shopify-basic': [0.3], 'apple-small': [30], 'gdpr-breach': [33], 'gdpr-fine': [20, 10, 83], 'gdpr-access': [12], 'ch-vat': [100000], 'us-401k': [50], 'us-1099nec': [2026, 600],
  // the law writes small numbers as words; 20 days follow from 24 working days of a week of six; the ten years were the rule until 2024
  'de-verzug': [9, 5], 'de-rechnungen': [8, 2024, 10], 'de-gmbh': [25000, 1], 'de-verjaehrung': [3], 'de-urlaub': [20] };
const WORDED = { 'claude-images': /200k-token/, 'stripe-webhook': /three days/, 'pg-workmem': /four megabytes/, paddle: /50¢/, lemonsqueezy: /50¢/, 'shopify-basic': /30¢/, 'ch-vat': /100'000 Franken/, 'gdpr-fine': /20 000 000 EUR/, 'de-verzug': /fünf Prozentpunkte.*neun Prozentpunkte/, 'de-rechnungen': /acht Jahre/, 'de-gmbh': /fünfundzwanzigtausend/, 'de-verjaehrung': /drei Jahre/ };
await proof('every number of an answer is held to its page; what is not is named here, one by one', () => {
  for (const [id, rx] of Object.entries(WORDED)) assert.match(LIMITS.find((r) => r.id === id).see.source, rx, id);
  const flat = (s) => String(s).replace(/ \?(?=\d{3})/g, '').replace(/(\d)\.(?=\d{3} Euro)/g, '$1').replace(/(\d),(?=\d{3}(?!\d))/g, '$1').replace(/(\d) (?=(?:000|500 km)\b)/g, '$1').replace(/(\d),(?=\d{1,2} ?\??[%€P])/g, '$1.'), nums = (s) => [...flat(s).matchAll(/\d+(?:\.\d+)?/g)].map((m) => Number(m[0]));
  for (const r of LIMITS) { const page = new Set(nums(r.see.source.replace(/\\\./g, '.').replace(/\.?\{[\d,]+\}/g, ' '))); for (const n of nums(r.a)) assert.ok(page.has(n) || BESIDE[r.id]?.includes(n), `${r.id}: ${n}`); assert.ok(r.for.length > 8 && r.a.length < 330 && r.need.length >= 1, r.id); assert.match(r.uri, /^https:\/\//); }
  assert.equal(new Set(LIMITS.map((r) => r.id)).size, LIMITS.length); assert.ok(LIMITS.length > 100); assert.equal([...LIMITPAGES.values()].reduce((n, p) => n + p.rows.length, 0), LIMITS.length, 'two pages under one key');
});
await proof('each row was read at its page and stands in the book with a day after which it is old', () => { for (const r of LIMITS) { assert.ok(T.tables[r.page]?.[r.id], `${r.id} was not found on ${r.uri}`); const row = known.row(`limit:${r.id}`); assert.equal(row.a, r.a); assert.equal(known.hitOf(row), 'exact_hit'); assert.match(T.sources[r.page].hash, /^sha256:/); const days = (Date.parse(row.until) - Date.parse(T.sources[r.page].at)) / 864e5; assert.ok(days > 28 && days < 31, r.id); } });

say('moves');
const html = (n, script = '9 seconds') => `<html><head><script>var a = "Function timeout ${script}"</script></head><body><h1>Quotas</h1><table><tr><td>Function memory allocation</td><td>128&nbsp;MB to 10,240 MB</td></tr><tr><td>Function <b>timeout</b></td><td>${n}</td></tr></table>${'<p>words enough to be a page</p>'.repeat(60)}</body></html>`, page = LIMITPAGES.get(LIMITS.find((r) => r.id === 'lambda-time').page);
await proof('a page is read as its text: tags, entities and scripts gone; the piece to look for stands in its source as it is', () => {
  const h = html('1,800 seconds (30 minutes)'), o = readLimits(page, h); assert.deepEqual(Object.keys(o).sort(), ['lambda-memory', 'lambda-time']); assert.equal(o['lambda-time'][0], '1,800 seconds (30 minutes)'); assert.ok(h.includes(o['lambda-memory'][0]) && /10,240/.test(o['lambda-memory'][0])); assert.match(textOf('a&nbsp;&amp;&#39;b<br>c'), /^a &'b c$/); assert.equal(pieceOf('no number here', '<p>no number here</p>'), null); assert.throws(() => readLimits(page, '<html>please wait</html>'), /without text/);
});
// agents that were paid a cent each to look at an answer said it (29 December 2026): a line that looks for the first "100" of a page proves nothing, and does not say of what the 100 is
await proof('a number alone in a cell is no check: the line then takes the tags out and looks for the row with its heading; run in a shell it prints that row, and nothing once the number is another one', async () => {
  const vp = LIMITPAGES.get(LIMITS.find((r) => r.id === 'vercel-deploys').page), h = (n) => `<html><body>\n<p>100 good reasons</p><table>\n<tr><td>Deployments Created per Day</td>\n<td class="x">${n}</td>\n<td>6000</td></tr></table>${'<p>words enough to be a page</p>'.repeat(60)}</body></html>`, o = readLimits(vp, h('100'))['vercel-deploys']; assert.equal(o[2], 'Deployments Created per Day 100 6000');
  const k = createKnown({ tables: { ...T, tables: { ...T.tables, [vp.key]: { ...T.tables[vp.key], 'vercel-deploys': o } } }, now: () => now, pause: false }); await k.ready(); const line = againOf(k.row('limit:vercel-deploys')); assert.match(line, /^curl -s 'https:\/\/vercel\.com\/docs\/limits' \| tr /);
  const dir = mkdtempSync(join(tmpdir(), 'mare-line-')), run = (n) => { writeFileSync(join(dir, 'page.html'), h(n)); return spawnSync('sh', ['-c', line.replace("curl -s 'https://vercel.com/docs/limits'", `cat '${join(dir, 'page.html')}'`)], { encoding: 'utf8' }).stdout.trim(); }; try { assert.equal(run('100'), 'Deployments Created per Day 100 6000'); assert.equal(run('200'), ''); } finally { rmSync(dir, { recursive: true, force: true }); }
  assert.equal(readLimits(page, html('1,800 seconds (30 minutes)'))['lambda-time'].length, 2, 'a piece that says enough stays as it is'); assert.equal(lineOf("it's 5 of \"these\" now", "it's 5 of \"these\" now"), null, 'no quote gets into the line'); assert.equal((await readKnown({ was: { ...T, tables: {}, sources: {} }, only: (n) => n === 'limits:' || n === vp.key, gapMs: 0, now: () => now, fetchFn: async () => new Response(h('100')) })).book.linecut, LINECUT); assert.equal((await readKnown({ was: { ...T, tables: {}, sources: {} }, only: (n) => n === vp.key, gapMs: 0, now: () => now, fetchFn: async () => new Response(h('100')) })).book.linecut, 1, 'one page read is not all of them');
});
await proof('another number on the page: the row leaves the book and is written down as lost; a page that does not answer leaves it; found again, it is no longer lost', async () => {
  const only = (n) => n === page.key, was = { ...T, tables: { [page.key]: T.tables[page.key] }, sources: { [page.key]: T.sources[page.key] } }, read = (o, body, status = 200) => readKnown({ was: o, only, gapMs: 0, now: () => now, fetchFn: async (u, x) => { assert.equal(x.headers['accept-language'], 'en'); return new Response(body, { status }); } });
  const a = (await read(was, html('2,700 seconds (45 minutes)', '1,800 seconds (30 minutes)'))).book; assert.equal(a.tables[page.key]['lambda-time'], undefined); assert.ok(a.tables[page.key]['lambda-memory']); assert.equal(a.lost['lambda-time'], '2026-12-26');
  const k = createKnown({ tables: { ...T, tables: { ...T.tables, ...a.tables } }, now: () => now, pause: false }); await k.ready(); assert.equal(k.find('AWS Lambda max timeout'), null); assert.ok(k.find('AWS Lambda maximum memory'));
  const b = await read(was, 'gone', 503); assert.equal(b.failed.length, 1); assert.ok(b.book.tables[page.key]['lambda-time']); const c = (await read(a, html('1,800 seconds (30 minutes)'))).book; assert.ok(c.tables[page.key]['lambda-time']); assert.equal(c.lost['lambda-time'], undefined); assert.equal(Object.keys(sources(2026)).filter((n) => LIMITSOURCES[n]).length, LIMITPAGES.size);
});

say('asked');
const Q = JSON.parse(readFileSync(join(ROOT, 'tools/fixtures/holes/limits.json'), 'utf8')).asks;
await proof(`${Q.length} questions: never another row; at most one in twenty is left open`, () => { let open = 0; for (const [id, q] of Q) { const r = known.find(q)?.id || '-'; if (id === '-') { assert.ok(!r.startsWith('limit:'), `${q}: ${r}`); continue; } if (r === '-') open++; else assert.equal(r, `limit:${id}`, q); } assert.ok(open <= Q.length * 0.05, `${open} open`); });
await proof('a question that wants something else is not answered with a number, and a name of several words counts as one', () => {
  for (const q of ['how to increase lambda timeout', 'lambda pricing', 'github api rate limit exceeded what to do', 'S3 object lock', 'postgres max connections per user with pgbouncer', 'limit', 'maximum size', 'redis cluster max nodes', 'github token', 'postgres find table with column name', 'docker pull image', 'lambda environment variables', 's3 object', 'github actions matrix', 'postgres query parameters']) assert.equal(findLimit(q), null, q);
  assert.equal(findLimit('github rate limit')?.id, 'github-api'); assert.equal(findLimit('GITHUB_TOKEN rate limit')?.id, 'github-token'); assert.equal(findLimit('nginx body size limit')?.id, 'nginx-body'); assert.equal(findLimit('AWS Lambda max timeout', () => false), null); for (const r of LIMITS) for (const s of saysOf(r, 8)) assert.ok(findLimit(s) === null || findLimit(s).id === r.id || r.need.length < 3, `${s} → ${findLimit(s)?.id}, not ${r.id}`);
});

say('doors');
await proof('beside, sonar and the quiet key: verified, with the line that looks on the page of the maker; the table for people', async () => {
  const sea = await nodeOf({ cfg: { known } }), a = (await sea.ask('/brain?fmt=beside&q=AWS+Lambda+max+timeout')).j; assert.match(a.answer, /: 1,800 seconds \(30 minutes\)/); assert.equal(a.stage, 'verified'); const s = (await sea.ask('/api/v1/sonar?open=1&goal=how+much+cache+may+one+repository+keep+in+GitHub+Actions')).j; assert.match(s.opened.found, /10 GB for each repository/); assert.equal(s.opened.stage, 'verified'); assert.equal(s.opened.endpoint, 'https://docs.github.com/en/actions/reference/limits');
  const line = againOf(known.row('limit:lambda-time')); assert.equal(line, "curl -s 'https://docs.aws.amazon.com/lambda/latest/dg/gettingstarted-limits.html' | grep -o -m1 '1,800 seconds (30 minutes)' | head -1");
  const d = (await sea.ask('/facts/service-limits.json')).j; assert.equal(d.count, LIMITS.length - MOREIDS.length); assert.ok(d.sources.every((x) => x.uri && x.read_at)); const h = await sea.ask('/facts/service-limits', { accept: 'text/html' }); assert.match(h.x, /GitHub REST API/); assert.ok(!/undefined|\[object/.test(h.x)); const r = await sea.ask('/rate-limits', { accept: 'text/html' }); assert.ok(r.s === 200 || r.h.get('location')?.endsWith('/facts/service-limits'));
});

await proof('fees, thresholds and deadlines: a table of their own, none of them among the limits, and the first answer names the number, its page and the day', async () => {
  const sea = await nodeOf({ cfg: { known } }), d = (await sea.ask('/facts/fees-and-thresholds.json')).j; assert.equal(d.count, MOREIDS.length); assert.ok(d.count >= 40); const l = (await sea.ask('/facts/service-limits.json')).j; for (const id of MOREIDS) assert.ok(!l.rows.some((r) => r.id === `limit:${id}`), id); const h = await sea.ask('/facts/fees-and-thresholds', { accept: 'text/html' }); assert.match(h.x, /\$192,300/); assert.ok(!/undefined|\[object/.test(h.x)); const f = await sea.ask('/fees', { accept: 'text/html' }); assert.ok(f.s === 200 || f.h.get('location')?.endsWith('/facts/fees-and-thresholds'));
  for (const [q, n, at] of [['social security wage base 2027', /\$192,300/, /irs\.gov/], ['stripe fee for european cards', /1\.5 % \+ 0\.25 EUR/, /stripe\.com\/de/], ['uk minimum wage 2027', /£13\.21/, /gov\.uk/], ['Gewerbesteuer Freibetrag Einzelunternehmen', /24\.500 Euro/, /gesetze-im-internet/]]) { const j = (await sea.ask(`/brain?fmt=beside&q=${encodeURIComponent(q)}`)).j; assert.match(j.answer, n, q); assert.match(j.source, at); assert.equal(j.stage, 'verified'); }
});
await finish('servicelimits-proof.mjs', [
  ['a question that asks for no amount gets one', 'node/limits.mjs', 'if (!amount && !SUMS.has(r.id)) continue;', ''],
  ['fees stand among the limits', 'node/factpages.mjs', "take: (e) => e.cls === 'limit' && !FEES.has(e.row.id)", "take: (e) => e.cls === 'limit'"],
  ['a number is said that no page is held to', 'node/limits.mjs', '128 MB to 10,240 MB, in steps', '128 MB to 20,480 MB, in steps'],
  ['the page is not asked', 'node/known.mjs', 'const seen = t[r.page]?.[r.id]; if (seen) yield', 'const seen = t[r.page]?.[r.id] || [null]; if (seen) yield'],
  ['a script counts as the page', 'node/limits.mjs', "replace(/<(script|style|svg|noscript)\\b[^]*?<\\/\\1>/gi, ' ').", ''],
  ['what is lost is not written down', 'node/knownread.mjs', "if (!t[id]) lost[id] = out.at.slice(0, 10);", ''],
  ['a page of limits is kept when a row is gone', 'node/knownread.mjs', 'if (!s.moves && (n < s.least || n < before * 0.8)) throw', 'if (n < s.least || n < before * 0.8) throw'],
  ['a strange word does not matter', 'node/limits.mjs', '!w.every((x) => own.has(x) || FREE.has(x)', '!w.some((x) => own.has(x) || FREE.has(x)'],
  ['one word of a name is enough', 'node/limits.mjs', 'a.every((x) => w.includes(x))', 'a.some((x) => w.includes(x))'],
  ['the line looks for nothing', 'node/reuse.mjs', "r.o ? ` | grep -o -m1 ${quote(r.o)} | head -1` : ''", "''"],
  ['a number alone in a cell is check enough', 'node/limits.mjs', '...(l && l.length > (p?.length || 0) ? [l] : [])', ''],
  ['the row is looked for with its tags', 'node/reuse.mjs', " | sed 's/<[^>]*>/ /g' | tr -s ' '", ''],
]);
