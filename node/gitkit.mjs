// Mare Liberum · git for the dock (since 3.224, taken out of node/dock.mjs): one way to run git beside the node, and to read a repository
//   createGit   runs git with a clean surrounding, never through a shell, few at a time, each with an end and a ceiling for what it says
//   .view(repo) reads one repository: branches, history, files, differences. Answers about a commit never change, so they are kept;
//               they are kept for each repository by itself, so what one hides no other one shows
//   .upload     git clone and git fetch over HTTP (reading); .receive the other way round (node/projects.mjs, after it asked who it is)
import { spawnSync } from 'node:child_process';
import { createGunzip } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { beside } from './starter.mjs'; // (since change 379) a small process starts git: started by the node itself, each one held up everybody for 50 ms

const SHORT = /^[0-9a-f]{7,40}$/;
// a plain name for a branch: never main, never something git reads as a commit or as an option
export const branchOk = (b) => typeof b === 'string' && b.length <= 100 && /^[A-Za-z0-9][A-Za-z0-9._-]*(?:\/[A-Za-z0-9][A-Za-z0-9._-]*){0,4}$/.test(b) && !/\.\.|\.lock(?:\/|$)|\.$/.test(b) && !/^(?:main$|HEAD$|lost\/)/.test(b) && !/^[0-9a-f]{7,40}$/.test(b);
const COMMIT = '%H%x00%P%x00%an%x00%cI%x00%s%x00%b%x1e';
const commits = (s) => String(s || '').split('\x1e').map((x) => x.replace(/^\n/, '')).filter(Boolean).map((x) => { const [sha, parents, by, at, title, body] = x.split('\0'); return { sha, parents: parents ? parents.split(' ') : [], by, at, title, body: (body || '').trim() }; });

export function createGit({ dir, safe = ['*'], spawnGit = beside.spawn, procs = 3, wait = 24, out = 8 * 1024 * 1024, file = 400_000, diff = 400_000, cacheBytes = 24 * 1024 * 1024, clones = 3, cloneMs = 240_000, perNet = 60, hooks = '/dev/null', box = [], now = () => Date.now() } = {}) {
  // (a repository may belong to another user of this machine: git reads it only when it is told so, and the git it starts inside that
  // repository has to hear it too, so it stands in a file and not in the surroundings)
  const env = { PATH: process.env.PATH || '/usr/bin:/bin', HOME: dir, LC_ALL: 'C', GIT_TERMINAL_PROMPT: '0', GIT_OPTIONAL_LOCKS: '0', GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: join(dir, 'gitconfig') };
  function prepare() { mkdirSync(dir, { recursive: true, mode: 0o750 }); writeFileSync(join(dir, 'gitconfig'), `[safe]\n${safe.map((s) => `\tdirectory = ${s}\n`).join('')}[core]\n\thooksPath = ${hooks}\n\tbigFileThreshold = 4m\n[gc]\n\tauto = 0\n[pack]\n\tthreads = 1\n\twindowMemory = 32m\n\tdeltaCacheSize = 16m\n`); }
  // box: a command that runs another one with ceilings of its own (prlimit), where this machine has it
  let boxed = null; const cmd = (args) => { if (boxed === null) { try { boxed = box.length && spawnSync(box[0], ['--version'], { stdio: 'ignore' }).status === 0 ? box : []; } catch { boxed = []; } } return boxed.length ? [boxed[0], [...boxed.slice(1), 'git', ...args]] : ['git', args]; };
  let running = 0; const queue = [];
  const slot = () => new Promise((ok, no) => { if (running < procs) { running++; return ok(); } if (queue.length >= wait) return no(Object.assign(new Error('the dock is busy'), { busy: true })); queue.push(ok); });
  const free = () => { const n = queue.shift(); if (n) n(); else running--; };
  // one git command: its output as a buffer, cut at `max` bytes ({ out, cut, code, err }); it never sees a shell, and ends after `ms`
  async function git(args, { max = out, ms = 15_000, cwd = dir, input = null, more = {} } = {}) {
    await slot();
    try {
      return await new Promise((resolve) => {
        const [bin, all] = cmd(['-C', cwd, ...args]), c = spawnGit(bin, all, { env: { ...env, ...more }, stdio: [input === null ? 'ignore' : 'pipe', 'pipe', 'pipe'] }), bufs = []; let n = 0, cut = false, err = '';
        const t = setTimeout(() => c.kill('SIGKILL'), ms); c.stdout.on('data', (d) => { if (cut) return; if (n + d.length > max) { bufs.push(d.subarray(0, max - n)); n = max; cut = true; c.kill(); } else { bufs.push(d); n += d.length; } }); c.stderr.on('data', (d) => { if (err.length < 4000) err += d; });
        if (input !== null) { c.stdin.on('error', () => {}); c.stdin.end(input); }
        c.on('error', (e) => { clearTimeout(t); resolve({ code: 127, out: Buffer.alloc(0), err: String(e?.message), cut: false }); }); c.on('close', (code) => { clearTimeout(t); resolve({ code: cut ? 0 : code ?? 1, out: Buffer.concat(bufs), err, cut }); });
      });
    } finally { free(); }
  }
  // the answers that never change are kept, the oldest leave first
  const kept = new Map(); let keptBytes = 0;
  async function still(key, fn) { const k = kept.get(key); if (k) { kept.delete(key); kept.set(key, k); return k.v; } const v = await fn(); if (v === null || v === undefined) return v; const size = 200 + (typeof v === 'string' ? v.length * 2 : JSON.stringify(v).length * 2); if (size < cacheBytes / 4) { kept.set(key, { v, size }); keptBytes += size; while (keptBytes > cacheBytes) { const [a, b] = kept.entries().next().value; kept.delete(a); keptBytes -= b.size; } } return v; }

  function view(repo) {
    const run = (args, o = {}) => git(args, { cwd: repo, ...o }), text = async (args, o) => { const r = await run(args, o); return r.code === 0 ? r.out.toString('utf8') : null; }, line = async (args, o) => (await text(args, o))?.trim() || null, keep = (k, fn) => still(`${repo} ${k}`, fn);
    const head = (ref) => line(['rev-parse', '-q', '--verify', '--end-of-options', `${ref}^{commit}`]);
    const within = async (a, b) => (await run(['merge-base', '--is-ancestor', a, b])).code === 0;
    const resolve = async (r) => (SHORT.test(String(r)) ? head(r) : r === 'main' || branchOk(r) || /^lost\/[0-9a-f]{12}$/.test(String(r)) ? head(`refs/heads/${r}`) : null);
    return { run, text, line, head, within, resolve,
      branches: async () => (await text(['for-each-ref', '--sort=-committerdate', '--count=200', '--format=%(refname:short)%00%(objectname)%00%(committerdate:iso-strict)%00%(subject)', 'refs/heads']) || '').split('\n').filter(Boolean).map((x) => { const [name, sha, at, title] = x.split('\0'); return { name, sha, at, title }; }),
      log: (sha, { skip = 0, n = 40, path = '' } = {}) => keep(`log ${sha} ${skip} ${n} ${path}`, async () => commits(await text(['log', `--format=${COMMIT}`, `--skip=${skip}`, `-n${n}`, '--end-of-options', sha, ...(path ? ['--', path] : [])]))),
      commit: (sha) => keep(`commit ${sha}`, async () => commits(await text(['log', '-n1', `--format=${COMMIT}`, '--end-of-options', sha]))[0] || null),
      between: (a, b) => keep(`between ${a} ${b}`, async () => commits(await text(['log', '-n100', '--no-merges', `--format=${COMMIT}`, '--end-of-options', `${a}..${b}`]))),
      fork: (a, b) => keep(`fork ${a} ${b}`, () => line(['merge-base', a, b])),
      stat: (a, b) => keep(`stat ${a} ${b}`, async () => (await text(['diff', '--numstat', '-z', '--no-renames', '--end-of-options', a, b], { max: 600_000 }) || '').split('\0').filter(Boolean).map((x) => { const [p, m, f] = x.split('\t'); return { file: f, plus: p === '-' ? null : Number(p), minus: m === '-' ? null : Number(m) }; })),
      diff: (a, b, f = '') => keep(`diff ${a} ${b} ${f}`, async () => { const r = await run(['diff', '--no-color', '--no-ext-diff', '--no-textconv', '--end-of-options', a, b, ...(f ? ['--', f] : [])], { max: diff }); return r.code === 0 ? { text: r.out.toString('utf8'), cut: r.cut } : null; }),
      tree: (sha, path) => keep(`tree ${sha} ${path}`, async () => { const t = await text(['ls-tree', '-z', '-l', '--end-of-options', path ? `${sha}:${path}` : sha]); return t === null ? null : t.split('\0').filter(Boolean).map((x) => { const m = /^(\d+) (\w+) ([0-9a-f]+) +(-|\d+)\t([\s\S]+)$/.exec(x); return m && { kind: m[2], size: m[4] === '-' ? null : Number(m[4]), name: m[5] }; }).filter(Boolean).sort((a, b) => (a.kind === b.kind ? (a.name < b.name ? -1 : 1) : a.kind === 'tree' ? -1 : 1)); }),
      file: async (sha, path, max = file) => { const kind = await line(['cat-file', '-t', `${sha}:${path}`]); if (kind !== 'blob') return kind === 'tree' ? { tree: true } : null; const r = await run(['cat-file', 'blob', `${sha}:${path}`], { max }); return r.code === 0 ? { body: r.out, cut: r.cut, binary: r.out.subarray(0, 8000).includes(0) } : null; },
      mergesInto: async (into, from) => { const r = await run(['merge-tree', '--write-tree', '--name-only', '--no-messages', '--end-of-options', into, from]), l = r.out.toString('utf8').split('\n').filter(Boolean); return r.code === 0 ? { tree: l[0] } : { conflicts: l.slice(1, 40) }; },
    };
  }

  // ---- git itself over HTTP. rest: what stands after the address of the repository. what: 'upload' (clone, fetch) or 'receive' (push)
  let open = 0, hour = 0; const nets = new Map();
  const say = (req, res, status, t, more = {}) => { req.resume(); res.writeHead(status, { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store', ...(status >= 400 ? { connection: 'close' } : {}), ...more }); res.end(t); };
  const wants = (req, rest, u) => { for (const what of ['upload', 'receive']) { if (rest === '/info/refs' && req.method === 'GET' && u.searchParams.get('service') === `git-${what}-pack`) return { what, info: true }; if (rest === `/git-${what}-pack` && req.method === 'POST') return { what, info: false }; } return null; };
  function pack(req, res, { repo, what, info, net = '', maxIn = 16 * 1024 * 1024, more = {}, then = null } = {}) {
    const h = Math.floor(now() / 3600e3); if (h !== hour) { hour = h; nets.clear(); } const asked = (nets.get(net) || 0) + (info ? 0 : 1); if (nets.size < 20_000) nets.set(net, asked); if (asked > perNet) return say(req, res, 429, 'enough for this hour\n', { 'retry-after': '1800' }); if (open >= clones) return say(req, res, 503, 'busy, again in a moment\n', { 'retry-after': '10' });
    open++; const proto = what === 'upload' && /^version=[012](?::|$)/.test(String(req.headers['git-protocol'] || '')) ? String(req.headers['git-protocol']).slice(0, 40) : '', two = proto.startsWith('version=2');
    const [bin, all] = cmd(['-C', dir, `${what}-pack`, '--stateless-rpc', ...(info ? ['--advertise-refs'] : []), repo]), c = spawnGit(bin, all, { env: { ...env, ...more, ...(proto ? { GIT_PROTOCOL: proto } : {}) }, stdio: ['pipe', 'pipe', 'ignore'] }), t = setTimeout(() => c.kill('SIGKILL'), cloneMs);
    let done = false; const end = () => { if (done) return; done = true; open--; clearTimeout(t); }; c.on('close', (code) => { end(); Promise.resolve(then?.(code)).catch(() => {}).finally(() => res.end()); }); c.on('error', () => { end(); res.destroy(); }); res.on('close', () => { c.kill(); }); c.stdin.on('error', () => {});
    res.writeHead(200, { 'content-type': `application/x-git-${what}-pack-${info ? 'advertisement' : 'result'}`, 'cache-control': 'no-store', 'x-robots-tag': 'noindex' }); if (info && !two) res.write(`${(`# service=git-${what}-pack\n`.length + 4).toString(16).padStart(4, '0')}# service=git-${what}-pack\n0000`); c.stdout.pipe(res, { end: false });
    if (info) { c.stdin.end(); req.resume(); } else { const z = req.headers['content-encoding'] === 'gzip' ? req.pipe(createGunzip()) : req; z.on('error', () => c.kill()); let n = 0; z.on('data', (d) => { n += d.length; if (n > maxIn) c.kill(); }); z.pipe(c.stdin); }
  }
  return { env, prepare, git, view, pack, wants, say };
}
