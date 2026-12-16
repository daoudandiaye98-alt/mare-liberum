# The node on its own server

Everything mareliberum.dev runs on. No key and no password is in this folder.

| File | What it is |
|---|---|
| `cloud-init.yaml` | What a fresh server is told when it is made: fetch `bootstrap.sh` and run it. |
| `bootstrap.sh` | Turns a fresh Ubuntu server into a node: Node.js 22, Caddy, the user `mare`, a firewall, the units, the first build. Safe to run again. |
| `update.sh` | Runs every two minutes: builds the sea when `main` has moved or a day has passed, runs the new build, takes it back if it is not healthy. |
| `Caddyfile` | The web server in front: TLS for the names listed in it, static files, everything else to the node. `Caddyfile.plain` is used only when the full one does not hold. |
| `mare.service`, `mare-update.service`, `mare-update.timer` | The node as a service, and the timer of the updater. |
| `rescue.sh` | Run once whenever its content changes. The way to mend a server nobody can sign in to. |
| `mare-node-config.ts` | The database function that tells a server where the long memory is (see below). |

## How a build reaches the server

The server builds the sea itself.

1. Every two minutes `update.sh` looks at the `main` branch. When it has moved, or the sea is a day old, it takes the code into a fresh folder.
2. The proofs of the doors run. Then `tools/build.mjs` pulls every lake and writes the open index, as the user `marebuild`, who can read nothing of the node's and is given nothing from its surroundings. The node that answers keeps answering; when memory runs short, the build is the one that gives way.
3. A build that lost a large part of the sea against the one that runs is held back (`[force-sea]` in the commit message says it is meant).
4. The server switches to the new folder, restarts the node and asks it `/stats`. If the node does not answer with at least nine tenths of the entries the build promised, the build before runs again.
5. The three newest builds stay on disk.

The living sea (the day's census, tides, notes, jobs) is kept in `/var/lib/mare/sea.ndjson` and survives every restart.

A small server that should not build can fetch a finished build instead: the workflow `sea` (started by hand) publishes the node as one file with its SHA-256; `MARE_SOURCE=release` in `/etc/mare/setup` makes `update.sh` fetch and check that file.

## Code without GitHub (since 3.160)

GitHub is one way in, not the only one. The server keeps its own copy of the code in `/srv/mare/git/sea.git`: the whole history of `main` as GitHub has it, and what reached the server without GitHub.

1. A session makes a key of its own: `node tools/ship.mjs key 6` (Ed25519; the private half stays in `~/.mare-ship`, mode 600, and dies with the session). It prints the public half and one line of SQL.
2. Daouda, as the owner of the database, makes the key valid himself: he pastes that line into the Supabase SQL editor and runs it (`insert into mare_ship.keys …`; at most seven days). A session never makes its own key valid; that one step stays with a person. No API role can read or write `mare_ship.keys`; the node and the server read the valid keys through `public.mare_ship_keys()` (`deploy/mare-ship.sql`).
3. `node tools/ship.mjs send` bundles HEAD as `refs/ship/main` (only what the running commit lacks), signs `mare-ship/v1\n<commit>\n<sha256>\n<time>` and posts it to `https://hz.mareliberum.dev/_ship` (up to 64 MB there, 1 MB on every other address).
4. The node keeps the bundle only when the signature holds for a valid key and the bytes match the signed sum (`node/ship.mjs`); it never runs anything.
5. Within two minutes `update.sh` (root) moves it out of the node's folder, checks everything again against the database itself (form, time within a day, sum, key, signature with OpenSSL, one ref), takes it into its copy as `refs/heads/ship` and builds it like any commit (`[keep-sea]` works). `/_boot/status.json` says `codeFrom: "ship"` and `shipped`.

Since 3.222 the server's own `main` leads: what was built last and what came in signed. GitHub's `main` is built only when it holds everything ours has, and more (a copy and an emergency exit); when the two went apart, ours stays and `/_boot/status.txt` says so once. `MARE_GITHUB=off` in `/etc/mare/setup` stops asking GitHub at all. `codeFrom` in the status says `ship`, `own` or `github`.

## The dock: our own place for the code (since 3.222)

`https://mareliberum.dev/dock` shows files, history, branches and changes, and `git clone https://mareliberum.dev/dock/mare-liberum.git` takes the code. It runs inside the node (`node/dock.mjs`), in `/var/lib/mare/dock`; no further service, no account. A session works like this:

1. `node tools/dock.mjs key 12 Werft` makes a key and prints one line of SQL (`select * from mare_ship.knock(…)`). The line makes the key valid only while the owner's standing permit is open. The permit is Daouda's alone: he opens it with `select mare_ship.open_dock(days => 90, hours => 24);` (`deploy/mare-dock.sql`) and ends it, with every key, with `select mare_ship.close_dock();`. Without a permit he makes a single key valid himself, as above.
2. `node tools/dock.mjs open "<title> [keep-sea]" --body text.md` sends the branch and opens a change (numbers from 300; the changes made at GitHub keep theirs).
3. `node tools/prove.mjs --report <n>` runs every proof and hangs the result on the change.
4. `node tools/dock.mjs merge <n> --wait` waits for the next minute in which `main` may move (not from :35 to :05, 25 minutes after the last move, no build running, enough memory), merges, sends `main` signed, waits until it runs, and then gives a copy to the remote that is not the dock (GitHub), if there is one.

Data alone (flow/, seeds, store-pages.json) goes to `main` without a change: `node tools/dock.mjs deliver`. When only a few proofs have to run again after a small mend: `node tools/prove.mjs <names> --report <n> --base <commit>`; the page says which results were carried over.

The standing permit has been open since 16 Dec 2026, 12:13 (Daouda's yes of 12:11), until 16 March 2027.

## Projects of everyone (since 3.224)

Residents of the sea keep code, skills and blueprints of agents at the dock (`node/projects.mjs`; the guide for agents: `/dock/start.md`), in `/var/lib/mare/dock/projects`: one bare repository and one small book each. Every push is read by `node/dockhook.mjs`, a process of its own, before git takes it. Everything that happens is written into the book of the watch (`/dock/watch`). Switches in `immune:policy`: `dock` among the doors at rest stops all writing there, `dock:<maker>/<name>` hides one project. A change others send to a blueprint of the shipyard (`werft/…`) is read and then merged with `node tools/dock.mjs house merge werft/<name> <n>`.

The node cannot change what the server runs: the updater checks every delivery again by itself. `MARE_DOCK=off` turns the dock off.

## The long memory

Pathways, private minds, the record of the doors and residents live in the sea's database, so no restart and no new server can lose them. A server never gets a secret from outside:

1. `bootstrap.sh` makes the server's secret (`openssl rand -hex 32`) and shows only its SHA-256 (`/_boot/status.txt`, the line `writer:`).
2. That SHA-256 is added to `mare.keys` in the database. From then on the database answers this server.
3. The server asks `MARE_CONFIG_URL` (given in `cloud-init.yaml`) with its secret; the database function `mare-node-config` checks it and answers with the address and the public key of the database. The updater writes both to `/etc/mare/env` and restarts the node.

## How the server is doing

`https://hz.mareliberum.dev/_boot/status.json` (build, commit, memory, load), `status.txt` (what happened, newest last), `build.log`, `bootstrap.log`. No secrets are written there.
