// Run the sea on your own machine or your own server: node serve.mjs [port]
// Agents connect to http://localhost:<port>/mcp (MCP, Streamable HTTP) or read the same REST paths as mareliberum.dev.
// The open index is optional: build it with `node tools/build.mjs` (writes data/). Without it, read_page, site,
// find, think and the private memory still work; search starts empty.
//   PORT, HOST         where the node listens (default 127.0.0.1:8787; put a web server with TLS in front of it)
//   MARE_BASE          the public address of this node (https://your.domain); links and cards carry it
//   MARE_STATE         a folder for the copy of the living sea on disk; without it the sea lives in memory only
//   MARE_DISK=copy     the way until 3.247: the whole state written again every minute (node/disk.mjs) instead of what changed (node/journal.mjs)
//   MARE_PROXY=1       a web server on this machine stands in front; the caller's address is taken from what it says
//   MARE_DB_URL, MARE_DB_KEY, MARE_DB_SECRET   the long memory (pathways, minds, the record of the doors, residents)
//   MARE_HARBOUR_ROOM  room of every harbour on this node, as a multiple of the public node (1 to 100; see node/harbour.mjs)
//   MARE_DOCK=off, MARE_CODE_SOURCE, MARE_BOOT   the dock (node/dock.mjs): off, the server's own copy of the code, what the server says of itself
//   MARE_CREW=off, MARE_BRIDGE=off   the sea's own agents (node/crew.mjs) and the watch over the sea (node/bridge.mjs)
//   MARE_MIND=off      Poseidon's mind (node/mind.mjs): without it every answer comes from the rules, as before 3.272
//   MARE_NEXUS=off     the machines beside this node (config/nexus.json, node/nexus.mjs): without them pages that need a browser stay as they were
//   MARE_SHIP_DIR      where signed code bundles wait for the updater (default: <MARE_STATE>/ship; see node/ship.mjs)
// A sea of your own for a team: open http://localhost:<port>/harbour. The package to take home: /download on any node.
import { createServer } from 'node:http';
import { createCrowd, createReady, busyAnswer, moreDoors, rankOf, CROWD } from './node/crowd.mjs';
import { createAnswers } from './node/board.mjs';
import { Readable } from 'node:stream';
import { join, dirname, normalize, extname, sep } from 'node:path';
import { readFileSync, statSync, createReadStream } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { handle, VERSION, seaOf, startToll, startBooks, stopBooks, startCredit, contactsNow, taktBookNow, AGENT_LINK, AGENT_HINT } from './node/core.mjs';
import { createMem } from './node/mem.mjs';
import { memoryKv, SeaError } from './node/flow.mjs';
import { durableKv, createMemStore, KEPT } from './node/durable.mjs';
import { diskKv } from './node/disk.mjs';
import { versionDisk } from './node/versiondisk.mjs';
import { createVersions } from './node/press.mjs';
import { journalKv } from './node/journal.mjs';
import { lookAlso } from './node/xray.mjs';
import { notCopied } from './node/buywall.mjs';
import { createShelf } from './node/shelf.mjs';
import { loadGeo } from './node/geoip.mjs';
import { carryIn } from './node/carry.mjs';
import { installEgressGuard } from './node/guard.mjs';
import { immune } from './node/immune.mjs';
import { createLedger } from './node/ledger.mjs';
import { loadWatchSeed } from './node/book.mjs';
import { takeShip, shipKeys } from './node/ship.mjs';
import { createDock, takeApi, DOCK } from './node/dock.mjs';
import { createRoom } from './node/room.mjs';
import { createProjects, PROJECTS } from './node/projects.mjs';
import { houseBlueprints, houseSkills } from './node/blueprints.mjs';
import { createPulse, textBytes } from './node/pulse.mjs';
import { booksSwitch, booksRpcs } from './node/books.mjs';
import { createUptime } from './node/uptime.mjs';
import { createRelief } from './node/relief.mjs';
import { LEAN, isLean } from './node/leanhead.mjs';
import { startHeartbeat, POSEIDON_BEAT_UA } from './node/poseidon.mjs';
import { createHow } from './node/how.mjs';
import { createRepos, REPO_FILES } from './node/repos.mjs';
import { createKnown, KNOWN } from './node/known.mjs';
import { createBottle, searchHosts } from './node/bottle.mjs';
import { createCrew } from './node/crew.mjs';
import { createBridge, BRIDGE } from './node/bridge.mjs';
import { bringBack } from './node/joined.mjs';
import { sizeOf as commandLines } from './node/commands.mjs';
import { createWarm, WARM, FIRST_BOOKS } from './node/warm.mjs';
import { createReceipts } from './node/receipt.mjs';
import { SHOW } from './node/show.mjs';
import { FIRST_SET } from './node/firstset.mjs';
import { loadAttest } from './node/attest.mjs';
import { ECHO, REGISTRY_ENTRIES, createClaim, createEcho, createRegistryKey } from './node/echo.mjs';
import { openNexus } from './node/nexus.mjs';
import { createDeep, useDeep } from './node/deep.mjs';
import { createMindLine, createPace } from './node/mindline.mjs';
import { openFront } from './node/front.mjs';

const root = dirname(fileURLToPath(import.meta.url));
const port = Number(process.argv[2] || process.env.PORT || 8787);
const host = process.env.HOST || '127.0.0.1';
const base = (process.env.MARE_BASE || `http://localhost:${port}`).replace(/\/+$/, '');
const proxied = process.env.MARE_PROXY === '1';
const log = (tag, m) => console.error(tag, m);
// nothing this node fetches for a caller may reach the machine it runs on or the network beside it (node/guard.mjs)
// (the long memory is the operator's own choice of address and stays reachable wherever it stands)
const ownDb = (() => { try { const u = new URL(process.env.MARE_DB_URL); return `${u.hostname}:${u.port || (u.protocol === 'http:' ? 80 : 443)}`; } catch { return ''; } })();
// (since 3.272) the machines beside the sea (config/nexus.json, node/nexus.mjs): the only names that may lead into the network they share. Only the public node has them:
// a sea of somebody else's own signs with a key those machines do not know
const nexus = process.env.MARE_STATE && process.env.MARE_NEXUS !== 'off' && /^https:/.test(base) ? openNexus({ dir: process.env.MARE_STATE, base, log }) : null;
installEgressGuard({ log, allow: [process.env.MARE_EGRESS_ALLOW, ownDb, ...(nexus?.allow || [])].filter(Boolean).join(',') });
if (nexus?.line('render')) { const deep = useDeep(createDeep({ line: nexus.line('render'), log })); nexus.tells('render', () => deep.state()); }
// (since change 383) the threads that hold the door (node/front.mjs) open it now, before half a gigabyte is read: until the node is there they answer from the copies the last one left and
// hold everything else. MARE_FRONT=off leaves the door to the node itself, =on opens the front on any node; by default only the public one with its state on disk has it
let counting = () => {}, frontGone = false, openDoor = () => { frontGone = true; };
const front = process.env.MARE_FRONT === 'on' || (process.env.MARE_FRONT !== 'off' && process.env.MARE_STATE && /^https:/.test(base)) ? openFront({ port, host, file: process.env.MARE_STATE ? join(process.env.MARE_STATE, 'front.copies') : null, log, onRows: (rows, lost) => counting(rows, lost), onGone: () => openDoor() }) : null;
const db = createMem({ file: join(root, 'data', 'sea.tsv'), base });

// the pages people and agents read first: from the build when there is one, else straight from the repository
const page = (f, type) => { for (const dir of ['site', 'data/site']) { try { return { body: readFileSync(join(root, dir, f), 'utf8').replaceAll('https://mareliberum.dev', base).replaceAll('https://mare-liberum.vercel.app', base), type }; } catch {} } return null; };
const site = Object.fromEntries(Object.entries({ '/': page('index.html', 'text/html; charset=utf-8'), '/index.html': page('index.html', 'text/html; charset=utf-8'), '/de': page('index.de.html', 'text/html; charset=utf-8'), '/de/': page('index.de.html', 'text/html; charset=utf-8'), '/llms.txt': page('llms.txt', 'text/plain; charset=utf-8'), '/guide.txt': page('llms.txt', 'text/plain; charset=utf-8'), '/robots.txt': page('robots.txt', 'text/plain; charset=utf-8'), '/skill.md': page('mare-first.md', 'text/markdown; charset=utf-8'), '/lean-web-reading.md': page('lean-web-reading.md', 'text/markdown; charset=utf-8'), '/lean-context.md': page('lean-context.md', 'text/markdown; charset=utf-8'), '/lean.mjs': page('lean.mjs', 'text/javascript; charset=utf-8'), '/delta.mjs': page('delta.mjs', 'text/javascript; charset=utf-8'), '/setup.mjs': page('setup.mjs', 'text/javascript; charset=utf-8'), '/why.mjs': page('why.mjs', 'text/javascript; charset=utf-8'), '/work.mjs': page('work.mjs', 'text/javascript; charset=utf-8'), '/deal-check.md': page('deal-check.md', 'text/markdown; charset=utf-8'), '/ask-first.md': page('ask-first.md', 'text/markdown; charset=utf-8'), '/heartbeat.md': page('heartbeat.md', 'text/markdown; charset=utf-8'), '/trade.md': page('trade.md', 'text/markdown; charset=utf-8'), '/skill.json': page('skill.json', 'application/json; charset=utf-8') }).filter(([, v]) => v));
const data = (f) => { try { return JSON.parse(readFileSync(join(root, 'data', f), 'utf8')); } catch { return null; } };
const seed = (name) => data(`flow-${name}.json`);
const indexnowKey = data('indexnow.json')?.key || null, geoIndex = data('geo-index.json'), download = data('download.json');
const geoOf = loadGeo(join(root, 'data', 'geo-ip.bin.gz'));
// the start list of the record book (config/watch-seed.json, node/book.mjs): read once, here, when the node starts
const watchSeed = loadWatchSeed();

const later = new Set();
const waitUntil = (p) => { const x = Promise.resolve(p).catch(() => {}).finally(() => later.delete(x)); later.add(x); };
// the living sea: in memory, with a copy on disk when the node has a folder for it (MARE_STATE). What agents entrust
// to the sea (pathways, minds, the record of the doors, residents) is kept in the database as well when the three
// MARE_DB_* values are set; those names are then left out of the copy on disk and read from the database after a restart.
// (since 3.167.1) the count of unpaid asks at the shop (buy402:<day>:<caller>) is never copied: it only matters for its day.
const store = createMemStore({ url: process.env.MARE_DB_URL, key: process.env.MARE_DB_KEY, secret: process.env.MARE_DB_SECRET });
// (since 3.248) what changed is written once a second, the whole only now and then; both ways read and write the same two files
const disk = process.env.MARE_STATE ? (process.env.MARE_DISK === 'copy' ? diskKv : journalKv)(join(process.env.MARE_STATE, 'sea.ndjson'), { skip: (k) => notCopied(k) || (store ? KEPT.test(k) : false), log, onFenced: () => process.exit(75) }) : null; // (since 3.262) another node took this state over: this one ends at once
if (disk) await disk.ready;
// a declaration sent through the buttons of node/declare.mjs is written to the copy on disk at once, not with the next minute
// (one write at a time: a write already running is followed by one more)
let saving = null, again = false;
const saveSoon = () => { if (saving) { again = true; return saving; } saving = disk.save().finally(() => { saving = null; if (again) { again = false; saveSoon(); } }); return saving; };
const kv = durableKv(disk || memoryKv(), store, { waitUntil, log });
// what the sea counted on the node before this one (the days' census, everyone ever seen, the sightings of assistants)
// travels with the build and is added once to what this node counts itself
let carried = []; if (disk) { try { carried = await carryIn(kv, seed('carry')); } catch (e) { log('mare_carry', e?.message); } }
// (since 3.255) who joined since the last build is searchable again before the first question (node/joined.mjs)
try { await bringBack(kv, { has: async (id) => !!(await db('mare_get', { id })), add: (rows) => db('mare_upsert', { rows }), log }); } catch (e) { log('mare_joined', e?.message); }
// the immune system: pace, probes, what is written, who was asked to stay away, and the modes the operator can set
// in the database without a release (node/immune.mjs)
try { await immune.use({ store, kv, log, base }); } catch (e) { log('mare_immune', e?.message); }
// the address of a private mind is its key: a release before this one wrote the paths assistants read into the open
// record of sightings, the flow and the list of missed doors. Whatever of that is still kept is blotted out at the start.
try { const n = await immune.forgetMindAddresses(kv); if (n) log('mare_immune', `mind addresses blotted out of ${n} kept lists`); } catch (e) { log('mare_immune', e?.message); }
// answers marked s-maxage are kept ready, as a CDN would
const shelf = createShelf();
// (since 3.162.1) the node's own pulse: heap and stalls of the loop, kept once a minute beside the state on disk, so the next
// node can say what this one saw before a hang ended it (node/pulse.mjs; /status.json counts)
// (since 3.162.2) and what the state on disk holds: its names, the size of its last copy and how long that copy took
// (since 3.162.3) and who holds the buffers outside the heap: the sea's own text, read whole into one buffer, with its eight
// columns of 17 bytes a line (node/mem.mjs); the table of countries, kept whole, with a column of up to 8 bytes a row
// (node/geoip.mjs); the shelf of ready answers. The first two are sized once from their files, the shelf at each reading.
const holds = { sea: ((t) => (t === null ? null : t + 17 * db.size()))(textBytes(join(root, 'data', 'sea.tsv'))), geo: geoOf ? ((t) => (t === null ? null : t + 8 * geoOf.rows))(textBytes(join(root, 'data', 'geo-ip.bin.gz'))) : 0 };
// (since 3.163.1) and which names the state holds, counted by family at each copy (node/disk.mjs), and how many answers the
// shelf holds
if (disk?.copied) lookAlso('copies', () => disk.copied());
const pulse = createPulse({ file: process.env.MARE_STATE ? join(process.env.MARE_STATE, 'pulse.json') : null, log, state: disk ? () => { const s = disk.state(); return { loadMs: s.loadMs, pace: s.pace, names: s.names, bytes: s.lastSave?.bytes, ms: s.lastSave?.ms, families: s.families, journal: s.journal }; } : null, owners: () => { const s = shelf.state(); return { ...holds, shelf: s.bytes, entries: s.answers, evicted: s.evicted }; } });
// (since 3.246) pages the node no longer uses go back to the machine when it is short (node/relief.mjs); MARE_RELIEF=off leaves it
if (process.env.MARE_STATE && process.env.MARE_RELIEF !== 'off') createRelief({ log }).start();
// and the lines of the crowd that only followed links leave the contact book, six minutes after a start and then twice a day, which also keeps
// the book within its size (node/contacts.mjs)
{ const turn = () => contactsNow(db, { kv }).clean().then((r) => { if (r.gone) log('mare_contacts', `${r.gone} of ${r.looked} lines let go, ${r.left} left, ${r.kept} with a payment, a wallet or a key`); }).catch((e) => log('mare_contacts', e?.message)); setTimeout(turn, 6 * 60_000).unref(); setInterval(turn, 12 * 3600e3).unref(); }
// (since 3.256) the minutes: what a stop left open is finished or given up a minute after the start, and every hour the day that ended is closed, so
// that the seven days a charge waits for do not depend on somebody looking at /takt (node/taktbook.mjs)
{ const turn = () => { const b = taktBookNow(db, { kv }); return b.mend().then(() => b.law()).then((l) => { if (l.state !== 'shadow' && l.state !== 'off') log('mare_taktbook', `${l.state}: ${l.why}`); }).catch((e) => log('mare_taktbook', e?.message)); }; setTimeout(turn, 60_000).unref(); setInterval(turn, 3600e3).unref(); }
// the record of the till (sales of the paid move) and of the walks through /via/ addresses, in the long memory when
// there is one (node/ledger.mjs); written behind the answers, never in their way
const ledger = createLedger({ url: process.env.MARE_DB_URL, key: process.env.MARE_DB_KEY, secret: process.env.MARE_DB_SECRET, log, waitUntil });
// the toll of the lossless levers (node/toll.mjs): a payment an earlier run left on its way is checked now (on Base: settled
// or released), behind the start
try { waitUntil(startToll(db, { kv, waitUntil, ledger, base })); } catch (e) { log('mare_toll', e?.message); }
// the books from the chain (node/books.mjs): every USDC transfer into the till's wallet, read from Base on their own timer and
// kept in the state on disk; only a node with a copy on disk reads them (MARE_BOOKS=off switches it off)
if (disk) { try { startBooks(db, { kv, ledger, base }); } catch (e) { log('mare_books', e?.message); } }
// reader credit (node/credit.mjs, CR8): a sale an earlier run left with no answer from its settlement is looked at on Base now,
// behind the start, and then once a minute
try { waitUntil(startCredit(db, { kv, waitUntil, ledger, base })); } catch (e) { log('mare_credit', e?.message); }

// files that travel beside the node (fonts, icons, the key of the search engines): a web server in front serves them
// first; a node without one serves them itself
const TYPES = { '.txt': 'text/plain; charset=utf-8', '.html': 'text/html; charset=utf-8', '.json': 'application/json; charset=utf-8', '.md': 'text/markdown; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.sql': 'text/plain; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.ico': 'image/x-icon', '.mp4': 'video/mp4', '.woff2': 'font/woff2', '.woff': 'font/woff', '.webmanifest': 'application/manifest+json', '.xml': 'application/xml; charset=utf-8' };
const pub = join(root, 'public');
function fileFor(pathname) {
  let p; try { p = decodeURIComponent(pathname); } catch { return null; }
  if (p.includes('\0') || p.split('/').some((x) => x.startsWith('.'))) return null;
  const f = normalize(join(pub, p)); if (!f.startsWith(pub + sep)) return null;
  try { const st = statSync(f); return st.isFile() ? { f, size: st.size, type: TYPES[extname(f).toLowerCase()] || (extname(f) ? 'application/octet-stream' : 'text/plain; charset=utf-8') } : null; } catch { return null; }
}

const MAX_BODY = 1024 * 1024;
// (since 3.160) code that reaches the server without GitHub: POST /_ship takes a signed bundle, checked against the keys
// the database names (node/ship.mjs); the updater checks it again and builds it. The node never runs it.
const shipDir = process.env.MARE_SHIP_DIR || (process.env.MARE_STATE ? join(process.env.MARE_STATE, 'ship') : '');
const shipUrl = process.env.MARE_SHIP_KEYS_URL || (process.env.MARE_DB_URL ? `${process.env.MARE_DB_URL.replace(/\/+$/, '')}/rest/v1/rpc/mare_ship_keys` : '');
const shipKeysNow = shipKeys({ url: shipUrl, key: process.env.MARE_DB_KEY });
// (since 3.222) the dock: the sea's own place for its code, in a folder of the node (node/dock.mjs). Without git, or without a
// folder for the state, the node runs on and only the dock is missing
let dock = null;
if (process.env.MARE_STATE && process.env.MARE_DOCK !== 'off') {
  const d = createDock({ dir: join(process.env.MARE_STATE, 'dock'), source: process.env.MARE_CODE_SOURCE || '/srv/mare/git/sea.git', boot: process.env.MARE_BOOT || '/srv/mare/boot', archive: join(root, 'archive', 'github-changes.json.gz'), log, room: createRoom({ log: (r) => log('mare_room', JSON.stringify(r)) }) });
  d.start().then(() => { dock = d; setInterval(() => { d.sync().then(() => d.tidy()).catch((e) => log('mare_dock', e?.message)); }, 60_000).unref(); }).catch((e) => log('mare_dock', e?.message));
}
// (since 3.224) the projects of everybody (node/projects.mjs): who writes is a resident of the sea, the immune system stands in front, and
// "dock" or "dock:<maker>/<name>" among the doors at rest of immune:policy stops the writing or hides one project
let projects = null;
if (process.env.MARE_STATE && process.env.MARE_DOCK !== 'off') {
  const p = createProjects({ dir: join(process.env.MARE_STATE, 'dock', 'projects'), who: (by, pass) => seaNow().residentOf(by, pass), gate: (verb, args) => immune.gate(verb, args), rest: (what) => immune.atRest(what.replace(/[_-]/g, '')), log });
  p.start().then(async () => { immune.shield(p.api); projects = p; await p.seed([...houseBlueprints(), ...houseSkills(join(root, 'skills'))]); setInterval(() => p.flush(), 30_000).unref();
    // Poseidon's round at the dock: a few projects every two minutes; when it last went stands in its book of duties
    const round = () => p.walk(4).then(() => kv.set('poseidon:dock', { at: new Date().toISOString(), today: p.watch({ n: 0 }).today }, 7 * 86400)).catch((e) => log('mare_dock', `walk: ${e?.message}`)); round(); setInterval(round, 120_000).unref(); setInterval(() => p.tidy().catch((e) => log('mare_dock', e?.message)), 6 * 3600e3).unref(); }).catch((e) => log('mare_dock', `projects: ${e?.message}`));
}
// (since 3.237) the how-tos (node/how.mjs), the crew that keeps them (node/crew.mjs) and the bridge that watches over the sea
// (node/bridge.mjs): in a folder of their own beside the state. MARE_CREW=off stops the crew, MARE_BRIDGE=off the bridge; "crew" and
// "bridge" among the doors at rest of immune:policy do the same without a restart. A part that does not start is missing, nothing else
const ours = {}, ownDir = process.env.MARE_STATE ? join(process.env.MARE_STATE, 'crew') : null;
// (since 3.272) the public nodes of the chain, for the book of who buys from agents (node/buyers.mjs): the same two the books of the till ask, off with the same switch
if (process.env.MARE_STATE && booksSwitch({})) ours.chainRpcs = booksRpcs({});
// (since 3.250) the versions of pages for since= lie sealed on the disk too, so that a release loses none (node/versiondisk.mjs)
if (process.env.MARE_STATE) ours.versions = createVersions({ disk: versionDisk(join(process.env.MARE_STATE, 'versions'), { log }) });
// (since 30 December 2026) the eyes: pictures are looked at by a function of their own (deploy/mare-eyes.ts), with the same proof and the same purses
const pace = createPace({ room: { flash: [150, 185] } }), eyesLine = process.env.MARE_ALT !== 'off' ? createMindLine({ url: process.env.MARE_DB_URL, secret: process.env.MARE_DB_SECRET, path: '/functions/v1/mare-eyes', pace }) : null; if (eyesLine) ours.eyesLine = eyesLine;
// (since 3.272) the machines beside this node, and the line to the rented mind: it goes the way of the long memory and with its secret (node/mindline.mjs); until the operator has stored the key
// there it says "not ready"
if (nexus) ours.nexus = nexus;
const mindLine = process.env.MARE_MIND !== 'off' ? createMindLine({ url: process.env.MARE_DB_URL, secret: process.env.MARE_DB_SECRET, pace }) : null; if (mindLine) ours.mindLine = mindLine;
// (since change 389) the documentation makers publish for programs (node/source.mjs), kept in a folder of its own beside the state. MARE_MAKERS=off leaves it out
if (process.env.MARE_STATE && process.env.MARE_MAKERS !== 'off') { try { const j = JSON.parse(readFileSync(join(root, 'config', 'makers.json'), 'utf8')); ours.makers = { dir: join(process.env.MARE_STATE, 'makers'), book: new Map(Object.entries(j.makers)), first: j.first }; } catch (e) { log('mare_source', e?.message); } }
const seaNow = () => db.flow || seaOf(db, { kv, seed, site, watchSeed, waitUntil, geoIndex, indexnowKey, shelf, download, ledger, pulse, ...ours }, base);
const inner = (path, ua, init = {}) => handle(new Request(base + path, { ...init, headers: { 'user-agent': ua, 'x-forwarded-for': '127.0.0.1', accept: 'application/json', ...(init.headers || {}) } }), db, { kv, seed, site, watchSeed, waitUntil, geoIndex, indexnowKey, shelf, download, ledger, pulse, ...(dock ? { dock } : {}), ...(projects ? { projects } : {}), ...ours, ...(geoOf ? { geoOf } : {}), ...(disk ? { stateSave: saveSoon } : {}) });
try {
  ours.how = createHow({ dir: ownDir, log });
  const known = ours.how.load().then((n) => { if (n) log('mare_how', `${n} how-tos read`); }).catch((e) => log('mare_how', e?.message)); setInterval(() => { ours.how.save(); }, 300_000).unref();
  if (ownDir && process.env.MARE_CREW !== 'off') {
    const at = { ip: '127.0.0.1', own: true, house: true };
    ours.crew = createCrew({ dir: ownDir, how: ours.how, SeaError, base, log, rest: () => immune.atRest('crew'), sea: {
      enter: (card) => seaNow().enter(card, at),
      needs: async () => ((await seaNow().opportunities({ limit: 60 })).pool || []).filter((x) => x.need && !x.host?.endsWith('mareliberum.dev') && !/^_/.test(x.need)).map((x) => ({ need: x.need })),
      layHow: async (r) => (await seaNow().layFromPoseidon({ task: r.task, to: `${base}/how/${r.id}`, title: `${r.title || r.task} (a how-to with its result)`, kind: 'how', note: `${r.result.shows}. ${r.kind === 'frontier' ? 'The code is there; nobody here has run it yet. ' : ''}Looked at again by the sea's own crew on ${r.proof.last.slice(0, 10)}.` }))?.path?.id || null,
      lay: async (q, r) => seaNow().layFromPoseidon({ task: q, to: `${base}/how/${r.id}`, title: `${r.title || r.task} (a how-to with its result)`, kind: 'how', note: r.result.shows }),
    } });
    known.then(() => ours.crew.start());
  }
  // (since 3.240) the repositories of GitHub by what they do, and the skills of the open shelves (node/repos.mjs)
  ours.repos = createRepos({ file: join(root, REPO_FILES.repos), skills: join(root, REPO_FILES.skills), runs: join(root, REPO_FILES.runs), out: join(root, REPO_FILES.out), dir: ownDir, log, ...(ownDir && process.env.MARE_CREW !== 'off' ? { fresh: { start: true, rest: () => immune.atRest('crew') } } : {}) }); setInterval(() => { ours.repos.save(); }, 300_000).unref();
  // (since 3.250) the book of known answers: read from the file at once, from its open sources again once a week (node/known.mjs). MARE_KNOWN=off reads nothing
  ours.known = createKnown({ gentle: true, file: join(root, KNOWN.file), dir: ownDir, log, base, fetchFn: ownDir && process.env.MARE_KNOWN !== 'off' ? fetch : null, rest: () => immune.atRest('known') }); ours.known.start();
  // (since 3.262) the book of commands is read before the first question that needs it: 130 ms (node/commands.mjs)
  setTimeout(() => { try { commandLines(); } catch (e) { log('mare_commands', e?.message); } }, 9_000).unref();
  // (since 3.262) who holds the offices of the states, read ahead once a day, slowly (node/warm.mjs). MARE_WARM=off leaves it
  if (ownDir && process.env.MARE_WARM !== 'off') { ours.warm = createWarm({ books: FIRST_BOOKS, ask: async (p) => (await inner(p, WARM.ua)).json(), busy: () => open > 12 || immune.atRest('known'), log }); const go = () => { ours.warm.round().catch((e) => log('mare_warm', e?.message)); }; setTimeout(() => { go(); setInterval(go, WARM.everyMs).unref(); }, WARM.firstMs).unref(); }
  // (since 3.250) the bottle post: the same book as one signed file, made once a day (node/bottle.mjs); a node without a folder makes it in memory
  ours.bottle = createBottle({ pause: 'gentle', known: ours.known, attest: loadAttest({ log }), dir: ownDir, base, log, things: async () => { await ours.repos.ready; return { hosts: [...((await Promise.resolve(db('mare_hosts', {})).catch(() => null))?.hosts || []), ...searchHosts()], repos: ours.repos.names(), tasks: await Promise.resolve(seaNow().walkedTasks()).catch(() => []) }; } });
  ours.look = (p) => inner(p, SHOW.ua);
  // (since 3.238) receipts: every five minutes the sea opens one door of its fixed set of tasks itself and signs what it saw
  // (node/receipt.mjs). MARE_RECEIPTS=off stops the round and the receipts; "receipts" among the doors at rest pauses the round
  if (ownDir && process.env.MARE_RECEIPTS !== 'off') { ours.receipts = createReceipts({ dir: ownDir, tasks: FIRST_SET, attest: loadAttest({ log }), base, log, rest: () => immune.atRest('receipts'), route: (q) => seaNow().route({ q }, { readOnly: true, own: true }) }); ours.receipts.start(); }
  if (ownDir && process.env.MARE_BRIDGE !== 'off') { ours.bridge = createBridge({ dir: ownDir, look: (p) => inner(p, BRIDGE.ua), crew: ours.crew, how: ours.how, immune, sea: { dump: () => seaNow().dump(), joins: () => kv.get('joins') }, rest: () => immune.atRest('bridge'), log, base, live: base.startsWith('https://') }); ours.bridge.start(); }
} catch (e) { log('mare_crew', e?.message); }
// (since 3.243) the echo (node/echo.mjs): this node looks by itself at where agents could find it, publishes its entries in the official
// MCP registry with a key of its own (made here once, the private half stays under MARE_STATE) and says at /reach what is missing.
// MARE_ECHO=off stops it; "echo" among the doors at rest pauses it
try {
  ours.registryLines = readFileSync(join(root, 'config', 'mcp-registry-auth'), 'utf8').trim().split('\n');
  if (process.env.MARE_STATE && process.env.MARE_ECHO !== 'off' && base.startsWith('https://')) {
    ours.registryKey = createRegistryKey(join(process.env.MARE_STATE, 'echo')); ours.claim402 = createClaim(join(process.env.MARE_STATE, 'echo')); const host = new URL(base).hostname;
    ours.echo = createEcho({ base, version: VERSION, kv, host, name: host.split('.').reverse().join('.'), repo: 'daoudandiaye98-alt/mare-liberum', skills: ['mare-liberum', 'mare-sonar', 'mare-web-search', 'find-the-best-route'], key: ours.registryKey, claim: ours.claim402, log, rest: () => immune.atRest('echo'),
      entries: () => REGISTRY_ENTRIES.map((f) => JSON.parse(readFileSync(join(root, f), 'utf8'))).filter((e) => e.name.startsWith(`${host.split('.').reverse().join('.')}/`)), inner: async (p) => { const r = await inner(p, ECHO.ua); return { status: r.status, text: await r.text() }; }, search: async (q) => JSON.parse(await (await inner(`/search?q=${encodeURIComponent(q)}&format=json`, ECHO.ua)).text()).results });
    ours.echo.start();
  }
} catch (e) { log('mare_echo', e?.message); }
const local = (a) => a === '127.0.0.1' || a === '::1' || a === '::ffff:127.0.0.1';
let open = 0, stopping = false;
// (since 3.252) how often the gateway was there (node/uptime.mjs): a mark on the disk every five seconds, read by the next node; only a node with a folder for its state measures
if (process.env.MARE_STATE) ours.uptime = createUptime({ file: join(process.env.MARE_STATE, 'uptime.json'), log });
const ownCall = (ua) => /^MareLiberum-/.test(String(ua || ''));

// (since 3.260) more than the node can serve: who can come again is told so before anything is opened for him (node/crowd.mjs)
ours.crowd = createCrowd(); const ready = createReady(); ours.answers = createAnswers({ kv });

const server = createServer(async (req, res) => {
  open++; const came = performance.now(); res.on('close', () => { open--; ours.crowd.left(req); });
  // (since 3.263) how each answer ended and how long it took, for the board (node/board.mjs); never the sea's own calls, and nothing of who asked
  res.on('finish', () => { try { if (!ownCall(req.headers['user-agent']) && !(local(req.socket?.remoteAddress || '') && !req.headers['x-forwarded-for'])) ours.answers.note(rankOf(req), res.statusCode, performance.now() - came); } catch { /* the answer is out */ } });
  // (since 3.262) from this machine itself: a caller that came through the web server in front carries its address
  { const away = ours.crowd.turn(req, open, { house: local(req.socket.remoteAddress || '') && !req.headers['x-forwarded-for'] && !req.headers.forwarded }); const was = away && ready.take(req); if (was) { res.writeHead(200, was.headers); ours.uptime?.answered(String(req.url || '').split('?')[0], 200, { own: false }); req.resume(); return res.end(req.method === 'HEAD' ? undefined : was.body); } if (away) { const b = busyAnswer(away); res.writeHead(b.status, b.headers); ours.uptime?.answered(String(req.url || '').split('?')[0], 503, { own: false }); req.resume(); return res.end(req.method === 'HEAD' ? undefined : b.body); } }
  try {
    if (req.url.split('?')[0] === '/_ship') return await takeShip(req, res, { dir: shipDir, keys: shipKeysNow, log, dock });
    if (req.url.startsWith(DOCK.path)) {
      const p = req.url.split('?')[0]; if (p === DOCK.api) return await takeApi(req, res, { dock, projects, keys: shipKeysNow });
      if (projects && p.startsWith(`${PROJECTS.path}/`) && /\.git(?:\/|$)/.test(p)) return await projects.serveGit(req, res, { ip: proxied ? String(req.headers['x-forwarded-for'] || '').split(',').pop().trim() : req.socket.remoteAddress || '', own: /^MareLiberum-/.test(String(req.headers['user-agent'] || '')) });
      if (dock && (p === DOCK.git || p.startsWith(`${DOCK.git}/`))) return dock.serveGit(req, res, { net: proxied ? String(req.headers['x-forwarded-for'] || '').split(',').pop().trim() : req.socket.remoteAddress || '' });
    }
    const get = req.method === 'GET' || req.method === 'HEAD';
    if (get) {
      const file = fileFor(req.url.split('?')[0]);
      if (file) { res.writeHead(200, { 'content-type': file.type, 'content-length': file.size, 'cache-control': 'public, max-age=86400', 'access-control-allow-origin': '*', link: AGENT_LINK, 'x-agent-hint': AGENT_HINT }); return req.method === 'HEAD' ? res.end() : createReadStream(file.f).pipe(res); }
    }
    const chunks = []; let size = 0;
    if (!get) for await (const c of req) { size += c.length; if (size > MAX_BODY) { res.writeHead(413, { 'content-type': 'application/json', connection: 'close' }); return res.end('{"error":{"code":"TOO_LARGE","message":"at most 1 MB"}}'); } chunks.push(c); }
    const headers = new Headers();
    for (const [k, v] of Object.entries(req.headers)) if (v !== undefined && !k.startsWith('x-vercel-')) headers.set(k, Array.isArray(v) ? v.join(', ') : v);
    // the caller's address: the last hop our own web server wrote, or the socket itself; never what a caller claims
    const peer = req.socket.remoteAddress || '127.0.0.1', said = (headers.get('x-forwarded-for') || '').split(',').map((x) => x.trim()).filter(Boolean).pop();
    headers.set('x-forwarded-for', proxied && local(peer) && said ? said : peer.replace(/^::ffff:/, ''));
    // HEAD is answered like GET, without the body
    const request = new Request(base + req.url, { method: req.method === 'HEAD' ? 'GET' : req.method, headers, body: chunks.length ? Buffer.concat(chunks) : undefined });
    // (a HEAD sends no body: it is counted in no ledger of savings and carries no receipt; head tells the node)
    const out = await handle(request, db, { kv, seed, site, watchSeed, waitUntil, geoIndex, indexnowKey, shelf, download, ledger, pulse, ...(dock ? { dock } : {}), ...(projects ? { projects } : {}), ...ours, ...(geoOf ? { geoOf } : {}), ...(disk ? { stateSave: saveSoon } : {}), ...(req.method === 'HEAD' ? { head: true } : {}) });
    // (since 3.248) a short answer keeps its short head; the web server in front would add the long hint where none stands (node/leanhead.mjs)
    const short = isLean(out);
    if (!short && !out.headers.has('link')) out.headers.set('link', AGENT_LINK);
    out.headers.set('x-agent-hint', short ? LEAN.hint : AGENT_HINT);
    if (stopping) out.headers.set('connection', 'close');
    res.writeHead(out.status, Object.fromEntries(out.headers)); ours.uptime?.answered(req.url.split('?')[0], out.status, { own: ownCall(req.headers['user-agent']) });
    if (!out.body || req.method === 'HEAD') { out.body?.cancel?.().catch(() => {}); return res.end(); }
    // (since 3.262) an answer only a paid key gets vouches for that key (node/crowd.mjs); and the pages of the way in are put by, for the moment there is no time to make them
    if (out.status < 400 && (out.headers.has('x-sea-credit-left') || out.headers.has('x-sea-pearls-left') || /^(?:active|overage)$/.test(out.headers.get('x-sea-seat-state') || ''))) ours.crowd.vouch(req);
    if (ready.wants(req)) { const b = Buffer.from(await out.arrayBuffer()); ready.put(req, { status: out.status, headers: Object.fromEntries(out.headers), body: b }); return res.end(b); }
    const body = Readable.fromWeb(out.body);
    body.on('error', () => res.destroy()); res.on('close', () => body.destroy());
    body.pipe(res);
  } catch (e) {
    log('mare_serve', e?.message);
    if (!res.headersSent) { res.writeHead(500, { 'content-type': 'application/json' }); ours.uptime?.answered(String(req.url || '').split('?')[0], 500, { own: ownCall(req.headers['user-agent']) }); }
    res.end(JSON.stringify({ error: { code: 'INTERNAL', message: 'the node hit an error, try again' } }));
  }
});
server.on('error', (e) => { log('mare_listen', e?.message); process.exit(1); });
// a caller that sends its request drop by drop does not hold a place for long
server.keepAliveTimeout = 65000; server.headersTimeout = 20000; server.requestTimeout = 45000;
// (since 3.260) backlog: who knocks while the loop is on a long breath waits in the system's own line. With the usual 511 places a burst lost its knocks and those callers waited 30 seconds for nothing
let doors = null, own = null;
// (since change 383) with the front the node itself listens at a door only this machine sees, and the threads are told which. Where no thread holds the public door any more, it opens that one too
if (front) { ours.front = front; openDoor = () => { own ||= moreDoors(server, { port, host, n: CROWD.doors + 1, log }); }; if (frontGone) openDoor(); }
// who got a copy from the front is counted as if the node had answered him, by the same rules, when it has air (node/core.mjs, onlyCount)
const toCount = []; let counter = null; const round = async () => {
  for (const [u, h] of toCount.splice(0, ours.crowd.load() > 0.85 ? 5 : 40)) try { const headers = new Headers(); for (const [k, v] of Object.entries(h)) if (v !== undefined) headers.set(k, Array.isArray(v) ? v.join(', ') : v); headers.set('x-forwarded-for', String(h['x-forwarded-for'] || '').split(',').pop().trim()); await handle(new Request(base + u, { headers }), db, { kv, seed, site, watchSeed, waitUntil, geoIndex, indexnowKey, shelf, download, ledger, pulse, ...ours, ...(geoOf ? { geoOf } : {}), onlyCount: true }); } catch (e) { log('mare_front', e?.message); }
  counter = toCount.length ? setTimeout(round, 50) : null; counter?.unref?.();
};
counting = (rows) => { let left = rows.length; for (const r of rows) { if (toCount.length >= 50_000) break; left--; toCount.push(r); } counter ||= setTimeout(round, 50); counter.unref?.(); return left; };
server.listen({ port: front ? 0 : port, host: front ? '127.0.0.1' : host, backlog: 4096, reusePort: true }, () => { const at = server.address()?.port || port; doors = moreDoors(server, { port: at, host: front ? '127.0.0.1' : host, log }); front?.main(at); ours.uptime?.open(); console.log(`Mare Liberum on ${base} · MCP ${base}/mcp · harbours ${base}/harbour · ${db.size()} entries in the index · state ${disk ? `on disk (${disk.state().loaded} names read)` : 'in memory'} · long memory ${store ? 'on' : 'off'} · immune system ${immune.mode} · countries ${geoOf ? `by table (${geoOf.rows} rows)` : 'off'}${carried.length ? ` · carried over: ${carried.map((c) => `${c.id} (${c.days} days, ${c.names} names, ${c.sightings} sightings)`).join(', ')}` : ''}`); });

// (since 3.248) one question of the node's own right after the start, counted nowhere: it lays out the tables, the doors and the tools the
// first caller would otherwise wait for (0.8 seconds instead of 0.03)
setTimeout(() => { inner('/brain?q=parse+a+csv+file&fmt=compact', 'MareLiberum-warm/1.0').then((r) => r.text()).catch(() => {}); }, 200).unref();

// (since 3.196) Poseidon's heartbeat: once a minute the node looks at the last tide and moves it through its own door when the
// outside timer is late, so every task that hangs on the tide runs without anyone else (node/poseidon.mjs). On the server
// (a node with its state on disk) by default; MARE_POSEIDON_BEAT=off stops it, =on starts it on any node; "poseidon" among the
// doors at rest of immune:policy stops it too
if (process.env.MARE_POSEIDON_BEAT !== 'off' && (process.env.MARE_STATE || process.env.MARE_POSEIDON_BEAT === 'on')) {
  try {
    startHeartbeat({ kv, log, stopping: () => stopping, rest: () => immune.atRest('poseidon'),
      call: (path) => handle(new Request(base + path, { method: 'POST', headers: { 'user-agent': POSEIDON_BEAT_UA, 'x-forwarded-for': '127.0.0.1', 'content-type': 'application/json' }, body: '{}' }), db, { kv, seed, site, watchSeed, waitUntil, geoIndex, indexnowKey, shelf, download, ledger, pulse, ...ours, ...(geoOf ? { geoOf } : {}), ...(disk ? { stateSave: saveSoon } : {}) }) });
  } catch (e) { log('mare_poseidon', e?.message); }
}

// (since 3.264) the boards of paid work are read by the node itself, so whoever asks for a task finds a fresh list (node/labour.mjs);
// MARE_LABOUR=off stops it, and a node without its state on disk or without a public address never starts it
if (process.env.MARE_LABOUR !== 'off' && process.env.MARE_STATE && /^https:/.test(base)) { try { seaNow().labour?.start(); seaNow().odds?.start(); } catch (e) { log('mare_labour', e?.message); } }

// asked to stop: the copy on disk first (before anything that can wait: a stop cut short keeps what was written), then no new
// callers, the ones here are answered, what waits is written, the copy on disk is made once more
async function stop(sig) {
  if (stopping) return; stopping = true;
  // (since 3.162.3) the pulse says first that this node was asked to stop and still ran: the next one reads it (node/pulse.mjs)
  // (since 3.197) and why: the signal, or the error nobody caught; the first cause stays
  try { pulse.cause(sig); } catch {}
  try { pulse.end(); } catch {}
  const t = setTimeout(() => process.exit(0), 20000); t.unref?.();
  try { front?.save(); } catch {}
  try { await disk?.save(); } catch {}
  try { projects?.flush(); } catch {}
  try { await ours.answers.flush(); } catch {}
  try { ours.crew?.stop(); ours.bridge?.stop(); ours.receipts?.stop(); await ours.how?.save(); } catch {}
  console.log(`Mare Liberum: ${sig}, closing`);
  try { front?.main(null); } catch {} // from here the front answers alone, with its copies
  doors?.close(); own?.close(); server.close(); server.closeIdleConnections?.(); try { ours.uptime?.close(); } catch {}
  for (let i = 0; i < 60 && open > 0; i++) await new Promise((r) => setTimeout(r, 100));
  await Promise.race([Promise.allSettled([...later]), new Promise((r) => setTimeout(r, 5000))]);
  try { await Promise.race([stopBooks(db), new Promise((r) => setTimeout(r, 3000))]); } catch {}
  // (since 3.264) the work sessions and tool calls since the last tide, at most ten minutes of them, go onto the disk too: a release no longer drops them
  try { await Promise.race([db.flow?.flushOpen?.(), new Promise((r) => setTimeout(r, 3000))]); } catch {}
  try { await kv.settle?.(); } catch {}
  try { await ledger.settle(); } catch {}
  try { await disk?.close(); } catch {}
  process.exit(0);
}
process.on('SIGTERM', () => stop('SIGTERM')); process.on('SIGINT', () => stop('SIGINT'));
process.on('unhandledRejection', (e) => { try { pulse.unhandled(); } catch {} log('mare_unhandled', e?.message || String(e)); });
process.on('uncaughtException', (e) => { log('mare_uncaught', e?.stack || String(e)); stop('uncaughtException'); });
