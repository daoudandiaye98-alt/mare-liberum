// Mare Liberum · proof of the show (node/show.mjs, node/showstage.mjs), since 3.238: three pillars live on one page, made for people who doubt it
//   live      every figure comes from an open door of the node; a door that does not answer leaves a dash, never a guess or an old number
//   honest    what is not reached stands there as not reached: no payment of others, no profit; own purchases are named and do not count;
//             play money is called play money; the figure of a stranger carries its day; ten questions, each with a link to check
//   two       English and German say the same: the same figures, the same links, no English left on the German page
//   safe      what others wrote stands escaped on the page and never becomes markup in the script; the page asks this server only, and a
//             foreign door only after a click that names it; no script, font or picture from elsewhere
//   works     with three formats, HEAD and 405, without a single door behind it, and for someone who wants no motion
// Negative controls at the end. No network. node tools/show-proof.mjs [--no-controls]
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync, cpSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), B = 'https://mare.test';
globalThis.fetch = async (u) => { throw new Error(`no network in this proof: ${String(u?.url ?? u).slice(0, 80)}`); };
const load = async (root) => ({ S: await import(pathToFileURL(join(root, 'node/show.mjs'))), T: await import(pathToFileURL(join(root, 'node/showstage.mjs'))) });
const EVIL = '</script><img src=x onerror=alert(1)>', receipt = (task, held) => ({ task, site: 'npm.test', opened: '2026-12-17T18:00:00Z', held, why: held ? undefined : 'status 504', sample: 'name: x · version: 1', receipt: { format: 'receipt/1', task, door: { site: 'npm.test', url: 'https://npm.test/x' }, seen: { held, sample: EVIL }, signature: { kid: 'k', value: 'v' } } });
const DOORS = {
  '/open.json': { brain: { pathways: 5555, questions: 900 }, market: { verified: 7941 }, work: { today: 43, yesterday: 77 }, money: { till: { fromOthersUsd: 0, ownUsd: 0.99 } } },
  '/stats': { entries: 442027, byKind: { agent: 213658, mcp: 111076, x402: 76844, merchant: 26624 }, domainAttested: 36440, byLake: { a: 1, b: 2, c: 3, join: 9 }, sea: { residents: 34 } },
  '/crew.json': { since: '2026-12-17T13:08:45Z', numbers: { how_tos: 157, confirmed_by_others: 0, in_brain: 101, jobs_settled: 23 }, economy: { what: 'an experiment, not a market', ledger_holds: true, circulating: 34.6, jobs: { open: 8, paid: 23, refused: 5 } }, team: [{ name: 'Triton', craft: 'skills', does: 'Dives.', does_de: 'Taucht.', pearls: 6.2, turns: 17 }], record: [{ t: '2026-12-17T17:59:00Z', who: 'Triton', did: 'posted a job', what: EVIL, pearls: 0.5 }] },
  '/receipts.json': { opened_so_far: 55, holding_now: 52, tasks: 55, since: '2026-12-17T12:00:00Z', rows: [receipt('b', false), receipt('a', true)] },
  '/proof/agents.json': { day: '2026-12-15', model: 'm', sets: [{ runs: [{ id: 'web', tasks: 20, right: 17, tokens: 200, seconds: 75 }, { id: 'sea-1', tasks: 20, right: 20, tokens: 190, seconds: 190 }, { id: 'sea-2', tasks: 20, right: 19, tokens: 100, seconds: 150 }] }] },
  '/offers.json': { house: { paid: [{ id: 'report', priceEur: 29 }] } },
};
const look = (doors = DOORS, asked = []) => async (p) => { asked.push(p); return doors[p] ? new Response(JSON.stringify(doors[p])) : new Response('{}', { status: 503 }); };
const ask = (X, p, o = {}) => { const u = new URL(p, B); return X.S.showAnswer(u.pathname, u.searchParams, { look: look(o.doors, o.asked), base: B, version: '1.2.3', accept: 'text/html', ...o }); };
const text = (h) => h.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&#39;|’/g, "'").replace(/\s+/g, ' ');
const CHECKS = {
  'every figure comes from a door of the node': async (X) => {
    const asked = [], h = text(await (await ask(X, '/show', { asked })).text()); assert.deepEqual([...asked].sort(), Object.keys(DOORS).sort());
    for (const x of ['5,555', '442,027', '213,658', '111,076', '76,844', '26,624', '17 right', '19 right', '50 % fewer tokens, but 2 times as long. One run on 15 December 2026, our own questions', 'live or carries its day', '23 jobs paid, 5 refused', 'opened 55 of its own answers. 52 held', '3 of 55 answers did not hold', '101 results', '10.1 € a month', '29 € pays for 2 months', '77 working sessions came from outside yesterday, 43 so far today', '3 open registries', '1 of 20 questions wrong']) assert.ok(h.includes(x), x);
    const d = { ...DOORS, '/stats': { ...DOORS['/stats'], entries: 7 } }; assert.ok(text(await (await ask(X, '/show', { doors: d })).text()).includes(' 7 '));
  },
  'a door that does not answer leaves a dash, never a number': async (X) => { const r = await ask(X, '/show', { doors: {} }), h = await r.text(); assert.equal(r.status, 200); const t = text(h); assert.ok(!/NaN|undefined|null|\[object/.test(t), /.{40}(?:NaN|undefined|null|\[object).{40}/.exec(t)?.[0]); assert.match(t, /The Unibrain – ways/); assert.ok(!/442|5,55/.test(t)); assert.match(t, /first round has just begun/); const j = await (await ask(X, '/show.json', { doors: {} })).json(); assert.equal(j.internet.entries, null); assert.equal(j.money.paid_by_others_usd, null); assert.deepEqual(j.goal.steps.map((s) => s.reached), [false, false, false]); },
  'what is not reached stands there as not reached, and own money never counts': async (X) => {
    const j = await (await ask(X, '/show.json')).json(); assert.deepEqual(j.goal.steps.map((s) => s.reached), [true, false, false]); assert.match(j.goal.steps[1].stands, /\$0 from others so far\. Our own test purchase of \$0\.99 does not count/);
    const h = text(await (await ask(X, '/show')).text()); for (const x of ['Pearls are play money in a closed pool', 'not yet Somebody from outside pays', 'not yet It earns more than it costs', 'There is none yet', 'So far, yes: six agents on one machine', 'is far bigger: 12,480 registered agents on 17 December 2026', 'does not prove that the page is right', 'Most did not ask', 'No agent from outside has confirmed']) assert.ok(h.includes(x), x);
    const paid = structuredClone(DOORS); paid['/open.json'].money.till.fromOthersUsd = 29; const p = await (await ask(X, '/show.json', { doors: paid })).json(); assert.deepEqual(p.goal.steps.map((s) => s.reached), [true, true, false]); const broken = structuredClone(DOORS); broken['/crew.json'].economy.ledger_holds = false; assert.equal((await (await ask(X, '/show.json', { doors: broken })).json()).goal.steps[0].reached, false);
  },
  'ten hard questions, each with a door to check it that the node has': async (X) => { const j = await (await ask(X, '/show.json')).json(), core = readFileSync(join(ROOT, 'node/core.mjs'), 'utf8') + readFileSync(join(ROOT, 'node/legal.mjs'), 'utf8') + readFileSync(join(ROOT, 'node/receipt.mjs'), 'utf8') + readFileSync(join(ROOT, 'node/crew.mjs'), 'utf8') + readFileSync(join(ROOT, 'node/sanctions.mjs'), 'utf8') + readFileSync(join(ROOT, 'node/dock.mjs'), 'utf8'); assert.equal(j.hard_questions.length, 10); for (const q of j.hard_questions) { assert.ok(q.question && q.answer.length > 60 && q.check.startsWith(`${B}/`)); assert.ok(core.includes(`'${new URL(q.check).pathname}'`), q.check); } },
  'English and German say the same, and the German page is German': async (X) => {
    const en = await (await ask(X, '/show')).text(), de = await (await ask(X, '/de/show')).text(), nums = (h) => [...text(h.replace(/<ol id="feed">[\s\S]*?<\/ol>/, '')).matchAll(/\d[\d.,]*\d|\d/g)].map((m) => m[0].replace(/[.,]/g, '')).sort(), links = (h) => [...h.replace(/<footer id="foot"><p>[\s\S]*?<\/p>/, '').matchAll(/href="(\/[^"]*)"/g)].map((m) => m[1].replace(/^\/de\/datenschutz$/, '/privacy').replace(/^\/de(?=\/|$)/, '') || '/').sort(); assert.deepEqual(nums(de), nums(en)); assert.deepEqual(links(de), links(en)); assert.match(de, /<html lang="de"/); assert.match(de, /<footer id="foot"><p><a [^>]*><strong>Vertrag widerrufen<\/strong><\/a><a [^>]*><strong>Verträge hier kündigen<\/strong>/); assert.match(en, /<footer id="foot"><p><a [^>]*><strong>Withdraw from contract<\/strong><\/a><a [^>]*><strong>Cancel contracts here<\/strong>/); assert.match(de, /442\.027/);
    assert.ok(!/\b(?:the|and|with|from|which|jobs|not)\b/i.test(text(de).replace(/Read https:\/\/mareliberum\.dev\/first and[^.]*\./, '').replace(/latest version of react|population of Nigeria|book a flight|weather forecast|translate text|running shoes|Stack Overflow for Agents/g, '')), /.{30}\b(?:the|and|with|from|which|jobs|not)\b.{30}/i.exec(text(de).replace(/Read https:\/\/mareliberum\.dev\/first and[^.]*\./, ''))?.[0]); for (const l of ['en', 'de', 'x-default']) assert.ok(en.includes(`hreflang="${l}"`));
  },
  'what others wrote never becomes markup, and the page asks this server only': async (X) => {
    const h = await (await ask(X, '/show')).text(); assert.ok(!h.includes(EVIL) && !h.includes('<img src=x')); const boot = JSON.parse(/id="boot">([\s\S]*?)<\/script>/.exec(h)[1]); assert.equal(boot.receipt.seen.sample, EVIL); assert.equal(boot.receipt.task, 'a');
    assert.ok(![...h.matchAll(/(?:src|href)="(https?:[^"]+)"/g)].some((m) => !m[1].startsWith(B))); const js = X.T.SHOW_JS, asks = [...js.matchAll(/fetch\(([^,)]+)/g)].map((m) => m[1]); assert.ok(asks.length >= 5); assert.deepEqual(asks.filter((a) => !/^'\/|^\(B\.lang/.test(a)), ['r.door.url']); assert.ok(js.indexOf('b.onclick = function () { b.disabled') < js.indexOf('fetch(r.door.url')); assert.ok(js.includes("credentials: 'omit'") && js.includes("referrerPolicy: 'no-referrer'")); assert.ok(!/innerHTML|insertAdjacentHTML|document\.write|eval\(|localStorage|document\.cookie/.test(js)); assert.ok(!/url\(https?:|@import/.test(X.T.SHOW_CSS));
  },
  'the paintings and fonts it shows are there, and somebody who wants no motion gets none': (X) => { for (const f of ['strands', 'stream', 'pearls']) for (const n of ['p', 'f00', 'f40']) assert.ok(existsSync(join(ROOT, `site/film/${f}/${n}.webp`)), `${f}/${n}`); for (const m of X.T.SHOW_CSS.matchAll(/url\((\/fonts\/[^)]+)\)/g)) assert.ok(existsSync(join(ROOT, 'site', m[1])), m[1]); assert.ok(existsSync(join(ROOT, 'site/og-show.png'))); assert.match(X.T.SHOW_CSS, /prefers-reduced-motion:reduce/); assert.match(X.T.SHOW_JS, /\$\('#q1'\)\.value = q0; enter\.unibrain = function \(\) \{ ask\(q0\); \}/); assert.match(X.T.SHOW_JS, /if \(!calm\) requestAnimationFrame\(tick\)/); new Function(X.T.RING_JS); new Function(X.T.RING_GL); assert.match(X.T.SHOW_JS, /light \? null : cv\.getContext\('2d'\)/); new Function(X.T.SHOW_JS); },
  'who comes while the figures are read again gets the last ones at once, never older than ten minutes; a brain that is not read yet is a dash': async (X) => {
    let t = 1e12, n = 0, slow = null; const l = async (p) => { if (p === '/stats') { n++; if (slow) await slow; } return new Response(JSON.stringify(p === '/stats' ? { ...DOORS['/stats'], entries: 1000 + n } : DOORS[p])); }, get = async () => (await (await X.S.showAnswer('/show.json', new URLSearchParams(), { look: l, base: B, now: () => t })).json()).internet.entries;
    assert.equal(await get(), 1001); t += 30e3; assert.equal(await get(), 1001); let free; slow = new Promise((ok) => { free = ok; }); t += 30e3; assert.equal(await get(), 1001); free(); slow = null; await new Promise((ok) => setTimeout(ok, 20)); assert.equal(await get(), 1002); t += 700e3; assert.equal(await get(), 1003);
    const cold = structuredClone(DOORS); cold['/open.json'].brain = { pathways: 0, questions: 0 }; assert.equal((await (await ask(X, '/show.json', { doors: cold })).json()).unibrain.pathways, null);
  },
  'data, Markdown, HEAD, 405 and the live record': async (X) => {
    const md = await (await ask(X, '/show.md', { accept: '*/*' })).text(); assert.match(md, /^# Mare Liberum: The Unibrain, The agent internet, The agent economy/); assert.ok(md.includes('442,027') && md.includes('## Ten hard questions') && !md.includes('\u00ad')); assert.match(await (await ask(X, '/de/show.md')).text(), /Zehn harte Fragen/); assert.equal(await (await ask(X, '/show', { method: 'HEAD' })).text(), ''); assert.equal((await ask(X, '/show', { method: 'POST' })).status, 405); assert.equal(await ask(X, '/showcase'), null);
    const l = await (await ask(X, '/de/show/live.json')).json(); assert.deepEqual(l.record[0], { t: '2026-12-17T17:59:00Z', who: 'Triton', did: 'schreibt einen Auftrag aus', got: '0,5 Perlen' }); assert.deepEqual((await (await ask(X, '/show/live.json', { look: undefined })).json()).record, []);
  },
};
async function run(root, quiet = false) { let ok = 0, bad = 0; const X = await load(root); for (const [name, fn] of Object.entries(CHECKS)) { try { await fn(X); ok++; if (!quiet) console.log(`  ok   ${name}`); } catch (e) { bad++; if (!quiet) console.log(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 4).join('\n       ')}`); } } return { ok, bad }; }
const main = await run(ROOT); console.log(`\n${main.ok} proofs held, ${main.bad} failed`);
if (!process.argv.includes('--no-controls')) {
  const CONTROLS = [
    ['own money counts as money of others', 'node/show.mjs', 'num(open?.money?.till?.fromOthersUsd)', 'num(open?.money?.till?.ownUsd)'],
    ['profit stands as reached', 'node/show.mjs', "[false, L('It earns more than it costs'", "[true, L('It earns more than it costs'"],
    ['a ledger that does not add up passes', 'node/show.mjs', 'e.ledger_holds === true', 'true'],
    ['a missing figure becomes zero', 'node/show.mjs', ': null);', ': 0);'],
    ['the script of the page can be left by a word of others', 'node/show.mjs', "JSON.stringify(boot).replace(/</g, '\\\\u003c')", 'JSON.stringify(boot)'],
    ['a foreign door is opened without a click', 'node/showstage.mjs', "b.onclick = function () { b.disabled", "(function () { b.disabled"],
    ['old figures are shown for hours', 'node/show.mjs', 'age < SHOW.oldMs ? kept.d : null', 'kept?.d || null'],
    ['a question without a door to check', 'node/show.mjs', "'/sanctions.json'],", "'/a-door-that-is-not-there'],"],
    ['the German page keeps an English sentence', 'node/show.mjs', "'Perlen sind Spielgeld in einem geschlossenen Topf.'", "'Pearls are play money in the closed pool.'"],
    ['motion for somebody who wants none', 'node/showstage.mjs', 'if (!calm) requestAnimationFrame(tick)', 'requestAnimationFrame(tick)'],
  ];
  let caught = 0; for (const [name, file, a, b] of CONTROLS) { const dir = mkdtempSync(join(tmpdir(), 'show-ctl-')); cpSync(join(ROOT, 'node'), join(dir, 'node'), { recursive: true }); cpSync(join(ROOT, 'config'), join(dir, 'config'), { recursive: true }); const f = join(dir, file), src = readFileSync(f, 'utf8'); if (!src.includes(a)) { console.log(`  MISSING ${name}: the line is not there`); rmSync(dir, { recursive: true, force: true }); continue; } writeFileSync(f, src.replace(a, b)); const r = await run(dir, true).catch(() => ({ bad: 1 })); if (r.bad) caught++; else console.log(`  NOT CAUGHT ${name}`); rmSync(dir, { recursive: true, force: true }); }
  console.log(`${caught} of ${CONTROLS.length} controls caught`); if (caught !== CONTROLS.length) process.exit(1);
}
process.exit(main.bad ? 1 : 0);
