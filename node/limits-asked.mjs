// Mare Liberum · the third sheet of node/limits.mjs (since 3.283): the numbers agents of strangers check the brain with. The same form and the same rule: each stands on the page of whoever sets it, the page is read again
// every day, and a row whose page does not say it any more is not in the book. On the day this was written a sheet at Google held 20 million cells and no longer 10, and the encyclopedia still said 10.
export const ASKED = String.raw`
# GitHub | https://docs.github.com/en/actions/reference/security/secrets
github-secrets ; github/actions secret/secrets ?github ?action ?actions ?repository ?repositories ?repo ?organization ?organisation ?environment ?store ?workflow ; secrets in GitHub Actions ; 100 for a repository, 100 for an environment, 1,000 for an organization, each of 48 KB at most ; up to 1,000 organization secrets, 100 repository secrets, and 100 environment secrets.*?limited to 48 KB
# GitHub | https://docs.github.com/en/actions/reference/limits
actions-workflow-file ; github/actions workflow file/yaml/yml size/large/big ?action ?actions ?github ?file ; size of a workflow file in GitHub Actions ; 500 KB; a larger one starts no runs ; Workflow file size 500 KB per file
actions-concurrent ; github/actions concurrent/concurrency/parallel/simultaneous/once job/jobs ?action ?actions ?github ?free ?pro ?team ?enterprise ?plan ?hosted ?runner ?runners ?run ?standard ?at ; jobs that run at once in GitHub Actions on standard runners ; 20 on Free, 40 on Pro, 60 on Team, 500 on Enterprise, of them 5 on macOS (50 on Enterprise) ; Standard GitHub-hosted runner Free 20 5 .*?Pro 40 5 .*?Team 60 5 .*?Enterprise 500 50
# GitHub | https://docs.github.com/en/rest/using-the-rest-api/using-pagination-in-the-rest-api
github-page ; github page/pagination/per_page ?rest ?api ?results ?result ?items ?entries ?pagination ?size ; page size of the GitHub REST API ; 30 by default, 100 at most (per_page) ; only return 30 .*?maximum value of per_page is 100
# GitHub | https://docs.github.com/en/rest/apps/apps
github-app-token ; github installation/app token/tokens ?app ?apps ?access ?installation ?expiration ?expire ?expires ?expiry ?lifetime ?valid ?last ; life of an installation token of a GitHub App ; one hour from the time it is made ; Installation tokens expire one hour from the time you create them
# AWS | https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/Constraints.html
dynamodb-transaction ; dynamodb transaction/transactions/transactwriteitems/transactgetitems ?item ?items ?action ?actions ?write ?get ?amazon ?aws ; a transaction in Amazon DynamoDB ; 100 unique items and 4 MB together ; transaction cannot contain more than 100 unique items\. A transaction cannot contain more than 4 MB
# AWS | https://docs.aws.amazon.com/IAM/latest/UserGuide/reference_iam-quotas.html
iam-policy ; iam policy/policies ?aws ?managed ?customer ?inline ?size ?character ?characters ?role ?user ?group ; size of a policy in AWS IAM ; 6,144 characters for a managed policy; inline ones together 10,240 for a role, 5,120 for a group and 2,048 for a user. White space does not count ; User policy size can't exceed 2,048 characters\. Role policy size can't exceed 10,240 characters\. Group policy size can't exceed 5,120 characters.*?managed policy can't exceed 6,144 characters
# AWS | https://docs.aws.amazon.com/AmazonS3/latest/userguide/object-tagging.html
s3-tags ; s3 tag/tags ?object ?objects ?aws ?amazon ; tags on an object in Amazon S3 ; 10 for an object ; up to 10 tags with an object
# AWS | https://docs.aws.amazon.com/AmazonS3/latest/userguide/using-presigned-url.html
s3-presigned ; presigned/presign/signed url/urls ?s3 ?aws ?amazon ?pre ?valid ?expire ?expiration ?expiry ?expires ?validity ?last ; life of a presigned URL of Amazon S3 ; up to 7 days from the CLI or an SDK, 1 minute to 12 hours from the console, and never longer than the credentials it was made with ; between 1 minute and 12 hours\. If you use the AWS CLI or AWS SDKs, the expiration time can be set as high as 7 days
# AWS | https://docs.aws.amazon.com/general/latest/gr/sns.html
sns-size ; sns message/payload ?aws ?amazon ?size ?topic ?publish ; largest message in Amazon SNS ; 256 KiB (262,144 bytes) by default, up to 1,048,576 where the topic is set to it ; default maximum message size is 262,144 bytes \(256 KiB\)\. You can increase the maximum message size up to 1,048,576
# AWS | https://docs.aws.amazon.com/cognito/latest/developerguide/amazon-cognito-user-pools-using-the-refresh-token.html
cognito-refresh ; cognito refresh token/tokens ?aws ?amazon ?expire ?expires ?expiration ?lifetime ?valid ?last ?refresh ; life of a refresh token in Amazon Cognito ; 30 days by default, anything from 60 minutes to 10 years ; By default, the refresh token expires 30 days.*?between 60 minutes and 10 years
# AWS | https://docs.aws.amazon.com/lambda/latest/dg/invocation-async-configuring.html
lambda-async ; lambda async/asynchronous/asynchronously retry/retries/attempt/attempts/event/queue ?aws ?invocation ?invocations ?function ?age ?failed ; asynchronous calls of AWS Lambda ; 2 retries, and an event waits 6 hours at most ; up to 6 hours\. Retry attempts .{0,90}between 0 and 2
# Google Cloud | https://docs.cloud.google.com/bigquery/quotas
bigquery-columns ; bigquery column/columns ?table ?tables ?google ?view ?result ; columns of a table in BigQuery ; 10,000, nested and repeated ones counted ; Maximum number of columns per table 10,000 columns
# Google Cloud | https://docs.cloud.google.com/run/docs/configuring/request-timeout
cloudrun-timeout ; cloud run timeout/time ?google ?gcp ?request ?requests ?service ; request timeout of Cloud Run ; 300 seconds (5 minutes) by default, up to 3,600 (60 minutes) ; default to 5 minutes \(300 seconds\) and can be extended up to 60 minutes \(3600 seconds\)
# Telegram | https://core.telegram.org/bots/api
telegram-message ; telegram message/text/sendmessage ?bot ?bots ?send ?character ?characters ?length ?long ?api ; length of a message from a Telegram bot ; 1 to 4,096 characters after the entities are read ; Text of the message to be sent, 1-4096 characters after entities parsing
# Discord | https://docs.discord.com/developers/resources/message
discord-embed ; discord embed/embeds ?description ?title ?field ?fields ?footer ?character ?characters ?bot ?total ?length ; parts of an embed on Discord ; description 4,096 characters, title 256, 25 fields (name 256, value 1,024), footer 2,048, author 256, all embeds of a message together 6,000 ; title 256 characters description 4096 characters fields Up to 25 field objects field\.name 256 characters field\.value 1024 characters footer\.text 2048 characters author\.name 256 characters.*?must not exceed 6000 characters
# RFC Editor | https://www.rfc-editor.org/rfc/rfc6265.html
cookie-size ; cookie/cookies size/large/big/bytes/maximum/max/limit/many/number ?http ?browser ?browsers ?domain ?site ; what a browser has to keep of cookies (RFC 6265) ; 4,096 bytes for a cookie with its name and attributes, 50 cookies for a domain, 3,000 in all; most browsers keep hardly more ; At least 4096 bytes per cookie.*?At least 50 cookies per domain.*?At least 3000 cookies
# RFC Editor | https://www.rfc-editor.org/rfc/rfc1035.html
dns-label ; dns/domain/hostname label/labels/name/names ?domain ?dns ?host ?subdomain ?octets ?character ?characters ?length ; length of a name in the DNS ; 63 octets for a label, 255 for the whole name ; labels 63 octets or less names 255 octets or less
# curl | https://curl.se/docs/manpage.html
curl-redirs ; curl redirect/redirects/redirections ?follow ?follows ?location ?l ; redirects curl follows ; 50 with -L; --max-redirs changes it, -1 lifts it ; By default the limit is set to 50 redirects\. Set this option to -1
# Node.js | https://raw.githubusercontent.com/nodejs/undici/main/docs/docs/api/Client.md
undici-timeouts ; undici timeout/timeouts/headerstimeout/bodytimeout ?node ?fetch ?client ?headers ?body ; timeouts of undici, the client behind fetch in Node.js ; 300 seconds for the headers and 300 between two pieces of the body ; bodyTimeout.{0,260}?300e3.*?headersTimeout.{0,260}?300e3
# OpenAI | https://developers.openai.com/api/docs/guides/embeddings
openai-embedding ; embedding/embeddings openai/3/text ?text ?3 ?large ?small ?openai ?model ?models ?token ?tokens ?input ?context ?window ?length ; longest input of the embedding models of OpenAI ; 8,192 tokens ; text-embedding-3-small 62,500 62\.3% 8192 text-embedding-3-large 9,615 64\.6% 8192
# OpenAI | https://developers.openai.com/api/docs/guides/speech-to-text
openai-audio ; openai/whisper transcription/transcriptions/speech/audio/file ?openai ?whisper ?api ?upload ?audio ?file ?size ; audio file for a transcription at OpenAI ; 25 MB ; Files can be up to 25 MB
# Anthropic | https://platform.claude.com/docs/en/build-with-claude/vision
claude-images ; claude/anthropic image/images ?api ?request ?vision ?size ?send ?input ?in ; images in a request to Claude ; 600 for a request, 100 for models with a window of 200,000 tokens; one of 10 MB and 8000 x 8000 pixels at most ; 100 for each request on the API, for models with a 200k-token context window 600 for each request on the API.*?8000x8000 px.*?10 MB \(base64-encoded\)
# Stripe | https://docs.stripe.com/webhooks
stripe-webhook ; stripe webhook/webhooks retry/retries/attempt/attempts/deliver/delivery/again/try ?live ?mode ?sandbox ?event ?events ?failed ; how long Stripe tries to deliver a webhook ; up to 3 days in live mode, with growing pauses ; up to three days with an exponential back ?off in live mode
# Vercel | https://nextjs.org/docs/app/api-reference/config/next-config-js/serverActions
next-action ; next/nextjs/next.js action/actions/bodysizelimit ?server ?body ?request ?size ?js ; body a Server Action of Next.js takes ; 1 MB by default (serverActions.bodySizeLimit) ; maximum size of the request body sent to a Server Action is 1MB
# Supabase | https://supabase.com/pricing
supabase-free ; supabase free/database/storage/egress ?free ?plan ?tier ?database ?db ?size ?project ?projects ?storage ?users ; free plan of Supabase ; 2 projects with 500 MB of database, 1 GB of files, 5 GB of egress and 50,000 monthly users; paused after a week without use ; paused after 1 week of inactivity\. Limit of 2 active projects.*?50,000 monthly active users 500 MB database size.*?5 GB egress.*?1 GB file storage
# Cloudflare | https://developers.cloudflare.com/pages/platform/limits/
pages-files ; cloudflare pages file/files/asset/assets ?site ?free ?plan ?size ; files of a site on Cloudflare Pages ; 25 MiB for a file; 20,000 files on the free plan, 100,000 on the paid ones ; up to 20,000 files on the Free plan.*?up to 100,000 files per site.*?25 MiB
# PostgreSQL | https://www.postgresql.org/docs/current/limits.html
pg-indexes ; postgres/postgresql index/indexes/indices ?table ?column ?columns ?one ?an ?on ; indexes in PostgreSQL ; no limit for a table; 32 columns for one index ; indexes per table unlimited .*?columns per index 32
# PostgreSQL | https://www.postgresql.org/docs/current/runtime-config-resource.html
pg-shared ; postgres/postgresql shared_buffers ?setting ?parameter ?memory ; shared_buffers of PostgreSQL ; 128 MB as a rule, less where the kernel does not allow it ; default is typically 128 megabytes
pg-workmem ; postgres/postgresql work_mem ?setting ?parameter ?memory ; work_mem of PostgreSQL ; 4 MB ; default value is four megabytes
# PostgreSQL | https://www.postgresql.org/docs/current/transaction-iso.html
pg-isolation ; postgres/postgresql isolation ?level ?transaction ; default isolation level of PostgreSQL ; Read Committed ; Read Committed is the default isolation level in PostgreSQL
# MySQL | https://dev.mysql.com/doc/refman/8.4/en/innodb-transaction-isolation-levels.html
mysql-isolation ; mysql/innodb isolation ?level ?transaction ?innodb ?mysql ; default isolation level of MySQL (InnoDB) ; REPEATABLE READ ; default isolation level for InnoDB is REPEATABLE READ
# JSON-RPC | https://www.jsonrpc.org/specification
jsonrpc-codes ; json-rpc/jsonrpc/rpc code/codes/error/errors ?json ?rpc ?code ?codes ?error ?errors ?method ?not ?found ?parse ?invalid ?request ?params ?internal ?server ?32601 ?32600 ?32602 ?32603 ?32700 ?mean ?means ; error codes of JSON-RPC ; -32601 method not found, -32600 invalid request, -32602 invalid params, -32603 internal error, -32700 parse error; -32000 to -32099 are for the server's own ; -32700 Parse error .*?-32600 Invalid Request .*?-32601 Method not found .*?-32602 Invalid params .*?-32603 Internal error.*?-32000 to -32099 Server error
# Ethereum | https://ethereum.org/developers/docs/gas/
eth-transfer ; eth/ethereum/ether transfer/transaction/send gas ?simple ?basic ?used ?uses ?use ?units ; gas of a simple transfer of ETH ; 21,000 ; base intrinsic cost of 21,000 gas
# Etherscan | https://docs.etherscan.io/rate-limits
etherscan-free ; etherscan free/rate/call/calls ?free ?plan ?tier ?rate ?api ?call ?calls ?key ; rate limit of the free plan of Etherscan ; 3 calls a second and 100,000 a day, on selected chains only ; Free 3 calls/second, up to 100,000 calls/day, selected chains only
# Google | https://support.google.com/drive/answer/37603
sheets-cells ; google/sheets/spreadsheet cell/cells ?google ?sheet ?sheets ?spreadsheet ?spreadsheets ; cells in a Google Sheet ; 20 million (it was 10 million for years) ; Spreadsheets Up to 20 million cells
# Google | https://support.google.com/mail/answer/6584
gmail-attachment ; gmail attachment/attachments/attach ?file ?files ?email ?mail ?size ?send ; attachments in Gmail ; 25 MB together for a personal account; larger files go out as a link to Google Drive ; personal Gmail accounts, the limit is 25 MB
`;
// asked without a word for an amount: "JSON-RPC error code for method not found", "default isolation level of Postgres"
export const ASKEDIDS = ['jsonrpc-codes', 'pg-isolation', 'mysql-isolation', 'eth-transfer', 'claude-images'];
