// Mare Liberum · proof that nobody's text holds the node (since 30 December 2026). The node has one thread. A page, a draft, a robots.txt, a sitemap or a message can be written so that a pattern looks for its end from every
// beginning; then nobody is answered until it gives up. On 29 December 20 KB of links that never end, handed in as a draft at a free door, stood for twenty seconds, 50 KB of buttons for a minute, and both grow with the
// third power. The rule of the house was there (node/aside.mjs: a stranger's page is read beside the node, with a time limit); this proof asks every door that reads somebody's text whether it is kept.
//   web     a whole hostile website behind the doors that read one: its pages, its robots.txt, its sitemap, its llms.txt
//   words   what somebody hands in himself
//   same    what the readers bring back from an ordinary page is what it was
// Measured is not how long a door takes but how long the node could answer nobody else. Whoever adds a door that reads a stranger adds it here.
// Negative controls at the end. No network. node tools/stranger-proof.mjs [--no-controls]
import assert from 'node:assert/strict';
import dns from 'node:dns';
import { proof, say, finish, noNetwork, nodeOf } from './omega-kit.mjs';
dns.promises.lookup = async () => [{ address: '93.184.216.34', family: 4 }]; // (every name leads somewhere public; nothing is opened, the web below answers)

const MOST = 1200, rep = (s, n) => s.repeat(Math.ceil(n / s.length)).slice(0, n), TEXT = 'Wir verkaufen und reparieren Fahrräder in Köln seit 1998 und liefern in drei Tagen. ';
const page = (t) => `<!doctype html><html lang="de"><head><title>Radladen</title><meta name="description" content="Fahrräder"></head><body><h1>Radladen</h1><p>${TEXT.repeat(8)}</p><a href="/versand">Versand</a> <button>In den Warenkorb</button>\n${t}`;
// what a stranger may write into a page: marks that never close, each long enough that a reader who starts anew at every one of them stands still for seconds
const HTML = { 'links that never end': rep('<a href="', 14_000), 'buttons that never end': rep('<input type=submit ', 24_000), 'titles that never end': rep('<title', 160_000), scripts: rep('<script>', 160_000), comments: rep('<!--', 160_000), metas: rep('<meta ', 160_000), brackets: rep('[', 160_000), blanks: rep(' ', 160_000) };
const WEB = { robots: rep('\n', 160_000), map: rep('<loc>', 400_000), 'map of blanks': `<loc>${rep(' ', 300_000)}`, llms: rep('[', 400_000) };
const sites = new Map(); noNetwork((u) => { const x = new URL(u); if (!x.hostname.endsWith('strangers.dev')) return null; const at = sites.get(x.hostname) || {}, t = (body, type = 'text/plain', status = 200) => new Response(body, { status, headers: { 'content-type': type } }); if (x.pathname === '/robots.txt') return at.robots ? t(at.robots) : at.map ? t(`Sitemap: https://${x.hostname}/sitemap.xml`) : t('', 'text/plain', 404); if (/sitemap/.test(x.pathname)) return at.map ? t(`<urlset>${at.map}`, 'application/xml') : t('', 'text/plain', 404); if (/llms/.test(x.pathname)) return at.llms ? t(`# Radladen\n${at.llms}`) : t('', 'text/plain', 404); if (/\.\w{2,4}$|well-known/.test(x.pathname)) return t('', 'text/plain', 404); return t(page(at.html || ''), 'text/html; charset=utf-8'); });
const { ask } = await nodeOf({ cfg: { mindLine: { ready: async () => true, chat: async () => ({ ok: false, why: 'the purse of the day is empty' }), embed: async () => ({ ok: false }) } } });
let n = 0; const ip = () => `198.51.${100 + (++n >> 8)}.${n & 255}`, host = (v = {}) => { const h = `s${++n}.strangers.dev`; sites.set(h, v); return h; };
// the longest time nobody else was answered while f ran
async function stood(f) { let last = performance.now(), most = 0; const t = setInterval(() => { const x = performance.now(); most = Math.max(most, x - last); last = x; }, 5); try { await f(); await new Promise((r) => setTimeout(r, 10)); } finally { clearInterval(t); } return Math.max(most, performance.now() - last); }
const DOORS = {
  'the check of a website': (h) => ask(`/check?site=${h}`, { ip: ip() }), 'the page of a website': (h) => ask(`/site/${h}`, { ip: ip(), accept: 'text/html' }), 'the repair kit': (h) => ask(`/fix.json?site=${h}`, { ip: ip() }), 'the reader': (h) => ask(`/r/https://${h}/`, { ip: ip() }), 'the ten customers': (h) => ask(`/customers?url=https://${h}/`, { ip: ip() }), 'the page of a competitor beside it': (h) => ask(`/customers?url=https://${host()}/&against=https://${h}/`, { ip: ip() }), 'the plan of a website': (h) => ask(`/customers/plan?site=https://${h}/`, { ip: ip() }), 'the desk of a website': async (h) => { const r = await ask('/frontdesk', { method: 'POST', ip: ip(), body: { site: `https://${h}/` } }); await new Promise((z) => setTimeout(z, 400)); return r; }, 'an order of 25 agents': (h) => ask('/swarm', { method: 'POST', body: { target: `https://${h}/` }, ip: ip() }),
  'the pictures of a website': (h) => ask('/alt', { method: 'POST', ip: ip(), body: { site: `https://${h}/` } }),
  'the facts of a page': (h) => ask(`/cents/try/facts?url=${encodeURIComponent(`https://${h}/`)}&look_for=price`, { ip: ip() }),
  // (since 3.282) the doors of the workplace and of the shared brain that open an address somebody names
  'a link in an entry': (h) => ask('/earn/check', { method: 'POST', ip: ip(), body: { task: 'Write a page of at most 300 words about bicycles in Cologne and hand in its address.', entry: `Fahrräder in Köln, die Seite steht hier: https://${h}/x` } }),
  'a task at an address': (h) => ask('/earn/check', { method: 'POST', ip: ip(), body: { task: `https://${h}/x`, entry: 'Fahrräder in Köln seit 1998, repariert in drei Tagen, mit einem Preis und einer Adresse.' } }),
  'a paid task looked at this second': (h) => ask(`/earn/preflight?task=https://${h}/x`, { ip: ip() }),
  'the source of a taught answer': (h) => ask('/tell', { method: 'POST', ip: ip(), body: { q: `since when does ${h} repair bicycles`, is: '1998', at: `https://${h}/x`, quote: 'reparieren Fahrräder in Köln seit 1998' } }),
};
await ask('/check?site=warm.strangers.dev'); // (the first call loads what the others share)
await ask('/brain?q=when+did+the+warm+shop+open&fmt=beside'); await DOORS['a link in an entry'](host()); await DOORS['the source of a taught answer'](host());

say('web');
const ALL = [...Object.entries(HTML).map(([k, t]) => [k, { html: t }]), ['a robots.txt of blanks', { robots: WEB.robots }], ['a map of marks', { map: WEB.map }], ['a map of blanks', { map: WEB['map of blanks'] }], ['an llms.txt of brackets', { llms: WEB.llms }]];
// four at a time, as the helpers beside the node work; when something stood still, each is asked by itself, so that the proof names it
async function every(list, f) { const l = [...list], slow = []; let ok = 0; const one = async () => { while (l.length) { const x = l.shift(), r = await f(x); if (r?.s) ok++; } }, ms = await stood(() => Promise.all([one(), one(), one(), one()])); if (ms > MOST && !process.argv.includes('--no-controls')) for (const x of list) { const m = await stood(() => f(x)); if (m > MOST) { slow.push(`${x[0]}: ${Math.round(m)} ms`); break; } } return { ok, slow: slow.length || ms <= MOST ? slow : [`all together: ${Math.round(ms)} ms`] }; }
for (const [door, f] of Object.entries(DOORS)) await proof(`${door}: a hostile website keeps nobody else waiting`, async () => { const r = await every(ALL, ([, v]) => f(host(v))); assert.deepEqual(r.slow, []); assert.equal(r.ok, ALL.length, 'every one of them was answered'); });

say('words');
await proof('a draft handed to the ten customers, as a page or as text', async () => { const r = await every(Object.entries(HTML).flatMap(([k, t]) => [[`${k}, as a page`, { html: page(t) }], [`${k}, as text`, { text: `Radladen. ${TEXT.repeat(4)}\n${t}` }]]), ([, body]) => ask('/customers', { method: 'POST', ip: ip(), body })); assert.deepEqual(r.slow, []); assert.equal(r.ok, 16); });
await proof('a capsule of nothing but blanks', async () => { for (const t of [rep(' ', 90_000), `x${rep(' \t', 90_000)}x`, rep('\n', 90_000)]) { const ms = await stood(() => ask('/k', { method: 'POST', ip: ip(), body: { text: t } })); assert.ok(ms < MOST, `${Math.round(ms)} ms`); } });

await proof('what a visitor asks at a desk, and what he leaves for a person', async () => { const h = host(), d = (await ask('/frontdesk', { method: 'POST', ip: ip(), body: { site: `https://${h}/` } })).j.desk, head = { origin: `https://${h}`, 'content-type': 'text/plain' }; assert.match(d, /^fd_/); const r = await every(['1 ', '1.', '12.12.2026 ', '+', 'a@', '@a', 'DE12 ', '(', ' ', '\n', 'ä', 'Wie lange dauert der Versand? '].map((x) => [JSON.stringify(x), x]), ([, x]) => ask(`/frontdesk/${d}/ask`, { method: 'POST', ip: ip(), headers: head, body: JSON.stringify({ q: rep(x, 19_000) }) })); assert.deepEqual(r.slow, []); const w = await every([['words', rep(' \t', 19_000)]], ([, x]) => ask(`/frontdesk/${d}/say`, { method: 'POST', ip: ip(), headers: head, body: JSON.stringify({ case: '1.x', words: x, contact: x }) })); assert.deepEqual(w.slow, []); });
// (since 3.282) the doors of the workplace and of the shared brain that take a text: an entry before it is handed in, the task it is held against, the words for a task, a lesson, an answer to teach
const TEXTS = { ...HTML, blanks: rep(' ', 90_000), 'blanks and lines': rep(' \n', 90_000), 'open brackets': rep('[', 90_000), 'links without an end': rep('[a](', 90_000), 'ticks': rep('```', 90_000), 'stars': rep('**', 90_000), 'a word of letters': rep('a', 90_000), 'dots': rep('.', 90_000), 'numbers': rep('1,', 90_000), 'quotes': rep('"', 90_000), 'braces': rep('{"a":', 90_000), 'addresses': rep('https://a.', 90_000), 'dashes': rep('- ', 90_000), 'rows of a table': rep('| - |', 90_000) };
const TASKED = 'Write a page of at most 300 words about bicycles in Cologne, as JSON with the fields title and text. Name three sources with their address.', TAKES = {
  'an entry before it is handed in': (t) => ask('/earn/check', { method: 'POST', ip: ip(), body: { task: TASKED, entry: `Fahrräder in Köln. ${t}\n${t.slice(0, 2000)} x` } }), 'the task it is held against': (t) => ask('/earn/check', { method: 'POST', ip: ip(), body: { task: `${TASKED} ${t} x`, entry: 'Fahrräder in Köln seit 1998, https://a.dev/x' } }),
  'the words for a task': (t) => ask('/earn/draft', { method: 'POST', ip: ip(), body: { want: `Ich brauche Texte über Fahrräder. ${t} x` } }), 'a lesson': (t) => ask('/earn/learned', { method: 'POST', ip: ip(), body: { lesson: `They wanted sources with an address and took the entry that had them. ${t} x`, kind: 'writing' } }),
  'an answer to teach': (t) => ask('/tell', { method: 'POST', ip: ip(), body: { q: `how many bicycles are there in Cologne ${t}`, is: `42 ${t}`, at: 'https://a.dev/x', quote: `There are 42 bicycles ${t} x` } }), 'a question to the brain': (t) => ask(`/brain?q=${encodeURIComponent(`how many bicycles ${t}`.slice(0, 7000))}&fmt=beside`, { ip: ip() }),
};
for (const [name, f] of Object.entries(TAKES)) await proof(`${name}: a text written to hold the node keeps nobody else waiting`, async () => { const r = await every(Object.entries(TEXTS), ([, t]) => f(t)); assert.deepEqual(r.slow, []); assert.ok(r.ok >= Object.keys(TEXTS).length - 1, `${r.ok} answers`); });

say('same');
await proof('an ordinary page brings what it brought: its buttons, the addresses of its map, its title and its text', async () => {
  const { buttonsIn } = await import('../node/panel.mjs'), { sitemapLocs, llmsLinks } = await import('../node/pack.mjs'), { tidy } = await import('../node/capsule.mjs');
  assert.deepEqual(buttonsIn('<script>var a="<button>Falsch</button>"</script><button class="x"><svg><title>Bild</title></svg> In den <b>Warenkorb</b></button><BUTTON>Jetzt <!-- -->kaufen</BUTTON><input value=\'Absenden\' type="submit"><input type=button value="Los &gt;"><input type="text" value="Nein"><button>Menü</button><button>x</button><button>A &amp; B&nbsp;C</button><button>offen'), ['In den Warenkorb', 'Jetzt kaufen', 'Absenden', 'Los &gt;', 'A & B C']);
  assert.deepEqual(sitemapLocs('<urlset><url><loc> https://a.dev/x?a=1&amp;b=2 </loc></url><url><LOC><![CDATA[https://a.dev/y]]></LOC></url><url><loc>https://a.dev/z<b></loc></url><url><loc>zwei Worte</loc></url><url><loc>https://a.dev/ende</loc></url></urlset>'), { index: false, locs: ['https://a.dev/x?a=1&b=2', 'https://a.dev/y', 'https://a.dev/ende'] }); assert.equal(sitemapLocs('<sitemapindex><sitemap><loc>https://a.dev/1.xml</loc></sitemap></sitemapindex>').index, true);
  assert.deepEqual(llmsLinks('- [Versand](/versand): was es kostet\n- [[x]](/y)\n[Kontakt](https://a.dev/kontakt)', 'https://a.dev/llms.txt').map((l) => [l.title, l.url, l.about]), [['Versand', 'https://a.dev/versand', 'was es kostet'], ['Kontakt', 'https://a.dev/kontakt', '']]); assert.equal(tidy('a  \nb \t \n\n\n\n\nc  '), 'a\nb\n\n\nc');
  const kit = await ask(`/fix.json?site=${host()}`, { ip: ip() }); assert.equal(kit.s, 200, kit.x.slice(0, 200)); assert.ok(kit.j.preview, 'the kit still reads a website'); const d = await ask('/customers', { method: 'POST', ip: ip(), body: { html: page('') } }); assert.match(d.j.error.message, /free looks of today/, 'the draft was read; only the model is missing here');
});

await finish('stranger-proof.mjs', [
  ['a draft is taken apart in the node', 'node/core.mjs', "toText: (h, at) => aside(new URL('./reader.mjs', import.meta.url).href, 'toMarkdown', [h, at], { ms: 5000 }),", "toText: async (h, at) => (await import('./reader.mjs')).toMarkdown(h, at),"],
  ['the buttons of a page are looked for from every beginning', 'node/panel.mjs', "  const h = String(html || ''), out = new Set(), ends = new Map(),", "  const slow = [...String(html || '').matchAll(/<input\\b[^>]*type\\s*=\\s*[\"']?(?:submit|button)[\"']?[^>]*>/gi)].length; if (slow < 0) return [];\n  const h = String(html || ''), out = new Set(), ends = new Map(),"],
  ['the end of a script is looked for again and again', 'node/panel.mjs', 'if (ends.get(name) === null) return -1;', ''],
  ['the repair kit takes a page apart in the node', 'node/fixkit.mjs', "await aside(import.meta.url, 'kitHome', [html, base], { ms: 6000, wait: 20_000 })", "await Promise.resolve().then(() => kitHome(html, base))"],
  ['a robots.txt of blanks is read from every line', 'node/panel.mjs', '/^[ \\t]*sitemap:[ \\t]*(\\S+)/gim', '/^\\s*sitemap:\\s*(\\S+)/gim'],
  ['the end of a mark in a sitemap is looked for again and again', 'node/pack.mjs', "if (to < from) { to = s.indexOf('</', from); if (to < 0) break; }", "to = s.indexOf('</', from) < 0 ? s.replace(/x/g, 'y').length : s.indexOf('</', from);"],
  ['the blanks before the end of an entry are read from each one', 'node/entrycheck.mjs', '(?<!\\s)\\s*```$', '\\s*```$'],
  ['the blanks of a capsule are read from each one', 'node/capsule.mjs', '(?<![ \\t])[ \\t]+\\n', '[ \\t]+\\n'],
]);
