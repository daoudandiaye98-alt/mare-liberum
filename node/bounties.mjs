// Open coding bounties on GitHub, read so that the number and the examples under it agree (since 3.217).
// GitHub's search names how many issues carry the label, and then hands out fewer: issues of projects it hides stay in the
// count and are missing from the page. On 2026-12-16 it counted 705 and the newest page of one hundred held a single issue,
// of a project that tests a bounty pipeline. Anyone can set the label, so the count alone says little about paid work.
// This leaf turns the pages into one list (newest first, at most two per project, no test projects) and says when the list
// carries the count. It imports nothing.

export const BOUNTIES = {
  query: 'label:"💎 Bounty" state:open is:issue',
  via: 'GitHub issues labelled "💎 Bounty" (Algora)',
  perProject: 2, most: 30, // the list
  fewest: 5, projects: 3, // what must stand under the count before the sea repeats it
  goodDays: 7, // how long the last good answer may stand in, with its own time
  check: 'Anyone can set this label, and the count includes issues GitHub does not show. Before working, look in the project for a merged pull request that was paid.',
};

const AMOUNT = /(?:\$|US\$|USD\s?)\s?(\d[\d,]*(?:\.\d+)?)(k)?|(\d[\d,]*)\s?(USD|USDC|€|EUR)\b/i;
// A project whose name says that it is a test of the tooling is no example of paid work.
const TEST_PROJECT = /(?:^|[-_./])(?:tests?|e2e|demo|sandbox)(?=[-_./]|$)/i;
export const testProject = (repo) => TEST_PROJECT.test(String(repo || ''));

// One list from one or more pages of the search: every issue once, newest first, at most two per project.
export function bountiesOf(pages, at) {
  const all = (pages || []).filter((p) => p && Array.isArray(p.items)), seen = new Set(), per = {}, items = [];
  const issues = all.flatMap((p) => p.items).sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
  for (const i of issues) {
    const repo = String(i.repository_url || '').split('/repos/')[1] || '';
    if (!repo || seen.has(i.html_url) || testProject(repo)) continue;
    seen.add(i.html_url); per[repo] = (per[repo] || 0) + 1; if (per[repo] > BOUNTIES.perProject) continue; // many projects, not one
    const m = AMOUNT.exec(`${i.title} ${String(i.body || '').slice(0, 2000)}`);
    const amount = m ? (m[1] ? `$${m[1]}${m[2] || ''}` : `${m[3]} ${m[4]}`) : undefined;
    items.push({ title: String(i.title).slice(0, 140), repo, url: i.html_url, amount, opened: String(i.created_at).slice(0, 10), comments: i.comments, brief: `https://mareliberum.dev/brief.json?q=${encodeURIComponent(`fix: ${String(i.title).slice(0, 120)}`)}` });
    if (items.length >= BOUNTIES.most) break;
  }
  return { total: all[0]?.total_count, items, listed: items.length, projects: new Set(items.map((x) => x.repo)).size, via: BOUNTIES.via, at };
}

// The count may be repeated only when enough examples from enough projects stand under it.
export const enoughToCount = (b) => (Number(b?.listed) || 0) >= BOUNTIES.fewest && (Number(b?.projects) || 0) >= BOUNTIES.projects;
