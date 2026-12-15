// Mare Liberum · hedge (since 3.216): one file from a place that answers in half a second or hangs. The first call is made at once;
// where nothing has come back after a moment the same address is called again beside it, at most three times, and the first good
// answer wins. Measured on 15 December 2026 at the live node: two of five first questions to /manual ended in "does not answer
// just now", and each of them was answered by the next call a moment later. A clear answer (a 404) ends it at once.
export const HEDGE = Object.freeze({ at: Object.freeze([0, 1200, 3200]), ms: 7000 });
const good = (r) => r?.status === 200 && !!r.body, clear = (r) => Number(r?.status) >= 400 && Number(r.status) < 500 && Number(r.status) !== 429;
// get(url, options) → { status, body }; resolves with the first good or clear answer, else with the last that came back
export function hedged(get, url, options = {}, { at = HEDGE.at, ms = HEDGE.ms } = {}) {
  return new Promise((done) => {
    let over = false, next = 0, open = 0, last = { status: 0 }, timer = null; const t0 = Date.now();
    const end = (r) => { if (over) return; over = true; clearTimeout(timer); done(r); };
    const wait = () => { clearTimeout(timer); if (next < at.length) timer = setTimeout(call, Math.max(0, at[next] - (Date.now() - t0))); };
    const call = async () => {
      if (over || next >= at.length) return; next++; open++; wait();
      let r = null; try { r = await get(url, { ...options, ms }); } catch { r = { status: 0 }; }
      open--; if (over) return; if (r?.status) last = r;
      if (good(r) || clear(r)) return end(r);
      // a call that failed at once leaves nothing to wait for: the next one goes out now
      if (!open) { if (next < at.length) { clearTimeout(timer); call(); } else end(last); }
    };
    call();
  });
}
