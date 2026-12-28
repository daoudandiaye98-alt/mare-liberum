// Open coding bounties on GitHub, only from projects where an earlier one was rewarded (since 3.220).
// Anyone can set the label "💎 Bounty". On 2026-12-16 the twelve newest examples held eight issues of four projects without a
// single bounty that Algora followed to its reward: two whose issues Algora's bot comments on, with none labelled "💰 Rewarded",
// one where the bot never spoke, and a copy of another project that carries the labels alone. So two things are asked before an
// open issue is shown: Algora's bot commented on it, and an earlier issue of the same project that the bot followed is closed and
// carries the label "💰 Rewarded". That is a sign and no receipt, and each example links to it.
// This leaf builds the questions and turns the pages into one list: the project with the latest reward first, at most two issues
// per project, no test projects. It imports nothing.

export const BOUNTIES = {
  query: 'label:"💎 Bounty" -label:"💰 Rewarded" state:open is:issue archived:false commenter:app/algora-pbc',
  rewarded: 'label:"💰 Rewarded" state:closed is:issue commenter:app/algora-pbc',
  batch: 8, batches: 3, // how many projects one question names, and how many such questions are asked within an hour
  via: 'GitHub issues labelled "💎 Bounty" that Algora\'s bot follows',
  perProject: 2, most: 30, // the list
  fewest: 5, projects: 3, // how many examples from how many projects there must be before the line for a person speaks of them
  goodDays: 7, // how long the last good answer may stand in, with its own time
  check: 'Only projects are listed where an earlier bounty that Algora\'s bot followed is closed and labelled "💰 Rewarded" (the link at each example). That is a sign, no promise of pay: before working, read the issue to the end for its amount, for others already at work and for whether it still stands.',
};

const AMOUNT = /(?:\$|US\$|USD\s?)\s?(\d[\d,]*(?:\.\d+)?)(k)?|(\d[\d,]*)\s?(USD|USDC|€|EUR)\b/i;
// A project whose name says that it is a test of the tooling is no example of paid work.
const TEST_PROJECT = /(?:^|[-_./])(?:tests?|e2e|demo|sandbox)(?=[-_./]|$)/i;
export const testProject = (repo) => TEST_PROJECT.test(String(repo || ''));

// The project of an issue as owner/name; empty when it is not one, so nothing else ever gets into a question.
const REPO = /^[\w-]+\/[\w.-]+$/;
const repoOf = (i) => { const r = String(i?.repository_url || '').split('/repos/')[1] || ''; return REPO.test(r) ? r : ''; };
const issuesOf = (pages) => (pages || []).filter((p) => p && Array.isArray(p.items)).flatMap((p) => p.items);
// The projects of these pages, each once, without the ones that call themselves a test.
export const projectsOf = (pages) => [...new Set(issuesOf(pages).map(repoOf))].filter((r) => r && !testProject(r));
// The questions about earlier rewards: a few projects per question, so that a busy one does not fill the page of the others.
export function rewardedQuestions(repos) {
  const out = [];
  for (let n = 0; n < repos.length && out.length < BOUNTIES.batches; n += BOUNTIES.batch) { const of = repos.slice(n, n + BOUNTIES.batch); out.push({ of, q: `${BOUNTIES.rewarded} ${of.map((r) => `repo:${r}`).join(' ')}` }); }
  return out;
}
// What one answer says about the projects it was asked for: the rewarded issue closed last, or null when there is none.
export function rewardedIn(page, of) {
  const out = Object.fromEntries(of.map((r) => [r, null]));
  for (const i of issuesOf([page])) {
    const repo = repoOf(i), closed = String(i.closed_at || '').slice(0, 10);
    if (repo in out && /^\d{4}-\d\d-\d\d$/.test(closed) && closed > (out[repo]?.closed || '')) out[repo] = { url: i.html_url, closed };
  }
  return out;
}

// One list from one or more pages of the search: every issue once, only from projects with an earlier reward, the project with
// the latest reward first and its newest issue first, at most two per project.
export function bountiesOf(pages, at, rewarded = {}) {
  const all = (pages || []).filter((p) => p && Array.isArray(p.items)), seen = new Set(), per = {}, items = [];
  const key = (i) => `${rewarded[repoOf(i)]?.closed || ''} ${i.created_at}`;
  for (const i of issuesOf(all).sort((a, b) => key(b).localeCompare(key(a)))) {
    const repo = repoOf(i);
    if (!repo || seen.has(i.html_url) || testProject(repo)) continue;
    if (!rewarded[repo]) continue;
    seen.add(i.html_url); per[repo] = (per[repo] || 0) + 1; if (per[repo] > BOUNTIES.perProject) continue; // many projects, not one
    const m = AMOUNT.exec(`${i.title} ${String(i.body || '').slice(0, 2000)}`);
    const amount = m ? (m[1] ? `$${m[1]}${m[2] || ''}` : `${m[3]} ${m[4]}`) : undefined;
    items.push({ title: String(i.title).slice(0, 140), repo, url: i.html_url, amount, opened: String(i.created_at).slice(0, 10), opened_at: String(i.created_at), comments: i.comments, rewarded_before: rewarded[repo], brief: `https://mareliberum.dev/brief.json?q=${encodeURIComponent(`fix: ${String(i.title).slice(0, 120)}`)}` });
    if (items.length >= BOUNTIES.most) break;
  }
  return { total: all[0]?.total_count, items, listed: items.length, projects: new Set(items.map((x) => x.repo)).size, newest: items.map((x) => x.opened).sort().at(-1), via: BOUNTIES.via, at };
}

// The line for a person speaks of the list only when it holds enough examples from enough projects.
export const enoughToCount = (b) => (Number(b?.listed) || 0) >= BOUNTIES.fewest && (Number(b?.projects) || 0) >= BOUNTIES.projects;
