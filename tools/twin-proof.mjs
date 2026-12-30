// Proof of the page a maker writes for programs (since 3.283; node/twin.mjs).
//   node tools/twin-proof.mjs                → the proofs, then the negative controls
//   node tools/twin-proof.mjs --no-controls
// No network and no money.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { proof, finish, noNetwork, nodeOf, ROOT } from './omega-kit.mjs';
createRequire(import.meta.url)('node:dns').promises.lookup = async () => [{ address: '93.184.216.34', family: 4 }];
const { twinOf, plainOf, createTwins } = await import('../node/twin.mjs');

await proof('each maker by his own way: the address of the Markdown page and back to the one a person opens', () => {
  for (const [u, t, back = u] of [
    ['https://cloud.google.com/bigquery/quotas', 'https://docs.cloud.google.com/bigquery/quotas.md.txt', 'https://docs.cloud.google.com/bigquery/quotas'], ['https://firebase.google.com/docs/firestore/quotas', 'https://firebase.google.com/docs/firestore/quotas.md.txt'], ['https://docs.aws.amazon.com/lambda/latest/dg/gettingstarted-limits.html', 'https://docs.aws.amazon.com/lambda/latest/dg/gettingstarted-limits.md'],
    ['https://docs.github.com/en/actions/reference/limits', 'https://docs.github.com/api/article/body?pathname=/en/actions/reference/limits'], ['https://developers.cloudflare.com/workers/platform/limits/', 'https://developers.cloudflare.com/workers/platform/limits/index.md'], ['https://redis.io/docs/latest/commands/set/', 'https://redis.io/docs/latest/commands/set/index.html.md'], ['https://docs.stripe.com/webhooks', 'https://docs.stripe.com/webhooks.md'], ['https://react.dev/reference/react/useState', 'https://react.dev/reference/react/useState.md'], ['https://core.telegram.org/bots/api', 'https://core.telegram.org/bots/api.md'],
  ]) { assert.equal(twinOf(u), t, u); assert.equal(plainOf(t), back, t); }
  for (const u of ['https://example.com/docs/a', 'https://docs.stripe.com/webhooks.md', 'http://docs.stripe.com/webhooks', 'https://docs.stripe.com/', 'https://docs.stripe.com/a?b=c', 'https://cloud.google.com/blog/x', 'https://cloud.google.com/run/pricing', 'https://supabase.com/pricing', 'https://vercel.com/blog/a', 'https://user@docs.stripe.com/x', 'https://docs.stripe.com:8443/x', 'nonsense', null]) assert.equal(twinOf(u), null, String(u)); for (const u of ['https://example.com/a.md', 'https://docs.stripe.com/webhooks', null, '']) assert.equal(plainOf(u), u); assert.equal(twinOf('https://docs.github.com/en/a?x=1'), null); assert.equal(twinOf(`https://docs.stripe.com/${'a'.repeat(400)}`), null);
});
const page = { url: 'https://docs.stripe.com/webhooks', final: 'https://docs.stripe.com/webhooks', markdown: 'the page for people '.repeat(40), title: 'P' }, md = { url: 'x', markdown: `---\ntitle: Receive events\n---\n# Receive events\n${'Stripe tries for up to three days. '.repeat(20)}`, title: '' };
const make = (answer, o = {}) => { const asked = []; let t = 1e12; const T = createTwins({ now: () => t, firstMs: 60, read: async (u) => { asked.push(u); return /\.md$/.test(u) ? answer(u) : { ...page, url: u, final: u }; }, ...o }); return { T, asked, wait: (ms) => { t += ms; } }; };
await proof('the Markdown page is read first and names the page for people, with its own title; without one, with a web page in its place, too short, blocked or too slow the page itself is read', async () => {
  const a = make(() => md), r = await a.T.read(page.url, {}); assert.deepEqual([r.url, r.final, r.title, r.twin], [page.url, page.url, 'Receive events', `${page.url}.md`]); assert.match(r.markdown, /three days/); assert.deepEqual(a.asked, [`${page.url}.md`], 'one reading'); assert.equal((await a.T.read('https://example.com/x', {})).final, 'https://example.com/x');
  for (const [say, f] of [['none', () => null], ['an error', () => ({ error: { code: 'X' }, markdown: md.markdown })], ['a web page', () => ({ markdown: `<!doctype html>${'x'.repeat(900)}` })], ['a line', () => ({ markdown: '404 Not Found: no markdown version exists at this URL.' })], ['blocked', () => ({ blocked: true, markdown: md.markdown })], ['slow', () => new Promise((ok) => { setTimeout(() => ok(md), 400); })], ['a throw', () => { throw new Error('x'); }]]) { const b = make(f), t0 = Date.now(), x = await b.T.read(page.url, {}); assert.equal(x.markdown, page.markdown, say); assert.equal(x.twin, undefined); assert.ok(Date.now() - t0 < 300, say); }
});
await proof('a maker whose Markdown pages failed three times is asked for the page itself for an hour, and one that answers again is trusted again', async () => {
  let ok = false; const a = make(() => (ok ? md : null)); for (let i = 0; i < 3; i++) await a.T.read(page.url, {}); assert.equal(a.asked.length, 6); await a.T.read(page.url, {}); assert.equal(a.asked.length, 7, 'straight to the page'); a.wait(3601e3); ok = true; assert.equal((await a.T.read(page.url, {})).title, 'Receive events'); ok = false; await a.T.read(page.url, {}); ok = true; assert.equal((await a.T.read(page.url, {})).title, 'Receive events', 'one failure is none');
});
await proof('on the whole node the passage of a handbook comes from the Markdown page, and the address given is the one a person can open', async () => {
  const seen = []; noNetwork(async (u) => { const s = String(u); seen.push(s); if (/robots\.txt$/.test(s)) return new Response('User-agent: *\nAllow: /', { status: 200, headers: { 'content-type': 'text/plain' } }); if (s === 'https://docs.stripe.com/webhooks.md') return new Response(`# Webhooks\n\n${'Words about events. '.repeat(30)}\n\nIn live mode an event is tried again for up to three days.\n`, { status: 200, headers: { 'content-type': 'text/markdown; charset=utf-8' } }); if (s === 'https://docs.stripe.com/webhooks') return new Response('<html><body><main>nothing here</main></body></html>', { status: 200, headers: { 'content-type': 'text/html' } }); return null; });
  const { ask } = await nodeOf({ cfg: { handbookGet: async (u) => ({ status: 200, text: `# Stripe\n\n${['Webhooks', 'Refunds', 'Payouts', 'Disputes', 'Prices', 'Taxes', 'Links', 'Radar', 'Terminal'].map((n) => `- [${n}](https://docs.stripe.com/${n.toLowerCase()}): ${n === 'Webhooks' ? 'how long a webhook is tried again in live mode' : 'other'}`).join('\n')}\n`, url: u }) } }), r = await ask('/handbooks?q=how+long+does+stripe+try+a+webhook+again+in+live+mode'); assert.match(r.j.passage?.text || '', /three days/, r.x.slice(0, 600)); assert.ok(seen.includes('https://docs.stripe.com/webhooks.md')); assert.ok(!/webhooks\.md/.test(r.j.passage.url || r.j.pages[0].url), JSON.stringify(r.j.passage).slice(0, 300)); assert.equal(JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')).scripts['proof:twin'], 'node tools/twin-proof.mjs');
});

await finish('twin-proof.mjs', [
  ['the Markdown page is never read', 'node/twin.mjs', 'const t = twinOf(u); if (!t) return read(u, ctx);', 'const t = null; if (!t) return read(u, ctx);'],
  ['a web page in its place is taken', 'node/twin.mjs', '&& !/^\\s*<(?:!doctype|html)/i.test(md)', ''],
  ['one line that says there is none is taken', 'node/twin.mjs', 'md.length >= least', 'md.length > 0'],
  ['a slow one holds everybody up', 'node/twin.mjs', 'await inTime(read(t, ctx), firstMs)', 'await read(t, ctx).catch(() => null)'],
  ['a maker without them is asked every time', 'node/twin.mjs', 'if (b && b.n >= most && now() - b.at < restMs) return read(u, ctx);', ''],
  ['the address for programs is handed to people', 'node/twin.mjs', 'final: plainOf(t)', 'final: t'],
  ['a page of prices is looked for among the documents', 'node/twin.mjs', "if (!p || (PART[h] && !PART[h].test(`${p}/`))) return null;", 'if (!p) return null;'],
  ['the brain reads the page itself', 'node/core.mjs', "const passageOf = async (db, cfg, base, u, q, tokens) => { const r = await twinsOf(db, cfg, base).read(u,", "const passageOf = async (db, cfg, base, u, q, tokens) => { const r = await seaOf(db, cfg, base).read({ url: u, whole: true },"],
]);
