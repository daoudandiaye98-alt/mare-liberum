# step 4: does the registry itself (npm, PyPI) name this repository as the source of the package? and how often is it fetched
import sys
import json,os,re,time,threading,concurrent.futures as c,urllib.parse,urllib3
D=os.path.join(sys.argv[1] if len(sys.argv)>1 else '.',''); ca=os.environ.get('REQUESTS_CA_BUNDLE') or os.environ.get('SSL_CERT_FILE') or '/root/.ccr/ca-bundle.crt'
P=os.environ.get('HTTPS_PROXY'); http=urllib3.ProxyManager(P,maxsize=20,ca_certs=ca) if P else urllib3.PoolManager(maxsize=20,ca_certs=ca)
R={}
for f in('raw.ndjson','stars.ndjson','stars2.ndjson','extra.ndjson','paperrepos.ndjson'):
    if not os.path.exists(D+f): continue
    for l in open(D+f): r=json.loads(l); R.setdefault(r['id'],r)
X=dict(json.loads(l) for l in open(D+'derived.ndjson'))
J=set()
for rid,r in R.items():
    if r['a']: continue
    x=X.get(rid) or {}; c0=[k for k in x.get('cmd',[]) if k[0] in('pypi','npm')]
    for k in c0: J.add((k[0],k[1],rid))
    nm=r['n'].split('/')[1].lower()
    if r['l'] in('Python','Jupyter Notebook') and not any(k[0]=='pypi' for k in c0): J.add(('pypi',re.sub(r'[^a-z0-9\-_.]','-',nm),rid))
    if r['l'] in('TypeScript','JavaScript','Vue','Svelte','CSS','HTML') and not any(k[0]=='npm' for k in c0): J.add(('npm',nm,rid))
OLD=json.load(open(D+'registry.json')) if os.path.exists(D+'registry.json') else {'pk':{},'dl':{}}
ASKED=set(json.load(open(D+'asked.json'))) if os.path.exists(D+'asked.json') else set(OLD['pk'])
J={j for j in J if '|'.join(map(str,j)) not in ASKED}
print('to ask',len(J),flush=True); out={}; lock=threading.Lock(); t=time.time()
def get(u):
    for k in range(4):
        try:
            x=http.request('GET',u,headers={'user-agent':'MareLiberum-session/1.0 (+https://mareliberum.dev)','accept':'application/json'},timeout=20)
            if x.status in(429,503): time.sleep(4*(k+1)); continue
            return x.status,x.data
        except Exception: time.sleep(1)
    return 0,b''
GH=re.compile(r'github\.com[/:]([A-Za-z0-9_.\-]+/[A-Za-z0-9_.\-]+?)(?:\.git)?(?=[/#?"\s]|$)')
def one(j):
    kind,p,rid=j; me=R[rid]['n'].lower()
    if kind=='pypi':
        s,b=get(f'https://pypi.org/pypi/{urllib.parse.quote(p)}/json')
        if s!=200: return
        i=json.loads(b); inf=i['info']; urls=' '.join([str(inf.get('home_page') or ''),*(str(v) for v in (inf.get('project_urls') or {}).values())]); desc=inf.get('description') or ''
        g={x.lower() for x in GH.findall(urls)}; own=me in g; weak=not own and me in desc.lower()
        up=max((f['upload_time'][:10] for f in i.get('urls') or []),default=None); v=dict(v=inf['version'],at=up,own=own,weak=weak,other=None if own or not g else sorted(g)[0],lic=(inf.get('license_expression') or '')[:40] or None,py=inf.get('requires_python'))
    else:
        s,b=get(f"https://registry.npmjs.org/{urllib.parse.quote(p,safe='@')}/latest")
        if s!=200: return
        i=json.loads(b); rep=i.get('repository'); u=rep.get('url') if isinstance(rep,dict) else rep; g={x.lower() for x in GH.findall(str(u or '')+' '+str(i.get('homepage') or ''))}; own=me in g
        m=re.match(r'^(?:github:)?([\w.\-]+/[\w.\-]+)$',str(u or '')); own=own or bool(m and m.group(1).lower()==me)
        v=dict(v=i.get('version'),own=own,other=None if own or not g else sorted(g)[0],dep=bool(i.get('deprecated')),bin=sorted(i['bin'])[:2] if isinstance(i.get('bin'),dict) else ([p.split('/')[-1]] if i.get('bin') else None),scripts=[k for k in('preinstall','install','postinstall') if k in (i.get('scripts') or {})] or None,lic=i.get('license') if isinstance(i.get('license'),str) else None)
    with lock: out[f'{kind}|{p}|{rid}']=v
with c.ThreadPoolExecutor(20) as ex: list(ex.map(one,J))
print('answered',len(out),'owned',sum(v['own'] for v in out.values()),round(time.time()-t),flush=True)
json.dump({'pk':{**OLD['pk'],**out},'dl':OLD['dl']},open(D+'registry.json','w'))
fresh=dict(out); out={**OLD['pk'],**out}; json.dump(sorted(ASKED|{'|'.join(map(str,j)) for j in J}),open(D+'asked.json','w'))
# downloads
npm=sorted({k.split('|')[1] for k,v in fresh.items() if k.startswith('npm') and v['own']}); pyp=sorted({k.split('|')[1] for k,v in out.items() if k.startswith('pypi') and (v['own'] or v['weak'])}); dl=dict(OLD['dl'])
un=[p for p in npm if not p.startswith('@')]; sc=[p for p in npm if p.startswith('@')]
s,b=get('https://raw.githubusercontent.com/hugovk/top-pypi-packages/main/top-pypi-packages.min.json')
if s==200:
    top={r['project'].lower().replace('_','-'):r['download_count'] for r in json.loads(b)['rows']}
    for p in pyp:
        k=re.sub(r'[_.]+','-',p.lower())
        if k in top: dl['pypi|'+p]=round(top[k]*7/30)
print('pypi downloads',len(dl),'of',len(pyp),flush=True)
for i in range(0,len(un),120):
    s,b=get('https://api.npmjs.org/downloads/point/last-week/'+','.join(un[i:i+120]))
    if s==200:
        j=json.loads(b); j=j if 'downloads' not in j else {j['package']:j}
        for k,v in j.items():
            if v: dl['npm|'+k]=v['downloads']
def sco(p):
    s,b=get('https://api.npmjs.org/downloads/point/last-week/'+urllib.parse.quote(p,safe='@/'))
    if s==200: dl['npm|'+p]=json.loads(b)['downloads']
json.dump({'pk':out,'dl':dl},open(D+'registry.json','w')); print('npm unscoped done',len(dl),round(time.time()-t),flush=True)
for i,p in enumerate(sc):
    sco(p); time.sleep(.6)
    if i%100==0: json.dump({'pk':out,'dl':dl},open(D+'registry.json','w'))
n0=len(dl)
print('DONE',len(dl),round(time.time()-t))
json.dump({'pk':out,'dl':dl},open(D+'registry.json','w'))
