## js-debounce | javascript | Debounce a function
must: debounce/debouncing
also: function input event search typing write implement create without lodash
src: https://developer.mozilla.org/en-US/docs/Glossary/Debounce | debounc
alone: 1
says: Every new call stops the waiting one, so the function runs once, after the calls have ended.
```js
function debounce(fn, ms = 300) {
  let t;
  return (...args) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...args), ms);
  };
}

const search = debounce((q) => console.log("search", q), 300);
```
test: SNIPPET
let n = 0; const d = debounce(() => n++, 20); d(); d(); d(); await new Promise((r) => setTimeout(r, 60)); assert.equal(n, 1);

## js-throttle | javascript | Throttle a function
must: throttle/throttling
also: function scroll event write implement create without lodash resize
src: https://developer.mozilla.org/en-US/docs/Glossary/Throttle | throttl
says: The first call runs at once, the next only after the pause has passed.
```js
function throttle(fn, ms = 200) {
  let last = 0;
  return (...args) => {
    const now = Date.now();
    if (now - last >= ms) { last = now; fn(...args); }
  };
}
```
test: SNIPPET
let n = 0; const d = throttle(() => n++, 50); d(); d(); await new Promise((r) => setTimeout(r, 70)); d(); assert.equal(n, 2);

## js-fetch-cancel | javascript | Cancel a fetch request
must: cancel/abort/stop fetch
also: request javascript running with abortcontroller a pending
src: https://developer.mozilla.org/en-US/docs/Web/API/AbortController | abort
alone: 1
says: The signal ties the request to the controller; abort() ends it and the promise fails with an AbortError.
```js
const controller = new AbortController();
const pending = fetch("https://api.example.com/items", { signal: controller.signal });

controller.abort();

try { await pending; } catch (e) {
  if (e.name !== "AbortError") throw e;     // stopped on purpose is no error
}
```
serve: 1
test: SNIPPET

## js-fetch-timeout | javascript | Set a timeout for fetch
must: timeout fetch
also: request set for javascript add with abort after a
src: https://developer.mozilla.org/en-US/docs/Web/API/AbortSignal/timeout_static | AbortSignal.timeout
alone: 1
says: fetch has no timeout of its own; AbortSignal.timeout ends it with a TimeoutError.
```js
try {
  const r = await fetch("https://api.example.com/items", { signal: AbortSignal.timeout(5000) });
  console.log(r.status);
} catch (e) {
  if (e.name === "TimeoutError") console.log("too slow"); else throw e;
}
```
serve: 1
test: SNIPPET

## js-fetch-post | javascript | Send a POST request with a JSON body with fetch
must: send/make/post/do post json/fetch fetch/javascript/node/js
also: http request body data with api
src: https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch | JSON.stringify
says: The body has to be a string and the content type named; fetch does not fail on 404 or 500, so look at ok.
```js
const r = await fetch("https://api.example.com/items", {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ name: "Ada" }),
});
if (!r.ok) throw new Error(`HTTP ${r.status}`);
const data = await r.json();
```
serve: 1
test: SNIPPET
assert.deepEqual(data.got, { name: "Ada" });

## js-fetch-retry | javascript | Retry a fetch request with a growing pause
must: retry/retries/backoff/repeat fetch/request javascript/js/node/fetch
also: failed with exponential on failure error a http times pause
src: https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Retry-After | Retry-After
says: Only what may be asked twice, only for 429 and 5xx, and as long as Retry-After says.
```js
async function fetchRetry(url, opts = {}, tries = 4) {
  for (let i = 0; ; i++) {
    const r = await fetch(url, opts).catch((e) => (i < tries - 1 ? null : Promise.reject(e)));
    if (r && (r.status < 500 && r.status !== 429 || i >= tries - 1)) return r;
    const wait = Number(r?.headers.get("retry-after")) * 1000 || 250 * 2 ** i;
    await new Promise((done) => setTimeout(done, wait));
  }
}
const answer = await fetchRetry("https://api.example.com/flaky");
```
serve: 1
test: SNIPPET
assert.equal(answer.status, 200);

## js-sort-objects | javascript | Sort an array of objects by a property
must: sort/order array/objects/list object/objects/property/key/field javascript/js/typescript
also: string by property key of descending value a the date name
src: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/sort | localeCompare
says: Numbers by subtraction, text by localeCompare; toSorted gives a new array, sort changes the old one.
```js
const byAge = people.toSorted((a, b) => a.age - b.age);
const byName = people.toSorted((a, b) => a.name.localeCompare(b.name));
people.sort((a, b) => b.age - a.age);     // oldest first, in place
```
test: const people = [{ age: 2, name: "b" }, { age: 3, name: "a" }];
SNIPPET
assert.equal(byAge[0].age, 2); assert.equal(byName[0].name, "a"); assert.equal(people[0].age, 3);

## js-promise-all | javascript | Wait for several promises
must: wait/await/run/resolve/multiple/several promise/promises
also: for multiple several all javascript to finish at the same time in parallel together
src: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise/all | Promise.all
alone: 1
says: all fails with the first that fails, allSettled waits for every one and says how each ended.
```js
const [user, posts] = await Promise.all([getUser(), getPosts()]);

const ends = await Promise.allSettled([getUser(), getPosts()]);
const good = ends.filter((e) => e.status === "fulfilled").map((e) => e.value);
```
test: const getUser = async () => 1, getPosts = async () => 2;
SNIPPET
assert.deepEqual([user, posts, good], [1, 2, [1, 2]]);

## js-deep-clone | javascript | Copy an object with everything in it
must: clone/copy/duplicate object/array/deep/nested javascript/js/deep/node
also: most efficient deep an nested deeply a array
src: https://developer.mozilla.org/en-US/docs/Web/API/Window/structuredClone | structuredClone
says: structuredClone also takes dates, maps and circles; functions it refuses.
```js
const copy = structuredClone(original);
```
test: const original = { a: { b: new Date(0) } };
SNIPPET
copy.a.b.setTime(5); assert.equal(original.a.b.getTime(), 0);

## js-date-iso | javascript | Get the current date in ISO format
must: current/now/today/iso date/time/datetime/timestamp javascript/js/node/typescript
also: get iso format in as string the 8601 utc and
src: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date/toISOString | toISOString
says: toISOString is always UTC; near midnight the day can be another one than on the wall.
```js
const now = new Date().toISOString();      // 2026-12-28T22:15:00.000Z
const day = now.slice(0, 10);              // 2026-12-28, in UTC
```
test: SNIPPET
assert.match(now, /^\d{4}-\d\d-\d\dT.*Z$/); assert.equal(day.length, 10);

## js-date-format | javascript | Format a date for people
must: format/show/display date/time javascript/js/node/typescript
also: a in as string locale timezone zone for people german dd/mm/yyyy yyyy-mm-dd
src: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/DateTimeFormat | timeZone
says: Name the language and the zone, else both come from the machine.
```js
const text = new Intl.DateTimeFormat("de-DE", {
  dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Berlin",
}).format(new Date("2026-12-28T21:15:00Z"));      // 28.12.2026, 22:15
```
test: SNIPPET
assert.equal(text, "28.12.2026, 22:15");

## js-file-read | javascript | Read a file in Node.js
must: read/load/open file node/nodejs/node.js
also: a text in with fs json parse javascript
src: https://nodejs.org/api/fs.html | readFile
says: The promise form of fs with "utf8" gives text; without it, bytes.
```js
import { readFile } from "node:fs/promises";

const text = await readFile("notes.json", "utf8");
const data = JSON.parse(text);
```
test: import { writeFileSync } from "node:fs"; writeFileSync("notes.json", '{"a":1}');
SNIPPET
assert.equal(data.a, 1);

## js-file-write | javascript | Write a file in Node.js
must: write/save/append/create file node/nodejs/node.js
also: a text to in with fs json javascript
src: https://nodejs.org/api/fs.html | writeFile
says: writeFile starts the file anew, appendFile adds to its end.
```js
import { writeFile, appendFile } from "node:fs/promises";

await writeFile("out.json", JSON.stringify({ a: 1 }, null, 2) + "\n");
await appendFile("log.txt", "one more line\n");
```
test: SNIPPET
import { readFileSync } from "node:fs"; assert.equal(JSON.parse(readFileSync("out.json", "utf8")).a, 1);

## js-unique | javascript | Remove duplicates from an array
must: unique/deduplicate/dedupe/duplicate/duplicates/distinct array/list javascript/js/typescript
also: get all in remove delete filter duplicate duplicates from values an of objects by key the
src: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set | Set
says: A Set for plain values, a Map by key for objects (the last one stays).
```js
const unique = [...new Set(values)];
const byId = [...new Map(items.map((x) => [x.id, x])).values()];
```
test: const values = [1, 2, 1], items = [{ id: 1, n: 1 }, { id: 1, n: 2 }];
SNIPPET
assert.deepEqual([unique, byId], [[1, 2], [{ id: 1, n: 2 }]]);

## js-group | javascript | Group an array of objects by a key
must: group/groupby array/objects/list/items javascript/js/typescript
also: by property key of object an a
src: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/groupBy | groupBy
says: Object.groupBy is in every current browser and in Node.js 21 and later.
```js
const byCity = Object.groupBy(people, (p) => p.city);
```
test: const people = [{ city: "Köln" }, { city: "Bonn" }, { city: "Köln" }];
SNIPPET
assert.equal(byCity["Köln"].length, 2);

## js-flatten | javascript | Flatten a nested array
must: flatten/flat/unnest array/arrays/nested/list javascript/js/typescript
also: a nested of
src: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/flat | flat(
says: flat() opens one level, flat(Infinity) all of them.
```js
const one = nested.flat();
const all = nested.flat(Infinity);
```
test: const nested = [1, [2, [3]]];
SNIPPET
assert.deepEqual(all, [1, 2, 3]);

## js-sleep | javascript | Wait some milliseconds
must: sleep/wait/pause/delay javascript/js/node/typescript
also: second seconds milliseconds some function in for between
src: https://developer.mozilla.org/en-US/docs/Web/API/Window/setTimeout | setTimeout
says: A promise around setTimeout; nothing else stands still meanwhile.
```js
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

await sleep(500);
```
test: SNIPPET

## js-query-params | javascript | Read and build query parameters of an address
must: query/querystring/url/search parameter/parameters/params/string/param/values
also: values parse read get from url in javascript build add to the string a
src: https://developer.mozilla.org/en-US/docs/Web/API/URLSearchParams | URLSearchParams
says: URL does the splitting and the escaping both ways.
```js
const u = new URL("https://example.com/list?page=2&tag=a%20b");
const page = Number(u.searchParams.get("page"));     // 2
u.searchParams.set("q", "köln & bonn");
console.log(u.href);
```
test: SNIPPET
assert.equal(page, 2); assert.match(u.href, /q=k%C3%B6ln\+%26\+bonn/);

## js-exec | javascript | Run a shell command from Node.js
must: run/execute/call/start command/shell/process/program node/nodejs/node.js
also: from a in and get output child process with
src: https://nodejs.org/api/child_process.html | execFile
says: execFile takes the arguments as a list, so nothing in them is read by a shell.
```js
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const { stdout } = await promisify(execFile)("git", ["--version"]);
```
test: SNIPPET
assert.match(stdout, /git version/);

## js-args | javascript | Read command line arguments in Node.js
must: read/parse/get/handle/pass command/cli/argv/arguments argument/arguments/args/line/options node/nodejs/node.js
also: a program line in from options flags to script
src: https://github.com/nodejs/node/blob/main/doc/api/util.md | parseArgs
says: parseArgs is in Node.js itself, no package needed.
```js
import { parseArgs } from "node:util";

const { values, positionals } = parseArgs({
  args: process.argv.slice(2),
  options: { port: { type: "string", short: "p", default: "3000" }, watch: { type: "boolean" } },
  allowPositionals: true,
});
```
test: process.argv.push("-p", "80", "file");
SNIPPET
assert.equal(values.port, "80"); assert.deepEqual(positionals, ["file"]);

## js-http-server | javascript | Start a small web server in Node.js
must: create/start/write/make/build/run server node/nodejs/node.js
also: a http web simple in without express small
src: https://nodejs.org/api/http.html | createServer
says: Without a package; listen on 127.0.0.1 as long as only your machine shall reach it.
```js
import { createServer } from "node:http";

const server = createServer((req, res) => {
  res.writeHead(200, { "content-type": "application/json" });
  res.end(JSON.stringify({ path: req.url }));
});
server.listen(3000, "127.0.0.1", () => console.log("http://127.0.0.1:3000"));
```
test: SNIPPET
await new Promise((r) => server.once("listening", r)); assert.equal((await (await fetch("http://127.0.0.1:3000/x")).json()).path, "/x"); server.close();

## js-uuid | javascript | Make a UUID
must: uuid/guid
also: generate create make get or js a random in javascript node v4 unique id without package
src: https://developer.mozilla.org/en-US/docs/Web/API/Crypto/randomUUID | randomUUID
says: In the browser and in Node.js without a package; the browser wants https.
```js
const id = crypto.randomUUID();
```
test: SNIPPET
assert.equal(id.length, 36);

## js-test | javascript | Write and run a test in Node.js without a package
must: write/run/create test/tests/unit node/nodejs/node.js/javascript
also: a unit in without jest simple built-in runner
src: https://nodejs.org/api/test.html | node:test
says: The test runner is part of Node.js; files named *.test.js are found by themselves.
```js
// price.test.js, run with: node --test
import test from "node:test";
import assert from "node:assert/strict";

test("price with tax", () => {
  assert.equal(Math.round(100 * 1.19), 119);
});
```
test: SNIPPET

## js-object-empty | javascript | Check whether an object is empty
must: check/test/know/whether/if object empty javascript/js/typescript
also: for is an whether if a
src: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/keys | Object.keys
says: No own key means empty; null has no keys at all, so ask for it first.
```js
const isEmpty = (o) => o != null && Object.keys(o).length === 0;
```
test: SNIPPET
assert.equal(isEmpty({}), true); assert.equal(isEmpty({ a: 1 }), false); assert.equal(isEmpty(null), false);

## js-env | javascript | Read environment variables and a .env file in Node.js
must: read/get/load/use/access environment/env/.env/dotenv node/nodejs/node.js
also: variable variables var an in file from without dotenv process
src: https://nodejs.org/api/cli.html | --env-file
says: Node.js 20.6 and later reads the file itself, no dotenv needed.
```bash
echo "API_KEY=abc" > .env
node --env-file=.env -e 'console.log(process.env.API_KEY)'
```
test: SNIPPET | grep -qx abc

## js-npm-update | javascript | See and install newer versions of npm packages
must: update/upgrade/outdated npm/node_modules/package.json
also: package.json each in packages package dependencies all to latest version a the major all my
src: https://docs.npmjs.com/cli/v11/commands/npm-outdated/ | outdated
alone: 1
says: update stays inside the range of package.json; a new major version you ask for by name.
```bash
npm outdated
npm update                      # inside the ranges of package.json
npm install express@latest      # one package, over its range
```

## css-center | css | Center an element with flexbox
must: center/centre/centering css/flexbox/flex/div
also: a div with horizontally vertically and element flexbox css both
src: https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_flexible_box_layout/Aligning_items_in_a_flex_container | align-items
alone: 1
says: justify-content is the main direction, align-items the other one; the parent needs a height.
```css
.parent {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 100vh;
}
/* or with grid: display: grid; place-items: center; */
```

## css-ellipsis | css | Cut long text with an ellipsis
must: ellipsis/truncate/cut text/css/line
also: long with overflow in one css dots
src: https://developer.mozilla.org/en-US/docs/Web/CSS/text-overflow | text-overflow
says: All three lines are needed; the second rule is for more than one line.
```css
.one { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.three { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 3; overflow: hidden; }
```

## css-dark | css | Follow the dark mode of the system
must: dark css/mode/theme/website
also: mode theme support detect with prefers system in media query
src: https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-color-scheme | prefers-color-scheme
says: Colours as variables, changed in one place; color-scheme also turns fields and scroll bars.
```css
:root { color-scheme: light dark; --bg: #fff; --ink: #111; }
@media (prefers-color-scheme: dark) { :root { --bg: #111; --ink: #eee; } }
body { background: var(--bg); color: var(--ink); }
```

## js-prop-remove | javascript | Remove a property from an object
must: remove/delete/omit/drop property/key/field/attribute object/javascript/js
also: a from an javascript object the without
src: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/delete | delete
says: delete changes the object itself, the second form makes a new one without it.
```js
delete user.password;
const { email, ...rest } = user;      // rest has everything but email
```
test: const user = { password: 1, email: 2, name: 3 };
SNIPPET
assert.deepEqual(rest, { name: 3 });

## js-includes | javascript | Check whether a string contains another
must: contain/contains/includes/substring/has string/substring/text javascript/js/typescript
also: check if whether a another in does case insensitive the
src: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/includes | includes
says: includes minds capitals; lower both sides to leave them out.
```js
if (text.includes("needle")) { /* … */ }
if (text.toLowerCase().includes("Needle".toLowerCase())) { /* … */ }
```
test: const text = "a needle";
SNIPPET

## js-array-remove | javascript | Remove an item from an array
must: remove/delete/drop item/element/value/items/elements/object array javascript/js/typescript
also: a specific an from in by index value the at
src: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/filter | filter
says: filter makes a new array, splice changes the old one; toSpliced takes out by place without touching it.
```js
const without = items.filter((x) => x !== "b");      // every "b"
const i = items.indexOf("b");
if (i !== -1) items.splice(i, 1);                    // the first "b", in place
```
test: const items = ["a", "b", "c", "b"];
SNIPPET
assert.deepEqual([without, items], [["a", "c"], ["a", "c", "b"]]);

## js-array-insert | javascript | Insert an item into an array at a place
must: insert/add array javascript/js/typescript
also: an item element into at a specific index position beginning start the to in push
src: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/splice | splice
says: splice changes the array, toSpliced gives a new one; push adds at the end, unshift at the start.
```js
items.splice(2, 0, "new");                    // at place 2, nothing taken out
const copy = items.toSpliced(0, 0, "first");
```
test: const items = ["a", "b", "c"];
SNIPPET
assert.deepEqual(items, ["a", "b", "new", "c"]); assert.equal(copy[0], "first");

## js-object-loop | javascript | Loop over an object
must: loop/iterate/enumerate/through/over object/keys/properties/entries javascript/js/typescript
also: a an over through or properties of keys and values the all
src: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/entries | Object.entries
says: entries gives name and value and leaves out what is inherited.
```js
for (const [key, value] of Object.entries(prices)) {
  console.log(key, value);
}
```
test: const prices = { a: 1 };
SNIPPET

## js-clipboard | javascript | Copy text to the clipboard
must: clipboard
also: copy to the in javascript text button browser from js a
src: https://developer.mozilla.org/en-US/docs/Web/API/Clipboard/writeText | writeText
alone: 1
says: Only on https and only from a click or another act of the person.
```js
button.addEventListener("click", async () => {
  await navigator.clipboard.writeText("text to copy");
});
```

## js-async-return | javascript | Get the result out of an asynchronous call
must: return/get/access/use async/asynchronous/promise/fetch/await response/result/value/data
also: the from an call function javascript a out of in and
src: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/async_function | await
says: What comes later cannot be returned now: return the promise, and whoever needs the value awaits it.
```js
async function getUser(id) {
  const r = await fetch(`https://api.example.com/items?id=${id}`);
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json();
}
const user = await getUser(1);           // outside a module: getUser(1).then((user) => …)
```

## js-string-replace | javascript | Replace every occurrence in a string
must: replace/replaceall string/text/occurrences/character/word javascript/js/typescript
also: all occurrences of a in the every substring characters
src: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/replaceAll | replaceAll
says: replace with a string changes only the first one.
```js
const out = text.replaceAll("old", "new");
```
test: const text = "old old";
SNIPPET
assert.equal(out, "new new");

## js-to-number | javascript | Turn a string into a number or a boolean
must: convert/parse/turn/cast string/text number/boolean/integer/int/float/bool javascript/js/typescript
also: a to into an or
src: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number | Number(
says: Number("") is 0 and Boolean("false") is true, so check the first and compare for the second.
```js
const n = Number("42.5");
if (Number.isNaN(n)) throw new Error("no number");
const yes = value.toLowerCase() === "true";
```
test: const value = "True";
SNIPPET
assert.deepEqual([n, yes], [42.5, true]);

## js-range | javascript | Make an array of numbers from 0 to n
must: range/numbers/sequence/fill array javascript/js/typescript
also: create an a of from to 1 n containing 0 n make with generate
src: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/from | Array.from
says: Array.from takes a length and a rule for each place.
```js
const n = 5;
const range = Array.from({ length: n }, (_, i) => i + 1);    // [1, 2, 3, 4, 5]
```
test: SNIPPET
assert.deepEqual(range, [1, 2, 3, 4, 5]);

## js-random | javascript | Get a random number or item
must: random/randomly/shuffle javascript/js/typescript
also: a number item integer between two generate get from an array element in pick range numbers whole
src: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Math/random | Math.random
says: For keys and passwords use crypto.getRandomValues, never Math.random.
```js
const between = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;   // both ends count
const one = items[between(0, items.length - 1)];
```
test: const items = ["a"];
SNIPPET
assert.equal(one, "a");

## css-select-none | css | Stop text from being selected
must: selection/select/selecting/highlight/highlighting/selectable css/text
also: disable prevent stop text in css user the from being highlighting
src: https://developer.mozilla.org/en-US/docs/Web/CSS/user-select | user-select
says: Only for things that are clicked, like buttons; text people read should stay selectable.
```css
.button { -webkit-user-select: none; user-select: none; }
```
