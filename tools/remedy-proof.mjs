// Proof of the remedy (since 3.257, order OMEGA II, organ 3; node/remedy.mjs, node/sonarjudge.mjs, node/websearch.mjs, node/sonaropen.mjs). On 23 December 2026 the node
// had answered "nginx 413 request entity too large fix" with the title of somebody else's question, "No module named 'cv2'" with somebody else's lament and
// "postgres default max_connections" with the words "No entry found". It had found people with the same trouble and called that the answer.
//   pick      the answer that was voted for or accepted, under the question that fits; a question alone, a downvoted answer and another matter are none
//   say       the sentence that says what to do, with its votes, its link and its licence
//   judge     trouble needs a remedy, the latest of something needs a number, a named format has to stand there, "No entry found" is nothing
// Runs without the network: node tools/remedy-proof.mjs   (exit code 1 when a proof or a control fails)
import assert from 'node:assert/strict';
import { proof, say, finish, noNetwork, nodeOf } from './omega-kit.mjs';
const { remedyOf, answerOf, votedOf, askForum, plainOf, troubled, remedies, laments, SEFILTER } = await import('../node/remedy.mjs'), { judge, classOf, marksOf, saysNothing } = await import('../node/sonarjudge.mjs');
const Q = (id, title, tags, ...answers) => ({ question_id: id, title, tags, link: `https://stackoverflow.com/questions/${id}/x?utm=1`, score: 5, answer_count: answers.length, is_answered: true, last_activity_date: 1.7e9, answers: answers.map(([score, body, ok], i) => ({ answer_id: id * 10 + i, score, is_accepted: !!ok, body })) });
const NGINX = 'nginx 413 request entity too large fix', ITEMS = [
  Q(1, '413 Request Entity Too Large - Regular Fix Not Working', ['nginx', 'amazon-elastic-beanstalk'], [8, '<p>The <code>nginx</code> setting you are trying to use is for Amazon Linux 1.</p>', true]),
  Q(2, '413 Request Entity Too Large - File Upload Issue', ['nginx'], [3, '<p>I have the same.</p>'], [439, '<p>Edit the conf file of nginx:</p>\n<pre><code>nano /etc/nginx/nginx.conf\n</code></pre>\n<p>Add a line in the http, server or location section:</p>\n<pre><code>client_max_body_size 100M;\n</code></pre>\n<p>Don&#39;t use MB &amp; restart nginx.</p>']),
  Q(3, 'How to center a div', ['css'], [5000, '<p>Use <code>display: grid</code>.</p>', true]), Q(4, 'nginx 413 Request Entity Too Large', ['nginx']), Q(5, 'nginx 404 request entity too large', ['nginx'], [9000, '<p>Use another address for the upload, this one is gone.</p>'])];

say('pick');
await proof('the question that fits and its best answer: 439 votes before 8, never the one without answers, never another number, never another matter', () => {
  const m = remedyOf(ITEMS, marksOf(NGINX)); assert.equal(m.link, 'https://stackoverflow.com/questions/2/x#21'); assert.equal(m.score, 439); assert.equal(m.accepted, false); assert.equal(remedyOf([ITEMS[2], ITEMS[3], ITEMS[4]], marksOf(NGINX)), null); assert.equal(remedyOf([], marksOf(NGINX)), null); assert.equal(remedyOf(null, marksOf(NGINX)), null);
});
await proof('an answer nobody voted for is none, the accepted one is one even without a vote', () => { assert.equal(answerOf(Q(6, 'x', [], [0, '<p>Try to turn it off and on again.</p>'], [-3, '<p>Delete everything you have there.</p>'])), null); assert.equal(answerOf(Q(6, 'x', [], [0, '<p>Try to turn it off and on again.</p>', true])).accepted, true); assert.equal(answerOf({}), null); assert.equal(answerOf(Q(6, 'x', [], [9, '<p>No.</p>'])), null); });
say('say');
await proof('the answer as short Markdown: code stays code, entities are read, tags are gone, the source stands below with votes and licence', () => {
  const m = remedyOf(ITEMS, marksOf(NGINX)); assert.match(m.text, /^# 413 Request Entity Too Large - File Upload Issue\n\nEdit the conf file of nginx:\n+```\nnano \/etc\/nginx\/nginx\.conf\n```/); assert.match(m.text, /client_max_body_size 100M;/); assert.match(m.text, /Don't use MB & restart nginx\./); assert.match(m.text, /Source: https:\/\/stackoverflow\.com\/questions\/2\/x \(answer 21, 439 votes; CC BY-SA 4\.0\)$/); assert.ok(!/<\w+>/.test(m.text)); assert.match(m.line, /^Edit the conf file.*client_max_body_size 100M;/); assert.ok(m.line.length <= 300);
  assert.equal(plainOf('<script>alert(1)</script>&lt;b&gt; &#x41;&#66;'), 'alert(1)<b> AB'); assert.ok(plainOf(`<p>${'word '.repeat(2000)}</p>`).length <= 2400);
});
await proof('a forum is asked for the trouble, not for the word "fix"', () => { assert.equal(askForum('nginx 413 request entity too large fix'), 'nginx 413 request entity too large'); assert.equal(askForum('fix'), 'fix'); assert.equal(askForum('how to center div'), 'center div'); assert.match(SEFILTER, /^[\w.%]+$/); });
say('judge');
const TROUBLE = [NGINX, "ModuleNotFoundError: No module named 'cv2'", 'npm ERR! code ERESOLVE unable to resolve dependency tree', 'git push rejected non-fast-forward error', 'docker cannot connect to the docker daemon', 'Fehler beim Starten von PostgreSQL'], CALM = ['http status 429 meaning', 'what does ECONNREFUSED mean', 'capital of France', 'python list comprehension syntax', 'difference between error and exception in java', 'latest rust edition'];
await proof('who reports trouble and who only wants to know', () => { for (const q of TROUBLE) assert.ok(troubled(q), q); for (const q of CALM) assert.ok(!troubled(q), q); });
const rows = (...l) => l.map(([t, u, b], i) => `${i + 1}. [${t}](${u})\n   ${b}`).join('\n'), S = 'https://mareliberum.dev/search?format=json&q=x', at = (q, text, endpoint = S, more = {}) => judge(classOf(q), q, text, { endpoint, now: Date.parse('2026-12-23T21:30:00Z'), ...more });
await proof('the search brings the voted answer along: it is taken before a page about the matter, and the lament of somebody with the same trouble is no answer', () => {
  const voted = ['413 Request Entity Too Large - File Upload Issue', 'https://stackoverflow.com/questions/2/x', 'Answer (439 votes): Add a line in the http section: client_max_body_size 100M; and restart nginx.'], lament = ['nginx 413 request entity too large', 'https://forum.example.org/t/1', 'Hello, I am getting nginx 413 request entity too large when I upload a file of two megabytes to my server and I have tried everything I could think of so far, please help me with this.'];
  const a = at(NGINX, rows(lament, voted)); assert.equal(a.stage, 'answered'); assert.match(a.line, /^Add a line in the http section/); assert.equal(a.source, voted[1]); assert.match(a.by, /439 votes/); assert.equal(at(NGINX, rows(lament)).stage, 'opened');
  const other = votedOf([{ title: 'How to center a div', url: 'https://x.org', body: 'Answer (900 votes, accepted): use grid' }], marksOf(NGINX)); assert.equal(other, null);
});
await proof('a page that explains the remedy still counts, one that installs something else does not', () => {
  const q = "ModuleNotFoundError: No module named 'cv2'", good = "# No module named 'cv2'\n\nThe error ModuleNotFoundError: No module named 'cv2' means that OpenCV is not installed for this interpreter. Install the package with pip install opencv-python and run the script again with the same Python.", bad = "# ModuleNotFoundError: No module named 'cv2'\n\nI am getting this below error when I tried to import the module in a notebook.\n\n```\n$ pip install numpy\n```\nHope this will solve your error. ModuleNotFoundError is raised when no module named so is there, answered by an expert in April of the year.";
  assert.equal(at(q, good, 'https://example.org/cv2').stage, 'answered'); assert.equal(at(q, bad, 'https://example.org/cv2').stage, 'opened');
});
await proof('nothing found is nothing, in the words of a manual too', () => { const t = 'No entry found: max_connections stands in no entry that fits.\nNearest entries: Config: log_connections · Aggregate: max · Internals: How Connections Are Established · Secure TCP/IP Connections with SSL\nOfficial documentation: https://www.postgresql.org/\nUse your own search for this one.'; assert.equal(at('postgres default max_connections', t, 'https://mareliberum.dev/manual?q=postgres%20default%20max_connections').stage, 'opened'); assert.ok(saysNothing(`# PostgreSQL\n\n${t}`)); assert.ok(saysNothing('Keine Ergebnisse für x')); assert.ok(!saysNothing('# Not all is lost\n\nThe entry says that no result is final.')); });
await proof('the latest of something needs a number beside the word; a format somebody names has to stand there', () => {
  const page = (b) => `# Rust style editions\n\n${b}`; assert.equal(at('latest rust edition', page('The default Rust style evolves over time, as Rust does. However, to avoid breaking established code style, changes to the default Rust style only appear in style editions of the language and of its tools.'), 'https://doc.rust-lang.org/x').stage, 'opened'); assert.equal(at('latest rust edition', page('The latest Rust edition is Rust 2024, which was stabilised with Rust 1.85.0. An edition is a set of changes to the language that would otherwise break existing code, and each crate chooses its own.'), 'https://doc.rust-lang.org/x').stage, 'answered');
  const card = (d) => JSON.stringify({ name: 'x/y', url: 'https://github.com/x/y', label: 'Convert images', does: d, install: 'go install' }); assert.equal(at('convert heic to jpg on the command line', card('Converts jpg images into ascii art on the command line'), 'https://github.com/x/y').stage, 'opened'); assert.equal(at('convert heic to jpg on the command line', card('Converts HEIC and HEIF photos to JPEG on the command line'), 'https://github.com/x/y').stage, 'answered');
});
await proof('who looks for a service is told which one, not the temperature of its example; the excerpt of a list is no answer to a question of three words', () => {
  const a = at('weather API without an API key', '{"weather":[{"temp_C":"4","from":"json api /v1"}]}', 'https://wttr.in/Berlin?format=j1', { about: 'wttr.in current weather and three days of forecast for a place by name, an open API, no key' }); assert.equal(a.stage, 'answered'); assert.match(a.line, /^wttr\.in current weather/);
  const w = JSON.stringify({ pages: [{ title: 'Mietvertrag (Deutschland)', description: 'Mietvertrag in Deutschland', excerpt: 'der Mieter hatte das Recht, das Mietverhältnis mit dreimonatiger Kündigungsfrist vorzeitig zu', key: 'Mietvertrag_(Deutschland)' }, { title: 'Kündigungsschutz', description: 'gesetzliche Regelungen', excerpt: 'x', key: 'K' }] }); assert.equal(at('Kündigungsfrist Mietvertrag für Mieter', w, 'https://de.wikipedia.org/w/rest.php/v1/search/page?q=x').stage, 'opened');
});
say('the way through the node');
await proof('the sonar opens the forum, hands on the answer with its link and its votes, and says so when there is none', async () => {
  const asked = []; let items = ITEMS; const web = async (u) => { asked.push(String(u)); return /api\.stackexchange\.com/.test(u) ? new Response(JSON.stringify({ items, quota_remaining: 200 }), { status: 200, headers: { 'content-type': 'application/json' } }) : new Response('{}', { status: 404, headers: { 'content-type': 'application/json' } }); }; noNetwork(web);
  const { createOpener } = await import('../node/sonaropen.mjs'), open = createOpener({ base: 'https://mare.test', fetch: web }), url = `https://api.stackexchange.com/2.3/search/advanced?q=nginx&site=stackoverflow&filter=${SEFILTER}`, t = { goal: NGINX, steps: [{ protocol: 'http', name: 'Stack Overflow', endpoint: url, evidence: { id: 'stackexchange' } }] };
  const a = await open(t); assert.equal(a.stage, 'answered'); assert.match(a.found, /client_max_body_size/); assert.equal(a.source, 'https://stackoverflow.com/questions/2/x#21'); assert.match(a.by, /439 votes/); assert.match(a.text, /CC BY-SA 4\.0/); items = [ITEMS[3]]; const b = await open(t); assert.notEqual(b.stage, 'answered'); assert.match(JSON.stringify(b.lacks), /voted for or accepted/);
});

await finish('remedy-proof.mjs', [
  ['a question of another number fits too', 'node/remedy.mjs', 'if (figures.some((f) =>', 'if (figures.length > 99 && figures.some((f) =>'],
  ['an answer nobody voted for counts', 'node/remedy.mjs', '(x.is_accepted || x.score > 0)', '(x.is_accepted || x.score > -99)'],
  ['a lament counts as an answer', 'node/sonarjudge.mjs', '(remedies(b) && !laments(b.slice(0, 300)) && own.every((w) => u.f.includes(w)))', '(b.length > 0)'],
  ['"No entry found" is read as an answer', 'node/sonarjudge.mjs', "if (NOTHING1.test(t.replace(", "if (0 && NOTHING1.test(t.replace("],
  ['the latest needs no number', 'node/sonarjudge.mjs', '(!LATEST.test(goal) || NEWEST.test(fold(b)))', 'true'],
  ['a format need not stand there', 'node/sonarjudge.mjs', 'if (FORMATS.test(w.w)) { w.must = true;', 'if (FORMATS.test(w.w)) { w.must = false;'],
  ['the forum is asked for "fix"', 'node/remedy.mjs', "return l.length > 1 ? l.join(' ')", "return l.length > 99 ? l.join(' ')"],
  ['a number out of the example instead of the service', 'node/sonarjudge.mjs', "if (kind === 'service.find' && from.about && !first.u.row) out.line", "if (0 && kind === 'service.find' && from.about && !first.u.row) out.line"],
  ['a forum without an answer is called answered', 'node/sonaropen.mjs', "class: kind, stage: 'opened', lacks: ['an answer to this very question", "class: kind, stage: 'answered', lacks: ['an answer to this very question"],
]);
