// Mare Liberum · the memory on disk, written as it changes (since 3.248)
// Until 3.247 the node wrote its whole state again every minute (node/disk.mjs): 190 MB and 255,000 names, 72 to 396 seconds a copy on
// 19 December 2026, so it wrote all day, a crash could lose six minutes, and a node asked to stop was cut off after 20 seconds in the
// middle of its last copy. Here only what changed is written, once a second, at the end of a file; the whole is written again when
// that file has grown large, or after six hours. Credit, pearls and receipts lie in these files, so this is what holds at every moment:
//   1 two files   <file>, the copy, and <file>.now, the journal of everything since that copy. Both hold one line per name, the same
//                 line node/disk.mjs has always written: [name, the time it ends (0 = never), value], in the journal with a running
//                 number behind it. A state written before 3.248 is read as it is, and node/disk.mjs reads what is written here: the
//                 way back is a switch (MARE_DISK=copy), and no file has to be changed for it
//   2 the newest  line of a name wins: the one with the highest number, whatever its place in the file. A name taken away leaves a line
//                 that ended in 1970, so an older value never comes back
//   3 a torn line every writing begins with a line break. A crash in the middle of a writing leaves at most one torn line at its end, and
//                 the next writing starts on a line of its own; a line that cannot be read is left out, the others stay
//   4 the order   a new copy takes the place of the old one only when it is whole and flushed to the disk, and the place itself is
//                 flushed before the journal is cut. Whatever moment a crash picks, there is a whole copy and a journal that holds
//                 everything that came after it, or more. Lines from before the copy do no harm: what they say is not newer than the copy
//                 for any name whose last change has been written, and every change is written before the copy takes its place
//   5 at once     a payment does not wait for the second: setNow writes and flushes its line before it returns, as before. (since 3.262) What else changed
//                 in the accounts since the last writing goes down in the same writing (JOURNAL.along): the mark that says a call was paid never
//                 stands on the disk without the unit it was paid with. Until 3.261 a crash gave the calls of its last second away
//   6 how much    a crash of the node loses at most the last second (JOURNAL.everyMs); lists whose line is larger than 8 KB (the census of
//   is lost       the day, the head of the flow) are written every five to six seconds (JOURNAL.bigMs). A stop loses nothing: it takes one writing
//   7 one writer  (since 3.262) whoever starts writes its mark into <file>.owner. Every writing looks there first: where another node has put its own
//                 mark meanwhile, nothing is written any more and the node is told (onFenced; serve.mjs ends it at once), so two nodes on one state never
//                 write one book in turns and spend the same credit twice. The newest starter wins, so an old mark never keeps a node from starting. A
//                 starter that finds the one before it still alive waits a moment before it reads, so nothing written until then is missed
// The thread is given away every few milliseconds, and a copy takes at most a third of it. Names that end within two minutes are not
// written (locks, marks of a pace), unless an older value of the name stands on the disk; names another memory keeps (skip) never are.
// What was taken away or has ended stays as an old line until the next copy, six hours at most; nobody is answered from it.
import { randomUUID } from 'node:crypto';
import { openSync, writeSync, readSync, fsyncSync, closeSync, fstatSync, statSync, mkdirSync, renameSync, unlinkSync, readFileSync, writeFileSync } from 'node:fs';
import { open as openFile, rename } from 'node:fs/promises';
import { dirname } from 'node:path';
import { breathe, spent } from './wordix.mjs';

export const JOURNAL = Object.freeze({ everyMs: 1000, bigBytes: 8 * 1024, bigMs: 5000, sweepMs: 60_000, copyBytes: 96 * 1024 * 1024, copyMs: 6 * 3600e3, calmMs: 180_000, againMs: 600_000, restMs: 16, piece: 512 * 1024, flushBytes: 8 * 1024 * 1024, firstNames: 20_000, handMs: 1500, along: /^(?:session|kontor|credit|taktbook):/, alongMost: 4000, alongBytes: 32 * 1024 });
const GONE = 1; // the time a name taken away ended: the first millisecond of 1970

// every line of a file, read in pieces and split at the line break alone; the last one also when nothing ends it
async function* linesOf(file) {
  let h; try { h = await openFile(file, 'r'); } catch (e) { if (e?.code === 'ENOENT') return; throw e; }
  try {
    let rest = Buffer.alloc(0); const buf = Buffer.allocUnsafe(4 * 1024 * 1024);
    for (;;) {
      const { bytesRead } = await h.read(buf, 0, buf.length, null); if (!bytesRead) break;
      const b = rest.length ? Buffer.concat([rest, buf.subarray(0, bytesRead)]) : buf.subarray(0, bytesRead); let a = 0;
      for (let i = b.indexOf(10); i !== -1; i = b.indexOf(10, a)) { if (i > a) yield b.toString('utf8', a, i); a = i + 1; }
      rest = Buffer.from(b.subarray(a));
    }
    if (rest.length) yield rest.toString('utf8');
  } finally { await h.close(); }
}

export function journalKv(file, { minTtlMs = 120000, skip = () => false, log = () => {}, now = Date.now, onFenced = () => {}, ...o } = {}) {
  const c = { ...JOURNAL, ...o }, jfile = `${file}.now`, ofile = `${file}.owner`, mark0 = randomUUID(), dir = dirname(file), born = Date.now();
  // name → { v, e, d: a line of it stands on the disk, n: the size of its last line when it is large, w: when that was written }
  // ghosts: names that left the memory while the disk still holds a line of them and does not know yet. Whoever sets such a name again
  // inherits the mark d, so taking it away a second time, or giving it an end, is written down too (found by the proof: taken away, set and
  // taken away within one second, the first value was back after a restart)
  const m = new Map(), dirty = new Set(), ghosts = new Set();
  // (the running number starts from the clock, so a line of this run is newer than every line before it even where the last numbers of the
  // journal cannot be read)
  let held = new Set(), seq = Date.now() * 1000, jfd = null, jbytes = 0, stopping = false;
  let loaded = 0, loadMs = null, torn = 0, lastSave = null, pace = null, families = null, atOnce = 0, copiedAt = 0, failedAt = 0, said = 0;
  const j = { writings: 0, lines: 0, bytes: 0, last: null, day: null, slowest: 0 };
  const complain = (e) => { if (Date.now() - said > 60_000) { said = Date.now(); log('mare_disk_write', e?.message); } };
  const sizeOf = (f) => { try { return statSync(f).size; } catch { return 0; } };
  try { mkdirSync(dir, { recursive: true }); } catch {}
  // ---- one writer: the mark of this node, and whether the one before it still lives
  let fenced = false; const owner = () => { try { return JSON.parse(readFileSync(ofile, 'utf8')); } catch { return null; } };
  const claim = () => { try { writeFileSync(`${ofile}.${process.pid}`, JSON.stringify({ mark: mark0, pid: process.pid, at: new Date().toISOString() })); renameSync(`${ofile}.${process.pid}`, ofile); } catch (e) { complain(e); } };
  const before = owner(); let rival = false; if (before?.pid && before.pid !== process.pid) { try { process.kill(before.pid, 0); rival = true; } catch (e) { rival = e?.code === 'EPERM'; } } claim();
  // a mark that is gone or cannot be read keeps nobody from writing: only the mark of another node does
  const mine = () => { if (fenced) return false; const o = owner(); if (!o?.mark || o.mark === mark0) { if (!o?.mark) claim(); return true; } fenced = true; clearInterval(every); clearInterval(slow); log('mare_disk_fenced', `another node (${o.pid}, since ${o.at}) writes this state now: nothing is written here any more`); try { onFenced(o); } catch {} return false; };

  // ---- reading: the copy, then the journal
  const ready = (async () => {
    if (rival) await new Promise((ok) => setTimeout(ok, c.handMs));
    const t = now(), began = Date.now();
    const take = (k, e, v) => { if (e && e <= t) m.delete(k); else m.set(k, { v, e: e || 0, d: 1 }); };
    // (a name stands once in a copy; where it stood twice, because it was taken away and written anew while the copy went by, the later line is the newer one)
    try { for await (const line of linesOf(file)) { try { const [k, e, v] = JSON.parse(line); if (typeof k === 'string' && v !== undefined) take(k, e, v); } catch { torn++; } } } catch (e) { log('mare_disk_read', e?.message); }
    const at = new Map(); let top = 0;
    try {
      for await (const line of linesOf(jfile)) {
        let k, e, v, s; try { [k, e, v, s] = JSON.parse(line); } catch { torn++; continue; }
        if (typeof k !== 'string' || v === undefined) continue;
        if (!Number.isFinite(s)) s = top; // a line written before 3.248 carries no number: it stands where it stands
        if (s < (at.get(k) ?? -1)) continue;
        at.set(k, s); if (s > top) top = s; take(k, e, v);
      }
    } catch (e) { log('mare_disk_read', e?.message); }
    if (top >= seq) seq = top + 1;
    jbytes = sizeOf(jfile); loaded = m.size; loadMs = Date.now() - began;
    try { const s = statSync(file); copiedAt = s.mtimeMs; lastSave = { at: s.mtime.toISOString(), names: null, ms: null, bytes: s.size }; } catch { copiedAt = born; }
    if (torn) log('mare_disk_read', `${torn} torn line${torn === 1 ? '' : 's'} left out`);
    return loaded;
  })();

  // ---- what changed
  const mark = (k, x) => { if (skip(k) || (!x.d && x.e && x.e - now() < minTtlMs)) return; dirty.add(k); };
  // (since change 383) what a value costs to be copied, summed by the family of its name: a value is copied when it is written and again whenever it is read, and on
  // 29 December 2026 that was 36 of the 143 seconds the node worked in ten minutes. A number or a line of text is nobody's to change and needs no copy
  const cost = new Map(), copyOf = (k, v) => {
    if (typeof v !== 'object' || v === null) return v; const t = performance.now(), c = structuredClone(v), ms = performance.now() - t;
    if (ms >= 0.3) { const f = k.replace(/[\d-]{4,}.*$/, '').slice(0, 24), x = cost.get(f) || { n: 0, ms: 0, most: 0 }; x.n++; x.ms += ms; x.most = Math.max(x.most, ms); cost.set(f, x); if (cost.size > 400) cost.delete(cost.keys().next().value); } return c;
  };
  const put = (k, v, ttl) => { const was = m.get(k), x = { v: copyOf(k, v), e: ttl ? now() + ttl * 1000 : 0, ...(was?.d || ghosts.has(k) ? { d: 1 } : {}), ...(was?.n ? { n: was.n, w: was.w } : {}) }; m.set(k, x); ghosts.delete(k); return x; };
  const leave = (k, x) => { m.delete(k); if (x.d && dirty.has(k)) ghosts.add(k); };
  const lineOf = (k, e, v) => JSON.stringify([k, e, v, ++seq]);
  const fd = () => (jfd ??= openSync(jfile, 'a'));
  // one thing at a time at the end of the journal: a writing of what changed, or the cutting after a copy
  let chain = Promise.resolve();
  const alone = (f) => { const p = chain.then(f); chain = p.catch(() => {}); return p; };

  async function append(h, lines) {
    const b = Buffer.from(`\n${lines.join('\n')}\n`); let at = 0;
    while (at < b.length) { const { bytesWritten } = await h.write(b, at, b.length - at, null); if (!bytesWritten) throw new Error('nothing was written'); at += bytesWritten; }
    return b.length;
  }
  // everything that changed, as lines at the end of the journal. all: also the large lists that were written a moment ago
  const writeOut = (all) => alone(async () => {
    if (!dirty.size || !mine()) return 0;
    const t0 = performance.now(), names = [...dirty]; let lines = [], size = 0, n = 0, h = null; held = new Set();
    const flushed = async () => { if (!lines.length) return; h ||= await openFile(jfile, 'a'); const b = await append(h, lines); jbytes += b; j.bytes += b; n += lines.length; lines = []; size = 0; };
    try {
      for (const k of names) {
        if (spent()) await breathe();
        if (!dirty.has(k)) continue; // written at once in the meantime
        const x = m.get(k), t = now();
        if (x && !all && x.n && Date.now() - x.w < c.bigMs) continue;
        dirty.delete(k); let line;
        if (!x || (x.e && x.e <= t)) { if (x) { m.delete(k); if (!x.d) continue; ghosts.add(k); } line = lineOf(k, GONE, null); }
        else { if (!x.d && x.e && x.e - t < minTtlMs) continue; try { line = lineOf(k, x.e, x.v); } catch { continue; } if (x.v === undefined) continue; x.d = 1; if (line.length > c.bigBytes) { x.n = line.length; x.w = Date.now(); } else if (x.n) { x.n = 0; x.w = 0; } }
        held.add(k); lines.push(line); size += line.length;
        if (size >= c.piece) await flushed();
      }
      await flushed(); if (h) await h.datasync(); for (const k of held) if (!dirty.has(k) && !m.has(k)) ghosts.delete(k);
    } catch (e) { for (const k of held) dirty.add(k); complain(e); throw e; }
    finally { held = new Set(); if (h) await h.close().catch(() => {}); }
    if (n) { const ms = Math.round(performance.now() - t0), d = new Date(now()).toISOString().slice(0, 10); j.writings++; j.lines += n; j.last = { ms, names: n }; if (j.day !== d) { j.day = d; j.slowest = 0; } j.slowest = Math.max(j.slowest, ms); }
    return n;
  });
  let writing = false;
  const turn = () => { if (writing || !dirty.size) return; writing = true; writeOut(false).catch(() => {}).finally(() => { writing = false; }); };

  // ---- the whole, written again: rarely, beside the old copy, and never faster than the node can spare
  let copying = null;
  const flushDir = async () => { let h; try { h = await openFile(dir, 'r'); await h.sync(); } catch { /* not every system flushes a folder */ } finally { await h?.close().catch(() => {}); } };
  function copy() {
    if (copying) return copying; if (!mine()) return Promise.resolve(0);
    copying = (async () => {
      const began = Date.now(), t = now(), tmp = `${file}.tmp`, fam = new Map();
      // everything the journal holds up to here is in memory, so the copy holds it, or something newer
      const from = await alone(async () => sizeOf(jfile));
      let lines = [], size = 0, n = 0, total = 0, since = 0; const h = await openFile(tmp, 'w');
      try {
        const out = async () => { if (!lines.length) return; const b = Buffer.from(`${lines.join('\n')}\n`); let at = 0; while (at < b.length) at += (await h.write(b, at, b.length - at, null)).bytesWritten; total += b.length; since += b.length; lines = []; size = 0; if (since >= c.flushBytes) { since = 0; await h.datasync(); } };
        for (const [k, x] of m) {
          if (spent()) { if (stopping) throw new Error('asked to stop: the copy before this one and the journal hold everything'); await new Promise((r) => setTimeout(r, c.restMs)); await breathe(); }
          if (x.e && x.e <= t) { leave(k, x); continue; }
          count(fam, k);
          if ((x.e && x.e - t < minTtlMs) || x.v === undefined || skip(k)) continue;
          let line; try { line = JSON.stringify([k, x.e, x.v]); } catch { continue; }
          // (since 3.252) from here a line of it may stand on the disk, also where the journal has none yet: a name set, copied and taken away within one
          // second left no word that it was gone, and it was back after the next start (found by the proof, once in some 200 kills)
          x.d = 1; lines.push(line); size += line.length; n++; if (size >= c.piece) await out();
        }
        await out(); await h.sync();
      } finally { await h.close(); }
      await writeOut(true);       // every change the copy may hold stands in the journal before the copy takes its place
      if (!mine()) throw new Error('another node writes this state'); await rename(tmp, file); await flushDir();
      await cut(from); await flushDir();
      copiedAt = Date.now(); families = Object.fromEntries(fam);
      lastSave = { at: new Date(t).toISOString(), names: n, ms: Date.now() - began, bytes: total };
      const d = lastSave.at.slice(0, 10); pace = pace && pace.day === d ? { day: d, saves: pace.saves + 1, slowest: Math.max(pace.slowest, lastSave.ms) } : { day: d, saves: 1, slowest: lastSave.ms };
      return n;
    })().catch((e) => { failedAt = Date.now(); if (!stopping) complain(e); try { unlinkSync(`${file}.tmp`); } catch {} return 0; }).finally(() => { copying = null; });
    return copying;
  }
  // the journal without its first `from` bytes: what came after the copy began, written beside it, flushed, then put in its place. The long
  // part while the node answers; what setNow added meanwhile in one last short step nothing can come between
  const cut = (from) => alone(async () => {
    const tmp = `${jfile}.tmp`, src = openSync(jfile, 'a+'); let out = null;
    try {
      const h = await openFile(tmp, 'w'); const buf = Buffer.allocUnsafe(1024 * 1024); let at = from, end = fstatSync(src).size;
      try { const r = await openFile(jfile, 'r'); try { while (at < end) { const { bytesRead } = await r.read(buf, 0, Math.min(buf.length, end - at), at); if (!bytesRead) break; let w = 0; while (w < bytesRead) w += (await h.write(buf, w, bytesRead - w, null)).bytesWritten; at += bytesRead; } } finally { await r.close(); } await h.sync(); } finally { await h.close(); }
      out = openSync(tmp, 'a'); end = fstatSync(src).size;
      while (at < end) { const n = readSync(src, buf, 0, Math.min(buf.length, end - at), at); if (!n) throw new Error('the journal could not be read to its end'); let w = 0; while (w < n) w += writeSync(out, buf, w, n - w); at += n; }
      fsyncSync(out); renameSync(tmp, jfile);
      if (jfd !== null) { try { closeSync(jfd); } catch {} } jfd = out; out = null; jbytes = at - from;
    } finally { closeSync(src); if (out !== null) closeSync(out); }
  });

  // ---- the clock: what ended goes, the names are counted by family, and a copy is made when one is due
  const count = (fam, k) => { const i = k.indexOf(':'), f = i < 0 ? k : k.slice(0, i); fam.set(f, (fam.get(f) || 0) + 1); };
  async function sweep() {
    const fam = new Map(), t = now();
    for (const [k, x] of m) { if (x.e && x.e <= t) { leave(k, x); continue; } count(fam, k); if (spent()) await breathe(); }
    families = Object.fromEntries(fam);
  }
  let sweeping = false;
  const minute = async () => {
    if (sweeping) return; sweeping = true;
    try { await sweep(); const t = Date.now(); if (!copying && !stopping && t - born > c.calmMs && t - failedAt > c.againMs && jbytes > 0 && (jbytes > c.copyBytes || t - copiedAt > c.copyMs)) await copy(); } finally { sweeping = false; }
  };
  const every = setInterval(turn, c.everyMs), slow = setInterval(() => { minute().catch(complain); }, c.sweepMs); every.unref?.(); slow.unref?.();

  return {
    async get(k) { const x = m.get(k); if (!x) return null; if (x.e && x.e < now()) { leave(k, x); return null; } return copyOf(k, x.v); },
    // the value itself and no copy, for whoever only reads and is done with it at once: a writing puts a new value in its place and never changes this one
    peek(k) { const x = m.get(k); return !x || (x.e && x.e < now()) ? null : x.v; },
    // what copying cost since somebody last asked, the dearest first (node/xray.mjs)
    copied() { const l = [...cost].sort((a, b) => b[1].ms - a[1].ms).slice(0, 20).map(([k, x]) => `${k} ${x.n} times, ${Math.round(x.ms)} ms, at most ${Math.round(x.most * 10) / 10}`); cost.clear(); return l; },
    async set(k, v, ttl) { mark(k, put(k, v, ttl)); },
    // at once: the name is on the disk when this returns (true), or the writing failed and says so (false; it is in memory, and goes with
    // the next second). A name that is in the hands of a writing at this moment is written once more after it: its place in the file
    // is then the last one as well, for a reader that knows no numbers
    setNow(k, v, ttl) {
      if (!mine()) return false; const x = put(k, v, ttl); let b; const t = now(), with_ = []; try {
        let more = ''; for (const d of new Set([...dirty, ...held])) { if (with_.length >= c.alongMost) break; if (d === k || !c.along.test(d)) continue; const y = m.get(d); if (!y || y.v === undefined || (y.e && y.e - t < minTtlMs)) continue; const l = lineOf(d, y.e, y.v); if (l.length > c.alongBytes) continue; more += `${l}\n`; with_.push([d, y]); }
        b = Buffer.from(`\n${more}${lineOf(k, x.e, x.v)}\n`); } catch { return false; }
      try { const f = fd(); let at = 0; while (at < b.length) at += writeSync(f, b, at, b.length - at); fsyncSync(f); x.d = 1; jbytes += b.length; atOnce++; for (const [d, y] of with_) { y.d = 1; if (!held.has(d)) dirty.delete(d); } if (held.has(k)) dirty.add(k); else dirty.delete(k); return true; } catch (e) { dirty.add(k); complain(e); return false; }
    },
    // taken away, also from the disk (its last line there says that it ended)
    async del(k) { const x = m.get(k); if (!x) return; m.delete(k); if (x.d) { ghosts.add(k); dirty.add(k); } else dirty.delete(k); },
    // the names that start with a prefix and have not ended: read only
    keys(prefix = '') { const t = now(), out = []; for (const [k, x] of m) if (k.startsWith(prefix) && !(x.e && x.e <= t)) out.push(k); return out; },
    ready,
    // everything that changed until now stands on the disk when this is done (the number of lines it took)
    async save() { await ready; return writeOut(true).catch(() => 0); },
    copy: async () => { await ready; return copy(); },
    // the last writing, for the moment the node is asked to stop; a copy under way is left alone, the files hold everything without it.
    // Only a small state that has no copy at all yet gets its first one here
    async close() { clearInterval(every); clearInterval(slow); await ready; if (!copying && !lastSave && m.size && m.size <= c.firstNames) await copy(); stopping = true; let n = 0; for (let i = 0; i < 5 && !fenced && (dirty.size || !i); i++) n += await writeOut(true).catch(() => 0); await copying?.catch(() => {}); if (jfd !== null) { try { fsyncSync(jfd); closeSync(jfd); } catch {} jfd = null; } return n; },
    state: () => ({ names: m.size, loaded, lastSave, waiting: dirty.size > 0 || held.size > 0, atOnce, families, loadMs, pace, ...(fenced ? { fenced } : {}), journal: { bytes: jbytes, writings: j.writings, lines: j.lines, written: j.bytes, last: j.last, slowest: j.slowest, copying: !!copying, torn } }),
  };
}
