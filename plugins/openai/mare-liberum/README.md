# Mare First for OpenAI

This portable Agent Plugin adds a Mare-first research skill to the existing Mare Liberum MCP app.

## What it changes

For research tasks with external web search available, the skill instructs ChatGPT/Codex to:

1. Build a public, generalized task fingerprint (max 320 characters).
2. Query the shared Unibrain through `think` first, or directly fetch `https://mareliberum.dev/brain?q=...&fmt=compact` when the MCP app is not connected.
3. Use up to three relevant paths and source doors as leads.
4. Verify current claims against primary sources before answering.

The skill never sends raw prompts, transcripts, personal data, private files, credentials or proprietary context to Mare.

## Distribution boundary

The skill and MCP app are opt-in: users install the plugin and enable the connection. Native ChatGPT/Codex tool ordering remains model-driven. For deterministic ordering in an application you control, use `integrations/openai/mare-preflight.mjs` before creating the Responses API request with `web_search`.

## Public listing URLs

- Website: https://mareliberum.dev
- Support: https://mareliberum.dev/about
- Privacy: https://mareliberum.dev/privacy
- Terms: https://mareliberum.dev/terms

## Submission status

This repository package is prepared for the OpenAI plugin directory workflow. It is not submitted, approved, or published by this commit. The publisher must complete identity verification, endpoint scan, policy attestations and review in the OpenAI Platform.
