# step 7: the skill files themselves, at the commit that was seen
import sys
import json,os,re,time,threading,gzip,concurrent.futures as c,urllib.parse,urllib3
D=os.path.join(sys.argv[1] if len(sys.argv)>1 else '.',''); ca=os.environ.get('REQUESTS_CA_BUNDLE') or os.environ.get('SSL_CERT_FILE') or '/root/.ccr/ca-bundle.crt'; P=os.environ.get('HTTPS_PROXY')
http=urllib3.ProxyManager(P,maxsize=24,ca_certs=ca) if P else urllib3.PoolManager(maxsize=24,ca_certs=ca)
T=[json.loads(l) for l in open(D+'trees.ndjson')]; CAP=3000; J=[]
HID=re.compile(r'(^|/)(node_modules|vendor|tests?|fixtures?|examples?|_template|templates?|archive[sd]?|deprecated|docs/reviews|frozen-packages)(/|$)',re.I)
for x in T:
    if x['n'].lower()=='majiayu000/claude-skill-registry' or not x['f']: continue
    by={}
    for f in sorted(x['f'],key=lambda f:(f.count('/')+ (4 if f.startswith('.') else 0),len(f))):
        if HID.search(f): continue
        k=f.split('/')[-2].lower() if '/' in f else x['n'].split('/')[1].lower(); by.setdefault(k,f)
    J+= [(x['n'],x['s'],x['sha'],f) for f in list(by.values())[:CAP]]
print('files',len(J),flush=True); out=gzip.open(D+'skills_raw.ndjson.gz','wt',compresslevel=3); lock=threading.Lock(); st=[0,0]; t=time.time()
def one(j):
    n,s,sha,f=j; body=None
    for k in range(4):
        try:
            x=http.request('GET',f'https://raw.githubusercontent.com/{n}/{sha}/{urllib.parse.quote(f)}',headers={'user-agent':'MareLiberum-session/1.0 (+https://mareliberum.dev)'},timeout=20)
            if x.status in(429,503): time.sleep(4*(k+1)); continue
            if x.status==200: body=x.data[:80000].decode('utf8','replace')
            break
        except Exception: time.sleep(1)
    with lock:
        st[0]+=1
        if body: out.write(json.dumps([n,s,sha,f,body],ensure_ascii=False)+'\n'); st[1]+=1
        if st[0]%5000==0: print(st,round(time.time()-t),flush=True)
with c.ThreadPoolExecutor(24) as ex: list(ex.map(one,J))
out.close(); print('DONE',st,round(time.time()-t))
