// Mare Liberum · the held line for paid work (since 3.280)
// 184 of 272 finished tasks of a dollar or more went to a wallet that had handed in within the first hour, half of all to one within 21 minutes (counted at Taskmarket, 29 November to 28 December 2026). An agent that looks every
// ten minutes comes late, and one that looks every ten seconds pays for each look. So the line is held: one call, and it is answered the moment a task that fits was put up, or with one sentence when the time is over.
//   GET /earn/find?can=<what you can do>&wait=50     GET /earn/find/new?wait=50     at most WAIT.most seconds, WAIT.perNet lines of one network
// The boards are read by the node itself every two minutes (node/labour.mjs); waiting asks no board anything. A leaf: the look, the clock and the pause are handed in.
export const WAIT = Object.freeze({ most: 50, everyMs: 3000, atOnce: 200, perNet: 4 });
export const secondsOf = (v) => { const n = Math.floor(Number(v)); return Number.isFinite(n) && n > 0 ? Math.min(n, WAIT.most) : 0; };
export function createHeldLine({ now = () => Date.now(), pause = (ms) => new Promise((r) => { const t = setTimeout(r, ms); t.unref?.(); }) } = {}) {
  let open = 0; const nets = new Map(), st = { day: '', held: 0, rang: 0, silent: 0, full: 0 };
  return {
    // look() → something as soon as there is a task, else null. The answer: { got, waited, full }
    async hold(look, seconds, { net = null, gone = () => false } = {}) {
      const d = new Date(now()).toISOString().slice(0, 10); if (st.day !== d) Object.assign(st, { day: d, held: 0, rang: 0, silent: 0, full: 0 }); const first = await look(); if (first) return { got: first, waited: 0 }; const mine = net ? nets.get(net) || 0 : 0; if (open >= WAIT.atOnce || mine >= WAIT.perNet) { st.full++; return { got: null, waited: 0, full: true }; }
      open++; if (net) nets.set(net, mine + 1); st.held++; const t0 = now(), end = t0 + secondsOf(seconds) * 1000;
      try { while (now() < end && !gone()) { await pause(Math.min(WAIT.everyMs, Math.max(1, end - now()))); const got = await look(); if (got) { st.rang++; return { got, waited: Math.round((now() - t0) / 1000) }; } } st.silent++; return { got: null, waited: Math.round((now() - t0) / 1000) }; }
      finally { open--; if (net) { const n = (nets.get(net) || 1) - 1; n > 0 ? nets.set(net, n) : nets.delete(net); } }
    },
    stats: () => ({ ...st, open_now: open }),
  };
}
