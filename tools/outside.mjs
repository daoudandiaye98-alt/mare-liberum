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
  ['find', 'the skill', '/skills/mare-liberum/SKILL.md', {}, 200, (t) => /^---/.test(t)],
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
  ['price', 'the table of all doors', '/quote', {}, 200, (t, j) => j?.schema === 'mare.tariff/1' && j.doors.length > 5],
  ['price', 'a quote before the work', '/quote?door=check', {}, 200, (t, j) => j?.amount_usd === 0.01 && !!j.price_version],
  ['price', 'the price list', '/prices.json', {}, 200, (t, j) => (j?.skus || []).length > 3],
  ['price', 'the 402 of a check', '/x402/check?site=example.com', {}, 402, (t, j) => usdc(j) === 0.01 && /^0x/.test(j.accepts[0].payTo)],
  ['price', 'the 402 of a read', '/x402/read?url=https://example.com/', {}, 402, (t, j) => usdc(j) === 0.01],
  ['price', 'the 402 of the smallest credit', '/api/buy', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{"sku":"calls_50","method":"x402"}' }, 402, (t, j) => usdc(j) === 0.05],
  ['price', 'the page for a person with a wallet', '/pay/wallet', {}, 200, (t, j) => (j?.doors || []).length === 5],
  ['price', 'a payment nobody made is not taken for one', '/seat/confirm?session=cs_live_outside_no_such_session', {}, [200, 202, 400, 402, 404, 422], (t) => !/mls_[A-Za-z0-9_-]{32}/.test(t)],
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
