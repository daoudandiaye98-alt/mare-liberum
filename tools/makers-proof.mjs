// Mare Liberum · proof of who makes it (node/makers.mjs), since 3.254
//   proven   the maker of an entry is read only from what was proven: a namespace of the registry, a scope of npm, an account, a domain that spoke for itself
//   first    who asks for a maker by name gets the maker's own entry before all who carry the name; a need in other words is answered as before
//   guarded  a name that only looks alike, another ending, a shared host and an entry nobody attested lift nobody
//   named    an entry called "mcp" says whose it is; "mcp server" beside a name asks for the kind
// Negative controls at the end. No network. node tools/makers-proof.mjs [--no-controls]
import assert from 'node:assert/strict';
import { writeFileSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { proof, finish, noNetwork, ROOT } from './omega-kit.mjs';
noNetwork(); const M = await import('../node/makers.mjs'), { createMem, hayOf, metaOf } = await import('../node/mem.mjs'), { search, normMcp } = await import('../node/core.mjs'), REG = 'urn:air:registry.modelcontextprotocol.io';
await proof('the maker is read from what was proven and from nothing else', () => {
  for (const [id, a, want] of [[`${REG}:com.stripe:mcp`, false, 'stripe'], [`${REG}:com.figma.mcp:mcp`, false, 'figma'], [`${REG}:io.github.github:github-mcp-server`, false, 'github'], [`${REG}:app.linear:linear`, false, 'linear'], ['urn:air:npmjs.com:package:shopify:dev-mcp', false, 'shopify'], ['urn:air:github.com:getsentry:sentry-mcp', false, 'getsentry'], ['urn:air:developers.cloudflare.com:mcp:mcp', true, 'cloudflare'],
    ['urn:air:stripe.com:mcp:x', false, ''], [`${REG}:xyz.stripe:mcp`, false, ''], [`${REG}:app.vercel.stripe:mcp`, false, ''], ['urn:air:stripe.workers.dev:mcp:x', true, ''], ['urn:air:npmjs.com:package:stripe-mcp', false, ''], ['urn:air:github.com:public-apis:stripe.com:stripe', false, ''], ['', false, ''], [null, true, '']]) assert.equal(M.makerOf(id, a), want, String(id));
  const f = M.makerFor(['stripe', 'jira']); assert.equal(f(`${REG}:com.stripe:mcp`), 'stripe'); assert.equal(f(`${REG}:com.atlassian:atlassian-mcp-server`), 'atlassian'); assert.equal(f(`${REG}:com.stripes:mcp`), ''); assert.equal(f(`${REG}:com.other:stripe-mcp`), ''); assert.equal(M.makerFor(['.*', '('])(`${REG}:com.stripe:mcp`), '', 'signs are no pattern');
});
await proof('an entry called "mcp" says whose it is; "mcp server" beside a name asks for the kind, alone it stays a question', () => {
  assert.equal(M.namedBy('mcp', `${REG}:com.stripe:mcp`), 'stripe mcp'); assert.equal(M.namedBy('Stripe Payments', `${REG}:com.stripe:mcp`), 'Stripe Payments'); assert.equal(M.namedBy('server', `${REG}:xyz.odd:server`), 'odd server'); assert.equal(normMcp({ server: { name: 'com.stripe/mcp', description: 'x', version: '1' } })?.display_name, 'stripe mcp');
  assert.deepEqual(M.kindAsked(['github', 'mcp', 'server']), { toks: ['github'], kind: 'mcp' }); assert.deepEqual(M.kindAsked(['mcp', 'server']), { toks: ['mcp', 'server'], kind: null }); assert.deepEqual(M.kindAsked(['web', 'server', 'logs']), { toks: ['web', 'server', 'logs'], kind: null }); assert.deepEqual(M.kindAsked(['mcp', 'logs', 'server']), { toks: ['logs', 'server'], kind: 'mcp' });
});
const row = (id, name, description, o = {}) => ({ id, display_name: name, type: 'application/mcp-server-card+json', kind: 'mcp', url: 'https://x.example.org/', publisher: id.split(':')[2], source: 'mcp-registry', attested_by: 'mcp-registry-namespace', quality: 0, tags: ['mcp', 'local'], description, endpoints: [{ transport: 'repository', url: 'https://x.example.org/r' }], ...o });
const ROWS = [...Array.from({ length: 40 }, (_, i) => row(`${REG}:${i % 2 ? 'ai' : 'io.github'}.fan${i}:stripe-mcp-server`, 'stripe mcp server', `A server for Stripe number ${i}`, { source: `s${i}` })), row(`${REG}:com.stripe:mcp`, 'stripe mcp', 'Payments, customers and products of Stripe'), row(`${REG}:io.github.stripe-official:pay`, 'Stripe Official', 'The official Stripe server'), row(`${REG}:xyz.stripe:pay`, 'Stripe', 'Stripe for everybody'),
  row(`${REG}:com.atlassian:atlassian-mcp-server`, 'Atlassian Rovo', 'Work with Jira issues and Confluence pages'), ...Array.from({ length: 12 }, (_, i) => row(`${REG}:io.github.dev${i}:jira`, 'jira mcp', `Jira tickets ${i}`, { source: `j${i}` })), row(`${REG}:io.github.maria:refunds`, 'refund-helper', 'Finds disputed stripe charges and prepares refunds for a shop'), row('urn:air:agent.example.org:agent:stripe', 'stripe', 'An agent called Stripe', { kind: 'agent', source: 'erc8004' })];
const dir = mkdtempSync(join(tmpdir(), 'mare-makers-')); process.on('exit', () => rmSync(dir, { recursive: true, force: true })); writeFileSync(join(dir, 'sea.tsv'), [...ROWS].sort((a, b) => (a.id < b.id ? -1 : 1)).map((r) => `${r.id}\t${metaOf(r)}\t${hayOf(r)}\t${JSON.stringify(r)}\n`).join('')); const db = createMem({ file: join(dir, 'sea.tsv'), base: 'https://m.test' }); await db.words.ready;
const ask = async (q, kind) => (await search(db, { query: { text: q, filter: kind ? { kind } : {} }, pageSize: 10, federation: 'none' }, 'https://m.test')).results.map((e) => e.identifier.replace(`${REG}:`, ''));
await proof('who asks for a maker gets the maker\'s own entry before forty who carry the name, with and without the kind; other names for a maker lead to him; a look-alike and another ending do not come first', async () => {
  for (const q of ['stripe mcp server', 'stripe', 'Stripe MCP']) for (const k of ['mcp', undefined]) { const r = await ask(q, k); assert.equal(r[0], 'com.stripe:mcp', `${q} ${k}: ${r[0]}`); } assert.equal((await ask('jira mcp server', 'mcp'))[0], 'com.atlassian:atlassian-mcp-server');
  assert.ok(!['xyz.stripe:pay', 'io.github.stripe-official:pay'].includes((await ask('stripe', 'mcp'))[0])); assert.equal((await ask('disputed stripe charges and refunds for a shop'))[0], 'io.github.maria:refunds', 'a need is answered by who does it, not by who has the name'); const r = await ask('stripe mcp'); assert.ok(r.indexOf('urn:air:agent.example.org:agent:stripe') < 0 || r.indexOf('urn:air:agent.example.org:agent:stripe') > 5, 'the kind that was asked for goes first');
  { const s = (await search(db, { query: { text: 'stripe' }, federation: 'none' }, 'https://m.test')).results; assert.ok(s.every((e) => e.score <= 100 && e.score >= 1)); assert.ok(!/official/i.test(JSON.stringify(s[0]))); }
  assert.match(JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')).scripts['proof:makers'] || '', /makers-proof/);
});
await finish('makers-proof.mjs', [
  ['any ending is the maker', 'node/makers.mjs', 'return ENDINGS.has(end) && ', 'return '],
  ['who sits on a shared host owns its name', 'node/makers.mjs', '!SHARED.has(`${name}.${end}`)', 'true'],
  ['a domain nobody spoke for counts', 'node/makers.mjs', "return attested ? ofHost(host) : '';", 'return ofHost(host);'],
  ['the maker is lifted nowhere', 'node/mem.mjs', 'HOME * atHome(', '0 * atHome('],
  ['his name in the text counts less than in a name', 'node/mem.mjs', 'his && best < 5 && his(t) ? 5 : best', 'best'],
  ['the words of the kind stay in the question', 'node/mem.mjs', 'const k0 = kindAsked(asked)', 'const k0 = { toks: asked, kind: null }'],
  ['more than a hundred points are shown', 'node/mem.mjs', 'Math.min(100, Math.round(h[0] / 10))', 'Math.round(h[0] / 10)'],
  ['other names of a maker are not known', 'node/makers.mjs', '|| (Object.hasOwn(KNOWN, tok) && KNOWN[tok].includes(maker))', ''],
  ['the names of nobody stay', 'node/core.mjs', 's.title || namedBy(nm,', 's.title || ((x) => x)(nm,'],
]);
