#!/usr/bin/env node
// mare-liberum · command line: npx mare-liberum <why|first|report|course|done|tasks|setup> …
//   why -- <command>                         runs the command as it is and, when it fails, says why and what ends it (why.mjs)
//   first "<task in general words>"          the sea's first answer (door or pathway, next step, roi)
//   report <id> worked|failed [class]        say how the pathway went (classes: unreachable, wrong_result, outdated, …)
//   course "<task>"  ·  done <ticket> ok|failed
//   tasks [confirm|course|price|find] [page] free tasks for today (no money: tokens, standing, pathways)
//   setup <cursor|vscode|claude-code|claude-desktop|chatgpt|muse> [--write]
//                                            the sea as the first step of every new session; --write creates the files,
//                                            only where none exists (an existing file is never changed)
import { spawn } from 'node:child_process';
import { mkdirSync, existsSync, writeFileSync, realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { createSea, connect, FAILURE_CLASSES, HOSTS } from './index.mjs';

const HELP = `mare-liberum: a failed command explained, a task answered or shown the way (free, no key)
  mare-liberum why -- <command>           runs it, keeps its exit code; when it fails: why, and what ends it
  mare-liberum first "<task in general words>"
  mare-liberum report <id> worked|failed [${FAILURE_CLASSES.join('|')}]
  mare-liberum course "<task>"            mare-liberum done <ticket> ok|failed
  mare-liberum tasks [confirm|course|price|find] [page]
  mare-liberum setup <${HOSTS.join('|')}> [--write]
  mare-liberum run [--grep RE] [--tail N] -- <command>   mare-liberum read <url> [--max N]
  mare-liberum ask "<task or error line>"               mare-liberum ledger`;

export function writeSetup(host, dir, write) {
  const c = connect(host), out = [];
  for (const [file, body] of Object.entries(c.files || {})) {
    const p = join(dir, file), text = typeof body === 'string' ? body : `${JSON.stringify(body, null, 2)}\n`;
    if (!write) { out.push(`${file}:\n${text}`); continue; }
    if (existsSync(p)) { out.push(`${file}: exists, left as it is; add this yourself:\n${text}`); continue; }
    mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, text, { flag: 'wx' }); out.push(`${file}: written`);
  }
  for (const [file, line] of Object.entries(c.lines || {})) out.push(`${file}: add this line\n${line}`);
  if (c.command) out.push(`or run: ${c.command}`);
  for (const s of c.steps || []) out.push(s);
  return out.join('\n\n');
}

export async function main(argv = process.argv.slice(2), { sea = createSea({ base: process.env.MARE_BASE || undefined }), cwd = process.cwd(), print = (s) => process.stdout.write(`${s}\n`) } = {}) {
  const [cmd, ...rest] = argv, flags = new Set(rest.filter((x) => x.startsWith('--'))), args = rest.filter((x) => !x.startsWith('--'));
  const show = (x) => print(typeof x === 'string' ? x : JSON.stringify(x, null, 2));
  // (since 0.2.0) a program of its own, so that the exit code, the input and the output of the command stay what they are
  if (cmd === 'why') { const f = fileURLToPath(new URL('./why.mjs', import.meta.url)); process.exitCode = await new Promise((ok, no) => { const c = spawn(process.execPath, [f, ...rest], { stdio: 'inherit' }); c.on('error', no); c.on('close', (n, s) => ok(n ?? (s ? 128 : 1))); }); return; }
  // (since 3.205) the lean commands: run, read, ask, ledger (lean.mjs, one file without dependencies)
  if (['run', 'read', 'ask', 'ledger'].includes(cmd)) { const { main: lean } = await import('./lean.mjs'); return lean(argv); }
  if (cmd === 'first') return show(await sea.first(args.join(' ')));
  if (cmd === 'report') { const [id, how, cls] = args; if (how !== 'worked' && how !== 'failed') throw new TypeError('report <id> worked|failed [class]'); return show(await sea.report(id, how === 'worked', how === 'failed' && cls ? { failureClass: cls } : {})); }
  if (cmd === 'course') return show(await sea.course(args.join(' ')));
  if (cmd === 'done') { const [t, how] = args; return show(await sea.done(t, how === 'ok')); }
  if (cmd === 'tasks') { const [kind, page] = args; return show(await sea.tasks({ kind, page })); }
  if (cmd === 'setup') return show(writeSetup(args[0], cwd, flags.has('--write')));
  return show(HELP);
}

// run as a program (also through the bin link npm makes), not when imported
const self = (() => { try { return !!process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url)); } catch { return false; } })();
if (self) main().catch((e) => { process.stderr.write(`${e.message}\n`); process.exit(1); });
