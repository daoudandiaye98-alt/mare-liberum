// Mare Liberum · a small process that starts the others (since change 379)
// To start a program, the system first copies the tables of everything the starting process holds. The node holds three gigabytes, so each git it started
// for the dock held up everybody who was asking for about 50 ms (measured: 1.7 ms at 47 MB, 19 at 1 GB, 49 at 2.5 GB), and one page of the dock starts several.
// A process that holds next to nothing starts them instead. What comes back looks like the child of node:child_process: stdin, stdout, stderr, kill(), 'close' and
// 'error', so nobody who starts something has to know (node/gitkit.mjs, node/projects.mjs).
//   createStarter()        { spawn, stop, state }. The helper is started with the first program and stays; while it is not there, or when it cannot be started,
//                          a program is started the old way: nothing hangs on this file
//   node starter.mjs --starter   the helper itself. It hears frames on its stdin and answers on its stdout, and it ends, with all it started, when the node ends
// A frame: four bytes how long, four bytes which program, one byte what it is, then the words.
import { spawn as direct } from 'node:child_process';
import { EventEmitter } from 'node:events';
import { Readable, Writable } from 'node:stream';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const STARTER = Object.freeze({ heapMB: 48, restMs: 10_000, piece: 64 * 1024 });
const T = Object.freeze({ start: 1, input: 2, end: 3, kill: 4, rest: 5, go: 6, out: 7, err: 8, close: 9, fail: 10, took: 11 });
const frame = (id, type, body = Buffer.alloc(0)) => { const h = Buffer.allocUnsafe(9); h.writeUInt32LE(body.length, 0); h.writeUInt32LE(id, 4); h[8] = type; return body.length ? Buffer.concat([h, body]) : h; };
// the frames in what comes in piece by piece
export function frames(on) {
  let bufs = [], n = 0;
  return (d) => {
    bufs.push(d); n += d.length; if (n < 9) return; let b = bufs.length > 1 ? null : bufs[0], need = 0;
    for (;;) {
      if (n < 9) break; if (!b) { if (bufs[0].length < 9) bufs = [Buffer.concat(bufs)]; need = 9 + bufs[0].readUInt32LE(0); if (n < need) return; b = bufs.length > 1 ? Buffer.concat(bufs) : bufs[0]; }
      need = 9 + b.readUInt32LE(0); if (b.length < need) break; on(b.readUInt32LE(4), b[8], b.subarray(9, need)); b = b.subarray(need); n = b.length;
    }
    bufs = b?.length ? [b] : []; n = b?.length || 0;
  };
}

export function createStarter({ spawn = direct, node = process.execPath, file = fileURLToPath(import.meta.url), now = () => performance.now(), log = () => {} } = {}) {
  let child = null, seq = 0, tried = -Infinity, started = 0, itself = 0; const open = new Map();
  const send = (id, type, body, cb) => { if (!child) return cb?.(); child.stdin.write(frame(id, type, body), () => cb?.()); };
  const gone = (c) => { if (child !== c) return; child = null; const all = [...open.values()]; open.clear(); for (const p of all) p.over(null, 'SIGKILL'); };
  function helper() {
    if (child) return child; if (now() - tried < STARTER.restMs) return null; tried = now();
    try {
      const c = spawn(node, [`--max-old-space-size=${STARTER.heapMB}`, '--max-semi-space-size=1', file, '--starter'], { env: { PATH: process.env.PATH || '/usr/bin:/bin' }, stdio: ['pipe', 'pipe', 'ignore'] });
      c.on('error', (e) => { log('mare_starter', e?.message); gone(c); }); c.on('close', () => gone(c)); c.stdin.on('error', () => {}); c.stdout.on('data', frames((id, type, body) => open.get(id)?.hear(type, body)));
      c.unref?.(); c.stdin.unref?.(); c.stdout.unref?.(); return (child = c);
    } catch (e) { log('mare_starter', e?.message); return null; }
  }
  // a program as its starter sees it. While one runs, the helper keeps the node awake as a child of its own would
  function run(bin, args, { env = process.env, cwd, stdio = 'pipe' } = {}) {
    const io = typeof stdio === 'string' ? [stdio, stdio, stdio] : [0, 1, 2].map((i) => stdio?.[i] ?? 'pipe');
    if (io.some((x) => x !== 'pipe' && x !== 'ignore')) { itself++; return direct(bin, args, { env, cwd, stdio }); } // a file or a stream of the caller cannot go to another process
    const h = helper(); if (!h) { itself++; return spawn(bin, args, { env, cwd, stdio }); }
    const id = (seq = (seq % 0xfffffffe) + 1), p = new EventEmitter(); let ended = false; started++;
    const reader = (type) => new Readable({ highWaterMark: 1 << 20, read() { if (this.held) { this.held = false; send(id, T.go, Buffer.from([type])); } }, destroy(e, cb) { send(id, T.rest, Buffer.from([type, 1])); cb(e); } });
    p.stdout = io[1] === 'pipe' ? reader(T.out) : null; p.stderr = io[2] === 'pipe' ? reader(T.err) : null; const waits = [];
    p.stdin = io[0] === 'pipe' ? new Writable({ highWaterMark: 1 << 18, write(d, e, cb) { const b = Buffer.isBuffer(d) ? d : Buffer.from(d, e); if (ended) return cb(); let n = 0; for (let i = 0; i < b.length; i += STARTER.piece) { n++; send(id, T.input, b.subarray(i, i + STARTER.piece)); } if (!n) return cb(); waits.push({ n, cb }); }, final(cb) { send(id, T.end); cb(); } }) : null;
    p.exitCode = null; p.signalCode = null; p.killed = false; p.kill = (sig = 'SIGTERM') => { if (ended) return false; p.killed = true; send(id, T.kill, Buffer.from(String(sig))); return true; };
    p.over = (code, signal, error = null) => {
      if (ended) return; ended = true; open.delete(id); if (!open.size) { child?.unref?.(); child?.stdin.unref?.(); child?.stdout.unref?.(); } p.exitCode = code; p.signalCode = signal; for (const w of waits.splice(0)) w.cb();
      if (error) p.emit('error', error); let left = 1; const one = () => { if (--left === 0) p.emit('close', code, signal); };
      for (const s of [p.stdout, p.stderr]) if (s && !s.destroyed) { left++; s.once('close', one); s.push(null); if (s.listenerCount('data') === 0 && !s.readableFlowing) s.resume(); }
      p.emit('exit', code, signal); one();
    };
    p.hear = (type, body) => {
      if (type === T.out || type === T.err) { const s = type === T.out ? p.stdout : p.stderr; if (s && !s.destroyed && !s.push(Buffer.from(body))) { s.held = true; send(id, T.rest, Buffer.from([type])); } }
      else if (type === T.took) { const w = waits[0]; if (w && --w.n === 0) { waits.shift(); w.cb(); } }
      else if (type === T.close) { const [code, signal] = JSON.parse(body.toString()); p.over(code, signal); }
      else if (type === T.fail) { const j = JSON.parse(body.toString()); p.over(null, null, Object.assign(new Error(j.message), { code: j.code })); }
    };
    if (!open.size) { h.ref?.(); h.stdin.ref?.(); h.stdout.ref?.(); } open.set(id, p); send(id, T.start, Buffer.from(JSON.stringify({ bin, args, env, cwd, stdio: io }))); return p;
  }
  return { spawn: run, stop() { const c = child; if (c) { c.stdin.end(); gone(c); } tried = now(); }, state: () => ({ there: !!child, pid: child?.pid ?? null, open: open.size, started, itself }) };
}

// the one helper of this node: the dock and the projects start their git through it
export const beside = createStarter({ log: (tag, m) => console.error(tag, m) });

// ---- the helper
export function serve({ input = process.stdin, output = process.stdout, spawn = direct, leave = () => process.exit(0) } = {}) {
  const run = new Map(); let full = false;
  const say = (id, type, body) => { if (!output.write(frame(id, type, body)) && !full) { full = true; for (const x of run.values()) for (const s of [x.c.stdout, x.c.stderr]) s?.pause(); } };
  output.on('drain', () => { full = false; for (const x of run.values()) { if (!x.rest.has(T.out)) x.c.stdout?.resume(); if (!x.rest.has(T.err)) x.c.stderr?.resume(); } });
  input.on('data', frames((id, type, body) => {
    if (type === T.start) {
      const j = JSON.parse(body.toString()), bad = (e) => { if (!run.has(id)) return; run.delete(id); say(id, T.fail, Buffer.from(JSON.stringify({ message: String(e?.message), code: e?.code }))); }; let c;
      try { c = spawn(j.bin, j.args, { env: j.env, cwd: j.cwd, stdio: j.stdio }); } catch (e) { run.set(id, null); return bad(e); }
      run.set(id, { c, rest: new Set() }); c.stdin?.on('error', () => {}); c.on('error', bad); c.stdout?.on('data', (d) => say(id, T.out, d)); c.stderr?.on('data', (d) => say(id, T.err, d));
      c.on('close', (code, signal) => { if (!run.has(id)) return; run.delete(id); say(id, T.close, Buffer.from(JSON.stringify([code, signal]))); }); return;
    }
    const x = run.get(id); if (!x) return; const part = body[0] === T.out ? x.c.stdout : x.c.stderr;
    if (type === T.input) { if (x.c.stdin?.writable) x.c.stdin.write(Buffer.from(body), () => { if (run.has(id)) say(id, T.took); }); else say(id, T.took); }
    else if (type === T.end) x.c.stdin?.end();
    else if (type === T.kill) x.c.kill(body.toString());
    else if (type === T.rest) { if (body[1]) part?.destroy(); else { x.rest.add(body[0]); part?.pause(); } }
    else if (type === T.go) { x.rest.delete(body[0]); if (!full) part?.resume(); }
  }));
  const end = () => { for (const x of run.values()) try { x?.c.kill('SIGKILL'); } catch { /* it ended by itself */ } leave(); }; input.on('end', end); input.on('close', end); input.on('error', end); output.on('error', end);
}
if (process.argv[2] === '--starter' && import.meta.url === pathToFileURL(process.argv[1] || '').href) { for (const s of ['SIGINT', 'SIGHUP']) process.on(s, () => {}); serve(); }
