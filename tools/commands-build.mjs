// Mare Liberum · builds config/known/commands.tsv.gz from the pages of tldr-pages (https://github.com/tldr-pages/tldr, CC BY 4.0): one line for each example,
// command · platform · address of its documentation · what it does · the line. Nothing is written by hand and nothing is changed but the marks of the places to fill.
//   node tools/commands-build.mjs <folder with the unpacked English pages> [release]
import { readFileSync, readdirSync, writeFileSync, existsSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { join } from 'node:path';
import { termsOf } from '../node/commands.mjs';
const [dir, release = 'latest'] = process.argv.slice(2); if (!dir || !existsSync(dir)) { console.error('name the folder with the pages'); process.exit(2); }
const plain = (s) => s.replace(/`([^`]*)`/g, '$1').replace(/<(https?:[^>]+)>/g, '$1').replace(/[\t\r\n]+/g, ' ').trim();
// {{[-r|--requirement]}} is a choice between two spellings: the long one says what it does. {{path/to/file}} is a place to fill
export const lineOf = (s) => s.replace(/\{\{\[([^\]]*)\]\}\}/g, (_, x) => x.split('|').at(-1)).replace(/\{\{((?:[^{}]|\{[^{}]*\})*)\}\}/g, (_, x) => (/^\s*-|\|/.test(x) ? x.split('|')[0] : `<${x}>`)).replace(/\t/g, ' ');
const rows = []; for (const p of ['common', 'linux', 'osx', 'windows']) for (const f of readdirSync(join(dir, p)).filter((x) => x.endsWith('.md')).sort()) {
  const t = readFileSync(join(dir, p, f), 'utf8'), name = /^# (.+)$/m.exec(t)?.[1].trim(), head = [...t.matchAll(/^> (.+)$/gm)].map((m) => m[1]), docs = /More information: <([^>]+)>/.exec(t)?.[1] || '', what = plain(head.find((x) => !/^(?:More information|See also|Note|This command is an alias)/.test(x)) || ''); if (!name || /alias (?:of|for)/.test(head.join(' '))) continue;
  for (const m of t.matchAll(/^- (.+?):?\s*\n\n`([^\n]+)`\s*$/gm)) rows.push([name, p, f.replace(/\.md$/, ''), docs, what.slice(0, 160), plain(m[1]).replace(/:$/, '').replace(/\[(\w)\]/g, '$1'), lineOf(m[2])]);
}
const df = new Map(); for (const r of rows) for (const w of new Set(termsOf(r[5]))) df.set(w, (df.get(w) || 0) + 1); // how many examples name a word: the rare ones weigh more
const head = `# tldr-pages ${release}, English, https://github.com/tldr-pages/tldr, CC BY 4.0. command\tplatform\tpage\tdocumentation\tabout\tdoes\tline`; let last = null; const lines = rows.map((r) => { const same = last && last[0] === r[0] && last[1] === r[1]; last = r; return (same ? ['', '', '', '', '', r[5], r[6]] : r).join('\t'); }), out = gzipSync(Buffer.from([head, `#df\t${[...df].filter(([, n]) => n > 1).map(([w, n]) => `${w}:${n}`).join(' ')}`, ...lines].join('\n')), { level: 9 });
writeFileSync(new URL('../config/known/commands.tsv.gz', import.meta.url), out); console.log(`${rows.length} examples of ${new Set(rows.map((r) => `${r[1]}/${r[0]}`)).size} commands, ${out.length} bytes`);
