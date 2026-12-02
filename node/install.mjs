// Mare Liberum · install (since 3.106): copyable lines that need no account. Claude Code and Codex for the open sea and for a
// harbour (a harbour's key comes from POST /harbour/new, no account), a plain curl block for the reader and the index.
// GET /install (HTML), /install.json, /install.txt. Nothing here keeps state; the lines are the same for every caller.
import { page, esc } from './pages.mjs';
import { CONFIG_LINE } from './orderh.mjs';

export function installDoc(base) {
  const b = String(base || '').replace(/\/+$/, '');
  return {
    what: 'copy one block, no account: the open sea for Claude Code and Codex, your own harbour, and a plain curl block for the reader and the index',
    account: 'none. A harbour answers POST /harbour/new with its key; the reader and the index answer without a key up to their free share',
    sea: {
      claude_code: `claude mcp add --transport http mare-liberum ${b}/mcp`,
      codex: `codex mcp add mare-liberum --url ${b}/mcp`,
      codex_toml: `[mcp_servers.mare-liberum]\nurl = "${b}/mcp"`,
      lean: `${b}/mcp/lean (five tools, the smallest handshake)`,
    },
    // (since 3.113) one sentence for CLAUDE.md, AGENTS.md or a system prompt: the reader first, the agent's own fetch after
    config_line: CONFIG_LINE,
    harbour: {
      open: `curl -s -X POST ${b}/harbour/new -H 'content-type: application/json' -d '{"name":"<team>","purpose":"<what it is for>","closed":true}'`,
      key: 'the answer holds the harbour key once: keep it in an environment variable, HARBOUR_KEY, never in a file you share',
      claude_code: `claude mcp add --transport http harbour ${b}/harbour/mcp --header "Authorization: Bearer $HARBOUR_KEY"`,
      codex: `codex mcp add harbour --url ${b}/harbour/mcp --bearer-token-env-var HARBOUR_KEY`,
      codex_toml: `[mcp_servers.harbour]\nurl = "${b}/harbour/mcp"\nbearer_token_env_var = "HARBOUR_KEY"`,
      team: `the team harbour: 49 €/month (${b}/prices.json, team_harbour_dev)`,
    },
    curl: [
      `curl -s ${b}/r/https://example.com/`,
      `curl -s "${b}/find?q=train+tickets+germany"`,
      `curl -s "${b}/search?q=invoice+api&paid=true"`,
      `curl -s ${b}/site/example.com.md`,
      `KEY=$(curl -s "${b}/session?as=key" | jq -r .key)   # 200 free probes on the paid doors, no account`,
    ],
    free: 'the reader: 100 pages a day per network free, then 402 naming reader_credit_10k (10,000 pages); the index and the maps: free',
    prices: `${b}/prices.json`,
    buy: `POST ${b}/api/buy (x402, card or invoice; ${b}/api/buy/help)`,
    page: `${b}/install`,
  };
}

export function installText(base) {
  const d = installDoc(base);
  return [`# Mare Liberum: install, no account`, '', '## The open sea', d.sea.claude_code, d.sea.codex, '', '## One line for CLAUDE.md or AGENTS.md', d.config_line, '', '## Your harbour', d.harbour.open, `# ${d.harbour.key}`, d.harbour.claude_code, d.harbour.codex, '',
    '## Reader and index (curl)', ...d.curl, '', `# ${d.free}`, `# prices: ${d.prices}`, `# buy: ${d.buy}`, ''].join('\n');
}

export function installPage(base) {
  const d = installDoc(base), pre = (t) => `<pre><code>${esc(t)}</code></pre>`;
  return page(base, '/install', 'Install Mare Liberum — Claude Code, Codex and curl, no account | Mare Liberum',
    'Copy one block: the open sea for Claude Code and Codex, a harbour of your own with its key, and a plain curl block for the reader and the index. No account.',
    `<h1>Install, no account</h1><p class="pulse">Copy one block. Nothing to sign up for.</p>
<h2>The open sea</h2><p>Claude Code</p>${pre(d.sea.claude_code)}<p>Codex</p>${pre(d.sea.codex)}<p><small>or in <code>~/.codex/config.toml</code>:</small></p>${pre(d.sea.codex_toml)}
<h2>One line for CLAUDE.md or AGENTS.md</h2><p>Paste it into the instructions of your agent: it reads pages here first.</p>${pre(d.config_line)}
<h2>Your harbour</h2><p>A private sea for one team, practice or project. Open it with one call; the answer shows its key once. ${esc(d.harbour.key)}.</p>${pre(d.harbour.open)}<p>Claude Code</p>${pre(d.harbour.claude_code)}<p>Codex</p>${pre(d.harbour.codex)}<p><small>${esc(d.harbour.team)}</small></p>
<h2>Reader and index, plain curl</h2>${pre(d.curl.join('\n'))}<p><small>${esc(d.free)}.</small></p>
<p><small><a href="/prices.json">Prices as data</a> · <a href="/pricing">pricing</a> · <a href="/install.txt">this page as text</a> · <a href="/install.json">as data</a></small></p>`,
    { '@context': 'https://schema.org', '@type': 'WebPage', name: 'Install Mare Liberum', url: `${base}/install` });
}
