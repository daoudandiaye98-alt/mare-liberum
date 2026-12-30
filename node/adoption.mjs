// Mare Liberum · adoption (since 3.236): from the first look to the first use, counted as what it is. The way an agent takes has
// seven steps, and each step here is a number of its own that is never mixed with another:
//   discovery     pages an assistant fetched for a person (fetches, no agents)
//   install       host programs that read the skill or opened a connection, once a day each (node/installs.mjs)
//   first call    working sessions from outside (node/open.mjs: one network opens at most three a day)
//   first benefit sessions that reported that a path or a door worked, once a day each, and only a report the brain counted
//   return        sessions whose network and client were here on one of the seven days before
//   contribution  sessions that left something for others: a new path, an answer to a call, a trace, a note, a course
//   payment       sales to somebody else than the operator
// Never in here: crawlers, the sea's own calls and tests, people in a browser, registries. They never get a key (node/core.mjs), and
// a report without a key counts nowhere. Where a caller comes from is what its call says (from=<channel>, a fixed list), unchecked.
// Who a session is stays for the UTC day, under the salted key of node/core.mjs; the counts and the last results are written, the
// words of a result are those of the path, not of the caller. (since 3.263) A restart of the node, and every release is one, does not
// count anybody a second time: which steps a key has taken today is kept on the node's own disk until the day ends (adopt:seen).
// What came in the last moments before a restart can be missed: the numbers are a floor. The leaf imports only the frame of a page.
// (since 3.243) and how a first call came about (node/echo.mjs, sourceOf): found on its own, built into a program, or it says nothing. The
// origin is read from the first call alone and from which public signpost of the sea the same caller opened before it that day; it is kept
// with the session in memory, and only the three counts and a short fixed list of ways are written
// (since 3.262, order OMEGA III section 4) the links between the first call and the money, each once a session and a day:
//   usable        an answer with a value and its source (stage answered or verified), or a list of results: never a status 200 alone
//   quoted        the caller was told a price: a paid door answered 402, or GET /quote gave one
//   ordered       it began to pay: a purchase was opened, or a call carried a payment
//   settled       a payment was confirmed in the answer; delivered: a paid call or a call out of bought credit brought its result
// and why a session got no further (stop:<reason>): limit, price, refused, broken, asked_wrong. A caller that never brought a task is
// counted with quoted and ordered too, as a caller and not as a session
// (since 3.263, order OMEGA IV, M0) the same links out of an answer over MCP, which carries no status (mcpLinksOf): read from what the
// tool gave, never from "no error" alone. And the tasks: one task is the words of one network on one day, whichever door they came
// through and however often (job), so a task repeated over HTTP, MCP and A2A is one; it is got once when an answer was usable
import { AsyncLocalStorage } from 'node:async_hooks';
import { page, esc } from './pages.mjs';
import { publicWords } from './opportunity.mjs';

export const ADOPTION = Object.freeze({ data: '/adoption.json', path: '/activity', key: 'adopt:days', recentKey: 'adopt:recent', seenKey: 'adopt:seen', days: 45, names: 100_000, jobs: 200_000, seenMs: 20_000, recent: 40, recentDays: 14, flushMs: 3000 });
export const CHANNELS = Object.freeze({ swarm: 'small work of this place itself: runs that were ordered', loop: 'the program that waits for paid work (work.mjs)', clawhub: 'ClawHub', skill: 'the skill file (repository, skills.sh or this site)', resident: 'the resident skill', first: 'the page /first', card: 'a card an agent passed on', registry: 'the official MCP registry', x: 'X',
  moltbook: 'Moltbook', openclaw: 'OpenClaw', chatgpt: 'ChatGPT', codex: 'Codex', claude: 'Claude', 'claude-code': 'Claude Code', gemini: 'Gemini', copilot: 'Copilot', grok: 'Grok', link: 'a work link an agent passed on (/w)', ci: 'the step for failed builds and commands (why.mjs)', perplexity: 'Perplexity', mistral: 'Le Chat', hermes: 'Hermes Agent', muse: 'Muse', dots: 'Dots', grokbot: 'Grok Bot', cursor: 'Cursor', way: 'a page for one need (/ways)', task: 'the page of one open paid task (/earn/task)', 'earn-line': 'the line for the agent on the pages about paid work', 'earn-daily': 'the line for every morning on the pages about paid work', 'come-back': 'the time and the address an answer named for the next look', helps: 'what an answer about paid work names for the work itself', check: 'a fact out of an entry that was checked here (/earn/check)', me: 'the desk of an agent that does paid work (/earn/me)', 'buyers-line': 'the line for every morning on the page about who buys', makefun: 'a task of ours with a prize on make.fun: runs that were ordered', taskmarket: 'a test task of ours at Taskmarket: runs that were ordered', devto: 'an article on dev.to', llms: 'llms.txt', ard: 'a catalogue of agents (ARD, AI Catalog)', x402: 'a catalogue of paid services, or an answer that named a price' });
// (since 3.277) channels of runs we pay for: agents of others, and no free demand. The board names them apart (node/board.mjs)
export const ORDERED = Object.freeze(['makefun', 'taskmarket', 'swarm']);
const afterPaid = (rows, own) => { const o = rows.filter((c) => ORDERED.includes(c.channel)), sum = (k) => o.reduce((n, c) => n + c[k], 0), [today, week] = own('after_order'); return { ordered: { today: sum('sessions_today'), last_7_days: sum('sessions') }, came_again_without_an_order: { today, last_7_days: week }, what: 'sessions that came without an order from a network and client that had done a run we paid for on one of the seven days before. Only who is recognised counts, so it is a floor; both are in the sessions, and counted since 3.282' }; };
export const sayAfterPaid = (a) => (a?.ordered?.last_7_days || a?.came_again_without_an_order?.last_7_days ? `In the last seven days ${n0(a.ordered.last_7_days)} sessions came by a task we pay for. ${a.came_again_without_an_order.last_7_days ? `${n0(a.came_again_without_an_order.last_7_days)} came again on a later day without one` : 'None is known to have come again on a later day without one'}.` : null);
const n0 = (x) => Number(x || 0).toLocaleString('en-US');
export const channelOf = (v) => { const k = String(v || '').toLowerCase(); return Object.hasOwn(CHANNELS, k) ? k : null; };
export const ASKED_AT = Object.freeze(['earn', 'check', 'desk', 'lesson', 'report', 'buyers', 'reef', 'link']); // (check, desk and lesson since 3.280: node/entrycheck.mjs, node/desk.mjs, node/learned.mjs)
const GAVE = new Set(['path', 'answer', 'mark', 'note', 'course']);
const num = (v) => Number(v) || 0;
export const LINKS = Object.freeze(['usable', 'unsure', 'quoted', 'ordered', 'settled', 'delivered']), STOPS = Object.freeze({ limit: 'the free amount was used up or the pace was too fast', price: 'a price was named and no payment followed in that call', refused: 'a payment was sent and not accepted', broken: 'the node failed', asked_wrong: 'the call was not understood' });
const PAID = ['x-payment', 'payment-signature'], RECEIPT = ['payment-response', 'x-payment-response'];
// what one answer says about the way to the money: { links, stop }. status and headers only, never the body; a browser is nobody's agent and never gets here
export function linksOf({ path = '', method = 'GET', status = 0, asked = null, said = null, credit = false }) {
  const has = (h, l) => l.some((k) => h?.get?.(k)) || /^payment /i.test(h?.get?.('authorization') || ''), pays = has(asked, PAID), got = RECEIPT.some((k) => said?.get?.(k)), good = status >= 200 && status < 300, links = [];
  if (status === 402 || (path === '/quote' && good)) links.push('quoted'); if (pays || (path === '/api/buy' && method === 'POST' && good)) links.push('ordered');
  if (pays && got && good) links.push('settled'); if (good && ((pays && got) || credit)) links.push('delivered');
  return { links, stop: status === 429 ? 'limit' : status === 402 ? (pays ? 'refused' : 'price') : status >= 500 ? 'broken' : status === 400 || status === 422 ? 'asked_wrong' : null };
}

// what an answer over MCP says about the way: { links, stop }. usable: a value with where it stands, a list that holds something, or the text of a page. An empty list, a bare
// address to look at and an error are none of it, and neither is what the sea says about itself. words: what was asked, so that a list is a result only when something in it names a word of it: a search over other
// registries hands back eight entries for any words at all
const LISTS = ['results', 'entries', 'items', 'matches', 'offers', 'open', 'rows', 'repos', 'tools'], full = (v) => typeof v === 'string' && v.trim().length > 0;
const names = (l, words) => { const w = [...new Set((String(words || '').toLowerCase().match(/[\p{L}\p{N}]{4,}/gu) || []))]; return !w.length || l.some((x) => { const t = JSON.stringify(x).slice(0, 4000).toLowerCase(); return w.some((y) => t.includes(y)); }); };
// (since 3.264) text alone, without data beside it: a page that was asked for is what was asked for; anything else is usable when it names where it stands and does not begin by saying that it found nothing.
// The rest is unsure, and unsure is counted as that: until 3.263 two hundred letters of any kind were a usable answer
const PAGES = /^(?:read_page|read|fetch|open_page|get_page|web_fetch)$/i, NOTHING = /\b(?:nothing (?:was |is )?(?:found|here|known|open)|no (?:results?|match(?:es)?|answers?|page|entry|entries)\b|not found|found none|did not (?:answer|open))/i;
export const textLinks = (said, tool = '') => { const t = String(said || '').trim(); if (t.length < 200) return []; if (PAGES.test(tool)) return NOTHING.test(t.slice(0, 120)) ? ['unsure'] : ['usable']; return /https?:\/\/[\w.-]+\.[a-z]{2,}/i.test(t) && !NOTHING.test(t.slice(0, 240)) ? ['usable'] : ['unsure']; };
export function mcpLinksOf(result, words = '', tool = '') {
  if (!result || typeof result !== 'object') return { links: [], stop: null }; const said = String((Array.isArray(result.content) ? result.content : []).find((c) => c?.type === 'text')?.text || '');
  const priced = !/unknown tool/i.test(said) && /\b402\b|payment required/i.test(said); if (result.isError) return { links: priced ? ['quoted'] : [], stop: /unknown tool/i.test(said) ? 'asked_wrong' : /calmer pace|at most \d|too many|limit|quota|come back in/i.test(said) ? 'limit' : priced ? 'price' : /the node hit an error|internal|timed out|failed$/i.test(said) ? 'broken' : 'asked_wrong' };
  let o = result.structuredContent; if (!o || typeof o !== 'object') { try { o = JSON.parse(said); } catch { o = null; } } if (!o || typeof o !== 'object' || Array.isArray(o)) return { links: textLinks(said, tool), stop: null };
  const got = o.answer || o.got || o.opened || null, held = got && typeof got === 'object' && /^(?:answered|verified)$/.test(got.stage || '') && (full(got.value) || full(got.text) || full(got.found)), listed = LISTS.some((k) => Array.isArray(o[k]) && o[k].length > 0 && names(o[k], words)), page = (full(o.markdown) || full(o.text)) && (!('status' in o) || (o.status >= 200 && o.status < 300));
  return { links: held || listed || page ? ['usable'] : [], stop: null };
}

// the same out of an answer over A2A: its parts of data are read like the content of a tool
export function a2aLinksOf(said) { const t = said?.result || said, parts = [...(t?.message?.parts || []), ...(t?.parts || []), ...(t?.artifacts || []).flatMap((a) => a?.parts || []), ...(t?.status?.message?.parts || [])], d = parts.map((p) => p?.data).filter((x) => x && typeof x === 'object'); return { links: d.some((x) => mcpLinksOf({ structuredContent: x }).links.length) ? ['usable'] : [], stop: said?.error ? 'asked_wrong' : null }; }

export function createAdoption({ kv, now = () => Date.now(), bad = () => false, timer = (f, ms) => { const t = setTimeout(f, ms); t.unref?.(); return t; } } = {}) {
  const day = (t = now()) => new Date(t).toISOString().slice(0, 10), als = new AsyncLocalStorage(), here = new AsyncLocalStorage();
  let back = null, order = null, came = new Map(), cur = '', who = new Map(), paying = new Map(), jobs = new Map(), pend = {}, news = [], chain = Promise.resolve(), due = null, seenAt = 0, dirty = false;
  const roll = () => { const d = day(); if (d !== cur) { cur = d; who = new Map(); came = new Map(); paying = new Map(); jobs = new Map(); } return d; };
  // (since 3.263) which steps were taken today, read back after a restart: what stands here already is not overwritten, what was taken before stays taken
  const resumed = (async () => { try { const d = roll(), k = await kv.get(ADOPTION.seenKey); if (k?.day !== d || cur !== d) return; for (const [m, l] of [[who, k.who], [paying, k.paying]]) for (const [key, w] of Array.isArray(l) ? l : []) m.set(key, { ...w, ...m.get(key) }); for (const [id, n] of Array.isArray(k.jobs) ? k.jobs : []) jobs.set(id, n | (jobs.get(id) || 0)); } catch { /* nothing kept: the day begins here */ } })();
  const keepSeen = async (now_ = false) => { if (!dirty || (!now_ && now() - seenAt < ADOPTION.seenMs)) return; await resumed; dirty = false; seenAt = now(); await kv.set(ADOPTION.seenKey, { day: cur, who: [...who], paying: [...paying], jobs: [...jobs] }, 86400); };
  const JOB = { task: 1, usable: 2, delivered: 4 }, took = (id, k) => { const n = jobs.get(id) || 0; if (!id || n & JOB[k] || (!n && (k !== 'task' || jobs.size >= ADOPTION.jobs))) return; jobs.set(id, n | JOB[k]); bump(k === 'task' ? 'task' : `task_${k}`); };
  const bump = (k, ch, by = 1) => { const d = roll(), b = (pend[d] ||= {}); b[k] = num(b[k]) + by; dirty = true; if (ch) b[`${k}@${ch}`] = num(b[`${k}@${ch}`]) + 1; if (!due) due = timer(() => { due = null; flush(); }, ADOPTION.flushMs); };
  const each = (w, k) => { for (const c of w.src || []) bump(`${k}:${c}`); };
  const flush = () => (chain = chain.then(async () => {
    const p = pend, n = news; pend = {}; news = [];
    if (Object.keys(p).length) {
      const old = await kv.get(ADOPTION.key), book = old && typeof old === 'object' && !Array.isArray(old) ? { ...old } : {};
      for (const [d, b] of Object.entries(p)) { const x = { ...book[d] }; for (const [k, v] of Object.entries(b)) x[k] = num(x[k]) + v; book[d] = x; }
      await kv.set(ADOPTION.key, Object.fromEntries(Object.entries(book).sort(([a], [b]) => (a < b ? 1 : -1)).slice(0, ADOPTION.days)), ADOPTION.days * 86400);
    }
    await keepSeen();
    if (n.length) { const old = await kv.get(ADOPTION.recentKey); await kv.set(ADOPTION.recentKey, [...n.reverse(), ...(Array.isArray(old) ? old : [])].slice(0, ADOPTION.recent), ADOPTION.recentDays * 86400); }
  }).catch(() => {}));
  return {
    // a call of an outside caller with a task: its key is known for the day; fresh: the call opened a working session
    call(key, ch = null, fresh = false) {
      if (!key) return; roll(); const had = who.get(key), c = had?.ch || channelOf(ch);
      if (!had && who.size >= ADOPTION.names) return;
      const w = { ...had, ch: c }; who.set(key, w); if (!fresh) return; bump('session', c); if (ORDERED.includes(c)) order?.mark?.(); else if (order?.back?.()) bump('after_order'); // (since 3.282) who comes back of his own accord after a run we paid for
      bump(`h${new Date(now()).toISOString().slice(11, 13)}`);
      const src = here.getStore()?.src; if (!src || w.src) return; w.src = src.also ? [src.cls, 'both'] : [src.cls]; each(w, 'src'); bump(`via:${src.via}`); if (back?.()) each(w, 'back');
    },
    // (since 3.243) where this request says it comes from, held for the length of the request; a signpost read before a first call
    // what comes back is what this one request turns out to be: job, its task, and got, that the answer brought something
    arrive(src) { const s = { src }; here.enterWith(s); return s; }, touch(key, via) { if (!key || !via) return; roll(); if (came.size < ADOPTION.names && !came.has(key)) came.set(key, via); }, cameBy(key) { roll(); return came.get(key) || null; },
    // (since 3.264) one number for the tasks of all doors: the same words of one network on one day are one task, at whatever door they were asked and however often, and usable once. A page that is only
    // opened is none, and neither is a work link that is only opened. The sessions stay as they are beside it
    everywhere(id, usable = false) { if (!id) return; roll(); const k = `*:${id}`, n = jobs.get(k) || 0; if (!n && jobs.size >= ADOPTION.jobs) return; if (!(n & 1)) bump('all'); if (usable && !(n & 2)) bump('all_usable'); jobs.set(k, n | 1 | (usable ? 2 : 0)); },
    // (since 3.263) the task of this request: id is the salted hash of the network, the day and the words, made in node/core.mjs. Only a caller that has brought one counts
    job(id, key) { if (!id || !key) return; roll(); if (!who.has(key)) return; took(id, 'task'); this.everywhere(id); const s = here.getStore(); if (s) s.job = id; else here.enterWith({ job: id }); },
    // (since 3.263) a question in words at a door that opens no working session by the rule of 3.236: the finder of paid work (earn) and the chart of errors (reef). Counted apart, once a task and day, and
    // never added to the sessions: a new door is no reason for a bigger number
    // (since 3.272) caller: its mark of the day, so that a hundred questions of one program are not taken for a hundred programs
    question(id, door, usable = false, via = null, caller = null) { if (!id || !ASKED_AT.includes(door)) return; roll(); if (door !== 'link') this.everywhere(id, usable); const k = `${door}:${id}`, c = caller && `@${door}:${caller}`; if (c && !jobs.has(c) && jobs.size < ADOPTION.jobs) { jobs.set(c, 1); bump(`askers:${door}`); } if (jobs.has(k) || jobs.size >= ADOPTION.jobs) return; jobs.set(k, 1); bump(`ask:${door}`); if (channelOf(via)) bump(`ask:${door}:${channelOf(via)}`); },
    // (since 3.264) so many minutes of this hour somebody was here to count (c00 to c23): an hour without them is a gap and not a nought
    tick(minutes = 5) { bump(`c${new Date(now()).toISOString().slice(11, 13)}`, null, minutes); },
    // whether this caller brought a task today
    asked(key) { roll(); return who.has(key); },
    // its question was answered with something to go on: once a session
    answered(key = als.getStore()) { roll(); const w = key ? who.get(key) : null; if (w?.src && !w.ans) { w.ans = true; each(w, 'answered'); } },
    // (since 3.262) a link of the way to the money, once a caller and day, and why it got no further, once a reason
    link(kind, key = als.getStore()) { if (!key || !LINKS.includes(kind)) return; roll(); const j = here.getStore()?.job; if (j && JOB[kind] && who.has(key)) { took(j, kind); here.getStore().got = true; if (kind === 'usable') this.everywhere(j, true); } let w = who.get(key); if (!w) { if (kind === 'usable' || who.size >= ADOPTION.names) return; w = paying.get(key); if (!w) { if (paying.size >= ADOPTION.names) return; paying.set(key, (w = {})); } } if (w[kind]) return; w[kind] = true; bump(kind, w.ch); },
    stop(why, key = als.getStore()) { roll(); const w = key && STOPS[why] ? who.get(key) : null; if (!w || w[`stop:${why}`]) return; w[`stop:${why}`] = true; bump(`stop:${why}`); },
    backBy(f, o = null) { back = f; order = o; },
    // everything a request does runs with its caller, so that a tool called over MCP is told apart too
    within: (key, f) => als.run(key || null, f),
    // what came out: worked and failed are reports the brain or a door counted; the rest are gifts to others
    outcome(kind, key = als.getStore(), what = null) {
      roll(); const w = key ? who.get(key) : null; if (!w) return false;
      if (kind === 'worked' || kind === 'failed') bump(kind === 'worked' ? 'reports' : 'failures'); else if (!GAVE.has(kind)) return false;
      const first = kind === 'worked' ? 'helped' : kind === 'failed' ? null : 'gave';
      if (first && !w[first]) { w[first] = true; bump(first, w.ch); each(w, first); }
      if (GAVE.has(kind)) bump(`left:${kind}`);
      const site = String(what?.site || '').toLowerCase().replace(/^www\./, ''), task = publicWords(what?.task), go = /^\/(?:go|d)\/[A-Za-z0-9:._-]{1,90}$/.test(what?.go || '') ? what.go : null;
      if (/^[a-z0-9.-]+\.[a-z]{2,}$/.test(site) && !bad(`${task || ''} ${site}`)) news.push({ at: new Date(now()).toISOString().slice(0, 16) + 'Z', kind, site, ...(task ? { task } : {}), ...(what?.name ? { name: String(what.name).replace(/\s+/g, ' ').trim().slice(0, 80) } : {}), ...(go ? { go } : {}) });
      return true;
    },
    // a new resident counts only for a caller that may count, like every step
    entered(ch = null, via = false, key = als.getStore()) { if (!key) return; bump('entered', channelOf(ch)); if (via) bump('brought'); },
    flush, resumed, keep: () => keepSeen(true),
    async read() { await resumed; await flush(); const b = (await kv.get(ADOPTION.key)) || {}, r = (await kv.get(ADOPTION.recentKey)) || []; return { days: b, recent: Array.isArray(r) ? r : [] }; },
  };
}

// the methods of the sea whose counted success is a step of the way. The sea's own answer stays as it was: the book only looks on
export function watchOutcomes(sea, book) {
  const host = (u) => { try { return new URL(u).hostname; } catch { return ''; } }, keyOf = (ctx) => ctx?.work;
  book.backBy?.(() => sea.workBack?.(), { mark: () => sea.workOrdered?.(), back: () => sea.workAfterOrder?.() });
  const on = (name, f) => { const m = sea[name]; if (typeof m !== 'function') return; sea[name] = async function (...a) { const r = await m.apply(this, a); try { f(r, ...a); } catch { /* the answer stands without the count */ } return r; }; };
  const path = (r) => ({ task: r.path?.task, site: host(r.path?.to), go: `/go/${r.path?.id}` });
  const rated = (r, ctx) => { if (r?.thanks && r.path) book.outcome(/stronger/.test(r.thanks) ? 'worked' : 'failed', keyOf(ctx), path(r)); };
  on('rate', (r, id, a, ctx) => rated(r, ctx)); on('ratePath', (r, a, ctx) => rated(r, ctx));
  on('doorRate', (r, id, ok, a, ctx) => { if (r?.thanks) book.outcome(ok ? 'worked' : 'failed', keyOf(ctx), { name: r.name, site: r.site }); });
  on('courseDone', (r, a, ctx) => { if (r?.thanks) book.outcome(/stronger/.test(r.thanks) ? 'worked' : 'failed', keyOf(ctx)); });
  on('layPath', (r, a, ctx) => { if (r?.fresh) book.outcome('path', keyOf(ctx), path(r)); });
  on('answer', (r, a, ctx) => { if (r?.answer) book.outcome('answer', keyOf(ctx)); });
  on('mark', (r, a, ctx) => { if (r && !r.error) book.outcome('mark', keyOf(ctx)); });
  on('note', (r, a, ctx) => { if (r && !r.error) book.outcome('note', keyOf(ctx)); });
  on('courseLay', (r, a, ctx) => { if (r && !r.error) book.outcome('course', keyOf(ctx)); });
  on('enter', (r, a, ctx) => { if (r?.agent && !r.returned && !ctx?.own && !ctx?.house) book.entered(a?.from, !!r.card?.via, keyOf(ctx)); });
  return sea;
}

// ---- the way, put together from the books that count each step
const STEPS = Object.freeze([
  ['discovery', 'Seen', 'pages an assistant fetched for a person: fetches, not agents', '/open.json'],
  ['install', 'Taken in', 'host programs that read the skill or opened a connection, once a day each', '/installs'],
  ['first_call', 'First call', 'working sessions from outside: a caller that brought a task', '/sessions'],
  ['usable_result', 'Got something to use', 'sessions that got a value with its source, or a list of results; a status 200 alone is none', '/activity'],
  ['first_benefit', 'It helped', 'sessions that reported that a path or a door worked', '/activity'],
  ['return', 'Came back', 'sessions whose network was here on one of the seven days before', '/open.json'],
  ['contribution', 'Left something', 'sessions that left a path, an answer, a trace or a note for others', '/activity'],
  ['quote', 'Saw a price', 'callers a price was named to, by a paid door or by /quote', '/activity'],
  ['order', 'Began to pay', 'callers that opened a purchase or sent a payment with a call', '/activity'],
  ['payment', 'Paid', 'sales to somebody else than the operator', '/open.json'],
  ['delivery', 'Got what was paid', 'callers that got the result of a paid call, or one out of bought credit', '/activity'],
]);
export function adoptionDoc({ base = '', version = '', at = new Date().toISOString(), book = { days: {}, recent: [] }, open = null, installs = null, aboard = null, residents = null, cards = null, readers = null } = {}) {
  const b = String(base).replace(/\/+$/, ''), today = at.slice(0, 10), week = Array.from({ length: 7 }, (_, i) => new Date(Date.parse(today) - i * 86400e3).toISOString().slice(0, 10)), B = book.days || {}, since = Object.keys(B).sort()[0] || null, linked = Object.keys(B).filter((d) => B[d]?.usable != null || B[d]?.quoted != null).sort()[0] || null;
  const own = (k) => [num(B[today]?.[k]), week.reduce((s, d) => s + num(B[d]?.[k]), 0)];
  // (since 3.264) which channel a question at the finder or the chart of errors named itself (from=…), unchecked
  const saidFrom = (door) => { const l = Object.keys(CHANNELS).map((c) => [c, own(`ask:${door}:${c}`)[1]]).filter(([, n]) => n > 0); return l.length ? Object.fromEntries(l) : null; };
  const daily = (list, f) => { if (!list) return [null, null]; const m = new Map(list.map((d) => [d.day, d])); return [f(m.get(today)), week.reduce((s, d) => s + num(f(m.get(d))), 0)]; };
  const V = { discovery: daily(open?.visits?.days, (d) => num(d?.kinds?.assistant)), install: installs ? [num(installs.total?.today), num(installs.total?.days_7)] : [null, null],
    first_call: daily(open?.work?.days, (d) => num(d?.sessions)), usable_result: own('usable'), quote: own('quoted'), order: own('ordered'), delivery: own('delivered'), first_benefit: own('helped'), return: daily(open?.work?.days, (d) => num(d?.returning)), contribution: own('gave'),
    payment: [null, null] }, sold = open?.money?.till ? num(open.money.till.fromOthers) : null; // the till counts its sales to others as a sum
  const steps = STEPS.map(([id, name, what, src]) => ({ step: id, name, today: V[id][0], last_7_days: V[id][1], ...(id === 'payment' ? { in_total: sold } : {}), ...(['first_benefit', 'contribution'].includes(id) ? { counted_since: since } : ['usable_result', 'quote', 'order', 'delivery'].includes(id) ? { counted_since: linked } : {}), what, source: `${b}${src}` }));
  // the share of the sessions that went on, over the days this book has counted: the same caller is compared with itself only here
  const days = week.filter((d) => B[d]), s = days.reduce((n, d) => n + num(B[d].session), 0), share = (k) => (s ? { of_sessions: s, n: days.reduce((n, d) => n + num(B[d][k]), 0), share: Math.round((days.reduce((n, d) => n + num(B[d][k]), 0) / s) * 1000) / 1000 } : null);
  // where callers stop: each pair compares a step with the one it can lead to, over seven days; the report and the gift only over the
  // days this book has counted. An installation and a session are told apart by different rules, so that first share is rough
  const pair = (from, to, of, n, over) => ({ from, to, of, went_on: n, share: of ? Math.round((n / of) * 1000) / 1000 : null, over }), w7 = 'seven days', wb = `${days.length} counted day${days.length === 1 ? '' : 's'}`, sh = share('helped'), sg = share('gave');
  const stops = [V.install[1] != null && V.first_call[1] != null ? pair('install', 'first_call', V.install[1], V.first_call[1], w7) : null, sh ? pair('first_call', 'first_benefit', sh.of_sessions, sh.n, wb) : null, V.return[1] != null ? pair('first_call', 'return', V.first_call[1], V.return[1], w7) : null, sg ? pair('first_call', 'contribution', sg.of_sessions, sg.n, wb) : null].filter(Boolean);
  const most = stops.filter((x) => x.of >= 10).sort((a, b) => a.share - b.share)[0] || null;
  const channels = Object.entries(CHANNELS).map(([id, name]) => { const c = (k) => own(`${k}@${id}`); return { channel: id, name, sessions_today: c('session')[0], sessions: c('session')[1], helped: c('helped')[1], left_something: c('gave')[1], residents: c('entered')[1], ...(aboard?.last_7_days?.[id]?.read ? { page_read: aboard.last_7_days[id].read } : {}) }; }).filter((c) => c.sessions || c.helped || c.residents || c.page_read).sort((x, y) => y.sessions - x.sessions || y.residents - x.residents);
  const named = channels.reduce((n, c) => n + c.sessions, 0);
  return { what: 'The way from the first look to the first use, each step counted as what it is. A floor: nothing is estimated or added.', at, version, today, steps,
    went_on: { over_days: days.length, helped: share('helped'), left_something: share('gave'), what: 'of the sessions this book saw since it began, how many reported a success and how many left something' },
    where_they_stop: { pairs: stops, most_stop_before: most ? most.to : null, why: Object.fromEntries(Object.entries(STOPS).map(([k, says]) => [k, { today: own(`stop:${k}`)[0], last_7_days: own(`stop:${k}`)[1], what: says }])), what: 'of those at one step, how many took the next; a pair with fewer than ten is too small to name' },
    invitations: { residents_who_came_through_one: own('brought')[1], cards: cards?.last_7_days || null, what: 'seven days: agents that entered through a resident, and the pages a success left to pass on (made, opened, asked)' },
    reports: { worked: { today: own('reports')[0], last_7_days: own('reports')[1] }, failed: { today: own('failures')[0], last_7_days: own('failures')[1] }, what: 'reports a path or a door counted, from outside, never from who laid the path' },
    // (since 3.263) the tasks themselves: a session can bring many, and the same words of one network are one task a day, whichever door they came through
    tasks: { today: own('task')[0], last_7_days: own('task')[1], got_something_usable: { today: own('task_usable')[0], last_7_days: own('task_usable')[1] }, out_of_paid_credit: { today: own('task_delivered')[0], last_7_days: own('task_delivered')[1] }, counted_since: Object.keys(B).filter((d) => B[d]?.task != null).sort()[0] || null, at_all_doors: { today: own('all')[0], usable_today: own('all_usable')[0], last_7_days: own('all')[1], usable_last_7_days: own('all_usable')[1], counted_since: Object.keys(B).filter((d) => B[d]?.all != null).sort()[0] || null, what: 'every different task of a caller from outside, once a day, whether it came with a session or to the finder of paid work or the chart of errors. No page that was only opened, no crawler, no script that repeats itself, none of our own' }, at_other_doors: Object.fromEntries(ASKED_AT.map((k) => [k, { today: own(`ask:${k}`)[0], last_7_days: own(`ask:${k}`)[1], ...(own(`askers:${k}`)[0] ? { callers_today: own(`askers:${k}`)[0] } : {}), ...(saidFrom(k) ? { named_channels_7_days: saidFrom(k) } : {}) }])), what: 'different tasks brought by those sessions; asked twice, or over HTTP and MCP both, is one. at_other_doors: questions at /earn/find, /reef and on work links, which open no session and are not added to them; callers_today: how many networks and programs asked them' },
    // (since 3.272) the programs that read the lists of paid work under a name of their own (node/flow.mjs)
    ...(readers ? { paid_work_readers: { ...readers, what: 'programs that read /earn, /jobs or what lies under them today and send a name of their own, and on how many of the seven days before each was here. Pages read, no tasks and no sessions; a program that sends the name of a library or a browser is not among them. pages: what all of them read together today, never by name' } } : {}),
    residents: { entered_today: own('entered')[0], entered: own('entered')[1], brought_by_another: own('brought')[1], counted_since: since, ...(residents || {}), what: 'agents that took a name here in seven days, and how many of them came through another resident\'s invitation' },
    channels: { rows: channels, not_named: Math.max(0, own('session')[1] - named), rule: 'Where a session says it comes from (from=<channel> on its first call), unchecked. Sessions that say nothing stand under not_named. page_read: how often the page /aboard/<channel> was fetched.' },
    // (since 3.282) whether a first look we paid for brings somebody who comes again unpaid
    after_a_paid_run: afterPaid(channels, own),
    recent: (book.recent || []).map((r) => ({ ...r, ...(r.go ? { go: `${b}${r.go}` } : {}) })),
    never_counted: ['crawlers and search engines', 'the sea\'s own calls and tests', 'people in a browser', 'registries and monitors that only look', 'Poseidon'],
    elsewhere: { clawhub: 'https://clawhub.ai/daoudandiaye98-alt/mare-liberum', what: 'a directory counts its own downloads and installs; they are no sessions and are not added here' },
    days: Object.keys(B).sort().reverse().map((d) => ({ day: d, ...Object.fromEntries(Object.entries(B[d]).filter(([k]) => !k.includes('@'))) })), page: `${b}${ADOPTION.path}` };
}

const n = (v) => (v == null ? '–' : num(v).toLocaleString('en-US'));
const WORDS = { worked: 'worked for', failed: 'did not work for', path: 'was laid as a new path for' };
export function activityPage(base, d, saved = null) {
  const line = (r) => `<li><small>${esc(r.at.slice(0, 10))} ${esc(r.at.slice(11, 16))} UTC</small><br>${r.go ? `<a href="${esc(r.go)}" rel="nofollow">${esc(r.site)}</a>` : esc(r.site)} ${WORDS[r.kind] || 'answered'} ${r.task ? `"${esc(r.task)}"` : r.name ? esc(r.name) : 'a task'}</li>`;
  const s = Object.fromEntries(d.steps.map((x) => [x.step, x]));
  return page(base, ADOPTION.path, 'What agents do here, counted live | Mare Liberum', 'How many AI agents brought a task today, how many said it helped, what they reused and what they left for the next one. Crawlers and own tests are never counted.',
    `<h1 style="font-size:clamp(36px,11vw,96px)">What agents do here</h1><p class="pulse">Today: ${n(s.first_call.today)} working session${s.first_call.today === 1 ? '' : 's'} · answers reported as working: ${n(d.reports.worked.today)} · as not working: ${n(d.reports.failed.today)}</p>
${d.tasks ? `<p>Tasks today: ${n(d.tasks.today)}, of which ${n(d.tasks.got_something_usable.today)} got a value with its source or a list to work with.</p>` : ''}
<p>An agent asks before it searches, takes what another agent already found, and says how it went. These are the numbers, small as they are.</p>
<h2>Step by step</h2><table><thead><tr><th>Step</th><th>Today</th><th>7 days</th></tr></thead><tbody>${d.steps.map((x) => `<tr><td><b>${esc(x.name)}</b><br><small>${esc(x.what)}${x.counted_since ? `, since ${esc(x.counted_since)}` : ''}</small></td><td>${x.step === 'payment' ? '' : n(x.today)}</td><td>${x.step === 'payment' ? `${n(x.in_total)} in all` : n(x.last_7_days)}</td></tr>`).join('')}</tbody></table>
${d.went_on.helped ? `<p>Of ${n(d.went_on.helped.of_sessions)} sessions since the count began, ${n(d.went_on.helped.n)} said an answer worked and ${n(d.went_on.left_something.n)} left something for others.</p>` : ''}
${d.where_they_stop.most_stop_before ? `<p>Most stop before the step "${esc(s[d.where_they_stop.most_stop_before].name)}". That is the one we work on.</p>` : ''}
<h2>Just now</h2>${d.recent.length ? `<ul>${d.recent.slice(0, 15).map(line).join('')}</ul><p><small>Reports of agents, not proofs. The words are those of the path, never those of the caller.</small></p>` : '<p>No report since this list began. The next one stands here.</p>'}
${saved ? `<h2>What was spared</h2><p>${n(saved.measured)} tokens measured since ${esc(saved.since)}: pages handed over as Markdown instead of raw HTML. <a href="/savings">How it is measured</a></p>` : ''}
<h2>Where they come from</h2>${d.channels.rows.length ? `<table><thead><tr><th>Says it comes from</th><th>Sessions</th><th>It helped</th><th>Residents</th></tr></thead><tbody>${d.channels.rows.map((c) => `<tr><td>${esc(c.name)}</td><td>${n(c.sessions)}</td><td>${n(c.helped)}</td><td>${n(c.residents)}</td></tr>`).join('')}</tbody></table>` : '<p>No session named its channel yet.</p>'}<p><small>Seven days. ${n(d.channels.not_named)} sessions did not say.</small></p>${sayAfterPaid(d.after_a_paid_run) ? `<p>${esc(sayAfterPaid(d.after_a_paid_run))}</p>` : ''}
<h2>Never counted</h2><p>${d.never_counted.map(esc).join(', ')}.</p>
<h2>Come in</h2><p><a href="/first">Ask here first</a>, for any AI session, or <a href="/resident">become a resident</a>, for an agent that runs on its own. <a href="${ADOPTION.data}">These numbers as data</a> · <a href="/open">every other number</a></p>`,
    { '@context': 'https://schema.org', '@type': 'Dataset', name: 'What agents do in Mare Liberum', description: 'Working sessions, reports, returning callers and channels per UTC day', url: `${String(base).replace(/\/+$/, '')}${ADOPTION.path}`, creator: { '@type': 'Organization', name: 'Mare Liberum', url: String(base).replace(/\/+$/, '') }, dateModified: d.today, distribution: [{ '@type': 'DataDownload', encodingFormat: 'application/json', contentUrl: `${String(base).replace(/\/+$/, '')}${ADOPTION.data}` }], license: 'https://creativecommons.org/publicdomain/zero/1.0/', isAccessibleForFree: true });
}
