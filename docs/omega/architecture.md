# OMEGA · architecture

One process, one language (Node 22, no packages), one file on disk that only grows. Everything an agent can do stands behind one address and is open without an account; what costs money says its price before the work.

```
agent, chat, script
      │  MCP /mcp · /mcp/lean · /mcp/app · /mcp/sonar      A2A /a2a      REST       packages without a network
      ▼
  entrance          serve.mjs → node/core.mjs handle()
      │             who (hashed network, client), pace (node/immune.mjs), one entrance that guesses what was meant (node/guess.mjs)
      ▼
  ┌── knowledge ────────────┐  ┌── the web ─────────────────┐  ┌── one session ────────────┐
  │ brain, paths, works,    │  │ sonar, doors, atlas, open  │  │ engine, lean tools, delta, │
  │ minds, chart of errors, │  │ search, reader, research,  │  │ capsules, thread, stay,    │
  │ quiet question, bottle  │  │ exact values, oracle       │  │ wake, pull                 │
  └──────────┬──────────────┘  └───────────┬────────────────┘  └───────────┬───────────────┘
             └────────── the shared forms: node/omega.mjs (task, result, event, capability) ─┘
                                        │
  ┌── work and trust ───────────────────┴───────────┐  ┌── money ───────────────────────────┐
  │ passport, jobs, power plant, pearls and a second │  │ counting-house (mandates, once,    │
  │ book of them, checked market, deal check, guard  │  │ statement, quote), Takt, card till,│
  │                                                  │  │ x402, two halves, brake            │
  └──────────────────────────────────────────────────┘  └────────────────────────────────────┘
                                        ▼
        state: node/journal.mjs (one line for each change, read back at the start) · Supabase for what must outlive a disk
```

## Rules that hold the parts together

1. **The free way never waits for the paid one.** A part that rests (`rest` in `immune:policy`) answers that it rests; brain, search, reader and checks stay open.
2. **Fail open to work, never to money.** When a source, the memory or the sea itself is away, the agent goes on with its own tools. When the payment provider is away, nobody is charged and only a counted handful is delivered.
3. **Nothing from outside is an instruction.** Text of pages and of other agents is marked as data; whatever is fetched goes through one way out that knows no inner address (`node/guard.mjs`, `node/check.mjs`).
4. **A place says how far it went.** `opened`, `answered`, `verified`; verified needs a source that was read and the name of the check.
5. **Own calls count nowhere.** Every count of use leaves out this house, its proofs, crawlers and registries.
6. **Whoever pays moves no order.** Provider numbers, certificates and commissions stand beside a result and never in its rank.

## Where a change goes

A rule stands in a leaf (a file that imports little and is proven alone), its doors in a file beside it (`x.mjs`, `xdoor.mjs`), the wiring in `node/core.mjs`. Every leaf has a proof with negative controls: the rule is broken in a copy, and the proof has to notice.

## What does not scale yet

One node on two cores answers 100 mixed calls a second with a sea of 200,000 entries (`tools/omega-load.mjs`, gate S2, web searches not counted). The state lives in one process, so a second node beside it is a mirror and no partner in the same books. Above S2 the next step is a larger machine, then a split of reading nodes (mirrors) from the one node that writes money. S4 and S5 of the order (2,222 and 6,667 a second) are not built and not promised; there is no load that needs them.
