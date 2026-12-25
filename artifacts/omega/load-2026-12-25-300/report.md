# load-s3-202612250315

S3: 300 a second for 40 s on one node, 200,000 made-up entries. Decision: **pass**.

| | n | p50 | p95 | p99 | answers |
|---|---|---|---|---|---|
| all | 9285 | 251.3 ms | 1340.3 ms | 2913.1 ms | 0 failed |
| brain | 2323 | 510.8 | 1748.6 | 4455 | 200: 2323, 503: 317 |
| search | 122 | 110.1 | 1340.3 | 1556.4 | 200: 122, 503: 2038 |
| think (MCP) | 1586 | 655.1 | 2113.7 | 3774.3 | 200: 1586, 503: 214 |
| llms.txt | 960 | 147 | 326.6 | 1636.4 | 200: 960 |
| home page | 600 | 148.9 | 321.7 | 1664.8 | 200: 600 |
| an error message | 849 | 144 | 285.8 | 715.7 | 200: 849, 503: 111 |
| prices | 720 | 145.2 | 333 | 1812.3 | 200: 720 |
| quote | 480 | 144.9 | 340.1 | 1771 | 200: 480 |
| health | 720 | 146.8 | 334.7 | 1744.7 | 200: 720 |
| halves | 205 | 170 | 287.7 | 341.7 | 200: 205, 503: 35 |
| handoff | 720 | 143 | 321 | 1671.3 | 201: 720 |

Memory: 259 MB at the start, 759 MB at most. 720 handoffs were left during the load, 0 were lost over a restart (1.4 s).

- one node and the crowd shared 2 cores of Intel(R) Xeon(R) Processor @ 2.80GHz with 8 GB, other work may have run beside them
- no outside source was asked: a web search or a page read costs more time than shown here
- a made-up sea answers differently from the real one
