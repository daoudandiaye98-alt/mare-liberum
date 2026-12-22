#!/bin/sh
# Ask Mare Liberum without telling it the question: sh quiet.sh "population of Nigeria"
# Your task is hashed here. Only 3 of the 64 characters leave this machine; the answer is picked out here.
S=" a an the of for in on at by is are was be do does did how what which much many can could i me my we you your please tell show give get find look up current currently latest newest now today still it its there this that with and mean meaning live s t re right most recent recently one will would should has have had been say said high exactly about need want know count total annual year whats der die das den dem des ein eine einer eines einem einen von vom für im am bei ist sind wird wie welche welcher viele viel gibt es bitte zeig nenne mir aktuell aktuelle aktueller aktuellen neueste neuesten heute jetzt noch und hat haben bedeutet heißt hoch gerade eigentlich denn jahr le la les l un une du de d en et est sont quel quelle combien il y actuel actuelle dernière dernier compte à au aux el los las del son cuál cuántos cuántas hay tiene última último actual hoy "
W=$(printf '%s\n' "$*" | LC_ALL=C sed -E 's/¿|¡|«|»|“|”|„|‘|’|…|–|—/ /g' | LC_ALL=C tr 'A-Z' 'a-z' | LC_ALL=C tr -cs 'a-z0-9+#.\200-\377' '\n' |
  LC_ALL=C sed -e 's/^\.*//' -e 's/\.*$//' -e 's/\([a-z0-9]\{4\}\)ss*$/\1/' |
  while read -r w; do case "$S" in *" $w "*) ;; *) [ -n "$w" ] && echo "$w" ;; esac; done | LC_ALL=C sort -u | tr '\n' ' ')
[ -n "$W" ] || { echo "no task in these words" >&2; exit 2; }
K=$(printf '%s' "${W% }" | { sha256sum 2>/dev/null || shasum -a 256; } | cut -c1-16)
[ "$QUIET_KEY" ] && { echo "$K"; exit; }
A=$(curl -sf -m 10 "${MARE:-https://mareliberum.dev}/brain/quiet/$(printf %.3s "$K")" | grep "^$K") ||
  { echo "not known here: search yourself" >&2; exit 1; }
printf '%s\n' "$A" | cut -f2-
