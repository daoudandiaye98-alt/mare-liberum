# step 3: what is kept of a README: the install line, the first run, what it needs, what makes careful, and how often each word stands
import json,os,re,gzip,sys,collections,math,html,multiprocessing as mp
D=os.path.join(sys.argv[1] if len(sys.argv)>1 else '.',''); R={}
for f in('raw.ndjson','stars.ndjson','stars2.ndjson','extra.ndjson','paperrepos.ndjson'):
    if not os.path.exists(D+f): continue
    for l in open(D+f):
        r=json.loads(l); q=R.setdefault(r['n'],r)
        if q is not r: q['why']=sorted(set(q['why'])|set(r['why']))
FENCE=re.compile(r'```[^\n]*\n(.*?)```|~~~[^\n]*\n(.*?)~~~',re.S); INL=re.compile(r'`([^`\n]{4,160})`'); IND=re.compile(r'(?:^|\n)((?:    |\t)[^\n]+(?:\n(?:    |\t)[^\n]+)*)')
PK=r"(@?[A-Za-z0-9][\w.\-/]*)"
W=[('pypi',re.compile(r'^(?:\$ |> )?(?:python3? -m |uv |sudo )?pip3? install ((?:-U |--upgrade |-q |--user )*)["\']?'+PK+r'(\[[\w,\-]+\])?')),
   ('pypi',re.compile(r'^(?:\$ )?(?:uv tool install|uv add|pipx install|poetry add|pipx run|uvx(?: --from)?) ()["\']?'+PK+r'(\[[\w,\-]+\])?')),
   ('npm',re.compile(r'^(?:\$ )?(?:npm (?:i|install|add)|pnpm (?:add|i|install)|yarn (?:global )?add|bun (?:add|i|install)) ((?:-g |--global |-D |--save-dev |--save |-S |--save-exact |-E )*)'+PK+r'()')),
   ('npm',re.compile(r'^(?:\$ )?(?:npx|pnpx|bunx|pnpm dlx|npm create|npm init|pnpm create) ((?:-y |--yes |-- )*)'+PK+r'()')),
   ('brew',re.compile(r'^(?:\$ )?brew install ((?:--cask )?)'+PK+r'()')),
   ('cargo',re.compile(r'^(?:\$ )?cargo (?:install|add|binstall) ((?:--locked )?)'+PK+r'()')),
   ('go',re.compile(r'^(?:\$ )?go (?:install|get) ((?:-u |-v )*)([\w.\-/]+)(@[\w.]+)?')),
   ('docker',re.compile(r'^(?:\$ )?(?:sudo )?docker (?:run|pull) ()(.+)()')),
   ('compose',re.compile(r'^(?:\$ )?(?:sudo )?docker[ -]compose up()( ?.*)()')),
   ('gem',re.compile(r'^(?:\$ )?gem install ()'+PK+r'()')),('composer',re.compile(r'^(?:\$ )?composer require ()'+PK+r'()')),
   ('nuget',re.compile(r'^(?:\$ )?dotnet (?:add package|tool install) ((?:-g |--global )?)'+PK+r'()')),
   ('apt',re.compile(r'^(?:\$ )?(?:sudo )?(?:apt|apt-get|dnf|pacman) (?:install|-S) ((?:-y )?)'+PK+r'()')),('winget',re.compile(r'^(?:> )?(?:winget|scoop|choco) install ((?:--id |-e )*)'+PK+r'()')),
   ('skill',re.compile(r'^(?:\$ )?npx (?:-y )?skills(?:@latest)? add ()(\S+)()')),('mcp',re.compile(r'^(?:\$ )?claude mcp add ()(.+)()')),('plugin',re.compile(r'^/plugin (?:marketplace add|install) ()(\S+)()'))]
PIPE=re.compile(r'\b(?:curl|wget|iwr|irm)\b[^\n|]*\|\s*(?:sudo\s+)?(?:ba|z|fi)?sh\b|\b(?:irm|iwr)\b[^\n|]*\|\s*iex\b',re.I)
SOLO={'.','-r','-e','requirements.txt','--','git+https','torch','numpy','install','typescript','react','next','vite','tailwindcss'}
def near(pkg,repo):
    a=re.sub(r'[^a-z0-9]','',pkg.lower().split('/')[-1]); o,n=repo.lower().split('/'); b=re.sub(r'[^a-z0-9]','',n); c=re.sub(r'[^a-z0-9]','',o); p=pkg.lower()
    if a==b: return 4
    if p.startswith('@') and re.sub(r'[^a-z0-9]','',p.split('/')[0]) in(c,b): return 3
    if a and (a in b or b in a): return 2
    if c and len(c)>3 and c in a: return 1.5
    return 0
WORD=re.compile(r"[A-Za-z][A-Za-z0-9+#.\-]{1,28}")
def parse(a):
    rid,n,own=a; p=D+f'readme/{rid}.gz'
    if not os.path.exists(p): return rid,None
    raw=gzip.open(p).read().decode('utf8','replace'); name,_,t=raw.partition('\n')
    if not t.strip(): return rid,None
    code=[(a or b) for a,b in FENCE.findall(t)]; body=FENCE.sub('\n',t)
    lines=[l.strip() for c in code for l in c.split('\n')]
    if name.lower().endswith('.rst') or not code: lines+= [l.strip() for m in IND.findall(body) for l in m.split('\n')]
    inl=[x.strip() for x in INL.findall(body)]; lines2=[re.sub(r'\s+#.*$','',l).strip() for l in lines]+inl
    got=[]
    for k,l in enumerate(lines2):
        l=re.sub(r'^(?:\$|>|%|❯)\s+','',l)
        if len(l)>200 or len(l)<6: continue
        for kind,rx in W:
            m=rx.match(l)
            if not m: continue
            pkg=m.group(2).strip()
            if kind in('pypi','npm','brew','cargo','gem','composer','nuget','apt','winget'):
                pkg=pkg.rstrip('.,;'); 
                if pkg.startswith('-') or pkg.lower() in SOLO or pkg.startswith(('http','.','/')): continue
                if kind=='npm' and '@' in pkg[1:]: pkg=pkg[:1]+pkg[1:].split('@')[0]
                s=near(pkg,n)
            elif kind=='go': s=4 if n.lower() in pkg.lower() else 0
            elif kind in('docker','compose'): s=1.2 if kind=='docker' and re.sub(r'[^a-z0-9]','',n.lower().split('/')[1]) in re.sub(r'[^a-z0-9/]','',l.lower()) else .6
            elif kind=='skill': s=3 if n.lower() in l.lower() else 0
            elif kind in('mcp','plugin'): s=2.4
            if s>0: got.append((s-(k/ (len(lines2)+1))*.8-(0.4 if k>=len(lines) else 0),kind,pkg[:120],l[:180]))
            break
    got.sort(key=lambda x:-x[0]); cmds=[]; seen=set()
    for s,kind,pkg,l in got:
        if kind in seen: continue
        seen.add(kind); cmds.append([kind,pkg,l,round(s,1)])
        if len(cmds)>=3: break
    first=cmds[0] if cmds else None
    # the first real call: a line of a code block that starts with the name of the tool, or imports it
    run=None; bn=n.split('/')[1].lower(); names={bn,re.sub(r'[^a-z0-9]','',bn),re.sub(r'(-cli|-py|-js|\.js|-python)$','',bn)}|({first[1].lower().split('/')[-1]} if first and first[0] in('pypi','npm','brew','cargo') else set())
    for l in lines2[:len(lines)]:
        l=re.sub(r'^(?:\$|>|%|❯)\s+','',l); w=l.split(' ')[0].lower()
        if 6<len(l)<=160 and w in names and ' ' in l and not re.match(r'^\S+ (=|:|is|can|will)\b',l) and not l.endswith(('{','(',',','\\')): run=l; break
    low=t.lower(); fl=[]
    if PIPE.search('\n'.join(lines2)) and (not first or first[0] in('docker','compose','mcp','plugin')): fl.append('pipe')
    elif PIPE.search('\n'.join(lines2)): fl.append('pipe+')
    need=[]
    # only what the README says it needs, not what it mentions: a card is needed where no processor is named instead, a key where none is called optional
    if re.search(r'\b(?:requires?|needs?|must have)\s(?:an? |at least |\d+ ?gb |one |modern |compatible )*(?:nvidia|cuda|gpu|vram)\b|\b(?:nvidia )?gpu (?:is |with [^\n.]{0,40})?(?:required|needed)\b|\b(?:at least|minimum|min\.?) \d+ ?gb (?:of )?(?:vram|gpu memory)',low) and not re.search(r'\bcpu\b',low): need.append('gpu')
    if re.search(r'(?:requires?|needs?|you(?:\'ll| will)? need|must (?:have|set|provide)|set your|add your|export)\b[^\n.]{0,40}\b(?:api[ _-]?key|[A-Z]{3,}_API_KEY)\b',t) and not re.search(r'(?:no|without(?: an| any)?|optional(?:ly)?|not? need(?: an| any)?)\b[^\n.]{0,24}api[ _-]?key|api[ _-]?keys?[^\n.]{0,20}(?:optional|not (?:required|needed))',t,re.I): need.append('key')
    if first and first[0] in('docker','compose'): need.append('docker')
    # words: headings and the first part count more
    x=re.sub(r'<!--.*?-->',' ',body,flags=re.S); x=re.sub(r'<(?:img|a|source|br|hr|p|div|picture|h\d|b|i|sub|sup|table|tr|td|th|kbd|details|summary|strong|em|span|center|li|ul)\b[^>]*>|</[^>]+>',' ',x,flags=re.I)
    x=re.sub(r'!\[[^\]]*\]\([^)]*\)|\[!\[[^\]]*\]\([^)]*\)\]\([^)]*\)',' ',x); x=re.sub(r'\[([^\]]*)\]\([^)]*\)',r'\1',x); x=re.sub(r'https?://\S+',' ',x); x=html.unescape(x)
    heads=' '.join(re.findall(r'^#{1,4}\s+(.+)$',x,re.M)[:40]); paras=[p.strip() for p in re.split(r'\n\s*\n',x) if len(p.strip())>60 and not p.strip().startswith(('#','|','-','*','1.'))]
    lead=' '.join(paras[:2])[:900]; head=x[:6000]
    C=collections.Counter()
    for w in WORD.findall(head): C[w.lower().strip('.-')]+=1
    for w in WORD.findall(heads): C[w.lower().strip('.-')]+=2
    for w in WORD.findall(lead): C[w.lower().strip('.-')]+=2
    ag=[]
    if re.search(r'\bmcp server\b|modelcontextprotocol|claude mcp add|"mcpservers"',low): ag.append('mcp')
    if re.search(r'\bskill\.md\b|npx skills add|/plugin (?:marketplace|install)',low): ag.append('skill')
    if re.search(r'\bagents\.md\b|llms\.txt',low): ag.append('agents.md')
    latin=sum(ch.isascii() for ch in t[:4000])/max(1,len(t[:4000]))
    return rid,dict(cmd=cmds,run=run,fl=fl,need=need,ag=ag,w=C.most_common(160),lead=lead,latin=round(latin,2),len=len(t))
if __name__=='__main__':
    L=[(r['id'],r['n'],r['o']) for r in R.values()]
    with mp.Pool(2) as p, open(D+'derived.ndjson','w') as f:
        n=k=0
        for rid,x in p.imap_unordered(parse,L,64):
            n+=1
            if x: k+=1; f.write(json.dumps([rid,x],ensure_ascii=False)+'\n')
        print(n,k)
