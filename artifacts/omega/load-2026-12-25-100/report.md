# load-s2-202612250314

S2: 100 a second for 40 s on one node, 200,000 made-up entries. Decision: **fail**.

| | n | p50 | p95 | p99 | answers |
|---|---|---|---|---|---|
| all | 3988 | 5.8 ms | 118.3 ms | 1576.3 ms | 0 failed |
| brain | 880 | 8.4 | 694.4 | 2494.1 | 200: 880 |
| search | 708 | 4.6 | 60.7 | 823 | 200: 708, 503: 12 |
| think (MCP) | 600 | 13.8 | 658.8 | 1997.2 | 200: 600 |
| llms.txt | 320 | 2.3 | 72.3 | 422.4 | 200: 320 |
| home page | 200 | 6.1 | 55.6 | 638.9 | 200: 200 |
| an error message | 320 | 2.5 | 61.2 | 466.6 | 200: 320 |
| prices | 240 | 3.1 | 51.8 | 533.6 | 200: 240 |
| quote | 160 | 2.5 | 54 | 927.7 | 200: 160 |
| health | 240 | 2.9 | 65.7 | 505 | 200: 240 |
| halves | 80 | 2.6 | 75.9 | 821.4 | 200: 80 |
| handoff | 240 | 1.8 | 64.2 | 484.4 | 201: 240 |

Memory: 287 MB at the start, 489 MB at most. 240 handoffs were left during the load, 0 were lost over a restart (1.3 s).

- one node and the crowd shared 2 cores of Intel(R) Xeon(R) Processor @ 2.80GHz with 8 GB, other work may have run beside them
- no outside source was asked: a web search or a page read costs more time than shown here
- a made-up sea answers differently from the real one
