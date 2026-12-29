// Mare Liberum · the deep reader, on the sea's side (since 3.272). A leaf: it imports nothing of the sea.
// A page that writes itself in the reader's browser sends an empty shell, and the sea had nothing to give (16 of 124 pages agents ask for, 28 December 2026).
// Now it asks the machine beside it, which opens such a page in a real browser (tiefe/serve.mjs) over a signed line (node/nexus.mjs), and reads what stands there.
//   wants      only a page that let the reader in (robots.txt and a 200) and came back with fewer than 120 words and a script that could write more. A page
//              that turned the reader away, or asks whether a person is there, is never tried again with a browser: a no stays a no
//   gentle     20 pages a minute in all, 6 of one site; who comes on top is told that it was not opened, and why
//   once       two askers of one page wait for one opening; what was found stays ten minutes, a page that stayed empty too
//   rests      after three calls in a row that the other machine did not answer, two minutes. The sea reads on without it, as before
// The page is untrusted text like every other page: the same reader writes it down, the same marks stand on it (node/untrusted.mjs).
export const DEEP = Object.freeze({ words: 120, least: 40, more: 1.5, perMinute: 20, perSite: 6, ms: 9000, lineMs: 19_000, keepMs: 600_000, keep: 40, keepChars: 24_000_000, falls: 3, restMs: 120_000 });
// (the silent question of a firewall whether a real browser is there counts as such a question too)
const PERSON = /just a moment\.\.\.|checking your browser|attention required! \| cloudflare|verify you are (?:a )?human|enable javascript and cookies to continue|client challenge|pardon our interruption|access denied|cf-challenge|_incapsula_|captcha-delivery|px-captcha|gokuprops|token\.awswaf\.com/i;
// does this page want a browser? html: what the server sent; words: what the reader found in it
export function wantsBrowser({ words = 0, html = '' } = {}) {
  if (words >= DEEP.words || !html) return false; const h = String(html).slice(0, 400_000); if (PERSON.test(h.slice(0, 60_000))) return false;
  const s = [...h.matchAll(/<script\b([^>]*)>([\s\S]{0,4000}?)<\/script>/gi)].filter((m) => !/type\s*=\s*["']?application\/(?:ld\+)?json/i.test(m[1]) && !/googletagmanager|google-analytics|gtag\/js|plausible|matomo|hotjar|cookiebot|usercentrics|clarity\.ms/i.test(m[1] + m[2].slice(0, 300)));
  return s.some((m) => /\bsrc\s*=/i.test(m[1]) || m[2].length > 200) || /<script\b[^>]*>[^<]{4000}/i.test(h);
}
export function createDeep({ line, now = Date.now, log = () => {} } = {}) {
  const kept = new Map(), busy = new Map(); let chars = 0, turns = [], falls = 0, rest = 0; const st = { asked: 0, opened: 0, from_copy: 0, left_closed: 0, too_many: 0, no_line: 0 }, took = [], site = (u) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } };
  const drop = (k) => { const x = kept.get(k); if (x) { kept.delete(k); chars -= x.n; } }, keep = (k, v) => { drop(k); const n = v.html?.length || 200; kept.set(k, { v, n, until: now() + DEEP.keepMs }); chars += n; while (kept.size > DEEP.keep || chars > DEEP.keepChars) drop(kept.keys().next().value); };
  async function go(url, k, { ms = DEEP.ms } = {}) {
    if (now() < rest) { st.no_line++; return { ok: false, why: 'our browser rests for a moment', later: true }; }
    const t = now(), s = site(url); turns = turns.filter((x) => t - x.t < 60_000); if (turns.length >= DEEP.perMinute || turns.filter((x) => x.s === s).length >= DEEP.perSite) { st.too_many++; return { ok: false, why: 'our browser is busy; ask again in a minute', later: true }; } turns.push({ t, s });
    try {
      const a = await line.call('/render', { url, ms }, { ms: DEEP.lineMs }), j = a.json || {}; falls = 0;
      if (a.status !== 200) { st.too_many++; return { ok: false, why: j.why === 'busy' ? 'our browser is busy; ask again in a minute' : 'our browser did not take it', later: true }; }
      const v = j.ok ? { ok: true, html: String(j.html || ''), final: String(j.final || url), title: j.title, ms: j.ms } : { ok: false, why: String(j.why || 'the browser found nothing').slice(0, 200), ...(j.person ? { person: true } : {}) }; j.ok ? (st.opened++, took.push(Number(j.ms) || 0), took.length > 200 && took.shift()) : st.left_closed++; keep(k, v); return v;
    } catch (e) { st.no_line++; if (++falls >= DEEP.falls) { rest = now() + DEEP.restMs; falls = 0; log('mare_deep', `rests two minutes: ${e?.code || ''} ${e?.message}`); } return { ok: false, why: 'our browser did not answer', later: true }; }
  }
  return {
    async open(url, o) { st.asked++; const k = String(url).split('#')[0], c = kept.get(k); if (c && c.until > now()) { st.from_copy++; return c.v; } if (busy.has(k)) return busy.get(k); const p = go(url, k, o).finally(() => busy.delete(k)); busy.set(k, p); return p; },
    state: () => { const l = [...took].sort((a, b) => a - b); return { ...st, median_ms: l.length ? l[l.length >> 1] : null, resting: now() < rest, way: line.way?.() }; },
  };
}
// the one deep reader of this node; none (every node that names no machine beside it) reads as before
let mine = null; export const useDeep = (d) => { mine = d; return d; }; export const deepReader = () => mine;
