# step 1: every repository of GitHub from 2,000 stars up, and smaller ones for agents by topic, through the public search (gh, 30 questions a minute)
import os
import json,subprocess,time,sys,threading,concurrent.futures as c
LO=int(sys.argv[2]) if len(sys.argv)>2 else 2000; OUT=os.path.join(sys.argv[1] if len(sys.argv)>1 else '.','raw.ndjson'); seen={}; lock=threading.Lock(); t0=time.time(); calls=[0]
def gq(q,page=1,n=100):
    for k in range(10):
        calls[0]+=1
        r=subprocess.run(['gh','api','-X','GET','search/repositories','-f',f'q={q}','-f',f'per_page={n}','-f',f'page={page}','-f','sort=stars'],capture_output=True,text=True)
        if r.returncode==0:
            try: return json.loads(r.stdout)
            except Exception: pass
        time.sleep(12 if 'rate' in (r.stderr+r.stdout).lower() else 3+k*2)
    print('FAILED',q,(r.stderr+r.stdout)[:150],flush=True)
def keep(x):
    o=dict(n=x['full_name'],id=x['id'],s=x['stargazers_count'],f=x['forks_count'],i=x['open_issues_count'],l=x['language'],lic=(x['license'] or {}).get('spdx_id'),d=x['description'],t=x['topics'],h=x['homepage'],c=x['created_at'][:10],p=x['pushed_at'][:10],a=x['archived'],fk=x['fork'],o=x['owner']['type'],b=x['default_branch'],why=['stars'])
    with lock: seen[o['n']]=o
def count(lo,hi): 
    j=gq(f'stars:{lo}..{hi} fork:false',n=1); return j['total_count'] if j else 0
def cut(lo,hi):
    n=count(lo,hi)
    if n>950 and hi>lo: m=int((lo*hi)**.5); m=min(max(m,lo),hi-1); return cut(lo,m)+cut(m+1,hi)
    return [(lo,hi,n)]
S=cut(LO,20000)+cut(20001,1000000); print('slices',len(S),sum(x[2] for x in S),round(time.time()-t0),flush=True)
def run(s):
    lo,hi,n=s; got=0
    for p in range(1,min(10,(n+99)//100)+1):
        j=gq(f'stars:{lo}..{hi} fork:false',p)
        if not j or not j['items']: break
        for x in j['items']: keep(x); got+=1
    print(lo,hi,n,got,len(seen),calls[0],round(time.time()-t0),flush=True)
with c.ThreadPoolExecutor(3) as ex: list(ex.map(run,S))
# the repositories agents live on are young and small: by topic, from 100 or 500 stars up
TOPICS=['mcp-server','mcp','model-context-protocol','agent-skills','claude-skills','claude-code','claude-code-plugin','claude-code-skills','codex','openclaw','openclaw-skills','hermes-agent','cursor-rules','ai-agents','agentic-ai','ai-agent','llm-agent','autonomous-agents','multi-agent','agent-framework','agentic-workflow','browser-automation','web-scraping','rag','prompt-engineering','n8n','n8n-workflows','workflow-automation','ai-tools','llmops','text-to-speech','speech-to-text','image-generation','comfyui','stable-diffusion','video-generation','ocr','pdf','document-parsing','data-extraction','cli','automation','awesome-list','self-hosted','computer-use','a2a','agent-memory','llm-evaluation','fine-tuning','local-llm']
LOW={'mcp-server','mcp','model-context-protocol','agent-skills','claude-skills','claude-code','claude-code-plugin','claude-code-skills','openclaw','openclaw-skills','hermes-agent','a2a','agent-memory','computer-use','cursor-rules','agentic-workflow'}
def topic(t):
    for p in range(1,11):
        j=gq(f"topic:{t} stars:>={100 if t in LOW else 500} fork:false",p)
        if not j or not j['items']: break
        for x in j['items']: keep(x)
with c.ThreadPoolExecutor(3) as ex: list(ex.map(topic,TOPICS))
with open(OUT,'w') as f:
    for x in seen.values(): f.write(json.dumps(x,ensure_ascii=False)+'\n')
print('DONE',len(seen),calls[0],round(time.time()-t0))
