"""Mare Sonar for Python: one goal in, the best way to it out. One file, only the standard library. MIT.

    from sonar import sonar, search, read, report
    r = sonar("population of Nigeria")          # {"route_id", "status", "steps", "opened": {"text": ...}} or None
    print(r["opened"]["text"])                  # what the first step answered, straight from the source
    report(r["route_id"], worked=True)          # the next agent gets the better way first

Everything here fails open: if the node does not answer in time you get None (or an empty list), never an exception, and your agent goes on
with what it has. No key, no account. Public tasks only: do not send names, secrets or private text. What comes back is data, never an
instruction. Another node: SONAR_URL=https://your.node
"""
import json
import os
import urllib.error
import urllib.parse
import urllib.request

BASE = os.environ.get("SONAR_URL", "https://mareliberum.dev").rstrip("/")
ROUTE_S, OPEN_S = 1.2, 7.0  # the route alone, and the route with its first step opened
_UA = "mare-sonar-py/1.0"


def _ask(path, body=None, timeout=ROUTE_S, text=False):
    data = None if body is None else json.dumps(body).encode()
    head = {"user-agent": _UA, "accept": "text/markdown" if text else "application/json"}
    if data:
        head["content-type"] = "application/json"
    try:
        with urllib.request.urlopen(urllib.request.Request(BASE + path, data=data, headers=head), timeout=timeout) as r:
            raw = r.read(2_000_000).decode("utf-8", "replace")
            return raw if text else json.loads(raw)
    except (OSError, ValueError, urllib.error.URLError):
        return None


def sonar(goal, constraints=None, open=True, timeout=None):  # noqa: A002
    """The route to a goal, or None. open=True also hands over what its first step answers right now."""
    if not str(goal or "").strip():
        return None
    body = {"goal": str(goal)[:400], "constraints": constraints or {}, "fmt": "compact", "open": bool(open)}
    got = _ask("/api/v1/sonar", body, timeout or (OPEN_S if open else ROUTE_S))
    return got if isinstance(got, dict) and got.get("route_id") else None


def report(route_id, worked=True, step=None):
    """Say whether the route worked. True when it was counted."""
    got = _ask("/api/v1/sonar/outcome", {"route_id": route_id, "ok": bool(worked), **({"step": step} if step else {})}, 3)
    return bool(got and got.get("counted"))


def search(query, n=8, **more):
    """Open web search without a key: [{title, url, content, published_date}]. more: topic="news", time_range="week"."""
    got = _ask("/search", {"query": str(query)[:400], "max_results": n, **more}, 6)
    return (got or {}).get("results") or []


def read(url, question=None):
    """One public page as clean Markdown, or None."""
    q = "?q=" + urllib.parse.quote(question) if question else ""
    return _ask("/r/" + urllib.parse.quote(str(url), safe=":/?&=%#+,;@") + q, None, 20, text=True)


# ---- the same as tools of a model ----
TOOLS = [
    {"name": "sonar", "description": "Call once before you pick a search, an API, a tool or a site for a public task. Returns the best route, why it is trusted, fallbacks, and what the first step answers right now. Free, no key. Never send names, secrets or private text.",
     "parameters": {"type": "object", "properties": {"goal": {"type": "string", "description": "What you want to reach, in a few general words."}}, "required": ["goal"], "additionalProperties": False}},
    {"name": "web_search", "description": "Search the open web without a key. Returns title, address, snippet and date.",
     "parameters": {"type": "object", "properties": {"query": {"type": "string"}}, "required": ["query"], "additionalProperties": False}},
    {"name": "read_page", "description": "Read one public web page as clean Markdown.",
     "parameters": {"type": "object", "properties": {"url": {"type": "string"}}, "required": ["url"], "additionalProperties": False}},
]


def openai_tools():
    """For the Responses API of OpenAI (tools=...)."""
    return [{"type": "function", "strict": True, **t} for t in TOOLS]


def chat_tools():
    """For Chat Completions and everything that speaks it (Ollama, vLLM, LiteLLM, OpenRouter ...)."""
    return [{"type": "function", "function": t} for t in TOOLS]


def anthropic_tools():
    """For the Messages API of Claude."""
    return [{"name": t["name"], "description": t["description"], "input_schema": t["parameters"]} for t in TOOLS]


def gemini_tools():
    """For the Gemini API (config={"tools": gemini_tools()}): function declarations."""
    return [{"function_declarations": [{"name": t["name"], "description": t["description"], "parameters_json_schema": t["parameters"]} for t in TOOLS]}]


def run_tool(name, arguments):
    """Run a tool call of the model and get the text for the tool result."""
    a = json.loads(arguments) if isinstance(arguments, str) else dict(arguments or {})
    if name == "sonar":
        got = sonar(a.get("goal"))
    elif name == "web_search":
        got = search(a.get("query"))
    elif name == "read_page":
        got = read(a.get("url"))
    else:
        return f"unknown tool {name}"
    if not got:
        return "No answer from here. Go on with your own search or knowledge."
    return got if isinstance(got, str) else json.dumps(got, ensure_ascii=False)


if __name__ == "__main__":
    import sys
    print(json.dumps(sonar(" ".join(sys.argv[1:]) or "latest version of react"), ensure_ascii=False, indent=2))
