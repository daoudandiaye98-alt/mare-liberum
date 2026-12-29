## py-list-to-string | python | Turn a list into a string and back
must: convert/join/turn/concatenate/list list/string string/text python
also: a to into and back separated by comma elements items of strings
src: https://docs.python.org/3/library/stdtypes.html | join
says: join wants strings, so turn numbers into text first.
```python
text = ", ".join(str(x) for x in items)
back = text.split(", ")
```
test: items=[1,"a"]
SNIPPET
assert text=="1, a" and back==["1","a"]

## py-path-parts | python | Take a file path apart
must: filename/extension/basename/name/stem path/extension/filename python
also: get the from a without file of directory folder and
src: https://docs.python.org/3/library/pathlib.html | .stem
says: pathlib knows the parts by name, on Windows too.
```python
from pathlib import Path

p = Path("/srv/data/report.tar.gz")
p.name      # report.tar.gz
p.stem      # report.tar
p.suffix    # .gz
p.parent    # /srv/data
```
test: SNIPPET
assert (p.name,p.stem,p.suffix,str(p.parent))==("report.tar.gz","report.tar",".gz","/srv/data")

## py-list-empty | python | Check whether a list is empty
must: check/test/know/if/whether list empty python
also: a is an whether if
src: https://docs.python.org/3/library/stdtypes.html | len(
says: An empty list counts as false; None does too, so ask for it apart if it matters.
```python
if not items:
    print("nothing in it")
```
test: items=[]
SNIPPET

## py-string-reverse | python | Turn a string or a list round
must: reverse string/list/text python
also: a or in order the
src: https://docs.python.org/3/library/functions.html | reversed
says: The slice makes a new one; .reverse() turns a list round in place.
```python
back = text[::-1]
items_back = items[::-1]
```
test: text="abc"; items=[1,2]
SNIPPET
assert back=="cba" and items_back==[2,1]

## py-json-string | python | Turn a JSON string into a dictionary and back
must: json string/text/str python
not: file
also: convert parse to into dictionary dict object and back from turn load a
src: https://docs.python.org/3/library/json.html | json.loads
says: loads reads from text, dumps writes to text; the s stands for string.
```python
import json

data = json.loads('{"a": 1}')
text = json.dumps(data, ensure_ascii=False)
```
test: SNIPPET
assert data=={"a":1} and text=='{"a": 1}'

## py-get-headers | python | Send headers and parameters with requests
must: header/headers/parameters/params/authorization/token/auth requests/request/get python/requests
also: get send with add custom bearer query http pass a call api and
src: https://requests.readthedocs.io/en/latest/user/quickstart/ | headers
says: params are escaped for you; a token goes into the header, never into the address.
```python
import os, requests

r = requests.get("https://api.example.com/items",
                 params={"page": 2, "q": "köln & bonn"},
                 headers={"Authorization": f"Bearer {os.environ['API_TOKEN']}"}, timeout=10)
```
serve: 1
test: import os; os.environ["API_TOKEN"]="t"
SNIPPET
assert r.request.headers["Authorization"]=="Bearer t" and "q=k%C3%B6ln+%26+bonn" in r.url

## py-excel-sheets | python | Read all sheets of an Excel file
must: excel/xlsx sheet/sheets pandas/python
also: read file with multiple all the of load every several
src: https://pandas.pydata.org/docs/reference/api/pandas.read_excel.html | sheet_name
says: sheet_name=None gives a dictionary: name of the sheet, its DataFrame.
```python
import pandas as pd

sheets = pd.read_excel("book.xlsx", sheet_name=None)
all_rows = pd.concat(sheets, names=["sheet"]).reset_index(level=0)
```
test: import pandas as pd
with pd.ExcelWriter("book.xlsx") as w:
    pd.DataFrame({"a":[1]}).to_excel(w, sheet_name="x", index=False); pd.DataFrame({"a":[2]}).to_excel(w, sheet_name="y", index=False)
SNIPPET
assert list(sheets)==["x","y"] and all_rows["sheet"].tolist()==["x","y"]

## py-df-datetime | python | Turn a column into dates in pandas
must: datetime/date/dates pandas/dataframe column/convert/parse
also: convert column to string a in the into data frame format
src: https://pandas.pydata.org/docs/reference/api/pandas.to_datetime.html | to_datetime
says: Name the format, else 03.04. is guessed; errors="coerce" makes what is no date empty.
```python
df["day"] = pd.to_datetime(df["day"], format="%d.%m.%Y", errors="coerce")
df["month"] = df["day"].dt.to_period("M")
```
test: import pandas as pd
df = pd.DataFrame({"day":["28.12.2026","x"]})
SNIPPET
assert df["day"][0].month==12 and df["day"].isna()[1]

## py-async-sleep | python | Wait in async code
must: async/asyncio sleep/wait/delay python/asyncio
also: in a coroutine without blocking await seconds
src: https://docs.python.org/3/library/asyncio-task.html | asyncio.sleep
says: time.sleep would stop everything else too.
```python
import asyncio

async def main():
    await asyncio.sleep(0.5)

asyncio.run(main())
```
test: SNIPPET

## py-pip-github | python | Install a package from GitHub with pip
must: install pip/python github/git
also: a package from with branch private repo repository directly
src: https://pip.pypa.io/en/stable/topics/vcs-support/ | git+https
says: After the @ stands a branch, a tag or a commit; a commit is the only one that cannot change.
```bash
python -m pip install "git+https://github.com/owner/repo.git@v1.2.0"
```

## py-list-to-file | python | Write a list to a file, one item per line
must: write/save/store list file python
also: a to text one item per line items lines of strings in
src: https://docs.python.org/3/library/pathlib.html | write_text
says: The last line gets its line break as well.
```python
from pathlib import Path

Path("out.txt").write_text("".join(f"{x}\n" for x in items), encoding="utf-8")
```
test: items=[1,2]
SNIPPET
assert open("out.txt").read()=="1\n2\n"

## py-class | python | Write a class
must: class/classes write/create/define/make python
also: a with an init constructor and method simple in
src: https://docs.python.org/3/tutorial/classes.html | __init__
says: What belongs to one object is set in __init__ through self.
```python
class Account:
    def __init__(self, owner, balance=0):
        self.owner = owner
        self.balance = balance

    def pay_in(self, amount):
        self.balance += amount
        return self.balance

    def __repr__(self):
        return f"Account({self.owner!r}, {self.balance})"
```
test: SNIPPET
assert Account("a").pay_in(3)==3

## py-comprehension | python | Write a list comprehension with a condition
must: comprehension/comprehensions
also: list python a with if else condition dictionary dict write filter
src: https://docs.python.org/3/tutorial/datastructures.html | comprehension
alone: 1
says: if at the end leaves items out; if else in front chooses a value for each.
```python
even = [x for x in numbers if x % 2 == 0]
sign = ["+" if x >= 0 else "-" for x in numbers]
squares = {x: x * x for x in numbers}
```
test: numbers=[1,-2]
SNIPPET
assert even==[-2] and sign==["+","-"] and squares=={1:1,-2:4}

## py-enumerate | python | Loop with an index
must: loop/iterate/for/enumerate index/enumerate/counter python
also: with an over a list access the in and value for
src: https://docs.python.org/3/library/functions.html | enumerate
says: start= where the counting begins; zip walks through two lists at once.
```python
for i, name in enumerate(names, start=1):
    print(i, name)

for name, age in zip(names, ages, strict=True):
    print(name, age)
```
test: names=["a"]; ages=[1]
SNIPPET

## py-df-types | python | Look at a new DataFrame
must: inspect/describe/explore/show/overview/look/info/shape/size/types pandas/dataframe
also: a data frame columns types of column the first rows missing summary get at new count
src: https://pandas.pydata.org/docs/user_guide/basics.html | dtypes
says: Four lines before anything else: size, types, gaps, first rows.
```python
print(df.shape)
print(df.dtypes)
print(df.isna().sum())
print(df.head())
```
test: import pandas as pd
df = pd.DataFrame({"a":[1]})
SNIPPET

## js-uppercase | javascript | Change a string to capitals
must: uppercase/lowercase/capitalize/capital/toupper javascript/js/typescript
also: convert a string to first letter the in text make letters
src: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/toUpperCase | toUpperCase
says: For the first letter only, take it apart and join it again.
```js
const loud = text.toUpperCase();
const first = text.charAt(0).toUpperCase() + text.slice(1);
```
test: const text = "ada";
SNIPPET
assert.deepEqual([loud, first], ["ADA", "Ada"]);

## js-last | javascript | Get the last item of an array
must: last array javascript/js/typescript
also: get the element item of an n items in value
src: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/at | at(
says: at() counts from the end with a minus; undefined when the array is empty.
```js
const last = items.at(-1);
const lastThree = items.slice(-3);
```
test: const items = [1, 2, 3, 4];
SNIPPET
assert.deepEqual([last, lastThree], [4, [2, 3, 4]]);

## js-array-includes | javascript | Check whether an array holds a value
must: check/contains/includes/if/whether/find array javascript/js/typescript
also: an a value contain exists in item element object is the
src: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/includes | includes
says: includes for plain values, some with a rule for objects.
```js
const has = items.includes("b");
const known = users.some((u) => u.id === 7);
```
test: const items = ["b"], users = [{ id: 7 }];
SNIPPET
assert.ok(has && known);

## js-array-merge | javascript | Join two arrays
must: merge/combine/concatenate/join/concat arrays javascript/js/typescript
also: two into one without duplicates and
src: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Spread_syntax | concat
says: A Set around it takes the doubles out.
```js
const all = [...a, ...b];
const distinct = [...new Set([...a, ...b])];
```
test: const a = [1, 2], b = [2, 3];
SNIPPET
assert.deepEqual([all, distinct], [[1, 2, 2, 3], [1, 2, 3]]);

## js-object-merge | javascript | Join two objects
must: merge/combine/join/concatenate objects javascript/js/typescript
not: array arrays
also: two into one properties and deep shallow
src: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Spread_syntax | spread
says: The right one wins; it goes one level deep, an object inside is replaced and not joined.
```js
const settings = { ...defaults, ...own };
```
test: const defaults = { a: 1, b: 1 }, own = { b: 2 };
SNIPPET
assert.deepEqual(settings, { a: 1, b: 2 });

## js-number-format | javascript | Write numbers and money the way people read them
must: format/thousands/thousand/currency/money/decimals/separator number/numbers/currency/money/separator javascript/js/typescript
also: with a as to two places separators comma price decimal euro string
src: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/NumberFormat | currency
says: Name the language, else it comes from the machine; toFixed gives text, not a number.
```js
const n = new Intl.NumberFormat("en-US").format(1234567.891);                                   // 1,234,567.891
const eur = new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" }).format(9.5);   // 9,50 €
const two = (3.14159).toFixed(2);                                                               // "3.14"
```
test: SNIPPET
assert.equal(n, "1,234,567.891"); assert.match(eur, /^9,50\s€$/); assert.equal(two, "3.14");

## js-random-string | javascript | Make a random string that nobody can guess
must: random/secure/token string/token/password/id javascript/js/node/typescript
also: generate a create unique in of characters length letters
src: https://developer.mozilla.org/en-US/docs/Web/API/Crypto/getRandomValues | getRandomValues
says: From the generator made for secrets, not from Math.random.
```js
const bytes = crypto.getRandomValues(new Uint8Array(16));
const token = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
```
test: SNIPPET
assert.equal(token.length, 32);

## js-date-add | javascript | Add days to a date
must: add/subtract/plus/tomorrow/yesterday date/day/days javascript/js/typescript
also: days to a day the month months from get n
src: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date/setDate | setDate
says: setDate goes over the end of the month by itself; copy the date first, it changes in place.
```js
const later = new Date(date);
later.setDate(later.getDate() + 7);
```
test: const date = new Date(2026, 11, 28);
SNIPPET
assert.equal(later.getMonth(), 0); assert.equal(date.getMonth(), 11);

## js-redirect | javascript | Send the browser to another page
must: redirect/navigate/go page/url/site javascript/js/browser
also: to another a the in website new
src: https://developer.mozilla.org/en-US/docs/Web/API/Location/assign | assign
says: assign keeps the way back, replace does not.
```js
location.assign("/welcome");
location.replace("/login");      // the back button does not return here
```

## js-dom-click | javascript | Do something when a button is clicked
must: click/clicked/event/listener/addeventlistener/onclick button/element/listener/addeventlistener/click javascript/js
also: add an a to on handler do when is event in the
src: https://developer.mozilla.org/en-US/docs/Web/API/EventTarget/addEventListener | addEventListener
says: One listener on the parent also hears buttons that come later.
```js
document.querySelector("#save").addEventListener("click", (e) => {
  e.preventDefault();
  save();
});
```

## js-localstorage | javascript | Keep data in the browser
must: localstorage/browser/local save/store/keep/get/read/use/set/localstorage javascript/js/browser/localstorage
also: data object in the and storage an a json how from
src: https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage | localStorage
says: It holds text only and can be switched off, so catch the error; never put a token there.
```js
localStorage.setItem("cart", JSON.stringify(cart));
const saved = JSON.parse(localStorage.getItem("cart") ?? "[]");
```

## js-map-filter | javascript | Change, filter and add up an array
must: map/filter/reduce/sum array/map/filter/reduce javascript/js/typescript
also: an a the and use of numbers objects by property values in total
src: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/reduce | reduce
says: Give reduce its start value, without it an empty array is an error.
```js
const names = people.map((p) => p.name);
const adults = people.filter((p) => p.age >= 18);
const sum = people.reduce((n, p) => n + p.age, 0);
```
test: const people = [{ name: "a", age: 20 }, { name: "b", age: 5 }];
SNIPPET
assert.deepEqual([names, adults.length, sum], [["a", "b"], 1, 25]);

## js-try | javascript | Catch errors of async code
must: catch/handle/try error/errors/exception/exceptions/catch javascript/js/typescript/node
also: async await with in and promise try block promises
src: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/try...catch | finally
says: Only what is awaited inside the block is caught there.
```js
try {
  const data = await load();
  use(data);
} catch (e) {
  console.error("load failed:", e.message);
} finally {
  done();
}
```
test: const load = async () => { throw new Error("x"); }, use = () => {}, done = () => {};
SNIPPET

## js-npm-init | javascript | Start a Node.js project and add packages
must: init/start/create/setup/new/initialize node/npm/node.js project/package.json
also: a project package set up with and new nodejs
src: https://docs.npmjs.com/cli/v11/commands/npm-init/ | npm init
says: type=module lets you write import; ci installs exactly what the lock file says.
```bash
npm init -y
npm pkg set type=module
npm install express
npm install --save-dev typescript
```

## git-show | git | See what a commit changed
must: show/see/view/what change/changes/changed/diff/commit commit git
also: in last a the what changes files of latest did
src: https://git-scm.com/docs/git-show | git show
says: Without a name it is the last commit; --stat shows only the files.
```bash
git show
git show --stat <commit>
git diff                    # not yet staged; --cached for what is staged
```

## git-clean | git | Delete untracked files
must: remove/delete/clean/discard untracked git
also: files file all the and folders directories from repo local
src: https://git-scm.com/docs/git-clean | git clean
says: git never knew these files, so they do not come back; -n only shows them.
```bash
git clean -nd       # shows what would go
git clean -fd       # deletes files and folders
```
test: repo; echo x > neu
SNIPPET
test ! -f neu

## git-branches | git | See all branches
must: list/show/see/view/all branch/branches git
not: delete remove rename merge
also: all the remote local and in
src: https://git-scm.com/docs/git-branch | --all
says: -vv also says which branch of the server each one follows.
```bash
git branch --all
git branch -vv
```
test: repo
SNIPPET

## git-merge | git | Merge a branch into main
must: merge branch/main/master git
not: undo abort revert conflict pr request
also: a into to the another feature with from two branches
src: https://git-scm.com/docs/git-merge | git merge
says: Stand on the branch that takes in; --no-ff keeps a visible merge.
```bash
git switch main
git pull
git merge --no-ff feature
```
test: repo; git checkout -qb feature; echo n > n; git add .; git commit -qm n; sed -i '/git pull/d' x.sh; sed -i 's/--no-ff/--no-ff --no-edit/' x.sh
SNIPPET
test -f n

## git-new-branch | git | Make a branch and push it
must: create/make/new/start branch git
not: delete move commits
also: a new and switch to it push from the remote upstream set
src: https://git-scm.com/docs/git-switch | --create
says: -u ties it to the server, afterwards git push alone is enough.
```bash
git switch -c feature
git push -u origin feature
```
test: repo; origin
SNIPPET
git ls-remote --heads origin | grep -q feature

## git-push-branch | git | Push a branch to the server
must: push branch git
not: delete force tag create
also: a new local to remote the origin upstream set first time
src: https://git-scm.com/docs/git-push | --set-upstream
says: -u is needed once per branch.
```bash
git push -u origin HEAD
```
test: repo; origin
SNIPPET

## git-undo-merge | git | Undo a merge
must: undo/revert/abort/cancel/reverse merge git
also: a last commit the pushed in that not
src: https://git-scm.com/docs/git-revert | --mainline
says: Pushed already: revert with -m 1. Only here: reset to where main stood before.
```bash
git merge --abort                   # while there are still conflicts
git reset --hard ORIG_HEAD          # just merged, not pushed
git revert -m 1 <merge-commit>      # pushed already
```

## git-stash-file | git | Stash only one file
must: stash file/files/specific/single/one git
not: untracked
also: only a one single specific certain some just
src: https://git-scm.com/docs/git-stash | pathspec
says: After the two dashes stand the files; everything else stays as it is.
```bash
git stash push -m "only this" -- path/to/file
```
test: repo; mkdir -p path/to; echo 1 > path/to/file; git add .; git commit -qm p; echo 2 > path/to/file; echo 9 > a
SNIPPET
grep -qx 1 path/to/file; grep -qx 9 a

## git-tag-delete | git | Delete a tag, here and on the server
must: delete/remove tag/tags git
also: a remote local from and the
src: https://git-scm.com/docs/git-tag | --delete
says: Who has fetched it keeps it.
```bash
git tag -d v1.2.0
git push origin --delete v1.2.0
```
test: repo; origin; git tag v1.2.0; git push -q origin v1.2.0
SNIPPET
! git ls-remote --tags origin | grep -q v1.2.0

## git-search | git | Search the history
must: find/search/grep commit/commits/history/log git
not: deleted lost
also: by message a in for text code that changed author with the containing
src: https://git-scm.com/docs/git-log | --grep
says: --grep looks into the messages, -S finds the commits that brought or removed a piece of code.
```bash
git log --oneline --grep="invoice"
git log --oneline -S"calculateTax"
git log --oneline --author="Ada" --since="2 weeks ago"
```
test: repo
SNIPPET

## git-log | git | Read the history in short
must: log/history show/see/view/log/one/line/graph/pretty git
not: file delete remove
also: commit commits the in one line graph oneline pretty as with of
src: https://git-scm.com/docs/git-log | --oneline
says: One line for each commit, with the branches drawn beside.
```bash
git log --oneline --graph --all -20
```
test: repo
SNIPPET

## docker-rm | docker | Remove a container
must: remove/delete/rm container/containers docker
not: all image images volume
also: a stopped running specific single the
src: https://docs.docker.com/reference/cli/docker/container/rm/ | --force
says: -f also ends it when it runs; --rm at docker run takes it away by itself.
```bash
docker rm -f <container>
```

## docker-restart | docker | Restart a container, by hand or by itself
must: restart/start/reboot docker/container
not: compose keeps why loop
also: a the container containers automatically always after on policy boot stopped existing
src: https://docs.docker.com/engine/containers/start-containers-automatically/ | unless-stopped
says: unless-stopped brings it back after a crash and after a restart of the machine.
```bash
docker restart <container>
docker update --restart unless-stopped <container>
```

## docker-no-cache | docker | Build an image anew, without the cache
must: cache/no-cache/rebuild docker
not: npm pip mount
also: build without an image from scratch force the no completely using
src: https://docs.docker.com/reference/cli/docker/buildx/build/ | --no-cache
says: --pull also fetches the newest base image.
```bash
docker build --no-cache --pull -t myapp .
```

## docker-push | docker | Push an image to a registry
must: push docker/image registry/hub/image/ghcr
also: an to the docker hub a private github and
src: https://docs.docker.com/reference/cli/docker/image/push/ | push
says: The name of the image says where it goes.
```bash
docker login ghcr.io
docker tag myapp ghcr.io/owner/myapp:1.0
docker push ghcr.io/owner/myapp:1.0
```

## docker-healthcheck | docker | Let Docker check whether a service is well
must: healthcheck/health docker/compose/container
also: add a check to in dockerfile compose service depends on wait for
src: https://docs.docker.com/reference/compose-file/services/ | healthcheck
says: The program that asks has to be inside the image; depends_on can wait for it.
```yaml
services:
  web:
    image: myapp
    healthcheck:
      test: ["CMD", "wget", "-qO-", "http://127.0.0.1:3000/health"]
      interval: 30s
      timeout: 5s
      retries: 3
      start_period: 20s
  worker:
    image: myworker
    depends_on:
      web:
        condition: service_healthy
```

## gha-pull-request | github actions | Run a workflow for pull requests
must: pull/pr/pull_request/prs github/workflow actions/action/workflow
also: run on request requests a when trigger for every push and is opened
src: https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows | pull_request
says: From a fork it runs without your secrets; pull_request_target has them and is dangerous with foreign code.
```yaml
on:
  pull_request:
    branches: [main]
  push:
    branches: [main]
```

## gha-checkout-other | github actions | Check out another repository in a workflow
must: checkout/clone another/other/second/private/different repository/repo github/actions/workflow
also: a in actions workflow github the from action
src: https://github.com/actions/checkout/blob/main/README.md | repository
says: The token of the run sees only its own repository; for a private one use a key or a fine-grained token.
```yaml
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: actions/checkout@v7
        with:
          repository: owner/other-repo
          path: other
          token: ${{ secrets.OTHER_REPO_TOKEN }}
```

## sh-empty | shell | Check whether a variable is empty
must: empty/unset/set/blank/null variable/string/argument bash/shell/script
also: check if a is or whether not in test the
src: https://man7.org/linux/man-pages/man1/test.1.html | length of STRING is zero
says: The second line gives a value instead, the third stops the script with a message.
```bash
if [[ -z "${NAME:-}" ]]; then echo "empty"; fi
port="${PORT:-3000}"
: "${API_KEY:?has to be set}"
```
test: export API_KEY=x
SNIPPET | grep -qx empty

## sh-read-lines | shell | Read a file line by line in Bash
must: read/loop/iterate/process line/lines file/bash bash/shell/script/linux
also: a by over through each in every of the
src: https://man7.org/linux/man-pages/man1/bash.1.html | read
says: IFS= keeps the blanks at the edges, -r keeps the backslashes.
```bash
while IFS= read -r line; do
  echo "> $line"
done < file.txt
```
test: printf ' a\\n\nb\n' > file.txt
SNIPPET | head -1 | grep -qxF '>  a\n'

## sh-script-dir | shell | Get the folder a script stands in
must: directory/dir/folder/path/location script bash/shell/script
also: get the of a where current stands is own in
src: https://man7.org/linux/man-pages/man1/bash.1.html | BASH_SOURCE
says: It holds wherever the script is called from.
```bash
here="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
echo "$here"
```
test: SNIPPET | grep -qx "$(pwd)"

## sh-find-name | shell | Find a file by its name
must: find/search/locate file/files name/named/search/locate linux/bash/shell/terminal/mac
not: text containing largest large exclude
also: a by its the in all with directory recursively search
src: https://man7.org/linux/man-pages/man1/find.1.html | -iname
says: -iname does not mind capitals; the quotes keep the shell from filling in the star.
```bash
find /srv -iname '*report*' 2>/dev/null
```

## sh-memory | shell | See how much memory is free
must: memory/ram usage/use/free/check/much/available/used linux/bash/shell/ubuntu
not: python java node docker
also: check the how much is process processes by top
src: https://man7.org/linux/man-pages/man1/free.1.html | available
says: Look at available, not at free: Linux uses empty memory as a cache.
```bash
free -h
ps aux --sort=-%mem | head -n 6      # who takes the most
```

## sh-users | shell | List the users of a machine
must: list/show/see/all user/users linux/ubuntu/debian
also: all the of a on system in get
src: https://man7.org/linux/man-pages/man1/getent.1.html | passwd
says: People begin at number 1000, below are services.
```bash
getent passwd | awk -F: '$3 >= 1000 && $3 < 65000 {print $1}'
who                                   # who is logged in now
```

## sh-chown | shell | Change the owner of files
must: owner/ownership/chown change/chown/set linux/bash/shell/file/files/folder/directory
also: of a folder directory recursively and group the all in to user permissions
src: https://man7.org/linux/man-pages/man1/chown.1.html | --recursive
says: User, colon, group; -R goes down through everything.
```bash
sudo chown -R me:www-data /srv/site
```

## sh-awk-column | shell | Take one column out of text
must: column/field awk/cut/text/file/csv/print/extract/output bash/shell/linux/awk
also: extract print get a the first second from of a out one specific nth with
src: https://man7.org/linux/man-pages/man1/cut.1.html | --fields
alone: 1
says: awk takes any run of blanks as the border, cut exactly the sign you name.
```bash
awk '{print $2}' file.txt
cut -d, -f2 data.csv
```
test: echo 'a  b' > file.txt; echo '1,2' > data.csv
SNIPPET | tr '\n' ' ' | grep -qx 'b 2 '

## sh-sort-unique | shell | Sort lines and count the doubles
must: sort/unique/uniq/duplicate/duplicates line/lines/file/text bash/shell/linux
also: remove from a the and unique duplicates occurrences in of by most frequent count count
src: https://man7.org/linux/man-pages/man1/uniq.1.html | --count
says: uniq sees only neighbours, so sort comes first.
```bash
sort -u file.txt                                  # each line once
sort file.txt | uniq -c | sort -rn | head         # the most frequent first
```
test: printf 'b\na\nb\n' > file.txt
SNIPPET | tail -2 | head -1 | grep -q '2 b'

## pg-create-table | postgres | Create a table with a key that counts up
must: create/make table postgres/postgresql/sql
not: index view copy from
also: a with auto increment id primary key serial identity auto-increment autoincrement the simple new
src: https://www.postgresql.org/docs/current/sql-createtable.html | GENERATED
says: identity is the standard form of serial; timestamptz keeps the moment, not only what the clock said.
```sql
CREATE TABLE IF NOT EXISTS users (
  id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  email      text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);
```
test: SNIPPET
INSERT INTO users(email) VALUES ('a'); SELECT 1/(count(*)) FROM users WHERE id=1;

## pg-foreign-key | postgres | Add a foreign key
must: foreign/reference/references key/constraint/references postgres/postgresql/sql
also: a add to an existing table create with on delete cascade
src: https://www.postgresql.org/docs/current/sql-altertable.html | REFERENCES
says: PostgreSQL makes no index for it by itself, and without one deleting is slow.
```sql
ALTER TABLE orders ADD CONSTRAINT orders_user_fk
  FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE;
CREATE INDEX ON orders (user_id);
```
test: CREATE TABLE users(id int PRIMARY KEY); CREATE TABLE orders(user_id int);
SNIPPET

## pg-truncate | postgres | Empty a table
must: empty/truncate/clear/delete table/rows postgres/postgresql/sql
not: duplicate duplicates where column
also: all rows from a the data and reset sequence in of
src: https://www.postgresql.org/docs/current/sql-truncate.html | RESTART IDENTITY
says: Every row is gone; RESTART IDENTITY begins the ids at 1 again, CASCADE empties the tables that point here too.
```sql
TRUNCATE users RESTART IDENTITY;
```
test: CREATE TABLE users(id int); INSERT INTO users VALUES (1);
SNIPPET
SELECT 1/(CASE WHEN count(*)=0 THEN 1 ELSE 0 END) FROM users;

## pg-now | postgres | Work with the current time
must: current/now/today/last timestamp/date/time/days/day postgres/postgresql/sql
not: per each group
also: get rows from the last 7 days in and select n interval where
src: https://www.postgresql.org/docs/current/functions-datetime.html | now()
says: now() is the start of the transaction; an index on created_at is used only when the column stands alone.
```sql
SELECT now(), current_date, now() AT TIME ZONE 'Europe/Berlin';
SELECT * FROM orders WHERE created_at >= now() - interval '7 days';
```
test: CREATE TABLE orders(created_at timestamptz);
SNIPPET

## pg-find-duplicates | postgres | Find duplicate rows
must: find/show/list/check/select duplicate/duplicates/dupes postgres/postgresql/sql
not: delete remove
also: rows row values in a table the for column by
src: https://www.postgresql.org/docs/current/queries-table-expressions.html | HAVING
says: Group by what should be there once and keep the groups with more than one.
```sql
SELECT email, count(*) FROM users GROUP BY email HAVING count(*) > 1 ORDER BY 2 DESC;
```
test: CREATE TABLE users(email text); INSERT INTO users VALUES ('a'),('a');
SNIPPET

## pg-join | postgres | Join tables
must: join tables/table/two/three/multiple/left/inner postgres/postgresql/sql
also: two three multiple left inner outer and the in how on with
src: https://www.postgresql.org/docs/current/queries-table-expressions.html | LEFT
says: JOIN keeps rows with a partner, LEFT JOIN keeps every row of the first table.
```sql
SELECT u.email, o.id AS order_id, p.name
FROM users u
JOIN orders o ON o.user_id = u.id
LEFT JOIN products p ON p.id = o.product_id;
```
test: CREATE TABLE users(id int, email text); CREATE TABLE orders(id int, user_id int, product_id int); CREATE TABLE products(id int, name text);
SNIPPET

## css-image | css | Let an image shrink with the page
must: image/images/img responsive/scale/fit/resize css
also: make an a in to with the its container
src: https://developer.mozilla.org/en-US/docs/Web/CSS/object-fit | object-fit
says: Keep width and height in the HTML, so nothing jumps while it loads.
```css
img { max-width: 100%; height: auto; }
.tile img { width: 100%; aspect-ratio: 4 / 3; object-fit: cover; }
```

## css-sticky | css | Keep a header at the top
must: sticky/fixed css/header/navbar/nav
not: footer bottom
also: a header at the top make navbar in position with
src: https://developer.mozilla.org/en-US/docs/Web/CSS/position | sticky
says: sticky needs top, and no parent with overflow hidden.
```css
header { position: sticky; top: 0; z-index: 10; background: var(--bg, #fff); }
html { scroll-padding-top: 5rem; }     /* so a jump does not end under it */
```

## css-grid | css | A grid that fills itself
must: grid/columns css
also: responsive a with layout in without media queries auto columns three cards make
src: https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_grid_layout/Basic_concepts_of_grid_layout | grid-template-columns
says: As many columns as fit, none narrower than 16rem, no media query needed.
```css
.cards { display: grid; gap: 1rem; grid-template-columns: repeat(auto-fit, minmax(min(16rem, 100%), 1fr)); }
```
