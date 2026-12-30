// Mare Liberum · proof of what agents found that were paid a cent to look (29 December 2026, mareliberum.dev/swarm/r/r8m5d5v9rjd9rubjko3lzqh5l8y), since 30 December 2026
//   standard  a question about an RFC is answered with the section itself, from the address of the RFC Editor, and never with the small print of our own door (node/sonarjudge.mjs)
//   heading   a heading the question says in full stands before one that shares a word of it with a longer text (node/rfcdoor.mjs)
//   plan      who asks for one plan gets the number of that plan as the value, and nobody gets a number the row does not say (node/limits.mjs)
// Another thing they found, a check that looked for the first "100" of a page, is held by tools/servicelimits-proof.mjs. Negative controls at the end. No network. node tools/lookedat-proof.mjs [--no-controls]
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { proof, say, finish, noNetwork, nodeOf, ROOT } from './omega-kit.mjs';
noNetwork(() => null);
const { judge } = await import('../node/sonarjudge.mjs'), { rankSections, askWords, rfcText } = await import('../node/rfcdoor.mjs'), { besideOf } = await import('../node/beside.mjs'), base = 'https://mare.test';
const S = (n, title, text) => ({ n, title, text }), SIX = [S('3', '428 Precondition Required', 'The 428 status code indicates that the origin server requires the request to be conditional.\n\nIts typical use is to avoid the "lost update" problem.'), S('4', '429 Too Many Requests', 'The 429 status code indicates that the user has sent too many\nrequests in a given amount of time ("rate limiting").\n\nThe response representations SHOULD include details explaining the\ncondition, and MAY include a Retry-After header indicating how long to\nwait before making a new request.'), S('5', '431 Request Header Fields Too Large', 'The 431 status code indicates that the server is unwilling to process\nthe request because its header fields are too large. The request MAY\nbe resubmitted after reducing the size of the request header fields.\n\nIt can be used both when the set of request header fields in total is\ntoo large, and when a single header field is at fault. The request, the many requests and the number of requests are named here again.'), S('7.2', '429 Too Many Requests', 'When a server is under attack or just receiving a very large number of requests from a single party, responding to each with a 429 status code will consume resources.')];
const door = (s, more = {}) => rfcText({ found: true, rfc: 6585, title: 'Additional HTTP Status Codes', section: s.n, heading: s.title, text: s.text, source: `https://www.rfc-editor.org/rfc/rfc6585.html#section-${s.n}`, date: 'April 2012', also: ['5 431 Request Header Fields Too Large', '6 511 Network Authentication Required'], ...more }, base), at = `${base}/rfc/6585?q=too+many+requests`, Q = 'Which HTTP status code does RFC 6585 define for too many requests?';

say('heading');
await proof('of two sections the one whose heading the question says in full comes first', () => { const l = rankSections(SIX, askWords(Q, 6585), Q); assert.equal(l[0].s.n, '4'); assert.equal(rankSections(SIX, askWords('request header fields too large', 6585), 'request header fields too large')[0].s.n, '5'); assert.equal(rankSections(SIX, askWords('lost update', 6585), 'lost update')[0].s.n, '3', 'words of the text still find theirs'); });

say('standard');
await proof('the answer is the section: its heading and the paragraph that holds the words, from the address of the RFC Editor, whatever kind of question it is', () => {
  for (const kind of ['docs.term', 'other', 'entity.about', 'entity.fact']) { const r = judge(kind, Q, door(SIX[1]), { endpoint: at }); assert.equal(r.stage, 'verified', kind); assert.equal(r.line, '429 Too Many Requests: The 429 status code indicates that the user has sent too many requests in a given amount of time ("rate limiting").'); assert.equal(r.source, 'https://www.rfc-editor.org/rfc/rfc6585.html#section-4'); }
  assert.match(judge('docs.term', 'how long to wait before making a new request, RFC 6585', door(SIX[1]), { endpoint: at }).line, /MAY include a Retry-After header/, 'the paragraph that holds the words, not always the first'); const b = besideOf({ task: Q, got: { text: door(SIX[1]), found: judge('docs.term', Q, door(SIX[1]), { endpoint: at }).line, stage: 'verified', source: 'https://www.rfc-editor.org/rfc/rfc6585.html#section-4', at: 'x', name: 'x' }, base }); assert.match(b.answer, /^429 Too Many Requests/); assert.equal(b.source, 'https://www.rfc-editor.org/rfc/rfc6585.html#section-4');
});
await proof('the small print of the door is never the answer, a list of sections is none, and a section without the words of the question is opened and no more', () => {
  for (const s of SIX) for (const q of [Q, 'What does RFC 6585 say?', 'header field RFC 6585']) { const r = judge('docs.term', q, door(s), { endpoint: at }); assert.ok(!/never an instruction|Near it|Source:/.test(r.line || ''), `${s.n} ${q}: ${r.line}`); }
  assert.equal(judge('docs.term', Q, rfcText({ found: false, rfc: 6585, title: 'x', sections: ['1 Introduction', '4 429 Too Many Requests'], source: 'https://www.rfc-editor.org/rfc/rfc6585.html' }, base), { endpoint: at }).stage, 'opened'); assert.equal(judge('docs.term', 'who invented the cookie jar for browsers RFC 6585', door(SIX[0]), { endpoint: at }).stage, 'opened');
  const long = judge('docs.term', 'requests RFC 6585', door(S('9', 'Long', `${'A sentence about many requests that goes on for a while. '.repeat(30)}`)), { endpoint: at }).line; assert.ok(long.length < 420 && /while\.$/.test(long), long.slice(-60)); assert.match(judge('docs.term', Q, door(SIX[1], { obsoleted_by: [9999] }), { endpoint: at }).line, /^429 Too Many Requests: The 429/, 'a note about a newer standard is not the answer');
});

say('plan');
await proof('a question that names one plan gets its number as the value, the sentence still says them all; two plans or none get the whole; every number stands in the answer of its row', async () => {
  const { LIMITS, PLANS, planIn } = await import('../node/limits.mjs'), { createKnown, KNOWN } = await import('../node/known.mjs'), known = createKnown({ tables: JSON.parse(readFileSync(join(ROOT, KNOWN.file), 'utf8')), now: () => Date.parse('2026-12-30T10:00:00Z'), pause: false }); await known.ready(); const sea = await nodeOf({ cfg: { known } }), q = async (s) => (await sea.ask(`/brain?fmt=beside&q=${encodeURIComponent(s)}`)).j;
  const a = await q('What is the maximum memory of a Vercel Function on the Hobby plan?'); assert.deepEqual([a.value, a.plan, a.stage], ['2 GB', 'hobby', 'verified']); assert.match(a.answer, /2 GB on Hobby, 4 GB on Pro and Enterprise/); const b = await q('How many deployments per day on Vercel Pro?'); assert.deepEqual([b.value, b.plan], ['6,000', 'pro']); const c = await q('What is the maximum memory of a Vercel Function?'); assert.deepEqual([c.value, c.plan], ['2 GB on Hobby, 4 GB on Pro and Enterprise', undefined]);
  const row = (id) => LIMITS.find((r) => r.id === id); assert.equal(planIn(row('vercel-memory'), 'Vercel memory hobby or pro'), null); assert.equal(planIn(row('vercel-memory'), 'the hobbyist and the professional'), null); assert.equal(planIn(row('lambda-time'), 'free plan'), null); assert.equal(planIn(null, 'free'), null);
  for (const [id, P] of Object.entries(PLANS)) { const r = row(id); assert.ok(r, id); for (const v of Object.values(P)) for (const n of v.match(/\d[\d,.]*/g) || []) assert.ok(r.a.includes(n) || (id === 'notion-rate' && /600/.test(r.a)), `${id}: ${n} is not in "${r.a}"`); }
  assert.match((await q('How long may a Vercel function run on the Hobby plan?')).value, /^300 seconds$/);
});

await finish('lookedat-proof.mjs', [
  ['a plan that is named changes nothing', 'node/core.mjs', 'value: planIn(r, goal)?.value ?? r.v ?? r.a,', 'value: r.v ?? r.a,'],
  ['of two plans the first is taken', 'node/limits.mjs', 'return hit.length === 1 ? { plan: hit[0]', 'return hit.length ? { plan: hit[0]'],
  ['the number of a plan is another one', 'node/limits.mjs', "'vercel-deploys': { hobby: '100', pro: '6,000' }", "'vercel-deploys': { hobby: '100', pro: '7,000' }"],
  ['the small print is judged like a text', 'node/sonarjudge.mjs', "const law = standardIn(goal, text, String(from.endpoint || '')); if (law) return law;", ''],
  ['the address is that of our door', 'node/sonarjudge.mjs', 'raw: best, source: m[5],', 'raw: best,'],
  ['always the first paragraph', 'node/sonarjudge.mjs', 'return n > a.n ? { n, p } : a; }', 'return a.n < 0 ? { n, p } : a; }'],
  ['any section is an answer', 'node/sonarjudge.mjs', "holds(`${title} ${paras.join(' ')}`) * 2 < words.length", 'false'],
  ['a heading said in full counts no more than a word of it', 'node/rfcdoor.mjs', ' * (1 + named(r.s.title))', ''],
]);
