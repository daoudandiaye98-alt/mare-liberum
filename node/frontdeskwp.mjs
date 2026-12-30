// Mare Liberum · the front desk (node/frontdesk.mjs) as a plugin for WordPress: clients/wordpress/, packed as the archive WordPress takes under "Upload plugin" (since 29 December 2026).
// Two files, the same bytes at every call: one PHP file (one button, one script in the pages, a new reading after every publication) and the readme in the form of wordpress.org.
import { readFileSync } from 'node:fs';
import { deflateRawSync } from 'node:zlib';

export const WPDESK = Object.freeze({ path: '/frontdesk/wordpress.zip', name: 'mare-liberum-front-desk', dir: 'wordpress', files: ['mare-liberum-front-desk.php', 'readme.txt'], sea: 'https://mareliberum.dev' });
// (since 30 December 2026) and the picture texts (node/altsite.mjs) for the media library: clients/wordpress-alt/
export const WPALT = Object.freeze({ path: '/alt/wordpress.zip', name: 'mare-liberum-alt-text', dir: 'wordpress-alt', files: ['mare-liberum-alt-text.php', 'readme.txt'], sea: WPDESK.sea });
const TABLE = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
export const crc32 = (b) => { let c = 0xffffffff; for (const x of b) c = TABLE[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
// a zip archive of a few files ([name, bytes]), every one of them dated alike, so that the same files give the same archive
export function zipOf(files, [y, m, d] = [2026, 12, 29]) {
  const date = ((y - 1980) << 9) | (m << 5) | d, parts = [], list = []; let at = 0;
  for (const [name, bytes] of files) {
    const n = Buffer.from(name, 'utf8'), raw = Buffer.from(bytes), z = deflateRawSync(raw, { level: 9 }), h = Buffer.alloc(30), c = Buffer.alloc(46), sum = crc32(raw);
    h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(0x0800, 6); h.writeUInt16LE(8, 8); h.writeUInt16LE(0, 10); h.writeUInt16LE(date, 12); h.writeUInt32LE(sum, 14); h.writeUInt32LE(z.length, 18); h.writeUInt32LE(raw.length, 22); h.writeUInt16LE(n.length, 26);
    c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(0x0314, 4); h.copy(c, 6, 4, 30); c.writeUInt32LE((0o100644 << 16) >>> 0, 38); c.writeUInt32LE(at, 42); parts.push(h, n, z); list.push(c, n); at += h.length + n.length + z.length;
  }
  const dir = Buffer.concat(list), e = Buffer.alloc(22); e.writeUInt32LE(0x06054b50, 0); e.writeUInt16LE(files.length, 8); e.writeUInt16LE(files.length, 10); e.writeUInt32LE(dir.length, 12); e.writeUInt32LE(at, 16); return Buffer.concat([...parts, dir, e]);
}
const made = new Map();
// the plugin of this node: it speaks to the address it was fetched from. null when the files are not beside the node
export function wpPlugin(base = WPDESK.sea, which = WPDESK) {
  const b = String(base).replace(/\/+$/, ''), key = `${which.name} ${b}`; if (made.has(key)) return made.get(key); if (made.size > 20) made.clear(); let z = null;
  try { z = zipOf(which.files.map((f) => [`${which.name}/${f}`, readFileSync(new URL(`../clients/${which.dir}/${f}`, import.meta.url), 'utf8').replaceAll(which.sea, b)])); } catch { return null; } made.set(key, z); return z;
}
