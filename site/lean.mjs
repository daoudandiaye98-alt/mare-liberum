#!/usr/bin/env node
// mare-liberum lean · fewer tokens for any task, measured (since 3.205). One file, no dependencies, Node 18 or newer.
//   curl -s https://mareliberum.dev/lean.mjs -o lean.mjs     (once; or: node clients/js/lean.mjs …)
//   node lean.mjs run [--grep RE] [--tail N] -- <command>    the whole output to a file; into your context only the lines
//                                                            that decide (errors, failures) and the end, with the count
//   node lean.mjs read <url> [--max N]                       a web page as Markdown through the sea's reader
//   node lean.mjs ask "<task or the first line of an error>" the shared brain first (about 200 tokens)
//   node lean.mjs ledger                                     what was kept out of your context, by kind
// Tokens are counted as characters / 4 (a rough measure); a page read through the reader is counted with the reader's own
// numbers (x-mare-tokens-out and x-mare-tokens-saved-raw-html). The ledger stays on this machine
// (~/.mare-liberum/ledger.jsonl, or MARE_LEDGER); only ask and read send anything, and ask refuses text that looks like an
// e-mail address, a long number or a key before sending it.
import { appendFileSync, mkdirSync, readFileSync, writeFileSync, existsSync, realpathSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { homedir, tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const BASE = (process.env.MARE_BASE || 'https://mareliberum.dev').replace(/\/+$/, '');
const UA = 'mare-liberum-lean/1.0 (+https://mareliberum.dev/skills/lean-context/SKILL.md)';
export const approx = (s) => Math.ceil(String(s || '').length / 4);
export const ledgerPath = () => process.env.MARE_LEDGER || join(homedir(), '.mare-liberum', 'ledger.jsonl');
const book = (e) => { const p = ledgerPath(); mkdirSync(dirname(p), { recursive: true }); appendFileSync(p, JSON.stringify({ at: new Date().toISOString(), ...e }) + '\n'); };
export const unsafe = (s) => /[^\s@]+@[^\s@]+\.[a-z]{2,}/i.test(s) || /\d{13,}/.test(s.replace(/[\s-]/g, '')) || /\b(?:sk|pk|rk)-[A-Za-z0-9_-]{16,}|\bgh[pousr]_[A-Za-z0-9]{20,}|\bAKIA[0-9A-Z]{16}\b|\bxox[abp]-[A-Za-z0-9-]{10,}|[A-Za-z0-9+_-]{40,}/.test(s);

// the lines that decide: errors and failures first (at most 40), then the end; a short output stays whole
export function keep(out, { grep = 'FAIL|ERROR|Error|error:|failed|✗|not ok|Traceback|panic', tail = 15, log = '' } = {}) {
  const lines = String(out).split('\n'), re = new RegExp(grep), hits = lines.filter((l) => re.test(l)).slice(0, 40), end = lines.slice(-tail);
  const short = [...new Set([...hits, ...end])].join('\n') + `\n[${lines.length} lines${log ? `, all in ${log}` : ''}]`;
  return short.length < String(out).length ? short : String(out);
}

export function run(cmd, opts = {}) {
  const r = spawnSync(cmd, { shell: true, encoding: 'utf8', maxBuffer: 512 * 1024 * 1024 }), out = `${r.stdout || ''}${r.stderr || ''}`;
  const dir = join(tmpdir(), 'mare-lean'); mkdirSync(dir, { recursive: true }); const log = join(dir, `${Date.now()}.log`); writeFileSync(log, out);
  const shown = keep(out, { ...opts, log }); book({ kind: 'run', what: cmd.slice(0, 80), full: approx(out), shown: approx(shown) });
  return { code: r.status ?? 1, shown };
}

export async function read(url, { max = 0 } = {}) {
  const r = await fetch(`${BASE}/r/${url}`, { headers: { 'user-agent': UA, accept: 'text/markdown' } }), text = await r.text();
  const out = Number(r.headers.get('x-mare-tokens-out')) || approx(text), saved = Number(r.headers.get('x-mare-tokens-saved-raw-html')) || 0;
  const shown = max && text.length > max ? `${text.slice(0, max)}\n[… ${text.length - max} more characters: --max ${text.length}]` : text;
  book({ kind: 'read', what: url.slice(0, 80), full: saved ? out + saved : approx(text), shown: Math.min(out, approx(shown)) });
  return { status: r.status, shown };
}

export async function ask(q) {
  if (unsafe(q)) throw new TypeError('not sent: the text looks like an e-mail address, a long number or a key; ask in general words');
  const r = await fetch(`${BASE}/brain?q=${encodeURIComponent(q)}&fmt=compact`, { headers: { 'user-agent': UA } }), text = await r.text();
  book({ kind: 'ask', what: q.slice(0, 80), full: null, shown: approx(text) }); return text;
}

export function ledger(path = ledgerPath()) {
  const rows = existsSync(path) ? readFileSync(path, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)) : [], by = {};
  for (const e of rows) { const k = (by[e.kind] ||= { calls: 0, full: 0, shown: 0, asked: 0 }); k.calls++; if (e.full == null) k.asked += e.shown; else { k.full += e.full; k.shown += e.shown; } }
  const full = Object.values(by).reduce((a, k) => a + k.full, 0), shown = Object.values(by).reduce((a, k) => a + k.shown + k.asked, 0);
  return { by, full, shown, kept_out: full - shown, times: shown ? Math.round((full / shown) * 10) / 10 : null,
    note: 'Tokens kept out of the context are not read again on any later turn. Counted as characters / 4, pages with the reader\'s numbers.' };
}

export async function main(argv = process.argv.slice(2)) {
  const [cmd, ...rest] = argv, opt = (n, d) => { const i = rest.indexOf(n); if (i < 0) return d; const v = rest[i + 1]; rest.splice(i, 2); return v; };
  if (cmd === 'run') { const grep = opt('--grep', undefined), tail = Number(opt('--tail', 15)), i = rest.indexOf('--'), c = (i >= 0 ? rest.slice(i + 1) : rest).join(' ');
    const r = run(c, { ...(grep ? { grep } : {}), tail }); process.stdout.write(r.shown + '\n'); process.exitCode = r.code; return; }
  if (cmd === 'read') { const max = Number(opt('--max', 0)); const r = await read(rest[0], { max }); process.stdout.write(r.shown + '\n'); return; }
  if (cmd === 'ask') { process.stdout.write(await ask(rest.join(' ')) + '\n'); return; }
  if (cmd === 'ledger') { process.stdout.write(JSON.stringify(ledger(), null, 1) + '\n'); return; }
  process.stdout.write('lean: run [--grep RE] [--tail N] -- <command> | read <url> [--max N] | ask "<task or error line>" | ledger\n');
}

const self = (() => { try { return !!process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url)); } catch { return false; } })();
if (self) main().catch((e) => { process.stderr.write(`${e.message}\n`); process.exitCode = 1; });
