// Mare Liberum · the dock: the sea's own place for its code (since 3.222), so that nothing here needs GitHub. On this server:
//   read       git clone https://mareliberum.dev/dock/mare-liberum.git, and the pages under /dock: files, commits, differences
//   change     a session sends a branch as a signed bundle (POST /_ship, node/ship.mjs) and opens a change with a title, a text and
//              the results of its proofs; notes hang on it; it is merged by a signed delivery of main, as before
//   live       the updater (root, deploy/update.sh) takes main from its own copy, never from this folder
// Who may do what: everyone reads (the code is open, MIT). Writing needs a key the owner's database names as valid now, and every
// request is signed with it. This folder belongs to the node, which has no rights on the server: whoever broke into the node could
// change what these pages show, never what the server runs. The updater checks each delivery again by itself.
// Everything from a repository is shown as text: names, files and messages are escaped, raw files are sent as plain text.
import { spawn } from 'node:child_process';
import { createGunzip, gunzipSync } from 'node:zlib';
import { createHash, randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync, renameSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { RX_KEY, signedBy, validKey, branchOk } from './ship.mjs';

export const DOCK = Object.freeze({ path: '/dock', name: 'mare-liberum', git: '/dock/mare-liberum.git', api: '/dock/api', first: 300, procs: 3, wait: 24, out: 8 * 1024 * 1024, file: 400_000, diff: 400_000, cacheBytes: 24 * 1024 * 1024,
  clones: 3, cloneMs: 240_000, perNet: 60, title: 300, body: 20_000, note: 5_000, notes: 200, changes: 3000, skew: 300, v: 'mare-dock/v1',
  // when main may move: the server builds in these minutes, and two restarts close together are felt by callers
  apartMin: 25, closed: Object.freeze([[35, 60], [0, 5]]), freeMB: 1000 });
const SHA = /^[0-9a-f]{40}$/, SHORT = /^[0-9a-f]{7,40}$/;
export { branchOk };
const pathOk = (p) => typeof p === 'string' && p.length <= 400 && !/[\0-\x1f]/.test(p) && !p.startsWith('-') && !p.split('/').some((x) => x === '' || x === '.' || x === '..');
const clean = (s, max) => String(s ?? '').replace(/\r\n?/g, '\n').replace(/[\0-\x08\x0b-\x1f\x7f]/g, '').trim().slice(0, max);
export const apiMessage = (body, at) => `${DOCK.v}\n${createHash('sha256').update(body).digest('hex')}\n${at}`;

// may main move now? { ok, why } from the clock, the last move and what the server says about itself. The minutes are those of
// Berlin, which are the minutes of UTC. A change is ready when its own proofs held at exactly this commit
export function mayMove({ now = Date.now(), last = 0, server = null } = {}) {
  const why = [], min = new Date(now).getUTCMinutes(); if (DOCK.closed.some(([a, b]) => min >= a && min < b)) why.push('the hour is closed from :35 to :05');
  const t = new Date(now), m = t.getUTCHours() * 60 + min; if (m >= 21 * 60 + 50 && m < 22 * 60 + 25) why.push('the daily build runs between 22:50 and 23:25'); if (m >= 3 * 60 + 30 && m < 3 * 60 + 50) why.push('the server may restart between 04:30 and 04:50');
  if (last && now - last < DOCK.apartMin * 60e3) why.push(`main moved ${Math.floor((now - last) / 60e3)} minutes ago, ${DOCK.apartMin} lie between two moves`);
  if (server?.building) why.push('a build is running'); if (server && Number(server.freeMemoryMB) < DOCK.freeMB) why.push(`the server has only ${server.freeMemoryMB} MB free`);
  return { ok: !why.length, why };
}

export function createDock({ dir, source = '', boot = '', archive = '', log = () => {}, now = () => Date.now(), spawnGit = spawn } = {}) {
  const repo = join(dir, 'sea.git'), book = join(dir, 'changes.json'), tmpDir = join(dir, 'tmp');
  const env = { PATH: process.env.PATH || '/usr/bin:/bin', HOME: dir, LC_ALL: 'C', GIT_TERMINAL_PROMPT: '0', GIT_OPTIONAL_LOCKS: '0', GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: join(dir, 'gitconfig') };
  let running = 0; const queue = [];
  const slot = () => new Promise((ok, no) => { if (running < DOCK.procs) { running++; return ok(); } if (queue.length >= DOCK.wait) return no(Object.assign(new Error('the dock is busy'), { busy: true })); queue.push(ok); });
  const free = () => { const n = queue.shift(); if (n) n(); else running--; };
  // one git command: its output as a buffer, cut at `max` bytes ({ out, cut, code }); it never sees a shell, and ends after `ms`
  async function git(args, { max = DOCK.out, ms = 15_000, cwd = repo } = {}) {
    await slot();
    try {
      return await new Promise((resolve) => {
        const c = spawnGit('git', ['-C', cwd, ...args], { env, stdio: ['ignore', 'pipe', 'pipe'] }), bufs = []; let n = 0, cut = false, err = '';
        const t = setTimeout(() => c.kill('SIGKILL'), ms); c.stdout.on('data', (d) => { if (cut) return; if (n + d.length > max) { bufs.push(d.subarray(0, max - n)); n = max; cut = true; c.kill(); } else { bufs.push(d); n += d.length; } }); c.stderr.on('data', (d) => { if (err.length < 2000) err += d; });
        c.on('error', (e) => { clearTimeout(t); resolve({ code: 127, out: Buffer.alloc(0), err: String(e?.message), cut: false }); }); c.on('close', (code) => { clearTimeout(t); resolve({ code: cut ? 0 : code ?? 1, out: Buffer.concat(bufs), err, cut }); });
      });
    } finally { free(); }
  }
  const text = async (args, o) => { const r = await git(args, o); return r.code === 0 ? r.out.toString('utf8') : null; }, line = async (args, o) => (await text(args, o))?.trim() || null;
  // answers about a commit never change: they are kept, the oldest leave first
  const kept = new Map(); let keptBytes = 0;
  async function still(key, fn) { const k = kept.get(key); if (k) { kept.delete(key); kept.set(key, k); return k.v; } const v = await fn(); if (v === null || v === undefined) return v; const size = 200 + (typeof v === 'string' ? v.length * 2 : JSON.stringify(v).length * 2); if (size < DOCK.cacheBytes / 4) { kept.set(key, { v, size }); keptBytes += size; while (keptBytes > DOCK.cacheBytes) { const [a, b] = kept.entries().next().value; kept.delete(a); keptBytes -= b.size; } } return v; }

  // ---- the book of changes: one file, written whole and put in place in one step
  let state = null, chain = Promise.resolve();
  const read = () => { if (state) return state; try { const j = JSON.parse(readFileSync(book, 'utf8')); if (j && typeof j.changes === 'object') state = j; } catch { if (existsSync(book)) { try { renameSync(book, `${book}.unreadable-${now()}`); } catch {} } } return (state ||= { next: DOCK.first, moved: 0, changes: {} }); };
  const write = () => { const f = `${book}.${randomBytes(4).toString('hex')}`; writeFileSync(f, JSON.stringify(state), { mode: 0o640 }); renameSync(f, book); };
  const serial = (fn) => { const run = chain.then(fn, fn); chain = run.then(() => {}, () => {}); return run; };
  // what was discussed and merged at GitHub before (archive/github-changes.json.gz): read once, never written
  let old = null; const past = () => { if (old) return old; old = new Map(); try { for (const c of JSON.parse(gunzipSync(readFileSync(archive))).changes) old.set(c.n, { ...c, from: 'github' }); } catch (e) { if (archive) log('mare_dock', `archive: ${e?.message}`); } return old; };

  async function start() {
    mkdirSync(tmpDir, { recursive: true, mode: 0o750 });
    // (the server's copy belongs to root and the dock to the node: git reads a repository of somebody else only when it is told so, and
    // the git it starts inside that repository has to hear it too, so it stands in a file and not in the surroundings)
    writeFileSync(join(dir, 'gitconfig'), `[safe]\n\tdirectory = ${source || '/nowhere'}\n\tdirectory = ${repo}\n`);
    if (!existsSync(join(repo, 'HEAD'))) { const r = await git(['init', '-q', '--bare', '-b', 'main', repo], { cwd: dir }); if (r.code !== 0) throw new Error(`git: ${r.err.slice(0, 200)}`); for (const [k, v] of [['transfer.fsckObjects', 'true'], ['gc.auto', '0'], ['uploadpack.allowFilter', 'true'], ['pack.threads', '1'], ['pack.windowMemory', '32m'], ['pack.deltaCacheSize', '16m'], ['core.hooksPath', '/dev/null']]) await git(['config', k, v]); }
    read(); await sync();
  }
  const head = (ref) => line(['rev-parse', '-q', '--verify', '--end-of-options', `${ref}^{commit}`]);
  const within = async (a, b) => (await git(['merge-base', '--is-ancestor', a, b])).code === 0;
  // main follows what the server itself took (its own copy, which only root writes): a newer main there is taken over; when the two
  // went apart the server is right, and what stood here is kept under lost/
  const sync = () => serial(async () => {
    if (!source || !existsSync(source)) return null;
    let at = null; for (const ref of ['refs/heads/main', 'refs/remotes/github/main']) { at = await line(['rev-parse', '-q', '--verify', `${ref}^{commit}`], { cwd: source }); if (at) break; }
    if (!at || !SHA.test(at)) return null; const mine = await head('refs/heads/main'); if (mine === at) return at;
    if ((await git(['cat-file', '-e', `${at}^{commit}`])).code !== 0) { const r = await git(['fetch', '-q', '--no-tags', source, `+${at}:refs/dock/live`], { ms: 180_000 }); if (r.code !== 0) { const q = await git(['fetch', '-q', '--no-tags', source, '+refs/heads/main:refs/dock/live'], { ms: 180_000 }); if (q.code !== 0) { log('mare_dock', `sync: ${r.err.slice(0, 160)}`); return null; } } }
    if (mine && await within(at, mine)) return mine;
    if (mine && !await within(mine, at)) await git(['update-ref', `refs/heads/lost/${mine.slice(0, 12)}`, mine]);
    await git(['update-ref', 'refs/heads/main', at]); await moved(at); return at;
  });
  // main has a new commit: every open change whose last commit is in it now is merged
  async function moved(commit) {
    const s = read(); for (const c of Object.values(s.changes)) if (c.state === 'open' && c.head && await within(c.head, commit)) { c.state = 'merged'; c.merged = { at: new Date(now()).toISOString(), commit }; c.updated = c.merged.at; }
    s.moved = now(); write();
  }

  // ---- deliveries: called by the door /_ship once the signature, the time and the sum hold. file: the bundle
  // a new main: only forward (the bundle must hold everything main has). false: main moved meanwhile, take it in and merge again
  const takeMain = (file, commit) => serial(async () => {
    const mine = await head('refs/heads/main'); if (mine === commit) return true; const heads = await line(['bundle', 'list-heads', file]); if (heads !== `${commit} refs/ship/main`) return null;
    if ((await git(['fetch', '-q', '--no-tags', file, '+refs/ship/main:refs/dock/in'], { ms: 120_000 })).code !== 0) return null;
    if (mine && !await within(mine, commit)) return false; await git(['update-ref', 'refs/heads/main', commit]); await moved(commit); return true;
  });
  // a branch: was is the commit the sender saw there ("0" × 40 for a new one), so nobody writes over somebody else's work
  const takeBranch = (file, { commit, branch, was }) => serial(async () => {
    if (!branchOk(branch) || !/^[0-9a-f]{40}$/.test(String(was))) return { ok: false, status: 400, why: 'the branch or what it was is malformed' };
    const cur = await head(`refs/heads/${branch}`) || '0'.repeat(40); if (cur === commit) return { ok: true, branch, commit, same: true }; if (cur !== was) return { ok: false, status: 409, why: `the branch stands at ${cur.slice(0, 12)} now; take that in first` };
    if (file) { const heads = await line(['bundle', 'list-heads', file]); if (heads !== `${commit} refs/ship/branch`) return { ok: false, status: 400, why: 'the bundle does not hold refs/ship/branch at this commit' }; const r = await git(['fetch', '-q', '--no-tags', file, '+refs/ship/branch:refs/dock/in'], { ms: 120_000 }); if (r.code !== 0) return { ok: false, status: 400, why: `the bundle could not be read: ${r.err.split('\n')[0].slice(0, 160)}` }; }
    const u = await git(['update-ref', `refs/heads/${branch}`, commit, cur]); if (u.code !== 0) return { ok: false, status: 400, why: 'the branch could not be written' };
    const s = read(), at = new Date(now()).toISOString(); for (const c of Object.values(s.changes)) if (c.state === 'open' && c.branch === branch) { c.head = commit; c.updated = at; } write();
    return { ok: true, branch, commit };
  });

  // ---- moves on changes, each a signed request (tools/dock.mjs)
  const find = (n) => read().changes[n] || past().get(Number(n)) || null;
  const act = (b) => serial(async () => {
    const s = read(), at = new Date(now()).toISOString(), by = clean(b.by, 40) || 'someone with a key', bad = (status, why) => ({ status, error: why });
    if (b.op === 'open') {
      const title = clean(b.title, DOCK.title).replace(/\s+/g, ' '); if (!title) return bad(400, 'a change needs a title'); if (!branchOk(b.branch)) return bad(400, 'the branch is malformed'); const h = await head(`refs/heads/${b.branch}`); if (!h) return bad(404, `there is no branch ${b.branch} here; send it first`);
      const same = Object.values(s.changes).find((c) => c.state === 'open' && c.branch === b.branch); if (same) return bad(409, `change ${same.n} is open for this branch already`); if (Object.keys(s.changes).length >= DOCK.changes) return bad(507, 'the book of changes is full');
      const n = s.next++; s.changes[n] = { n, title, body: clean(b.body, DOCK.body), branch: b.branch, head: h, by, state: 'open', draft: !!b.draft, opened: at, updated: at, notes: [] }; write(); return { status: 201, change: s.changes[n] };
    }
    const c = s.changes[b.n]; if (!c) return bad(404, `there is no change ${b.n} of the dock's own`);
    if (b.op === 'note') { const t = clean(b.text, DOCK.note); if (!t) return bad(400, 'a note needs words'); if (c.notes.length >= DOCK.notes) return bad(409, 'this change has enough notes'); c.notes.push({ at, by, text: t }); }
    else if (b.op === 'proofs') { const r = b.result || {}, list = (Array.isArray(r.list) ? r.list : []).slice(0, 400).map((x) => [clean(x?.[0], 60), x?.[1] === true, Math.max(0, Math.min(99999, Number(x?.[2]) || 0))]).filter((x) => x[0]); if (!SHA.test(String(r.commit)) || !list.length) return bad(400, 'the results need the commit and a list'); c.proofs = { commit: r.commit, at, by, secs: Math.max(0, Math.min(1e6, Number(r.secs) || 0)), list }; }
    else if (b.op === 'edit') { if (b.title !== undefined) c.title = clean(b.title, DOCK.title).replace(/\s+/g, ' ') || c.title; if (b.body !== undefined) c.body = clean(b.body, DOCK.body); if (b.draft !== undefined) c.draft = !!b.draft; }
    else if (b.op === 'close' || b.op === 'reopen') { if (c.state === 'merged') return bad(409, 'it is merged'); c.state = b.op === 'close' ? 'closed' : 'open'; }
    else return bad(400, 'op is one of open, note, proofs, edit, close, reopen');
    c.updated = at; write(); return { status: 200, change: c };
  });
  const server = () => { try { return JSON.parse(readFileSync(join(boot, 'status.json'), 'utf8')); } catch { return null; } };
  // is a change ready, and may main move now: what the tool asks before it merges, and what the page shows
  async function ready(c) {
    if (c.state !== 'open') return { ok: false, why: [`it is ${c.state}`] }; const why = [], p = c.proofs; if (c.draft) why.push('it is a draft');
    if (!p || p.commit !== c.head) why.push('its last commit has no proofs yet'); else { const red = p.list.filter((x) => !x[1]).map((x) => x[0]); if (red.length) why.push(`not green: ${red.slice(0, 5).join(', ')}`); }
    if ((await git(['merge-tree', '--write-tree', '--end-of-options', 'refs/heads/main', c.head])).code !== 0) why.push('it does not merge cleanly into main'); const m = mayMove({ now: now(), last: read().moved, server: server() }); return { ok: !why.length && m.ok, why: [...why, ...m.why] };
  }

  // ---- reading
  const COMMIT = '%H%x00%P%x00%an%x00%cI%x00%s%x00%b%x1e', commits = (s) => String(s || '').split('\x1e').map((x) => x.replace(/^\n/, '')).filter(Boolean).map((x) => { const [sha, parents, by, at, title, body] = x.split('\0'); return { sha, parents: parents ? parents.split(' ') : [], by, at, title, body: (body || '').trim() }; });
  const resolve = async (r) => (SHORT.test(String(r)) ? head(r) : r === 'main' || branchOk(r) || /^lost\/[0-9a-f]{12}$/.test(String(r)) ? head(`refs/heads/${r}`) : null);
  const view = {
    head, resolve, server,
    branches: async () => (await text(['for-each-ref', '--sort=-committerdate', '--count=200', '--format=%(refname:short)%00%(objectname)%00%(committerdate:iso-strict)%00%(subject)', 'refs/heads']) || '').split('\n').filter(Boolean).map((x) => { const [name, sha, at, title] = x.split('\0'); return { name, sha, at, title }; }),
    log: (sha, { skip = 0, n = 40, path = '' } = {}) => still(`log ${sha} ${skip} ${n} ${path}`, async () => commits(await text(['log', `--format=${COMMIT}`, `--skip=${skip}`, `-n${n}`, '--end-of-options', sha, ...(path ? ['--', path] : [])]))),
    commit: (sha) => still(`commit ${sha}`, async () => commits(await text(['log', '-n1', `--format=${COMMIT}`, '--end-of-options', sha]))[0] || null),
    between: (a, b) => still(`between ${a} ${b}`, async () => commits(await text(['log', '-n100', '--no-merges', `--format=${COMMIT}`, '--end-of-options', `${a}..${b}`]))),
    fork: (a, b) => still(`fork ${a} ${b}`, () => line(['merge-base', a, b])),
    stat: (a, b) => still(`stat ${a} ${b}`, async () => (await text(['diff', '--numstat', '-z', '--no-renames', '--end-of-options', a, b], { max: 600_000 }) || '').split('\0').filter(Boolean).map((x) => { const [p, m, f] = x.split('\t'); return { file: f, plus: p === '-' ? null : Number(p), minus: m === '-' ? null : Number(m) }; })),
    diff: (a, b, file = '') => still(`diff ${a} ${b} ${file}`, async () => { const r = await git(['diff', '--no-color', '--no-ext-diff', '--no-textconv', '--end-of-options', a, b, ...(file ? ['--', file] : [])], { max: DOCK.diff }); return r.code === 0 ? { text: r.out.toString('utf8'), cut: r.cut } : null; }),
    tree: (sha, path) => still(`tree ${sha} ${path}`, async () => { const t = await text(['ls-tree', '-z', '-l', '--end-of-options', path ? `${sha}:${path}` : sha]); return t === null ? null : t.split('\0').filter(Boolean).map((x) => { const m = /^(\d+) (\w+) ([0-9a-f]+) +(-|\d+)\t([\s\S]+)$/.exec(x); return m && { kind: m[2], size: m[4] === '-' ? null : Number(m[4]), name: m[5] }; }).filter(Boolean).sort((a, b) => (a.kind === b.kind ? (a.name < b.name ? -1 : 1) : a.kind === 'tree' ? -1 : 1)); }),
    file: async (sha, path, max = DOCK.file) => { const kind = await line(['cat-file', '-t', `${sha}:${path}`]); if (kind !== 'blob') return kind === 'tree' ? { tree: true } : null; const r = await git(['cat-file', 'blob', `${sha}:${path}`], { max }); return r.code === 0 ? { body: r.out, cut: r.cut, binary: r.out.subarray(0, 8000).includes(0) } : null; },
    changes: () => [...Object.values(read().changes), ...past().values()].sort((a, b) => b.n - a.n), change: find, moved: () => read().moved,
  };

  // ---- git itself over HTTP, reading only: clone and fetch
  let clones = 0; const nets = new Map(); let hour = 0;
  function serveGit(req, res, { net = '' } = {}) {
    const u = new URL(req.url, 'http://dock'), rest = u.pathname.slice(DOCK.git.length), say = (status, t, more = {}) => { req.resume(); res.writeHead(status, { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store', ...more }); res.end(t); };
    if (rest === '' || rest === '/') return say(302, 'the code of Mare Liberum\n', { location: DOCK.path });
    if (u.searchParams.get('service') === 'git-receive-pack' || rest === '/git-receive-pack') return say(403, 'This address is for reading. A branch is sent signed: node tools/dock.mjs push\n');
    const info = rest === '/info/refs' && req.method === 'GET' && u.searchParams.get('service') === 'git-upload-pack', pack = rest === '/git-upload-pack' && req.method === 'POST'; if (!info && !pack) return say(404, 'not here: git clone asks for info/refs?service=git-upload-pack and git-upload-pack\n');
    const h = Math.floor(now() / 3600e3); if (h !== hour) { hour = h; nets.clear(); } const asked = (nets.get(net) || 0) + (pack ? 1 : 0); if (nets.size < 20_000) nets.set(net, asked); if (asked > DOCK.perNet) return say(429, 'enough for this hour\n', { 'retry-after': '1800' }); if (clones >= DOCK.clones) return say(503, 'busy, again in a moment\n', { 'retry-after': '10' });
    clones++; const proto = /^version=[012](?::|$)/.test(String(req.headers['git-protocol'] || '')) ? String(req.headers['git-protocol']).slice(0, 40) : '', two = proto.startsWith('version=2');
    const c = spawnGit('git', ['-C', dir, 'upload-pack', '--stateless-rpc', ...(info ? ['--advertise-refs'] : []), repo], { env: { ...env, ...(proto ? { GIT_PROTOCOL: proto } : {}) }, stdio: ['pipe', 'pipe', 'ignore'] }), t = setTimeout(() => c.kill('SIGKILL'), DOCK.cloneMs);
    let done = false; const end = () => { if (done) return; done = true; clones--; clearTimeout(t); }; c.on('close', () => { end(); res.end(); }); c.on('error', () => { end(); res.destroy(); }); res.on('close', () => { c.kill(); }); c.stdin.on('error', () => {});
    res.writeHead(200, { 'content-type': `application/x-git-upload-pack-${info ? 'advertisement' : 'result'}`, 'cache-control': 'no-store', 'x-robots-tag': 'noindex' }); if (info && !two) res.write('001e# service=git-upload-pack\n0000'); c.stdout.pipe(res, { end: false });
    if (info) { c.stdin.end(); req.resume(); } else { const z = req.headers['content-encoding'] === 'gzip' ? req.pipe(createGunzip()) : req; z.on('error', () => c.kill()); let n = 0; z.on('data', (d) => { n += d.length; if (n > 16 * 1024 * 1024) c.kill(); }); z.pipe(c.stdin); }
  }
  // tidy: many small packs become one, at most once a day
  let tidied = 0; const tidy = async () => { if (now() - tidied < 86400e3) return; tidied = now(); const n = Number(/packs: (\d+)/.exec(await text(['count-objects', '-v']) || '')?.[1]) || 0, loose = Number(/count: (\d+)/.exec(await text(['count-objects', '-v']) || '')?.[1]) || 0; if (n > 30 || loose > 2000) await git(['repack', '-adq', '--threads=1', '--window-memory=32m'], { ms: 600_000 }); };
  return { dir, repo, tmpDir, start, sync, tidy, takeMain, takeBranch, act, ready, serveGit, ...view };
}

// the door for moves on changes: POST /dock/api, a small JSON body, signed (tools/dock.mjs). The same request is taken once
const asked = new Map();
export async function takeApi(req, res, { dock = null, keys, now = () => Date.now() } = {}) {
  const send = (status, body) => { res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex', ...(status >= 400 ? { connection: 'close' } : {}) }); res.end(JSON.stringify(body)); }, no = (status, code, message) => { req.resume(); return send(status, { error: { code, message } }); };
  if (req.method !== 'POST') return no(405, 'METHOD_NOT_ALLOWED', 'POST a signed move; node tools/dock.mjs does it'); if (!dock) return no(503, 'NOT_HERE', 'this node has no dock');
  const at = String(req.headers['x-mare-dock-at'] || ''), key = String(req.headers['x-mare-dock-key'] || ''), sig = String(req.headers['x-mare-dock-sig'] || ''), t = Math.floor(now() / 1000);
  if (!/^[0-9]{10}$/.test(at) || !RX_KEY.test(key) || !/^[A-Za-z0-9+/]{86}==$/.test(sig)) return no(400, 'INVALID_ARGUMENT', 'x-mare-dock-at, -key and -sig are needed'); if (Math.abs(t - Number(at)) > DOCK.skew) return no(401, 'UNAUTHENTICATED', 'the signed time is too far from now');
  if (!validKey(key, await keys(), now())) return no(401, 'UNAUTHENTICATED', 'the key is not one the database names as valid now');
  const bufs = []; let n = 0; for await (const c of req) { n += c.length; if (n > 200_000) return no(413, 'PAYLOAD_TOO_LARGE', 'at most 200 KB'); bufs.push(c); } const body = Buffer.concat(bufs);
  if (!signedBy(key, sig, apiMessage(body, at))) return no(401, 'UNAUTHENTICATED', 'the signature does not hold'); for (const [s, u] of asked) if (u < t) asked.delete(s); if (asked.has(sig)) return no(409, 'CONFLICT', 'this request was taken already'); asked.set(sig, t + 2 * DOCK.skew);
  let b; try { b = JSON.parse(body.toString('utf8')); } catch { b = null; } if (!b || typeof b !== 'object' || Array.isArray(b)) return no(400, 'INVALID_ARGUMENT', 'a JSON object');
  if (b.op === 'branch') { const r = await dock.takeBranch(null, { commit: await dock.resolve(String(b.commit || '')) || 'x', branch: b.branch, was: b.was }); return r.ok ? send(200, r) : no(r.status, r.status === 409 ? 'CONFLICT' : 'INVALID_ARGUMENT', r.why); }
  const r = await dock.act(b); return r.error ? no(r.status, r.status === 409 ? 'CONFLICT' : r.status === 404 ? 'NOT_FOUND' : 'INVALID_ARGUMENT', r.error) : send(r.status, { ok: true, change: r.change });
}
