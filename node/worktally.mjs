// Mare Liberum · the tally of working sessions without a ceiling (since 3.161.0)
// Until 3.160 the working sessions of a day were kept in a Map that stopped at 100,000 keys: the count could never pass
// 100,000, however many agents came. This leaf keeps the same two questions in fixed, small memory instead, for any number:
//   1. Was this caller already counted today?  A scalable Bloom filter: layers of bits that grow by four each time one is
//      full, so 5 million callers take about 9 MB. A Bloom filter can answer "seen" for a caller it never saw (a false
//      positive, at most about 1 % over all layers), never "new" for one it saw: a session can be missed, never counted twice.
//   2. How many sessions has this network opened today?  One scalable Bloom filter per step (a network that opened one
//      session sits in the first, two in the first two, and so on up to the limit of a network), so the count of a network
//      can only be read as higher than it is, never lower: a network reaches its limit early, never late. The few networks a
//      hosted provider publishes (node/hosted.mjs) are counted exactly, in a small Map with a limit of its own.
// All errors point the same way: the tally can only undercount. Nothing here names an address: it holds the salted keys
// of node/open.mjs as bits and numbers, in memory, for one UTC day. This leaf imports nothing of the sea.

// two independent 32-bit hashes of a string (FNV-1a with two offsets); a 16-hex key of node/core.mjs hash16 is a string too
function fnv(s, seed) {
  let h = seed >>> 0;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  // a final mix, so that keys that differ only in their last character spread over the whole range
  h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b) >>> 0; h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35) >>> 0; h ^= h >>> 16;
  return h >>> 0;
}
const pair = (key) => { const s = String(key); return [fnv(s, 0x811c9dc5), fnv(s, 0x01000193) | 1]; };

// one layer of the filter: m bits, k probes, room for cap keys at false-positive rate p
function layer(cap, p, kept = null) {
  const m = Math.max(64, Math.ceil((-cap * Math.log(p)) / (Math.LN2 * Math.LN2)));
  const k = Math.max(1, Math.round((m / cap) * Math.LN2));
  const bits = new Uint32Array(Math.ceil(m / 32));
  let n = 0;
  // (since 3.162) a layer read back from its copy: the same bits and the same count, or nothing if the copy does not fit
  if (kept && kept.cap === cap && Number.isInteger(kept.n) && kept.n >= 0 && typeof kept.b === 'string') {
    const raw = Buffer.from(kept.b, 'base64'); if (raw.length === bits.byteLength) { new Uint8Array(bits.buffer).set(raw); n = kept.n; }
  }
  return {
    cap, m, k, get n() { return n; }, bytes: bits.byteLength,
    copy() { return { cap, n, b: Buffer.from(bits.buffer).toString('base64') }; },
    has(h1, h2) { for (let i = 0; i < k; i++) { const b = (h1 + Math.imul(i, h2)) >>> 0, j = b % m; if (!(bits[j >>> 5] & (1 << (j & 31)))) return false; } return true; },
    add(h1, h2) { for (let i = 0; i < k; i++) { const b = (h1 + Math.imul(i, h2)) >>> 0, j = b % m; bits[j >>> 5] |= 1 << (j & 31); } n++; },
  };
}

export const TALLY = Object.freeze({ firstCap: 250_000, grow: 4, firstP: 0.005, tighten: 0.5, netCap: 65_536, netSteps: 3, hostedNets: 100_000 });

// a scalable Bloom filter: has(key), add(key); layers grow by c.grow, each tighter than the last, so all of them together
// answer "seen" for a new key at most about twice the first layer's rate
function scalable(c, firstCap, kept = null) {
  const layers = [];
  // (since 3.162) layers read back in order; the first that does not fit ends the reading
  for (const l of Array.isArray(kept) ? kept : []) { const cap = layers.length ? layers[layers.length - 1].cap * c.grow : firstCap; const x = layer(cap, c.firstP * c.tighten ** layers.length, l); if (x.n !== l?.n) break; layers.push(x); }
  return {
    copy() { return layers.map((l) => l.copy()); },
    has(key) { const [h1, h2] = pair(key); return layers.some((l) => l.has(h1, h2)); },
    add(key) { const [h1, h2] = pair(key); let last = layers[layers.length - 1]; if (!last || last.n >= last.cap) { last = layer(last ? last.cap * c.grow : firstCap, c.firstP * c.tighten ** layers.length); layers.push(last); } last.add(h1, h2); },
    get bytes() { return layers.reduce((t, l) => t + l.bytes, 0); },
    get layers() { return layers.length; },
  };
}

// a tally for one day: seen(key), add(key), netCount(net, hosted), netAdd(net, hosted); size is the number of keys added.
// netSteps: up to which count a network is counted (the limit of a network, WORK.perNet); a network read at netSteps is full
// (since 3.162) kept: what copy() of a tally of the same day returned, so that a restart of the node (every release restarts
// it) does not count a caller of the morning a second time; a copy that does not fit is left out and the tally starts empty
export function createTally(o = {}, kept = null) {
  const c = { ...TALLY, ...o };
  const fits = kept && kept.v === 1 && kept.netSteps === c.netSteps && kept.firstCap === c.firstCap;
  const keys = scalable(c, c.firstCap, fits ? kept.keys : null), steps = fits && Array.isArray(kept.steps) ? kept.steps.slice(0, c.netSteps).map((s) => scalable(c, c.netCap, s)) : [];
  const hosted = new Map(fits && Array.isArray(kept.hosted) ? kept.hosted.filter(([k, v]) => typeof k === 'string' && Number.isInteger(v) && v > 0).slice(0, c.hostedNets) : []);
  let added = fits && Number.isInteger(kept.added) && kept.added >= 0 ? kept.added : 0;
  return {
    // a copy to keep (no address and no key: the bits of salted keys, the counts of salted networks), and read back with createTally
    copy() { return { v: 1, netSteps: c.netSteps, firstCap: c.firstCap, added, keys: keys.copy(), steps: steps.map((s) => s.copy()), hosted: [...hosted] }; },
    // true when the key may have been added today (a false positive is possible, a false negative is not)
    seen(key) { return keys.has(key); },
    add(key) { keys.add(key); added++; },
    // the sessions a network opened today: read as high or higher than they are, never lower. A hosted network is counted
    // exactly; once the day holds hostedNets of them, a new one reads as full (Infinity) and opens nothing more
    netCount(net, isHosted = false) {
      if (isHosted) return hosted.has(net) ? hosted.get(net) : hosted.size >= c.hostedNets ? Infinity : 0;
      let n = 0; for (const s of steps) { if (s.has(`net|${net}`)) n++; else break; } return n;
    },
    netAdd(net, isHosted = false) {
      if (isHosted) { if (hosted.has(net) || hosted.size < c.hostedNets) hosted.set(net, (hosted.get(net) || 0) + 1); return; }
      const n = this.netCount(net); if (n >= c.netSteps) return;
      (steps[n] || (steps[n] = scalable(c, c.netCap))).add(`net|${net}`);
    },
    get size() { return added; },
    // what it holds in memory, in bytes (the hosted Map counted at about 64 bytes a network), and how many layers it has grown
    get bytes() { return keys.bytes + steps.reduce((t, s) => t + s.bytes, 0) + hosted.size * 64; },
    get layers() { return keys.layers; },
  };
}
