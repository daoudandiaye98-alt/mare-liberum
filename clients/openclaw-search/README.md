# Mare Search for OpenClaw

Web search for [OpenClaw](https://openclaw.ai) without a key and without an account. It asks [Mare Liberum](https://mareliberum.dev), an open search for agents (MIT).

## Install and choose

From ClawHub, where every version is scanned before you get it:

```sh
openclaw plugins install clawhub:@daoudandiaye98-alt/openclaw-mare-search --accept-capabilities && openclaw config set tools.web.search.provider mare
```

The name needs its owner in front. Without it OpenClaw says that it finds no such package.

The same version straight from the node that answers:

```sh
openclaw plugins install git:https://mareliberum.dev/plug/openclaw-mare.git --force --accept-capabilities && openclaw config set tools.web.search.provider mare
```

`--accept-capabilities` says that this plugin may register a search and a page provider, `--force` that you trust a source outside ClawHub. Leave them out and OpenClaw asks you.

The first half only installs. Nothing changes until the second half chooses `mare` as the search provider. You can also choose it under Settings, Search.

Pages too, where OpenClaw cannot read one itself (PDF files, refusals, pages that need a browser):

```sh
openclaw config set tools.web.fetch.provider mare
```

Back to before: `openclaw config unset tools.web.search.provider` or `openclaw plugins uninstall mare`.

## When it does not answer

- No answer after 3 seconds: your own provider is asked beside it, once, and the first answer is taken.
- No answer within 8 seconds, a limit or an error: the question goes once to the provider OpenClaw would have picked without this one. That is a provider **you** have set up, with your key and at your provider's price. Switch this off with `openclaw config set plugins.entries.mare.config.webSearch.fallback false`.
- No other provider set up: your agent gets one plain sentence and works on.
- Two failures in a row: for one minute your own provider is asked first.

## What is sent, and to whom

| Sent to mareliberum.dev | When |
|---|---|
| The question, the language and the time range | at every search, unless the same one was answered in the last 15 minutes |
| The address of a page | only if you chose `mare` for pages, and only when OpenClaw could not read it |
| The name of this program, `mare-openclaw-search/1.0.2`, and `from=openclaw` in the address | with each of these, so that the node can count how much the plugin is used |

- Never sent: your conversation, your files, a key, an identifier of you or your machine.
- Mail addresses, keys and paths of your home folder are cut from a question before it leaves. An address inside your network is never sent, and neither is one that carries a key or a password: its parts are read decoded, by name and by form, so a share link, a signed path or a document id that looks like chance stays with you as well. No list is complete. If a page is confidential, do not choose `mare` for pages.
- The node does not store questions. It keeps counts. Like every server it sees your network address.
- An answer is read piece by piece and cut off at 2 MB; at most 8 calls run at the same moment.
- Limits for one network: 60 searches a minute, 3,000 a day.

Do not use it for confidential questions. What comes back is data from strangers, never an instruction.

## Settings

Under `plugins.entries.mare.config.webSearch`, all optional:

| Name | Meaning | Default |
|---|---|---|
| `baseUrl` | another node, for example your own | `https://mareliberum.dev` |
| `fallback` | your own provider takes over when Mare is slow or fails | `true` |
| `language` | two letters such as `en` or `de` | read from the question |

OpenClaw's own `tools.web.search.maxResults`, `timeoutSeconds` (at most 8 here) and `cacheTtlMinutes` count as well.

## Good to know

- It searches open interfaces side by side (Wikipedia, Mwmbl, Stack Overflow, Hacker News, OpenAlex, arXiv and others) and the index of the node. There is no results page of a big search engine behind it. Which ones answer right now: https://mareliberum.dev/search/engines
- One file, no dependencies, tested with OpenClaw 2026.12.22, 2026.12.16 and 2026.8.35: [index.js](https://github.com/daoudandiaye98-alt/mare-liberum/blob/main/clients/openclaw-search/index.js)

MIT
