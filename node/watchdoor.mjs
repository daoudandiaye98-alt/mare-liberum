// Mare Liberum · the ten customers after every deploy (since 29 December 2026): one call that may be repeated blindly. A pipeline sends it behind each deploy, a machine every morning, an agent in each of
// its rounds. The same ten come back for this page and this key without anybody keeping their name; a page that is word for word the one of last time costs nothing and says how it stood; and least=6
// (or least=last) turns fewer into a red answer, so that a pipeline stops there.
// A leaf: what is said and shown. The look itself is taken by the key like every other (node/smallroutes.mjs byWatch), who came last is kept beside the panels (node/panel.mjs lastOf).
import { page } from './pages.mjs';
import { PANEL } from './panel.mjs';
import { MICRO } from './nextcall.mjs';

export const WATCH = Object.freeze({ path: '/customers/watch' });
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]), root = (base) => String(base).replace(/\/+$/, '');
const LOOKS = 10; // of one pack: a thousand calls, a hundred for a look

// least: a number from 1 to 10, or "last" (never fewer than the time before); nothing asks for nothing; undefined: neither
export function leastOf(v) { const s = String(v ?? '').trim().toLowerCase(); if (!s) return null; if (s === 'last') return 'last'; const n = Number(s); return Number.isInteger(n) && n >= 1 && n <= PANEL.people ? n : undefined; }
// is it enough? before: how many it was the last time, null when there was none
export function verdict(found, least, before = null) {
  const of = PANEL.people, want = least === 'last' ? before : least; if (want == null) return { ok: true, says: `${found} of ${of} find what they need.` };
  const ok = found >= want, asked = least === 'last' ? `last time it was ${want}` : `${want} ${want === 1 ? 'was' : 'were'} asked for`; return { ok, says: `${found} of ${of} find what they need, ${asked}${ok ? '.' : ': too few.'}` };
}
// the page has not changed: how it stood, and that nothing was taken. r: the report of the last look
export const sameSays = (r, v) => `${r.against ? 'Both pages are word for word the ones' : 'The page is word for word the one'} the ten read on ${String(r.page?.read_at || '').slice(0, 16).replace('T', ' ')} UTC. ${v.says}${r.against ? ` ${r.against.says}` : ''} Nothing was taken from the key.`;

// ---- what to paste. The same lines on the page, in the data and in the proof, which runs them
export const lines = (b, url = 'https://example.com/', goal = 'start the free trial') => {
  const call = (more, pad = '') => [`curl -sS --fail-with-body "${b}${WATCH.path}?least=last" \\`, `  -H "authorization: Bearer $MARE_KEY" -H "accept: text/markdown" \\`, `  --data-urlencode "url=${url}" \\`, `  --data-urlencode "goal=${goal}"${more}`].map((l) => pad + l).join('\n');
  return {
    shell: call(''),
    github: `# .github/workflows/ten-customers.yml\nname: Ten customers read the page\non:\n  deployment_status:\n  workflow_dispatch:\njobs:\n  read:\n    if: github.event_name == 'workflow_dispatch' || github.event.deployment_status.state == 'success'\n    runs-on: ubuntu-latest\n    steps:\n      - shell: bash\n        env:\n          MARE_KEY: \${{ secrets.MARE_KEY }}\n        run: |\n${call(' | tee -a "$GITHUB_STEP_SUMMARY"', '          ')}`,
    gitlab: `# .gitlab-ci.yml, a job of the last stage; MARE_KEY is a masked variable\nten-customers:\n  stage: .post\n  image: { name: curlimages/curl:latest, entrypoint: [""] }\n  script:\n    - |\n${call('', '      ')}`,
    cron: `# crontab -e: every morning at 6. The file ~/.mare holds one line: MARE_KEY=<key>\n0 6 * * * . $HOME/.mare; curl -sS "${b}${WATCH.path}" -H "authorization: Bearer $MARE_KEY" -H "accept: text/markdown" --data-urlencode "url=${url}" >> $HOME/ten-customers.md`,
    agent: `After every change to ${url}, POST ${b}${WATCH.path} with {"url": "${url}", "goal": "${goal}", "least": "last"} and the header authorization: Bearer <key>. The same ten customers read the page again. Put the words from change_first on the page, fill the gaps in square brackets, and go on until found no longer grows. An unchanged page costs nothing.`,
  };
};
const NEEDS = `a key with bought calls: ${LOOKS} looks for ${MICRO.usd} USD, paid once by card, no account`;
export function watchDoc(base) {
  const b = root(base); return { format: 'mare.customers-watch/1', what: 'Ten simulated customers read your page after every deploy. The same ten come back by themselves, a page that has not changed costs nothing, and the answer is red when fewer of them find what they need than you asked for.',
    call: { method: 'POST', url: `${b}${WATCH.path}`, headers: { authorization: 'Bearer <key>' }, body: { url: '<your page>', goal: '<next step>', least: '<1 to 10, or last>', against: '<a page of a competitor; may be left out>' }, a_competitor: 'with against the same ten read his page as well, and a change of his page is a reason to look: you hear when he answers more than you do', instead_of_the_page: 'html or text: the version you are about to publish; url stays its name' },
    answers: { 200: 'enough of them find it, or nothing changed', 401: 'no key was sent', 402: 'the key has no look left: a person pays at pay_url', 422: 'fewer than asked for (too_few), or the page could not be read' }, takes: 'a hundred of the thousand calls of a pack for a page that has changed; nothing otherwise', needs: NEEDS, get_a_key: `POST ${b}${PANEL.card} {"url":"<page>","goal":"<next step>"}: the first report at once, the key, and the page to pay on`, paste: lines(b), page: `${b}${WATCH.path}`, notice: 'The customers are simulated by a language model: no people, no forecast.' };
}
const box = (title, s, id) => `<h2 id="${id}">${title}</h2><pre style="white-space:pre;overflow-x:auto;font-size:.85rem;user-select:all;-webkit-user-select:all">${esc(s)}</pre>`;
export const watchMd = (d) => ['# Ten customers read your page after every deploy', '', d.what, '', `Needs ${d.needs}. ${d.get_a_key}.`, '', '## GitHub Actions', '', '```yaml', d.paste.github, '```', '', '## GitLab', '', '```yaml', d.paste.gitlab, '```', '', '## Any shell', '', '```sh', d.paste.shell, '```', '', '## Every morning', '', '```sh', d.paste.cron, '```', '', '## An agent', '', d.paste.agent, '', d.notice, ''].join('\n');
export function watchPage(base, d) {
  const b = root(base); return page(base, WATCH.path, 'Test your landing page after every deploy: ten simulated customers · Mare Liberum', 'One line in GitHub Actions, GitLab or cron: ten simulated customers read your page after every deploy and say what is missing. A page that has not changed costs nothing.',
    `<p class="muted" style="margin:0"><a href="${PANEL.path}">Ten customers read your page</a></p><h1>After every deploy, ten customers read your page</h1><p style="font-size:1.25rem">One line behind your deploy. The same ten simulated customers open the page again and say what they still do not find. If a change made the page worse, the pipeline turns red.</p>
<ul><li><b>Nothing to keep:</b> the same ten come back for your page by themselves.</li><li><b>Nothing for nothing:</b> a page that is word for word the one of last time costs nothing.</li><li><b>Red when it gets worse:</b> <code>least=last</code> means never fewer than last time, <code>least=6</code> means at least six of ten.</li><li><b>Your competitor too:</b> add <code>against=</code> with the address of his page, and the same ten read both. You hear when he answers more than you do. While neither page changes, it costs nothing.</li></ul>
<h2 id="key">First, a key</h2><ol><li>Let the ten <a href="${PANEL.path}#look">read your page</a> once. That is free.</li><li>Press “Show me the whole report”. You see all of it, and pay $${MICRO.usd} by card when it was worth it.</li><li>Your key stands at the end of that page. Save it as the secret <code>MARE_KEY</code>.</li></ol><p>One key reads ${LOOKS} changed pages within ${MICRO.days} days. When it is used up, the answer names the page to pay on again.</p>
${box('GitHub Actions', d.paste.github, 'github')}<p>The report stands in the summary of the run. Vercel, Netlify and others tell GitHub when a deploy is done; if yours does not, use <code>on: push</code>.</p>${box('GitLab', d.paste.gitlab, 'gitlab')}${box('Any shell', d.paste.shell, 'shell')}${box('Every morning', d.paste.cron, 'cron')}
<h2 id="agent">An agent that builds your page</h2><p>Give it the key and these words:</p><pre style="white-space:pre-wrap;overflow-wrap:anywhere;user-select:all;-webkit-user-select:all">${esc(d.paste.agent)}</pre>
<h2 id="before">Before it goes live</h2><p>Send the built page itself: add <code>--data-urlencode "html@dist/index.html"</code>. Its address stays the name of the page, so the same ten read the new version before anybody else does.</p><p class="muted"><small>${esc(d.notice)} As data: <code>curl -s "${esc(b)}${WATCH.path}"</code></small></p>`, null, '/og.png');
}
