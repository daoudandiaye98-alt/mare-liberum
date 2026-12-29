// Mare Liberum · the ark (since 3.272): once a night the whole long memory of the sea is written to the disk of its own server
// What agents entrusted to the sea (22,763 names on 28 December 2026: the pathways of the brain, private minds, harbours, residents) stood in one database of another company, on a plan
// without backups, and those names are left out of the node's copy on disk (serve.mjs). Had that database been lost, nothing could have brought them back. Now:
//   run     every name, page by page in the order of the names, as lines of JSON, packed; written beside and moved into place only when it is whole
//   keep    the last ARK.keep that are whole. One that holds less than half of the one before takes nobody's place: a memory that was emptied must not empty its copies too
//   bring   tools/ark.mjs puts back what is missing and leaves alone what is there
// The server is copied by its host every day, so the ark lies in two places. It holds what the database holds and as the database holds it: private minds are sealed with a key the sea never kept
// (node/mindseal.mjs). What somebody deletes is gone from the last ark after ARK.keep nights. A leaf: what it needs is handed in. /durable.json says when it last ran.
import { createGzip, createGunzip } from 'node:zlib';
import { createHash } from 'node:crypto';
import { createReadStream, createWriteStream, existsSync, mkdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { pipeline } from 'node:stream/promises';
import { Readable } from 'node:stream';
import { join } from 'node:path';

export const ARK = Object.freeze({ hour: 3, tz: 'Europe/Berlin', keep: 3, page: 400, breathMs: 40, againMs: 3600e3, least: 0.5, most: 2_000_000, put: 80 });
const clockOf = (ms) => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: ARK.tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(ms)).map((x) => [x.type, x.value])); return { day: `${p.year}-${p.month}-${p.day}`, hour: Number(p.hour) }; };

// dump(after, n): up to n rows { k, v, at, exp } whose name comes after `after`, in the order of the names
export function createArk({ dir, dump, now = () => Date.now(), log = () => {}, sleep = (ms) => new Promise((r) => { setTimeout(r, ms); }) }) {
  const file = join(dir, 'ark.json'); let S = { kept: [], trouble: null }, running = null, tried = -Infinity; try { if (existsSync(file)) S = { kept: [], trouble: null, ...JSON.parse(readFileSync(file, 'utf8')) }; } catch { /* made anew */ }
  const save = () => { writeFileSync(`${file}.new`, JSON.stringify(S), { mode: 0o600 }); renameSync(`${file}.new`, file); };
  async function whole() {
    mkdirSync(dir, { recursive: true, mode: 0o700 }); const { day } = clockOf(now()), name = `memory-${day}.ndjson.gz`, at = join(dir, name), sum = createHash('sha256'); let rows = 0;
    async function* lines() { let after = ''; for (;;) { const r = await dump(after, ARK.page); if (!Array.isArray(r)) throw new Error('the database gave no list'); if (r.length) { const t = `${r.map((x) => JSON.stringify({ k: x.k, v: x.v, at: x.at, ...(x.exp ? { exp: x.exp } : {}) })).join('\n')}\n`; rows += r.length; sum.update(t); yield t; } if (r.length < ARK.page) return; if (r.at(-1).k === after || rows > ARK.most) throw new Error('the database gives the same names again'); after = r.at(-1).k; await sleep(ARK.breathMs); } }
    try { await pipeline(Readable.from(lines()), createGzip({ level: 6 }), createWriteStream(`${at}.new`, { mode: 0o600 })); if (!rows) throw new Error('the database gave nothing'); } catch (e) { rmSync(`${at}.new`, { force: true }); throw e; }
    const last = S.kept[0]; if (last && rows < last.rows * ARK.least) { renameSync(`${at}.new`, join(dir, 'smaller.ndjson.gz')); throw new Error(`${rows} names instead of ${last.rows}: the older copies stay as they are, this one lies beside them`); }
    renameSync(`${at}.new`, at); const one = { file: name, at: new Date(now()).toISOString(), rows, bytes: statSync(at).size, sha256: sum.digest('hex') }, all = [one, ...S.kept.filter((x) => x.file !== name)]; for (const x of all.slice(ARK.keep)) rmSync(join(dir, x.file), { force: true }); S = { kept: all.slice(0, ARK.keep), trouble: null }; save(); return one;
  }
  const run = () => (running ||= whole().catch((e) => { S.trouble = { at: new Date(now()).toISOString(), why: String(e?.message || e).slice(0, 200) }; try { save(); } catch { /* the disk is full or gone */ } log('mare_ark', S.trouble.why); return null; }).finally(() => { running = null; }));
  const due = () => { const c = clockOf(now()); return !running && now() - tried >= ARK.againMs && (!S.kept[0] || (c.hour >= ARK.hour && clockOf(Date.parse(S.kept[0].at)).day !== c.day)); };
  // called with every tide: nothing to do most of the time, and nobody waits for it
  return { run, due, beat() { if (!due()) return null; tried = now(); return run(); }, state: () => ({ what: 'the whole long memory, copied once a night to the disk of this server', last: S.kept[0] ? { at: S.kept[0].at, names: S.kept[0].rows, bytes: S.kept[0].bytes } : null, kept: S.kept.length, trouble: S.trouble || undefined }) };
}

// ------------------------------------------------------------------ out of the ark
export async function* rowsOf(path) { const r = createInterface({ input: createReadStream(path).pipe(createGunzip()), crlfDelay: Infinity }); for await (const l of r) if (l) yield JSON.parse(l); }
// store: { get(names) → { name: value }, put([{ k, v, ttl }]) } (node/durable.mjs). Only names that are missing go back, all of them with over
export async function bring(path, store, { over = false, only = '', now = () => Date.now(), dry = false } = {}) {
  const n = { read: 0, there: 0, ended: 0, back: 0 }; let part = []; const flush = async () => { if (!part.length) return; const have = over ? {} : await store.get(part.map((x) => x.k)), miss = part.filter((x) => !(x.k in have)); n.there += part.length - miss.length; if (miss.length && !dry) await store.put(miss); n.back += miss.length; part = []; };
  for await (const x of rowsOf(path)) { n.read++; if (only && !x.k.startsWith(only)) continue; const ttl = x.exp ? Math.floor((Date.parse(x.exp) - now()) / 1000) : null; if (ttl !== null && ttl <= 0) { n.ended++; continue; } part.push({ k: x.k, v: x.v, ttl }); if (part.length >= ARK.put) await flush(); } await flush(); return n;
}
