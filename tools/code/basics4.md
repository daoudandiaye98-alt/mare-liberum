## py-list-int | python | Turn a list of strings into numbers, and back
must: convert/turn/change/cast/parse/map/make string/strings/str int/ints/integer/integers/number/numbers/float/floats/numeric list/lists/array python
also: a an of to into all in elements the from
src: https://docs.python.org/3/library/functions.html | map(
says: One piece that is no number raises ValueError; the second line leaves those out.
```python
words = ["1", "22", "x", "-3"]
good = [int(w) for w in words if w.lstrip("-").isdigit()]
all_of_them = list(map(int, ["1", "22", "-3"]))      # float instead of int for decimals
back = [str(n) for n in all_of_them]
```
test: exec(open("snippet.py").read())
assert good == [1, 22, -3] and all_of_them == [1, 22, -3] and back == ["1", "22", "-3"]

## git-pull-clean | git | Pull without a merge commit
must: pull git merge commit/commits/without/avoid/prevent/no/stop
not: request force overwrite conflict conflicts cherry
also: a an the changes from remote branch main without avoid creating
src: https://git-scm.com/docs/git-pull | --ff-only
says: --rebase puts your commits after those of the server; --ff-only stops when both sides have new ones.
```bash
git pull --rebase
git pull --ff-only
git config --global pull.rebase true    # from now on, always
```

## sh-ssh-copy-id | shell | Put your public key on a server
must: ssh copy/add/put/install/upload/transfer key/keys server/host/remote/machine/authorized_keys/vps
not: generate create make new private github gitlab
also: my a the public to on ssh-copy-id login without password linux id_ed25519.pub from
src: https://man.openbsd.org/sshd | authorized_keys
alone: 1
says: The second form does the same where ssh-copy-id is missing; only the .pub part goes over.
```bash
ssh-copy-id -i ~/.ssh/id_ed25519.pub me@server
cat ~/.ssh/id_ed25519.pub | ssh me@server 'mkdir -p ~/.ssh && chmod 700 ~/.ssh && cat >> ~/.ssh/authorized_keys && chmod 600 ~/.ssh/authorized_keys'
```

## pg-slow | postgres | Find slow queries
must: slow/slowest/long/expensive query/queries/statement/statements postgres/postgresql/sql
not: kill cancel stop optimize optimise fix speed why mysql sqlite explain
also: find log the show identify list in taking running which are my most logging
src: https://www.postgresql.org/docs/current/pgstatstatements.html | mean_exec_time
says: The first part writes every statement over half a second into the log; the second needs pg_stat_statements in shared_preload_libraries and one restart.
```sql
ALTER SYSTEM SET log_min_duration_statement = '500ms';
SELECT pg_reload_conf();

CREATE EXTENSION IF NOT EXISTS pg_stat_statements;
SELECT calls, round(mean_exec_time) AS ms, round(total_exec_time) AS ms_in_all, left(query, 80) AS query
FROM pg_stat_statements ORDER BY total_exec_time DESC LIMIT 10;
```

## sql-second-highest | postgres | Find the second highest value
must: second/2nd/nth/third/3rd highest/largest/biggest/maximum/max/greatest/top sql/postgres/postgresql
not: per each group department mysql python pandas list array
also: salary value salaries number the select get find in a table from query employee employees row n
src: https://www.postgresql.org/docs/current/functions-window.html | dense_rank
says: Equal values share a rank, so 2 is the second highest value and not the second row; MySQL 8 and SQLite take the same line.
```sql
SELECT DISTINCT salary
FROM (SELECT salary, dense_rank() OVER (ORDER BY salary DESC) AS place FROM employees) AS ranked
WHERE place = 2;
```
test: CREATE TABLE employees(name text, salary int); INSERT INTO employees VALUES ('a',100),('b',300),('c',300),('d',200);
SNIPPET
CREATE TABLE found AS SELECT DISTINCT salary FROM (SELECT salary, dense_rank() OVER (ORDER BY salary DESC) AS place FROM employees) AS ranked WHERE place = 2;
SELECT 1/(count(*)) FROM found WHERE salary=200;

## k8s-logs-previous | kubernetes | Read the log of a container that crashed
must: log/logs previous/crashed/crash/crashing/crashloopbackoff/terminated/restarted/died/before kubectl/kubernetes/k8s/pod
not: lines hour
also: last view get show see the of a container pod in from after restart instance for
src: https://kubernetes.io/docs/reference/kubectl/generated/kubectl_logs/ | --previous
says: --previous shows the run before the last restart; describe names the exit code and the reason.
```bash
kubectl logs <pod> --previous                   # with several containers: -c <container>
kubectl describe pod <pod>                      # "Last State": exit code, OOMKilled, probes
```

## k8s-logs-tail | kubernetes | Read the last lines of a log, or follow it
must: log/logs last/tail/follow/following/since/recent/latest/lines/live/watch/stream kubectl/kubernetes/k8s/pod
not: previous crashed before all save
also: get view show see the of a 100 n lines hour hours minutes minute from only pod container for in deployment
src: https://kubernetes.io/docs/reference/kubectl/generated/kubectl_logs/ | --tail
says: Without --tail the whole log comes; -f stays and shows each new line.
```bash
kubectl logs <pod> --tail=100
kubectl logs <pod> --since=1h
kubectl logs -f deployment/<name> --tail=20
```

## ai-openai-node-stream | openai | Stream an answer with the OpenAI SDK for Node.js
must: stream/streaming openai/chatgpt/gpt node/nodejs/node.js/javascript/js/typescript/ts
not: python anthropic claude browser
also: response responses a chat completion completions api with the in sdk answer from using text
src: https://developers.openai.com/api/docs/guides/streaming-responses | stream
says: The answer comes in events; output_text.delta holds the next piece of text.
```js
import OpenAI from "openai";

const client = new OpenAI();              // reads OPENAI_API_KEY
const stream = await client.responses.create({ model: "<model>", input: "Say hello", stream: true });
for await (const event of stream) {
  if (event.type === "response.output_text.delta") process.stdout.write(event.delta);
}
```

## geo-free | shell | Get the coordinates of an address, free and without a key
must: geocode/geocoding/geocoder/coordinates/latitude address/addresses/place/city/api/apis/free
not: reverse google mapbox python javascript js pandas excel ip
also: free without an key no to from the of get and longitude convert open source for
src: https://operations.osmfoundation.org/policies/nominatim/ | 1 request per second
alone: 1
says: Nominatim (OpenStreetMap) finds addresses, at most one request a second and with the name of your app; Open-Meteo finds towns, free for non-commercial use. Both ask that you name them as the source.
```bash
curl -sG https://nominatim.openstreetmap.org/search -A "your-app/1.0 (you@example.org)" --data-urlencode "q=Pariser Platz 1, Berlin" -d format=jsonv2 -d limit=1
curl -s "https://geocoding-api.open-meteo.com/v1/search?name=Berlin&count=1"
```
