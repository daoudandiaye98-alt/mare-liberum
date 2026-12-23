# OMEGA · runbook

## Release

1. `node tools/prove.mjs --lanes 2 --report <n>` for the whole row (about two hours on two cores). It writes the map of what each proof ran through.
2. A later small change: `node tools/prove.mjs --touched <commit> --report <n>`; it takes the map of that commit. The whole row runs once a day all the same.
3. `node tools/dock.mjs merge <n> --wait`. The gate decides: green row, window :05 to :35, at least 1,000 MB free, 25 minutes apart, not 22:50 to 23:25 and not 04:30 to 04:50. Nobody goes around the gate.
4. Look: `/health` (version), `/status.json` (memory, journal), one call each at `/mcp`, `/brain`, `/search`, `/reef`, `/mandate`, `/prices.json`.

## Going back

The updater keeps the build before. A node that does not answer `/health` in time is replaced by it without a hand. By hand: open a change that turns the commit back and take the same way; never a force push. State on disk is one file that only grows (`node/journal.mjs`); older versions read it. One thing looks different after a step back below 3.250: a private mind that was sealed since reads as empty there and takes new notes beside the seal; the next 3.250 joins both again, nothing is lost (`node/mindseal.mjs`).

## Switches that need no release

| Switch | Effect |
|---|---|
| `rest` in `immune:policy` (`till`, `sonar`, `stay`, `fair`, `0800`, `zeugnis` …) | that part answers that it rests; everything free stays open |
| `MARE_TAKT=count` (any word but the next three) | the minute account counts and charges nobody |
| `MARE_TAKT=off` | nothing is counted |
| `MARE_TAKT=canary` (default) or `on`, with `MARE_TAKT_FROM=YYYY-MM-DD` | without a published first day (2026-12-27 or later) nobody is charged. With one, charging begins on it only when each of the seven days before it was closed and every payer's month agreed with the sum (`days_closed` in `/takt.json`); one missing or broken day and nobody is charged. Then only those who said yes themselves (`POST /takt {"join": true}`), from credit bought before, at most 50 units a day; `canary` takes the first 20 payers and 1 USD a day in all |
| to stop at once | `MARE_TAKT=count` and a restart: units opened before are finished or given up by `mend()`, none is taken twice |
| `MARE_HOUSEWORK=off` | the sea gives out no work of its own. On by the owner's yes of 22 December 2026: at most 250 pearls a month, about 12.50 USD |
| `MARE_KNOWN=off` | the book of known answers is no longer read again from its sources; it answers from the file |
| `MARE_TIDE=off` | values that were handed out are no longer looked at again before they grow old |
| `rest: pledge`, `identity`, `housework` | no seal and no claim · no pass by signature · no work of the sea |

## What to do when

| Sign | First look | Then |
|---|---|---|
| calls slow, `/health` fast | `/status.json`, `node tools/omega-load.mjs --gate S1` on the same commit | names or a source wait: `node/check.mjs`, `node/sonarnet.mjs` |
| free memory under 1,000 MB | process size in `/status.json` | larger machine (16 GB); until then the merge waits |
| provider of payments down | log `mare_pay` | nothing: two unverified answers for each caller, 25 a day, then 503 with the reason |
| books and limits differ | `/statement` of the key, field `agrees_with_the_limits` | `rest: till`, then compare the month in `kontor:b:*` with `kontor:m:*` |
| a wrong answer is reported | `/api/v1/sonar/<route>/failed` counts it | correct the source in the door or the book, never the counter |

## Load

`node tools/omega-load.mjs --gate S0|S1|S2` starts a node of its own with a made-up sea, lets nothing out of the machine and reads every handoff back after a restart. S3 and above need several machines and are not promised.

## Secrets

Keys stand only in the environment of the server. No log line, no report and no proof prints one (`proof:operator`, `proof:standingcert`). A key that was seen somewhere is exchanged first and looked into afterwards.
