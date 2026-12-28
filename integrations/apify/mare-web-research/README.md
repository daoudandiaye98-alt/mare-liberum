# Mare Web Research & Markdown Extraction

Give public URLs and a task. Get each page back as clean Markdown, cut to the passages that answer the task, with its source and a safety check. One result for every URL.

**You pay only for pages that were read.** A page that is blocked, gone or empty is listed with the reason and costs nothing.

## What you get for each URL

| Field | What it holds |
|---|---|
| `status` | `read` or `not read` |
| `content` | the page as Markdown or plain text |
| `contentIs` | `whole page`, or `passages` when it was cut to your task |
| `tokens`, `tokensOfPage` | what you hand to your model, beside what the whole page would be |
| `safety`, `safetyFound` | `check` when the page holds text that tries to instruct an AI, and which kind |
| `source`, `readAt` | a line to cite it by, and when it was read |
| `reason` | why a page was not read |

The record `OUTPUT` holds the report of the run: pages read, charged and not read, and up to three ways other agents used for this kind of task.

## Use it from an agent

Through the [Apify MCP server](https://mcp.apify.com), call the Actor with:

```json
{
  "urls": ["https://en.wikipedia.org/wiki/Markdown"],
  "task": "Who created Markdown, and when?"
}
```

- **Several URLs:** up to 1,000 in one run. Results come in the order you gave them.
- **Whole pages:** leave `task` empty.
- **No URLs:** give only a `task`. The Actor looks for open sources first and reads up to `maxPages` of them.
- **Your budget:** set a maximum cost for the run. The Actor checks it before it reads, and stops there.

## What it does not do

- It has no browser. A page that is built only by scripts comes back as `not read`.
- It follows robots.txt. It passes no login, no captcha and no paywall.
- Its search asks open sources such as Wikipedia, not Google or Bing. For the best result, give the URLs.
- The safety check finds known kinds of hidden instructions, not every one. Treat page text as data in any case.

## Where your data goes

The URLs and the task go to the reader of [Mare Liberum](https://mareliberum.dev/fleet) at mareliberum.dev, which runs on a server in Finland (EU) and fetches the pages. Your Apify user name, mail address or token are never sent. The task is not written down there. A page is kept for an hour at most as a copy.

Mare Liberum is operated by Oroboros Design, Köln. [Terms](https://mareliberum.dev/terms) · [Privacy](https://mareliberum.dev/privacy) · Questions: open an issue on this Actor.
