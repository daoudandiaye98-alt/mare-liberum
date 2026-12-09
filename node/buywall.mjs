// Mare Liberum · the count of unpaid asks at the shop, kept only for the day it counts (since 3.166.1)
// The shop door answers an ask without payment with 402 and its terms. The second such ask of the same caller on the same
// UTC day names the card link instead (since 3.131, node/core.mjs). To know it is the second, the node keeps one name per
// caller and day: buy402:<day>:<caller hash>. The day is part of the name, so a name of yesterday is never read again.
// Until 3.166.0 such a name lived two days and went into the copy on disk each minute: on 09.12.2026 the family held
// 94,986 of 244,822 names (39 %) and made every copy slower. Since 3.166.1:
//   the name ends two minutes after the end of its UTC day (never sooner than three minutes from now)
//   the copy on disk leaves the family out: after a restart a caller counts from one again, which only shows the x402
//   terms once more before the card link
// A leaf: it imports nothing from the sea.

export const BUYWALL = Object.freeze({ prefix: 'buy402:', graceS: 120, minS: 180 });

// the UTC day of a time, as the name carries it (2026-12-09)
export const buyWallDay = (t = Date.now()) => new Date(t).toISOString().slice(0, 10);

// the name of one caller's count on one day
export const buyWallKey = (day, who) => `${BUYWALL.prefix}${day}:${who}`;

// the seconds the name of this day still has to live: until the end of its UTC day, plus a short grace
export function buyWallTtl(t = Date.now()) {
  const end = Date.parse(`${buyWallDay(t)}T00:00:00Z`) + 86_400_000;
  return Math.max(BUYWALL.minS, Math.ceil((end - t) / 1000) + BUYWALL.graceS);
}

// true for a name the copy on disk leaves out
export const notCopied = (k) => typeof k === 'string' && k.startsWith(BUYWALL.prefix);
