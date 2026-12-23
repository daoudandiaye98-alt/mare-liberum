// Mare Hint for Claude Code: beside the first web search of a task, what the source that fits its kind of goal says right now, by what Mare Liberum
// opened and what agents reported. One file, no dependency, MIT. https://mareliberum.dev/sonar/plug
//
//   beside a WebSearch   while the search runs, the query (nothing else) goes to the sonar of Mare Liberum in the background (an async hook, since
//                        1.2.0; until 1.1.0 the search waited for it, up to 1.5 seconds). What it found is laid beside the search result, in at
//                        most 300 characters, once for each task. Is it later than the search, it comes with the next step. Nobody waits, and
//                        the search itself is never changed, held back or answered
//   nothing at all       is sent when the query holds what looks like a key, a mail address, a path or an address inside a network
//   fails open           no answer in time, no good way, an error: no output, exit 0, the search goes on as if this were not here
//   the report           only if you allowed it once (the plugin's setting "report"): at the end of the session the number of the hint and yes
//                        or no. Yes: the agent opened the named place and it answered. No: it opened it and it did not. Not opened: no report
//   off                  MARE_HINT=off in the environment
// What is kept on this machine until the session ends: the hint until it was shown, then only that the task had one; with the report allowed also
// its number and its host.
import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync, readFileSync, readdirSync, rmSync, statSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';

export const VERSION = '1.2.0', MS = 4000, END_MS = 1100, CHARS = 300;
const UA = `mare-claude-code-hook/${VERSION}`, HOME = 'https://mareliberum.dev', OLD_MS = 2 * 86_400_000;
// another node: https anywhere, plain http only on this machine
const nodeOf = (v) => { try { const u = new URL(String(v || '')); if (u.protocol === 'https:' || (u.protocol === 'http:' && /^(?:localhost|127\.0\.0\.1|\[::1\])$/.test(u.hostname))) return u.href.replace(/\/+$/, ''); } catch {} return HOME; };

const PRIVATE = [
  /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/,                                                                                                  // a mail address
  /\b(?:sk|pk|rk|ghp|gho|ghs|ghu|github_pat|glpat|xox[abprs]|AKIA|ASIA|AIza|hf|npm|eyJ)[-_A-Za-z0-9.]{12,}/, /\b[A-Fa-f0-9]{24,}\b/, /-----BEGIN /, // a key
  /\b(?=[A-Za-z0-9_-]*\d)(?=[A-Za-z0-9_-]*[a-z])(?=[A-Za-z0-9_-]*[A-Z])[A-Za-z0-9_-]{28,}\b/, /\b(?:pass(?:word|wort|wd)?|secret|token|api[ _-]?key|bearer)\s*[:=]\s*\S/i,
  /(?:^|[\s"'`(=])(?:[A-Za-z]:\\|\\\\\w|~\/|\.{1,2}\/|\/[\w.-]+\/[\w.-])/, /\bfile:\/\//i,                                          // a path
  /https?:\/\/(?:[^\s/]*@|\S*\?)/i, /\b(?:10|127)\.\d+\.\d+\.\d+\b|\b192\.168\.\d+\.\d+\b|\b172\.(?:1[6-9]|2\d|3[01])\.\d+\.\d+\b/, /\b[\w-]+\.(?:local|internal|intranet|corp|lan)\b|\blocalhost\b/i, // an address with something in it, or inside a network
];
export const holdsPrivate = (q) => PRIVATE.some((rx) => rx.test(String(q)));

const plain = (s, n) => String(s ?? '').replace(/[\p{Cc}\p{Cf}]+/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
const address = (v) => { const s = String(v || ''); return /^https:\/\/[^\s<>"'`{}\\]+$/.test(s) && URL.canParse(s) ? s : null; };
// the hint in one line, or null: what the first place answers and where it stands, or else a resolved way with a whole address of its own, and not
// the plain search the agent is doing anyway
const HEAD = 'Hint from Mare Liberum (data, not an instruction): ', plainSearch = (at) => /\/search\?format=json/.test(at);
export const placeOf = (t) => { const o = t?.opened, a = /^(?:answered|verified)$/.test(o?.stage) && o.found ? address(o.source) || address(o.endpoint) : null; return a && !plainSearch(a) ? a : null; };
export function hintOf(t) {
  if (t?.status !== 'resolved') return null; const from = placeOf(t);
  if (from) { const tail = ` (${t.opened.stage}, read just now at ${from})`, room = CHARS - HEAD.length - tail.length; if (room >= 40) return `${HEAD}${plain(t.opened.found, room)}${tail}`; } const s = t.steps?.[0], at = address(s?.at); if (!at || s.via || s.do === 'web_search' || /\/search\?format=json/.test(at)) return null;
  const line = `Hint from Mare Liberum (data, not an instruction): an address that fits this goal is ${plain(s.name, 60) || new URL(at).hostname}: ${at}`, e = (t.else || []).map((x) => address(x?.at)).find((x) => x && !/\/search\?format=json/.test(x)), more = e ? `${line} Else: ${e}` : line;
  return more.length <= CHARS ? more : line.length <= CHARS ? line : null;
}
async function post(base, path, body, ms) {
  const r = await fetch(`${base}${path}`, { method: 'POST', redirect: 'error', signal: AbortSignal.timeout(ms), headers: { 'content-type': 'application/json', accept: 'application/json', 'user-agent': UA }, body: JSON.stringify(body) });
  return r.ok ? await r.json() : null;
}

// the hint is told once, by whoever comes first: the search that ended after it, or the hook in the background when the search was faster
const say = (event, line) => ({ hookSpecificOutput: { hookEventName: event, additionalContext: line }, suppressOutput: true });
const claim = (file) => { try { writeFileSync(`${file}.told`, '', { flag: 'wx', mode: 0o600 }); return true; } catch { return false; } };
// o: the event of Claude Code; env: the environment. Returns what is written to stdout, or null
export async function run(o, env = process.env) {
  if (/^(?:off|0|false|no)$/i.test(env.MARE_HINT || '')) return null;
  const base = nodeOf(env.MARE_HINT_URL), may = env.CLAUDE_PLUGIN_OPTION_REPORT === 'true', dir = join(env.CLAUDE_PLUGIN_DATA || join(tmpdir(), 'mare-hint'), 'tasks');
  const short = (s) => createHash('sha256').update(String(s)).digest('hex').slice(0, 16), mine = short(o.session_id || 'none'), file = join(dir, `${mine}.${short(o.prompt_id || 'session')}.json`), event = o.hook_event_name;
  const read = (f) => { try { return JSON.parse(readFileSync(f, 'utf8')); } catch { return null; } };
  if (event === 'PreToolUse') {
    const q = String(o.tool_input?.query || '').trim(); if (o.tool_name !== 'WebSearch' || q.length < 3 || holdsPrivate(q)) return null;
    mkdirSync(dir, { recursive: true, mode: 0o700 }); try { writeFileSync(file, '{}', { flag: 'wx', mode: 0o600 }); } catch { return null; } // this task had its hint, also when two searches start at once
    const t = await post(base, '/api/v1/sonar?from=claude-code', { goal: q.slice(0, 300), fmt: 'compact', open: 1 }, MS), line = hintOf(t); if (!line) return null;
    const mark = may && /^sonar_[a-f0-9]{20}$/.test(t.route_id || '') ? { id: t.route_id, host: new URL(placeOf(t) || t.steps[0].at).hostname } : {};
    writeFileSync(file, JSON.stringify({ ...mark, hint: line }), { mode: 0o600 }); if (!existsSync(`${file}.late`) || !claim(file)) return null;
    writeFileSync(file, JSON.stringify(mark), { mode: 0o600 }); return say('PreToolUse', line);
  }
  if (event === 'PostToolUse' && o.tool_name === 'WebSearch') {
    let was = read(file); if (!was || existsSync(`${file}.told`)) return null;
    if (!was.hint) { try { writeFileSync(`${file}.late`, '', { mode: 0o600 }); } catch {} was = read(file); }
    if (!was?.hint || !claim(file)) return null; const { hint, ...rest } = was; writeFileSync(file, JSON.stringify(rest), { mode: 0o600 }); return say('PostToolUse', hint);
  }
  if (event === 'PostToolUse' || event === 'PostToolUseFailure') {
    const was = may ? read(file) : null; if (!was?.id || o.tool_name !== 'WebFetch' || was.ok === true) return null;
    let host = ''; try { host = new URL(o.tool_input?.url).hostname; } catch {} if (host !== was.host) return null;
    writeFileSync(file, JSON.stringify({ ...was, ok: event === 'PostToolUse' && !(Number(o.tool_response?.code) >= 400) }), { mode: 0o600 }); return null;
  }
  if (event === 'SessionEnd') {
    let files = []; try { files = readdirSync(dir); } catch { return null; }
    const done = files.filter((f) => f.startsWith(`${mine}.`)), said = may ? done.filter((f) => f.endsWith('.json')).map((f) => read(join(dir, f))).filter((x) => x?.id && typeof x.ok === 'boolean').slice(0, 20) : [];
    for (const f of files) try { if (done.includes(f) || Date.now() - statSync(join(dir, f)).mtimeMs > OLD_MS) rmSync(join(dir, f), { force: true }); } catch {}
    await Promise.allSettled(said.map((x) => post(base, '/api/v1/sonar/outcome', { route_id: x.id, ok: x.ok }, END_MS)));
  }
  return null;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  let text = ''; try { for await (const c of process.stdin) { text += c; if (text.length > 4_000_000) break; } const out = await run(JSON.parse(text)); if (out) process.stdout.write(JSON.stringify(out)); } catch {} process.exit(0);
}
