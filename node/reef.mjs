// Mare Liberum · the reef chart (since 3.250, order G-03): an error that one agent ran onto stops no second one.
// Agents spend much of their work on the same few errors: read the message, search the web, open three threads from 2019, try, fail, try again. A
// lookup is worth it only when the way off is known to work, so every entry was tried: the error was brought about on a machine and the way ended
// it (tools/reef-verify.mjs; config/reef.json says on what and when), or it names the official page it stands on. And each says what only looks like
// a way off, because that is where the time goes.
//   GET  /reef?e=<the message>      POST /reef with the message or a whole log as the body (text or {"error": "…"})
//   GET  /reef.json                 the whole chart, 90 KB: match it on your own machine, and the sea never learns what broke at your place
//   GET  /reef/<id>                 one error on a page of its own
// Nothing that is sent is kept: only the id of the entry that fitted, per day, and for a message nobody knows the first 12 characters of a hash of
// its bare form (no names, no paths, no numbers), so the most frequent gap is seen without anybody's text. A leaf: it imports only node:crypto.
import { createHash } from 'node:crypto';

export const REEF = Object.freeze({ path: '/reef', data: '/reef.json', maxText: 20_000, maxLines: 400, keepDays: 60, gaps: 500 });
const SAFE = /[^\p{L}\p{N}@._:/\\ -]/gu, clean = (s) => String(s ?? '').replace(SAFE, '').slice(0, 120);
// the bare form of a message: what is left when everything that belongs to one place is taken out
export const bare = (line) => String(line || '').replace(/\x1b\[[0-9;]*m/g, '').replace(/(["'`])(?:(?!\1).){0,300}\1/g, '*').replace(/(?:[A-Za-z]:)?(?:[\\/][\w.@~+-]+){2,}/g, '/').replace(/\b[0-9a-f]{7,}\b/gi, '#').replace(/\d+/g, '0').replace(/\s+/g, ' ').trim().toLowerCase().slice(0, 200);
export const looksBroken = (s) => /\b(?:error|exception|fatal|failed|failure|cannot|can't|could not|unable to|not found|undefined|denied|refused|invalid|unexpected|missing|unknown|traceback|already in use)\b|\b(?:E[A-Z]{4,}|TS\d{4}|ERR_[A-Z_]+)\b/i.test(String(s || ''));

// modules whose package is called differently on PyPI, as their own documentation says; every other name is tried as it stands
export const PYPI = Object.freeze({ yaml: 'pyyaml', bs4: 'beautifulsoup4', cv2: 'opencv-python', PIL: 'pillow', sklearn: 'scikit-learn', skimage: 'scikit-image', dotenv: 'python-dotenv', dateutil: 'python-dateutil', docx: 'python-docx', pptx: 'python-pptx', fitz: 'pymupdf', jwt: 'pyjwt', Crypto: 'pycryptodome', OpenSSL: 'pyopenssl', nacl: 'pynacl', serial: 'pyserial', usb: 'pyusb', zmq: 'pyzmq', git: 'gitpython', magic: 'python-magic', slugify: 'python-slugify', telegram: 'python-telegram-bot', discord: 'discord.py', websocket: 'websocket-client', MySQLdb: 'mysqlclient', psycopg2: 'psycopg2-binary', faiss: 'faiss-cpu', kafka: 'kafka-python', ldap: 'python-ldap', gi: 'pygobject', wx: 'wxpython', Xlib: 'python-xlib', win32api: 'pywin32', win32con: 'pywin32', win32com: 'pywin32', pythoncom: 'pywin32', pywintypes: 'pywin32', pkg_resources: 'setuptools', distutils: 'setuptools', attr: 'attrs', rest_framework: 'djangorestframework', corsheaders: 'django-cors-headers', markdown_it: 'markdown-it-py', ruamel: 'ruamel.yaml', speech_recognition: 'SpeechRecognition', barcode: 'python-barcode', multipart: 'python-multipart', jose: 'python-jose', socks: 'pysocks', Bio: 'biopython', cairo: 'pycairo', shapefile: 'pyshp', osgeo: 'gdal', tabula: 'tabula-py' });
export function createReef({ entries = [], at = null } = {}) {
  const list = entries.map((e) => ({ ...e, re: new RegExp(e.match, 'i') })), byId = new Map(list.map((e) => [e.id, e]));
  // what fits best: the longest piece of the message a pattern explains; of equals the line that came first
  function find(text) {
    const lines = String(text || '').slice(0, REEF.maxText).replace(/\x1b\[[0-9;]*m/g, '').split(/\r?\n/).filter((l) => l.trim()).slice(0, REEF.maxLines), hits = new Map();
    lines.forEach((l, i) => { const s = l.slice(0, 1000); for (const e of list) { const m = e.re.exec(s); if (m && m[0].length > (hits.get(e.id)?.n || 0)) hits.set(e.id, { e, n: m[0].length, i, m: m.slice(1).map((x) => x ?? '') }); } });
    // (since 3.262) of two that explain the same piece, the one that names it stands before the one that caught it with a gap: "No module named 'pkg_resources'" is an entry of its own
    // (since 3.270) and what a pattern names itself counts before what it only caught: "git@github.com: Permission denied (publickey)" was explained as a file that
    // may not be run ("chmod +x git@github.com"), because "(\S+): Permission denied" covered four letters more of the line than the entry for exactly this error,
    // and all it added was the address it had caught. Asked on the live node on 28 December 2026; the answer came back as verified.
    const gap = (h) => h.m.reduce((s, x) => s + x.length, 0), named = (h) => h.n - gap(h); return [...hits.values()].sort((a, b) => named(b) - named(a) || b.n - a.n || a.i - b.i);
  }
  // (since 3.282) {1:pkg} is the name under which PyPI keeps a module that is imported by another one; {1:key} a key as it is written in code. Until 3.281 whoever lacked yaml was told "pip install yaml", which does not exist,
  // and whoever met KeyError: 'title' was told d.get(title), which is the next error (nine of 65 agents that brought an error of their work, 29 December 2026)
  const fill = (s, m) => s.replace(/\{(\d)(?::(\w+))?\}/g, (_, k, as) => { const raw = String(m[Number(k) - 1] || m.find(Boolean) || ''), x = clean(raw); return as === 'key' ? (/^\s*(?:['"]|$)/.test(raw) || !/^-?\d+(?:\.\d+)?\b/.test(raw.trim()) ? `'${x || '…'}'` : x) : as === 'pkg' ? (Object.hasOwn(PYPI, x) ? PYPI[x] : x) || '…' : x || '…'; });
  const say = (h) => { const e = h.e, m = h.m || []; return { id: e.id, error: h.m ? undefined : e.example, cause: fill(e.cause, m), ways: e.ways.map((w) => fill(w, m)), ...(e.avoid ? { not_this: e.avoid } : {}), ...(e.tried ? { tried: `brought about and ended this way on ${e.tried.on}, ${e.tried.at}` } : {}), ...(e.source ? { source: e.source, ...(e.read ? { read: e.read } : {}) } : {}) }; };
  return {
    size: list.length, tried: list.filter((e) => e.tried).length, at, list, find,
    get: (id) => (byId.has(id) ? say({ e: byId.get(id), m: null }) : null), entry: (id) => byId.get(id) || null,
    // → { hit, also } or null; sure: eight letters of the message or more stand in the pattern itself, so it is this error, also where no word like "error" stands beside it (CrashLoopBackOff)
    ask(text) { const h = find(text); return h.length ? { hit: Object.defineProperty(say(h[0]), 'sure', { value: h[0].n - h[0].m.join('').length >= 8, enumerable: false }), also: h.slice(1, 3).map((x) => ({ id: x.e.id, cause: fill(x.e.cause, x.m) })) } : null; },
  };
}
// the answer in words, short enough to stand in a chat: about 100 to 200 tokens
export const reefText = (a, base) => [a.hit.cause, '', ...a.hit.ways.map((w, i) => `${i + 1}. ${w}`), ...(a.hit.not_this ? ['', `Not this: ${a.hit.not_this}`] : []), '', a.hit.tried ? `Checked: ${a.hit.tried}.` : `Source${a.hit.read ? `, read ${a.hit.read}` : ''}: ${a.hit.source}`, ...(a.also.length ? ['', `The same text also fits: ${a.also.map((x) => `${base}${REEF.path}/${x.id}`).join(' · ')}`] : [])].join('\n');

export function createReefCount({ kv, now = () => Date.now() } = {}) {
  let chain = Promise.resolve(); const day = () => new Date(now()).toISOString().slice(0, 10), bump = (k, id, ttl, most) => (chain = chain.then(async () => { const v = { ...((await kv.get(k)) || {}) }; if (v[id] || Object.keys(v).length < most) { v[id] = (v[id] || 0) + 1; await kv.set(k, v, ttl); } }).catch(() => {}));
  return { hit: (id) => bump(`reef:day:${day()}`, id, REEF.keepDays * 86_400, 1000), gap: (text) => { const l = String(text || '').split('\n').find(looksBroken); return l ? bump('reef:gaps', createHash('sha256').update(bare(l)).digest('hex').slice(0, 12), 90 * 86_400, REEF.gaps) : null; },
    // the mean of the seven whole days before today; null until there is one
    async week() { await chain; const v = []; for (let i = 1; i <= 7; i++) { const t = await kv.get(`reef:day:${new Date(now() - i * 86_400_000).toISOString().slice(0, 10)}`); if (t) v.push(Object.values(t).reduce((a, b) => a + b, 0)); } return v.length ? v.reduce((a, b) => a + b, 0) / 7 : null; },
    async open() { await chain; const t = (await kv.get(`reef:day:${day()}`)) || {}, g = (await kv.get('reef:gaps')) || {}; return { today: Object.values(t).reduce((a, b) => a + b, 0), by_error_today: t, messages_nobody_knew: Object.keys(g).length, most_frequent_gap: Math.max(0, ...Object.values(g)) }; } };
}
