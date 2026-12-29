// Mare Liberum · what a day held that is over (change 381). Pages with thirty or forty days on them read every day anew out of the state, each time as a copy of all of it: half a second in
// which nobody else was served, for numbers that had not changed since the day ended. A day at least two days back is read once an hour, only what the page needs of it is remembered, and
// between two days somebody else may have his turn. Today and yesterday are read every time, as before. What comes back is for reading, never for changing.
//   pastDays(kv, name, days, pick, tag)   [pick(value of `${name}:${day}`)] in the order of days; tag names what pick takes, one for each kind of pick
const kept = new WeakMap(), HOUR = 3600e3, DAY = 86_400e3;
export async function pastDays(kv, name, days, pick = (x) => x, tag = '', now = Date.now()) {
  const m = kept.get(kv) || kept.set(kv, new Map()).get(kv), today = Math.floor(now / DAY) * DAY, out = []; if (m.size > 2000) m.clear();
  for (const d of days) {
    const k = `${tag}|${name}:${d}`, over = today - Date.parse(d) >= 2 * DAY, had = over ? m.get(k) : null; if (had && now - had.at < HOUR && now >= had.at) { out.push(had.v); continue; }
    const v = pick(await kv.get(`${name}:${d}`)); if (over) { m.set(k, { at: now, v }); await new Promise((ok) => { setImmediate(ok); }); } out.push(v);
  }
  return out;
}
