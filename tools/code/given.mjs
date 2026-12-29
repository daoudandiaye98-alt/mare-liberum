// Mare Liberum · what a recipe of the code book needs to be run by somebody else (since 3.282).
// On 29 December 2026 we paid 64 agents of strangers to copy one recipe each and run it in an empty folder. 31 went through; 33 stopped at a name nobody had set, or at a file that was not there, while the page said
// "run as it stands". It had been: with the lines its test puts before it, and nobody saw those. Now they are part of what is handed out.
//   inputOf   runs the snippet alone; where a name or a file is missing, the first lines of its test become its input, and both together are run once more
//   thenOf    what holds afterwards, out of the test
//   needsOf   the packages it takes, by the names they are installed under
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PYPI } from '../../node/reef.mjs';

const MISSING = /NameError|FileNotFoundError|ReferenceError|ENOENT|KeyError: '[A-Z_]+'/;
// python as people write it: a statement in each line, spaces around the signs, double quotes
const TIDY = `import ast, io, sys, tokenize
src = ast.unparse(ast.parse(sys.argv[1])); out = []
for t in tokenize.generate_tokens(io.StringIO(src).readline):
    s = t.string
    if t.type == tokenize.STRING and s.startswith("'") and '"' not in s: s = '"' + s[1:-1].replace("\\\\'", "'") + '"'
    out.append((t.type, s, t.start, t.end, t.line))
lines = src.split("\\n")
for ty, s, a, b, l in reversed(out):
    if ty == tokenize.STRING and a[0] == b[0]: i = a[0] - 1; lines[i] = lines[i][:a[1]] + s + lines[i][b[1]:]
print("\\n".join(lines))`;
const before = (e) => (/^SNIPPET$/m.test(e.test || '') ? e.test.split(/^SNIPPET$/m)[0].trim() : '');
async function alone(e, code, sh) { const dir = mkdtempSync(join(tmpdir(), 'code-alone-')), f = e.lang === 'python' ? 's.py' : 's.mjs'; try { writeFileSync(join(dir, f), `${code}\n`); return await sh(e.lang === 'python' ? 'python3' : 'node', [f], { cwd: dir, env: process.env }); } finally { rmSync(dir, { recursive: true, force: true }); } }
export async function inputOf(e, sh) {
  if (!['python', 'js'].includes(e.lang) || e.test === null) return { run: e.test === null ? undefined : 'set up' }; if (e.given === '-') return { run: 'set up' };
  const one = e.given ? { ok: false, out: 'NameError' } : await alone(e, e.code, sh); if (one.ok) return { run: 'alone' }; if (!MISSING.test(one.out)) return { run: 'set up' };
  let given = e.given || before(e); if (!given) return { run: 'set up' }; if (e.lang === 'python') { const t = await sh('python3', ['-c', TIDY, given]); if (t.ok) given = t.out.trim(); }
  const two = await alone(e, `${given}\n${e.code}`, sh); return two.ok || /ProxyError|ENOTFOUND|EAI_AGAIN|ConnectionError|ModuleNotFoundError|ERR_MODULE_NOT_FOUND/.test(two.out) ? { given, run: two.ok ? 'given' : 'set up' } : { run: 'set up' };
}
export function thenOf(e) {
  const after = (e.test || '').split(/^SNIPPET$/m)[1]?.trim(); if (!after || !['python', 'js'].includes(e.lang)) return null; const l = after.split('\n')[0].trim(); let t = null;
  if (e.lang === 'python') t = /^assert (?!.*(?:#|, f?["'])).+$/.test(l) && !/\b(?:open|os|subprocess|__import__|captured?|sys)\b/.test(l) ? l.slice(7).replace(/(?<=[^=!<>\s])==(?=[^=\s])/g, ' == ') : null;
  else { const m = /^assert\.(deepEqual|equal|ok)\(/.exec(l); if (m) { const from = m[0].length, parts = ['']; let d = 0, q = ''; for (let i = from; i < l.length; i++) { const c = l[i]; if (q) { parts[parts.length - 1] += c; if (c === '\\') parts[parts.length - 1] += l[++i] || ''; else if (c === q) q = ''; continue; } if ('"\'`'.includes(c)) q = c; else if ('([{'.includes(c)) d++; else if (')]}'.includes(c) && --d < 0) break; if (c === ',' && !d) parts.push(''); else parts[parts.length - 1] += c; } t = m[1] === 'ok' ? parts[0].trim() : parts.length >= 2 ? `${parts[0].trim()} is ${parts[1].trim()}` : null; } }
  const airy = (x) => { let o = '', q = ''; for (let i = 0; i < x.length; i++) { const c = x[i]; o += c; if (q) { if (c === '\\') o += x[++i] || ''; else if (c === q) q = ''; } else if (c === '"' || c === "'") q = c; else if (c === ',' && x[i + 1] !== ' ') o += ' '; } return o; };
  return t && t.length <= 110 && !/readFile|require\(|\bfs\b|t0\b/.test(t) ? airy(t) : null;
}
const STD = new Set('abc argparse array ast asyncio base64 bisect builtins calendar collections concurrent contextlib copy csv datetime decimal difflib email enum functools getpass glob gzip hashlib heapq hmac html http importlib inspect io ipaddress itertools json logging math mimetypes multiprocessing operator os pathlib pickle platform pprint queue random re sched secrets shlex shutil signal smtplib socket sqlite3 ssl statistics string struct subprocess sys tarfile tempfile textwrap threading time timeit tomllib traceback types typing unicodedata unittest urllib uuid venv warnings weakref webbrowser xml zipfile zlib zoneinfo'.split(' '));
export function needsOf(e, given = '') {
  const code = `${given}\n${e.code}`;
  if (e.lang === 'python') { const l = [...new Set([...code.matchAll(/^\s*(?:from\s+([\w.]+)\s+import|import\s+([^\n#]+))/gm)].flatMap((m) => (m[1] ? [m[1]] : m[2].split(',').map((x) => x.trim().split(/\s+as\s+/)[0]))).map((x) => x.split('.')[0]).filter((x) => x && !STD.has(x)))]; return l.length ? `python3 -m pip install ${l.map((x) => (Object.hasOwn(PYPI, x) ? PYPI[x] : x)).join(' ')}` : null; }
  if (e.lang === 'js') { const l = [...new Set([...code.matchAll(/(?:from\s+|import\s+|require\()\s*["']([^"'.][^"']*)["']/g)].map((m) => m[1]).filter((x) => !x.startsWith('node:')).map((x) => x.split('/').slice(0, x.startsWith('@') ? 2 : 1).join('/')))]; return l.length ? `npm install ${l.join(' ')}` : null; } return null;
}
