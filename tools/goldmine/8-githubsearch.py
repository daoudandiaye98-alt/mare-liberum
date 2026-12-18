# step 8: the same questions to GitHub's own search, for comparison
import sys
import os
import json,subprocess,time,random,re
D=os.path.join(sys.argv[1] if len(sys.argv)>1 else '.',''); H=json.load(open(D+'gold_held.json')); random.seed(11); S=random.sample(H,200)
ST=set('a an and are as at be by for from in into is it its of on or that the to with your you using via which this can has have not also such'.split())
def ask(q):
    for k in range(8):
        r=subprocess.run(['gh','api','-X','GET','search/repositories','-f','q='+q[:250],'-f','per_page=10'],capture_output=True,text=True); time.sleep(2.1)
        if r.returncode==0: return [x['full_name'] for x in json.loads(r.stdout)['items']]
        if 'rate' in (r.stderr+r.stdout).lower(): time.sleep(15); continue
        return []
    return None
o=[]
for i,g in enumerate(S):
    q=re.sub(r'[^\w\s.+#-]',' ',g['q']); a=ask(q); b=a if a and g['n'] in a else ask(' '.join(w for w in q.split() if w.lower() not in ST)[:250]); o.append(dict(n=g['n'],q=g['q'],a=a,b=b)); json.dump(o,open(D+'github200.json','w'))
    if i%20==19:
        f=lambda k,n:sum(bool(x[k]) and x['n'].lower() in [y.lower() for y in x[k][:n]] for x in o); print(len(o),'as asked @1',f('a',1),'@10',f('a',10),'small words out @1',f('b',1),'@10',f('b',10),'none',sum(not x['a'] for x in o),flush=True)
