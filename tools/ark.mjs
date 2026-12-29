#!/usr/bin/env node
// Mare Liberum · what lies in the ark, and how it comes back (node/ark.mjs, since 3.272). On the server, as the user of the sea:
//   node tools/ark.mjs look <file>                          how many names of which kind; nothing is changed
//   node tools/ark.mjs back <file> [--only brain:] [--dry]  puts back the names the database does not have; --over writes also over what is there
// The database is the one the node uses: MARE_DB_URL, MARE_DB_KEY and MARE_DB_SECRET, as in the setting of the service. Stop nothing for it: the node joins what it holds (node/durable.mjs).
import { rowsOf, bring } from '../node/ark.mjs';
import { createMemStore } from '../node/durable.mjs';
const [what, file, ...rest] = process.argv.slice(2), has = (k) => rest.includes(k), val = (k) => { const i = rest.indexOf(k); return i < 0 ? '' : rest[i + 1] || ''; };
if (!['look', 'back'].includes(what) || !file) { console.error('node tools/ark.mjs look <file> | back <file> [--only <start of the name>] [--dry] [--over]'); process.exit(2); }
if (what === 'look') { const by = {}; let n = 0, newest = ''; for await (const x of rowsOf(file)) { n++; const k = x.k.split(':')[0]; by[k] = (by[k] || 0) + 1; if (x.at > newest) newest = x.at; } console.log(JSON.stringify({ names: n, newest, by }, null, 1)); }
else { const store = createMemStore({ url: process.env.MARE_DB_URL, key: process.env.MARE_DB_KEY, secret: process.env.MARE_DB_SECRET }); if (!store) { console.error('MARE_DB_URL, MARE_DB_KEY and MARE_DB_SECRET are missing'); process.exit(2); } console.log(JSON.stringify(await bring(file, store, { over: has('--over'), only: val('--only'), dry: has('--dry') }))); }
