# Landing Page Test: 10 Simulated Customers

Give the address of a page, or a draft. Ten simulated customers read it, each with the one question that has to be answered before they buy, sign up or start. You get what they do not find, and the words to paste. After your change the same ten read the page again, and the report says what it won.

**You pay only for reports you get.** A page that cannot be read is listed with the reason and costs nothing.

## What is in a report

| Field | What it holds |
|---|---|
| `found`, `of` | how many of the ten find what they need: 4 of 10 |
| `stillOpen` | what is missing, by theme (price, proof, delivery, how to get out again), with the questions |
| `changeFirst` | one to three changes, the most helpful first, each with the words to paste. What your page does not say is a gap in square brackets, never an invented fact |
| `customers` | each of the ten: who, the question, the words on your page that answer it, the thought |
| `sinceLastTime` | the second time: how many before and now, what was won, what was lost |
| `comparedWith` | with `compareWith`: how many of the ten find more on your page, how many on theirs, and what theirs answers and yours does not |
| `panel` | the name of these ten, for the next round |
| `reportUrl` | the report as a page to share, for 30 days |

## The loop that makes a page better

1. Run it with your page: `{"urls": ["https://your-site.com/pricing"], "goal": "start the free trial"}`
2. Paste the proposed words and fill the gaps in square brackets.
3. Run it again with the panel name: `{"panels": ["cp…"]}`. The same ten read the page again.
4. Stop when the number no longer grows.

Before a page is online, send the draft: `{"text": "<the text or HTML>", "panels": ["cp…"]}`.

## Your page or theirs?

Name a page of a competitor, and the same ten read both in the same moment, with questions that fit both:

```json
{
  "urls": ["https://your-site.com/pricing"],
  "compareWith": "https://competitor.com/pricing"
}
```

You see who finds more where, and in their own words what they answer and you do not. One more or less of the ten is chance: then nobody is ahead, and the report says so. It costs the same as one report.

## Use it from an agent

An AI agent that builds or edits a page can call this Actor through the [Apify MCP server](https://mcp.apify.com) after each change and work until the ten find what they need.

```json
{
  "urls": ["https://your-site.com/product"],
  "goal": "put it into the cart and buy it",
  "audience": "people who cycle to work"
}
```

- **Several pages:** up to 50 in one run, one report for each.
- **Your budget:** set a maximum cost for the run. The Actor checks it before the ten read, and stops there.
- **How long it takes:** about 20 to 40 seconds for a page.

## How the number is made

A language model looks for the answer to each question and copies the words of your page that give it. Then a program looks for these words on the page. If they do not stand there, the answer counts as none. The count is made by the program, not by the model, so nobody can be polite to your page.

## What it is not

- The customers are simulated. They are no real people, and the number is no forecast of sales or conversion.
- It reads the text of a page, not its design, pictures or speed. A page that is built only by scripts may come back as `not tested`; send its text or HTML instead.
- It follows robots.txt. It passes no login, no captcha and no paywall.

## Where your data goes

The address, the draft, the goal and the audience go to [Mare Liberum](https://mareliberum.dev/customers) at mareliberum.dev, which runs on a server in Finland (EU). The language models are open models that Hetzner runs in the EU and, by its own statement, without storing anything of what they read. The text of a draft is not kept. A report is kept for 30 days, under a name only you get. Your Apify user name, mail address or token are never sent.

Mare Liberum is operated by Oroboros Design, Köln. [Terms](https://mareliberum.dev/terms) · [Privacy](https://mareliberum.dev/privacy) · Questions: open an issue on this Actor.
