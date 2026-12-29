// Mare Liberum · the node seen from outside (since 3.262, order OMEGA III, L1.2 and MF1): every door a stranger's agent uses on its way, asked once, one after
// the other, read only. It buys nothing, writes nothing, sends no key and names itself in the User-Agent, so no count takes it for somebody's use.
//   node tools/outside.mjs [base] [--out file.json]
// For each step: the status it answered with, how long it took, and whether what came back is what the step promises. A 402 is right where a price is asked for and
// wrong everywhere else; a 503 is never right. The way to a payment is looked at up to the point where somebody would pay, and no further.
import { writeFileSync } from 'node:fs';
const args = process.argv.slice(2), out = args.includes('--out') ? args.splice(args.indexOf('--out'), 2)[1] : null, base = (args[0] || 'https://mareliberum.dev').replace(/\/+$/, ''), UA = 'MareLiberum-outside/1.0 (+https://mareliberum.dev/imprint)';
const rpc = (method, params, id = 1) => ({ method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream' }, body: JSON.stringify({ jsonrpc: '2.0', id, method, params }) }), INIT = { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'mare-outside', version: '1' } };
const J = (t) => { try { return JSON.parse(t); } catch { const d = /^data: (.*)$/m.exec(t)?.[1]; try { return JSON.parse(d); } catch { return null; } } };
const usdc = (j) => Number(j?.accepts?.[0]?.maxAmountRequired ?? j?.accepts?.[0]?.amount) / 1e6;
// group, name, address, request, status wanted, what has to hold
const STEPS = [
  ['find', 'the short guide', '/llms.txt', {}, 200, (t) => t.length < 7000 && /\/brain\?q=/.test(t) && /costs/.test(t)],
  ['find', 'the skill', '/skills/mare-liberum/SKILL.md', {}, 200, (t) => /^(?:---|# Mare Resident)/.test(t)],
  ['find', 'the agent card', '/.well-known/agent-card.json', {}, 200, (t, j) => !!j?.name && Array.isArray(j.skills)],
  ['find', 'the OpenAPI description', '/openapi.json', {}, 200, (t, j) => !!j?.paths?.['/brain']],
  ['live', 'health', '/health', {}, 200, (t, j) => !!(j?.version || /ok/i.test(t))],
  ['live', 'the open numbers', '/open.json', {}, 200, (t, j) => !(j?.brain?.pathways === 0)],
  ['live', 'uptime', '/uptime.json', {}, 200, (t, j) => !!j],
  ['ask', 'a fact', '/brain?fmt=beside&q=capital+of+Slovenia', {}, 200, (t, j) => /Ljubljana/.test(j?.answer || '')],
  ['ask', 'a version from its registry', '/brain?fmt=beside&q=latest+version+of+numpy', {}, 200, (t, j) => /\d+\.\d+/.test(j?.answer || '')],
  ['ask', 'an error message', `/brain?fmt=beside&q=${encodeURIComponent('fatal: refusing to merge unrelated histories')}`, {}, 200, (t, j) => /allow-unrelated-histories/.test(JSON.stringify(j))],
  ['ask', 'an error message without the word error', '/brain?fmt=beside&q=kubernetes+CrashLoopBackOff', {}, 200, (t, j) => /--previous/.test(j?.answer || '') && /kubernetes\.io/.test(j?.source || '')],
  ['ask', 'a line for the terminal', '/brain?fmt=beside&q=git+command+to+delete+a+remote+branch', {}, 200, (t, j) => /^git push/.test(j?.value || '')],
  ['ask', 'a threshold of the next year', '/brain?fmt=beside&q=social+security+wage+base+2027', {}, 200, (t, j) => /\$192,300/.test(j?.answer || '') && /irs\.gov/.test(j?.source || '')],
  ['ask', 'the sonar, opened', '/api/v1/sonar?goal=exchange+rate+euro+to+dollar&open=1&fmt=compact', {}, 200, (t, j) => /\d\.\d/.test(t) && !!j],
  ['ask', 'something nobody can know', '/brain?fmt=beside&q=lottery+numbers+of+next+saturday', {}, 200, (t, j) => !j?.answer],
  ['read', 'a page as Markdown', '/r/https://example.com/', {}, 200, (t) => /Example Domain/.test(t)],
  ['read', 'the search as data', '/search?format=json&q=mcp+server+postgres', {}, 200, (t, j) => (j?.results || []).length > 0],
  ['mcp', 'initialize', '/mcp', rpc('initialize', INIT), 200, (t) => !!J(t)?.result?.serverInfo],
  ['mcp', 'the tools', '/mcp', rpc('tools/list', {}), 200, (t) => (J(t)?.result?.tools || []).length > 0],
  ['mcp', 'one call', '/mcp', rpc('tools/call', { name: 'think', arguments: { task: 'default port of redis' } }), 200, (t) => !!J(t)?.result?.content],
  ['mcp', 'the lean door', '/mcp/lean', rpc('initialize', INIT), 200, (t) => !!J(t)?.result?.serverInfo],
  ['mcp', 'the sonar door', '/mcp/sonar', rpc('initialize', INIT), 200, (t) => !!J(t)?.result?.serverInfo],
  ['a2a', 'a card over A2A', '/a2a.card.json', {}, 200, (t, j) => !!j],
  ['earn', 'where an agent earns', '/earn/today.json', {}, 200, (t, j) => !!j],
  ['earn', 'what sellers take', '/earn/sellers.json', {}, 200, (t, j) => !!j],
  ['earn', 'who buys, and who only tests', '/earn/buyers.json', {}, 200, (t, j) => !!j],
  ['price', 'the table of all doors', '/quote', {}, 200, (t, j) => j?.schema === 'mare.tariff/1' && j.doors.length > 5],
  ['price', 'a quote before the work', '/quote?door=check', {}, 200, (t, j) => j?.amount_usd === 0.01 && !!j.price_version],
  ['price', 'the price list', '/prices.json', {}, 200, (t, j) => (j?.skus || []).length > 3],
  ['price', 'the 402 of a check', '/x402/check?site=example.com', {}, 402, (t, j) => usdc(j) === 0.01 && /^0x/.test(j.accepts[0].payTo)],
  ['price', 'the 402 of a read', '/x402/read?url=https://example.com/', {}, 402, (t, j) => usdc(j) === 0.01],
  ['price', 'the 402 of the smallest credit', '/api/buy', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{"sku":"calls_50","method":"x402"}' }, 402, (t, j) => usdc(j) === 0.05],
  ['price', 'the page for a person with a wallet', '/pay/wallet', {}, 200, (t, j) => (j?.doors || []).length === 5],
  ['price', 'a payment nobody made is not taken for one', '/seat/confirm?session=cs_live_outside_no_such_session', {}, [200, 202, 400, 402, 404, 422], (t) => !/mls_[A-Za-z0-9_-]{32}/.test(t)],
  // (since 3.263, order OMEGA IV, Q1) the doors of the day, the other clients' shapes, and the border cases of money
  ['earn', 'paid work that fits', '/earn/find?can=python+scripts', {}, 200, (t, j) => !!j?.says && Array.isArray(j.tasks) && !!j.counted_at],
  ['earn', 'paid work of one kind', '/earn/find/research', {}, 200, (t, j) => j?.kinds?.[0] === 'research'],
  ['earn', 'the job board begins with work that is paid', '/jobs', {}, 200, (t, j) => Object.keys(j || {})[0] === 'paid_work'],
  ['pass', 'a result to pass on', '/w?of=/reef/npm-eresolve', {}, 200, (t, j) => j?.schema === 'mare.worklink/1' && !!j.signature && j.state === 'current'],
  ['pass', 'the same as Markdown', '/w?of=limit:github-api&fmt=md', {}, 200, (t) => /docs\.github\.com/.test(t) && /Still current\?/.test(t)],
  ['pass', 'nothing public is no link', '/w?of=https://example.com/', {}, 404, (t, j) => !!j?.error],
  ['live', 'the board', '/board.json', {}, 200, (t, j) => j?.schema === 'mare.board/1' && 'today_utc' in j.working_sessions_of_others],
  ['live', 'how a session is counted', '/sessions.json', {}, 200, (t, j) => /never/i.test(JSON.stringify(j?.rules))],
  ['live', 'the way from the first look', '/adoption.json', {}, 200, (t, j) => j?.steps?.length > 8],
  ['why', 'the file for a command that failed', '/why.mjs', {}, 200, (t) => /MARE_WHY=off/.test(t) && /process\.exitCode/.test(t)],
  ['why', 'the page with its checksum', '/reef', { headers: { accept: 'text/html' } }, 200, (t) => /echo "[0-9a-f]{64}  why\.mjs"/.test(t)],
  ['why', 'an error at the chart', `/reef?e=${encodeURIComponent('npm ERR! ERESOLVE unable to resolve dependency tree')}`, {}, 200, (t, j) => j?.known === true && j.hit.id === 'npm-eresolve'],
  ['why', 'an error nobody knows says so', '/reef?e=zzqx+wvut+nothing', {}, 200, (t, j) => j?.known === false],
  ['why', 'the whole chart', '/reef.json', {}, 200, (t, j) => j?.entries?.length >= 160],
  ['find', 'the page to install', '/install', { headers: { accept: 'text/html' } }, 200, (t) => /curl/.test(t)],
  ['find', 'every client', '/connect', { headers: { accept: 'text/html' } }, 200, (t) => /Claude/.test(t) && /Cursor/.test(t)],
  ['find', 'the first page', '/first', { headers: { accept: 'text/html' } }, 200, (t) => /name="q"/.test(t)],
  ['find', 'the Unibrain takes a question', '/brain', { headers: { accept: 'text/html' } }, 200, (t) => /<form action="\/brain"/.test(t)],
  ['find', 'the resident skill', '/resident.md', {}, 200, (t) => /^(?:---|# Mare Resident)/.test(t)],
  ['find', 'the card of the MCP server', '/.well-known/mcp/server-card.json', {}, 200, (t, j) => !!j],
  ['find', 'the catalogue for apis.io', '/.well-known/apis.json', {}, 200, (t, j) => j?.specificationVersion === '0.26' && j.apis.length > 4],
  ['find', 'the map of sites', '/sitemap.xml', {}, 200, (t) => /<sitemapindex|<urlset/.test(t)],
  ['find', 'what a crawler may', '/robots.txt', {}, 200, (t) => /User-agent/i.test(t)],
  ['ask', 'the exit code of a container', '/brain?fmt=beside&q=exit+code+137', {}, 200, (t, j) => /SIGKILL|memory/i.test(j?.answer || '')],
  ['ask', 'a rate limit', '/brain?fmt=beside&q=github+rest+api+rate+limit', {}, 200, (t, j) => /5,000/.test(j?.answer || '')],
  ['ask', 'a port', '/brain?fmt=beside&q=default+port+of+postgresql', {}, 200, (t, j) => /5432/.test(j?.answer || '')],
  ['ask', 'the brain in its short form', '/brain?q=find+an+mcp+server+for+postgres&fmt=compact', {}, 200, (t) => t.length < 6000 && t.length > 100],
  ['ask', 'think over HTTP', '/think?q=convert+heic+to+jpg', {}, 200, (t) => t.length > 100],
  ['read', 'Tavily asks', '/search', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{"query":"postgres mcp server","max_results":3}' }, 200, (t, j) => (j?.results || []).length > 0],
  ['mcp', 'the gateway', '/mcp/gateway', rpc('initialize', INIT), 200, (t) => !!J(t)?.result?.serverInfo],
  ['mcp', 'the search door', '/mcp/search', rpc('initialize', INIT), 200, (t) => !!J(t)?.result?.serverInfo],
  ['mcp', 'the app door keeps its five tools', '/mcp/app', rpc('tools/list', {}), 200, (t) => (J(t)?.result?.tools || []).length === 5],
  ['mcp', 'a tool that is not there is no success', '/mcp', rpc('tools/call', { name: 'no_such_tool', arguments: {} }), 200, (t) => !!J(t)?.result?.isError || !!J(t)?.error],
  ['a2a', 'a question over A2A', '/a2a', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'message/send', params: { message: { role: 'user', messageId: '1', parts: [{ kind: 'data', data: { skill: 'sonar', goal: 'default port of redis' } }] } } }) }, 200, (t, j) => /6379/.test(t) && !!j?.result],
  ...['service-limits', 'fees-and-thresholds', 'model-prices', 'exit-codes', 'default-ports'].map((k) => ['facts', k, `/facts/${k}.json`, {}, 200, (t, j) => j?.rows?.length > 20 && j.rows.every((r) => /^https?:/.test(r.source || ''))]),
  // was, checkout, limit → the state it has to have. The sums are ours; no shop is asked
  ...[['19.99 EUR', '19.99 EUR', null, 'within_limit'], ['19.99 EUR', '20.00 EUR', null, 'over_limit'], ['19.99 EUR', '24.94 EUR', '25 EUR', 'within_limit'], ['19.99 EUR', '25.01 EUR', '25 EUR', 'over_limit'], ['1250.125 KWD', '1,250.125 KWD', null, 'within_limit'], ['1250.12 KWD', '1250.125 KWD', null, 'over_limit'], ['0.125 BHD', '0.126 BHD', null, 'over_limit'], ['500 JPY', '500 JPY', null, 'within_limit'], ['500 JPY', '501 JPY', null, 'over_limit'], ['500 JPY', '500.5 JPY', null, 'not_readable'], ['20 EUR', '20 USD', null, 'other_currency'], ['20 EUR', '$20', null, 'not_readable'], ['20 EUR', '20', null, 'not_readable'], ['1.299,00 EUR', '1,299.00 EUR', null, 'within_limit'], ['1299 EUR', '1.299 EUR', null, 'not_readable'], ['1299 EUR', '1,299 EUR', null, 'not_readable'], ['1234.56 EUR', '1,234.567 EUR', null, 'not_readable'], ['1,29,900.50 INR', '129900.50 INR', null, 'within_limit'], ['999999999.99 EUR', '1,000,000,000.00 EUR', null, 'over_limit'], ['20 EUR', '-3 EUR', null, 'not_readable'], ['20 EUR', '0 EUR', null, 'not_readable'], ['20 EUR', '19 EUR', 'much', 'no_limit'], ['20 XYZ', '20 EUR', null, 'no_limit'], ['8.29 EUR', '8.29 EUR', null, 'within_limit'], ['0.30 EUR', '0.1 EUR', null, 'within_limit'], ['1000 ISK', '1000 ISK', null, 'within_limit'], ['1000 ISK', '1000.01 ISK', null, 'not_readable'], ['20 EUR', '20,00 €', null, 'within_limit'], ['EUR 20', 'eur 20.01', null, 'over_limit']]
    .map(([was, checkout, limit, state]) => ['money', `${checkout} against ${limit ?? was} is ${state}`, `/deal?was=${encodeURIComponent(was)}&checkout=${encodeURIComponent(checkout)}${limit ? `&limit=${encodeURIComponent(limit)}` : ''}`, {}, 200, (t, j) => j?.pay_step?.checkout?.state === state && j.pay_step.checkout.authorized === false && j.pay_step.word !== 'go']),
];
const rows = []; let version = null;
for (const [group, name, path, init, want, holds] of STEPS) {
  const t0 = performance.now(); let status = 0, text = '', error = null;
  try { const r = await fetch(base + path, { ...init, headers: { 'user-agent': UA, accept: 'application/json', ...(init.headers || {}) }, redirect: 'manual', signal: AbortSignal.timeout(20_000) }); status = r.status; text = await r.text(); } catch (e) { error = String(e?.cause?.code || e?.name || e); }
  const ms = Math.round(performance.now() - t0), j = J(text); if (path === '/health') version = j?.version || version; let ok = false; try { ok = [].concat(want).includes(status) && !!holds(text, j); } catch { ok = false; }
  rows.push({ group, name, path: path.slice(0, 120), method: init.method || 'GET', status, ms, bytes: text.length, ok, ...(error ? { error } : {}), ...(ok ? {} : { got: text.replace(/\s+/g, ' ').slice(0, 200) }) });
  console.log(`${ok ? 'ok  ' : 'NO  '} ${String(status).padStart(3)} ${String(ms).padStart(6)} ms  ${group.padEnd(5)} ${name}${ok ? '' : ` | ${text.replace(/\s+/g, ' ').slice(0, 140)}${error || ''}`}`); await new Promise((r) => setTimeout(r, 250));
}
const ms = rows.map((r) => r.ms).sort((a, b) => a - b), good = rows.filter((r) => r.ok).length, doc = { schema: 'mare.outside/1', what: 'the doors of the node asked from outside, once each, read only; no key, no purchase, nobody\'s use', base, version, at: new Date().toISOString(), held: good, of: rows.length, p50_ms: ms[ms.length >> 1], p95_ms: ms[Math.floor(ms.length * 0.95)], rows };
if (out) writeFileSync(out, `${JSON.stringify(doc, null, 1)}\n`); console.log(`${good} of ${rows.length} held · version ${version} · p50 ${doc.p50_ms} ms, p95 ${doc.p95_ms} ms`); process.exit(good === rows.length ? 0 : 1);
