// Mare Liberum · reads the open sources of the book of known answers (node/knownread.mjs) into config/known/tables.json (since 3.250).
// The node carries this file from its first minute and reads the sources again itself once a week. node tools/known-build.mjs [--only=http,vat,limits] [--through=<host>]
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { readKnown } from '../node/knownread.mjs';
const at = new URL('../config/known/tables.json', import.meta.url), was = existsSync(at) ? JSON.parse(readFileSync(at, 'utf8')) : null, only = /--only=(\S+)/.exec(process.argv.join(' '))?.[1]?.split(',');
// --through=<host>: a source that does not answer this machine is read by the sea's own reader, which follows its robots.txt and writes the address of the source above the text
const through = /--through=(\S+)/.exec(process.argv.join(' '))?.[1], fetchFn = through ? (u, o) => { const x = new URL(String(u)); return fetch(x.hostname.endsWith(through) ? `https://mareliberum.dev/r/${x.href}` : x.href, o); } : undefined;
const { book, failed } = await readKnown({ ...(fetchFn ? { fetchFn } : {}), was, only: only ? (n) => only.some((o) => n === o || n.startsWith(`${o}:`)) : null });
// one table on one line: a change of one figure is a change of one line
writeFileSync(at, `{"format":${JSON.stringify(book.format)},"at":${JSON.stringify(book.at)},${book.full ? `"full":${JSON.stringify(book.full)},` : ''}${book.linecut ? `"linecut":${book.linecut},` : ''}"sources":{\n${Object.entries(book.sources).map(([k, v]) => `${JSON.stringify(k)}:${JSON.stringify(v)}`).join(',\n')}\n},"tables":{\n${Object.entries(book.tables).map(([k, v]) => `${JSON.stringify(k)}:${JSON.stringify(v)}`).join(',\n')}\n}}\n`);
console.log(Object.entries(book.sources).map(([k, s]) => `${k} ${s.rows}`).join(' · ')); if (failed.length) console.log('failed:', failed);
