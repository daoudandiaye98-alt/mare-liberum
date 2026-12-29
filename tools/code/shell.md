## sh-list-recursive | shell | List all files in a folder and its subfolders
must: list/find/show/get file/files recursive/recursively/subfolders/subdirectories
also: all in bash linux directory folder and its with extension shell of name
src: https://man7.org/linux/man-pages/man1/find.1.html | -name
alone: 1
says: find goes through every folder below the first one.
```bash
find . -type f
find . -type f -name '*.log'
```
test: mkdir a; touch a/x.log b
SNIPPET | grep -c x.log | grep -qx 2

## sh-du | shell | See how much disk space a folder uses
must: disk/size/big/large/du folder/directory/usage/directories/folders/space
also: check see how much usage of a uses in linux bash the get find largest shell space
src: https://man7.org/linux/man-pages/man1/du.1.html | --max-depth
says: du counts folders, df whole disks.
```bash
du -sh /var/log                          # one folder
du -h --max-depth=1 . | sort -h          # each folder below, the largest last
df -h                                    # what is free
```
test: sed -i 's#/var/log#.#' x.sh
du -sh . ; du -h --max-depth=1 . | sort -h; df -h > /dev/null

## sh-cron | shell | Run a script regularly with cron
must: cron/crontab/every/hourly/daily/schedule cron/crontab/linux/bash/script
also: run a python script every hour with day minute at job schedule linux bash hourly daily on shell command five ten fifteen thirty two 5 10 15 30 minutes hours night midnight week month monday
src: https://man7.org/linux/man-pages/man5/crontab.5.html | minute
alone: 1
says: Minute, hour, day, month, weekday. cron knows neither your folder nor your PATH, so write whole paths.
```bash
crontab -e
# every hour at minute 5
5 * * * * /usr/bin/python3 /home/me/job.py >> /home/me/job.log 2>&1
# every 15 minutes:  */15 * * * *      daily at 06:30:  30 6 * * *
```

## sh-grep | shell | Find text in files
must: find/search/grep text/string/word/grep/pattern file/files/folder/directory
also: specific in all recursively for a containing linux bash the that contain directory shell
src: https://man7.org/linux/man-pages/man1/grep.1.html | --recursive
says: -r goes into folders, -n gives the line, -l only the names of the files.
```bash
grep -rn "needle" src/
grep -rln "needle" --include='*.js' .
```
test: mkdir src; echo "a needle" > src/a.js
SNIPPET | grep -q 'src/a.js:1'

## sh-large-files | shell | Find the largest files
must: find/list/show large/largest/big/biggest/larger/bigger file/files
also: than the in a directory linux bash on disk files over larger than shell
src: https://man7.org/linux/man-pages/man1/find.1.html | -size
says: Everything over 100 MB, the largest last.
```bash
find . -type f -size +100M -exec du -h {} + | sort -h
```
test: SNIPPET

## sh-kill-port | shell | Stop the program that uses a port
must: kill/stop/free/find port process/program/port
also: and locking the a on using process running that uses linux mac bash which 3000 8080 is shell
src: https://man7.org/linux/man-pages/man8/lsof.8.html | -i
alone: 1
says: Look first which program it is, then end it; -9 only when it does not listen.
```bash
lsof -i :3000 -sTCP:LISTEN          # which program
kill $(lsof -t -i :3000 -sTCP:LISTEN)
```

## sh-ports | shell | See which ports are open
must: open/listening/list/used port/ports
also: check see which are show on linux bash all in use a shell
src: https://man7.org/linux/man-pages/man8/ss.8.html | --listening
says: ss is in every Linux; the last column names the program, for all of them with sudo.
```bash
ss -ltnp
```

## sh-sed | shell | Replace text in files
must: replace/substitute/change text/string/word/sed file/files/sed
also: in a with all bash linux the find and recursively multiple shell
src: https://man7.org/linux/man-pages/man1/sed.1.html | --in-place
says: -i.bak keeps the old file beside it; another sign than / saves escaping in paths.
```bash
sed -i.bak 's/old/new/g' file.txt
grep -rl 'old' src/ | xargs sed -i 's/old/new/g'      # in many files
```
test: echo old > file.txt; mkdir src; echo old > src/a
SNIPPET
grep -qx new file.txt; grep -qx new src/a; grep -qx old file.txt.bak

## sh-tar | shell | Pack and unpack a tar.gz
must: tar/tar.gz/tgz/untar/targz
also: create extract unpack pack compress a file files folder directory archive gz how linux open and
src: https://man7.org/linux/man-pages/man1/tar.1.html | --extract
says: c packs, x unpacks, t only looks inside; -C names the folder.
```bash
tar -czf backup.tar.gz folder/
tar -tzf backup.tar.gz
mkdir -p out && tar -xzf backup.tar.gz -C out
```
test: mkdir folder; echo 1 > folder/a
SNIPPET
test -f out/folder/a

## sh-loop-files | shell | Loop over files in Bash
must: loop/iterate/each file/files bash/shell/script/linux
also: over through in a for directory all every the with
src: https://man7.org/linux/man-pages/man1/bash.1.html | for name
says: The quotes keep names with spaces whole; nullglob leaves the loop out when nothing fits.
```bash
shopt -s nullglob
for f in ./*.txt; do
  echo "$f has $(wc -l < "$f") lines"
done
```
test: echo 1 > "a b.txt"
SNIPPET | grep -q 'a b.txt has 1 lines'

## sh-executable | shell | Make a script executable and run it
must: executable/chmod/permission script/file/bash
also: make a and run it give execute linux bash shell the
src: https://www.gnu.org/software/coreutils/manual/html_node/chmod-invocation.html | chmod
says: The first line of the script names the program that reads it.
```bash
chmod +x script.sh
./script.sh
```
test: printf '#!/bin/sh\necho ok\n' > script.sh
SNIPPET | grep -qx ok

## sh-count-lines | shell | Count the lines of files
must: count/number line/lines file/files/linux/bash
also: of in a the linux bash how many shell
src: https://www.gnu.org/software/coreutils/manual/html_node/wc-invocation.html | -l
says: wc -l counts line ends; the second counts over many files.
```bash
wc -l file.txt
find . -name '*.py' -print0 | xargs -0 cat | wc -l
```
test: printf '1\n2\n' > file.txt; cp file.txt a.py
SNIPPET | grep -qx 2

## sh-curl-download | shell | Download a file with curl
must: download/save/get curl/wget/bash/linux/shell/terminal
also: a file with from url the to and follow redirects in line command
src: https://curl.se/docs/manpage.html | --remote-name
says: -f stops on an error page, -L follows, -O keeps the name of the file.
```bash
curl -fsSLO https://example.com/file.zip
curl -fsSL -o other-name.zip https://example.com/file.zip
```

## sh-curl-post | shell | Send JSON with curl
must: post/send json/post curl
also: a request with body data json to http an and header
src: https://curl.se/docs/manpage.html | --json
says: --json sets the method and both headers, from curl 7.82 on; before it, name them yourself.
```bash
curl --json '{"name":"Ada"}' https://api.example.com/items
curl -X POST -H 'content-type: application/json' -d '{"name":"Ada"}' https://api.example.com/items
```
serve: 1
test: SNIPPET | grep -o '"got":{"name":"Ada"}' | wc -l | grep -qx 2

## sh-background | shell | Keep a program running after you log out
must: background/nohup/logout/disconnect/running/keep run/running/process/command/program/script
also: a in the after closing terminal log out ssh linux bash keep shell when i
src: https://www.gnu.org/software/coreutils/manual/html_node/nohup-invocation.html | nohup
says: nohup for once; what shall come back after a restart belongs into systemd.
```bash
nohup ./job.sh > job.log 2>&1 &
```
test: printf '#!/bin/sh\necho ran\n' > job.sh; chmod +x job.sh
SNIPPET
sleep 0.5; grep -q ran job.log

## sh-ssh-key | shell | Make an SSH key and put it on a server
must: ssh generate/create/make/add/set key/keys
also: an a new and pair to server ssh copy for github up
src: https://man.openbsd.org/ssh-keygen | ed25519
alone: 1
says: Only the .pub part ever leaves your machine.
```bash
ssh-keygen -t ed25519 -C "me@example.com"
ssh-copy-id me@server                  # or paste ~/.ssh/id_ed25519.pub at GitHub
```

## sh-scp | shell | Copy files to or from a server
must: copy/transfer/upload/send/download/sync file/files/folder/directory ssh/scp/rsync/server/remote
also: to a from over with the and local linux between
src: https://man7.org/linux/man-pages/man1/rsync.1.html | --archive
alone: 1
says: scp for one file, rsync for folders: it sends only what changed.
```bash
scp report.pdf me@server:/srv/files/
rsync -av --progress ./site/ me@server:/var/www/site/
```

## sh-export | shell | Set an environment variable in the shell
must: set/export/define environment/env/variable variable/variables/env/var bash/linux/shell/terminal/zsh/mac
also: an in the permanently for a permanent
src: https://man7.org/linux/man-pages/man1/bash.1.html | export
says: export holds until the shell closes; for every new one it goes into ~/.bashrc or ~/.zshrc.
```bash
export API_KEY="abc"
echo 'export EDITOR=vim' >> ~/.bashrc
LOG_LEVEL=debug ./job.sh               # for one command only
```

## sh-symlink | shell | Make a symbolic link
must: symlink/symbolic/ln/softlink
also: create make a link to file folder directory linux bash soft in
src: https://man7.org/linux/man-pages/man1/ln.1.html | --symbolic
says: First what exists, then the new name.
```bash
ln -s /path/to/original link-name
```
test: SNIPPET
test -L link-name

## sh-systemd | shell | Restart a service and read its logs
must: service/systemd/systemctl/journalctl restart/start/stop/log/logs/status/enable
also: a and see its linux systemd ubuntu the read view for service check
src: https://man7.org/linux/man-pages/man1/journalctl.1.html | --follow
says: -u names the service, -f stays with it.
```bash
sudo systemctl restart nginx
systemctl status nginx
journalctl -u nginx -f -n 100
```

## jq-field | shell | Take a field out of JSON with jq
must: jq/json select/get/extract/field/filter/read/value/parse jq
also: a field from json with value of nested the in an array using bash
src: https://jqlang.org/manual/ | .foo
says: -r prints the text without quotes; [] goes through a list.
```bash
jq -r '.user.name' data.json
jq -r '.items[].id' data.json
jq '.items[] | select(.price < 10) | {id, price}' data.json
```
test: echo '{"user":{"name":"Ada"},"items":[{"id":1,"price":5},{"id":2,"price":50}]}' > data.json
SNIPPET | head -3 | tr '\n' ' ' | grep -qx 'Ada 1 2 '

## pg-add-column | postgres | Add a column to a table
must: add/create/insert column postgres/postgresql/sql/table
also: a to an existing table in postgres postgresql new sql with default value
src: https://www.postgresql.org/docs/current/sql-altertable.html | ADD
says: A constant default does not rewrite the table (since version 11).
```sql
ALTER TABLE users ADD COLUMN IF NOT EXISTS country text NOT NULL DEFAULT 'DE';
```
test: CREATE TABLE users(id int); INSERT INTO users VALUES (1);
SNIPPET
SELECT 1/(count(*)) FROM users WHERE country='DE';

## pg-index-concurrently | postgres | Create an index without locking the table
must: index postgres/postgresql/sql
also: create an add without locking the table in on concurrently blocking writes large live
src: https://www.postgresql.org/docs/current/sql-createindex.html | CONCURRENTLY
says: Writes go on meanwhile; not inside a transaction. If it breaks off, an INVALID index stays: drop it and begin again.
```sql
CREATE INDEX CONCURRENTLY IF NOT EXISTS orders_customer_idx ON orders (customer_id);
```
test: CREATE TABLE orders(customer_id int);
SNIPPET
SELECT 1/(count(*)) FROM pg_indexes WHERE indexname='orders_customer_idx';

## pg-upsert | postgres | Insert a row or update it when it exists
must: upsert/insert/conflict upsert/update/exists/exist/conflict/duplicate
also: a row in postgres postgresql insert or update if it on already sql into do nothing when
src: https://www.postgresql.org/docs/current/sql-insert.html | ON CONFLICT
says: The column needs a unique index; excluded is the row that was to go in.
```sql
INSERT INTO stock (sku, amount) VALUES ('A-1', 5)
ON CONFLICT (sku) DO UPDATE SET amount = stock.amount + excluded.amount
RETURNING *;
```
test: CREATE TABLE stock(sku text PRIMARY KEY, amount int); INSERT INTO stock VALUES ('A-1',2);
SNIPPET
SELECT 1/(count(*)) FROM stock WHERE amount=7;

## pg-delete-duplicates | postgres | Delete duplicate rows and keep one
must: delete/remove duplicate/duplicates/dupes postgres/postgresql/sql
also: rows row from a table in but keep one the first sql
src: https://www.postgresql.org/docs/current/sql-delete.html | USING
says: The lowest id of each group stays; a unique index afterwards keeps it so.
```sql
DELETE FROM users a USING users b
WHERE a.email = b.email AND a.id > b.id;
```
test: CREATE TABLE users(id int, email text); INSERT INTO users VALUES (1,'a'),(2,'a'),(3,'b');
SNIPPET
SELECT 1/(CASE WHEN count(*)=2 THEN 1 ELSE 0 END) FROM users;

## pg-list-tables | postgres | List all tables and their sizes
must: list/show/see/size table/tables postgres/postgresql/psql
also: all in a database and their sizes the of schema sql get
src: https://www.postgresql.org/docs/current/functions-admin.html | pg_total_relation_size
says: In psql \dt+ is enough; the query works everywhere.
```sql
SELECT relname AS name, pg_size_pretty(pg_total_relation_size(relid)) AS size, n_live_tup AS rows
FROM pg_stat_user_tables ORDER BY pg_total_relation_size(relid) DESC;
```
test: CREATE TABLE t(a int);
SNIPPET

## pg-dump | postgres | Back up a database and bring it back
must: backup/dump/restore/export/copy/back postgres/postgresql/pg_dump
also: a database and up to file import sql
src: https://www.postgresql.org/docs/current/app-pgdump.html | --format
says: The custom format is packed and can be brought back in parts.
```bash
pg_dump -Fc -d mydb -f mydb.dump
createdb mydb_new
pg_restore -d mydb_new --no-owner mydb.dump
```
pg: 1
test: createdb mydb; psql -qd mydb -c 'create table t(a int); insert into t values (4)'
SNIPPET
psql -Atd mydb_new -c 'select a from t' | grep -qx 4

## pg-rename-column | postgres | Rename a column
must: rename/change column postgres/postgresql/sql
also: a in the name of table sql an
src: https://www.postgresql.org/docs/current/sql-altertable.html | RENAME
says: At once and without a rewrite; code that asks for the old name breaks at the same moment.
```sql
ALTER TABLE users RENAME COLUMN mail TO email;
```
test: CREATE TABLE users(mail text);
SNIPPET
SELECT email FROM users;

## pg-jsonb | postgres | Query a field inside a JSON column
must: json/jsonb postgres/postgresql
also: query a field in inside column select from value key postgres sql nested filter by the
src: https://www.postgresql.org/docs/current/functions-json.html | ->>
says: ->> gives text, -> gives JSON; @> can use a GIN index.
```sql
SELECT data->>'name' AS name, (data->'address'->>'zip') AS zip
FROM people
WHERE data @> '{"active": true}';
```
test: CREATE TABLE people(data jsonb); INSERT INTO people VALUES ('{"name":"Ada","active":true,"address":{"zip":"5"}}');
SNIPPET
SELECT 1/(count(*)) FROM people WHERE data->'address'->>'zip'='5';

## pg-latest-per-group | postgres | Get the newest row of each group
must: latest/newest/last/first/most/recent per/each/group/every row/rows/record
also: by postgres postgresql get select the row rows of for each group per recent in one user record sql most
src: https://www.postgresql.org/docs/current/sql-select.html | DISTINCT ON
says: The order begins with the group; the first row of each stays.
```sql
SELECT DISTINCT ON (customer_id) *
FROM orders
ORDER BY customer_id, created_at DESC;
```
test: CREATE TABLE orders(customer_id int, created_at int); INSERT INTO orders VALUES (1,1),(1,2),(2,1);
SNIPPET

## pg-kill-query | postgres | See running queries and stop one
must: running/long/kill/cancel/stop query/queries postgres/postgresql
also: a slow see show find list and long the active in terminate that
src: https://www.postgresql.org/docs/current/functions-admin.html | pg_cancel_backend
says: cancel ends the query, terminate the whole connection.
```sql
SELECT pid, now() - query_start AS runs, state, left(query, 80) AS query
FROM pg_stat_activity WHERE state <> 'idle' ORDER BY runs DESC;

SELECT pg_cancel_backend(12345);       -- if that is not enough: pg_terminate_backend
```
test: SNIPPET

## pg-user | postgres | Create a user who may only read
must: create/add/make/grant user/role/readonly/read-only/privileges/permissions postgres/postgresql
also: a new and with read only access grant to database the in give
src: https://www.postgresql.org/docs/current/sql-grant.html | SELECT
says: The last line is for tables that come later.
```sql
CREATE ROLE reader LOGIN PASSWORD 'change-me';
GRANT USAGE ON SCHEMA public TO reader;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO reader;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT ON TABLES TO reader;
```
test: SNIPPET

## pg-explain | postgres | Find out why a query is slow
must: why/explain/analyze/optimize/speed/performance/faster query/queries postgres/postgresql/sql
also: a slow make running is in the find out up plan how
src: https://www.postgresql.org/docs/current/using-explain.html | EXPLAIN ANALYZE
says: ANALYZE really runs the query. Look for a Seq Scan over many rows and for estimates far from the count.
```sql
EXPLAIN (ANALYZE, BUFFERS)
SELECT * FROM orders WHERE customer_id = 42;
```
test: CREATE TABLE orders(customer_id int);
SNIPPET

## sh-file-exists | shell | Check whether a file exists in Bash
must: check/tell/test/if/whether/know file/directory/folder exist/exists bash/shell/script/linux
also: a does not in or the regular
src: https://man7.org/linux/man-pages/man1/test.1.html | regular file
says: -f a file, -d a folder, -e either; the sign ! turns it round.
```bash
if [[ -f config.json ]]; then echo "there"; fi
if [[ ! -d out ]]; then mkdir out; fi
```
test: touch config.json
SNIPPET | grep -qx there

## sh-program-exists | shell | Check whether a program is installed
must: check/if/whether/test program/command/tool/installed exist/exists/installed/available bash/shell/script/linux
also: a is from in the
src: https://man7.org/linux/man-pages/man1/bash.1.html | command
says: command -v is built in; which is not on every machine.
```bash
if ! command -v jq >/dev/null; then
  echo "jq is missing" >&2; exit 1
fi
```
test: SNIPPET

## sh-prompt | shell | Ask yes or no in a script
must: prompt/ask/confirm/yes/question bash/shell/script/linux
also: for yes no cancel input in a user or confirmation the
src: https://man7.org/linux/man-pages/man1/bash.1.html | read
says: Enter alone counts as no here.
```bash
read -r -p "Go on? [y/N] " a
if [[ $a == [yY]* ]]; then echo "going on"; else echo "stopped"; fi
```
test: echo y | SNIPPET | grep -q 'going on'

## sh-concat | shell | Join strings in Bash
must: concatenate/join/append/concat/combine string/strings/variable/variables bash/shell
also: in two and the to a
src: https://man7.org/linux/man-pages/man1/bash.1.html | +=
says: Written one after the other is joined; braces where a letter follows the name.
```bash
a="Hello"; b="World"
c="$a, ${b}!"
c+=" Again."
echo "$c"
```
test: SNIPPET | grep -qx 'Hello, World! Again.'

## sh-filename | shell | Take a file name apart in Bash
must: filename/basename/extension/file bash/shell extension/name/basename/filename/path
also: extract get and in from a the without file of
src: https://man7.org/linux/man-pages/man1/dash.1.html | Suffix Pattern
says: ## cuts from the front, % from the back; the doubled sign takes the longest piece.
```bash
p="/srv/data/report.tar.gz"
name="${p##*/}"       # report.tar.gz
ext="${name##*.}"     # gz
stem="${name%.*}"     # report.tar
dir="${p%/*}"         # /srv/data
echo "$name $ext $stem $dir"
```
test: SNIPPET | grep -qx 'report.tar.gz gz report.tar /srv/data'

## sh-split | shell | Split a string in Bash
must: split string/text/variable bash/shell
also: a on delimiter in by comma into an array separator the
src: https://man7.org/linux/man-pages/man1/bash.1.html | IFS
says: IFS set in front of read holds for this one line only.
```bash
IFS=',' read -r -a parts <<< "red,green,blue"
echo "${parts[1]}"
printf '%s\n' "${parts[@]}"
```
test: SNIPPET | head -1 | grep -qx green

## sh-loop-array | shell | Loop over a list in Bash
must: loop/iterate array/strings/list/words/range/numbers bash/shell
also: through an of in over a the string variables defined by numbers from to do i
src: https://man7.org/linux/man-pages/man1/bash.1.html | for
says: With the quotes an item with a space stays one item.
```bash
names=("Ada" "Grace Hopper")
for n in "${names[@]}"; do echo "$n"; done

last=3
for ((i = 1; i <= last; i++)); do echo "$i"; done
```
test: SNIPPET | grep -qx 'Grace Hopper'

## sh-capture | shell | Put the output of a command into a variable
must: output/result variable bash/shell/script/linux
also: set a to the of command in store save capture assign into
src: https://man7.org/linux/man-pages/man1/bash.1.html | Command Substitution
says: No spaces around the equals sign; the last line break falls away.
```bash
files="$(ls | wc -l)"
echo "there are $files"
```
test: SNIPPET | grep -q 'there are'

## sh-find-exclude | shell | Leave a folder out with find
must: exclude/ignore/skip/except find/grep
also: a directory folder when using with in node_modules how linux from
src: https://man7.org/linux/man-pages/man1/find.1.html | -prune
says: -prune does not even go in, so it is fast; grep has --exclude-dir.
```bash
find . -path ./node_modules -prune -o -type f -name '*.js' -print
grep -rn --exclude-dir=node_modules "needle" .
```
test: mkdir node_modules; echo needle > node_modules/a.js; echo needle > b.js
o="$(SNIPPET)"; ! grep -q node_modules <<< "$o"; grep -q b.js <<< "$o"

## sh-date | shell | Print the date in a form of your own
must: date/time/timestamp bash/shell/linux
also: format current get in a filename print the now with iso today utc
src: https://man7.org/linux/man-pages/man1/date.1.html | %Y
says: -u gives UTC; no colons in file names, Windows refuses them.
```bash
date -u +%Y-%m-%dT%H:%M:%SZ
cp data.db "data-$(date +%F).db"
```
test: touch data.db
SNIPPET
ls data-20*.db > /dev/null

## pg-psql | postgres | Find your way in psql
must: psql
also: exit quit leave list databases connect show tables describe commands from command line utility postgres postgresql use the how all and
src: https://www.postgresql.org/docs/current/app-psql.html | \q
alone: 1
says: Everything with a backslash is a command of psql itself and needs no semicolon.
```text
\q          leave
\l          databases
\c mydb     change to another one
\dt         tables
\d users    columns and indexes of a table
\x          wide rows one below the other
```

## pg-password | postgres | Change the password of a user
must: password postgres/postgresql
also: change set reset user a the role for default forgot of
src: https://www.postgresql.org/docs/current/sql-alterrole.html | PASSWORD
says: \password asks for it, so it stands in no log and in no history.
```sql
\password app
-- or: ALTER ROLE app WITH PASSWORD 'new-password';
```

## pg-drop-db | postgres | Delete a database that is in use
must: drop/delete/remove database postgres/postgresql/sql
also: a if there are active connections to it in use the force with
src: https://www.postgresql.org/docs/current/sql-dropdatabase.html | FORCE
says: FORCE ends the open connections first (since version 13). There is no way back.
```sql
DROP DATABASE IF EXISTS old_db WITH (FORCE);
```
test: CREATE DATABASE old_db;
SNIPPET

## pg-copy-table | postgres | Copy a table into another database
must: copy/move/transfer table postgres/postgresql
also: a from one database to another in the into other between
src: https://www.postgresql.org/docs/current/app-pgdump.html | --table
says: Structure, rows and indexes go over; -a would take only the rows.
```bash
pg_dump -t users source_db | psql target_db
```
pg: 1
test: createdb source_db; createdb target_db; psql -qd source_db -c 'create table users(a int); insert into users values (4)'
SNIPPET > /dev/null
psql -Atd target_db -c 'select a from users' | grep -qx 4

## pg-create-db | postgres | Create a database and its owner
must: create/make database postgres/postgresql
also: a new and its owner with user in the for
src: https://www.postgresql.org/docs/current/sql-createdatabase.html | OWNER
says: Not inside a transaction.
```sql
CREATE ROLE app LOGIN PASSWORD 'change-me';
CREATE DATABASE shop OWNER app;
```
test: SNIPPET
DROP DATABASE shop; DROP ROLE app;

## pg-log | postgres | Log queries
must: log/logging query/queries/statement/statements postgres/postgresql
also: all the to slow how in
src: https://www.postgresql.org/docs/current/runtime-config-logging.html | log_min_duration_statement
says: Only what takes longer than a quarter of a second; 0 writes down every query.
```sql
ALTER SYSTEM SET log_min_duration_statement = '250ms';
SELECT pg_reload_conf();
```
test: SNIPPET
ALTER SYSTEM RESET log_min_duration_statement;
