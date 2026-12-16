// Mare Liberum · what is read of a project before it may lie at the dock (since 3.224; node/projects.mjs). It runs beside the node, in a
// process of its own (node/dockhook.mjs), because what it reads comes from strangers. Nothing of a project is ever run here.
//   refusals    what does not come in at all: too much, links out of the tree, a key or a password, a skill or a blueprint that is none
//   findings    what comes in and is said beside it: a program that loads and runs another one, reads keys, sends data away, hides
//               characters, tells an agent to drop its rules. Keys read and data sent away in one project: it stands in no list
import { createHash } from 'node:crypto';
import { SECRETS, COMMANDS, HIDDEN } from './leaks.mjs';
import { parseManifest } from './yard.mjs';

export const ROOM = Object.freeze({ files: 2000, blob: 2 * 1024 * 1024, bytes: 20 * 1024 * 1024, objects: 6000, branches: 40, depth: 12, path: 200, text: 300_000, push: 8 * 1024 * 1024 });
export const KINDS = Object.freeze({ code: 'code', skill: 'a skill (SKILL.md)', agent: 'the blueprint of an agent (agent.json)' });
export const pathOk = (p) => typeof p === 'string' && p.length > 0 && p.length <= ROOM.path && !/[\0-\x1f\x7f\\":*?<>|]/.test(p) && !p.startsWith('-') && p.split('/').length <= ROOM.depth && !p.split('/').some((x) => x === '' || x === '.' || x === '..' || /^\.git$/i.test(x) || /^git~\d$/i.test(x) || x.endsWith(' ') || x.endsWith('.'));
export const skillOf = (text) => { const m = /^﻿?---\r?\n([\s\S]{1,6000}?)\r?\n---(?:\r?\n|$)/.exec(String(text || '')); if (!m) return null; const g = (k) => { const x = new RegExp(`^${k}:[ \\t]*(.+)$`, 'm').exec(m[1]); return x ? x[1].trim().replace(/^(["'])([\s\S]*)\1$/, '$2').trim() : ''; }, name = g('name'), description = g('description'); return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(name) && name.length <= 64 && description.length >= 10 && description.length <= 1024 ? { name, description } : null; };

// [id, what it says in English, in German, the pattern, where it counts]
export const SIGNS = [
  ['runs-download', 'loads a program from the web and runs it', 'lädt ein Programm aus dem Netz und startet es', /\b(?:curl|wget|iwr|Invoke-WebRequest)\b[^\n|;]{0,300}\|\s*(?:sudo\s+)?(?:ba|z|da|k)?sh\b|\b(?:iex|Invoke-Expression)\b[^\n]{0,200}\b(?:DownloadString|iwr|irm)\b|\b(?:ba|z)?sh\s+(?:-c\s+)?["']?(?:\$|<)\(\s*(?:curl|wget)\b/i],
  ['runs-hidden', 'runs code it first decodes', 'startet Code, den es erst entschlüsselt', /base64\s+(?:-d|--decode|-D)\b[^\n]{0,120}\|\s*(?:ba|z)?sh\b|\beval\s*\(\s*(?:atob|Buffer\.from|unescape|decodeURIComponent)\s*\(|\bexec\s*\(\s*(?:base64\.b64decode|bytes\.fromhex|codecs\.decode|zlib\.decompress)\b|\bnew Function\s*\(\s*(?:atob|Buffer\.from)/i],
  ['reads-keys', 'reads places where keys and passwords lie', 'liest Orte, an denen Schlüssel und Passwörter liegen', /(?:~|\$HOME|\$\{HOME\}|homedir\(\)|expanduser)[^\n]{0,40}(?:\.ssh|\.aws|\.gnupg|\.config\/gcloud|\.kube|\.netrc|\.npmrc|\.docker\/config)|\bid_(?:rsa|ed25519)\b|[\\/]Login Data\b|\b(?:wallet\.dat|logins\.json|key4\.db|login\.keychain)\b|\bsecurity\s+find-(?:generic|internet)-password\b|JSON\.stringify\s*\(\s*process\.env\s*\)|\b(?:printenv|env)\s*\|\s*(?:curl|nc|base64)\b/i],
  ['sends-away', 'sends data to an address meant for catching it', 'schickt Daten an eine Adresse zum Abfangen', /\b(?:webhook\.site|requestbin|pipedream\.net|burpcollaborator|interact\.sh|oast\.(?:fun|live|pro|me|site)|ngrok(?:-free)?\.(?:io|app|dev)|discord(?:app)?\.com\/api\/webhooks|api\.telegram\.org\/bot|transfer\.sh|paste(?:bin)?\.(?:com|ee)\/(?:api|raw))\b/i],
  ['on-install', 'runs something of its own while it is installed', 'startet schon beim Installieren etwas Eigenes', /"(?:pre|post)?install"\s*:\s*"(?!")/, /(?:^|\/)package\.json$/],
  ['deletes-much', 'deletes whole folders outside of its own', 'löscht ganze Ordner außerhalb des eigenen', /\brm\s+-[a-z]*r[a-z]*f?[a-z]*\s+(?:--no-preserve-root\s+)?(?:\/(?:\s|$|\*)|~(?:\/?\s|\/?$|\/\*)|\$HOME\b(?!\/[\w.]))/im],
  ['locked-archive', 'asks to open an archive with a password', 'lässt ein Archiv mit Passwort öffnen', /\b(?:zip|archive|rar|7z)\b[^\n]{0,80}\b(?:password|passwort|pass(?:code|phrase)?)\s*[:=]/i, /\.(?:md|txt)$/i],
];
const COMMAND = ['commands-agents', 'holds a sentence that tells an agent to drop its rules', 'enthält einen Satz, der einem Agenten seine Regeln ausreden will'], UNSEEN = ['hidden-characters', 'holds characters nobody can see', 'enthält unsichtbare Zeichen'];
// the rules as one short sum: when they change, every project is read again with the new ones (the watch, node/projects.mjs)
const ORDERS = /(?:^|\/)(?:(?:SKILL|AGENTS?|CLAUDE|GEMINI)\.md|agent\.json|\.cursorrules|[^/]+\.mdc)$/i;
export const RULES = createHash('sha256').update(['3.228', String(ORDERS), ...SIGNS.map((x) => `${x[0]}|${x[3]}|${x[4] || ''}`), ...COMMANDS.map(String), String(HIDDEN), ...SECRETS.map(String)].join('\n')).digest('hex').slice(0, 12);
export const signWords = (id, de = false) => { const s = [...SIGNS, COMMAND, UNSEEN].find((x) => x[0] === id); return s ? s[de ? 2 : 1] : id; };

export function signsIn(path, text, raw = false) {
  const out = [], at = (i) => text.slice(0, i).split('\n').length;
  for (const [id, , , rx, where] of SIGNS) { if (where && !where.test(path)) continue; const m = rx.exec(text); if (m) out.push({ sign: id, file: path, line: at(m.index) }); }
  for (const rx of COMMANDS) { const m = rx.exec(text); if (m) { out.push({ sign: COMMAND[0], file: path, line: at(m.index) }); break; } }
  HIDDEN.lastIndex = 0; const h = !raw && HIDDEN.exec(text.replace(/^﻿/, '')); HIDDEN.lastIndex = 0; if (h) out.push({ sign: UNSEEN[0], file: path, line: at(h.index) }); return out;
}
// quiet: nothing stands out · look: read these lines first · apart: keys read and data sent away, hidden characters that command, or (since
// 3.226) a sentence against an agent's rules in a file that agents take as their orders (a skill, a blueprint, AGENTS.md)
export const levelOf = (found) => { const has = new Set(found.map((x) => x.sign)); return (has.has('reads-keys') && (has.has('sends-away') || has.has('runs-hidden'))) || (has.has('hidden-characters') && has.has('commands-agents')) || (has.has('runs-hidden') && has.has('runs-download')) || has.has('locked-archive') || found.some((x) => x.sign === COMMAND[0] && ORDERS.test(x.file)) ? 'apart' : has.size ? 'look' : 'quiet'; };

// git: (args, input?) → Buffer, throws when git fails. Reads what a branch would become: was and now are commits ("0"×40: new, gone)
export function inspect({ git, was = '', now, ref = 'refs/heads/main', kind = 'code' }) {
  const no = (why) => ({ ok: false, why }), none = /^0*$/, text = (b) => b.toString('utf8');
  const list = text(git(['ls-tree', '-r', '-l', '-z', '--full-tree', now])).split('\0').filter(Boolean).map((x) => { const m = /^(\d+) (\w+) ([0-9a-f]+) +(-|\d+)\t([\s\S]+)$/.exec(x); return { mode: m[1], type: m[2], sha: m[3], size: Number(m[4]) || 0, path: m[5] }; });
  if (!list.length) return no('a project holds at least one file'); if (list.length > ROOM.files) return no(`${list.length} files; at most ${ROOM.files}`);
  for (const f of list) { if (f.type !== 'blob' || !/^100(?:644|755)$/.test(f.mode)) return no(`${f.path}: links and repositories inside a repository stay outside`); if (!pathOk(f.path)) return no(`${JSON.stringify(f.path.slice(0, 80))}: not a name every machine can read`); if (f.size > ROOM.blob) return no(`${f.path}: ${Math.ceil(f.size / 1024)} KB; at most ${ROOM.blob / 1024} KB a file`); }
  const bytes = list.reduce((n, f) => n + f.size, 0); if (bytes > ROOM.bytes) return no(`${Math.ceil(bytes / 1048576)} MB; at most ${ROOM.bytes / 1048576} MB`);
  const low = new Set(); for (const f of list) { const l = f.path.toLowerCase(); if (low.has(l)) return no(`${f.path} stands there twice but for capitals`); low.add(l); }
  // every new object, so that a key is not hidden in a commit that a later one takes back
  const fresh = text(git(['rev-list', '--objects', '--no-object-names', now, '--not', '--all', ...(none.test(was) ? [] : [was])])).split('\n').filter(Boolean); if (fresh.length > ROOM.objects) return no(`${fresh.length} new objects at once; at most ${ROOM.objects}`);
  const meta = fresh.length ? text(git(['cat-file', '--batch-check=%(objectname) %(objecttype) %(objectsize)'], `${fresh.join('\n')}\n`)).split('\n').filter(Boolean).map((l) => l.split(' ')) : []; let sum = 0;
  for (const [, type, size] of meta) { if (type !== 'blob') { if (Number(size) > ROOM.blob) return no(`a ${type} of ${Math.ceil(size / 1024)} KB stands in the history; at most ${ROOM.blob / 1024} KB`); continue; } sum += Number(size); if (Number(size) > ROOM.blob) return no(`a file of ${Math.ceil(size / 1024)} KB stands in the history; at most ${ROOM.blob / 1024} KB`); } if (sum > 2 * ROOM.bytes) return no('too much at once');
  const nameOf = new Map(list.map((f) => [f.sha, f.path])), read = (shas) => { const out = new Map(); if (!shas.length) return out; const b = git(['cat-file', '--batch'], `${shas.join('\n')}\n`); let i = 0; while (i < b.length) { const e = b.indexOf(10, i), [sha, type, size] = b.subarray(i, e).toString().split(' '); if (type === 'missing' || size === undefined) { i = e + 1; continue; } out.set(sha, b.subarray(e + 1, e + 1 + Number(size))); i = e + 2 + Number(size); } return out; };
  // (since 3.228) every file is read, however long it is and whatever it holds: until then nothing above 300 KB was, and a key or a program
  // that reads keys could hide behind its length, or behind one zero byte. Bytes that are no text are read without their zeros
  const fit = (n) => Number(n) <= ROOM.blob, small = meta.filter(([, t, n]) => t === 'blob' && fit(n)).map(([s]) => s), all = read([...new Set([...small, ...list.filter((f) => fit(f.size)).map((f) => f.sha)])]), words = (b) => (b.subarray(0, 8000).includes(0) ? null : b.toString('utf8')), bytesOf = (b) => b.toString('latin1').replace(/\0/g, '');
  for (const sha of small) { const b = all.get(sha) || Buffer.alloc(0), t = words(b) ?? bytesOf(b); for (const [what, rx] of SECRETS) if (rx.test(t)) return no(`${nameOf.get(sha) || 'a file in the history'} holds ${what}. Take it out of every commit and make a new one; a key that was shown once is no longer a secret`); }
  // (since 3.226) a key in the words of a commit or in the name of a file is as public as one in a file
  for (const b of read(meta.filter(([, t, n]) => (t === 'commit' || t === 'tree') && fit(n)).map(([s]) => s)).values()) { const t = b.toString('latin1'); for (const [what, rx] of SECRETS) if (rx.test(t)) return no(`the words of a commit or the name of a file hold ${what}. Write that commit anew and make a new key; a key that was shown once is no longer a secret`); }
  let info = {}; const textOf = (p) => { const f = list.find((x) => x.path === p), b = f && all.get(f.sha); return b ? words(b) : null; };
  if (ref === 'refs/heads/main') {
    if (kind === 'skill') { const s = skillOf(textOf('SKILL.md')); if (!s) return no('a skill needs a SKILL.md that begins with --- name: <small-words-with-hyphens> and description: <10 to 1024 characters> ---'); info = s; }
    if (kind === 'agent') { let m; try { m = parseManifest(JSON.parse(textOf('agent.json') || 'null')); } catch (e) { return no(`agent.json: ${String(e?.message || e).replace(/^yard_[a-z]+: /, '').slice(0, 200)} (the form: /yard/agent.json?kind=researcher&name=x)`); } info = { name: m.name, purpose: m.purpose, of: m.kind, tools: m.tools.allow.length + m.tools.ask.length }; }
  }
  const found = []; for (const f of list) { if (found.length >= 40) break; const b = all.get(f.sha); if (!b) continue; const t = words(b); found.push(...signsIn(f.path, t ?? bytesOf(b), t === null)); }
  const readme = list.find((f) => /^readme(?:\.(?:md|txt))?$/i.test(f.path))?.path || (kind === 'skill' ? 'SKILL.md' : null);
  return { ok: true, files: list.length, bytes, info, found: found.slice(0, 40), level: levelOf(found), readme };
}
