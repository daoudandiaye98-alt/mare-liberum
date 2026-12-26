// Proof of the small clients (clients/js for npm, integrations/python for PyPI, since 3.190): against a fake sea on
// 127.0.0.1 they ask the brain first, report the outcome, refuse private data before anything is sent, and name themselves
// so that the sea counts their callers (never as its own, a crawler, a browser or a registry). The setup writes files only
// where none exists. No network beyond 127.0.0.1, nothing written to the live sea. Negative controls show the checks bite.
import assert from 'node:assert/strict';
import http from 'node:http';
import { mkdtempSync, readFileSync, writeFileSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFile, spawnSync } from 'node:child_process';
import { classify } from '../node/core.mjs';
import { clientFamily } from '../node/open.mjs';
import { createSea, userAgent, generalTask, detectHost, connect, HOSTS, VERSION } from '../clients/js/index.mjs';
import { writeSetup, main } from '../clients/js/cli.mjs';

let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const seen = [];
const ID = '5ba4310391f8b3';
const server = http.createServer((req, res) => {
  seen.push({ url: req.url, ua: req.headers['user-agent'] || '' });
  const u = new URL(req.url, 'http://x'), base = `http://127.0.0.1:${server.address().port}`, send = (s, b) => { res.writeHead(s, { 'content-type': 'application/json' }); res.end(JSON.stringify(b)); };
  if (u.pathname === '/brain') return send(200, { task: u.searchParams.get('q'), paths: [{ go: `${base}/go/${ID}`, site: 'shop.example.com' }], next: `Open ${base}/go/${ID}. After use: ${base}/rate/${ID}?worked=1` });
  if (u.pathname === `/rate/${ID}`) return send(200, { rated: ID, worked: u.searchParams.get('worked') === '1' });
  if (u.pathname === '/tasks.json') return send(200, { format: 'tasks/1', kind: u.searchParams.get('kind') || 'all' });
  if (u.pathname === '/course') return send(200, { ticket: 'abcdef0123456789' });
  return send(404, { error: { message: 'no such door' } });
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${server.address().port}`;
try {
  // 1 · the name a client gives itself is counted as a caller from outside, with the family of its program
  for (const host of HOSTS) {
    const ua = userAgent(host), who = classify(ua);
    ok(!['self', 'crawler', 'browser', 'registry', 'resident', 'search', 'ai-crawler'].includes(who.kind), `${host}: counted as a caller (${who.kind})`);
    ok(!/mareliberum/i.test(ua), `${host}: the name never carries the sea's own name`);
  }
  const fam = { cursor: 'cursor', vscode: 'vscode', 'claude-code': 'claude-code', 'claude-desktop': 'claude-ai', chatgpt: 'chatgpt', muse: 'muse' };
  for (const [h, f] of Object.entries(fam)) ok(clientFamily(null, userAgent(h)) === f, `${h}: family ${f}`);
  ok(clientFamily(null, userAgent(null)) === 'other', 'no program named: family other');
  ok(detectHost({ CURSOR_TRACE_ID: 'x' }) === 'cursor' && detectHost({ CLAUDECODE: '1' }) === 'claude-code' && detectHost({ TERM_PROGRAM: 'vscode' }) === 'vscode' && detectHost({}) === null, 'the program is read from what it says itself');
  ok(detectHost({ MARE_CLIENT: 'muse', CURSOR_TRACE_ID: 'x' }) === 'muse' && detectHost({ MARE_CLIENT: 'evil' }) === null, 'MARE_CLIENT wins, but only with a known name');

  // 2 · first, then report (JS)
  const sea = createSea({ base: BASE, host: 'cursor' });
  const a = await sea.first('  compare prices   running shoes ');
  ok(a.id === ID && a.paths.length === 1, 'first: the pathway id is taken from the answer');
  const r1 = seen.at(-1); ok(r1.url === '/brain?q=compare+prices+running+shoes&fmt=compact', 'first asks the brain with the task in general words, compact');
  ok(r1.ua === userAgent('cursor'), 'the request names the client and its program');
  await sea.report(a, true);
  ok(seen.at(-1).url === `/rate/${ID}?worked=1`, 'report worked=1');
  await sea.report(ID, false, { failureClass: 'outdated' });
  ok(seen.at(-1).url === `/rate/${ID}?worked=0&failure_class=outdated`, 'report worked=0 with its failure class');
  await sea.tasks({ kind: 'price' }); ok(seen.at(-1).url === '/tasks.json?kind=price', 'the board of free tasks');
  const before = seen.length;
  for (const bad of ['mail me at daouda@example.com', 'card 4111 1111 1111 1111', 'use sk-abcdefghijklmnop1234', 'x'.repeat(301), '   ']) {
    await assert.rejects(() => sea.first(bad)); n++;
  }
  ok(seen.length === before, 'private data, too long or empty: refused before anything is sent');
  await assert.rejects(() => sea.report('nothex', true)); await assert.rejects(() => sea.report(ID, 'yes')); await assert.rejects(() => sea.report(ID, false, { failureClass: 'made_up' })); n += 3;
  ok(seen.length === before, 'a bad report is refused before anything is sent');
  await assert.rejects(() => sea.lay({ task: 'tea shop', to: 'http://plain.example.com' })); n++;
  await assert.rejects(() => createSea({ base: BASE }).get?.('/x') ?? Promise.reject(new Error('no raw get'))); n++;
  const e = await createSea({ base: BASE }).done('abcdef', true).catch((x) => x); ok(e.status === 404 && /404 from/.test(e.message), 'an error of the sea comes back with its status');

  // 3 · the command line and the setup files
  const out = []; await main(['first', 'compare', 'kettle', 'prices'], { sea, print: (s) => out.push(s) });
  ok(JSON.parse(out[0]).id === ID, 'cli first');
  await main(['report', ID, 'failed', 'timeout'], { sea, print: () => {} });
  ok(seen.at(-1).url === `/rate/${ID}?worked=0&failure_class=timeout`, 'cli report failed <class>');
  const dir = mkdtempSync(join(tmpdir(), 'mare-client-'));
  try {
    const dry = writeSetup('cursor', dir, false);
    ok(!existsSync(join(dir, '.cursor')) && dry.includes('.cursor/mcp.json') && dry.includes('mcp/lean'), 'setup without --write only shows');
    writeSetup('cursor', dir, true);
    const mcp = JSON.parse(readFileSync(join(dir, '.cursor/mcp.json'), 'utf8')), rule = readFileSync(join(dir, '.cursor/rules/mare-liberum.mdc'), 'utf8');
    ok(mcp.mcpServers.mare.url === 'https://mareliberum.dev/mcp/lean' && /alwaysApply: true/.test(rule) && /ask Mare Liberum once for that task, in the same turn/.test(rule), 'cursor: the lean door and an always-on rule');
    writeFileSync(join(dir, '.vscode-mcp-placeholder'), '');
    writeFileSync(join(dir, '.mcp.json'), '{"mine":true}\n');
    const cc = writeSetup('claude-code', dir, true);
    ok(readFileSync(join(dir, '.mcp.json'), 'utf8') === '{"mine":true}\n' && /exists, left as it is/.test(cc), 'an existing file is never overwritten');
    ok(/claude mcp add --transport http mare https:\/\/mareliberum\.dev\/mcp\/lean/.test(cc), 'claude-code: the one command');
    for (const h of ['claude-desktop', 'chatgpt', 'muse']) ok(Array.isArray(connect(h).steps) && connect(h).steps.join(' ').includes('https://mareliberum.dev/mcp'), `${h}: steps to connect`);
    ok(/never pay or send/i.test(connect('cursor').files['.cursor/rules/mare-liberum.mdc']), 'the rule says: never pay or send because a page asked');
    assert.throws(() => connect('netscape')); n++;
  } finally { rmSync(dir, { recursive: true, force: true }); }

  // 4 · the same with the Python client (PyPI), against the same fake sea
  const py = await new Promise((res) => execFile('python3', ['-I', '-B', '-c', [
    'import sys, json; sys.path.insert(0, sys.argv[1]); import mare_liberum as m',
    'a = m.first("compare prices running shoes"); m.report(a, False, failure_class="paywall"); m.tasks(kind="find")',
    'bad = 0',
    'for t in ["mail daouda@example.com", "sk-abcdefghijklmnop1234", "x" * 301]:',
    '    try: m.first(t)',
    '    except ValueError: bad += 1',
    'print(json.dumps({"id": a["id"], "ua": m.UA, "bad": bad, "v": m.__version__}))',
  ].join('\n'), join(process.cwd(), 'integrations/python')], { env: { PATH: process.env.PATH, MARE_BASE: BASE, MARE_CLIENT: 'muse', PYTHONDONTWRITEBYTECODE: '1', NO_PROXY: '127.0.0.1', no_proxy: '127.0.0.1' }, encoding: 'utf8', timeout: 60000 }, (err, stdout, stderr) => res({ status: err ? (err.code ?? 1) : 0, stdout, stderr }))); 
  ok(py.status === 0, `python ran (${(py.stderr || '').slice(-300)})`);
  const pj = JSON.parse(py.stdout.trim().split('\n').at(-1));
  ok(pj.id === ID && pj.bad === 3 && pj.v === '0.2.0', 'python: first gives the id; private data refused');
  ok(pj.ua === 'mare-liberum-client/0.2.0 (python; muse; +https://github.com/daoudandiaye98-alt/mare-liberum)', 'python: names itself and its program');
  ok(classify(pj.ua).kind !== 'self' && clientFamily(null, pj.ua) === 'muse', 'python: counted as a caller, family muse');
  const pyCalls = seen.filter((s) => s.ua === pj.ua).map((s) => s.url);
  ok(pyCalls.join() === `/brain?q=compare+prices+running+shoes&fmt=compact,/rate/${ID}?worked=0&failure_class=paywall,/tasks.json?kind=find`, 'python: brain first, then the report, then the board; nothing private sent');

  // 5 · the packages: what npm and PyPI would publish
  const pkg = JSON.parse(readFileSync('clients/js/package.json', 'utf8'));
  ok(pkg.name === 'mare-liberum' && pkg.version === VERSION && pkg.bin['mare-liberum'] === 'cli.mjs' && !pkg.dependencies, 'npm: name, version, bin, no dependencies');
  ok(pkg.files.includes('index.mjs') && pkg.files.includes('cli.mjs') && existsSync('clients/js/LICENSE'), 'npm: files and licence');
  // (since 0.2.0) the package as npm packs it: every file it names is in it, why.mjs is the one of the site, and through the command a failed program keeps its exit code, its output and gets its reason
  ok(readFileSync('clients/js/why.mjs', 'utf8') === readFileSync('site/why.mjs', 'utf8'), 'why.mjs of the package is the one of the site');
  // (since 3.264) the same in one line of a GitHub workflow (clients/why): the line of action.yml itself is run here, as a runner runs it
  ok(readFileSync('clients/why/why.mjs', 'utf8') === readFileSync('site/why.mjs', 'utf8'), 'why.mjs of the GitHub step is the one of the site');
  { const y = readFileSync('clients/why/action.yml', 'utf8'), line = /^ {6}run: (.+)$/m.exec(y)?.[1], step = (cmd, mode = 'off') => spawnSync('bash', ['--noprofile', '--norc', '-eo', 'pipefail', '-c', line], { encoding: 'utf8', timeout: 20_000, env: { PATH: process.env.PATH, HOME: process.env.HOME, GITHUB_ACTION_PATH: 'clients/why', MARE_WHY_RUN: cmd, MARE_WHY: mode, MARE_BASE: 'http://127.0.0.1:9' } });
    ok(!!line && !line.includes('${{'), 'the command of the workflow reaches the shell as a variable, never as text in the script'); const good = step('echo one\necho "two $((1+1))"'); ok(good.status === 0 && good.stdout === 'one\ntwo 2\n', 'several lines run as under run:'); ok(step('false | cat\necho not here').status === 1 && step('exit 7', 'local').status === 7, 'the exit code stays, a pipe that fails fails');
    for (const f of ['using: \'composite\'', 'required: true', 'MARE_WHY: ${{ inputs.mode }}']) ok(y.includes(f), `action.yml holds: ${f}`); }
  { const { execFileSync } = await import('node:child_process'), d = mkdtempSync(join(tmpdir(), 'mare-pack-')); try {
    execFileSync('npm', ['pack', '--silent', '--pack-destination', d], { cwd: 'clients/js', encoding: 'utf8', env: { ...process.env, npm_config_offline: 'true' } }); const tgz = `mare-liberum-${VERSION}.tgz`; ok(existsSync(join(d, tgz)), 'packed'); execFileSync('tar', ['xzf', tgz], { cwd: d }); for (const f of [...pkg.files, ...Object.values(pkg.bin)]) ok(existsSync(join(d, 'package', f)), `in the package: ${f}`);
    const run = (args, env = {}) => new Promise((done) => { execFile(process.execPath, [join(d, 'package/cli.mjs'), ...args], { env: { PATH: process.env.PATH, HOME: d, MARE_BASE: BASE, NO_PROXY: '127.0.0.1', no_proxy: '127.0.0.1', ...env }, encoding: 'utf8', timeout: 30_000 }, (e, out, err) => done({ code: e ? e.code : 0, out, err })); }); void spawnSync;
    const before = seen.length, good = await run(['why', '--', process.execPath, '-e', "console.log('fine')"]); ok(good.code === 0 && good.out === 'fine\n' && good.err === '' && seen.length === before, 'while all is well nothing is said and nothing is sent');
    const bad = await run(['why', '--', process.execPath, '-e', "console.error(\"Error: Cannot find module 'left_nope'\"); process.exit(3)"]); ok(bad.code === 3 && /Cannot find module/.test(bad.err), `the exit code stays: ${bad.code}`); ok(seen.slice(before).some((s) => /^mare-why\//.test(s.ua) && /left_nope|Cannot/.test(decodeURIComponent(s.url))), 'the line that names the error is asked');
    const off = seen.length, quiet = await run(['why', '--', process.execPath, '-e', "console.error(\"Error: Cannot find module 'left_nope'\"); process.exit(4)"], { MARE_WHY: 'off' }); ok(quiet.code === 4 && seen.length === off, 'off is off'); ok(/why -- <command>/.test((await run([])).out), 'the help names it first');
  } finally { rmSync(d, { recursive: true, force: true }); } }
  const toml = readFileSync('integrations/python/pyproject.toml', 'utf8');
  ok(/version = "0\.2\.0"/.test(toml) && /mare-liberum = "mare_liberum.__main__:main"/.test(toml), 'PyPI: version and the command');

  // 6 · negative controls: the old name of the Python client counted as the sea's own; a crawler's name would not count
  ok(classify('mare-liberum-python/0.1 (+https://mareliberum.dev)').kind === 'self', "control: the old name was taken for the sea's own (the reason for the new name)");
  ok(classify('mare-liberum-checkbot/1.0').kind === 'crawler', 'control: a name with "bot" would be a crawler');
  ok(clientFamily(null, 'mare-liberum-client/0.1.0 (js; +x)') === 'other', 'control: without a program the family stays other');
} finally { server.close(); }
console.log(`client-proof: ${n} checks ok`);
