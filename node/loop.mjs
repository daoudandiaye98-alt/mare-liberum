// Mare Liberum · the loop (since 3.135, "Der Kreislauf"). On 3 Dec 2026 an outside review read the sea as six products (search,
// network, market, reader, memory, payments) and asked for one thing instead: a closed loop an agent runs on its own, and numbers
// anyone can check. The same day the search answered "kettle" with five kettlebell stores at 93 points and the store that sells
// kettles at 27, and the last 24 hours held 214 calls, 163 answers and no trace at all. This page is that loop, with its numbers:
//   1 discover   search, think, ask        calls of the last 24 hours, entries in the open index
//   2 evaluate   decide, check_site, seals  the verifiers' seals of 24 hours and the search check below (run live, every 10 min)
//   3 transact   the store's checkout       sales of the sea's own doors today, people who opened a store from its pages today
//   4 report     mark, rate_path            traces of 24 hours; every decision now carries its report call (field report)
//   5 improve    the ranking                entries the traces of agents and the choices of people move, with the formula
// Every number is a link to where it comes from; a step that stands at zero says so instead of hiding.
//   search check  a fixed list of plain questions (LOOP.checks) asked of the live index the way an agent asks them; an answer holds
//                 when its first entry names the words asked (whole, or with an ending: kettles) and none of the first three only
//                 begins with them (kettlebell for kettle). Anyone repeats it: GET /loop/search.json runs the same list
// This module reads what it is given; it writes nothing and leads to nothing.
import { page, esc } from './pages.mjs';
import { fitIn, FIT } from './mem.mjs';
import { CHOSEN } from './flow.mjs';

export const LOOP = Object.freeze({
  path: '/loop',
  searchPath: '/loop/search.json',
  ttlMs: 10 * 60 * 1000,
  top: 3,
  // the questions of the search check: want = words the first entry must name, not = a longer word none of the first three may lead with
  checks: Object.freeze([
    { q: 'kettle', kind: 'merchant', want: ['kettle'], not: 'kettlebell' },
    { q: 'candle', kind: 'merchant', want: ['candle'], not: 'candlestick' },
    { q: 'book', kind: 'merchant', want: ['book'], not: 'bookshelf' },
    { q: 'tea', kind: 'merchant', want: ['tea'], not: 'teak' },
    { q: 'pen', kind: 'merchant', want: ['pen'], not: 'pendant' },
    { q: 'coffee', kind: 'merchant', want: ['coffee'] },
    { q: 'surfboard', kind: 'merchant', want: ['surfboard'] },
    { q: 'dog food', kind: 'merchant', want: ['dog', 'food'] },
    { q: 'postgres', kind: 'mcp', want: ['postgres'] },
    { q: 'github', kind: 'mcp', want: ['github'] },
    { q: 'weather', kind: 'mcp', want: ['weather'] },
    { q: 'pdf', kind: 'mcp', want: ['pdf'] },
    { q: 'weather', kind: 'x402', want: ['weather'] },
    { q: 'image generation', kind: 'x402', want: ['image'] },
  ]),
});

// what an entry says it is: a store by its line of wares ("Sells …."), every other entry by its name and description
export function wordsOf(e) {
  const d = String(e?.description || ''), m = /^sells ([^.]*)\./i.exec(d);
  return e?.metadata?.kind === 'merchant' && m ? m[1] : `${e?.displayName || ''} ${d}`;
}
// one question of the check against the answers the search gave
export function judge(c, results) {
  const top = (results || []).slice(0, LOOP.top), first = top[0];
  const missing = first ? c.want.filter((w) => fitIn(wordsOf(first), w) < FIT.ending) : c.want;
  const wrong = c.not ? top.filter((e) => fitIn(wordsOf(e), c.not) >= FIT.ending && !c.want.every((w) => fitIn(wordsOf(e), w) >= FIT.ending)) : [];
  const ok = !!first && !missing.length && !wrong.length;
  return {
    q: c.q, kind: c.kind, ok,
    why: ok ? `the first answer names ${c.want.join(' and ')}` : !first ? 'no answer' : missing.length ? `the first answer does not name ${missing.join(' and ')}` : `${wrong.map((e) => e.displayName).join(', ')} only begins with "${c.q}" (${c.not})`,
    top: top.map((e) => ({ name: e.displayName, score: e.score, says: wordsOf(e).slice(0, 120), id: e.identifier })),
  };
}
// the whole check, run through the given search (q, kind) → results; held ttlMs
let held = null, heldAt = 0;
export async function searchCheck(find, { fresh = false, now = Date.now } = {}) {
  if (!fresh && held && now() - heldAt < LOOP.ttlMs) return held;
  const rows = [];
  for (const c of LOOP.checks) { let r = []; try { r = (await find(c.q, c.kind)) || []; } catch { r = []; } rows.push(judge(c, r)); }
  held = { at: new Date(now()).toISOString(), passed: rows.filter((x) => x.ok).length, of: rows.length, rule: CHECK_RULE, rows };
  heldAt = now();
  return held;
}
export const CHECK_RULE = `Each question is asked of the live index as an agent asks it (search with the kind given). It holds when the first answer names every word asked, whole or with an ending (kettles for kettle), and none of the first ${LOOP.top} only begins with the word (kettlebell for kettle). A store is read by its line of wares ("Sells …"), every other entry by its name and description. The list is fixed in the code (node/loop.mjs, LOOP.checks); the run is repeated every ten minutes and by anyone at GET ${LOOP.searchPath}.`;
export const LIFT_RULE = `An entry rises by min(12, 4·log2(1 + worked + partly/2)) points for the traces agents left (POST /mark, MCP mark) and falls by min(16, 5·failed); a store people opened from the sea's pages in the last seven days rises by min(${CHOSEN.max}, ${CHOSEN.per}·log2(1 + clicks)). Points are added to the score of the search (1 to 100).`;

const sum = (o) => Object.values(o && typeof o === 'object' ? o : {}).reduce((s, n) => s + (Number(n) || 0), 0);
// the five steps with their numbers. In: pulse (sea.pulse()), stats (the index), funnel (today's sales), toStore (people who opened a
// store today), learning (flow.learning()), check (searchCheck); since 3.138 (the council's order B1) ratings (pathways and doors agents
// rated in 24 hours, node/ledger.mjs pulse), shopPaid (paid orders of the shop today) and value (the book of value, node/value.mjs)
export function loopData(base, { pulse, stats, funnel, toStore, learning, check, ratings = null, shopPaid = null, value = null } = {}) {
  const l = pulse?.last24h || {}, n = (v) => (Number.isFinite(Number(v)) ? Number(v) : null);
  const steps = [
    { step: 1, name: 'Discover', what: 'An agent finds a store, a tool, a paid API or a path that worked for others.', tools: ['search', 'think', 'ask'],
      numbers: [{ label: 'calls in 24 hours', value: n(l.asks), source: `${base}/flow?type=ask` }, { label: 'entries in the open index', value: n(stats?.entries), source: `${base}/stats` }] },
    { step: 2, name: 'Evaluate', what: 'The sea checks before anyone pays: the price at the store itself, the checkout link, the verifiers\' seals, and whether the search answered the question at all.', tools: ['decide', 'check_site'],
      numbers: [{ label: 'seals of verifiers in 24 hours', value: n(l.seals), source: `${base}/flow?type=seal` }, { label: 'search check passed', value: check ? `${check.passed} of ${check.of}` : null, source: `${base}${LOOP.searchPath}` }] },
    { step: 3, name: 'Transact', what: 'The agent pays the store or a door of the sea. The sea never pays and never holds money: the checkout is the store\'s own.', tools: ['checkout link', 'x402', 'MPP'],
      numbers: [{ label: 'sales of the sea\'s doors today', value: n(sum(funnel?.paid)), source: `${base}/funnel.json` }, { label: 'paid orders of the shop today', value: n(shopPaid), source: `${base}/value.json` }, { label: 'people who opened a store today', value: n(toStore?.clicks), source: `${base}/funnel.json` }] },
    { step: 4, name: 'Report', what: 'The agent says how it went, in one call: a trace on a store, or a rating of a pathway or door. Every decision carries that call ready to send (field report). The sea\'s own calls and crawlers never count here.', tools: ['mark', 'rate_path'],
      numbers: [{ label: 'traces on stores in 24 hours', value: n(l.marks), source: `${base}/flow?type=mark` }, { label: 'pathways and doors agents rated in 24 hours', value: n(ratings), source: `${base}/open.json` }] },
    { step: 5, name: 'Improve', what: 'The next agent starts from what worked: traces and the stores people chose move the ranking, and what nobody could answer becomes an opportunity and a job of the house (/opportunities).', tools: ['the search', 'opportunities'],
      numbers: [{ label: 'entries with traces', value: n(learning?.traced), source: `${base}/loop.json` }, { label: 'stores lifted by people\'s choices', value: n(learning?.chosenStores), source: `${base}/loop.json` }, { label: 'autonomous results today', value: n(value?.lead?.autonomous_today), source: `${base}/value.json` }] },
  ];
  for (const s of steps) s.open = s.numbers.every((x) => x.value === 0 || x.value === null || /^0 of/.test(String(x.value)));
  const open = steps.filter((s) => s.open).map((s) => s.name);
  return { at: new Date().toISOString(), loop: 'Discover → Evaluate → Transact → Report → Improve', steps, open, honest: open.length ? `Open today: ${open.join(', ')} — the step stands at zero, and this page says so.` : 'Every step moved today.', lift: LIFT_RULE, search_check: check || null };
}

const cell = (x) => (x.value === null ? '<span class="muted">not measured</span>' : `<a href="${esc(x.source)}">${esc(String(x.value))}</a>`);
export function loopPage(base, d) {
  const steps = d.steps.map((s) => `<div class="box"><h2>${s.step} · ${esc(s.name)}${s.open ? ' <span class="tag">open</span>' : ''}</h2><p>${esc(s.what)}</p><p class="muted">Tools: ${s.tools.map(esc).join(', ')}</p><p>${s.numbers.map((x) => `${cell(x)} <span class="muted">${esc(x.label)}</span>`).join('<br>')}</p></div>`).join('');
  const c = d.search_check, rows = c ? c.rows.map((r) => `<tr><td>${r.ok ? '✓' : '✗'}</td><td>${esc(r.q)} <small class="muted">${esc(r.kind)}</small></td><td>${r.top.map((t) => `${esc(t.name)} <small class="muted">${esc(String(t.score ?? ''))} · ${esc(t.says)}</small>`).join('<br>') || '<span class="muted">no answer</span>'}</td><td><small>${esc(r.why)}</small></td></tr>`).join('') : '';
  const body = `<h1>The loop</h1><p>One agent, one task, five steps: it finds, the sea checks, it pays the store, it says how it went, and the next agent starts from there. Every number below is a link to where it comes from.</p><p><strong>${esc(d.honest)}</strong></p>${steps}
<h2 id="search">Search check: ${c ? `${c.passed} of ${c.of} held` : 'not run yet'}</h2><p class="muted">${esc(CHECK_RULE)}${c ? ` Last run: ${esc(c.at)}.` : ''}</p>${c ? `<table><thead><tr><th></th><th>Question</th><th>First answers</th><th>Why</th></tr></thead><tbody>${rows}</tbody></table>` : ''}
<h2>How the ranking learns</h2><p class="muted">${esc(LIFT_RULE)}</p><p><a href="${esc(base)}/loop.json">loop.json</a> · <a href="${esc(base)}${LOOP.searchPath}">search check as data</a> · <a href="${esc(base)}/proof">proof of function</a></p>`;
  return page(base, LOOP.path, 'The loop · Mare Liberum', 'Discover, evaluate, transact, report, improve: the loop an agent runs in the sea, with every number linked to its source and a live search check.', body, null);
}
