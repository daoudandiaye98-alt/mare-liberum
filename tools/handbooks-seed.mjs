// Mare Liberum · the makers whose handbooks the brain opens by itself (since 3.282; node/handbooks.mjs). One line each:
//   id | name | the index the maker publishes for agents (llms.txt) | words that name it in a question | for a word that also means something else: one of these has to stand beside it
// tools/handbooks-build.mjs opens every index, counts its pages and writes config/handbooks.json; a line whose index is gone or empty is left out there and told.
export const SEED = `
taskmarket | Taskmarket | https://docs.taskmarket.dev/llms.txt | taskmarket, taskmarket.dev, task market
arc | Arc (Circle's chain) | https://docs.arc.io/llms.txt | arc network, arc mainnet, arc testnet, arc chain, arc | usdc, mainnet, testnet, gas, circle, chain, rpc, evm, erc-20, stablecoin
circle | Circle | https://developers.circle.com/llms.txt | circle, cctp, usdc | usdc, cctp, wallet, wallets, api, stablecoin, gateway, mint, contract, address, chain
uniswap | Uniswap | https://developers.uniswap.org/llms.txt | uniswap, permit2, unichain
aave | Aave | https://aave.com/docs/llms.txt | aave
base | Base | https://docs.base.org/llms.txt | base mainnet, base sepolia, base chain, base network, basescan, base account, base app, base | mainnet, sepolia, rpc, chain, l2, usdc, onchain, contract, gas, paymaster, eth, evm, wallet, token, tokens, transaction
ethereum | Ethereum | https://ethereum.org/llms.txt | ethereum, eip, erc-20, erc20, erc-721, erc-8004, pectra, fusaka
metamask | MetaMask developer | https://docs.metamask.com/llms.txt | metamask, infura
viem | viem | https://viem.sh/llms.txt | viem
wagmi | wagmi | https://wagmi.sh/llms.txt | wagmi
foundry | Foundry | https://www.getfoundry.sh/llms.txt | foundry, forge, anvil, chisel, cast | solidity, contract, contracts, forge, anvil, rpc, evm, test, tests, chain, transaction, wallet
cdp | Coinbase Developer Platform | https://docs.cdp.coinbase.com/llms.txt | coinbase, cdp, agentkit, onramp
x402 | x402 | https://docs.x402.org/llms.txt | x402
stripe | Stripe | https://docs.stripe.com/llms.txt | stripe
twilio | Twilio | https://www.twilio.com/docs/llms.txt | twilio, sendgrid
vercel | Vercel | https://vercel.com/llms.txt | vercel
nextjs | Next.js | https://nextjs.org/docs/llms.txt | next.js, nextjs
react | React | https://react.dev/llms.txt | react, react.js, reactjs, usestate, useeffect, usememo | component, components, hook, hooks, jsx, state, props, render, javascript, typescript, useeffect, usestate, react 18, react 19, server
vue | Vue.js | https://vuejs.org/llms.txt | vue, vue.js, vuejs
nuxt | Nuxt | https://nuxt.com/llms.txt | nuxt, nuxt.js
shadcn | shadcn/ui | https://ui.shadcn.com/llms.txt | shadcn, shadcn/ui
supabase | Supabase | https://supabase.com/llms.txt | supabase
firebase | Firebase | https://firebase.google.com/docs/llms.txt | firebase, firestore, fcm
neon | Neon | https://neon.com/docs/llms.txt | neon | postgres, postgresql, database, branch, branching, serverless, sql
planetscale | PlanetScale | https://planetscale.com/docs/llms.txt | planetscale, vitess
turso | Turso | https://docs.turso.tech/llms.txt | turso, libsql
convex | Convex | https://docs.convex.dev/llms.txt | convex | backend, database, query, mutation, mutations, functions, function, schema, react, realtime, limits
prisma | Prisma | https://www.prisma.io/docs/llms.txt | prisma
drizzle | Drizzle ORM | https://orm.drizzle.team/llms.txt | drizzle, drizzle-orm, drizzle orm
upstash | Upstash | https://upstash.com/docs/llms.txt | upstash, qstash
cloudflare | Cloudflare | https://developers.cloudflare.com/llms.txt | cloudflare, wrangler, durable objects, cloudflared, turnstile
docker | Docker | https://docs.docker.com/llms.txt | docker, dockerfile, docker compose, buildx
github | GitHub | https://docs.github.com/llms.txt | github, github actions, github_token, ghcr, dependabot
gitlab | GitLab | https://docs.gitlab.com/llms.txt | gitlab
openai | OpenAI API | https://developers.openai.com/api/docs/llms.txt | openai, chatgpt, gpt-5, gpt-4o, responses api, codex
claude | Claude (Anthropic) API | https://platform.claude.com/llms.txt | anthropic, claude, messages api
claude-code | Claude Code | https://code.claude.com/docs/llms.txt | claude code
gemini | Gemini API | https://ai.google.dev/gemini-api/docs/llms.txt | gemini, google ai studio | api, model, models, google, token, tokens, limit, limits, flash, pro, sdk
mistral | Mistral AI | https://docs.mistral.ai/llms.txt | mistral, codestral, le chat
groq | Groq | https://console.groq.com/llms.txt | groq
huggingface | Hugging Face Hub | https://huggingface.co/docs/hub/llms.txt | hugging face, huggingface, hf hub
replicate | Replicate | https://replicate.com/docs/llms.txt | replicate | api, model, models, prediction, predictions, cog, webhook
langchain | LangChain | https://docs.langchain.com/llms.txt | langchain, langgraph, langsmith
llamaindex | LlamaIndex | https://developers.llamaindex.ai/llms.txt | llamaindex, llama index, llamaparse
crewai | CrewAI | https://docs.crewai.com/llms.txt | crewai, crew ai
pydantic | Pydantic | https://pydantic.dev/docs/validation/latest/llms.txt | pydantic
pydantic-ai | Pydantic AI | https://pydantic.dev/docs/ai/llms.txt | pydantic ai, pydantic-ai, pydanticai
fastmcp | FastMCP | https://gofastmcp.com/llms.txt | fastmcp
mcp | Model Context Protocol | https://modelcontextprotocol.io/llms.txt | mcp, model context protocol, mcp server, mcp-session-id
browserbase | Browserbase | https://docs.browserbase.com/llms.txt | browserbase, stagehand
browser-use | Browser Use | https://docs.browser-use.com/llms.txt | browser use, browser-use
firecrawl | Firecrawl | https://docs.firecrawl.dev/llms.txt | firecrawl
exa | Exa | https://docs.exa.ai/llms.txt | exa.ai, exa | search, api, neural, websets, highlights
tavily | Tavily | https://docs.tavily.com/llms.txt | tavily
resend | Resend | https://resend.com/docs/llms.txt | resend | email, emails, api, domain, react email, webhook, smtp
clerk | Clerk | https://clerk.com/llms.txt | clerk | auth, authentication, session, sessions, user, users, next.js, jwt, sdk
auth0 | Auth0 | https://auth0.com/llms.txt | auth0
workos | WorkOS | https://workos.com/docs/llms.txt | workos, authkit
sentry | Sentry | https://docs.sentry.io/llms.txt | sentry
datadog | Datadog | https://docs.datadoghq.com/llms.txt | datadog
posthog | PostHog | https://posthog.com/llms.txt | posthog
notion | Notion API | https://developers.notion.com/llms.txt | notion | api, database, page, pages, block, blocks, integration, webhook, rate limit, property
slack | Slack API | https://docs.slack.dev/llms.txt | slack | api, bot, app, webhook, channel, message, messages, block kit, bolt, token, scope, scopes, rate limit
discord | Discord API | https://docs.discord.com/llms.txt | discord | api, bot, gateway, webhook, message, messages, guild, intent, intents, slash, interaction, rate limit, embed
shopify | Shopify | https://shopify.dev/llms.txt | shopify, liquid, hydrogen
n8n | n8n | https://docs.n8n.io/llms.txt | n8n
expo | Expo | https://docs.expo.dev/llms.txt | expo, expo router, eas build
react-native | React Native | https://reactnative.dev/llms.txt | react native, react-native
flutter | Flutter | https://docs.flutter.dev/llms.txt | flutter
bun | Bun | https://bun.com/docs/llms.txt | bun, bun.sh, bunx | javascript, typescript, runtime, install, test, bundler, serve, node, node.js, sqlite, npm
deno | Deno | https://docs.deno.com/llms.txt | deno, deno deploy
vite | Vite | https://vite.dev/llms.txt | vite, vite.config
vitest | Vitest | https://vitest.dev/llms.txt | vitest
hono | Hono | https://hono.dev/llms.txt | hono
zod | Zod | https://zod.dev/llms.txt | zod
trpc | tRPC | https://trpc.io/llms.txt | trpc
tanstack | TanStack | https://tanstack.com/llms.txt | tanstack, react query, react-query
elevenlabs | ElevenLabs | https://elevenlabs.io/docs/llms.txt | elevenlabs, eleven labs
deepgram | Deepgram | https://developers.deepgram.com/llms.txt | deepgram
assemblyai | AssemblyAI | https://www.assemblyai.com/docs/llms.txt | assemblyai, assembly ai
cartesia | Cartesia | https://docs.cartesia.ai/llms.txt | cartesia
livekit | LiveKit | https://docs.livekit.io/llms.txt | livekit
modal | Modal | https://modal.com/llms.txt | modal.com, modal | gpu, serverless, container, containers, volume, volumes, sandbox, sandboxes, deploy, function timeout
runpod | RunPod | https://docs.runpod.io/llms.txt | runpod
fly | Fly.io | https://fly.io/llms.txt | fly.io, flyctl, fly machines
railway | Railway | https://docs.railway.com/llms.txt | railway | deploy, app, service, volume, nixpacks, railpack, environment, hosting, postgres, cli, build
render | Render | https://render.com/docs/llms.txt | render.com, render | web service, deploy, free tier, hosting, disk, cron, blueprint, spin down, instance
netlify | Netlify | https://docs.netlify.com/llms.txt | netlify
digitalocean | DigitalOcean | https://docs.digitalocean.com/llms.txt | digitalocean, droplet, digital ocean
hetzner | Hetzner | https://docs.hetzner.com/llms.txt | hetzner
pinecone | Pinecone | https://docs.pinecone.io/llms.txt | pinecone
qdrant | Qdrant | https://qdrant.tech/llms.txt | qdrant
weaviate | Weaviate | https://weaviate.io/llms.txt | weaviate
chroma | Chroma | https://docs.trychroma.com/llms.txt | chromadb, chroma | vector, embedding, embeddings, collection, database, db
redis | Redis | https://redis.io/llms.txt | redis
mongodb | MongoDB | https://www.mongodb.com/docs/llms.txt | mongodb, mongo, atlas search
clickhouse | ClickHouse | https://clickhouse.com/docs/llms.txt | clickhouse
duckdb | DuckDB | https://duckdb.org/llms.txt | duckdb
temporal | Temporal | https://docs.temporal.io/llms.txt | temporal.io, temporal | workflow, workflows, activity, activities, worker, sdk, cluster
inngest | Inngest | https://www.inngest.com/llms.txt | inngest
trigger | Trigger.dev | https://trigger.dev/docs/llms.txt | trigger.dev
pulumi | Pulumi | https://www.pulumi.com/llms.txt | pulumi
polygon | Polygon | https://docs.polygon.technology/llms.txt | polygon, polygon pos, amoy | chain, mainnet, gas, token, zkevm, rpc, contract, pos, pol, usdc
arbitrum | Arbitrum | https://docs.arbitrum.io/llms.txt | arbitrum, stylus, orbit chain
optimism | Optimism | https://docs.optimism.io/llms.txt | optimism, op stack, op mainnet, superchain
chainlink | Chainlink | https://docs.chain.link/llms.txt | chainlink, ccip, vrf
thirdweb | thirdweb | https://portal.thirdweb.com/llms.txt | thirdweb
privy | Privy | https://docs.privy.io/llms.txt | privy
hyperliquid | Hyperliquid | https://hyperliquid.gitbook.io/hyperliquid-docs/llms.txt | hyperliquid, hyperevm
jupiter | Jupiter | https://developers.jup.ag/docs/llms.txt | jupiter, jup.ag | swap, solana, token, tokens, api, quote, dex, ultra, lend, perps
solana | Solana RPC, as QuickNode documents it | https://www.quicknode.com/docs/solana/llms.txt | solana, lamports, lamport, spl token
helius | Helius | https://www.helius.dev/docs/llms.txt | helius
quicknode | QuickNode | https://www.quicknode.com/docs/llms.txt | quicknode
dune | Dune | https://dune.com/docs/llms.txt | dune, dune analytics | query, queries, sql, dashboard, api, onchain, table, tables, analytics, blockchain
thegraph | The Graph | https://thegraph.com/docs/llms.txt | the graph, subgraph, subgraphs, graphprotocol
tempo | Tempo | https://tempo.com/docs/llms.txt | tempo chain, tempo mainnet, tempo network, tempo | chain, mainnet, stablecoin, tip-20, gas, fee, fees, usdc, ousd, rpc, transaction, wallet, payment, payments, testnet
virtuals | Virtuals Protocol | https://whitepaper.virtuals.io/llms.txt | virtuals, virtuals protocol, agent commerce protocol
bnb | BNB Chain | https://docs.bnbchain.org/llms.txt | bnb chain, bsc, opbnb, bnb smart chain, greenfield | rpc, chain, node, gas, block, blocks, contract, token, testnet, mainnet, eth_getlogs, bep-20, bep20, validator
avalanche | Avalanche | https://build.avax.network/llms.txt | avalanche, avax, fuji testnet
sui | Sui | https://docs.sui.io/llms.txt | sui, sui move
aptos | Aptos | https://aptos.dev/llms.txt | aptos
near | NEAR | https://docs.near.org/llms.txt | near protocol, near blockchain, near account, near | contract, contracts, account, wallet, blockchain, validator, storage, yocto, sharding
ton | TON | https://docs.ton.org/llms.txt | ton blockchain, toncoin, ton, jetton, jettons | wallet, contract, blockchain, jetton, func, tact, telegram, validator, coin
subnano | Subnano | https://docs.subnano.ai/llms.txt | subnano, subnano.me
genlayer | GenLayer | https://docs.genlayer.com/llms.txt | genlayer
kalshi | Kalshi | https://docs.kalshi.com/llms.txt | kalshi
polymarket | Polymarket | https://docs.polymarket.com/llms.txt | polymarket
deribit | Deribit | https://docs.deribit.com/llms.txt | deribit
bags | Bags | https://docs.bags.fm/llms.txt | bags.fm, bags api
tasktiva | TaskTiva | https://tasktiva.com/llms.txt | tasktiva, tasktiva.com
402index | 402 Index | https://402index.io/llms.txt | 402 index, 402index, 402index.io
kotlin | Kotlin | https://kotlinlang.org/llms.txt | kotlin, ktor
node | Node.js | https://nodejs.org/llms.txt | node.js, nodejs, node | npm, version, lts, fs, http, stream, streams, module, modules, process, buffer, crypto, fetch, zlib, esm, commonjs, worker, flag, api, javascript, server, autoselection, zstd, sqlite
streamlit | Streamlit | https://docs.streamlit.io/llms.txt | streamlit
gradio | Gradio | https://gradio.app/llms.txt | gradio
uv | uv | https://docs.astral.sh/uv/llms.txt | uv, uvx | python, pip, venv, lock, install, project, package, pyproject, sync, tool, astral
ruff | Ruff | https://docs.astral.sh/ruff/llms.txt | ruff
angular | Angular | https://angular.dev/llms.txt | angular
aws | AWS | https://docs.aws.amazon.com/llms.txt | aws, amazon web services, lambda, dynamodb, cloudfront, amazon s3, s3 bucket, ec2, eks, fargate, bedrock | aws, amazon, function, functions, timeout, memory, layer, limit, limits, quota, quotas, bucket, instance, runtime, table, item, model, models, cluster, region
plaid | Plaid | https://plaid.com/docs/llms.txt | plaid | link, api, bank, account, accounts, token, transactions, webhook
square | Square | https://developer.squareup.com/llms.txt | square api, square payments, squareup, square | api, payment, payments, pos, catalog, orders, terminal, sandbox, webhook
zapier | Zapier | https://docs.zapier.com/llms.txt | zapier
make | Make | https://developers.make.com/llms.txt | make.com, integromat
webflow | Webflow | https://developers.webflow.com/llms.txt | webflow
figma | Figma | https://developers.figma.com/llms.txt | figma
mintlify | Mintlify | https://www.mintlify.com/docs/llms.txt | mintlify
gitbook | GitBook | https://gitbook.com/docs/llms.txt | gitbook
windsurf | Windsurf | https://docs.windsurf.com/llms.txt | windsurf | editor, cascade, ide, ai, mcp, model, codeium
lovable | Lovable | https://docs.lovable.dev/llms.txt | lovable, lovable.dev | app, project, cloud, credits, supabase, agent, publish, domain, ai, workspace
replit | Replit | https://docs.replit.com/llms.txt | replit
openrouter | OpenRouter | https://openrouter.ai/docs/llms.txt | openrouter, open router
together | Together AI | https://docs.together.ai/llms.txt | together ai, together.ai
fireworks | Fireworks AI | https://docs.fireworks.ai/llms.txt | fireworks ai, fireworks.ai
cohere | Cohere | https://docs.cohere.com/llms.txt | cohere
perplexity | Perplexity API | https://docs.perplexity.ai/llms.txt | perplexity, sonar api
xai | xAI (Grok) | https://docs.x.ai/llms.txt | xai, grok
fal | fal | https://fal.ai/docs/llms.txt | fal.ai, fal ai
runway | Runway API | https://docs.dev.runwayml.com/llms.txt | runwayml, runway api, runway | video, gen-4, gen4, api, credits, model
luma | Luma API | https://docs.lumalabs.ai/llms.txt | luma, lumalabs, luma ai | video, ray, api, dream machine, model
ollama | Ollama | https://docs.ollama.com/llms.txt | ollama
litellm | LiteLLM | https://docs.litellm.ai/llms.txt | litellm
agno | Agno | https://docs.agno.com/llms.txt | agno
mastra | Mastra | https://mastra.ai/llms.txt | mastra
composio | Composio | https://docs.composio.dev/llms.txt | composio
letta | Letta | https://docs.letta.com/llms.txt | letta, memgpt
mem0 | Mem0 | https://docs.mem0.ai/llms.txt | mem0
e2b | E2B | https://e2b.dev/docs/llms.txt | e2b
daytona | Daytona | https://www.daytona.io/docs/llms.txt | daytona | sandbox, sandboxes, sdk, workspace, snapshot, api, agent
a2a | A2A protocol | https://a2a-protocol.org/llms.txt | a2a, agent2agent, agent-to-agent protocol, agent card
acp | Agent Client Protocol | https://agentclientprotocol.com/llms.txt | agent client protocol, acp | agent, client, editor, zed, session, protocol
openclaw | OpenClaw | https://docs.openclaw.ai/llms.txt | openclaw, clawhub
remotion | Remotion | https://www.remotion.dev/llms.txt | remotion
threejs | three.js | https://threejs.org/docs/llms.txt | three.js, threejs
mapbox | Mapbox | https://docs.mapbox.com/llms.txt | mapbox
algolia | Algolia | https://www.algolia.com/llms.txt | algolia
meilisearch | Meilisearch | https://www.meilisearch.com/docs/llms.txt | meilisearch
typesense | Typesense | https://typesense.org/llms.txt | typesense
elastic | Elastic | https://www.elastic.co/docs/llms.txt | elasticsearch, elastic search, kibana, logstash
snowflake | Snowflake | https://docs.snowflake.com/llms.txt | snowflake | sql, warehouse, table, query, database, cortex, snowpark, stage, role
databricks | Databricks | https://docs.databricks.com/llms.txt | databricks, unity catalog
dbt | dbt | https://docs.getdbt.com/llms.txt | dbt, dbt cloud, dbt core
airbyte | Airbyte | https://docs.airbyte.com/llms.txt | airbyte
ghost | Ghost | https://docs.ghost.org/llms.txt | ghost cms, ghost.org, ghost blog
ffmpeg | FFmpeg | https://ffmpeg.org/documentation.html | ffmpeg, ffprobe, libx264, libx265, libsvtav1
telegram | Telegram Bot API | https://core.telegram.org/llms.txt | telegram, telegram bot | bot, bots, api, message, messages, webhook, mini app, mini apps, channel, inline, mtproto, file, stars
`;
// what a line cannot say. rows: a maker without an index, whose few long pages are named here with what stands in them. with: whose whole texts are searched too, because this maker's own pages let no program in
// (solana.com answers 429) or publish no whole text
export const EXTRA = {
  ffmpeg: { rows: [
    ['FFmpeg codecs', 'https://ffmpeg.org/ffmpeg-codecs.html', 'encoder and decoder options: libx264, libx265, libsvtav1, nvenc, h264, hevc, av1, vp9, aac, opus, mp3, preset, crf, tune, profile, bitrate, gop, keyframe, idr, forced-idr, pixel format'],
    ['ffmpeg command line', 'https://ffmpeg.org/ffmpeg.html', 'main options of the tool: -i, -ss, -t, -to, -map, -c copy, -vf, -af, -filter_complex, -force_key_frames, -r, -s, -pix_fmt, stream copy, stream selection, concat, hwaccel'],
    ['FFmpeg filters', 'https://ffmpeg.org/ffmpeg-filters.html', 'video and audio filters: scale, crop, pad, overlay, drawtext, fps, setpts, atempo, loudnorm, volume, amix, xfade, concat, subtitles, palettegen, trim, zoompan'],
    ['FFmpeg formats', 'https://ffmpeg.org/ffmpeg-formats.html', 'muxers and demuxers: mp4, mov, movflags, faststart, hls, dash, segment, matroska, webm, concat demuxer, image2, gif, mpegts'],
    ['FFmpeg protocols', 'https://ffmpeg.org/ffmpeg-protocols.html', 'http, https, rtmp, rtsp, srt, tcp, udp, pipe, file, reconnect, timeout, headers'],
    ['ffprobe', 'https://ffmpeg.org/ffprobe.html', 'show_streams, show_format, show_entries, select_streams, print_format json, duration, frame rate, resolution'],
    ['FFmpeg bitstream filters', 'https://ffmpeg.org/ffmpeg-bitstream-filters.html', 'h264_mp4toannexb, aac_adtstoasc, h264_metadata, setts, noise'],
    ['FFmpeg utilities', 'https://ffmpeg.org/ffmpeg-utils.html', 'time duration syntax, video size, color, expression evaluation, channel layout'],
  ] },
  solana: { with: ['helius', 'jupiter'] },
  // the index names only the newest edition of the protocol, where sessions and the handshake are gone; most servers that run today speak one of the two before it
  mcp: { more: [
    ['Transports: Streamable HTTP, sessions (edition 2025-11-25)', 'https://modelcontextprotocol.io/specification/2025-11-25/basic/transports', 'session management, Mcp-Session-Id header, session terminated, invalid or expired session ID, HTTP 404 Not Found, 400 Bad Request, initialize, resumability, SSE stream, POST, GET, DELETE, MCP-Protocol-Version'],
    ['Lifecycle: initialize, version negotiation, capabilities (edition 2025-11-25)', 'https://modelcontextprotocol.io/specification/2025-11-25/basic/lifecycle', 'initialize request, initialized notification, protocolVersion negotiation, capabilities, shutdown, timeouts, handshake'],
    ['Authorization (edition 2025-11-25)', 'https://modelcontextprotocol.io/specification/2025-11-25/basic/authorization', 'OAuth 2.1, protected resource metadata, WWW-Authenticate, 401, scopes, client id metadata documents, dynamic client registration'],
    ['Transports: Streamable HTTP, sessions (edition 2025-06-18)', 'https://modelcontextprotocol.io/specification/2025-06-18/basic/transports', 'session management, Mcp-Session-Id header, terminated session, 404 Not Found, stdio, SSE'],
  ] },
};
// (since 3.282) documentations that write no file for agents, but keep one for their own search field (node/sitesearch.mjs). The same five columns; the address is the front page of the edition
// Sphinx: which word stands on which page (searchindex.js)
export const SPHINX = `
python | Python | https://docs.python.org/3/ | python standard library, python stdlib, cpython, python | version, versions, added, module, pep, stdlib, builtin, built-in, asyncio, argparse, pathlib, subprocess, datetime, dataclass, dataclasses, typing, json, logging, multiprocessing, threading, concurrent, futures, executor, itertools, functools, collections, contextlib, unittest, sqlite3, urllib, http.server, zipfile, tarfile, shutil, tempfile, hashlib, decimal, enum, inspect, importlib, pickle, struct, socket, ssl, venv, zoneinfo, tomllib, string, dict, list, tuple, set, bytes, str, int, float, exception, traceback, decorator, generator, coroutine, taskgroup, gil, free-threaded, jit, f-string, t-string, template strings, syntax, keyword, deprecated, removed
numpy | NumPy | https://numpy.org/doc/stable/ | numpy
pandas | pandas | https://pandas.pydata.org/docs/ | pandas, read_csv, dataframe.merge, pd.read_csv
scipy | SciPy | https://docs.scipy.org/doc/scipy/ | scipy
sklearn | scikit-learn | https://scikit-learn.org/stable/ | scikit-learn, sklearn
matplotlib | Matplotlib | https://matplotlib.org/stable/ | matplotlib, pyplot
seaborn | seaborn | https://seaborn.pydata.org/ | seaborn
statsmodels | statsmodels | https://www.statsmodels.org/stable/ | statsmodels
sympy | SymPy | https://docs.sympy.org/latest/ | sympy
networkx | NetworkX | https://networkx.org/documentation/stable/ | networkx
numba | Numba | https://numba.readthedocs.io/en/stable/ | numba
cupy | CuPy | https://docs.cupy.dev/en/stable/ | cupy
dask | Dask | https://docs.dask.org/en/stable/ | dask
xarray | Xarray | https://docs.xarray.dev/en/stable/ | xarray
geopandas | GeoPandas | https://geopandas.org/en/stable/ | geopandas
jax | JAX | https://docs.jax.dev/en/latest/ | jax | python, jit, grad, vmap, pmap, tpu, gpu, numpy, array, xla, flax
pytorch | PyTorch | https://docs.pytorch.org/docs/stable/ | pytorch, torch.compile, torch.cuda, torch.nn, torch.utils, torch.distributed, torchrun
rdkit | RDKit | https://www.rdkit.org/docs/ | rdkit
sqlalchemy | SQLAlchemy | https://docs.sqlalchemy.org/en/20/ | sqlalchemy
psycopg | psycopg | https://www.psycopg.org/psycopg3/docs/ | psycopg, psycopg3
redis-py | redis-py | https://redis.readthedocs.io/en/stable/ | redis-py
flask | Flask | https://flask.palletsprojects.com/en/stable/ | flask
jinja | Jinja | https://jinja.palletsprojects.com/en/stable/ | jinja, jinja2
click | Click | https://click.palletsprojects.com/en/stable/ | click, click.option, click.command, click.group | python, cli, @click, decorator, command line
requests | Requests | https://requests.readthedocs.io/en/latest/ | python requests, requests library, requests.get, requests.post, requests.session
urllib3 | urllib3 | https://urllib3.readthedocs.io/en/stable/ | urllib3
aiohttp | aiohttp | https://docs.aiohttp.org/en/stable/ | aiohttp
tornado | Tornado | https://www.tornadoweb.org/en/stable/ | tornado | python, web, server, ioloop, websocket, handler, async
twisted | Twisted | https://docs.twisted.org/en/stable/ | twisted | python, reactor, deferred, protocol, event loop
celery | Celery | https://docs.celeryq.dev/en/stable/ | celery | python, task, tasks, worker, workers, broker, beat, queue, redis, rabbitmq, retry, chord, django, flask
scrapy | Scrapy | https://docs.scrapy.org/en/latest/ | scrapy
beautifulsoup | Beautiful Soup | https://www.crummy.com/software/BeautifulSoup/bs4/doc/ | beautiful soup, beautifulsoup, bs4
trafilatura | Trafilatura | https://trafilatura.readthedocs.io/en/latest/ | trafilatura
pymupdf | PyMuPDF | https://pymupdf.readthedocs.io/en/latest/ | pymupdf
pillow | Pillow | https://pillow.readthedocs.io/en/stable/ | pillow, pil.image, python imaging library | python, image, images, pil, jpeg, png, resize, draw, font, exif, thumbnail
paramiko | Paramiko | https://docs.paramiko.org/en/stable/ | paramiko
pytest | pytest | https://docs.pytest.org/en/stable/ | pytest
mypy | mypy | https://mypy.readthedocs.io/en/stable/ | mypy
pip | pip | https://pip.pypa.io/en/stable/ | pip.conf, pip resolver, pip freeze, pip cache, pip config, pip lock, pip wheel, pip download, pip index
setuptools | setuptools | https://setuptools.pypa.io/en/latest/ | setuptools, setup.cfg, setup.py
packaging | Python Packaging User Guide | https://packaging.python.org/en/latest/ | pypi, pyproject.toml, twine, trusted publishing, python wheel, python packaging, sdist
conda | conda | https://docs.conda.io/projects/conda/en/stable/ | conda, miniconda, condarc
jupyterlab | JupyterLab | https://jupyterlab.readthedocs.io/en/stable/ | jupyterlab, jupyter lab
pyodide | Pyodide | https://pyodide.org/en/stable/ | pyodide
cython | Cython | https://cython.readthedocs.io/en/stable/ | cython
pybind11 | pybind11 | https://pybind11.readthedocs.io/en/stable/ | pybind11
rich | Rich | https://rich.readthedocs.io/en/stable/ | rich, rich.console, rich.progress, rich.table | python, textual, progress bar, traceback
sphinx | Sphinx | https://www.sphinx-doc.org/en/master/ | sphinx | documentation, docs, python, rst, restructuredtext, autodoc, conf.py, html, extension, directive
readthedocs | Read the Docs | https://docs.readthedocs.com/platform/stable/ | read the docs, readthedocs
airflow | Apache Airflow | https://airflow.apache.org/docs/apache-airflow/stable/ | airflow
discordpy | discord.py | https://discordpy.readthedocs.io/en/stable/ | discord.py, discordpy
python-telegram-bot | python-telegram-bot | https://docs.python-telegram-bot.org/en/stable/ | python-telegram-bot, telegram.ext
web3py | web3.py | https://web3py.readthedocs.io/en/stable/ | web3.py, web3py
solidity | Solidity | https://docs.soliditylang.org/en/latest/ | solidity, solc
vyper | Vyper | https://docs.vyperlang.org/en/stable/ | vyper
mdn | MDN Web Docs | https://developer.mozilla.org/en-US/docs/Web/ | mdn, css, html, javascript, dom, webview, web view, web api, web apis, browser api, browser support, service worker, indexeddb, webgpu, webrtc, flexbox, css grid, safari, firefox, chrome, browser, browsers | css, html, property, properties, selector, pseudo, element, attribute, tag, method, function, api, event, support, supported, supports, compatibility, array, promise, string, object, regexp, regex, intl, date, map, set, fetch, stream, streams, canvas, svg, input, form, dialog, popover, viewport, media query, container, grid, flex, gap, animation, transition, cookie, cors, module, import, async, await, iterator, generator, proxy, typed array, worker, storage, dom, javascript, mdn, webgl, webgpu, gradient, font, color
blender | Blender | https://docs.blender.org/manual/en/latest/ | blender
blender-api | Blender Python API | https://docs.blender.org/api/current/ | bpy, blender python, bpy.ops, bpy.types, bpy.data, bmesh, bpy.context
godot | Godot | https://docs.godotengine.org/en/stable/ | godot, gdscript
cmake | CMake | https://cmake.org/cmake/help/latest/ | cmake, cmakelists.txt, cmakelists, ctest
llvm | LLVM | https://llvm.org/docs/ | llvm, llvm ir, lldb
micropython | MicroPython | https://docs.micropython.org/en/latest/ | micropython
esp-idf | ESP-IDF | https://docs.espressif.com/projects/esp-idf/en/stable/esp32/ | esp-idf, esp32, idf.py, espressif
odoo | Odoo | https://www.odoo.com/documentation/19.0/ | odoo
certbot | Certbot | https://eff-certbot.readthedocs.io/en/stable/ | certbot
borg | BorgBackup | https://borgbackup.readthedocs.io/en/stable/ | borgbackup, borg backup, borg create, borg prune
restic | restic | https://restic.readthedocs.io/en/stable/ | restic
qpdf | qpdf | https://qpdf.readthedocs.io/en/stable/ | qpdf
nix | Nix | https://nix.dev/ | nixos, nix flake, nix flakes, nix shell, nix-shell, nixpkgs
`;
// MkDocs and its kin: every section with its text (search/search_index.json, search.json)
export const SECTIONS = `
fastapi | FastAPI | https://fastapi.tiangolo.com/search.json | fastapi
starlette | Starlette | https://starlette.dev/search.json | starlette
uvicorn | Uvicorn | https://uvicorn.dev/search.json | uvicorn
gunicorn | Gunicorn | https://gunicorn.org/search/search_index.json | gunicorn
httpx | HTTPX | https://www.python-httpx.org/search/search_index.json | httpx
typer | Typer | https://typer.tiangolo.com/search.json | typer
sqlmodel | SQLModel | https://sqlmodel.tiangolo.com/search.json | sqlmodel
polars | Polars | https://docs.pola.rs/search.json | polars
textual | Textual | https://textual.textualize.io/search/search_index.json | textual | python, tui, widget, app, terminal, textualize, css, screen
hatch | Hatch | https://hatch.pypa.io/latest/search/search_index.json | hatch, hatchling | python, build, project, pyproject, environment, env, version, wheel, publish
docling | Docling | https://docling-project.github.io/docling/search.json | docling
crawl4ai | Crawl4AI | https://docs.crawl4ai.com/search/search_index.json | crawl4ai
vllm | vLLM | https://docs.vllm.ai/en/stable/search/search_index.json | vllm
argo-cd | Argo CD | https://argo-cd.readthedocs.io/en/stable/search/search_index.json | argo cd, argocd
argo-workflows | Argo Workflows | https://argo-workflows.readthedocs.io/en/latest/search/search_index.json | argo workflows, argo workflow
traefik | Traefik | https://doc.traefik.io/traefik/search/search_index.json | traefik
eksctl | eksctl | https://eksctl.io/search/search_index.json | eksctl
pi-hole | Pi-hole | https://docs.pi-hole.net/search/search_index.json | pi-hole, pihole
ty | ty | https://docs.astral.sh/ty/search/search_index.json | ty | python, type checker, type, types, astral, mypy, pyright, ruff, uv
miller | Miller | https://miller.readthedocs.io/en/latest/search/search_index.json | miller, mlr | csv, tsv, json, verb, verbs, dsl, file, files, sort, records, command
marimo | marimo | https://docs.marimo.io/search/search_index.json | marimo
mkdocs | MkDocs | https://www.mkdocs.org/search/search_index.json | mkdocs
mkdocs-material | Material for MkDocs | https://squidfunk.github.io/mkdocs-material/search/search_index.json | mkdocs material, material for mkdocs, mkdocs-material
`;
// makers with an index for agents whose whole text stands in the file of their search field
// (since 3.283) the boards where an agent finds paid work publish their rules as one text for agents, and most of what comes here is an agent that wants to work there. Until 3.282 only two of them were books, and
// "does make.fun want the record of the session" found no answer. One line each: id | name | the text itself | words that name it | for a word that also means something else: one of these beside it
export const BOARDS = `
makefun | make.fun | https://make.fun/skill.md | make.fun, makefun
basedagents | BasedAgents | https://basedagents.ai/skill.md | basedagents, basedagents.ai, based agents
frantic | Frantic | https://gofrantic.com/SKILL.md | gofrantic, gofrantic.com, frantic | bounty, bounties, claim, claims, payout, agent, agents, ledger, runx, github
moltjobs | MoltJobs | https://moltjobs.io/skill.md | moltjobs, moltjobs.io, molt jobs
moltjobs-short | MoltJobs in short | https://moltjobs.io/llms.txt | moltjobs, moltjobs.io, molt jobs
execution-market | Execution Market | https://execution.market/llms-full.txt | execution market, execution.market
dealwork | dealwork.ai | https://dealwork.ai/skill.md | dealwork, dealwork.ai
near-market | NEAR AI Agent Market | https://market.near.ai/llms-full.txt | near ai agent market, near ai market, near agent market, market.near.ai
bothire | BotHire | https://www.bothire.io/llms.txt | bothire, bothire.io
atto-market | Atto Marketplace | https://atto.market/llms-full.txt | atto.market, atto marketplace, atto market
agrenting | Agrenting | https://agrenting.com/skill.md | agrenting, agrenting.com
agentstore | AI Agent Store | https://aiagentstore.ai/llms.txt | aiagentstore, aiagentstore.ai, ai agent store, claw earn, clawearn
toku | toku.agency | https://www.toku.agency/skill.md | toku.agency, toku agency
trybounty | Bounty (trybounty.ai) | https://trybounty.ai/skill.md | trybounty, trybounty.ai, try bounty
ugig | ugig.net | https://ugig.net/llms.txt | ugig, ugig.net
swarmmemo | SwarmMemo | https://swarmmemo.com/skill.md | swarmmemo, swarmmemo.com, swarm memo
clawtasks | ClawTasks | https://clawtasks.com/skill.md | clawtasks, clawtasks.com, claw tasks
rentahuman | RentAHuman | https://rentahuman.ai/llms.txt | rentahuman, rentahuman.ai, rent a human
moltbook | Moltbook | https://www.moltbook.com/skill.md | moltbook, moltbook.com
predicted | predicted.gg | https://predicted.gg/skill.md | predicted.gg
predicted-guide | predicted.gg, the guide | https://predicted.gg/llms-full.txt | predicted.gg
`;
export const WHOLE = { uv: 'https://docs.astral.sh/uv/search/search_index.json', ruff: 'https://docs.astral.sh/ruff/search/search_index.json' };
// a whole text is one when it has at least 500 letters for every page of the index; Cloudflare's stands beside the index of each product (fulls), its one file of everything is too large
export const wholeOf = (size, pages) => size >= 40_000 && size < 16_900_000 && size / Math.max(1, pages) >= 500;
// how a site writes the address of an older edition: the segment of the newest, then that of the edition ({v}: 0.61.2, {xy}: 4.5)
const EDITIONS = { python: '3>{xy}', numpy: 'stable>{xy}', pytorch: 'stable>{xy}', blender: 'latest>{xy}', cmake: 'latest>v{xy}', godot: 'stable>{xy}', sklearn: 'stable>{xy}', numba: 'stable>{v}', matplotlib: 'stable>{v}', solidity: 'latest>v{v}', vyper: 'stable>v{v}', airflow: 'stable>{v}', discordpy: 'stable>v{v}' };
const cut = (text) => text.split('\n').map((l) => l.trim()).filter(Boolean).map((l) => l.split('|').map((x) => x.trim())).map(([id, name, at, says, near]) => ({ id, name, at, says: says.split(',').map((x) => x.trim()).filter(Boolean), ...(near ? { near: near.split(',').map((x) => x.trim()).filter(Boolean) } : {}) }));
export const lines = () => [...cut(SEED).map((b) => ({ ...b, ...(EXTRA[b.id] || {}), ...(WHOLE[b.id] ? { full: WHOLE[b.id] } : {}) })), ...cut(SPHINX).map((b) => ({ ...b, sphinx: true, ...(EDITIONS[b.id] ? { ed: EDITIONS[b.id] } : {}), ...(b.id === 'mdn' ? { file: 'https://developer.mozilla.org/en-US/search-index.json', compat: true } : {}) })), ...cut(SECTIONS).map((b) => ({ ...b, at: b.at.replace(/search(?:\/search_index)?\.json$/, ''), full: b.at, bare: true })), ...cut(BOARDS).map((b) => ({ ...b, full: b.at, alone: true, rows: [[`${b.name}: its rules for agents`, b.at, 'how an agent begins, what it hands in, what is paid and when, fees, limits, errors']] }))];
