// Mare Liberum · how often the gateway was there (since 3.252). A leaf: it imports only the page around the text.
// The order OMEGA asks for 99.99 % at the gateway, and until now nobody could say what it is: /status.json shows one moment, and a node
// that is gone cannot count. So the node keeps a mark of its life on the disk every five seconds, and the next node reads it when it opens:
//   open        the time between the opening of the door and the last mark before it closed
//   closed      the time from that mark to the next opening. A node that was killed closed at most five seconds after its mark, so the time
//               closed is counted from the mark: never less than it was
//   held        the web server in front holds a call for 25 seconds and hands it over when the node is back (deploy/Caddyfile,
//               lb_try_duration): a call in the last 25 seconds before the opening waited and was answered
//   unanswered  what is left of the time closed: a call in it got no answer. Only this counts against the target
//   asked       calls at the doors of the gateway (MCP, A2A, REST, the reader, the sonar); the sea's own calls never count
//   failed      of these, the ones the sea itself answered with an error of its own (500, 503). A page or a service behind the sea that did
//               not answer (502, 504) stands beside it as its own number: it is no fault of the gateway, and it is not hidden
// The number of the target is the worse of the two shares, never the better. It is said for the days really measured; before 30 of them the
// answer to "is the target met" is "too early", also when it looks good. A target that is missed stays on the page.
import { readFileSync, writeFileSync, renameSync } from 'node:fs';
import { page, esc } from './pages.mjs';

export const UPTIME = Object.freeze({ path: '/uptime', markMs: 5000, heldMs: 25_000, keepDays: 100, target: 99.99, windowDays: 30, stallMs: 5000 });
const DAY = 86_400_000, dayOf = (t) => new Date(t).toISOString().slice(0, 10), FIELDS = ['open', 'closed', 'unanswered', 'stalled', 'starts', 'asked', 'failed', 'behind'];
const DOORS = /^\/(?:mcp|a2a|api|ask|brain|think|exact|sonar|research|r|read|search|discover)(?:[/?.]|$)/;
export const isGateway = (path) => DOORS.test(String(path || ''));
const blank = () => Object.fromEntries(FIELDS.map((f) => [f, 0]));
// what lies in the file: only days and whole numbers are taken from it
export function bookFrom(text) {
  let j = null; try { j = JSON.parse(text); } catch { return null; }
  if (!j || j.v !== 1 || !Number.isFinite(j.since) || !Number.isFinite(j.mark) || !j.days || typeof j.days !== 'object') return null;
  const days = {}; for (const [d, x] of Object.entries(j.days)) if (/^\d{4}-\d\d-\d\d$/.test(d) && x && typeof x === 'object') days[d] = Object.fromEntries(FIELDS.map((f) => [f, Number.isFinite(x[f]) && x[f] >= 0 ? Math.round(x[f]) : 0]));
  return { v: 1, since: j.since, mark: j.mark, days };
}

export function createUptime({ file = null, now = Date.now, timers = true, log = () => {}, ...o } = {}) {
  const c = { ...UPTIME, ...o }; let book = null, isOpen = false, due = 0;
  if (file) { try { book = bookFrom(readFileSync(file, 'utf8')); } catch {} }
  const at = (d) => (book.days[d] ||= blank());
  // a stretch of time is laid into the days it touches
  const lay = (field, from, to) => { for (let t = from; t < to;) { const end = Math.min(to, Date.parse(`${dayOf(t)}T00:00:00Z`) + DAY); at(dayOf(t))[field] += end - t; t = end; } };
  const keep = () => { if (!file) return; const old = Object.keys(book.days).sort(); while (old.length > c.keepDays) delete book.days[old.shift()]; try { writeFileSync(`${file}.tmp`, JSON.stringify(book)); renameSync(`${file}.tmp`, file); } catch (e) { log('mare_uptime', e?.message); } };
  const api = {
    // the door is open: the time since the last mark was closed
    open(t = now()) {
      if (isOpen) return api; isOpen = true;
      if (!book) book = { v: 1, since: t, mark: t, days: {} };
      else if (t > book.mark) { lay('closed', book.mark, t); if (t - book.mark > c.heldMs) lay('unanswered', book.mark, t - c.heldMs); }
      book.mark = t; due = t + c.markMs; at(dayOf(t)).starts++; keep();
      if (timers) { const i = setInterval(() => api.mark(), c.markMs); i.unref?.(); }
      return api;
    },
    // a mark of life; one that comes late by five seconds or more says that callers waited
    mark(t = now()) { if (!isOpen || t <= book.mark) return; lay('open', book.mark, t); if (t - due >= c.stallMs) at(dayOf(t)).stalled += t - due; book.mark = t; due = t + c.markMs; keep(); },
    // the door closes in order: from here the time is closed
    close(t = now()) { if (!isOpen) return; api.mark(t); isOpen = false; keep(); },
    // one call at a door of the gateway
    answered(path, status, { own = false } = {}, t = now()) { if (!book || own || !isGateway(path)) return; const d = at(dayOf(t)); d.asked++; if (status === 500 || status === 503) d.failed++; else if (status === 502 || status === 504) d.behind++; },
    report(t = now()) { if (isOpen) api.mark(t); return uptimeOf(book, t, c); },
  };
  return api;
}

// a share that never rounds up to the target: 99.9899 is not 99.99
const share = (part, whole) => (whole > 0 ? Math.floor((part / whole) * 1e6) / 1e4 : null);
export function uptimeOf(book, t, c = UPTIME) {
  const rows = book ? Object.entries(book.days).sort((a, b) => (a[0] < b[0] ? 1 : -1)) : [];
  const over = (n) => {
    const from = dayOf(t - (n - 1) * DAY), s = blank(); let days = 0; for (const [d, x] of rows) if (d >= from) { days++; for (const f of FIELDS) s[f] += x[f]; }
    const time = s.open + s.closed, reach = share(time - s.unanswered, time), answers = share(s.asked - s.failed, s.asked), worst = [reach, answers].filter((x) => x !== null).sort((a, b) => a - b)[0] ?? null;
    const measured = Math.floor(time / DAY * 10) / 10, enough = measured >= Math.min(n, c.windowDays) - 0.1;
    return { days: n, days_measured: measured, availability_pct: worst, reachable_pct: reach, answered_pct: answers, seconds_unanswered: Math.round(s.unanswered / 1000), seconds_held: Math.round((s.closed - s.unanswered) / 1000), seconds_stalled: Math.round(s.stalled / 1000), starts: s.starts, calls: s.asked, calls_failed: s.failed, calls_source_silent: s.behind,
      budget_seconds: Math.round(n * 86_400 * (1 - c.target / 100)), target_met: n < c.windowDays ? undefined : !enough ? 'too early' : worst >= c.target };
  };
  return { what: 'How often the gateway of Mare Liberum was there and answered, measured by the node itself.', target_pct: c.target, target_window_days: c.windowDays, since: book ? new Date(book.since).toISOString() : null, windows: [over(1), over(7), over(30), over(90)],
    days: rows.slice(0, 31).map(([day, x]) => ({ day, open_seconds: Math.round(x.open / 1000), unanswered_seconds: Math.round(x.unanswered / 1000), held_seconds: Math.round((x.closed - x.unanswered) / 1000), starts: x.starts, calls: x.asked, failed: x.failed })),
    how: [`Every ${c.markMs / 1000} seconds the node leaves a mark on its disk. The next node counts the time from the last mark to its opening as closed, so a crash counts for up to ${c.markMs / 1000} seconds more than it was.`, `The web server in front holds a call for ${c.heldMs / 1000} seconds and hands it over when the node is back: these calls waited (seconds_held). Time closed beyond that counts as unanswered.`, 'availability_pct is the worse of reachable_pct and answered_pct. The sea\'s own calls are not counted.', 'calls_source_silent: a page or a service behind the sea did not answer (502, 504). It is shown and not counted as a failure of the gateway.'],
    limits: ['Measured from inside: a break in the network between you and the server is not seen here.', 'It is a measurement, not a contract.'] };
}
const pct = (x) => (x === null || x === undefined ? 'no call yet' : `${x} %`), long = (s) => (s < 120 ? `${s} s` : `${Math.round(s / 60)} min`);
export const uptimePage = (base, r) => page(base, UPTIME.path, 'Uptime of the gateway, measured · Mare Liberum', 'How often the gateway for AI agents was reachable and answered: every restart, every failed call, 90 days back.', `<h1>Was the gateway there?</h1><p>The target is ${r.target_pct} % over ${r.target_window_days} days. The node measures it itself, restarts and errors included. ${r.since ? `Measured since ${esc(r.since.slice(0, 10))}.` : 'The measurement has not begun on this node.'}</p>
<div class="scroll"><table><thead><tr><th>Last</th><th>Availability</th><th>No answer for</th><th>Calls waited during a restart</th><th>Calls</th><th>Failed</th><th>Target</th></tr></thead><tbody>${r.windows.map((w) => `<tr><td>${w.days === 1 ? 'today' : `${w.days} days`}${w.days > 1 && w.days_measured < w.days - 0.1 ? ` (${w.days_measured} measured)` : ''}</td><td>${pct(w.availability_pct)}</td><td>${long(w.seconds_unanswered)}</td><td>${long(w.seconds_held)}</td><td>${w.calls.toLocaleString('en-US')}</td><td>${w.calls_failed}</td><td>${w.target_met === undefined ? '' : w.target_met === 'too early' ? 'too early to say' : w.target_met ? 'met' : 'missed'}</td></tr>`).join('')}</tbody></table></div>
${r.from_outside ? `<h2>Seen from outside</h2><p>A machine in another data centre opens the door of the sea once a minute, the way a stranger does. Since ${esc(String(r.from_outside.since).slice(0, 10))} it looked ${r.from_outside.looks.toLocaleString('en-US')} times and got an answer in ${r.from_outside.answered_pct} % of them${r.from_outside.today?.median_ms ? `, today half of them within ${r.from_outside.today.median_ms} ms` : ''}. <a href="${esc(r.from_outside.at)}">Every gap with its time</a></p>` : ''}<h2>How it is measured</h2><ul>${r.how.map((x) => `<li>${esc(x)}</li>`).join('')}</ul><h2>What it does not say</h2><ul>${r.limits.map((x) => `<li>${esc(x)}</li>`).join('')}</ul><p>As data: <a href="${esc(base)}/uptime.json">/uptime.json</a>. The moment now: <a href="${esc(base)}/status">/status</a>.</p>`);
