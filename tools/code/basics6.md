## py-most-common | python | Find the most common items of a list
must: common/frequent/often/frequently/mode python
not: words text pandas letter character error errors
also: find get the most element elements item items value values in a list occurring n
src: https://docs.python.org/3/library/collections.html | most_common
says: Of items that are equally frequent the one met first comes first.
```python
from collections import Counter

top, times = Counter(["a", "b", "a", "c"]).most_common(1)[0]      # ("a", 2); most_common(3) gives three
```
test: SNIPPET
assert (top, times) == ("a", 2)

## py-spaces | python | Turn many spaces into one
must: space/spaces/whitespace/whitespaces/blanks multiple/many/several/double/extra/duplicate/collapse/normalize python
not: pandas tabs leading trailing indent split
also: replace remove with one a single in string text the between words from
src: https://docs.python.org/3/library/stdtypes.html | str.split
says: split without an argument cuts at any white space and drops the ends; the second form keeps line breaks.
```python
import re

text = "  one   two \n three  "
one_line = " ".join(text.split())               # "one two three"
lines_kept = re.sub(r"[ \t]+", " ", text)
```
test: SNIPPET
assert one_line == "one two three" and "\n" in lines_kept and "  " not in lines_kept

## py-default-args | python | A function with default arguments
must: default/optional/keyword argument/arguments/parameter/parameters/value/values/args python
not: argparse click environment env dictionary dict dataclass fastapi command django
also: function functions a with define def set use using
src: https://docs.python.org/3/tutorial/controlflow.html | Default Argument Values
says: Never take a list or a dictionary as default, all calls would share it: take None and make it inside.
```python
def greet(name, greeting="Hello", tags=None):
    tags = tags or []
    return f"{greeting} {name}" + "".join(f" #{t}" for t in tags)

greet("Ada")
greet("Ada", tags=["new"])
```
test: SNIPPET
assert greet("Ada") == "Hello Ada" and greet("Ada", tags=["new"]) == "Hello Ada #new"

## py-last-line | python | Read the last lines of a file
must: last/end/tail line/lines file/log/text python
not: remove delete add append csv first
also: read get the of a n few from in
src: https://docs.python.org/3/library/collections.html | deque
says: The file is read once from front to back, but only the last ten lines stay in memory.
```python
from collections import deque

with open("app.log", encoding="utf-8") as f:
    last_ten = [line.rstrip("\n") for line in deque(f, maxlen=10)]
last = last_ten[-1] if last_ten else ""
```
test: open("app.log", "w").write("".join(f"line {i}\n" for i in range(50)))
SNIPPET
assert last == "line 49" and len(last_ten) == 10

## py-csv-json | python | Turn CSV into JSON, and back
must: csv json convert/to/into/turn/transform python/pandas
not: nested excel xml api
also: a file from the with and in to into
src: https://docs.python.org/3/library/csv.html | DictReader
says: A CSV file knows only text, so numbers stay text until int or float turns them.
```python
import csv
import json

with open("in.csv", newline="", encoding="utf-8") as f:
    rows = list(csv.DictReader(f))
with open("out.json", "w", encoding="utf-8") as f:
    json.dump(rows, f, ensure_ascii=False, indent=2)

with open("back.csv", "w", newline="", encoding="utf-8") as f:
    w = csv.DictWriter(f, fieldnames=rows[0].keys())
    w.writeheader()
    w.writerows(rows)
```
test: open("in.csv", "w").write("name,age\nAda,36\n")
SNIPPET
assert json.load(open("out.json")) == [{"name": "Ada", "age": "36"}] and open("back.csv").read().split() == ["name,age", "Ada,36"]

## py-df-select | python | Pick columns out of a pandas DataFrame
must: select/get/choose/pick/extract column/columns pandas/dataframe
not: drop rename sort row rows unique value values where add
also: multiple several two specific a from by name names the of certain only python
src: https://pandas.pydata.org/docs/user_guide/indexing.html | loc
says: Two pairs of brackets give a DataFrame, one pair a single column (a Series).
```python
import pandas as pd

df = pd.DataFrame({"name": ["Ada"], "age": [36], "city": ["Bonn"]})
two = df[["name", "city"]]
named = df.loc[:, df.columns.str.startswith("c")]
numbers = df.select_dtypes("number")
```
test: SNIPPET
assert list(two) == ["name", "city"] and list(named) == ["city"] and list(numbers) == ["age"]

## py-value-counts | python | Count how often each value occurs in a column
must: count/frequency/occurrences/value_counts/often value/values/unique/distinct/occurrences/frequency pandas/dataframe
not: nan null missing group
also: in a column of the each how python get number unique distinct per
src: https://pandas.pydata.org/docs/reference/api/pandas.Series.value_counts.html | value_counts
says: Empty cells are left out unless dropna=False says otherwise.
```python
import pandas as pd

df = pd.DataFrame({"city": ["Bonn", "Kiel", "Bonn"]})
counts = df["city"].value_counts()                      # normalize=True gives shares
different = df["city"].nunique()
```
test: SNIPPET
assert counts["Bonn"] == 2 and different == 2

## py-basic-auth | python | Log in with a name and a password in requests
must: auth/authentication/login/credentials/username basic/password/http/username python/requests
not: flask django fastapi token bearer oauth cookie
also: http with user and in a request requests api
src: https://requests.readthedocs.io/en/latest/user/authentication/ | Basic Authentication
says: Only over https, the password travels along with every call; for a token send the header Authorization: Bearer.
```python
import os
import requests

r = requests.get("https://api.example.com/items", auth=("ada", os.environ.get("API_PASSWORD", "")), timeout=10)
r.raise_for_status()
```
serve: 1
test: SNIPPET
assert r.request.headers["Authorization"].startswith("Basic ")

## py-requests-errors | python | Catch the errors of a request
must: requests/request/http catch/handle/error/errors/exception/exceptions/connection/internet python/requests
not: retry flask django fastapi async raise test
also: timeout a check when the and connection status in with handling internet
src: https://requests.readthedocs.io/en/latest/user/quickstart/ | ConnectionError
says: The order matters: RequestException is the parent of all others and has to come last.
```python
import requests

def get(url):
    try:
        r = requests.get(url, timeout=(3, 10))       # seconds to connect, seconds to answer
        r.raise_for_status()
        return r.json()
    except requests.Timeout:
        print("no answer in time")
    except requests.ConnectionError:
        print("not reached: no network, wrong name or nobody listens")
    except requests.HTTPError as e:
        print("answered with", e.response.status_code)
    except requests.RequestException as e:
        print("failed:", e)
```
test: SNIPPET
assert get("http://127.0.0.1:9/") is None

## py-base64 | python | Encode and decode Base64
must: base64 python
not: image file url jwt
also: encode decode string text a to from bytes in with and convert
src: https://docs.python.org/3/library/base64.html | b64decode
says: Base64 hides nothing, it only writes bytes as letters.
```python
import base64

coded = base64.b64encode("Grüße".encode()).decode()      # "R3LDvMOfZQ=="
text = base64.b64decode(coded).decode()
```
test: SNIPPET
assert coded == "R3LDvMOfZQ==" and text == "Grüße"

## py-yesterday | python | Get the date of yesterday or tomorrow
must: yesterday/yesterday's/tomorrow/tomorrow's python
not: pandas
also: date get the of in datetime s and
src: https://docs.python.org/3/library/datetime.html | timedelta
says: today() takes the clock of the machine; for another place use datetime.now(ZoneInfo("Europe/Berlin")).date().
```python
from datetime import date, timedelta

yesterday = date.today() - timedelta(days=1)
tomorrow = date.today() + timedelta(days=1)
```
test: SNIPPET
assert (tomorrow - yesterday).days == 2

## py-lowercase | python | Change a string to small or capital letters
must: lowercase/uppercase/lower/upper/capitalize/titlecase/capital python
not: pandas column list check count
also: string text a to convert make change letters letter first the of case
src: https://docs.python.org/3/howto/unicode.html | casefold
says: To compare words without regard to case take casefold, it knows that ß and ss belong together.
```python
name = "ada LOVELACE"
name.lower()          # "ada lovelace"
name.upper()          # "ADA LOVELACE"
name.title()          # "Ada Lovelace"
same = "Straße".casefold() == "STRASSE".casefold()
```
test: SNIPPET
assert same and name.title() == "Ada Lovelace"

## py-decorator | python | Write a decorator
must: decorator/decorators python
not: property staticmethod classmethod dataclass flask class
also: write create make a function with arguments simple define custom
src: https://docs.python.org/3/library/functools.html | wraps
says: wraps keeps the name and the help text of the function; the second one takes an argument of its own.
```python
import functools
import time

def timed(fn):
    @functools.wraps(fn)
    def inner(*args, **kwargs):
        start = time.perf_counter()
        try:
            return fn(*args, **kwargs)
        finally:
            print(f"{fn.__name__}: {time.perf_counter() - start:.3f} s")
    return inner

def repeat(times):
    def outer(fn):
        @functools.wraps(fn)
        def inner(*args, **kwargs):
            return [fn(*args, **kwargs) for _ in range(times)]
        return inner
    return outer

@timed
@repeat(3)
def hello(name):
    return f"Hello {name}"
```
test: SNIPPET
assert hello("Ada") == ["Hello Ada"] * 3 and hello.__name__ == "hello"

## py-contextmanager | python | Write a context manager for with
must: context manager/managers python
not: async contextvars
also: write create make a custom with statement own simple define
src: https://docs.python.org/3/library/contextlib.html | contextmanager
says: What stands after yield in finally runs also when the block fails.
```python
from contextlib import contextmanager
import time

@contextmanager
def timer(name):
    start = time.perf_counter()
    try:
        yield
    finally:
        print(f"{name}: {time.perf_counter() - start:.3f} s")

with timer("sum"):
    total = sum(range(1000))
```
test: SNIPPET
assert total == 499500

## py-custom-exception | python | Define and raise an exception of your own
must: custom/own/define/create/raise/throw exception/exceptions/error python
not: catch test pytest handle
also: a raise class with message user an how to
src: https://docs.python.org/3/tutorial/errors.html | User-defined Exceptions
says: from e keeps the first cause in the trace.
```python
class OrderError(Exception):
    def __init__(self, order_id, reason):
        super().__init__(f"order {order_id}: {reason}")
        self.order_id = order_id

def amount(text, order_id):
    try:
        return float(text)
    except ValueError as e:
        raise OrderError(order_id, "the amount is no number") from e
```
test: SNIPPET
try: amount("x", 7); assert False
except OrderError as e: assert e.order_id == 7 and str(e) == "order 7: the amount is no number"

## py-input | python | Ask the user for something in the terminal
must: input user/keyboard/command/terminal/console/read/prompt/line python
not: arguments argparse file form select validate
also: from the a get number ask take line command read
src: https://docs.python.org/3/library/functions.html | input(
says: input always gives text; getpass shows nothing while a password is typed.
```python
from getpass import getpass

name = input("Name: ").strip()
while not (age := input("Age: ")).isdigit():
    print("a whole number, please")
age = int(age)
# secret = getpass("Password: ")
```
test: import builtins; A = iter([" Ada ", "x", "36"]); builtins.input = lambda *_: next(A)
SNIPPET
assert (name, age) == ("Ada", 36)

## py-sort-list | python | Sort a list, also the other way round
must: sort/order/sorting list/lists/numbers/strings/array python
not: dictionaries dicts dictionary objects tuples pandas dataframe files key two bubble merge
also: descending ascending reverse in a order of alphabetically by length
src: https://docs.python.org/3/howto/sorting.html | reverse
says: sorted gives a new list, list.sort changes the old one and returns None.
```python
numbers = [3, 1, 2]
up = sorted(numbers)
down = sorted(numbers, reverse=True)
by_length = sorted(["ccc", "a", "bb"], key=len)
no_case = sorted(["b", "A"], key=str.casefold)
```
test: SNIPPET
assert up == [1, 2, 3] and down == [3, 2, 1] and by_length == ["a", "bb", "ccc"] and no_case == ["A", "b"]

## py-df-apply | python | Change a column with a function in pandas
must: apply/map/run function/lambda pandas/dataframe
not: group groupby rows
also: to a column of each on the custom row in python with every value
src: https://pandas.pydata.org/docs/reference/api/pandas.Series.map.html | map
says: What pandas can do on the whole column (df.a * 2, df.a.str.upper()) is many times faster than map or apply.
```python
import pandas as pd

df = pd.DataFrame({"price": [10, 20], "amount": [1, 3]})
df["label"] = df["price"].map(lambda p: "dear" if p > 15 else "cheap")
df["total"] = df.apply(lambda row: row["price"] * row["amount"], axis=1)      # slow
df["total"] = df["price"] * df["amount"]                                       # the same, fast
```
test: SNIPPET
assert list(df.label) == ["cheap", "dear"] and list(df.total) == [10, 60]

## py-df-json | python | Write a DataFrame to JSON, and read it
must: json dataframe/pandas write/save/export/to/convert/read/load
not: nested normalize api csv
also: a file from to into python records the as
src: https://pandas.pydata.org/docs/reference/api/pandas.DataFrame.to_json.html | orient
says: orient="records" gives one object per row; with lines=True each stands on a line of its own.
```python
import pandas as pd

df = pd.DataFrame({"name": ["Ada"], "age": [36]})
df.to_json("out.json", orient="records", force_ascii=False, indent=2)
back = pd.read_json("out.json")
```
test: SNIPPET
assert back.name[0] == "Ada"

## py-plot | python | Draw a chart with matplotlib and save it
must: matplotlib/plot/chart/graph matplotlib/python/pyplot
not: seaborn plotly pie histogram 3d scatter heatmap subplots animation legend
also: line bar a draw create make simple save to file figure an image png with as
src: https://matplotlib.org/stable/api/_as_gen/matplotlib.pyplot.savefig.html | savefig
alone: 1
says: Save before show, show empties the figure; Agg draws on a server without a screen.
```python
import matplotlib
matplotlib.use("Agg")                       # only where there is no screen
import matplotlib.pyplot as plt

fig, ax = plt.subplots(figsize=(8, 4))
ax.plot([1, 2, 3], [10, 14, 9], marker="o")        # ax.bar(names, values) for bars
ax.set(title="Orders", xlabel="Week", ylabel="Number")
fig.savefig("chart.png", dpi=150, bbox_inches="tight")
```

## py-numpy-zeros | python | Make NumPy arrays
must: numpy array/arrays/matrix/zeros/ones create/make/zeros/ones/empty/range/random
not: sort reshape append csv image
also: of a an with zeros ones filled in python random from list numbers
src: https://numpy.org/doc/stable/user/basics.creation.html | np.zeros
alone: 1
says: The shape goes in as one tuple; without dtype zeros are floats.
```python
import numpy as np

zeros = np.zeros((2, 3))
counting = np.arange(0, 10, 2)                      # 0 2 4 6 8
steps = np.linspace(0, 1, 5)                        # 0 .25 .5 .75 1
chance = np.random.default_rng(1).random((2, 2))
```
test: SNIPPET
assert zeros.shape == (2, 3) and list(counting) == [0, 2, 4, 6, 8] and steps[1] == 0.25 and chance.shape == (2, 2)

## py-zip-loop | python | Go through two lists at the same time
must: loop/iterate/iterating/zip/through two/multiple/both/several/lists list/lists python
not: dictionary dict compare merge combine join csv
also: over at the same time once in parallel through together simultaneously
src: https://docs.python.org/3/library/functions.html | zip
says: zip stops at the shorter list; strict=True turns a difference into an error.
```python
for name, price in zip(["tea", "milk"], [3, 1], strict=True):
    print(name, price)
```
test: SNIPPET
assert (name, price) == ("milk", 1)

## py-pip-upgrade | python | Bring a package up to date with pip
must: pip upgrade/update/latest/outdated/newer
alone: 1
not: install conda uninstall
also: a package packages to version python itself all the list with
src: https://pip.pypa.io/en/stable/cli/pip_install/ | --upgrade
says: Work inside a virtual environment, so that the Python of the system stays as it is.
```bash
python -m pip list --outdated
python -m pip install --upgrade requests
python -m pip install --upgrade pip
```

## js-url | javascript | Read the address of the page
must: url/location/address/path/pathname/hostname/domain current/this/page/get javascript/js/browser
not: parameters parameter query params change redirect fetch image file validate react node hash ip geolocation
also: the of page window in from without part
src: https://developer.mozilla.org/en-US/docs/Web/API/Window/location | href
says: Setting location.href leaves the page; history.replaceState changes the address without that.
```js
location.href;                             // https://example.com/shop?id=7#top
location.origin + location.pathname;       // https://example.com/shop
new URL(location.href).searchParams.get("id");
```

## js-string-empty | javascript | Check whether a string is empty
must: empty/blank string/strings/text javascript/js/typescript
not: array object split field input
also: check if is a or whether null undefined for not
src: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/trim | trim
says: trim makes a string of blanks count as empty, ?. lets null and undefined through.
```js
const isEmpty = (s) => !s?.trim();
```
test: SNIPPET
assert.ok(isEmpty('')); assert.ok(isEmpty('  ')); assert.ok(isEmpty(null)); assert.ok(!isEmpty('a'));

## js-json-string | javascript | Turn an object into JSON text, and back
must: json object/objects/string/stringify/parse convert/turn/stringify/parse/to/into javascript/js/node/typescript
not: file csv array fetch api xml import url
also: a an string from the object and pretty print
src: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/JSON/stringify | JSON.stringify
says: undefined and functions are left out, a Date becomes text; parse throws on text that is no JSON.
```js
const text = JSON.stringify({ name: "Ada", tags: ["a"] });
const readable = JSON.stringify({ name: "Ada" }, null, 2);
const back = JSON.parse(text);
```
test: SNIPPET
assert.deepEqual(back, { name: 'Ada', tags: ['a'] }); assert.equal(readable, '{\n  "name": "Ada"\n}');

## js-timeout-loop | javascript | Wait between the turns of a loop
must: loop/for/each/while timeout/settimeout/delay/wait/pause/sleep javascript/js/node
not: fetch request cancel promise react
also: inside in a between the iterations set with iteration of and
src: https://developer.mozilla.org/en-US/docs/Web/API/Window/setTimeout | setTimeout
says: setTimeout does not stop the loop, all of them start at once; await inside an async function does.
```js
const wait = (ms) => new Promise((done) => setTimeout(done, ms));

const seen = [];
for (const x of ["a", "b", "c"]) {
  seen.push(x);
  await wait(10);
}
```
test: SNIPPET
assert.equal(seen.length, 3);

## js-hash-password | javascript | Store passwords safely in Node.js
must: hash/hashing/store/verify/check password/passwords node/nodejs/node.js/javascript/js
not: reset strength bcrypt argon2 generate
also: a in with crypto the and save safely securely how
src: https://nodejs.org/api/crypto.html | scrypt
says: Each password gets a salt of its own; timingSafeEqual does not tell by its time how much was right. SHA-256 alone is too fast for passwords.
```js
import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const derive = promisify(scrypt);

export async function hashPassword(password) {
  const salt = randomBytes(16);
  return `${salt.toString("hex")}:${(await derive(password, salt, 64)).toString("hex")}`;
}

export async function checkPassword(password, stored) {
  const [salt, hash] = stored.split(":").map((x) => Buffer.from(x, "hex"));
  return timingSafeEqual(hash, await derive(password, salt, 64));
}
```
test: SNIPPET
const h = await hashPassword('abc'); assert.ok(await checkPassword('abc', h)); assert.ok(!(await checkPassword('abd', h)));

## js-has-prop | javascript | Check whether an object has a property
must: object/objects property/key/field has/check/exists/exist/contains/if javascript/js/typescript
not: array remove delete empty loop list get value values null type
also: a an in has the whether own
src: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/hasOwn | hasOwn
says: in also finds what the object has inherited, hasOwn does not.
```js
const user = { name: "Ada", age: undefined };
Object.hasOwn(user, "age");            // true, although it is undefined
"toString" in user;                    // true, inherited
user.city !== undefined;               // false
```
test: SNIPPET
assert.ok(Object.hasOwn(user, 'age') && !Object.hasOwn(user, 'toString'));

## js-dom-find | javascript | Find an element of the page
must: element/elements/queryselector/getelementbyid get/select/find/access/by id/class/selector/name/tag/attribute/data/all javascript/js/dom
not: array remove create add click center last first
also: by the a all with in from an of page html
src: https://developer.mozilla.org/en-US/docs/Web/API/Document/querySelector | querySelector
says: Both take any CSS selector; querySelector gives null when nothing is there.
```js
const box = document.querySelector("#total");               // by id
const cards = document.querySelectorAll(".card[data-id]");  // all of a class that have data-id
for (const c of cards) console.log(c.dataset.id);
```

## js-round | javascript | Round a number
must: round/rounding/decimals/decimal/tofixed/floor/ceil number/decimals/places/decimal/up/down/nearest javascript/js/typescript
not: corners money currency parse
also: to two a 2 places whole integer the up down
src: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/toFixed | toFixed
says: toFixed gives text; for money count in whole cents.
```js
const n = 3.14159;
n.toFixed(2);                          // "3.14", text
Math.round(n * 100) / 100;             // 3.14, a number
Math.floor(n); Math.ceil(n);           // 3 and 4
```
test: SNIPPET
assert.equal(n.toFixed(2), '3.14'); assert.equal(Math.round(n * 100) / 100, 3.14);

## js-optional-chaining | javascript | Ask for something deep in an object without an error
must: chaining/nested/safely/nullish/deep/coalescing javascript/js/typescript
not: clone copy merge parameter array flatten sort equal compare
also: a an optional chaining property value operator get in of with the access object undefined null default
src: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Optional_chaining | ?.
says: ?? takes the other value only for null and undefined, || also for 0 and an empty string.
```js
const user = { address: null };
const city = user.address?.city ?? "unknown";
const first = user.orders?.[0]?.id;
user.notify?.("hello");                // called only if it is there
```
test: SNIPPET
assert.equal(city, 'unknown'); assert.equal(first, undefined);

## js-download-file | javascript | Let the browser save a file
must: download/save file/blob/csv/json/text/pdf/image javascript/js/browser
not: node url fetch upload read localstorage python
also: from a in as the to create generate trigger an string data
src: https://developer.mozilla.org/en-US/docs/Web/API/URL/createObjectURL_static | createObjectURL
says: Give the address back when it is done, otherwise the data stays in memory.
```js
function save(name, content, type = "text/plain") {
  const url = URL.createObjectURL(new Blob([content], { type }));
  Object.assign(document.createElement("a"), { href: url, download: name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

save("orders.csv", "id,name\n1,Tea\n", "text/csv");
```

## js-read-upload | javascript | Read a file the person has chosen
must: read/get/load file/files/image input/upload/uploaded/selected/chosen/browser javascript/js/browser
not: node server json csv send
also: from a an in the text content of as with
src: https://developer.mozilla.org/en-US/docs/Web/API/HTMLInputElement/files | files
says: The file stays in the browser until you send it somewhere.
```js
// <input type="file" id="pick" accept=".txt,image/*">
document.querySelector("#pick").addEventListener("change", async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  if (file.type.startsWith("image/")) document.querySelector("img").src = URL.createObjectURL(file);
  else console.log(file.name, await file.text());
});
```

## js-regex-replace | javascript | Search and replace with a regular expression
must: regex/regexp/regular replace/match/extract/find/test/groups javascript/js/typescript/node
not: email url phone
also: a in string all with the of text and named groups expression
src: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/replace | capturing group
says: Without the flag g only the first place is replaced; matchAll needs it.
```js
const text = "2026-12-28 and 2026-12-31";
const german = text.replace(/(\d{4})-(\d\d)-(\d\d)/g, "$3.$2.$1");      // 28.12.2026 and 31.12.2026
const years = [...text.matchAll(/(?<year>\d{4})-/g)].map((m) => m.groups.year);
```
test: SNIPPET
assert.equal(german, '28.12.2026 and 31.12.2026'); assert.deepEqual(years, ['2026', '2026']);

## js-react-form | react | A form in React
must: react form/input/forms/submit/field/controlled
not: hook validation router select checkbox file upload
also: a with state value handle in the submit field text onsubmit onchange component of
src: https://react.dev/reference/react-dom/components/input | value
says: preventDefault keeps the page from loading anew; an input with value needs onChange.
```js
import { useState } from "react";

export function NameForm({ onSave }) {
  const [name, setName] = useState("");
  function submit(e) {
    e.preventDefault();
    onSave(name.trim());
    setName("");
  }
  return (
    <form onSubmit={submit}>
      <label>Name <input value={name} onChange={(e) => setName(e.target.value)} required /></label>
      <button>Save</button>
    </form>
  );
}
```

## js-react-cleanup | react | Tidy up after an effect in React
must: react cleanup/clean/unsubscribe/unmount/interval/listener
not: fetch
also: useeffect use effect a in the up function on event remove add with set clear component
src: https://react.dev/reference/react/useEffect | cleanup
says: The function that is returned runs before the next turn and when the component goes; in development everything runs twice to show what is missing.
```js
import { useEffect, useState } from "react";

export function Clock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  return <time>{now.toLocaleTimeString()}</time>;
}
```

## js-ts-optional | typescript | A parameter that may be left out in TypeScript
must: optional/default parameter/parameters/argument/arguments typescript/ts
not: object type interface property
also: function a in with value an
src: https://www.typescriptlang.org/docs/handbook/2/functions.html | Optional Parameters
says: What may be missing stands at the end; inside it can be undefined and has to be checked.
```ts
function greet(name: string, title?: string, greeting = "Hello"): string {
  return title ? `${greeting} ${title} ${name}` : `${greeting} ${name}`;
}
greet("Ada");
greet("Ada", undefined, "Hi");
```

## css-space-between | css | Push things apart in a row
must: flexbox/flex/css space/spread/between/gap/apart/right/ends css/flexbox/flex
not: grid letter line text word margin padding table lines letters words
also: between items elements two justify content the of a in row left and evenly
src: https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_flexible_box_layout/Aligning_items_in_a_flex_container | space-between
says: space-between keeps the first and last at the edges; gap is the least that stays between two.
```css
.bar { display: flex; justify-content: space-between; align-items: center; gap: 1rem; flex-wrap: wrap; }
.bar .last { margin-left: auto; }        /* only this one goes to the far side */
```

## css-rounded | css | Round corners, a circle, a shadow
must: css rounded/round/radius/corner/corners/circle/shadow
not: text gradient progress
also: border a the make box image with an element add only top of corners
src: https://developer.mozilla.org/en-US/docs/Web/CSS/border-radius | border-radius
says: An image inside sticks out over the corners unless the box has overflow: hidden.
```css
.card { border-radius: 12px; overflow: hidden; box-shadow: 0 2px 12px rgb(0 0 0 / 0.15); }
.photo { width: 64px; aspect-ratio: 1; border-radius: 50%; object-fit: cover; }
```

## css-mobile | css | Other rules for small screens
must: css mobile/phone/small/responsive/screen/breakpoint media/screen/screens/query/design/layout/mobile
not: image font grid dark print navbar menu table
also: for query a queries the size width on devices and with different
src: https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_media_queries/Using_media_queries | width
says: Write for the phone first and add for wide screens. Without the meta viewport line in the page nothing of this works on a phone.
```css
.page { padding: 1rem; }
@media (width >= 48rem) {
  .page { padding: 2rem; display: grid; grid-template-columns: 16rem 1fr; gap: 2rem; }
}
```

## html-form | html | A form in HTML
must: html form/forms
not: css react validate javascript email php
also: a simple contact example with input fields submit button create make text select
src: https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/form | method
says: Every field needs a label and a name, only what has a name is sent.
```html
<form action="/orders" method="post">
  <label>Name <input name="name" autocomplete="name" required></label>
  <label>E-mail <input name="email" type="email" autocomplete="email" required></label>
  <label>Size <select name="size"><option>S</option><option>M</option></select></label>
  <label>Message <textarea name="message" rows="4"></textarea></label>
  <button>Send</button>
</form>
```

## html-video | html | Put a video into a page
must: html video/videos/audio
not: youtube css javascript react background
also: embed a add in autoplay with file controls page mp4 an loop into player
src: https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/video | playsinline
says: Browsers start a video by itself only when it is muted; playsinline keeps it in the page on iPhones.
```html
<video controls width="640" poster="/still.jpg" preload="metadata">
  <source src="/film.mp4" type="video/mp4">
  <track kind="captions" src="/film.en.vtt" srclang="en" label="English">
</video>
<video autoplay muted loop playsinline src="/loop.mp4"></video>
```

## git-add | git | Take files into the next commit
must: add/stage/commit all/files/file/everything/changes/new git
not: remote unstage undo remove delete ignore push submodule last previous amend without message search show
also: a the to staging area and changed only with modified untracked
src: https://git-scm.com/docs/git-add | --all
says: -A takes new, changed and deleted files; -p asks for each piece.
```bash
git add path/to/file
git add -A
git add -p
git status --short
```
test: repo; echo x > new.txt
mkdir -p path/to; echo y > path/to/file; git add path/to/file; git add -A; git status --short > ../out.$$; grep -q '^A  new.txt' ../out.$$; rm ../out.$$

## docker-ports | docker | Make a port of a container reachable
must: docker port/ports/expose/publish run/map/mapping/expose/publish/open/forward/bind
not: compose host.docker.internal network find used allocated
also: with a container to the host on localhost from only how
src: https://docs.docker.com/engine/network/port-publishing/ | 127.0.0.1
says: Left stands the port of your machine, right the one in the container. Without 127.0.0.1 it is open to the whole network.
```bash
docker run -d -p 127.0.0.1:8080:80 nginx
docker port <container>
```

## sh-cp-r | shell | Copy a folder with everything in it
must: copy/cp/duplicate folder/directory/directories/folders linux/bash/shell/mac/terminal/recursively/recursive
not: server remote scp ssh exclude docker python only structure
also: recursively a and with its contents all files the to another in recursive entire
src: https://man7.org/linux/man-pages/man1/cp.1.html | --archive
alone: 1
says: -a keeps times, rights and links. A slash and a dot at the end copy the content and not the folder itself.
```bash
cp -a source target
cp -a source/. existing-target/
```
test: mkdir source existing-target; echo a > source/f
SNIPPET
test -f target/f; test -f existing-target/f

## sh-unzip | shell | Unpack a ZIP file
must: unzip/extract/unpack/zip zip/file/archive/unzip linux/bash/shell/ubuntu/terminal/mac/command
not: tar gz python javascript password text
also: a files to in into folder specific the directory and create make
src: https://man.archlinux.org/man/unzip.1 | exdir
says: Without -d everything lands in the folder you stand in; -l only shows what is inside.
```bash
unzip -l archive.zip
unzip archive.zip -d target
zip -r archive.zip folder
```

## sh-passwd | shell | Change the password of a user in Linux
must: password passwd/change/set/reset/lock linux/ubuntu/debian/unix/shell
not: postgres mysql ssh root forgot wifi database
also: of a user for the another my in command
src: https://man7.org/linux/man-pages/man1/passwd.1.html | passwd
says: Without a name it is your own; -l locks the password, a login with an SSH key still works.
```bash
passwd
sudo passwd ada
sudo passwd -l ada
```

## sh-if | shell | if and else in Bash
must: if/else/elif/condition/conditional/case bash/shell
not: file directory folder exists empty root windows python
also: statement and or example then a in the syntax else elif switch multiple conditions with
src: https://man7.org/linux/man-pages/man1/bash.1.html | elif
says: Blanks stand on both sides of [[ and ]]; -eq -lt -gt compare numbers, = and != text.
```bash
n=7
if [[ $n -lt 5 ]]; then echo small
elif [[ $n -lt 10 && $n != 6 ]]; then echo middle
else echo large
fi

case "$n" in
  1|2|3) echo low ;;
  [4-9]) echo high ;;
  *)     echo other ;;
esac
```
test: out=$(
SNIPPET
); test "$out" = "$(printf 'middle\nhigh')"

## sh-length | shell | Get the length of a string in Bash
must: length/size/characters/long string/variable/text bash/shell
not: file array split
also: get of a the count number in how
src: https://pubs.opengroup.org/onlinepubs/9799919799/utilities/V3_chap02.html | String Length
says: It counts letters and not bytes, as long as the language of the shell is UTF-8.
```bash
text="hello"
echo "${#text}"
```
test: test "$(
SNIPPET
)" = 5

## sh-ssh-tunnel | shell | Reach a port of a server through SSH
must: ssh tunnel/forward/forwarding/port-forwarding/port/-l
not: change default agent x11 key copy firewall
also: local port a remote database to through over server localhost from create the via
src: https://man.openbsd.org/ssh | -L
alone: 1
says: Now localhost:5433 is port 5432 on the server; -N opens no shell, -R goes the other way.
```bash
ssh -N -L 5433:localhost:5432 me@server
```

## pg-drop-table | postgres | Delete a table, or some rows of it
must: delete/drop/remove table/row/rows/record/records postgres/postgresql/sql
not: all duplicate duplicates column database index old every truncate foreign
also: a from the where by id with one in if exists specific certain
src: https://www.postgresql.org/docs/current/sql-delete.html | RETURNING
says: DELETE without WHERE empties the table. RETURNING shows what went; inside BEGIN it can still be taken back with ROLLBACK.
```sql
DELETE FROM orders WHERE id = 7 RETURNING *;

DROP TABLE IF EXISTS old_orders;
```
test: CREATE TABLE orders(id int); INSERT INTO orders VALUES (7),(8); CREATE TABLE old_orders(id int);
SNIPPET
SELECT 1/(count(*)) FROM orders WHERE id = 8; SELECT 1/(1 - count(*)) FROM orders WHERE id = 7;

## pg-view | postgres | Make a view
must: view/views create/make/drop/replace/materialized/refresh postgres/postgresql/sql
not: list show table
also: a or materialized in the an from query how
src: https://www.postgresql.org/docs/current/sql-creatematerializedview.html | MATERIALIZED
says: A view asks anew each time; a materialized one keeps the result until REFRESH.
```sql
CREATE OR REPLACE VIEW open_orders AS
  SELECT id, customer FROM orders WHERE paid_at IS NULL;

CREATE MATERIALIZED VIEW orders_per_customer AS
  SELECT customer, count(*) AS orders FROM orders GROUP BY customer;
REFRESH MATERIALIZED VIEW orders_per_customer;
```
test: CREATE TABLE orders(id int, customer text, paid_at timestamptz); INSERT INTO orders VALUES (1,'a',null);
SNIPPET
SELECT 1/(count(*)) FROM open_orders;

## sql-order-limit | postgres | Sort rows and take the first ones
must: order/sort/limit/top/first/newest/latest by/limit/descending/desc/rows/ascending/n sql/postgres/postgresql
not: group per random each distinct salary mysql
also: with the a in and nulls last 10 ten get select from query column descending limit table results multiple columns
src: https://www.postgresql.org/docs/current/queries-order.html | NULLS LAST
says: Without ORDER BY the order is not fixed. For pages far back ask WHERE id < the last one seen instead of OFFSET.
```sql
SELECT id, amount FROM orders ORDER BY amount DESC NULLS LAST, id LIMIT 10;
SELECT id, amount FROM orders ORDER BY id DESC LIMIT 10 OFFSET 20;
```
test: CREATE TABLE orders(id int, amount int); INSERT INTO orders VALUES (1,5),(2,null);
SNIPPET

## sql-update | postgres | Change values in a table
must: update/change/set value/values/column/columns/row/rows/record sql/postgres/postgresql
not: type name rename another other join from add drop default sequence json null
also: multiple a the in where with one several at once table of by id
src: https://www.postgresql.org/docs/current/sql-update.html | RETURNING
says: Without WHERE every row changes. Try the same WHERE with SELECT first.
```sql
UPDATE orders
SET state = 'paid', paid_at = now()
WHERE id = 7
RETURNING id, state;
```
test: CREATE TABLE orders(id int, state text, paid_at timestamptz); INSERT INTO orders VALUES (7,'open',null);
SNIPPET
SELECT 1/(count(*)) FROM orders WHERE state = 'paid';

## k8s-delete | kubernetes | Delete a pod, or everything of an app
must: delete/remove/kill kubernetes/kubectl/k8s pod/pods/deployment/service/resources/namespace
not: secret configmap node volume finalizer stuck
also: a all in the force and by label
src: https://kubernetes.io/docs/reference/kubectl/generated/kubectl_delete/ | --grace-period
says: A pod of a deployment comes back at once; to end it, delete the deployment or scale it to 0.
```bash
kubectl delete pod <pod>
kubectl delete deployment,service -l app=web
kubectl delete -f app.yaml
```

## gha-setup | github actions | Check out the code and set up Python or Node.js
must: setup/set/checkout/install/use/configure python/node/node.js/repository/repo/code github actions/action/workflow
not: another other private second secret variable environment output cache matrix token
also: up a version the in with and specific
src: https://github.com/actions/setup-python | python-version
says: checkout comes first. cache: pip or cache: npm keeps the downloads for the next run.
```yaml
on: [push]
permissions:
  contents: read
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-python@v7          # Node.js: actions/setup-node with node-version
        with:
          python-version: "3.14"
          cache: pip
      - run: pip install -r requirements.txt
      - run: pytest
```
