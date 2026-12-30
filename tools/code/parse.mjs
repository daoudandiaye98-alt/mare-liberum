// the form of the code book as it is written (tools/code/*.md): head, the words it is found by, the official page with the words it has to hold, the snippet, its test
export function parseBook(text) {
  return text.split(/^## /m).slice(1).map((part) => {
    const [head, ...rest] = part.split('\n'), [id, area, title] = head.split(' | ').map((s) => s.trim()), body = rest.join('\n'), m = /```(\w+)\n([\s\S]*?)```\n?/.exec(body), top = body.slice(0, m.index), after = body.slice(m.index + m[0].length), f = (k) => new RegExp(`^${k}: (.*)$`, 'm').exec(top)?.[1]?.trim();
    const [source, proof] = (f('src') || '').split(' | '), t = /^test: ([\s\S]*)$/m.exec(after)?.[1]?.trimEnd();
    return { id, area, title, must: f('must'), also: f('also') || '', ...(f('not') ? { not: f('not') } : {}), ...(f('alone') ? { alone: true } : {}), says: f('says'), lang: m[1], code: m[2].trimEnd(), source, proof, ...(f('given') ? { given: f('given').replace(/\\n/g, '\n') } : {}), serve: /^serve: 1/m.test(after), models: /^models: 1/m.test(after), pg: /^pg: 1/m.test(after), test: t === undefined ? null : t };
  });
}
