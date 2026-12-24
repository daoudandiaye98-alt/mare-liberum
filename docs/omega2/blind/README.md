# Questions written before they are asked

A bench that everybody has seen measures how well one has prepared for it. Each set here holds forty questions an agent looks up (errors, facts, tools, four languages), written down with what a right answer has to hold **before** the first of them was asked, and not changed afterwards. Once a set has been used to improve the node it is a regression set. What counts for an improvement is the next set, written after the work was done.

`node tools/blind-ask.mjs` asks them at `GET /brain?fmt=beside`, one after the other, as `MareLiberum-session/1.0`, so they are counted nowhere as visits.

| Set | Written | Node | Right | Claimed and wrong | Nothing or left open | p50 |
|---|---|---|---|---|---|---|
| 1 | 23 Dec 2026, 22:30 | 3.255.0, live | 22 | 10 | 8 | 1,286 ms |
| 2 | 23 Dec 2026, 23:05 | 3.255.0, live | 23 | 9 | 8 | 1,241 ms |
| 2 | the same | the work after set 1, on a machine of its own | 25 | 5 | 10 | 724 ms |
| 3 | 23 Dec 2026, 23:28 | 3.255.0, live | 23 | 8 | 9 | 1,006 ms |
| 3 | the same | the work after set 2, on a machine of its own | 33 | 3 | 4 | 337 ms |
| 1 | the same | 3.256.0, live, 24 Dec 2026 | 23 | 10 | 7 | 1,185 ms |
| 2 | the same | 3.256.0, live, 24 Dec 2026 | 23 | 8 | 9 | 1,369 ms |
| 3 | the same | 3.256.0, live, 24 Dec 2026 | 22 | 9 | 9 | 1,065 ms |
| **4** | 24 Dec 2026, 01:26 | 3.258.0, live, 24 Dec 2026, never asked before | **29** | **5** | **6** | **458 ms** |
| 1 | the same | 3.258.0, live | 33 | 1 | 6 | 378 ms |
| 2 | the same | 3.258.0, live | 28 | 2 | 10 | 401 ms |
| 3 | the same | 3.258.0, live | 32 | 4 | 4 | 429 ms |
| **5** | 24 Dec 2026, 08:06 | 3.259.0, live, 24 Dec 2026, never asked before | **27** | **8** | **5** | **897 ms** |
| 1 | the same | 3.259.0, live | 32 | 2 | 6 | 771 ms |
| 2 | the same | 3.259.0, live | 30 | 2 | 8 | 595 ms |
| 3 | the same | 3.259.0, live | 32 | 4 | 4 | 607 ms |
| 4 | the same | 3.259.0, live | 31 | 4 | 5 | 509 ms |
| **6** | 24 Dec 2026, 14:43 | 3.260.0, live, 24 Dec 2026, never asked before, in the first minutes after its start | **26** | **4** | **10** | **1,056 ms** |
| 6 | the same | 3.260.0, live, ten minutes later | 30 | 6 | 4 | 311 ms |
| 1 | the same | 3.260.0, live | 34 | 0 | 6 | 558 ms |
| 2 | the same | 3.260.0, live | 33 | 0 | 7 | 574 ms |
| 3 | the same | 3.260.0, live | 32 | 4 | 4 | 577 ms |
| 4 | the same | 3.260.0, live | 32 | 2 | 6 | 438 ms |
| 5 | the same | 3.260.0, live | 32 | 5 | 3 | 576 ms |

How to read this:

- 3.256.0 went live with other work and moved nothing here: 68 of 120 before, 68 of 120 after. With 3.258 the three known sets went from 68 to 93 of 120, and the fourth, which nobody had asked before, holds 29 of 40: about what a new question can expect.
- The fifth set was asked two minutes after 3.259 had started: 27 of 40, no better than the fourth (29). Together 56 of 80 questions nobody had asked before: seven of ten is what a new question can expect. Four of its eight wrong answers were answers to another question on Stack Overflow or in the open web; that rule was missing on one of two ways and stands since 3.260.
- The sixth set was asked from the tenth second after the start of 3.260: 26 of 40. Four of its misses (the speed of light, the port of MongoDB) are in the book of known answers, which is made in the first seconds after a start; asked again ten minutes later the same questions came to 30. The number that counts is the first one, 26: a node answers at every hour. Since 3.261 a question waits for the book in those seconds. Its key for "latest LTS version of node.js" says 24; the node answered 26.15.1, and nodejs.org calls that line LTS since October 2026: the verdict "wrong" stands in the table all the same, a key is not changed after the asking.
- The live runs stand for programs in `results.json`, from which `docs/omega2/STATUS.md` reads them.
- The verdict is a pattern, not a judge. It calls a poor answer right when the word stands in it: in set 3 "http 418" counted as right on a sentence about a reverse proxy. Read the lines.
- The machine of its own is a workspace with two shared cores, whose network Wikipedia and Stack Exchange slow down. Numbers of the live node after a release stand in their own rows.
- Forty questions are few. A difference of two or three is noise, one of ten is not.
- The one who wrote the questions also wrote the code. Whoever wants a fairer measurement writes a set of his own; the file format is three fields a line.
