# step 6: where the SKILL.md files lie, from a public clone without contents
import json,subprocess,re,sys,time,concurrent.futures as c,os,threading,shutil
D=os.path.join(sys.argv[1] if len(sys.argv)>1 else '.',''); R=[json.loads(l) for l in open(D+'raw.ndjson')]
if os.path.exists(D+'stars.ndjson'):
    h={r['n'] for r in R}; R+=[r for r in (json.loads(l) for l in open(D+'stars.ndjson')) if r['n'] not in h]
K=re.compile(r'(^|[-_ ])skills?($|[-_ ])',re.I); TOP={'agent-skills','claude-skills','claude-code-skills','skills','skill','claude-code-plugin','claude-code-plugins','openclaw-skills','codex-skills','claude-skill','agent-skill','cursor-skills','skill-md','claude-plugin','hermes-skills','openclaw-skill','ai-skills'}
S=[r for r in R if not r['a'] and (set(r['t'])&TOP or K.search(r['n'].split('/')[1]) or re.search(r'\bSKILL\.md\b|\bagent skills?\b|\bclaude skills?\b|\bskills? for (claude|codex|agents|ai)',r['d'] or '',re.I))]
S.sort(key=lambda r:-r['s']); P=D+'trees.ndjson'; done=set()
if os.path.exists(P): done={json.loads(l)['n'] for l in open(P)}
print('repositories with skills',len(S),'done',len(done),flush=True)
lock=threading.Lock(); out=open(P,'a'); t=time.time()
def tree(r):
    if r['n'] in done: return
    g=f"{D}git/{r['id']}"; shutil.rmtree(g,ignore_errors=True); j={'f':[]}
    try:
        x=subprocess.run(['git','clone','-q','--depth','1','--filter=blob:none','--no-checkout',f"https://github.com/{r['n']}",g],capture_output=True,text=True,timeout=90,env={**os.environ,'GIT_TERMINAL_PROMPT':'0'})
        if x.returncode: j={'f':[],'err':x.stderr[:120]}
        else:
            sha=subprocess.run(['git','-C',g,'rev-parse','HEAD'],capture_output=True,text=True).stdout.strip()
            ls=subprocess.run(['git','-C',g,'ls-tree','-r','HEAD'],capture_output=True,text=True).stdout
            f=[l.split('\t',1)[1] for l in ls.split('\n') if re.search(r'(\t|/)SKILL\.md$',l)]
            j={'sha':sha,'all':ls.count('\n'),'f':f}
    except Exception as e: j={'f':[],'err':str(e)[:120]}
    shutil.rmtree(g,ignore_errors=True)
    with lock: out.write(json.dumps({'n':r['n'],'s':r['s'],**j})+'\n'); out.flush()
with c.ThreadPoolExecutor(8) as ex: list(ex.map(tree,S))
T=[json.loads(l) for l in open(P)]; print('trees',len(T),'with SKILL.md',sum(bool(x['f']) for x in T),'files',sum(len(x['f']) for x in T),'errors',sum('err' in x for x in T),round(time.time()-t),'s')
