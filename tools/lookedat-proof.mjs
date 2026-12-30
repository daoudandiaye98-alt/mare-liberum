// Mare Liberum · proof of what agents found that were paid a cent to look (29 December 2026, mareliberum.dev/swarm/r/r8m5d5v9rjd9rubjko3lzqh5l8y), since 30 December 2026
//   standard  a question about an RFC is answered with the section itself, from the address of the RFC Editor, and never with the small print of our own door (node/sonarjudge.mjs)
//   heading   a heading the question says in full stands before one that shares a word of it with a longer text (node/rfcdoor.mjs)
// The third thing they found, a check that looked for the first "100" of a page, is held by tools/servicelimits-proof.mjs. Negative controls at the end. No network. node tools/lookedat-proof.mjs [--no-controls]
import assert from 'node:assert/strict';
import { proof, say, finish, noNetwork } from './omega-kit.mjs';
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

await finish('lookedat-proof.mjs', [
  ['the small print is judged like a text', 'node/sonarjudge.mjs', "const law = standardIn(goal, text, String(from.endpoint || '')); if (law) return law;", ''],
  ['the address is that of our door', 'node/sonarjudge.mjs', 'raw: best, source: m[5],', 'raw: best,'],
  ['always the first paragraph', 'node/sonarjudge.mjs', 'return n > a.n ? { n, p } : a; }', 'return a.n < 0 ? { n, p } : a; }'],
  ['any section is an answer', 'node/sonarjudge.mjs', "holds(`${title} ${paras.join(' ')}`) * 2 < words.length", 'false'],
  ['a heading said in full counts no more than a word of it', 'node/rfcdoor.mjs', ' * (1 + named(r.s.title))', ''],
]);
