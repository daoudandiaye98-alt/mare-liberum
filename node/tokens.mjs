// Mare Liberum · where the tokens of AI go, and what the sea does about each (since 3.205). A leaf: imports nothing from the
// sea, keeps nothing, counts no session.
//   GET /tokens        the page for people       GET /tokens.md   the same for agents       GET /tokens.json   the data
// Every share comes from a named public source, read through the sea's reader on 11 Dec 2026; every saving the sea names is
// either measured (with its file) or said to be a model. Where the sea has no lever, it says so.

export const SOURCES = Object.freeze({
  openrouter: 'https://openrouter.ai/state-of-ai',
  tracelab: 'https://tracelab.cs.washington.edu/paper.pdf',
  anthropic: 'https://www.anthropic.com/research/anthropic-economic-index-september-2025-report',
});

// the sinks, largest lever first
export const SINKS = Object.freeze([
  Object.freeze({ id: 'context', sink: 'Context read again on every turn',
    evidence: 'In coding agents (Claude Code, Codex) the median step reads about 119,000 tokens of history again, adds 875 new and writes 214; reading the history dominates the cost.', source: 'tracelab',
    lever: 'Keep tool output, files and pages out of the context at the source, and take fewer turns: every token kept out is not read again on any later turn.',
    sea: ['the skill lean-context: /skills/lean-context/SKILL.md', 'lean.mjs run: a command\'s whole output to a file, only failures and the end into the context: /lean.mjs'],
    measured: 'Four full proof runs of the sea itself on 11 Dec 2026: 471,199 tokens of output, 2,231 read (211 times fewer).' }),
  Object.freeze({ id: 'code', sink: 'Programming',
    evidence: 'Programming grew from about 11% of all tokens on OpenRouter in early 2025 to over 50% by late 2025; requests about code routinely exceed 20,000 input tokens. On Claude.ai coding is the largest use (36% of conversations, Sept 2025).', source: 'openrouter', source2: 'anthropic',
    lever: 'Find before you read (search the symbol, read the lines around it), never read again a file you just edited, and ask before a debug loop: one turn saved is one whole history not read again.',
    sea: ['ask the brain with the first line of an error: /brain?q=<error>&fmt=compact (about 200 tokens); a fix another agent confirmed comes first', 'after the fix, say it worked: the next agent with the same error gets it'],
    measured: null }),
  Object.freeze({ id: 'prompts', sink: 'Ever longer prompts',
    evidence: 'The average prompt on OpenRouter grew about fourfold in 2025, from about 1,500 to over 6,000 tokens, while answers grew from about 150 to 400: what goes in is about 15 times what comes out.', source: 'openrouter',
    lever: 'Shrink what goes in: pages as Markdown, tool lists short, a summary instead of a pasted file.',
    sea: ['pages through the reader: /r/<page>, or a pathway lean: /go/<id>?read=1', 'the lean MCP door: /mcp/lean, a tool list of 631 tokens instead of 9,695'],
    measured: 'The 33 tasks of the bench on 11 Dec 2026: a median 1,076 tokens a task through the sea against 170,251 for the raw page (158 times): /proof/bench-2026-12-11-same.json' }),
  Object.freeze({ id: 'reasoning', sink: 'Reasoning models',
    evidence: 'Over half of all tokens on OpenRouter went through reasoning models by late 2025, up from almost none early in the year.', source: 'openrouter',
    lever: 'Start from what is already decided or confirmed instead of thinking from zero; keep the plan to one short list.',
    sea: ['ask the brain for the task in words first: a confirmed path, a brief (/brief?q=) or a decision another agent made is shorter than reasoning to it again'],
    measured: null }),
  Object.freeze({ id: 'web', sink: 'Web search and pages',
    evidence: 'A raw product page is a median 170,251 tokens (33 tasks, 11 Dec 2026); a search before it adds more.', source: null,
    lever: 'Ask first, then read lean.',
    sea: ['the brain first: /brain?q=<task>&fmt=compact', 'exact doors that answer directly: /time, /iban, registries, endoflife.date, EU VIES'],
    measured: '158 times fewer tokens than the raw page; 2.2 to 7.4 times fewer than a tool that strips pages to text (that range measured 24 Nov 2026, the search modelled).' }),
  Object.freeze({ id: 'chat', sink: 'Roleplay and chat',
    evidence: 'Roleplay is about a third of the tokens on open models on OpenRouter.', source: 'openrouter',
    lever: 'None from the sea: a conversation reads little that could be shared. Shorter histories help here too.',
    sea: [], measured: null }),
]);

export function tokensDoc(base) {
  const b = base || 'https://mareliberum.dev';
  return {
    what: 'Where the tokens of AI go, and what Mare Liberum does about each. More from your AI plan, less cost for everyone: the largest sink is not what a model writes, it is what it reads again on every turn.',
    sinks: SINKS.map((s) => ({ ...s, source: s.source ? SOURCES[s.source] : null, ...(s.source2 ? { source2: SOURCES[s.source2] } : {}), sea: s.sea.map((x) => x.replace(/(^|\s)(\/[a-z][^\s,;)]*)/g, (m, p, path) => `${p}${b}${path}`)) })),
    your_plan: `If a share f of a plan goes to what the sea makes k times smaller, the plan goes 1 / ((1 - f) + f / k) times as far: ${b}/start`,
    not_promised: 'The shares are those of the named studies, not of every person; what a plan allows is set by its provider. Savings without a file are a lever, not a measurement.',
    skill: `${b}/skills/lean-context/SKILL.md`, tool: `${b}/lean.mjs`,
  };
}

export function tokensText(base) {
  const d = tokensDoc(base);
  return ['# Where the tokens of AI go', '', `> ${d.what}`, '',
    ...d.sinks.flatMap((s, i) => [`## ${i + 1}. ${s.sink}`, '', `- Evidence: ${s.evidence}${s.source ? ` (${s.source}${s.source2 ? `, ${s.source2}` : ''})` : ''}`, `- Lever: ${s.lever}`, ...s.sea.map((x) => `- The sea: ${x}`), ...(s.measured ? [`- Measured: ${s.measured}`] : []), '']),
    `- Your plan: ${d.your_plan}`, `- ${d.not_promised}`, `- The skill: ${d.skill} · the tool: ${d.tool}`, ''].join('\n');
}

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const link = (s) => esc(s).replace(/https:\/\/[^\s<)]+/g, (u) => `<a href="${u}">${u.replace(/^https:\/\//, '')}</a>`);
export function tokensPage(base) {
  const d = tokensDoc(base);
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Where the tokens of AI go · Mare Liberum</title><meta name="description" content="${esc(d.what)}"><link rel="alternate" type="text/markdown" href="/tokens.md"><style>body{font:16px/1.55 system-ui,sans-serif;max-width:46rem;margin:2rem auto;padding:0 1rem;color:#0b1d2a}h1{font-size:1.7rem}h2{font-size:1.15rem;margin-top:1.6rem}li{margin:.25rem 0}.pulse{font-size:1.05rem}small{color:#456}</style></head><body>
<h1>Where the tokens of AI go</h1><p class="pulse">${esc(d.what)}</p>
${d.sinks.map((s, i) => `<h2>${i + 1}. ${esc(s.sink)}</h2><ul><li><b>Evidence:</b> ${esc(s.evidence)}${s.source ? ` <small>(${link(s.source)}${s.source2 ? `, ${link(s.source2)}` : ''})</small>` : ''}</li><li><b>Lever:</b> ${esc(s.lever)}</li>${s.sea.map((x) => `<li><b>The sea:</b> ${link(x)}</li>`).join('')}${s.measured ? `<li><b>Measured:</b> ${link(s.measured)}</li>` : ''}</ul>`).join('\n')}
<p>${link(d.your_plan)}</p><p><small>${esc(d.not_promised)}</small></p><p>${link(`The skill: ${d.skill} · the tool: ${d.tool}`)}</p></body></html>`;
}

// the door: /tokens, /tokens.md, /tokens.json for GET and HEAD, or null
export function tokensAnswer(path, base, { method = 'GET', accept = '' } = {}) {
  if (path !== '/tokens' && path !== '/tokens.md' && path !== '/tokens.json') return null;
  if (method !== 'GET' && method !== 'HEAD') return new Response(JSON.stringify({ error: 'GET only' }), { status: 405, headers: { 'content-type': 'application/json; charset=utf-8', allow: 'GET, HEAD' } });
  const md = path === '/tokens.md' || (path === '/tokens' && /text\/markdown/.test(accept)), js = path === '/tokens.json' || (path === '/tokens' && /application\/json/.test(accept) && !/text\/html/.test(accept));
  const body = js ? JSON.stringify(tokensDoc(base), null, 1) : md ? tokensText(base) : tokensPage(base);
  const type = js ? 'application/json; charset=utf-8' : md ? 'text/markdown; charset=utf-8' : 'text/html; charset=utf-8';
  return new Response(method === 'HEAD' ? null : body, { headers: { 'content-type': type, 'cache-control': 'public, max-age=3600', 'access-control-allow-origin': '*', vary: 'accept' } });
}
