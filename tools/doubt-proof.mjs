// Mare Liberum · proof that a line is not called an answer when something speaks against it (since 3.262, node/doubt.mjs, node/sonarjudge.mjs, node/remedy.mjs)
//   nine      each of the nine reasons on the very line that was wrong on 25 December 2026 (docs/omega2/blind/set-7.json), and a right line of the same kind that stays
//   road      a question about the size of a pool is not sent to the shops
//   next      a forum's second answer is taken where the first one is about another question
//   maker     what the maker of a fact says and what two places say stays verified; the text of a doubted answer is still handed over, with what it lacks
// Negative controls at the end. No network. node tools/doubt-proof.mjs [--no-controls]
import assert from 'node:assert/strict';
import { proof, say, finish, noNetwork } from './omega-kit.mjs';
noNetwork(); const { doubtOf, turned } = await import('../node/doubt.mjs'), { judge, classOf } = await import('../node/sonarjudge.mjs'), { remedyOf, votedOf, troubled } = await import('../node/remedy.mjs'), { marksOf } = await import('../node/sonarjudge.mjs');
const no = (goal, line, rx, o = {}) => { const w = doubtOf({ goal, line, ...o }); assert.ok(w, `${goal} | nothing speaks against: ${line}`); assert.match(w, rx, goal); }, yes = (goal, line, o = {}) => assert.equal(doubtOf({ goal, line, ...o }), null, `${goal} | ${line}`);

say('nine reasons');
await proof('the question said again under other names, and the head of a feed, are no answers', () => {
  no('sqlalchemy QueuePool limit of size 5 overflow 10 reached', 'ask: mh5mt9y2ih · need: sqlalchemy QueuePool limit size 5 overflow 10 reached · size: 5 · topic: sqlalchemy queuepool limit overflow reached', /the question again/);
  yes('running shoes size 44 that ship to Germany', 'need: running shoes size 44 · pick: Hoka Clifton 9 · price: 129.95 EUR · store: Bergfreunde'); no('arxiv paper that introduced the transformer architecture', 'https://arxiv.org/api/WKTMnE5JLB4irneEqT1Ze78MHJI arXiv Query: search_query=all:introduced OR all:transformer', /head of the list/); yes('arxiv paper on attention', 'Attention Is All You Need, arXiv:1706.03762, 2017');
  no('doi of the AlphaFold 2 paper', "title: An Overview of Alphafold's Breakthrough · doi: https://doi.org/10.3389/frai.2022.875587", /a topic, not a title/, { source: 'https://api.openalex.org/works?search=doi+AlphaFold+2' }); yes('doi of the paper Highly accurate protein structure prediction with AlphaFold', 'title: Highly accurate protein structure prediction with AlphaFold · doi: 10.1038/s41586-021-03819-2', { source: 'https://api.openalex.org/works?search=x' });
});
await proof('a limit, a fee and a year need their number; a trouble that names a limit does not', () => {
  no('github rest api rate limit for authenticated users', 'GitHub - deckar01/ratelimit: API Rate Limit Decorator.', /the number/); yes('github rest api rate limit for authenticated users', 'All of these requests count towards your personal rate limit of 5,000 requests per hour.'); no('half life of carbon 14', 'The History of Carbon-14 Is Way More Thrilling Than You Think', /the number/); yes('half life of carbon 14', 'Carbon-14 has a half-life of 5,730 years.'); yes('github rate limit', 'There is no limit for them: unlimited.');
  no('stripe fee for european cards', "Good news! We're lowering our prices for our European users.", /the fee itself/); yes('stripe fee for european cards', '1.5% + €0.25 for standard European cards'); yes('is there a fee for a SEPA transfer', 'SEPA transfers are free of charge in most banks');
  no('year the World Wide Web was invented', 'title: History of the World Wide Web · excerpt: Tim Berners-Lee invented the World Wide Web while…', /the year/); yes('year the World Wide Web was invented', 'Tim Berners-Lee invented the World Wide Web in 1989.'); yes('error: maximum call stack size exceeded', 'A function calls itself without a base case. Look for the recursive call.');
});
await proof('who holds an office is neither the deputy nor the one whose term is over', () => {
  no('who is the managing director of the IMF', 'title: Gita Gopinath · excerpt: deputy managing director of the International Monetary Fund (IMF) from 2022 to 2025.', /deputy/); no('who is the managing director of the IMF', 'Christine Lagarde was managing director of the IMF from 2011 to 2019.', /term .* is over/); no('wer ist Bundeskanzler von Deutschland', 'Olaf Scholz, ehemaliger Bundeskanzler', /former/);
  yes('who is the managing director of the IMF', 'Kristalina Georgieva is the managing director of the IMF, in office since 2019.'); yes('who is the vice president of the United States', 'JD Vance is the vice president of the United States.');
});
await proof('the other way round, the opposite, another number and another question; the same words the right way stay', () => {
  const so = (goal, title, line, rx, body = '') => (rx ? no(goal, line, rx, { title, voted: true, body }) : yes(goal, line, { title, voted: true, body }));
  so('python convert string to datetime', 'Convert datetime object to a String of date only in Python', 'You can use strftime to help you format your date.', /other way round/); so('python convert string to datetime', 'Convert string "Jun 1 2005 1:33PM" into datetime', 'datetime.strptime parses an input string', null); assert.equal(turned('mkv to mp4', 'How to convert mp4 to mkv'), true); assert.equal(turned('mkv to mp4', 'Convert MKV to MP4 with ffmpeg'), false);
  so('sql query to find duplicate rows', 'Remove duplicate rows in MySQL', 'A really easy way to do this is to add a UNIQUE index', /opposite/); so('sql query to find duplicate rows', 'Finding duplicate values in a SQL table', 'SELECT name, COUNT(*) FROM users GROUP BY name HAVING COUNT(*) > 1', null); so('how to list all installed packages with pip and their versions', 'Get list of all available pip packages and their latest versions', 'See PyPI Simple API', /opposite/);
  so('error: RPC failed; HTTP 413 curl 22 git push', 'error: RPC failed; curl transfer closed with outstanding read data remaining', 'It happens more often than not, I have to clone a decently huge git repository.', /^413/); so('error: RPC failed; HTTP 413 curl 22 git push', 'Git push error: RPC failed; result=22, HTTP code = 413', 'If you get error 413, the issue lies with the server, not git: raise client_max_body_size.', null);
  so('openssl command to show certificate expiry date of a website', 'How do we specify the expiry date of a certificate when creating the public key', "The RSA private/public key don't have dates in them so they don't expire.", /another one/); so('nginx 502 bad gateway upstream php-fpm', '502 Bad gateway nginx with PHP-FPM under high load', 'With PHP FPM, requests are handed off from nginx to the php-fpm process', null);
});
await proof('a story and an announcement state nothing, and a sentence about something else does not say when this was', () => {
  no('api to send sms programmatically', 'Show HN: Twizo API – Programmatically Send SMS. (2017-06-03) 5 points and 0 comments on Hacker News', /announcement/); no('payment provider for small shops', 'I got this in the mail: good news for our users', /story/); yes('api to send sms programmatically', 'Twilio Programmable Messaging: send and receive SMS with one POST');
  no('Wann wurde die Bundesrepublik Deutschland gegründet', 'Die Deutsche Bundesbank wurde 1957 als Zentralbank der Bundesrepublik Deutschland gegründet.', /something else/); yes('Wann wurde die Bundesrepublik Deutschland gegründet', 'Die Bundesrepublik Deutschland wurde am 23. Mai 1949 gegründet.'); yes('when was the Treaty of Westphalia signed', 'It was signed in October 1648 in Osnabrück and Münster.'); yes('when was the Eiffel Tower built', 'Construction of the Eiffel Tower was completed in 1889.');
});

say('road');
await proof('the size of a pool or a font is no size of something to buy; a shoe and a jacket are', async () => {
  const { exactOf, readTask } = await import('../node/route.mjs'), shop = (q) => (exactOf(readTask(q)) || []).some((x) => x.id === 'sea-decide'); for (const q of ['sqlalchemy QueuePool limit of size 5 overflow 10 reached', 'css font size 12 to rem', 'postgres page size 8', 'eu 27 member states']) assert.equal(shop(q), false, q); for (const q of ['running shoes size 44 that ship to Germany', 'Wanderschuhe Größe 43', 'winter jacket eu 38']) assert.equal(shop(q), true, q);
});

say('next');
await proof('the second question of a forum is taken where the first one is about something else, in the interface and in the rows of the search', () => {
  const goal = 'sql query to find duplicate rows', q = (title, body, score, id) => ({ title, link: `https://stackoverflow.com/questions/${id}/x`, tags: ['sql'], answers: [{ answer_id: id, body: `<p>${body}</p>`, score, is_accepted: true }] }), items = [q('Remove duplicate rows in MySQL', 'Add a UNIQUE index on the three columns with ALTER IGNORE TABLE.', 900, 1), q('SQL query to find duplicate rows in a table', 'Group by the columns: SELECT a, COUNT(*) FROM t GROUP BY a HAVING COUNT(*) &gt; 1', 40, 2)];
  assert.match(remedyOf(items, marksOf(goal), !troubled(goal), goal)?.title || '', /find duplicate/); const day = 'python convert string to datetime', rows = [{ title: 'Convert datetime to string in Python', url: 'https://stackoverflow.com/questions/1/a', body: 'Answer (900 votes, accepted; python, datetime, string): `t.strftime("%m/%d/%Y")` gives the day as text.' }, { title: 'Convert string to datetime in Python', url: 'https://stackoverflow.com/questions/2/b', body: 'Answer (40 votes, accepted; python, datetime, string): `datetime.strptime(s, "%m/%d/%Y")` reads it.' }]; assert.equal(votedOf(rows, marksOf(day), true, day)?.row.url, rows[1].url);
});

say('maker');
await proof('the maker of a fact and two places that agree stay verified; a doubted line is opened, says what it lacks, and is not lost', () => {
  const tax = judge('country.tax', 'VAT rate in Hungary', '{"country_code":"HU","standard_rate":27}', { endpoint: 'https://api.vatcomply.com/vat_rates?country_code=HU' }); assert.equal(tax.stage, 'verified');
  const g = 'who is the managing director of the IMF', t = '# Results for: x\n\n1. [Gita Gopinath](https://example.org/gopinath)\n   Gita Gopinath is the deputy managing director of the IMF, the International Monetary Fund.\n', r = judge(classOf(g), g, t, { endpoint: 'https://mare.test/search?format=json&q=x' }); assert.equal(r.stage, 'opened'); assert.ok(r.lacks.length);
  const ok = '# Results for: x\n\n1. [Kristalina Georgieva](https://example.org/georgieva)\n   Kristalina Georgieva is the managing director of the IMF.\n', s = judge(classOf(g), g, ok, { endpoint: 'https://mare.test/search?format=json&q=x' }); assert.equal(s.stage, 'answered', JSON.stringify(s));
});

const D = 'node/doubt.mjs';
await finish('doubt-proof.mjs', [
  ['any size is the size of a shoe', 'node/route.mjs', '&& !OTHER_SIZE.test(low)', ''],
  ['the judge does not ask what speaks against it', 'node/sonarjudge.mjs', "return why ? { stage: 'opened', lacks: [why] } : r;", 'return r;'],
  ['a forum takes the first answer that fits', 'node/remedy.mjs', 'if (goal && doubtOf({ goal, line: r.body', 'if (false && doubtOf({ goal, line: r.body'],
  ['the deputy holds the office', D, 'if (!LESSER.test(`${g} `) && rx.test(l))', 'if (false)'],
  ['the other way round is the same', D, 'if (head && turned(goal, title))', 'if (false)'],
  ['remove is as good as find', D, 'if (head && opposed(g, head))', 'if (false)'],
  ['an error of another number will do', D, 'if (own.some((x) => !all.includes(x)))', 'if (false)'],
  ['a limit needs no number', D, 'if (!made && !trouble && FIGURE.test(goal)', 'if (false && FIGURE.test(goal)'],
  ['the question is its own answer', D, 'if (fresh.length < 2)', 'if (false)'],
  ['whatever was founded, a year is a year', D, '.length * 2 < own.length)', '.length < 0)'],
]);
