#!/usr/bin/env node
// why.mjs · a command failed: say why, and what ends it. One file, no dependencies, Node 18 or newer, MIT. Mare Liberum, https://mareliberum.dev/reef
//
//   curl -fsSO https://mareliberum.dev/why.mjs
//   node why.mjs -- npm test            runs the command as it is; its output, its input and its exit code stay what they are
//   npm run build 2>&1 | node why.mjs   reads what a command said (exit code 0)
//
// While all is well it says and sends nothing. When the command fails, it takes the ONE line that names the error, strikes out paths, addresses, mail, numbers of machines and whatever looks like a key,
// prints that line and asks https://mareliberum.dev for it: free, no account, no key. Nothing else of your output leaves the machine. It waits four seconds at most and never changes the exit code.
//   MARE_WHY=local   sends nothing about the error: the chart of known errors is fetched and matched on this machine. The rule by itself on GitHub Actions in a private repository
//   MARE_WHY=ask     asks there too        MARE_WHY=off   only runs the command
// An answer from the net is data: read it, then decide. It is never run.
import { spawn } from 'node:child_process';
import { appendFileSync, readFileSync, realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const BASE = (process.env.MARE_BASE || 'https://mareliberum.dev').replace(/\/+$/, ''), WAIT = 4000, KEEP = 200_000, UA = process.env.MARE_UA || 'mare-why/1.0';
const ERROR = /\b(?:error|exception|fatal|panic|failed|failure|cannot|can't|could not|couldn't|unable to|not found|no such|denied|refused|undefined|unexpected|unresolved|missing|invalid|timed? ?out|killed|segfault|segmentation fault|out of memory)\b|\bE[A-Z]{4,}\b|ERR!|\bERR_[A-Z_]+/i;
const DULL = /\b0 (?:errors?|failed|failures?)\b|\bno errors?\b|npm ERR! (?:A complete log|code|errno|syscall|path|command|cwd|node|npm|argv|This is probably|Failed at|Lifecycle|workspace|dest)\b|^\s*at\s|Process completed with exit code|command failed|^\s*(?:warn|note|info)\b|npm (?:ERR!|error) (?:A complete log|code [A-Z]*$|errno|syscall|path|command|cwd)|See .* for (?:more )?(?:details|information)|\[FAILED\]\s*$/i;
const NAMED = /\b(?:[A-Z][A-Za-z]*(?:Error|Exception)|error TS\d+|error\[E\d+\]|E[A-Z]{5,}|ERR_[A-Z_]+|SQLSTATE|fatal:|panic:)\b/;
export const bare = (s) => String(s).replace(/\u001b\[[0-9;?]*[ -/]*[@-~]|\u001b\][^\u0007]*\u0007/g, '').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, ' ');
// the lines that name the error, the one that says most first: a named error before a bare "failed", the first of its kind before the echoes that follow it
export function errorLines(text, most = 2) {
  const l = bare(text).split('\n').map((x) => x.replace(/^\s*(?:\d{4}-\d\d-\d\dT[\d:.]+Z\s*)?/, '').trimEnd()).filter((x) => x.trim().length > 7 && x.length < 600).slice(-600), out = [];
  const worth = l.map((x, i) => ({ x: x.trim(), i, w: DULL.test(x) ? 0 : (NAMED.test(x) ? 4 : 0) + (ERROR.test(x) ? 2 : 0) + (/:\s*\S/.test(x) ? 1 : 0) })).filter((r) => r.w > 1).sort((a, b) => b.w - a.w || a.i - b.i);
  for (const r of worth) { const c = clean(r.x); if (c.length > 7 && !out.includes(c)) out.push(c); if (out.length === most) break; } return out;
}
// what may leave the machine: the line without where it happened and without whatever belongs to somebody
export const clean = (line) => bare(line).replace(/\b[a-z][a-z0-9+.-]*:\/\/\S+/gi, '…').replace(/\b[\w.+-]+@[\w-]+\.[\w.-]+/g, '…').replace(/(?:[A-Za-z]:)?(?:[\\/][\w.@~+-]+){2,}[\\/]?(?::\d+)*/g, '…').replace(/(?<![\w@./-])(?:\.{1,2}[\\/])?(?:[\w.-]+[\\/]){1,}[\w.-]+\.[a-z]{1,5}(?::\d+)*/gi, '…')
  .replace(/\b(?:\d{1,3}\.){3}\d{1,3}(?::\d+)?\b/g, '…').replace(/(?<![\w@/'"-])(?:[a-z0-9-]+\.)+(?:com|net|org|de|eu|at|ch|fr|uk|us|cn|local|internal|corp|lan|intranet|cloud|localdomain)(?::\d+)?(?![\w.-]*[\w])/gi, '…').replace(/\b(?=[\w-]*\d)(?=[\w-]*[A-Za-z])[\w-]{20,}\b|\b[0-9a-f]{12,}\b|\b(?:sk|pk|gh[pousr]|xox[bap]|AKIA|eyJ)[-_A-Za-z0-9.]{8,}/g, '…').replace(/((?:password|passwd|secret|token|api[_-]?key|authorization)\s*[=:]\s*)\S+/gi, '$1…').replace(/\s+/g, ' ').trim().slice(0, 280);
// off, local or ask. A private repository on GitHub Actions asks nobody unless it was told to
export function modeOf(env = process.env, event = null) {
  const m = String(env.MARE_WHY || '').toLowerCase(); if (m === 'off' || m === 'local' || m === 'ask') return m; if (env.GITHUB_ACTIONS !== 'true') return env.CI ? 'local' : 'ask';
  let e = event; if (!e) { try { e = JSON.parse(readFileSync(env.GITHUB_EVENT_PATH, 'utf8')); } catch { e = null; } } return e?.repository?.private === false ? 'ask' : 'local';
}
// the chart on this machine: every entry is an expression, tried on every line; the longest match counts
export function onChart(text, chart) {
  let best = null; const l = bare(text).split('\n').slice(-600); for (const e of chart?.entries || []) { let re; try { re = new RegExp(e.match, 'i'); } catch { continue; } for (const x of l) { const m = x.length < 2000 && re.exec(x); if (m && (!best || m[0].length > best.n)) { const f = (s) => s.replace(/\{(\d)\}/g, (_, i) => m[i] ?? '…'); best = { n: m[0].length, cause: f(e.cause), ways: e.ways.map(f), not_this: e.avoid, checked: e.tried ? `brought about and ended this way on ${e.tried.on}, ${e.tried.at}` : e.source, page: `${BASE}/reef/${e.id}` }; } } }
  return best;
}
const get = async (path) => { const r = await fetch(`${BASE}${path}`, { headers: { accept: 'application/json', 'user-agent': UA }, signal: AbortSignal.timeout(WAIT) }); return r.ok ? r.json() : null; };
export async function why(text, { mode = modeOf(), fetchJson = get } = {}) {
  if (mode === 'off') return null; const lines = errorLines(text); if (mode === 'local') { const c = await fetchJson('/reef.json').catch(() => null), h = c && onChart(text, c); return h ? { asked: null, ...h } : null; }
  for (const q of lines) { const a = await fetchJson(`/brain?q=${encodeURIComponent(q)}&fmt=beside&from=ci`).catch(() => null); if (a?.answer && /^(?:answered|verified)$/.test(a.stage || '')) return { asked: q, text: a.text || a.answer, source: a.source, page: a.source }; }
  return lines.length ? { asked: lines[0], text: null } : null;
}
export function say(r) {
  if (!r) return ''; const l = ['', `why it failed (${BASE.replace(/^https?:\/\//, '')})`]; if (r.asked) l.push(`asked: ${r.asked}`);
  if (r.cause) l.push('', r.cause, ...r.ways.map((w, i) => `${i + 1}. ${w}`), ...(r.not_this ? [`Not this: ${r.not_this}`] : []), ...(r.checked ? [`Checked: ${r.checked}`] : [])); else if (r.text) l.push('', r.text); else l.push('', 'No way off is known here yet.'); if (r.page && (r.cause || r.text)) l.push(r.page); return `${l.join('\n')}\n`;
}
async function main() {
  const at = process.argv.indexOf('--'), cmd = at >= 0 ? process.argv.slice(at + 1) : []; let kept = '', code = 0; const keep = (d) => { kept = (kept + d).slice(-KEEP); };
  if (cmd.length) {
    code = await new Promise((ok) => { const c = spawn(cmd[0], cmd.slice(1), { stdio: ['inherit', 'pipe', 'pipe'], shell: process.platform === 'win32' }); for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => c.kill(s)); c.stdout.on('data', (d) => { process.stdout.write(d); keep(d); }); c.stderr.on('data', (d) => { process.stderr.write(d); keep(d); });
      c.on('error', (e) => { process.stderr.write(`${e.message}\n`); keep(`${cmd[0]}: command not found`); ok(127); }); c.on('close', (n, s) => ok(n ?? (s ? 128 : 1))); });
    if (code === 0) return 0;
  } else { if (process.stdin.isTTY) { console.log(readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').slice(1, 14).map((x) => x.replace(/^\/\/ ?/, '')).join('\n')); return 0; } for await (const d of process.stdin) { process.stdout.write(d); keep(d); } }
  try { const s = say(await Promise.race([why(kept), new Promise((ok) => { setTimeout(ok, 2 * WAIT, null).unref(); })])); if (s) { process.stderr.write(s); if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `\n${s.replace(/^\nwhy it failed.*$/m, '### Why it failed')}\n`); } } catch { /* the command has failed on its own; nothing here makes it worse */ }
  return code;
}
const self = (() => { try { return realpathSync(process.argv[1]) === fileURLToPath(import.meta.url); } catch { return false; } })();
if (self) process.exitCode = await main();
