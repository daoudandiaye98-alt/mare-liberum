// Mare Liberum · the index of words (since 3.248). A leaf: it imports nothing.
// Until 3.247 every search walked through all entries of the sea, 448,707 of them, in the one thread that answers everybody:
// 0.45 to 0.6 seconds a search, measured on 19 December 2026, and up to 150 searches a minute were let in (node/immune.mjs
// SEARCH_PACE). So a static page waited 1.4 seconds and /brain four to eleven. A search only counts a word of the question where a
// word of an entry begins with it (node/mem.mjs, weigh). This index answers that one question first: which entries hold a word
// that begins like this. Only those are weighed, with the same rule as before, so the answer is the same entry for entry.
//   key     the first four bytes of a word as one number (letters, digits, and every byte above 127 folded onto them): 37^4 keys.
//           A question word of four bytes or more is one key, a shorter one a run of neighbouring keys. Two words that begin alike
//           share a key: the index may name an entry too many, never one too few
//   rows    for each key the entries that hold it, ascending, as the distance to the one before (one byte each as a rule)
// It is made from the bytes of the index file itself in two walks, a few milliseconds at a time, so the node answers meanwhile;
// until it stands, a search walks through everything as before, in the same small steps.
const N1 = 37, N2 = N1 * N1, N3 = N2 * N1, KEYS = N3 * N1;
// 0 for a byte no word is made of, else 1 to 36: exactly the bytes node/mem.mjs calls alnum (0-9, a-z, above 127)
const CLS = new Uint8Array(256);
for (let c = 0; c < 256; c++) CLS[c] = c >= 97 && c <= 122 ? c - 96 : c >= 48 && c <= 57 ? c - 21 : c > 127 ? 1 + (c % 36) : 0;

// give the thread away for a moment: whoever waits is answered first. All work that is cut into steps shares one clock, so thirteen
// searches at once hold the thread as long as one does (with a clock each they held it thirteen steps in a row, 95 ms)
export const STEP_MS = 8;
let round = null, since = 0;
export const breathe = () => (round ||= new Promise((r) => setImmediate(() => { round = null; since = performance.now(); r(); })));
// (since 3.250) work nobody waits for: after each step the thread is free for twice as long as the step took. With breathe alone a node that had just started
// answered the brain in 1.2 seconds instead of 30 ms while it put its book together (tools/omega-load.mjs), since an answer takes many turns of the loop
export const slowly = () => new Promise((r) => { setTimeout(() => { since = performance.now(); r(); }, Math.max(1, Math.ceil((performance.now() - since) * 2))); });
export const spent = () => performance.now() - since >= STEP_MS;

// (since 3.252) how many entries hold a word, for how much the word says (node/mem.mjs, raritiesOf): "the" of the index stands in every second
// entry, "mountain" in forty. Kept as two tables of counters under two different hashes of the whole word; the smaller of the two is the
// number, never too small, too large only where two words share a place in both. 4 MB for any number of words
const HASHED = 1 << 19;
const h1 = (h, c) => Math.imul(h ^ c, 16777619) >>> 0, h2 = (h, c) => (Math.imul(h, 31) + c * 2654435761) >>> 0, spot1 = (h) => (h ^ (h >>> 15)) & (HASHED - 1), spot2 = (h) => (Math.imul(h ^ (h >>> 13), 1540483477) >>> 7) & (HASHED - 1);

// the run of keys a word of a question can stand under: [first, last], or null when it holds a byte no word is made of
export function keysOf(word) {
  const b = Buffer.from(String(word || ''), 'utf8'), n = Math.min(b.length, 4);
  if (!n) return null;
  for (let i = 0; i < b.length; i++) if (!CLS[b[i]]) return null;
  let k = 0; for (let i = 0; i < 4; i++) k = k * N1 + (i < n ? CLS[b[i]] : 0);
  return [k, n >= 4 ? k : k + [0, N3, N2, N1][n] - 1];
}

// buf: the bytes of the index file · n entries · from[i]..to(i): where the words of entry i stand in it
export function createWordIndex({ buf, n, from, to, small = 3000 }) {
  let off = null, rows = null, ms = null, many1 = null, many2 = null;
  // one walk over the words of entry i: each key once (last[k] is the entry that named it before)
  const keysAt = (i, last, each) => {
    const end = to(i); let was = 0;
    for (let p = from[i]; p < end; p++) {
      const c = CLS[buf[p]];
      if (c && !was) {
        let k = c * N3, x = p + 1 < end ? CLS[buf[p + 1]] : 0;
        if (x) { k += x * N2; x = p + 2 < end ? CLS[buf[p + 2]] : 0; if (x) { k += x * N1; x = p + 3 < end ? CLS[buf[p + 3]] : 0; k += x; } }
        if (last[k] !== i) { each(k, i - last[k]); last[k] = i; }
      }
      was = c;
    }
  };
  // the whole words of entry i, each counted once in each table (last1, last2: the entry that counted there before)
  const wordsAt = (i, m1, m2, last1, last2) => {
    const end = to(i);
    for (let p = from[i]; p < end;) {
      if (!CLS[buf[p]]) { p++; continue; }
      let a = 2166136261, b = 7; for (; p < end && CLS[buf[p]]; p++) { a = h1(a, buf[p]); b = h2(b, buf[p]); }
      const x = spot1(a), y = spot2(b); if (last1[x] !== i) { last1[x] = i; m1[x]++; } if (last2[y] !== i) { last2[y] = i; m2[y]++; }
    }
  };
  const bytesOf = (d) => (d < 128 ? 1 : d < 16384 ? 2 : d < 2097152 ? 3 : d < 268435456 ? 4 : 5);
  function* build() {
    const last = new Int32Array(KEYS).fill(-1), at = new Uint32Array(KEYS + 1);
    for (let i = 0; i < n; i++) { keysAt(i, last, (k, d) => { at[k + 1] += bytesOf(d); }); if (i % 64 === 63) yield; }
    for (let k = 0; k < KEYS; k++) at[k + 1] += at[k];
    yield;
    const out = new Uint8Array(at[KEYS]), w = at.slice(0, KEYS); last.fill(-1);
    for (let i = 0; i < n; i++) {
      keysAt(i, last, (k, d) => { let p = w[k], v = d; while (v > 127) { out[p++] = (v & 127) | 128; v = Math.floor(v / 128); } out[p++] = v; w[k] = p; });
      if (i % 64 === 63) yield;
    }
    const m1 = new Uint32Array(HASHED), m2 = new Uint32Array(HASHED), l1 = new Int32Array(HASHED).fill(-1), l2 = new Int32Array(HASHED).fill(-1);
    for (let i = 0; i < n; i++) { wordsAt(i, m1, m2, l1, l2); if (i % 64 === 63) yield; }
    many1 = m1; many2 = m2; off = at; rows = out;
  }
  const t0 = performance.now();
  const ready = (() => {
    const it = build();
    if (n <= small) { while (!it.next().done); ms = performance.now() - t0; return Promise.resolve(true); }
    return (async () => { for (;;) { await breathe(); let d; do d = it.next().done; while (!d && !spent()); if (d) break; } ms = performance.now() - t0; return true; })();
  })();
  // how many words of the question entry i can hold: a count for every entry, 0 for the ones that hold none. null: no answer
  // from here (the index is not made yet, or a word holds a byte no word is made of)
  function count(words) {
    if (!rows) return null;
    const runs = words.map(keysOf); if (runs.some((r) => !r)) return null;
    const cnt = new Uint8Array(n);
    for (const [a, b] of runs) {
      const seen = a === b ? null : new Uint8Array(n);
      for (let k = a; k <= b; k++) {
        let i = -1;
        for (let p = off[k], e = off[k + 1]; p < e;) { let v = 0, f = 1, c; do { c = rows[p++]; v += (c & 127) * f; f *= 128; } while (c > 127); i += v; if (!seen) cnt[i]++; else if (!seen[i]) { seen[i] = 1; cnt[i]++; } }
      }
    }
    return cnt;
  }
  // (since 3.252) in how many entries the whole word stands; null until the index is made
  function holds(word) {
    if (!many1) return null;
    const w = Buffer.from(String(word || ''), 'utf8'); let a = 2166136261, b = 7; for (const c of w) { if (!CLS[c]) return 0; a = h1(a, c); b = h2(b, c); }
    return w.length ? Math.min(many1[spot1(a)], many2[spot2(b)]) : 0;
  }
  // (since 3.252) the most an entry can hold of the question, each word with its share (they add up to 1): a share for every entry, 0 for the ones that
  // hold none. Every few milliseconds the thread is given away. null where count says null
  async function shares(words, share) {
    if (!rows) return null;
    const runs = words.map(keysOf); if (runs.some((r) => !r)) return null;
    const got = new Float32Array(n);
    for (let j = 0; j < runs.length; j++) {
      const [a, b] = runs[j], g = share[j], seen = a === b ? null : new Uint8Array(n);
      for (let k = a; k <= b; k++) {
        let i = -1, m = 0;
        for (let p = off[k], e = off[k + 1]; p < e;) { let v = 0, f = 1, c; do { c = rows[p++]; v += (c & 127) * f; f *= 128; } while (c > 127); i += v; if (!seen) got[i] += g; else if (!seen[i]) { seen[i] = 1; got[i] += g; } if ((++m & 8191) === 8191) while (spent()) await breathe(); }
      }
      while (spent()) await breathe();
    }
    return got;
  }
  return { ready, count, holds, shares, state: () => ({ ready: !!rows, entries: n, bytes: rows ? rows.byteLength + off.byteLength : 0, ms: ms === null ? null : Math.round(ms) }) };
}
