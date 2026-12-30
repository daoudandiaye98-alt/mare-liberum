// Mare Liberum · proof of the page that is a program (since 3.282; node/screen.mjs, node/reader.mjs, node/compact.mjs)
//   screen   buttons, fields, choices, menus and links in the order of the screen; what a person does not see stays out; the digits of a rolling number are no text
//   reader   a page without text comes as what stands on its screen; one with nothing at all says so and names no way to cite it; a page with text is written as before
//   next     the way to the page after this one stays, though menus are left out
//   mark     our own from= is not sent to the page that is read; a from= of the page itself is
// Runs without the network: node tools/screen-proof.mjs   (exit code 1 when a proof or a control fails)
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { proof, finish, noNetwork, nodeOf } from './omega-kit.mjs';
createRequire(import.meta.url)('node:dns').promises.lookup = async () => [{ address: '93.184.216.34', family: 4 }];
const S = await import('../node/screen.mjs'), words = 'The harbour opens at six and the first ships leave with the tide; '.repeat(6);
const SWAP = '<html><head><title>Swap</title></head><body><header><nav><a href="/markets">Markets</a><a href="https://docs.swap-example.org/">Docs</a></nav></header><h1>Swap <b>anytime</b></h1><div><label>You pay</label><input aria-label="Amount to pay" placeholder="0.0"><button><svg><title>Turn round</title></svg></button><select name="token"><option>ETH</option><option>USDC</option></select></div><div><span>0</span> <span>1</span> <span>2</span> 3 4 5 6 7 8 9 <span>Volume today</span></div><div role="tab" aria-selected="true">Limit</div><button aria-label="Connect wallet"></button><input type="hidden" value="csrf"><input type="submit" value="Review"><div style="display:none">hidden words</div><div aria-hidden="true">unseen words</div><button>Swap</button><button>Swap</button><script>var secret = 1</script></body></html>';
const PAGES = { '/swap': SWAP, '/blank': '<html><head><title>Blank</title></head><body><canvas></canvas><div id="x"></div></body></html>', '/text': `<html><head><title>Harbour</title></head><body><main><h1>Harbour</h1><p>${words}</p><button>Buy a ticket</button></main></body></html>`, '/list': `<html><head><title>List</title></head><body><main><h1>List</h1><p>${words}</p></main><nav><ul class="pager"><li class="previous"><a href="/list?page=1">Previous</a></li><li class="next"><a href="/list?page=3">Next <span aria-hidden="true">&rarr;</span></a></li></ul></nav></body></html>` };
const asked = []; noNetwork((u) => { if (/robots\.txt/.test(u)) return new Response('', { status: 404 }); if (!u.startsWith('https://swap-example.org')) return null; asked.push(u); const p = PAGES[new URL(u).pathname]; return new Response(p || 'gone', { status: p ? 200 : 404, headers: { 'content-type': 'text/html' } }); });

await proof('the screen of a program: what a person can press, fill in and choose, in its order; nothing hidden, nothing twice, no rolling digits', () => {
  const { md, words: n } = S.screenOf(SWAP, 'https://swap-example.org/swap'); assert.deepEqual(md.split('\n').filter(Boolean), ['[Markets](/markets) [Docs](https://docs.swap-example.org/)', '# Swap anytime', 'You pay', '- [field] Amount to pay', '- [button] Turn round', '- [choice] token: ETH, USDC', 'Volume today', '- [tab] Limit (on)', '- [button] Connect wallet', '- [button] Review', '- [button] Swap']);
  assert.ok(n >= 15 && n <= 24, String(n)); assert.doesNotMatch(md, /hidden|unseen|secret|csrf/); assert.equal(S.screenOf('<body><canvas></canvas></body>', ''), null); const many = S.screenOf(`<body>${Array.from({ length: 900 }, (_, i) => `<button>Item number ${i}</button>`).join('')}</body>`, ''); assert.ok(many.md.split('\n').length <= S.SCREEN.lines); assert.equal(S.screenOf('<body><a href="javascript:alert(1)">Press</a></body>', 'https://a.org/').md, 'Press');
});
await proof('the reader: a page that is a program comes as its screen and says so; one with text is written as before, without its buttons', async () => {
  const { ask } = await nodeOf(), a = await ask('/r/https://swap-example.org/swap', { accept: 'text/markdown' }); assert.equal(a.s, 200); assert.match(a.x, /This page is a program and holds hardly any text/); assert.match(a.x, /- \[button\] Connect wallet/); assert.match(a.x, /Cite the URL Source above/); const j = await ask('/r/https://swap-example.org/swap?format=json'); assert.equal(j.j.app, true); assert.ok(j.j.words > 10);
  const t = await ask('/r/https://swap-example.org/text', { accept: 'text/markdown' }); assert.match(t.x, /The harbour opens at six/); assert.doesNotMatch(t.x, /Buy a ticket|This page is a program/); const b = await ask('/r/https://swap-example.org/blank', { accept: 'text/markdown' }); assert.match(b.x, /Nothing stands here that can be read/); assert.match(b.x, /Nothing was read here, so there is nothing to cite/); assert.doesNotMatch(b.x, /Cite the URL Source/); const bj = await ask('/r/https://swap-example.org/blank?format=json'); assert.equal(bj.j.nothing, true);
});
await proof('the way to the next page stays though the menu goes: by rel, by its words, in several languages; never another site, the same page or a mark in it', async () => {
  const N = (h, at = 'https://swap-example.org/list?page=2') => S.nextPageOf(h, at); assert.equal(N(PAGES['/list']), 'https://swap-example.org/list?page=3'); assert.equal(N('<a rel="nofollow next" href="/p/3">3</a>'), 'https://swap-example.org/p/3'); assert.equal(N('<a href="/seite/3">Nächste Seite »</a>'), 'https://swap-example.org/seite/3'); assert.equal(N('<a href="/x" aria-label="Next page"><svg></svg></a>'), 'https://swap-example.org/x');
  for (const h of ['<a href="#more">Next</a>', '<a href="https://else.example.org/3">Next</a>', '<a href="/list?page=2">Next</a>', '<a href="/next">Next generation boats</a>', '<!-- <a href="/p/3">Next</a> -->']) assert.equal(N(h), null, h);
  const { ask } = await nodeOf(), r = await ask('/r/https://swap-example.org/list?page=2', { accept: 'text/markdown' }); assert.match(r.x, /\n\nNext page: https:\/\/swap-example\.org\/list\?page=3\n/); assert.doesNotMatch((await ask('/r/https://swap-example.org/text', { accept: 'text/markdown' })).x, /Next page:/);
});
await proof('our own mark stays with us, a parameter of the page goes with it', async () => {
  const { ask } = await nodeOf(); asked.length = 0; await ask('/r/https://swap-example.org/text?from=taskmarket'); assert.deepEqual(asked, ['https://swap-example.org/text']); asked.length = 0; await ask('/r/https://swap-example.org/text?from=usd&to=eur&q=rate'); assert.deepEqual(asked, ['https://swap-example.org/text?from=usd&to=eur']);
});
await proof('what a page without text is called in its reading: it cannot be read without a browser, whatever its buttons say', async () => {
  const R = await import('../node/readings.mjs'), r = R.readingOf({ url: 'https://swap-example.org/swap', title: 'Swap', markdown: 'word '.repeat(300), words: 300, app: true, htmlBytes: 9000 }, '2026-12-29T20:00:00Z'); assert.equal(r.v, 'NICHT LESBAR'); assert.equal(r.y, 'shell'); assert.equal(R.readingOf({ url: 'https://swap-example.org/text', title: 'T', markdown: 'word '.repeat(300), words: 300, htmlBytes: 9000 }, '2026-12-29T20:00:00Z').v, 'LESBAR');
});

await finish('screen-proof.mjs', [
  ['what a person does not see is written down', 'node/screen.mjs', "return 'hidden' in o || o['aria-hidden'] === 'true' ||", "return 'hidden' in o ||"],
  ['the digits of a rolling number are text', 'node/screen.mjs', "const t = s.replace(ROLLING, ' ')", 'const t = s'],
  ['a program comes back empty as before', 'node/reader.mjs', 'const app = !full && !shape && words < SCREEN.few &&', 'const app = false &&'],
  ['nothing is cited as a source', 'node/compact.mjs', "(r.nothing ? NOTHING : '')", "''"],
  ['our own mark goes to the page', 'node/core.mjs', "if (channelOf(sp.get('from'))) sp.delete('from');", ''],
  ['the next page of another site counts', 'node/screen.mjs', '&& u.host === was.host &&', '&&'],
  ['the buttons of a page count as its text', 'node/readings.mjs', '|| r0.app ?', '?'],
]);
