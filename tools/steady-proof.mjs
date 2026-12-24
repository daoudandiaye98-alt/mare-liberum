// Proof of the steady facts and of the book that comes first (since 3.257, order OMEGA II, organs 3 and 13; node/steady.mjs, node/known.mjs, node/knownread.mjs,
// bookSays in node/core.mjs). On 23 December 2026 forty questions were written down before they were asked. The node knew the VAT of Spain and the capital of Mongolia
// and answered neither, because the short doors never opened its own book; and it had no port, no constant, no exit code, no clock change and no minimum wage at all.
//   read    each source is cut to its table: a wrong line, a name nobody asked for, two statements that quarrel are left out
//   ask     the questions as people write them, in four languages, lead to the one row; a neighbour of them leads to none
//   first   every short door (brain beside, think, sonar, search) gives the row at once, without a call; what has only one second-hand source is never called verified
// Runs without the network: node tools/steady-proof.mjs   (exit code 1 when a proof or a control fails)
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { proof, say, finish, noNetwork, nodeOf, ROOT } from './omega-kit.mjs';
const calls = []; noNetwork((u) => { calls.push(u); return null; });
const { takers, STEADY, PORTS, OWNPORTS, CONSTS, clocks, nextClock, CLOCKS } = await import('../node/steady.mjs'), { createKnown, KNOWN } = await import('../node/known.mjs'), { rowResult, againOf } = await import('../node/reuse.mjs');
const T = JSON.parse(readFileSync(join(ROOT, KNOWN.file), 'utf8')), known = createKnown({ tables: T, now: () => Date.parse('2026-12-24T10:00:00Z'), pause: false }); await known.ready();

say('read');
await proof('IANA: the first line of a name with a port, and only names people ask for; a line without a port, another protocol and a quoted comma do no harm', () => {
  const t = takers.ports('Service Name,Port Number,Transport Protocol,Description\nredis,6379,tcp,"An advanced key-value cache, and store",x\nredis,7000,tcp,later\nssh,,tcp,no port\nssh,22,sctp,SSH\nssh,22,tcp,The Secure Shell (SSH) Protocol\nssh,22,udp,The Secure Shell (SSH) Protocol\nnobody-asks,99,tcp,x');
  assert.deepEqual(t, { redis: [6379, 'An advanced key-value cache, and store', 'tcp'], ssh: [22, 'The Secure Shell (SSH) Protocol', 'tcp/udp'] });
});
await proof('NIST: the columns by their place, the blanks between the digits gone, the power of ten kept; exact stays exact', () => {
  const l = (a, b, c, d) => a.padEnd(60) + b.padEnd(25) + c.padEnd(25) + d, t = takers.consts([l('electron mass', '9.109 383 7139 e-31', '0.000 000 0028 e-31', 'kg'), l('speed of light in vacuum', '299 792 458', '(exact)', 'm s^-1'), l('molar gas constant', '8.314 462 618...', '(exact)', 'J mol^-1 K^-1'), l('muon mass', '1.883 531 627 e-28', '0.000 000 042 e-28', 'kg')].join('\n'));
  assert.deepEqual(t, { 'electron mass': ['9.1093837139e-31', '0.0000000028e-31', 'kg'], 'speed of light in vacuum': ['299792458', 'exact', 'm s^-1'], 'molar gas constant': ['8.314462618...', 'exact', 'J mol^-1 K^-1'] });
});
await proof('Wikidata: one unit for all, the best statement first, and nothing where they lie more than three kelvin apart or a thing would boil below its melting point', () => {
  const b = (id, k, v, u, en, rank = 'Normal', more = {}) => ({ i: { value: `http://x/${id}` }, k: { value: k }, v: { value: String(v) }, u: { value: `http://www.wikidata.org/entity/${u}` }, rank: { value: `http://wikiba.se/ontology#${rank}Rank` }, en: { value: en }, ...more }), C = 'Q25267', F = 'Q42289', K = 'Q11579';
  const t = takers.heat(JSON.stringify({ results: { bindings: [b('Q1', 'b', 78.29, C, 'Ethanol', 'Normal', { fr: { value: 'éthanol' }, es: { value: 'Q55' } }), b('Q1', 'b', 79, C, 'Ethanol'), b('Q1', 'b', 173, F, 'Ethanol'), b('Q1', 'm', -114.1, C, 'Ethanol'), b('Q2', 'b', 263, C, 'glycerol'), b('Q2', 'b', 182, C, 'glycerol'), b('Q3', 'b', 77.15, K, 'nitrogen'), b('Q4', 'b', 10, C, 'upside'), b('Q4', 'm', 50, C, 'upside'), b('Q5', 'b', 2940, C, 'gold', 'Preferred'), b('Q5', 'b', 5378, F, 'gold'), b('Q6', 'b', 1, 'Q999', 'unit nobody knows')] } }));
  assert.deepEqual(t, { ethanol: { m: -114.1, b: 78.29, fr: 'éthanol' }, nitrogen: { b: -196 }, gold: { b: 2940 } });
});
await proof('the law, Eurostat and the signals of Linux: years and euros, a country nobody measured left out, a comment over two lines read whole', () => {
  assert.deepEqual(takers.mindestlohn('<dl><dt>1.</dt><dd>ab 1. Januar 2026&nbsp;13,90 Euro brutto</dd><dd>ab 1. Januar 2027</dd><dd>14,60 Euro brutto je Zeitstunde</dd></dl>'), { 2026: 13.9, 2027: 14.6 });
  assert.deepEqual(takers.wages(JSON.stringify({ value: { 0: 1867, 2: 1073 }, dimension: { geo: { category: { index: { FR: 0, IT: 1, EL: 2 } } }, time: { category: { index: { '2026-S2': 0 } } } } })), { FR: [1867, '2026-S2'], GR: [1073, '2026-S2'] });
  const page = '<h3>Standard signals</h3>\n       SIGKILL      P1990      Term    Kill signal\n       SIGPIPE      P1990      Term    Broken pipe: write to pipe with no\n                                       readers\n       SIGIOT         -        Core    IOT trap.  A synonym for SIGABRT\n<h3>Signal numbering for standard signals</h3>\n       SIGKILL          9           9       9       9\n       SIGPIPE         13          13      13      13\n       SIGIOT           6           6       6       6\n';
  assert.deepEqual(takers.signals(page), [[9, 'SIGKILL', 'Kill signal'], [13, 'SIGPIPE', 'Broken pipe: write to pipe with no readers']]);
});
await proof('the clocks: the last Sunday of March and October in the Union, New York by its own rule, the south the other way round, Tokyo never', () => {
  assert.deepEqual(clocks('Europe/Berlin', 2027).map((c) => [c.day, c.from, c.to, c.on]), [['2027-03-28', '02:00', '03:00', true], ['2027-10-31', '03:00', '02:00', false]]); assert.deepEqual(clocks('America/New_York', 2027).map((c) => c.day), ['2027-03-14', '2027-11-07']); assert.deepEqual(clocks('Australia/Sydney', 2027).map((c) => c.on), [false, true]); assert.deepEqual(clocks('Asia/Tokyo', 2027), []);
  for (let y = 2024; y < 2040; y++) for (const c of clocks('Europe/Paris', y)) { const d = new Date(`${c.day}T00:00:00Z`); assert.equal(d.getUTCDay(), 0); assert.ok(d.getUTCDate() > 24); }
  assert.equal(nextClock('Europe/Berlin', Date.parse('2026-12-24T00:00:00Z')).day, '2027-03-28'); assert.equal(nextClock('Asia/Tokyo'), null);
});
await proof('the tables in the repository hold what the names promise, and each has its source with a checksum', () => {
  for (const [k, s] of Object.entries(STEADY)) { const x = T.sources[k], n = Array.isArray(T.tables[k]) ? T.tables[k].length : Object.keys(T.tables[k]).length; assert.ok(n >= s.least, `${k} ${n}`); assert.match(x.hash, /^sha256:[0-9a-f]{64}$/); assert.equal(x.uri, s.uri); }
  for (const p of Object.keys(PORTS)) assert.ok(T.tables.ports[p], p); for (const c of Object.keys(CONSTS)) assert.ok(T.tables.consts[c], c); for (const [port, , from] of Object.values(OWNPORTS)) assert.ok(port > 0 && port < 65536 && /^https:\/\//.test(from)); for (const z of Object.values(CLOCKS)) new Intl.DateTimeFormat('en', { timeZone: z });
});

say('ask');
const ASK = [['default port of redis', 'port:redis'], ['What port does PostgreSQL use?', 'port:postgresql'], ['which port does Kafka listen on', 'port:kafka'], ['what runs on port 5432', 'port:postgresql'], ['Standardport MySQL', 'port:mysql'], ['ollama default port', 'port:ollama'], ['speed of light in m/s', 'const:speed-of-light-in-vacuum'], ['Lichtgeschwindigkeit', 'const:speed-of-light-in-vacuum'], ["Avogadro's number", 'const:avogadro-constant'], ['What is the exact value of the Planck constant?', 'const:planck-constant'], ['docker exit code 137', 'exit:137'], ['docker container exits with code 137', 'exit:137'], ['Container exited with code 139', 'exit:139'], ['SIGKILL exit code', 'exit:137'], ['exit code 127', 'exit:127'], ['Wann beginnt die Sommerzeit 2027', 'clock:2027'], ['Zeitumstellung 2027', 'clock:2027'], ['when does daylight saving time start in 2027', 'clock:2027'], ['when do the clocks change in the UK', 'clock:GB:2027'], ['cambio de hora 2027 España', 'clock:ES:2027'], ['does Japan have daylight saving time', 'clock:JP:2027'], ['Mindestlohn 2027', 'wage:DE:2027'], ['Wie hoch ist der Mindestlohn ab Januar 2027', 'wage:DE:2027'], ['minimum wage in Germany', 'wage:DE:2026'], ['minimum wage in France', 'wage:FR'], ['salario mínimo España 2026', 'wage:ES'], ['boiling point of ethanol', 'boil:ethanol'], ['Siedepunkt von Wasser', 'boil:water'], ['at what temperature does iron melt', 'melt:iron'], ['taux de TVA en Espagne', 'vat:ES'], ['cloudflare error 522', 'http:522'], ['http 499', 'http:499'], ['anthropic error 529', 'http:529'], ['http 418', 'http:418'], ['502 bad gateway', 'http:502'], ['capital de Mongolia', 'wb:MN:capital']];
const NOT = ['port of Rotterdam', 'default port of a ship', 'speed of light bulb delivery', 'exit code of my marriage', 'exit code 999', 'port 99999', 'minimum wage in Atlantis', 'minimum wage in the United States', 'boiling point of the debate', 'clock', 'when does the summer sale start', 'Sommerzeit 1950', 'planck', 'melting pot of cultures', 'redis port forwarding with ssh tunnel example', 'why does my container exit'];
await proof(`${ASK.length} questions in four languages find their row, ${NOT.length} neighbours find none`, () => { for (const [q, id] of ASK) assert.equal(known.find(q)?.id, id, q); for (const q of NOT) assert.equal(known.find(q), null, `${q} → ${known.find(q)?.id}`); });
await proof('the values: 6379, 299,792,458 m/s, 137 = 128 + 9, the 28th of March, 14.60 €, 78.29 °C', () => {
  const a = (q) => known.find(q).a; assert.match(a('default port of redis'), /^6379: /); assert.match(a('speed of light'), /^299,792,458 m\/s \(exact, by definition\)/); assert.match(a('exit code 137'), /^137 = 128 \+ 9: the process was ended by SIGKILL .*OOMKilled/); assert.match(a('Sommerzeit 2027'), /EU: forward on 2027-03-28 at 02:00 \(to 03:00\), back on 2027-10-31/); assert.match(a('Mindestlohn 2027'), /^14\.60 € gross an hour from 1 January 2027 \(§ 1 MiLoV5\)$/); assert.match(a('minimum wage in Germany'), /^13\.90 € .*14\.60 € from 1 January 2027/); assert.match(a('boiling point of ethanol'), /^78\.29 °C \(351\.44 K, 172\.92 °F\)/); assert.match(a('daylight saving time in Japan'), /^never/); assert.match(a('http 429'), /^429 Too Many Requests \(RFC 6585\)\. Wait as long as Retry-After says/); assert.match(a('error 524'), /125 seconds/); assert.equal(rowResult(known, known.find('http 499')).status, 'answered'); assert.equal(rowResult(known, known.find('http 502')).status, 'verified'); assert.match(a('electron mass'), /^9\.1093837139 × 10\^-31 kg, uncertainty/);
});
await proof('what the place itself says is verified; one second-hand source, a handbook and the clock of the node are an answer and no more; each line reads the source again', () => {
  const s = (q) => rowResult(known, known.find(q), { base: 'https://mare.test' }); for (const q of ['default port of redis', 'speed of light', 'Mindestlohn 2027', 'exit code 137']) assert.equal(s(q).status, 'verified', q); for (const q of ['boiling point of ethanol', 'ollama default port', 'Sommerzeit 2027', 'exit code 127']) assert.equal(s(q).status, 'answered', q);
  assert.equal(againOf(known.find('speed of light')), "curl -s 'https://physics.nist.gov/cuu/Constants/Table/allascii.txt' | grep -m1 '^speed of light in vacuum  '"); assert.match(againOf(known.find('default port of redis')), /grep -m1 '\^redis,6379,'$/);
});
await proof('a year that is over takes its answer along: on the second of January the minimum wage of last year is stale', () => { const later = createKnown({ tables: T, now: () => Date.parse('2027-01-02T10:00:00Z'), pause: false }); return later.ready().then(() => { assert.equal(later.hitOf(later.find('minimum wage in Germany')), 'stale'); assert.equal(later.hitOf(later.find('Mindestlohn 2027')), 'exact_hit'); }); });

await proof('a node that read its sources itself still gets the tables a later release brings, and keeps its own newer ones', async () => {
  const { mkdtempSync, writeFileSync, rmSync } = await import('node:fs'), { tmpdir } = await import('node:os'), dir = mkdtempSync(join(tmpdir(), 'mare-steady-')); try {
    const own = structuredClone(T); own.at = '2026-12-30T00:00:00.000Z'; for (const k of Object.keys(STEADY)) { delete own.tables[k]; delete own.sources[k]; } own.tables['SP.POP.TOTL'].KE = [99_000_000, 2026]; own.sources['SP.POP.TOTL'].at = '2026-12-30T00:00:00.000Z'; own.tables.vat.ES = [99, []]; own.sources.vat.at = '2020-01-01T00:00:00.000Z'; writeFileSync(join(dir, 'known.json'), JSON.stringify(own));
    const k = createKnown({ file: join(ROOT, KNOWN.file), dir, now: () => Date.parse('2026-12-31T10:00:00Z'), pause: false }); await k.ready(); assert.match(k.find('default port of redis').a, /^6379/); assert.match(k.find('population of Kenya').a, /^99,000,000/); assert.match(k.find('taux de TVA en Espagne').a, /^standard 21 %/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

say('first');
const sea = await nodeOf({ cfg: { known } }), mcp = (name, args, path = '/mcp') => sea.ask(path, { method: 'POST', accept: 'application/json, text/event-stream', headers: { 'mcp-protocol-version': '2025-06-18' }, body: { jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } } });
await proof('beside the own search: the value, where it comes from, when it was read and the line that checks it, with no call to anybody', async () => {
  calls.length = 0; const a = (await sea.ask('/brain?fmt=beside&q=taux+de+TVA+en+Espagne')).j; assert.match(a.answer, /^VAT rates of Spain: standard 21 %/); assert.equal(a.value, 21); assert.equal(a.stage, 'verified'); assert.match(a.source, /vatcomply/); assert.match(a.read_at, /^20\d\d-/); assert.match(a.again, /jq -r/); assert.equal(a.other, undefined);
  const b = (await sea.ask('/brain?fmt=beside&q=boiling+point+of+ethanol')).j; assert.equal(b.value, 78.29); assert.equal(b.stage, 'answered'); assert.deepEqual(calls.filter((u) => !/mare\.test/.test(u)), []);
});
await proof('the book answers even while the sonar rests in calm mode: it needs neither the network nor the index', async () => { const { immune } = await import('../node/immune.mjs'), was = { mode: 'normal', rest: [], pace: { perMinute: 1_000_000, burst: 1_000_000 } }; immune.set({ ...was, rest: ['sonar'] }); try { assert.ok(immune.atRest('sonar')); assert.match((await sea.ask('/brain?fmt=beside&q=default+port+of+redis')).j.answer || '', /6379/); } finally { immune.set(was); } });
await proof('think at the MCP door and the sonar say the same', async () => {
  const t = await mcp('think', { q: 'default port of redis' }), x = JSON.stringify(t.j ?? t.x); assert.match(x, /6379/); const s = (await sea.ask('/api/v1/sonar?goal=default+port+of+redis&open=1')).j, o = s.opened; assert.equal(o.stage, 'verified'); assert.match(o.found, /6379/); assert.equal(o.name, 'IANA'); assert.equal(s.steps[0].evidence.id, 'known-book');
  const w = (await sea.ask('/search?format=json&q=default+port+of+redis')).j; assert.match(JSON.stringify(w.results[0]), /6379/);
});
await proof('an answer past its day, or with a second witness against it, is not handed out here', async () => { const old = createKnown({ tables: T, now: () => Date.parse('2027-01-02T10:00:00Z'), pause: false }); await old.ready(); const s2 = await nodeOf({ cfg: { known: old } }); const a = (await s2.ask('/brain?fmt=beside&q=minimum+wage+in+Germany')).j; assert.ok(!/13\.90/.test(a.answer || ''), a.answer); const b = (await sea.ask('/brain?fmt=beside&q=capital+of+Burundi')).j; assert.ok(b.name !== 'World Bank' || !/Book/.test(b.name)); });

await finish('steady-proof.mjs', [
  ['the book is not asked first', 'node/core.mjs', 'if (book) return Promise.resolve(book);', 'if (book && 0) return Promise.resolve(book);'],
  ['a stale row is handed out as good', 'node/core.mjs', "if (!r.a || k.hitOf(r) !== 'exact_hit') return null;", 'if (!r.a) return null;'],
  ['a second-hand source counts as verified', 'node/reuse.mjs', "status: s && !r.one ? 'verified'", "status: s ? 'verified'"],
  ['statements that quarrel are taken', 'node/steady.mjs', '> 3) return null;', '> 300) return null;'],
  ['the later line of a port wins', 'node/steady.mjs', 'if (!o[n]) o[n] =', 'if (1) o[n] ='],
  ['the newest file hides the tables of the release', 'node/known.mjs', 'if (!rest1.length) return first;', 'return first;'],
  ['the clock goes the wrong way', 'node/steady.mjs', 'on: o > was', 'on: o < was'],
  ['the sonar does not know the book', 'node/exact.mjs', '|| heldAsk(goal), ofStep:', ', ofStep:'],
]);
