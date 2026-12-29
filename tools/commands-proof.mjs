// Mare Liberum · proof of the line for the terminal (node/commands.mjs, config/known/commands.tsv.gz), since 3.262
//   right     questions as agents ask them, each with the line that does it
//   harm      the wrong line is worse than none: from the container to the host is not the way back, find is not delete, what is installed is listed and not installed, one is not
//             all, a git command everybody has and not one of an add-on
//   none      a library, a trouble, a word with two meanings, a recipe, two programs that fit alike: no line
//   form      the source, its licence and the manual are named; it is an answer and never "verified"; the node gives it without asking anybody else
// Negative controls at the end. No network. node tools/commands-proof.mjs [--no-controls]
import assert from 'node:assert/strict';
import { proof, say, finish, noNetwork, nodeOf } from './omega-kit.mjs';
noNetwork(); const { commandOf, sizeOf, COMMANDS } = await import('../node/commands.mjs'), is = (goal, rx) => { const r = commandOf(goal); assert.ok(r, `${goal}: no line`); assert.match(r.line, rx, goal); return r; }, no = (goal) => assert.equal(commandOf(goal)?.line, undefined, goal);

await proof('thirteen questions of a builder, each with its line', () => {
  is('openssl command to show certificate expiry date of a website', /^openssl s_client -connect .*-noout -dates$/); is('git command to delete a remote branch', /^git push <\S+> --delete/); is('how to list all installed packages with pip and their versions', /^pip list$/); is('git rename branch', /^git branch --move/); is('how to undo the last git commit but keep the changes', /^git reset HEAD~$/); is('docker remove all stopped containers', /^docker container (?:rm|prune)/); is('bash command to count lines in a file', /^wc --lines/); is('docker list running containers', /^docker (?:container ls|ps|compose ps)/);
  is('git create a new branch and switch to it', /^git (?:switch --create|checkout -b)/); is('convert markdown to pdf command line', /^pandoc .*\.pdf>$/); is('ffmpeg extract audio from video command', /^ffmpeg .* -vn/); is('how to remove a package with apt', /apt remove/); is('openssl generate self signed certificate command', /^openssl req .*-x509/);
});
await proof('the other way round, the opposite, the other state and more than was asked for get no wrong line', () => {
  assert.match(is('docker copy file from container to host', /^docker (?:container )?cp /).line, /cp <container_name>:/); assert.match(is('docker copy a file from the host to a container', /^docker (?:container )?cp /).line, /cp <path\/to\/file_or_directory_on_host>/); assert.doesNotMatch(commandOf('how to list all installed packages with pip')?.line || '', /install/); assert.doesNotMatch(commandOf('git show merged branches command')?.line || '', /delete|-d\b/); no('kubernetes list pods in all namespaces kubectl command'); no('git squash last 3 commits'); assert.doesNotMatch(commandOf('linux command to create an empty file')?.line || '', /no-create/); no('git undo a merge'); for (const g of ['docker command for unused images', 'cargo command for the entire target directory', 'brew command to show deleted dependencies of a formula as a tree']) no(g); // nobody said delete; and what was deleted is not what is there
});
await proof('what is no question for a prompt, what is a trouble and what two programs do alike gets none', () => {
  for (const g of ['how to make coffee at home', 'how to find a good dentist in berlin', 'cheapest command strips for posters', 'linux command line course for beginners', 'python library for reading excel files', 'python convert string to datetime', 'sql query to find duplicate rows', 'fatal: refusing to merge unrelated histories git', 'docker command error while building an image from a dockerfile in the current directory', 'cargo fix command fails, the code already has compiler errors', 'docker no space left on device', 'what is the meaning of git', 'open source alternative to docker desktop', 'latest version of git', 'who wrote the find command', 'how to make friends', 'how to kill time at the airport', 'git', '']) no(g);
});
await proof('source, licence and manual are named; the node gives the line at once and calls it answered, not verified', async () => {
  const s = sizeOf(); assert.ok(s.examples > 25_000 && s.commands > 5_000, JSON.stringify(s)); const r = is('git command to delete a remote branch', /push/); assert.match(r.at, /^https:\/\/github\.com\/tldr-pages\/tldr\/blob\/main\/pages\/common\/git-/); assert.match(r.docs, /git-scm\.com/); assert.match(r.text, /tldr-pages, CC BY 4\.0/); assert.equal(COMMANDS.licence, 'CC BY 4.0');
  const N = await nodeOf(), j = (await N.ask('/brain?fmt=beside&q=git+command+to+list+tags')).j; assert.equal(j.stage, 'answered'); assert.match(j.value, /^git tag/); assert.match(j.source, /tldr-pages/); assert.match(j.name, /CC BY 4\.0/); const took = []; for (const q of ['git+rename+branch', 'git+create+a+new+branch+and+switch+to+it', 'docker+remove+all+stopped+containers', 'git+rename+branch']) { const t0 = Date.now(); await N.ask(`/brain?fmt=beside&q=${q}`); took.push(Date.now() - t0); } assert.ok(Math.min(...took) < 1000, `the quickest of four took ${Math.min(...took)} ms`);
  // (since 3.272) what the code book has run itself comes before the line somebody else wrote down
  const own = (await N.ask('/brain?fmt=beside&q=git+command+to+delete+a+remote+branch')).j; assert.equal(own.stage, 'verified'); assert.match(own.value + own.text, /git push origin --delete/); assert.match(own.source, /git-scm\.com/);
  const tool = (await N.ask('/brain?fmt=beside&q=python+library+for+reading+excel+files')).j; assert.match(tool.name, /toolbox/, 'the toolbox is asked first');
});

const C = 'node/commands.mjs';
await finish('commands-proof.mjs', [
  ['the way back is the same way', C, '|| turned(g, r.does)) continue;', ') continue;'],
  ['a line may delete though nobody asked', C, '(mine.has(0) && !deeds.has(0))', 'false'],
  ['the deed asked for may be missing', C, '[...deeds].some((d) => !mine.has(d))', 'false'],
  ['installed is an order to install', C, "want.some((w) => w[0] === '=' && !r.own.includes(w))", 'false'],
  ['an add-on is taken for git', C, "!(/^git /.test(h[0]) && !/git-scm\\.com|git-lfs/.test(h[3]))", 'true'],
  ['a trouble gets a line', C, 'if (troubled(g) || ', 'if ('],
  ['a word with two meanings is a command', C, "(!WORDS.has(w) || (asks && low.length < 6 && low[0] === w))", 'true'],
  ['the licence is not named', C, '(tldr-pages, ${COMMANDS.licence})', ''],
]);
