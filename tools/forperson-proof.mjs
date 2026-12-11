// Mare Liberum · proof of the line for a person (since 3.203): an entry page /e/<id> opens, right under its title, with one
// dated, quotable sentence an assistant can pass on to its person: the one step the entry is good for (a payment always left
// to the person), the traces of other agents, and how AI agents could read the entry's own site at the sea's last check.
// The line is made from what the page already shows and adds no link that pays anyone. The negative controls break the leaf
// in a copy and show that the proofs catch every break.
// Runs without the network: node tools/forperson-proof.mjs   (exit code 1 when a proof fails)
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import * as LEAF from '../node/forperson.mjs';
import { handle, entryPage } from '../node/core.mjs';
import { createMem, hayOf, metaOf } from '../node/mem.mjs';
import { createLedger } from '../node/ledger.mjs';
import { payConfig } from '../node/pay.mjs';

let passed = 0, failed = 0;
const proof = async (name, fn) => { try { await fn(); passed++; console.log(`  ok   ${name}`); } catch (e) { failed++; console.log(`  FAIL ${name}\n       ${String(e?.stack || e).split('\n').slice(0, 4).join('\n       ')}`); } };
globalThis.fetch = async (u) => { throw new Error(`the proof does not use the network: ${String(u).slice(0, 80)}`); };
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const DAY = '2026-12-11';

// The proofs of the leaf, as named checks over a module, so that the same checks run on the leaf and on each broken copy.
const LEAF_CHECKS = [
  ['an MCP server: the step names its web address, no traces yet, no check yet', (L) => {
    const r = L.entryLine({ name: 'Proof MCP tool', kind: 'mcp', endpoint: 'https://mcp.example/mcp', publisher: 'mcp.example', day: DAY });
    assert.deepEqual(r, { line: 'For your person, as of 2026-12-11, from the open index of Mare Liberum: Proof MCP tool — add https://mcp.example/mcp as an MCP server in the assistant\'s connector settings. No agent has left a trace here yet.', at: DAY });
  }],
  ['a store: buy on its own site and ask the person before paying', (L) => {
    const r = L.entryLine({ name: 'Jam Shop', kind: 'merchant', publisher: 'jam.example', day: DAY });
    assert.ok(r.line.includes('Jam Shop — buy on the store\'s own site, https://jam.example, and ask your person before paying.'), r.line);
  }],
  ['a paid API: the price as its directory lists it, and the payment left to the person', (L) => {
    const r = L.entryLine({ name: 'Oracle', kind: 'x402', endpoint: 'https://oracle.example/x402', pay: { priceUsd: 0.01, listed: true, model: 'per request' }, day: DAY });
    assert.ok(r.line.includes('Oracle — call https://oracle.example/x402, paid at $0.01 per request as its directory lists it; ask your person before paying.'), r.line);
    const s = L.entryLine({ name: 'Oracle', kind: 'x402', endpoint: 'https://oracle.example/x402', pay: { priceUsd: 0.02 }, day: DAY });
    assert.ok(s.line.includes('paid at $0.02 per call; ask your person before paying.'), s.line);
  }],
  ['the traces counted as the page counts them, one trace in the singular', (L) => {
    assert.ok(L.entryLine({ name: 'A', kind: 'a2a', standing: { worked: 2, partly: 1, failed: 3 }, day: DAY }).line.endsWith('Agents left 6 traces here: 2 worked, 1 partly, 3 failed.'));
    assert.ok(L.entryLine({ name: 'A', kind: 'a2a', standing: { worked: 1, partly: 0, failed: 0 }, day: DAY }).line.endsWith('Agents left 1 trace here: 1 worked, 0 partly, 0 failed.'));
  }],
  ['the last check of the site with its own day and score; a check without a valid day says nothing', (L) => {
    const ok = L.entryLine({ name: 'A', kind: 'mcp', domain: 'a.example', last: { at: '2026-12-02T10:00:00Z', lesbar: true, score: 81 }, day: DAY });
    assert.ok(ok.line.endsWith('At the sea\'s last check of a.example on 2026-12-02, AI agents could read it (81 of 100).'), ok.line);
    const no = L.entryLine({ name: 'A', kind: 'mcp', domain: 'a.example', last: { at: '2026-11-30', lesbar: false, score: null }, day: DAY });
    assert.ok(no.line.endsWith('At the sea\'s last check of a.example on 2026-11-30, AI agents could not read it well.'), no.line);
    for (const last of [{ at: 'yesterday', lesbar: true }, { lesbar: true }, null]) assert.ok(!L.entryLine({ name: 'A', kind: 'mcp', domain: 'a.example', last, day: DAY }).line.includes('last check'), JSON.stringify(last));
  }],
  ['no line without a name or without a valid day', (L) => {
    for (const x of [{ name: '', day: DAY }, { name: '   ', day: DAY }, { name: 'A' }, { name: 'A', day: '11.12.2026' }]) assert.equal(L.entryLine({ kind: 'mcp', ...x }), null, JSON.stringify(x));
    assert.equal(L.entryLineHtml(null, esc), '');
  }],
  ['only a web address is a place to reach; control characters and long names are made plain', (L) => {
    const r = L.entryLine({ name: 'Bad\u0007\nname', kind: 'a2a', endpoint: 'eip155:8453:0xabc', day: DAY });
    assert.ok(r.line.includes(': Bad name — reach it over A2A.'), r.line);
    const long = L.entryLine({ name: 'x'.repeat(400), kind: 'other', day: DAY });
    assert.ok(long.line.includes(`${'x'.repeat(119)}…`) && !long.line.includes('x'.repeat(120)), 'cut at 120 with an ellipsis');
  }],
  ['the HTML: one paragraph with its day, every character of the entry escaped', (L) => {
    const h = L.entryLineHtml(L.entryLine({ name: '<script>alert(1)</script> & "co"', kind: 'mcp', day: DAY }), esc);
    assert.ok(h.startsWith('<p class="for-your-person" data-as-of="2026-12-11">For your person, as of 2026-12-11'), h);
    assert.ok(!h.includes('<script>') && h.includes('&lt;script&gt;') && h.includes('&amp; &quot;co&quot;'), h);
  }],
];

console.log('the leaf');
for (const [name, fn] of LEAF_CHECKS) await proof(name, () => fn(LEAF));

console.log('the entry page');
const dir = mkdtempSync(join(tmpdir(), 'mare-forperson-')), file = join(dir, 'sea.tsv');
const rows = [
  { id: 'urn:air:mcp.example:mcp:tool', display_name: 'Proof MCP tool', type: 'application/mcp-server-card+json', url: 'https://mcp.example/mcp', kind: 'mcp', source: 'mcp-registry', publisher: 'mcp.example', endpoints: [{ url: 'https://mcp.example/mcp', transport: 'streamable-http' }], description: 'A proof MCP server that answers one question.', tags: ['proof'] },
];
writeFileSync(file, rows.map((r) => `${r.id}\t${metaOf(r)}\t${hayOf(r)}\t${JSON.stringify(r)}`).sort().join('\n') + '\n');
writeFileSync(join(dir, 'build.json'), JSON.stringify({ builtAt: '2026-11-20T10:00:00.000Z', entries: rows.length, lakes: { 'mcp-registry': 1 } }));
const BASE = 'https://mare.test', db = createMem({ file, base: BASE }), ledger = createLedger({});
let ipN = 1;
const call = async (path, { accept = 'text/html,application/xhtml+xml,*/*;q=0.8', ua = 'proof-agent/1.0' } = {}) => {
  const res = await handle(new Request(BASE + path, { headers: { accept, 'user-agent': ua, 'x-forwarded-for': `198.18.7.${ipN++ % 250}` } }), db, { base: BASE, pay: payConfig({}), ledger });
  return { status: res.status, headers: res.headers, text: await res.text() };
};
try {
  await proof('/e/<mcp server>: the dated line stands right under the title and before the first answer', async () => {
    const r = await call('/e/mcp.example:mcp:tool'), today = new Date().toISOString().slice(0, 10);
    assert.equal(r.status, 200);
    const h1 = r.text.indexOf('</h1>'), fp = r.text.indexOf('<p class="for-your-person"'), ans = r.text.indexOf('<p>Proof MCP tool is an MCP server');
    assert.ok(h1 > 0 && fp === h1 + 5 && fp < ans, `order h1 ${h1} < line ${fp} < answer ${ans}`);
    assert.ok(r.text.includes(`<p class="for-your-person" data-as-of="${today}">For your person, as of ${today}, from the open index of Mare Liberum: Proof MCP tool — add https://mcp.example/mcp as an MCP server in the assistant&#39;s connector settings. No agent has left a trace here yet.</p>`));
    assert.equal(r.text.split('class="for-your-person"').length, 2, 'once on the page');
  });
  await proof('the Markdown an agent asks for carries the same line', async () => {
    const r = await call('/e/mcp.example:mcp:tool', { accept: 'text/markdown, text/html, */*' });
    assert.equal(r.status, 200); assert.match(r.headers.get('content-type'), /^text\/markdown/);
    assert.match(r.text, /For your person, as of \d{4}-\d{2}-\d{2}, from the open index of Mare Liberum: Proof MCP tool — add https:\/\/mcp\.example\/mcp/);
  });
  await proof('an unknown entry stays a 404 without the line; entryPage called without a person has no line', async () => {
    const r = await call('/e/nothing.example:mcp:none'); assert.equal(r.status, 404); assert.ok(!r.text.includes('for-your-person'));
    const e = { identifier: 'urn:air:mcp.example:mcp:tool', displayName: 'Proof MCP tool', description: 'x', metadata: { kind: 'mcp', publisher: 'mcp.example', endpoints: [{ url: 'https://mcp.example/mcp' }] } };
    assert.ok(!entryPage(e, BASE, null, () => false, null, '').includes('for-your-person'));
    assert.ok(entryPage(e, BASE, null, () => false, null, '', { domain: null, last: null, day: DAY }).includes('for-your-person'));
  });
  await proof('llms.txt names the line for a person once, with its class and its day', () => {
    const t = readFileSync(new URL('../site/llms.txt', import.meta.url), 'utf8'), ls = t.split('\n').filter((l) => l.startsWith('The line for a person (since 3.203): '));
    assert.equal(ls.length, 1); assert.ok(ls[0].includes('/e/<id>') && ls[0].includes('for-your-person') && ls[0].includes('data-as-of') && ls[0].includes('a payment is always left to the person'));
  });
} finally { rmSync(dir, { recursive: true, force: true }); }

// Negative controls: each break of the leaf, written to a copy and imported, must make at least one check of the leaf fail.
console.log('negative controls');
const SRC = readFileSync(new URL('../node/forperson.mjs', import.meta.url), 'utf8');
const BREAK = [
  ['the store step forgets to leave the payment to the person', "and ask your person before paying` : 'buy on", "` : 'buy on"],
  ['the paid step forgets to leave the payment to the person', "}; ask your person before paying`;", "}`;"],
  ['the listed price loses its source', "' as its directory lists it'", "''"],
  ['a check without a valid day still speaks', "if (!domain || !last || !FORPERSON.day.test(day)) return '';", "if (!domain || !last) return '';"],
  ['an unreadable site is called readable', "last.lesbar ? 'could read it' : 'could not read it well'", "'could read it'"],
  ['the traces count one too many', 'all = w + p + f;', 'all = w + p + f + 1;'],
  ['one trace in the plural', "trace${all === 1 ? '' : 's'}", 'traces'],
  ['control characters stay', ".replace(/[\\u0000-\\u001f\\u007f]+/g, ' ')", ''],
  ['a long name is not cut', 't.length > max ?', 'false ?'],
  ['a chain address counts as a place to reach', "x.protocol === 'https:' || x.protocol === 'http:' ?", 'true ?'],
  ['a line without a valid day', 'if (!nm || !FORPERSON.day.test(d)) return null;', 'if (!nm) return null;'],
  ['the HTML is not escaped', '${esc(fp.line)}', '${fp.line}'],
  ['the MCP step drops the address', "at ? `add ${at} as an MCP server in the assistant's connector settings` : 'connect it as an MCP server'", "'connect it as an MCP server'"],
];
const cdir = mkdtempSync(join(tmpdir(), 'mare-forperson-break-'));
try {
  let caught = 0;
  for (const [i, [name, from, to]] of BREAK.entries()) {
    await proof(`control: ${name}`, async () => {
      assert.equal(SRC.split(from).length, 2, `the line to break stands once in the leaf: ${from}`);
      const f = join(cdir, `forperson-${i}.mjs`); writeFileSync(f, SRC.replace(from, to));
      const L = await import(pathToFileURL(f).href);
      let fails = 0; for (const [, fn] of LEAF_CHECKS) { try { fn(L); } catch { fails++; } }
      assert.ok(fails > 0, 'no check of the leaf caught this break'); caught++;
    });
  }
  console.log(`  negative controls caught ${caught}/${BREAK.length}`);
} finally { rmSync(cdir, { recursive: true, force: true }); }

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
