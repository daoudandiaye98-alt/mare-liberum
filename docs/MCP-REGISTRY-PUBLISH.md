# Official MCP Registry publishing

Mare Liberum maintains two remote servers in the official MCP Registry:

| Manifest | Registry name | Remote |
|---|---|---|
| `server.json` | `dev.mareliberum/sea` | `https://mareliberum.dev/mcp` |
| `server-lean.json` | `dev.mareliberum/lean` | `https://mareliberum.dev/mcp/lean` |

Both manifest versions must equal `VERSION` exported by `node/core.mjs`.

## Automated publishing

The workflow `.github/workflows/mcp-registry-publish.yml` runs when the runtime version or either manifest changes on `main`; it can also be started manually.

It performs these checks before publishing:

1. Confirms both manifest versions match the runtime version, the expected domain namespace, and their exact remote endpoints.
2. Downloads `mcp-publisher` v1.8.26 and verifies the published SHA-256 digest.
3. Runs `mcp-publisher validate` against both manifests.
4. Checks the public HTTP domain proof at `https://mareliberum.dev/.well-known/mcp-registry-auth`.
5. Authenticates for the existing `mareliberum.dev` namespace and publishes both manifests.

The publisher binary is pinned to a release and digest; it does not track a moving `latest` asset.

## Required secret

The workflow reads one repository Actions secret: **`MCP_PRIVATE_KEY`**. It must contain the existing private key corresponding to the public proof hosted at `/.well-known/mcp-registry-auth`, in the private-key format accepted by:

```bash
mcp-publisher login http --domain mareliberum.dev --private-key "$MCP_PRIVATE_KEY"
```

Add it under **Repository Settings → Secrets and variables → Actions**. The private key must never be committed to Git, pasted into an issue or pull request, or shared in chat. The workflow does not print or persist it.

If the existing private key is unavailable, rotate the domain proof and the Actions secret together from a trusted machine before publishing. Do not generate a replacement key in CI.

## Release invariants

- Runtime and manifest versions stay in lockstep.
- The verified `dev.mareliberum` namespace is preserved.
- The Sea and Lean manifests keep their own distinct public endpoints.
- Only a fully validated manifest is sent to the Registry.
- An automatic workflow failure is not treated as a successful publication; verify the resulting version in the official Registry after a green run.
