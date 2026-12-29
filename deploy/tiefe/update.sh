#!/usr/bin/env bash
# Mare Liberum · tiefe follows the code of the sea (as root, every two minutes, by a timer). It takes tiefe/, the two files of node/ it needs and deploy/tiefe/ from
# the branch named in /etc/mare-tiefe/setup (main, once that branch is part of it), and changes nothing when they are as they were. A build whose browser does not open is taken back.
set -uo pipefail
ROOT=/srv/tiefe; REL=$ROOT/releases; CUR=$ROOT/current; BOOT=$ROOT/boot; OPS=/var/lib/tiefe-ops; SETUP=/etc/mare-tiefe/setup
BRANCH=$(grep -s '^BRANCH=' "$SETUP" | cut -d= -f2-); BRANCH="${BRANCH:-main}"; GIT=$(grep -s '^GIT=' "$SETUP" | cut -d= -f2-); GIT="${GIT:-https://mareliberum.dev/dock/mare-liberum.git}"
mkdir -p "$REL" "$BOOT" "$OPS"; exec 9>"$OPS/lock"; flock -n 9 || exit 0
say() { echo "$(date -u +%FT%TZ) $*" | tee -a "$BOOT/status.txt"; }
healthy() { local i; for i in $(seq 1 40); do curl -fsS -m 3 http://127.0.0.1:8790/health 2>/dev/null | jq -e '.ok and .browser.up' >/dev/null 2>&1 && return 0; sleep 1; done; return 1; }
status() {
  local h; h=$(curl -fsS -m 3 http://127.0.0.1:8790/health 2>/dev/null || echo null)
  jq -n --arg at "$(date -u +%FT%TZ)" --arg rel "$(basename "$(readlink -f "$CUR" 2>/dev/null)" 2>/dev/null)" --arg b "$BRANCH" --arg load "$(cut -d' ' -f1-3 /proc/loadavg)" --arg free "$(awk '/MemAvailable/ {printf "%d", $2/1024}' /proc/meminfo)" --arg disk "$(df -m / | awk 'NR==2 {print $4}')" --arg chrome "$(google-chrome-stable --version 2>/dev/null)" --arg wall "$(nft list table inet tiefe_guard >/dev/null 2>&1 && echo up || echo down)" --arg priv "$(ip -4 -o addr show 2>/dev/null | awk '$4 ~ /^10\.7\./ {print $4}' | head -1)" --argjson h "$h" \
    '{at: $at, release: $rel, branch: $b, wall: $wall, private: $priv, load: $load, freeMemoryMB: ($free|tonumber? // null), freeDiskMB: ($disk|tonumber? // null), chrome: $chrome, health: $h}' > "$BOOT/status.json.tmp" 2>/dev/null && mv "$BOOT/status.json.tmp" "$BOOT/status.json"
  tail -n 300 "$BOOT/status.txt" > "$BOOT/status.txt.tmp" 2>/dev/null && cat "$BOOT/status.txt.tmp" > "$BOOT/status.txt"; rm -f "$BOOT/status.txt.tmp"
}
trap status EXIT
refs=$(timeout 40 git ls-remote "$GIT" "refs/heads/$BRANCH" refs/heads/main 2>/dev/null) || exit 0
of() { awk -v b="refs/heads/$1" '$2 == b {print $1}' <<<"$refs"; }
head=$(of "$BRANCH")
# made from a branch that has become part of the sea (it is gone, or the sea itself names its machines): from then on main, for good
if [ "$BRANCH" != main ] && [ -n "$(of main)" ] && { [ -z "$head" ] || curl -fsS -m 8 -A 'MareLiberum-self/1.0 (tiefe)' https://mareliberum.dev/.well-known/nexus.json 2>/dev/null | jq -e '(.nodes | length) > 1' >/dev/null 2>&1; }; then
  say "update: $BRANCH is part of main now; this machine follows main"; BRANCH=main; head=$(of main); mkdir -p "$(dirname "$SETUP")"; { grep -sv '^BRANCH=' "$SETUP"; echo 'BRANCH=main'; } > "$SETUP.new" && mv "$SETUP.new" "$SETUP"
fi
[[ "$head" =~ ^[0-9a-f]{40}$ ]] || exit 0
[ "$head" = "$(cat "$OPS/seen" 2>/dev/null)" ] && exit 0
tmp=$(mktemp -d); trap 'rm -rf "$tmp"; status' EXIT
timeout 300 git clone -q --depth 1 --branch "$BRANCH" "$GIT" "$tmp/sea" >/dev/null 2>&1 || { say "update: ${head:0:7} could not be fetched"; exit 0; }
cd "$tmp/sea" || exit 0; [ -f tiefe/serve.mjs ] && [ -f node/nexus.mjs ] && [ -d deploy/tiefe ] || { say "update: ${head:0:7} has nothing for this machine"; echo "$head" > "$OPS/seen"; exit 0; }
sum=$(find tiefe deploy/tiefe node/nexus.mjs node/attest.mjs -type f -print0 | sort -z | xargs -0 sha256sum | sha256sum | cut -d' ' -f1)
if [ "$sum" = "$(cat "$OPS/sum" 2>/dev/null)" ]; then echo "$head" > "$OPS/seen"; exit 0; fi
for f in tiefe/*.mjs node/nexus.mjs node/attest.mjs; do node --check "$f" 2>/dev/null || { say "update: ${head:0:7} is left alone, $f does not hold"; echo "$head" > "$OPS/seen"; exit 0; }; done
id="$(date -u +%Y%m%d-%H%M%S)-${head:0:7}"; dir="$REL/$id"; before=$(readlink -f "$CUR" 2>/dev/null || true); mkdir -p "$dir/node"
cp -r tiefe deploy "$dir/" && cp node/nexus.mjs node/attest.mjs "$dir/node/" && printf '{"type":"module"}\n' > "$dir/package.json" && echo "TIEFE_COMMIT=${head:0:12}" > "$dir/.commit"; chown -R root:root "$dir"; chmod -R a+rX "$dir"
# the wall first: when its rules do not hold, nothing else is changed
if ! nft -c -f "$dir/deploy/tiefe/guard.nft" 2>/dev/null; then say "update: ${head:0:7} is left alone, the wall does not hold"; rm -rf "$dir"; echo "$head" > "$OPS/seen"; exit 0; fi
install -m 644 "$dir/deploy/tiefe/guard.nft" /etc/mare-tiefe/guard.nft; install -m 644 "$dir/deploy/tiefe/tiefe-guard.service" "$dir/deploy/tiefe/tiefe.service" "$dir/deploy/tiefe/tiefe-update.service" "$dir/deploy/tiefe/tiefe-update.timer" /etc/systemd/system/
systemctl daemon-reload; systemctl enable tiefe-guard.service tiefe.service >/dev/null 2>&1; systemctl restart tiefe-guard.service || { say "update: the wall did not stand; the browser stays shut"; systemctl stop tiefe.service; exit 0; }
if ! cmp -s "$dir/deploy/tiefe/Caddyfile" /etc/caddy/Caddyfile; then if caddy validate --config "$dir/deploy/tiefe/Caddyfile" --adapter caddyfile > "$BOOT/caddy-check.txt" 2>&1; then install -m 644 "$dir/deploy/tiefe/Caddyfile" /etc/caddy/Caddyfile; systemctl reload caddy 2>/dev/null || systemctl restart caddy; say "update: the web server has its new config"; else say "update: the web server's new config does not hold (see /_boot/caddy-check.txt)"; fi; fi
ln -sfn "$dir" "$CUR.new" && mv -Tf "$CUR.new" "$CUR"; systemctl restart tiefe.service
if healthy; then echo "$sum" > "$OPS/sum"; echo "$head" > "$OPS/seen"; say "update: $id runs ($(google-chrome-stable --version 2>/dev/null))"
else
  say "update: $id did not open its browser"; journalctl -u tiefe -n 30 --no-pager -o cat 2>/dev/null | tail -30 > "$BOOT/last-fall.txt"; echo "$head" > "$OPS/seen"
  if [ -n "$before" ] && [ -d "$before" ]; then ln -sfn "$before" "$CUR.new" && mv -Tf "$CUR.new" "$CUR"; systemctl restart tiefe.service; say "update: $(basename "$before") runs again"; fi
fi
if [ -f "$dir/deploy/tiefe/update.sh" ] && bash -n "$dir/deploy/tiefe/update.sh" && ! cmp -s "$dir/deploy/tiefe/update.sh" /usr/local/bin/tiefe-update; then install -m 755 "$dir/deploy/tiefe/update.sh" /usr/local/bin/tiefe-update; say "update: the updater has its newest script"; fi
ls -1dt "$REL"/*/ 2>/dev/null | tail -n +4 | while read -r o; do [ "$(readlink -f "$o")" = "$(readlink -f "$CUR")" ] || rm -rf "$o"; done
exit 0
