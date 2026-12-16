#!/usr/bin/env bash
# Mare Liberum · get the newest build of the sea and run it (as root, every two minutes, by a timer)
#   the server builds the sea itself: when the main branch has moved, or once a day, it takes the code, pulls every
#   lake and writes the open index (as a user of its own, without rights), then switches to the new build;
#   a build that lost a large part of the sea, or does not come up healthy, is taken back and the one before runs on.
#   MARE_SOURCE=release in /etc/mare/setup makes the server fetch a finished build instead (workflow "sea", release
#   "sea-latest", checked against its SHA-256) — for a small server that should not build.
set -uo pipefail
REPO="${MARE_REPO:-daoudandiaye98-alt/mare-liberum}"
GIT="${MARE_GIT_URL:-https://github.com/$REPO}"
FROM="${MARE_RELEASE_URL:-https://github.com/$REPO/releases/download/sea-latest}"
RAW="${MARE_RAW_URL:-https://raw.githubusercontent.com/$REPO/main/deploy}"
ROOT="${MARE_ROOT:-/srv/mare}"; REL="$ROOT/releases"; CUR="$ROOT/current"; BOOT="$ROOT/boot"
OWN="${MARE_GIT_HOME:-$ROOT/git/sea.git}"; SHIP="${MARE_SHIP_DIR:-/var/lib/mare/ship}"
OPS="${MARE_OPS:-/var/lib/mare-ops}"; ENVF="${MARE_ENV:-/etc/mare/env}"; SETUP="${MARE_SETUP:-/etc/mare/setup}"
PORT="${MARE_PORT:-8787}"; SYS="${MARE_SYSTEMCTL:-systemctl}"; BUILDER="${MARE_BUILDER-marebuild}"
EVERY="${MARE_REFRESH_HOURS:-24}"; AGAIN="${MARE_RETRY_MINUTES:-120}"; WAIT="${MARE_HEALTH_TRIES:-90}"
SOURCE="${MARE_SOURCE:-$(grep -s '^MARE_SOURCE=' "$SETUP" | cut -d= -f2-)}"; SOURCE="${SOURCE:-build}"
mkdir -p "$REL" "$BOOT" "$OPS"
exec 9>"$OPS/update.lock"; flock -n 9 || exit 0
say() { echo "$(date -u +%FT%TZ) $*" | tee -a "$BOOT/status.txt"; }
now() { date +%s; }
tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT

# ---- the server's own copy of the code (since 3.160), and since 3.222 the place its main lives: nothing here needs GitHub
# What was built last (refs/heads/main) and what came in signed (refs/heads/ship: a git bundle a session signed with a key
# the database names as valid) are the sea's own main. The node only keeps such a bundle (node/ship.mjs); everything is
# checked here again, against the database itself, before git reads a byte of it. GitHub (refs/remotes/github/main) is a
# copy and an emergency exit: its main is built only when it holds everything our own has, and more. When the two went
# apart, our own stays, and it is said once. MARE_GITHUB=off in /etc/mare/setup stops asking GitHub at all.
GITHUB="${MARE_GITHUB:-$(grep -s '^MARE_GITHUB=' "$SETUP" | cut -d= -f2-)}"; GITHUB="${GITHUB:-on}"
FROM_GIT=""
ship_keys() {   # one line per key that may sign now: "<key> <expires>", as the database says (never as the node says)
  local url="${MARE_SHIP_KEYS_URL:-}" k="" u=""
  if [ -z "$url" ] && [ -f "$ENVF" ]; then u=$(grep -s '^MARE_DB_URL=' "$ENVF" | cut -d= -f2-); k=$(grep -s '^MARE_DB_KEY=' "$ENVF" | cut -d= -f2-); [ -n "$u" ] && [ -n "$k" ] && url="${u%/}/rest/v1/rpc/mare_ship_keys"; fi
  [ -n "$url" ] || return 1
  local h=(-H 'content-type: application/json'); [ -n "$k" ] && h+=(-H "apikey: $k"); [[ "$k" == eyJ* ]] && h+=(-H "authorization: Bearer $k")
  curl -fsS -m 20 "${h[@]}" -d '{}' "$url" 2>/dev/null | jq -r '.[]? | select((.pub // "") | test("^[A-Za-z0-9+/]{43}=$")) | "\(.pub) \(.expires_at)"' 2>/dev/null
}
ed_ok() {       # ed_ok <key, base64> <signature, base64> <file>: the Ed25519 signature holds (OpenSSL 3)
  local d="$tmp/ed"; rm -rf "$d"; mkdir -p "$d"
  { printf '\x30\x2a\x30\x05\x06\x03\x2b\x65\x70\x03\x21\x00'; base64 -d <<< "$1" 2>/dev/null; } > "$d/key.der"
  base64 -d <<< "$2" > "$d/sig" 2>/dev/null
  [ "$(stat -c %s "$d/key.der")" = 44 ] && [ "$(stat -c %s "$d/sig")" = 64 ] || return 1
  openssl pkeyutl -verify -pubin -keyform DER -inkey "$d/key.der" -rawin -in "$3" -sigfile "$d/sig" >/dev/null 2>&1
}
ship_one() {    # ship_one <path without ending>: a shipment checked and taken into the copy, or why not
  local f="$1" commit at sum key sig t heads
  why="not a plain file"; [ -f "$f.json" ] && [ ! -L "$f.json" ] && [ -f "$f.bundle" ] && [ ! -L "$f.bundle" ] || return 1
  why="too large"; [ "$(stat -c %s "$f.bundle")" -le $((64 * 1048576)) ] && [ "$(stat -c %s "$f.json")" -le 4096 ] || return 1
  why="the manifest"; commit=$(jq -er '.commit' "$f.json" 2>/dev/null) && at=$(jq -er '.at' "$f.json" 2>/dev/null) && sum=$(jq -er '.sha256' "$f.json" 2>/dev/null) && key=$(jq -er '.key' "$f.json" 2>/dev/null) && sig=$(jq -er '.sig' "$f.json" 2>/dev/null) || return 1
  [[ "$commit" =~ ^[0-9a-f]{40}$ && "$at" =~ ^[0-9]{10}$ && "$sum" =~ ^[0-9a-f]{64}$ && "$key" =~ ^[A-Za-z0-9+/]{43}=$ && "$sig" =~ ^[A-Za-z0-9+/]{86}==$ ]] || return 1
  why="signed too long ago"; t=$(now); [ $((t - at)) -le 86400 ] && [ $((at - t)) -le 300 ] || return 1
  why="the sum"; [ "$(sha256sum "$f.bundle" | cut -d' ' -f1)" = "$sum" ] || return 1
  why="no valid key"; [ -n "${shipkeys+x}" ] || shipkeys=$(ship_keys || true)
  awk -v k="$key" '$1 == k { f = 1 } END { exit !f }' <<< "$shipkeys" || return 1
  why="the signature"; printf 'mare-ship/v1\n%s\n%s\n%s' "$commit" "$sum" "$at" > "$tmp/ship.msg"; ed_ok "$key" "$sig" "$tmp/ship.msg" || return 1
  why="the bundle"; heads=$(git bundle list-heads "$f.bundle" 2>/dev/null); [ "$heads" = "$commit refs/ship/main" ] || return 1
  why="history the copy lacks"; git -C "$OWN" bundle verify -q "$f.bundle" >/dev/null 2>&1 && git -C "$OWN" fetch -q "$f.bundle" "+refs/ship/main:refs/heads/ship" >/dev/null 2>&1 || return 1
  echo "$commit $at" > "$OPS/ship-head"; say "ship: ${commit:0:7} came in without GitHub, signed with ${key:0:8}"
  return 0
}
own_copy() {
  [ -d "$OWN" ] || { mkdir -p "$(dirname "$OWN")" && git init -q --bare "$OWN"; } >/dev/null 2>&1 || return 1
  # (the node reads this copy for the dock, node/dock.mjs: public code, readable for every user of this machine)
  chmod a+rx "$(dirname "$OWN")" "$OWN" 2>/dev/null || true
  # what the node took in: out of its folder first (a link is moved, never followed), then checked; oldest first
  local m b n=0; mkdir -p "$OPS/ship"
  for m in "$SHIP"/*.json; do
    [ -e "$m" ] || continue; b=$(basename "$m" .json); n=$((n + 1)); [ $n -le 5 ] || break
    [[ "$b" =~ ^[0-9]{10}-[0-9a-f]{40}$ ]] || { rm -f "$m"; continue; }
    mv -f "$SHIP/$b.json" "$OPS/ship/$b.json" 2>/dev/null; mv -f "$SHIP/$b.bundle" "$OPS/ship/$b.bundle" 2>/dev/null
    ship_one "$OPS/ship/$b" || say "ship: ${b#*-} refused (${why})"
    rm -f "$OPS/ship/$b.json" "$OPS/ship/$b.bundle"
  done
  # GitHub, as long as it answers (only what changed is fetched); the very first copy of a new server may take longer
  local wait=60; git -C "$OWN" rev-parse -q --verify refs/heads/main >/dev/null 2>&1 || wait=300
  [ "$GITHUB" = off ] || timeout "$wait" git -C "$OWN" fetch -q --no-tags "$GIT" "+refs/heads/main:refs/remotes/github/main" >/dev/null 2>&1 || true
  return 0
}
own_head() {    # the commit to build: our own main; GitHub's only when it holds ours and more
  local g s m
  g=$(git -C "$OWN" rev-parse -q --verify 'refs/remotes/github/main^{commit}' 2>/dev/null); s=$(git -C "$OWN" rev-parse -q --verify 'refs/heads/ship^{commit}' 2>/dev/null); m=$(git -C "$OWN" rev-parse -q --verify 'refs/heads/main^{commit}' 2>/dev/null)
  holds() { git -C "$OWN" merge-base --is-ancestor "$2" "$1" 2>/dev/null; }   # holds <a> <b>: a has everything b has
  # our own main: what came in signed, unless something newer that holds it was built since
  HEAD_SHA="$s"; FROM_GIT=ship
  if [ -z "$s" ] || { [ -n "$m" ] && [ "$m" != "$s" ] && holds "$m" "$s"; }; then HEAD_SHA="$m"; FROM_GIT=own; fi
  if [ -n "$g" ] && { [ -z "$HEAD_SHA" ] || { [ "$g" != "$HEAD_SHA" ] && holds "$g" "$HEAD_SHA"; }; }; then HEAD_SHA="$g"; FROM_GIT=github
  elif [ -n "$g" ] && [ -n "$HEAD_SHA" ] && ! holds "$HEAD_SHA" "$g" && [ "$(cat "$OPS/apart" 2>/dev/null)" != "$g" ]; then echo "$g" > "$OPS/apart"; say "code: GitHub's main (${g:0:7}) went another way than ours (${HEAD_SHA:0:7}); ours stays"; fi
  [[ "$HEAD_SHA" =~ ^[0-9a-f]{40}$ ]] || { HEAD_SHA=""; FROM_GIT=""; }
}

# where main stands, asked once per run
HEAD_SHA=""
if [ "$SOURCE" != release ] && own_copy; then own_head; fi
if [ -z "$HEAD_SHA" ] && [ "$GITHUB" != off ] && { [ "$SOURCE" != release ] || [ -z "${MARE_RAW_URL:-}" ]; }; then HEAD_SHA=$(git ls-remote "$GIT" refs/heads/main 2>/dev/null | cut -f1); [[ "$HEAD_SHA" =~ ^[0-9a-f]{40}$ ]] || HEAD_SHA=""; fi

# ---- the rescue line: a file in the repository that is run once whenever its content has changed
# (it is read as the newest commit has it, from the server's own copy; only without that copy from GitHub, and there at the
#  commit itself: the address of the branch may hand out a copy that is five minutes old)
RESCUE="$RAW"; [ -z "${MARE_RAW_URL:-}" ] && [ -n "$HEAD_SHA" ] && RESCUE="https://raw.githubusercontent.com/$REPO/$HEAD_SHA/deploy"
if { [ -n "$FROM_GIT" ] && [ -z "${MARE_RAW_URL:-}" ] && git -C "$OWN" show "$HEAD_SHA:deploy/rescue.sh" > "$tmp/rescue.sh" 2>/dev/null && [ -s "$tmp/rescue.sh" ]; } \
   || { [ "$GITHUB" != off ] && curl -fsSL -m 30 -o "$tmp/rescue.sh" "$RESCUE/rescue.sh" 2>/dev/null; }; then
  sum=$(sha256sum "$tmp/rescue.sh" | cut -d' ' -f1)
  if [ "$(cat "$OPS/rescue.sha" 2>/dev/null)" != "$sum" ]; then
    echo "$sum" > "$OPS/rescue.sha"
    if [ -f "$OPS/rescue.seen" ]; then say "rescue: running ${sum:0:12}"; bash "$tmp/rescue.sh" >> "$BOOT/rescue.log" 2>&1; say "rescue: ended with $?"; fi
    touch "$OPS/rescue.seen"   # the file as it was when the server was made is not run
  fi
fi

# ---- the long memory: once the database knows this server's secret, it tells the server its address and public key
if [ -f "$ENVF" ] && [ -f "$SETUP" ] && ! grep -q '^MARE_DB_KEY=' "$ENVF"; then
  cfg=$(grep '^MARE_CONFIG_URL=' "$SETUP" | cut -d= -f2-)
  secret=$(grep '^MARE_DB_SECRET=' "$ENVF" | cut -d= -f2-)
  if [ -n "$cfg" ] && [ -n "$secret" ]; then
    if jq -n --arg s "$secret" '{secret:$s}' | curl -fsS -m 30 -H 'content-type: application/json' --data-binary @- -o "$tmp/cfg.json" "$cfg" 2>/dev/null \
       && u=$(jq -er '.url' "$tmp/cfg.json") && k=$(jq -er '.key' "$tmp/cfg.json") && [[ "$u" == https://* ]]; then
      { echo "MARE_DB_URL=$u"; echo "MARE_DB_KEY=$k"; } >> "$ENVF"
      say "long memory: the database knows this server; address and key are set"
      [ -e "$CUR" ] && $SYS restart mare
    fi
  fi
  unset secret k
fi

# ---- how the server is doing, for anyone who asks (no secrets)
status() {
  local mem act
  act=$($SYS is-active mare 2>/dev/null || true)
  mem=$($SYS show mare -p MemoryCurrent --value 2>/dev/null || echo 0); [[ "$mem" =~ ^[0-9]+$ ]] || mem=0
  jq -n --arg at "$(date -u +%FT%TZ)" --arg rel "$(cat "$OPS/release-id" 2>/dev/null)" --arg bad "$(cat "$OPS/release-bad" 2>/dev/null)" --arg act "$act" \
        --arg load "$(cut -d' ' -f1-3 /proc/loadavg 2>/dev/null)" --arg up "$(cut -d' ' -f1 /proc/uptime 2>/dev/null)" \
        --arg free "$(awk '/MemAvailable/ {printf "%d", $2/1024}' /proc/meminfo 2>/dev/null)" --arg swap "$(awk '/SwapTotal/ {t=$2} /SwapFree/ {f=$2} END {printf "%d", (t-f)/1024}' /proc/meminfo 2>/dev/null)" \
        --arg disk "$(df -m "$ROOT" 2>/dev/null | awk 'NR==2 {print $4}')" --arg src "$SOURCE" --arg sha "$(cat "$OPS/built-sha" 2>/dev/null)" --arg peak "$(cat "$OPS/build-peak-mb" 2>/dev/null)" \
        --argjson mem "$((mem / 1048576))" --arg mem_long "$(grep -q '^MARE_DB_KEY=' "$ENVF" 2>/dev/null && echo on || echo off)" \
        --arg building "${building:-}" --arg bmem "${building_mb:-}" --arg from "${FROM_GIT:-}" --arg shipped "$(cut -d' ' -f1 "$OPS/ship-head" 2>/dev/null)" \
        '{at:$at, release:$rel, commit:$sha, heldBack:$bad, source:$src, node:$act, nodeMemoryMB:$mem, freeMemoryMB:($free|tonumber? // null), swapUsedMB:($swap|tonumber? // null), lastBuildPeakMB:($peak|tonumber? // null), building:(if $building == "" then null else $building end), buildMemoryMB:($bmem|tonumber? // null), load:$load, uptimeSeconds:($up|tonumber? // null), freeDiskMB:($disk|tonumber? // null), longMemory:$mem_long, codeFrom:(if $from == "" then null else $from end), shipped:(if $shipped == "" then null else $shipped end)}' > "$BOOT/status.json.tmp" 2>/dev/null \
    && mv "$BOOT/status.json.tmp" "$BOOT/status.json"
  tail -n 400 "$BOOT/status.txt" > "$BOOT/status.txt.tmp" 2>/dev/null && cat "$BOOT/status.txt.tmp" > "$BOOT/status.txt"; rm -f "$BOOT/status.txt.tmp"
}
entries_of() { jq -er '.entries' "$1/data/build.json" 2>/dev/null || echo 0; }
whole() { [ -f "$1/serve.mjs" ] && { [ -f "$1/data/sea.tsv.gz" ] || [ -f "$1/data/sea.tsv" ]; } && [ "$(entries_of "$1")" -ge 1000 ]; }

# ---- a finished build, fetched (MARE_SOURCE=release)
fetch_release() {
  curl -fsSL --retry 2 -m 60 -o "$tmp/release.json" "$FROM/release.json" 2>/dev/null || return 1
  id=$(jq -er '.id' "$tmp/release.json" 2>/dev/null) || return 1
  local sum; sum=$(jq -er '.sha256' "$tmp/release.json" 2>/dev/null) || return 1
  [[ "$id" =~ ^[A-Za-z0-9][A-Za-z0-9._-]{1,79}$ ]] || { say "update: a build with a strange name is left alone"; return 1; }
  if [ "$(cat "$OPS/release-id" 2>/dev/null)" = "$id" ] || [ "$(cat "$OPS/release-bad" 2>/dev/null)" = "$id" ]; then return 1; fi
  say "update: build $id found"
  curl -fSL --retry 3 -m 1200 -o "$tmp/sea.tar.gz" "$FROM/sea.tar.gz" 2>/dev/null || { say "update: the build could not be fetched; next try in two minutes"; return 1; }
  echo "$sum  $tmp/sea.tar.gz" | sha256sum -c - >/dev/null 2>&1 || { say "update: the file does not match its sum yet; next try in two minutes"; return 1; }
  dir="$REL/$id"; rm -rf "$dir"; mkdir -p "$dir"
  tar -xzf "$tmp/sea.tar.gz" -C "$dir" --no-same-owner || { say "update: the build could not be unpacked"; rm -rf "$dir"; return 1; }
  if ! whole "$dir"; then say "update: build $id is not whole (entries: $(entries_of "$dir")); left alone"; echo "$id" > "$OPS/release-bad"; rm -rf "$dir"; return 1; fi
  return 0
}

# ---- a build made here (the default): when main has moved, or the sea is a day old
as_builder() { if [ -n "$BUILDER" ] && id "$BUILDER" >/dev/null 2>&1; then runuser -u "$BUILDER" -- "$@"; else "$@"; fi; }
# what a build is given from this script's surroundings: the path to its tools and nothing else (MARE_KEEP_ENV names more, for machines behind a proxy)
# (a build asks for the addresses of some twenty thousand stores: with the four helpers a program has by default, the
#  name lookups stand in line and the whole build takes three times as long, so it gets more of them)
clean=(env -i PATH="$PATH" HOME=/nonexistent UV_THREADPOOL_SIZE="${MARE_BUILD_THREADS:-64}"); for v in ${MARE_KEEP_ENV:-}; do [ -n "${!v:-}" ] && clean+=("$v=${!v}"); done
# after a build: the code is as the repository gave it, and nothing in the tree points somewhere else
unchanged() {
  [ -s "$tmp/code.sums" ] || return 1
  ( cd "$1" && sha256sum --quiet -c "$tmp/code.sums" >/dev/null 2>&1 ) || return 1
  find "$1" -xdev \( -type l -o -type p -o -type s -o -type b -o -type c \) -delete 2>/dev/null
  return 0
}
fetch_build() {
  local head last tried age since why sha msg stamp log peak before lost
  head="$HEAD_SHA"; [[ "$head" =~ ^[0-9a-f]{40}$ ]] || return 1
  last=$(cat "$OPS/built-sha" 2>/dev/null); tried=$(cat "$OPS/tried-sha" 2>/dev/null)
  age=$(( $(now) - $(cat "$OPS/built-at" 2>/dev/null || echo 0) )); since=$(( $(now) - $(cat "$OPS/tried-at" 2>/dev/null || echo 0) ))
  if [ "$head" != "$last" ] && [ "$head" != "$tried" ]; then why="main moved to ${head:0:7}"
  elif [ "$age" -ge $((EVERY * 3600)) ] && [ "$since" -ge $((AGAIN * 60)) ]; then why="the sea is $((age / 3600)) hours old"
  elif [ "$head" != "$last" ] && [ "$since" -ge $((AGAIN * 60)) ]; then why="trying ${head:0:7} again"
  else return 1; fi
  echo "$head" > "$OPS/tried-sha"; now > "$OPS/tried-at"
  stamp=$(date -u +%Y%m%d-%H%M%S); id="$stamp-${head:0:7}"; dir="$REL/$id"; log="$BOOT/build.log"
  say "build: $id ($why)"
  # what a build that was cut off left behind makes room (a finished build is whole and carries no .git)
  local old; for old in "$REL"/*/; do
    [ -d "$old" ] || continue; old="${old%/}"
    [ "$(readlink -f "$old")" = "$(readlink -f "$CUR" 2>/dev/null)" ] && continue
    if [ -d "$old/.git" ] || ! whole "$old"; then rm -rf "$old"; fi
  done
  rm -rf "$dir"
  # (the code comes from the server's own copy, at the commit chosen above; without the copy, from GitHub as before)
  local src="$GIT"; if [ -n "$FROM_GIT" ] && git -C "$OWN" update-ref refs/heads/main "$head" 2>/dev/null; then src="file://$OWN"; fi
  if ! git clone -q --depth 1 --branch main "$src" "$dir" > "$log" 2>&1; then say "build: the code could not be fetched"; rm -rf "$dir"; return 1; fi
  [ "$FROM_GIT" = ship ] && say "build: $id comes from the server's own copy (it reached the server without GitHub)"
  sha=$(git -C "$dir" rev-parse HEAD 2>/dev/null)
  # what the commit says is read now, while the tree is still as it was fetched: once the build owns the tree, git
  # (rightly) no longer answers root there
  msg=$(git -C "$dir" log -1 --format=%B 2>/dev/null)
  # what the builds before learned about the stores' home pages travels on, so no store is read twice
  if [ -f "$OPS/store-pages.json" ] && [ "$(stat -c %s "$OPS/store-pages.json")" -gt "$(stat -c %s "$dir/store-pages.json" 2>/dev/null || echo 0)" ]; then cp "$OPS/store-pages.json" "$dir/store-pages.json"; fi
  # what root will install and what the node will run is noted as the repository gave it, before the build (which
  # reads tens of thousands of strange pages) gets the tree into its hands
  rm -rf "$tmp/deploy"; cp -a "$dir/deploy" "$tmp/deploy" 2>/dev/null || true
  ( cd "$dir" && find node serve.mjs package.json deploy -type f -print0 2>/dev/null | sort -z | xargs -0 sha256sum ) > "$tmp/code.sums" 2>/dev/null
  [ -n "$BUILDER" ] && id "$BUILDER" >/dev/null 2>&1 && chown -R "$BUILDER" "$dir"
  if ! (cd "$dir" && as_builder "${clean[@]}" node tools/doors-proof.mjs >> "$log" 2>&1); then say "build: $id is held back, a proof does not hold (see /_boot/build.log)"; rm -rf "$dir"; return 1; fi
  # a change of the code alone (a fix, a page, a guard) need not draw the whole sea again. When the commit says
  # [keep-sea], the sea of the build that runs now travels on beside the new code, and the node is back within a
  # minute instead of a quarter of an hour: a mend reaches the sea at once, and the lakes are not asked again.
  # The sea itself is drawn fresh once a day as before; how old it is stays written down.
  before=$(readlink -f "$CUR" 2>/dev/null || true)
  if [[ "$why" != "the sea is"* ]] && [ -n "$before" ] && whole "$before" && [ -f "$before/data/sea.tsv.gz" ] && grep -q '\[keep-sea\]' <<< "$msg"; then
    # (what the code itself carries — the pages read first, the ledger's memory, fonts, faces, the open source — is
    #  laid out again from the new code, the way the build does it: tools/lay.mjs)
    if [ ! -e "$dir/data" ] && [ -f "$dir/tools/lay.mjs" ] && cp -a "$before/data" "$dir/data" && { [ -z "$BUILDER" ] || ! id "$BUILDER" >/dev/null 2>&1 || chown -R "$BUILDER" "$dir/data"; } \
       && (cd "$dir" && as_builder "${clean[@]}" node tools/lay.mjs >> "$log" 2>&1) && unchanged "$dir" && whole "$dir"; then
      rm -rf "$dir/.git"; chown -R root:root "$dir" 2>/dev/null || true
      echo "$sha" > "$tmp/sha"; : > "$tmp/kept"
      say "build: $id carries the sea on ($(entries_of "$dir") entries, drawn with $(basename "$before")); only the code is new"
      return 0
    fi
    say "build: $id could not carry the sea on; it is drawn fresh"; rm -rf "$dir/data"
  fi
  # the build runs beside the node that answers, at a lower priority; its memory is watched and written down
  # (when memory runs short, the build is the one that gives way, never the node)
  local run=(nice -n 10); command -v choom >/dev/null 2>&1 && run+=(choom -n 800 --); [ -n "$BUILDER" ] && id "$BUILDER" >/dev/null 2>&1 && run+=(runuser -u "$BUILDER" --)
  # the build may use half of the machine's memory, at most 3 GB
  # (measured on 4 GB with 382 000 entries: the sea alone holds 1392 MB of the heap while it is written, so a heap
  #  of 1459 MB broke off (exit 134); with 1909 MB the build peaks at 2332 MB beside a node of 1190 MB)
  local heap; heap=$(awk '/MemTotal/ {h = int($2 / 2048); if (h > 3072) h = 3072; if (h < 1024) h = 1024; print h}' /proc/meminfo 2>/dev/null); heap="${MARE_BUILD_HEAP_MB:-${heap:-2048}}"
  run+=("${clean[@]}" NODE_OPTIONS="--max-old-space-size=$heap ${MARE_NODE_OPTIONS:-}" node tools/build.mjs)
  ( cd "$dir" && exec "${run[@]}" >> "$log" 2>&1 ) &
  local pid=$! top=0 rss beat=0
  building="$id"
  while kill -0 "$pid" 2>/dev/null; do
    rss=$(ps -o rss= --ppid "$pid" -p "$pid" 2>/dev/null | sort -n | tail -1 | tr -d ' '); [[ "$rss" =~ ^[0-9]+$ ]] && [ "$rss" -gt "$top" ] && top=$rss
    # how the machine is doing while it builds can be read at /_boot/status.json, once a minute
    if [ $((beat % 20)) -eq 0 ]; then building_mb=$((top / 1024)); status; fi; beat=$((beat + 1))
    sleep 3
  done
  wait "$pid"; local ended=$?
  building=""; building_mb=""
  echo $((top / 1024)) > "$OPS/build-peak-mb"
  if [ $ended -ne 0 ] || ! whole "$dir"; then say "build: $id did not finish (exit $ended, entries: $(entries_of "$dir"), peak $((top / 1024)) MB; see /_boot/build.log)"; rm -rf "$dir"; return 1; fi
  if ! unchanged "$dir"; then say "build: $id is held back, the build changed the code it was given"; rm -rf "$dir"; return 1; fi
  [ -f "$dir/store-pages.json" ] && cp "$dir/store-pages.json" "$OPS/store-pages.json"
  # nothing large may be lost against the build that runs now
  before=$(readlink -f "$CUR" 2>/dev/null || true)
  if [ -n "$before" ] && [ -f "$before/data/build.json" ] && ! grep -q '\[force-sea\]' <<< "$msg"; then
    local seen; seen=$(cd "$dir" && as_builder "${clean[@]}" node -e 'import("./tools/release.mjs").then(async ({ compare, tired }) => { const fs = await import("node:fs"); const j = (f) => JSON.parse(fs.readFileSync(f, "utf8")); const now = j("data/build.json"), was = j(process.argv[1]); console.log(compare(now, was).join("; ")); console.log((tired ? tired(now, was) : []).join("; ")); })' "$before/data/build.json" 2>> "$log")
    lost=$(sed -n 1p <<< "$seen")
    if [ -n "$lost" ]; then say "build: $id is held back, it lost part of the sea ($lost); the build before runs on"; rm -rf "$dir"; return 1; fi
    # a lake that rests for a day does not hold the sea back, but it is said
    [ -n "$(sed -n 2p <<< "$seen")" ] && say "build: $id goes on although a lake did not answer today ($(sed -n 2p <<< "$seen"))"
  fi
  # the node reads the compressed index; the plain copy and the lakes' raw rows make room
  rm -f "$dir"/data/*.ndjson; [ -f "$dir/data/sea.tsv.gz" ] && rm -f "$dir/data/sea.tsv"
  rm -rf "$dir/.git"; chown -R root:root "$dir" 2>/dev/null || true
  echo "$sha" > "$tmp/sha"
  say "build: $id is ready ($(entries_of "$dir") entries, peak $((top / 1024)) MB)"
  return 0
}

# the pieces of this folder travel with the build: units, the web server's config, this script
apply() {
  local d="$1/deploy" changed=0
  [ -d "$tmp/deploy" ] && d="$tmp/deploy"
  [ -d "$d" ] || return 0
  [ "${MARE_APPLY:-1}" = 1 ] || return 0
  for u in mare.service mare-update.service mare-update.timer mare-watch.service mare-watch.timer; do
    if [ -f "$d/$u" ] && ! cmp -s "$d/$u" "/etc/systemd/system/$u"; then install -m 644 "$d/$u" "/etc/systemd/system/$u"; changed=1; fi
  done
  [ $changed = 1 ] && $SYS daemon-reload
  if [ -f "$d/Caddyfile" ] && ! cmp -s "$d/Caddyfile" /etc/caddy/Caddyfile; then
    if caddy validate --config "$d/Caddyfile" --adapter caddyfile > "$BOOT/caddy-check.txt" 2>&1; then install -m 644 "$d/Caddyfile" /etc/caddy/Caddyfile && $SYS reload caddy && say "update: the web server has its new config"; elif ! grep -q "does not hold: $(sha256sum "$d/Caddyfile" | cut -c1-12)" "$BOOT/status.txt" 2>/dev/null; then say "update: the new web server config does not hold: $(sha256sum "$d/Caddyfile" | cut -c1-12) (see /_boot/caddy-check.txt); the old one stays"; fi
  fi
  if [ -f "$d/update.sh" ] && bash -n "$d/update.sh" 2>/dev/null && ! cmp -s "$d/update.sh" /usr/local/bin/mare-update; then install -m 755 "$d/update.sh" /usr/local/bin/mare-update; fi
  # the watch (a node that hangs is started again) and the server's armour, put on again whenever it was changed
  if [ -f "$d/watch.sh" ] && bash -n "$d/watch.sh" 2>/dev/null && ! cmp -s "$d/watch.sh" /usr/local/bin/mare-watch; then install -m 755 "$d/watch.sh" /usr/local/bin/mare-watch; fi
  [ -x /usr/local/bin/mare-watch ] && [ -f /etc/systemd/system/mare-watch.timer ] && $SYS enable --now mare-watch.timer >/dev/null 2>&1
  if [ -f "$d/harden.sh" ] && bash -n "$d/harden.sh" 2>/dev/null; then
    local hs; hs=$(sha256sum "$d/harden.sh" | cut -d' ' -f1)
    if [ "$hs" != "$(cat "$OPS/harden.sha" 2>/dev/null)" ]; then echo "$hs" > "$OPS/harden.sha"; bash "$d/harden.sh" >> "$OPS/harden.log" 2>&1 || true; fi
  fi
  return 0
}

healthy() {
  local i n want="$1"
  for i in $(seq 1 "$WAIT"); do
    n=$(curl -fsS -m 5 --noproxy '*' -A 'MareLiberum-self/1.0 (update check)' "http://127.0.0.1:$PORT/stats" 2>/dev/null | jq -r '.entries' 2>/dev/null)
    if [[ "$n" =~ ^[0-9]+$ ]] && [ "$n" -ge $((want * 9 / 10)) ]; then return 0; fi
    sleep 2
  done
  return 1
}

id=""; dir=""
if [ "$SOURCE" = release ]; then fetch_release || { status; exit 0; }; else fetch_build || { status; exit 0; }; fi
chmod -R a+rX "$dir"
want=$(entries_of "$dir")
prev=$(readlink -f "$CUR" 2>/dev/null || true)
ln -sfn "$dir" "$CUR.new" && mv -T "$CUR.new" "$CUR"
apply "$dir"
$SYS enable mare >/dev/null 2>&1
$SYS restart mare
if healthy "$want"; then
  # (a build that carried the sea on leaves its age as it was: the daily build still comes on time)
  echo "$id" > "$OPS/release-id"; [ -f "$tmp/sha" ] && { cat "$tmp/sha" > "$OPS/built-sha"; [ -f "$tmp/kept" ] || now > "$OPS/built-at"; }
  say "update: build $id runs ($want entries)"
  # the three newest builds stay; older ones make room
  ls -1dt "$REL"/*/ 2>/dev/null | tail -n +4 | while read -r old; do [ "$(readlink -f "$old")" != "$(readlink -f "$CUR")" ] && rm -rf "$old"; done
else
  say "update: build $id did not come up healthy; taking it back"
  echo "$id" > "$OPS/release-bad"
  if [ -n "$prev" ] && [ -d "$prev" ]; then ln -sfn "$prev" "$CUR.new" && mv -T "$CUR.new" "$CUR"; $SYS restart mare; say "update: the build before runs again"; fi
fi
status
