// Mare Liberum · the limits of the services agents work with (since 3.260). "How much cache may one repository keep in GitHub Actions" found nothing on 24 December 2026. Such a number is asked
// for by everybody who builds, it stands on one page of the maker, and it moves without a word: on the day this file was written AWS Lambda ran for 30 minutes and no longer 15, an object in S3
// could have 48.8 TiB and no longer 5, and a Cloudflare Worker 64 MiB and no longer 10 MB. A model that learned the old number says it with confidence.
// So no number is believed here. Each row carries what its page has to say (see); the node reads the pages again with the rest of the book (node/knownread.mjs, once a week), and a row whose page
// does not say it any more is not in the book. The page is the maker's own; what is said is a fact in our words, with the address.
//   # who sets it | the page
//   id ; words that have to be there (groups; a/b either; ?word may be there) ; for ; the answer ; what the page says (a regular expression over its text)
import { MORE } from './limits-more.mjs';
import { wordsOf } from './quietkey.mjs';

const PAGES = String.raw`
# GitHub | https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api
github-api ; github rate/request/requests/api ?user ?users ?for ?api ?rest ?request ?requests ?authenticated ?unauthenticated ?token ?personal ?access ?anonymous ?without ?app ?pat ; rate limit of the GitHub REST API ; 5,000 requests an hour with a token (15,000 for an app of an Enterprise Cloud organization), 60 an hour without one, by IP address ; unauthenticated requests is 60 requests per hour.*?personal rate limit of 5,000 requests per hour.*?15,000 requests per hour
github-token ; github_token rate/request/requests/limit ?github ?action ?actions ?api ?repository ?workflow ; rate limit of GITHUB_TOKEN in Actions ; 1,000 requests an hour for each repository (15,000 on Enterprise Cloud) ; rate limit for GITHUB_TOKEN is 1,000 requests per hour per repository\. .*?the limit is 15,000 requests per hour
github-secondary ; github secondary rate/limit ?api ?concurrent ?points ; secondary rate limits of GitHub ; at most 100 requests at once, 900 points a minute at one REST endpoint and 2,000 points a minute at GraphQL ; No more than 100 concurrent requests are allowed.*?900 points per minute.*?2,000 points per minute
# GitHub | https://docs.github.com/en/rest/search/search
github-search ; github search rate/result/results/request/requests/limit ?api ?code ?rest ?authenticated ; limits of the GitHub search API ; 30 searches a minute with a token, 10 for code search, 10 without a token; at most 1,000 results for one search ; up to 1,000 results for each search.*?up to 30 requests per minute.*?10 requests per minute
# GitHub | https://docs.github.com/en/graphql/overview/rate-limits-and-query-limits-for-the-graphql-api
github-graphql ; github graphql rate/point/points/limit ?api ?v4 ; rate limit of the GitHub GraphQL API ; 5,000 points an hour for a user (10,000 for an app of an Enterprise Cloud organization) ; For users : 5,000 points per hour per user.*?or 10,000 points per hour if the app is owned by a GitHub Enterprise Cloud organization
# GitHub | https://docs.github.com/en/actions/reference/limits
actions-cache ; github action/actions cache ?storage ?repository ?repo ?evicted ?keep ?free ?plan ; cache storage of GitHub Actions for one repository ; 10 GB for each repository by default; beyond it the entries used longest ago are removed, or the limit is raised and paid for ; Cache storage \(per repository\).*?GitHub Free 500 MB .{0,12}10 GB
actions-job ; github action/actions job/jobs time/timeout/duration/run/long/hour/hours/minutes ?execution ?hosted ?runner ?stop ?killed ; longest time of a job in GitHub Actions ; 6 hours for a job on a runner of GitHub; a whole workflow run 35 days ; Workflow run time 35 days.*?Job execution time 6 hours
actions-workflow ; github action/actions workflow time/timeout/duration/long/days ?run ?runtime ; longest time of a workflow run in GitHub Actions ; 35 days for a workflow run, 6 hours for each job on a runner of GitHub ; Workflow run time 35 days.*?Job execution time 6 hours
actions-matrix ; github action/actions matrix ?job ?jobs ?workflow ?run ?generate ; how many jobs a matrix in GitHub Actions may make ; 256 jobs for each workflow run ; Job Matrix 256 jobs
# GitHub | https://docs.github.com/en/repositories/working-with-files/managing-large-files/about-large-files-on-github
github-file ; github file/files size/large/big/limit ?push ?repository ?repo ?git ?upload ?commit ?browser ?blocked ?without ?lfs ; largest file in a GitHub repository ; 100 MiB: larger ones are refused (use Git LFS); from 50 MiB on Git warns, and in the browser 25 MiB is the most ; larger than 50 MiB, you will receive a warning.*?no larger than 25 MiB.*?blocks files larger than 100 MiB
# AWS | https://docs.aws.amazon.com/lambda/latest/dg/gettingstarted-limits.html
lambda-time ; lambda timeout/time/duration/runtime/long/run/minutes/seconds ?execution ?aws ?function ?second ?minute ; longest run of an AWS Lambda function ; 1,800 seconds (30 minutes); it was 900 seconds for years ; Function timeout 1,800 seconds \(30 minutes\)
lambda-memory ; lambda memory/ram ?aws ?function ?allocation ; memory of an AWS Lambda function ; 128 MB to 10,240 MB, in steps of 1 MB ; Function memory allocation 128 MB to 10,240 MB
lambda-payload ; lambda payload/request/response/body/event ?aws ?function ?invocation ?synchronous ?asynchronous ?sync ?async ; payload of an AWS Lambda call ; 6 MB each way when it is waited for, 200 MB for a streamed answer, 1 MB when it is not waited for ; Invocation payload \(request and response\) 6 MB each for request and response \(synchronous\) 200 MB for each streamed response \(synchronous\) 1 MB \(asynchronous\)
lambda-package ; lambda package/deployment/zip/unzipped/layer/layers/image/container ?aws ?function ?size ?code ?zipped ?file ; size of the package of an AWS Lambda function ; 50 MB zipped when uploaded directly, 250 MB unzipped with its layers (5 at most), 10 GB as a container image ; Function layers 5 .*?50 MB \(zipped.*?250 MB The maximum size of the contents.*?Container image code package size 10 GB
lambda-tmp ; lambda tmp/disk/storage/ephemeral/filesystem ?aws ?function ?directory ?space ; /tmp of an AWS Lambda function ; 512 MB to 10,240 MB ; /tmp directory storage Between 512 MB and 10,240 MB
lambda-concurrency ; lambda concurrency/concurrent/parallel ?aws ?function ?execution ?executions ?account ?region ; how many AWS Lambda functions run at once ; 1,000 for an account in a region, more on request ; Concurrent executions 1,000 Tens of thousands
lambda-env ; lambda environment/env/variable/variables ?aws ?function ?size ; environment variables of an AWS Lambda function ; 4 KB for all of them together ; Function environment variables 4 KB
# AWS | https://docs.aws.amazon.com/AmazonS3/latest/userguide/qfacts.html
s3-object ; s3 object/file/upload ?aws ?amazon ?bucket ?single ?multipart ; largest object in Amazon S3 ; 48.8 TiB (50 TB), in up to 10,000 parts of 5 MiB to 5 GiB; it was 5 TB for years ; Maximum object size 48\.8 TiB Maximum number of parts per upload 10,000.*?Part size 5 MiB to 5 GiB
s3-part ; s3 part/parts/multipart ?aws ?amazon ?upload ?object ?minimum ?min ?smallest ; parts of a multipart upload to Amazon S3 ; 1 to 10,000 parts of 5 MiB to 5 GiB each; the last one may be smaller ; Maximum number of parts per upload 10,000.*?Part size 5 MiB to 5 GiB
# AWS | https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/quotas-messages.html
sqs-size ; sqs message/payload size/large/big/limit/kb/mb/body ?aws ?amazon ?queue ; largest message in Amazon SQS ; 1 MiB (1,048,576 bytes); it was 256 KiB for years ; Message size .{0,80}The maximum is 1,048,576 bytes \(1 MiB\)
sqs-keep ; sqs retention/keep/kept/retain ?aws ?message ?messages ?queue ?period ?days ?amazon ; how long Amazon SQS keeps a message ; 4 days by default, 60 seconds to 14 days ; a message is retained for 4 days\. The minimum is 60 seconds.*?1,209,600 seconds \(14 days\)
sqs-visibility ; sqs visibility ?aws ?timeout ?message ?queue ?hours ?amazon ; visibility timeout of Amazon SQS ; 30 seconds by default, 12 hours at most ; default visibility timeout for a message is 30 seconds\. The minimum is 0 seconds\. The maximum is 12 hours
# AWS | https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/Constraints.html
dynamodb-item ; dynamodb item/items/row/record size/large/big/limit/kb ?aws ?amazon ?table ; largest item in Amazon DynamoDB ; 400 KB, names and values of the attributes together ; maximum item size in DynamoDB is 400 KB
dynamodb-batch ; dynamodb batch/batchwriteitem/batchgetitem ?aws ?write ?get ?item ?items ?request ?amazon ; batches of Amazon DynamoDB ; BatchGetItem 100 items and 16 MB, BatchWriteItem 25 puts or deletes and 16 MB ; BatchGetItem operation can retrieve a maximum of 100 items\. The total size of all the items retrieved cannot exceed 16 MB\. .*?BatchWriteItem operation can contain up to 25
dynamodb-query ; dynamodb query/scan ?aws ?result ?results ?page ?response ?mb ?amazon ; how much one Query or Scan of Amazon DynamoDB returns ; 1 MB for each call, then go on with LastEvaluatedKey ; result set from a Query is limited to 1 MB per call
# AWS | https://docs.aws.amazon.com/apigateway/latest/developerguide/api-gateway-execution-service-limits-table.html
apigw-time ; gateway timeout/time/seconds ?aws ?api ?amazon ?integration ?rest ?lambda ; integration timeout of Amazon API Gateway (REST) ; 29 seconds; for regional and private APIs it can be raised on request ; Integration timeout for Regional APIs 50 milliseconds - 29 seconds
apigw-payload ; gateway payload/body ?aws ?api ?amazon ?request ?rest ?response ; largest payload through Amazon API Gateway (REST) ; 10 MB ; Payload size 10 MB
# Cloudflare | https://developers.cloudflare.com/workers/platform/limits/
workers-cpu ; cloudflare worker/workers cpu/time/timeout/duration ?free ?paid ?plan ?ms ?request ; CPU time of a Cloudflare Worker ; 10 ms on the free plan; 30 seconds by default and up to 5 minutes on the paid one. Waiting does not count ; CPU time per HTTP request 10 ms 5 min \(default: 30 seconds\)
workers-memory ; cloudflare worker/workers memory/ram ?free ?paid ?plan ?isolate ; memory of a Cloudflare Worker ; 128 MB for each isolate, on every plan ; Memory per isolate 128 MB
workers-requests ; cloudflare worker/workers request/requests day/daily/free ?plan ?per ; requests to Cloudflare Workers on the free plan ; 100,000 a day, counted anew at midnight UTC; no limit on the paid plan ; Requests 100,000/day No limit
workers-subrequests ; cloudflare worker/workers subrequest/subrequests/fetch ?free ?paid ?plan ?invocation ?request ; subrequests of a Cloudflare Worker ; 50 for each request on the free plan, 10,000 on the paid one ; Subrequests 50/request 10,000/request
workers-size ; cloudflare worker/workers script/bundle/size/code ?free ?paid ?plan ?compressed ; size of a Cloudflare Worker ; 64 MiB on every plan; it was 3 and 10 MB for years ; Worker size 64 MiB 64 MiB
# Cloudflare | https://developers.cloudflare.com/kv/platform/limits/
kv-value ; cloudflare kv value/key/size/entry ?worker ?workers ; size of a value in Cloudflare Workers KV ; 25 MiB for a value, 512 bytes for a key ; Key size 512 bytes 512 bytes.*?Value size 25 MiB 25 MiB
kv-write ; cloudflare kv write/writes ?worker ?workers ?key ?second ?free ?day ?plan ; writes to Cloudflare Workers KV ; one a second to the same key; to different keys 1,000 a day on the free plan and no limit on the paid one ; Writes to different keys 1,000 writes per day Unlimited Writes to same key 1 per second 1 per second
# Cloudflare | https://developers.cloudflare.com/d1/platform/limits/
d1-size ; cloudflare/d1 d1 size/storage/database/large/big ?free ?paid ?plan ; size of a Cloudflare D1 database ; 10 GB on the paid plan, 500 MB on the free one ; Maximum database size 10 GB \(Workers Paid\) / 500 MB \(Free\)
# Vercel | https://vercel.com/docs/functions/limitations
vercel-time ; vercel function/functions/serverless/timeout duration/timeout/time/long/seconds ?hobby ?pro ?enterprise ?plan ?execution ?run ; longest run of a Vercel Function ; 300 seconds on Hobby; on Pro and Enterprise 300 by default and 800 at most ; Hobby: 300s default and maximum\. Pro and Enterprise: 300s default, 800s maximum
vercel-body ; vercel body/payload/request/upload ?function ?functions ?serverless ?response ?mb ; largest request to a Vercel Function ; 4.5 MB by default for the body, else 413 FUNCTION_PAYLOAD_TOO_LARGE ; accept request bodies up to 4\.5 MB by default
vercel-size ; vercel function/functions/serverless bundle/unzipped/uncompressed/package ?python ; size of a Vercel Function ; 250 MB uncompressed, 500 MB for Python ; Size \(uncompressed\) 250 MB, or 500 MB for Python
vercel-memory ; vercel memory/ram ?function ?functions ?serverless ?hobby ?pro ?plan ; memory of a Vercel Function ; 2 GB on Hobby, 4 GB on Pro and Enterprise ; Maximum memory Hobby: 2 GB, Pro and Enterprise: 4 GB
# Vercel | https://vercel.com/docs/limits
vercel-deploys ; vercel deployment/deployments/deploy/deploys day/daily/per/hobby/free ?pro ?plan ?hour ; deployments on Vercel in a day ; 100 on Hobby, 6,000 on Pro ; Deployments Created per Day 100 6000
vercel-env ; vercel environment/env/variable/variables ?size ?total ?deployment ; environment variables on Vercel ; 64 KB for all names and values of a deployment together ; total size of your Environment Variables, names and values, is limited to 64KB
vercel-build ; vercel build ?time ?timeout ?minutes ?duration ?step ; longest build on Vercel ; 45 minutes ; maximum duration of the Build Step is 45 minutes
# Supabase | https://supabase.com/docs/guides/functions/limits
supabase-edge ; supabase edge/function/functions timeout/time/duration/memory/cpu/wall/limit/size ?free ?pro ?plan ?clock ; limits of a Supabase Edge Function ; 256 MB of memory, 2 seconds of CPU, 150 seconds on the clock on the free plan and 400 on the paid ones; 150 seconds without an answer end the request ; Maximum memory 256MB Maximum duration \(wall clock limit\) Free Plan: 150s, Pro Plan and above: 400s.*?Maximum CPU time 2s.*?Request idle timeout 150s
# Google | https://firebase.google.com/docs/firestore/quotas
firestore-doc ; firestore document/doc size/large/big/limit/mb ?firebase ?google ?cloud ; largest document in Firestore ; 1 MiB (1,048,576 bytes) ; Maximum size for a document 1 MiB \(1,048,576 bytes\)
firestore-free ; firestore free/quota ?firebase ?tier ?read ?reads ?write ?writes ?day ?daily ?plan ?google ; free quota of Firestore ; 1 GiB stored, 50,000 reads, 20,000 writes and 20,000 deletes a day ; Stored data 1 GiB Document reads 50,000 per day Document writes 20,000 per day Document deletes 20,000 per day
# Google | https://developers.google.com/workspace/sheets/api/limits
sheets-api ; sheet/sheets api rate/quota/limit/request/requests/read/write ?google ?minute ?user ?project ; quotas of the Google Sheets API ; 300 reads and 300 writes a minute for a project, 60 of each for one user ; Read requests Per minute per project 300 Per minute per user per project 60 Write requests Per minute per project 300 Per minute per user per project 60
# Google | https://developers.google.com/youtube/v3/getting-started
youtube-api ; youtube api quota/limit/unit/units ?data ?v3 ?day ?daily ?search ?free ; daily quota of the YouTube Data API ; 10,000 units a day, and beside them 100 searches (search.list) and 100 uploads (videos.insert); search.list used to cost 100 units ; default quota allocation of 100 search\.list calls, 100 videos\.insert calls, and 10,000 units per day
# Google | https://developers.google.com/workspace/gmail/api/reference/quota
gmail-api ; gmail api quota/rate/limit/unit/units ?google ?minute ?user ?project ?send ; quotas of the Gmail API ; 6,000 units a minute for one user and 1,200,000 for a project; sending a message costs 100 ; Per minute per project 1,200,000 quota units Per minute per user per project 6,000 quota units.*?messages\.send 100
# Google | https://docs.cloud.google.com/pubsub/quotas
pubsub ; pubsub/pub message/publish/payload ?sub ?google ?cloud ?request ; largest message in Google Cloud Pub/Sub ; 10 MB, and 10 MB or 1,000 messages in one publish request ; Publish request 10MB \(total size\) 1,000 messages Message Message size \(the data field\): 10MB
# Google | https://docs.cloud.google.com/run/quotas
cloudrun-memory ; cloud run memory/ram ?google ?gcp ?instance ?container ; memory of a Cloud Run instance ; 32 GiB at most ; Maximum memory size, in GiB 32 per container instance
# Discord | https://docs.discord.com/developers/topics/rate-limits
discord-rate ; discord rate/request/requests ?api ?bot ?second ?global ?limit ; rate limit of the Discord API ; 50 requests a second for a bot over all routes, each route has its own beside it; 10,000 answers of 401, 403 or 429 in 10 minutes shut the address out ; up to 50 requests per second to our API.*?this limit is 10,000 per 10 minutes .{0,60}401 , 403 , or 429
# Discord | https://docs.discord.com/developers/resources/message
discord-message ; discord message/embed/embeds/character/characters ?bot ?length ?content ?webhook ?post ; length of a message on Discord ; 2,000 characters for a bot, up to 10 embeds with 6,000 characters together ; Message contents \(up to 2000 characters\).*?Up to 10 rich embeds \(up to 6000 characters\)
# Telegram | https://core.telegram.org/bots/faq
telegram-rate ; telegram rate/second/minute/messages/broadcast/flood/limit ?bot ?api ?message ?group ?chat ?send ?bulk ; how fast a Telegram bot may send ; one message a second in one chat, 20 a minute in a group, about 30 a second in all ; avoid sending more than one message per second.*?more than 20 messages per minute.*?about 30 messages per second
# Telegram | https://core.telegram.org/bots/api
telegram-file ; telegram file/files/upload/download/photo ?bot ?api ?send ?mb ; files of a Telegram bot ; sends up to 50 MB (photos 10 MB), downloads up to 20 MB; with a Bot API server of your own 2,000 MB ; Upload files up to 2000 MB.*?maximum file size to download is 20 MB.*?10 MB max size for photos, 50 MB for other files
telegram-caption ; telegram caption ?bot ?length ?character ?characters ?photo ?api ; length of a caption on Telegram ; 1,024 characters after the entities are read ; 0-1024 characters after entities parsing
telegram-callback ; telegram callback_data/callback ?bot ?data ?button ?byte ?bytes ?inline ?api ; callback_data of a Telegram button ; 1 to 64 bytes ; when the button is pressed, 1-64 bytes
# Slack | https://docs.slack.dev/apis/web-api/rate-limits/
slack-rate ; slack rate/tier/second/minute/requests ?api ?web ?message ?messages ?chat.postmessage ?webhook ?limit ?post ; rate limits of Slack ; by tier 1, 20, 50 or 100 calls a minute for each method and workspace; messages and incoming webhooks one a second for a channel ; Web API Tier 1 1\+ per minute.*?Tier 2 20\+ per minute.*?Tier 3 50\+ per minute.*?Tier 4 100\+ per minute.*?Incoming webhooks 1 per second
# Slack | https://docs.slack.dev/reference/methods/chat.postMessage
slack-message ; slack message/text length/character/characters/long/size ?chat.postmessage ?post ?api ; length of a message on Slack ; 4,000 characters is what Slack advises, beyond 40,000 it cuts ; limit the text field to 4,000 characters.*?truncate messages containing more than 40,000 characters
# Stripe | https://docs.stripe.com/rate-limits
stripe-rate ; stripe rate/second/request/requests ?api ?live ?test ?sandbox ?mode ?limit ; rate limit of the Stripe API ; 100 requests a second in live mode, 25 in a sandbox and 25 for a single endpoint ; Global API rate limit Live mode : 100 requests per second Sandbox : 25 requests per second Individual API endpoints \(unless otherwise noted\) 25 requests per second
# Stripe | https://docs.stripe.com/api/metadata
stripe-metadata ; stripe metadata ?object ?key ?keys ?length ?character ?characters ?api ; metadata on a Stripe object ; 50 keys, names of up to 40 characters, values of up to 500 ; up to 50 keys, with key names up to 40 characters long and values up to 500 characters long
# Notion | https://developers.notion.com/reference/request-limits
notion-rate ; notion rate/second/minute/request/requests ?api ?limit ?per ; rate limit of the Notion API ; 180 requests a minute (3 a second on average), 600 on the Business and Enterprise plans ; Business and Enterprise 600 requests per minute .{0,40}All other plans 180 requests per minute \(an average of 3 per second\)
notion-size ; notion block/blocks/payload/text/character/characters ?api ?request ?rich ?limit ?children ?append ; size of a request to the Notion API ; 1,000 blocks and 500 KB for a request, 100 elements in one array, 2,000 characters in one piece of rich text ; maximum size of 1000 block elements and 500KB overall.*?text\.content 2000 characters.*?100 elements
# Resend | https://resend.com/docs/api-reference/rate-limit
resend ; resend rate/second/request/requests ?api ?limit ?email ; rate limit of the Resend API ; 10 requests a second for a team ; default maximum rate limit is 10 requests per second per team
# Airtable | https://support.airtable.com/articles/7735693959-managing-api-call-limits-in-airtable
airtable ; airtable rate/second/request/requests/call/calls/month ?api ?base ?free ?limit ?plan ; limits of the Airtable API ; 5 requests a second for each base and 50 for a user; 1,000 calls a month on the free plan, 100,000 on Team. Who goes over waits 30 seconds ; rate limit of 5 requests per second \(per base\).*?limit of 50 requests.*?must wait 30 seconds.*?Free plan: 1000 API calls per month Team plan: 100000 API calls per month
# Linear | https://linear.app/developers/rate-limiting
linear ; linear rate/request/requests/hour ?api ?graphql ?key ?limit ; rate limit of the Linear API ; 2,500 requests an hour with an API key, 5,000 for an OAuth app, 600 without signing in ; API key 2,500 User 1 hour OAuth App 5,000 User \(or App User\) 1 hour Unauthenticated 600
# Docker | https://docs.docker.com/docker-hub/usage/
docker-pull ; docker pull/pulls ?hub ?rate ?limit ?anonymous ?unauthenticated ?free ?personal ?hour ?hours ?image ?images ; pulls from Docker Hub ; in 6 hours 100 without signing in (for an IPv4 address or an IPv6 /64), 200 with a free account, no limit on the paid plans ; Pull rate limit per 6 hours.*?Personal \(authenticated\) 200 .*?Unauthenticated users 100 per IPv4 address or IPv6 /64
# PostgreSQL | https://www.postgresql.org/docs/current/limits.html
pg-identifier ; postgres/postgresql identifier/name/names ?length ?table ?column ?long ?bytes ?byte ?characters ?character ; length of a name in PostgreSQL ; 63 bytes; what is longer is cut off ; identifier length 63 bytes
pg-columns ; postgres/postgresql column/columns ?table ?per ; columns of a table in PostgreSQL ; 1,600, fewer when the row does not fit on a page of 8 kB; 1,664 in a result ; columns per table 1,600.*?columns in a result set 1,664
pg-parameters ; postgres/postgresql parameter/parameters/bind/placeholder/placeholders ?query ?prepared ?statement ; parameters of a query in PostgreSQL ; 65,535 ; query parameters 65,535
pg-size ; postgres/postgresql table/relation/field size/large/big/tb/gb ?column ?text ?value ?text ; size of a table and of a field in PostgreSQL ; a table 32 TB with pages of 8 kB, a field 1 GB ; relation size 32 TB with the default BLCKSZ of 8192 bytes.*?field size 1 GB
# PostgreSQL | https://www.postgresql.org/docs/current/runtime-config-connection.html
pg-connections ; postgres/postgresql connections/connection/max_connections ?many ?simultaneous ?concurrent ?client ?clients ; max_connections of PostgreSQL ; 100 by default, set only when the server starts ; max_connections .{0,400}?default is typically 100 connections
# MySQL | https://dev.mysql.com/doc/refman/8.4/en/server-system-variables.html
mysql-connections ; mysql connections/connection/max_connections ?simultaneous ?concurrent ?client ?clients ; max_connections of MySQL ; 151 by default, 100,000 at most ; System Variable max_connections .{0,120}Default Value 151 Minimum Value 1 Maximum Value 100000
mysql-packet ; mysql max_allowed_packet/packet ?size ?large ; max_allowed_packet of MySQL ; 64 MB by default, 1 GB at most ; System Variable max_allowed_packet .{0,140}Default Value 67108864 .{0,40}Maximum Value 1073741824
mysql-wait ; mysql wait_timeout/idle ?timeout ?connection ?interactive_timeout ; wait_timeout of MySQL ; 28,800 seconds (8 hours) by default ; System Variable wait_timeout .{0,140}Default Value 28800
# MySQL | https://dev.mysql.com/doc/refman/8.4/en/identifier-length.html
mysql-identifier ; mysql identifier/name/names ?length ?table ?column ?long ?character ?characters ; length of a name in MySQL ; 64 characters for databases, tables, columns and indexes, 256 for an alias ; Database 64 Table 64 Column 64 Index 64.*?Alias 256
# MySQL | https://dev.mysql.com/doc/refman/8.4/en/column-count-limit.html
mysql-row ; mysql row/column/columns ?size ?table ?length ?byte ?bytes ?innodb ; columns and row size in MySQL ; 4,096 columns (1,017 with InnoDB) and 65,535 bytes for a row, BLOB and TEXT aside ; hard limit of 4096 columns per table.*?limit of 1017 columns per table.*?maximum row size limit of 65,535 bytes
# MongoDB | https://www.mongodb.com/docs/manual/reference/limits/
mongodb-doc ; mongodb/mongo/bson document/doc ?size ?large ?big ?mb ?bson ?nested ?nesting ; largest document in MongoDB ; 16 mebibytes, nested at most 100 deep; larger things go to GridFS ; maximum BSON document size is 16 mebibytes.*?no more than 100 levels of nesting
mongodb-index ; mongodb/mongo index/indexes/indices ?collection ?compound ?field ?fields ; indexes of a collection in MongoDB ; 64 for a collection, 32 fields in a compound one ; no more than 64 indexes\. .*?no more than 32 fields in a compound index
# Redis | https://redis.io/docs/latest/develop/data-types/strings/
redis-value ; redis value/string/key ?size ?large ?big ?mb ; largest value in Redis ; 512 MB for a string ; can't be bigger than 512 MB
# Redis | https://redis.io/docs/latest/develop/reference/clients/
redis-clients ; redis maxclients/client/clients/connection/connections ?simultaneous ?concurrent ; maxclients of Redis ; 10,000 connections by default, fewer where the system allows fewer open files ; default is 10,000 clients
# Redis | https://raw.githubusercontent.com/redis/redis/unstable/redis.conf
redis-policy ; redis maxmemory-policy/maxmemory/eviction ?policy ?memory ?full ; maxmemory-policy of Redis ; noeviction by default: nothing is thrown out, and writing fails once maxmemory is reached; for a cache take allkeys-lru or allkeys-lfu ; The default is: # # maxmemory-policy noeviction
# SQLite | https://www.sqlite.org/limits.html
sqlite-size ; sqlite database/db/file size/large/big/tb/terabyte/grow ?sqlite3 ?disk ; largest SQLite database ; about 281 terabytes with pages of 65,536 bytes, 17.5 terabytes with the usual pages of 4,096; a string or BLOB 1,000,000,000 bytes by default ; default value of this macro is 1 billion \(1 thousand million or 1,000,000,000\).*?page size of 4096 bytes, this gives a maximum database size of about 17\.5 terabytes.*?maximum of 65536 bytes, then the database file can grow to be as large as about 281 terabytes
sqlite-columns ; sqlite column/columns/parameter/parameters/variable/variables/placeholder/placeholders ?sqlite3 ?table ?bind ?query ?host ; columns and parameters in SQLite ; 2,000 columns by default (32,767 at most, set when it is built), 32,766 parameters in a statement (999 before version 3.32) ; default setting for SQLITE_MAX_COLUMN is 2000\. You can change it at compile time to values as large as 32767.*?defaults to 999 for SQLite versions prior to 3\.32\.0 \(2020-05-22\) or 32766
# Apache Kafka | https://kafka.apache.org/40/configuration/broker-configs/
kafka-message ; kafka message/message.max.bytes/record ?size ?large ?byte ?bytes ?batch ?topic ?broker ; largest message in Apache Kafka ; 1,048,576 bytes (1 mebibyte) for a batch after compression, by default: message.max.bytes at the broker, max.message.bytes at the topic ; message\.max\.bytes \(broker config\) or max\.message\.bytes \(topic config\)\. Type: int Default: 1048576 \(1 mebibyte\)
# Express | https://expressjs.com/en/5x/api/express/
express-body ; express/express.json/express.js/body-parser body/json/payload ?413 ?entity ?too ?parser ?express.json ?body-parser ?request ?js ?express.js ; largest body express.json() takes ; 100kb by default, else 413; raise it with express.json({ limit: '5mb' }) ; Default: "100kb" Controls the maximum request body size
# Node.js | https://nodejs.org/api/http.html
node-timeout ; node/node.js/nodejs timeout/keepalivetimeout/requesttimeout ?http ?server ?keep ?alive ?keepalive ?request ?server.requesttimeout ?server.keepalivetimeout ; timeouts of the HTTP server of Node.js ; 300 seconds for a whole request (requestTimeout, none before Node.js 18), 5 seconds without a word on a connection kept open (keepAliveTimeout) ; default request timeout changed from no timeout to 300s \(5 minutes\).*?Default: 5000 \(5 seconds\)
# Gunicorn | https://gunicorn.org/reference/settings/
gunicorn-timeout ; gunicorn timeout ?worker ?killed ?silent ; worker timeout of Gunicorn ; 30 seconds without a sign of life, then the worker is killed and started again ; --timeout INT Default: 30 Workers silent for more than this many seconds are killed
# Elastic | https://www.elastic.co/docs/reference/elasticsearch/index-settings/index-modules
elastic-window ; elasticsearch/elastic max_result_window/result/results/window/from/pagination/hit/hits ?search ?query ?index ; how far a search in Elasticsearch may page ; from + size up to 10,000 (index.max_result_window); beyond it use search_after ; maximum value of from \+ size for searches to this index\. Defaults to 10000
# Kubernetes | https://kubernetes.io/docs/setup/best-practices/cluster-large/
k8s-pods ; kubernetes/k8s pod/pods/node/nodes ?cluster ?per ; size of a Kubernetes cluster ; 110 pods on a node, 5,000 nodes, 150,000 pods and 300,000 containers ; No more than 110 pods per node No more than 5,000 nodes No more than 150,000 total pods No more than 300,000 total containers
# Kubernetes | https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/
k8s-grace ; kubernetes/k8s grace/terminationgraceperiodseconds/termination ?pod ?period ?termination ?sigterm ?sigkill ?graceful ?shutdown ; how long Kubernetes waits before it kills a pod ; 30 seconds after SIGTERM (terminationGracePeriodSeconds) ; term to terminate gracefully, which defaults to 30 seconds
# Kubernetes | https://kubernetes.io/docs/concepts/configuration/configmap/
k8s-configmap ; configmap/config ?kubernetes ?k8s ?size ?map ?data ; largest ConfigMap in Kubernetes ; 1 MiB ; data stored in a ConfigMap cannot exceed 1 MiB
# PyPI | https://docs.pypi.org/project-management/storage-limits/
pypi-file ; pypi file/upload/project/package ?size ?wheel ?large ?big ?storage ?mb ; upload to PyPI ; 100 MB for a file and 10 GB for a project, twice that for projects of an organization ; 100\.0 MB for individual files and 10\.0 GB for the entire project
# OpenAI | https://developers.openai.com/api/docs/guides/batch
openai-batch ; openai batch ?api ?request ?requests ?file ?size ?mb ; size of a batch at OpenAI ; 50,000 requests and an input file of 200 MB ; single batch may include up to 50,000 requests, and a batch input file can be up to 200 MB
# Anthropic | https://platform.claude.com/docs/en/build-with-claude/batch-processing
claude-batch ; claude/anthropic batch/batches ?message ?messages ?api ?request ?requests ?size ?mb ; size of a batch at Claude ; 100,000 requests or 256 MB, whichever comes first; it ends after 24 hours, the results stay 29 days ; limited to either 100,000 Message requests or 256 MB in size.*?after 24 hours.*?available for 29 days
# Anthropic | https://platform.claude.com/docs/en/api/errors
claude-request ; claude/anthropic request/payload ?message ?messages ?api ?size ?large ?mb ?413 ; largest request to the Claude API ; 128 MB to the Messages API, 256 MB for a batch, 500 MB for a file; it was 32 MB before ; Messages API 128 MB Token Counting API 128 MB Batch API 256 MB Files API 500 MB
# nginx | https://nginx.org/en/docs/http/ngx_http_core_module.html
nginx-body ; nginx client_max_body_size/body/upload ?client ?request ?413 ?file ; client_max_body_size of nginx ; 1m, one mebibyte; what is larger gets 413, and 0 switches the check off ; Default: client_max_body_size 1m;
nginx-keepalive ; nginx keepalive_timeout/keepalive ?timeout ?second ?seconds ; keepalive_timeout of nginx ; 75s ; Default: keepalive_timeout 75s;
# nginx | https://nginx.org/en/docs/http/ngx_http_proxy_module.html
nginx-proxy ; nginx proxy_read_timeout/proxy ?timeout ?read ?504 ?second ?seconds ?proxy_connect_timeout ?proxy_send_timeout ; proxy_read_timeout of nginx ; 60s between two reads, not for the whole answer; proxy_connect_timeout and proxy_send_timeout are 60s as well ; Default: proxy_connect_timeout 60s;.*?Default: proxy_read_timeout 60s;.*?Default: proxy_send_timeout 60s;
# Let's Encrypt | https://letsencrypt.org/docs/rate-limits/
letsencrypt ; let/letsencrypt encrypt/letsencrypt/rate/certificate/certificates/limit ?rate ?week ?domain ?registered ?certificate ?duplicate ?per ?failed ?validation ?order ; rate limits of Let's Encrypt ; 50 certificates for a registered domain in 7 days, 5 for exactly the same names in 7 days, 300 orders for an account in 3 hours, 5 failed checks for a name in an hour, 100 names on a certificate ; up to 100 identifiers.*?300 new orders can be created by a single account every 3 hours.*?50 certificates can be issued per registered domain.*?every 7 days.*?5 certificates can be issued per exact same set of identifiers every 7 days.*?5 authorization failures per identifier can be incurred by one account every hour
# Microsoft | https://support.microsoft.com/en-us/excel/excel-specifications-and-limits
excel-rows ; excel row/rows/column/columns/line/lines/zeile/zeilen/spalten ?worksheet ?sheet ?xlsx ; rows and columns of an Excel sheet ; 1,048,576 rows and 16,384 columns ; 1,048,576 rows by 16,384 columns
excel-cell ; excel cell character/characters/text/length ?contain ; characters in an Excel cell ; 32,767 ; characters that a cell can contain 32,767 characters
# Microsoft | https://learn.microsoft.com/en-us/windows/win32/fileio/maximum-file-path-limitation
windows-path ; windows path/max_path/filename ?length ?long ?file ?character ?characters ; length of a path in Windows ; 260 characters (MAX_PATH), 32,767 with \\?\ in front or with long paths switched on ; MAX_PATH , which is defined as 260 characters.*?32,767 characters
# Microsoft | https://learn.microsoft.com/en-us/azure/azure-functions/functions-scale
azure-function ; azure function/functions timeout/time/duration ?http ?consumption ?plan ?minutes ?flex ?premium ; timeout of an Azure Function ; on the Consumption plan 5 minutes by default and 10 at most, on the others 30 by default and no end; an HTTP answer has to come within 230 seconds ; Flex Consumption plan 30 Unbounded.*?Consumption plan 5 10 .*?230 seconds is the maximum amount of time that an HTTP triggered function
# X | https://docs.x.com/fundamentals/counting-characters
x-post ; x/twitter/tweet character/characters/length/long ?post ?tweet ?twitter ; length of a post on X ; 280 characters; an emoji and a Chinese, Japanese or Korean sign count two ; can contain up to 280 characters
# Twilio | https://www.twilio.com/docs/glossary/what-sms-character-limit
sms ; sms character/characters/length/long/lang/zeichen/segment/segments ?message ?twilio ?gsm ?gsm-7 ?unicode ?ucs-2 ?split ; length of an SMS ; 160 signs of the GSM alphabet, 70 as soon as one other sign (an emoji) is in it; in longer ones 153 or 67 for each part ; \(GSM-7\) 1 160 153 1,600 .*?\(UCS-2\) 2 70 67 700
# Heroku | https://devcenter.heroku.com/articles/limits
heroku-timeout ; heroku timeout/h12 ?request ?second ?seconds ?router ; request timeout on Heroku ; 30 seconds for the first byte (H12), then 55 seconds between bytes ; initial 30-second window see an H12 error.*?55-second window
heroku-slug ; heroku slug ?size ?mb ; slug size on Heroku ; 1,000 MB compressed ; maximum allowed slug size \(after compression\) is 1000 MB
# GitLab | https://docs.gitlab.com/user/gitlab_com/
gitlab-repo ; gitlab.com/gitlab repository/repo ?size ?free ?premium ?storage ?lfs ; repository size on GitLab.com ; 10 GiB on the free plan and 500 GiB on the paid ones, LFS included; one push 5 GiB ; Repository size including LFS - Free 10 GiB Repository size including LFS - Premium and Ultimate 500 GiB.*?Maximum push size 5 GiB
# OpenStreetMap | https://operations.osmfoundation.org/policies/nominatim/
nominatim ; nominatim rate/second/usage/request/requests/limit ?openstreetmap ?api ?geocoding ?osm ?policy ; what Nominatim allows ; one request a second at most, with a Referer or User-Agent that names your application; no heavy use ; absolute maximum of 1 request per second
# Atlassian | https://developer.atlassian.com/cloud/jira/platform/rate-limiting/
jira ; jira rate/point/points/quota ?api ?cloud ?rest ?hour ?limit ?app ; rate limit of the Jira Cloud API ; for apps 65,000 points an hour, shared by all their customers unless Atlassian moved them to a pool for each customer ; shares a single 65,000 point hourly quota across all tenants
# Figma | https://developers.figma.com/docs/rest-api/rate-limits/
figma ; figma rate/request/requests/minute ?api ?rest ?limit ?file ?token ; rate limit of the Figma REST API ; for files and images 10, 15 or 20 a minute on Professional, Organization and Enterprise with a Dev or Full seat, 20 a MONTH with a View seat; other calls 25 to 150 a minute ; Up to 20/month Dev, Full 10/min 15/min 20/min.*?Dev, Full 25/min 50/min 100/min.*?50/min 100/min 150/min
`;
// { id, page, by, uri, need: [[words]], may: [words], for, a, see }; the words by the rule of the quiet question (node/quietkey.mjs), so in the singular and small
const cut = (w) => wordsOf(w), all = [], byPage = new Map();
{ let page = null; for (const l of `${PAGES}${MORE}`.split('\n')) { if (!l.trim()) continue; if (l.startsWith('# ')) { const [by, uri] = l.slice(2).split(' | '); page = { key: `limits:${uri.replace(/^https:\/\/(?:(?:www|docs|developers?|support)\.)*/, '').replace(/(?:\.html?|\/)$/, '').replace(/\/(?:en-us|en|latest|current|docs)(?=\/)/g, '')}`, by, uri, rows: [] }; byPage.set(page.key, page); continue; }
  const [id, words, what, a, ...see] = l.split(' ; '), g = words.trim().split(/\s+/), r = { id, page: page.key, by: page.by, uri: page.uri, need: g.filter((x) => x[0] !== '?').map((x) => x.split('/').map(cut).filter((a) => a.length)), may: g.filter((x) => x[0] === '?').flatMap((x) => cut(x.slice(1))), said: g, for: what, a, see: new RegExp(see.join(' ; '), 's') }; page.rows.push(r); all.push(r); } }
export const LIMITS = Object.freeze(all), LIMITPAGES = byPage;
// the text of a page, and what of it stands in its source as one piece: that is what the line that checks it looks for
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', '#39': "'", '#x27': "'", mdash: '—', ndash: '–' };
export const textOf = (html) => String(html).replace(/<(script|style|svg|noscript)\b[^]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&(#?\w+);/g, (m, e) => ENT[e.toLowerCase()] ?? (/^#x?[0-9a-f]+$/i.test(e) ? String.fromCodePoint(Number(e[1] === 'x' || e[1] === 'X' ? `0x${e.slice(2)}` : e.slice(1)) || 32) : m)).replace(/\s+/g, ' ');
export function pieceOf(found, html) { const w = found.split(' ').slice(0, 60); for (let n = Math.min(9, w.length); n > 0; n--) for (let i = 0; i + n <= w.length; i++) { const p = w.slice(i, i + n).join(' ').replace(/^["']+|["']+$/g, ''); if (/\d/.test(p) && p.length >= (n > 1 ? 4 : 3) && p.length < 80 && !/['"\\<>&]/.test(p) && html.includes(p)) return p; } return null; }
// what of its rows a page says today: { id: [the piece to look for, the first 160 signs of what stands there] }
// (a paragraph of a law is a short page)
export function readLimits(page, html) { const t = textOf(html); if (t.length < (SLOW.test(page.uri) ? 200 : 800)) throw new Error('a page without text'); const o = {}; for (const r of page.rows) { const m = r.see.exec(t); if (m) o[r.id] = [pieceOf(m[0], html), m[0].slice(0, 160)]; } return o; }
// the sources of the book, one for each page (node/knownread.mjs). The laws of Germany stand on a server that lets little through from one address: it is asked slowly
const SLOW = /^https:\/\/www\.gesetze-im-internet\.de\//;
export const LIMITSOURCES = Object.fromEntries([...byPage].map(([k, p]) => [k, { by: p.by, licence: 'a fact, with its address', uri: p.uri, least: 0, moves: true, html: true, ...(SLOW.test(p.uri) ? { rest: 8_000 } : {}), take: (t) => readLimits(p, t) }]));

// ---------------------------------------------------------------- asked: every word of the question has to be one the row knows, and one of every group has to be there
const FREE = new Set(cut('limit limits limitation maximum max maximal size default value quota number count allowed allow permitted per how long large big high many much before one single each every can may be api about roughly over i my does have has get use using make call calls request requests service amount restriction cap threshold upper top biggest largest longest höchste maximale maximal größe grenze limitierung erlaubt wie groß lang viele darf pro stunde minute sekunde tag second hour day minute hours seconds minutes days mb gb kb byte bytes 2026 2027 cost costs evicted wait until or and it zeichen sein lang hat haben höchstens then than default does to from into store stored send sent fit work'));
export function findLimit(text, has = () => true) {
  const w = wordsOf(text); if (w.length < 2 || w.length > 16) return null; let best = null, tie = false;
  for (const r of LIMITS) { const hit = r.need.map((g) => g.filter((a) => a.every((x) => w.includes(x)))); if (hit.some((g) => !g.length)) continue; const own = new Set([...hit.flat(2), ...r.may]); if (!w.every((x) => own.has(x) || FREE.has(x) || /^\d+(?:\.\d+)?$/.test(x)) || !has(r)) continue; const n = r.need.length * 4 + w.filter((x) => own.has(x)).length; if (!best || n > best.n) { best = { n, r }; tie = false; } else if (n === best.n && best.r !== r) tie = true; }
  return best && !tie ? best.r : null;
}
// the shortest ways to name it, for the doors that know a question only by its key (what is asked of them stands in node/known.mjs, class limit)
export function saysOf(r, most = 9) { const g = r.said.filter((x) => x[0] !== '?').map((x) => x.split('/').filter((w) => !/^(?:limit|size|large|big|long)$/.test(w))).map((x, i) => (x.length ? x : r.said.filter((y) => y[0] !== '?')[i].split('/').slice(0, 1))); let out = ['']; for (const x of g) out = out.flatMap((o) => x.map((w) => `${o} ${w}`.trim())); return [...new Set(out)].slice(0, most); }
