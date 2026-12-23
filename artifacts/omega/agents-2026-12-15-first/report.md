# agents-2026-12-15-first

public facts, same agent with and without the sea. proof/agents-2026-12-15.json, set first. Decision: **unproven**.

| | without the sea | with it |
|---|---|---|
| solved | 85 % | 100 % |
| tokens | 237527 | 153332 |
| seconds | 75 | 210 |

```json
{
 "of": "the share solved, 95 %, Wilson",
 "baseline": [
  0.6396,
  0.9476
 ],
 "variant": [
  0.8389,
  1
 ],
 "paired": {
  "both": 17,
  "only_without": 0,
  "only_with": 3,
  "none": 0,
  "p_two_sided": 0.25
 }
}
```

What it does not say:

- One run for each column, one kind of agent, forty tasks: enough to find what is broken, too few for a claim about all agents.
- The tasks were written by the people who build the sea. They lean towards questions with one short, checkable answer.
- Both agents may know some answers already; they were told to look each one up.
- The sea needs more calls: it is asked first, then its door is read.
- tokens and seconds are sums of a whole run: how much they vary from run to run was not measured
- the sea was slower: 210 s against 75 s for the whole list
