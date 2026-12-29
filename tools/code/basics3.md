## py-df-to-dicts | python | Turn a DataFrame into dictionaries and back
must: dataframe/pandas dict/dicts/dictionary/dictionaries/records convert/to/from/turn/create
also: list of a into rows from data frame and
src: https://pandas.pydata.org/docs/reference/api/pandas.DataFrame.to_dict.html | records
says: records gives one dictionary for each row.
```python
rows = df.to_dict(orient="records")
df = pd.DataFrame(rows)
```
test: import pandas as pd
df = pd.DataFrame({"a":[1]})
SNIPPET
assert rows==[{"a":1}]

## py-dict-loop | python | Loop over a dictionary
must: loop/iterate/through/for dictionary/dict python
not: sort merge remove
also: a over through keys and values items key value
src: https://docs.python.org/3/tutorial/datastructures.html | items()
says: Change its size only over a copy: for k in list(d).
```python
for key, value in d.items():
    print(key, value)
```
test: d={"a":1}
SNIPPET

## py-global | python | Change a variable from inside a function
must: global/nonlocal/scope variable/function python
also: inside in a use the keyword change outside how
src: https://docs.python.org/3/faq/programming.html | global
says: Reading works without it; returning the value is nearly always the better way.
```python
count = 0

def add():
    global count
    count += 1

add()
```
test: SNIPPET
assert count==1

## py-lambda | python | Write a lambda
must: lambda python
also: with if else a function write multiple arguments condition use sort map in
src: https://docs.python.org/3/tutorial/controlflow.html | lambda
says: One expression and no more; as soon as it needs a name, take def.
```python
sign = lambda x: "+" if x >= 0 else "-"
words = sorted(words, key=lambda w: (len(w), w))
```
test: words=["bb","a"]
SNIPPET
assert sign(-1)=="-" and words==["a","bb"]

## py-pool | python | Use several processor cores
must: multiprocessing/parallel/pool/threads/threading/concurrent/processpool/threadpool python
also: a in for loop run function with example map use multiple cores executor
src: https://docs.python.org/3/library/concurrent.futures.html | ProcessPoolExecutor
says: Processes for computing, threads for waiting on the network; the main guard is needed on Windows and Mac.
```python
from concurrent.futures import ProcessPoolExecutor, ThreadPoolExecutor

def work(n): return n * n

if __name__ == "__main__":
    with ProcessPoolExecutor() as pool:
        results = list(pool.map(work, range(10)))
    with ThreadPoolExecutor(max_workers=8) as pool:
        pages = list(pool.map(work, [1, 2, 3]))
```
test: SNIPPET
    assert results[3]==9 and pages==[1,4,9]

## py-list-diff | python | Compare two lists
must: compare/difference/common/intersection/diff list/lists python
also: two elements in between of and find not the items
src: https://docs.python.org/3/library/stdtypes.html | difference
says: Sets forget order and doubles; the last line keeps both.
```python
both = set(a) & set(b)
only_a = set(a) - set(b)
missing = [x for x in a if x not in set(b)]
```
test: a=[1,2]; b=[2]
SNIPPET
assert (both,only_a,missing)==({2},{1},[1])

## py-list-index | python | Find the place of an item in a list
must: index/position list python
not: loop enumerate remove sort out range
also: find of element an item in a the get
src: https://docs.python.org/3/tutorial/datastructures.html | index
says: index fails with a ValueError when it is not there; next gives a value instead.
```python
i = items.index("b")
j = next((i for i, x in enumerate(items) if x.startswith("c")), None)
```
test: items=["a","b","cc"]
SNIPPET
assert (i,j)==(1,2)

## py-mail | python | Send an email
must: send email/mail/emails python
also: an with attachment smtp a via gmail through
src: https://docs.python.org/3/library/smtplib.html | login
says: Gmail and most others want an app password here, not the one you sign in with.
```python
import os, smtplib
from email.message import EmailMessage

m = EmailMessage()
m["From"], m["To"], m["Subject"] = "me@example.com", "ada@example.com", "Report"
m.set_content("See the file.")
m.add_attachment(open("report.pdf", "rb").read(), maintype="application", subtype="pdf", filename="report.pdf")

with smtplib.SMTP_SSL("smtp.example.com", 465) as s:
    s.login("me@example.com", os.environ["MAIL_PASSWORD"])
    s.send_message(m)
```

## py-is-number | python | Check whether a string is a number
must: check/if/whether/test/is number/numeric/integer/int/float/digit string/text/input python
also: a is or an the valid in
src: https://docs.python.org/3/library/functions.html | ValueError
says: isdecimal knows neither a minus nor a point, so trying is the honest test.
```python
def is_number(s):
    try:
        float(s)
        return True
    except ValueError:
        return False
```
test: SNIPPET
assert is_number("-1.5") and not is_number("x")

## py-optional | python | Say which types a function takes
must: type/types/typing/hint/hints/annotation hint/hints/annotation/annotations/optional/function python
also: for optional argument arguments parameter with default list dict return and
src: https://docs.python.org/3/library/typing.html | None
says: Nobody checks them while the program runs; a checker like mypy or pyright does.
```python
def find(name: str, tags: list[str] | None = None, *, limit: int = 10) -> dict[str, int]:
    tags = tags or []
    return {name: min(limit, len(tags))}
```
test: SNIPPET
assert find("a")=={"a":0}

## py-postgres | python | Talk to PostgreSQL from Python
must: postgres/postgresql/psycopg/psycopg2 python
also: connect to query from database insert with use select a and
src: https://www.psycopg.org/psycopg3/docs/basic/usage.html | connect
says: Values go in through %s and never into the text; the with block commits, or takes all back after an error.
```python
# pip install "psycopg[binary]"
import os, psycopg

with psycopg.connect(os.environ["DATABASE_URL"]) as con:
    rows = con.execute("SELECT id, email FROM users WHERE name = %s", ("Ada",)).fetchall()
```

## py-fastapi | python | Write an API with FastAPI
must: fastapi
not: upload file websocket
also: python create write api a simple endpoint with post json body query parameter return hello world how request model
src: https://fastapi.tiangolo.com/tutorial/body/ | BaseModel
alone: 1
says: The class checks the body by itself and answers 422 when something is wrong.
```python
# pip install "fastapi[standard]", run with: fastapi dev main.py
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel

app = FastAPI()

class Item(BaseModel):
    name: str
    price: float

@app.get("/items/{item_id}")
def read(item_id: int, q: str | None = None):
    if item_id > 100:
        raise HTTPException(404, "no such item")
    return {"id": item_id, "q": q}

@app.post("/items", status_code=201)
def create(item: Item):
    return item
```
test: SNIPPET
from fastapi.testclient import TestClient
c = TestClient(app); assert c.get("/items/5?q=a").json()=={"id":5,"q":"a"} and c.post("/items",json={"name":"x"}).status_code==422

## py-fastapi-upload | python | Take a file upload with FastAPI
must: fastapi upload/uploadfile/file
also: a file files with python save receive handle and
src: https://fastapi.tiangolo.com/tutorial/request-files/ | UploadFile
alone: 1
says: Read in pieces and stop at a limit; the name the sender gave is never a path.
```python
# pip install fastapi python-multipart
from fastapi import FastAPI, HTTPException, UploadFile

app = FastAPI()

@app.post("/upload")
async def upload(file: UploadFile):
    size = 0
    with open("upload.bin", "wb") as out:
        while part := await file.read(1 << 20):
            size += len(part)
            if size > 20 << 20:
                raise HTTPException(413, "more than 20 MB")
            out.write(part)
    return {"name": file.filename, "size": size}
```
test: SNIPPET
from fastapi.testclient import TestClient
assert TestClient(app).post("/upload",files={"file":("a.txt",b"abc")}).json()=={"name":"a.txt","size":3}

## py-flask | python | Write an API with Flask
must: flask
not: deploy
also: return json python a simple api post request get data how create endpoint hello world response with
src: https://flask.palletsprojects.com/en/stable/quickstart/ | JSON
alone: 1
says: A dictionary or a list becomes JSON by itself; the second value is the status.
```python
from flask import Flask, request

app = Flask(__name__)

@app.get("/items/<int:item_id>")
def read(item_id):
    return {"id": item_id, "q": request.args.get("q")}

@app.post("/items")
def create():
    data = request.get_json()
    return {"name": data["name"]}, 201
# run with: flask --app main run --debug
```
test: SNIPPET
c = app.test_client(); assert c.get("/items/5?q=a").json=={"id":5,"q":"a"} and c.post("/items",json={"name":"x"}).status_code==201

## py-django | python | Start a Django project
must: django create/start/new/superuser/migrate/migrations/setup
also: a project app superuser python run migrations and make in admin user how
src: https://docs.djangoproject.com/en/stable/intro/tutorial02/ | createsuperuser
alone: 1
says: makemigrations writes down what changed in the models, migrate carries it out.
```bash
python -m pip install django
django-admin startproject shop . && python manage.py startapp orders
python manage.py makemigrations && python manage.py migrate
python manage.py createsuperuser
python manage.py runserver
```
test: sed -i '/pip install/d; /createsuperuser/d; /runserver/d; s/python /python3 /g' x.sh
SNIPPET
test -f db.sqlite3

## js-await | javascript | Use async and await
must: async/await use/write/example/function/works javascript/js/typescript/node
not: wait promises sleep catch error
also: how to in and with the example function functions
src: https://developer.mozilla.org/en-US/docs/Learn_web_development/Extensions/Async_JS/Promises | await
says: await stands in an async function or at the top of a module; what does not depend on each other starts together.
```js
async function load(id) {
  const user = await getUser(id);                  // one after the other
  const [posts, friends] = await Promise.all([getPosts(user), getFriends(user)]);
  return { user, posts, friends };
}
```
test: const getUser = async (i) => i, getPosts = async () => 1, getFriends = async () => 2;
SNIPPET
assert.deepEqual(await load(7), { user: 7, posts: 1, friends: 2 });

## js-foreach | javascript | Loop over an array
must: foreach/for/loop/iterate array/foreach/of javascript/js/typescript
not: object insert index key remove
also: vs for of in through over an a the and items difference between which each
src: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/for...of | break
says: for of can stop, wait with await and return; forEach can do none of the three.
```js
for (const item of items) {
  if (!item) break;
  await handle(item);
}
for (const [i, item] of items.entries()) console.log(i, item);
```
test: const items = [1], handle = async () => {};
SNIPPET

## js-timestamp | javascript | Turn a date into a timestamp and back
must: timestamp/unix/epoch/milliseconds date/time/convert javascript/js/node/typescript
not: iso
also: convert a to from and back into get in seconds current now the
src: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date/getTime | milliseconds
says: JavaScript counts in milliseconds, nearly everybody else in seconds.
```js
const ms = new Date("2026-12-28T00:00:00Z").getTime();
const seconds = Math.floor(Date.now() / 1000);
const date = new Date(ms);
```
test: SNIPPET
assert.equal(date.toISOString().slice(0, 10), "2026-12-28");

## js-reverse | javascript | Turn a string or an array round
must: reverse string/array/list javascript/js/typescript
also: a an or in order the
src: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/toReversed | reversed
says: The three dots keep most emoji whole, split("") would tear them.
```js
const back = [...text].reverse().join("");
const items2 = items.toReversed();       // reverse() changes the old one
```
test: const text = "ab", items = [1, 2];
SNIPPET
assert.deepEqual([back, items2], ["ba", [2, 1]]);

## js-input-value | javascript | Read what stands in a form
must: input/form/field/checkbox/select value/data/get/read javascript/js
not: node file
also: get of the a from in field element selected values and submit
src: https://developer.mozilla.org/en-US/docs/Web/API/FormData | FormData
says: FormData takes every field that has a name.
```js
const mail = document.querySelector("#email").value.trim();

form.addEventListener("submit", (e) => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(form));
});
```

## js-import-json | javascript | Import a JSON file as a module
must: import json javascript/js/node/typescript
also: a file from in into es module local
src: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/import/with | json
says: The type has to be named, so a server cannot slip in code instead.
```js
import config from "./config.json" with { type: "json" };
```
test: import { writeFileSync } from "node:fs"; writeFileSync("config.json", '{"a":1}');
const { default: config } = await import("./config.json", { with: { type: "json" } }); assert.equal(config.a, 1);

## js-npm-scripts | javascript | Define npm scripts and give them arguments
must: npm script/scripts
not: install update cron
also: run with arguments define pass argument to package.json in a create multiple how parameters
src: https://docs.npmjs.com/cli/v11/commands/npm-run/ | --
says: What stands after the two dashes goes to the program.
```bash
npm pkg set scripts.test="node --test"
npm run test -- --test-name-pattern="price"
```

## js-express | javascript | Write an API with Express
must: express
not: install fastapi
also: js middleware example node api simple server route post json body error handler with a in create how to parse read
src: https://expressjs.com/en/guide/using-middleware.html | next
alone: 1
says: Order matters: middleware first, the error handler with its four arguments last.
```js
import express from "express";

const app = express();
app.use(express.json({ limit: "100kb" }));
app.use((req, res, next) => { console.log(req.method, req.path); next(); });

app.get("/items/:id", (req, res) => res.json({ id: Number(req.params.id) }));
app.post("/items", (req, res) => res.status(201).json(req.body));

app.use((err, req, res, next) => res.status(err.status ?? 500).json({ error: "it failed" }));
app.listen(3000);
```

## js-ts-union | typescript | Enum or union in TypeScript
must: enum/enums/union typescript/ts
also: vs type use or an a when const instead of string how define difference between which
src: https://www.typescriptlang.org/docs/handbook/enums.html | as const
says: A union costs nothing at run time; as const also gives you the list to loop over.
```ts
const STATES = ["open", "paid", "sent"] as const;
type State = (typeof STATES)[number];            // "open" | "paid" | "sent"
const isState = (x: string): x is State => (STATES as readonly string[]).includes(x);
```

## js-ts-generic | typescript | Write a generic function in TypeScript
must: generic/generics typescript/ts
also: function a write type example with constraint and use class how extends
src: https://www.typescriptlang.org/docs/handbook/2/generics.html | keyof
says: extends says what the type has to have.
```ts
function pluck<T, K extends keyof T>(items: T[], key: K): T[K][] {
  return items.map((i) => i[key]);
}
const names = pluck([{ name: "Ada", age: 36 }], "name");      // string[]
```

## js-react-props | react | Hand values to a component and back
must: props/prop/pass/parent/child react
also: to a component from child parent data function between and callback default how
src: https://react.dev/learn/passing-props-to-a-component | props
says: Values go down as props, news goes up through a function.
```jsx
function Item({ item, onRemove, highlighted = false }) {
  return <li className={highlighted ? "hot" : ""}>{item.name} <button onClick={() => onRemove(item.id)}>remove</button></li>;
}
function List({ items, setItems }) {
  return <ul>{items.map((i) => <Item key={i.id} item={i} onRemove={(id) => setItems(items.filter((x) => x.id !== id))} />)}</ul>;
}
```

## js-react-memo | react | Spare React needless work
must: usememo/usecallback/memo/rerender/re-render react
also: when to use and vs prevent unnecessary a component how hook rendering avoid
src: https://react.dev/reference/react/useMemo | expensive
says: Measure first; it helps for a costly sum or a child in memo, elsewhere it only costs reading.
```jsx
import { memo, useCallback, useMemo } from "react";

const Row = memo(function Row({ item, onPick }) { return <li onClick={() => onPick(item.id)}>{item.name}</li>; });

function Table({ items, filter }) {
  const shown = useMemo(() => items.filter((i) => i.name.includes(filter)), [items, filter]);
  const pick = useCallback((id) => console.log(id), []);
  return <ul>{shown.map((i) => <Row key={i.id} item={i} onPick={pick} />)}</ul>;
}
```

## git-compare | git | Compare two branches
must: compare/difference/diff/differences branch/branches git
not: files list
also: two between and the see show commits what is of
src: https://git-scm.com/docs/git-log | ..
says: Two dots at log: what the second has and the first has not.
```bash
git log --oneline main..feature
git diff main...feature
```
test: repo; git branch feature
SNIPPET

## git-rebase-stop | git | Stop or undo a rebase
must: rebase abort/undo/cancel/stop/revert git
also: a the after how in last during
src: https://git-scm.com/docs/git-rebase | --abort
says: The reflog knows where the branch stood before.
```bash
git rebase --abort                    # while it runs
git reflog show feature               # finished: find the line before the rebase
git reset --hard feature@{1}
```

## git-patch | git | Make and apply a patch
must: patch git
also: create file apply a make from commit commits and the with send
src: https://git-scm.com/docs/git-format-patch | format-patch
says: format-patch keeps author and message, am brings them in again.
```bash
git format-patch -1 HEAD               # one file for the last commit
git am 0001-*.patch
git diff > change.patch                # not committed yet; in with: git apply change.patch
```
test: repo; echo 2 > a; git commit -qam two; sed -i 's/^git am.*/git reset -q --hard HEAD~1; git am -q 0001-*.patch/' x.sh
SNIPPET
grep -qx 2 a

## git-submodule | git | Add, fetch and remove a submodule
must: submodule/submodules git
also: update add remove delete a clone with init and all recursively pull how
src: https://git-scm.com/docs/git-submodule | --init
alone: 1
says: A submodule points at one commit; a new one has to be committed like a change.
```bash
git submodule add https://github.com/owner/lib.git lib
git clone --recurse-submodules https://github.com/owner/repo.git
git submodule update --init --recursive
git rm lib && rm -rf .git/modules/lib       # remove it
```

## git-credentials | git | Push without typing the password each time
must: password/credentials/credential/login/passphrase git
also: push without every time save store remember asking pull typing username https cache the each for
src: https://git-scm.com/docs/gitcredentials | helper
says: Each system has a safe of its own; the helper named store writes it down in plain text.
```bash
git config --global credential.helper osxkeychain     # Mac
git config --global credential.helper manager         # Windows
gh auth login && gh auth setup-git                    # GitHub, on any system
```

## git-deleted-file | git | Find out who deleted a file, and get it back
must: deleted/delete/restore/recover file git
not: branch untracked keep tracking
also: a see who find when that was get back in commit which the from history removed
src: https://git-scm.com/docs/git-log | --diff-filter
says: The commit before the one that deleted it still has the file, hence the ^.
```bash
git log --diff-filter=D --oneline -- path/to/file
git restore --source=<commit>^ -- path/to/file
```

## git-merge-rebase | git | Merge or rebase
must: merge rebase git
not: conflict undo abort
also: vs or difference between and when to use what is which versus
src: https://git-scm.com/book/en/v2/Git-Branching-Rebasing | rebase
says: Rebase only what nobody else has yet; merge what is shared.
```bash
git rebase main        # my own branch: a straight line, commits written anew
git merge feature      # a shared branch: nothing is rewritten, one merge commit
```

## git-delete-merged | git | Delete all local branches that are merged
must: delete/remove/clean branches all/merged/old git
also: local except main master already that are but
src: https://git-scm.com/docs/git-branch | --merged
says: -d refuses what is not merged, so nothing is lost.
```bash
git switch main && git fetch --prune
git branch --merged main | grep -vE '^\*|^ *(main|develop)$' | xargs -r git branch -d
```
test: repo; git branch old; sed -i 's/ && git fetch --prune//' x.sh
SNIPPET
! git branch | grep -q old

## git-default-branch | git | Set the name of the first branch
must: default branch git
also: set change name to main from master the for new repositories initial init rename
src: https://git-scm.com/docs/git-config | init.defaultBranch
says: The first line is for new repositories, the others for one that is there.
```bash
git config --global init.defaultBranch main
git branch -m master main
git push -u origin main               # then change the default at the server and delete master
```

## git-partial | git | Commit only a part of the changes in a file
must: partial/partially/part/parts/hunk/hunks/only commit/stage/add git
not: stash
also: of a file the changes some lines only one specific in to from
src: https://git-scm.com/docs/git-add | --patch
says: git asks for every piece: y takes it, n leaves it, s cuts it smaller.
```bash
git add -p path/to/file
git diff --staged
git commit -m "only this part"
```

## docker-network | docker | Let containers talk to each other
must: network/connect/communicate/link/talk docker/container/containers
not: host localhost ip
also: between two containers each other to a the create with one another in same how
src: https://docs.docker.com/engine/network/ | user-defined
says: In a network of your own the name of the container is its address; Compose makes one by itself.
```bash
docker network create shop
docker run -d --name db --network shop -e POSTGRES_PASSWORD=x postgres:17
docker run -d --name web --network shop -e DATABASE_HOST=db myapp
```

## docker-size | docker | See and shrink the size of an image
must: size/large/big/layers docker/image
not: container volume memory
also: see image images check the of a why is so reduce show how
src: https://docs.docker.com/reference/cli/docker/image/history/ | history
says: history shows which line of the Dockerfile weighs how much.
```bash
docker images --format '{{.Size}}\t{{.Repository}}:{{.Tag}}'
docker history myapp:1.0
```

## docker-memory | docker | Limit the memory and CPU of a container
must: limit/memory/cpu/resources docker/container
not: image size disk
also: a the usage of set max to container containers how much see stats and
src: https://docs.docker.com/engine/containers/resource_constraints/ | --memory
says: Over the limit the container is killed with code 137.
```bash
docker run -d --memory 512m --cpus 1.5 myapp
docker stats --no-stream
```

## docker-dockerfile-copy | docker | Copy files into an image
must: copy/add docker/dockerfile/image folder/directory/files/file dockerfile/image/into
not: host container push from out
also: a into the in an with to
src: https://docs.docker.com/reference/dockerfile/ | COPY
says: Only what is inside the build folder can be copied; .dockerignore keeps the rest out.
```dockerfile
COPY package.json package-lock.json ./
COPY src/ ./src/
COPY --chown=node:node config/ /app/config/
```

## docker-exits | docker | Find out why a container stops at once
must: exit/exits/exited/stops/crash/crashing/keeps docker/container
not: psql all
also: immediately why my a after start at once with code restarting restart the starting
src: https://docs.docker.com/engine/containers/run/ | exit
says: A container lives as long as its first program; one that goes into the background ends it.
```bash
docker logs <container>
docker inspect -f '{{.State.ExitCode}} {{.State.OOMKilled}} {{.State.Error}}' <container>
docker run --rm -it --entrypoint sh <image>
```

## k8s-basics | kubernetes | Look into pods
must: kubernetes/kubectl/k8s log/logs/shell/exec/describe/pods/pod
not: delete crashloopbackoff error scale
also: get pod pods logs of a into in all see show namespace open list the running follow previous
src: https://kubernetes.io/docs/reference/kubectl/quick-reference/ | --previous
alone: 1
says: --previous shows the log of the container that crashed before this one.
```bash
kubectl get pods -A
kubectl describe pod <pod>
kubectl logs -f <pod> -c <container> --previous
kubectl exec -it <pod> -- sh
```

## k8s-restart | kubernetes | Restart, scale and roll back a deployment
must: kubernetes/kubectl/k8s restart/rollout/scale/rollback/undo/deploy/redeploy
not: pod logs
also: a deployment all pods the to without downtime back replicas
src: https://kubernetes.io/docs/reference/kubectl/generated/kubectl_rollout/kubectl_rollout_restart/ | restart
alone: 1
says: One pod after the other, so the service stays up.
```bash
kubectl rollout restart deployment/web
kubectl rollout status deployment/web
kubectl rollout undo deployment/web
kubectl scale deployment/web --replicas=3
```

## k8s-forward | kubernetes | Reach a service of the cluster from your machine
must: kubernetes/kubectl/k8s forward/port-forward/port/access
also: port a to service pod local from locally the forwarding with expose
src: https://kubernetes.io/docs/tasks/access-application-cluster/port-forward-access-application-cluster/ | port-forward
alone: 1
says: Your port first, the one in the cluster second; it lasts as long as the command runs.
```bash
kubectl port-forward service/web 8080:80
```

## k8s-secret | kubernetes | Make a secret and use it
must: kubernetes/kubectl/k8s secret/secrets/configmap
also: create a and use from file in env variable environment pod deployment the read decode
src: https://kubernetes.io/docs/tasks/configmap-secret/managing-secret-using-kubectl/ | create secret
alone: 1
says: A secret is only encoded, not encrypted: whoever may read it knows it.
```bash
kubectl create secret generic app --from-literal=API_KEY="$API_KEY"
kubectl set env deployment/web --from=secret/app
kubectl get secret app -o jsonpath='{.data.API_KEY}' | base64 -d
```

## gha-tag | github actions | Run a workflow when a tag is pushed
must: tag/tags/release github/workflow actions/action/workflow
also: run on push a when trigger only for create version is pushed and new
src: https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows | tags
says: github.ref_name is the name of the tag.
```yaml
on:
  push:
    tags: ["v*"]
permissions:
  contents: write
jobs:
  release:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - run: gh release create "$GITHUB_REF_NAME" --generate-notes
        env:
          GH_TOKEN: ${{ github.token }}
```

## gha-reusable | github actions | Call one workflow from another
must: reusable/reuse/call/workflow_call github/workflow actions/action/workflow
also: a another from workflows create use share with inputs secrets
src: https://docs.github.com/en/actions/how-tos/reuse-automations/reuse-workflows | workflow_call
says: The called file says on: workflow_call and names its inputs.
```yaml
jobs:
  test:
    uses: owner/repo/.github/workflows/test.yml@main
    with:
      node: "22"
    secrets: inherit
```

## gha-sha | github actions | Use the commit, the branch and the number of the run
must: sha/commit/hash/branch/name/run/number github/workflow actions/action/workflow get/use/variable/current
not: push pull only
also: the of in a commit branch name short current context variables id access git
src: https://docs.github.com/en/actions/reference/workflows-and-actions/variables | GITHUB_SHA
says: On a pull request GITHUB_SHA is the trial merge, the real commit is github.event.pull_request.head.sha.
```yaml
jobs:
  show:
    runs-on: ubuntu-latest
    steps:
      - run: echo "$GITHUB_REF_NAME ${GITHUB_SHA::7} run $GITHUB_RUN_NUMBER"
```

## gha-self-hosted | github actions | Run a workflow on your own machine
must: self-hosted/selfhosted/self/own github/workflow actions/action/workflow/runner
also: hosted run on runner a machine my server use
src: https://docs.github.com/en/actions/how-tos/manage-runners/self-hosted-runners/use-in-a-workflow | self-hosted
says: Never for a public repository: a pull request from anybody would run on your machine.
```yaml
jobs:
  build:
    runs-on: [self-hosted, linux, x64]
    steps:
      - run: uname -a
```

## sh-read-secret | shell | Read a password without showing it
must: password/secret/hidden read/prompt/input/ask bash/shell/script
also: without echo echoing in a from user hide the showing
src: https://man7.org/linux/man-pages/man1/bash.1.html | read
says: -s hides the letters; the echo afterwards ends the line.
```bash
read -r -s -p "Password: " pw; echo
```

## sh-arrays | shell | Work with lists in Bash
must: array/arrays bash/shell
not: loop iterate split
also: length of get add element to append count declare create an the in number last items
src: https://man7.org/linux/man-pages/man1/bash.1.html | Arrays
says: Always with quotes and [@], else items with blanks fall apart.
```bash
a=("one" "two three")
a+=("four")
echo "${#a[@]}"          # 3
echo "${a[1]}"           # two three
echo "${a[-1]}"          # four
```
test: SNIPPET | tr '\n' ' ' | grep -qx '3 two three four '

## sh-parallel | shell | Run commands at the same time and wait for them
must: parallel/background/simultaneously/concurrently/wait run/command/commands/wait/jobs/xargs bash/shell/script/linux
not: logout nohup docker
also: a in and for multiple at the same time all to finish several with
src: https://man7.org/linux/man-pages/man1/xargs.1.html | --max-procs
says: wait with a number gives the exit code of that one; xargs -P keeps to so many at once.
```bash
./a.sh & p1=$!
./b.sh & p2=$!
wait "$p1" && wait "$p2" && echo "both fine"
printf '%s\n' 1 2 3 | xargs -P 2 -I{} sh -c 'echo {}'
```
test: printf '#!/bin/sh\nexit 0\n' > a.sh; cp a.sh b.sh; chmod +x a.sh b.sh
SNIPPET | grep -q 'both fine'

## sh-root | shell | Check whether a script runs as root
must: root/sudo check/if/whether/test/ensure bash/shell/script/linux
also: is run as a running user the with
src: https://man7.org/linux/man-pages/man1/id.1.html | --user
says: Number 0 is root, whatever the name is.
```bash
if [ "$(id -u)" -ne 0 ]; then echo "run it with sudo" >&2; exit 1; fi
```

## sh-redirect | shell | Send output and errors to a file
must: redirect/stderr/stdout/dev/null/save/output stderr/stdout/file/errors/error/null bash/shell/linux
not: variable http curl nginx capture
also: to and both a the of command append output in from errors tee
src: https://man7.org/linux/man-pages/man1/bash.1.html | Redirecting
says: The order counts: first the file, then 2>&1.
```bash
./job.sh > job.log 2>&1          # both into one file; >> adds to it
./job.sh 2> errors.log           # only the errors
./job.sh 2>/dev/null             # errors away
./job.sh 2>&1 | tee job.log      # to the screen and into the file
```
test: printf '#!/bin/sh\necho out; echo err >&2\n' > job.sh; chmod +x job.sh
SNIPPET > /dev/null
grep -qx err job.log; grep -qx err errors.log

## sh-processes | shell | See running programs
must: process/processes/programs/program/cpu see/show/list/running/view/check/cpu linux/bash/shell/ubuntu
not: kill port memory stop user
also: all the running and cpu by usage with find a is on check load high show see
src: https://man7.org/linux/man-pages/man1/ps.1.html | aux
says: ps is one look, top goes on looking.
```bash
ps aux --sort=-%cpu | head
pgrep -af nginx
top
```

## sh-hostname | shell | Change the name of a Linux machine
must: hostname linux/ubuntu/debian/shell
also: change set the permanently get show of without reboot
src: https://man7.org/linux/man-pages/man1/hostnamectl.1.html | hostname
says: Put the new name into /etc/hosts too, else sudo waits for it.
```bash
sudo hostnamectl set-hostname web1
hostnamectl
```

## sh-mount | shell | Mount a drive on Linux
must: mount linux/ubuntu/drive/usb/disk
not: docker
also: usb drive a disk stick on permanently external the how unmount
src: https://man7.org/linux/man-pages/man8/mount.8.html | device
says: lsblk shows its name; umount before you pull it out.
```bash
lsblk -f
sudo mkdir -p /mnt/usb && sudo mount /dev/sdb1 /mnt/usb
sudo umount /mnt/usb
```

## sh-firewall | shell | Open a port in the firewall
must: firewall/ufw/iptables open/allow/port/enable/block linux/ubuntu/ufw/debian/server
also: a port in the on allow rule add to firewall
src: https://documentation.ubuntu.com/server/how-to/security/firewalls/ | ufw allow
alone: 1
says: Allow SSH before you switch it on, else you lock yourself out.
```bash
sudo ufw allow OpenSSH
sudo ufw allow 443/tcp
sudo ufw enable
sudo ufw status numbered
```

## sh-awk-sum | shell | Add up a column with awk
must: sum/total/add/average column/numbers/awk awk/bash/shell/linux
also: a the of values in file up with numbers second csv
src: https://man7.org/linux/man-pages/man1/awk.1p.html | END
alone: 1
says: -F names the sign between the columns.
```bash
awk '{ s += $2 } END { print s }' file.txt
awk -F, 'NR > 1 { s += $3; n++ } END { print s / n }' data.csv      # the average, without the head
```
test: printf 'a 1\nb 2\n' > file.txt; printf 'h,h,h\n1,1,4\n1,1,6\n' > data.csv
SNIPPET | tr '\n' ' ' | grep -qx '3 5 '

## sh-vim | shell | Find your way in vim
must: vim/vi
not: plugin install neovim
also: search and replace exit quit save delete line how in all undo copy paste a text to
src: https://vimhelp.org/quickref.txt.html | substitute
alone: 1
says: Escape first, then the letters; everything with a colon ends with Enter.
```text
:wq            save and leave          :q!        leave, throw changes away
/word          search, n for the next  :%s/old/new/gc   replace everywhere, ask each time
dd             delete a line           yy, p      copy a line, put it in
u, Ctrl+R      undo, and again         gg, G      to the top, to the end
```

## sh-find-options | shell | Find with several conditions
must: find case/insensitive/type/modified/today/recent/recently/empty/multiple linux/bash/shell/command
not: delete large text
also: files file command in the last with by names directory changed or case-insensitive extensions day 24 hours hour
src: https://man7.org/linux/man-pages/man1/find.1.html | -mmin
says: -iname does not mind capitals, -mmin counts minutes, brackets hold an "or" together.
```bash
find . -type f -mmin -60                 # the last hour; -mtime -1 the last 24
find . -type f \( -iname '*.jpg' -o -iname '*.png' \)
find . -type d -empty
```
test: touch A.JPG
SNIPPET | grep -c A.JPG | grep -qx 2

## sh-nginx-proxy | nginx | Put nginx in front of your program
must: nginx reverse/proxy/proxy_pass/redirect/https
also: a config http to configuration with ssl for node example websocket and server domain app application port
src: https://nginx.org/en/docs/http/ngx_http_proxy_module.html | proxy_set_header
alone: 1
says: Test first with nginx -t; certbot --nginx fills in the certificate.
```nginx
server {
  listen 80;
  server_name example.com;
  return 301 https://$host$request_uri;
}
server {
  listen 443 ssl;
  server_name example.com;
  ssl_certificate /etc/letsencrypt/live/example.com/fullchain.pem;
  ssl_certificate_key /etc/letsencrypt/live/example.com/privkey.pem;
  location / {
    proxy_pass http://127.0.0.1:3000;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
  }
}
```

## pg-extension | postgres | Enable an extension
must: extension/extensions postgres/postgresql
also: enable install create a list the available how use add
src: https://www.postgresql.org/docs/current/sql-createextension.html | IF NOT EXISTS
says: It holds for this one database; what is not on the server has to be installed there first.
```sql
CREATE EXTENSION IF NOT EXISTS plpgsql;
SELECT name, default_version, installed_version FROM pg_available_extensions ORDER BY name;
```
test: SNIPPET

## pg-to-date | postgres | Turn text into a date and back
must: date/timestamp string/text/convert/format/cast postgres/postgresql/sql
not: current now
also: convert to a from into format as with to_date and
src: https://www.postgresql.org/docs/current/functions-formatting.html | to_date
says: Two colons for ISO text, to_date for every other form.
```sql
SELECT '2026-12-28'::date AS iso,
       to_date('28.12.2026', 'DD.MM.YYYY') AS german,
       to_char(now(), 'DD.MM.YYYY HH24:MI') AS text;
```
test: SNIPPET

## pg-case | postgres | Decide inside a query
must: case/coalesce/if/conditional postgres/postgresql/sql
not: exists drop create insensitive
also: when example in a statement else use then null default value with query
src: https://www.postgresql.org/docs/current/functions-conditional.html | COALESCE
says: The first that fits counts; coalesce gives the first value that is not null.
```sql
SELECT n, CASE WHEN n > 10 THEN 'large' WHEN n > 5 THEN 'middle' ELSE 'small' END AS size,
       coalesce(NULL, n) AS value
FROM generate_series(4, 12, 4) AS n;
```
test: SNIPPET

## pg-array | postgres | Search in an array column
must: array/arrays postgres/postgresql
not: json jsonb
also: contains value in column query check if element an a add to append
src: https://www.postgresql.org/docs/current/functions-array.html | overlap
says: @> can use a GIN index, = ANY cannot.
```sql
SELECT * FROM posts WHERE tags @> ARRAY['sql'];          -- holds all of these
SELECT * FROM posts WHERE tags && ARRAY['sql', 'git'];   -- at least one of them
UPDATE posts SET tags = array_append(tags, 'new') WHERE NOT 'new' = ANY (tags);
```
test: CREATE TABLE posts(tags text[]); INSERT INTO posts VALUES (ARRAY['sql']);
SNIPPET
SELECT 1/(count(*)) FROM posts WHERE 'new' = ANY (tags);

## pg-concat | postgres | Join text in PostgreSQL
must: concat/concatenate/string_agg/join/combine string/strings/text/columns/rows/string_agg postgres/postgresql/sql
not: tables table left inner
also: two into one with comma separated values in and from
src: https://www.postgresql.org/docs/current/functions-aggregate.html | string_agg
says: || becomes null as soon as one side is null, concat_ws leaves it out.
```sql
SELECT concat_ws(' ', first, last) AS name FROM people;
SELECT string_agg(last, ', ' ORDER BY last) AS everybody FROM people;
```
test: CREATE TABLE people(first text, last text);
SNIPPET

## db-sqlite | sqlite | Work with SQLite in the shell
must: sqlite/sqlite3
not: python node
also: show tables add column list in command line import csv a export how open database to schema the
src: https://www.sqlite.org/cli.html | .schema
alone: 1
says: What begins with a point is a command of the program, everything else is SQL.
```bash
sqlite3 app.db ".tables"
sqlite3 app.db ".schema users"
sqlite3 app.db "ALTER TABLE users ADD COLUMN city TEXT DEFAULT ''"
sqlite3 -header -csv app.db "SELECT * FROM users" > users.csv
```

## db-mysql | mysql | First steps in MySQL
must: mysql/mariadb show/list/create/dump/backup/describe
not: column upsert row add
also: tables databases all a user database and grant in command line the backup restore how
src: https://dev.mysql.com/doc/refman/8.4/en/show-tables.html | SHOW TABLES
alone: 1
says: The user is a name and the place it may come from.
```sql
SHOW DATABASES;
USE shop;
SHOW TABLES;
DESCRIBE users;
CREATE USER 'app'@'localhost' IDENTIFIED BY 'change-me';
GRANT SELECT, INSERT, UPDATE, DELETE ON shop.* TO 'app'@'localhost';
-- backup, in the shell: mysqldump --single-transaction shop > shop.sql
```

## db-redis | redis | Look into Redis and clear it
must: redis key/keys/flush/flushall/ttl/expire/get
not: pub cluster install
also: delete all list the set with in cli expiration a value by pattern find how clear redis-cli
src: https://redis.io/docs/latest/commands/scan/ | MATCH
alone: 1
says: KEYS stops the whole server on a large store, SCAN does not; FLUSHDB asks no question.
```bash
redis-cli --scan --pattern 'session:*' | head
redis-cli SET greeting hello EX 60
redis-cli TTL greeting
redis-cli --scan --pattern 'cache:*' | xargs -r redis-cli UNLINK
redis-cli FLUSHDB                    # everything in this database
```

## db-mongo | mongodb | Find and change documents in MongoDB
must: mongodb/mongo/mongosh find/update/delete/insert/query/show
also: by id a document one documents all in objectid collection many how field the with
src: https://www.mongodb.com/docs/manual/crud/ | updateOne
alone: 1
says: An id is an ObjectId, not text; without $set the update is refused.
```js
db.users.findOne({ _id: ObjectId("676f0c2e8f1b2c0012345678") });
db.users.find({ age: { $gte: 18 } }).sort({ name: 1 }).limit(10);
db.users.updateOne({ email: "a@x.de" }, { $set: { name: "Ada" } }, { upsert: true });
db.users.deleteMany({ inactive: true });
```

## css-full-height | css | Let a box fill the whole height
must: height/full css div/page/screen/body/viewport/height/section
not: width font line
also: make a full the of 100 vh to fill element fullscreen with
src: https://developer.mozilla.org/en-US/docs/Web/CSS/length | dvh
says: dvh minds the bars of a phone that come and go, vh does not.
```css
body { margin: 0; min-height: 100dvh; display: grid; grid-template-rows: auto 1fr auto; }
```

## css-scrollbar | css | Hide or colour the scroll bar
must: scrollbar/scrollbars css/hide/style
also: hide the but still scroll style custom in color width
src: https://developer.mozilla.org/en-US/docs/Web/CSS/scrollbar-width | scrollbar-width
says: Hidden means nobody sees that there is more, so show it another way.
```css
.quiet { overflow-y: auto; scrollbar-width: none; }
.thin { scrollbar-width: thin; scrollbar-color: #888 transparent; }
```

## css-font | css | Load and set a font
must: font/fonts css
not: awesome icon
also: change a use custom web import google size family set how to add in local the
src: https://developer.mozilla.org/en-US/docs/Web/CSS/@font-face | font-display
says: A file of your own server is faster and tells nobody who reads you.
```css
@font-face { font-family: "Inter"; src: url("/fonts/inter.woff2") format("woff2"); font-weight: 100 900; font-display: swap; }
body { font: 400 1rem/1.5 "Inter", system-ui, sans-serif; }
```

## html-new-tab | html | Open a link in a new tab
must: link/links/anchor/href tab/window/blank html/new/javascript
also: open in new tab a another
src: https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/a | _blank
says: Tell the person that it opens somewhere else.
```html
<a href="https://example.com" target="_blank" rel="noopener">Example (new tab)</a>
```

## html-page | html | The frame of a web page
must: html boilerplate/template/skeleton/basic/structure/page
also: page a basic simple the starter minimal document for example css
src: https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/meta/name/viewport | device-width
says: The language and the viewport are the two lines most often forgotten.
```html
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Title of the page</title>
  <meta name="description" content="What it is about, in one sentence.">
  <link rel="stylesheet" href="/style.css">
</head>
<body><main><h1>Title</h1></main><script type="module" src="/app.js"></script></body>
</html>
```
