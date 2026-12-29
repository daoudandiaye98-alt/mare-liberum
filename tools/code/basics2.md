## py-strip | python | Take blanks off a string
must: strip/trim/remove whitespace/spaces/blanks/newline/space python
also: from a string text leading trailing all the and characters line
src: https://docs.python.org/3/library/stdtypes.html | strip
says: strip works at the two ends; split and join take out every run of blanks inside.
```python
clean = text.strip()
single = " ".join(text.split())       # one blank between the words
none = "".join(text.split())
```
test: text="  a  b\n"
SNIPPET
assert (clean,single,none)==("a  b","a b","ab")

## py-dict-remove | python | Remove a key from a dictionary, or ask for it
must: key dictionary/dict remove/delete/check/exists/exist/if/get python
not: sort value values merge
also: a from in the if whether exists safely without error default from
src: https://docs.python.org/3/library/stdtypes.html | pop
says: get and pop with a second value do not fail when the key is missing.
```python
if "name" in d: ...
name = d.get("name", "unknown")
old = d.pop("name", None)            # out of it, and you get the value
```
test: d={"name":1}
SNIPPET
assert (name,old,d)==(1,1,{})

## py-leading-zeros | python | Write a number with leading zeros
must: zeros/zero/pad/padding/zfill number/int/integer/string/leading python
also: convert to with leading a string left fill format add digits
src: https://docs.python.org/3/library/string.html | 0
says: The 5 is the whole width, digits and zeros together.
```python
text = f"{n:05d}"            # 00042
same = str(n).zfill(5)
```
test: n=42
SNIPPET
assert text==same=="00042"

## py-process-stop | python | Start a program, wait for it and stop it
must: subprocess/process/program kill/stop/terminate/timeout python
also: a with after running start wait popen external child
src: https://docs.python.org/3/library/subprocess.html | terminate
says: terminate asks, kill does not; wait afterwards, or it stays behind as a zombie.
```python
import subprocess

p = subprocess.Popen(["sleep", "60"])
try:
    p.wait(timeout=0.2)
except subprocess.TimeoutExpired:
    p.terminate()
    p.wait()
```
test: SNIPPET
assert p.returncode is not None

## py-session | python | Keep cookies and headers over several requests
must: session/sessions/cookie/cookies python/requests
also: requests with login keep persistent use a and reuse connection stay logged in
src: https://requests.readthedocs.io/en/latest/user/advanced/ | Session
says: A Session keeps the cookies and the open connection.
```python
import requests

with requests.Session() as s:
    s.headers.update({"Accept": "application/json"})
    s.post("https://api.example.com/items", json={"user": "me"}, timeout=10)
    r = s.get("https://api.example.com/items", timeout=10)      # with the cookie of the first
```
serve: 1
test: SNIPPET
assert r.status_code==200

## py-csv-plain | python | Read and write CSV without pandas
must: csv python
not: pandas dataframe duplicates duplicate missing clean polars json excel sql chunks
also: read write a file without create to list of dictionaries dict rows open save parse module and with header
src: https://docs.python.org/3/library/csv.html | DictReader
says: newline="" belongs to it, else Windows gets empty lines in between.
```python
import csv

with open("in.csv", newline="", encoding="utf-8") as f:
    rows = list(csv.DictReader(f))

with open("out.csv", "w", newline="", encoding="utf-8") as f:
    w = csv.DictWriter(f, fieldnames=rows[0].keys())
    w.writeheader()
    w.writerows(rows)
```
test: open("in.csv","w").write("a,b\n1,x\n")
SNIPPET
assert rows==[{"a":"1","b":"x"}] and open("out.csv").read().splitlines()==["a,b","1,x"]

## py-csv-german | python | Read a CSV with semicolons and decimal commas
must: csv semicolon/separator/delimiter/tab/encoding/comma pandas/python
also: read with a separated file and german excel decimal load tab utf-8
src: https://pandas.pydata.org/docs/reference/api/pandas.read_csv.html | decimal
says: This is what a German Excel writes; utf-8-sig takes the invisible mark at the start away.
```python
import pandas as pd

df = pd.read_csv("export.csv", sep=";", decimal=",", thousands=".", encoding="utf-8-sig")
```
test: open("export.csv","w",encoding="utf-8-sig").write("a;b\n1.234,5;x\n")
SNIPPET
assert df["a"][0]==1234.5

## py-df-drop-rows | python | Delete rows of a DataFrame by a condition
must: drop/delete/remove row/rows condition/where/value/based pandas/dataframe
not: duplicate duplicates missing nan null column empty
also: with by a on column where if data frame certain
src: https://pandas.pydata.org/docs/user_guide/indexing.html | boolean
says: Keep what does not fit the condition; ~ turns it round.
```python
df = df[~(df["price"] > 100)].reset_index(drop=True)
```
test: import pandas as pd
df = pd.DataFrame({"price":[1,200]})
SNIPPET
assert len(df)==1

## py-df-sort | python | Sort a DataFrame
must: sort/order pandas/dataframe
not: index
also: by column columns a values multiple descending ascending data frame value two
src: https://pandas.pydata.org/docs/reference/api/pandas.DataFrame.sort_values.html | sort_values
says: One True or False for each column; empty values go to the end.
```python
df = df.sort_values(["city", "price"], ascending=[True, False], ignore_index=True)
```
test: import pandas as pd
df = pd.DataFrame({"city":["b","a","a"],"price":[1,1,2]})
SNIPPET
assert df["price"].tolist()==[2,1,1]

## py-df-index | python | Set or reset the index in pandas
must: index pandas/dataframe reset/set/change
also: a the column as of to data frame drop
src: https://pandas.pydata.org/docs/reference/api/pandas.DataFrame.reset_index.html | reset_index
says: drop=True throws the old index away, without it it becomes a column.
```python
df = df.reset_index(drop=True)
df = df.set_index("id")
```
test: import pandas as pd
df = pd.DataFrame({"id":[7]}, index=[3])
SNIPPET
assert df.index.tolist()==[7]

## py-df-column | python | Add a column that depends on others
must: add/create/new/calculate/compute column pandas/dataframe
also: a new based on other to condition from another values data frame with the two
src: https://pandas.pydata.org/docs/user_guide/basics.html | assign
says: Whole columns at once; numpy.where for one condition, map for a table of words.
```python
import numpy as np

df["total"] = df["price"] * df["amount"]
df["size"] = np.where(df["amount"] > 10, "large", "small")
df["land"] = df["code"].map({"DE": "Germany", "FR": "France"})
```
test: import pandas as pd
df = pd.DataFrame({"price":[2],"amount":[11],"code":["DE"]})
SNIPPET
assert df.iloc[0][["total","size","land"]].tolist()==[22,"large","Germany"]

## py-json-pretty | python | Print JSON so that people can read it
must: json/dictionary/dict pretty/prettyprint/indent/format/readable python/bash/shell
not: write save read
also: print with a string in python file print dictionary dict
src: https://docs.python.org/3/library/json.html | json.tool
says: In the shell the module does it alone.
```python
import json

print(json.dumps(data, indent=2, ensure_ascii=False, sort_keys=True))
# in the shell: python3 -m json.tool data.json
```
test: data={"a":1}
SNIPPET

## py-string-split | python | Split a string
must: split string/text/line/sentence python
also: a by comma into list words on delimiter the multiple space lines separator
src: https://docs.python.org/3/library/re.html | re.split
says: Without a sign split takes every run of blanks; re.split takes several signs.
```python
import re

words = text.split()
parts = "a, b;c".replace(" ", "").split(",")
many = re.split(r"[,;]\s*", "a, b;c")
```
test: text="x  y"
SNIPPET
assert words==["x","y"] and many==["a","b","c"]

## py-string-replace | python | Replace text in a string
must: replace string/text/character/characters python
not: file column dataframe pandas
also: in a all occurrences of with multiple the word regex
src: https://docs.python.org/3/library/stdtypes.html | replace
says: replace changes every occurrence and gives a new string.
```python
import re

out = text.replace("old", "new")
clean = re.sub(r"\s+", " ", text)
```
test: text="old  old"
SNIPPET
assert out=="new  new" and clean=="old old"

## py-list-ops | python | Add to a list and join lists
must: append/add/extend/insert/merge/combine/join/concatenate list/lists python
not: string file dictionary dict dataframe
also: to a an element item two lists elements items into at the end beginning multiple
src: https://docs.python.org/3/tutorial/datastructures.html | extend
says: append adds one thing, extend adds all the things of another list.
```python
items.append("x")
items.extend(["y", "z"])
items.insert(0, "first")
both = a + b
```
test: items=[]; a=[1]; b=[2]
SNIPPET
assert items==["first","x","y","z"] and both==[1,2]

## py-min-max | python | Largest, smallest, sum and average of a list
must: max/maximum/min/minimum/largest/smallest/sum/average/mean list/numbers/values python
also: find get the of a in index value and calculate
src: https://docs.python.org/3/library/functions.html | max
says: max with key compares by anything; default keeps an empty list from being an error.
```python
from statistics import mean

top = max(numbers, default=None)
place = numbers.index(top)
longest = max(words, key=len)
print(sum(numbers), mean(numbers), min(numbers))
```
test: numbers=[1,3]; words=["a","bb"]
SNIPPET
assert (top,place,longest)==(3,1,"bb")

## py-date-diff | python | Count with dates
must: difference/between/add/subtract/days/yesterday/tomorrow date/dates/datetime/days python
not: yesterday tomorrow
also: two in to a calculate of from the and number day hours time
src: https://docs.python.org/3/library/datetime.html | timedelta
says: Two dates give a timedelta; for months take dateutil, they are not equally long.
```python
from datetime import date, timedelta

days = (date(2026, 12, 31) - date(2026, 12, 28)).days
later = date.today() + timedelta(days=7)
```
test: SNIPPET
assert days==3

## py-files-by-date | python | Copy, move and delete files
must: copy/move/delete/remove/rename file/files/folder/directory python
not: list string ftp server duplicate
also: a to another from the if it exists and directories in with all folder
src: https://docs.python.org/3/library/shutil.html | copy2
says: missing_ok keeps quiet when the file is gone already; rmtree deletes a folder with all that is in it, without asking.
```python
import shutil
from pathlib import Path

shutil.copy2("a.txt", "b.txt")            # with its date
Path("b.txt").rename("c.txt")
Path("c.txt").unlink(missing_ok=True)
shutil.rmtree("old_folder", ignore_errors=True)
```
test: open("a.txt","w").close()
SNIPPET
assert Path("a.txt").exists() and not Path("c.txt").exists()

## py-hash | python | Make the checksum of a file or a text
must: hash/sha256/md5/checksum python
also: calculate of a file string get the and compute
src: https://docs.python.org/3/library/hashlib.html | file_digest
says: For a checksum only; passwords belong into argon2 or bcrypt.
```python
import hashlib

text_sum = hashlib.sha256("hello".encode()).hexdigest()
with open("file.bin", "rb") as f:
    file_sum = hashlib.file_digest(f, "sha256").hexdigest()     # Python 3.11 and later
```
test: open("file.bin","wb").write(b"hello")
SNIPPET
assert text_sum==file_sum

## js-sort-numbers | javascript | Sort numbers or dates in an array
must: sort/order number/numbers/date/dates/numerically/descending javascript/js/typescript
also: an array of ascending descending in by correctly
src: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/sort | compare
says: Without a rule sort compares as text, and 10 comes before 9.
```js
const up = numbers.toSorted((a, b) => a - b);
const down = numbers.toSorted((a, b) => b - a);
const byDay = dates.toSorted((a, b) => new Date(a) - new Date(b));
```
test: const numbers = [10, 9], dates = ["2026-02-01", "2026-01-01"];
SNIPPET
assert.deepEqual([up, down, byDay[0]], [[9, 10], [10, 9], "2026-01-01"]);

## js-time-now | javascript | Get the hours and minutes of now
must: time/hours/minutes/clock current/now/get javascript/js
not: iso execution measure zone
also: in and get format hh:mm the seconds as string of day
src: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date/toLocaleTimeString | toLocaleTimeString
says: The clock of the machine; name a timeZone for another place.
```js
const hhmm = new Date().toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });   // 22:15
```
test: SNIPPET
assert.match(hhmm, /^\d\d:\d\d$/);

## js-dom-wait | javascript | Wait until an element is on the page
must: wait/until/detect element/dom javascript/js
also: for to exist appear loaded is an be in the page load added
src: https://developer.mozilla.org/en-US/docs/Web/API/MutationObserver | MutationObserver
says: The observer reports every change of the page, so nobody has to ask again and again.
```js
const appear = (sel) => new Promise((found) => {
  const now = document.querySelector(sel);
  if (now) return found(now);
  const o = new MutationObserver(() => {
    const el = document.querySelector(sel);
    if (el) { o.disconnect(); found(el); }
  });
  o.observe(document.documentElement, { childList: true, subtree: true });
});
```

## js-dom-edit | javascript | Make, change and remove elements of a page
must: element/dom/html/div create/add/remove/append/change/delete/insert javascript/js
not: array listener event object
also: an from the to new text class content of in page a dynamically and
src: https://developer.mozilla.org/en-US/docs/Web/API/Document/createElement | createElement
says: textContent takes text as text; innerHTML with foreign words is an open door.
```js
const li = document.createElement("li");
li.textContent = "new";
li.classList.add("fresh");
document.querySelector("#list").append(li);
document.querySelector(".old")?.remove();
```

## js-undefined | javascript | Ask for undefined and null
must: undefined/null/nullish check/if/whether/default/test javascript/js/typescript
also: is variable a or and not value defined exists for empty
src: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Nullish_coalescing | nullish
says: == null is true for both and for nothing else; ?? leaves 0 and "" alone, || does not.
```js
if (value == null) { /* undefined or null */ }
const name = user?.name ?? "unknown";
if (typeof maybe === "undefined") { /* not even declared */ }
```
test: const value = undefined, user = null;
SNIPPET
assert.equal(name, "unknown");

## js-object-array | javascript | Turn an object into an array and back
must: convert/turn/transform object array/map javascript/js/typescript
also: an to into of and back from entries key value objects
src: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/fromEntries | fromEntries
says: entries takes it apart into pairs, fromEntries puts it together.
```js
const pairs = Object.entries(o);                 // [["a", 1], ["b", 2]]
const values = Object.values(o);
const back = Object.fromEntries(pairs);
```
test: const o = { a: 1, b: 2 };
SNIPPET
assert.deepEqual([values, back], [[1, 2], o]);

## js-files | javascript | List, make and delete files and folders in Node.js
must: file/files/directory/folder list/delete/remove/create/make/rename/copy/exists/check node/nodejs/node.js
not: read write
also: a in all if it recursively directories and folders the an exist
src: https://nodejs.org/api/fs.html | readdir
says: recursive goes through every folder below; force keeps quiet when there is nothing to delete.
```js
import { mkdir, readdir, rm, rename } from "node:fs/promises";
import { existsSync } from "node:fs";

await mkdir("out/2026", { recursive: true });
const files = await readdir("out", { recursive: true });
if (existsSync("a.txt")) await rename("a.txt", "b.txt");
await rm("out", { recursive: true, force: true });
```
test: SNIPPET
assert.deepEqual(files, ["2026"]);

## js-npm-install | javascript | Install, pin and remove an npm package
must: install/uninstall/remove/add/delete npm
not: init update global
also: a package specific version of and packages dependency dev from the exact as save dependencies development
src: https://docs.npmjs.com/cli/v11/commands/npm-install/ | npm install
alone: 1
says: --save-exact writes the version without ^, so nothing newer slips in.
```bash
npm install express@5.1.0 --save-exact
npm view express versions
npm uninstall express
```

## js-ts-types | typescript | Describe an object in TypeScript
must: type/interface/types typescript/ts
not: vs versus difference
also: define a an object with optional property create in of array the for function props describe
src: https://www.typescriptlang.org/docs/handbook/2/objects.html | optional
says: The question mark is for what may be missing; a union says which words are allowed.
```ts
type Order = {
  id: number;
  items: string[];
  note?: string;
  state: "open" | "paid";
};
const total = (orders: Order[]): number => orders.length;
type Draft = Partial<Omit<Order, "id">>;
```

## js-react-state | react | Keep and change a value in a React component
must: state/usestate react
also: use update an array object in a component hook with change of set useState the how
src: https://react.dev/reference/react/useState | useState
says: Never change the old value, hand over a new one; the function form when it depends on the one before.
```jsx
import { useState } from "react";

function List() {
  const [items, setItems] = useState([]);
  const add = (x) => setItems((old) => [...old, x]);
  const drop = (id) => setItems((old) => old.filter((i) => i.id !== id));
  return <button onClick={() => add({ id: Date.now() })}>{items.length}</button>;
}
```

## js-react-effect | react | Load data in a React component
must: fetch/load/useeffect react
also: data in a component with useEffect hook on mount when loads from api effect use how
src: https://react.dev/reference/react/useEffect | cleanup
says: The signal stops an answer that comes too late; the list at the end says when it runs again.
```jsx
import { useEffect, useState } from "react";

function User({ id }) {
  const [user, setUser] = useState(null);
  useEffect(() => {
    const c = new AbortController();
    fetch(`/api/users/${id}`, { signal: c.signal })
      .then((r) => r.json()).then(setUser)
      .catch((e) => { if (e.name !== "AbortError") throw e; });
    return () => c.abort();
  }, [id]);
  return <p>{user ? user.name : "loading"}</p>;
}
```

## js-react-condition | react | Show something only under a condition in React
must: conditional/condition/if/else/conditionally react
also: render rendering statement in a component show function possible to use elements on
src: https://react.dev/learn/conditional-rendering | &&
says: A number 0 before && is shown as 0, so compare it.
```jsx
return (
  <section>
    {user ? <Profile user={user} /> : <Login />}
    {items.length > 0 && <List items={items} />}
  </section>
);
```

## git-author | git | Change the author of the last commit
must: author git
also: change of the last commit set email name wrong commits for fix user
src: https://git-scm.com/docs/git-commit | --author
says: It makes a new commit; pushed already, it needs --force-with-lease.
```bash
git commit --amend --no-edit --author="Ada Lovelace <ada@example.com>"
```
test: repo
SNIPPET
git log -1 --format=%an | grep -q Ada

## git-remote-show | git | See the address of the remote
must: show/see/get/view/find/check remote/origin git
not: branch branches change set tag
also: url address the of repository repo what is
src: https://git-scm.com/docs/git-remote | --verbose
says: -v shows the address for fetching and for pushing.
```bash
git remote -v
git remote get-url origin
```
test: repo; origin
SNIPPET

## git-mv | git | Rename or move a file
must: rename/move file/folder/directory git
also: a in repository to another only case keep history and with
src: https://git-scm.com/docs/git-mv | git mv
says: git finds the move by the content; change the content in another commit, then the history stays whole.
```bash
git mv old.txt new.txt
git commit -m "rename old.txt"
```
test: repo; echo 1 > old.txt; git add .; git commit -qm o
SNIPPET

## git-drop-commit | git | Take one commit out of the history
must: delete/drop/remove commit/commits git
not: file files branch last untrack
also: a from the history specific in middle one old
src: https://git-scm.com/docs/git-rebase | --onto
says: Everything after it is written anew. Pushed already: use git revert instead.
```bash
git rebase --onto <commit>^ <commit>
```
test: repo; for i in 1 2 3; do echo $i > f$i; git add .; git commit -qm $i; done; c=$(git rev-parse HEAD~1); sed -i "s/<commit>/$c/g" x.sh
SNIPPET
test ! -f f2; test -f f3

## git-ignore-local | git | Ignore files, for all or only here
must: ignore/gitignore/.gitignore/exclude git
not: tracked tracking forget
also: file files a changes locally folder only for me create in local without the add to directory
src: https://git-scm.com/docs/gitignore | info/exclude
says: .gitignore goes with the repository, info/exclude stays on your machine; both only work for files git does not track yet.
```bash
echo "node_modules/" >> .gitignore
echo "notes.txt" >> .git/info/exclude
git update-index --skip-worktree config.local.json     # a tracked file, changes only here
```

## git-pull-branch | git | Fetch and pull
must: pull/fetch branch/remote/changes/latest git
not: overwrite force request delete
also: a specific the from origin latest and merge rebase to changes with all difference
src: https://git-scm.com/docs/git-pull | --rebase
says: fetch only looks, pull also joins; --rebase leaves no merge commits behind.
```bash
git fetch --all --prune
git pull --rebase origin main
```

## git-file-from-branch | git | Take one file from another branch
must: file/files branch git another/other/different
not: list diff changed
also: merge specific from copy checkout get single a one only the
src: https://git-scm.com/docs/git-restore | --source
says: The rest of the branch stays where it is.
```bash
git restore --source=feature -- path/to/file
```
test: repo; git checkout -qb feature; mkdir -p path/to; echo n > path/to/file; git add .; git commit -qm n; git switch -q main
SNIPPET
test -f path/to/file

## docker-volumes-clean | docker | List and delete volumes
must: volume/volumes delete/remove/list/prune/clean/show docker
also: all unused a and the anonymous compose with
src: https://docs.docker.com/reference/cli/docker/volume/prune/ | prune
says: A volume is where the data is: look before you delete.
```bash
docker volume ls
docker volume rm <name>
docker volume prune -a          # every volume no container uses
```

## docker-stop | docker | Stop or rename one container
must: stop/kill/rename/pause docker/container
not: all compose
also: a the running one single by name containers
src: https://docs.docker.com/reference/cli/docker/container/stop/ | grace
says: stop gives ten seconds to end cleanly, kill none.
```bash
docker stop <container>
docker rename old-name new-name
```

## docker-save | docker | Carry an image to another machine without a registry
must: save/load/transfer/export/copy image docker
not: push hub registry file files folder
also: an to another host machine server tar without a the from docker as and
src: https://docs.docker.com/reference/cli/docker/image/save/ | docker save
says: Straight through SSH, no file in between.
```bash
docker save myapp:1.0 | gzip | ssh me@server 'gunzip | docker load'
```

## docker-run-once | docker | Run a command once in a fresh container
must: run command/once/rm/--rm/one-off/interactive docker/container
also: a in and remove container after interactively with the current directory exit automatically it
src: https://docs.docker.com/reference/cli/docker/container/run/ | --rm
says: --rm takes the container away when the command ends.
```bash
docker run --rm -it -v "$PWD":/work -w /work node:22 npm test
```

## docker-build-args | docker | Pass values into a build
must: arg/args/argument/arguments/secret/secrets build/dockerfile/docker
also: with docker a pass to the in use during variable an image build
src: https://docs.docker.com/build/building/variables/ | --build-arg
says: ARG can be read out of the image later, so a secret goes in with --secret.
```bash
docker build --build-arg VERSION=1.2.3 -t myapp .
docker build --secret id=npm,src="$HOME/.npmrc" -t myapp .
# Dockerfile: ARG VERSION   ·   RUN --mount=type=secret,id=npm,target=/root/.npmrc npm ci
```

## docker-compose-env | docker | Environment variables in Docker Compose
must: compose environment/env/variables docker/compose
also: variables docker file use in set a .env with the pass
src: https://docs.docker.com/compose/how-tos/environment-variables/set-environment-variables/ | env_file
says: .env beside the file fills in ${…}; only environment and env_file reach the container.
```yaml
services:
  web:
    image: "myapp:${TAG:-latest}"
    env_file: [.env]
    environment:
      LOG_LEVEL: info
      API_KEY: ${API_KEY:?has to be set}
```

## gha-timeout | github actions | Limit how long a job may run
must: timeout/limit github/workflow actions/action/workflow
also: set a job step for minutes time how long
src: https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax | timeout-minutes
says: Without it a job that hangs runs for six hours.
```yaml
jobs:
  test:
    runs-on: ubuntu-latest
    timeout-minutes: 15
    steps:
      - run: npm test
        timeout-minutes: 10
```

## gha-needs | github actions | Run a job after another, or only on one branch
must: needs/after/dependency/depends/order/branch/main/only github/workflow actions/action/workflow
not: change changed paths file files cache pull
also: run job another jobs on only main a when if branch sequentially push the in step one
src: https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax | needs
says: Jobs run side by side unless needs says otherwise.
```yaml
on: [push]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - run: echo test
  deploy:
    needs: test
    if: github.ref == 'refs/heads/main'
    runs-on: ubuntu-latest
    steps:
      - run: echo deploy
```

## gha-approval | github actions | Wait for a yes before a deployment
must: approval/approve/manual/review/environment github/workflow actions/action/workflow deploy/deployment/approval/protection/required
also: a before require with for step reviewers in protection rules
src: https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/control-deployments | environment
says: The people who may say yes stand in the settings of the environment.
```yaml
jobs:
  deploy:
    runs-on: ubuntu-latest
    environment:
      name: production
      url: https://example.com
    steps:
      - run: ./deploy.sh
```

## sh-compare | shell | Compare strings and numbers in Bash
must: compare/equal/equals/comparison/if string/strings/number/numbers/integers bash/shell
not: file files
also: two in are if statement check contains whether else a
src: https://man7.org/linux/man-pages/man1/bash.1.html | Conditional Expressions
says: Double brackets for text, double round ones for numbers.
```bash
if [[ "$a" == "$b" ]]; then echo same; elif [[ "$a" == *"part"* ]]; then echo contains; fi
if (( n > 10 )); then echo large; fi
```
test: export a=1 b=1 n=11
SNIPPET | tr '\n' ' ' | grep -qx 'same large '

## sh-substring | shell | Take a piece out of a string in Bash
must: substring/cut/slice/extract bash/shell string/text/substring/characters
not: column field file
also: a get from first last n of characters in the
src: https://mywiki.wooledge.org/BashFAQ/100 | substring
says: Place first, then length; the blank before a minus is needed.
```bash
s="2026-12-28"
echo "${s:0:4}"       # 2026
echo "${s: -2}"       # 28
echo "${s//-/.}"      # 2026.12.28
echo "${#s}"          # 10
```
test: SNIPPET | tr '\n' ' ' | grep -qx '2026 28 2026.12.28 10 '

## sh-args | shell | Read the arguments of a script in Bash
must: argument/arguments/args/parameters/options/getopts/flags bash/shell/script
not: check empty python node docker
also: in a script pass to parse read get with command line the all and
src: https://man7.org/linux/man-pages/man1/getopts.1p.html | OPTARG
says: "$@" keeps every argument whole; getopts reads short options.
```bash
verbose=0
while getopts "vo:" opt; do
  case $opt in v) verbose=1 ;; o) out="$OPTARG" ;; *) exit 2 ;; esac
done
shift $((OPTIND - 1))
echo "$verbose $out $# first: $1"
```
test: sed -i 's/^verbose=0/verbose=0; set -- -v -o x "a b"/' x.sh
SNIPPET | grep -qx '1 x 1 first: a b'

## sh-strict | shell | Stop a script at the first error
must: exit/stop/error/errors/strict/fail bash/shell/script error/errors/fail/failure/strict/mode
not: python ignore node
also: on a script if any command fails first the set -e when mode in
src: https://man7.org/linux/man-pages/man1/bash.1.html | pipefail
says: -e at an error, -u at an unset name, pipefail also inside a pipe; the trap says where.
```bash
#!/usr/bin/env bash
set -euo pipefail
trap 'echo "failed in line $LINENO" >&2' ERR
```

## sh-find-delete | shell | Delete old files
must: delete/remove old/older file/files
also: and than days 30 7 linux bash find in a directory all with folder modified
src: https://man7.org/linux/man-pages/man1/find.1.html | -mtime
says: Run it with -print first; +30 means more than thirty days.
```bash
find /var/tmp/app -type f -mtime +30 -print
find /var/tmp/app -type f -mtime +30 -delete
```
test: sed -i 's#/var/tmp/app#.#; s#-type f#-name "*.log" -type f#' x.sh; touch -d '40 days ago' a.log; touch b.log
SNIPPET
test ! -f a.log; test -f b.log

## sh-rm | shell | Delete a folder with everything in it
must: delete/remove folder/directory linux/bash/shell/terminal/ubuntu
not: old older git empty python node
also: a and all its contents recursively non-empty not with files in the from content contents inside everything
src: https://man7.org/linux/man-pages/man1/rm.1.html | --recursive
says: No way back and no question asked; look at the path twice, above all with sudo.
```bash
rm -r path/to/folder            # -f also hides that something was missing
```

## sh-useradd | shell | Create a user on Linux
must: create/add/new user linux/ubuntu/debian
not: postgres sql database mysql
also: a new with home directory to group sudo and password on
src: https://man7.org/linux/man-pages/man8/useradd.8.html | --create-home
says: -aG adds a group, -G alone would take the others away.
```bash
sudo useradd --create-home --shell /bin/bash ada
sudo passwd ada
sudo usermod -aG sudo ada
```

## sh-killall | shell | End programs by name or by user
must: kill/stop/end/terminate process/processes/program/programs linux/bash/shell/ubuntu/mac
not: port python node docker query
also: all of a user by name the running find in on
src: https://man7.org/linux/man-pages/man1/pgrep.1.html | --euid
says: pgrep shows whom pkill would meet; -9 only when it does not listen.
```bash
pgrep -af myapp
pkill -f myapp
sudo pkill -u ada
```

## sh-grep-count | shell | Count and show matches with grep
must: grep count/number/context/lines/around/before/after/invert/exclude/not
not: dir directory folder
also: matches of how many show with occurrences the line pattern a lines matching
src: https://man7.org/linux/man-pages/man1/grep.1.html | --count
alone: 1
says: -c counts lines, not hits; for every hit take -o and count.
```bash
grep -c "error" app.log
grep -o "error" app.log | wc -l
grep -n -C 3 "error" app.log         # three lines around
grep -v "debug" app.log              # all but these
```
test: printf 'error error\ndebug\n' > app.log
SNIPPET | head -2 | tr '\n' ' ' | grep -q '^1 2'

## sh-sed-lines | shell | Delete or print lines with sed
must: sed line/lines
not: replace
also: delete remove print a specific the first last matching from file with range between nth insert
src: https://man7.org/linux/man-pages/man1/sed.1.html | Delete pattern space
alone: 1
says: Without -i the file stays and the result is only shown.
```bash
sed '1d' file.txt                # without the first line
sed '/debug/d' file.txt          # without lines that hold debug
sed -n '10,20p' file.txt         # only lines 10 to 20
```
test: printf 'a\ndebug\n' > file.txt
SNIPPET | head -1 | grep -qx debug

## sh-tar-exclude | shell | Pack a folder without parts of it
must: tar exclude/without/ignore/except
also: a folder directory file files when creating with linux the node_modules create
src: https://man7.org/linux/man-pages/man1/tar.1.html | --exclude
alone: 1
says: --exclude has to stand before the folder.
```bash
tar --exclude='node_modules' --exclude='*.log' -czf site.tar.gz site/
```
test: mkdir -p site/node_modules; echo 1 > site/node_modules/a; echo 1 > site/b
SNIPPET
! tar -tzf site.tar.gz | grep -q node_modules

## sh-curl-auth | shell | Call an API with a token, and see the status
must: curl token/bearer/header/headers/status/auth/authorization/authentication
not: json post
also: with a send only show the code http and response in custom get basic print api
src: https://curl.se/docs/manpage.html | --write-out
alone: 1
says: The variable keeps the token out of the script; -f makes an error page an error.
```bash
curl -fsS -H "Authorization: Bearer $API_TOKEN" https://api.example.com/items
curl -s -o /dev/null -w '%{http_code}\n' https://api.example.com/items
curl -sI https://api.example.com/items          # only the headers
```
serve: 1
test: export API_TOKEN=x
SNIPPET | grep -q 200

## pg-alter-column | postgres | Change the type of a column, or drop it
must: change/alter/drop/remove/delete/modify column postgres/postgresql/sql
not: rename value values
also: type data a of from table to the in integer text not null default set
src: https://www.postgresql.org/docs/current/sql-altertable.html | USING
says: USING says how old values become new ones; another type often rewrites the whole table and locks it meanwhile.
```sql
ALTER TABLE items ALTER COLUMN price TYPE numeric(10,2) USING price::numeric;
ALTER TABLE items ALTER COLUMN price SET NOT NULL;
ALTER TABLE items DROP COLUMN IF EXISTS old_price;
```
test: CREATE TABLE items(price text, old_price text); INSERT INTO items VALUES ('1.5','1');
SNIPPET
SELECT 1/(count(*)) FROM items WHERE price=1.5;

## pg-roles | postgres | List and delete users
must: list/show/delete/drop/remove user/users/role/roles postgres/postgresql
not: password create
also: all a the in with who and permissions
src: https://www.postgresql.org/docs/current/sql-droprole.html | OWNED
says: A role that still owns something cannot be dropped, so hand that over first.
```sql
SELECT rolname, rolsuper, rolcanlogin FROM pg_roles WHERE rolname !~ '^pg_';
REASSIGN OWNED BY old_user TO postgres;
DROP OWNED BY old_user;
DROP ROLE old_user;
```
test: CREATE ROLE old_user;
SNIPPET

## pg-indexes | postgres | List indexes, and those nobody uses
must: list/show/find/unused/see/check index/indexes/indices postgres/postgresql
also: all on a table the of and size in unused
src: https://www.postgresql.org/docs/current/monitoring-stats.html | idx_scan
says: idx_scan 0 since the last reset means it only costs; unique ones still have their work.
```sql
SELECT indexrelname AS index, relname AS "table", idx_scan AS used,
       pg_size_pretty(pg_relation_size(indexrelid)) AS size
FROM pg_stat_user_indexes ORDER BY idx_scan, pg_relation_size(indexrelid) DESC;
```
test: SNIPPET

## pg-insert-many | postgres | Insert many rows at once
must: insert/import/load multiple/many/bulk/several/csv/rows postgres/postgresql/sql
not: update conflict exists
also: rows into a table at once from file the values data copy with
src: https://www.postgresql.org/docs/current/sql-copy.html | COPY
says: COPY is the fast way for a file; \copy in psql reads it from your machine.
```sql
INSERT INTO users (email, name) VALUES ('a@x.de', 'Ada'), ('b@x.de', 'Bob') RETURNING *;
-- a file, in psql: \copy users (email, name) FROM 'users.csv' WITH (FORMAT csv, HEADER)
```
test: CREATE TABLE users(email text, name text);
SNIPPET
SELECT 1/(count(*)) FROM users WHERE name='Bob';

## pg-update-from | postgres | Update rows from another table
must: update another/other/join/from table postgres/postgresql/sql
not: insert upsert conflict
also: a with values from in rows based on column select set the data where
src: https://www.postgresql.org/docs/current/sql-update.html | from_item
says: The table that is changed stands only once; without the WHERE every row meets every row.
```sql
UPDATE products p SET price = n.price
FROM new_prices n
WHERE n.sku = p.sku AND n.price IS DISTINCT FROM p.price;
```
test: CREATE TABLE products(sku text, price int); CREATE TABLE new_prices(sku text, price int); INSERT INTO products VALUES ('a',1); INSERT INTO new_prices VALUES ('a',2);
SNIPPET
SELECT 1/(count(*)) FROM products WHERE price=2;

## pg-export-csv | postgres | Export a query to a CSV file
must: export/save/output/write/copy csv postgres/postgresql/psql
also: query a table to file result as with header the results into from
src: https://www.postgresql.org/docs/current/app-psql.html | \copy
says: \copy writes on your machine, COPY on the server; everything on one line.
```bash
psql -d mydb -c "\copy (SELECT id, email FROM users ORDER BY id) TO 'users.csv' WITH (FORMAT csv, HEADER)"
```
pg: 1
test: createdb mydb; psql -qd mydb -c "create table users(id int, email text); insert into users values (1,'a')"
SNIPPET
grep -qx '1,a' users.csv; dropdb mydb

## pg-count | postgres | Count rows
must: count rows/number/records postgres/postgresql/sql
also: in a table of the all by group for each tables value fast estimate how many
src: https://www.postgresql.org/docs/current/sql-expressions.html | FILTER
says: count(*) reads the whole table; the estimate is there at once.
```sql
SELECT count(*) AS all_rows, count(*) FILTER (WHERE paid) AS paid FROM orders;
SELECT reltuples::bigint AS about FROM pg_class WHERE oid = 'orders'::regclass;
```
test: CREATE TABLE orders(paid bool);
SNIPPET

## pg-transaction | postgres | Do several changes together or not at all
must: transaction/transactions/rollback/commit/begin postgres/postgresql/sql
also: use a start in with example multiple statements and savepoint how
src: https://www.postgresql.org/docs/current/tutorial-transactions.html | COMMIT
says: After an error inside, only ROLLBACK is possible.
```sql
BEGIN;
UPDATE accounts SET balance = balance - 100 WHERE id = 1;
UPDATE accounts SET balance = balance + 100 WHERE id = 2;
COMMIT;            -- or ROLLBACK;
```
test: CREATE TABLE accounts(id int, balance int);
SNIPPET

## css-hover | css | Change something under the pointer
must: hover css
also: change color on of a the button background link effect when in transition add text bold underline scale make
src: https://developer.mozilla.org/en-US/docs/Web/CSS/:hover | :hover
says: The keyboard deserves the same sign, so name focus-visible too.
```css
.button { transition: background .15s; }
.button:hover, .button:focus-visible { background: #0b5; }
```

## css-text-center | css | Align text
must: text center/centre/align/alignment css
not: vertical vertically div
also: horizontally in a how to right left justify the
src: https://developer.mozilla.org/en-US/docs/Web/CSS/text-align | text-align
says: It stands at the box around the text, not at the text itself.
```css
h1 { text-align: center; text-wrap: balance; }
```

## ai-openai-embeddings | openai | Make embeddings with the OpenAI Python SDK
must: embedding/embeddings openai
also: python create with the api text get for sdk a use of
src: https://developers.openai.com/api/docs/guides/embeddings | embeddings.create
says: Send many texts in one call; the answers come in the same order.
```python
from openai import OpenAI

client = OpenAI()
r = client.embeddings.create(model="<embedding model>", input=["first text", "second text"])
vectors = [d.embedding for d in r.data]
```

## ai-anthropic-count | anthropic | Count the tokens of a request to Claude
must: count/token/tokens token/tokens anthropic/claude
not: limit limits price pricing max
also: python with sdk api of a prompt the message before sending how many in
src: https://platform.claude.com/docs/en/build-with-claude/token-counting | count_tokens
says: Free, and it takes the same fields as the request itself.
```python
import anthropic

client = anthropic.Anthropic()
n = client.messages.count_tokens(model="<model>", messages=[{"role": "user", "content": "Hello"}])
print(n.input_tokens)
```

## ai-anthropic-cache | anthropic | Cache a long prompt with Claude
must: cache/caching anthropic/claude
also: prompt a long the python sdk api use with system
src: https://platform.claude.com/docs/en/build-with-claude/prompt-caching | cache_control
says: Everything up to the mark is kept for five minutes; one changed letter before it and it is read anew.
```python
r = client.messages.create(
    model="<model>", max_tokens=1024,
    system=[{"type": "text", "text": long_text, "cache_control": {"type": "ephemeral"}}],
    messages=[{"role": "user", "content": "Summarise chapter 2."}])
print(r.usage.cache_creation_input_tokens, r.usage.cache_read_input_tokens)
```
