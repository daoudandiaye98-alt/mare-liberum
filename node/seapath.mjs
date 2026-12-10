// Mare Liberum · pathways laid by the sea (since 3.187)
// A pathway of the brain is a place that answered a task. Agents lay them by walking (3,239 on 10 Dec 2026). The sea also knows
// a place for every address of its open index that has a page of its own (the rule of mare_pages: an endpoint, enough words, not
// a thin lake unless paid or proven by its domain): what the address says it does is the task, the address is the place. Those
// are pathways too, laid by the sea and said so, each one a pathway/1 document at /pathways/<id>.json with the status proposed
// (no agent has reported on it). Nothing about them is made up: the task is the entry's own description, the place its own
// address, the day the day the index was drawn. They do not stand in the brain's own lists and never outrank what agents walked;
// the first agent who walks one with its task lays the brain's own path, and its reports make it strong or weak.
//   seaPathId  a stable id of 14 hex digits for an entry of the index (FNV-1a, two 28-bit halves)
//   seaPlace   an entry of the index → the place the pathway/1 view takes (laidBy 'sea'), or null
//   seaPaths   the ids of all pathways the sea laid, made once from the pages of the index, and one of them by its id
// It imports nothing of the sea; the index comes in as a function.

export const SEA_PATHS = Object.freeze({ chunk: 50_000, max: 2_000_000, words: 120 });

const fnv = (s, h) => { for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h >>> 0; };
export function seaPathId(entryId) {
  const s = String(entryId || ''); if (!s) return null;
  const a = fnv(s, 0x811c9dc5) & 0x0fffffff, b = fnv(`${s}\u0001sea`, 0x050c5d1f) & 0x0fffffff;
  return a.toString(16).padStart(7, '0') + b.toString(16).padStart(7, '0');
}

const https = (u) => { try { const x = new URL(String(u || '')); return x.protocol === 'https:' && /^[a-z0-9.-]+\.[a-z]{2,}$/i.test(x.hostname) ? x.href : null; } catch { return null; } };
const plain = (s, max) => String(s ?? '').replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);

// the place of one entry: its own https address (or its first https endpoint), else its page on the sea; the task is what the
// entry says it does, in its own words (cut at a word), with its kind in front when the words do not say it
export function seaPlace(e, { base = '', at = null } = {}) {
  if (!e || typeof e !== 'object') return null;
  const id = String(e.identifier || e.id || ''), pid = seaPathId(id); if (!pid) return null;
  const md = e.metadata || {}, eps = Array.isArray(md.endpoints) ? md.endpoints : [];
  const page = base && /^https:\/\//.test(base) ? `${base.replace(/\/+$/, '')}/e/${encodeURIComponent(id)}` : null;
  const to = https(e.url) || eps.map((x) => https(typeof x === 'string' ? x : x?.url)).find(Boolean) || page;
  const title = plain(e.displayName || e.display_name, 140), said = plain(e.description, 400);
  if (!to || !title) return null;
  const kind = String(md.kind || e.kind || 'place').toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 40) || 'place';
  const KIND_WORDS = { mcp: 'MCP server', a2a: 'A2A agent', agent: 'agent', api: 'API', x402: 'paid API (x402)', merchant: 'store', skill: 'agent skill' };
  const lead = KIND_WORDS[kind] && !new RegExp(KIND_WORDS[kind].split(' ')[0], 'i').test(said) ? `${KIND_WORDS[kind]}: ` : '';
  // an entry that says little of itself: its kind and its name are the task
  let task = said.length >= 12 ? `${lead}${said}` : `${KIND_WORDS[kind] || kind}: ${title}`; if (task.length > SEA_PATHS.words) task = task.slice(0, SEA_PATHS.words).replace(/\s+\S*$/, '');
  const day = /^\d{4}-\d{2}-\d{2}T/.test(String(at || '')) ? at : (/^\d{4}-\d{2}-\d{2}T/.test(String(e.updatedAt || '')) ? e.updatedAt : null);
  if (!day) return null;
  return { id: pid, to, task, title, kind: kind === 'place' ? 'place' : `index-${kind}`.slice(0, 40), at: day, last: day, laidBy: 'sea', entry: id, page: page || undefined };
}

// all pathways the sea laid: the ids of the pages of the index, made once per drawn index (pages(offset, limit) → ids), and the
// entry of one by its pathway id; a count without the map, for the brain's numbers
export function seaPaths({ pages, count, builtAt = () => null } = {}) {
  let map = null, mapAt = null, making = null;
  const make = async () => {
    const m = new Map();
    for (let off = 0; off < SEA_PATHS.max; off += SEA_PATHS.chunk) {
      const ids = (await pages(off, SEA_PATHS.chunk)) || []; for (const id of ids) { const p = seaPathId(id); if (p && !m.has(p)) m.set(p, id); }
      if (ids.length < SEA_PATHS.chunk) break;
    }
    map = m; mapAt = builtAt(); return m;
  };
  const ready = async () => { if (map && mapAt === builtAt()) return map; making ||= make().finally(() => { making = null; }); return making; };
  return {
    async count() { return Number(await count()) || 0; },
    async entryOf(pid) { if (!/^[0-9a-f]{14}$/.test(String(pid || ''))) return null; return (await ready()).get(pid) || null; },
    async size() { return (await ready()).size; },
  };
}
