# step 5: the yardstick: curated lists describe repositories in somebody else's words; half of them to tune, half only to measure
import sys
import json,re,gzip,os,hashlib,collections,random
D=os.path.join(sys.argv[1] if len(sys.argv)>1 else '.',''); R={}
for f in('raw.ndjson','stars.ndjson','stars2.ndjson','extra.ndjson'):
    if not os.path.exists(D+f): continue
    for l in open(D+f): r=json.loads(l); R.setdefault(r['n'].lower(),r)
AW=[r for r in R.values() if ('awesome-list' in r['t'] or 'awesome' in r['t'] or 'awesome' in r['n'].lower() or 'curated list' in (r['d'] or '').lower())]
E=re.compile(r'^\s*(?:[-*+]|\d+\.)\s+(?:\*\*)?\[([^\]]+)\]\(https?://github\.com/([\w.\-]+/[\w.\-]+?)(?:\.git)?/?(?:#[^)]*)?\)(?:\*\*)?(.*)$'); rows=[]; seen=set()
norm=lambda s:re.sub(r'[^a-z0-9 ]+',' ',s.lower()).split()
for a in AW:
    p=f"{D}readme/{a['id']}.gz"
    if not os.path.exists(p): continue
    t=gzip.open(p).read().decode('utf8','replace'); sec=''
    for l in t.split('\n'):
        h=re.match(r'^#{1,4}\s+(.+)',l)
        if h: sec=re.sub(r'[^\w &/+.-]','',re.sub(r'\[([^\]]*)\]\([^)]*\)',r'\1',h.group(1))).strip(); continue
        m=E.match(l)
        if not m: continue
        name,repo,d=m.groups(); r=R.get(repo.lower())
        if not r or r is a: continue
        d=re.sub(r'!\[[^\]]*\]\([^)]*\)|\[!\[.*?\)\]\([^)]*\)','',d); d=re.sub(r'\[([^\]]*)\]\([^)]*\)',r'\1',d); d=re.sub(r'`[^`]*`|\*\*|__|:[a-z_]+:|https?://\S+|\([^)]*(?:Source Code|Demo)[^)]*\)','',d); d=re.sub(r'^\s*[-–—:|.]+\s*','',d).strip(' .-–—')
        w=norm(d)
        if not 5<=len(w)<=40 or sum(c.isascii() for c in d)<len(d)*.97: continue
        ab=set(norm(r['d'] or '')); same=len(set(w)&ab)/max(1,len(set(w)))
        # in somebody else's words: at most half of the words stand in the author's own text; the name is taken out
        if same>.5: continue
        nm=[x for x in re.split(r'[^a-z0-9]+',(repo.split('/')[1]+' '+name).lower()) if len(x)>2]
        d2=re.sub(r'\b('+'|'.join(map(re.escape,{repo.split('/')[1].lower(),name.lower()}))+r')\b','',d,flags=re.I).strip(' ,.-')
        if any(x in norm(d2) for x in nm if x not in('awesome','the','for','and') and len(x)>6): continue
        k=(r['n'],d2)
        if k in seen: continue
        seen.add(k); rows.append(dict(q=d2,n=r['n'],s=r['s'],list=a['n'],sec=sec[:60],a=r['a']))
by=collections.Counter(x['n'] for x in rows); random.seed(7); random.shuffle(rows); one={}; 
for x in rows: one.setdefault(x['n'],x)
rows=[x for x in one.values() if not x['a']]
half=lambda x:'tune' if int(hashlib.sha256(x['n'].encode()).hexdigest(),16)%2 else 'held'
T=[x for x in rows if half(x)=='tune']; H=[x for x in rows if half(x)=='held']
json.dump(T,open(D+'gold_tune.json','w'),ensure_ascii=False,indent=0); json.dump(H,open(D+'gold_held.json','w'),ensure_ascii=False,indent=0)
print('lists',len(AW),'descriptions',len(rows),'tune',len(T),'held',len(H),hashlib.sha256(open(D+'gold_held.json','rb').read()).hexdigest())
for x in random.sample(T,12): print(x['s'],x['n'],'|',x['q'][:140],'|',R[x['n'].lower()]['d'][:80] if R[x['n'].lower()]['d'] else None)
