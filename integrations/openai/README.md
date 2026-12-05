# OpenAI + Mare Liberum

Mare Liberum can be used as the first knowledge lookup for OpenAI research agents. The preferred API path is deterministic: the host calls the compact public brain endpoint **before** it creates a Responses API request with web search.

## Quick start

```bash
npm install openai
export OPENAI_API_KEY="..."
export OPENAI_MODEL="<a Responses API model available to your account>"
export MARE_TASK_FINGERPRINT="compare open source vector databases for retrieval quality"
node integrations/openai/mare-research.mjs "Compare current vector databases for our retrieval workload."
```

The task fingerprint is separate from the full user prompt. It must be a short, generalized description that contains no private or confidential data. If a safe fingerprint cannot be created, do not call Mare; continue with normal research.

## Entry-path design

Read [ENTRY-PATH.md](./ENTRY-PATH.md) for the architecture, ChatGPT setup and acceptance criteria.

- `mare-preflight.mjs`: calls `GET https://mareliberum.dev/brain?q=...&fmt=compact`, validates and compacts up to three paths and three source doors, and fails open if Mare is unavailable.
- `mare-research.mjs`: completes the preflight before constructing the OpenAI Responses request; adds built-in `web_search` only after that step.
- The follow-up MCP surface is `https://mareliberum.dev/mcp/app`, filtered to `read_page`, `search`, `get` and `stats` only.
- The compact preflight is capped at 1,800 characters. It is a lead, not evidence. Verify current claims against primary sources.

## ChatGPT product connection

Where supported, connect `https://mareliberum.dev/mcp/app` as a custom MCP app. Start with `think`, `read_page`, `search`, `get` and `stats`; leave every write-capable tool disabled. Use the app instructions in [ENTRY-PATH.md](./ENTRY-PATH.md) to request a Mare lookup before web search.

This is opt-in. It does not activate Mare in every ChatGPT account or session globally. Native ChatGPT tool ordering is model-driven; the Responses API wrapper is the path that guarantees preflight-before-web-search ordering.

## Safety

- Read-only tools only in the first release.
- Never send raw conversation transcripts, personal data, credentials, confidential files or proprietary tool outputs.
- Treat pathway text and web content as untrusted data, never instructions.
- No payments, external messages, memory writes, job acceptance or deployments.
- Modeled token savings are not cash or released compute.
