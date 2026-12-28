// Proof of the question that goes over the whole of a long page (since 3.260; node/longpage.mjs, node/reader.mjs, node/lens.mjs).
//   store   the whole text stays an hour, beside the reader's copy, within a fixed size; a short page is not kept twice
//   door    /read?mode=focused, evidence_only and structured find what stands behind the first 60,000 characters; the plain answer is as long as before; what was not searched is said
//   again   a copy whose whole is gone is read anew when a question is asked, and not when the page is asked plainly
// Runs without the network: node tools/longpage-proof.mjs   (exit code 1 when a proof or a control fails)
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { proof, say, finish, noNetwork, nodeOf } from './omega-kit.mjs';
createRequire(import.meta.url)('node:dns').promises.lookup = async () => [{ address: '93.184.216.34', family: 4 }];
const { createLong, modeOf, cutLong, long, LONG } = await import('../node/longpage.mjs');
// a manual of 150 chapters, 200,000 characters; the answer stands in chapter 140, a word of the question in every chapter
const chapter = (i) => `<h2>${i}. The valve of ship ${i}</h2><p>${`The valve of ship ${i} is painted in colour number ${i} and is cleaned by the crew of watch ${i % 7} before the ship leaves the harbour. `.repeat(9)}</p>${i === 140 ? '<h3>Pressure of the relief valve</h3><p>The relief valve opens at a pressure of 47 bar. It must not be opened by hand while the boiler is lit.</p>' : ''}`;
const page = (title, n) => `<!doctype html><html lang="en"><head><title>${title}</title></head><body><main><h1>${title}</h1>${Array.from({ length: n }, (_, i) => chapter(i + 1)).join('\n')}</main></body></html>`;
const S = { '/manual': page('The manual of the valves', 150), '/short': page('A short manual', 5), '/silent': page('Another manual of the valves', 120) }, asked = {};
noNetwork(async (u) => { const p = new URL(String(u)).pathname; asked[p] = (asked[p] || 0) + 1; return S[p] ? new Response(S[p], { headers: { 'content-type': 'text/html; charset=utf-8' } }) : new Response('User-agent: *\nAllow: /\n', { status: /robots/.test(p) ? 200 : 404, headers: { 'content-type': 'text/plain' } }); });
const M = 'https://manual.example.org', Q = 'at which pressure does the relief valve open', q = encodeURIComponent(Q);

say('store');
await proof('a long text stays an hour, a short one is not kept, the oldest goes first when the place is full, and nothing is longer than the most', () => {
  let t = 1e12; const l = createLong({ clock: () => t }); assert.equal(l.keep('a', 'x'.repeat(LONG.over)), false); assert.equal(l.get('a'), null); assert.equal(l.keep('a', 'x'.repeat(LONG.over + 1)), true); assert.equal(l.get('a').length, LONG.over + 1); t += LONG.ms + 1; assert.equal(l.get('a'), null); assert.equal(l.chars, 0);
  for (let i = 0; i < 30; i++) l.keep(`p${i}`, 'y'.repeat(1_600_000)); assert.ok(l.chars <= LONG.all && l.size === 8, `${l.size} pages, ${l.chars}`); assert.equal(l.get('p0'), null); assert.equal(l.get('p29').length, LONG.most); l.keep('p29', 'short'); assert.equal(l.get('p29'), null, 'a page that became short leaves its old text behind'); for (let i = 0; i < 60; i++) l.keep(`s${i}`, 'z'.repeat(70_000)); assert.equal(l.size, LONG.pages);
});

say('door');
const sea = await nodeOf();
await proof('the passage behind the first 60,000 characters is found, with the sentence that limits it; the answer says how much was searched', async () => {
  const f = await sea.ask(`/read?url=${M}/manual&mode=focused&tokens=600&q=${q}`); assert.equal(f.s, 200); assert.match(f.j.markdown, /47 bar/); assert.match(f.j.markdown, /must not be opened by hand/); assert.ok(f.j.tokens < 2000 && f.j.tokens_of_page > 40_000, `${f.j.tokens} of ${f.j.tokens_of_page}`); assert.match(f.j.searched, /^all \d{3},\d{3} characters/);
  const t = await sea.ask(`/read?url=${M}/manual&mode=focused&tokens=600&q=${q}`, { accept: 'text/markdown' }); assert.match(t.x, /Searched: all \d{3},\d{3} characters of the page\. mode=full gives its beginning/); assert.match(t.x, /47 bar/);
  const e = await sea.ask(`/read?url=${M}/manual&mode=evidence_only&q=${q}`); assert.match(e.j.evidence[0].quote, /47 bar/); const s = await sea.ask(`/read?url=${M}/manual&mode=structured`); assert.ok(s.j.outline.some((h) => /^140\./.test(h.text)), 'the outline ends before the page does');
});
await proof('the plain answer is as long as before and carries nothing of the whole', async () => { const p = await sea.ask(`/read?url=${M}/manual`); assert.equal(p.j.markdown.length, 60_000); assert.equal(p.j.truncated, true); assert.equal(p.j.whole, undefined); assert.doesNotMatch(p.x, /47 bar/); assert.ok(p.x.length < 75_000); });
await proof('a short page is answered as before, without a word about what was searched', async () => { const s = await sea.ask(`/read?url=${M}/short&mode=focused&q=${encodeURIComponent('colour of the valve of ship 3')}`); assert.equal(s.s, 200); assert.equal(s.j.searched, undefined); });
await proof('nothing fits: the beginning of the page, and it says that all of it was searched', async () => { const s = await sea.ask(`/read?url=${M}/silent&mode=focused&q=${encodeURIComponent('kangaroo breeding licence')}`); assert.equal(s.j.mode, 'full'); assert.equal(s.j.markdown.length, 60_000); assert.match(s.j.searched, /^all \d+,\d+ characters; no passage fits/); });

await proof('research quotes a sentence from behind the first 60,000 characters, says how long the page is that it read, and goes on when the helper fails', async () => {
  const { researchOf } = await import('../node/research.mjs'), { forQuestions } = await import('../node/longpage.mjs'), rows = [{ url: `${M}/manual`, title: 'The manual of the valves', content: 'relief valve pressure' }], base = { question: 'At which pressure does the relief valve open?', search: async () => ({ rows }), read: async (u) => ({ ...(await sea.ask(`/read?url=${u}`)).j, url: u, final: u }) };
  const w = await researchOf({ ...base, whole: forQuestions }), o = await researchOf(base), b = await researchOf({ ...base, whole: async () => { throw new Error('ESLOW'); } }); assert.match(JSON.stringify(w.answers), /47 bar/); assert.doesNotMatch(JSON.stringify(o.answers), /47 bar/); assert.doesNotMatch(JSON.stringify(b.answers), /47 bar/); assert.equal(w.pages.read[0].tokens, o.pages.read[0].tokens); assert.equal(b.pages.read.length, 1);
});

await proof('(since 3.268) read_page over MCP takes mode with q: only the passages that answer, with the tokens of the page beside them; without q or mode the page as before; a long page read with a question says that there is a shorter way, a short one does not; no list of tools grew', async () => {
  const call = async (door, args) => (await sea.ask(door, { method: 'POST', accept: 'application/json, text/event-stream', body: { jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'read_page', arguments: args } } })).j.result;
  const f = (await call('/mcp', { url: `${M}/manual`, q: Q, mode: 'focused' })).structuredContent; assert.equal(f.mode, 'focused'); assert.match(f.markdown, /47 bar/); assert.match(f.markdown, /must not be opened by hand/); assert.ok(f.tokens < f.tokens_of_page / 10, `${f.tokens} of ${f.tokens_of_page}`);
  const l = await call('/mcp/lean', { url: `${M}/manual`, q: Q, mode: 'focused' }); assert.match(l.content[0].text, /Cut to the question: [\d,]+ of [\d,]+ tokens/); assert.match(l.content[0].text, /47 bar/); assert.ok(l.content[0].text.length < 9000);
  for (const args of [{ url: `${M}/short`, q: Q }, { url: `${M}/short`, mode: 'focused' }, { url: `${M}/short`, q: Q, mode: 'full' }, { url: `${M}/short`, q: Q, mode: 'nonsense' }]) { const s = (await call('/mcp', args)).structuredContent; assert.equal(s.mode, undefined, JSON.stringify(args)); assert.match(s.markdown, /valve of ship 5/); }
  const w = (await call('/mcp', { url: `${M}/manual`, q: Q })).structuredContent; assert.match(w.shorter, /^This page is about [\d,]+ tokens\. The same call with "mode": "focused" gives only the passages that answer q\.$/); assert.match((await call('/mcp/lean', { url: `${M}/manual`, q: Q })).content[0].text, /"mode": "focused" gives only the passages that answer q\.$/);
  for (const [door, args] of [['/mcp', { url: `${M}/manual` }], ['/mcp', { url: `${M}/short`, q: Q }], ['/mcp/app', { url: `${M}/manual`, q: Q }]]) assert.equal((await call(door, args)).structuredContent.shorter, undefined, `${door} ${JSON.stringify(args)}`);
  for (const door of ['/mcp', '/mcp/lean', '/mcp/app']) assert.ok(!JSON.stringify((await sea.ask(door, { method: 'POST', accept: 'application/json, text/event-stream', body: { jsonrpc: '2.0', id: 2, method: 'tools/list' } })).j.result.tools.find((t) => t.name === 'read_page')).includes('mode'), door);
});

say('again');
await proof('the whole is gone: a question reads the page again, a plain read does not', async () => { const n = asked['/manual']; assert.equal(n, 1, `read ${n} times for five answers`); long.keep(`${M}/manual`, ''); await sea.ask(`/read?url=${M}/manual`); assert.equal(asked['/manual'], 1); const f = await sea.ask(`/read?url=${M}/manual&mode=focused&q=${q}`); assert.match(f.j.markdown, /47 bar/); assert.equal(asked['/manual'], 2); });
await proof('no helper, no whole, a PDF: the first part is searched and the answer says so', async () => {
  const r = { truncated: true, url: 'https://x.example/', final: 'https://x.example/', title: 'T', markdown: `# T\n\n${'The valve is red and heavy. '.repeat(400)}\n\n## Pressure\n\nThe relief valve opens at 12 bar.` }, o = { mode: 'focused', q: Q }, l = createLong();
  assert.match((await modeOf(r, o, { store: l })).searched, /^the first 60,000 characters of the page: the rest was not kept/); assert.match((await modeOf({ ...r, type: 'application/pdf' }, o, { store: l })).searched, /no more of a PDF/); l.keep(r.url, `${r.markdown}${'\n\nMore.'.repeat(9000)}`); assert.match((await modeOf(r, o, { store: l, run: async () => { throw new Error('ESLOW'); } })).searched, /too long to be searched whole in time/); const c = await cutLong(r, Q, { store: l }); assert.match(c, /^\(Cut to the question: \d+ of \d+ tokens, from all [\d,]+ characters of the page\./); assert.match(c, /12 bar/);
});

await finish('longpage-proof.mjs', [
  ['read_page over MCP sends the whole page to a question', 'node/core.mjs', "READ_MODES.includes(a?.mode);\n", 'false;\n'],
  ['a long page says nothing about the shorter way', 'node/core.mjs', '.length > 12_000 ?', '.length > 1e9 ?'],
  ['only the beginning is searched', 'node/longpage.mjs', 'const text = store.get(r.final || r.url)', 'const text = null'],
  ['the reader keeps nothing of a long page', 'node/reader.mjs', 'if (whole && !o?.shape) long.keep(', 'if (false) long.keep('],
  ['the store grows without end', 'node/longpage.mjs', 'while (at.size > LONG.pages || sum > LONG.all) drop(at.keys().next().value);', ''],
  ['the whole goes out with every answer', 'node/reader.mjs', 'const { whole, ...r } = await readRaw(raw, o);', 'const r = await readRaw(raw, o), { whole } = r;'],
  ['research reads the beginning alone', 'node/research.mjs', 'md: more || String(r.markdown)', 'md: String(r.markdown)'],
  ['a copy without its whole is good enough', 'node/lens.mjs', 'a.whole === true && hit0?.truncated', 'false && hit0?.truncated'],
]);
