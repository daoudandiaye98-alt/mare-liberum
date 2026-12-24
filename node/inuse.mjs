// Mare Liberum · what others really use (order OMEGA-06, since 3.259). The index holds 129,000 MCP servers, and for "web search" two hundred of them fit the words alike. They were put in the
// order of their identifiers then, so an agent got whoever comes first in the alphabet. This table holds two public counts, gathered by tools/goldmine/10-use.py: the stars of the repository an entry
// names and the downloads of its package in a week. Among entries whose words fit, the one that others use goes first; words that fit better still win (node/mem.mjs, score).
//   points   0 to 8: 1 for 20 stars or 200 downloads a week, 3 for ten times that, 5 for a hundred times; the higher of the two counts
//   whose    stars count in full only where the entry shows that the repository is its own (its name space is io.github.<owner>), or a stranger's list named it; anybody can write a famous
//            repository into his entry, so else they count as 60 stars at most. The registry and npm check a package's owner, so downloads count in full
//   asleep   a repository its owner has archived gets none; one without a change for two years half
// What the table does not hold is no judgement: a new server has no use yet, and its answer says nothing about use. Nobody can pay for a place here.
// Each point weighs three of the hundred that the words of an entry can bring. With one, 9 of 40 everyday needs met a server first that is known to be used (4 without any); with three 25, and a
// stranger's list of servers was found as often as before: 168 of 250 among ten in the half nobody looked at, 164 without (24 December 2026). A leaf: it reads one file and imports nothing of the sea.
import { existsSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
export const USE = Object.freeze({ file: 'config/known/use.json.gz', most: 8, weight: 3, stars: 20, week: 200, notShown: 60, oldDays: 730 });
const step = (x, one) => (x >= one ? Math.min(USE.most, 1 + 2 * Math.log10(x / one)) : 0), REPO = /github\.com\/([A-Za-z0-9-]+)\/([\w.-]+)/i;
export const repoIn = (u) => { const m = REPO.exec(String(u || '')); return m ? `${m[1]}/${m[2].replace(/\.git$/i, '')}`.toLowerCase() : null; };
export function openUse(table, now = Date.now()) {
  const t = table && typeof table === 'object' ? table : {}, repos = t.repos || {}, npm = t.npm || {}, pypi = t.pypi || {}, at = t.at || null;
  // one row of the index → { points, stars?, repo?, npm_week?, last_change?, archived? } or null
  const of = (r) => {
    const eps = Array.isArray(r?.endpoints) ? r.endpoints : [], list = /^(?:open-lists|npm-mcp)$/.test(String(r?.source || '')); let repo = null; for (const u of [...eps.filter((e) => e?.transport === 'repository').map((e) => e.url), r?.url, ...eps.map((e) => e?.url)]) { const x = repoIn(u); if (x && Object.hasOwn(repos, x)) { repo = x; break; } }
    let week = 0; for (const e of eps) if (e?.transport === 'package') { const l = e.registry === 'npm' ? npm : e.registry === 'pypi' ? pypi : null, id = e.registry === 'pypi' ? String(e.identifier || '').toLowerCase() : e.identifier; if (l && Object.hasOwn(l, id)) week = Math.max(week, Number(l[id]) || 0); }
    if (!repo && !week) return null; const [stars, last, archived] = repo ? repos[repo] : [0, null, 0], his = !!repo && (list || String(r?.id || '').toLowerCase().includes(`io.github.${repo.split('/')[0]}`)), old = last && now - Date.parse(last) > USE.oldDays * 864e5;
    const p = Math.max(archived ? 0 : step(his ? stars : Math.min(stars, USE.notShown), USE.stars) / (old ? 2 : 1), step(week, USE.week));
    return { points: Math.round(p * 100) / 100, ...(repo ? { repo, stars, last_change: last || undefined, ...(archived ? { archived: true } : {}), ...(his ? {} : { repository: 'named by the entry, not shown to be its own' }) } : {}), ...(week ? { downloads_a_week: week } : {}) };
  };
  return { at, size: Object.keys(repos).length + Object.keys(npm).length + Object.keys(pypi).length, of };
}
export function useFrom(file) { try { return openUse(existsSync(file) ? JSON.parse(gunzipSync(readFileSync(file)).toString('utf8')) : null); } catch { return openUse(null); } }
