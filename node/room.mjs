// Mare Liberum · room (since 3.251). The node saves its state as one long text and builds its lists anew, and the engine keeps the pages it needed for that long after they
// are empty: on 22 December 2026 it held 2,468 MB and used 1,660. The gate of the dock asks for 1,000 free MB before a release and stayed shut for hours over pages nobody
// used. So when that is the only thing between a proven change and its release, the engine is asked to clean up once and hand the empty pages back. The gate itself stays as
// it is: it measures again and decides alone.
//   once in 25 minutes at most, never on a wish from outside: the reason has to be the room, everything else has to be green, and the hour has to be open
//   the price is a short standstill (about a second for 600 MB in use, tools/room-proof.mjs measures it), which is why it is not done by the clock
import v8 from 'node:v8';
import vm from 'node:vm';
export const ROOM = Object.freeze({ everyMs: 25 * 60e3 });
const mb = (n) => Math.round(n / 1048576);
// the engine's own cleaning, taken out once and hidden again; null where an engine does not give it
export function collector() { try { v8.setFlagsFromString('--expose-gc'); const g = vm.runInNewContext('gc'); v8.setFlagsFromString('--no-expose-gc'); return typeof g === 'function' ? (o) => g(o) : null; } catch { return null; } }
export function createRoom({ now = () => Date.now(), collect = collector(), rss = () => process.memoryUsage.rss(), log = () => {} } = {}) {
  let at = 0, busy = null, last = null, runs = 0;
  return {
    state: () => ({ runs, last }),
    // resolves to { before_mb, after_mb, ms }, or null when it is not due or cannot be done. It never throws
    make(why = '') {
      if (busy) return busy; if (!collect || (at && now() - at < ROOM.everyMs)) return Promise.resolve(null); at = now();
      busy = (async () => { const before = rss(), t = performance.now(); try { await collect({ type: 'major', execution: 'async', flavor: 'last-resort' }); } catch { return null; } finally { busy = null; } runs++; last = { at: new Date(now()).toISOString(), why: String(why).slice(0, 80), before_mb: mb(before), after_mb: mb(rss()), ms: Math.round(performance.now() - t) }; try { log(last); } catch { /* a log that fails holds nobody up */ } return last; })();
      return busy;
    },
  };
}
