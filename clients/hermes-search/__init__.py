"""Mare Search for Hermes Agent: web_search and web_extract through Mare Liberum, without a key or an account. MIT.

https://mareliberum.dev/sonar/plug

  fails open     no answer in time, a limit or an error comes back as {"success": False}; Hermes then serves the call from its own
                 keyless free tiers (web.keyless_rescue, on by default). After two failures in a row Mare is left alone for a
                 minute, so nobody waits for it again and again
  sends little   the question or the address of a page, and the name of this program. No conversation, no key, no identifier.
                 Mail addresses, keys and paths of your home folder are cut from a question before it leaves; an address inside
                 your network or one that carries a key is never sent
"""

from __future__ import annotations

import ipaddress
import logging
import re
import threading
import time
from typing import Any
from urllib.parse import urlsplit, urlunsplit

from agent.web_search_provider import WebSearchProvider, get_provider_env

logger = logging.getLogger(__name__)

VERSION = "1.0.0"
HOME = "https://mareliberum.dev"
AGENT = f"mare-hermes-search/{VERSION}"
SEARCH_S, READ_S, REST_S, STRIKES, BATCH = 8.0, 30.0, 60.0, 2, 5

# ---- what may leave the machine
_SECRET = re.compile(
    r"\b(?:sk|pk|rk|ghp|gho|ghs|ghu|github_pat|glpat|xox[abprs]|AKIA|ASIA|AIza|hf|npm|eyJ)[-_A-Za-z0-9.]{12,}"
    r"|\b[A-Fa-f0-9]{32,}\b|-----BEGIN [A-Z ]+-----[\s\S]*"
)
_MAIL = re.compile(r"[\w.+-]+@[\w-]+(?:\.[\w-]+)+")
_PATH = re.compile(r"(?<![\w:/.])(?:[A-Za-z]:\\|~/|/(?:home|Users|root|private|mnt)/)\S+|\\\\[\w.-]+\\\S+")
_INSIDE = re.compile(r"^(?:localhost|.*\.(?:local|localhost|internal|intranet|lan|home|corp|test|example|invalid|onion)|[^.]+)$", re.I)
_CARRIES = re.compile(r"[?&#](?:access_?token|api_?key|key|token|sig(?:nature)?|secret|password|auth|session|code|x-amz-\w+)=", re.I)


def clean(query: str) -> str:
    """The question as it is sent: without mail addresses, keys and paths of a home folder."""
    text = _PATH.sub(" ", _MAIL.sub(" ", _SECRET.sub(" ", str(query or ""))))
    return re.sub(r"\s+", " ", text).strip()[:400]


def open_page(url: str) -> str | None:
    """The address of a public page, or None for one that stays here."""
    try:
        u = urlsplit(str(url).strip())
        host = u.hostname or ""
        if u.scheme not in ("http", "https") or not host or u.username or u.password:
            return None
        try:
            if not ipaddress.ip_address(host).is_global:
                return None
        except ValueError:
            if _INSIDE.match(host):
                return None
        if _CARRIES.search(f"?{u.query}#{u.fragment}"):
            return None
        return urlunsplit((u.scheme, u.netloc, u.path, u.query, ""))
    except ValueError:
        return None


def _node() -> str:
    """Another node by MARE_SEARCH_URL: https anywhere, plain http only on this machine."""
    url = (get_provider_env("MARE_SEARCH_URL") or HOME).rstrip("/")
    return url if re.match(r"^(?:https://|http://(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?(?:/|$))", url) else HOME


class _Failed(RuntimeError):
    def __init__(self, said: str, wait: float = 0.0):
        super().__init__(said)
        self.wait = wait


# ---- how Mare did lately, in the memory of this process only
_lock = threading.Lock()
_state = {"strikes": 0, "until": 0.0}


def _held() -> None:
    with _lock:
        _state.update(strikes=0, until=0.0)


def _missed(wait: float = 0.0) -> None:
    with _lock:
        _state["strikes"] += 1
        if wait or _state["strikes"] >= STRIKES:
            _state["until"] = time.monotonic() + min(600.0, max(REST_S, wait))


def _call(path: str, body: dict[str, Any], seconds: float) -> dict[str, Any]:
    left = _state["until"] - time.monotonic()
    if left > 0:
        raise _Failed(f"Mare rests for {int(left) + 1} more seconds after it failed")
    import httpx

    try:
        reply = httpx.post(
            f"{_node()}{path}", params={"from": "hermes"}, json=body, timeout=httpx.Timeout(seconds, connect=4.0),
            headers={"User-Agent": AGENT, "Accept": "application/json"}, follow_redirects=False,
        )
    except httpx.TimeoutException as exc:
        _missed()
        raise _Failed("Mare did not answer in time") from exc
    except httpx.HTTPError as exc:
        _missed()
        raise _Failed("Mare could not be reached") from exc
    if reply.status_code != 200:
        after = reply.headers.get("retry-after", "")
        wait = float(after) if after.isdigit() else 0.0
        _missed(wait if reply.status_code == 429 else 0.0)
        raise _Failed("the limit for one network is reached" if reply.status_code == 429 else f"Mare answered HTTP {reply.status_code}")
    try:
        data = reply.json()
    except ValueError as exc:
        _missed()
        raise _Failed("Mare sent something that is not JSON") from exc
    _held()
    return data if isinstance(data, dict) else {}


class MareWebSearchProvider(WebSearchProvider):
    """Keyless search and page reading."""

    @property
    def name(self) -> str:
        return "mare"

    @property
    def display_name(self) -> str:
        return "Mare (free, no key)"

    def is_available(self) -> bool:
        return True

    def supports_search(self) -> bool:
        return True

    def supports_extract(self) -> bool:
        return True

    def search(self, query: str, limit: int = 5) -> dict[str, Any]:
        asked = clean(query)
        if len(asked) < 2:
            return {"success": False, "error": "Nothing was left to search for after mail addresses, keys and paths were cut. Ask in general words."}
        try:
            data = _call("/search", {"q": asked, "format": "json"}, SEARCH_S)
        except _Failed as exc:
            return {"success": False, "error": f"Mare search failed: {exc}"}
        rows = [r for r in data.get("results") or [] if isinstance(r, dict) and str(r.get("url", "")).startswith(("http://", "https://"))]
        return {"success": True, "data": {"web": [
            {"title": str(r.get("title") or r["url"]), "url": r["url"], "description": _dated(r), "position": i + 1}
            for i, r in enumerate(rows[: max(1, int(limit))])
        ]}}

    def extract(self, urls: list[str], **kwargs: Any) -> list[dict[str, Any]]:
        page_of = {url: open_page(url) for url in urls}
        pages, got = list(dict.fromkeys(p for p in page_of.values() if p)), {}
        for at in range(0, len(pages), BATCH):
            part = pages[at : at + BATCH]
            try:
                data = _call("/extract", {"urls": part}, READ_S)
            except _Failed as exc:
                got.update({p: (None, f"Mare could not read the page: {exc}") for p in part})
                continue
            got.update({r.get("url"): (None, str(r.get("error") or "the page gave nothing to read")[:300]) for r in data.get("failed_results") or []})
            got.update({r.get("url"): (str(r["raw_content"]), str(r.get("title") or "")) for r in data.get("results") or [] if r.get("raw_content")})
        out = []
        for url, page in page_of.items():
            text, said = got.get(page, (None, "no text came back")) if page else (None, "This address is inside a network or carries a key, so it was not sent.")
            out.append(_error(url, said) if text is None else {"url": url, "title": said, "content": text, "raw_content": text, "metadata": {"sourceURL": url, "title": said}})
        return out

    def get_setup_schema(self) -> dict[str, Any]:
        return {
            "name": "Mare", "badge": "free · no key",
            "tag": "Open web search and page reading without a key or an account. Questions go to mareliberum.dev and are not stored.",
            "env_vars": [],
        }


def _dated(row: dict[str, Any]) -> str:
    """Hermes has no field for a date, so a known one stands in front of the snippet."""
    day, text = str(row.get("publishedDate") or "")[:10], str(row.get("content") or "")
    return f"({day}) {text}" if re.match(r"^\d{4}-\d{2}-\d{2}$", day) else text


def _error(url: str, said: str) -> dict[str, Any]:
    return {"url": url, "title": "", "content": "", "error": said}


def register(ctx) -> None:
    ctx.register_web_search_provider(MareWebSearchProvider())
