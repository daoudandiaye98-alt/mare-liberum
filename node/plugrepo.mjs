// Mare Liberum · the plugins for other programs, handed out by the node itself (since 3.248). OpenClaw, Hermes Agent and Claude Code install a
// plugin from any git address, so each plugin of the sea is a small git repository of its own at <base>/plug/<name>.git: one line installs it,
// without a shop, an account or GitHub in between, and their own update commands find the next version.
//   GET  /plug                                    the list as data: name, version, commit, the line that installs it
//   GET  /plug/<name>                             one plugin: its versions, every file with its SHA-256 and the address to read it at
//   GET  /plug/<name>/<file>                      a file as it is installed, to read before installing
//   GET  /plug/<name>.git/info/refs, POST …/git-upload-pack      the read side of git over HTTP (protocol 0), enough for clone, fetch and pull,
//                                                 also with a depth: OpenClaw and Hermes clone with --depth 1, which plain files cannot answer
// The releases lie in clients/plug/<name>@<version>.json, written by tools/plugpack.mjs from the folder of the plugin. Commits are made from them
// alone, so every node and every start gives the same commit, and a version once handed out never changes. Nothing can be pushed: there is no
// door for it. Leaf: it imports nothing of the sea; the caller counts.
import { readFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { deflateSync, gunzipSync } from 'node:zlib';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

export const PLUG = Object.freeze({ path: '/plug', body: 65_536, dir: join(dirname(fileURLToPath(import.meta.url)), '../clients/plug') });
// what each one is for, and the one line that installs and chooses it
export const PLUGS = Object.freeze({
  'openclaw-mare': { program: 'OpenClaw', what: 'web search and page reading as a provider of its own', line: (b) => `openclaw plugins install git:${b}/plug/openclaw-mare.git --force --accept-capabilities && openclaw config set tools.web.search.provider mare` },
  'hermes-mare': { program: 'Hermes Agent', what: 'web search and page reading as a backend of its own', line: (b) => `hermes plugins install ${b}/plug/hermes-mare.git --enable && hermes config set web.backend mare` },
  'claude-code-mare': { program: 'Claude Code', what: 'one hint beside the first web search of a task, looked up while the search runs; with it mare-weiter, two skills that hand work over to another assistant or watch something public', line: (b) => `claude plugin marketplace add ${b}/plug/claude-code-mare.git && claude plugin install mare-hint@mare-plug` },
});

// ------------------------------------------------------------------ git objects out of a release
const sha1 = (b) => createHash('sha1').update(b).digest('hex'), TYPE = { commit: 1, tree: 2, blob: 3 };
const object = (type, body) => ({ type, body, sha: sha1(Buffer.concat([Buffer.from(`${type} ${body.length}\0`), body])) });
// files: { path: text } → [tree object of the root, …every object under it]
export function treeOf(files) {
  const here = [], under = new Map(); for (const [path, text] of Object.entries(files)) { const i = path.indexOf('/'); if (i < 0) here.push([path, object('blob', Buffer.from(text))]); else { const d = path.slice(0, i); under.set(d, { ...under.get(d), [path.slice(i + 1)]: text }); } }
  const all = here.map(([, o]) => o), rows = here.map(([n, o]) => ({ n, k: n, mode: '100644', sha: o.sha })); for (const [d, f] of under) { const t = treeOf(f); all.push(...t); rows.push({ n: d, k: `${d}/`, mode: '40000', sha: t[0].sha }); }
  rows.sort((a, b) => Buffer.compare(Buffer.from(a.k), Buffer.from(b.k))); return [object('tree', Buffer.concat(rows.map((r) => Buffer.concat([Buffer.from(`${r.mode} ${r.n}\0`), Buffer.from(r.sha, 'hex')])))), ...all];
}
const WHO = 'Mare Liberum <plug@mareliberum.dev>';
// releases, oldest first → { commits: [{ sha, version, at, files, objects }], head }
export function repoOf(releases) {
  const commits = []; for (const r of releases) { const t = treeOf(r.files), s = Math.floor(Date.parse(r.at) / 1000), last = commits.at(-1), c = object('commit', Buffer.from(`tree ${t[0].sha}\n${last ? `parent ${last.sha}\n` : ''}author ${WHO} ${s} +0000\ncommitter ${WHO} ${s} +0000\n\n${r.name} ${r.version}\n`)); commits.push({ sha: c.sha, version: r.version, at: r.at, files: r.files, objects: [c, ...t] }); }
  return { commits, head: commits.at(-1) };
}
// the releases in the folder, by name; a file that cannot be read is left out, the others stay
const num = (v) => String(v).split('.').map(Number), older = (a, b) => { const x = num(a.version), y = num(b.version); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0); return 0; };
export function readReleases(dir = PLUG.dir) {
  const by = {}; let files = []; try { files = readdirSync(dir); } catch {} for (const f of files) { if (!/^[\w-]+@\d+\.\d+\.\d+\.json$/.test(f)) continue; try { const r = JSON.parse(readFileSync(join(dir, f), 'utf8')); if (r?.name && r.version && r.files && Number.isFinite(Date.parse(r.at))) (by[r.name] ||= []).push(r); } catch {} }
  for (const l of Object.values(by)) l.sort(older); return by;
}
let kept = null; const repos = () => (kept ||= Object.fromEntries(Object.entries(readReleases()).filter(([n]) => Object.hasOwn(PLUGS, n)).map(([n, l]) => [n, repoOf(l)])));

// ------------------------------------------------------------------ the pack and the protocol
function packOf(objects) {
  const seen = new Set(), list = objects.filter((o) => !seen.has(o.sha) && seen.add(o.sha)), head = Buffer.alloc(12); head.write('PACK'); head.writeUInt32BE(2, 4); head.writeUInt32BE(list.length, 8);
  const body = Buffer.concat([head, ...list.flatMap((o) => { let n = o.body.length, c = (TYPE[o.type] << 4) | (n & 15); n >>>= 4; const h = []; while (n) { h.push(c | 128); c = n & 127; n >>>= 7; } h.push(c); return [Buffer.from(h), deflateSync(o.body)]; })]);
  return Buffer.concat([body, createHash('sha1').update(body).digest()]);
}
const line = (s) => `${(Buffer.byteLength(s) + 4).toString(16).padStart(4, '0')}${s}`, FLUSH = '0000';
export function advertise(repo) {
  const tags = repo.commits.map((c) => [`refs/tags/v${c.version}`, c.sha]), refs = [['HEAD', repo.head.sha], ['refs/heads/main', repo.head.sha], ...tags].map(([n, s], i) => line(`${s} ${n}${i ? '' : '\0shallow allow-tip-sha1-in-want allow-reachable-sha1-in-want symref=HEAD:refs/heads/main object-format=sha1 agent=mare-plug/1'}\n`));
  return `${line('# service=git-upload-pack\n')}${FLUSH}${refs.join('')}${FLUSH}`;
}
// the lines of a request; null stands for a flush, undefined for something that is no such line
export function linesOf(buf) { const out = []; for (let i = 0; i < buf.length;) { const n = parseInt(buf.toString('latin1', i, i + 4), 16); if (!(n >= 0) || (n > 0 && n < 4) || i + Math.max(n, 4) > buf.length) return undefined; if (!n) { out.push(null); i += 4; continue; } out.push(buf.toString('utf8', i + 4, i + n).replace(/\n$/, '')); i += n; } return out; }
export function uploadPack(repo, buf) {
  const lines = linesOf(buf), at = new Map(repo.commits.map((c, i) => [c.sha, i])), refuse = (s) => Buffer.from(line(`ERR ${s}\n`)); if (!lines?.length) return refuse('the request could not be read');
  const pick = (w) => lines.filter((l) => l?.startsWith(`${w} `)).map((l) => l.split(' ')[1]), wants = [...new Set(pick('want'))], stranger = wants.find((s) => !at.has(s)); if (!wants.length) return Buffer.from(FLUSH); if (stranger) return refuse(`not our ref ${String(stranger).slice(0, 40)}`);
  const depth = Number(pick('deepen')[0]) || 0, theirs = new Set(pick('shallow')), common = new Set(pick('have').filter((s) => at.has(s))), done = lines.includes('done'), out = [];
  // every history here is one line of versions: a commit and those before it, as far as the depth goes, or down to one the other side has
  const take = new Set(); let edge = null; for (const w of wants) { let i = at.get(w), d = 0; while (i >= 0 && (!depth || d < depth) && (depth || !common.has(repo.commits[i].sha))) { take.add(i); i--; d++; } if (depth && i >= 0) edge = repo.commits[i + 1].sha; }
  if (depth) { if (edge && !theirs.has(edge)) out.push(line(`shallow ${edge}`)); for (const s of theirs) if (s !== edge && take.has(at.get(s))) out.push(line(`unshallow ${s}`)); out.push(FLUSH); }
  let said = false; for (const l of lines.slice(lines.indexOf(null) + 1)) { if (l?.startsWith('have ') && !said && common.has(l.slice(5))) { said = true; out.push(line(`ACK ${l.slice(5)}\n`)); } else if (l === null && !said && pick('have').length) out.push(line('NAK\n')); }
  if (!done) return Buffer.from(out.join('')); if (!said) out.push(line('NAK\n'));
  return Buffer.concat([Buffer.from(out.join('')), packOf([...take].filter((i) => depth || !common.has(repo.commits[i].sha)).flatMap((i) => repo.commits[i].objects))]);
}

// ------------------------------------------------------------------ the doors
const CORS = { 'access-control-allow-origin': '*' }, js = (v, status = 200, more = {}) => new Response(`${JSON.stringify(v, null, 1)}\n`, { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=300', 'x-robots-tag': 'noindex', ...CORS, ...more } });
const git = (what, body) => new Response(body, { headers: { 'content-type': `application/x-git-upload-pack-${what}`, 'cache-control': 'no-cache, max-age=0, must-revalidate', 'x-robots-tag': 'noindex' } });
export const isPlugPath = (p) => p === PLUG.path || p.startsWith(`${PLUG.path}/`);
const fileType = (f) => (/\.json$/.test(f) ? 'application/json' : /\.md$/.test(f) ? 'text/markdown' : /\.m?js$/.test(f) ? 'text/javascript' : 'text/plain');
export const plugLine = (name, b) => PLUGS[name].line(b);
// whether this node holds a plugin: a node at home runs without the folder clients/, and then names no line it cannot answer
export const plugged = (name) => Object.hasOwn(repos(), name);
// o: { base, took(path) }: took is called when somebody fetched a whole plugin, for the count of installations
export async function plugAnswer(req, url, { base, took, all = repos() } = {}) {
  const path = url.pathname.replace(/\/+$/, ''), get = req.method === 'GET' || req.method === 'HEAD', head = (r) => (req.method === 'HEAD' ? new Response(null, { status: r.status, headers: r.headers }) : r), b = String(base).replace(/\/+$/, '');
  const card = (n) => ({ name: n, program: PLUGS[n].program, what: PLUGS[n].what, version: all[n].head.version, commit: all[n].head.sha, install: plugLine(n, b), git: `${b}${PLUG.path}/${n}.git`, read_first: `${b}${PLUG.path}/${n}` });
  if (path === PLUG.path) return get ? head(js({ what: 'Plugins that put the open search of this node into other programs. Each is a small git repository handed out by the node itself.', plugins: Object.keys(all).map(card), more: `${b}/sonar/plug` })) : js({ error: 'GET' }, 405, { allow: 'GET' });
  const m = /^\/plug\/([\w-]+?)(\.git)?(?:\/(.+))?$/.exec(path), repo = m && Object.hasOwn(all, m[1]) ? all[m[1]] : null, rest = m?.[3] || ''; if (!repo) return js({ error: 'no such plugin', plugins: Object.keys(all).map((n) => `${b}${PLUG.path}/${n}`) }, 404);
  if (rest === 'info/refs') return url.searchParams.get('service') === 'git-upload-pack' && get ? head(git('advertisement', advertise(repo))) : js({ error: 'read only: clone or fetch with git' }, 403);
  if (rest === 'git-upload-pack') {
    if (req.method !== 'POST') return js({ error: 'POST' }, 405, { allow: 'POST' }); let buf = Buffer.from(await req.arrayBuffer().catch(() => new ArrayBuffer(0)));
    if (buf.length > PLUG.body) return js({ error: 'the request is too long' }, 413); if (/gzip/.test(req.headers.get('content-encoding') || '')) try { buf = gunzipSync(buf, { maxOutputLength: PLUG.body * 4 }); } catch { return js({ error: 'the request could not be read' }, 400); }
    const body = uploadPack(repo, buf); if (body.includes('PACK')) took?.(`${PLUG.path}/${m[1]}.git`); return git('result', body);
  }
  if (!get) return js({ error: 'GET' }, 405, { allow: 'GET' });
  if (!rest) return head(js({ ...card(m[1]), versions: repo.commits.map((c) => ({ version: c.version, at: c.at, commit: c.sha })), files: Object.entries(repo.head.files).map(([f, t]) => ({ file: f, bytes: Buffer.byteLength(t), sha256: createHash('sha256').update(t).digest('hex'), read: `${b}${PLUG.path}/${m[1]}/${f}` })), license: 'MIT' }));
  return Object.hasOwn(repo.head.files, rest) ? head(new Response(repo.head.files[rest], { headers: { 'content-type': `${fileType(rest)}; charset=utf-8`, 'cache-control': 'public, max-age=300', 'x-robots-tag': 'noindex', 'x-content-type-options': 'nosniff', ...CORS } })) : js({ error: 'no such file', files: Object.keys(repo.head.files) }, 404);
}
