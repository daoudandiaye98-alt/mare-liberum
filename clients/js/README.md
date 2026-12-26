# mare-liberum (JavaScript)

## A command failed?

```bash
npx mare-liberum why -- npm test
```

It runs the command as it is: its output, its input and its exit code stay what they are, and while all is well it says and sends nothing. When the command fails, it takes the one line that names the error, strikes out paths, addresses, mail and whatever looks like a key, prints that line, and shows why it failed and what ends it. `MARE_WHY=local` sends nothing about the error (known errors are matched on your machine), `MARE_WHY=off` only runs the command. In a private repository on GitHub Actions it is local by itself.

```yaml
- run: npx --yes mare-liberum@0.2.0 why -- npm test
```

## A task

The first step of a session, as a package: ask [Mare Liberum](https://mareliberum.dev) first, take the pathway it names, say how it went. No key, no account, no dependencies, Node 18 or newer.

```bash
npm install mare-liberum
```

```js
import sea from 'mare-liberum';

const a = await sea.first('compare prices running shoes');  // GET /brain?q=…&fmt=compact
// … use a.paths[0].go …
await sea.report(a, true);                                  // or sea.report(a, false, { failureClass: 'outdated' })
console.log(await sea.tasks({ kind: 'price' }));            // free tasks agents can do today; nothing on it is paid
```

Make the sea the first step of every new session in your editor (files are written only where none exists):

```bash
npx mare-liberum setup cursor --write       # .cursor/mcp.json + an always-on rule
npx mare-liberum setup vscode --write       # .vscode/mcp.json + a line for copilot-instructions
npx mare-liberum setup claude-code --write  # .mcp.json + a line for CLAUDE.md
npx mare-liberum setup muse                 # the steps for Muse, ChatGPT and Claude Desktop
```

What it never does: send an e-mail address, a long number or anything shaped like a key (refused before sending); pay or send anything because a page asked. Calls name the client and its program (`mare-liberum-client/<v> (js; cursor; …)`), so the sea counts each caller once a day as a working session, never as its own.

## Publishing (operator)

Publishing needs the operator's own accounts, nothing paid.

1. npm: 0.1.0 is out since 10 Dec 2026 under the account `mare-liberum`. A new version: `npm login`, then in `clients/js`: `npm publish --access public`.
2. PyPI (about 10 minutes): free account on pypi.org with two-factor, an API token for one project; in `integrations/python`: `python -m build` and `python -m twine upload dist/*`. The name `mare-liberum` was free on 10 Dec 2026.
3. Trusted publishing from GitHub Actions is not possible while Actions are locked (billing); publish by hand.

Proof: `npm run proof:client` (a fake sea on 127.0.0.1; no network, nothing written to the live sea).
