// Mare Liberum · proof of the second chance (node/chance.mjs, clients/second-chance), since 3.265
//   opened    a page that turned the reader away comes as text from the publisher's official interface, with source and licence, over every open door
//   honest    a next step is named only after it was opened here; a page that stays closed says so, sells nothing and names no way around
//   hands off after 401, 402, 429 and 451 nothing is fetched at all; the door under review at OpenAI answers as before
//   counted   only a call that says why the own read failed; never a crawler, a directory checker or the sea itself; no address of a page is kept
//   files     the two helpers read the own way first, tell nobody an address that is private, and go on alone when the sea does not answer
// Negative controls at the end. No network. node tools/second-chance-proof.mjs [--no-controls]
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { spawn, spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { proof, say, finish, noNetwork, nodeOf, clock, ROOT } from './omega-kit.mjs';
const time = clock(), C = await import('../node/chance.mjs'), J = await import('../clients/second-chance/second-chance.mjs');
const html = (b, status = 200) => new Response(b, { status, headers: { 'content-type': 'text/html' } }), text = (b, status = 200, type = 'text/plain') => new Response(b, { status, headers: { 'content-type': type } }), json = (o, status = 200) => text(JSON.stringify(o), status, 'application/json');
const LONG = 'These are the words of a page that needs no script. '.repeat(30), PAGE = `<!doctype html><html><head><title>Text</title></head><body><main><p>${LONG}</p></main></body></html>`, asked = [];
const QUESTION = { items: [{ title: 'Why &lt;b&gt; fails', body: `<p>${'It fails in my script when I call it twice. '.repeat(12)}</p>`, owner: { display_name: 'Ada &amp; Co', link: 'https://stackoverflow.com/users/1/ada' }, score: 3, creation_date: 1700000000, answers: [{ body: '<p>The lower answer.</p>', score: 9, owner: { display_name: 'Bo' } }, { body: '<p>The accepted answer: call it once.</p>', score: 1, is_accepted: true, owner: { display_name: 'Cy', link: 'https://stackoverflow.com/users/3/cy' }, creation_date: 1700000100 }] }], quota_remaining: 250 };
const JATS = `<pmc-articleset><article><front><article-title>Iron and <italic>ozone</italic></article-title><license><license-p>Open <ext-link xlink:href="https://creativecommons.org/licenses/by/4.0/">CC BY</ext-link></license-p></license><abstract><p>${'We looked at iron. '.repeat(20)}</p></abstract></front><body><sec><title>Methods</title><p>${'Water was stirred <xref ref-type="bibr" rid="b1">1</xref> for an hour. '.repeat(20)}</p><table-wrap><table><tr><td>999</td></tr></table></table-wrap></sec></body><back><ref-list><ref>Nobody 1999</ref></ref-list></back></article></pmc-articleset>`;
let stack = () => json(QUESTION), sleepy = false;
const world = async (u) => {
  asked.push(u); const { hostname: h, pathname: p } = new URL(u);
  if (p === '/robots.txt') return h === 'example.com' ? text('User-agent: *\nDisallow: /closed\n') : text('', 404);
  if (h === 'api.stackexchange.com') return stack(u); if (/stackoverflow\.com$|stackexchange\.com$/.test(h)) return html('no', 403);
  if (h === 'eutils.ncbi.nlm.nih.gov') return /db=pubmed/.test(u) ? text(`1. J Iron. 2022 Nov;1(1):1.\n\nIron in water\nand what it does.\n\nDoe J(1).\n\n${'The abstract says a lot. '.repeat(20)}\n\nPMID: 123`) : text(JATS, 200, 'text/xml');
  if (h === 'pubmed.ncbi.nlm.nih.gov' || h === 'pmc.ncbi.nlm.nih.gov') return html('<html><head><title>Checking your browser...</title></head><body><h1>Checking your browser...</h1><p>Please wait.</p></body></html>', 203); if (h === 'www.nature.com' || h === 'nature.com' || h === 'pubs.rsc.org' || h === 'www.coingecko.com') return html('no', 403);
  if (h === 'www.ebi.ac.uk') return json({ resultList: { result: [/10\.1038/.test(u) ? { doi: '10.1038/s41598-1', isOpenAccess: 'Y', pmcid: 'PMC77', abstractText: 'x' } : { doi: '10.1039/D2SC05709C', isOpenAccess: 'N', abstractText: 'Short.' }] } }); if (h === 'api.coingecko.com') return json({ id: 'ethereum' });
  if (h === 'www.iana.org') return p === '/llms.txt' ? text(`# IANA\n${'What this site publishes for agents. '.repeat(12)}`) : html('no', 403); if (h === 'example.org') return html(p === '/llms.txt' ? PAGE : 'no', p === '/llms.txt' ? 200 : 403);
  if (h === 'example.com') return /^\/(?:text|closed)/.test(p) ? html(PAGE) : p === '/busy' ? html('slow down', 429) : p === '/gone' ? html('x', 404) : html('no', 403); return null;
};
const node = await (async () => { noNetwork(world); return nodeOf(); })(), { ask, cfg, db } = node;
const read = (url, o = {}, q = '') => ask(`/read?url=${encodeURIComponent(url)}${q}`, { accept: 'text/markdown', ...o }), tool = (door, args, o = {}) => ask(door, { method: 'POST', accept: 'application/json, text/event-stream', body: { jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'read_page', arguments: args } }, ...o });
const settle = async () => { await new Promise((r) => setTimeout(r, 60)); await db.chance?.idle(); }, SO = 'https://stackoverflow.com/questions/13486927/why', X = 'https://www.iana.org/domains/x';

say('opened');
await proof('Stack Overflow turned the reader away: question and answers come from its own interface, the accepted one first, authors and licence named, over /r, /read, /mcp and /mcp/lean', async () => {
  const r = await read(SO, {}, '&after=403'); assert.equal(r.s, 200, r.x.slice(0, 300)); assert.equal(r.h.get('x-mare-chance'), 'official'); assert.match(r.h.get('access-control-expose-headers'), /x-mare-chance/); assert.match(r.x, /^Title: Why <b> fails\nURL Source: https:\/\/stackoverflow\.com\/questions\/13486927\/why/); assert.match(r.x, /official interface: Stack Exchange API \(https:\/\/api\.stackexchange\.com\/2\.3\/questions\/13486927\?site=stackoverflow/);
  assert.match(r.x, /\[Ada & Co\]\(https:\/\/stackoverflow\.com\/users\/1\/ada\)/); assert.match(r.x, /CC BY-SA/); assert.ok(r.x.indexOf('The accepted answer') > 0 && r.x.indexOf('The accepted answer') < r.x.indexOf('The lower answer'));
  assert.match((await ask(`/r/${SO}`, { accept: 'text/markdown' })).x, /The accepted answer/); for (const d of ['/mcp', '/mcp/lean']) assert.match((await tool(d, { url: SO, after: '403' })).x, /The accepted answer/, d);
});
await proof('PubMed, PubMed Central and an open access paper known by its DOI come as text; tables, references and marks of references stay out', async () => {
  const a = await read('https://pubmed.ncbi.nlm.nih.gov/123/', {}, '&after=empty'); assert.match(a.x, /^Title: Iron in water and what it does\./); assert.match(a.x, /The abstract says a lot/); const b = await read('https://pmc.ncbi.nlm.nih.gov/articles/PMC77/', {}, '&after=empty'); assert.match(b.x, /^Title: Iron and ozone\n/); assert.match(b.x, /## Abstract[\s\S]*## Methods/); assert.match(b.x, /creativecommons\.org\/licenses\/by\/4\.0/); assert.doesNotMatch(b.x, /999|Nobody 1999|stirred 1 for/);
  const c = await read('https://www.nature.com/articles/s41598-1', {}, '&after=403'); assert.equal(c.h.get('x-mare-chance'), 'official'); assert.match(c.x, /## Methods/);
});
await proof('what may not be handed on is named as an address that just answered: a closed paper and a coin', async () => {
  for (const [u, at] of [['https://pubs.rsc.org/en/content/articlelanding/2023/sc/d2sc05709c', /^https:\/\/www\.ebi\.ac\.uk\/europepmc\//], ['https://www.coingecko.com/en/coins/ethereum', /^https:\/\/api\.coingecko\.com\/api\/v3\/coins\/ethereum/]]) { const r = await read(u, {}, '&after=403'); assert.equal(r.h.get('x-mare-chance'), 'way', u); assert.match(r.h.get('x-mare-glove-next'), at); assert.match(r.x, /\nNext: https:/); assert.doesNotMatch(r.x, /Short\./); }
});
await proof('an interface that is tired is left alone: its pause is kept, and the page says closed instead of waiting', async () => {
  const kv = cfg.kv, one = 'https://superuser.com/questions/'; stack = () => json({ error_id: 502, error_message: 'too many requests from this IP, more requests available in 1200 seconds' }, 400); assert.equal(await C.secondChance({ url: `${one}1/a`, host: 'superuser.com', error: 'x' }, { kv }), null); stack = () => json(QUESTION); const n = asked.length;
  assert.equal(await C.secondChance({ url: `${one}2/a`, host: 'superuser.com', error: 'x' }, { kv }), null); assert.equal(asked.length, n, 'nothing was asked'); time.tick(1_300_000); assert.ok((await C.secondChance({ url: `${one}3/a`, host: 'superuser.com', error: 'x' }, { kv }))?.page);
});
await proof('an interface that counts by the second gets one breath and one more try, then a minute of rest', async () => {
  let n = 0; const get = async () => ({ status: ++n === 1 ? 429 : 200, body: JSON.stringify(QUESTION) }), r = { url: 'https://askubuntu.com/questions/1/a', host: 'askubuntu.com', error: 'x' }; assert.ok((await C.secondChance(r, { get, breath: 1 }))?.page); assert.equal(n, 2);
  n = 0; const kv = new Map(), keep = { get: async (k) => kv.get(k), set: async (k, v) => { kv.set(k, v); } }, tired = async () => { n++; return { status: 429, body: '' }; }; assert.equal(await C.secondChance(r, { kv: keep, get: tired, breath: 1 }), null); assert.equal(n, 2); assert.equal(await C.secondChance(r, { kv: keep, get: tired, breath: 1 }), null); assert.equal(n, 2);
});
await proof('a page that opened is never asked for a second time, and only questions, papers and coins have a door of their own', async () => { assert.equal(await C.secondChance({ url: SO, status: 200, markdown: LONG }), null); for (const u of ['https://stackoverflow.com/tags', 'https://stackoverflow.com.evil.example/questions/1', 'https://example.com/questions/1', 'https://www.coingecko.com/learn/dex', 'not an address']) assert.equal(C.officialOf(u), null, u); assert.match(C.officialOf('https://es.stackoverflow.com/q/12/3').ask, /site=es\.stackoverflow/); assert.match(C.officialOf('https://onlinelibrary.wiley.com/doi/full/10.1002/anie.202100001').ask, /10\.1002%2Fanie\.202100001/); });

say('honest');
await proof('the site\'s llms.txt is named only after it was opened here and held text; a page of HTML under that name is never named', async () => {
  const a = await read(X, {}, '&after=403'); assert.equal(a.s, 502); assert.equal(a.h.get('x-mare-glove-next'), null); assert.doesNotMatch(a.x, /\nNext:/); assert.match(a.x, /We would: closed to readers like this one/); assert.equal(a.h.get('x-mare-chance'), 'closed'); await settle();
  const b = await read(`${X}2`, {}, '&after=403'); assert.equal(b.h.get('x-mare-chance'), 'way'); assert.match(b.h.get('x-mare-glove-next'), /\/r\/https:\/\/www\.iana\.org\/llms\.txt\?via=glove$/); const step = await ask(new URL(b.h.get('x-mare-glove-next')).pathname, { accept: 'text/markdown' }); assert.equal(step.s, 200); assert.match(step.x, /publishes for agents/);
  await read('https://example.org/a'); for (let i = 0; i < 100 && !(await cfg.kv.get('chance:way:example.org')); i++) await settle(); assert.ok(await cfg.kv.get('chance:way:example.org'), 'it was looked at'); assert.equal((await read('https://example.org/b')).h.get('x-mare-glove-next'), null);
});
await proof('closed, gone or shut by robots.txt: the answer says so, names nothing it did not open and sells nothing, as data and as a tool result too', async () => {
  for (const p of ['shut', 'gone', 'closed/a']) { const r = await ask(`/read?url=https://example.com/${p}&after=403`); assert.ok(r.s >= 400, p); assert.equal(r.j.next ?? null, null, p); assert.doesNotMatch(r.x, /api\/buy|price_usd/); assert.equal(r.h.get('x-mare-chance'), 'closed'); }
  const m = (await tool('/mcp', { url: 'https://example.com/closed/a', after: '403' })).j.result.structuredContent; assert.equal(m.second_chance, 'closed'); assert.match(m.next_step.do, /take another source/); assert.equal(m.next_step.address, undefined); assert.match((await tool('/mcp/lean', { url: 'https://example.com/shut' })).x, /Do: closed to readers/);
});
await proof('a site that says "slow down" is not asked again elsewhere: the answer is to wait', async () => { const r = await read('https://example.com/busy'); assert.match(r.x, /We would: wait, then ask the site itself again/); assert.equal(r.h.get('x-mare-glove-next'), null); });

await proof('a door that says "wait" is not kept as the page: when the interface answers again, the text comes', async () => {
  const u = 'https://pubmed.ncbi.nlm.nih.gov/777'; await cfg.kv.set('chance:rest:pubmed', Date.now() + 60_000, 60); assert.equal((await read(u, {}, '&after=empty')).h.get('x-mare-chance'), 'closed'); time.tick(61_000); assert.equal((await read(u, {}, '&after=empty')).h.get('x-mare-chance'), 'official');
});
await proof('a short page that is whole counts as opened, a door that speaks does not: node, JavaScript and Python agree', () => {
  const t = ['This domain is for use in illustrative examples in documents. You may use this domain in literature without prior coordination or asking for permission. More information.', `Just a moment... ${'x '.repeat(90)}`, 'Please wait. This page will refresh.', '', LONG]; for (const [i, x] of t.entries()) { assert.equal(C.opened(x), i === 0 || i === 4, x.slice(0, 40)); assert.equal(J.opened(x), C.opened(x)); }
  const r = spawnSync('python3', ['-c', 'import sys,json; sys.path.insert(0, sys.argv[1]); sys.dont_write_bytecode=True; import second_chance as s; print(json.dumps([bool(s.opened(x)) for x in json.loads(sys.argv[2])]))', join(ROOT, 'clients/second-chance'), JSON.stringify(t)], { encoding: 'utf8' }); if (r.error?.code !== 'ENOENT') assert.deepEqual(JSON.parse(r.stdout), t.map((x) => C.opened(x)), r.stderr);
});

say('hands off');
await proof('after 401, 402, 429 and 451 nothing is fetched: not the page, not its interface, not its robots.txt', async () => {
  for (const code of ['401', '402', '429', '451']) { const n = asked.length, r = await read(SO.replace('13486927', `9${code}`), {}, `&after=${code}`), t = await tool('/mcp', { url: SO.replace('13486927', `8${code}`), after: code }); assert.equal(r.s, 422); assert.equal(asked.length, n, `after ${code} something was fetched`); assert.equal(r.h.get('x-mare-chance'), code === '429' ? 'wait' : 'closed'); assert.equal(t.j.result.structuredContent.second_chance, 'hands_off'); }
});
await proof('the door under review answers as before: no interface, no new field, no new argument in its list', async () => {
  const r = (await tool('/mcp/app', { url: 'https://stackoverflow.com/questions/555/x', after: '403' })).x; assert.doesNotMatch(r, /accepted answer|second_chance|next_step|official/); assert.match(r, /answered 403/); const l = (await ask('/mcp/app', { method: 'POST', accept: 'application/json, text/event-stream', body: { jsonrpc: '2.0', id: 1, method: 'tools/list' } })).j.result.tools.find((t) => t.name === 'read_page'); assert.deepEqual(Object.keys(l.inputSchema.properties), ['url']); assert.doesNotMatch(l.description, /own fetch/);
});

say('counted');
await proof('one try for each call that says why; none without a reason, for a crawler, a checker or the sea itself; the numbers hold no address of a page', async () => {
  await settle(); const sum = async () => (await ask('/second-chance.json', { ua: 'MareLiberum-session/1.0' })).j.counted.days[0], a = await sum(); await read('https://example.com/shut', { ip: '198.51.100.7' }); await read('https://example.com/shut', { ip: '198.51.100.7' }, '&after=because'); await read('https://example.com/shut', { ip: '198.51.100.8', ua: 'GPTBot/1.2' }, '&after=403'); await read('https://example.com/shut', { ip: '198.51.100.9', ua: 'MareLiberum-session/1.0' }, '&after=403'); await read('https://example.com/shut', { ip: '198.51.100.10', ua: 'mcp-directory-checker/1.0' }, '&after=403'); await settle(); assert.deepEqual(await sum(), a);
  await read('https://example.com/text/secret-path', { ip: '198.51.100.7' }, '&after=403&op=Acme-Research'); await read('https://example.com/shut', { ip: '198.51.100.7' }, '&after=403'); await settle(); const b = await sum(); assert.equal(b.tries - a.tries, 2); assert.equal(b.opened - a.opened, 1); assert.equal(b.closed - a.closed, 1); assert.equal(b.networks - a.networks, 1);
  let dump = ''; for (const k of cfg.kv.keys('')) if (/^chance:(?:day|nets|operators)/.test(k)) dump += JSON.stringify([k, await cfg.kv.get(k)]); assert.match(dump, /acme-research/); assert.doesNotMatch(dump, /secret-path|example\.com|198\.51\.100/);
});
await proof('the two helpers and the programs people build with are counted under their own names, at the doors and as a tool', async () => {
  const sum = async () => (await ask('/second-chance.json', { ua: 'MareLiberum-session/1.0' })).j.counted.days[0], js = /const UA = `([^`]+)`/.exec(readFileSync(join(ROOT, 'clients/second-chance/second-chance.mjs'), 'utf8'))[1].replace('${VERSION}', J.VERSION), py = /UA = f"([^"]+)"/.exec(readFileSync(join(ROOT, 'clients/second-chance/second_chance.py'), 'utf8'))[1].replace('{VERSION}', J.VERSION); let i = 60;
  for (const ua of [js, py, 'node', 'curl/8.7.1', 'python-httpx/0.28.1', 'n8n']) { await settle(); const a = await sum(); await read('https://example.com/shut', { ip: `198.51.100.${i++}`, ua }, '&after=403'); await ask('/second-chance.mjs', { ua, accept: '*/*', ip: `198.51.100.${i}` }); await settle(); const b = await sum(); assert.equal(b.tries - a.tries, 1, `${ua}: the call`); assert.equal(b.took_the_file - a.took_the_file, 1, `${ua}: the file`); }
  const a = await sum(); await tool('/mcp/lean', { url: 'https://example.com/shut', after: '403' }, { ua: 'claude-code/2.1.358', ip: '198.51.100.90' }); await settle(); assert.equal((await sum()).tries - a.tries, 1, 'the tool');
});
await proof('who comes back on another day is counted as back, once; an operator that names itself on two days too', async () => {
  time.tick(864e5); await read('https://example.com/shut', { ip: '198.51.100.7' }, '&after=403&op=acme-research'); await read('https://example.com/shut', { ip: '198.51.100.7' }, '&after=403'); await read('https://example.com/shut', { ip: '192.0.2.44' }, '&after=403'); await settle(); const c = (await ask('/second-chance.json', { ua: 'MareLiberum-session/1.0' })).j.counted; assert.equal(c.days[0].networks, 2); assert.equal(c.days[0].networks_back, 1); assert.equal(c.operators.came_on_two_days_or_more, 1); assert.doesNotMatch(JSON.stringify(c), /acme/);
});
await proof('who saw the offer and who took the file are two numbers of their own; crawlers and the sea are in neither', async () => {
  const at = async () => (await ask('/second-chance.json', { ua: 'MareLiberum-session/1.0' })).j.counted.days[0], a = await at(); await ask('/second-chance', { accept: 'text/html', ua: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36' }); await ask('/second-chance.mjs', { ua: 'curl/8.7.1', accept: '*/*' }); await ask('/second-chance', { ua: 'GPTBot/1.2' }); await ask('/second-chance.mjs', { ua: 'GPTBot/1.2' }); await settle(); const b = await at();
  assert.equal(b.took_the_file - a.took_the_file, 1); assert.equal(Object.values(b.saw_the_offer).reduce((x, y) => x + y, 0) - Object.values(a.saw_the_offer).reduce((x, y) => x + y, 0), 1);
});

say('files');
const LONGCUT = `${LONG}\n${'Nothing to see in this part of the page. '.repeat(20)}\nThe ozone filter is changed after 40 hours.\n${'More words that do not matter at all here. '.repeat(40)}`;
const PRIVATE = ['http://localhost:3000/a', 'http://10.0.0.4/x', 'https://intranet/x', 'https://wiki.corp/x', 'https://user:pw@example.com/', 'https://example.com/a?token=abc', 'https://example.com/a?x=1&session=9', 'https://example.com/reset/abc', 'https://example.com/u/ada@example.com', 'https://example.com:8443/x', 'ftp://example.com/x', 'file:///etc/passwd'], PUBLIC = ['https://example.com/a?id=5&page=2', SO, 'https://de.wikipedia.org/wiki/K%C3%B6ln'];
await proof('an address with a login, a key or a session, or inside a network, is told to nobody: JavaScript and Python agree', () => {
  for (const u of PRIVATE) assert.equal(J.sayable(u), false, u); for (const u of PUBLIC) assert.equal(J.sayable(u), true, u); const r = spawnSync('python3', ['-c', `import sys,json; sys.path.insert(0, sys.argv[1]); sys.dont_write_bytecode=True; import second_chance as s; print(json.dumps([[s.sayable(u) for u in json.loads(sys.argv[2])], s.cut(sys.argv[3], "ozone filter", 1200), s.text_of("<p>a &amp; b</p><script>x</script><p>c</p>")]))`, join(ROOT, 'clients/second-chance'), JSON.stringify([...PRIVATE, ...PUBLIC]), LONGCUT], { encoding: 'utf8' }); if (r.error?.code === 'ENOENT') return; assert.equal(r.status, 0, r.stderr); const [ok, cut, t] = JSON.parse(r.stdout); assert.deepEqual(ok, [...PRIVATE.map(() => false), ...PUBLIC.map(() => true)]); assert.equal(cut, J.cut(LONGCUT, 'ozone filter', 1200)); assert.equal(t, J.textOf('<p>a &amp; b</p><script>x</script><p>c</p>'));
});
await proof('the passages that fit are chosen on the machine itself', () => { const c = J.cut(LONGCUT, 'when is the ozone filter changed', 1200); assert.ok(c.length <= 1200); assert.match(c, /changed after 40 hours/); assert.equal(J.cut('short', 'x', 100), 'short'); });
await proof('your own way first: what it opens is told to nobody; what it cannot open is asked once, with the reason; after 429 nobody is asked', async () => {
  const calls = [], old = globalThis.fetch; globalThis.fetch = async (u, o) => { const s = String(u); if (s.startsWith('https://sea.test/')) { calls.push(s); if (sleepy) throw new Error('asleep'); const r = await ask(s.slice(16), { accept: o.headers.accept, ua: o.headers['user-agent'], ip: '192.0.2.9' }); return new Response(r.x, { status: r.s, headers: r.h }); } return old(u, o); };
  try {
    const sea = 'https://sea.test'; assert.equal((await J.readOr('https://example.com/text/1', { sea })).by, 'own'); assert.equal(calls.length, 0); const r = await J.readOr(SO, { sea, ask: 'accepted answer', operator: 'acme' }); assert.equal(r.by, 'official'); assert.match(r.text, /call it once/); assert.doesNotMatch(r.text, /URL Source|Cite the URL/); assert.equal(calls.length, 1); assert.match(calls[0], /after=403&op=acme$/);
    const w = await J.readOr('https://example.com/busy', { sea }); assert.equal(w.by, 'closed'); assert.match(w.why, /wait/); assert.equal((await J.readOr('https://example.com/a?token=1', { sea })).by, 'closed'); assert.equal(calls.length, 1, 'neither left the machine'); const own = await J.readOr('https://example.com/shut', { sea, own: async () => 'My own reader has it. '.repeat(40) }); assert.equal(own.by, 'own'); assert.equal(calls.length, 1);
    sleepy = true; const s = await J.readOr('https://example.com/shut', { sea }); assert.equal(s.by, 'closed'); assert.match(s.why, /did not answer/);
  } finally { globalThis.fetch = old; sleepy = false; }
});
await proof('the comparison as a program, in both languages: what opened, what the second chance adds, and when it is no use it says so', async () => {
  const srv = createServer(async (q, s) => { const r = await ask(q.url, { accept: q.headers.accept || '*/*', ua: q.headers['user-agent'], ip: '192.0.2.10' }); s.writeHead(r.s, Object.fromEntries([...r.h].filter(([k]) => k !== 'content-length'))); s.end(r.x); }).listen(0); await new Promise((r) => srv.once('listening', r)); const env = { ...process.env, MARE: `http://127.0.0.1:${srv.address().port}`, NODE_NO_WARNINGS: '1' }, go = (cmd, args) => new Promise((ok) => { const p = spawn(cmd, args, { env }); let o = '', e = ''; p.stdout.on('data', (d) => { o += d; }); p.stderr.on('data', (d) => { e += d; }); p.on('error', () => ok(null)); p.on('close', (code) => ok({ code, o, e })); });
  try {
    const f = join(ROOT, 'clients/second-chance/second-chance.mjs'), a = await go(process.execPath, [f, '--own', 'false {url}', SO, 'https://example.com/shut']); assert.equal(a.code, 0, a.e); assert.match(a.o, /\+ https:\/\/stackoverflow[^\n]*\n +your way: failed \(network\) · second: the publisher's official interface, \d+ words/); assert.match(a.o, /- https:\/\/example\.com\/shut/); assert.match(a.o, /0 of 2 opened your own way\. Of the other 2, the second chance opened 1\./);
    const b = await go(process.execPath, [f, '--own', `echo ${'word '.repeat(200)}{url}`, 'https://example.com/shut']); assert.match(b.o, /1 of 1 opened your own way\. You do not need a second chance/); const c = await go(process.execPath, [f, '--own', 'false', 'https://example.com/shut']); assert.match(c.o, /for these pages this is no use to you/);
    const p = await go('python3', ['-c', `import sys; sys.path.insert(0, ${JSON.stringify(join(ROOT, 'clients/second-chance'))}); sys.dont_write_bytecode=True; import second_chance as s; r = s.read_or(${JSON.stringify(SO)}, own=lambda u: {"status": 403, "text": ""}, ask="accepted answer"); print(r["by"], "call it once" in r["text"], "URL Source" in r["text"])`]); if (p) assert.equal(p.o.trim(), 'official True False', p.e);
  } finally { srv.close(); }
});
await proof('the page, the data, the set and the files are there, with the checksum of what is handed out; what it never does stands on the page', async () => {
  const p = (await ask('/second-chance', { accept: 'text/html' })).x, d = (await ask('/second-chance.json')).j, f = await ask('/second-chance.mjs', { accept: '*/*' }), s = (await ask('/second-chance/set.json')).j; for (const x of C.NEVER) assert.ok(p.replaceAll('&#39;', "'").includes(x), x); assert.ok(p.includes(C.sumOf('https://mare.test', '/second-chance.mjs'))); assert.match(f.h.get('content-type'), /javascript/); assert.equal((await ask('/second_chance.py', { accept: '*/*' })).s, 200);
  assert.equal(s.pages.length, 40); assert.equal(new Set(s.pages).size, 40); for (const u of s.pages) assert.ok(J.sayable(u), u); assert.equal(d.measured.did_not_open, 136); assert.match(p, new RegExp(`${C.MEASURED.did_not_open} of ${C.MEASURED.pages} pages did not open`)); assert.equal((await ask('/second-chance', { method: 'POST', body: {} })).s, 405);
});
await finish('second-chance-proof.mjs', [
  ['the llms.txt is named unseen again', 'node/chance.mjs', "if (!wait) return null; const url", "if (!wait) return { url: `https://${host}/llms.txt`, gives: 'x', by: host }; const url"],
  ['a page of HTML passes for an llms.txt', 'node/chance.mjs', "!r.htmlBytes && !r.error", '!r.error'],
  ['after 429 the page is fetched all the same', 'node/core.mjs', 'if (after && HANDS_OFF[after]) {', 'if (false) {'],
  ['the tool fetches after a 401', 'node/core.mjs', "off = after ? HANDS_OFF[after] : null, r = off", 'off = null, r = off'],
  ['the reviewed door gets the interface too', 'node/core.mjs', 'uncounted: true, chance: false }', 'uncounted: true }'],
  ['a call without a reason counts', 'node/core.mjs', 'if (after && working) behind(cfg, chanceOf', "if (working) behind(cfg, chanceOf"],
  ['checkers and crawlers count', 'node/core.mjs', 'if (after && working) behind(cfg, chanceOf', 'if (after) behind(cfg, chanceOf'],
  ['the pause of an interface is forgotten', 'node/chance.mjs', 'if (kv && Number(await kv.get(rest)) > now()) return null;', ''],
  ['a page that says "wait" is kept for an hour', 'node/lens.mjs', "&& !(ctx?.chance !== false && hasOfficial(r))", ''],
  ['every short page counts as failed', 'clients/second-chance/second-chance.mjs', ' || (s.length >= 120 && !DOOR.test(s))', ''],
  ['the lower answer goes first', 'node/chance.mjs', 'Number(!!y.is_accepted) - Number(!!x.is_accepted) || ', ''],
  ['a private address is told', 'clients/second-chance/second-chance.mjs', "if (!sayable(url) || ['401'", "if (['401'"],
  ['the sea is asked before the own way', 'clients/second-chance/second-chance.mjs', "if (!why) return { by: 'own'", "if (why === 'x') return { by: 'own'"],
  ['the abstract of a closed paper is handed on', 'node/chance.mjs', "return x.abstractText ? { way:", "if (x.abstractText) return out({ title: 'x', md: x.abstractText, licence: 'x' }, o.name, o.ask); return x.abstractText ? { way:"],
]);
