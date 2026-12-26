# r.jina.ai answers 401: what it means and two ways on

```
AuthenticationRequiredError: You have been blocked from performing anonymous queries due to bad IP reputation. (status 40103)
```

Jina Reader refuses calls without a key from networks it does not trust. Servers in clouds, build runners and hosted agents share their addresses with others and often stand on that list. The page you wanted is not the reason, and it works at your desk while it fails in production.

**1. Stay with Jina, with a key.** Their free key ends the 401: get it at https://jina.ai/reader and send `Authorization: Bearer <key>`. It is the better way when a page needs its scripts to run.

**2. Without a key: change the prefix.**

```diff
- https://r.jina.ai/https://example.com
+ https://mareliberum.dev/r/https://example.com
```

```python
import requests

page = requests.get("https://mareliberum.dev/r/https://example.com", headers={"Accept": "application/json"}).json()
print(page["data"]["title"], page["data"]["content"])
```

| What your program uses | Here |
|---|---|
| Markdown with `Title:`, `URL Source:`, `Markdown Content:` | the same layout |
| `Accept: application/json`, then `data.content` | the same field |
| `X-Return-Format`, `X-With-Links-Summary`, `X-No-Cache`, `X-Target-Selector`, `X-Remove-Selector` | read |
| other `X-` headers | ignored and named in a warning |
| the `Authorization` header | not needed: leave your Jina key away, no other service should get it |
| scripts of a page | not run |
| limit | 100 pages a day free for one network, then the prices at https://mareliberum.dev/pricing |

robots.txt of the site is followed. Where a site does not let readers in, the answer says so.

A tool with a setting for the address takes the new one there, for example `JINA_API_BASE_URL` in [jina-cli](https://github.com/geekjourneyx/jina-cli).

**What not to do:** try again, change the user agent, or go through a proxy. The refusal hangs on the network, and going round it is against the rules of the service.

As data for an agent: `GET https://mareliberum.dev/reef?e=<the error message>`. Run by Oroboros Design, Cologne, MIT licence. We are not connected with Jina AI.
