## git-undo-commit | git | Undo the last commit and keep the changes
must: undo/uncommit/reverse/take commit git
also: most recent commits last the but keep changes keeping without losing local latest back
src: https://git-scm.com/docs/git-reset | --soft
says: --soft leaves everything staged, without it the changes stay unstaged; only for commits nobody else has yet.
```bash
git reset --soft HEAD~1
```
test: repo; echo 2 > a; git commit -qam two
SNIPPET
test "$(git rev-list --count HEAD)" = 1; git diff --cached --quiet && exit 1 || true

## git-rename-branch | git | Rename a branch, here and on the server
must: rename/change/move branch git
also: local remote the name current a and
src: https://git-scm.com/docs/git-branch | -m
says: The server knows no rename: push the new name, delete the old one.
```bash
git branch -m old-name new-name
git push origin -u new-name
git push origin --delete old-name
```
test: repo; origin; git branch old-name; git push -q origin old-name
SNIPPET
git ls-remote --heads origin | grep -q new-name; ! git ls-remote --heads origin | grep -q old-name

## git-squash | git | Squash the last commits into one
must: squash/combine/merge commit/commits git
also: together last three two several multiple n into one the 3 2 4 5 before
src: https://git-scm.com/docs/git-reset | --soft
says: Go back softly over the commits and commit once; the number is how many. After a push it needs --force-with-lease.
```bash
git reset --soft HEAD~3
git commit -m "one commit for the three"
```
test: repo; for i in 1 2 3; do echo $i > f$i; git add .; git commit -qm $i; done
SNIPPET
test "$(git rev-list --count HEAD)" = 2; test -f f3

## git-delete-branch | git | Delete a branch, here and on the server
must: delete/remove branch git
also: locally remotely local remote a the and both merged from
src: https://git-scm.com/docs/git-branch | -d
says: -d refuses while something is not merged, -D does not ask.
```bash
git branch -d feature
git push origin --delete feature
git fetch --prune               # forget what others deleted
```
test: repo; origin; git branch feature; git push -q origin feature
SNIPPET
! git ls-remote --heads origin | grep -q feature

## git-discard | git | Throw away local changes
must: discard/drop/throw/reset/revert/undo change/changes/modification/edits git
not: tag
also: local uncommitted all in a file my unstaged working directory away the
src: https://git-scm.com/docs/git-restore | restore
says: What was never committed does not come back; look first with git status.
```bash
git restore path/to/file        # one file
git restore --staged --worktree .   # everything git knows
git clean -nd                   # new files: shows them, -fd deletes them
```
test: repo; mkdir -p path/to; echo x > path/to/file; git add .; git commit -qm x; echo y > path/to/file; echo z > a
SNIPPET
git diff --quiet HEAD

## git-stash | git | Put changes aside and take them back
must: stash/stashing
not: only one single file specific
also: git changes save apply pop and restore my work use including untracked files with
src: https://git-scm.com/docs/git-stash | stash
says: -u takes new files with it; pop brings them back and removes the entry.
```bash
git stash push -u -m "half done"
git stash list
git stash pop
```
test: repo; echo n > neu
SNIPPET
test -f neu

## git-amend | git | Change the message of the last commit
must: change/edit/amend/fix/modify/rewrite message/amend git
also: commit existing unpushed messages last commit the latest previous text of
src: https://git-scm.com/docs/git-commit | --amend
says: It makes a new commit in place of the old one, so only before a push, or with --force-with-lease after it.
```bash
git commit --amend -m "the better message"
```
test: repo
SNIPPET
git log -1 --format=%s | grep -q better

## git-revert | git | Take back a commit that is already pushed
must: revert/undo/back pushed/published/public/commit git
also: commit a already that is specific take the
src: https://git-scm.com/docs/git-revert | revert
says: revert adds a commit that does the opposite, so nobody's history breaks.
```bash
git revert --no-edit <commit>
git push
```
test: repo; origin; echo 2 > a; git commit -qam two; git push -qu origin HEAD; sed -i 's/<commit>/HEAD/' x.sh
git revert --no-edit HEAD
grep -q 1 a

## git-cherry-pick | git | Take one commit from another branch
must: cherry-pick/cherry/copy/apply/take commit/pick git
also: a single one from another branch to pick specific onto
src: https://git-scm.com/docs/git-cherry-pick | cherry-pick
says: -x writes into the message where it came from.
```bash
git cherry-pick -x <commit>
```

## git-remote-url | git | Change the address of the remote
must: change/set/update/switch remote/origin git
also: uri repository for a url address the of origin to ssh https
src: https://git-scm.com/docs/git-remote | set-url
says: set-url changes where fetch and push go.
```bash
git remote set-url origin git@github.com:owner/repo.git
git remote -v
```
test: repo; origin
SNIPPET
git remote get-url origin | grep -q owner/repo

## git-diff-files | git | List the files that changed between two branches
must: list/show/see/files/get change/changed/differ/different/diff branch/branches/commits git
also: files file two between the only names name that of compare
src: https://git-scm.com/docs/git-diff | --name-only
says: Three dots compare with the point where the branch began.
```bash
git diff --name-only main...feature
```
test: repo; git checkout -qb feature; echo n > neu; git add .; git commit -qm n
SNIPPET | grep -qx neu

## git-tag | git | Make a tag and push it
must: create/make/add/push/set tag git
also: a and to remote release version the annotated
src: https://git-scm.com/docs/git-tag | -a
says: Tags do not travel with a push by themselves.
```bash
git tag -a v1.2.0 -m "1.2.0"
git push origin v1.2.0
```
test: repo; origin
SNIPPET
git ls-remote --tags origin | grep -q v1.2.0

## git-untrack | git | Stop tracking a file but keep it
must: untrack/stop/remove/ignore/delete/forget track/tracking/tracked/untrack/repository/repo/index/cached git
not: untracked
also: make was now .gitignore gitignore a file but keep it local locally from without deleting the already
src: https://git-scm.com/docs/git-rm | --cached
says: It leaves the next commit and stays on the disk; in older commits it is still to be read.
```bash
git rm --cached secret.env
echo "secret.env" >> .gitignore
git commit -m "stop tracking secret.env" .gitignore
```
test: repo; echo k > secret.env; git add .; git commit -qm k; sed -i 's/ .gitignore$//' x.sh
git rm -q --cached secret.env; echo secret.env >> .gitignore; git add .gitignore; git commit -qm s
test -f secret.env; ! git ls-files | grep -q secret.env

## git-shallow | git | Clone only the newest state of a repository
must: clone shallow/depth/latest/newest/only/without/single
also: git a repository repo history commit the branch state last just
src: https://git-scm.com/docs/git-clone | --depth
says: --depth 1 leaves the history out; fetch --unshallow brings it later.
```bash
git clone --depth 1 https://github.com/owner/repo.git
git clone --depth 1 --branch v2 https://github.com/owner/repo.git   # one branch or tag
```

## git-clone-branch | git | Clone one branch
must: clone branch
also: git a specific certain single one only repository repo
src: https://git-scm.com/docs/git-clone | --branch
says: --single-branch leaves the other branches out.
```bash
git clone --branch develop --single-branch https://github.com/owner/repo.git
```

## git-reflog | git | Get back a deleted branch or a lost commit
must: recover/restore/get/find/undelete delete/deleted/lost/gone git
also: a branch commit back that was accidentally commits
src: https://git-scm.com/docs/git-reflog | reflog
says: git keeps what a branch pointed to for about 90 days; the reflog shows it.
```bash
git reflog                          # find the line before it was gone
git branch rescued <commit>
```

## git-rebase-main | git | Bring a branch up to date with main
must: rebase/update/bring/sync branch/main/master git
also: a with main on onto feature up to date my the latest changes from
src: https://git-scm.com/docs/git-rebase | rebase
says: rebase writes your commits anew on top of main; if others work on the branch, merge instead.
```bash
git fetch origin
git rebase origin/main              # after a conflict: git add <file>, git rebase --continue
git push --force-with-lease
```
test: repo; origin; git push -q origin HEAD:main; git checkout -qb f; echo f > f; git add .; git commit -qm f; git push -qu origin f
SNIPPET

## git-unstage | git | Take a file out of the staging area
must: unstage/undo/remove/reverse add/stage/staged/staging/unstage git
also: before commit a file git from the area all files changes
src: https://git-scm.com/docs/git-restore | --staged
says: The change itself stays in the file.
```bash
git restore --staged path/to/file       # all of them: git restore --staged .
```
test: repo; mkdir -p path/to; echo 1 > path/to/file; git add .; git commit -qm p; echo 2 > path/to/file; git add .
SNIPPET
git diff --cached --quiet; ! git diff --quiet

## git-file-history | git | See who changed a file, and when
must: history/log/changes/blame/who file/line git
also: of a see show the changed commits for that
src: https://git-scm.com/docs/git-log | --follow
says: --follow goes on over a rename; blame names the commit of every line.
```bash
git log --follow --oneline -- path/to/file
git blame path/to/file
```
test: repo; mkdir -p path/to; echo 1 > path/to/file; git add .; git commit -qm p
SNIPPET

## docker-detached | docker | Run a container in the background
must: run/start docker/container detached/background/detach
also: a container in mode the docker
src: https://docs.docker.com/reference/cli/docker/container/run/ | --detach
says: -d gives the terminal back at once; the name is for the commands after it.
```bash
docker run -d --name web -p 8080:80 nginx
```

## docker-logs | docker | Follow the logs of a container
must: log/logs docker/container
also: follow the of a container see show watch view live tail docker last lines running
src: https://docs.docker.com/reference/cli/docker/container/logs/ | --follow
says: -f stays and shows new lines, --tail begins with the last ones.
```bash
docker logs -f --tail 100 <container>
```

## docker-cp | docker | Copy files out of a container or into it
must: copy/cp/get/move file/files/folder/container/host docker/container
also: from a to the host container into out local docker between and file files folder
src: https://docs.docker.com/reference/cli/docker/container/cp/ | docker cp
says: It works on stopped containers too.
```bash
docker cp <container>:/app/report.csv ./report.csv      # out
docker cp ./config.json <container>:/app/config.json    # in
```

## docker-shell | docker | Open a shell in a running container
must: shell/bash/enter/inside/terminal/sh/exec docker/container
also: containers open a in running get into the container docker exec
src: https://docs.docker.com/reference/cli/docker/container/exec/ | docker exec
says: Small images have sh and no bash.
```bash
docker exec -it <container> sh
```

## docker-stop-all | docker | Stop and remove all containers
must: stop/remove/delete/kill all docker/container/containers
also: containers running and docker at once the
src: https://docs.docker.com/reference/cli/docker/container/prune/ | prune
says: The second line deletes only stopped containers; volumes stay.
```bash
docker stop $(docker ps -q)
docker container prune -f
```

## docker-prune | docker | Free disk space that Docker uses
must: clean/free/prune/cleanup/remove/reclaim docker space/disk/unused/dangling/old/system/everything/cache/up
also: up disk space unused images old dangling system all everything used by
src: https://docs.docker.com/reference/cli/docker/system/prune/ | system prune
says: -a also takes images no container uses; --volumes would delete data, so it stands apart.
```bash
docker system df            # what takes the room
docker system prune -a
```

## docker-env | docker | Pass environment variables to a container
must: environment/env docker/container
also: pass set give use variable variables var vars to a container file the run docker add
src: https://docs.docker.com/reference/cli/docker/container/run/ | --env-file
says: A file keeps the values out of the history of your shell.
```bash
docker run -e LOG_LEVEL=debug --env-file .env myapp
```

## docker-volume | docker | Mount a folder into a container
must: mount/bind/share/volume folder/directory/volume/host/data docker/container
also: a into in the local host to with
src: https://docs.docker.com/engine/storage/bind-mounts/ | --mount
says: The first is a folder of yours, the second a volume Docker keeps.
```bash
docker run --mount type=bind,src="$(pwd)"/data,dst=/data myapp
docker run --mount type=volume,src=db,dst=/var/lib/postgresql/data postgres:17
```

## docker-build | docker | Build an image and give it a name
must: build docker/image/dockerfile
also: an image from a dockerfile and tag it with name docker the
src: https://docs.docker.com/reference/cli/docker/buildx/build/ | --tag
says: The dot at the end is the folder whose files the build may use.
```bash
docker build -t myapp:1.0 .
```

## docker-compose-up | docker | Start and rebuild services with Docker Compose
must: compose
also: docker start up run rebuild in the background detached services and restart stop use
src: https://docs.docker.com/reference/cli/docker/compose/up/ | compose up
says: --build builds anew what changed; down stops and removes, volumes stay.
```bash
docker compose up -d --build            # with a name behind it only that service: … --build web
docker compose stop web
docker compose run --rm web sh          # one command in a fresh container
docker compose logs -f
docker compose down
```

## docker-multistage | docker | Make a small image with a multi-stage build
must: multi-stage/multistage/smaller/small/reduce/size docker/image/dockerfile
also: build make image of a node the stage multi docker write
src: https://docs.docker.com/build/building/multi-stage/ | AS build
says: The first stage builds, the second takes only the result.
```dockerfile
FROM node:22 AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:22-slim
WORKDIR /app
COPY --from=build /app/dist ./dist
USER node
CMD ["node", "dist/server.js"]
```

## gha-env | github actions | Set an environment variable in a workflow
must: environment/env github/workflow actions/action/workflow
also: set an variable variables in a workflow github use for step job
src: https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/use-variables | env:
says: env stands at the workflow, a job or a step; GITHUB_ENV hands a value to the steps after it.
```yaml
env:
  LOG_LEVEL: info
jobs:
  build:
    runs-on: ubuntu-latest
    env:
      STAGE: test
    steps:
      - run: echo "VERSION=$(date +%Y.%m.%d)" >> "$GITHUB_ENV"
      - run: echo "$LOG_LEVEL $STAGE $VERSION"
        env:
          ONLY_HERE: "yes"
```

## gha-cache | github actions | Cache dependencies in a workflow
must: cache/caching github/workflow actions/action/workflow
also: dependencies npm node modules pip in a github use speed up packages
src: https://docs.github.com/en/actions/reference/workflows-and-actions/dependency-caching | actions/cache
says: The setup actions do it with one line; actions/cache is for every other folder, and its key changes with the lock file.
```yaml
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with:
          node-version: 22
          cache: npm              # setup-python takes cache: pip in the same way
      - run: npm ci
      - uses: actions/cache@v6
        with:
          path: ~/.cache/mytool
          key: mytool-${{ runner.os }}-${{ hashFiles('**/package-lock.json') }}
```

## gha-schedule | github actions | Run a workflow on a schedule
must: schedule/cron/daily/hourly/nightly/periodically github/workflow actions/action/workflow
also: a run every day hour on at time scheduled github trigger with five fifteen minutes hours week
src: https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows | schedule
says: Times are UTC and only the default branch counts; at full hours it often starts late.
```yaml
on:
  schedule:
    - cron: "17 5 * * 1-5"      # 05:17 UTC, Monday to Friday
  workflow_dispatch:            # and by hand
jobs:
  nightly:
    runs-on: ubuntu-latest
    steps:
      - run: echo "good morning"
```

## gha-matrix | github actions | Test with several versions in a matrix
must: matrix github/workflow actions/action/workflow
also: use a in build test multiple versions strategy with several github
src: https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/run-job-variations | matrix
says: One job for every combination; fail-fast false lets the others finish.
```yaml
jobs:
  test:
    strategy:
      fail-fast: false
      matrix:
        os: [ubuntu-latest, windows-latest]
        node: [20, 22]
    runs-on: ${{ matrix.os }}
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with:
          node-version: ${{ matrix.node }}
      - run: npm test
```

## gha-secret | github actions | Use a secret in a workflow
must: secret/secrets github/workflow actions/action/workflow
also: use a in pass token api key to add github step set access
src: https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/use-secrets | secrets.
says: Hand it over as an environment variable, never inside the text of run.
```yaml
# once, from your machine: gh secret set API_KEY
jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - run: ./deploy.sh
        env:
          API_KEY: ${{ secrets.API_KEY }}
```

## gha-manual | github actions | Start a workflow by hand with inputs
must: manual/manually/dispatch/workflow_dispatch/hand github/workflow actions/action/workflow
also: start trigger run a by with inputs input parameters button github
src: https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows | workflow_dispatch
says: The button appears once the file is on the default branch.
```yaml
on:
  workflow_dispatch:
    inputs:
      stage:
        type: choice
        options: [test, live]
        default: test
jobs:
  go:
    runs-on: ubuntu-latest
    steps:
      - run: echo "$STAGE"
        env:
          STAGE: ${{ inputs.stage }}
```

## gha-paths | github actions | Run a workflow only when certain files change
must: path/paths/files/folder/directory change/changed/changes github/workflow actions/action/workflow
also: run a only when if certain specific in trigger for on file github
src: https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax | paths
says: One path that fits is enough; paths-ignore says it the other way round.
```yaml
on:
  push:
    branches: [main]
    paths:
      - "src/**"
      - "package-lock.json"
```

## gha-artifact | github actions | Keep files of a run and use them in another job
must: artifact/artifacts github/workflow actions/action/workflow
also: upload download an a between jobs share files save build pass github in
src: https://docs.github.com/en/actions/tutorials/store-and-share-data | upload-artifact
says: Every job begins on an empty machine; an artifact carries files over.
```yaml
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - run: mkdir dist && echo hi > dist/a.txt
      - uses: actions/upload-artifact@v7
        with: { name: dist, path: dist/ }
  use:
    needs: build
    runs-on: ubuntu-latest
    steps:
      - uses: actions/download-artifact@v8
        with: { name: dist, path: dist }
```

## gha-output | github actions | Pass a value from one step to the next
must: output/outputs/pass/share github/workflow actions/action/workflow
also: a value from one to another between next set use variable github the in output step steps job
src: https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-commands | GITHUB_OUTPUT
says: The step needs an id; another job reads it through outputs and needs.
```yaml
jobs:
  build:
    runs-on: ubuntu-latest
    outputs:
      version: ${{ steps.v.outputs.version }}
    steps:
      - id: v
        run: echo "version=1.2.3" >> "$GITHUB_OUTPUT"
      - run: echo "${{ steps.v.outputs.version }}"
  next:
    needs: build
    runs-on: ubuntu-latest
    steps:
      - run: echo "${{ needs.build.outputs.version }}"
```

## gha-concurrency | github actions | Stop older runs when a new one starts
must: concurrency/cancel/stop github/workflow actions/action/workflow concurrency/previous/older/old/redundant/duplicate/progress/running
also: previous older running runs run in progress when a new one starts duplicate github redundant
src: https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/control-workflow-concurrency | cancel-in-progress
says: One group per branch; leave cancel-in-progress out where a run must not be cut off, as in a deployment.
```yaml
concurrency:
  group: ${{ github.workflow }}-${{ github.ref }}
  cancel-in-progress: true
```

## git-pull-force | git | Overwrite local files with the state of the server
must: overwrite/force/replace/hard pull/remote/origin/server git
also: local files file git reset to match the changes with from branch my discard and
src: https://git-scm.com/docs/git-reset | --hard
says: Everything that was not committed is gone after this; git stash first if you are not sure.
```bash
git fetch origin
git reset --hard origin/main
```
test: repo; origin; git push -q origin HEAD:main; echo x > a
SNIPPET
grep -qx 1 a

## git-checkout-remote | git | Work on a branch that exists on the server
must: checkout/check/switch/work/get remote/server/origin branch git
also: out a on to from the that exists
src: https://git-scm.com/docs/git-switch | switch
says: switch makes the local branch and ties it to the one on the server.
```bash
git fetch origin
git switch feature
```
test: repo; origin; git push -q origin HEAD:feature
SNIPPET
git branch --show-current | grep -qx feature

## git-file-version | git | Bring one file back to an older state
must: reset/revert/restore/checkout/get file version/revision/commit/older/previous/old/state git
also: a one to specific of an from the back single
src: https://git-scm.com/docs/git-restore | --source
says: Only this file changes; look at the old state first with git show <commit>:path.
```bash
git restore --source=<commit> path/to/file
git show <commit>:path/to/file
```

## git-reset-repo | git | Go back to an earlier commit
must: reset/revert/go/rollback/roll/return previous/earlier/older/specific/old/last commit/repository/state/version git
also: a to repo the back an branch whole project
src: https://git-scm.com/docs/git-revert | revert
says: Pushed already: revert adds the opposite and hurts nobody. Only here: reset --hard throws the later commits away.
```bash
git revert --no-edit <commit>..HEAD      # keeps the history
git reset --hard <commit>                # only when nobody else has the later ones
```

## git-move-commits | git | Move the last commits to a new branch
must: move commit/commits branch git
also: the most recent last to a new another different with from main
src: https://git-scm.com/docs/git-branch | branch
says: The new branch keeps them, then the old one goes back; the number is how many.
```bash
git branch feature           # the new branch holds the commits
git reset --hard HEAD~2      # main goes two back
git switch feature
```
test: repo; for i in 1 2; do echo $i > f$i; git add .; git commit -qm $i; done
SNIPPET
test -f f2; git switch -q main; test ! -f f2

## git-identity | git | Set your name and email for commits
must: name/email/user/username/identity/author git
also: set change config configure my your for and commits global user the
src: https://git-scm.com/docs/git-config | user.name
says: Without --global it holds for this repository only.
```bash
git config --global user.name "Ada Lovelace"
git config --global user.email "ada@example.com"
```

## git-conflict | git | Solve a merge conflict
must: conflict/conflicts git
also: merge solve resolve fix a in the and take theirs ours rebase how keep
src: https://git-scm.com/docs/git-merge | --abort
says: In a rebase, ours and theirs are the other way round.
```bash
git status                          # which files
git checkout --theirs path/to/file  # or --ours, or edit between <<<<<<< and >>>>>>>
git add path/to/file
git commit                          # stop it all: git merge --abort
```

## docker-list | docker | List containers and images
must: list/show/see docker/container/containers/image/images
also: containers images all running in docker stopped and the
src: https://docs.docker.com/reference/cli/docker/container/ls/ | --all
says: Without -a only the running ones.
```bash
docker ps -a
docker images
```

## docker-rmi-all | docker | Delete all images
must: delete/remove image/images all/every docker
also: local docker the at once
src: https://docs.docker.com/reference/cli/docker/image/prune/ | --all
says: The first leaves images that a container still uses, the second takes them too.
```bash
docker image prune -a
docker rmi -f $(docker images -q)
```

## docker-ip | docker | Find the IP address of a container
must: ip/address docker/container
also: get find a the containers from host docker of see show
src: https://docs.docker.com/reference/cli/docker/inspect/ | --format
says: Between containers use the name in a network of your own, the address changes with every start.
```bash
docker inspect -f '{{range .NetworkSettings.Networks}}{{.IPAddress}}{{end}}' <container>
```

## docker-host | docker | Reach the host from inside a container
must: localhost/host connect/reach/access docker/container
also: from inside a of the to machine my service in on host docker how
src: https://docs.docker.com/desktop/features/networking/networking-how-tos/ | host.docker.internal
says: localhost inside is the container itself; the host has a name of its own, on Linux after --add-host.
```bash
docker run --add-host=host.docker.internal:host-gateway myapp
# inside: http://host.docker.internal:3000
```

## docker-look-inside | docker | Look into the files of a container or an image
must: explore/exploring/browse/look/see/inspect/view file/files/filesystem/system docker/container/image
also: a the of container docker system inside contents in into
src: https://docs.docker.com/reference/cli/docker/container/export/ | export
says: The second works without starting anything, also when the image has no shell.
```bash
docker exec <container> ls -la /app
docker export <container> | tar -t | less
docker run --rm --entrypoint sh <image> -c 'ls -la /app'
```

## gha-if-failed | github actions | Run a step only when an earlier one failed
must: fail/failed/failure/if/condition/conditional/always github/workflow actions/action/workflow step/job/steps/previous/run
also: a run only previous has when even github the an of on earlier before
src: https://docs.github.com/en/actions/reference/workflows-and-actions/expressions | failure()
says: failure() after any earlier failure; with an id you can ask for one step.
```yaml
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - id: tests
        run: npm test
      - if: failure() && steps.tests.outcome == 'failure'
        run: echo "the tests failed"
      - if: always()
        run: echo "in any case"
```
