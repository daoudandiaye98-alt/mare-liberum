#!/usr/bin/env python3
# Mare Liberum · what others really use (since 3.259): the public counts behind node/inuse.mjs.
#   python3 tools/goldmine/10-use.py <sea.tsv> <workdir>        reads the index, asks, writes config/known/use.json.gz
#   … --keep       takes what the workdir already holds and only packs it
# Few calls and lists instead of single questions: GitHub's repository search (the word mcp, 20 stars or more, by steps of stars that hold at most 1,000 each, 28 a minute, through the gh
# command), npm's search (250 packages a call, with the downloads of the last week), npm's downloads in packs of 100 for names without a scope, and hugovk's monthly list of the 15,000 most
# loaded packages of PyPI. Only what the index names is kept, from 20 stars and 200 downloads a week on. Who answers "slow down" is left alone and the rest is taken as it is.
import gzip, json, os, re, subprocess, sys, time, urllib.parse
SEA, W = sys.argv[1], sys.argv[2]; KEEP = '--keep' in sys.argv; os.makedirs(W, exist_ok=True); UA = 'MareLiberum/1.0 (+https://mareliberum.dev)'
at = lambda n: os.path.join(W, n)
def load(n, d):
    try: return json.load(open(at(n)))
    except Exception: return d
def save(n, d): json.dump(d, open(at(n), 'w'))
def get(url):
    r = subprocess.run(['curl', '-s', '-m', '30', '-A', UA, '-w', '\n%{http_code}', url], capture_output=True, text=True).stdout.rsplit('\n', 1)
    return json.loads(r[0]) if r[-1] == '200' else None

def named():
    gh, npm, pypi = set(), set(), set()
    for l in open(SEA, encoding='utf-8', errors='replace'):
        try: j = json.loads(l.rstrip('\n').split('\t')[-1])
        except Exception: continue
        if j.get('kind') not in ('mcp', 'a2a', 'skill', 'api'): continue
        eps = j.get('endpoints') or []
        for u in [j.get('url') or ''] + [str(e.get('url') or '') for e in eps]:
            m = re.search(r'github\.com/([A-Za-z0-9-]+)/([\w.-]+)', u)
            if m: gh.add(f"{m[1]}/{re.sub(r'[.]git$', '', m[2])}".lower())
        for e in eps:
            if e.get('transport') == 'package' and e.get('identifier'): (npm if e.get('registry') == 'npm' else pypi if e.get('registry') == 'pypi' else set()).add(e['identifier'])
    return gh, npm, pypi

def stars():
    out = load('gh.json', {})
    def ask(q, page):
        for wait in (0, 20, 60, 120):
            time.sleep(wait); r = subprocess.run(['gh', 'api', '-X', 'GET', 'search/repositories', '-f', 'q=' + q, '-f', 'per_page=100', '-f', f'page={page}', '-f', 'sort=stars'], capture_output=True, text=True); time.sleep(2.1)
            try:
                d = json.loads(r.stdout)
                if 'items' in d: return d
            except Exception: pass
        return None
    def take(a, b):
        q = f'mcp stars:{a}..{b} fork:true' if b else f'mcp stars:>={a} fork:true'; d = ask(q, 1)
        if not d: return
        if d['total_count'] > 1000 and (b is None or b > a):
            hi = b or 400000; mid = max(a, min(hi - 1, int((a * hi) ** 0.5))); take(a, mid); take(mid + 1, b); return
        for p in range(1, min(10, (d['total_count'] + 99) // 100) + 1):
            if p > 1: d = ask(q, p) or {'items': []}
            for x in d['items']: out[x['full_name'].lower()] = [x['stargazers_count'], (x['pushed_at'] or '')[:10], int(x['archived'])]
        save('gh.json', out)
    take(20, None); return out

def weeks(names):
    out = load('npm2.json', {})
    for t in ('keywords:mcp', 'keywords:mcp-server', 'keywords:modelcontextprotocol', 'keywords:model-context-protocol', 'mcp server', 'model context protocol server', 'mcp'):
        for fr in range(0, 5001, 250):
            d = get(f'https://registry.npmjs.org/-/v1/search?text={urllib.parse.quote(t)}&size=250&from={fr}&popularity=1.0&quality=0&maintenance=0'); time.sleep(1.2)
            if not d or not d['objects']: break
            for o in d['objects']: out[o['package']['name']] = (o.get('downloads') or {}).get('weekly')
        save('npm2.json', out)
    plain = sorted(x for x in names if not x.startswith('@') and out.get(x) is None)
    for i in range(0, len(plain), 100):
        b = plain[i:i + 100]; d = get('https://api.npmjs.org/downloads/point/last-week/' + ','.join(urllib.parse.quote(x) for x in b)); time.sleep(0.6)
        if d is None: break
        if len(b) == 1: d = {b[0]: d}
        for x in b: out[x] = (d.get(x) or {}).get('downloads')
    save('npm2.json', out); return out

gh, npm, pypi = named(); S = load('gh.json', {}) if KEEP else stars(); N = {**load('npm.json', {}), **{k: v for k, v in load('npm2.json', {}).items() if v is not None}} if KEEP else weeks(npm)
P = load('pypi.json', None) or get('https://raw.githubusercontent.com/hugovk/top-pypi-packages/main/top-pypi-packages.min.json') or {'rows': []}
M = {r['project'].lower(): round(r['download_count'] * 7 / 30) for r in P['rows']}
out = {'what': 'stars, last change and archived (1) of repositories, and downloads in a week of packages, that the open index names; 20 stars or 200 downloads and more', 'at': time.strftime('%Y-%m-%d', time.gmtime()),
       'from': ['https://docs.github.com/en/rest/search', 'https://github.com/npm/registry/blob/main/docs/download-counts.md', 'https://github.com/hugovk/top-pypi-packages'],
       'repos': {x: S[x] for x in sorted(gh) if x in S and S[x][0] >= 20}, 'npm': {x: N[x] for x in sorted(npm) if (N.get(x) or 0) >= 200}, 'pypi': {x.lower(): M[x.lower()] for x in sorted(pypi) if M.get(x.lower(), 0) >= 200}}
f = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'config', 'known', 'use.json.gz')
with open(f, 'wb') as h: h.write(gzip.compress(json.dumps(out, separators=(',', ':'), ensure_ascii=False).encode(), 9, mtime=0))
print({k: len(out[k]) for k in ('repos', 'npm', 'pypi')}, os.path.getsize(f), 'bytes')
