// Mare Liberum · which open program stands in for which service, and which one does a job on a machine of your own (since 3.261). "Open source alternative to Slack" is among the things agents ask
// most, and the open web answers it with whoever wrote the last article. Here a service leads to the programs people take for it: chosen by hand, from the list that hundreds of volunteers keep
// (awesome-selfhosted, CC BY-SA 3.0); the stars, the licence, the last change and the version come from that list, which reads them every day, and the sea reads it once a week. A program that was
// given up, that nobody has touched for a year and a half or that left the list is not named; the order is that of the stars and nobody can buy a place.
//   GET /facts/open-source-alternatives · "open source alternative to Google Analytics" · "self hosted password manager" · "Open-Source-Alternative zu Trello"
import { gunzip } from 'node:zlib';
import { wordsOf } from './quietkey.mjs';

const lines = (t) => Object.fromEntries(t.trim().split('\n').map((l) => { const [k, v] = l.split(' = '); return [k.trim(), v.split(' | ').map((x) => x.trim())]; }));
// a service (and its other names) = the programs that people run instead of it
export const INSTEAD = lines(`
google analytics, ga4, adobe analytics, mixpanel = Plausible Analytics | Umami | Matomo | PostHog
amplitude, heap, hotjar, fullstory = PostHog | Matomo
tableau, power bi, powerbi, looker, looker studio, qlik = Apache Superset | Metabase | Redash
slack, microsoft teams, ms teams, teams = Mattermost | Rocket.Chat | Zulip
discord = Rocket.Chat | Mattermost | Zulip | Mumble
zoom, google meet, webex, gotomeeting = Jitsi Meet | BigBlueButton | MiroTalk P2P | Galene
trello = Wekan | Planka | Kanboard | Plane
jira, linear, monday, monday.com, clickup, basecamp = Plane | Huly | OpenProject | Leantime
asana, wrike, smartsheet = Plane | OpenProject | Leantime | Vikunja
todoist, microsoft to do, ticktick, things = Super Productivity | Vikunja | tududi
notion = AppFlowy | Outline | docmost Community Edition | SiYuan
confluence, atlassian confluence, gitbook = Outline | Wiki.js | docmost Community Edition | BookStack
evernote, onenote, google keep, apple notes, obsidian sync = Memos | Joplin | TriliumNext Notes | SilverBullet
obsidian, roam research, roam = SiYuan | TriliumNext Notes | SilverBullet | Joplin
airtable = NocoDB | Baserow | Grist | Directus
google sheets, google docs, google workspace, microsoft office, office 365, microsoft 365 = Nextcloud | ONLYOFFICE | CryptPad | Grist
dropbox, google drive, onedrive, icloud drive, box = Nextcloud | Seafile | Syncthing | OpenCloud
google photos, icloud photos, apple photos, amazon photos = Immich | PhotoPrism | Ente
zapier, make, make.com, integromat, ifttt = n8n | Activepieces | Automatisch | Huginn
airflow cloud, astronomer, prefect cloud = Apache Airflow | Kestra
firebase = Appwrite | Supabase | TrailBase | Manifest
retool, powerapps, power apps, outsystems, mendix, bubble = ToolJet | Appsmith | Budibase
github, gitlab.com, bitbucket = Gitea | GitLab | Gogs
github copilot chat, chatgpt, chatgpt ui, claude.ai = Open-WebUI | LobeHub | LibreChat | AnythingLLM
perplexity, perplexity ai = Vane | Khoj | SearXNG
openai api = Ollama | LocalAI
google search, bing, kagi = SearXNG | Yacy
algolia, coveo, elastic cloud = MeiliSearch | Typesense | OpenSearch | Manticore Search
elasticsearch = OpenSearch | MeiliSearch | Typesense | Manticore Search
sentry, bugsnag, rollbar = Sentry Self-Hosted | Bugsink
launchdarkly, split.io, optimizely = Flagsmith | Flipt | Featbit | GO Feature Flag
postman, insomnia = Hoppscotch Community Edition | Bruno
langsmith, helicone = Langfuse | Opik
github codespaces, codespaces, gitpod, replit = code-server | Coder | Eclipse Che
apigee, aws api gateway, mulesoft = Kong | Tyk
lokalise, crowdin, phrase, transifex = Weblate | Tolgee | Traduora | Accent
lastpass, 1password, dashlane, keeper, nordpass = Vaultwarden | Bitwarden | KeePassXC | Passbolt
hashicorp vault, vault, aws secrets manager, doppler = Infisical Community Edition | OpenBao
okta, auth0, azure ad, entra id, clerk = Keycloak | authentik | Authelia | Zitadel
salesforce, hubspot, hubspot crm, pipedrive, zoho crm = Twenty | Krayin | SuiteCRM | EspoCRM
zendesk, freshdesk, help scout, helpscout, freshservice = Zammad | FreeScout | Frappe Helpdesk | Libredesk
intercom, drift, crisp, livechat, tawk.to = Chatwoot | Libredesk
mailchimp, sendinblue, brevo, constant contact, convertkit = Listmonk | Mautic | Keila
marketo, pardot, activecampaign, customer.io, braze, klaviyo = Mautic | Dittofeed
sendgrid, mailgun, postmark, amazon ses = Postal
gmail, google mail, outlook.com, exchange, microsoft exchange, fastmail = Mailcow | Stalwart Mail Server | Mail-in-a-Box | docker-mailserver
buffer, hootsuite, sprout social, later = Postiz | Mixpost
typeform, google forms, jotform, microsoft forms = Formbricks | HeyForm | OpnForm
surveymonkey, qualtrics = LimeSurvey | Formbricks | HeyForm
calendly, acuity, acuity scheduling = Cal.diy | Easy!Appointments
doodle = Rallly
eventbrite = Hi.Events | Alf.io
docusign, adobe sign, hellosign, dropbox sign, pandadoc = Docuseal | Documenso | OpenSign
adobe acrobat, acrobat, smallpdf, ilovepdf = Stirling-PDF | BentoPDF
google calendar, icloud calendar, google contacts = Radicale | Baïkal | Nextcloud
shopify, bigcommerce, magento commerce, squarespace commerce = MedusaJs | Bagisto | Saleor | WooCommerce
contentful, sanity, prismic, storyblok = Strapi | Payload CMS | Directus | KeystoneJS
medium, substack, blogger, wordpress.com = Ghost | WriteFreely
squarespace, wix, webflow = WordPress | Joomla!
bitly, bit.ly, tinyurl, rebrandly = YOURLS | Kutt | Shlink
pastebin, github gist, gist = PrivateBin | Opengist | Yopass
wetransfer, firefox send = transfer.sh | Gokapi | OnionShare | PsiTransfer
aws s3, amazon s3, s3, minio = SeaweedFS | RustFS
docker hub, dockerhub = Harbor | ZOT OCI Registry
feedly, inoreader, google reader = FreshRSS | Miniflux | NewsBlur | CommaFeed
pocket, instapaper, readwise reader = Wallabag | Karakeep | LinkWarden
raindrop, raindrop.io, pinboard = Karakeep | LinkWarden | Shiori | linkding
twitter, x.com, bluesky, threads = Mastodon | Misskey
reddit = Lemmy
instagram = PixelFed
youtube = PeerTube | MediaCMS
twitch = Owncast
facebook groups, disqus forum, vbulletin = Discourse | Flarum | NodeBB
disqus = Remark42 | Isso
stack overflow for teams, stack overflow, quora = Answer
netflix, plex, emby = Jellyfin | Kodi
spotify, apple music = Navidrome Music Server | koel
audible = Audiobookshelf
kindle, kindle cloud reader = Calibre Web | Kavita | Komga
google maps timeline, google timeline = Dawarich
google maps api, mapbox directions = Open Source Routing Machine (OSRM) | GraphHopper
strava = wanderer | FitTrackee
myfitnesspal = SparkyFitness | wger
quickbooks, xero, freshbooks, sage = Akaunting | Invoice Ninja | Bigcapital
stripe billing, chargebee, recurly = Lago
mint, ynab, you need a budget, personal capital = Actual | Firefly III
yahoo finance portfolio, sharesight = Ghostfolio
sap, sap business one, netsuite, oracle erp, dynamics 365 = Odoo | ERPNext | Dolibarr
bamboohr, workday, personio = Frappe HR
toggl, toggl track, harvest, clockify = solidtime | Kimai | ActivityWatch
rescuetime = ActivityWatch | Wakapi
nest, ring, arlo, blue iris = Frigate | Zoneminder | Viseron
smartthings, google home, apple homekit, homekit = Home Assistant | Domoticz | Gladys
nextdns, opendns = Pi-hole | AdGuard Home | Technitium DNS Server
teamviewer, anydesk, logmein, splashtop = RustDesk | MeshCentral | Guacamole
tailscale, zerotier, ngrok, cloudflare tunnel, cloudflare tunnels = Headscale | Pangolin | Firezone | sish
cloudflare waf, aws waf = SafeLine | BunkerWeb | Anubis
cloudflare images, imgix, cloudinary = imgproxy | imagor | Thumbor
datadog, new relic, dynatrace = Grafana | SigNoz | OpenObserve | Netdata
pingdom, uptimerobot, statuspage, better uptime = Uptime Kuma | Gatus
heroku, netlify, vercel, render, railway = Coolify | Dokku | CapRover | Dokploy
visio, lucidchart, microsoft visio = draw.io
figma, sketch, adobe xd = penpot
overleaf, sharelatex = Overleaf
moodle cloud, blackboard, google classroom, teachable = Moodle | Canvas LMS | Chamilo LMS
wayback machine, archive.org = ArchiveBox | Wallabag
evernote scanner, docuware = Paperless-ngx | Papra
grammarly = LanguageTool
novu cloud, onesignal, pushover, pushbullet = ntfy | Novu | Gotify
splitwise = Spliit | IHateMoney
linktree = LinkStack | LittleLink
steam = GameVault | Gameyfin
visualping, distill.io, distill = changedetection.io
canva slides, prezi = revealjs
linkedin resume builder, resume.io, zety = Reactive Resume
canny, uservoice = Fider
slido, mentimeter = Claper
photoshop, adobe photoshop, lightroom classic photoshop = GIMP | Krita
lightroom, adobe lightroom, capture one = darktable | RawTherapee
indesign, adobe indesign, quarkxpress = Scribus
premiere, premiere pro, adobe premiere, final cut, final cut pro, davinci resolve, imovie = Kdenlive | Shotcut | Blender | OpenShot
capcut = OpenCut | Shotcut | Kdenlive
after effects, adobe after effects, maya, 3ds max, cinema 4d = Blender
audition, adobe audition, garageband = Audacity
camtasia, loom, screenflow = OBS Studio
word, excel, powerpoint, microsoft word, microsoft excel, microsoft powerpoint = LibreOffice | ONLYOFFICE | CryptPad
autocad, solidworks, fusion 360, inventor = FreeCAD
altium, altium designer, eagle = KiCad
arcgis = QGIS
unity, unreal engine, unreal, gamemaker = Godot
visual studio code, vs code, vscode = VSCodium
cursor, github copilot, copilot, windsurf, claude code, codex = OpenCode | Cline | Aider | Continue
devin = OpenHands
datagrip, tableplus, navicat = DBeaver
endnote, mendeley = Zotero
quizlet = Anki
airdrop = LocalSend
whatsapp, facebook messenger, imessage = Signal | Element
bitlocker = VeraCrypt
backblaze, crashplan, carbonite, acronis = restic | BorgBackup | Duplicati
google translate, deepl = LibreTranslate
google maps, apple maps, waze = Organic Maps
terraform, terraform cloud, pulumi = OpenTofu
redis, redis enterprise, elasticache = Valkey
docker desktop = Podman Desktop | Rancher Desktop
docker = Podman
midjourney, dall-e, dalle, adobe firefly = ComfyUI | Stable Diffusion web UI | InvokeAI
otter.ai, otter, rev, assemblyai, deepgram, google transcription = Whisper | whisper.cpp | faster-whisper
elevenlabs, eleven labs, amazon polly, google tts = Chatterbox | Kokoro | Piper
pinecone = Milvus | Qdrant | Weaviate | Chroma
snowflake, bigquery, google bigquery, redshift, amazon redshift, databricks sql = ClickHouse | Trino | DuckDB
fivetran, stitch, hevo = Airbyte | dlt | Meltano
segment, twilio segment = RudderStack | Jitsu
confluent, confluent cloud, kinesis, amazon kinesis = Apache Kafka | Apache Pulsar
splunk, sumo logic, papertrail, loggly = OpenSearch | Loki | OpenObserve | SigNoz
pagerduty, opsgenie = Keep | GoAlert
browserbase = Steel Browser
tavily, exa, serpapi = SearXNG | Crawl4AI
lm studio = Ollama | llama.cpp
openrouter, portkey = LiteLLM
aws step functions, step functions, camunda cloud = Temporal | Inngest | Trigger.dev
miro, mural, figjam = Excalidraw
`);
// a job (and its other names) = the programs for it on a machine of your own
export const NEEDS = lines(`
web analytics, website analytics = Umami | Plausible Analytics | Matomo | PostHog
business intelligence, bi, bi tool, dashboard tool = Apache Superset | Metabase | Redash
team chat, chat server, messenger, chat = Mattermost | Rocket.Chat | Zulip
video conferencing, video conference, video calls, videokonferenz = Jitsi Meet | BigBlueButton | MiroTalk P2P
project management, project management tool, issue tracker, projektmanagement = Plane | Huly | OpenProject | Leantime
kanban board, kanban = Wekan | Planka | Kanboard
todo list, to do list, task manager, todo app = Super Productivity | Vikunja | tududi
wiki, knowledge base, documentation wiki = Outline | Wiki.js | docmost Community Edition | BookStack
note taking, notes app, note taking app, notes = Memos | Joplin | TriliumNext Notes | SiYuan
file sync, cloud storage, file sharing = Syncthing | Nextcloud | Seafile
object storage, s3 storage, s3 compatible storage = SeaweedFS | RustFS
photo gallery, photo management, photo backup = Immich | PhotoPrism | Ente
password manager, password vault, passwortmanager, passwortverwaltung = Vaultwarden | Bitwarden | Passbolt
secrets manager, secret management = Infisical Community Edition | OpenBao
single sign on, sso, identity provider, authentication server = authentik | Keycloak | Authelia | Zitadel
workflow automation, automation tool = n8n | Activepieces | Automatisch | Huginn
workflow orchestration, data pipeline = Apache Airflow | Kestra
backend as a service, baas = Appwrite | Supabase | TrailBase
low code platform, internal tools builder, no code = ToolJet | Appsmith | Budibase
git server, git, git hosting = Gitea | GitLab | Gogs
search engine, site search, website search, website search engine, full text search = MeiliSearch | Typesense | OpenSearch
metasearch engine, private search engine, web search engine = SearXNG | Yacy
feature flags, feature toggles = Flagsmith | Flipt | GO Feature Flag
error tracking = Sentry Self-Hosted | Bugsink
crm = Twenty | Krayin | SuiteCRM | EspoCRM
helpdesk, help desk, ticketing system, ticket system, ticketsystem = Zammad | FreeScout | Frappe Helpdesk
live chat, customer support chat = Chatwoot | Libredesk
newsletter, newsletter software, mailing list, email marketing = Listmonk | Mautic | Keila
mail server, email server = Mailcow | Stalwart Mail Server | Mail-in-a-Box | docker-mailserver
webmail = Roundcube | SnappyMail | Cypht
form builder, forms, survey tool = Formbricks | HeyForm | OpnForm | LimeSurvey
appointment scheduling, booking system, scheduling, terminbuchung = Cal.diy | Easy!Appointments
document signing, e signature, electronic signature, esignature = Docuseal | Documenso | OpenSign
document management, document management system, dms, dokumentenverwaltung = Paperless-ngx | Papra
pdf tools, pdf editor = Stirling-PDF | BentoPDF
ecommerce platform, online shop, ecommerce, e-commerce, shop software, shopsystem = MedusaJs | Bagisto | Saleor | WooCommerce
headless cms = Strapi | Payload CMS | Directus
cms = Strapi | WordPress | Payload CMS | Wagtail
blog, blogging platform, blog software = Ghost | WriteFreely
forum, forum software, community platform = Discourse | Flarum | NodeBB
url shortener, link shortener = YOURLS | Kutt | Shlink
pastebin server = PrivateBin | Opengist
rss reader, feed reader = FreshRSS | Miniflux | NewsBlur
bookmark manager, bookmarks = Karakeep | LinkWarden | Shiori | linkding
media server, streaming server = Jellyfin | Kodi
music server, music streaming = Navidrome Music Server | koel
ebook server, ebook library, comic server = Calibre Web | Kavita | Komga
invoicing, invoice software, invoicing software, rechnungsprogramm = Invoice Ninja | Akaunting | Bigcapital
accounting, accounting software, buchhaltung = Akaunting | Bigcapital | Odoo
budgeting, budget app, personal finance = Actual | Firefly III
erp, erp system, warenwirtschaft = Odoo | ERPNext | Dolibarr
hr software, hr system, hrm = Frappe HR
time tracking, time tracker, zeiterfassung = ActivityWatch | solidtime | Kimai
inventory management, home inventory = grocy | Inventree | HomeBox (SysAdminsMedia)
recipe manager, recipes = Mealie | Tandoor Recipes
home automation, smart home = Home Assistant | Domoticz | Gladys
nvr, video surveillance, security camera software = Frigate | Zoneminder | Viseron
ad blocker, dns ad blocker, dns server = Pi-hole | AdGuard Home | Technitium DNS Server
reverse proxy = Caddy | Traefik | Nginx Proxy Manager
web application firewall, waf = SafeLine | BunkerWeb
api gateway = Kong | Tyk
uptime monitoring, status page = Uptime Kuma | Gatus
server monitoring, monitoring = Grafana | Prometheus | Netdata
paas, platform as a service = Coolify | Dokku | CapRover | Dokploy
remote desktop = RustDesk | MeshCentral | Guacamole
chatgpt interface, llm chat ui, llm ui, ai chat = Open-WebUI | LobeHub | LibreChat
llm server, local llm, llm runner = Ollama | LocalAI
llm observability, llm tracing = Langfuse | Opik
push notifications, notification server = ntfy | Novu | Gotify
lms, learning management system, learning platform = Moodle | Canvas LMS | Chamilo LMS
translation management, localization platform = Weblate | Tolgee
web archive, web archiving = ArchiveBox
website change detection, change detection = changedetection.io
spreadsheet database, database gui, airtable like database = NocoDB | Baserow | Grist
collaborative editor, collaborative text editor = Etherpad | HedgeDoc | CryptPad
latex editor = Overleaf
diagram tool, diagram editor = draw.io
design tool, ui design tool = penpot
location tracking, location history = Dawarich
fitness tracker = SparkyFitness | wger
dashboard, homepage, start page = Glance | Homepage by gethomepage | Dashy | Homer
billing system, usage based billing = Lago
vector database, vector db, vector store = Milvus | Qdrant | Weaviate | Chroma | pgvector
speech recognition, transcription, stt, spracherkennung = Whisper | whisper.cpp | faster-whisper
speech synthesis, tts, voice generator, sprachausgabe = Chatterbox | Kokoro | Piper
image generator, image generation, ai image generator = ComfyUI | Stable Diffusion web UI | InvokeAI
coding agent, ai coding agent, coding assistant, ai coding assistant = OpenCode | Cline | Aider | OpenHands
agent memory, memory for agents, memory layer = Mem0 | Letta | Zep Graphiti
agent builder, llm app builder, visual agent builder = Dify.ai | Langflow
llm gateway, llm proxy, ai gateway = LiteLLM | Kong
llm inference server, inference server, model server = vLLM | Ollama | llama.cpp
web scraper for llms, web scraper, web crawler = Firecrawl | Crawl4AI
data warehouse, analytics database, olap database = ClickHouse | DuckDB | Trino
etl, etl tool, elt = Airbyte | dlt | Meltano
job queue, durable execution, background jobs = Temporal | Trigger.dev | Inngest
observability, observability platform, apm = SigNoz | OpenObserve | Grafana
log management, logging, log server = OpenSearch | Loki | OpenObserve
incident management, on call, alerting = Keep | GoAlert
photo editor, image editor, bildbearbeitung = GIMP | Krita
video editor, video editing, video editing software, videobearbeitung, videoschnitt = Kdenlive | Shotcut | OpenShot | Blender
audio editor = Audacity
screen recorder, screen recording = OBS Studio
spreadsheet, spreadsheet software, tabellenkalkulation = LibreOffice | Grist | ONLYOFFICE
office suite = LibreOffice | ONLYOFFICE | CryptPad
cad, cad software = FreeCAD
game engine = Godot
backup, backup software, backup tool = restic | BorgBackup | Duplicati
translation api, translator = LibreTranslate
whiteboard, online whiteboard = Excalidraw
database client, sql client = DBeaver
api client = Hoppscotch Community Edition | Bruno
infrastructure as code = OpenTofu
video converter = HandBrake
`);
// open programs that are not in that list (no server for oneself, or kept elsewhere) = their repository | what they are, in our own words; stars, licence and the last change come from ecosyste.ms.
// A third part is the licence as it stands in the repository, where that register does not know it (read on 24 Dec 2026); a star: the repository is a copy of one that is kept elsewhere, so its stars say little
export const REPOS = lines(`
Supabase = supabase/supabase | Postgres with sign-in, storage, live changes and functions
BookStack = BookStackApp/BookStack | a wiki of shelves, books and pages
Keycloak = keycloak/keycloak | sign-in for many apps: OpenID Connect, OAuth 2.0, SAML
authentik = goauthentik/authentik | sign-in for many apps: OpenID Connect, SAML, LDAP | MIT, parts under another licence
Authelia = authelia/authelia | one sign-in and a second factor in front of web apps
Zitadel = zitadel/zitadel | sign-in and user management for apps with many customers
OpenBao = openbao/openbao | the open branch of HashiCorp Vault
Mixpost = inovector/mixpost | plans and publishes posts for social media
RustFS = rustfs/rustfs | object storage that speaks S3
RustDesk = rustdesk/rustdesk | remote desktop for every system, with a server of your own
Headscale = juanfont/headscale | a control server of your own for Tailscale clients
SigNoz = SigNoz/signoz | logs, metrics and traces in one, on OpenTelemetry | MIT, parts under another licence
Netdata = netdata/netdata | live metrics of machines and containers, by the second
Grafana = grafana/grafana | dashboards over Prometheus, Loki, SQL and many more
Prometheus = prometheus/prometheus | collects metrics and raises alerts
Loki = grafana/loki | keeps logs and searches them by their labels
OpenObserve = openobserve/openobserve | logs, metrics and traces in one program
Uptime Kuma = louislam/uptime-kuma | watches sites and services, with a status page
Gatus = TwiN/gatus | health checks and a status page out of one file
Coolify = coollabsio/coolify | puts apps and databases on your own servers
Dokku = dokku/dokku | a small Heroku on one server: git push and it runs
CapRover = caprover/caprover | puts apps on your own servers, with one-click apps | Apache-2.0
Dokploy = Dokploy/dokploy | puts apps and databases on your own servers, with Docker | Apache-2.0, parts under another licence
Moodle = moodle/moodle | courses, tests and grades for schools and universities
Spliit = spliit-app/spliit | shares the costs of a group
Excalidraw = excalidraw/excalidraw | a whiteboard that looks drawn by hand
GIMP = GNOME/gimp* | edits pictures and photos | GPL-3.0
Krita = KDE/krita* | digital painting
darktable = darktable-org/darktable | develops raw photos
RawTherapee = RawTherapee/RawTherapee | develops raw photos
Scribus = scribusproject/scribus* | page layout for print | GPL-2.0
Blender = blender/blender* | 3D modelling, animation, rendering and video editing | GPL-3.0
Kdenlive = KDE/kdenlive* | cuts video on many tracks
Shotcut = mltframework/shotcut | cuts video on every system
OpenShot = OpenShot/openshot-qt | cuts video, easy to begin with | GPL-3.0
OpenCut = OpenCut-app/OpenCut | cuts video in the browser
Audacity = audacity/audacity | records and edits sound | GPL-3.0
OBS Studio = obsproject/obs-studio | records and streams the screen
LibreOffice = LibreOffice/core* | text, tables and slides on the desktop
FreeCAD = FreeCAD/FreeCAD | parametric 3D construction
KiCad = KiCad/kicad-source-mirror* | circuit diagrams and boards
QGIS = qgis/QGIS | maps and spatial data
Godot = godotengine/godot | a game engine for 2D and 3D
VSCodium = VSCodium/vscodium | VS Code built without the telemetry of Microsoft
KeePassXC = keepassxreboot/keepassxc | passwords in one encrypted file on your own disk | GPL-2.0 or GPL-3.0
Bruno = usebruno/bruno | tries out APIs, the collections are plain files
DBeaver = dbeaver/dbeaver | one client for nearly every database
Zotero = zotero/zotero | collects sources and writes the citations | AGPL-3.0
Anki = ankitects/anki | flash cards that come back at the right time | AGPL-3.0
HandBrake = HandBrake/HandBrake | converts video | GPL-2.0
VLC = videolan/vlc* | plays nearly every file
LocalSend = localsend/localsend | sends files to devices nearby, on every system
Signal = signalapp/Signal-Desktop | encrypted messages and calls
Element = element-hq/element-web | encrypted chat over the open network Matrix
VeraCrypt = veracrypt/VeraCrypt | encrypts disks and containers | Apache-2.0 and TrueCrypt License 3.0
restic = restic/restic | encrypted backups to nearly every storage
BorgBackup = borgbackup/borg | encrypted backups that store every block once | BSD-3-Clause
Duplicati = duplicati/duplicati | encrypted backups to cloud storage, with a web page | MIT, parts under another licence
LibreTranslate = LibreTranslate/LibreTranslate | a translation API of your own
Organic Maps = organicmaps/organicmaps | maps and routes without a network and without tracking | Apache-2.0
OpenTofu = opentofu/opentofu | the open branch of Terraform
Valkey = valkey-io/valkey | the open branch of Redis
Podman = containers/podman | containers without a daemon and without root
Podman Desktop = podman-desktop/podman-desktop | containers and Kubernetes on the desktop
Rancher Desktop = rancher-sandbox/rancher-desktop | containers and Kubernetes on the desktop
Cline = cline/cline | a coding agent in the editor, with the model of your choice
OpenCode = anomalyco/opencode | a coding agent in the terminal, with the model of your choice
Aider = Aider-AI/aider | pair programming in the terminal, with the model of your choice
Continue = continuedev/continue | code completion and chat in the editor, with the model of your choice
OpenHands = OpenHands/OpenHands | a coding agent that works through whole tasks
ComfyUI = Comfy-Org/ComfyUI | makes pictures and video with open models, as a graph of steps
Stable Diffusion web UI = AUTOMATIC1111/stable-diffusion-webui | makes pictures with Stable Diffusion in the browser
InvokeAI = invoke-ai/InvokeAI | makes and edits pictures with open models
Whisper = openai/whisper | turns speech into text in 99 languages
whisper.cpp = ggml-org/whisper.cpp | Whisper in C++, quick without a graphics card
faster-whisper = SYSTRAN/faster-whisper | Whisper, several times as quick
Kokoro = hexgrad/kokoro | speech out of text with a small open model
Piper = OHF-Voice/piper1-gpl | speech out of text on small machines
Chatterbox = resemble-ai/chatterbox | speech out of text, also in a copied voice
Qdrant = qdrant/qdrant | a vector database in Rust, with filters
Milvus = milvus-io/milvus | a vector database for very large collections
Weaviate = weaviate/weaviate | a vector database with hybrid search | BSD-3-Clause, parts under another licence
Chroma = chroma-core/chroma | a vector database that starts inside your program
pgvector = pgvector/pgvector | vectors in PostgreSQL | PostgreSQL
ClickHouse = ClickHouse/ClickHouse | a column database for analysis
DuckDB = duckdb/duckdb | a database for analysis inside your program
Trino = trinodb/trino | SQL over many data sources at once
Airbyte = airbytehq/airbyte | copies data from many sources into a warehouse | Elastic-2.0
dlt = dlt-hub/dlt | loads data from APIs into tables, a Python library
Meltano = meltano/meltano | loads data with the connectors of Singer
RudderStack = rudderlabs/rudder-server | collects customer events and passes them on | Elastic-2.0
Jitsu = jitsucom/jitsu | collects events and passes them on to a warehouse
Apache Kafka = apache/kafka | the event stream itself
Apache Pulsar = apache/pulsar | an event stream with many tenants
Keep = keephq/keep | collects alerts and works them off | MIT, parts under another licence
GoAlert = target/goalert | on-call plans and alerts by phone and text
Crawl4AI = unclecode/crawl4ai | reads web pages into Markdown for language models
Firecrawl = firecrawl/firecrawl | reads web pages into Markdown, also on a server of your own
Steel Browser = steel-dev/steel-browser | browsers for agents on a server of your own
Mem0 = mem0ai/mem0 | a memory for agents
Letta = letta-ai/letta | agents that keep their memory
Zep Graphiti = getzep/graphiti | a memory for agents as a graph in time
Langflow = langflow-ai/langflow | builds agents and flows by drawing them
vLLM = vllm-project/vllm | serves open models to many callers at once
llama.cpp = ggml-org/llama.cpp | runs open models on nearly every machine
LiteLLM = BerriAI/litellm | one door to over a hundred model makers, with keys and budgets | MIT, parts under another licence
Temporal = temporalio/temporal | long workflows that survive a crash
Inngest = inngest/inngest | background jobs and workflows set off by events | SSPL-1.0
Trigger.dev = triggerdotdev/trigger.dev | long background jobs in TypeScript
`);
export const WANTED = [...new Set([...Object.values(INSTEAD), ...Object.values(NEEDS)].flat())].filter((n) => !REPOS[n]);

// ---------------------------------------------------------------- the list, as its keepers hold it: one small YAML file for each program, all of them in one archive
export const STANDINSOURCE = Object.freeze({ by: 'awesome-selfhosted', licence: 'CC BY-SA 3.0', uri: 'https://codeload.github.com/awesome-selfhosted/awesome-selfhosted-data/tar.gz/refs/heads/master', least: 150, open: (b) => untar(b), take: (t) => takeStandins(t) });
const txt = (b, a, z) => { const s = b.toString('latin1', a, z), i = s.indexOf('\0'); return i < 0 ? s : s.slice(0, i); };
// the files software/*.yml out of the archive, as one text; unpacked beside the event loop, and never more than it may be
export async function untar(buf, { most = 80_000_000 } = {}) {
  const b = await new Promise((ok, no) => { gunzip(buf, { maxOutputLength: most }, (e, r) => (e ? no(e) : ok(r))); }), out = [];
  for (let i = 0; i + 512 <= b.length;) { const name = txt(b, i, i + 100), size = parseInt(txt(b, i + 124, i + 136).trim(), 8) || 0; if (!name) break; if (/^[^/]+\/software\/[^/]+\.yml$/.test(name) && size < 40_000) out.push(b.toString('utf8', i + 512, i + 512 + size)); i += 512 + Math.ceil(size / 512) * 512; }
  return out.join('\n---\n');
}
export const REPOSOURCE = Object.freeze({ by: 'ecosyste.ms', licence: 'CC BY-SA 4.0', uri: 'https://repos.ecosyste.ms/api/v1/hosts/GitHub/repositories/', least: 60, each: Object.entries(REPOS).map(([n, [repo]]) => [n, encodeURIComponent(repo.replace('*', ''))]), one: (n, t) => takeRepo(n, JSON.parse(t)) });
// one repository of that register as the same row; given up, a mere copy of another or silent for a year and a half: none
export function takeRepo(n, j, now = Date.now()) { const day = String(j?.pushed_at || '').slice(0, 10); if (!REPOS[n] || typeof j?.full_name !== 'string' || j.archived || !(j.stargazers_count >= 0) || !/^\d{4}-\d\d-\d\d$/.test(day) || now - Date.parse(day) > 548 * 864e5) return null; const l = String(j.license || ''); return [`https://github.com/${short(j.full_name, 120)}`, REPOS[n][1], /^(?:|other|noassertion)$/i.test(l) ? REPOS[n][2] || '' : short(spdx(l), 40), REPOS[n][0].endsWith('*') ? 0 : Number(j.stargazers_count), day, 0, 0]; }
const spdx = (l) => l.toUpperCase().replace(/^APACHE/, 'Apache').replace(/-CLAUSE/g, '-Clause').replace(/^UNLICENSE$/, 'Unlicense').replace(/^ISC$/, 'ISC');
const short = (s, n) => String(s ?? '').replace(/[\p{Cc}\p{Cf}<>|`]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, n), bare = (s) => { const t = String(s || '').trim(), m = /^(['"])([\s\S]*)\1$/.exec(t); return m ? m[2].replaceAll(m[1] === "'" ? "''" : '\\"', m[1]) : t; };
// flat keys, lists and lines that run on: all that these files use
export function yml(text) { const o = {}; let key = null, sub = null; for (const l of String(text).split('\n')) { const top = /^([a-z_0-9]+):\s?(.*)$/.exec(l); if (top) { key = top[1]; sub = null; o[key] = top[2].trim() ? top[2] : null; continue; } if (!key || !l.trim()) continue; const item = /^\s*- (.*)$/.exec(l), pair = /^\s+([a-z_]+): (.*)$/.exec(l); if (item) (Array.isArray(o[key]) ? o[key] : (o[key] = [])).push(bare(item[1])); else if (pair && (o[key] === null || typeof o[key] === 'object') && !Array.isArray(o[key])) { (o[key] ||= {})[pair[1]] = bare(pair[2]); sub = pair[1]; } else if (typeof o[key] === 'string') o[key] += ` ${l.trim()}`; } void sub; for (const k of Object.keys(o)) if (typeof o[k] === 'string') o[k] = bare(o[k]); return o; }
// name → [source code, what it is, licence, stars, last change, version, the page of its kind]; only the ones a line above names, and none that was given up
export function takeStandins(text) {
  const want = new Map(WANTED.map((n) => [n.toLowerCase(), n])), all = String(text).split('\n---\n').map(yml).filter((r) => r.name && r.tags?.length), out = {}, newest = all.map((r) => String(r.updated_at || '')).sort().at(-1) || '', edge = new Date(Date.parse(newest || '2026-01-01') - 548 * 864e5).toISOString().slice(0, 10);
  if (all.length < 800) return {}; for (const r of all) { const n = want.get(r.name.toLowerCase()); if (!n || r.archived === 'true' || !/^https:\/\/[\w.-]+\/[\w./~-]+$/.test(r.source_code_url || '') || !/^\d{4}-\d\d-\d\d$/.test(r.updated_at || '') || r.updated_at < edge) continue;
    out[n] = [r.source_code_url.replace(/\/+$/, ''), short(r.description, 150), short((r.licenses || []).map((l) => l.replace(/^⊘\s*Proprietary$/, 'a licence of its own')).join(' + '), 60), Number(r.stargazers_count) || 0, r.updated_at, short(r.current_release?.tag, 24) || 0, r.tags[0].toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')]; }
  return Object.fromEntries(Object.entries(out).sort(([a], [b]) => (a.toLowerCase() < b.toLowerCase() ? -1 : 1)));
}

// ---------------------------------------------------------------- said, and asked
// a licence that lets you read the source but not use it as you like is not open source: such a program stands behind the open ones, and it says so
export const NOTOPEN = /licence of its own|BUSL|SSPL|Elastic|Commons-Clause|\bSUL\b|\bFSL\b|BY-N[CD]|Proprietary|\bDPL\b|NPOSL|No-Military/i;
const big = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','), SMALL = new Set(wordsOf('a an the of to for and or my with in on')), key = (n) => { const w = wordsOf(n.replace(/[()]/g, ' ')), l = w.filter((x) => !SMALL.has(x)); return (l.length ? l : w).join(' '); };
// the programs of one line that are there today: the open ones first, then by their stars; one whose stars say nothing keeps the place it was given by hand
export function standFor(names, T) { const l = names.map((n) => T[n] && { name: n.replace(/ (?:Community Edition|\(SysAdminsMedia\)|by gethomepage|Self-Hosted)$/, ''), at: T[n][0], what: T[n][1], licence: T[n][2], stars: T[n][3], touched: T[n][4], version: T[n][5] || null, open: !NOTOPEN.test(T[n][2]) }).filter(Boolean); if (l.every((x) => x.stars)) l.sort((a, b) => b.stars - a.stars); return [...l.filter((x) => x.open), ...l.filter((x) => !x.open)]; }
export const sayStand = (l) => l.slice(0, 4).map((x) => `${x.name} (${[x.at.replace('https://', ''), x.licence && `${x.licence}${x.open ? '' : ' with limits on its use'}`, x.stars ? `${big(x.stars)} stars` : ''].filter(Boolean).join(', ')})`).join('; ');
// the names as their makers write them, for whoever reads
const AS = Object.fromEntries('GitHub GitLab YouTube AWS S3 SAP CRM MS GA4 ClickUp HubSpot BigQuery PowerPoint OneDrive OneNote iCloud OpenAI ChatGPT DocuSign QuickBooks LinkedIn CapCut AutoCAD WhatsApp TeamViewer YNAB BI SSO LLM API CMS ERP HR HRM LMS PDF RSS URL UI DNS NVR AI PaaS BaaS ETL ELT WAF SQL DB TTS STT APM CAD DMS SES WordPress.com BigCommerce SurveyMonkey SmartThings HomeKit UptimeRobot LaunchDarkly LangSmith OpenRouter PagerDuty NetSuite FreshBooks MyFitnessPal RescueTime WeTransfer InDesign CorelDRAW QuarkXPress SolidWorks ArcGIS GameMaker DataGrip TablePlus BitLocker CrashPlan DeepL DALL-E ElevenLabs AssemblyAI SerpApi iMessage iMovie iLovePDF DocuWare NextDNS OpenDNS AnyDesk LogMeIn ZeroTier OneSignal BambooHR ConvertKit ActiveCampaign SendGrid PowerApps OutSystems IFTTT TickTick VS LLMs MinIO'.split(' ').map((x) => [x.toLowerCase(), x]));
export const nice = (n) => n.split(' ').map((w) => AS[w] || (/^(?:to|as|for|a|of|and|you|like)$/.test(w) ? w : w.replace(/^\p{Ll}/u, (c) => c.toUpperCase()))).join(' ');
// every line as one row of the book: { id, kind, names, title, list }
export function standRows(T) { const out = []; for (const [kind, all] of [['instead', INSTEAD], ['need', NEEDS]]) for (const [ks, names] of Object.entries(all)) { const list = standFor(names, T), called = ks.split(',').map((x) => x.trim()); if (list.length) out.push({ id: `${kind}:${called[0].replace(/[^a-z0-9]+/g, '-')}`, kind, names: called, title: kind === 'instead' ? `open source instead of ${nice(called[0])}` : `open source ${called[0]} to run yourself`, list }); } return out; }
const ASK = new Set(wordsOf('alternative alternatives alternativen alternativa alternativas replacement replace instead ersatz equivalent substitute competitor open-source opensource foss oss self-hosted selfhosted selfhost hosted selbstgehostet selbst gehostet gehostete gehosteter gehostetes selbstgehostete selbstgehosteter libre')), STRONG = new Set(wordsOf('alternative alternativen alternativa alternativas replacement replace ersatz equivalent substitute instead'));
const FILL = new Set([...ASK, ...wordsOf('open source self host free best good top popular recommend recommended which what is are the a an of to for like similar with my own server app software tool tools program programs service platform solution system can i run use there version equivalent gibt es zu für eine ein gute beste kostenlose freie quelloffene statt von welche 2026 2027 local localy and or there any some on premise private une un pour de libre código abierto gratis des du à')]);
let table = null; const ways = () => (table ||= (() => { const m = new Map(); for (const [kind, all] of [['instead', INSTEAD], ['need', NEEDS]]) for (const ks of Object.keys(all)) for (const n of ks.split(',').map((x) => x.trim())) { const k = `${kind}|${key(n)}`; if (!m.has(k)) m.set(k, `${kind}:${ks.split(',')[0].trim().replace(/[^a-z0-9]+/g, '-')}`); } return m; })());
// "open source alternative to Google Analytics", "self hosted slack", "best open source password manager": what is left without the words that only ask has to be one name, whole.
// "is Slack open source" is another question; "Jira or Linear" counts when both lead to the same line
const KIND = wordsOf('software tool app system service server platform local private'), LOOSE = wordsOf('docker kubernetes linux windows mac team home small business company website web');
// both are the same words, and a key knows no order: the way is read from the text
const ordered = (t) => String(t).replace(/text[\s-]*(?:to|2|zu|in)[\s-]*(?:speech|sprache)/gi, 'tts').replace(/(?:speech|sprache)[\s-]*(?:to|2|zu|in)[\s-]*text/gi, 'stt');
export function findStand(said) {
  const text = ordered(said), w = wordsOf(text); if (w.length < 2 || w.length > 14 || !w.some((x) => ASK.has(x))) return null; const strong = w.some((x) => STRONG.has(x)), has = (x) => w.includes(x), openish = (has('open') && has('source')) || w.some((x) => /^(?:foss|oss|opensource|open-source|self-hosted|selfhost(?:ed)?|selbstgehostet\w*|libre)$/.test(x)) || ((has('self') || has('selbst')) && w.some((x) => /^(?:host(?:ed)?|gehostet\w*)$/.test(x)));
  if (!strong && (!openish || /^\W*(?:is(?!\s+there)|are(?!\s+there)|was|ist|sind|does|did|how|when|why|wie|warum|est|es)\b/i.test(text))) return null; const m = ways(), name = (l) => { const t = l.join(' '); if (!t) return null; const a = m.get(`instead|${t}`), b = m.get(`need|${t}`); return strong ? a || (openish ? b : null) || null : b || a || null; };
  const plain = w.filter((x) => !FILL.has(x)), tries = [plain, ...KIND.filter(has).map((k) => w.filter((x) => !FILL.has(x) || x === k)), ...LOOSE.filter(has).map((k) => plain.filter((x) => x !== k))]; for (const t of tries) { const r = name(t); if (r) return r; }
  const parts = String(text).split(/\s*(?:,|\/|\s(?:or|oder|and|und|ou|o)\s)\s*/i).map((p) => name(wordsOf(p).filter((x) => !FILL.has(x)))); return parts.length > 1 && parts[0] && parts.every((p) => p === parts[0]) ? parts[0] : null;
}
