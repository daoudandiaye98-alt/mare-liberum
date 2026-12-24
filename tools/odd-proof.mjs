#!/usr/bin/env node
// Mare Liberum · proof of odd input (since 3.259): every operation /openapi.json names, every tool of the three MCP doors and the A2A door get what nobody should send and agents do send:
// nothing, half an emoji, nine thousand letters, a list where a word belongs, a number that is none, names that every JavaScript object has. An answer may refuse; it may never be
// "the node hit an error", and nothing may be thrown. Made-up network, a node of its own. On the first run four doors broke (/route, /cites, /decide, /api/v1/sonar).
import assert from 'node:assert/strict';
import { proof, finish, nodeOf, noNetwork, say } from './omega-kit.mjs';
import { bodyJson } from '../node/paths.mjs';
noNetwork(); const err = console.error, log = console.log, broke = new Map(); let cur = '', n = 0; const mark = (what) => broke.set(`${cur} · ${String(what).replace(/\s+/g, ' ').slice(0, 160)}`, 1);
console.log = () => {}; console.error = (...a) => { const s = a.join(' '); if (/mare_error/.test(s)) mark(s); };
const node = await nodeOf({ cfg: { webFetch: async () => { throw new Error('no network'); }, dns: async () => [{ address: '203.0.113.1', family: 4 }] } }), ip = () => `203.${(n >> 16) & 255}.${(n >> 8) & 255}.${n & 255}`, INNER = /hit an error|"INTERNAL"|Cannot read propert|is not a function|is not iterable|URI malformed|is not JSON"/;
const ask = async (what, path, o = {}) => { cur = what; n++; try { const r = await node.ask(path, { ip: ip(), ...o }); if (INNER.test(r.x) && (r.s >= 500 || /hit an error|Cannot read propert|is not a function|URI malformed/.test(r.x))) mark(`${r.s} ${r.x}`); return r; } catch (e) { mark(`thrown: ${e?.message}`); return { s: 599, x: '', j: null }; } };
const words = ['', ' ', '\u0000', '\ud800', '💥'.repeat(50), 'x'.repeat(9000), '-1', '1e999', 'NaN', '[]', '{}', 'null', 'http://', 'https://[::1', '../../etc/passwd', "';--", '%', '__proto__', 'constructor'], values = [null, 0, -1, 1e308, true, [], [null], [[]], {}, { a: { b: null } }, '', ' ', '\ud800', 'x'.repeat(9000), '__proto__', 'constructor', ['a', 1, null]], show = (v) => JSON.stringify(v)?.slice(0, 24), enc = (v) => encodeURIComponent(v.toWellFormed()), nothing = () => assert.deepEqual([...broke.keys()], []);

await proof('a body with half an emoji is read, the half as an unreadable letter; a whole one and every other body stay as they were sent', () => {
  assert.deepEqual(bodyJson('{"q":"a\\ud83d"}'), { q: 'a\ufffd' }); assert.deepEqual(bodyJson('{"q":"a\\ud83d\\ude00","n":[1,null]}'), { q: 'a😀', n: [1, null] }); assert.deepEqual(bodyJson('{"q":"ä"}'), { q: 'ä' }); assert.throws(() => bodyJson('{"q":'));
});
await proof('every documented operation: odd words in every parameter, odd values in every field and as the whole body', async () => {
  const spec = (await ask('/openapi.json', '/openapi.json')).j; let ops = 0;
  for (const [p, o] of Object.entries(spec.paths)) for (const [m, op] of Object.entries(o)) { if (!/^(get|post|put|delete)$/.test(m)) continue; ops++; const M = m.toUpperCase(), qs = (op.parameters || []).map((x) => (x.$ref ? spec.components?.parameters?.[x.$ref.split('/').pop()] : x)).filter((x) => x?.in === 'query').map((x) => x.name), schema = op.requestBody?.content?.['application/json']?.schema, props = Object.keys(schema?.properties || schema?.anyOf?.[0]?.properties || {}), at = (v) => p.replace(/\{[^}]+\}/g, () => enc(v) || 'x');
    if (M === 'GET' || M === 'DELETE') for (const v of words) await ask(`${M} ${p} ${show(v)}`, `${at(v)}${qs.length ? `?${qs.map((k) => `${k}=${enc(v)}`).join('&')}` : ''}`, { method: M });
    else { for (const v of values) { await ask(`${M} ${p} body ${show(v)}`, at('x'), { method: M, body: v }); if (props.length) await ask(`${M} ${p} fields ${show(v)}`, at('x'), { method: M, body: Object.fromEntries(props.map((k) => [k, v])) }); } await ask(`${M} ${p} broken`, at('x'), { method: M, body: '{"a":' }); } }
  assert.ok(ops > 80, `${ops} operations`); nothing();
});
await proof('every tool of /mcp, /mcp/app and /mcp/lean: odd values in every argument and in place of the arguments', async () => {
  const accept = 'application/json, text/event-stream', rpc = (method, params) => ({ method: 'POST', accept, body: { jsonrpc: '2.0', id: 1, method, params } }); let tools = 0;
  for (const door of ['/mcp', '/mcp/app', '/mcp/lean']) { const l = await ask(door, door, rpc('tools/list')), list = (l.j || JSON.parse(l.x.replace(/^[\s\S]*?data: /, '').split('\n')[0])).result.tools; for (const t of list) { tools++; const props = Object.keys(t.inputSchema?.properties || {}); for (const v of values) { await ask(`${door} ${t.name} ${show(v)}`, door, rpc('tools/call', { name: t.name, arguments: Object.fromEntries(props.map((k) => [k, v])) })); await ask(`${door} ${t.name} arguments ${show(v)}`, door, rpc('tools/call', { name: t.name, arguments: v })); } } }
  assert.ok(tools > 20, `${tools} tools`); nothing();
});
await proof('the A2A door: odd text, odd data, odd parts', async () => { for (const v of values) for (const part of [{ kind: 'text', text: v }, { text: v }, { kind: 'data', data: v }, v]) await ask(`/a2a ${show(part)}`, '/a2a', { method: 'POST', body: { jsonrpc: '2.0', id: 1, method: 'message/send', params: { message: { role: 'user', messageId: 'x', parts: [part] } } } }); nothing(); });

console.error = err; console.log = log; say(`  ${n} odd calls`);
await finish('odd-proof.mjs', [
  ['half an emoji let in', 'node/paths.mjs', "typeof v === 'string' ? v.toWellFormed() : v", 'v'],
  ['sources taken for a list', 'node/cites.mjs', "(Array.isArray(sources) ? sources : typeof sources === 'string' ? sources.split(/[\\s,]+/) : [])", '(sources || [])'],
  ['a budget by a name every object has', 'node/sonar.mjs', "Object.hasOwn(BUDGET, String(o.budget || '').toLowerCase()) ? BUDGET[String(o.budget).toLowerCase()] : BUDGET.low", "BUDGET[String(o.budget || '').toLowerCase()] ?? BUDGET.low"],
  ['a maker by a name every object has', 'node/makers.mjs', '(Object.hasOwn(KNOWN, t) ? KNOWN[t] : [])', '(KNOWN[t] || [])'],
]);
