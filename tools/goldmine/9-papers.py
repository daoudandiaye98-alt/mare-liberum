# step 9: research with its code: the daily papers of Hugging Face name the repository their authors declared; what was reached stands in the title
import json,os,sys,time,datetime,threading,concurrent.futures as c,urllib3
D=os.path.join(sys.argv[1] if len(sys.argv)>1 else '.',''); ca=os.environ.get('REQUESTS_CA_BUNDLE') or os.environ.get('SSL_CERT_FILE') or '/root/.ccr/ca-bundle.crt'; P=os.environ.get('HTTPS_PROXY')
http=urllib3.ProxyManager(P,maxsize=6,ca_certs=ca) if P else urllib3.PoolManager(maxsize=6,ca_certs=ca); R={}; st=[0,0,0]; lock=threading.Lock(); t=time.time()
days=[]; d=datetime.date(2023,5,4)
while d<=datetime.date.today(): days.append(d.isoformat()) if d.weekday()<6 else None; d+=datetime.timedelta(1)
def one(day):
    for k in range(6):
        try:
            x=http.request('GET',f'https://huggingface.co/api/daily_papers?date={day}&limit=100',headers={'user-agent':'MareLiberum-session/1.0 (+https://mareliberum.dev)'},timeout=30)
            if x.status in(429,503): time.sleep(8*(k+1)); continue
            j=json.loads(x.data) if x.status==200 else []; break
        except Exception: time.sleep(2); j=[]
    else: j=[]; st[2]+=1
    with lock:
        st[0]+=1
        for q in j:
            p=q['paper']; st[1]+=1; g=p.get('githubRepo')
            if not g: continue
            n='/'.join(g.split('github.com/')[-1].strip('/').split('/')[:2]).removesuffix('.git')
            if '/' not in n: continue
            o=dict(n=n,s=p.get('githubStars') or 0,title=p['title'],id=p['id'],at=(p.get('publishedAt') or '')[:10],kw=p.get('ai_keywords') or [],sum=p.get('ai_summary') or '',up=p.get('upvotes') or 0)
            if n.lower() not in R or o['s']>R[n.lower()]['s']: R[n.lower()]=o
        if st[0]%200==0: print(st,len(R),round(time.time()-t),flush=True)
with c.ThreadPoolExecutor(6) as ex: list(ex.map(one,days))
with open(D+'papers.ndjson','w') as f:
    for o in R.values(): f.write(json.dumps(o,ensure_ascii=False)+'\n')
# their repositories as rows like the others; what the chart holds already keeps its own row and gets the paper beside it
import zlib
K={json.loads(l)['n'].lower() for f in('raw.ndjson','stars.ndjson','stars2.ndjson','extra.ndjson') if os.path.exists(D+f) for l in open(D+f)}
with open(D+'paperrepos.ndjson','w') as f:
    for p in R.values():
        if p['n'].lower() not in K and p['s']>=5: f.write(json.dumps(dict(n=p['n'],id=-(zlib.crc32(p['n'].lower().encode())+1),s=p['s'],f=0,i=0,l=None,lic='?',d=None,t=[],h=None,c=p['at'],p=None,a=False,fk=False,o='User',b='HEAD',why=['paper']),ensure_ascii=False)+'\n')
print('DONE',st,len(R),round(time.time()-t))
