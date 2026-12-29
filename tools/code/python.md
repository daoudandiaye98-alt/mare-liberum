## py-csv-read | python | Read a CSV file with pandas
must: read/load/open/import csv pandas/dataframe
also: file into data frame parse
src: https://pandas.pydata.org/docs/reference/api/pandas.read_csv.html | read_csv
says: read_csv takes a path or an address and gives a DataFrame.
```python
import pandas as pd

df = pd.read_csv("data.csv")
print(df.head())
```
test: open("data.csv","w").write("a,b\n1,2\n3,4\n")
SNIPPET
assert df.shape == (2, 2)

## py-csv-clean | python | Clean a CSV with duplicates and missing values in pandas
must: clean/cleanup/tidy csv/dataframe/data/dataset
also: duplicate missing value empty rows row product pandas file remove and null nan
src: https://pandas.pydata.org/docs/user_guide/missing_data.html | fillna|dropna
says: Drop the double rows first, then decide per column: a row without its key goes, a gap elsewhere gets a value.
```python
import pandas as pd

df = pd.read_csv("products.csv")
df = df.drop_duplicates()
df = df.dropna(subset=["name"])          # a row without its key is no row
df["price"] = df["price"].fillna(0)      # a gap that may be filled
df["name"] = df["name"].str.strip()
df.to_csv("products_clean.csv", index=False)
```
test: open("products.csv","w").write("name,price\n a ,1\n a ,1\n,3\nb,\n")
SNIPPET
r = pd.read_csv("products_clean.csv"); assert list(r["name"]) == ["a","b"] and list(r["price"]) == [1,0]

## py-df-duplicates | python | Remove duplicate rows from a pandas DataFrame
must: remove/drop/delete/deduplicate/dedupe duplicate/duplicated/deduplicate/dedupe/dupes pandas/dataframe
also: rows row column data frame by subset
src: https://pandas.pydata.org/docs/reference/api/pandas.DataFrame.drop_duplicates.html | drop_duplicates
says: drop_duplicates keeps the first of equal rows; subset names the columns that decide.
```python
df = df.drop_duplicates()                               # rows equal in every column
df = df.drop_duplicates(subset=["email"], keep="last")  # one row per email, the last one
```
test: import pandas as pd
df = pd.DataFrame({"email":["a","a","a"],"n":[1,1,2]})
SNIPPET
assert df["n"].tolist() == [2]

## py-df-missing | python | Fill or drop missing values in pandas
must: fill/drop/handle/replace/remove missing/nan/null/na/empty pandas/dataframe
also: value values whose in a certain is of the rows row column data frame
src: https://pandas.pydata.org/docs/user_guide/missing_data.html | fillna
says: fillna puts a value into the gaps, dropna takes out the rows that have them.
```python
df["price"] = df["price"].fillna(0)      # a value for the gaps of one column
df = df.dropna(subset=["name"])          # rows without a name go
print(df.isna().sum())                   # what is still missing, per column
```
test: import pandas as pd
df = pd.DataFrame({"name":["a",None],"price":[None,2.0]})
SNIPPET
assert df["price"].tolist() == [0]

## py-df-filter | python | Filter rows of a pandas DataFrame by a condition
must: filter/select/keep rows/row/dataframe pandas/dataframe
also: by condition value column where multiple data frame based on
src: https://pandas.pydata.org/docs/user_guide/indexing.html | boolean
says: A condition gives a mask; join two with & or |, each in its own brackets.
```python
cheap = df[df["price"] < 10]
both = df[(df["price"] < 10) & (df["stock"] > 0)]
named = df[df["name"].isin(["apple", "pear"])]
```
test: import pandas as pd
df = pd.DataFrame({"name":["apple","fig"],"price":[1,20],"stock":[0,1]})
SNIPPET
assert len(cheap)==1 and len(both)==0 and len(named)==1

## py-df-group | python | Group by a column and aggregate in pandas
must: group/groupby/aggregate pandas/dataframe
also: by column sum count mean average multiple data frame and rows
src: https://pandas.pydata.org/docs/user_guide/groupby.html | groupby
says: groupby splits by the column, agg names what comes out of each group.
```python
out = df.groupby("city", as_index=False).agg(total=("amount", "sum"), orders=("amount", "count"))
more = df.groupby(["city", "year"], as_index=False)["amount"].sum()      # by two columns
```
test: import pandas as pd
df = pd.DataFrame({"city":["a","a","b"],"amount":[1,2,5],"year":[1,1,1]})
SNIPPET
assert out["total"].tolist()==[3,5] and out["orders"].tolist()==[2,1]

## py-df-join | python | Join two pandas DataFrames on a column
must: join/merge/combine pandas/dataframe/dataframes
also: two on column key data frame left inner common by
src: https://pandas.pydata.org/docs/reference/api/pandas.DataFrame.merge.html | merge
says: merge joins on a column; how="left" keeps every row of the first, validate stops a silent multiplication.
```python
out = orders.merge(customers, on="customer_id", how="left", validate="many_to_one")
```
test: import pandas as pd
orders = pd.DataFrame({"customer_id":[1,1,2],"n":[1,2,3]}); customers = pd.DataFrame({"customer_id":[1],"name":["x"]})
SNIPPET
assert len(out)==3 and out["name"].isna().sum()==1

## py-csv-write | python | Write a pandas DataFrame to a CSV file
must: write/save/export/store csv pandas/dataframe
also: to file data frame without index
src: https://pandas.pydata.org/docs/reference/api/pandas.DataFrame.to_csv.html | to_csv
says: to_csv writes the file; index=False leaves the row numbers out.
```python
df.to_csv("out.csv", index=False)
```
test: import pandas as pd
df = pd.DataFrame({"a":[1]})
SNIPPET
assert open("out.csv").read() == "a\n1\n"

## py-excel-read | python | Read an Excel file with pandas
must: read/load/open/import excel/xlsx
also: file pandas sheet dataframe into data frame
src: https://pandas.pydata.org/docs/reference/api/pandas.read_excel.html | read_excel
says: read_excel needs openpyxl for .xlsx; sheet_name takes a name, a number or None for all sheets.
```python
# pip install pandas openpyxl
import pandas as pd

df = pd.read_excel("book.xlsx", sheet_name=0)
```
test: import pandas as pd
pd.DataFrame({"a":[7]}).to_excel("book.xlsx", index=False)
SNIPPET
assert df["a"][0]==7

## py-json-write | python | Write JSON to a file
must: write/save/dump/store json file/disk/pretty/dictionary/dict python
also: to dictionary dict object data pretty indent
src: https://docs.python.org/3/library/json.html | json.dump
says: json.dump writes to an open file; ensure_ascii=False keeps umlauts as they are.
```python
import json

with open("data.json", "w", encoding="utf-8") as f:
    json.dump(data, f, ensure_ascii=False, indent=2)
```
test: data={"a":"ü"}
SNIPPET
assert json.load(open("data.json",encoding="utf-8"))==data and "ü" in open("data.json",encoding="utf-8").read()

## py-json-read | python | Read a JSON file
must: read/load/open/parse json file python
also: from into dictionary dict
src: https://docs.python.org/3/library/json.html | json.load
says: json.load reads from an open file, json.loads from a string.
```python
import json

with open("data.json", encoding="utf-8") as f:
    data = json.load(f)
```
test: open("data.json","w").write('{"a":1}')
SNIPPET
assert data=={"a":1}

## py-dict-merge | python | Merge two dictionaries
must: merge/combine/join/union dictionary/dict/dictionaries python
also: single expression two into one
src: https://docs.python.org/3/library/stdtypes.html | dict
says: Since Python 3.9 the bar merges two dictionaries; for a key in both, the right one wins.
```python
merged = a | b          # a new dictionary, b wins
a |= b                  # into a itself
merged = {**a, **b}     # the same for older versions
```
test: a={"x":1,"y":1}; b={"y":2}
SNIPPET
assert merged=={"x":1,"y":2}==a

## py-argparse | python | Parse command line arguments
must: parse/read/handle/get/accept command/cli/commandline/argv argument/arguments/args/option/flags/line python/argparse
also: line options flags parameters script pass to
src: https://docs.python.org/3/library/argparse.html | add_argument
says: argparse is in the standard library and writes the --help page by itself.
```python
import argparse

p = argparse.ArgumentParser(description="Say hello")
p.add_argument("name")                                  # has to be there
p.add_argument("-n", "--times", type=int, default=1)    # may be left out
p.add_argument("--loud", action="store_true")           # a switch
args = p.parse_args()
print(args.name, args.times, args.loud)
```
test: import sys; sys.argv=["x","Ada","-n","3","--loud"]
SNIPPET
assert (args.name,args.times,args.loud)==("Ada",3,True)

## py-post-json | python | Send a POST request with a JSON body with requests
must: send/make/post/do post/post json python/requests
also: http request body data api with
src: https://requests.readthedocs.io/en/latest/user/quickstart/ | json=
says: json= turns the dictionary into the body and sets the content type; raise_for_status turns a 4xx or 5xx into an error.
```python
import requests

r = requests.post("https://api.example.com/items", json={"name": "Ada"}, timeout=10)
r.raise_for_status()
data = r.json()
```
serve: 1
test: SNIPPET
assert data["got"]=={"name":"Ada"} and data["type"]=="application/json"

## py-retry | python | Retry a failed request with requests
must: retry/retries/repeat/backoff request/requests/http/call/api python/requests
also: failed on failure error with exponential automatically session failing times
src: https://urllib3.readthedocs.io/en/stable/reference/urllib3.util.html | backoff_factor
says: A Retry on the session waits longer after each try and honours Retry-After; POST is left out unless you name it, because it may act twice.
```python
import requests
from requests.adapters import HTTPAdapter
from urllib3.util import Retry

retry = Retry(total=5, backoff_factor=0.5, status_forcelist=[429, 500, 502, 503, 504],
              allowed_methods=["GET", "PUT", "DELETE"])
s = requests.Session()
s.mount("https://", HTTPAdapter(max_retries=retry))
r = s.get("https://api.example.com/flaky", timeout=10)
```
serve: 1
test: SNIPPET
assert r.status_code==200 and r.json()["tries"]==3

## py-timeout | python | Set a timeout for a request with requests
must: timeout request/requests/http python/requests
also: set for call get connect read
src: https://requests.readthedocs.io/en/latest/user/quickstart/ | timeout
says: Without timeout requests waits for ever; two numbers are the wait for the connection and for the answer.
```python
import requests

try:
    r = requests.get("https://api.example.com/items", timeout=(3, 10))   # connect, read
except requests.Timeout:
    print("too slow")
```
serve: 1
test: SNIPPET
assert r.status_code==200

## py-venv | python | Create and use a virtual environment
must: create/make/activate/use/setup/start virtual/venv/virtualenv
also: environment python set up new in
src: https://docs.python.org/3/library/venv.html | -m venv
says: One folder per project holds its own packages.
```bash
python3 -m venv .venv
. .venv/bin/activate            # Windows: .venv\Scripts\activate
python -m pip install requests
```
test: sed -i 's/^python -m pip.*//' x.sh
python3 -m venv .venv && . .venv/bin/activate && python -c "import sys; assert sys.prefix.endswith('.venv')"

## py-requirements | python | Install packages from requirements.txt, and write the file
must: install/write/create/generate/freeze requirements/requirements.txt
also: from file python pip packages dependencies txt all
src: https://pip.pypa.io/en/stable/user_guide/ | requirements
says: pip installs what the file names; freeze writes down what is installed now, with versions.
```bash
python -m pip install -r requirements.txt
python -m pip freeze > requirements.txt
```

## py-read-lines | python | Read a text file line by line
must: read/iterate/loop line/lines file/text python
also: by over text large big
src: https://docs.python.org/3/tutorial/inputoutput.html | for line in f
says: The file itself is the loop, so only one line is in memory.
```python
with open("notes.txt", encoding="utf-8") as f:
    for line in f:
        print(line.rstrip("\n"))
```
test: open("notes.txt","w").write("a\nb\n")
SNIPPET
assert line=="b\n"

## py-write-file | python | Write or append text to a file
must: write/append/save/add text/string/line/file file python
also: to text string line a new
src: https://docs.python.org/3/tutorial/inputoutput.html | write
says: "w" starts the file anew, "a" adds to its end.
```python
with open("log.txt", "a", encoding="utf-8") as f:
    f.write("one more line\n")
```
test: SNIPPET
assert open("log.txt").read()=="one more line\n"

## py-now-iso | python | Get the current date and time in ISO format
must: current/now/today/iso date/time/datetime/timestamp python
also: get iso format utc and in 8601 string
src: https://docs.python.org/3/library/datetime.html | isoformat
says: Ask for the time with its zone, so nobody has to guess it.
```python
from datetime import date, datetime, timezone

now = datetime.now(timezone.utc).isoformat(timespec="seconds")   # 2026-12-28T22:15:00+00:00
today = date.today().isoformat()                                 # 2026-12-28
```
test: SNIPPET
assert now.endswith("+00:00") and len(today)==10

## py-date-parse | python | Turn a date string into a datetime and back
must: parse/convert/read/turn/format date/datetime/timestamp string/text/str/iso/format/date python
also: to into from object format
src: https://docs.python.org/3/library/datetime.html | strptime
says: fromisoformat for ISO dates, strptime for any other form.
```python
from datetime import datetime

a = datetime.fromisoformat("2026-12-28T22:15:00+01:00")
b = datetime.strptime("28.12.2026 22:15", "%d.%m.%Y %H:%M")
text = a.strftime("%d.%m.%Y")           # and back into text
```
test: SNIPPET
assert a.hour==22 and b.month==12

## py-files-recursive | python | List all files in a folder and its subfolders
must: list/find/get/walk/iterate/loop file/files/directory/folder recursive/recursively/subfolders/subdirectories/walk/tree python
also: all in directory folder through and its of with extension
src: https://docs.python.org/3/library/pathlib.html | rglob
says: rglob walks through every folder below.
```python
from pathlib import Path

files = [p for p in Path("src").rglob("*.py") if p.is_file()]
```
test: import os; os.makedirs("src/a"); open("src/a/x.py","w").close(); open("src/y.txt","w").close()
SNIPPET
assert [p.name for p in files]==["x.py"]

## py-sort-dicts | python | Sort a list of dictionaries by a key
must: sort/order list/array/dictionaries/dicts dictionary/dict/dictionaries/dicts/object/key python
also: by key value of descending reverse
src: https://docs.python.org/3/howto/sorting.html | key=
says: key= says what to compare; sorted gives a new list, .sort() changes the one you have.
```python
people = sorted(people, key=lambda p: p["age"])
people.sort(key=lambda p: p["age"], reverse=True)     # oldest first, in place
```
test: people=[{"age":2},{"age":3},{"age":1}]
SNIPPET
assert [p["age"] for p in people]==[3,2,1]

## py-list-flatten | python | Flatten a list of lists
must: flatten/unnest/flat list/lists/nested python
also: make out into of nested one
src: https://docs.python.org/3/library/itertools.html | from_iterable
says: One level deep; what lies deeper stays as it is.
```python
flat = [x for part in nested for x in part]
```
test: nested=[[1],[2,3]]
SNIPPET
assert flat==[1,2,3]

## py-list-unique | python | Remove duplicates from a list and keep the order
must: remove/drop/deduplicate/unique/dedupe/delete/duplicates list python
also: duplicate duplicates from preserving preserve keep order values the while keeping without duplicates duplicate
src: https://docs.python.org/3/library/stdtypes.html | dict
says: A dictionary keeps the order of its keys, so its keys are the list without doubles.
```python
unique = list(dict.fromkeys(items))
```
test: items=[3,1,3,2,1]
SNIPPET
assert unique==[3,1,2]

## py-subprocess | python | Run a shell command and read its output
must: run/execute/call/start shell/command/subprocess/bash/external/program python
also: program or command from and get output capture read its a system
src: https://docs.python.org/3/library/subprocess.html | subprocess.run
says: A list instead of one string keeps the shell out of it; check=True turns a failure into an error.
```python
import subprocess

r = subprocess.run(["git", "status", "--short"], capture_output=True, text=True, check=True)
print(r.stdout)
```
test: import subprocess as s; s.run(["git","init","-q","."],check=True); open("n","w").close()
SNIPPET
assert "?? n" in r.stdout

## py-env | python | Read an environment variable
must: read/get/access/use/load environment/env variable/variables/var/vars python
also: an from os with default if missing not set
src: https://docs.python.org/3/library/os.html | os.environ
says: The brackets stop at once when it is missing, get gives a value instead.
```python
import os

key = os.environ["API_KEY"]                 # KeyError when it is not set
level = os.environ.get("LOG_LEVEL", "info")
```
test: import os; os.environ["API_KEY"]="k"
SNIPPET
assert (key,level)==("k","info")

## py-gather | python | Run several async tasks at the same time with asyncio
must: run/start/execute/await/wait/gather/multiple async/asyncio/coroutines/coroutine
also: python several multiple tasks task at the same time concurrently parallel in for all together once
src: https://docs.python.org/3/library/asyncio-task.html | TaskGroup
says: gather gives the results in the order asked; a TaskGroup also stops the others when one fails.
```python
import asyncio

async def main():
    results = await asyncio.gather(fetch(1), fetch(2), fetch(3))
    async with asyncio.TaskGroup() as tg:          # Python 3.11 and later
        a = tg.create_task(fetch(4))
        b = tg.create_task(fetch(5))
    return results + [a.result(), b.result()]

out = asyncio.run(main())
```
test: async def fetch(n): return n
SNIPPET
assert out==[1,2,3,4,5]

## py-counter | python | Count how often each item occurs in a list
must: count/frequency/occurrences/tally/counter item/items/element/elements/word/words/occurrences/value/values/list python
also: how often each in list of occurrences the string text most common
src: https://docs.python.org/3/library/collections.html | Counter
says: Counter counts, most_common sorts.
```python
from collections import Counter

counts = Counter(items)
top = counts.most_common(3)
words = Counter(text.lower().split())          # sum(words.values()) is the number of words
```
test: items=list("abca"); text="A a b"
SNIPPET
assert top[0]==("a",2)

## py-regex-findall | python | Find all matches of a regular expression
must: find/extract/get/match regex/regexp/regular/pattern python
also: all matches of expression in string text from
src: https://docs.python.org/3/library/re.html | findall
says: findall gives the text of every match; finditer also says where each stands.
```python
import re

mails = re.findall(r"[\w.+-]+@[\w-]+\.[\w.]+", text)
```
test: text="a@b.de, c@d.com"
SNIPPET
assert mails==["a@b.de","c@d.com"]

## py-sleep | python | Wait some seconds
must: wait/sleep/pause/delay python
also: time make second seconds some script program between
src: https://docs.python.org/3/library/time.html | time.sleep
says: In async code time.sleep stops everything, use asyncio.sleep there.
```python
import time

time.sleep(0.5)             # in async code: await asyncio.sleep(0.5)
```
test: SNIPPET

## py-pytest | python | Write and run a test with pytest
must: write/run/create/make test/tests/unit pytest/unit/python
also: a unit test simple function with and
src: https://docs.pytest.org/en/stable/getting-started.html | test_
says: A file test_*.py with functions test_*; a plain assert is enough.
```python
# test_price.py, run with: python -m pytest -q
import pytest

def price(net, tax): return round(net * (1 + tax), 2)

def test_price():
    assert price(100, 0.19) == 119.0

@pytest.mark.parametrize("net, out", [(0, 0), (10, 11.9)])
def test_many(net, out):
    assert price(net, 0.19) == out
```
test: open("test_price.py","w").write(open("snippet.py").read())
import subprocess, sys; r=subprocess.run([sys.executable,"-m","pytest","-q","test_price.py"],capture_output=True,text=True); assert "3 passed" in r.stdout, r.stdout

## py-timing | python | Measure how long code takes
must: measure/time/benchmark/profile code/function/script/execution/runtime/duration/long python
also: execution of how long takes the run
src: https://docs.python.org/3/library/time.html | perf_counter
says: perf_counter is the clock for durations; timeit repeats a small piece often enough.
```python
from time import perf_counter

t0 = perf_counter()
work()
print(f"{perf_counter() - t0:.3f} s")
# a small piece, from the shell: python -m timeit "sum(range(1000))"
```
test: def work(): pass
SNIPPET

## py-logging | python | Log messages with a time and a level
must: log/logging/logger python
also: messages message to console file with time level set up configure add
src: https://docs.python.org/3/howto/logging.html | basicConfig
says: basicConfig once at the start; filename= writes to a file instead.
```python
import logging

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")
log = logging.getLogger(__name__)
log.info("started with %s items", 3)
```
test: SNIPPET

## py-sqlite | python | Query an SQLite database
must: sqlite/sqlite3
also: python query read use database connect to insert into from table with select data and
src: https://docs.python.org/3/library/sqlite3.html | placeholders
says: Values go in through ? and never into the text of the query.
```python
import sqlite3

with sqlite3.connect("app.db") as con:
    con.execute("CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY, name TEXT)")
    con.execute("INSERT INTO users(name) VALUES (?)", ("Ada",))
    rows = con.execute("SELECT id, name FROM users WHERE name = ?", ("Ada",)).fetchall()
```
test: SNIPPET
assert rows==[(1,"Ada")]

## py-yaml-read | python | Read a YAML file
must: read/load/parse/open yaml/yml python
also: file config
src: https://pyyaml.org/wiki/PyYAMLDocumentation | safe_load
says: safe_load, because load can build any object a file asks for.
```python
# pip install pyyaml
import yaml

with open("config.yaml", encoding="utf-8") as f:
    config = yaml.safe_load(f)
```
test: open("config.yaml","w").write("a: [1, 2]\n")
SNIPPET
assert config=={"a":[1,2]}

## py-download | python | Download a file
must: download/fetch/save file/image/pdf/url python/requests
also: over http https from url large big with stream to disk a the
src: https://requests.readthedocs.io/en/latest/user/quickstart/ | iter_content
says: stream=True and pieces of a megabyte: the file is never whole in memory.
```python
import requests

with requests.get("https://api.example.com/items", stream=True, timeout=30) as r:
    r.raise_for_status()
    with open("file.bin", "wb") as f:
        for part in r.iter_content(1 << 20):
            f.write(part)
```
serve: 1
test: SNIPPET
import os; assert os.path.getsize("file.bin")>5

## py-image-resize | python | Resize an image with Pillow
must: resize/scale/shrink/thumbnail image/images/picture/photo python/pillow/pil
also: with keep aspect ratio library an
src: https://pillow.readthedocs.io/en/stable/reference/Image.html | thumbnail
says: thumbnail keeps the proportions and never enlarges, resize takes exactly the size you name.
```python
# pip install pillow
from PIL import Image

with Image.open("photo.jpg") as im:
    im.thumbnail((800, 800))
    im.save("small.jpg", quality=85)
```
test: from PIL import Image as I; I.new("RGB",(1600,400)).save("photo.jpg")
SNIPPET
assert I.open("small.jpg").size==(800,200)

## py-dataclass | python | Define a dataclass
must: dataclass/dataclasses
also: python with default values a simple list define create make write use an
src: https://docs.python.org/3/library/dataclasses.html | default_factory
says: The init, the comparison and the printout come by themselves; a list as default needs a factory.
```python
from dataclasses import dataclass, field

@dataclass
class Order:
    id: int
    items: list[str] = field(default_factory=list)
    paid: bool = False

o = Order(1)
```
test: SNIPPET
assert o.items==[] and o==Order(1)

## py-df-iterate | python | Go through the rows of a pandas DataFrame
must: iterate/loop/through/enumerate row/rows pandas/dataframe
also: over in a the data frame each every
src: https://pandas.pydata.org/docs/reference/api/pandas.DataFrame.itertuples.html | itertuples
says: Look for a column operation first, it is far faster; if it has to be a loop, itertuples.
```python
df["total"] = df["price"] * df["amount"]       # no loop at all

for row in df.itertuples(index=False):
    print(row.price, row.amount)
```
test: import pandas as pd
df = pd.DataFrame({"price":[2],"amount":[3]})
SNIPPET
assert row.total == 6

## py-df-rename | python | Rename columns in pandas
must: rename/change column/columns pandas/dataframe
also: name names in a the of header data frame
src: https://pandas.pydata.org/docs/reference/api/pandas.DataFrame.rename.html | rename
says: rename changes the ones you name and leaves the rest.
```python
df = df.rename(columns={"old": "new", "Preis": "price"})
df.columns = [c.strip().lower() for c in df.columns]      # all of them by a rule
```
test: import pandas as pd
df = pd.DataFrame({"old":[1]," B ":[2]})
SNIPPET
assert list(df.columns)==["new","b"]

## py-df-drop-column | python | Delete a column from a pandas DataFrame
must: delete/drop/remove column/columns pandas/dataframe
also: a from the by name data frame
src: https://pandas.pydata.org/docs/reference/api/pandas.DataFrame.drop.html | drop
says: errors="ignore" keeps quiet when the column is not there.
```python
df = df.drop(columns=["a", "b"], errors="ignore")
```
test: import pandas as pd
df = pd.DataFrame({"a":[1],"c":[2]})
SNIPPET
assert list(df.columns)==["c"]

## py-dict-sort | python | Sort a dictionary by its values
must: sort/order dictionary/dict value/values/key/keys python
also: a by its the descending
src: https://docs.python.org/3/howto/sorting.html | sorted
says: A dictionary keeps the order it was filled in, so sort the pairs and make a new one.
```python
by_value = dict(sorted(d.items(), key=lambda kv: kv[1], reverse=True))
by_key = dict(sorted(d.items()))
```
test: d={"b":1,"a":2}
SNIPPET
assert list(by_value)==["a","b"]==list(by_key)

## py-mkdir | python | Create a folder with everything above it
must: create/make/mkdir directory/folder/directories/mkdir python
also: a new if it does not exist including intermediate parent parents missing possibly nested
src: https://docs.python.org/3/library/pathlib.html | parents
says: parents makes what is missing above, exist_ok keeps quiet when it is there.
```python
from pathlib import Path

Path("out/2026/12").mkdir(parents=True, exist_ok=True)
```
test: SNIPPET
SNIPPET
assert Path("out/2026/12").is_dir()

## py-file-exists | python | Check whether a file exists
must: check/test/whether/if/know file/directory/folder/path exist/exists python
also: a whether without exception does or
src: https://docs.python.org/3/library/pathlib.html | is_file
says: If you open it right after, open it at once and catch FileNotFoundError: between the two it can vanish.
```python
from pathlib import Path

if Path("data.csv").is_file():       # .is_dir() for a folder, .exists() for either
    print("there")
```
test: SNIPPET

## py-parse-number | python | Turn text into a number
must: parse/convert/turn/string/cast number/int/integer/float python
also: a string to an or text into decimal
src: https://docs.python.org/3/library/functions.html | float
says: Both refuse what is no number with a ValueError; a comma as decimal sign has to become a point first.
```python
n = int("42")
x = float("3.14")
y = float("1.234,50".replace(".", "").replace(",", "."))     # German form
```
test: SNIPPET
assert (n,x,y)==(42,3.14,1234.5)

## py-list-remove | python | Remove an element from a list
must: remove/delete/drop/pop element/item/items/value/elements list python
also: an a from by index in value its position the
src: https://docs.python.org/3/tutorial/datastructures.html | pop
says: pop by place, remove by value (the first one only); never remove while you loop over the same list.
```python
last = items.pop()              # the last one, and you get it
del items[0]                    # by place
items.remove("x")               # by value, ValueError when it is not there
items = [i for i in items if i != "y"]     # every one that fits
```
test: items=["a","x","y","b","y","z"]
SNIPPET
assert items==["b"] and last=="z"

## py-substring | python | Check whether a string contains another
must: contain/contains/substring/includes/has string/text/substring python
also: check if whether a another in does method
src: https://docs.python.org/3/reference/expressions.html | in
says: in is all it takes; casefold on both sides leaves capitals out of it.
```python
if "needle" in text: ...
if "Needle".casefold() in text.casefold(): ...
```
test: text="a needle"
SNIPPET

## py-try | python | Catch several exceptions
must: catch/handle/except exception/exceptions/error/errors python
also: multiple in one line an a block several try and
src: https://docs.python.org/3/tutorial/errors.html | except
says: Name the ones you expect; a bare except also swallows Ctrl+C and your typing mistakes.
```python
try:
    value = int(text)
except (ValueError, TypeError) as e:
    print("no number:", e)
else:
    print("fine")
finally:
    print("in any case")
```
test: text="x"
SNIPPET

## py-list-lines | python | Read all lines of a file into a list
must: read/get/load line/lines list python
also: a file by line-by-line into all of the text
src: https://docs.python.org/3/library/pathlib.html | read_text
says: The whole file is in memory then; for a large one loop over it instead.
```python
from pathlib import Path

lines = Path("notes.txt").read_text(encoding="utf-8").splitlines()
```
test: open("notes.txt","w").write("a\nb\n")
SNIPPET
assert lines==["a","b"]

## py-random | python | Pick random items and numbers
must: random/randomly/shuffle python
also: item number a pick select choose from list integer between generate element sample numbers items an
src: https://docs.python.org/3/library/random.html | choice
says: For keys, tokens and passwords take the module secrets, never random.
```python
import random, secrets

one = random.choice(items)
three = random.sample(items, k=3)        # none twice
dice = random.randint(1, 6)              # both ends count
token = secrets.token_urlsafe(32)
```
test: items=[1,2,3]
SNIPPET
assert sorted(three)==[1,2,3] and 1<=dice<=6

## py-round | python | Round and format a number
must: round/format/limit/rounding/decimal/decimals number/float/decimal/decimals/places python
also: a to two places 2 with print digits floats after point the string
src: https://docs.python.org/3/library/string.html | .2f
says: round goes to the even neighbour at a half; for money use decimal.
```python
text = f"{x:.2f}"              # 3.14
big = f"{1234567.891:,.2f}"    # 1,234,567.89
near = round(x, 2)
```
test: x=3.14159
SNIPPET
assert (text,big,near)==("3.14","1,234,567.89",3.14)

## py-zip-files | python | Zip a folder and unpack it
must: zip/unzip/extract/compress file/files/folder/directory/zip/archive python
also: a and unpack an in create to open the
src: https://docs.python.org/3/library/shutil.html | make_archive
says: One line each way; unpack only archives you trust.
```python
import shutil

shutil.make_archive("backup", "zip", "folder")      # makes backup.zip
shutil.unpack_archive("backup.zip", "out")
```
test: import os; os.makedirs("folder"); open("folder/a","w").write("1")
SNIPPET
assert open("out/a").read()=="1"
