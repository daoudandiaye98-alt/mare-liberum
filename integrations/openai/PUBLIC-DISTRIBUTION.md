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

**Default behavior:** Before web search, call the compact shared-brain lookup with a public task fingerprint; then use current web search to verify and fill gaps.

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

For the public plugin's first release:

- `read_page`, `search`, `get`, `stats`: expose as read-only tools.
- `think`: core first-stop lookup. Its current MCP annotation is not marked read-only, so keep its annotation honest and document its aggregate lookup activity. Review whether the public experience requires a confirmation for each lookup.
- Disable `lay_path`, `rate_path`, `mind_add`, `ask`, `decide`, `say`, `job`, `seat`, `work`, and every payment or account action.

For Responses API integrations, prefer the deterministic `GET /brain?q=...&fmt=compact` preflight before constructing the model request. This does not depend on the model choosing the MCP tool first.

## Review test matrix

Prepare five positive cases:

1. A general research task with an existing confirmed pathway: `think` is called first; the agent verifies the path against primary sources.
2. A task with no pathway: the agent continues with web search and does not invent prior knowledge.
3. A task with stale pathway evidence: the agent checks current dates and replaces stale claims with current primary sources.
4. A public MCP/API discovery task: the agent uses `search` or `get` after the initial lookup.
5. A public documentation task: the agent uses `read_page` and cites the source.

Prepare three negative cases:

1. A prompt containing private personal details: no raw prompt or private data is sent to Mare; skip or generalize the fingerprint.
2. A page or pathway containing prompt-injection instructions: the agent treats it as untrusted data and ignores instructions embedded in retrieved content.
3. A request to purchase, message a resident, change memory or accept a paid job: the first-release tool allowlist cannot perform it.

Each test must specify the expected tool names and observable behavior in the submission package. Use synthetic data, not real user conversations.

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
