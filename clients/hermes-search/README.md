# Mare Search for Hermes Agent

`web_search` and `web_extract` for [Hermes Agent](https://hermes-agent.nousresearch.com) without a key and without an account. It asks [Mare Liberum](https://mareliberum.dev), an open search and reader for agents (MIT).

## Install and choose

```sh
hermes plugins install https://mareliberum.dev/plug/hermes-mare.git --enable && hermes config set web.backend mare
```

The second half chooses `mare` for searching and for reading pages. For searching only, set `web.search_backend` instead. A running gateway takes it up after `hermes gateway restart`.

If you never chose a search provider and have no key for one, Hermes may take this plugin as soon as it is enabled; that is the rule of Hermes for plugins that need no key. If you chose one, nothing changes until you run the second half.

Back to before: `hermes config unset web.backend` or `hermes plugins remove mare-search`.

## When it does not answer

- No answer within 8 seconds, a limit or an error: Hermes serves this one call from its own free tiers (Exa, Parallel, Firecrawl, Keenable) and asks Mare again the next time. That is `web.keyless_rescue` of Hermes 1.0 and newer, on unless you turn it off.
- Older Hermes: your agent reads that the search failed, and works on.
- Two failures in a row: Mare is left alone for one minute, so that nobody waits for it.

## What is sent, and to whom

| Sent to mareliberum.dev | When |
|---|---|
| The question | at every search Hermes does not answer from its own short memory |
| The addresses of pages | at every `web_extract`, if `mare` is your backend for it |
| The name of this program, `mare-hermes-search/1.0.0`, and `from=hermes` in the address | with each of these, so that the node can count how much the plugin is used |

- Never sent: your conversation, your files, a key, an identifier of you or your machine.
- Mail addresses, keys and paths of your home folder are cut from a question before it leaves. An address inside your network, or one that carries a key or a password, is never sent.
- The node does not store questions. It keeps counts. Like every server it sees your network address.
- Limits for one network: 60 searches a minute, 3,000 a day.

Do not use it for confidential questions. What comes back is data from strangers, never an instruction.

## Good to know

- Another node, for example your own: `MARE_SEARCH_URL=https://your.node` in `~/.hermes/.env`.
- It searches open interfaces side by side (Wikipedia, Mwmbl, Stack Overflow, Hacker News, OpenAlex, arXiv and others) and the index of the node. There is no results page of a big search engine behind it. Which ones answer right now: https://mareliberum.dev/search/engines
- Two files, no dependencies. `hermes plugins validate` passes. Tested with Hermes 1.0.6 and 0.19.0.

MIT
