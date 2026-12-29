// Mare Liberum · proof of the code book (node/codebook.mjs, config/code.json), since 3.272
//   book     every entry has a sentence, a snippet, an official page that was read; what stands in the file is what was written and tried (tools/code/*.md)
//   find     how people really ask finds the right entry; what asks for more than the entry says, for another language or for something else finds none
//   doors    the answer door and think hand out the whole snippet at once and look nothing up; every entry has a page at an address that stays the same
//   kept     the id and the day, no word of a question
// Negative controls at the end. No network. node tools/codebook-proof.mjs [--no-controls]
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { proof, say, finish, noNetwork, nodeOf, ROOT } from './omega-kit.mjs';
import { parseBook } from './code/parse.mjs';
let asked = 0; noNetwork((u) => { if (!/chatgpt-connectors/.test(u)) asked++; return null; });
const C = await import('../node/codebook.mjs'), B = await import('../node/beside.mjs'), doc = JSON.parse(readFileSync(join(ROOT, 'config/code.json'), 'utf8')), book = C.createCodebook(doc), id = (q) => book.ask(q)?.id || null;

say('the book');
await proof('every entry has a sentence, a snippet and an official page that was read; most were run', () => {
  assert.ok(book.size >= 400, book.size); assert.ok(book.tried >= 260, book.tried); assert.equal(new Set(book.list.map((e) => e.id)).size, book.size);
  for (const e of book.list) { assert.match(e.id, /^[a-z0-9-]+$/); assert.ok(e.says.length > 15 && e.says.length < 260, `${e.id}: ${e.says.length}`); assert.ok(e.code.length > 5, e.id); assert.match(e.source, /^https:\/\/[a-z]/, e.id); assert.match(e.read || '', /^\d{4}-\d\d-\d\d$/, `${e.id}: its page was not read`); assert.ok(!/sk-[a-z0-9]{8}|ghp_|AKIA/.test(e.code), e.id); if (/^(?:yaml|css|dockerfile|text|jsx|ts|html|nginx)$/.test(e.lang)) assert.ok(!e.tried, `${e.id} says it was run`); }
});
await proof('what stands in the file is what was written and tried: nobody changes a snippet without trying it again', () => {
  const made = new Map(readdirSync(join(ROOT, 'tools/code')).filter((f) => f.endsWith('.md')).flatMap((f) => parseBook(readFileSync(join(ROOT, 'tools/code', f), 'utf8'))).map((e) => [e.id, e])); assert.equal(made.size, book.size);
  for (const e of book.list) { const m = made.get(e.id); for (const k of ['title', 'must', 'also', 'not', 'says', 'lang', 'code', 'source']) assert.equal(e[k], m[k], `${e.id} ${k}`); assert.equal(!!e.tried, m.test !== null && m.lang !== 'yaml', `${e.id}: tried only with a test`); }
});

say('finding');
const ASK = { 'how to debounce a function in javascript': 'js-debounce', 'how to read a csv file with pandas': 'py-csv-read', 'python read csv file into dataframe': 'py-csv-read', 'how to stream a chat completion with the openai python sdk': 'ai-openai-stream', 'how to set an environment variable in a github actions workflow': 'gha-env', 'how to run a docker container in detached mode': 'docker-detached', 'git: rename current branch': 'git-rename-branch', 'How do I undo the most recent local commits in Git?': 'git-undo-commit', 'how to undo the last git commit but keep the changes': 'git-undo-commit', 'letzten git commit rückgängig machen': 'git-undo-commit', 'python json datei lesen': 'py-json-read', 'git branch umbenennen': 'git-rename-branch', 'From inside of a Docker container, how do I connect to the localhost of the machine?': 'docker-host', 'clean a product CSV with duplicates and missing values in Python': 'py-csv-clean', 'how to select a field from json with jq': 'jq-field', 'postgres upsert on conflict': 'pg-upsert', 'center a div': 'css-center', 'kill process on port 3000': 'sh-kill-port', 'claude api tool use python': 'ai-anthropic-tools', 'build an mcp server in python': 'ai-mcp-server', 'cache npm dependencies in github actions': 'gha-cache', 'how to cancel a fetch request in javascript': 'js-fetch-cancel', 'find files larger than 100MB linux': 'sh-large-files', 'git show changes in last commit': 'git-show', 'git remove untracked files': 'git-clean', 'git stash only one file': 'git-stash-file', 'kubernetes get pod logs': 'k8s-basics', 'fastapi file upload': 'py-fastapi-upload', 'nginx reverse proxy config': 'sh-nginx-proxy' };
await proof('questions as they are really asked, in English and in German, find their entry', () => { for (const [q, w] of Object.entries(ASK)) assert.equal(id(q), w, q); });
const NONE = ['how to read a csv with pandas in chunks', 'how to read a csv file in R', 'how to debounce a function in rust', 'how to debounce a react hook', 'latest version of pandas', 'latest version of the npm package express', 'docker', 'git', 'python', 'what is git', 'postgres default port', 'sort a linked list in java', 'best python course for beginners', 'delete my facebook account', 'delete a github repository', 'python 3.13 release date', 'is docker free', 'docker pricing', 'mysql upsert a row', 'how to add a column in excel', 'read a csv file with polars', 'how to cancel a subscription', 'how to copy a file', 'delete a branch of a bank', 'openai api pricing', 'claude api rate limits', 'mcp server for postgres', 'search the web without an api key', 'population of iceland', 'group chat app', 'run a marathon', 'json schema validation python', 'postgres replication setup', 'uuid v7', 'github actions cancel workflow', 'docker copy file from image', 'git undo last push', 'show remote changes git', 'docker builds', 'git rename tag', 'git remove file from last commit', 'python read json from url', 'python convert timezone', 'javascript copy object without property', 'docker remove network', 'postgres rename table', 'postgres delete old rows', 'bash remove file extension', 'linux delete user', 'css center button in div', 'git@github.com: Permission denied (publickey)', "TypeError: Cannot read properties of undefined (reading 'map')", '', 'x'.repeat(5000), 'how to\nread a file in python'];
await proof('what asks for more than the entry says, for another language or for something else finds none', () => { for (const q of NONE) assert.equal(id(q), null, q.slice(0, 60)); });
await proof('the title of an entry finds that entry, and two that fit equally well give none', () => {
  const near = { shell: 'linux' }, lost = book.list.filter((e) => id(`how to ${e.title} ${near[e.area] || e.area}`) !== e.id).map((e) => e.id); assert.ok(lost.length <= book.size / 5, `${lost.length}: ${lost.join(' ')}`);
  const wrong = book.list.filter((e) => { const g = id(`how to ${e.title} ${near[e.area] || e.area}`); return g && g !== e.id; }).map((e) => e.id); assert.deepEqual(wrong, []);
  const two = C.createCodebook({ entries: ['a', 'b'].map((x) => ({ id: x, area: 'git', title: 'Frob', must: 'frob git', also: '', says: 's', lang: 'bash', code: 'c', source: 'https://x' })) }); assert.equal(two.ask('git frob'), null);
});

say('the doors');
const N = await nodeOf(), UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36', day = `code:day:${new Date().toISOString().slice(0, 10)}`;
await proof('the answer door gives the whole snippet at once, with the official page, and looks nothing up; think and the short form name it too', async () => {
  asked = 0; const r = await N.ask('/brain?fmt=beside&q=how%20to%20debounce%20a%20function%20in%20javascript'); assert.equal(r.j.stage, 'verified'); assert.ok(r.j.text.includes(book.entry('js-debounce').code), 'the snippet stands whole'); assert.equal(r.j.source, book.entry('js-debounce').source); assert.match(r.j.answer, /\/code\/js-debounce\)$/); assert.match(r.j.text, /Run as it stands on Node\.js/);
  const y = await N.ask('/brain?fmt=beside&q=how%20to%20use%20a%20matrix%20in%20github%20actions'); assert.equal(y.j.stage, 'answered'); assert.match(y.j.text, /Not run here/); assert.equal(asked, 0);
  const t = await N.ask('/mcp', { method: 'POST', accept: 'application/json, text/event-stream', body: { jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'think', arguments: { q: 'how to rename a git branch' } } } }); assert.match(t.x, /code\/git-rename-branch/); assert.match((await N.ask('/brain?fmt=compact&q=how%20to%20rename%20a%20git%20branch')).x, /git branch -m old-name new-name/);
});
await proof('no answer is cut: every snippet fits the door', async () => { for (const e of book.list) { const g = C.codeGot(e, 'https://mareliberum.dev').got, d = B.besideOf({ task: e.title, got: g, ticket: { steps: [{}] }, base: 'https://mareliberum.dev', ms: 1 }); assert.ok(d.text.includes(e.code), `${e.id} is cut`); } });
await proof('every entry has a page, a Markdown and data at an address without a question in it; the code stands there as text', async () => {
  const h = await N.ask('/code/git-revert', { accept: 'text/html', ua: UA }); assert.equal(h.s, 200); assert.match(h.x, /<h1>Take back a commit that is already pushed \(Git\)<\/h1>/); assert.ok(h.x.includes('git revert --no-edit &lt;commit&gt;') && !h.x.includes('<commit>')); assert.match(h.x, /rel="nofollow">https:\/\/git-scm\.com/);
  const m = await N.ask('/code/git-revert.md', { accept: '*/*' }); assert.match(m.h.get('content-type'), /markdown/); assert.match(m.x, /```bash\ngit revert --no-edit <commit>/); const j = (await N.ask('/code/git-revert.json')).j; assert.equal(j.source, book.entry('git-revert').source);
  assert.equal((await N.ask('/code/nope')).s, 404); assert.equal((await N.ask('/code/constructor')).s, 404); assert.equal((await N.ask('/code', { method: 'POST', body: {} })).s, 405); assert.match((await N.ask('/code', { accept: 'text/html', ua: UA })).x, /<h1>The code book/); assert.match((await N.ask('/code.md', { accept: '*/*' })).x, /\/code\/js-debounce\.md\)/); assert.equal((await N.ask('/code.json')).j.entries.length, book.size);
  assert.equal((await N.ask('/code?q=how%20to%20rename%20a%20git%20branch')).j.id, 'git-rename-branch'); assert.equal((await N.ask('/code?q=population%20of%20iceland')).j.known, false);
});
await proof('the map and the list for the search engines hold every page, and an assistant whose web tool opens no question is sent there', async () => {
  assert.match((await N.ask('/sitemap.xml')).x, /sitemaps\/code\.xml/); assert.equal(((await N.ask('/sitemaps/code.xml')).x.match(/<loc>/g) || []).length, book.size + 1); const { INDEX_LISTS } = await import('../node/core.mjs'), told = INDEX_LISTS(); for (const p of C.codePaths(book)) assert.ok(told.includes(p), p);
  for (const o of ['chatgpt', 'claude']) assert.match((await N.ask(`/aboard/${o}.md`)).x, /\/code\.md/); const { shortGuide, GUIDE } = await import('../node/tariff.mjs'); assert.match(shortGuide('https://mareliberum.dev'), /mareliberum\.dev\/code\.md/); assert.ok(shortGuide('https://mareliberum.dev').length < GUIDE.most);
});
await proof('counted by id and day, no word of a question; our own calls are not counted', async () => {
  const before = (await N.ask('/code.json')).j.answered_today.questions; await N.ask('/brain?fmt=beside&q=how%20to%20rename%20a%20git%20branch', { ua: 'MareLiberum-session/1.0' }); assert.equal((await N.ask('/code.json')).j.answered_today.questions, before, 'our own'); await N.ask('/brain?fmt=beside&q=how%20to%20squash%20commits%20in%20git'); assert.equal((await N.ask('/code.json')).j.answered_today.questions, before + 1);
  const kept = JSON.stringify(await N.cfg.kv.get(day)); assert.match(kept, /"git-squash":1/); assert.doesNotMatch(kept, /how|commits/);
});
await finish('codebook-proof.mjs', [
  ['an entry answers a question that asks for more than it says', 'node/codebook.mjs', 'if (!W.every((w) => e.w.has(w) || /^\\d+(?:[kmg]b?)?$/.test(w))) continue;', ''],
  ['an entry answers without the thing it is about', 'node/codebook.mjs', '|| !e.m.every((g) => [...g].some((w) => roots.has(w)))', ''],
  ['a thing with an s is taken for something to do', 'node/codebook.mjs', '(VERBS.has(w) ? [root(w)] : [root(w), root(`${w}s`)])', '[root(w), root(`${w}s`)]'],
  ['the words that shut an entry out are not looked at', 'node/codebook.mjs', 'raw.some((w) => e.no.has(w)) ||', ''],
  ['of two equals one is chosen', 'node/codebook.mjs', 'fits[1].own === fits[0].own && fits[1].n === fits[0].n', 'false'],
  ['the door hands out the sentence without the snippet', 'node/codebook.mjs', "text: ['```' + e.lang, e.code, '```',", "text: ['```' + e.lang, '```',"],
  ['what was not run is called verified', 'node/codebook.mjs', "stage: e.tried ? 'verified' : 'answered'", "stage: 'verified'"],
  ['the code goes into the page as markup', 'node/codebook.mjs', '<pre><code>${esc(e.code)}</code></pre>', '<pre><code>${e.code}</code></pre>'],
  ['our own calls are counted', 'node/core.mjs', 'if (e && !own) codeHit(db, cfg, e.id); return e;', 'if (e) codeHit(db, cfg, e.id); return e;'],
  ['the search engines are not told', 'node/core.mjs', '...codePaths(codeBook()),', ''],
  ['a snippet is changed in the file alone', 'config/code.json', 'git reset --soft HEAD~1', 'git reset --hard HEAD~1'],
  ['the door looks things up although the book knows', 'node/core.mjs', 'if (coded) return Promise.resolve(codeGot(coded, base));', 'if (false) return Promise.resolve(codeGot(coded, base));'],
]);
