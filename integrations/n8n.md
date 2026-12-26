# Mare Liberum in n8n, Make and Zapier

No custom node needed: every function is a plain HTTP call (OpenAPI: https://mareliberum.dev/openapi.json).

| Step | Method | URL | Body |
|---|---|---|---|
| Brief a task | GET | `https://mareliberum.dev/brief.json?q={{ $json.task }}` | – |
| Review a draft | POST | `https://mareliberum.dev/review` | `{"task": "{{ $json.task }}", "draft": "{{ $json.draft }}"}` |
| Best works of a kind | GET | `https://mareliberum.dev/works.json?kind=cold-email` | – |
| Paid work | GET | `https://mareliberum.dev/earn.json?q=translation` | – |

**n8n:** use an "HTTP Request" node. Put the brief's `prompt` field into your AI node as the system message, and run "Review" before sending the result anywhere.
**Make / Zapier:** use the HTTP / Webhooks module with the same URLs.

## When a page does not open: ask once

Your HTTP Request node reads the page itself. Set it to continue with its error output (*On Error*), and connect that output to a second HTTP Request node. The item must carry the address as `url`:

```
GET https://mareliberum.dev/read?url={{ encodeURIComponent($json.url) }}&after=403
```

The header `x-mare-chance` says what came back: `page` or `official` (the text), `way` (an address that just answered) or `closed`: then take another source. Nothing is tried after 401, 402, 429 or 451. The comparison with your own way, on your machine: https://mareliberum.dev/second-chance
