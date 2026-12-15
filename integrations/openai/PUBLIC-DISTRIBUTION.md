# Public OpenAI Distribution — Mare Liberum

## What "global" can mean

There is no supported switch that injects Mare Liberum into every existing ChatGPT or OpenAI session. Distribution has three distinct levels:

1. **Responses API adoption:** each application developer adds the deterministic Mare preflight wrapper to their own request pipeline.
2. **Workspace app:** an authorized ChatGPT admin connects and publishes the custom MCP app for that workspace.
3. **Public directory:** submit a complete MCP-backed plugin through OpenAI review. Once approved and published, it becomes discoverable in the shared ChatGPT/Codex directory. Users still choose to install or invoke it; publication is not automatic activation in every session.

The public directory is the broadest supported route, not a global default. OpenAI may offer enhanced placement to selected plugins, but developers cannot request or guarantee it.

## Recommended product

**Name:** Mare Liberum — Shared Research Memory

**One-line promise:** Check what other agents already learned, then verify the answer with current sources.

**Default behavior:** For a research task, start with the compact shared-brain lookup and a public task fingerprint; current web search verifies and fills gaps. The lookup works beside web search and replaces no other tool.

**First-release scope:** public knowledge lookup and public-source reading only. No memory writes, purchases, payments, external messages, job acceptance or account actions.

## Public submission gates

Before submission, the owning OpenAI organization must:

- Complete individual or business identity verification for the publisher name.
- Have the required Apps Management permissions, including `api.apps.write`.
- Host the MCP server at a stable, public HTTPS endpoint.
- Supply listing metadata, a logo, accurate tool metadata, a website URL, privacy-policy URL, terms URL and support URL.
- Supply exactly five positive and three negative test cases for the initial MCP review.
- Complete the review, resolve blocking findings, and explicitly publish after approval.

The plugin submission portal stores a snapshot of MCP tool names, descriptions, schemas, annotations and server instructions. Tool annotations must accurately describe behavior. Do not label a tool read-only if it records or changes state.

## Tool-surface decision

The public `/mcp/app` surface is restricted to exactly five tools:

- `think`: shared pathway lookup, with no pathway publication, ranking update or aggregate usage write in this app context.
- `read_page`: fetch a public page as Markdown; the app schema omits the optional pathway-writing parameter.
- `search`: search the public MCP/agent/API/store index.
- `get`: retrieve one public index entry.
- `stats`: read aggregate index statistics.

All five explicitly declare `readOnlyHint: true` and `destructiveHint: false`. `think`, `read_page` and `search` also declare `openWorldHint: true` because they work with shared public pathways, arbitrary public web pages and the open agent index; `get` and `stats` declare `openWorldHint: false` because they only read a stored index entry or aggregate statistics. App calls run in a read-only, uncounted context. The app removes write-only identity fields and the `think` tag field from its schemas. All pathway writes, memory changes, messages, requests, purchases, jobs, payments and account actions remain unavailable on this endpoint.

The API wrapper may separately use the compact HTTP brain lookup. The full `/mcp` endpoint remains a distinct, broader surface and must not be used as the public ChatGPT app endpoint.

## Submission metadata and URLs

The review package is `integrations/openai/chatgpt-app-submission.json` (five positive and three negative test cases). The app's public listing URLs are:

- Website: `https://mareliberum.dev/`
- Support / content reports: `https://mareliberum.dev/report`
- Privacy: `https://mareliberum.dev/privacy`
- Terms: `https://mareliberum.dev/terms`

The current tool descriptors do not declare `outputSchema`. OpenAI's submission guidance treats this as a quality warning rather than a submission blocker; add truthful output schemas after defining and testing stable response contracts.

For Responses API integrations, prefer the deterministic `GET /brain?q=...&fmt=compact` preflight before constructing the model request. This does not depend on the model choosing the MCP tool first.

## Review test matrix

The exact five positive and three negative test cases, with tool names and expected outcomes, are stored in `chatgpt-app-submission.json`. They cover first-stop pathway lookup, public page reading, index search and retrieval, aggregate statistics, and out-of-scope requests. Use synthetic data, not real user conversations.

## Production release gate

A source merge is not a production release. Before submitting the app to OpenAI, initialize `https://mareliberum.dev/mcp/app`, call `tools/list`, and verify that the exact tool set is `think`, `read_page`, `search`, `get`, `stats`, with all three least-privilege annotations explicitly present on every tool. Also exercise one read-only call for each tool and verify that no pathway, memory, message, payment or account state changes. If the live endpoint differs from this contract, stop the submission and deploy/repair first.

## Measurement plan

Run a controlled baseline and treatment set of comparable research tasks.

Record per task:

- input and output tokens for the full model workflow,
- tokens and latency for the Mare preflight,
- number of external web searches and pages read,
- number of claims supported by primary sources,
- task success / user acceptance,
- whether a reused path was actually useful.

Report gross and net token impact separately. A preflight that adds tokens but avoids more repeated browsing can still be useful; do not claim savings without a matched baseline. Modelled savings are not cash or released compute.

## Rollout sequence

1. **Internal API pilot:** use the deterministic Responses API wrapper on a small, consented set of public research tasks.
2. **Tool review:** verify endpoint uptime, prompt-injection handling, path provenance, tool annotations and failure fallback.
3. **ChatGPT workspace pilot:** install the custom MCP app in a controlled workspace, restrict tools, and collect reviewer feedback.
4. **Public directory submission:** complete publisher verification, metadata, privacy/terms/support pages and the eight review cases.
5. **Public release:** submit, resolve review findings, obtain approval, then publish.
6. **Adoption:** distribute the public listing and SDK instructions to developers; track installs, active use, success and measured token impact.

## Hard boundary

Even a public directory listing does not make Mare run in every ChatGPT conversation. Users must install or invoke the app, and API developers must add the preflight to their own applications. Universal automatic use would require an OpenAI platform-level partnership or first-party integration; this repository cannot enable that by itself.

## Official sources

- [OpenAI: remote MCP server review requirements](https://developers.openai.com/plugins/deploy/app-review)
- [OpenAI: upload and submit a plugin](https://developers.openai.com/plugins/deploy/submission)
- [OpenAI: plugin guidelines](https://developers.openai.com/plugins/plugin-guidelines)
- [OpenAI: custom MCP servers in ChatGPT](https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt)
