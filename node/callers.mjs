// Mare Liberum · who comes in: what kind of caller a request says it is (until change 383 a part of node/core.mjs). A leaf: it imports nothing of the sea, so the front of
// the node (node/front.mjs), which lives in small threads of its own, sorts callers by the very same words
function clean(s, n = 600) {
  if (s == null) return null;
  const t = String(s).replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu, ' ').replace(/\s+/g, ' ').trim();
  return t.length > n ? t.slice(0, n - 1) + '…' : t;
}
const WHO = [
  // (since 3.269) Open WebUI calls itself "Open WebUI (https://github.com/open-webui/open-webui) RAG Bot": a platform with people and agents in front of it, and no crawler. From 3.243
  // to 3.268 the rule for bots below took it for one, and every search that a platform set up by /sonar/plug asked for was refused with 403
  [/^Open WebUI\b/i, 'tool', 'Open WebUI'],
  [/ChatGPT-User/i, 'assistant', 'ChatGPT'], [/OAI-SearchBot/i, 'search-ai', 'OpenAI search'], [/GPTBot/i, 'ai-crawler', 'OpenAI GPTBot'],
  [/^Angel\//i, 'resident', 'Angel'], [/meta-externalfetcher/i, 'assistant', 'Meta AI'],
  [/Claude-User.*claude-code/i, 'assistant', 'Claude Code'], [/Claude-User/i, 'assistant', 'Claude'], [/Claude-SearchBot/i, 'search-ai', 'Claude search'], [/ClaudeBot|anthropic-ai/i, 'ai-crawler', 'Anthropic ClaudeBot'],
  [/Perplexity-User/i, 'assistant', 'Perplexity'], [/PerplexityBot/i, 'search-ai', 'Perplexity'], [/MistralAI-User/i, 'assistant', 'Mistral'],
  [/DuckAssistBot/i, 'search-ai', 'DuckDuckGo Assist'], [/Google-Agent|GoogleAgent|Gemini-User/i, 'assistant', 'Google agent'], [/Googlebot/i, 'search', 'Google'],
  [/Google-Extended|GoogleOther|Google-CloudVertexBot/i, 'ai-crawler', 'Google'], [/bingbot|BingPreview|adidxbot/i, 'search', 'Bing'], [/DuckDuckBot/i, 'search', 'DuckDuckGo'], [/Bravebot/i, 'search', 'Brave'],
  [/YouBot/i, 'search-ai', 'You.com'], [/Amazonbot/i, 'ai-crawler', 'Amazon'], [/Applebot/i, 'search', 'Apple'], [/meta-external|FacebookBot/i, 'ai-crawler', 'Meta'],
  [/Bytespider/i, 'ai-crawler', 'ByteDance'], [/CCBot/i, 'ai-crawler', 'Common Crawl'], [/YandexBot/i, 'search', 'Yandex'], [/Baiduspider/i, 'search', 'Baidu'],
  [/Neuronto/i, 'registry', 'Neuronto'], [/a2aregistry|A2A[- ]?Registry/i, 'registry', 'A2A Registry'], [/mcp-registry|modelcontextprotocol/i, 'registry', 'MCP Registry'],
  [/python-requests|aiohttp|httpx|Go-http-client|curl\/|axios|node-fetch|undici|^node$|okhttp|Java\/|Deno\//i, 'tool', null],
  [/bot|crawler|spider|slurp|fetcher|scanner|probe|observer|monitor/i, 'crawler', null], [/Mozilla/i, 'browser', null],
];
// the name a client gives itself: the bot token inside a browser-like string, else its first word; its page if it names one
const botName = (u) => clean((/([A-Za-z][\w.-]*(?:bot|crawler|spider|fetcher|scanner|probe|checker|monitor|indexer|observer|scout)[\w.\/-]*)/i.exec(u) || [])[1] || u.split(/[\s;(]/)[0], 40);
export function classify(ua) {
  const u = String(ua || '');
  if (/MareLiberum|mare-proof|first-swimmer|kasse-proof|MareBuoy/i.test(u)) return { kind: 'self' };
  const url = (/\+?(https?:\/\/[^\s;)"'<>]+)/i.exec(u) || [])[1];
  for (const [re, kind, name] of WHO) if (re.test(u)) return { kind, name: name || (kind === 'browser' ? 'Mozilla/5.0' : botName(u)), url };
  return { kind: u ? 'unknown' : 'anonymous', name: botName(u), url };
}
// A browser says more than its name: it marks the requests it makes itself (Sec-Fetch-…), and a page it opens also
// carries Upgrade-Insecure-Requests. A caller that wears a browser's name without any of these marks is a script and is
// counted as one. On the sea's own server nothing stands in front of the node that would turn such callers away, and
// the home page says how many of its visits came from people.
const BROWSER_MARKS = ['sec-fetch-mode', 'sec-fetch-site', 'sec-fetch-dest', 'upgrade-insecure-requests'];
export const INDEXERS = new Set(['search', 'search-ai', 'ai-crawler']);
// (since 30 December 2026) who makes the small card under a shared link asks for "*/*" like a program and needs the title and the picture of the page. They were handed the data, and a link to this place
// shared on LinkedIn, X, Slack or WhatsApp stood there without any card. Named one by one: a robot that is not here goes on getting what it asks for
const CARDS = /LinkedInBot|Twitterbot|facebookexternalhit|Slackbot|Discordbot|WhatsApp\/|TelegramBot|redditbot|Bluesky|Mastodon\/|Pinterest|SkypeUriPreview|MicrosoftPreview|Iframely|Embedly|vkShare|Viber|XING-contenttabreceiver/i;
export const takesPage = (who, ua) => INDEXERS.has(who?.kind) || CARDS.test(String(ua || ''));
export function callerOf(headers) {
  const who = classify(headers.get('user-agent'));
  return who.kind === 'browser' && !BROWSER_MARKS.some((h) => headers.get(h)) ? { ...who, kind: 'tool', name: 'Scripts named like browsers' } : who;
}
