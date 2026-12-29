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
telegram | Telegram Bot API | https://core.telegram.org/llms.txt | telegram, telegram bot | bot, bots, api, message, messages, webhook, mini app, mini apps, channel, inline, mtproto, file, stars
`;
export const lines = () => SEED.split('\n').map((l) => l.trim()).filter(Boolean).map((l) => l.split('|').map((x) => x.trim())).map(([id, name, at, says, near]) => ({ id, name, at, says: says.split(',').map((x) => x.trim()).filter(Boolean), ...(near ? { near: near.split(',').map((x) => x.trim()).filter(Boolean) } : {}) }));
