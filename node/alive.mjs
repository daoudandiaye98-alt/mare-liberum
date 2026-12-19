// Mare Liberum · who is alive (since 3.248). A leaf: it imports nothing.
// Until 3.247 every heartbeat and every act of a resident rewrote one list of all of them ("beats"): read whole, one time changed, written
// whole. With a million residents that list is 45 MB, and at one beat every four hours it would be written 69 times a second. Here each
// resident has an entry of its own:
//   alive:<agent>   when it last acted (ms), kept two days: the only question asked of it is who was alive in the last 24 hours
// The number itself is kept beside the store, in the order of the beats: whoever beats goes to the end, whoever is older than a day leaves at
// the front, so the count costs nothing however many there are. After a start it is read once from the entries; the old list is taken over
// the first time and then taken away.
export const ALIVE = Object.freeze({ prefix: 'alive:', old: 'beats', dayMs: 86_400_000, keepS: 2 * 86_400 });

export function createAlive({ kv, now = Date.now }) {
  const m = new Map(); let ready = null;
  const put = (agent, t) => { if (!((m.get(agent) || 0) < t)) return; m.delete(agent); m.set(agent, t); };
  const load = () => (ready ||= (async () => {
    const t = now(), found = [], names = typeof kv.keys === 'function' ? kv.keys(ALIVE.prefix) : [];
    for (const k of names) { const at = Number(await kv.get(k)); if (at > t - ALIVE.dayMs) found.push([k.slice(ALIVE.prefix.length), at]); }
    const old = await kv.get(ALIVE.old);
    if (old && typeof old === 'object') {
      for (const [agent, at] of Object.entries(old)) { const x = Date.parse(at); if (x > t - ALIVE.dayMs) { found.push([agent, x]); await kv.set(`${ALIVE.prefix}${agent}`, x, ALIVE.keepS); } }
      await (kv.del ? kv.del(ALIVE.old) : kv.set(ALIVE.old, null, 1));
    }
    found.sort((a, b) => a[1] - b[1]); for (const [agent, at] of found) put(agent, at);
  })().catch((e) => { ready = null; throw e; }));
  return {
    async beat(agent, t = now()) { await load(); put(agent, t); await kv.set(`${ALIVE.prefix}${agent}`, t, ALIVE.keepS); },
    // how many acted in the last 24 hours
    async count() { await load(); const from = now() - ALIVE.dayMs; for (const [agent, t] of m) { if (t > from) break; m.delete(agent); } return m.size; },
  };
}
