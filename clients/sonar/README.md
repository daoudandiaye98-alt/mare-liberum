# Mare Sonar clients

One file each, only the standard library, no key. They fail open: if the node does not answer in time you get nothing back and your agent goes on.

| File | For |
|---|---|
| `sonar.py` | Python: `sonar()`, `search()`, `read()`, `report()`, and the same as tools for OpenAI, Claude and Chat Completions |
| `sonar.mjs` | Node, Bun, Deno, workers, browsers: the same, plus `aiTools()` and the middleware `sonarFirst()` for the Vercel AI SDK |
| `langchain_sonar.py` | LangChain and LangGraph agents: tools and the middleware `SonarFirst` (beside `sonar.py`) |
| `agents_sonar.py` | OpenAI Agents SDK: function tools (beside `sonar.py`) |

```
curl -O https://mareliberum.dev/sonar/sonar.py
python3 sonar.py population of Nigeria
```

Another node: `SONAR_URL=https://your.node`. All ways in one line each: https://mareliberum.dev/sonar/plug · MIT
