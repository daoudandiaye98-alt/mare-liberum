# agents-2026-12-15-second

public facts, same agent with and without the sea. proof/agents-2026-12-15.json, set second. Decision: **unproven**.

| | without the sea | with it |
|---|---|---|
| solved | 80 % | 90 % |
| tokens | 238838 | 174622 |
| seconds | 90 | 224 |

```json
{
 "of": "the share solved, 95 %, Wilson",
 "baseline": [
  0.584,
  0.9193
 ],
 "variant": [
  0.699,
  0.9721
 ],
 "paired": {
  "both": 15,
  "only_without": 1,
  "only_with": 3,
  "none": 1,
  "p_two_sided": 0.625
 }
}
```

What it does not say:

- One run for each column, one kind of agent, forty tasks: enough to find what is broken, too few for a claim about all agents.
- The tasks were written by the people who build the sea. They lean towards questions with one short, checkable answer.
- Both agents may know some answers already; they were told to look each one up.
- The sea needs more calls: it is asked first, then its door is read.
- tokens and seconds are sums of a whole run: how much they vary from run to run was not measured
- the sea was slower: 224 s against 90 s for the whole list
