// Mare Liberum · reading without a copy (change 384). A leaf: it imports nothing.
// The store gives a copy of a value to whoever asks for it, so that nobody changes what others see. Most who ask only read, and are done with it at once. On 29 December 2026 the
// copies took 36 of the 143 seconds the node worked in ten minutes, most of them of a few large maps (the doors the sea has opened, the count of the day). readOf gives the value
// itself where the store can (peek). Whoever wants to change it takes get.
export const readOf = (kv, k) => (typeof kv.peek === 'function' ? kv.peek(k) : kv.get(k));
// what the small store of the proofs hands out this way is frozen, so a proof falls where a reader changes something after all
export const still = (v) => { if (v && typeof v === 'object' && !Object.isFrozen(v)) { Object.freeze(v); for (const x of Object.values(v)) still(x); } return v; };
