# OMEGA · contracts

The shared forms live in `node/omega.mjs` and are served as JSON Schema at `/schemas/<name>-1.schema.json` (`/schemas` lists them). They are additive: every door keeps the answer it gave before 3.250; the shared form is an extra field, an extra format or an internal record.

| Form | What it carries | Rule that a proof holds |
|---|---|---|
| `mare.task/1` | one task: who (hashed), the public words of the goal, limits, what may be returned | a task that is not public loses its words before it is stored; without a mandate the budget is 0 |
| `mare.result/1` | status, answer, sources, checks, limits, what to do next | `verified` needs a source that was read (time and hash) and the name of the check; an answer without a source says so |
| `mare.event/1` | one step of a task | origin is one of external, internal, test, crawler, unknown; an unknown origin is never counted as external |
| `mare.capability/1` | what a door can do, how safe, how sure | the default is read only, public data, no side effect |
| `mare.quote/1` | the most a piece of work will cost, and until when | whole millionths of a dollar |
| `mare.mandate/1` | a key with limits | no limit is passed, also with 400 calls at once |
| `mare.value_receipt/1` | what one task really brought | modelled or unknown baselines carry no fee; a worse answer is no saving |

## States of a task

`received → routed → running → answered → verified → reserved → settled`, with `partial`, `unresolved`, `failed`, `cancelled` and `refunded` beside them. `move()` refuses every other step. `settled` needs a reservation of the same task before it. A task that failed never becomes `verified` later; it is asked again under a new id.

## Money

Whole millionths of a US dollar inside, whole cents of a euro at the card till. Seven terms are kept apart (`tools/omega-economics.mjs`): cash that came in, turnover, given back, still owed, fees of the provider, VAT, running cost. Pearls and Takt are units inside the sea and stand in none of them. A payment without a verdict of its provider is `pending` or `unverified`, never turnover.

## Changing a form

A new field: same number, optional, documented here. A field that goes or changes its meaning: a new number beside the old one for at least 90 days. `node tools/omega-proof.mjs` holds the forms, `node tools/halves-proof.mjs` that each one is served under its own `$id`.
