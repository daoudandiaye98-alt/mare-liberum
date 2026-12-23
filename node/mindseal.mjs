// Mare Liberum · a mind that only its key can read (since 3.250, order OMEGA-05). Until 3.249 a private memory lay in the store under the checksum of its
// key, but its notes lay there as they were written: who held the database or its backup could read all of them. Now the notes are sealed with a key
// that is made from the key of the mind itself (HKDF-SHA-256, then AES-256-GCM). The sea keeps only the checksum, so without the key of the mind nobody
// can open them, the operator included; a backup, a dump and a log hold nothing but noise.
//   where plain text is needed     while a call runs: reading, searching and adding happen in the memory of the node, with the key the call brought
//   what stays readable            that a mind exists under a checksum, when it was made, when it was last written, how many bytes it has
//   an older record                is read as before and sealed with the next note that is written to it
//   a node before 3.250            reads a sealed mind as an empty one and adds beside the seal; the next node joins both again, so a step back loses nothing
import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from 'node:crypto';

const keyFor = (key) => Buffer.from(hkdfSync('sha256', Buffer.from(String(key)), 'mare-mind', 'notes/1', 32));
export function seal(key, notes) { const iv = randomBytes(12), c = createCipheriv('aes-256-gcm', keyFor(key), iv); c.setAAD(Buffer.from('mare-mind/1')); const b = Buffer.concat([c.update(JSON.stringify(notes), 'utf8'), c.final()]); return `1.${iv.toString('base64url')}.${c.getAuthTag().toString('base64url')}.${b.toString('base64url')}`; }
export function open(key, sealed) { const [v, iv, tag, b] = String(sealed).split('.'); if (v !== '1') throw new Error('sealed in a form this node does not know'); const d = createDecipheriv('aes-256-gcm', keyFor(key), Buffer.from(iv, 'base64url')); d.setAAD(Buffer.from('mare-mind/1')); d.setAuthTag(Buffer.from(tag, 'base64url')); return JSON.parse(Buffer.concat([d.update(Buffer.from(b, 'base64url')), d.final()]).toString('utf8')); }
// the notes of a record, sealed or not; what an older node wrote beside the seal stands first
export const notesOf = (key, m) => { const plain = Array.isArray(m?.notes) ? m.notes : []; if (!m?.sealed) return plain; const own = open(key, m.sealed), have = new Set(own.map((n) => n.id)); return [...plain.filter((n) => !have.has(n.id)), ...own]; };
export const recordOf = (key, m, notes, at) => ({ at: m?.at || at, last: at, n: notes.length, notes: [], sealed: seal(key, notes) });
