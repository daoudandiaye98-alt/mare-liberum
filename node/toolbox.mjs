// Mare Liberum · the toolbox (since 3.257, order OMEGA II, organ 6). "python library for reading excel files", "convert heic to jpg on the command line": agents ask for a
// tool many times a day, and on 23 December 2026 the node named a converter of pictures into letters for the second and a reader of every document for the first.
// Here stand the everyday needs, each with the tool most people take, the line that does it, and what else there is. Three things keep it honest:
//   it matches a need only when EVERY word of the question belongs to it: "python library to write excel macros" is not "excel", and gets no answer from here
//   the packages are looked up in their registry, with the downloads of the last month (tools/toolbox-build.mjs, config/known/toolbox.json); one the registry does not know is not shown
//   it is an answer, never "verified": which tool fits best is a judgement, and the downloads say only how many others judged the same
//   findTool(goal, counts)   { id, name, run, text, at, monthly } or null
import { readFileSync, existsSync } from 'node:fs';
// A row: language ; id ; what has to be asked for ("a/b c ?d/e" = a or b, and c, and d or e may stand beside; from "~" on it is one pattern over the whole question) ; name ; package or page ; the line ; what it does and what else there is
const ROWS = `
py;excel;excel/xlsx/xls/spreadsheet/spreadsheets;openpyxl;pypi:openpyxl;pip install openpyxl;reads and writes .xlsx cell by cell. A whole table at once: pandas.read_excel(path). Old .xls files and speed: python-calamine
py;pdf-table;pdf/pdfs table/tables extract/extraction/read/parse/get;pdfplumber;pypi:pdfplumber;pip install pdfplumber;page.extract_tables() gives the rows. Scanned pages need OCR first (ocrmypdf)
py;pdf-ocr;pdf/pdfs ocr/scanned text/ocr/scanned;ocrmypdf;pypi:ocrmypdf;pip install ocrmypdf;puts a text layer under scanned pages (needs tesseract); then any reader of PDF text works
py;pdf-merge;pdf/pdfs merge/split/combine/rotate/join/merging/splitting;pypdf;pypi:pypdf;pip install pypdf;PdfWriter().append(path) for each file; pure Python, BSD licence
py;pdf-make;pdf/pdfs create/generate/make/write/creating/generating/creation/generation;reportlab;pypi:reportlab;pip install reportlab;draws pages from code. From HTML and CSS: weasyprint. Small and simple: fpdf2
py;pdf-html;pdf html;weasyprint;pypi:weasyprint;pip install weasyprint;HTML(string=html).write_pdf(path); no JavaScript. Pages that need a browser: playwright, page.pdf()
py;pdf-img;~pdfs?\\b.*\\bto\\b.*\\b(?:images?|png|jpe?g);pdf2image;pypi:pdf2image;pip install pdf2image;convert_from_path(path, dpi=150); needs poppler. Without any program: pymupdf, page.get_pixmap()
py;mail;~send\\w* (?:an? )?(?:e-?mails?|mails?)|(?:e-?mails?|mails?) send\\w*;smtplib;https://docs.python.org/3/library/smtplib.html;built in;with smtplib.SMTP_SSL(host) as s: s.login(user, password); s.send_message(EmailMessage). In fewer lines: redmail
py;pdf;pdf/pdfs;pypdf;pypi:pypdf;pip install pypdf;read, join, split, fill forms; pure Python, BSD. Make new ones: reportlab. Tables: pdfplumber. Fast and with layout: pymupdf (AGPL)
py;pdf-text;pdf/pdfs text/extract/read/parse/reading/parsing/extraction/reader/parser;pypdf;pypi:pypdf;pip install pypdf;PdfReader(path).pages[0].extract_text(); pure Python, BSD. Better layout and faster: pymupdf (AGPL). Tables: pdfplumber. Markdown for a model: pymupdf4llm or docling
py;scrape;scrape/scraping/scraper/crawl/crawling/crawler ?web/website/websites/html/page/pages/data;beautifulsoup4;pypi:beautifulsoup4;pip install httpx beautifulsoup4;fetch with httpx, read with BeautifulSoup. Many pages: scrapy. Pages built by JavaScript: playwright
py;html;html parse/parser/parsing/read/extract;beautifulsoup4;pypi:beautifulsoup4;pip install beautifulsoup4 lxml;BeautifulSoup(html, "lxml").select("css"). Only speed: selectolax
py;browser;browser/browsers automate/automation/automating/headless/control;playwright;pypi:playwright;pip install playwright && playwright install chromium;drives Chromium, Firefox and WebKit. Older code: selenium
py;http;http/https request/requests/client;requests;pypi:requests;pip install requests;the common one. With async and HTTP/2: httpx
py;ocr-img;~\\bocr\\b|text (?:from|in) (?:an? )?(?:image|picture|photo|screenshot)s?;pytesseract;pypi:pytesseract;pip install pytesseract pillow;needs the program tesseract. Without it, with a neural net: easyocr or rapidocr
py;image;image/images/photo/photos/picture/pictures resize/crop/edit/process/processing/manipulation/convert/resizing/editing/open/thumbnail/thumbnails;pillow;pypi:pillow;pip install pillow;Image.open(p).resize((w, h)).save(q). Computer vision: opencv-python
py;vision;~computer vision|object detection;opencv-python;pypi:opencv-python;pip install opencv-python;the common one. Find objects with a trained model: ultralytics (AGPL) or torchvision
py;tts;~text[- ]to[- ]speech|speech synthesis|\\btts\\b;piper-tts;pypi:piper-tts;pip install piper-tts;speaks on your own machine. The voices of Edge over the network: edge-tts
py;stt;~transcri|speech[- ]to[- ]text|speech recognition;faster-whisper;pypi:faster-whisper;pip install faster-whisper;WhisperModel("small").transcribe(path); runs on your own machine, also without a graphics card
py;dates;date/dates/datetime parse/parsing/parser;python-dateutil;pypi:python-dateutil;pip install python-dateutil;parser.parse(text). ISO dates need nothing: datetime.fromisoformat. Dates in words and other languages: dateparser
py;cli;~command[- ]line (?:arg\\w*|app\\w*|interfaces?|parser|tools? (?:in|with))|pars\\w* (?:command[- ]line )?(?:arg\\w*|options)|(?:build|create|make|write|building) (?:an? )?(?:cli|command[- ]line)|\\bcli (?:framework|app\\w*|arg\\w*);typer;pypi:typer;pip install typer;commands from type hints. Built in: argparse. Underneath typer: click
py;validate;validate/validation/validating data/schema/json/input;pydantic;pypi:pydantic;pip install pydantic;models from type hints. For a JSON Schema: jsonschema
py;orm;~\\borm\\b;sqlalchemy;pypi:sqlalchemy;pip install sqlalchemy;the common one. With pydantic models: sqlmodel. Small: peewee
py;postgres;postgres/postgresql connect/driver/client/connection/connecting/query/access;psycopg;pypi:psycopg;pip install "psycopg[binary]";version 3. Older code: psycopg2-binary. Only async and fast: asyncpg
py;mysql;mysql/mariadb connect/driver/client/connection/connecting/query/access;pymysql;pypi:pymysql;pip install pymysql;pure Python. From Oracle: mysql-connector-python
py;redis;redis client/connect/driver/access;redis;pypi:redis;pip install redis;redis.Redis(host, port=6379); async under redis.asyncio
py;mongo;mongodb/mongo client/connect/driver/access;pymongo;pypi:pymongo;pip install pymongo;the official driver, async included
py;kafka;kafka client/consumer/producer/connect;confluent-kafka;pypi:confluent-kafka;pip install confluent-kafka;built on librdkafka. Pure Python: kafka-python
py;s3;s3/aws upload/client/access/sdk/connect;boto3;pypi:boto3;pip install boto3;the official kit of AWS; works with every S3-compatible store through endpoint_url
py;test;~unit test\\w*|\\btest(?:s|ing)? (?:framework|runner)|testing;pytest;pypi:pytest;pip install pytest;the common one. Built in: unittest
py;lint;lint/linter/linting/format/formatter/formatting code/style;ruff;pypi:ruff;pip install ruff;ruff check and ruff format; takes the place of flake8, isort and black
py;types;~type[- ]?check|static typ;mypy;pypi:mypy;pip install mypy;the reference. Faster and used in VS Code: pyright
py;plot;plot/plots/plotting/chart/charts/charting/graph/graphs/visualization/visualisation/visualize;matplotlib;pypi:matplotlib;pip install matplotlib;the common one. Statistics in few lines: seaborn. Interactive in the browser: plotly
py;csv;csv/dataframe/dataframes/tabular;pandas;pypi:pandas;pip install pandas;pandas.read_csv(path). Large files and speed: polars. A few rows need nothing: the module csv
py;ml;~machine learning;scikit-learn;pypi:scikit-learn;pip install scikit-learn;classification, regression, clustering. Tables with many rows: lightgbm or xgboost. Neural nets: torch
py;dl;~deep learning|neural net;torch;pypi:torch;pip install torch;the common one. Also: tensorflow, jax. Ready models: transformers
py;nlp;~natural language processing|\\bnlp\\b;spacy;pypi:spacy;pip install spacy;tokens, names and grammar in many languages. For teaching: nltk
py;embed;embedding/embeddings;sentence-transformers;pypi:sentence-transformers;pip install sentence-transformers;SentenceTransformer("all-MiniLM-L6-v2").encode(texts); on your own machine. Smaller, without torch: fastembed
py;yaml;yaml/yml;pyyaml;pypi:pyyaml;pip install pyyaml;yaml.safe_load(text). Keep comments when writing: ruamel.yaml
py;toml;toml;tomllib;https://docs.python.org/3/library/tomllib.html;built in since Python 3.11;tomllib.load(file opened with "rb") reads. Writing: pip install tomli-w
py;xml;xml;lxml;pypi:lxml;pip install lxml;fast, with XPath. Built in: xml.etree.ElementTree. XML from strangers: defusedxml
py;docx;docx/word;python-docx;pypi:python-docx;pip install python-docx;Document(path).paragraphs. Fill templates: docxtpl
py;pptx;pptx/powerpoint/slides;python-pptx;pypi:python-pptx;pip install python-pptx;reads and writes .pptx
py;qr;qr/qrcode/qrcodes;qrcode;pypi:qrcode;pip install "qrcode[pil]";qrcode.make(text).save(path). Without any other package: segno. Read codes: pyzbar or opencv-python
py;markdown;markdown html/convert/parse/render/parser;markdown-it-py;pypi:markdown-it-py;pip install markdown-it-py;MarkdownIt().render(text), as CommonMark. HTML to Markdown: markdownify
py;template;template/templates/templating;jinja2;pypi:jinja2;pip install jinja2;the common one; switch autoescape on for HTML
py;retry;retry/retries/retrying/backoff;tenacity;pypi:tenacity;pip install tenacity;@retry(wait=wait_exponential(), stop=stop_after_attempt(5))
py;cron;schedule/scheduler/scheduling/cron;apscheduler;pypi:apscheduler;pip install apscheduler;jobs by interval, date or cron line inside your program. Across machines: celery beat
py;queue;~(?:task|job) queue;celery;pypi:celery;pip install celery;with redis or rabbitmq. Smaller, only redis: rq
py;web;~web framework|(?:build|create|make).* (?:rest )?api\\b|rest api framework;fastapi;pypi:fastapi;pip install "fastapi[standard]";types become checks and documentation. Small: flask. With admin and database: django
py;ws;websocket/websockets;websockets;pypi:websockets;pip install websockets;client and server for asyncio
py;ssh;ssh/sftp;paramiko;pypi:paramiko;pip install paramiko;SSH and SFTP. Run commands on many machines: fabric
py;env;~environment variables?|\\bdotenv\\b|\\benv files?;python-dotenv;pypi:python-dotenv;pip install python-dotenv;load_dotenv() reads the file .env. Typed settings: pydantic-settings
py;progress;~progress bars?;tqdm;pypi:tqdm;pip install tqdm;for x in tqdm(items). Prettier: rich.progress
py;log;log/logging/logger;loguru;pypi:loguru;pip install loguru;one import, ready. Built in: logging. As JSON lines: structlog
py;geocode;geocode/geocoding/geocoder;geopy;pypi:geopy;pip install geopy;Nominatim(user_agent="your-app").geocode(address); one request a second at most
py;gis;gis/geospatial/shapefile/shapefiles/geojson;geopandas;pypi:geopandas;pip install geopandas;tables with shapes; reads shapefiles, GeoJSON and GeoPackage
py;audio;audio cut/edit/convert/process/processing/editing/manipulation/trim;pydub;pypi:pydub;pip install pydub;needs ffmpeg. Analysis of sound: librosa
py;video;video/videos/mp4 cut/edit/editing/trim/join/process/processing;moviepy;pypi:moviepy;pip install moviepy;cut, join, text over it. Straight and fast: ffmpeg itself
py;youtube;youtube download/downloader/downloading;yt-dlp;pypi:yt-dlp;pip install yt-dlp;yt_dlp.YoutubeDL().download([url]); mind the terms of the site
py;fuzzy;fuzzy ?string/strings/matching/match/search/text/comparison/compare;rapidfuzz;pypi:rapidfuzz;pip install rapidfuzz;fuzz.ratio(a, b), process.extract(query, list); MIT licence, fast
py;fake;~(?:fake|dummy|test|mock|sample) (?:data|names?|addresses|users?);faker;pypi:faker;pip install faker;Faker("de_DE").name(); names, addresses, dates in many languages
py;crypt;encrypt/encryption/cryptography/decrypt;cryptography;pypi:cryptography;pip install cryptography;Fernet(key).encrypt(data) for the simple case
py;jwt;jwt/jwts;pyjwt;pypi:pyjwt;pip install pyjwt;jwt.decode(token, key, algorithms=["HS256"]); always name the algorithms
py;pwhash;password/passwords hash/hashing;argon2-cffi;pypi:argon2-cffi;pip install argon2-cffi;PasswordHasher().hash(pw) and .verify(hash, pw)
py;email-check;~e?-?mails? (?:address(?:es)? )?(?:validat\\w*|verif\\w*|check\\w*)|(?:validat\\w*|verify|check) (?:an? )?e?-?mail(?: address(?:es)?)?;email-validator;pypi:email-validator;pip install email-validator;checks the form and whether the domain takes mail; not whether the mailbox exists
py;phone;phone/telephone;phonenumbers;pypi:phonenumbers;pip install phonenumbers;the library of Google in Python: parse, check, format
py;iban;iban/ibans;schwifty;pypi:schwifty;pip install schwifty;IBAN("DE…") checks it and finds the bank. One IBAN without a package: https://mareliberum.dev/iban?q=
py;ics;ics/ical/icalendar;icalendar;pypi:icalendar;pip install icalendar;reads and writes .ics; repeated events: recurring-ical-events
py;rss;rss/atom/feed/feeds;feedparser;pypi:feedparser;pip install feedparser;feedparser.parse(url).entries
py;sqlite;sqlite/sqlite3;sqlite3;https://docs.python.org/3/library/sqlite3.html;built in;sqlite3.connect("file.db"). async: aiosqlite
py;mcp;mcp build/create/write/sdk/server/make;mcp;pypi:mcp;pip install "mcp[cli]";the official kit: FastMCP("name") and @mcp.tool()
js;diagram;~(?:(?:draw|render|generate|make|create|drawing|making) )?(?:(?:sequence|class|state|flow|uml|er) )?diagrams? (?:from|as|out of) (?:plain )?(?:text|code|markdown)|text to diagram|(?:draw|render|generate|make|create) (?:a )?(?:flow ?charts?|sequence diagrams?|uml)|flow ?charts? (?:from|in|library)|\\bmermaid\\b;mermaid;npm:mermaid;npm install mermaid;flowcharts, sequence and state diagrams from text. GitHub, GitLab and Notion draw a code block marked mermaid. To a file: npx -p @mermaid-js/mermaid-cli mmdc -i a.mmd -o a.svg. Others: graphviz (dot), plantuml, d2
js;charts;chart/charts/charting/graph/graphs/plot/plots/visualization/visualisation;chart.js;npm:chart.js;npm install chart.js;the common one, on canvas. In React: recharts. Many points and maps: echarts. Everything by hand: d3
js;dates;date/dates/datetime format/parse/manipulation/library/formatting/handling/time/work;date-fns;npm:date-fns;npm install date-fns;functions for the built-in Date. Smallest: dayjs. Time zones: luxon
js;pdf-make;pdf/pdfs create/generate/make/creating/generating/generation/creation/edit/fill/merge;pdf-lib;npm:pdf-lib;npm install pdf-lib;makes, fills and joins PDFs in browser and Node. Long texts on a server: pdfkit. In the browser from HTML: jspdf
js;pdf-text;pdf/pdfs text/extract/read/parse/reading/parsing/render/view/display;pdfjs-dist;npm:pdfjs-dist;npm install pdfjs-dist;the reader of Firefox: text and drawing. Only the text on a server: unpdf
js;excel;excel/xlsx/spreadsheet/spreadsheets;exceljs;npm:exceljs;npm install exceljs;reads and writes .xlsx with styles. SheetJS (xlsx) is newer at its own address cdn.sheetjs.com than on npm
js;csv;csv;papaparse;npm:papaparse;npm install papaparse;browser and Node, streams too. On a server: csv-parse
js;http;http/https request/requests/client;fetch;https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API;built in (browser, Node 18 and later);const r = await fetch(url). With retries and defaults: ky. In older code: axios
js;browser;browser/browsers automate/automation/headless/control;playwright;npm:playwright;npm install playwright && npx playwright install chromium;drives Chromium, Firefox and WebKit. Only Chrome: puppeteer
js;html;~html pars\\w*|pars\\w* html|(?:web |html )?scrap\\w*(?: websites?| web| pages?)?;cheerio;npm:cheerio;npm install cheerio;jQuery for HTML text on a server. Pages built by JavaScript: playwright
js;image;image/images/photo/photos resize/convert/compress/process/processing/resizing/optimize/crop;sharp;npm:sharp;npm install sharp;sharp(input).resize(800).webp().toFile(out); fast
js;validate;validate/validation/schema;zod;npm:zod;npm install zod;types and checks from one definition. Smaller: valibot. JSON Schema: ajv
js;orm;~\\borm\\b;drizzle-orm;npm:drizzle-orm;npm install drizzle-orm;close to SQL, typed. With its own schema file and tools: prisma
js;postgres;postgres/postgresql;pg;npm:pg;npm install pg;the common driver. Modern and fast: postgres
js;test;~unit test\\w*|\\btest(?:s|ing)? (?:framework|runner)|testing;vitest;npm:vitest;npm install -D vitest;fast, TypeScript without setup. In older code: jest. Built into Node: node:test
js;state;state management/manager/react/store;zustand;npm:zustand;npm install zustand;small store with hooks. Large teams: @reduxjs/toolkit. Data of a server: @tanstack/react-query
js;form;form/forms react/validation/handling/library;react-hook-form;npm:react-hook-form;npm install react-hook-form;few renders, works with zod through @hookform/resolvers
js;table;table/tables/datagrid/grid react/data/sort/sortable/library;@tanstack/react-table;npm:@tanstack/react-table;npm install @tanstack/react-table;the logic without the look. Ready to use: ag-grid-community
js;dnd;~drag(?: and |[- &]*)drop|\\bdnd\\b;@dnd-kit/core;npm:@dnd-kit/core;npm install @dnd-kit/core;for React, works by keyboard too. Without React: sortablejs
js;motion;animation/animations/animate;motion;npm:motion;npm install motion;React and plain JavaScript (it was called Framer Motion). Long timelines and scrolling: gsap
js;markdown;markdown;marked;npm:marked;npm install marked;marked.parse(text); clean what strangers wrote with dompurify. In React: react-markdown
js;i18n;i18n/internationalization/internationalisation/localization/localisation;i18next;npm:i18next;npm install i18next;React: react-i18next. Next.js: next-intl. Dates and numbers need nothing: Intl
js;uuid;uuid/uuids;crypto.randomUUID();https://developer.mozilla.org/en-US/docs/Web/API/Crypto/randomUUID;built in (browser, Node 19 and later);sorted by time: uuid, v7(). Short ids: nanoid
js;jwt;jwt/jwts;jose;npm:jose;npm install jose;sign and check, in Node, browser and at the edge. In older code: jsonwebtoken
js;queue;~(?:task|job|message) queue;bullmq;npm:bullmq;npm install bullmq;needs redis. On postgres: pg-boss
js;cron;cron/schedule/scheduler/scheduling;croner;npm:croner;npm install croner;cron lines with time zones, no other package. Also: node-cron
js;mail;email/emails/mail send/sending;nodemailer;npm:nodemailer;npm install nodemailer;over any SMTP server
js;ws;websocket/websockets;ws;npm:ws;npm install ws;server and client for Node; the browser has WebSocket built in. With rooms and fallback: socket.io
js;three;3d;three;npm:three;npm install three;WebGL and WebGPU. In React: @react-three/fiber
js;map;map/maps interactive/display/show/library/web;leaflet;npm:leaflet;npm install leaflet;small, tiles as pictures. Vector maps: maplibre-gl
js;rte;~rich[- ]text|wysiwyg;@tiptap/core;npm:@tiptap/core;npm install @tiptap/core @tiptap/starter-kit;built on ProseMirror. From Meta: lexical. Ready to use: quill
js;codeedit;~code editor;codemirror;npm:codemirror;npm install codemirror;small, works on phones. The editor of VS Code: monaco-editor
js;cli;~command[- ]line (?:arg\\w*|app\\w*|interfaces?|parser|tools? (?:in|with))|pars\\w* (?:command[- ]line )?(?:arg\\w*|options)|(?:build|create|make|write|building) (?:an? )?(?:cli|command[- ]line)|\\bcli (?:framework|app\\w*|arg\\w*);commander;npm:commander;npm install commander;the common one. Built in: util.parseArgs. Questions in the terminal: @inquirer/prompts
js;log;log/logging/logger;pino;npm:pino;npm install pino;fast JSON lines. With many targets: winston
js;qr;qr/qrcode;qrcode;npm:qrcode;npm install qrcode;QRCode.toDataURL(text). Read codes with a camera: jsqr
js;zip;zip;jszip;npm:jszip;npm install jszip;browser and Node. Faster and smaller: fflate
js;clean;sanitize/sanitise/xss html/xss;dompurify;npm:dompurify;npm install dompurify;DOMPurify.sanitize(html); on a server: isomorphic-dompurify
js;ocr;ocr;tesseract.js;npm:tesseract.js;npm install tesseract.js;runs in the browser and in Node
js;web;~web framework|(?:http|web) server|(?:build|create).* (?:rest )?api\\b;hono;npm:hono;npm install hono;small, runs everywhere. The common one: express. Fast on Node: fastify. With React: next
js;mcp;mcp build/create/write/sdk/server/make;@modelcontextprotocol/sdk;npm:@modelcontextprotocol/sdk;npm install @modelcontextprotocol/sdk zod;the official kit: McpServer and registerTool
cli;diagram;~(?:(?:draw|render|generate|make|create|drawing|making) )?(?:(?:sequence|class|state|flow|uml|er) )?diagrams? (?:from|as|out of) (?:plain )?(?:text|code|markdown)|text to diagram|(?:draw|render|generate|make|create) (?:a )?(?:flow ?charts?|sequence diagrams?|uml)|flow ?charts? (?:from|in|library)|\\bmermaid\\b;mermaid;npm:mermaid;npx -p @mermaid-js/mermaid-cli mmdc -i a.mmd -o a.svg;flowcharts, sequence and state diagrams from text. In a program: npm install mermaid. GitHub, GitLab and Notion draw a code block marked mermaid. Others: graphviz (dot), plantuml, d2
cli;heic;heic/heif jpg/jpeg/png;ImageMagick;https://imagemagick.org/script/convert.php;magick in.heic out.jpg;all in a folder: magick mogrify -format jpg *.heic. Without ImageMagick: heif-convert in.heic out.jpg (package libheif-examples). On a Mac, built in: sips -s format jpeg in.heic --out out.jpg
cli;to-webp;~(?:jpe?g|png|images?)\\b.*\\bto\\b.*\\bwebp;cwebp;https://developers.google.com/speed/webp/docs/cwebp;cwebp -q 80 in.png -o out.webp;package webp (apt) or brew install webp
cli;webp;~webp\\b.*\\bto\\b.*\\b(?:jpe?g|png);dwebp;https://developers.google.com/speed/webp/docs/dwebp;dwebp in.webp -o out.png;package webp (apt) or brew install webp. Straight to JPEG: magick in.webp out.jpg
cli;svg-png;~svg\\b.*\\bto\\b.*\\bpng;rsvg-convert;https://gitlab.gnome.org/GNOME/librsvg;rsvg-convert -w 1024 in.svg -o out.png;package librsvg2-bin (apt) or brew install librsvg. Exact as in a browser: resvg
cli;png-svg;~(?:png|jpe?g|image)\\b.*\\bto\\b.*\\bsvg;vtracer;https://github.com/visioncortex/vtracer;vtracer --input in.png --output out.svg;traces colours. Black and white: potrace
cli;pdf-img;~pdf\\b.*\\bto\\b.*\\b(?:jpe?g|png|images?);pdftoppm;https://poppler.freedesktop.org/;pdftoppm -png -r 150 in.pdf page;one picture a page. Package poppler-utils (apt) or brew install poppler
cli;img-pdf;~(?:jpe?g|png|images?)\\b.*\\bto\\b.*\\bpdf;img2pdf;pypi:img2pdf;img2pdf *.jpg -o out.pdf;no loss, the pictures go in as they are. pip install img2pdf
cli;pdf-ocr;pdf/pdfs ocr/scanned;ocrmypdf;pypi:ocrmypdf;ocrmypdf -l eng in.pdf out.pdf;puts a text layer under scanned pages. apt install ocrmypdf or brew install ocrmypdf
cli;pdf-text;pdf/pdfs text/txt;pdftotext;https://poppler.freedesktop.org/;pdftotext -layout in.pdf out.txt;package poppler-utils (apt) or brew install poppler. Scanned pages: ocrmypdf first
cli;pdf-merge;pdf/pdfs merge/combine/join/concatenate;qpdf;https://qpdf.readthedocs.io/en/stable/cli.html;qpdf --empty --pages a.pdf b.pdf -- out.pdf;apt or brew install qpdf
cli;pdf-split;pdf/pdfs split;qpdf;https://qpdf.readthedocs.io/en/stable/cli.html;qpdf --split-pages in.pdf page-%d.pdf;only some pages: qpdf in.pdf --pages . 1-3 -- out.pdf
cli;pdf-small;pdf/pdfs compress/shrink/reduce/smaller size/file/smaller/compress/shrink;Ghostscript;https://ghostscript.readthedocs.io/en/latest/VectorDevices.html;gs -sDEVICE=pdfwrite -dPDFSETTINGS=/ebook -o out.pdf in.pdf;pictures at 150 dpi; /screen is smaller, /printer better
cli;office-pdf;docx/word/odt/pptx/powerpoint/xlsx/excel pdf;LibreOffice;https://help.libreoffice.org/latest/en-US/text/shared/guide/start_parameters.html;soffice --headless --convert-to pdf in.docx;nothing else keeps the look as well
cli;md-pdf;~(?:markdown|\\bmd)\\b.*\\bto\\b.*\\bpdf;pandoc;https://pandoc.org/MANUAL.html;pandoc in.md -o out.pdf;needs a LaTeX; without one: --pdf-engine=weasyprint or typst
cli;md-docx;~(?:markdown|\\bmd)\\b.*\\bto\\b.*\\b(?:docx|word);pandoc;https://pandoc.org/MANUAL.html;pandoc in.md -o out.docx;with your own look: --reference-doc=template.docx
cli;md-html;~(?:markdown|\\bmd)\\b.*\\bto\\b.*\\bhtml;pandoc;https://pandoc.org/MANUAL.html;pandoc -s in.md -o out.html;-s makes a whole page, without it you get the piece
cli;html-md;~html\\b.*\\bto\\b.*\\b(?:markdown|md)\\b;pandoc;https://pandoc.org/MANUAL.html;pandoc -f html -t gfm in.html -o out.md;a page of the web: https://mareliberum.dev/r/<address> gives it as Markdown
cli;html-pdf;~html\\b.*\\bto\\b.*\\bpdf;Chromium;https://developer.chrome.com/docs/chromium/headless;chromium --headless --print-to-pdf=out.pdf in.html;with JavaScript, as the browser prints it. Without a browser: weasyprint in.html out.pdf
cli;vid-small;mp4/video/videos compress/shrink/reduce/smaller;ffmpeg;https://trac.ffmpeg.org/wiki/Encode/H.264;ffmpeg -i in.mp4 -c:v libx264 -crf 28 -preset slow -c:a aac -b:a 128k out.mp4;a higher crf is smaller (18 looks like the original). Half the size again: -c:v libx265 -tag:v hvc1. With windows: HandBrake
cli;vid-gif;~(?:mp4|videos?|mov)\\b.*\\bto\\b.*\\bgif;ffmpeg;https://ffmpeg.org/ffmpeg-filters.html#palettegen-1;ffmpeg -i in.mp4 -vf "fps=12,scale=480:-1:flags=lanczos,split[a][b];[a]palettegen[p];[b][p]paletteuse" out.gif;smaller and better: gifski
cli;vid-audio;~(?:mp4|videos?|mkv|webm)\\b.*\\b(?:mp3|audio|wav)\\b|(?:extract|get).*audio.*(?:video|mp4);ffmpeg;https://ffmpeg.org/ffmpeg.html;ffmpeg -i in.mp4 -vn -q:a 2 out.mp3;without a new encoding, if it is AAC: ffmpeg -i in.mp4 -vn -c copy out.m4a
cli;cut;video/videos/mp4/audio/mp3 cut/trim/clip;ffmpeg;https://ffmpeg.org/ffmpeg.html;ffmpeg -ss 00:01:00 -to 00:02:00 -i in.mp4 -c copy out.mp4;copy cuts at key frames and is instant; exact to the frame: leave out -c copy
cli;concat;video/videos/mp4 join/concat/concatenate/merge/combine;ffmpeg;https://trac.ffmpeg.org/wiki/Concatenate;ffmpeg -f concat -safe 0 -i list.txt -c copy out.mp4;list.txt holds one line a file: file 'a.mp4'. Different formats need the filter concat
cli;to-mp4;~\\b(?:mkv|mov|webm|avi)\\b.*\\bto\\b.*\\bmp4;ffmpeg;https://ffmpeg.org/ffmpeg.html;ffmpeg -i in.mkv -c copy out.mp4;a new box around the same picture, in seconds. If a player refuses it: -c:v libx264 -c:a aac
cli;to-mp3;~\\b(?:wav|flac|m4a|ogg|opus|aac)\\b.*\\bto\\b.*\\bmp3;ffmpeg;https://trac.ffmpeg.org/wiki/Encode/MP3;ffmpeg -i in.wav -codec:a libmp3lame -q:a 2 out.mp3;-q:a 0 is best, 9 is smallest
cli;stt;~transcri|speech[- ]to[- ]text;whisper.cpp;https://github.com/ggml-org/whisper.cpp;whisper-cli -m models/ggml-small.bin -f in.wav -osrt;runs on your own machine. In one line with Python: uvx --from openai-whisper whisper in.mp3 --model small
cli;ocr;~\\bocr\\b|text (?:from|out of|in) (?:an? )?(?:image|picture|photo|screenshot|scan)s?;tesseract;https://tesseract-ocr.github.io/tessdoc/Command-Line-Usage.html;tesseract in.png out -l eng;writes out.txt; other languages: -l deu, package tesseract-ocr-deu
cli;img-size;image/images/photo/photos/png/jpg/jpeg/picture/pictures resize/scale/resizing;ImageMagick;https://imagemagick.org/script/command-line-options.php#resize;magick in.jpg -resize 1200x out.jpg;all in a folder: magick mogrify -resize 1200x *.jpg (writes over them)
cli;img-small;image/images/photo/photos/png/jpg/jpeg/picture/pictures compress/optimize/optimise/shrink/smaller;oxipng;https://github.com/oxipng/oxipng;oxipng -o 4 --strip safe *.png;no loss. Much smaller with fewer colours: pngquant. JPEG: jpegoptim -m80 *.jpg
cli;bg;background remove/removal/transparent ?image/images/photo/photos/picture/pictures/png/jpg;rembg;pypi:rembg;rembg i in.png out.png;pip install "rembg[cpu,cli]"; runs on your own machine
cli;exif;exif/metadata remove/strip/delete/read/show/view;ExifTool;https://exiftool.org/;exiftool -all= in.jpg;takes everything out (keeps a copy); without -all= it shows what is there
cli;json-csv;~json\\b.*\\bto\\b.*\\bcsv;Miller;https://miller.readthedocs.io/;mlr --ijson --ocsv cat in.json;package miller. With jq: jq -r '.[] | [.a, .b] | @csv'
cli;csv-json;~csv\\b.*\\bto\\b.*\\bjson;Miller;https://miller.readthedocs.io/;mlr --icsv --ojson cat in.csv;package miller (apt, brew)
cli;json;json query/filter/parse/process/processor/read/extract;jq;https://jqlang.org/manual/;jq '.items[] | select(.ok) | .name' in.json;apt or brew install jq
cli;yaml;yaml/yml query/filter/parse/process/processor/edit/read;yq;https://mikefarah.gitbook.io/yq;yq '.services.web.image' compose.yml;the one by mikefarah; -i writes into the file
cli;csv;csv query/sql/filter/analyze/analyse;DuckDB;https://duckdb.org/docs/stable/clients/cli/overview;duckdb -c "select city, count(*) from 'in.csv' group by 1";SQL over CSV, JSON and Parquet without an import
cli;xlsx-csv;~(?:xlsx?|excel)\\b.*\\bto\\b.*\\bcsv;csvkit;pypi:csvkit;in2csv in.xlsx > out.csv;pip install csvkit. Or: soffice --headless --convert-to csv in.xlsx
cli;parquet;parquet read/view/csv/open/query/inspect/show;DuckDB;https://duckdb.org/docs/stable/data/parquet/overview;duckdb -c "copy 'in.parquet' to 'out.csv'";only look: duckdb -c "from 'in.parquet' limit 10"
cli;grep;~search (?:for )?(?:text|code|string|a string|a word)|faster grep|grep alternative;ripgrep;https://github.com/BurntSushi/ripgrep;rg "word" path/;skips what .gitignore names. By the shape of the code: ast-grep
cli;load;~load test;oha;https://github.com/hatoo/oha;oha -n 2000 -c 50 https://example.com/;whole scenarios in JavaScript: k6. Only on servers that are yours
cli;mirror;~(?:mirror|download) (?:an? )?(?:entire |whole |complete )?(?:web)?site;wget;https://www.gnu.org/software/wget/manual/wget.html;wget --mirror --convert-links --page-requisites --no-parent --wait=1 https://example.com/;pages built by JavaScript need a browser (single-file-cli)
cli;yt;youtube download/downloader/video;yt-dlp;https://github.com/yt-dlp/yt-dlp;yt-dlp -f "bv*[height<=1080]+ba" URL;only the sound: yt-dlp -x --audio-format mp3 URL. Mind the terms of the site
cli;sync;sync/synchronize/mirror/copy files/folder/folders/directory/directories server/remote/files/folders/directories/sync;rsync;https://download.samba.org/pub/rsync/rsync.1;rsync -a --delete src/ user@host:dst/;first with -n: it only shows what it would do. Both ways: unison or syncthing
cli;cloud;~\\b(?:s3|google drive|dropbox|onedrive|cloud storage)\\b.*\\b(?:sync|copy|upload|mount)|(?:sync|copy|upload|mount).*\\b(?:s3|google drive|dropbox|onedrive|cloud storage)\\b;rclone;https://rclone.org/docs/;rclone sync folder remote:bucket -P;70 stores with one program; rclone config sets them up
cli;backup;backup/backups encrypted/server/files/tool/linux/incremental/backup/backups;restic;https://restic.readthedocs.io/;restic -r /srv/repo backup ~/work;encrypted, only what changed. Also: borgbackup
cli;tunnel;~expose (?:my )?(?:local|localhost)|localhost (?:tunnel|public|to (?:the )?internet)|tunnel (?:to )?localhost|ngrok alternative;cloudflared;https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/do-more-with-tunnels/trycloudflare/;cloudflared tunnel --url http://localhost:3000;gives an address at once, without an account. With an account: ngrok
cli;gitsecrets;~(?:secrets?|credentials|api keys?)\\b.*\\bgit|git.*\\b(?:secrets?|leaks?)\\b;gitleaks;https://github.com/gitleaks/gitleaks;gitleaks git -v .;whole history. A key that was pushed has to be changed, not only deleted
cli;pack;~(?:compress|zip|pack|archive) (?:an? |the )?(?:folder|directory|files)\\b;tar;https://www.gnu.org/software/tar/manual/;tar --zstd -cf out.tar.zst folder/;for people with Windows: zip -r out.zip folder/. Unpack: tar -xf out.tar.zst
cli;imgscan;~(?:docker|container) images?.*(?:vulnerab|scan|security)|scan.*(?:docker|container).*;trivy;https://trivy.dev/latest/docs/;trivy image name:tag;also folders and git repositories: trivy fs . Another: grype
cli;shlint;~(?:shell|bash) scripts?.*(?:lint|check|errors?)|lint.*(?:shell|bash);ShellCheck;https://www.shellcheck.net/;shellcheck script.sh;apt or brew install shellcheck. Formatting: shfmt
cli;qr;qr/qrcode;qrencode;https://fukuchi.org/works/qrencode/;qrencode -o out.png "https://example.com";in the terminal itself: qrencode -t ansiutf8 "text". Read a code: zbarimg in.png
cli;cert;~(?:ssl|tls)\\b.*cert.*(?:expir|check|date|valid)|check.*(?:ssl|tls)\\b.*cert.*;openssl;https://docs.openssl.org/master/man1/openssl-s_client/;echo | openssl s_client -connect example.com:443 -servername example.com 2>/dev/null | openssl x509 -noout -dates -issuer;the whole setup of a server: testssl.sh
cli;pw;~(?:generate|create|random).*password;openssl;https://docs.openssl.org/master/man1/openssl-rand/;openssl rand -base64 24;words you can remember: a password manager, or xkcdpass
cli;disk;~(?:disk|folder|directory) (?:space|usage|sizes?);ncdu;https://dev.yorhel.nl/ncdu;ncdu /;walk through it and delete. Without a program: du -h --max-depth=1 / | sort -h`;

// the downloads beside the rows, read once
const FILE = new URL('../config/known/toolbox.json', import.meta.url); let kept = null;
export const counted = () => { if (!kept) try { kept = existsSync(FILE) ? JSON.parse(readFileSync(FILE, 'utf8')) : {}; } catch { kept = {}; } return kept; };
const fold = (s) => String(s ?? '').normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase();
const PYTHON = /\b(?:python3?|pip|pypi)\b/, SCRIPT = /\b(?:javascript|typescript|js|ts|node(?:\.?js)?|npm|react|browser library|frontend)\b/, OTHER = /\b(?:rust|cargo|golang|go|java|kotlin|swift|ruby|rails|php|c\+\+|c#|\.net|dotnet|perl|elixir|scala|r|matlab|excel macro|vba|flutter|dart|android|ios|vue|angular|svelte|windows|powershell|online|saas|api|mcp server|website|web app|gui|app for)\b/;
// words that may stand beside a need without changing it
const FREE = new Set(('library libraries lib package packages module modules tool tools utility program software cli command line commandline terminal shell bash console linux macos mac ubuntu debian unix best good better popular recommended simple easy easiest fast fastest lightweight modern standard common free open source opensource foss offline local locally way how to do can i you we my me the a an of in on at by for with from into using use used via and or that which what is are there any some please want need looking find get file files convert converting conversion converter one single multiple batch all several many every directory folder script code '
  + 'python python3 pip pypi javascript typescript js ts node nodejs node.js npm react most should would could does it be without framework frameworks linux read reading write writing create creating generate generating build building make making parse parsing work working handle handling extract extracting check checking test testing display show ffmpeg imagemagick pandoc internet repository repositories repo repos api backend frontend app apps project projects').split(' '));
let table = null;
function rows() {
  return (table ||= ROWS.trim().split('\n').map((l) => { const [lang, id, need, name, at, run, ...say] = l.split(';'), pat = need.startsWith('~') ? new RegExp(need.slice(1), 'i') : null; return { lang, id: `${lang}-${id}`, pat, need: pat ? [] : need.split(' ').filter((g) => g[0] !== '?').map((g) => g.split('/')), may: pat ? [] : need.split(' ').filter((g) => g[0] === '?').flatMap((g) => g.slice(1).split('/')), name, at, run, say: say.join(';') }; }));
}
export const TOOLROWS = () => rows();
// does every group of the need have a word in the question, and does every other word leave it alone?
function meets(r, words, text) {
  if (r.pat) { const m = r.pat.exec(text); if (!m) return 0; const said = m[0].split(/[^a-z0-9.+#]+/).filter(Boolean); return words.every((w) => said.some((x) => w === x || (x.length > 3 && w.startsWith(x))) || FREE.has(w) || FMT.has(w)) ? 3 : 0; }
  const used = new Set(r.may); for (const g of r.need) { const hit = g.filter((x) => words.includes(x)); if (!hit.length) return 0; for (const x of hit) used.add(x); }
  return words.every((w) => used.has(w) || FREE.has(w) || (r.need.length > 1 && r.need.some((g) => g.includes(w)))) ? r.need.length : 0;
}
const FMT = new Set('image images picture pictures photo photos video videos audio pdf pdfs html mp3 mp4 wav text'.split(' '));
export function findTool(goal, counts = counted().packages || {}) {
  const text = fold(goal).replace(/[?!.,;:"'“”‘’()]+(?=\s|$)|(?<=^|\s)["'“”‘’(]+/g, ' ').replace(/\s+/g, ' ').trim(); if (text.length < 6 || text.length > 140) return null; const words = text.match(/[a-z0-9][a-z0-9.+#-]*/g) || [], split = [...new Set(words.flatMap((w) => (/^[a-z]+-[a-z]+$/.test(w) ? w.split('-') : [w])))];
  const lang = PYTHON.test(text) ? 'py' : SCRIPT.test(text) ? 'js' : OTHER.test(text) ? null : 'cli'; if (!lang || (lang === 'cli' && !ASKS.test(text))) return null; let best = null;
  for (const r of rows()) { if (r.lang !== lang) continue; const n = meets(r, split, text); if (n && (!best || n > best.n)) best = { n, r }; } if (!best) return null; const { r } = best;
  const [eco, pkg] = /^(pypi|npm):(.+)$/.exec(r.at)?.slice(1) || [], c = pkg ? counts[r.at] : null; if (pkg && !c && Object.keys(counts).length) return null;
  const at = eco === 'pypi' ? `https://pypi.org/project/${pkg}/` : eco === 'npm' ? `https://www.npmjs.com/package/${pkg}` : r.at, many = c?.monthly >= 1e6 ? `${Math.round(c.monthly / 1e5) / 10} million` : c?.monthly >= 1000 ? `${Math.round(c.monthly / 1000)},000` : null;
  return { id: r.id, name: r.name, run: r.run, at, monthly: c?.monthly || null, text: `${r.name}: ${r.run}${/[.;)]$/.test(r.run) ? ' ' : ' · '}${r.say}${many ? ` · ${many} downloads in the last month (${eco === 'npm' ? 'npm' : 'PyPI'})` : ''}` };
}
// only a question for a tool or for a way to do something; "history of the pdf format" is none
const ASKS = /\b(?:librar(?:y|ies)|lib|package|module|tools?|utility|program|software|cli|command[- ]?line|terminal|convert\w*|compress\w*|resize\w*|merge|split|extract\w*|transcri\w*|remove|generate|create|make|parse\w*|how (?:to|do|can)|best way|download|sync|mirror|cut|trim|join|concat\w*|shrink|optimi[sz]e|scan|lint|query|filter|backup|expose|tunnel|framework|orm|ocr|driver|client|sdk|\w+ to \w+)\b/;
