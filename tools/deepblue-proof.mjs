// Proof of the first screen and of the claims the public pages make (3.256.0, DEEP BLUE): config/content-claims.json.
//   registry  every claim names its evidence, its set, its baseline, its unit, its day and the day it runs out; a claim past
//             that day fails until it is measured again
//   one set   the bench figures of the home page are the registry's, the registry's are the code's (node/start.mjs) and the
//             code's are the published file's (proof/bench-2026-12-11-same.json, medians counted again from its rows); no
//             figure of an older set stands on the same page
//   said      the absolute sentences the registry bans stand on no watched page, in neither language, and the promise that
//             a second call "adds no time" stands in no text an agent reads
//   first     the home page opens with one headline that says what the sea is for, one way to try it, one quieter way to
//             connect and one link to the measurements; no count of visits on the first screen; the three systems are named
//   ways      the direct ways (product, developers, proof, trust, pricing, connect) stand in the head and in the menu, trust,
//             security and status in the foot, and every one of them answers on the node; so on every page below the home
//             page; a page that is used (/connect, prices, status) keeps its picture low; a link inside /connect.md stays on it
// Runs without the network: node tools/deepblue-proof.mjs   (exit code 1 when a proof or a control fails)
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, rmSync, readFileSync, cpSync, existsSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';

const ROOT = process.env.DEEPBLUE_ROOT || join(dirname(fileURLToPath(import.meta.url)), '..');
for (const k of ['MARE_TOLL', 'MARE_ENGINE', 'MARE_FAIR', 'MARE_STATE', 'MARE_DB_URL', 'MARE_DB_KEY', 'MARE_DB_SECRET']) delete process.env[k];
let passed = 0, failed = 0;
const proof = async (name, fn) => { try { await fn(); passed++; console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 5).join('\n       ')}`); } };
const rd = (f) => readFileSync(join(ROOT, f), 'utf8'), imp = (f) => import(pathToFileURL(join(ROOT, 'node', f)).href);
globalThis.fetch = async (u) => { throw new Error(`the proof does not use the network: ${String(u?.url ?? u).slice(0, 80)}`); };
for (const k of ['error', 'warn', 'info']) console[k] = () => {};
const log = console.log; console.log = (...a) => { if (typeof a[0] === 'string' && /^mare_/.test(a[0])) return; log(...a); };

const REG = JSON.parse(rd('config/content-claims.json')), claim = (id) => REG.claims.find((c) => c.id === id);
const TODAY = process.env.DEEPBLUE_TODAY || new Date().toISOString().slice(0, 10);
const HOME = { en: rd('site/index.html'), de: rd('site/index.de.html') };
const bodyOf = (h) => h.slice(h.indexOf('<body'), h.indexOf('<script>', h.indexOf('<body')) < 0 ? undefined : h.lastIndexOf('<script>'));
const heroOf = (h) => h.slice(h.indexOf('<section class="sc s0"'), h.indexOf('<section class="sc s1"'));
const textOf = (h) => h.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');
const median = (a) => { const s = [...a].sort((x, y) => x - y), n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; };

await proof('registry: every claim names its evidence, set, baseline, unit, day and the day it runs out, and none has run out', () => {
  assert.ok(Array.isArray(REG.claims) && REG.claims.length >= 2);
  const ids = new Set();
  for (const c of REG.claims) {
    for (const k of ['id', 'status', 'scope', 'source', 'evidence_path', 'baseline', 'unit', 'evaluated_at', 'expires_at', 'values', 'limitations', 'copy_en', 'copy_de', 'reviewer']) assert.ok(c[k] != null && c[k] !== '', `${c.id}: ${k}`);
    assert.ok(!ids.has(c.id), `${c.id} twice`); ids.add(c.id);
    assert.ok(['measured', 'rule'].includes(c.status), `${c.id}: status ${c.status}`);
    assert.match(c.evaluated_at, /^\d{4}-\d\d-\d\d$/); assert.match(c.expires_at, /^\d{4}-\d\d-\d\d$/);
    assert.ok(c.evaluated_at <= TODAY, `${c.id}: measured in the future`);
    assert.ok(c.expires_at >= TODAY, `${c.id} ran out on ${c.expires_at}: measure it again or take it off the pages`);
    assert.ok(existsSync(join(ROOT, c.evidence_path)), `${c.id}: no evidence at ${c.evidence_path}`);
    assert.ok(Array.isArray(c.limitations) && c.limitations.length >= 1, `${c.id}: a claim says where it ends`);
    if (c.status === 'measured') for (const k of ['dataset_id', 'sample_n', 'public_path']) assert.ok(c[k], `${c.id}: ${k}`);
    for (const f of c.scope) assert.ok(existsSync(join(ROOT, f)), `${c.id}: scope ${f}`);
  }
});

await proof('one set: the registry, the code and the published file say the same bench, and its medians count again from the rows', async () => {
  const c = claim('lean-bench-2026-12-11'), v = c.values, { LEAN } = await imp('start.mjs');
  assert.deepEqual({ date: LEAN.date, tasks: LEAN.tasks, sea: LEAN.sea, q1: LEAN.seaLow, q3: LEAN.seaHigh, raw: LEAN.rawPage, source: LEAN.source },
    { date: c.evaluated_at, tasks: v.tasks, sea: v.sea, q1: v.sea_q1, q3: v.sea_q3, raw: v.raw_page, source: c.public_path });
  const file = JSON.parse(rd(c.evidence_path)), s = file.summary;
  assert.equal(file.date, c.evaluated_at); assert.equal(c.sample_n, v.tasks);
  assert.deepEqual([s.tasks, s.seaMedian, s.seaP25, s.seaP75, s.rawPageMedian, s.rawPageTasks, s.rawTimes], [v.tasks, v.sea, v.sea_q1, v.sea_q3, v.raw_page, v.raw_tasks, v.times]);
  const both = file.rows.filter((r) => r.rawPage != null && r.sea != null);
  assert.equal(file.rows.length, v.tasks); assert.equal(both.length, v.raw_tasks);
  assert.equal(median(file.rows.map((r) => r.sea)), v.sea, 'the median of the sea side');
  assert.equal(median(both.map((r) => r.rawPage)), v.raw_page, 'the median of the raw pages');
  assert.equal(median(both.map((r) => r.sea)), v.sea, 'on the tasks that lead to a page the sea side has the same median');
  assert.equal(Math.floor(v.raw_page / v.sea), v.times, 'the ratio of the medians, rounded down');
  // the rule of the fair share is the code's
  const { FAIR } = await imp('fair.mjs'), f = claim('fair-share-cap');
  assert.equal(Math.round(Math.max(FAIR.rate.lower, FAIR.rate.modelled, FAIR.rate.upper) * 100), f.values.max_share_pct); assert.equal(Math.round((1 - FAIR.keepAtLeast) * 100), f.values.max_share_pct);
});

await proof('one set: both home pages state the figures of that set with its day, and no figure of an older set beside them', () => {
  const v = claim('lean-bench-2026-12-11').values;
  for (const [lang, loc, day, times, cap] of [['en', 'en-US', '11 Dec 2026', `${v.times} times fewer`, 'at most 20 %'], ['de', 'de-DE', '11. Dez. 2026', `${v.times}-mal weniger`, 'höchstens 20 %']]) {
    const t = textOf(bodyOf(HOME[lang])), n = (x) => x.toLocaleString(loc);
    for (const x of [n(v.sea), n(v.raw_page), n(v.sea_q1), n(v.sea_q3), day, times, cap, 'o200k_base']) assert.ok(t.includes(x), `${lang}: ${x}`);
    // wherever the factor stands, its day and both sample sizes stand in the same paragraph
    for (const p of bodyOf(HOME[lang]).match(/<p>[^]*?<\/p>/g).filter((x) => x.includes(times))) { const pt = textOf(p); for (const x of [day, String(v.tasks), String(v.raw_tasks)]) assert.ok(pt.includes(x), `${lang}: the factor without ${x}`); }
    for (const r of REG.retired) assert.ok(!t.includes(lang === 'de' ? r.de : r.figure), `${lang}: ${r.figure} of ${r.set} stands on the page`);
    // the page script counts with the same two numbers
    assert.ok(HOME[lang].includes(`const RAW = ${v.raw_page}, SEA = ${v.sea};`), `${lang}: the counter of the stage`);
    assert.ok(!/\bLive ·/.test(t), `${lang}: a line that says "Live" without its time`);
  }
  const src = rd('homepage/src/page.html') + rd('homepage/src/page.de.html');
  for (const x of ['{{leanSea}}', '{{leanRaw}}', '{{leanTimes}}', '{{leanDate}}', '{{leanTasks}}', '{{leanRawTasks}}']) assert.ok(src.includes(x), `the sources take ${x} from the registry`);
  assert.ok(!/\b1[.,]076\b|\b170[.,]251\b/.test(src), 'the sources write no bench figure by hand');
});

await proof('said: no banned sentence on a watched page, and "adds no time" in no text an agent reads', async () => {
  const hit = (text, b) => new RegExp(b.pattern, 'i').exec(text);
  for (const f of REG.watch.all_banned) { const t = rd(f); for (const b of REG.banned) { const m = hit(t, b); assert.ok(!m, `${f}: “${m?.[0]}” (${b.id}); instead: ${b.instead}`); } }
  const time = REG.banned.find((b) => b.id === 'adds-no-time');
  for (const f of REG.watch.adds_no_time) { const m = hit(rd(f), time); assert.ok(!m, `${f}: “${m?.[0]}”`); }
  // as the node says them: the line beside the tools, the sonar's tool and its instructions, the sentence of /install
  const { BESIDE_LINE } = await imp('beside.mjs'), sonar = await imp('sonar.mjs'), { ASK_FIRST } = await imp('install.mjs');
  // (the code is held by what it says to an agent, not by its text: a comment may tell what a line said before)
  for (const [name, t] of [['BESIDE_LINE', BESIDE_LINE], ['SONAR_INSTRUCTIONS', sonar.SONAR_INSTRUCTIONS], ['SONAR_TOOL', JSON.stringify(sonar.SONAR_TOOL)], ['ASK_FIRST', ASK_FIRST('https://mare.test')]]) { assert.ok(!hit(t, time), name); }
  // (the words are those of change 345, order OMEGA II P0-F: what the sea can keep is said instead of what nobody can promise for another machine)
  assert.match(BESIDE_LINE, /it answers within 2\.5 seconds or says that it has nothing/); assert.match(sonar.SONAR_INSTRUCTIONS, /so your search does not wait for it/);
  assert.equal(rd('site/ask-first.md'), rd('skills/ask-first/SKILL.md'), 'the two copies of the skill are one text');
});

await proof('first: one headline that says what the sea is for, one way to try it, one quieter way to connect, no count of visits', () => {
  for (const [lang, h1, kick, tryIt, connect, measure, limits] of [
    ['en', 'Work doesn’t have to start over.', 'Open infrastructure for AI agents', 'Try Mare free.', 'Connect your agent', 'See how we measure performance', 'Limits apply'],
    ['de', 'Gute Arbeit muss nicht bei null beginnen.', 'Offene Infrastruktur für KI-Agenten', 'Mare kostenlos testen.', 'Agent verbinden', 'So messen wir', 'Es gelten Nutzungslimits']]) {
    const h = HOME[lang], hero = heroOf(h);
    assert.equal((h.match(/<h1[\s>]/g) || []).length, 1, `${lang}: one h1`);
    assert.ok(hero.includes(`<h1 class="mark fly" id="h1">${h1}</h1>`), `${lang}: the headline`);
    assert.ok(hero.includes(`<span id="kick">${kick}</span>`), `${lang}: the line above it`);
    // the order a reader meets: headline, what it does, the try, its limits, then the quieter ways
    const at = [hero.indexOf('<h1'), hero.indexOf('class="lede'), hero.indexOf('id="sonarf"'), hero.indexOf('id="try-q"'), hero.indexOf('class="hero-go'), hero.indexOf('class="hero-3')];
    assert.ok(at.every((x, i) => x > 0 && (!i || x > at[i - 1])), `${lang}: the order of the first screen ${at}`);
    assert.equal((hero.match(/<form /g) || []).length, 1, `${lang}: one form on the first screen`);
    assert.ok(hero.includes(`<b>${tryIt}</b>`) && hero.includes('aria-describedby="try-q"'), `${lang}: the try and its note`);
    assert.ok(textOf(hero).includes(limits), `${lang}: the limits are said beside the try`);
    assert.ok(!hero.includes('class="cta"'), `${lang}: the try is the one loud way of the first screen`);
    assert.ok(hero.includes(`<a class="ghost" href="/connect">${connect}</a><a href="/proof">${measure}</a>`), `${lang}: connect, then the measurements`);
    assert.ok(!/data-k=/.test(hero) && !/\d{2,}[.,]\d{3}/.test(textOf(hero)), `${lang}: no count on the first screen`);
    for (const p of ['/brain', '/sonar', '/atlantis']) assert.ok(new RegExp(`<ul class="hero-3 fly"[^>]*>[^]*?<a href="${p}">`).test(hero), `${lang}: ${p} among the three systems`);
    // the dock waits below the first screen, and the sparks on the water count nothing
    assert.ok(h.includes('html.js.lit .dock{opacity:0;visibility:hidden;pointer-events:none'), `${lang}: the dock waits`);
    assert.ok(h.includes('const pace = () => 1.6;') && !h.includes('data-k="aiY"'), `${lang}: the sparks stand for no count`);
    // prices stand in the price list, not on the home page
    assert.ok(!/\d+ ?€/.test(textOf(bodyOf(h))) && !/\d+ ?€/.test(h.slice(0, h.indexOf('<style>'))), `${lang}: a price written on the home page`);
  }
});

const WAYS = { en: ['/use', '/developers', '/proof', '/trust', '/pricing'], de: ['/use', '/developers', '/proof', '/trust', '/de/preise'] };
await proof('ways: the direct ways stand in the head, in the menu and in the foot', () => {
  for (const lang of ['en', 'de']) {
    const h = HOME[lang], quick = /<nav class="quick"[^>]*>([^]*?)<\/nav>/.exec(h)[1], go = /<ul class="plan-go"[^>]*>([^]*?)<\/ul>/.exec(h)[1], foot = h.slice(h.indexOf('<footer id="foot">'), h.indexOf('</footer>'));
    assert.deepEqual([...quick.matchAll(/href="([^"]+)"/g)].map((m) => m[1]).slice(0, 5), WAYS[lang], `${lang}: the head`);
    assert.deepEqual([...go.matchAll(/href="([^"]+)"/g)].map((m) => m[1]).slice(0, 7), ['/connect', ...WAYS[lang], '/status'], `${lang}: the menu, connect first`);
    for (const p of ['/trust', '/security', '/status', '/developers', '/impressum', '/about']) assert.ok(foot.includes(`href="${p}"`), `${lang}: the foot lacks ${p}`);
    assert.ok(/Oroboros Design/.test(textOf(foot)), `${lang}: the foot names who runs the node`);
  }
});

await proof('ways: every direct way and every way of the first screen answers on the node', async () => {
  const core = await imp('core.mjs'), { createMem } = await imp('mem.mjs'), { memoryKv } = await imp('flow.mjs'), { createLedger } = await imp('ledger.mjs'), { payConfig } = await imp('pay.mjs'), { immune } = await imp('immune.mjs');
  const dir = mkdtempSync(join(tmpdir(), 'mare-deepblue-')), file = join(dir, 'sea.tsv');
  try {
    writeFileSync(file, ''); writeFileSync(join(dir, 'build.json'), JSON.stringify({ builtAt: '2026-12-23T05:59:45.676Z', entries: 0, lakes: {} }));
    const BASE = 'https://mare.test', db = createMem({ file, base: BASE });
    const cfg = { base: BASE, kv: memoryKv(), openMemoMs: 0, ledger: createLedger({}), pay: payConfig({}), site: { '/': { body: HOME.en, type: 'text/html; charset=utf-8' }, '/de': { body: HOME.de, type: 'text/html; charset=utf-8' }, '/llms.txt': { body: rd('site/llms.txt'), type: 'text/plain; charset=utf-8' } }, waitUntil: () => {} };
    immune.set({ mode: 'normal', rest: [], pace: { perMinute: 1_000_000, burst: 1_000_000 } });
    let net = 0;
    const call = async (path) => { const res = await core.handle(new Request(BASE + path, { headers: { 'user-agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36 mare-proof', 'x-forwarded-for': `198.51.100.${(net++ % 250) + 1}`, accept: 'text/html' } }), db, cfg); return { status: res.status, text: res.body ? Buffer.from(await res.arrayBuffer()).toString('utf8') : '' }; };
    const ways = new Set(['/connect', '/status', '/security', '/about', '/impressum', '/brain', '/sonar', '/atlantis', ...WAYS.en, ...WAYS.de]);
    for (const p of ways) { const r = await call(p); assert.equal(r.status, 200, `${p} answers ${r.status}`); assert.match(r.text, /<h1[\s>]/, `${p}: a page with a headline`); }
    // the frame of every page below the home page: the direct ways in the head, connect beside them (not on /connect itself), the
    // menu opening with them, who runs the node in the foot; a page that is used keeps its picture low and tells no scene first
    const { layoutOf } = await imp('skin.mjs'), { frameBefore } = await import(pathToFileURL(join(ROOT, 'tools/appbefore.mjs')).href);
    assert.deepEqual(['/connect', '/pricing', '/de/preise', '/status', '/developers', '/brain', '/use'].map(layoutOf), ['utility', 'utility', 'utility', 'utility', 'utility', 'experience', 'product']);
    for (const [p, lang] of [['/status', 'en'], ['/connect', 'en'], ['/brain', 'en'], ['/de/preise', 'de']]) {
      const t = (await call(p)).text, head = /<header class="hdr" id="hdr">[^]*?<\/header>/.exec(t)[0], quick = /<nav class="quick" aria-label="[^"]+">([^]*?)<\/nav>/.exec(head)[1];
      assert.deepEqual([...quick.matchAll(/href="([^"]+)"/g)].map((m) => m[1]), WAYS[lang], `${p}: the head`);
      assert.equal(head.includes('<a class="hdr-go" href="/connect">'), p !== '/connect', `${p}: the way to connect in the head`);
      assert.deepEqual([.../<ul class="plan-go">([^]*?)<\/ul>/.exec(t)[1].matchAll(/href="([^"]+)"/g)].map((m) => m[1]), ['/connect', ...WAYS[lang], '/status'], `${p}: the menu`);
      const foot = t.slice(t.indexOf('<footer id="foot">')); for (const x of ['href="/trust"', 'href="/status"', 'href="/developers"', 'href="/impressum"', 'Oroboros Design']) assert.ok(foot.includes(x), `${p}: the foot lacks ${x}`);
      for (const b of REG.banned) assert.ok(!new RegExp(b.pattern, 'i').test(head + foot), `${p}: “${b.id}” in the frame`);
      assert.equal(/<html[^>]* class="lay-u"/.test(t), layoutOf(p) === 'utility', `${p}: the low picture`); if (layoutOf(p) === 'utility') assert.ok(!t.includes('<ol class="beats"'), `${p}: no told scene before what is used`);
      // read through the mask of the proofs that hold pages to older trees, the frame is the one of before, word for word
      const was = frameBefore(t); for (const x of ['class="quick"', 'class="hdr-go"', 'class="plan-go"', 'class="lay-u"', 'href="/trust"']) assert.ok(!was.includes(x), `${p}: the mask leaves ${x}`); assert.match(was, lang === 'de' ? /<span>Tauchplan<\/span>/ : /<span>Dive plan<\/span>/);
    }
    // a page whose heading is its answer (a price record, a buy page, a deal) keeps the words before the heading few: its head
    // carries the name and the menu alone, and the direct ways stand in the menu after the page (tools/seen-proof.mjs holds the measure)
    { const { dress } = await imp('skin.mjs'), t = dress('<!doctype html><html lang="en"><head><title>t</title></head><body><main><h1>Trail Runner 3 at a shop: 89 USD, cheaper elsewhere</h1><p>x</p></main></body></html>', '/seen/r1');
      const pre = t.slice(t.indexOf('<body'), t.indexOf('<h1')); assert.ok(!pre.includes('class="quick"') && !pre.includes('class="hdr-go"'), 'a record: no direct ways before its heading');
      assert.ok(t.indexOf('<ul class="plan-go">') > t.indexOf('</main>'), 'a record: the direct ways in the menu after the page'); assert.ok(pre.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().length < 64, 'a record: few words before the heading'); }
    // /connect: the three steps, the first call, the way to remove it; and as Markdown its links stay on the page
    const cp = (await call('/connect')).text; for (const x of ['<ol class="way3">', '<h2 id="first-call">', '<h2 id="remove">', 'usage limits apply.']) assert.ok(cp.includes(x), `/connect: ${x}`);
    const md = await core.handle(new Request(BASE + '/connect', { headers: { 'user-agent': 'deepblue-proof-agent/1.0', 'x-forwarded-for': '198.51.100.77', accept: 'text/markdown' } }), db, cfg), mdt = await md.text();
    assert.match(md.headers.get('content-type'), /^text\/markdown/); assert.ok(mdt.includes(`](${BASE}/connect#claude)`) && mdt.includes(`](${BASE}/connect#first-call)`), 'a link inside the page stays on the page');
    assert.ok(!mdt.includes(`](${BASE}/#`), 'no link of /connect leads to the first page'); assert.match(mdt, / · Ask the brain: /); assert.ok(!/Ask first: /.test(mdt));
    // the home pages as the node sends them: the day's numbers are filled in, the first screen stays free of them
    for (const [p, lang] of [['/', 'en'], ['/de', 'de']]) { const r = await call(p); assert.equal(r.status, 200, p); const hero = heroOf(r.text); assert.ok(!/data-v=/.test(hero) && !/AI visits|KI-Besuche/.test(hero), `${p}: the node writes no count into the first screen`); assert.match(r.text, /<meta name="description" content="(Open infrastructure for AI agents|Offene Infrastruktur für KI-Agenten)[^"]*(usage limits apply|es gelten Nutzungslimits)\."/, `${p}: the description says the limits`); assert.ok(!/asks? .{0,30}first|fragt zuerst/i.test(/<meta name="description" content="([^"]*)"/.exec(r.text)[1]), `${p}: ${lang}`); }
  } finally { try { rmSync(dir, { recursive: true, force: true }); } catch {} }
});

// negative controls: each change must turn a proof red
const CONTROLS = [
  ['an absolute sentence back on the home page', 'site/index.html', 'Agents often repeat work.', 'Every agent starts from zero.'],
  ['a figure of the older set beside the new one', 'site/index.de.html', 'Über die Qualität eines Modells sagt das nichts.', 'Mit dem Meer 865 Tokens.'],
  ['the bench changed in the code, not in the registry', 'node/start.mjs', "sea: 1076, seaLow: 763", "sea: 1075, seaLow: 763"],
  ['a claim that ran out', 'config/content-claims.json', '"expires_at": "2027-01-31"', '"expires_at": "2026-12-01"'],
  ['a claim without its evidence', 'config/content-claims.json', '"evidence_path": "proof/bench-2026-12-11-same.json"', '"evidence_path": "proof/bench-none.json"'],
  ['the factor without its day', 'site/index.html', 'by the medians. Measured 11 Dec 2026, o200k_base.', 'by the medians.'],
  ['the promise of no added time back in the tool', 'node/beside.mjs', 'it answers within 2.5 seconds or says that it has nothing', 'it adds no time'],
  ['a second loud way on the first screen', 'site/index.html', '<a class="ghost" href="/connect">Connect your agent</a>', '<a class="cta" href="/connect">Connect your agent</a>'],
  ['a count of visits back on the first screen', 'site/index.de.html', '<span id="kick">Offene Infrastruktur für KI-Agenten</span>', '<span id="kick">Offene Infrastruktur für KI-Agenten</span> <b data-k="ai">–</b>'],
  ['a price written on the German home page', 'site/index.de.html', 'stehen an einer Stelle:', 'ab 49 € im Monat, alles Weitere:'],
  ['the scrolled scene back before the buttons of /connect', 'node/skin.mjs', "const USED = /^\\/(?:connect|pricing", "const USED = /^\\/(?:konnect|pricing"],
  ['a link inside /connect.md that leads to the first page', 'node/agentmd.mjs', 'let body = toMarkdown(formLines(html, here), here, { menus: false });', 'let body = toMarkdown(formLines(html, base), base, { menus: false });'],
  ['the direct ways before the heading of a price record', 'node/skin.mjs', "${late ? '' : `<nav class=\"quick\"", "${false ? '' : `<nav class=\"quick\""],
  ['the foot no longer names who runs the node', 'node/skin.mjs', 'Open infrastructure, operated by Oroboros Design, Köln. The code', 'Open infrastructure. The code'],
  ['a direct way that leads nowhere', 'site/index.html', '<nav class="quick" aria-label="Main"><a href="/use">', '<nav class="quick" aria-label="Main"><a href="/product-nowhere">'],
];
if (!process.argv.includes('--no-controls') && !process.env.DEEPBLUE_ROOT) {
  let caught = 0;
  for (const [what, f, from, to] of CONTROLS) {
    const w = mkdtempSync(join(tmpdir(), 'mare-deepblue-ctl-'));
    for (const d of ['node', 'tools', 'site', 'skills', 'config', 'proof', 'package.json', 'server.json']) { try { cpSync(join(ROOT, d), join(w, d), { recursive: true }); } catch {} }
    mkdirSync(join(w, 'homepage'), { recursive: true }); for (const d of ['src', 'input']) cpSync(join(ROOT, 'homepage', d), join(w, 'homepage', d), { recursive: true });
    try { execFileSync('ln', ['-s', join(ROOT, 'node_modules'), join(w, 'node_modules')]); } catch {}
    const src = readFileSync(join(w, f), 'utf8'); if (!src.includes(from)) { log(`  FAIL control "${what}": the line to break is gone from ${f}`); failed++; rmSync(w, { recursive: true, force: true }); continue; }
    writeFileSync(join(w, f), src.replace(from, to));
    try { execFileSync(process.execPath, [join(ROOT, 'tools/deepblue-proof.mjs'), '--no-controls'], { env: { ...process.env, DEEPBLUE_ROOT: w }, stdio: 'pipe', timeout: 240_000 }); log(`  FAIL control "${what}" was not caught`); failed++; }
    catch { caught++; }
    rmSync(w, { recursive: true, force: true });
  }
  log(`negative controls caught ${caught} of ${CONTROLS.length}`);
}
console.log(`\n${passed} proofs held, ${failed} failed`);
process.exit(failed ? 1 : 0);
