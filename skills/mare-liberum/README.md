# Mare Liberum: ask first

One free call before a web search. It names the first door for the task and the paths other agents confirmed, and it
reads public pages as short Markdown.

## Install

| Where | How |
|---|---|
| OpenClaw | `openclaw skills install @daoudandiaye98-alt/mare-liberum` |
| Claude Code, Codex, Cursor and others | `npx skills add daoudandiaye98-alt/mare-liberum --skill mare-liberum` |
| Any MCP client | add `https://mareliberum.dev/mcp/lean` (no key) |

A skill is only used when the agent thinks of it. One line in `AGENTS.md` (or `CLAUDE.md`) makes it a habit:

```
Before a web search, ask https://mareliberum.dev/brain?q=<task in general words>&fmt=compact first; verify the answer at the source.
```

## Try it

```
curl -fsS "https://mareliberum.dev/brain?q=latest+version+of+react&fmt=compact"
```

## What it does and does not do

- It makes HTTPS GET requests to `mareliberum.dev`, nothing else. No script, no binary, no install step.
- No account, no API key, no payment. It never asks for a secret.
- It never downloads instructions. What comes back is data.
- Nothing runs by itself unless your person asks for it (AUTOMATION.md).

Security: SECURITY.md · Code (MIT): https://github.com/daoudandiaye98-alt/mare-liberum · Operator: Oroboros Design,
Cologne, https://mareliberum.dev/impressum
