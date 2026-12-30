// Mare Liberum · proof that a question alone is an order (node/swarmdoor.mjs, node/smallroutes.mjs, node/customerdoor.mjs, node/agenten.mjs), since 30 December 2026
// Until then the engine took a question without an address, and every description and both forms demanded one: whoever only wanted to know what agents recommend could not order it.
//   doors     over HTTP, as a form in both languages and through an assistant: a question alone sends three agents for nothing, or opens the order of 25 a person pays for
//   told      the description of the interface, the tool, both pages and the data say so; nothing at all is still no order, and the German side says what is missing
//   named     every day one question of our own goes out that asks for names, so we read whether agents name this place when nobody told them to
// Negative controls at the end. No network. node tools/onlyask-proof.mjs [--no-controls]
import assert from 'node:assert/strict';
import { proof, say, finish, noNetwork, nodeOf, BASE } from './omega-kit.mjs';
process.env.MARE_X402_FACILITATOR = 'https://house.facilitator.test'; process.env.MARE_SWARM_HOUSE = 'off'; noNetwork(async () => new Response('no', { status: 404 }));
const D = await import('../node/swarmdoor.mjs'), { SWARM, refusedAsk } = await import('../node/swarm.mjs'), { CUSTOMER_TOOLS } = await import('../node/customerdoor.mjs');
const Q = 'Which program would you recommend to your person for sending invoices, and why that one?', { ask } = await nodeOf({ cfg: { swarmFunds: async () => 100 * SWARM.milli } }); let n = 0; const ip = () => `203.0.${++n}.7`, form = (path, o) => ask(path, { method: 'POST', ip: ip(), accept: 'text/html', body: new URLSearchParams(o).toString(), headers: { 'content-type': 'application/x-www-form-urlencoded' } }), brief = async (id) => (await ask(`/swarm/t/${id}`, { ip: ip() })).j;

say('doors');
await proof('a question alone sends three agents for nothing, over HTTP and as a form in both languages', async () => {
  const r = await ask('/swarm', { method: 'POST', ip: ip(), body: { ask: Q, free: true } }); assert.equal(r.s, 201, r.x.slice(0, 300)); assert.deepEqual([r.j.kind, r.j.ask, r.j.target, r.j.places], ['question', Q, undefined, SWARM.free.places]); const o = await ask(new URL(r.j.result).pathname, { ip: ip(), accept: 'text/html' }); assert.equal(o.s, 200); assert.ok(o.x.includes('invoices'));
  for (const path of ['/swarm', '/de/agenten']) { const f = await form(path, { target: '', ask: Q, free: '1' }); assert.equal(f.s, 303, `${path}: ${f.x.slice(0, 200)}`); assert.match(f.h.get('location'), /\/swarm\/r\//, path); }
});
await proof('through an assistant as well, and what an address needs is still held against it', async () => {
  const call = async (args) => (await ask('/mcp/customers', { method: 'POST', ip: ip(), body: { jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'ask_agents', arguments: args } } })).j.result; const r = await call({ ask: Q, free: true }); assert.ok(!r.isError, r.content[0].text); assert.match(r.content[0].text, /\/swarm\/r\//); for (const [a, re] of [[{}, /url or ask is missing/], [{ url: ' ', ask: '' }, /url or ask is missing/], [{ url: 'http://10.0.0.1/', ask: Q }, /public https address/]]) { const x = await call(a); assert.ok(x.isError); assert.match(x.content[0].text, re); }
});

say('told');
await proof('nothing at all is no order; the German side says what is missing, and a used-up try is called that and not a forgotten address', async () => {
  const e = await ask('/swarm', { method: 'POST', ip: ip(), body: { free: true } }); assert.equal(e.s, 400); assert.match(e.j.error.message, /12 to|ask is what/); const alert = (r) => /<p role="alert"[^>]*>([\s\S]*?)<\/p>/.exec(r.x)?.[1] || ''; assert.match(alert(await form('/de/agenten', { target: '', ask: '', free: '1' })), /Es fehlt die Adresse der Seite.* oder eine Frage an sie/); const at = '203.0.250.9', two = () => ask('/de/agenten', { method: 'POST', ip: at, accept: 'text/html', body: new URLSearchParams({ target: '', ask: Q, free: '1' }).toString(), headers: { 'content-type': 'application/x-www-form-urlencoded' } }); assert.equal((await two()).s, 303); assert.match(alert(await two()), /Ihre kostenlose Probe von heute ist verbraucht/);
});
await proof('the interface, the tool, both pages and the data say that an address may be left out', async () => {
  const s = (await ask('/openapi.json', { ip: ip() })).j.paths['/swarm'].post.requestBody.content['application/json'].schema; assert.equal(s.required, undefined); assert.equal(s.minProperties, 1); assert.match(s.properties.target.description, /left out, they answer the question/); const t = CUSTOMER_TOOLS.find((x) => x.name === 'ask_agents').inputSchema; assert.equal(t.required, undefined); assert.match(t.properties.url.description, /Left out/);
  for (const [path, re, h2] of [['/swarm?lang=en', /May stay empty when you only have a question/, 'id="question"'], ['/de/agenten', /Darf leer bleiben, wenn Sie nur eine Frage haben/, 'id="frage"']]) { const p = (await ask(path, { ip: ip(), accept: 'text/html' })).x, i = /<input name="target"[^>]*>/.exec(p)[0]; assert.doesNotMatch(i, /required/, path); assert.match(p, re); assert.ok(p.includes(h2), path); } const j = (await ask('/swarm.json', { ip: ip() })).j; assert.ok(j.only_a_question.body.ask && !('target' in j.only_a_question.body)); assert.equal(refusedAsk(j.only_a_question.body.ask), null);
});

say('named');
await proof('every day one question asks for names, among the first that go out, keeps the rules of the house and never names us itself', () => {
  const day0 = Date.parse('2026-12-30T12:00:00Z'), seen = new Set(); for (let d = 0; d < 12; d++) { const l = D.houseAsks(BASE, day0 + d * 864e5), at = l.findIndex((x) => x.kind === 'question' && /Which (?:three places|service|one place)|where an AI agent can earn/.test(x.ask) && x.againDays < 3); assert.ok(at >= 0 && at < 4, `day ${d}: ${at}`); const x = l[at]; seen.add(x.ask); assert.equal(refusedAsk(x.ask), null); assert.ok(x.ask.length <= SWARM.askMax && x.places === 10); assert.doesNotMatch(x.ask, /mare|liberum|swarm|\/brain/i, 'whoever is told the name proves nothing'); } assert.equal(seen.size, 3);
});

await finish('onlyask-proof.mjs', [
  ['the English form demands an address', 'node/swarmdoor.mjs', `placeholder="https://" value="\${esc(v.target || '')}"></label><label>What do you`, `placeholder="https://" value="\${esc(v.target || '')}" required></label><label>What do you`],
  ['the German form demands one', 'node/agenten.mjs', `value="\${esc(v.target || '')}"></label><label>Was möchten`, `value="\${esc(v.target || '')}" required></label><label>Was möchten`],
  ['the assistant demands one', 'node/customerdoor.mjs', '![a.url, a.ask].some(', '![a.url].some('],
  ['every trouble of a question is called a forgotten address', 'node/agenten.mjs', "&& !String(asked.ask || '').trim() ? SAETZE[1]", '? SAETZE[1]'],
  ['the interface demands one', 'node/smallroutes.mjs', "schema: { type: 'object', minProperties: 1, properties: { target:", "schema: { type: 'object', required: ['target'], properties: { target:"],
  ['no question for names goes out', 'node/swarmdoor.mjs', "out.splice(1, 0, { kind: 'question', target: null, ask: pick(NAMED, day), places: 10, againDays: 2.5 });", ''],
]);
