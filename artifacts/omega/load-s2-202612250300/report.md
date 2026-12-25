# load-s2-202612250300

S2: 100 a second for 40 s on one node, 200,000 made-up entries. Decision: **fail**.

| | n | p50 | p95 | p99 | answers |
|---|---|---|---|---|---|
| all | 3960 | 13.3 ms | 638.7 ms | 2545.6 ms | 0 failed |
| brain | 880 | 19.3 | 2034.6 | 4090 | 200: 880 |
| search | 680 | 9.2 | 205.3 | 974.7 | 200: 680, 503: 40 |
| think (MCP) | 600 | 32.5 | 2189.3 | 3009.2 | 200: 600 |
| llms.txt | 320 | 5.8 | 197.5 | 569.3 | 200: 320 |
| home page | 200 | 9.1 | 212.1 | 568.1 | 200: 200 |
| an error message | 320 | 3.1 | 196.1 | 561.5 | 200: 320 |
| prices | 240 | 8.4 | 198.2 | 661.2 | 200: 240 |
| quote | 160 | 8.1 | 167.2 | 774.9 | 200: 160 |
| health | 240 | 10.2 | 165.8 | 509.2 | 200: 240 |
| halves | 80 | 5.3 | 278.6 | 644 | 200: 80 |
| handoff | 240 | 2.2 | 192.1 | 665.5 | 201: 240 |

Memory: 257 MB at the start, 714 MB at most. 240 handoffs were left during the load, 0 were lost over a restart (1.4 s).

- one node and the crowd shared 2 cores of Intel(R) Xeon(R) Processor @ 2.80GHz with 8 GB, other work may have run beside them
- no outside source was asked: a web search or a page read costs more time than shown here
- a made-up sea answers differently from the real one
