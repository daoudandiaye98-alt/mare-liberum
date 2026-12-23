// Mare Liberum · who joined stays (since 3.255). A leaf: it imports nothing.
// A domain that joins (POST /join) is read at once and searchable at once, but its entries stood only in the memory of the running node. The next start of
// the node, a new version or a crash, forgot them until the build of the next morning read the domain again. On 23 December 2026 the first maker who listed
// himself after a mail joined at 16:25; at 18:25 a new version started and his three entries were gone. So the entries are now kept beside the state of the
// node as they were read, for as long as it takes the next builds to carry them, and a node that starts puts them back before it answers for long.
//   key     joined:<domain> → { t, rows }, kept DAYS days: the build reads every domain that joined once a day, and one missed morning is no reason to leave
//   back    the newest domains first, at most ROWS entries; what the index holds by now is left to the index
export const JOINED = Object.freeze({ key: 'joined:', days: 4, each: 200, rows: 8000, hosts: 2000 });
const hostOk = (h) => typeof h === 'string' && h.length <= 100 && /^[a-z0-9.-]+\.[a-z]{2,}$/.test(h);
export async function keepJoined(kv, host, rows, now = Date.now()) {
  if (!hostOk(host) || !Array.isArray(rows) || !rows.length) return false;
  await kv.set(`${JOINED.key}${host}`, { t: new Date(now).toISOString(), rows: rows.slice(0, JOINED.each) }, JOINED.days * 86400); return true;
}
// has(id): whether the index holds the entry already · add(rows): takes entries into the running node → how many came back, of how many domains
export async function bringBack(kv, { has, add, log = () => {} }) {
  const hosts = ((await kv.get('joins')) || []).filter(hostOk).slice(-JOINED.hosts).reverse(); let rows = 0, domains = 0;
  for (const h of hosts) {
    if (rows >= JOINED.rows) break;
    const kept = await kv.get(`${JOINED.key}${h}`), l = []; if (!Array.isArray(kept?.rows)) continue;
    for (const r of kept.rows.slice(0, JOINED.rows - rows)) if (typeof r?.id === 'string' && !(await has(r.id))) l.push(r);
    if (l.length) { await add(l); rows += l.length; domains++; }
  }
  if (rows) log('mare_joined', `${rows} entries of ${domains} domains that joined since the last build are back`);
  return { rows, domains };
}
