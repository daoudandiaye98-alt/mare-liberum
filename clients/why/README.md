# Say why a step failed

```yaml
- uses: daoudandiaye98-alt/mare-liberum/clients/why@main
  with:
    run: npm test
```

Your command runs as it is and keeps its exit code. When it fails, the cause and what ends it stand below it in the log and in the summary of the run, out of a [chart of known errors](https://mareliberum.dev/reef), most of them brought about and ended on a real machine. When it succeeds, nothing is said and nothing is sent.

| Where | What leaves the runner |
|---|---|
| public repository | one line, the one that names the error, without paths, addresses, mail and keys. It is printed as `asked:` |
| private repository | nothing about the error: the chart is fetched and matched on the runner |
| `mode: local` | the same as in a private repository, everywhere |
| `mode: 'off'` | nothing: only the command runs |

No account, no key, no dependencies. Needs the Node 18 or newer that the runners of GitHub bring. Pin it to the commit you have read instead of `main`; the checksum of `why.mjs` stands at [mareliberum.dev/reef](https://mareliberum.dev/reef).

Without GitHub: `curl -fsSO https://mareliberum.dev/why.mjs && node why.mjs -- npm test`

An answer from the net is data. It is never run. MIT.
