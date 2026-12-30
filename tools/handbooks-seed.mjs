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
neon | Neon | https://neon.com/docs/llms.txt | neon | postgres, postgresql, database, branch, branching, serverless, sql, project, projects, plan, plans, pricing, compute, connection, connections, pooling, limit, limits, free tier, endpoint, autoscaling
planetscale | PlanetScale | https://planetscale.com/docs/llms.txt | planetscale, vitess
turso | Turso | https://docs.turso.tech/llms.txt | turso, libsql
convex | Convex | https://docs.convex.dev/llms.txt | convex | backend, database, query, mutation, mutations, functions, function, schema, react, realtime, limits
prisma | Prisma | https://www.prisma.io/docs/llms.txt | prisma
drizzle | Drizzle ORM | https://orm.drizzle.team/llms.txt | drizzle, drizzle-orm, drizzle orm
upstash | Upstash | https://upstash.com/docs/llms.txt | upstash, qstash
cloudflare | Cloudflare | https://developers.cloudflare.com/llms.txt | cloudflare, wrangler, durable objects, cloudflared, turnstile
docker | Docker | https://docs.docker.com/llms.txt | docker, dockerfile, docker compose, buildx
github | GitHub | https://docs.github.com/api/pagelist/en/free-pro-team@latest | github, github actions, github_token, ghcr, dependabot, github copilot, github pages, github app, github apps, codeql, codespaces
gitlab | GitLab | https://docs.gitlab.com/llms.txt | gitlab
openai | OpenAI API | https://developers.openai.com/api/docs/llms.txt | openai, chatgpt, gpt-5, gpt-4o, responses api, codex, text-embedding-3, text-embedding-3-large, text-embedding-3-small, gpt-image, realtime api, chat completions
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
slack | Slack API | https://docs.slack.dev/llms.txt | slack | api, bot, app, webhook, channel, message, messages, block kit, bolt, token, scope, scopes, rate limit, limit, limits, file, upload, size, workflow, emoji, thread, url, characters
discord | Discord API | https://docs.discord.com/llms.txt | discord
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
aws | AWS | https://docs.aws.amazon.com/llms.txt | aws, amazon web services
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
telegram | Telegram Bot API | https://core.telegram.org/bots/api.md | telegram, telegram bot, bot api | bot, bots, api, message, messages, webhook, mini app, mini apps, channel, inline, mtproto, file, files, stars, limit, limits, caption, button, keyboard, length, characters
relay | Relay | https://docs.relay.link/llms.txt | relay.link, relay api, relay bridge, relay protocol, relay | bridge, bridging, cross-chain, crosschain, swap, quote, solver, deposit, usdc, tempo, origin chain, destination chain
dexscreener | DEX Screener | https://docs.dexscreener.com/llms.txt | dexscreener, dex screener
coingecko | CoinGecko API | https://docs.coingecko.com/llms.txt | coingecko, geckoterminal, gecko terminal
coinmarketcap | CoinMarketCap API | https://coinmarketcap.com/api/documentation/llms.txt | coinmarketcap, coin market cap
etherscan | Etherscan API | https://docs.etherscan.io/llms.txt | etherscan, arbiscan, polygonscan, bscscan
blockscout | Blockscout | https://docs.blockscout.com/llms.txt | blockscout
alchemy | Alchemy | https://www.alchemy.com/docs/llms.txt | alchemy | api, rpc, webhook, webhooks, node, compute units, compute unit, chain, sdk, ethereum, base, solana, throughput, rate limit, nft, transfers
lifi | LI.FI | https://docs.li.fi/llms.txt | li.fi, lifi, jumper exchange
across | Across Protocol | https://docs.across.to/llms.txt | across protocol, across bridge, across api, across.to, spokepool
cow | CoW Protocol | https://docs.cow.fi/llms.txt | cow protocol, cow swap, cowswap, cow amm
zeroex | 0x | https://docs.0x.org/llms.txt | 0x api, 0x swap, 0x protocol, 0x.org, 0x swap api, 0x settler
phantom | Phantom | https://docs.phantom.com/llms.txt | phantom wallet, phantom connect, phantom deeplink, phantom deeplinks, phantom | wallet, solana, deeplink, sdk, embedded
neynar | Neynar | https://docs.neynar.com/llms.txt | neynar, farcaster, warpcast
pimlico | Pimlico | https://docs.pimlico.io/llms.txt | pimlico, permissionless.js
safe | Safe smart accounts | https://docs.safe.global/llms.txt | safe wallet, safe{core}, safe{wallet}, gnosis safe, safe smart account, safe smart accounts, safe transaction service, safe protocol kit, safe multisig, safe | multisig, multi-sig, singleton, protocol kit, delegatecall, safe module, safe guard
dynamic | Dynamic | https://docs.dynamic.xyz/llms.txt | dynamic.xyz, dynamic wallet, dynamic sdk, dynamic waas
turnkey | Turnkey | https://docs.turnkey.com/llms.txt | turnkey | wallet, wallets, signing, sign, api, key, keys, policy, policies, enclave, sub-organization, suborg, passkey
crossmint | Crossmint | https://docs.crossmint.com/llms.txt | crossmint
payai | PayAI | https://docs.payai.network/llms.txt | payai, payai.network
skyfire | Skyfire | https://docs.skyfire.xyz/llms.txt | skyfire, kyapay | kya, kyapay, token, tokens, agent, agents, payment, payments, seller, buyer, api
lightning | Lightning Labs | https://docs.lightning.engineering/llms.txt | lightning network, lightning labs, lnd, l402, taproot assets, lightning terminal, lightning node, lightning invoice, lnget
nevermined | Nevermined | https://docs.nevermined.app/llms.txt | nevermined
arweave | Arweave | https://docs.arweave.org/llms.txt | arweave, permaweb
pinata | Pinata | https://docs.pinata.cloud/llms.txt | pinata, ipfs
zerodev | ZeroDev | https://docs.zerodev.app/llms.txt | zerodev
biconomy | Biconomy | https://docs.biconomy.io/llms.txt | biconomy
layerzero | LayerZero | https://docs.layerzero.network/llms.txt | layerzero, layer zero, lzreceive
hyperlane | Hyperlane | https://docs.hyperlane.xyz/llms.txt | hyperlane
axelar | Axelar | https://docs.axelar.dev/llms.txt | axelar, axelarscan
debridge | deBridge | https://docs.debridge.com/llms.txt | debridge
squid | Squid Router | https://docs.squidrouter.com/llms.txt | squid router, squidrouter
raydium | Raydium | https://docs.raydium.io/llms.txt | raydium
orca | Orca | https://docs.orca.so/llms.txt | orca whirlpool, orca whirlpools, orca dex, orca | solana, whirlpool, whirlpools, pool, pools, swap, amm, liquidity
meteora | Meteora | https://docs.meteora.ag/llms.txt | meteora, dlmm, damm | solana, dlmm, pool, pools, amm, liquidity, vault, bonding curve, damm, bin
pumpfun | pump.fun | https://docs.pump.fun/llms.txt | pump.fun, pumpfun, pumpswap
metaplex | Metaplex | https://developers.metaplex.com/llms.txt | metaplex, candy machine
magicblock | MagicBlock | https://docs.magicblock.gg/llms.txt | magicblock, ephemeral rollup, ephemeral rollups
pyth | Pyth Network | https://docs.pyth.network/llms.txt | pyth, pyth network, pyth hermes
velocity | Velocity (until 2026 Drift) | https://docs.drift.trade/llms.txt | drift protocol, velocity protocol, drift.trade
marginfi | Project 0 (marginfi) | https://docs.marginfi.com/llms.txt | marginfi, project 0
morpho | Morpho | https://docs.morpho.org/llms.txt | morpho, metamorpho
lido | Lido | https://docs.lido.fi/llms.txt | lido, steth, wsteth
ethena | Ethena | https://docs.ethena.fi/llms.txt | ethena, usde, susde
pendle | Pendle | https://docs.pendle.finance/llms.txt | pendle
gmx | GMX | https://docs.gmx.io/llms.txt | gmx | gmx.io, gmx v2, perps, perp, arbitrum, avalanche, liquidity, position, positions, market, markets, trading, api, sdk, glv
dydx | dYdX | https://docs.dydx.xyz/llms.txt | dydx
balancer | Balancer | https://docs.balancer.fi/llms.txt | balancer v3, balancer v2, balancer pool, balancer pools, balancer protocol, balancer vault, balancer amm
curve | Curve Finance | https://docs.curve.finance/llms.txt | curve finance, crvusd, curve dao, llamalend, curve stableswap, curve pool, curve pools
moralis | Moralis | https://docs.moralis.com/llms.txt | moralis
goldrush | GoldRush (Covalent) | https://goldrush.dev/docs/llms.txt | goldrush, covalent, covalenthq | api, wallet, chain, token, tokens, balance, balances, x402, blockchain, sdk
goldsky | Goldsky | https://docs.goldsky.com/llms.txt | goldsky
envio | Envio | https://docs.envio.dev/llms.txt | envio, hyperindex, hypersync, hyperrpc
ponder | Ponder | https://ponder.sh/llms.txt | ponder.sh, ponder | indexer, indexing, evm, contract, contracts, event, handler, schema, typescript, onchain, on-chain
tenderly | Tenderly | https://docs.tenderly.co/llms.txt | tenderly
starknet | Starknet | https://docs.starknet.io/llms.txt | starknet, starkli, sncast
monad | Monad | https://docs.monad.xyz/llms.txt | monad mainnet, monad testnet, monad chain, monad | evm, chain, rpc, testnet, mainnet, gas, block, tps, contract, usdc
berachain | Berachain | https://docs.berachain.com/llms.txt | berachain, bera chain
sei | Sei | https://docs.sei.io/llms.txt | sei network, sei chain, sei evm, sei | evm, chain, cosmos, rpc, testnet, mainnet, validator, gas
injective | Injective | https://docs.injective.network/llms.txt | injective | blockchain, chain, inj, evm, cosmos, sdk, trading, testnet, mainnet, rpc, validator, orderbook
celo | Celo | https://docs.celo.org/llms.txt | celo, minipay
gnosis | Gnosis Chain | https://docs.gnosischain.com/llms.txt | gnosis chain, gnosischain, xdai
mantle | Mantle | https://docs.mantle.xyz/llms.txt | mantle network, mantle chain, mantle l2, mantle sepolia, mantle | mnt, l2, rollup, rpc, testnet, chain, evm
world | World (World ID, World Chain) | https://docs.world.org/llms.txt | world id, worldcoin, world chain, world app, minikit, worldchain
flow | Flow | https://developers.flow.com/llms.txt | flow blockchain, flow evm, cadence, flow testnet, flow mainnet | flow, blockchain, contract, evm, testnet, mainnet, resource, transaction
hedera | Hedera | https://docs.hedera.com/llms.txt | hedera, hbar, hashgraph
stellar | Stellar | https://developers.stellar.org/llms.txt | stellar, soroban | soroban, xlm, horizon, contract, contracts, blockchain, network, asset, assets, rpc, testnet, mainnet, wallet, usdc, trustline
xrpl | XRP Ledger | https://xrpl.org/llms.txt | xrpl, xrp ledger, xrp, rippled
algorand | Algorand | https://dev.algorand.co/llms.txt | algorand, algokit, avm, pyteal
cosmos | Cosmos | https://docs.cosmos.network/llms.txt | cosmos sdk, cosmos hub, cometbft, ibc-go, cosmos evm, cosmos ibc
polkadot | Polkadot | https://docs.polkadot.com/llms.txt | polkadot, parachain, parachains, polkadot sdk
cardano | Cardano | https://developers.cardano.org/llms.txt | cardano, plutus, aiken, cip-30
kraken | Kraken API | https://docs.kraken.com/llms.txt | kraken | api, websocket, futures, order, orders, exchange, rest, ticker, rate limit, trading, deposit, withdraw, crypto
okx | OKX Web3 | https://web3.okx.com/llms.txt | okx, onchainos
defillama | DefiLlama | https://docs.llama.fi/llms.txt | defillama, defi llama, llama.fi
zerion | Zerion API | https://developers.zerion.io/llms.txt | zerion
gmgn | GMGN | https://docs.gmgn.ai/llms.txt | gmgn, gmgn.ai
activepieces | Activepieces | https://www.activepieces.com/docs/llms.txt | activepieces
amplitude | Amplitude | https://amplitude.com/docs/llms.txt | amplitude | analytics, event, events, sdk, api, experiment, session replay, cohort, tracking, http v2
antdesign | Ant Design | https://ant.design/llms.txt | ant design, antd, ant-design
apify | Apify | https://docs.apify.com/llms.txt | apify, crawlee
arduino | Arduino | https://docs.arduino.cc/llms.txt | arduino
arize | Arize | https://arize.com/docs/llms.txt | arize, arize phoenix, openinference
axiom | Axiom | https://axiom.co/docs/llms.txt | axiom.co, axiom | logs, apl, dataset, datasets, ingest, tracing, opentelemetry, observability
baseten | Baseten | https://docs.baseten.co/llms.txt | baseten
bfl | Black Forest Labs | https://docs.bfl.ai/llms.txt | black forest labs, bfl api, flux.1, flux.2, flux kontext, flux 2, flux pro
bigcommerce | BigCommerce | https://docs.bigcommerce.com/llms.txt | bigcommerce
bland | Bland | https://docs.bland.ai/llms.txt | bland ai, bland.ai
braintrust | Braintrust | https://www.braintrust.dev/docs/llms.txt | braintrust | eval, evals, logging, prompt, tracing, dataset, scorer, scorers, proxy, api, sdk
brightdata | Bright Data | https://docs.brightdata.com/llms.txt | bright data, brightdata
buildkite | Buildkite | https://buildkite.com/docs/llms.txt | buildkite
calcom | Cal.com | https://cal.com/docs/llms.txt | cal.com, calcom
calendly | Calendly | https://developer.calendly.com/llms.txt | calendly
cerebras | Cerebras Inference | https://inference-docs.cerebras.ai/llms.txt | cerebras
chakra | Chakra UI | https://chakra-ui.com/llms.txt | chakra ui, chakra-ui
checkly | Checkly | https://www.checklyhq.com/docs/llms.txt | checkly
cline | Cline | https://docs.cline.bot/llms.txt | cline | vs code, vscode, agent, extension, mcp, model, api, cli, rules, provider
coderabbit | CodeRabbit | https://docs.coderabbit.ai/llms.txt | coderabbit
cypress | Cypress | https://docs.cypress.io/llms.txt | cypress | test, tests, testing, e2e, component, selector, cy.get, cy.intercept, browser, ci, spec
dagster | Dagster | https://docs.dagster.io/llms.txt | dagster
descope | Descope | https://docs.descope.com/llms.txt | descope
dify | Dify | https://docs.dify.ai/llms.txt | dify
directus | Directus | https://directus.io/docs/llms.txt | directus
framer | Framer | https://www.framer.com/llms.txt | framer | site, cms, plugin, override, template, publish, domain, website, code component
gladia | Gladia | https://docs.gladia.io/llms.txt | gladia
glama | Glama | https://glama.ai/llms.txt | glama, glama.ai
grafana | Grafana | https://grafana.com/llms.txt | grafana, logql, grafana loki, grafana alloy, grafana mimir
greptile | Greptile | https://www.greptile.com/docs/llms.txt | greptile
growthbook | GrowthBook | https://docs.growthbook.io/llms.txt | growthbook
gsap | GSAP | https://gsap.com/llms.txt | gsap, greensock, scrolltrigger
helicone | Helicone | https://docs.helicone.ai/llms.txt | helicone
heroui | HeroUI | https://www.heroui.com/llms.txt | heroui, nextui
heygen | HeyGen | https://docs.heygen.com/llms.txt | heygen
hightouch | Hightouch | https://hightouch.com/docs/llms.txt | hightouch
honeycomb | Honeycomb | https://docs.honeycomb.io/llms.txt | honeycomb | observability, trace, traces, tracing, query, otel, opentelemetry, span, spans, dataset, refinery, slo
hubspot | HubSpot | https://developers.hubspot.com/docs/llms.txt | hubspot
hume | Hume | https://dev.hume.ai/llms.txt | hume ai, hume evi, hume octave, hume api, hume tts
hyperbrowser | Hyperbrowser | https://docs.hyperbrowser.ai/llms.txt | hyperbrowser
ideogram | Ideogram | https://developer.ideogram.ai/llms.txt | ideogram
infisical | Infisical | https://infisical.com/docs/llms.txt | infisical
influx | InfluxData | https://docs.influxdata.com/llms.txt | influxdb, influxdata, telegraf, influxql
intercom | Intercom | https://developers.intercom.com/llms.txt | intercom | api, webhook, webhooks, conversation, conversations, fin, messenger, contact, contacts, ticket, tickets, app
jina | Jina AI | https://jina.ai/llms.txt | jina, jina ai, r.jina.ai, jina reader, jina embeddings
kinde | Kinde | https://docs.kinde.com/llms.txt | kinde
klaviyo | Klaviyo | https://developers.klaviyo.com/llms.txt | klaviyo
krea | Krea | https://docs.krea.ai/llms.txt | krea, krea ai
lambdacloud | Lambda Cloud | https://docs.lambda.ai/llms.txt | lambda cloud, lambda labs, lambda.ai
lancedb | LanceDB | https://docs.lancedb.com/llms.txt | lancedb
langflow | Langflow | https://docs.langflow.org/llms.txt | langflow
launchdarkly | LaunchDarkly | https://launchdarkly.com/docs/llms.txt | launchdarkly
lindy | Lindy | https://docs.lindy.ai/llms.txt | lindy ai, lindy.ai
linkup | Linkup | https://docs.linkup.so/llms.txt | linkup api, linkup search, linkup.so, linkup | api, search, endpoint, credits, sourcedanswer, depth
logfire | Pydantic Logfire | https://logfire.pydantic.dev/docs/llms.txt | logfire
loops | Loops | https://loops.so/docs/llms.txt | loops.so, loops email, loops api
mailchimp | Mailchimp | https://mailchimp.com/developer/llms.txt | mailchimp, mandrill
mantine | Mantine | https://mantine.dev/llms.txt | mantine
gmaps | Google Maps Platform | https://developers.google.com/maps/llms.txt | google maps, places api, geocoding api, maps javascript api, routes api, google places
minimax | MiniMax | https://platform.minimax.io/docs/llms.txt | minimax, hailuo | model, models, api, video, speech, hailuo, token, tokens, context, pricing, llm
mixpanel | Mixpanel | https://docs.mixpanel.com/llms.txt | mixpanel
motherduck | MotherDuck | https://motherduck.com/docs/llms.txt | motherduck
motion | Motion | https://motion.dev/llms.txt | motion.dev, framer motion, framer-motion, motion for react, animatepresence
nebius | Nebius | https://docs.nebius.com/llms.txt | nebius
ngrok | ngrok | https://ngrok.com/docs/llms.txt | ngrok
nile | Nile | https://www.thenile.dev/docs/llms.txt | thenile, nile database, nile postgres
novita | Novita AI | https://novita.ai/docs/llms.txt | novita, novita ai
onepassword | 1Password | https://developer.1password.com/llms.txt | 1password
opencode | OpenCode | https://opencode.ai/docs/llms.txt | opencode
oxylabs | Oxylabs | https://developers.oxylabs.io/llms.txt | oxylabs
paddle | Paddle | https://developer.paddle.com/llms.txt | paddle | billing, checkout, subscription, subscriptions, webhook, webhooks, price, prices, tax, merchant of record, sandbox, transaction
parallel | Parallel | https://docs.parallel.ai/llms.txt | parallel.ai, parallel web systems, parallel search api, parallel task api, parallel extract api, parallel findall
payload | Payload CMS | https://payloadcms.com/llms.txt | payload cms, payloadcms
paypal | PayPal | https://developer.paypal.com/llms.txt | paypal
pipecat | Pipecat | https://docs.pipecat.ai/llms.txt | pipecat
pipedream | Pipedream | https://pipedream.com/docs/llms.txt | pipedream
plivo | Plivo | https://www.plivo.com/docs/llms.txt | plivo
polar | Polar | https://polar.sh/docs/llms.txt | polar.sh, polar | checkout, billing, subscription, subscriptions, merchant of record, webhook, webhooks, license key, license keys, payments
portkey | Portkey | https://portkey.ai/docs/llms.txt | portkey
prefect | Prefect | https://docs.prefect.io/llms.txt | prefect | flow, flows, task, tasks, deployment, worker, work pool, python, orchestration, server, cloud, block
ramp | Ramp | https://docs.ramp.com/llms.txt | ramp api, ramp card, ramp cards, ramp developer
recraft | Recraft | https://www.recraft.ai/docs/llms.txt | recraft
devvit | Reddit for Developers | https://developers.reddit.com/docs/llms.txt | devvit, reddit for developers, reddit developer platform
reducto | Reducto | https://docs.reducto.ai/llms.txt | reducto
relevance | Relevance AI | https://relevanceai.com/docs/llms.txt | relevance ai, relevanceai
retell | Retell AI | https://docs.retellai.com/llms.txt | retell, retell ai, retellai
revenuecat | RevenueCat | https://www.revenuecat.com/docs/llms.txt | revenuecat
rime | Rime | https://docs.rime.ai/llms.txt | rime ai, rime tts, rime.ai
roblox | Roblox | https://create.roblox.com/docs/llms.txt | roblox, luau
rolldown | Rolldown | https://rolldown.rs/llms.txt | rolldown
rspack | Rspack | https://rspack.rs/llms.txt | rspack, rsbuild, rslib
sambanova | SambaNova | https://docs.sambanova.ai/llms.txt | sambanova
sanity | Sanity | https://www.sanity.io/docs/llms.txt | sanity.io, groq query, sanity | cms, groq, studio, schema, content lake, portable text, dataset, document
semgrep | Semgrep | https://semgrep.dev/docs/llms.txt | semgrep
siliconflow | SiliconFlow | https://docs.siliconflow.com/llms.txt | siliconflow
snyk | Snyk | https://docs.snyk.io/llms.txt | snyk
solidjs | SolidJS | https://docs.solidjs.com/llms.txt | solidjs, solid.js, solidstart, createsignal
spline | Spline | https://docs.spline.design/llms.txt | spline 3d, spline.design, spline design
statsig | Statsig | https://docs.statsig.com/llms.txt | statsig
steel | Steel | https://docs.steel.dev/llms.txt | steel.dev, steel browser, steel sessions api
storybook | Storybook | https://storybook.js.org/llms.txt | storybook
strapi | Strapi | https://docs.strapi.io/llms.txt | strapi
stytch | Stytch | https://stytch.com/docs/llms.txt | stytch
supertokens | SuperTokens | https://supertokens.com/docs/llms.txt | supertokens
surreal | SurrealDB | https://surrealdb.com/docs/llms.txt | surrealdb, surrealql
svelte | Svelte | https://svelte.dev/llms.txt | svelte, sveltekit
telnyx | Telnyx | https://developers.telnyx.com/llms.txt | telnyx
timescale | Tiger Data (TimescaleDB) | https://www.tigerdata.com/docs/llms.txt | timescaledb, timescale, tiger data, tigerdata, hypertable, hypertables
turborepo | Turborepo | https://turborepo.com/llms.txt | turborepo, turbo.json
unstructured | Unstructured | https://docs.unstructured.io/llms.txt | unstructured.io, unstructured api, unstructured | partition, partitioning, chunking, elements, ingestion, chunk_by_title
vapi | Vapi | https://docs.vapi.ai/llms.txt | vapi
vastai | Vast.ai | https://docs.vast.ai/llms.txt | vast.ai, vastai, vast ai
vespa | Vespa | https://docs.vespa.ai/llms.txt | vespa.ai, vespa | search, ranking, schema, yql, tensor, query, document, vector, engine
wandb | Weights & Biases | https://docs.wandb.ai/llms.txt | wandb, weights & biases, weights and biases, w&b, coreweave
warp | Warp | https://docs.warp.dev/llms.txt | warp terminal, warp.dev, warp agent
wise | Wise Platform | https://docs.wise.com/llms.txt | wise api, wise platform, transferwise, wise | transfer, transfers, quote, recipient, balance, webhook, payout, payouts, multi-currency
wix | Wix | https://dev.wix.com/docs/llms.txt | wix, velo by wix
woocommerce | WooCommerce | https://developer.woocommerce.com/llms.txt | woocommerce
gworkspace | Google Workspace | https://developers.google.com/workspace/llms.txt | google workspace, gmail api, google drive api, google sheets api, google docs api, google calendar api, apps script, google sheets, google drive, google calendar
xapi | X API | https://docs.x.com/llms.txt | x api, twitter api, twitter, x.com api, xurl
xata | Xata | https://xata.io/docs/llms.txt | xata
youcom | You.com | https://docs.you.com/llms.txt | you.com
zai | Z.ai | https://docs.z.ai/llms.txt | z.ai, zhipu, bigmodel, glm-5, glm-4.6, glm-4.5, glm-4.7, glm 5, glm-5.3
zustand | Zustand | https://zustand.docs.pmnd.rs/llms.txt | zustand
`;
// what a line cannot say. rows: a maker without an index, whose few long pages are named here with what stands in them. with: whose whole texts are searched too, because this maker's own pages let no program in
// (solana.com answers 429) or publish no whole text
export const EXTRA = {
  // (since 3.283) Google Cloud has no index for agents, but every page as Markdown (node/twin.mjs): the pages that hold its numbers stand here
  curl: { rows: [['curl command line: every option', 'https://curl.se/docs/manpage.html', 'options, header, headers, request header, user agent, json, post, data, upload, basic auth, username, password, bearer token, follow, silent, verbose, save, output file, -L, --location, --max-redirs, redirects, --max-time, --connect-timeout, timeout, --retry, -k, --insecure, -H, -d, --data-binary, -F, -X, -o, -O, --compressed, exit codes, proxy, cookies, http2, http3'], ['curl: the exit codes of libcurl', 'https://curl.se/libcurl/c/libcurl-errors.html', 'exit code, error code, CURLE_COULDNT_RESOLVE_HOST, 6, 7, 28, 35, 52, 56, 60, SSL, timeout'], ['curl: the questions asked most', 'https://curl.se/docs/faq.html', 'faq, binary, ssl, certificate, windows'], ['curl: the change log', 'https://curl.se/changes.html', 'version, release, changes, new option']] },
  golang: { rows: [['Go: a guide to the garbage collector', 'https://go.dev/doc/gc-guide', 'garbage collector, GC, GOGC, GOMEMLIMIT, memory limit, heap, latency, concurrent mark sweep, green tea'], ['The Go language specification', 'https://go.dev/ref/spec', 'types, generics, type parameters, for range, slices, maps, channels, select, defer, constants, integer overflow, zero value, method sets'], ['Go modules reference', 'https://go.dev/ref/mod', 'go.mod, go.sum, module, replace, exclude, retract, version, semantic import versioning, GOPROXY, GOPRIVATE, GOSUMDB, vendor, workspaces, go.work, toolchain'], ['Go: the questions asked most', 'https://go.dev/doc/faq', 'faq, nil error, interface, stack, heap, exceptions, GOMAXPROCS'], ['Effective Go', 'https://go.dev/doc/effective_go', 'names, interfaces, embedding, concurrency, errors, panic, recover'], ['Go: installation', 'https://go.dev/doc/install', 'install, PATH, linux, mac, windows'], ['Go: release history and policy', 'https://go.dev/doc/devel/release', 'release, versions, support, security, minor release'], ['The go command', 'https://pkg.go.dev/cmd/go', 'go build, go test, go get, go install, flags, -race, -ldflags, build tags, cache, GOFLAGS, environment'], ['Go: data race detector', 'https://go.dev/doc/articles/race_detector', 'race, -race, detector'], ['Go: memory model', 'https://go.dev/ref/mem', 'memory model, happens before, atomic, synchronization']] },
  'gcp-bigquery': { rows: [['BigQuery: quotas and limits', 'https://docs.cloud.google.com/bigquery/quotas', 'quota, limit, maximum, columns, tables, rows, size, query, partitions, concurrent, load jobs, streaming inserts, export, copy, datasets, 10,000, bytes, resolved query length'], ['BigQuery: error messages', 'https://docs.cloud.google.com/bigquery/docs/error-messages', 'error, accessDenied, quotaExceeded, rateLimitExceeded, resourcesExceeded, notFound, invalid, status, 400, 403'], ['BigQuery: data types', 'https://docs.cloud.google.com/bigquery/docs/reference/standard-sql/data-types', 'type, STRING, NUMERIC, BIGNUMERIC, INT64, FLOAT64, TIMESTAMP, DATETIME, JSON, ARRAY, STRUCT, range, precision'], ['BigQuery: storage write API', 'https://docs.cloud.google.com/bigquery/docs/write-api', 'write, stream, append, exactly once'], ['BigQuery: partitioned tables', 'https://docs.cloud.google.com/bigquery/docs/partitioned-tables', 'partition, partitioned, expiration, pruning'], ['BigQuery: clustered tables', 'https://docs.cloud.google.com/bigquery/docs/clustered-tables', 'cluster, clustering'], ['BigQuery: slots and reservations', 'https://docs.cloud.google.com/bigquery/docs/slots', 'slot, reservation, edition, autoscaling']] },
  'gcp-run': { rows: [['Cloud Run: quotas and limits', 'https://docs.cloud.google.com/run/quotas', 'quota, limit, maximum, instances, memory, cpu, request size, response size, timeout, services, revisions, environment variables'], ['Cloud Run: request timeout', 'https://docs.cloud.google.com/run/docs/configuring/request-timeout', 'timeout, 300 seconds, 60 minutes, maximum'], ['Cloud Run: memory limits', 'https://docs.cloud.google.com/run/docs/configuring/services/memory-limits', 'memory, 512 MiB, 32 GiB'], ['Cloud Run: concurrency', 'https://docs.cloud.google.com/run/docs/about-concurrency', 'concurrency, requests per instance, 80, 1000'], ['Cloud Run: container contract', 'https://docs.cloud.google.com/run/docs/container-contract', 'port, PORT, 8080, startup, shutdown, SIGTERM, 10 seconds, file system, metadata'], ['Cloud Run: troubleshooting', 'https://docs.cloud.google.com/run/docs/troubleshooting', 'error, 403, 404, 429, 500, 503, 504, container failed to start']] },
  'gcp-functions': { rows: [['Cloud Run functions: quotas and limits', 'https://docs.cloud.google.com/functions/quotas', 'quota, limit, maximum, timeout, memory, deployment size, source, request size, response size, functions']] },
  'gcp-pubsub': { rows: [['Pub/Sub: quotas and limits', 'https://docs.cloud.google.com/pubsub/quotas', 'quota, limit, maximum, message size, attributes, topics, subscriptions, ack deadline, throughput, publish'], ['Pub/Sub: subscriptions', 'https://docs.cloud.google.com/pubsub/docs/subscription-properties', 'acknowledgment deadline, retention, expiration, dead letter, retry, ordering, exactly once']] },
  'gcp-storage': { rows: [['Cloud Storage: quotas and limits', 'https://docs.cloud.google.com/storage/quotas', 'quota, limit, maximum, object size, 5 TiB, bucket name, bandwidth, updates per second, metadata'], ['Cloud Storage: signed URLs', 'https://docs.cloud.google.com/storage/docs/access-control/signed-urls', 'signed url, expiration, 7 days, 604800'], ['Cloud Storage: storage classes', 'https://docs.cloud.google.com/storage/docs/storage-classes', 'class, standard, nearline, coldline, archive, minimum storage duration']] },
  'gcp-firestore': { rows: [['Firestore: quotas and limits', 'https://docs.cloud.google.com/firestore/quotas', 'quota, limit, maximum, document size, 1 MiB, writes, index, subcollections, collection id, transaction, batch, 500']] },
  'gcp-gke': { rows: [['GKE: quotas and limits', 'https://docs.cloud.google.com/kubernetes-engine/quotas', 'quota, limit, maximum, nodes, pods, clusters, autopilot, 256 pods per node'], ['GKE: release schedule', 'https://docs.cloud.google.com/kubernetes-engine/docs/release-schedule', 'version, release channel, end of support, schedule']] },
  'gcp-compute': { rows: [['Compute Engine: allocation quotas', 'https://docs.cloud.google.com/compute/resource-usage', 'quota, limit, cpus, disks, gpus, ip addresses, instances'], ['Compute Engine: machine families', 'https://docs.cloud.google.com/compute/docs/machine-resource', 'machine type, vCPU, memory, e2, n4, c4, a3']] },
  'gcp-vertex': { rows: [['Vertex AI: quotas and limits for generative AI', 'https://docs.cloud.google.com/vertex-ai/generative-ai/docs/quotas', 'quota, limit, tokens per minute, requests per minute, region, model, gemini']] },
  'gcp-sql': { rows: [['Cloud SQL: quotas and limits', 'https://docs.cloud.google.com/sql/docs/quotas', 'quota, limit, maximum, connections, storage, instances, databases, memory']] },
  'gcp-spanner': { rows: [['Spanner: quotas and limits', 'https://docs.cloud.google.com/spanner/quotas', 'quota, limit, maximum, mutations, commit, tables, columns, indexes, nodes, 80,000']] },
  'gcp-iam': { rows: [['Google Cloud IAM: quotas and limits', 'https://docs.cloud.google.com/iam/quotas', 'quota, limit, service accounts, keys, roles, bindings, principals, policy']] },
  'gcp-other': { rows: [['Secret Manager: quotas and limits', 'https://docs.cloud.google.com/secret-manager/quotas', 'secret manager, secret, version, payload, 64 KiB, access requests'], ['Cloud Tasks: quotas and limits', 'https://docs.cloud.google.com/tasks/docs/quotas', 'cloud tasks, task, queue, size, 30 days, dispatch, rate'], ['Cloud Scheduler: quotas and limits', 'https://docs.cloud.google.com/scheduler/quotas', 'cloud scheduler, jobs, cron'], ['Cloud Logging: quotas and limits', 'https://docs.cloud.google.com/logging/quotas', 'cloud logging, log entry, size, retention, labels'], ['Artifact Registry: quotas and limits', 'https://docs.cloud.google.com/artifact-registry/quotas', 'artifact registry, image, size, requests'], ['Cloud Build: quotas and limits', 'https://docs.cloud.google.com/build/quotas', 'cloud build, build timeout, concurrent builds, steps, 24 hours'], ['Bigtable: quotas and limits', 'https://docs.cloud.google.com/bigtable/quotas', 'bigtable, row, cell, column family, size, nodes'], ['Cloud Load Balancing: quotas and limits', 'https://docs.cloud.google.com/load-balancing/docs/quotas', 'load balancing, backend, url map, certificate, timeout, header size']] },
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
  telegram: { more: [
    ['Bots FAQ: broadcasting, limits, how fast a bot may send', 'https://core.telegram.org/bots/faq', 'limits, 30 messages per second, one message per second in a chat, 20 messages per minute in a group, broadcast, flood, privacy mode, file size'],
    ['Formatting options', 'https://core.telegram.org/bots/api/formatting', 'MarkdownV2, HTML, parse_mode, escape, message entities'],
    ['Rich messages', 'https://core.telegram.org/bots/api/rich-messages', 'rich message, 32768 characters, blocks'],
    ['Bot API changelog', 'https://core.telegram.org/bots/api-changelog', 'version, new, added, changed'],
    ['Telegram Mini Apps', 'https://core.telegram.org/bots/webapps', 'mini app, web app, initData, theme, validate'],
    ['Payments with Telegram Stars', 'https://core.telegram.org/bots/payments-stars', 'stars, payment, digital goods, invoice, refund'],
    ['All types', 'https://core.telegram.org/bots/api/types', 'type, object, field'],
    ['Telegram API (MTProto): method pages', 'https://core.telegram.org/methods', 'mtproto, method, user account'],
  ] },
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
aisdk | AI SDK by Vercel | https://ai-sdk.dev/llms.txt | ai sdk, ai-sdk, vercel ai sdk, generatetext, streamtext, generateobject, usechat
`;
// (since 3.283) AWS keeps an index and a Markdown page for every page of every guide. One index of 996 guides did not lead to them: the word that names the service was taken for the name of the maker, and what was
// left ("maximum number of items in a transaction") found no guide. So the guides agents ask about most stand here as makers of their own
const AWS = `
aws-dynamodb | Amazon DynamoDB | https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/llms.txt | dynamodb, dynamo db, transactwriteitems, batchwriteitem, partiql
aws-lambda | AWS Lambda | https://docs.aws.amazon.com/lambda/latest/dg/llms.txt | aws lambda, lambda function, lambda functions, lambda layer, lambda layers, lambda@edge, lambda | aws, amazon, function, functions, timeout, memory, layer, layers, limit, limits, quota, runtime, runtimes, cold, concurrency, invoke, invocation, payload, handler, vpc, sqs, trigger, deployment, zip
aws-s3 | Amazon S3 | https://docs.aws.amazon.com/AmazonS3/latest/userguide/llms.txt | amazon s3, aws s3, s3 bucket, s3 buckets, s3 object, s3 lifecycle, presigned url, s3 glacier, s3 express, s3 | aws, amazon, bucket, buckets, object, objects, upload, multipart, key, storage, policy, presigned, lifecycle, versioning, prefix, cors, acl, class
aws-ec2 | Amazon EC2 | https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/llms.txt | amazon ec2, aws ec2, ec2, spot instance, spot instances, ebs volume, amazon ebs, gp3
aws-sqs | Amazon SQS | https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/llms.txt | sqs, amazon sqs, fifo queue, dead-letter queue, visibility timeout
aws-sns | Amazon SNS | https://docs.aws.amazon.com/sns/latest/dg/llms.txt | amazon sns, aws sns, sns topic, sns topics, sns | aws, amazon, topic, topics, sqs, subscription, message, messages, publish, sms, notification
aws-ecs | Amazon ECS | https://docs.aws.amazon.com/AmazonECS/latest/developerguide/llms.txt | amazon ecs, aws ecs, ecs task, ecs tasks, ecs service, fargate, ecs | aws, amazon, task, tasks, container, containers, cluster, service, fargate, definition
aws-eks | Amazon EKS | https://docs.aws.amazon.com/eks/latest/userguide/llms.txt | amazon eks, aws eks, eks
aws-rds | Amazon RDS | https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/llms.txt | amazon rds, aws rds, rds instance, rds proxy, rds | aws, amazon, database, instance, instances, postgres, postgresql, mysql, backup, snapshot, connections, storage
aws-aurora | Amazon Aurora | https://docs.aws.amazon.com/AmazonRDS/latest/AuroraUserGuide/llms.txt | amazon aurora, aurora serverless, aurora mysql, aurora postgresql, aurora | aws, amazon, database, serverless, cluster, postgres, mysql, replica, acu
aws-dsql | Amazon Aurora DSQL | https://docs.aws.amazon.com/aurora-dsql/latest/userguide/llms.txt | aurora dsql, dsql
aws-cloudfront | Amazon CloudFront | https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/llms.txt | cloudfront
aws-cloudwatch | Amazon CloudWatch | https://docs.aws.amazon.com/AmazonCloudWatch/latest/monitoring/llms.txt | cloudwatch, cloudwatch metrics, cloudwatch alarm
aws-cloudwatch-logs | Amazon CloudWatch Logs | https://docs.aws.amazon.com/AmazonCloudWatch/latest/logs/llms.txt | cloudwatch logs, cloudwatch log, logs insights, log group, log groups
aws-cloudformation | AWS CloudFormation | https://docs.aws.amazon.com/AWSCloudFormation/latest/UserGuide/llms.txt | cloudformation
aws-cloudtrail | AWS CloudTrail | https://docs.aws.amazon.com/awscloudtrail/latest/userguide/llms.txt | cloudtrail
aws-apigateway | Amazon API Gateway | https://docs.aws.amazon.com/apigateway/latest/developerguide/llms.txt | api gateway, amazon api gateway, aws api gateway | aws, amazon, lambda, rest, websocket, integration, timeout, stage, authorizer, throttling, quota, payload, 504, 429, status
aws-stepfunctions | AWS Step Functions | https://docs.aws.amazon.com/step-functions/latest/dg/llms.txt | step functions, aws step functions, amazon states language
aws-eventbridge | Amazon EventBridge | https://docs.aws.amazon.com/eventbridge/latest/userguide/llms.txt | eventbridge
aws-bedrock | Amazon Bedrock | https://docs.aws.amazon.com/bedrock/latest/userguide/llms.txt | amazon bedrock, aws bedrock, bedrock | aws, amazon, model, models, claude, inference, guardrail, guardrails, knowledge, agent, agents, api, region, token, tokens, converse, invokemodel
aws-agentcore | Amazon Bedrock AgentCore | https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/llms.txt | agentcore, bedrock agentcore
aws-sagemaker | Amazon SageMaker AI | https://docs.aws.amazon.com/sagemaker/latest/dg/llms.txt | sagemaker
aws-cognito | Amazon Cognito | https://docs.aws.amazon.com/cognito/latest/developerguide/llms.txt | cognito
aws-iam | AWS IAM | https://docs.aws.amazon.com/IAM/latest/UserGuide/llms.txt | aws iam, iam role, iam roles, iam policy, iam policies, iam user, assumerole, iam | aws, amazon, role, roles, policy, policies, user, users, permission, permissions, sts, access, trust, arn, principal
aws-kms | AWS KMS | https://docs.aws.amazon.com/kms/latest/developerguide/llms.txt | aws kms, kms key, kms keys, kms | aws, amazon, key, keys, encrypt, encryption, decrypt, rotation
aws-secretsmanager | AWS Secrets Manager | https://docs.aws.amazon.com/secretsmanager/latest/userguide/llms.txt | secrets manager, aws secrets manager | aws, amazon, secret, secrets, rotation, lambda, rds, password
aws-route53 | Amazon Route 53 | https://docs.aws.amazon.com/Route53/latest/DeveloperGuide/llms.txt | route 53, route53, hosted zone
aws-vpc | Amazon VPC | https://docs.aws.amazon.com/vpc/latest/userguide/llms.txt | aws vpc, amazon vpc, nat gateway, vpc peering, security group, security groups, vpc | aws, amazon, subnet, subnets, nat, gateway, cidr, ec2, peering, endpoint, endpoints, inbound, outbound, rules
aws-elasticache | Amazon ElastiCache | https://docs.aws.amazon.com/AmazonElastiCache/latest/dg/llms.txt | elasticache
aws-kinesis | Amazon Kinesis Data Streams | https://docs.aws.amazon.com/streams/latest/dev/llms.txt | kinesis data streams, kinesis stream, kinesis streams, kinesis shard, kinesis
aws-firehose | Amazon Data Firehose | https://docs.aws.amazon.com/firehose/latest/dev/llms.txt | data firehose, kinesis firehose, firehose | aws, amazon, kinesis, s3, delivery, stream, streams, record, records, buffer
aws-athena | Amazon Athena | https://docs.aws.amazon.com/athena/latest/ug/llms.txt | amazon athena, aws athena, athena | aws, amazon, sql, query, queries, s3, partition, table, workgroup, dml, ddl, timeout
aws-redshift | Amazon Redshift | https://docs.aws.amazon.com/redshift/latest/dg/llms.txt | redshift
aws-msk | Amazon MSK | https://docs.aws.amazon.com/msk/latest/developerguide/llms.txt | amazon msk, aws msk, msk | aws, amazon, kafka, broker, brokers, cluster
aws-opensearch | Amazon OpenSearch Service | https://docs.aws.amazon.com/opensearch-service/latest/developerguide/llms.txt | opensearch service, amazon opensearch, aws opensearch, opensearch serverless
aws-apprunner | AWS App Runner | https://docs.aws.amazon.com/apprunner/latest/dg/llms.txt | app runner, aws app runner | aws, amazon, service, container, source, autoscaling, scaling, deploy
aws-amplify | AWS Amplify | https://docs.aws.amazon.com/amplify/latest/userguide/llms.txt | aws amplify, amplify hosting, amplify | aws, amazon, hosting, deploy, build, app, domain, nextjs, next.js, branch
aws-appsync | AWS AppSync | https://docs.aws.amazon.com/appsync/latest/devguide/llms.txt | appsync
aws-cdk | AWS CDK | https://docs.aws.amazon.com/cdk/v2/guide/llms.txt | aws cdk, cdk bootstrap, cdk deploy, cdk synth, cdk | aws, amazon, stack, stacks, construct, constructs, deploy, bootstrap, synth, cloudformation, app
aws-sam | AWS SAM | https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/llms.txt | aws sam, sam cli, sam template, sam local, sam build, sam deploy
aws-ses | Amazon SES | https://docs.aws.amazon.com/ses/latest/dg/llms.txt | amazon ses, aws ses, ses | aws, amazon, email, emails, sandbox, sending, smtp, dkim, bounce, quota, domain
aws-waf | AWS WAF | https://docs.aws.amazon.com/waf/latest/developerguide/llms.txt | aws waf, web acl, aws shield
aws-codebuild | AWS CodeBuild | https://docs.aws.amazon.com/codebuild/latest/userguide/llms.txt | codebuild, buildspec
aws-codepipeline | AWS CodePipeline | https://docs.aws.amazon.com/codepipeline/latest/userguide/llms.txt | codepipeline
aws-beanstalk | AWS Elastic Beanstalk | https://docs.aws.amazon.com/elasticbeanstalk/latest/dg/llms.txt | elastic beanstalk, beanstalk, ebextensions
aws-lightsail | Amazon Lightsail | https://docs.aws.amazon.com/lightsail/latest/userguide/llms.txt | lightsail
aws-efs | Amazon EFS | https://docs.aws.amazon.com/efs/latest/ug/llms.txt | amazon efs, aws efs, efs | aws, amazon, file, mount, throughput, ec2, lambda, nfs, storage
aws-glue | AWS Glue | https://docs.aws.amazon.com/glue/latest/dg/llms.txt | aws glue, glue job, glue crawler, glue catalog, glue studio
aws-emr | Amazon EMR | https://docs.aws.amazon.com/emr/latest/ManagementGuide/llms.txt | amazon emr, aws emr, emr cluster, emr serverless
aws-alb | Application Load Balancer | https://docs.aws.amazon.com/elasticloadbalancing/latest/application/llms.txt | application load balancer, aws alb, elastic load balancing, target group, alb | aws, amazon, target, targets, listener, rule, idle, timeout, health, 502, 503, 504, sticky
aws-nlb | Network Load Balancer | https://docs.aws.amazon.com/elasticloadbalancing/latest/network/llms.txt | network load balancer, aws nlb, nlb | aws, amazon, target, listener, tcp, udp, idle, timeout, static
aws-cli | AWS CLI | https://docs.aws.amazon.com/cli/latest/userguide/llms.txt | aws cli, aws configure, awscli, aws sso login
aws-ssm | AWS Systems Manager | https://docs.aws.amazon.com/systems-manager/latest/userguide/llms.txt | systems manager, parameter store, session manager, aws ssm, ssm parameter
aws-acm | AWS Certificate Manager | https://docs.aws.amazon.com/acm/latest/userguide/llms.txt | aws certificate manager, acm certificate, amazon acm, aws acm
aws-batch | AWS Batch | https://docs.aws.amazon.com/batch/latest/userguide/llms.txt | aws batch
aws-organizations | AWS Organizations | https://docs.aws.amazon.com/organizations/latest/userguide/llms.txt | aws organizations, service control policy, scp policy
aws-identitycenter | AWS IAM Identity Center | https://docs.aws.amazon.com/singlesignon/latest/userguide/llms.txt | iam identity center, aws sso, identity center | aws, amazon, iam, sso, permission, account
aws-q | Amazon Q Developer | https://docs.aws.amazon.com/amazonq/latest/qdeveloper-ug/llms.txt | amazon q developer, amazon q, codewhisperer
aws-textract | Amazon Textract | https://docs.aws.amazon.com/textract/latest/dg/llms.txt | textract
aws-rekognition | Amazon Rekognition | https://docs.aws.amazon.com/rekognition/latest/dg/llms.txt | rekognition
aws-transcribe | Amazon Transcribe | https://docs.aws.amazon.com/transcribe/latest/dg/llms.txt | amazon transcribe, aws transcribe
aws-polly | Amazon Polly | https://docs.aws.amazon.com/polly/latest/dg/llms.txt | amazon polly, aws polly
aws-sdk-js | AWS SDK for JavaScript | https://docs.aws.amazon.com/sdk-for-javascript/v3/developer-guide/llms.txt | aws sdk for javascript, aws-sdk v3, aws sdk v3, @aws-sdk
aws-iot | AWS IoT Core | https://docs.aws.amazon.com/iot/latest/developerguide/llms.txt | aws iot, aws iot core
aws-mq | Amazon MQ | https://docs.aws.amazon.com/amazon-mq/latest/developer-guide/llms.txt | amazon mq
aws-dms | AWS DMS | https://docs.aws.amazon.com/dms/latest/userguide/llms.txt | aws dms, database migration service
aws-backup | AWS Backup | https://docs.aws.amazon.com/aws-backup/latest/devguide/llms.txt | aws backup
aws-config | AWS Config | https://docs.aws.amazon.com/config/latest/developerguide/llms.txt | aws config rule, aws config rules, aws config
aws-guardduty | Amazon GuardDuty | https://docs.aws.amazon.com/guardduty/latest/ug/llms.txt | guardduty
aws-xray | AWS X-Ray | https://docs.aws.amazon.com/xray/latest/devguide/llms.txt | aws x-ray, x-ray daemon
aws-billing | AWS Billing | https://docs.aws.amazon.com/awsaccountbilling/latest/aboutv2/llms.txt | aws billing, aws free tier, aws bill, aws invoice
aws-marketplace | AWS Marketplace | https://docs.aws.amazon.com/marketplace/latest/userguide/llms.txt | aws marketplace
`, LATER = `
nestjs | NestJS | https://docs.nestjs.com/llms.txt | nestjs, nest.js
android | Android | https://developer.android.com/develop/llms.txt | android, jetpack compose, android studio, androidmanifest
playbilling | Google Play Billing | https://developer.android.com/google/play/billing/llms.txt | play billing, google play billing
curl | curl | https://curl.se/docs/ | curl, libcurl
golang | Go | https://go.dev/doc/ | golang, go modules, go module, go.mod, goroutine, goroutines, gomaxprocs, gogc, gomemlimit, go 1.27, go 1.26, go 1.25, in go, of go, go language, go compiler, go command
gcp-bigquery | Google BigQuery | https://docs.cloud.google.com/bigquery/docs/ | bigquery, big query
gcp-run | Google Cloud Run | https://docs.cloud.google.com/run/docs/ | cloud run
gcp-functions | Google Cloud Run functions | https://docs.cloud.google.com/functions/docs/ | cloud functions, cloud run functions
gcp-pubsub | Google Cloud Pub/Sub | https://docs.cloud.google.com/pubsub/docs/ | pub/sub, pubsub, cloud pub/sub
gcp-storage | Google Cloud Storage | https://docs.cloud.google.com/storage/docs/ | google cloud storage, gcs, gcs bucket, cloud storage
gcp-firestore | Firestore in Google Cloud | https://docs.cloud.google.com/firestore/docs/ | cloud firestore
gcp-gke | Google Kubernetes Engine | https://docs.cloud.google.com/kubernetes-engine/docs/ | gke, google kubernetes engine
gcp-compute | Google Compute Engine | https://docs.cloud.google.com/compute/docs/ | compute engine, gce
gcp-vertex | Vertex AI | https://docs.cloud.google.com/vertex-ai/docs/ | vertex ai
gcp-sql | Google Cloud SQL | https://docs.cloud.google.com/sql/docs/ | cloud sql
gcp-spanner | Google Spanner | https://docs.cloud.google.com/spanner/docs/ | cloud spanner, google spanner
gcp-iam | Google Cloud IAM | https://docs.cloud.google.com/iam/docs/ | google cloud iam, gcp iam, gcp service account
gcp-other | Google Cloud | https://docs.cloud.google.com/docs/ | google cloud secret manager, gcp secret manager, cloud tasks, cloud scheduler, cloud logging, artifact registry, cloud build, bigtable, cloud load balancing
laravel | Laravel | https://laravel.com/llms.txt | laravel
tauri | Tauri | https://v2.tauri.app/llms.txt | tauri
neo4j | Neo4j | https://neo4j.com/docs/llms.txt | neo4j, cypher query, cypher queries
confluent | Confluent (Apache Kafka) | https://docs.confluent.io/llms.txt | confluent, apache kafka, kafka, ksqldb, schema registry
webpack | webpack | https://webpack.js.org/llms.txt | webpack
fastify | Fastify | https://fastify.dev/llms.txt | fastify
express | Express.js | https://expressjs.com/llms.txt | express.js, expressjs, express | node, node.js, middleware, router, route, routes, app, req, res, server, body
selenium | Selenium | https://www.selenium.dev/llms.txt | selenium, chromedriver, webdriver
mariadb | MariaDB | https://mariadb.com/docs/llms.txt | mariadb
opentelemetry | OpenTelemetry | https://opentelemetry.io/llms.txt | opentelemetry, otel, otlp
prettier | Prettier | https://prettier.io/llms.txt | prettier
salesforce | Salesforce | https://docs.salesforce.com/llms.txt | salesforce, apex class, soql
docsrs | docs.rs | https://docs.rs/llms.txt | docs.rs
`;
export const WHOLE = { uv: 'https://docs.astral.sh/uv/search/search_index.json', ruff: 'https://docs.astral.sh/ruff/search/search_index.json' };
// a whole text is one when it has at least 500 letters for every page of the index; Cloudflare's stands beside the index of each product (fulls), its one file of everything is too large
export const wholeOf = (size, pages) => size >= 40_000 && size < 16_900_000 && size / Math.max(1, pages) >= 500;
// how a site writes the address of an older edition: the segment of the newest, then that of the edition ({v}: 0.61.2, {xy}: 4.5)
const EDITIONS = { python: '3>{xy}', numpy: 'stable>{xy}', pytorch: 'stable>{xy}', blender: 'latest>{xy}', cmake: 'latest>v{xy}', godot: 'stable>{xy}', sklearn: 'stable>{xy}', numba: 'stable>{v}', matplotlib: 'stable>{v}', solidity: 'latest>v{v}', vyper: 'stable>v{v}', airflow: 'stable>{v}', discordpy: 'stable>v{v}' };
const cut = (text) => text.split('\n').map((l) => l.trim()).filter(Boolean).map((l) => l.split('|').map((x) => x.trim())).map(([id, name, at, says, near]) => ({ id, name, at, says: says.split(',').map((x) => x.trim()).filter(Boolean), ...(near ? { near: near.split(',').map((x) => x.trim()).filter(Boolean) } : {}) }));
export const lines = () => [...cut(SEED + AWS + LATER).map((b) => ({ ...b, ...(EXTRA[b.id] || {}), ...(WHOLE[b.id] ? { full: WHOLE[b.id] } : {}) })), ...cut(SPHINX).map((b) => ({ ...b, sphinx: true, ...(EDITIONS[b.id] ? { ed: EDITIONS[b.id] } : {}), ...(b.id === 'mdn' ? { file: 'https://developer.mozilla.org/en-US/search-index.json', compat: true } : {}) })), ...cut(SECTIONS).map((b) => ({ ...b, at: b.at.replace(/search(?:\/search_index)?\.json$/, ''), full: b.at, bare: true })), ...cut(BOARDS).map((b) => ({ ...b, full: b.at, alone: true, rows: [[`${b.name}: its rules for agents`, b.at, 'how an agent begins, what it hands in, what is paid and when, fees, limits, errors']] }))];
