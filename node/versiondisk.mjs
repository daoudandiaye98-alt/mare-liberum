// Mare Liberum · the versions of pages, across a restart (since 3.250, OMEGA-14). A leaf: node built-ins only.
// since= compares a page with the version an agent holds. Those versions lay in memory, so every release of the sea made the next reading a whole page
// again. Now each lies on the disk of the node as well, for VDISK.days days and VDISK.bytes in all, the ones not asked for longest go first.
// Only public pages come here, read through /r/, and still the node keeps them so that it cannot read them by itself: a file is named by a hash of address
// and tag and sealed with a key made of both, and the tag is known to whoever read the page (and for a day to the memory of the node). Whoever copies the
// disk sees neither which pages were read nor what stood there. Written behind the answer, one after the other; a disk that is full or slow costs nothing.
import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';
import { mkdirSync, readdirSync, readFileSync, statSync, rmSync, renameSync, utimesSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import { deflateRawSync, inflateRawSync } from 'node:zlib';
import { join } from 'node:path';
export const VDISK = Object.freeze({ days: 7, bytes: 64 * 1024 * 1024, files: 20_000, one: 2 * 1024 * 1024, waiting: 200, touchMs: 3600_000 });
const DAY = 86_400_000, h = (s) => createHash('sha256').update(s), NAME = /^[0-9a-f]{40}$/;
export function versionDisk(dir, { now = () => Date.now(), max = VDISK, log = () => {} } = {}) {
  const nameOf = (key, tag) => h(`mare-version-name|${key}|${tag}`).digest('hex').slice(0, 40), keyOf = (key, tag) => h(`mare-version-key|${key}|${tag}`).digest(), files = new Map(); let bytes = 0, chain = Promise.resolve(), waiting = 0, broken = 0;
  const gone = (n) => { const f = files.get(n); if (!f) return; files.delete(n); bytes -= f.size; try { rmSync(join(dir, n), { force: true }); } catch {} };
  const trim = () => { const t = now(); for (const [n, f] of files) { if (t - f.at <= max.days * DAY && bytes <= max.bytes && files.size <= max.files) break; gone(n); } };
  // what lies there from before, oldest first; a file that is none of ours, or half written, goes
  try { mkdirSync(dir, { recursive: true, mode: 0o700 }); const l = []; for (const n of readdirSync(dir)) { if (!NAME.test(n)) { if (/^[0-9a-f]{40}\.new$/.test(n)) rmSync(join(dir, n), { force: true }); continue; } const s = statSync(join(dir, n)); l.push([n, { at: s.mtimeMs, size: s.size }]); } for (const [n, f] of l.sort((a, b) => a[1].at - b[1].at)) { files.set(n, f); bytes += f.size; } trim(); } catch (e) { broken++; log('mare_versions', e?.code || 'not readable'); }
  const touch = (n) => { const f = files.get(n), t = now(); files.delete(n); files.set(n, f); if (t - f.at > max.touchMs) { f.at = t; try { utimesSync(join(dir, n), t / 1000, t / 1000); } catch {} } };
  return {
    put(key, tag, text) {
      const n = nameOf(key, tag); if (files.has(n)) { touch(n); return; } if (waiting >= max.waiting || text.length > max.one) return; waiting++;
      chain = chain.then(async () => { const iv = randomBytes(12), c = createCipheriv('aes-256-gcm', keyOf(key, tag), iv), body = Buffer.concat([c.update(deflateRawSync(Buffer.from(text, 'utf8'))), c.final()]), b = Buffer.concat([iv, c.getAuthTag(), body]); await writeFile(join(dir, `${n}.new`), b, { mode: 0o600 }); renameSync(join(dir, `${n}.new`), join(dir, n)); if (!files.has(n)) { files.set(n, { at: now(), size: b.length }); bytes += b.length; } trim(); }).catch((e) => { if (!broken++) log('mare_versions', e?.code || 'not written'); }).finally(() => { waiting--; });
    },
    get(key, tag) { trim(); const n = nameOf(key, tag); if (!files.has(n)) return null; try { const b = readFileSync(join(dir, n)), d = createDecipheriv('aes-256-gcm', keyOf(key, tag), b.subarray(0, 12)); d.setAuthTag(b.subarray(12, 28)); const t = inflateRawSync(Buffer.concat([d.update(b.subarray(28)), d.final()]), { maxOutputLength: max.one * 4 }).toString('utf8'); touch(n); return t; } catch { gone(n); return null; } },
    settled: () => chain, stats: () => { trim(); return { files: files.size, bytes, days: max.days, maxBytes: max.bytes }; },
  };
}
