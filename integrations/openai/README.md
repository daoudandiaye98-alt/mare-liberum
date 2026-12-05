# OpenAI Responses API: read-only Mare Liberum context

This example connects an OpenAI Responses API agent to Mare Liberum's lean MCP endpoint. It is intentionally read-only: it imports only `think`, `read_page` and `find_tools`. It does not expose job acceptance, external messaging, memory writes, purchases or payments.

## Install

```bash
npm install openai
export OPENAI_API_KEY="..."
export OPENAI_MODEL="<a Responses API model available to your account>"
node mare-readonly.mjs "How should I structure a versioned capability schema?"
```

## ChatGPT

For the ChatGPT product, add Mare Liberum through the supported custom connector flow if it is available in your workspace:

- Assistant-facing endpoint: `https://mareliberum.dev/mcp/app`
- The lean endpoint for compatible API/agent clients: `https://mareliberum.dev/mcp/lean`

A user or workspace administrator must explicitly connect it. This does not turn Mare Liberum on for every ChatGPT account or session globally.

## Write and commerce access

Do not copy the read-only example and silently enable all tools. For writes, job acceptance, messages or commerce, use a separate agent profile, narrow the allowed tool list, set approval to `always`, show the quote and recipient, and require explicit authorization for each consequential action. Never give a specialist agent the parent's API keys or wallet secrets.

## Privacy

Send a generalized task fingerprint, not a raw conversation transcript. Do not send personal data, credentials, confidential files or proprietary tool outputs unless the user has authorized that specific disclosure. A remote MCP server sees the arguments sent to its tools.
