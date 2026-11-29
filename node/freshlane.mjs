// Mare Liberum · the fast lane kept fresh (since 3.97, "Die Schnellspur frisch vor Cyber Monday"): on 29 Nov 2026 /decide
// answered e-reader, robot vacuum, bluetooth speaker and wireless earbuds from readings of the current 299 to 341 minutes
// old. The current asks the stores need after need, about nine needs every ten minutes through four hundred needs, so one
// need comes round again only after seven or eight hours; the answers that OpenAI's search reads most were the oldest.
//   hot      the needs /decide was asked for (by anyone, a crawler too) are kept in a short list, newest first, at most
//            FRESH.hotMax; only needs the current already reads are listed, never a caller's own words
//   ahead    until the end of FRESH.until (UTC) and while the node has more than FRESH.freeMB of free memory, each tide asks
//            up to FRESH.perTide of those needs again first: the ones whose reading is older than FRESH.hotMin minutes, the
//            oldest first (a reading from before 3.95, without its cheapest offer, is old enough); the rest follows in turn
//   stale    a fast answer read more than FRESH.staleMin minutes ago says so: decision.stale is true and its sentence begins
//            with "Read <n> hours ago; prices may have moved. Check now, free: check_price."; its reasons stay as they were
// Everything here is pure and imports nothing: node/eco.mjs (the tide) and node/decidecheck.mjs (the sentence) call it.

export const FRESH = Object.freeze({ staleMin: 120, hotMin: 90, perTide: 2, hotMax: 60, until: '2026-11-30', freeMB: 800,
  rule: 'a fast answer read more than 120 minutes ago carries stale: true and its sentence says how many hours ago it was read; until the end of 30 Nov 2026 (UTC) each tide first asks again up to two needs /decide was asked for whose reading is older than 90 minutes, while the node has more than 800 MB of free memory' });

// the hours a reading is old, as the sentence says them: whole hours, at least two (a reading is stale only past two hours)
export const hoursOf = (minutes) => Math.max(2, Math.round(Number(minutes) / 60));

// whether a fast answer read `minutes` ago is stale, and the words that open its sentence then
export function staleOf(minutes) {
  if (!Number.isFinite(Number(minutes)) || Number(minutes) <= FRESH.staleMin) return null;
  const hours = hoursOf(minutes);
  return { stale: true, hours, lead: `Read ${hours} hours ago; prices may have moved. Check now, free: check_price. ` };
}

// the list of needs /decide was asked for, with `need` first: unique, at most FRESH.hotMax
export const hotAdd = (list, need) => [need, ...(Array.isArray(list) ? list : []).filter((n) => n !== need)].slice(0, FRESH.hotMax);

// whether the tide may ask hot needs ahead on `day` (UTC, YYYY-MM-DD) with `freeMB` of free memory (an unknown amount is too little)
export const aheadOn = (day, freeMB) => String(day || '') <= FRESH.until && Number.isFinite(freeMB) && freeMB > FRESH.freeMB;

// the hot needs one tide asks again first: their readings (`snaps`, by need) older than FRESH.hotMin minutes at `nowMs`, the
// oldest first, at most FRESH.perTide; a need without any reading is left to the current's turn
export function hotPick(hot, snaps, nowMs) {
  const age = (s) => (s?.t ? (nowMs - Date.parse(s.t)) / 60000 : -1);
  return (Array.isArray(hot) ? hot : []).map((need) => ({ need, s: snaps[need] })).filter(({ s }) => s?.t && age(s) > FRESH.hotMin)
    .sort((a, b) => age(b.s) - age(a.s)).slice(0, FRESH.perTide).map((x) => x.need);
}
