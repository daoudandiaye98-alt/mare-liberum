#!/usr/bin/env node
// Mare Liberum without a network: what the open sea knows, in one signed file beside your agent. Nothing to install, nobody hears the question.
//   node mare.mjs ask "when does php 8.2 reach end of life"    the answer with its source and its day; exit 1 when it is not in the book
//   node mare.mjs has stripe.com | owner/repo | "a task"       is there anything about it in the sea at all (yes may be wrong once in 256, no never)
//   node mare.mjs get [mirror]                                 fetch or renew the book (any mirror will do: signature and checksums are checked here)
// As a module: import { load, ask, has } from './mare.mjs'. The files stand in MARE_HOME (~/.cache/mare-liberum). The first use fetches them.
// The key of the sea is taken from its own address once, over TLS, and kept; a mirror can hand on files, never a key.
import { createHash, createPublicKey, verify } from 'node:crypto';
import { gunzipSync } from 'node:zlib';
import { readFileSync, writeFileSync, renameSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { homedir } from 'node:os';

const SEA = process.env.MARE || 'https://mareliberum.dev', HOME = process.env.MARE_HOME || join(homedir(), '.cache', 'mare-liberum'), sha = (b) => createHash('sha256').update(b).digest('hex');
const jcs = (v) => (Array.isArray(v) ? `[${v.map(jcs).join(',')}]` : v && typeof v === 'object' ? `{${Object.keys(v).sort().map((k) => `${JSON.stringify(k)}:${jcs(v[k])}`).join(',')}}` : JSON.stringify(v));
const at = (f) => join(HOME, f), read = (f, enc) => { try { return readFileSync(at(f), enc); } catch { return null; } }, keep = (f, b) => { mkdirSync(HOME, { recursive: true }); writeFileSync(at(`${f}.new`), b); renameSync(at(`${f}.new`), at(f)); };
const fetchOf = async (u) => { const r = await fetch(u, { signal: AbortSignal.timeout(30_000), headers: { 'user-agent': 'mare-offline/1' } }); if (!r.ok) throw new Error(`${u}: ${r.status}`); return Buffer.from(await r.arrayBuffer()); };
const mapOf = (text) => new Map(text.split('\n').filter(Boolean).map((l) => [JSON.parse(l)[0], l]));

export function check(m, jwks) {
  const { signature: s, ...body } = m, k = jwks.keys.find((x) => x.kid === s?.kid); if (!s) throw new Error('the manifest carries no signature'); if (!k) throw new Error('signed with a key the sea does not name');
  if (!verify(null, Buffer.from(jcs(body)), createPublicKey({ key: { kty: k.kty, crv: k.crv, x: k.x }, format: 'jwk' }), Buffer.from(s.value, 'base64url'))) throw new Error('the signature does not hold: do not use these files'); return m;
}
// fetch what is new: yesterday's book gets only the difference; every byte is held against the signed manifest before it is kept
export async function get(from = SEA) {
  const m = JSON.parse(await fetchOf(`${from}/offline/manifest.json`)); let keys = read('jwks.json'); if (!keys || !JSON.parse(keys).keys.some((k) => k.kid === m.signature?.kid)) { keys = await fetchOf(`${SEA}/.well-known/jwks.json`); } check(m, JSON.parse(keys));
  const was = read('manifest.json') && JSON.parse(read('manifest.json')); if (was && was.at > m.at) throw new Error(`older than the book you have (${was.at})`);
  const old = read('book.jsonl', 'utf8'), had = old && sha(old); let book = had === m.book.sha256 ? old : null, bytes = 0;
  if (!book && had && m.delta?.from === had) try { const z = await fetchOf(`${from}/offline/${m.delta.file}`), d = JSON.parse(gunzipSync(z)), A = mapOf(old); d.drop.forEach((id) => A.delete(id)); d.set.forEach((l) => A.set(JSON.parse(l)[0], l)); const b = `${[...A].sort(([x], [y]) => (x < y ? -1 : 1)).map(([, l]) => l).join('\n')}\n`; if (sha(b) === m.book.sha256) { book = b; bytes = z.length; } } catch { /* then the whole book */ }
  if (!book) { const z = await fetchOf(`${from}/offline/${m.book.file}`); book = gunzipSync(z, { maxOutputLength: 64e6 }).toString('utf8'); bytes = z.length; if (sha(book) !== m.book.sha256) throw new Error('the book is not the one the manifest names'); }
  let f = read('filter.bin'); if (!f || sha(f) !== m.filter.sha256) { f = await fetchOf(`${from}/offline/${m.filter.file}`); bytes += f.length; if (sha(f) !== m.filter.sha256) throw new Error('the filter is not the one the manifest names'); }
  keep('jwks.json', keys); keep('book.jsonl', book); keep('filter.bin', f); keep('manifest.json', JSON.stringify(m)); return { at: m.at, answers: m.book.answers, ways: m.book.ways, bytes };
}

// ---------------------------------------------------------------- the book in memory: names → rows, wordings by class
export function openBook(text) {
  const all = new Map(text.split('\n').filter(Boolean).map((l) => { const v = JSON.parse(l); return [v[0], v]; })), head = all.get('#')[1], small = new Set(head.small), mark = new RegExp(`[${head.marks}]`, 'g'), lead = new Map(), whole = new Map();
  const words = (t) => [...new Set((String(t).replace(mark, ' ').replace(/[A-Z]/g, (c) => c.toLowerCase()).match(/[a-z0-9+#.\u0080-\u{10ffff}]+/gu) || []).map((w) => w.replace(/^\.+|\.+$/g, '').replace(/([a-z0-9]{4})s+$/, '$1')).filter((w) => w && !small.has(w)))];
  for (const [id, v] of all) if (!/^(?:#$|a:|n:)/.test(id)) { const names = typeof v[2] === 'string' ? all.get(v[2])[1] : v[2] || {}; for (const [l, list] of Object.entries(names)) for (const n of list) { const w = n.split(' '), k = w[0]; (lead.get(k) || lead.set(k, []).get(k)).push([w, l, v]); } for (const t of v[9]?.texts || []) { const k = t.split(' ').sort().join(' '); (whole.get(k) || whole.set(k, []).get(k)).push(v); } }
  // a row fits when a name of it, a phrase of its kind and, where it has one, its year are exactly the words of the question
  const fits = (W, [name, l, v]) => { const left = W.size; if (name.length > left || !name.every((x) => W.has(x))) return false; const own = new Set(name), by = all.get(`a:${v[1]}`)[1]; for (const t of v[3] || ['']) { if (t && !W.has(t)) continue; const base = t ? new Set([...own, t]) : own; for (const [pl, list] of Object.entries(by)) if (l === '*' || l === pl) for (const p of list) { const w = p ? p.split(' ') : []; let n = base.size, ok = true; for (const x of w) { if (!W.has(x)) { ok = false; break; } if (!base.has(x)) n++; } if (ok && n === left) return true; } } return false; };
  const show = (v) => { const [id, , , , task, answer, address, field, src, more] = v, until = more?.until || head.until[src] || null, s = head.sources[src]; return { id, hit: more?.also?.some((x) => !x.note) ? 'conflicting' : !answer ? 'way' : until && until <= new Date().toISOString().slice(0, 10) ? 'stale' : 'exact_hit', task, answer: answer || null, ...(more?.also ? { also: more.also.map((x) => ({ says: x.a, by: head.sources[x.src]?.by, ...(x.note ? { note: x.note } : {}) })) } : {}), address, field: field || null, read_on: s?.at.slice(0, 10) || null, good_until: until, source: s ? { by: s.by, uri: s.uri, sha256: s.hash.slice(7), licence: s.licence } : null }; };
  return { head, size: all.size, words, ask(q) {
    const W = new Set(words(q)); if (!W.size || W.size > 14) return null; const hit = new Map(); for (const w of W) for (const c of lead.get(w) || []) if (!hit.has(c[2][0]) && fits(W, c)) hit.set(c[2][0], c[2]); for (const v of whole.get([...W].sort().join(' ')) || []) hit.set(v[0], v);
    const rows = [...hit.values()]; if (!rows.length) return null; if (rows.length === 1) return show(rows[0]); if (rows.some((v) => v[5])) return null; const [a, ...b] = rows.sort((x, y) => (x[9]?.nth ?? 9) - (y[9]?.nth ?? 9)); return { ...show(a), or: b.map((v) => ({ task: v[4], address: v[6], field: v[7] || null })) };
  } };
}
const mix = (h) => { h = Math.imul(h ^ (h >>> 16), 0x85ebca6b); h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35); return (h ^ (h >>> 16)) >>> 0; };
export function inFilter(f, item) { const d = createHash('sha256').update(item).digest(), seed = f.readUInt32BE(4), len = f.readUInt32BE(8), count = f.readUInt32BE(12), m = (i) => mix(d.readUInt32BE(i * 4) ^ seed), a = Math.floor((m(0) / 4294967296) * count * len); return (f[20 + a] ^ f[20 + ((a + len) ^ (m(1) & (len - 1)))] ^ f[20 + ((a + 2 * len) ^ (m(2) & (len - 1)))]) === (m(3) & 255); }

let B = null;
export async function load({ renewDays = 7 } = {}) { if (B) return B; const m = read('manifest.json') && JSON.parse(read('manifest.json')); if (!m || Date.now() - Date.parse(m.at) > renewDays * 864e5) await get().catch((e) => { if (!m) throw e; }); return (B = openBook(read('book.jsonl', 'utf8'))); }
export const ask = async (q) => (await load()).ask(q);
export async function has(x) { const b = await load(), s = String(x).trim(), item = /^(?:https?:\/\/)?(?:www\.)?([a-z0-9-]+(?:\.[a-z0-9-]+)+)(?:\/\S*)?$/i.exec(s)?.[1], f = read('filter.bin'); if (!f?.readUInt32BE(16)) throw new Error('this book came without a filter'); return inFilter(f, /^[\w.-]+\/[\w.-]+$/.test(s) && !/^https?:/.test(s) ? `repo:${s.toLowerCase()}` : item ? `host:${item.toLowerCase()}` : `task:${b.words(s).sort((p, q) => Buffer.compare(Buffer.from(p), Buffer.from(q))).join(' ')}`); }

if (process.argv[1]?.endsWith('mare.mjs')) {
  const [verb, ...rest] = process.argv.slice(2), text = rest.join(' '); let code = 0;
  try {
    if (verb === 'get') console.log(JSON.stringify(await get(rest[0] || SEA)));
    else if (verb === 'ask' && text) { const a = await ask(text); console.log(a ? JSON.stringify(a) : 'not in the book: search yourself'); code = a ? 0 : 1; }
    else if (verb === 'has' && text) { const y = await has(text); console.log(y ? `the sea knows something: ${SEA}/brain?q=${encodeURIComponent(text)}&fmt=compact` : 'nothing in the sea: do not ask it'); code = y ? 0 : 1; }
    else { console.log('node mare.mjs ask "<question>" | has <host, owner/repo or task> | get [mirror]'); code = 2; }
  } catch (e) { console.error(String(e?.message || e)); code = 3; }
  process.exitCode = code;
}
