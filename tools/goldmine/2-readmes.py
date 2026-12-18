# step 2: the README of each repository, raw, for its commands and its words; it stays in the work folder and is never packed (run it once more after step 9)
import json,os,sys,time,threading,concurrent.futures as c,http.client,ssl,urllib.request,gzip
D=os.path.join(sys.argv[1] if len(sys.argv)>1 else '.',''); OUT=D+'readme/'; os.makedirs(OUT,exist_ok=True)
R={}
for f in('raw.ndjson','stars.ndjson','stars2.ndjson','extra.ndjson','paperrepos.ndjson'):
    if os.path.exists(D+f):
        for l in open(D+f):
            r=json.loads(l); R.setdefault(r['n'],r)
MIN=0
L=[r for r in R.values() if r['s']>=MIN and not r['a'] and not os.path.exists(OUT+str(r['id'])+'.gz')]; L.sort(key=lambda r:-r['s'])
import urllib3; http=urllib3.PoolManager(maxsize=24,ca_certs=os.environ.get('REQUESTS_CA_BUNDLE') or os.environ.get('SSL_CERT_FILE')) if not os.environ.get('HTTPS_PROXY') else urllib3.ProxyManager(os.environ['HTTPS_PROXY'],maxsize=24,ca_certs=os.environ.get('REQUESTS_CA_BUNDLE') or os.environ.get('SSL_CERT_FILE') or '/root/.ccr/ca-bundle.crt')
N=['README.md','readme.md','README.rst','Readme.md','README','README.markdown','README.adoc','README.org','README.txt','docs/README.md','.github/README.md','README_EN.md','README.en.md']
st=[0,0,0]; lock=threading.Lock(); t=time.time()
def one(r):
    body=b''; name=''
    for k in N:
        for tr in range(3):
            try:
                x=http.request('GET',f"https://raw.githubusercontent.com/{r['n']}/{r['b']}/{k}",headers={'user-agent':'MareLiberum-session/1.0 (+https://mareliberum.dev)'},timeout=20,preload_content=True)
                if x.status==429: time.sleep(5*(tr+1)); continue
                break
            except Exception: time.sleep(1); x=None
        if x is not None and x.status==200: body=x.data[:60000]; name=k; break
    if not body:
        with lock: st[1]+=1
        open(D+'noreadme.txt','a').write(r['n']+'\n')
    with gzip.open(OUT+str(r['id'])+'.gz','wb',compresslevel=3) as f: f.write((name+'\n').encode()+body)
    with lock:
        st[0]+=1
        if st[0]%1000==0: print(st[0],st[1],round(time.time()-t),flush=True)
print('to read',len(L),flush=True)
with c.ThreadPoolExecutor(20) as ex: list(ex.map(one,L))
print('DONE',st,round(time.time()-t))
