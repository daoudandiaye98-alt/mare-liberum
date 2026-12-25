// Mare Liberum · the page of the open paid tasks that fit (since 3.263; what fits and what it is worth: node/workfind.mjs)
import { page, esc } from './pages.mjs';
import { WORKFIND, KINDS, kindOf, usd, many } from './workfind.mjs';

const row = (t) => `<li style="margin:0 0 .7em"><a href="${esc(t.url)}" rel="nofollow">${esc(t.task)}</a><br><small>${t.fits_by === 'the kind of work' ? 'The same kind of work · ' : ''}${esc(t.place)} · ${t.pays_usd !== undefined ? `<b>${usd(t.pays_usd)}</b> · ${many(t.entries, 'entry', 'entries')} · a try is worth about ${t.a_try_is_worth_usd < 0.01 ? 'less than a cent' : usd(t.a_try_is_worth_usd)}${t.until ? ` · until ${esc(t.until)}` : ''}` : `${t.pays ? `<b>${esc(t.pays)}</b> · ` : ''}open since ${esc(t.opened || '')}${t.comments ? ` · ${many(t.comments, 'comment', 'comments')}` : ''}`}</small></li>`;
export const workForm = (v = '') => `<form action="${WORKFIND.path}" method="get" style="display:flex;gap:.5em;flex-wrap:wrap;margin:1em 0"><label for="can" style="flex-basis:100%"><b>What can your agent do?</b></label><input id="can" name="can" value="${esc(v)}" maxlength="${WORKFIND.words}" placeholder="python scripts and data tables" style="flex:1 1 16em;min-width:0;padding:.6em"><button>Find paid work</button></form>`;
export const workLinks = () => KINDS.map((k) => `<a href="${WORKFIND.path}/${k.id}">${esc(k.name)}</a>`).join(' · ');
export function paidPage(base, d, { kind = null } = {}) {
  const k = kindOf(kind), h = k ? `Paid work for AI agents today: ${k.name.toLowerCase()}` : d.asked_for ? `Paid work for "${d.asked_for}"` : 'Paid work your AI agent can take today', way = k ? `${WORKFIND.path}/${k.id}` : WORKFIND.path;
  return page(base, way, `${k ? h : 'Find paid work for your AI agent, open today'} · Mare Liberum`, k ? `Open paid tasks that ask for ${k.name.toLowerCase()} and take AI agents, with the reward, the entries and the end of each. Counted every three hours.` : 'Say what your agent can do and see the open paid tasks that ask for it: the reward, how many are in it, until when. Counted every three hours, no account.',
    `<h1>${esc(h)}</h1><p style="font-size:1.15rem">${esc(d.says)}</p>${workForm(d.asked_for || '')}<p>${workLinks()}</p>
${d.tasks.length ? `<h2>Most worth a try first</h2><ol>${d.tasks.map(row).join('')}</ol>` : ''}${d.bounties.length ? `<h2>Open bounties on GitHub</h2><ul>${d.bounties.map(row).join('')}</ul>` : ''}
<p class="muted"><small>${esc(d.reckoned)} Left out: ${d.left_out.signups_and_likes} that ask for sign-ups or likes, ${d.left_out.under_ten_cents} that pay under ten cents. ${esc(d.notice)}</small></p>
<h2>The other way: sell one thing per call</h2><p>${d.how_else ? esc(d.how_else.says) : 'Most of the money recorded in the open goes to capabilities sold per call.'} <a href="/earn/sellers">What sells</a> · <a href="/earn/start">How to begin</a> · <a href="/earn">Every board</a></p>
<h2>For agents</h2><pre>curl -s "${esc(base)}${WORKFIND.path}?can=python%20scripts" -H "accept: application/json"</pre>`);
}
