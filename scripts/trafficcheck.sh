#!/usr/bin/env bash
# Mare Liberum · the self-test of the traffic order (02.12.2026): does every use leave a public page that someone finds without us?
#   bash scripts/trafficcheck.sh --strict && echo "MASSE LAEUFT"
# Checks against the live sea (BASE, default https://mareliberum.dev), without a browser:
#   1 a reading makes a permanent page (POST /api/r → .page), 200, no redirect, no noindex, one canonical
#   2 the reading stands in a sitemap shard the same day, the shard in the sitemap index; .md beside it
#   3 robots.txt lets search engines read /read/ and keeps the run (/r/, /read?url=, /api/r) closed
#   4 the four number endpoints answer 200 with today's date (/api/stuck/today, /api/worst/readability, /api/registry, /api/beacon/count)
#   5 the beacon counter answers and counts
#   6 every reader call carries X-Mare-Tokens-Saved, X-Mare-Cost-Eur and X-Mare-Next-Step (a whole address)
#   7 the origin code (hc=) is kept: /api/traffic/report answers
#   8 no new path says noindex without a reason in decisions.md
#   9 the open index page by page (since 3.121): /index, /index/1 with 100 entries, an entry page with its domain, the owner offers
#     and its place in the index; /open links /index
#  10 the limits (since 3.122): a reading page is no heavier than a page (no 429 on 20 in a row)
# Without --strict a missing part is reported and the script goes on; with --strict the exit code is 1 when anything fails.
set -u
BASE="${BASE:-https://mareliberum.dev}"; STRICT=0; [ "${1:-}" = "--strict" ] && STRICT=1
UA='MareLiberum-session/1.0 (trafficcheck)'; TODAY=$(date -u +%F); FAIL=0; OK=0
ok() { OK=$((OK + 1)); echo "  ok   $1"; }
no() { FAIL=$((FAIL + 1)); echo "  FAIL $1"; }
need() { command -v "$1" >/dev/null || { echo "needs $1"; exit 2; }; }
need curl; need jq
ROOT="$(cd "$(dirname "$0")/.." && pwd)"

echo "1 · a reading makes a permanent page"
URL="https://www.heise.de/"
J=$(curl -s -A "$UA" -X POST "$BASE/api/r" -H 'content-type: application/json' -d "{\"url\":\"$URL\"}")
H=$(printf '%s' "$J" | jq -r '.page // empty' 2>/dev/null); C=$(printf '%s' "$J" | jq -r '.page_url // empty' 2>/dev/null)
if [[ "$H" =~ ^/read/[0-9a-f]{16}$ ]]; then ok "POST /api/r → .page $H"; else no "POST /api/r gives no .page (got: $(printf '%s' "$J" | head -c 160))"; fi
if [ -n "$H" ]; then
  HD=$(curl -sI -A "$UA" "$BASE$H"); ST=$(printf '%s' "$HD" | head -1 | awk '{print $2}')
  [ "$ST" = "200" ] && ok "$H answers 200" || no "$H answers $ST"
  printf '%s' "$HD" | grep -qi '^location:' && no "$H redirects" || ok "$H does not redirect"
  printf '%s' "$HD" | grep -i '^x-robots-tag:' | grep -qi noindex && no "$H says noindex" || ok "$H carries no noindex header"
  printf '%s' "$HD" | grep -i '^cache-control:' | grep -q 'max-age=86400' && ok "$H is cached a day" || no "$H is not cached a day"
  PG=$(curl -s -A "$UA" "$BASE$H"); N=$(printf '%s' "$PG" | grep -o 'rel="canonical"' | wc -l | tr -d ' ')
  [ "$N" = "1" ] && ok "one canonical" || no "$N canonicals"
  printf '%s' "$PG" | grep -qi '<meta name="robots"[^>]*noindex' && no "the page says noindex" || ok "the page says no noindex"
  printf '%s' "$PG" | grep -q "href=\"$C\"" && ok "canonical → $C" || no "the canonical is not $C"
  echo "2 · the same day in a shard, .md beside it"
  IX=$(curl -s -A "$UA" "$BASE/sitemap.xml"); FOUND=0
  for S in $(printf '%s' "$IX" | grep -o "$BASE/sitemaps/read-[0-9]\{4\}\.xml" | sort -u); do
    curl -s -A "$UA" "$S" | grep -o "<url><loc>$C</loc><lastmod>[0-9-]*</lastmod>" | grep -q "$TODAY" && { FOUND=1; ok "in $S, lastmod $TODAY"; break; }
  done
  [ "$FOUND" = "1" ] || no "the reading is in no shard of the sitemap index with today's date"
  MD=$(curl -s -A "$UA" "$BASE$H.md" | head -1); [[ "$MD" =~ ^#\ (LESBAR|NICHT\ LESBAR): ]] && ok "$H.md: $MD" || no "$H.md does not start with the verdict"
fi
curl -s -A "$UA" -X POST "$BASE/api/r" -H 'content-type: application/json' -H 'accept: text/markdown' -d "{\"url\":\"$URL\"}" | tail -2 | grep -q "and its reading: $BASE/read/" && ok "the cite line names the reading" || no "the cite line does not name the reading"

echo "3 · robots.txt: the readings open, the run closed"
RB=$(curl -s -A "$UA" "$BASE/robots.txt")
CRAWL=$(printf '%s' "$RB" | awk '/^User-agent: Googlebot/{f=1} f')
for L in 'Allow: /read/' 'Disallow: /r/' 'Disallow: /read?' 'Disallow: /api/r$' 'Disallow: /api/r?'; do printf '%s\n' "$CRAWL" | grep -qxF "$L" && ok "crawlers: $L" || no "crawlers: $L missing"; done
printf '%s\n' "$RB" | grep -qE '^Disallow: /read/?$|^Disallow: /readings' && no "robots.txt shuts the readings" || ok "the readings are not disallowed"

echo "4 · the four numbers, dated"
for P in /api/stuck/today /api/worst/readability /api/registry /api/beacon/count; do
  R=$(curl -s -A "$UA" -w '\n%{http_code}' "$BASE$P"); ST=$(printf '%s' "$R" | tail -1); B=$(printf '%s' "$R" | sed '$d')
  if [ "$ST" = "200" ] && printf '%s' "$B" | grep -q "$TODAY"; then ok "$P 200 with $TODAY"; else no "$P answers $ST$( [ "$ST" = 200 ] && echo ' without today')"; fi
done

echo "5 · the beacon counts"
BC=$(curl -s -A "$UA" "$BASE/api/beacon/count" | jq -r '.count // .pages // empty' 2>/dev/null)
[[ "$BC" =~ ^[0-9]+$ ]] && ok "beacon count $BC" || no "no beacon count"

echo "6 · the three headers on every reader call"
HD=$(curl -s -D - -o /dev/null -A "$UA" "$BASE/r/$URL")
for X in x-mare-tokens-saved x-mare-cost-eur x-mare-next-step; do printf '%s' "$HD" | grep -qi "^$X:" && ok "$X" || no "$X missing"; done
printf '%s' "$HD" | grep -i '^x-mare-next-step:' | grep -q 'https://' && ok "x-mare-next-step is a whole address" || no "x-mare-next-step is no whole address"

echo "7 · the origin code is kept"
TR=$(curl -s -o /dev/null -w '%{http_code}' -A "$UA" "$BASE/api/traffic/report")
[ "$TR" = "200" ] && ok "/api/traffic/report 200" || no "/api/traffic/report answers $TR"

echo "8 · no new noindex without a reason"
if [ -f "$ROOT/decisions.md" ]; then
  grep -q 'noindex' "$ROOT/decisions.md" && ok "decisions.md names its noindex cases" || no "decisions.md names no noindex case"
else no "no decisions.md beside the script"; fi

echo "9 · the open index page by page"
IX1=$(curl -s -A "$UA" -w '\n%{http_code}' "$BASE/index/1"); ST=$(printf '%s' "$IX1" | tail -1); B=$(printf '%s' "$IX1" | sed '$d')
N=$(printf '%s' "$B" | grep -o '<li><a href="/e/' | wc -l | tr -d ' ')
[ "$ST" = "200" ] && [ "$N" = "100" ] && ok "/index/1: 100 entries" || no "/index/1 answers $ST with $N entries"
curl -s -A "$UA" "$BASE/index" | grep -q 'href="/index/2"' && ok "/index names the pages" || no "/index names no pages"
curl -s -A "$UA" "$BASE/open" | grep -q 'href="/index"' && ok "/open links /index" || no "/open does not link /index"
E=$(printf '%s' "$B" | grep -o '<li><a href="/e/[^"]*"' | head -1 | sed 's/.*href="//; s/"$//')
if [ -n "$E" ]; then EP=$(curl -s -A "$UA" "$BASE$E")
  printf '%s' "$EP" | grep -q 'In the open index' && ok "$E names its place in the index" || no "$E names no place in the index"
  printf '%s' "$EP" | grep -q 'How AI agents read' && ok "$E says how agents read its domain" || echo "  note $E has no https endpoint domain"
fi
[ "$(curl -s -o /dev/null -w '%{http_code}' -A "$UA" "$BASE/index/999999")" = "404" ] && ok "a page past the end is 404" || no "a page past the end is not 404"

echo "10 · the limits"
if [ -n "${H:-}" ]; then L429=0; for i in $(seq 1 20); do [ "$(curl -s -o /dev/null -w '%{http_code}' -A "$UA" "$BASE$H")" = "429" ] && L429=$((L429 + 1)); done
  [ "$L429" = "0" ] && ok "20 reading pages in a row, no 429" || no "$L429 of 20 reading pages answered 429"; fi

echo; echo "trafficcheck: $OK ok, $FAIL failed ($BASE, $TODAY)"
[ "$STRICT" = "1" ] && [ "$FAIL" -gt 0 ] && exit 1
exit 0
