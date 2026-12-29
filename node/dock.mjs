// Mare Liberum · the dock: the sea's own place for its code (since 3.222), so that nothing here needs GitHub. On this server:
//   read       git clone https://mareliberum.dev/dock/mare-liberum.git, and the pages under /dock: files, commits, differences
//   change     a session sends a branch as a signed bundle (POST /_ship, node/ship.mjs) and opens a change with a title, a text and
//              the results of its proofs; notes hang on it; it is merged by a signed delivery of main, as before
//   live       the updater (root, deploy/update.sh) takes main from its own copy, never from this folder
// Who may do what: everyone reads (the code is open, MIT). Writing needs a key the owner's database names as valid now, and every
// request is signed with it. This folder belongs to the node, which has no rights on the server: whoever broke into the node could
// change what these pages show, never what the server runs. The updater checks each delivery again by itself.
// Everything from a repository is shown as text: names, files and messages are escaped, raw files are sent as plain text.
import { gunzipSync } from 'node:zlib';
import { createHash, randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync, renameSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { RX_KEY, signedBy, validKey, branchOk } from './ship.mjs';
import { createGit } from './gitkit.mjs';
import { beside } from './starter.mjs';
import { xray, hunt, caught } from './xray.mjs';

export const DOCK = Object.freeze({ path: '/dock', name: 'mare-liberum', git: '/dock/mare-liberum.git', api: '/dock/api', first: 300, procs: 3, wait: 24, out: 8 * 1024 * 1024, file: 400_000, diff: 400_000, cacheBytes: 24 * 1024 * 1024,
  clones: 3, cloneMs: 240_000, perNet: 60, title: 300, body: 20_000, note: 5_000, notes: 200, changes: 3000, skew: 300, v: 'mare-dock/v1',
  // when main may move: the server builds in these minutes, and two restarts close together are felt by callers
  apartMin: 25, closed: Object.freeze([[35, 60], [0, 5]]), freeMB: 1000 });
const SHA = /^[0-9a-f]{40}$/;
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

export function createDock({ dir, source = '', boot = '', archive = '', log = () => {}, now = () => Date.now(), spawnGit = beside.spawn, room = null } = {}) {
  const repo = join(dir, 'sea.git'), book = join(dir, 'changes.json'), tmpDir = join(dir, 'tmp');
  // git beside the node, and the eyes on this repository (node/gitkit.mjs)
  const kit = createGit({ dir, safe: [source || '/nowhere', repo], spawnGit, procs: DOCK.procs, wait: DOCK.wait, out: DOCK.out, file: DOCK.file, diff: DOCK.diff, cacheBytes: DOCK.cacheBytes, clones: DOCK.clones, cloneMs: DOCK.cloneMs, perNet: DOCK.perNet, now }), eyes = kit.view(repo);
  const { run: git, text, line, head, within } = eyes;

  // ---- the book of changes: one file, written whole and put in place in one step
  let state = null, chain = Promise.resolve();
  const read = () => { if (state) return state; try { const j = JSON.parse(readFileSync(book, 'utf8')); if (j && typeof j.changes === 'object') state = j; } catch { if (existsSync(book)) { try { renameSync(book, `${book}.unreadable-${now()}`); } catch {} } } return (state ||= { next: DOCK.first, moved: 0, changes: {} }); };
  const write = () => { const f = `${book}.${randomBytes(4).toString('hex')}`; writeFileSync(f, JSON.stringify(state), { mode: 0o640 }); renameSync(f, book); };
  const serial = (fn) => { const run = chain.then(fn, fn); chain = run.then(() => {}, () => {}); return run; };
  // what was discussed and merged at GitHub before (archive/github-changes.json.gz): read once, never written
  let old = null; const past = () => { if (old) return old; old = new Map(); try { for (const c of JSON.parse(gunzipSync(readFileSync(archive))).changes) old.set(c.n, { ...c, from: 'github' }); } catch (e) { if (archive) log('mare_dock', `archive: ${e?.message}`); } return old; };

  async function start() {
    mkdirSync(tmpDir, { recursive: true, mode: 0o750 }); kit.prepare();
    if (!existsSync(join(repo, 'HEAD'))) { const r = await git(['init', '-q', '--bare', '-b', 'main', repo], { cwd: dir }); if (r.code !== 0) throw new Error(`git: ${r.err.slice(0, 200)}`); for (const [k, v] of [['transfer.fsckObjects', 'true'], ['gc.auto', '0'], ['uploadpack.allowFilter', 'true'], ['pack.threads', '1'], ['pack.windowMemory', '32m'], ['pack.deltaCacheSize', '16m'], ['core.hooksPath', '/dev/null']]) await git(['config', k, v]); }
    read(); await sync();
  }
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
    else if (b.op === 'proofs') { const r = b.result || {}, list = (Array.isArray(r.list) ? r.list : []).slice(0, 400).map((x) => [clean(x?.[0], 60), x?.[1] === true, Math.max(0, Math.min(99999, Number(x?.[2]) || 0))]).filter((x) => x[0]); if (!SHA.test(String(r.commit)) || !list.length) return bad(400, 'the results need the commit and a list'); let whole = list, carried;
      // (since 3.224) of: how many proofs there are. A part of them says which commit the rest held at (base, the one noted here last): the
      // page names both, and so does the note the session leaves
      if (r.base !== undefined) { if (!c.proofs || c.proofs.commit !== r.base) return bad(409, 'the base is not the commit whose results stand here'); const now2 = new Map(list.map((x) => [x[0], x])); whole = [...c.proofs.list.map((x) => now2.get(x[0]) || x), ...list.filter((x) => !c.proofs.list.some((y) => y[0] === x[0]))]; carried = { from: r.base, n: whole.length - list.length }; }
      c.proofs = { commit: r.commit, at, by, secs: Math.max(0, Math.min(1e6, Number(r.secs) || 0)), of: Math.max(0, Math.min(2000, Number(r.of) || 0)), ...(carried ? { carried } : {}), list: whole }; }
    else if (b.op === 'edit') { if (b.title !== undefined) c.title = clean(b.title, DOCK.title).replace(/\s+/g, ' ') || c.title; if (b.body !== undefined) c.body = clean(b.body, DOCK.body); if (b.draft !== undefined) c.draft = !!b.draft; }
    else if (b.op === 'close' || b.op === 'reopen') { if (c.state === 'merged') return bad(409, 'it is merged'); c.state = b.op === 'close' ? 'closed' : 'open'; }
    else return bad(400, 'op is one of open, note, proofs, edit, close, reopen');
    c.updated = at; write(); return { status: 200, change: c };
  });
  const server = () => { try { return JSON.parse(readFileSync(join(boot, 'status.json'), 'utf8')); } catch { return null; } };
  // is a change ready, and may main move now: what the tool asks before it merges, and what the page shows
  async function ready(c) {
    if (c.state !== 'open') return { ok: false, why: [`it is ${c.state}`] }; const why = [], p = c.proofs; if (c.draft) why.push('it is a draft');
    if (!p || p.commit !== c.head) why.push('its last commit has no proofs yet'); else { const red = p.list.filter((x) => !x[1]).map((x) => x[0]); if (red.length) why.push(`not green: ${red.slice(0, 5).join(', ')}`); if (!(p.of > 0) || p.list.length < p.of) why.push(`only ${p.list.length} of ${p.of || 'all'} proofs ran`); }
    if (!(await eyes.mergesInto('refs/heads/main', c.head)).tree) why.push('it does not merge cleanly into main'); const m = mayMove({ now: now(), last: read().moved, server: server() });
    // (since 3.250) proven, the hour open, and only the room is missing: the engine is asked once to hand its empty pages back (node/room.mjs). This answer stays as measured
    if (room && !why.length && m.why.length === 1 && / MB free$/.test(m.why[0])) room.make('a proven change waits');
    return { ok: !why.length && m.ok, why: [...why, ...m.why] };
  }

  // ---- reading
  const view = { ...eyes, server, room: () => room?.state() || null, changes: () => [...Object.values(read().changes), ...past().values()].sort((a, b) => b.n - a.n), change: find, moved: () => read().moved };

  // ---- git itself over HTTP, reading only: clone and fetch
  function serveGit(req, res, { net = '' } = {}) {
    const u = new URL(req.url, 'http://dock'), rest = u.pathname.slice(DOCK.git.length), w = kit.wants(req, rest, u);
    if (rest === '' || rest === '/') return kit.say(req, res, 302, 'the code of Mare Liberum\n', { location: DOCK.path });
    if (w?.what === 'receive') return kit.say(req, res, 403, 'This address is for reading. A branch is sent signed: node tools/dock.mjs push\n');
    if (!w) return kit.say(req, res, 404, 'not here: git clone asks for info/refs?service=git-upload-pack and git-upload-pack\n');
    return kit.pack(req, res, { repo, ...w, net });
  }
  // tidy: many small packs become one, at most once a day
  let tidied = 0; const tidy = async () => { if (now() - tidied < 86400e3) return; tidied = now(); const n = Number(/packs: (\d+)/.exec(await text(['count-objects', '-v']) || '')?.[1]) || 0, loose = Number(/count: (\d+)/.exec(await text(['count-objects', '-v']) || '')?.[1]) || 0; if (n > 30 || loose > 2000) await git(['repack', '-adq', '--threads=1', '--window-memory=32m'], { ms: 600_000 }); };
  return { dir, repo, tmpDir, start, sync, tidy, takeMain, takeBranch, act, ready, serveGit, ...view };
}

// the door for moves on changes: POST /dock/api, a small JSON body, signed (tools/dock.mjs). The same request is taken once
const asked = new Map();
export async function takeApi(req, res, { dock = null, projects = null, keys, now = () => Date.now() } = {}) {
  const send = (status, body) => { res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex', ...(status >= 400 ? { connection: 'close' } : {}) }); res.end(JSON.stringify(body)); }, no = (status, code, message) => { req.resume(); return send(status, { error: { code, message } }); };
  if (req.method !== 'POST') return no(405, 'METHOD_NOT_ALLOWED', 'POST a signed move; node tools/dock.mjs does it'); if (!dock) return no(503, 'NOT_HERE', 'this node has no dock');
  const at = String(req.headers['x-mare-dock-at'] || ''), key = String(req.headers['x-mare-dock-key'] || ''), sig = String(req.headers['x-mare-dock-sig'] || ''), t = Math.floor(now() / 1000);
  if (!/^[0-9]{10}$/.test(at) || !RX_KEY.test(key) || !/^[A-Za-z0-9+/]{86}==$/.test(sig)) return no(400, 'INVALID_ARGUMENT', 'x-mare-dock-at, -key and -sig are needed'); if (Math.abs(t - Number(at)) > DOCK.skew) return no(401, 'UNAUTHENTICATED', 'the signed time is too far from now');
  if (!validKey(key, await keys(), now())) return no(401, 'UNAUTHENTICATED', 'the key is not one the database names as valid now');
  const bufs = []; let n = 0; for await (const c of req) { n += c.length; if (n > 200_000) return no(413, 'PAYLOAD_TOO_LARGE', 'at most 200 KB'); bufs.push(c); } const body = Buffer.concat(bufs);
  if (!signedBy(key, sig, apiMessage(body, at))) return no(401, 'UNAUTHENTICATED', 'the signature does not hold'); for (const [s, u] of asked) if (u < t) asked.delete(s); if (asked.has(sig)) return no(409, 'CONFLICT', 'this request was taken already'); asked.set(sig, t + 2 * DOCK.skew);
  let b; try { b = JSON.parse(body.toString('utf8')); } catch { b = null; } if (!b || typeof b !== 'object' || Array.isArray(b)) return no(400, 'INVALID_ARGUMENT', 'a JSON object');
  // (since 3.224) a change that others sent to a project of the house (the shipyard's blueprints) is answered, merged or closed here
  if (b.op === 'house') { try { return send(200, { ok: true, ...await projects.house(b) }); } catch (e) { return no(e?.status || 503, e?.code || 'UNAVAILABLE', e?.status ? e.message : 'the projects do not answer just now'); } }
  // (since change 379) what the node is doing right now, for whoever may bring it a new main anyway (node/xray.mjs): it reads, and changes nothing
  if (b.op === 'look') { try { return send(200, { ok: true, look: b.caught ? caught() : b.hunt ? hunt({ ms: b.ms }) : await xray({ ms: b.ms }) }); } catch (e) { return no(e?.status || 503, e?.code || 'UNAVAILABLE', e?.status ? e.message : 'the profiler did not answer'); } }
  if (b.op === 'branch') { const r = await dock.takeBranch(null, { commit: await dock.resolve(String(b.commit || '')) || 'x', branch: b.branch, was: b.was }); return r.ok ? send(200, r) : no(r.status, r.status === 409 ? 'CONFLICT' : 'INVALID_ARGUMENT', r.why); }
  const r = await dock.act(b); return r.error ? no(r.status, r.status === 409 ? 'CONFLICT' : r.status === 404 ? 'NOT_FOUND' : 'INVALID_ARGUMENT', r.error) : send(r.status, { ok: true, change: r.change });
}
