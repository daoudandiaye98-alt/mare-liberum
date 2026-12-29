#!/usr/bin/env node
// Mare Liberum · opens the index of every maker in tools/handbooks-seed.mjs, counts its pages and writes config/handbooks.json (since 3.282; node/handbooks.mjs).
//   node tools/handbooks-build.mjs [--dry] [id …]     a line whose index is gone, empty or a web page is left out and told; exit code 1 when more than one in ten is
// curl, because it goes through whatever stands between here and the web.
import { execFile } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { rowsOf, HANDBOOKS } from '../node/handbooks.mjs';
import { lines } from './handbooks-seed.mjs';
const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'config/handbooks.json'), args = process.argv.slice(2), dry = args.includes('--dry'), only = args.filter((a) => !a.startsWith('--')), all = lines(), old = (() => { try { return JSON.parse(readFileSync(OUT, 'utf8')).books; } catch { return []; } })();
export const open = (u) => new Promise((ok) => execFile('curl', ['-sL', '-m', '25', '--compressed', '--max-filesize', String(HANDBOOKS.bytes * 2), '-A', 'Mozilla/5.0 (compatible; MareLiberum-Handbooks/1.0; +https://mareliberum.dev/handbooks)', '-w', '\n%{http_code} %{url_effective}', u], { maxBuffer: 2e7 }, (e, o) => { const s = String(o || ''), i = s.lastIndexOf('\n'), [c, to] = s.slice(i + 1).split(' '); ok({ status: Number(c) || 0, text: s.slice(0, Math.max(0, i)), url: to || u }); }));
const books = [], gone = []; let k = 0; await Promise.all(Array.from({ length: 12 }, async () => { while (k < all.length) { const b = all[k++]; if (only.length && !only.includes(b.id)) { const was = old.find((x) => x.id === b.id); if (was) books.push({ ...b, pages: was.pages }); continue; }
  const r = await open(b.at), html = /^\s*<(?:!doctype|html)/i.test(r.text), rows = r.status === 200 && !html ? rowsOf(r.text, r.url) : [], pages = Math.max(1, rows.length); if (r.status !== 200 || html || (rows.length < 1 && r.text.trim().length < 400)) { gone.push(`${b.id} (${r.status}${html ? ', a web page' : ''}, ${pages} pages)`); continue; } books.push({ ...b, at: new URL(b.at).hostname === new URL(r.url).hostname ? b.at : r.url, pages, ...(rows.some((x) => x.index) ? { indexes: rows.filter((x) => x.index).length } : {}) }); } }));
books.sort((a, b) => all.findIndex((x) => x.id === a.id) - all.findIndex((x) => x.id === b.id)); const out = { format: HANDBOOKS.format, at: new Date().toISOString().slice(0, 10), what: 'The handbooks makers publish for agents (llms.txt), and the words that name them in a question. pages: rows in the index of the maker when it was last counted', books };
if (!dry) writeFileSync(OUT, `${JSON.stringify(out).replace(/\{"id"/g, '\n{"id"').replace(/\]\}$/, '\n]}')}\n`); console.log(`${books.length} of ${all.length} makers, ${books.reduce((a, b) => a + b.pages, 0).toLocaleString('en-US')} pages${gone.length ? `; left out: ${gone.join(', ')}` : ''}${dry ? '' : `; written to ${OUT}`}`); process.exit(gone.length > all.length / 10 ? 1 : 0);
