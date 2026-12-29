## py-json-api | python | Read JSON from an API
must: read/get/fetch/load/parse/call/request/retrieve json/data/api api/url/endpoint/rest/web python/requests
not: post key weather free file upload async
also: a an from the with json data response http
src: https://requests.readthedocs.io/en/latest/user/quickstart/ | r.json
says: Without a timeout requests waits for ever; raise_for_status turns a 4xx or 5xx into an error before the JSON is read.
```python
import requests

r = requests.get("https://api.example.com/items", params={"page": 1}, timeout=10)
r.raise_for_status()
data = r.json()
```
serve: 1
test: SNIPPET
assert isinstance(data, dict)

## py-random-string | python | Make a random string, a password or a token
must: random/secure/password/token string/strings/password/passwords/token/tokens python
not: hash check validate jwt login count split
also: generate create make a characters letters alphanumeric with of length secure and digits
src: https://docs.python.org/3/library/secrets.html | token_urlsafe
says: secrets is made for passwords and tokens; the module random can be guessed.
```python
import secrets
import string

token = secrets.token_urlsafe(32)
password = "".join(secrets.choice(string.ascii_letters + string.digits) for _ in range(16))
```
test: SNIPPET
assert len(password) == 16 and password.isalnum() and len(token) > 40

## py-cwd | python | Get the current folder, and the folder of the script
must: current/working/cwd/script/own directory/folder/dir/path python
not: change create list files delete date
also: get the of a file print show in name absolute
src: https://docs.python.org/3/library/pathlib.html | Path.cwd
says: cwd is where the program was started, parent of __file__ is where the script stands; files next to the script need the second.
```python
from pathlib import Path

started_in = Path.cwd()
script_folder = Path(__file__).resolve().parent
```
test: SNIPPET
assert started_in == script_folder

## py-files-ext | python | List the files of a folder with one ending
must: list/find/get/loop/iterate file/files directory/folder extension/ending/suffix/type/csv/txt/json/pdf/glob python
not: read write rename recursive recursively subfolders merge combine
also: all in a with the by over through of certain specific
src: https://docs.python.org/3/library/pathlib.html | glob
says: rglob instead of glob looks into the subfolders as well.
```python
from pathlib import Path

files = sorted(Path("data").glob("*.csv"))
for file in files:
    print(file.name)
```
test: import os; os.mkdir("data"); [open(f"data/{n}", "w").close() for n in ("b.csv", "a.csv", "c.txt")]
SNIPPET
assert [f.name for f in files] == ["a.csv", "b.csv"]

## py-regex-numbers | python | Take the numbers out of a text
must: extract/find/get/pull number/numbers/digits/integers string/text/regex python
not: random round count file phone leading even odd
also: all from a regex with in the using floats and decimals
src: https://docs.python.org/3/library/re.html | findall
says: The pattern takes a sign and decimals along; the result of findall is text until float turns it into a number.
```python
import re

text = "3 apples for 4.50, down from -7"
numbers = [float(n) for n in re.findall(r"-?\d+(?:\.\d+)?", text)]      # [3.0, 4.5, -7.0]
```
test: SNIPPET
assert numbers == [3.0, 4.5, -7.0]

## py-excel-write | python | Write a pandas DataFrame to an Excel file
must: write/save/export/convert/create dataframe/dataframes/pandas/df excel/xlsx
not: read csv format style color
also: to a file python as an with sheet sheets multiple without index several
src: https://pandas.pydata.org/docs/reference/api/pandas.DataFrame.to_excel.html | to_excel
says: Needs openpyxl (pip install openpyxl); ExcelWriter puts several sheets into one file.
```python
import pandas as pd

df = pd.DataFrame({"name": ["Ada"], "amount": [3]})
df.to_excel("out.xlsx", index=False)

with pd.ExcelWriter("two.xlsx") as book:
    df.to_excel(book, sheet_name="Orders", index=False)
    df.describe().to_excel(book, sheet_name="Numbers")
```
test: SNIPPET
assert pd.read_excel("out.xlsx").amount[0] == 3 and list(pd.read_excel("two.xlsx", sheet_name=None)) == ["Orders", "Numbers"]

## py-df-fillna | python | Fill empty cells in pandas
must: fill/replace/fillna/change/convert nan/na/null/missing/empty/none/fillna/nans pandas/dataframe
not: drop count find remove delete infinity
also: with zero 0 values value in a column the python mean cells string dataframe
src: https://pandas.pydata.org/docs/reference/api/pandas.DataFrame.fillna.html | fillna
says: A dictionary fills each column with something of its own.
```python
import pandas as pd

df = pd.DataFrame({"amount": [1.0, None, 3.0], "city": ["Bonn", None, "Kiel"]})
all_zero = df[["amount"]].fillna(0)
gaps = all_zero.replace(0, float("nan"))      # the other way round
df = df.fillna({"amount": df["amount"].mean(), "city": "unknown"})
```
test: SNIPPET
assert list(all_zero.amount) == [1, 0, 3] and gaps.amount.isna().sum() == 1 and list(df.amount) == [1, 2, 3] and df.city[1] == "unknown"

## py-async-http | python | Send many requests side by side with asyncio
must: async/asyncio/concurrent/parallel/asynchronous request/requests/http/fetch/download/api python/httpx/asyncio
not: server fastapi sleep post
also: multiple many http urls url with get send make several and httpx at once in
src: https://www.python-httpx.org/async/ | AsyncClient
says: requests itself cannot wait side by side; httpx has the same look. The semaphore keeps it to five at a time.
```python
import asyncio
import httpx

async def fetch_all(urls, at_once=5):
    gate = asyncio.Semaphore(at_once)
    async with httpx.AsyncClient(timeout=10) as client:
        async def one(url):
            async with gate:
                r = await client.get(url)
                r.raise_for_status()
                return r.json()
        return await asyncio.gather(*(one(u) for u in urls))

pages = asyncio.run(fetch_all(["https://api.example.com/items"] * 3))
```
serve: 1
test: SNIPPET
assert len(pages) == 3

## py-pytest-raises | python | Test that an error is raised
must: test/pytest/assert/unittest exception/exceptions/error/raise/raises/raised python/pytest/unittest
not: catch multiple install skip importerror modulenotfounderror
also: that an a is unit with a function was in check for raises
src: https://docs.pytest.org/en/stable/how-to/assert.html | pytest.raises
says: match is a regular expression looked for in the message; without it any ValueError passes.
```python
import pytest

def test_text_is_no_number():
    with pytest.raises(ValueError, match="invalid literal"):
        int("abc")
```
test: import subprocess, sys; open("test_a.py", "w").write(open("snippet.py").read())
assert "1 passed" in subprocess.run([sys.executable, "-m", "pytest", "-q", "test_a.py"], capture_output=True, text=True).stdout

## py-fastapi-file | python | Send a file with FastAPI
must: fastapi file/files/image/pdf/csv return/send/download/serve
not: upload static receive save
also: a response python as an from endpoint
src: https://fastapi.tiangolo.com/advanced/custom-response/ | FileResponse
says: filename makes the browser save the file instead of showing it.
```python
from fastapi import FastAPI
from fastapi.responses import FileResponse

app = FastAPI()

@app.get("/report")
def report():
    return FileResponse("report.pdf", media_type="application/pdf", filename="report.pdf")
```
test: open("report.pdf", "wb").write(b"%PDF-1.7")
SNIPPET
from fastapi.testclient import TestClient
r = TestClient(app).get("/report"); assert r.content == b"%PDF-1.7" and "attachment" in r.headers["content-disposition"]

## py-flask-json | python | Read the JSON body of a request in Flask
must: flask json/body/payload/post get/read/parse/receive/access/request/return
not: form file upload template test
also: body post data from a request in the python and response return send
src: https://flask.palletsprojects.com/en/stable/api/ | get_json
says: A body that is no JSON is answered with 400 by itself; a dictionary that is returned becomes JSON.
```python
from flask import Flask, request

app = Flask(__name__)

@app.post("/items")
def add_item():
    data = request.get_json()
    return {"name": data["name"]}, 201
```
test: SNIPPET
r = app.test_client().post("/items", json={"name": "Ada"}); assert r.status_code == 201 and r.json == {"name": "Ada"}

## py-django-dates | python | Filter by date in Django
must: django filter/query/queryset date/dates/datetime/day/month/year
not: format template form
also: queryset by a range between two today objects field model in last days week
src: https://docs.djangoproject.com/en/stable/ref/models/querysets/ | range
says: For a DateTimeField ask with __date or with >= and <, a range of two dates ends at 00:00 of the last day.
```python
from datetime import timedelta
from django.utils import timezone

today = timezone.localdate()
Order.objects.filter(created__date=today)
Order.objects.filter(created__gte=timezone.now() - timedelta(days=7))
Order.objects.filter(created__year=2026, created__month=12)
```

## py-xml | python | Read XML
must: xml read/parse/load/extract python
not: write create html excel convert json soap
also: a file from string data the get values elements in with
src: https://docs.python.org/3/library/xml.etree.elementtree.html | iter(
says: For files from strangers take defusedxml, it has the same functions.
```python
import xml.etree.ElementTree as ET

root = ET.fromstring('<shop><item id="1"><name>Tea</name></item></shop>')      # a file: ET.parse("a.xml").getroot()
items = [(i.get("id"), i.findtext("name")) for i in root.iter("item")]
```
test: SNIPPET
assert items == [("1", "Tea")]

## py-pdf | python | Get the text out of a PDF
must: pdf read/extract/get/parse/convert text/python/pages python/pypdf
not: write create merge split table tables image images ocr scanned
also: from a file text to with the of in content
src: https://pypdf.readthedocs.io/en/stable/user/extract-text.html | extract_text
says: A scanned page holds no text and gives an empty string; that needs text recognition.
```python
from pypdf import PdfReader

reader = PdfReader("in.pdf")
text = "\n".join(page.extract_text() or "" for page in reader.pages)
```
test: from pypdf import PdfWriter; w = PdfWriter(); w.add_blank_page(100, 100); w.write("in.pdf")
SNIPPET
assert text == ""

## py-timestamp | python | Turn a Unix timestamp into a date, and back
must: timestamp/timestamps/epoch/unix convert/turn/to/from/get datetime/date/readable/time python
not: pandas column string file utc timezone
also: a unix epoch to into time milliseconds seconds human
src: https://docs.python.org/3/library/datetime.html | fromtimestamp
says: Always with a zone: without tz the local one is taken silently. Milliseconds are divided by 1000 first.
```python
from datetime import datetime, timezone

when = datetime.fromtimestamp(1767225600, tz=timezone.utc)      # 2026-01-01 00:00:00+00:00
seconds = int(when.timestamp())
```
test: SNIPPET
assert when.isoformat() == "2026-01-01T00:00:00+00:00" and seconds == 1767225600

## py-timezone | python | Change a time into another time zone
must: timezone/timezones/zone/utc/tz convert/conversion/change/local datetime/time/date/timezone/conversion python
not: pandas column timestamp cron docker
also: to a from in the another local utc and between different with of
src: https://docs.python.org/3/library/zoneinfo.html | ZoneInfo
says: Summer time is handled by the zone; on Windows pip install tzdata.
```python
from datetime import datetime, timezone
from zoneinfo import ZoneInfo

utc = datetime(2026, 7, 1, 12, 0, tzinfo=timezone.utc)
berlin = utc.astimezone(ZoneInfo("Europe/Berlin"))      # 14:00
```
test: SNIPPET
assert berlin.hour == 14

## py-zip-dict | python | Make a dictionary out of two lists
must: list/lists dictionary/dict two/zip/keys/tuples/pairs python
not: merge dictionaries sort compare remove
also: from a into convert create of and values make to the combine turn
src: https://docs.python.org/3/library/functions.html | zip
says: strict=True stops when one list is longer, otherwise the rest is dropped silently.
```python
names, prices = ["tea", "milk"], [3, 1]
by_name = dict(zip(names, prices, strict=True))      # a list of pairs: dict(pairs)
```
test: SNIPPET
assert by_name == {"tea": 3, "milk": 1}

## js-http-get | javascript | Get JSON over HTTP in Node.js or in the browser
must: make/send/do/get/fetch/call/read/load http/get/api/json/data/rest request/requests/url/api/call/data/json node/nodejs/node.js/javascript/js
not: post put file cancel retry timeout server cors python parse
also: a an from with the http in fetch response using to endpoint
src: https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch | response.ok
says: fetch throws only when nothing answers; a 404 or 500 has to be looked at by yourself.
```js
const r = await fetch("https://api.example.com/items", { signal: AbortSignal.timeout(10_000) });
if (!r.ok) throw new Error(`HTTP ${r.status}`);
const data = await r.json();
```
serve: 1
test: SNIPPET
assert.equal(typeof data, 'object');

## js-express-cors | javascript | Allow calls from other pages in Express (CORS)
must: cors express
alone: 1
also: enable allow in node a the for middleware origin with nodejs add set up configure how
src: https://expressjs.com/en/resources/middleware/cors.html | origin
says: npm install cors. Name the pages that may call; without options every page may.
```js
import cors from "cors";
import express from "express";

const app = express();
app.use(cors({ origin: ["https://app.example.com"], credentials: true }));
```

## js-react-list | react | Show a list in React
must: react render/map/show/display/loop/list list/array/items/lists
not: filter sort update state remove delete add virtual
also: with keys key a an of over in items component through map the
src: https://react.dev/learn/rendering-lists | key
says: The key has to belong to the thing itself, not to its place in the list.
```js
export function Orders({ orders }) {
  if (!orders.length) return <p>No orders yet.</p>;
  return <ul>{orders.map((o) => <li key={o.id}>{o.name}</li>)}</ul>;
}
```

## js-ts-record | typescript | A type for an object whose keys are not known before
must: typescript/ts dynamic/unknown/any/index/record/arbitrary key/keys/signature/record/object
not: enum
also: type for a an object with of string number the define interface keys dictionary map
src: https://www.typescriptlang.org/docs/handbook/utility-types.html | Record<
says: With noUncheckedIndexedAccess on, a key that may be missing has to be checked first.
```ts
type Prices = Record<string, number>;                          // the same: { [name: string]: number }
type ByState = Partial<Record<"open" | "paid", string[]>>;     // only these keys, each may be missing

const prices: Prices = { tea: 3 };
```

## js-ts-enum | typescript | Get the values of an enum as a list
must: enum/enums array/list/values/loop/iterate/keys typescript/ts
also: convert to a an of get the over all into turn as
src: https://www.typescriptlang.org/docs/handbook/enums.html | enum
says: An enum of numbers holds its names as values too, so filter them out; a plain list needs no enum at all.
```ts
enum Color { Red = "red", Blue = "blue" }
const colors = Object.values(Color);                                               // of strings
enum Level { Low, High }
const levels = Object.values(Level).filter((v) => typeof v === "number");          // of numbers

const SIZES = ["s", "m", "l"] as const;
type Size = (typeof SIZES)[number];
```

## js-next-env | react | Environment variables in Next.js
must: next.js/nextjs/next env/environment/.env/next_public variable/variables/file/browser/client/undefined
alone: 1
also: in the browser on client side a use access public variables file react is server
src: https://nextjs.org/docs/app/guides/environment-variables | NEXT_PUBLIC_
says: Only names that begin with NEXT_PUBLIC_ reach the browser, and they are fixed when the app is built. Never put a secret there.
```bash
# .env.local
DATABASE_URL=postgres://...              # server only: process.env.DATABASE_URL
NEXT_PUBLIC_API_URL=https://api.example.com   # also in the browser: process.env.NEXT_PUBLIC_API_URL
```

## docker-compose-wait | docker | Wait until the database is ready in Docker Compose
must: compose wait/depends_on/healthy/order/ready/before database/db/postgres/mysql/service/container/another/other/healthy/ready
not: restart logs build
also: docker for to be is until a the service up another with healthcheck start before on
src: https://docs.docker.com/compose/how-tos/startup-order/ | service_healthy
alone: 1
says: depends_on alone waits only until the container runs, not until the database answers.
```yaml
services:
  app:
    build: .
    depends_on:
      db:
        condition: service_healthy
  db:
    image: postgres:18
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U postgres"]
      interval: 5s
      retries: 10
```

## sh-grep-exclude | shell | Search in all files but leave folders out
must: grep exclude/ignore/skip/without/excluding directory/directories/folder/folders/file/files/node_modules
also: recursive a recursively search in when text with multiple linux
src: https://man7.org/linux/man-pages/man1/grep.1.html | --exclude-dir
alone: 1
says: --exclude-dir takes the name of the folder, not its path.
```bash
grep -rn --exclude-dir={node_modules,.git} "text" .
grep -rn --include='*.py' "text" src
```
test: mkdir -p src node_modules; echo text > node_modules/a.js; echo text > src/a.py
{
SNIPPET
} > "${TMPDIR:-/tmp}/out.$$" 2>&1 || true
if grep -q '^./node_modules' "${TMPDIR:-/tmp}/out.$$"; then exit 1; fi; grep -q src/a.py "${TMPDIR:-/tmp}/out.$$"

## sh-systemd-unit | shell | Run a program as a service with systemd
must: systemd/systemctl/service create/write/make/run/add/new/file/unit/start service/unit/script/program/boot/app
not: restart stop status logs docker windows disable timer
alone: 1
also: a as an on linux ubuntu for python node the file at my custom automatically startup enable
src: https://man7.org/linux/man-pages/man5/systemd.service.5.html | ExecStart
says: ExecStart needs whole paths; a unit that changed is read again only after daemon-reload.
```bash
sudo tee /etc/systemd/system/myapp.service > /dev/null <<'UNIT'
[Unit]
Description=My app
After=network-online.target

[Service]
User=www-data
WorkingDirectory=/srv/myapp
ExecStart=/usr/bin/node /srv/myapp/server.js
Restart=on-failure

[Install]
WantedBy=multi-user.target
UNIT
sudo systemctl daemon-reload
sudo systemctl enable --now myapp
```

## sql-group-count | postgres | Count the rows of each group, and keep only the large ones
must: count/number/having group/groups/per/each/by/having sql/postgres/postgresql
not: month day week year pandas distinct connections tables
also: rows records a of the with more than one having only in query get customer category row
src: https://www.postgresql.org/docs/current/queries-table-expressions.html | HAVING
says: WHERE picks rows before they are grouped, HAVING picks groups after.
```sql
SELECT customer, count(*) AS orders
FROM orders
GROUP BY customer
HAVING count(*) > 1
ORDER BY orders DESC;
```
test: CREATE TABLE orders(customer text); INSERT INTO orders VALUES ('a'),('a'),('b');
SNIPPET
SELECT 1/(count(*)) FROM (SELECT customer FROM orders GROUP BY customer HAVING count(*) > 1) x WHERE customer='a';

## db-mysql-index | mysql | Make an index in MySQL
must: index/indexes create/add/make/show/drop/list mysql/mariadb
also: an on a table column the of all unique multiple columns how to in
src: https://mariadb.com/docs/server/reference/sql-statements/data-definition/create/create-index | CREATE
says: An index over two columns helps questions about the first one or about both, not about the second alone.
```sql
CREATE INDEX idx_orders_customer ON orders (customer_id, created_at);
SHOW INDEX FROM orders;
DROP INDEX idx_orders_customer ON orders;
```

## ai-openai-tools | openai | Give an OpenAI model a tool (function calling)
must: tool/tools/function/functions call/calling/use/give/define/function/tools openai/gpt/chatgpt
not: node javascript typescript stream claude anthropic mcp web
also: python api with the a in sdk example responses model an to
src: https://developers.openai.com/api/docs/guides/function-calling | function_call_output
says: The model only asks for the call; your program does it and sends the result back with the same call_id.
```python
import json
from openai import OpenAI

client = OpenAI()
MODEL = "<model>"
tools = [{"type": "function", "name": "get_weather", "description": "Current weather of a city", "strict": True,
          "parameters": {"type": "object", "properties": {"city": {"type": "string"}}, "required": ["city"], "additionalProperties": False}}]
talk = [{"role": "user", "content": "How is the weather in Bonn?"}]

answer = client.responses.create(model=MODEL, tools=tools, input=talk)
talk += answer.output
for item in answer.output:
    if item.type == "function_call" and item.name == "get_weather":
        city = json.loads(item.arguments)["city"]
        talk.append({"type": "function_call_output", "call_id": item.call_id, "output": f"{city}: 4 degrees, rain"})
print(client.responses.create(model=MODEL, tools=tools, input=talk).output_text)
```

## ai-mcp-server-ts | mcp | Write an MCP server in TypeScript
must: mcp server/servers typescript/ts/node/node.js/nodejs/javascript/js
not: python client publish deploy http remote connect
also: a an write create build make tool with in example simple the sdk new add
src: https://modelcontextprotocol.io/docs/develop/build-server.md | serveStdio
says: This is version 2 of the SDK (npm install @modelcontextprotocol/server zod); the older package was @modelcontextprotocol/sdk. Never print to standard output, the protocol runs there.
```ts
import { McpServer } from "@modelcontextprotocol/server";
import { serveStdio } from "@modelcontextprotocol/server/stdio";
import * as z from "zod/v4";

serveStdio(() => {
  const server = new McpServer({ name: "demo", version: "1.0.0" });
  server.registerTool(
    "add",
    { description: "Add two numbers", inputSchema: z.object({ a: z.number(), b: z.number() }) },
    async ({ a, b }) => ({ content: [{ type: "text", text: String(a + b) }] }),
  );
  return server;
});
```

## git-branch-from-commit | git | Make a branch from an older commit
must: create/make/start/new branch git commit/commits/tag/older/old/previous/specific/hash
not: move delete merge into recent undo
also: a an from the older specific at of start new previous
src: https://git-scm.com/docs/git-switch | start-point
says: The branch begins at that commit; what came after it stays on the other branch.
```bash
git log --oneline -n 20
git switch -c fix <commit>
```

## regex-email | html | Check an email address with a regular expression
must: regex/regexp/regular/pattern/validate/valid email/emails/e-mail/mail
not: send extract find python domain
alone: 1
also: match a an address addresses for check expression javascript js in the with is
src: https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/input/email | 0,61
says: This is the pattern browsers use for input type=email. Whether the address exists only a mail to it can tell.
```js
const EMAIL = /^[a-zA-Z0-9.!#$%&'*+\/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;
const ok = EMAIL.test("ada@example.org");
```
test: SNIPPET
assert.ok(ok); assert.ok(!EMAIL.test('ada@')); assert.ok(!EMAIL.test('a b@example.org'));
