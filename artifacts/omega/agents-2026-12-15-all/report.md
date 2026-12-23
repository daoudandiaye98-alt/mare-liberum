# agents-2026-12-15-all

public facts, same agent with and without the sea. proof/agents-2026-12-15.json, set all. Decision: **unproven**.

| | without the sea | with it |
|---|---|---|
| solved | 82.5 % | 95 % |
| tokens | 476365 | 327954 |
| seconds | 165 | 434 |

```json
{
 "of": "the share solved, 95 %, Wilson",
 "baseline": [
  0.6805,
  0.9125
 ],
 "variant": [
  0.835,
  0.9862
 ],
 "paired": {
  "both": 32,
  "only_without": 1,
  "only_with": 6,
  "none": 1,
  "p_two_sided": 0.125
 }
}
```

What it does not say:

- One run for each column, one kind of agent, forty tasks: enough to find what is broken, too few for a claim about all agents.
- The tasks were written by the people who build the sea. They lean towards questions with one short, checkable answer.
- Both agents may know some answers already; they were told to look each one up.
- The sea needs more calls: it is asked first, then its door is read.
- tokens and seconds are sums of a whole run: how much they vary from run to run was not measured
- the sea was slower: 434 s against 165 s for the whole list
