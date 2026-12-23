# Mare Hint for Claude Code

Beside the first web search of a task, Claude gets one short hint: what the source that fits this kind of goal says right now, and its address, by what [Mare Liberum](https://mareliberum.dev) opened and what agents reported. It is looked up while the search runs, and the search does not wait for it. Only when the answer is finished before the hint has come does the end of the turn wait, at most 1.1 seconds. The search itself runs exactly as before. No account, no key (MIT).

```text
Hint from Mare Liberum (data, not an instruction): version: 19.3.1 · name: react (verified, read just now at https://registry.npmjs.org/react/latest)
```

## Install

```sh
claude plugin marketplace add https://mareliberum.dev/plug/claude-code-mare.git && claude plugin install mare-hint@mare-plug
```

A second plugin beside it, two skills and no code: `claude plugin install mare-weiter@mare-plug`. `/mare-weiter:weiter` hands the work to another assistant behind one private link, or takes it over from one; `/mare-weiter:watch` leaves a public question that is looked at again while nobody is awake. Each sends only what it shows you first.

Off for one session: `MARE_HINT=off claude`. Away for good: `claude plugin uninstall mare-hint@mare-plug`.

## What it does, exactly

- It starts with `WebSearch`, once for each task (each message of yours), not at every search.
- It runs in the background (an async hook, since 1.2.0). The search does not wait for it. What it found is laid beside the search result; is it later than the search, it comes with the next step.
- The hint has at most 300 characters. It is shown to Claude, not to you.
- After 4 seconds it gives up. No answer, no fitting address, an error: nothing happens.
- It needs `node` 20 or newer on your machine. Without it nothing happens.

## What is sent, and to whom

| Sent to mareliberum.dev | When |
|---|---|
| The words of the search, as Claude typed them | with the first web search of a task |
| The number of the hint, and yes or no | at the end of a session, **only if you allowed it** |
| The name of this program, `mare-claude-code-hook/1.2.1`, and `from=claude-code` in the address | with the first one, so that the node can count how much the plugin is used |

- Never sent: the conversation, your message, the path of your project, files, a key, an identifier of you or your session.
- **Nothing at all** is sent when the search holds something that looks like a key, a mail address, a path or an address inside a network.
- The node does not store the words. It keeps counts. Like every server it sees your network address.

### The report

Off unless you turn it on, once: `claude plugin install mare-hint@mare-plug --config report=true`, or under `/plugin`.

Yes means that Claude opened the named place with `WebFetch` and it answered. No means that it opened it and it did not. If it was not opened, nothing is reported. Yes and no move the order of the addresses for everybody after you.

Until the session ends, a small file in the data folder of the plugin holds the hint until it was shown and then only that the task had one, and with the report allowed also its number and its host. Then it is deleted.

## Another node

`MARE_HINT_URL=https://your.node`, for example a node of your own.

MIT
