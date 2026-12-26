#!/usr/bin/env python3
"""Second chance: your agent reads a page itself; only when that fails it asks Mare Liberum once. One file, nothing to install, MIT.
  python3 second_chance.py https://…             compare your own way with the second one
  python3 second_chance.py --set                 the same 40 public pages for everybody
  from second_chance import read_or, cut         the same inside your program
What leaves this machine: the address of a public page your own way could not open, and why (403, empty …). Nothing else. An address with a login,
a key or a session in it, or inside your network, never leaves. After 401, 402, 429 and 451 nothing is asked: those are answers, not failures.
It does not read robots.txt for your own read: that is your reader's part. The sea follows it for its own."""
import html, json, math, os, re, sys, urllib.error, urllib.parse, urllib.request
VERSION, SEA, THIN = "1.0.0", os.environ.get("MARE", "https://mareliberum.dev"), 600
UA = f"second-chance-py/{VERSION}"

def sayable(address):
    """May this address be told to anybody?"""
    try:
        u = urllib.parse.urlsplit(address); h = (u.hostname or "").lower(); port = u.port
    except ValueError:
        return False
    if u.scheme not in ("http", "https") or u.username or u.password or port not in (None, 80, 443): return False
    if "." not in h or re.fullmatch(r"[\d.]+", h) or ":" in h or re.search(r"\.(?:local|localhost|internal|intranet|corp|lan|home|test|invalid|example|onion)$", h): return False
    if re.search(r"(?:^|[?&;#_-])(?:access|auth|code|jwt|key|apikey|api_key|pass|password|pwd|secret|session|sessionid|sid|sig|signature|sso|ticket|token|otp|invite)=", f"?{u.query}#{u.fragment}", re.I): return False
    return not re.search(r"(?:^|/)(?:login|signin|sign-in|logout|reset|verify|checkout|account)(?:/|$)", u.path, re.I) and not re.search(r"[\w.+-]+@[\w-]+\.\w", urllib.parse.unquote(u.path + "?" + u.query))

def text_of(page):
    t = re.sub(r"(?is)<(script|style|noscript|svg|template|head)\b.*?</\1>|<!--.*?-->", " ", page)
    t = re.sub(r"(?i)</(?:p|div|li|h\d|tr|section|article)>|<br\s*/?>", "\n", t)
    return re.sub(r"\s*\n\s*", "\n", re.sub(r"[ \t]+", " ", html.unescape(re.sub(r"<[^>]+>", " ", t)))).strip()

def _get(url, accept, seconds):
    try:
        with urllib.request.urlopen(urllib.request.Request(url, headers={"user-agent": UA, "accept": accept}), timeout=seconds) as r:
            return r.status, dict((k.lower(), v) for k, v in r.headers.items()), r.read(5_000_000).decode(r.headers.get_content_charset() or "utf-8", "replace")
    except urllib.error.HTTPError as e:
        return e.code, dict((k.lower(), v) for k, v in e.headers.items()), e.read(200_000).decode("utf-8", "replace")

def plain(url, seconds=15):
    """The plain way: one GET."""
    try:
        status, head, body = _get(url, "text/html,text/plain;q=0.9,*/*;q=0.5", seconds)
    except Exception as e:
        return {"status": 0, "text": "", "why": "timeout" if "timed out" in str(e).lower() else "network"}
    return {"status": status, "text": "" if status >= 400 else text_of(body) if re.match(r"\s*<", body) else body, "wait": head.get("retry-after")}

DOOR = re.compile(r"java ?script|checking (?:if|your)|verify (?:that )?you|are you (?:a )?(?:human|robot)|captcha|access denied|just a moment|please wait|enable cookies|unusual traffic|blocked", re.I)
def opened(t):
    """A short page can be a whole one: it is empty when next to nothing is there or when it is the door itself speaking."""
    s = (t or "").strip(); return len(s) >= THIN or (len(s) >= 120 and not DOOR.search(s))

def failed_why(r):
    return str(r["status"]) if r["status"] >= 400 else r.get("why") or ("network" if r["status"] == 0 else None if opened(r["text"]) else "empty")

def second(url, after, sea=SEA, operator="", seconds=25):
    """The second one: asked once, never an error of yours."""
    if not sayable(url) or str(after) in ("401", "402", "429", "451"): return {"by": "closed", "text": "", "kept": True}
    q = {"url": url, "after": after, **({"op": operator} if operator else {})}
    try:
        status, head, t = _get(f"{sea}/read?{urllib.parse.urlencode(q)}", "text/markdown", seconds)
    except Exception:
        return {"by": "closed", "text": "", "why": "the second way did not answer"}
    by = head.get("x-mare-chance", "closed")
    if status == 402: return {"by": "closed", "text": "", "why": "the free pages of today are used"}
    if status == 200 and by in ("page", "official"):
        return {"by": by, "text": re.sub(r"\n+---\nCite the URL Source[\s\S]*$", "", t.split("Markdown Content:\n", 1)[-1]).strip()}
    line = lambda n: (re.search(rf"^{n}: (.+)$", t, re.M) or [None, None])[1]
    return {"by": "way" if by == "way" else "closed", "text": "", "why": line("Why") or line("Error"), "way": line("Next") if by == "way" else None}

def cut(text, ask, most=6000):
    """The passages that fit the question, chosen here on your machine (BM25 over pieces of about 900 characters)."""
    if not ask or len(text) <= most: return text[:most]
    words = lambda s: re.findall(r"[^\W_]{2,}", s.lower()); parts, cur = [], ""
    for p in re.split(r"\n+", text):
        for s in (re.findall(r"[\s\S]{1,900}(?:\s|$)|[\s\S]{1,900}", p) if len(p) > 900 else [p]):
            if cur and len(cur) + len(s) > 900: parts.append(cur); cur = ""
            cur += ("\n" if cur else "") + s
    if cur: parts.append(cur)
    docs = [words(p) for p in parts]; avg = sum(map(len, docs)) / len(docs) or 1; q = list(dict.fromkeys(words(ask)))
    idf = {w: math.log(1 + (len(docs) - n + .5) / (n + .5)) for w in q for n in [sum(w in d for d in docs)]}
    score = [sum(idf[w] * f * 2.2 / (f + 1.2 * (.25 + .75 * len(d) / avg)) for w in q for f in [d.count(w)] if f) for d in docs]; take, used = set(), 0
    for i in sorted(range(len(parts)), key=lambda i: (-score[i], i)):
        if used + len(parts[i]) + 2 <= most: take.add(i); used += len(parts[i]) + 2
    return "\n\n".join(p for i, p in enumerate(parts) if i in take)

def read_or(url, own=plain, ask="", most=0, operator="", sea=SEA):
    """One page: your way first, the second only when it failed. own: url -> text, or {"status", "text"}."""
    try:
        a = own(url)
    except Exception as e:
        a = {"status": getattr(getattr(e, "response", None), "status_code", 0) or getattr(e, "code", 0) or 0, "text": ""}
    a = {"status": 200, "text": a} if isinstance(a, str) else {"status": 200, "text": "", **(a or {})}
    why = failed_why(a); fit = lambda t: cut(t, ask, most or 6000) if ask or most else t
    if not why: return {"by": "own", "text": fit(a["text"]), "status": a["status"]}
    if why == "429": return {"by": "closed", "text": "", "status": 429, "after": why, "why": "the site asks you to wait" + (f" ({a['wait']})" if a.get("wait") else "")}
    b = second(url, why, sea=sea, operator=operator)
    return {**b, "text": fit(b["text"] or a["text"]), "status": a["status"], "after": why}

if __name__ == "__main__":
    says = {"page": "the sea read it", "official": "the publisher's official interface", "way": "an official address, named", "closed": "stayed closed"}
    urls = [a for a in sys.argv[1:] if not a.startswith("--")]
    if "--set" in sys.argv: urls += json.loads(_get(f"{SEA}/second-chance/set.json", "application/json", 20)[2])["pages"]
    if not urls: sys.exit("usage: python3 second_chance.py [--set] https://…")
    n = {}
    for u in urls:
        r = read_or(u); n[r["by"]] = n.get(r["by"], 0) + 1; words = len(r["text"].split())
        print(f"{'=' if r['by'] == 'own' else '-' if r['by'] == 'closed' else '+'} {u[:90]}\n    your way: " + ("opened" if r["by"] == "own" else f"failed ({r['after']}) · second: {says[r['by']]}" + (f", {words} words" if r["by"] in ("page", "official") else "") + (f": {r['way']}" if r.get("way") else "")), flush=True)
    own, missed, more = n.get("own", 0), len(urls) - n.get("own", 0), sum(n.get(k, 0) for k in ("page", "official", "way"))
    print(f"\n{own} of {len(urls)} opened your own way. " + ("You do not need a second chance for these pages." if not missed else f"Of the other {missed}, the second chance opened {more}. Put it in: {SEA}/second-chance" if more else f"The other {missed} stayed closed here too: for these pages this is no use to you."))
