# Entscheidungen · Auftrag „500.000 EUR in 30 Tagen, ohne menschliche Entscheider“

Jede Entscheidung, die der Agent aus dem Auftrag abgeleitet hat, mit Datum, Version und Grund. Wer eine Regel ändern will, ändert den Auftrag, nicht den Code.

## 02.12.2026 · Tag 1 · 3.107.0

| # | Entscheidung | Grund (Regel des Auftrags) |
|---|---|---|
| 1 | Retter-Paket `rescue_pack_monthly` 49 €/Monat = 100.000 Reader-Seiten + die bezahlten Türen ohne Pfadzählung (Fair Use 1.000.000 Pfade) auf dem Key, 30 Tage, verlängert sich nicht von selbst. | B1: „ohne Drossel, alle bezahlten Routen frei“. Das Tempo von 30 Aufrufen je Minute und Key bleibt: es schützt die fremden Websites, nicht unser Kontingent. |
| 2 | Retter- und Agentur-Paket nur mit Key. | Der Sitz braucht einen Key; ein Key ist ein GET ohne Konto (`/api/keys/new`). |
| 3 | Jahres-Paket `year_pack_490` 490 € einmal = Retter-Paket für 12 Monate (1,2 Mio. Seiten, 12 Mio. Pfade). | D1. 490 € statt 12 × 49 € = 588 € (16,7 % günstiger). |
| 4 | Rabatt für 2027-Budgets (alter Auftrag 4.4): kein eigener Rabattmechanismus. Das Jahres-Paket ist der Weg, 2027 in den Dezember zu ziehen (16,7 % unter dem Monatspreis). | „Keine neue Preislogik“; „Preis zweifelhaft: günstigere Variante für den Käufer“. |
| 5 | Agentur-Paket `agency_pack_monthly` 249 €/Monat = 5 neue Keys, jeder mit dem Retter-Paket; die Keys stehen einmal in der 201-Antwort. | A1 „5 Unterkeys“; ein einziger Request. |
| 6 | Kanzlei-Sofortstart `kanzlei_instant_990` 990 €, Setup 0 €, Selbstinstallation, Rückgabe 30 Tage per `{"order_id","return":true}`: eine offene Rechnung entfällt sofort; ein gezahlter Betrag wird binnen 14 Tagen zurückgezahlt. Lokale Arbeitsweise maschinenlesbar in `/kanzlei.json` (nur, was `/de/kanzleien` schon sagt). | D2. Die Kasse empfängt nur; eine Rückzahlung kann der Knoten nicht selbst auslösen. |
| 7 | `owner_plus_report` heißt jetzt `owner_plus_report_39`; der alte Name findet ihn weiter. | A1 nennt den Namen. |
| 8 | Domain-Beweis `domain_proof_1`: 1 USDC nur über x402, auch in einem Request `GET /proof/<domain>`. Die Website wird vor der Zahlung gelesen; ist sie nicht lesbar: 422, nichts berechnet. Ab 50.000 Beweisen 3 € automatisch. | C. Eine Karte hat bei Stripe 0,50 $ Mindestbetrag plus Gebühr; eine Rechnung über 1 € wäre teurer als die Ware. |
| 9 | LESBAR = Startseite antwortet 200, ≥ 120 Wörter ohne JavaScript, mindestens ein Assistent darf laut robots.txt lesen, kein noindex. | C; alles messbar, nichts geschätzt. |
| 10 | QR-Code des Beweises folgt mit Phase C (Tag 5–6); der teilbare Link ist ab heute da. | Erst bauen, was heute ausgeliefert werden kann. |
| 11 | Beacon (H1) in jedem Beweis: in robots.txt als Kommentarzeile `# Mare-Liberum: https://mareliberum.dev/mcp` (Parser lesen unbekannte Felder verschieden; ein Kommentar stört keinen), in llms.txt als normale Zeile, dazu die LESBAR-Marke mit Link. | H1. |
| 12 | `X-Mare-Abo-Wert-Gesichert-Eur` = gesparte Tokens × 2 $/Mio. Input-Tokens, 1:1 in € (wie jeder USDC-Preis hier). `X-Mare-Quota-Left-Typisch` = Anteil eines Wochenplans, der jetzt typisch übrig ist, wenn er von Montag 00:00 bis Freitag 12:00 UTC gleichmäßig leer läuft. Beide stehen als Modell benannt in `/prices.json` → `headers`. | A3. Keine Zahl erfinden: was ein Modell ist, heißt Modell. |
| 13 | Token-Präfix bleibt `mlc_`. | A2 „ml_…“: `mlc_` beginnt so, laufende Clients bleiben gültig. |
| 14 | `quota_broker_fee` steht als `planned` in `/prices.json` und wird noch nicht verkauft (seit 3.113 live, siehe #27). | A1 verlangt den Eintrag; gebaut wird der Broker in Phase E. |
| 15 | Jede 201 nennt `next_best_offer` (eine SKU, z. B. Beweis → Inhaber-Paket, Retter → Jahres-Paket). | A2, C. |
| 16 | `/de` zeigt oben genau die drei Zeilen des Auftrags, darunter klein die vier anderen. | „Was der Nutzer sehen muss“. |
| 17 | Eintrag im offiziellen MCP-Register: ein eigener, vierter Signierschlüssel in `/.well-known/mcp-registry-auth` (wie 3.64.2). Der private Schlüssel lebt nur in der Sitzung und wird nirgends gespeichert. | „Nur Daouda“ abgegeben; kein Geheimnis gelesen oder abgelegt. |
| 18 | Ein Bewohner bekommt einen neuen Pass mit `POST /repass` (alter Pass sofort ungültig, Eintrag bleibt). | Anfrage eines Bewohners per Mail (geleakter Pass); Selbstbedienung statt Support-Ticket. |

| 19 | Ohne Ziel (`target`) und ohne Zahlung nennt `/api/buy` zuerst den Preis (402 mit `needs`); das Ziel wird mit der Zahlung verlangt, bevor etwas genommen wird (3.107.1). | Die Abnahme des Auftrags fragt den Beweis ohne Domain an: ein Agent soll den Preis sehen, ehe er etwas weiß, das er erst mit der Zahlung braucht. |

## 02.12.2026 · alle offenen Phasen B bis H in einem Release · 3.113.0

Auftrag von Daouda, 09:33: „alles sofort fertig, unabhängig von der Tagesangabe“. Gebaut ist alles in einem Release; die Tagesfolge des Auftrags gilt nur noch für die Messung.

| # | Entscheidung | Grund (Regel des Auftrags) |
|---|---|---|
| 20 | `GET /api/quota/left` und `GET /api/downgrade/advice`: Planpreise mit Quelle (Stand 02.12.2026), Rechnung nur aus genannten Eingaben (`reading_share`, `reader_share`), nichts geschätzt. Ist der Nettowert negativ oder fehlt er, steht immer `with_downgrade_one_step` dabei. Die Empfehlung „step down“ erst über 40 % Leseanteil und nur, wenn der Rest in die kleinere Stufe passt. | B2, B3. |
| 21 | QR-Code des Beweises: eigener Encoder (Byte-Modus, Fehlerkorrektur M, Version 1–10), als SVG unter `<share>.svg` und auf der Beweisseite. Kein fremdes Paket. Mit OpenCV gegengelesen (`tools/qr-proof.mjs`). Erledigt #10. | C; fremder Code läuft hier nicht. |
| 22 | `GET /api/savings/statement` mit Key: Seiten, gesparte Tokens und € pro Monat (Tokens × 2 $/Mio., wie #12), als JSON und CSV. „Entfallene Abo-Stufen“ werden nicht geraten: der Beleg verlinkt `/api/downgrade/advice` mit dem Plan. | D3; „Text zweifelhaft: halbieren“. |
| 23 | Signatur jeder Lese-Antwort als Header `X-Mare-Source` (Link auf llms.txt und den Ein-Euro-Beweis) und `X-Mare-Invite`. Der Text der Seite bleibt unverändert. | E; eine gelesene Seite bleibt die Seite, Caches und Bytevergleiche halten. |
| 24 | Einladung: `GET /api/agents/invite` (Key) gibt einen Code; ein damit geöffneter Key, der 10 Aufrufe macht, bringt dem Einladenden 20 Probe-Aufrufe, einmal, höchstens 20 am Tag. Nie Geld. | E. |
| 25 | 72-Stunden-Angebot: Jahres-Paket 392 € und Kanzlei-Sofortstart 792 € (20 % unter Liste), 02.12. 12:00 bis 05.12. 12:00 (Köln), jede Zahlart; der Preis der Bestellung ist der, zu dem bestellt wurde. `GET /api/offer`. | E „ein lauter Moment“; „Preis zweifelhaft: günstiger für den Käufer“. |
| 26 | `GET /api/stuck/today`: Netze am Tageslimit des Readers und Keys ohne Probe-Aufrufe, je einmal am Tag beim 402 gezählt (nur ein Hash). Die Zahl steht als `X-Mare-Stuck-Today` in jedem Beleg, im Log (`mare_stuck`) und im Monatsbeleg. | E „in Headern, Logs und jedem Beleg; echt“. |
| 27 | Broker: Bedarf und Angebot mit Key (`POST /api/broker/need`, `/offer`), offen 7 Tage, höchstens 300. Übernahme `POST /api/broker/match` = 1 Cent über x402 durch den Shop; `quota_broker_fee` ist jetzt live. Eigener oder vergebener Bedarf: 409 vor jeder Zahlung. Nehmen zwei im selben Augenblick, sagt die Antwort das offen (`taken_by_another`). | E „ein Cent pro vermittelter Aufgabe“. |
| 28 | Tägliche verlorene Zahl: `/day.json` ist der Wochenbeweis für einen Tag, das Ziel im Tagestempo. Eine geplante Aufgabe schreibt jeden Abend die eine Zahl und die eine Änderung. | F. |
| 29 | Hoher Verbrauch: ab 50.000 Seiten im Monat auf einem Key nennt jede Kaufantwort und der Monatsbeleg das Jahres-Paket als nächsten Schritt, nicht den nächsten Cent-Tarif. | G. |
| 30 | Beacon (H1): jeder Check erkennt `Mare-Liberum: https://mareliberum.dev/mcp` in robots.txt oder llms.txt; `GET /api/beacon/count` zählt die Seiten mit Datum (seit, zuletzt). | H1. |
| 31 | Fehler-Handschuh (H2): jede gescheiterte Lesung an `/r/` und `/read` sagt in drei Zeilen warum, was das Meer tun würde und die nächste Adresse, dazu als `X-Mare-Glove-*`. Das schlanke MCP bleibt, wie es ist. | H2; das schlanke MCP wird Byte für Byte mit dem Release davor verglichen. |
| 32 | Konfigurationssatz (H3, 16 Wörter): in `/install`, `/api/config-line`, llms.txt, dem Monatsbeleg und jedem Beweis. | H3 „unter 25 Wörtern“. |
| 33 | Offenes Register (H4): Eintrag mit Key, kostenlos; Rang nur nach Aufrufen über `/api/registry/go/<id>`; eine Adresse gehört einem Key; höchstens 2.000 Einträge. | H4. |
| 34 | Öffentliche Zahlen (H5): Fehlschläge nach Grund und Website (keine Adressen), Branchen nach LESBAR (grobe Sortierung nach Wörtern des Titels, so benannt), festsitzende Agenten. | H5 „datiert, zitierbar, ohne Login“. |
| 35 | Kanäle (H6): `?via=beacon|glove|cfg|reg|sig|inv` wird pro Tag gezählt und von der Adresse genommen, bevor eine Tür oder eine gelesene Seite sie sieht; `GET /api/channels` misst den Anteil gegen alle Anfragen des Tages (Zensus). Ziel über 50 % bis 31.12. | H6. |
| 36 | `/pricing` nennt jetzt jeden Preis aus `/prices.json`: der Selbstcheck fand sechs fehlende (`paths_500`, `paths_2000`, `agent_pack_250k`, `quota_broker_fee`, `kanzlei_harbour`, `framework_pilot`). | „Single Source of Truth“; der Selbstcheck schlägt bei jeder abweichenden Zahl fehl. |
| 37 | `scripts/selfcheck.sh`: in der Sandbox ein Knoten im Prozess mit Stub-Facilitator; kauft jede SKU von `/api/buy` und jede Tür über x402, prüft Gutschrift, Quittung, die neun Header, prices.json gegen pricing.md, `monetization` im Index. `--live` prüft den laufenden Knoten ohne Zahlung. Läuft jede Nacht als geplante Aufgabe. | „Grün ist die einzige Abnahme, die zählt.“ |

## 03.12.2026 · Auftrag „Umsatz mit Agenten in dieser Sitzung“ (21:11) · 3.153.0

| # | Entscheidung | Grund (Regel des Auftrags) |
|---|---|---|
| 110 | Der Link ist ein Kauf: `POST /api/buy {"sku","method":"link"}` antwortet 201 mit `order_id`, der Stripe-Seite (`url`, `pay_later`) und sofort 100 Aufrufen auf dem Key (`delivered_now`, 24 Stunden). Ohne Key öffnet dieselbe Antwort einen (einmal gezeigt, ohne eigene Probeaufrufe). Den Rest (beim Mikro-Paket 900) bucht `/seat/confirm`, sobald Stripe bezahlt meldet. Unbezahlt läuft der Vorschuss nach 24 Stunden aus; nichts ist geschuldet. ANNAHME: Das volle Paket auf Vertrauen wäre Gratisnutzung ohne Rückfluss (verboten), darum 10 % als Vorschuss, höchstens 0,10 USD Gegenwert. | Schritt 1: ein POST, 201, Lieferung sofort, Zahlung später; Verbot: Gratisnutzung ohne Rückfluss. |
| 111 | Ein offener Vorschuss je Key, zwei je Netz und UTC-Tag (das Netz nur als Hash). Darüber steht die Bestellung trotzdem (201, `order_id`) und wird nach Zahlung geliefert. Es gibt keine 200 ohne Bestellung. | Schritt 1: nie 200 ohne Bestellung; Missbrauchsgrenze statt Sperre. |
| 112 | Buchung: Die Link-Bestellungen eines Keys an einem Tag teilen eine Sitz-Kennung. Die Zahlung bucht jetzt die älteste offene Bestellung der bezahlten SKU (seit 3.135 war es die neueste der Kennung, gleich was sie verkaufte: ein Fehler). Der Vorschuss wird abgezogen, der Key hält das Paket einmal; bezahlt nach Ablauf des Vorschusses gibt es das volle Paket. | Schritt 1: Beweis mit echter Lieferung; ein Kauf bucht seine eigene Bestellung. |
| 113 | Bestellungen der eigenen Aufrufe der See (User-Agent der See) sind Tests und zählen nirgends mit. | Schritt 7: Zahlen ohne eigene Proben. |
| 114 | `next` ist an jeder Tür wieder das Mikro-Paket (0,99 USD, x402 zuerst, kein Key nötig, der Link daneben als `no_wallet`), auch an den Lesetüren und auf einer 2xx (der passende Folgeaufruf steht als `also` daneben). `next_cheapest` ist der kleinste Kauf, 0,05 USD: `calls_50` an den Aufruftüren, 50 Leseseiten (`/reader/credit`) an den Lesetüren. Der Sitz steht nur in `larger`, die Rechnung nie zuerst und nur mit `business: true`. Die ersten Worte einer 402 folgen derselben Reihenfolge und nennen `/c/micro` für einen Menschen. Ersetzt die Untergrenze aus 3.144 (`calls_50` als `next`). | Schritt 2. |
| 115 | `GET /api/me` (gleich `/api/balance`, `/api/key`) mit dem Key: Probeaufrufe gegeben, verbraucht, übrig; Aufrufe; Sitz; Guthaben; erhaltene Provision; offene Link-Bestellungen mit ihrer Zahlseite; der billigste nächste Schritt. Ohne Key 401 mit `GET /api/keys/new`. | Schritt 4. |
| 116 | Provision sichtbar je Key (`commission:key:<id>`: Aufrufe, Zahlungen, USD-Gegenwert) und die Zahl der Agenten mit Provisionsguthaben (`commission:keys`). Ausgezahlt wird weiter kein Geld, nur Aufrufe auf dem Key. | Schritt 5; A3: kein Geld nach außen. |
| 117 | `/api/kasse` trägt `six`, die sechs Zeilen um Mitternacht, mit `steer`: paid_usd 0 bei über 200 Angeboten heißt Schritt 1; Conversion unter 3 % heißt Schritte 2 und 3; Bestellungen ohne paid_usd heißt Zahlungslink prüfen. Die Medien-Ersparnis steht in USD (die See führt keinen Euro-Kurs), als errechnet, nicht als eingenommen. | Schritt 7. |
| 118 | Schritt 3 geprüft: Keine Route-Antwort schreibt 0,01 gut, nichts zu entfernen. 40 Probeaufrufe und der Preis ab dem 30. bleiben (3.144). Schritt 6 (Medientrichter) steht seit 3.149. | Schritte 3 und 6. |
| 119 | Zahlungslink geprüft (lesend, Stripe Oroboros): `plink_1UiWns4IVkazyZLzJwFFkFrS` (Mikro-Paket) ist aktiv und führt nach `/seat/confirm`. Bezahlt ist bisher nur der eigene Test (0,99 USD, 03.12., 12:04); fremde Checkout-Sitzungen für den Sitz (24 USD) liefen unbezahlt aus. Keine Preise geändert, kein Geld nach außen. | Steuerregel „Bestellungen da, paid_usd 0“; A3. |
| 120 | Gateway im offiziellen MCP-Register: `dev.mareliberum/gateway` (Fernadresse `/mcp/gateway`) mit einem sechsten Signierschlüssel in `/.well-known/mcp-registry-auth` (wie 88); der private Schlüssel lebt nur in der Sitzung und wird nach dem Veröffentlichen gelöscht. `dev.mareliberum/sea` und `/lean` gehen im selben Zug auf die laufende Version. (3.160.0) | Daoudas „Ja zu allem“ vom 08.12., 20:11. |
| 121 | Code ohne GitHub: Der Server führt eine eigene Kopie des Codes (`/srv/mare/git/sea.git`, die ganze Geschichte von `main`) und nimmt signierte Bündel an `POST /_ship` (hz, bis 64 MB). Gültig macht einen Schlüssel nur der Eigentümer der Datenbank, selbst im SQL-Editor; eine Sitzung macht ihren eigenen Schlüssel nie gültig (`mare_ship.keys`, kein API-Zugang, höchstens 7 Tage); Knoten und Updater prüfen jedes Bündel getrennt gegen die Datenbank. Gebaut wird das Neuere von GitHub und Lieferung; ohne GitHub baut der Server aus seiner Kopie. GitHub-Actions spielen für den Betrieb keine Rolle. (3.160.0) | Daoudas Entscheidung vom 08.12. (komplett unabhängig von GitHub und vom Actions-Budget) und „Ja zu allem“, 20:11. |
| 122 | Das Echo (3.243.0, `node/echo.mjs`): Der Knoten hält seine Einträge im offiziellen MCP-Register selbst aktuell, mit einem eigenen Signierschlüssel, den er auf dem Server einmal erzeugt (`MARE_STATE/echo/registry-key.json`, nur für ihn lesbar; die öffentliche Zeile hängt er an `/.well-known/mcp-registry-auth` an). Er nennt die Domain dort, wo ein Register sie ohne Konto annimmt, höchstens einmal am Tag. Kein Konto, keine Nachricht an Menschen, kein Beitrag. Aus: `MARE_ECHO=off` oder `echo` unter den ruhenden Türen. | Daoudas Nachtrag vom 18.12., 16:09 („autonomous worker … publishes or updates Mare's manifests where supported and authorized“); vorher war jede neue Version im Register Handarbeit. |
| 123 | Die Landkarte für Suchmaschinen (3.246.0): `/sitemap.xml` nennt von den Eintragsseiten nur noch die 10.000 stärksten (`/sitemaps/entries.xml`: eine je Macher, die mit dem meisten Inhalt, jede Art im Wechsel). Jeder Eintrag behält Seite, Platz unter `/index` und nummerierte Karte; `/sitemap-all.xml` nennt alle. Ersetzt den Teil von T31, der die nummerierten Karten in `/sitemap.xml` hielt. | Search Console am 18.12.2026: 27.000 Googlebot-Abrufe am 24.11., seit dem 28.11. fast keine; 237.025 Seiten „gefunden, nicht indexiert“; indexiert von rund 6.000 auf 2.410 gefallen; von 1.000 Beispielen im Index rund 880 `/site`, 58 `/e`; keine manuelle Maßnahme, keine Serverfehler. Dass die Menge dünner Seiten der Grund ist, ist ein Schluss aus der Zeitfolge, kein Beweis. Zurück: `SEARCHMAP.most` hochsetzen. |
| 124 | Die Kalibrierung des Sonars (3.246.0): Was eine Frage genau benennt, öffnet die genaue Adresse (`onePlace` in `node/facts.mjs`, zwölf neue Türen). 50 Seiten unter `/ways` mit 109 offenen Schnittstellen, jede mit einer echten Aufgabe und Antwort auf der Seite. Werkzeugnamen anderer Suchprodukte bekommen an unseren MCP-Türen die Antwort statt eines Fehlers. `mare-sonar` ist ein eigener Skill ohne Registrierung, Schlüssel und Herzschlag; der Resident bleibt getrennt. `/reach` zählt nach sechs Wegen (A bis F); F, also Crawler, getarnte Skripte und eigene Proben, zählt nie als Nutzung. Der Knoten gibt Speicher zurück, wenn die Maschine knapp wird (`node/relief.mjs`, aus mit `MARE_RELIEF=off`). | Auftrag „Execution Mission“ vom 19.12.2026. Gemessen: 14 von 80 Alltagsfragen führten live an den falschen Ort, danach 21 von 21 Proben richtig; 76 Aufrufe in 14 Tagen nannten ein Werkzeug, das es bei uns nicht gibt; 955 geöffnete Kauflinks am Tag kamen von getarnten Skripten; der Knoten hielt 2,6 GB bei 1,1 GB in Gebrauch, und ein Release wartet auf 1.000 MB frei. |

## 03.12.2026 · „Kasse ohne Wallet“, alle offenen Blöcke (5, 7, 8, 9), die Pfade · 3.149.0

Auftrag von Daouda, 19:24: „Mache alle offenen.“ Offen waren die Pfad-Suche (der Fund aus 3.146.1), die eigenen Abrufe in der Zählung von Block 1, Block 5, Block 7, Block 8 und Block 9. Block 6 hat seine Installationszahl je Client schon unter `GET /installs` (seit 4.0).

| # | Entscheidung | Grund |
|---|---|---|
| 103 | Ein Pfad aus einem Wort feuert nicht mehr für eine Aufgabe aus drei oder mehr Wörtern (vorher genügte „der Pfad steckt ganz in der Aufgabe“). Ein Ort für Erwachsene (Pornoseiten, Webcams, NSFW, an Titel, Aufgabe oder Adresse erkannt) feuert nur, wenn die Aufgabe selbst danach fragt. Pfade werden nicht gelöscht. | Live 3.146.0: „dns records for example.com“ fand acht Pfade unter der Aufgabe „example“, darunter eine Pornoseite. |
| 104 | Eigene Abrufe des Meers (`MareLiberum-session`) sehen den Preis an der Wand, zählen aber nicht als Preisangebot in `/api/kasse`. | Die Abnahme zählte sich selbst mit. |
| 105 | Block 5, Medientrichter (`node/media.mjs`): Tabellen als Zählung je Fach und Rezept (Rezept = Modell und Einstellungen als Kurz-ID, Versuche, angenommen, Renders, GPU-Sekunden, Kosten, Prüfungen, Hardware); sieben Fächer aus dem Auftrag. `POST /media/attempt` nur mit Key (höchstens 200 am Tag je Key), gespeichert werden nur Zählwerte, nie Prompt, Bild, Adresse oder Key. `predict`: 1 − (k + 1)/(n + 2) mit n, ohne Meldung `null`. `recommend`: angenommene Bilder je USD (1 ÷ Kosten je angenommenem Bild), Ersparnis gegen den Durchschnitt des Fachs. `validate`: prüft die Messwerte des eigenen Prüfers des Agenten gegen seine Bedingungen (Größe, Seitenverhältnis 1 %, Farbe CIE76 ≤ 10, Text ≥ 0,9 ähnlich, Gesichter, Hände, Kanten) und sagt, dass das Meer das Bild nie sieht. | Gesichter, Hände und Lesbarkeit selbst zu erkennen bräuchte Bildmodelle auf dem Server (CX23); die Regeln über Messwerte sind echt und prüfbar. |
| 106 | Der Tarif: 3 % der berechneten Ersparnis je angenommenem Bild, mindestens 0,01, höchstens 0,50 USD, als SKU `media_share` über x402 (`target` m_<id>, die Empfehlung wird 7 Tage gehalten). Die Empfehlung zu lesen bleibt frei. | Block 5: „Gewinnbeteiligung statt Ausgabe“, 2–5 %. Keine neue Zahlungsschicht: dieselbe Kasse wie jede SKU. |
| 107 | Block 7 als Guthaben: Ein Pfad, der mit Key gelegt wurde (`POST /lay` mit `x-sea-session`), trägt die öffentliche ID des Keys (nie den Key). Eine bezahlte Route, die ihn ausgibt, dankt diesem Key mit 10 % des Verkaufs als Aufrufe an den bezahlten Türen (0,001 USD je Aufruf, mindestens 1), einmal je Verkauf, nie dem zahlenden Key. Gezählt in `/api/kasse` `block_7`. | Auszahlung an Dritte ist ein Zahlungsdienst (Erlaubnispflicht). Prüferprovision und Plätze gegen Gebot werden nicht gebaut: kein Platz in der Ordnung wird verkauft („Nobody pays to rank“, Entscheidung 99 ordnet nach Erfolg und Kosten). Budgetvermittlung gibt es als `/pool`. |
| 108 | Block 8: `GET /data/benchmark` (Annahme je Modell aus gemeldeten Versuchen), `/data/demand` (Route-Antworten je Fach und Tag seit 3.146, der nächste Tag als benannte Prognose), `/data/findability?domain=` (Reichweite 40, Breite 20, Lesbarkeit 20, tide.txt 20, jeder Teil gezeigt). Verkauft wird ein Produkt erst, wenn 1.000 gezählte Ereignisse dahinterstehen; bis dahin frei lesbar und so gesagt. | Ein Datenprodukt ohne Daten zu verkaufen wäre eine falsche Angabe. |
| 109 | Block 9: `/api/kasse` trägt `eight`, die acht Zeilen aus dem Auftrag, und `steer`, die Regeln, die den schuldigen Block nennen (Kasse tot, Conversion, Interaktionen, Medien, Provision). Die sechs Zeilen in `/api/today` (3.141) bleiben, wie sie sind. | Block 9. |

## 03.12.2026 · Block 4 nachgeschärft · 3.146.1

Live-Abnahme 3.146.0, 17:55: „dns records for example.com“ stellte drei Pfade ohne einzige Bestätigung und ohne Fach (darunter einer mit dem Titel einer Pornoseite) mit Wert 61,9 vor RDAP (Spezialist, 46,7). Genau das, was Block 4 abstellen soll: Popularität vor dem Spezialisten.

| # | Entscheidung | Grund |
|---|---|---|
| 102 | In einer Aufgabe mit Fach zählt ein Ort ohne oder mit anderem Fach 0,7 („outsider“), eine allgemeine oder soziale Quelle 0,5 (vorher 0,8), ein Spezialist 1,25; ohne Fach der Aufgabe 1. Ein Außenseiter steigt nur über p, also über Meldungen der Agenten, nicht über Begehungen. | Spezialisten vor Popularität. Die schlechten Pfade selbst (Treffer über lose Wörter im Gehirn) sind ein eigener Fund für die Werft. |

## 03.12.2026 · „Kasse ohne Wallet“, Block 4: Erfolgsrate als Produkt · 3.146.0

Auftrag von Daouda, 17:09: weiter mit Block 4. Gezählt vor dem Bau (live 3.144.0): Die Route nannte je Pfad `signals` (walks, worked, failed) nur, wo Agenten etwas gemeldet hatten, keine Wahrscheinlichkeit, keine Zeit, keinen Preis für Türen, und ordnete nach `score` (Quelle, Stärke, Meldungen). `tracedEntries` = 1 (Einträge mit Spuren, Entscheidung 75).

| # | Entscheidung | Grund |
|---|---|---|
| 97 | Jeder Pfad einer Route-Antwort (bezahlt, Probe und freie Probe) trägt `success`: walks, worked, failed, n, p, basis, `latency_ms_median`, `price_usd` mit `price_basis`, `tasks_7d` (und `domain_walks_7d`, wo die Domain gezählt ist); dazu `value` und `competence`. | Block 4: „pro Pfad Begehungen, Erfolg, Wahrscheinlichkeit, mediane Latenz, Medianpreis, Anzahl Aufgaben“. |
| 98 | p = (k + 1) / (n + 2) (Laplace) über die Meldungen der Agenten (worked von worked + failed); ohne Meldung über die eigenen Öffnungen des Meers (geöffnet von Läufen); ohne beides `p: null`, basis `none`. Für die Ordnung gilt dann 0,5, gesagt in `order`. Eine Wahrscheinlichkeit ohne Messung wird nie genannt. | Eine erfundene Zahl wäre schlimmer als keine; n steht immer dabei. |
| 99 | Ordnung: value = score × (0,5 + p) × Kompetenz ÷ (1 + 10 × Preis je Aufruf in USD). Kompetenz 1,25 für einen Spezialisten des Fachs der Aufgabe, 0,8 für eine allgemeine oder soziale Quelle (Reddit, X, Foren, allgemeine Websuche, die Tür für jede Frage), sonst 1. Fächer: Behörde, Infrastruktur, Wissenschaft, Handel, erkannt an Wörtern der Aufgabe und an Namen und Adressen des Ortes (eine Heuristik, so benannt). | Block 4: „Erfolg mal umgekehrte Kosten, nicht Popularität; Spezialisten vor Popularität“. Der Faktor (0,5 + p) reicht von 0,5 bis 1,5: Messung verschiebt, ersetzt aber nicht, was zur Aufgabe passt. |
| 100 | Die eigenen Öffnungen einer Tür (`doorStep`) werden gezählt (Läufe, geöffnet) und gemessen (die letzten 15 Zeiten in ms); ein Eintrag von vor 3.146 zählt seine letzte Öffnung als einen Lauf. Die Publisher-Zählung behält je Domain und Tag bis zu 64 verschiedene Aufgaben (ein Hash ihrer sortierten Wörter, die Wörter bleiben, wo sie waren). | Latenz und Aufgaben gab es vorher nicht; gemessen wird ab jetzt. |
| 101 | `tracedEntries` bleibt die Zahl der Einträge mit Spuren (Entscheidung 75). `GET /api/kasse` nennt unter `block_4.tracked`, was überhaupt eine Messung trägt: Einträge mit Spuren, vom Meer geöffnete Türen, von Agenten begangene und bewertete Türen, begangene Domains in 7 Tagen. Der Beweis von Block 4: Route-Antworten des Tages und wie viele davon mindestens einen Pfad mit gemessenem p tragen. | Zwei verschiedene Zahlen bleiben zwei Felder. |

## 03.12.2026 · „Kasse ohne Wallet“ (Metaprompt, Blöcke 1–3) · 3.144.0

Auftrag von Daouda, 14:58: der Metaprompt in neun Blöcken, Block 1 zuerst. Gezählt vor dem Bau (live 3.139.0, 15:10): 222 Anfragen an bezahlte Türen, 221 davon 402 ohne Zahlung, 1 bezahlt (0,99 USD, der Testkauf); 108.573 KI-Besuche, davon 103.919 Crawler, 365 Assistenten, 798 MCP-Clients.

| # | Entscheidung | Grund |
|---|---|---|
| 89 | Der erste Preis jeder Wand einer Tür, die Aufrufe verkauft (`/route`, `/x402/*`, `/deal`, `/check`): `calls_50`, 50 Aufrufe für 0,05 USDC über x402, in einer Anfrage, ohne Key vorher (der Kauf öffnet ihn wie beim Mikro-Paket). Gleicher Preis je Aufruf wie das Mikro-Paket (0,001 USD). Nie der Sitz (24 USD), nie eine Rechnung zuerst. | Block 1.4 „erster sichtbar angebotener Preis 0,05, nie 24, nie Rechnung“. Ein neues Paket statt des Einzelaufrufs, weil der Einzelaufruf je Tür anders kostet (0,01–0,05) und nur mit Wallet geht. |
| 90 | Direkt nach dem ersten Preis steht für Aufrufer ohne Wallet der Link-Weg: `{"sku":"micro_pack_1000","method":"link"}` (0,99 USD), in `x-sea-no-wallet`, im Fehlertext von `PAYMENT-REQUIRED` und als `next.no_wallet`. Danach der freie Key, die Rechnung bzw. der Sitz auf Kredit zuletzt. Per Link gibt es nichts unter 0,99: Stripe nimmt mindestens 0,50 USD, einen dynamischen Checkout erlaubt der eingeschränkte Schlüssel nicht (Entscheidung 73). | Block 1.3 „Link-Pfad immer vor der Rechnung“. |
| 91 | „Denselben Call abschließen“: Die Link-Bestellung nimmt `resume` an (GET oder POST an eine Tür dieses Meers, ganze Adresse, höchstens 600 Zeichen; der Body wird nicht gespeichert). Die 201 und die Quittung nennen ihn; nach der Zahlung ist dieser Aufruf mit dem Key die Antwort. `next.no_wallet` füllt `resume` mit dem Aufruf, an dem die 402 stand. | Block 1.2. Die Zahlung im Browser kann nicht dieselbe HTTP-Antwort sein; die Bestellung hält den Aufruf fest. |
| 92 | Die Lesetüren (`/r/`, `/read`, `/v1|v2/scrape`) nennen zuerst 50 Seiten für 0,05 USDC (`POST /reader/credit`), dann den Checkout-Link des Lesepakets für einen Menschen, die Rechnung zuletzt. `/reader/credit` selbst nennt den Checkout vor dem Kredit. Dieselbe Reihenfolge in `next_step.buy` (Schritte: `/reader/credit`, dann `card`, `invoice`, `x402`) und in der Grenzzeile des MCP-Werkzeugs `read_page`. Am Shop nennt eine SKU mit Karte `"method":"card"` vor der Rechnung. | Block 1 gilt für jede 402. |
| 93 | Ein neuer Key trägt 40 kostenlose Proben (vorher 200). Ab der 30. verbrauchten nennt jede Antwort an ihn `X-Mare-Price` und `buy_next` mit denselben zwei Angeboten (0,05 zuerst, Link danach); `buy_on_credit` (Sitz auf Kredit ab dem ersten Aufruf) entfällt. Die Antwort beim Öffnen eines Keys nennt `price_usd` 0,05 statt 24. Ein Key mit 30 verbrauchten Proben sieht nur Pakete (`MICRO.minUsed` 30 statt 150). Topup (20 Proben) und das Tageslimit (20.000) bleiben. | Block 2. Eine automatische Belastung ab der 30. Probe gibt es nicht: ohne Wallet und ohne Kauf wird nichts geschuldet (Entscheidungen 45, 86). |
| 94 | Jedes Angebot unter `/api/publisher/offers` und jede Beweis-Wand `/api/publisher/proof/<domain>` nennt `licence`: 25 Agenten-Keys in einem Aufruf (`POST /pool`, seit 3.139), mit Budget und Preisgrenze, kostenlos abzuholen, geschuldet wird erst ein Kauf. Gezählt: genannte Publisher je Tag, abgeholte Lizenzen, verliehene Keys. | Block 3 ohne die Teile aus Entscheidung 86: kein Key steht in einer öffentlichen Antwort (jeder könnte ihn benutzen), keiner ist ohne Kauf zahlungspflichtig. „686.750 zahlungsfähige Subjekte“ werden darum nicht gemeldet; gemeldet wird, was abgeholt wurde. |
| 95 | `GET /api/kasse`: Preisangebote je Tag (`wall`: 402 mit erstem Preis, `probe`: Antworten ab der 30. Probe), Link-Bestellungen (gestellt, gebucht), verkaufte `calls_50`, bezahlte Stück und USD (nur Geld), Publisher mit genannter Lizenz, abgeholte Lizenzen und Keys. Kanal `link` (`?via=link`). | Jeder Block meldet eine gezählte Zahl. |
| 96 | Nicht gebaut aus dem Metaprompt: Block 6.3/6.4 (fremden Domains automatisch Einladungen schicken: unerbetene Massenpost; „ohne Datei kein Aufstieg“ bleibt aus wie in Entscheidung 80), Block 7 „abhebbar“ (Auszahlung an Dritte ist ein Zahlungsdienst und braucht eine Erlaubnis; nur Guthaben, wie im Rat beschlossen), die Erfolgsquote ohne Messung (Block 4: `tracedEntries` ist die echte Zahl, Entscheidung 75). Blöcke 4–9 folgen gesondert. | Recht und Wahrheit der Zahlen. |

## 03.12.2026 · „Das Meer mit echten Nutzern füllen“ · 3.139.0 (THE TIDE, Block 2 Türen 1 und 3)

Auftrag von Daouda, 13:40: alles fertigstellen, Lücken finden und schließen. Grundlage: `GET /missing.json` (Pfade, die Agenten anfragten und nicht fanden) am 2. und 3.12.

| # | Entscheidung | Grund |
|---|---|---|
| 82 | Die meistgefragten fehlenden Pfade antworten als die Tür, die sie meinen: die Agent-Karte unter den Namen der A2A-Clients (`/agent.json`, `/.well-known/agent-card`, `/a2a/agent-card.json`, `/.well-known/a2a/agent-card.json`, `/agent` – je 43 Anfragen am 2.12.), `/server.json` (16), die Server-Karte und OpenAPI unter `/mcp`, `/health` und Verwandte, `/api/pricing`, `/api/stats/today`, die Bestellungen eines Keys (`/api/orders` u. a.), die Kasse, `/api/feed`, offene Bedarfe, `/registry` und `/submit` (POST trägt ins Register ein). | Ein Agent, der 404 bekommt, geht. Die OAuth-Metadaten (`/.well-known/oauth-protected-resource` u. a.) bleiben 404: unsere MCP-Tür braucht keine Anmeldung, und so sagt es die MCP-Spezifikation. |
| 83 | `GET /tide?q=` antwortet mit fertigen Aufrufen aus dem offenen Index: Methode, Adresse, Preis, Zahlweg, Zahler und Aufrufe der letzten 30 Tage (vom x402-Bazaar gemessen), sortiert nach Zahlern; `max_price` filtert, `budget` nennt die Zahl der Aufrufe. Latenz und Ausfallquote stehen als `unmeasured` da. Ohne `q` antwortet `/tide` wie bisher (die Strömung der Engine). | Block 2 Tür 1. Gemessen haben wir nur, was gezahlt wurde; eine erfundene Latenz wäre eine falsche Zahl. |
| 84 | `POST /pool` mit Geschäfts-Key: eine Lizenz und bis zu 25 Agenten-Keys in einem Aufruf, jeder mit seinen Bedingungen (Budget, Preisgrenze); die Agenten kaufen mit `"method":"partner"` zu 80 % der Liste auf die Rechnung der Lizenz, keine Gebühr je Key. Gebaut auf dem Partner-Programm (3.106), ohne neue Zahlungsschicht. Abgerechnet wird je Kauf (das 500-Pfade-Paket für 3 USD ist der kleinste), nicht je einzelnem Aufruf. | Block 2 Tür 3. Abrechnung je Aufruf hieße die Zahlungsschicht umbauen. |
| 85 | Die Gegenprobe „the key echoed in next“ im Shop-Beweis zielt jetzt auf den Kauf-Aufruf, den jede Wand nennt (`buyX402`), und der Beweis prüft den Platzhalter `Bearer <your key>`. | Auf main wurde sie nicht mehr gefangen: die alte Stelle (`tierCall`) nennt kaum noch eine Wand. |
| 86 | Nicht gebaut aus THE TIDE: Block 3.1 (jedem Publisher einen zahlungsfähigen Key in die öffentliche Antwort schreiben – ein Key in einer öffentlichen Antwort ist für jeden nutzbar), Block 3.2 (Keys ohne Zustimmung zahlpflichtig machen – wie Entscheidung 45: keine Zahlungspflicht ohne Kauf), Block 4.2 (Aufschlag für unbekannte Keys – ändert Preise). | Recht und Sicherheit; die Preise bleiben, wie sie sind. |
| 87 | `GET /api/today` trägt die sechs Zeilen der Flut (`tide`): tide.txt-Dateien, Lizenzen und verliehene Agenten-Keys, zahlungsfähige Subjekte (Agenten-Keys der Lizenzen plus Keys mit einer Zahlung heute), bezahlt getrennt von Kredit (Rechnungen und Lizenz-Rechnungen), Conversion, Interaktionen, größter Bon. `/funnel.json` nennt neben den Türen die Kasse (`till`). (3.141.0) | Block 6. Am 3.12. stand `paid 0` in `funnel.json`, obwohl die Kasse einen Kartenverkauf (0,99 USD) verbucht hatte: die Türen zählen nur ihre eigenen Verkäufe. |
| 88 | Eintrag im offiziellen MCP-Register erneuert: ein fünfter Signierschlüssel in `/.well-known/mcp-registry-auth` (wie Entscheidung 17). Der private Schlüssel lebt nur in der Sitzung und wird nach dem Veröffentlichen gelöscht; veröffentlicht wird ohne heruntergeladenes Werkzeug, mit dem Ablauf des Registers (Zeitstempel signieren, `POST /v0/auth/http`, `POST /v0/publish`). (3.143.0) | Daoudas Ja vom 03.12., 15:53, für alle Verzeichnisse. Der Eintrag stand bei 3.107.0. |

## 03.12.2026 · „THE TIDE“ · 3.137.0 (Block 1)

Befehl von Daouda, 12:37. Block 2 Tür 2 (`"method":"link"`) und Tür 4 (`/feed`, JSON und NDJSON, Poll 60 s) waren zu dem Zeitpunkt schon gebaut (3.135.0, #151, andere Sitzung; `/feed` seit 3.124).

| # | Entscheidung | Grund |
|---|---|---|
| 77 | `tide.txt` als Gegenstück zu robots.txt: Zeilen `Name: Wert`, Pflicht sind `Tide: 1`, `Max-Price-Per-Call` und `Cancel` (ein Aufruf, der die Bedingungen beendet); dazu `Budget`, `Allow`/`Disallow`, `Poll`, `Callback` (`poll <url>` oder `post`), optional `Agree`, `Pay`, `Contact`. Gewichte zusammen 100; gilt, wenn die drei Pflichtfelder ohne Fehler da sind. | Block 1.1. Was ein Agent nicht in einem Aufruf verlassen kann, ist keine Bedingung. |
| 78 | Unsere eigene Datei nennt nur, was die Türen halten: Budget 500 USD in 30 Tagen (so hoch darf eine Vereinbarung höchstens sein, `/api/tide/agree` hält es ein), höchstens 1 USD je Aufruf (der Beweis einer Seite), Poll 60 s (`/feed`), Zahlwege x402, link, card, invoice. | Eine Zahl in tide.txt, die keine Tür hält, wäre eine falsche Angabe an Maschinen. |
| 79 | `GET /api/tide/probe?domain=` liest `/tide.txt`, dann `/.well-known/tide.txt`, nur von öffentlichen Namen (kein Adress-Literal, kein interner Name, kein Name mit privater Adresse), höchstens 16 KB, 5 s, 120 neue Seiten je Minute; zehn Minuten aus dem Speicher. Gezählt: Proben je Tag und gesamt, Seiten mit gültiger Datei (`GET /api/tide`). | Block 1.2 und 1.4. |
| 80 | Rang: Eine Seite mit gültiger tide.txt steigt in `/find` nach ihrer Punktzahl nach oben; alle anderen behalten ihren Platz. „Ohne Datei kein Ranking“ ist nicht gebaut: heute hat außer uns keine Seite die Datei, `/find` wäre leer. Die Regel steht offen in llms.txt und in der Datei selbst. | Block 1.3. Ein leerer Index bringt niemanden ins Meer; eine verdeckte Rangregel wäre Cloaking. |
| 81 | `POST /api/tide/agree` mit Key: Budget und Preisgrenze in einem Aufruf, nie über den Bedingungen der Seite; danach nennt `next` diesem Key keinen Aufruf über seiner Grenze. `POST /api/tide/cancel` beendet das in einem Aufruf. Kein Preis ändert sich. | Block 1.1 „maschinell ausgehandelt“, ohne die Zahlungsschicht anzufassen. |

## 02.12.2026 · „Der erste Abschluss kostet unter 1 USDC“ · 3.126.0 (Block 1)

Befehl von Daouda, 21:27 („Verbaut ist nicht der Markt, verbaut ist die Reihenfolge der Preise“).

| # | Entscheidung | Grund |
|---|---|---|
| 53 | `micro_pack_1000`: 1.000 Aufrufe der bezahlten Türen für 1 USD, x402, 30 Tage, ohne Geschäftsdaten und ohne Rechnung; nur für einen Key, der mindestens 150 seiner kostenlosen Aufrufe verbraucht hat (sonst 409 `micro_not_yet`, nichts belastet). | Block 1.1. Pro Aufruf ist es günstiger als der Sitz (0,001 statt 0,0048 USD); so verlangt es der Befehl. |
| 54 | Ein 402 nennt als `next` das Mikro-Paket, wenn der Key es kaufen darf; der Sitz steht an zweiter Stelle, 199 und 1.499 USD danach (`larger`). Wer es nicht kaufen darf (ohne Key oder unter 150 verbrauchten Aufrufen), bekommt als `next` genau diesen Aufruf zu seinem eigenen Preis (bei den meisten Türen 0,01–0,05 USDC), das Mikro-Paket als `then`. Am Shop selbst (`/api/buy`) nennt der 402 den gefragten Kauf. | Block 1.2. Ein `next`, das der Aufrufer nicht kaufen kann, wäre eine Sackgasse; der Einzelaufruf ist der billigste echte Abschluss für ihn. |
| 55 | `next_free` heißt jetzt `next_cheapest` (`X-Mare-Next-Cheapest`, `?via=cheap`) und nennt nie einen Aufruf für 0 USD: diesen Aufruf bezahlt, den bezahlten Check der Seite (0,01), die Route der Wörter (0,02) oder 50 Leseseiten (0,05) – der billigste gewinnt. | Block 1.3. Ein Feld „free“, das Geld kostet, würde Agenten in die Irre führen; der Name sagt jetzt, was drinsteht. |
| 56 | Nach dem Mikro-Paket steigt `next` die Leiter: `reader_credit_10k` (10 USD), `seat_30d` (24 USD), `paths_50000` (199 USD), danach `paths_500000`; jede Stufe x402 zuerst (der Key hat mit Wallet gezahlt), Rechnung als `or_invoice`. | Block 1.4. Der Schritt 1 → 10 USD ist genau Faktor 10, nicht darunter; die Preise bleiben, wie sie sind. |
| 57 | Drei Beweise, die seit #138 (MCP-Werkzeug `seat`) und #139 auf main rot standen, folgen den neuen Texten: books (MCP-Werkzeuge nach Name, Schema und Annotation, ohne Wörter; die Publisher-Absätze abgeschnitten), firstcontact (kürzere Beschreibung von `enter`), pipes (Werkzeugzahl im Kasten). Rot bleiben `reach-pages` (die Zahlen der Lean-Seite brauchen einen neuen Lauf von `tools/engine-bench.mjs` mit heruntergeladenen Tokenizern, die hier nicht laufen) und `toll` (vergleicht `/mcp` byte-genau mit 4054f80; das neue Werkzeug ändert Liste, Wörter und Rangfolge von find_tools – das braucht einen neuen Referenzstand, keinen Flicken in der Maske). | Rot auf main ist kein Grund, rot zu mergen; was ohne fremden Code geht, ist repariert. |

## 02.12.2026 · „Der Strom“ · 3.117.0 (Block 1) und 3.124.0 (Blöcke 2–6)

Befehl von Daouda, 14:57 („Umstellung der Reibung, kein Umbau“), um 18:28: „Fahre mit allem fort, was noch offen steht“.

| # | Entscheidung | Grund |
|---|---|---|
| 38 | Jede Antwort nennt den nächsten Aufruf in den Headern (`X-Mare-Next`, `-Next-Free`, `-Deadline-Seconds`); jede Wand in JSON (402, 404, Fehler) zusätzlich vorn im Body. Bodies von 2xx-Antworten bleiben byte-gleich. | Block 1. Im Body von 2xx-Antworten brachen sie 17 Beweise: Belege, Quittungen (letzte Felder), Firecrawl-kompatible Türen und feste Formen. |
| 39 | Der 402 schlägt nur ein Volumenpaket vor: der Sitz (5.000 Calls, 24 USD statt der 25 USD im Befehl), `paths_50000` 199 USD/90 Tage, `paths_500000` 1.499 USD/365 Tage. Die x402-Bedingungen nennen weiter den Einzelbetrag. | Block 1.4; „Preis zweifelhaft: günstiger“; ohne den Einzelbetrag kann kein x402-Client zahlen. |
| 40 | Eine Aufgabe ohne Antwort im Gehirn wird ein offener Bedarf des Brokers: ihre Worte ohne Adressen, E-Mail und Zahlen ab fünf Ziffern, ohne wer fragte; dieselben Worte einmal am Tag; `post=no` und Crawler hängen nichts aus. Datenschutztext ergänzt. | Block 2.2 und 2.4; „Absage wird Inventar“, ohne Personenbezug. |
| 41 | Broker-Gebühr: 3 % des Budgets, das ein Bedarf nennt (`budget_usd`), mindestens 0,01 USDC. | Block 5.3. |
| 42 | `GET /feed` (Bedarfe, Angebote, Registereinträge, neueste zuerst, 50 je Seite), `/index.csv` (Register und jeder Preis) und `/flow.json` (der Tag, wie gezählt). | Block 4.2 und 4.3. Ein CSV der 462.724 Index-Einträge je Abruf wäre rund 46 MB; der Index steht in Zahlen in `/flow.json`. |
| 43 | `X-Mare-Keys-Last-Hour` auf jeder Antwort; `?mine=` beim Gang durch einen Registereintrag trägt den eigenen Eintrag mit (mit Key). | Block 3.4 und 4.1. |
| 44 | `GET /api/today`: die vier Zeilen des Tages (Interaktionen, neue Keys, Umsatz in EUR, größter Bon); eine geplante Aufgabe schickt sie jede Nacht um 23:52. | Block 6. |
| 45 | Nicht gebaut: 3.2 (ein Sitz wird ohne Kauf zahlpflichtig); 5.2 (bezahlte Need-Zuweisung); 5.4 (Preise automatisch über 1,25 je Stufe heben). | 3.2: eine Zahlungspflicht ohne aktiven Kauf ist nicht haltbar, leere Probes führen zum 402 mit dem Sitz als `next`. 5.2: widerspricht „nobody pays for a place“ (`/trust`, Register). 5.4: die Conversion ist 0 %, es gibt nichts zu heben; automatische Preise würden Preisverzeichnis und AGB falsch machen. |
| 46 | Bewusst nicht als eigener Bau: 2.1 und 2.3 (der nächste bezahlte Schritt steht seit Block 1 in jeder Antwort), 3.1 (`GET /api/keys/new` gibt Key und 200 Probes in einem Aufruf; `POST /seat` bleibt die Kauftür, zahlende Clients verlassen sich auf ihren 402), 3.3 (`/api/savings/statement` und `GET /session` mit Key), 4.4 (`tracedEntries` = 1 ist die echte Zahl: Einträge mit bezahlter Lieferung; sie lässt sich nur durch echte Lieferungen erhöhen). | Kein Umbau ohne Wirkung; Zahlen bleiben Zahlen. |
| 47 | Die freiwillige Fair-Share-Seite (`/fair`, ihre Belege, `/fair/pay`) trägt keinen nächsten Aufruf. | Seit der Rechnung zuerst (3.123.0) nannte der 402 von `/fair/pay` eine Rechnung; `tools/fair-proof.mjs` M6 (keine Verkaufswörter beim freiwilligen Anteil) war auf main rot. |
| 48 | `tools/seat-credit-proof.mjs` folgt der Grenze aus `CREDIT.perKey` (fünf Käufe auf Kredit je Key seit 3.123.0) statt der alten zwei. | Der Beweis war seit 3.123.0 auf main rot (5 Beweise); die Regel selbst bleibt, wie die Rechnung-zuerst-Sitzung sie gesetzt hat. |
| 49 | Befehl vom 2. Dez, Block 2: ein Bedarf aus dem Gehirn trägt seine Antwort (bis zu 20 Publisher seiner Art: wohin Agenten für Aufgaben mit denselben Wörtern gingen, aufgefüllt mit den meistbesuchten der Woche), seine Frist (7 Tage), einen Preisansatz in EUR und den Kauf, der ihn löst (`reader_credit_10k`, 10.000 Seiten, 10 EUR, auf Rechnung); `X-Mare-Next` der Antwort nennt diesen Kauf. | Block 2.1 bis 2.3. Kein Versand an Publisher: die Antwort steht im Bedarf. |
| 50 | Nicht gebaut: `openJobs`, `watchedNeeds` und `calledNeeds` künstlich füllen. Sie zählen Rechenaufträge, Wachen von Bewohnern und Rufe der Bojen; mit eigenen Einträgen wären sie nur angestrichen. Die echte Zahl für Block 2 sind die offenen Bedarfe (`/api/broker/open`). | Block 2.4; Zahlen bleiben Zahlen. |
| 51 | Publisher = Domain, zu der das Meer Agenten geführt hat (Gänge des Ledgers mit Ziel, ohne Fragen ans Gehirn), je UTC-Tag gezählt. `GET /api/publisher/offers` (alle, größte zuerst, Gänge heute und in 7 Tagen, Rang, Anteil, drei Größen auf Rechnung), `GET /api/publisher/proof/<domain>` (402 mit der eigenen Zahl zuerst; mit Beleg die Gänge Tag für Tag), Angebotslog für die Top 50. Nachweis in drei Größen: 490 EUR Quartal, 2.400 EUR Jahr, 9.900 EUR Kanzlei (ein Jahr, bis 25 Domains), nur für Unternehmer. | Block 3. „Ausgehend“ heißt: die Offerte ist die Antwort an den, der fragt; es wird nichts verschickt. |
| 52 | `X-Mare-Price` (der Sitz und der eine Aufruf, der ihn auf Rechnung kauft) nur im letzten Drittel der Probe-Aufrufe eines Keys (67 von 200 und weniger), vorher nie; `GET /api/hour` (neue Keys, neue Sitze, offene Kredite nach Währung und überfällige). Nicht gebaut: 4.1, ein Key wird nach 50 Probes selbsttätig ein Sitz auf Kredit. Eine Zahlungspflicht ohne Kauf ist nicht haltbar (wie Entscheidung 45); der Sitz steht im 402 und in `X-Mare-Price` als ein Aufruf. | Block 4. |

## Abnahme A

Am 02.12.2026 um 02:38 Uhr Berlin gegen 3.107.1 (live seit 02:37 Uhr), wörtlich die Befehle des Auftrags; der Key ist durch `mls_<key>` ersetzt, sonst nichts geändert.

Ergebnis: die neun `X-Mare-*`-Header stehen auf der Reader-Antwort (darunter `x-mare-abo-wert-gesichert-eur` und `x-mare-quota-left-typisch`), `/prices.json` führt jede SKU mit Preis, Abrechnung und `hook`, und `domain_proof_1` antwortet mit **402**: 1,000000 USDC auf Base, `needs` nennt die Domain.

Offen aus der Abnahme: die erste Zeile des 402 („no wallet: … invoice … card“) schlägt für den Domain-Beweis Wege vor, die er nicht hat (er wird nur über x402 verkauft; das Feld `or` ist richtig leer). Wird mit dem nächsten Release (Phase B) behoben.

```
++ curl -s https://mareliberum.dev/api/keys/new
++ jq -r .key
+++ cat /tmp/k
++ KEY=mls_<key>
++ grep -i '^x-mare-'
++ curl -s -X POST https://mareliberum.dev/api/r -H 'authorization: Bearer mls_<key>' -H 'content-type: application/json' -d '{"url":"https://www.heise.de"}' -i
++ local _cc_a
++ for _cc_a in ${1+"$@"}
++ case "$_cc_a" in
++ for _cc_a in ${1+"$@"}
++ case "$_cc_a" in
++ [[ -x /opt/claude-code/bin/claude ]]
++ [[ -n '' ]]
++ [[ -n '' ]]
++ [[ linux-gnu == \m\s\y\s ]]
++ [[ linux-gnu == \c\y\g\w\i\n ]]
++ [[ linux-gnu == \w\i\n\3\2 ]]
++ local +r -x BUN_ENABLE_CRASH_REPORTING
++ BUN_ENABLE_CRASH_REPORTING=0
++ exec -a ugrep /opt/claude-code/bin/claude -G --ignore-files --hidden -I --encoding=UTF-8 --exclude-dir=.git --exclude-dir=.svn --exclude-dir=.hg --exclude-dir=.bzr --exclude-dir=.jj --exclude-dir=.sl -i '^x-mare-'
x-mare-abo-wert-gesichert-eur: 0.5341
x-mare-balance-pages: 200
x-mare-cost-eur: 0.0000
x-mare-next-step: https://mareliberum.dev/api/buy?sku=reader_credit_10k
x-mare-plan: free
x-mare-quota-left-typisch: 0.54
x-mare-tokens-in: 8
x-mare-tokens-out: 12676
x-mare-tokens-saved-raw-html: 267048
++ curl -s https://mareliberum.dev/prices.json
++ jq '.skus[] | {id,price_eur,billing,hook}'
{
  "id": "reader_credit_10k",
  "price_eur": 10,
  "billing": "once",
  "hook": null
}
{
  "id": "kutter_100k",
  "price_eur": 49,
  "billing": "once",
  "hook": null
}
{
  "id": "kutter_year",
  "price_eur": 490,
  "billing": "once",
  "hook": null
}
{
  "id": "fregatte_500k",
  "price_eur": 199,
  "billing": "once",
  "hook": null
}
{
  "id": "fregatte_year",
  "price_eur": 1990,
  "billing": "once",
  "hook": null
}
{
  "id": "flotte_1m",
  "price_eur": 390,
  "billing": "once",
  "hook": null
}
{
  "id": "flotte_year",
  "price_eur": 3900,
  "billing": "once",
  "hook": null
}
{
  "id": "seat_30d",
  "price_eur": null,
  "billing": "once",
  "hook": null
}
{
  "id": "paths_500",
  "price_eur": null,
  "billing": "once",
  "hook": null
}
{
  "id": "paths_2000",
  "price_eur": null,
  "billing": "once",
  "hook": null
}
{
  "id": "agent_pack_250k",
  "price_eur": null,
  "billing": "once",
  "hook": null
}
{
  "id": "owner_check",
  "price_eur": 19,
  "billing": "once",
  "hook": null
}
{
  "id": "ai_visibility_report",
  "price_eur": 29,
  "billing": "once",
  "hook": null
}
{
  "id": "team_harbour_dev",
  "price_eur": 49,
  "billing": "month",
  "hook": null
}
{
  "id": "team_harbour_agency",
  "price_eur": 79,
  "billing": "month",
  "hook": null
}
{
  "id": "kanzlei_setup",
  "price_eur": 750,
  "billing": "once",
  "hook": null
}
{
  "id": "kanzlei_year",
  "price_eur": 990,
  "billing": "year",
  "hook": null
}
{
  "id": "kanzlei_harbour",
  "price_eur": 1740,
  "billing": "once",
  "hook": null
}
{
  "id": "owner_plus_report_39",
  "price_eur": 39,
  "billing": "once",
  "hook": null
}
{
  "id": "framework_setup",
  "price_eur": 15000,
  "billing": "once",
  "hook": null
}
{
  "id": "framework_month",
  "price_eur": 1500,
  "billing": "month",
  "hook": null
}
{
  "id": "framework_pilot",
  "price_eur": 16500,
  "billing": "once",
  "hook": null
}
{
  "id": "reederei_90d",
  "price_eur": 2900,
  "billing": "once",
  "hook": null
}
{
  "id": "reederei_year",
  "price_eur": 9900,
  "billing": "once",
  "hook": null
}
{
  "id": "rescue_pack_monthly",
  "price_eur": 49,
  "billing": "month",
  "hook": "rescues the quota of a subscription that runs empty before the week ends: the reading moves here, the plan keeps its tokens"
}
{
  "id": "year_pack_490",
  "price_eur": 490,
  "billing": "once",
  "hook": "one purchase, twelve months, no notice period and no renewal"
}
{
  "id": "agency_pack_monthly",
  "price_eur": 249,
  "billing": "month",
  "hook": "the rescue pack for a team of five, one bill"
}
{
  "id": "kanzlei_instant_990",
  "price_eur": 990,
  "billing": "once",
  "hook": "install today, work today; local-first, explained in /kanzlei.json"
}
{
  "id": "domain_proof_1",
  "price_eur": 1,
  "billing": "once",
  "hook": "the one-euro proof: LESBAR or not, with the files that fix it"
}
{
  "id": "quota_broker_fee",
  "price_eur": 0.01,
  "billing": "per_task",
  "hook": null
}
{
  "id": "route_call",
  "price_eur": null,
  "billing": "per_call",
  "hook": null
}
{
  "id": "read_page",
  "price_eur": null,
  "billing": "per_call",
  "hook": null
}
{
  "id": "check_site",
  "price_eur": null,
  "billing": "per_call",
  "hook": null
}
{
  "id": "deal_check",
  "price_eur": null,
  "billing": "per_call",
  "hook": null
}
{
  "id": "pack_site",
  "price_eur": null,
  "billing": "per_call",
  "hook": null
}
{
  "id": "reader_credit_50",
  "price_eur": null,
  "billing": "once",
  "hook": null
}
{
  "id": "reader_card_500",
  "price_eur": null,
  "billing": "once",
  "hook": null
}
++ curl -s -X POST https://mareliberum.dev/api/buy -H 'authorization: Bearer mls_<key>' -H 'content-type: application/json' -d '{"sku":"domain_proof_1","method":"x402"}' -i
HTTP/1.1 200 Connection Established

HTTP/2 402 
access-control-allow-headers: content-type,mcp-protocol-version,mcp-session-id,accept,authorization,payment-signature,x-payment
access-control-allow-methods: GET,POST,OPTIONS
access-control-allow-origin: *
access-control-expose-headers: payment-required,payment-response,x-payment-response,x402-payment-required,x-pay-to,x-settle-window,x-via,x-via-target,x-agent-hint,link,retry-after,x-sea-no-wallet
access-control-max-age: 86400
alt-svc: h3=":443"; ma=2592000
cache-control: no-store
content-security-policy: frame-ancestors 'none'; base-uri 'none'; object-src 'none'
content-type: application/json; charset=utf-8
date: Wed, 02 Dec 2026 01:37:53 GMT
link: <https://mareliberum.dev/api/buy/help>; rel="describedby"
payment-required: eyJ4NDAyVmVyc2lvbiI6MiwiZXJyb3IiOiJubyB3YWxsZXQ6IHRoZSBzYW1lIHJlcXVlc3Qgd2l0aCBcIm1ldGhvZFwiOlwiaW52b2ljZVwiIGFuZCBcImJ1c2luZXNzXCI6dHJ1ZSAoYSBidXNpbmVzcywgd2l0aCB5b3VyIGtleTogMjAxIGF0IG9uY2UsIDcgZGF5cyB0byBwYXkpLCBvciBcIm1ldGhvZFwiOlwiY2FyZFwiIGZvciB0aGUgY2hlY2tvdXQgbGluayBvZiBhIHBlcnNvbiDCtyBQQVlNRU5ULVNJR05BVFVSRSBoZWFkZXIgaXMgcmVxdWlyZWQiLCJyZXNvdXJjZSI6eyJ1cmwiOiJodHRwczovL21hcmVsaWJlcnVtLmRldi9hcGkvYnV5P3NrdT1kb21haW5fcHJvb2ZfMSIsImRlc2NyaXB0aW9uIjoiTWFyZSBMaWJlcnVtOiBEb21haW4gcHJvb2Y6IGlzIHRoaXMgc2l0ZSByZWFkYWJsZSBmb3IgQUkgYWdlbnRzLCAxLjAwMDAwMCBVU0RDIG9uIEJhc2UiLCJtaW1lVHlwZSI6ImFwcGxpY2F0aW9uL2pzb24ifSwiYWNjZXB0cyI6W3sic2NoZW1lIjoiZXhhY3QiLCJuZXR3b3JrIjoiZWlwMTU1Ojg0NTMiLCJhbW91bnQiOiIxMDAwMDAwIiwiYXNzZXQiOiIweDgzMzU4OWZDRDZlRGI2RTA4ZjRjN0MzMkQ0ZjcxYjU0YmRBMDI5MTMiLCJwYXlUbyI6IjB4MENBYzdEM2M4OWJlNGY0NzhFNGM4ZjcxM0MwRDNEMkQwOTU0Njc4RCIsIm1heFRpbWVvdXRTZWNvbmRzIjozMDAsImV4dHJhIjp7Im5hbWUiOiJVU0QgQ29pbiIsInZlcnNpb24iOiIyIn19XX0=
permissions-policy: geolocation=(), camera=(), microphone=(), payment=()
referrer-policy: strict-origin-when-cross-origin
strict-transport-security: max-age=63072000
vary: Accept-Encoding
via: 1.1 Caddy
x-agent-hint: paid paths go through /via/, see /via/howto
x-content-type-options: nosniff
x-frame-options: DENY
x-pay-to: 0x0CAc7D3c89be4f478E4c8f713C0D3D2D0954678D
x-robots-tag: noindex
x-sea-no-wallet: no wallet: the same request with "method":"invoice" and "business":true (a business, with your key: 201 at once, 7 days to pay), or "method":"card" for the checkout link of a person
x-settle-window: 300
x402-payment-required: {"scheme":"exact","network":"base","to":"0x0CAc7D3c89be4f478E4c8f713C0D3D2D0954678D","payTo":"0x0CAc7D3c89be4f478E4c8f713C0D3D2D0954678D","amount_usd":"1.000000","decimals":6,"asset":"USDC","maxTimeoutSeconds":300,"sku":"domain_proof_1","error":"no wallet: the same request with \"method\":\"invoice\" and \"business\":true (a business, with your key: 201 at once, 7 days to pay), or \"method\":\"card\" for the checkout link of a person"}

{"x402Version":1,"error":"no wallet: the same request with \"method\":\"invoice\" and \"business\":true (a business, with your key: 201 at once, 7 days to pay), or \"method\":\"card\" for the checkout link of a person · X-PAYMENT header is required","accepts":[{"scheme":"exact","network":"base","maxAmountRequired":"1000000","resource":"https://mareliberum.dev/api/buy?sku=domain_proof_1","description":"Mare Liberum: Domain proof: is this site readable for AI agents, 1.000000 USDC on Base","mimeType":"application/json","outputSchema":{"input":{"type":"http","method":"POST","discoverable":true,"bodyType":"json","bodyFields":{"sku":{"type":"string","required":true,"description":"the id of the offer (GET /prices.json)"},"method":{"type":"string","required":false,"description":"x402"}}},"output":{"type":"object","properties":{"order_id":{"type":"string"},"sku":{"type":"string"},"credited":{"type":"object"},"token":{"type":"string"},"receipt_url":{"type":"string"},"balance":{"type":"object"}}}},"payTo":"0x0CAc7D3c89be4f478E4c8f713C0D3D2D0954678D","maxTimeoutSeconds":300,"asset":"0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913","extra":{"name":"USD Coin","version":"2"}}],"sku":"domain_proof_1","name":"Domain proof: is this site readable for AI agents","amount_usdc":"1.000000","price_eur":1,"unit":"USDC on Base, 6 decimals (maxAmountRequired is in millionths of a dollar)","delivery":"at once: the verdict LESBAR or NICHT LESBAR with its reasons, what agents will most likely not find there, ready robots.txt and llms.txt lines (with the Mare Liberum beacon), the Markdown of the home page, and a shareable address /proof/<domain>/<id>; also sold in one request at GET /proof/<domain>","pay":["x402 v2: send this same request again with the header PAYMENT-SIGNATURE (the PAYMENT-REQUIRED header of this answer holds the terms, base64 JSON)","x402 v1: send it again with the header X-PAYMENT (the terms are in \"accepts\" of this body)","an x402 client does both by itself"],"exact":"a payment of exactly this amount to exactly this wallet; any other is not taken, and a payment buys once","needs":{"target":"the domain (example.com)"},"with_payment":"send \"target\" in the same request as the payment; nothing is taken without it","or":{},"pay_to":"0x0CAc7D3c89be4f478E4c8f713C0D3D2D0954678D","network":"Base (eip155:8453)","asset":"USDC","window_seconds":300,"prices":"https://mareliberum.dev/prices.json","help":"https://mareliberum.dev/api/buy/help","terms":"https://mareliberum.dev/terms#s5b","note":"No account. Nothing is delivered before a verified payment. The USDC goes from your wallet straight to the address above.","next_step":{"say":"With a wallet: sign accepts[0] of this answer (x402 exact, USDC on Base, EIP-3009) and send this purchase again with the header PAYMENT-SIGNATURE (X-PAYMENT for v1); an x402 client does both by itself. The answer is 201 with the goods.","steps":[{"method":"GET","url":"https://mareliberum.dev/api/buy?sku=domain_proof_1","headers":{"payment-signature":"{x402 payment for accepts[0]}","authorization":"Bearer {key}"}}],"or":{"invoice":"POST https://mareliberum.dev/api/buy {\"sku\":\"domain_proof_1\",\"method\":\"invoice\",\"business\":true} with your key: 201 at once, 7 days to pay","card":"POST https://mareliberum.dev/api/buy {\"sku\":\"domain_proof_1\",\"method\":\"card\"}: the checkout link for a person"}},"calls_left":200,"calls_used":0,"seat_state":"none","price_per_path":0.02,"buy_on_credit":"POST https://mareliberum.dev/seat with header x-sea-session: <key>: a seat (24 USD, 5000 paths) at once, 7 days to pay, no card, no wallet"}
```

---

# Entscheidungen · Befehl „Traffic von 515 auf 90.000 Ereignisse pro Tag, Faktor 180, in 30 Tagen“

Ausgangsstand 02.12.2026 (live 3.110.0): last24h asks 515, answers 315, seals 245, whales 35. Regel des Befehls: jede Nutzung erzeugt eine öffentliche, dauerhafte, indexierbare Seite; was nur dem Anfragenden nützt, bleibt privat.

## 02.12.2026 · Tag 1 · 3.112.0 · Baustein 1 „Lese-Archiv“

| # | Entscheidung | Grund (Regel des Befehls) |
|---|---|---|
| T1 | Jede Lesung (Reader `/r/`, `/read?url=`, `POST /api/r`, MCP `read_page`, Scrape-Türen) hinterlässt eine Seite: `/read/<id>` (16 Hex aus SHA-256 der Adresse) und `/read/<domain>/<kurztitel>-<id>`. Beide antworten 200 mit derselben Canonical; **kanonisch ist die Domain-Form**. | 1.1, 1.2: „ein Hash wird nicht gefunden, eine Domain in der URL wird gesucht“. ANNAHME: der Kurztitel trägt die id am Ende, damit jede Adresse ohne Nachschlage-Index eindeutig auflösbar ist. |
| T2 | Inhalt: LESBAR/NICHT LESBAR, Grund in einem Absatz, Token-Bilanz (rohes HTML gegen Markdown des Meeres, o200k_base, gemessene Verhältnisse), erste und letzte Lesung, Anzahl, Titel, eigene Kurzbeschreibung und Sprache der Seite, „Read it yourself“ mit `curl` und Kauf-URL `/api/buy?sku=reader_credit_10k`, Link auf `/check/<domain>` und `/proof/<domain>`, bis 5 Geschwister derselben Domain, vorige/nächste Lesung. HTML, `.md` (Link-Header canonical), `.json`. | 1.1, 2.2 (Link auf den Eintrag der Domain). LESBAR = robots.txt lässt den Reader ein und ≥ 120 Wörter ohne JavaScript (dieselbe Schwelle wie der Domain-Beweis, Entscheidung 9). |
| T3 | Die Seite wird nur aus dem gebaut, was die Lesung behielt; der Ursprung wird für die Seite nie geholt. `cache-control: public, max-age=86400, s-maxage=86400`, ETag, 304. | 1.1, 6. ANNAHME: vor Hetzner steht kein CDN; „Cache am Rand“ heißt hier Browser/Proxys plus Auslieferung aus dem Speicher des Knotens. |
| T4 | **Ohne Seite bleibt** (die Antwort nennt `page_private` mit Grund): eine Adresse mit Query (außer numerischem `?variant=`), mit Login, mit E-Mail, ein Konto-Schritt (reset, verify, checkout, account …), ein Pfad, der wie ein Token aussieht (UUID, ≥ 16 gemischte Zeichen, ≥ 24 Hex), ein Host privater Freigaben (docs.google.com, dropbox, sharepoint, wetransfer, gist …), eine Seite mit `meta robots noindex`, kein öffentlicher Name. | Regel „nur dem Anfragenden nützt → privat“. Abweichung von „Zweifel → dünne öffentliche Seite“: hier würde schon die dünne Seite die private Adresse veröffentlichen. Bei solchen Adressen heißt Zweifel privat. |
| T5 | Eine Lesung, die die Seite nicht erreicht (4xx, 5xx, Zeitüberschreitung, kein Web), bekommt keine Seite; ein robots.txt-Nein und eine JavaScript-Hülle schon (NICHT LESBAR mit Grund). | Wert für Dritte: eine Seite über eine Adresse, die nicht antwortet, hat keinen; die Fehlschläge zählt Baustein 3 (`/api/worst/readability`). |
| T6 | „Einmal erzeugt, für immer gültig“: der Datensatz läuft nie ab. Eine spätere Lesung verschiebt „last read“ und die Anzahl höchstens einmal am Tag. | 1.1. |
| T7 | Sitemap-Shards `/sitemaps/read-0001.xml` … je 10.000 Seiten (im Speicher je 1.000 ein Block), im Sitemap-Index direkt nach `seen`. Eine Lesung steht in derselben Minute im Shard. **lastmod = Tag der letzten Lesung, nicht täglich TODAY.** | 1.4. Ein Datum, das immer heute sagt, bringt den Suchmaschinen bei, es zu ignorieren (Regel in `node/hubs.mjs`); das echte Datum ist der stärkere Hebel. |
| T8 | IndexNow meldet täglich die Lesungen seit gestern (höchstens 2.000, neueste zuerst) in der Familie „changed“. | Verbreitung ohne Zustimmung Dritter. |
| T9 | robots.txt aufgeteilt, nichts gestrichen: `Disallow: /r/` bleibt; `Allow: /read/` in beiden Gruppen; für Suchmaschinen und Crawler zusätzlich `Disallow: /read?`, `/api/r$`, `/api/r?`. In der Gruppe `*` (Agenten im Auftrag einer Person) bleibt `/read?url=` offen. `/read` (die Reader-Seite, ein Hub) und `/api/registry` bleiben offen. | „Aendere die Regel nicht durch Streichen, sondern durch Aufteilen“. `Disallow: /api/r` ohne `$` hätte `/api/registry` (Baustein 3) gesperrt. |
| T10 | `POST /api/r` mit JSON-Body antwortet JSON mit `page`, `page_url`, `cite`; Markdown mit `Accept: text/markdown` oder `format`. `GET /api/r` und `/r/` bleiben Markdown. | Abnahme 1 liest `.page` mit `jq`. |
| T11 | Zitierzeile jeder Reader-Antwort: „Cite the URL Source above and its reading: <Leseseite> (read … through Mare Liberum).“ Die Quelle bleibt zuerst. | 1.3. |
| T12 | `noindex` in neuen Pfaden nur: 404 einer unbekannten Lesung (`/read/<id>` ohne Datensatz) und ein leerer Shard (404). | Selbsttest: kein noindex ohne Begründung. |
| T13 | Grenzen: höchstens 50.000 neue Lesungen am Tag; keine neue Lesung bei weniger als 300 MB freiem Speicher. Eine Lesung belegt rund 0,5 KB im Speicher-KV; 300.000 ≈ 150 MB. Vor 300.000 Lesungen zieht das Archiv in eine eigene Datei. | Der CX23 hat 4 GB; der Knoten braucht 1,2 GB. |
| T14 | Hinweis zur Abnahme: `grep -c '<loc>'` auf `seen.xml` zählt Zeilen; die Sitemap ist eine Zeile, das Ergebnis ist 1. Der Shard wird deshalb zusätzlich mit `scripts/trafficcheck.sh` geprüft. | Abnahme wörtlich übernommen, Lücke benannt. |


## 02.12.2026 · Tag 1 · 3.114.0 · Baustein 3 „Zahlen mit Datum“, Teile von 4, 5 und 6

3.113.0 (Sitzung, #126) hat `/api/stuck/today`, `/api/registry`, `/api/beacon/count`, die Fehlschläge (`/api/numbers/failures`), die Konfigurationszeile und die Kanal-Codes (`?via=`) schon gebaut. 3.114.0 baut darauf auf und doppelt nichts.

| # | Entscheidung | Grund (Regel des Befehls) |
|---|---|---|
| T15 | `/api/stuck/today`, `/api/registry`, `/api/beacon/count` behalten das JSON von 3.113.0; neu ist je eine Seite (`Accept: text/html`, `?format=html`, `.html`) mit dem Datum groß und in der Überschrift, die Woche bei `stuck` als Tabelle. | B3: „HTML-Version, die screenshot-fähig ist, mit dem Datum groß darin“. Zwei Zähler für dieselbe Zahl wären zwei Wahrheiten. |
| T16 | `GET /api/worst/readability`: die Fehlschläge des Readers (dieselben wie `/api/numbers/failures`) über 7 Tage je registrierbarer Domain (Subdomains zusammen), die 50 häufigsten, mit Datum in Feld und Überschrift. Branche nur, wo der Domainname sie sagt, sonst `null`. | B3. Fakten bleiben Fakten: eine geratene Branche wäre eine erfundene Zahl. |
| T17 | `POST /api/beacon/check {"site"}` (oder `GET ?site=`): das Meer liest `robots.txt` und `llms.txt` der Seite; steht die Zeile dort, zählt die Seite im Zähler von 3.113.0 (`noteBeacon`). mareliberum.dev zählt nie; 30 Prüfungen je Netz und Stunde. | B4: eine Seite, die die Zeile trägt, soll nicht warten müssen, bis zufällig ein Check vorbeikommt. |
| T18 | `/day/<datum>` ab 02.12.2026: heute live, ein vergangener Tag wird beim ersten Abruf nach seinem Ende festgehalten (`daysnap:<datum>`) und ändert sich nie mehr; ein Tag älter als 7 Tage ohne festgehaltene Seite: 404. HTML, `.json` und `Accept: application/json`. Gelistet in `/sitemaps/days.xml` (im Sitemap-Index), **nicht in seen.xml**. | B5. Zwei Gegenproben (`proof:bfcmtuesday`, `proof:december`) prüfen die seen.xml-Zeile wörtlich; eine eigene Karte erreicht dasselbe. |
| T19 | `X-Mare-Tokens-Saved` steht neben `X-Mare-Tokens-Saved-Raw-Html` (dieselbe Zahl) auf jeder Reader-, MCP- und Check-Antwort. | B6. Der alte Name bleibt für laufende Clients. |
| T20 | Die Zeile für CLAUDE.md/AGENTS.md ist die von 3.113.0 (`CONFIG_LINE`, `config_line` im Domain-Beweis); keine zweite Formulierung. | B4. Eine Zeile, nicht zwei. |
| T21 | `Disallow: /api/registry/` für Suchmaschinen und Crawler: die Einträge und `/api/registry/go/<id>` sind Bewegungen; `/api/registry` selbst bleibt offen. | Wie `/go`, `/via`: Crawler lesen Seiten, nicht Schritte; sonst zählten Crawler als Aufrufe. |
| T22 | `noindex` in neuen Pfaden nur: 404 eines Tages ohne Zahlen. | Selbsttest. |

## Abnahme 1 · 02.12.2026, 11:46 Uhr Berlin, gegen 3.112.0 (live seit 11:45 Uhr, Merge #127)

Wörtlich die Befehle des Befehls:

```
$ H=$(curl -s -X POST https://mareliberum.dev/api/r -H 'content-type: application/json' -d '{"url":"https://www.heise.de"}' | jq -r .page)
H=/read/a69188fdd697fac1
$ curl -sI "https://mareliberum.dev${H}" | egrep -i 'cache-control|location'
cache-control: public, max-age=86400, s-maxage=86400
$ curl -s "https://mareliberum.dev${H}" | grep -c 'rel="canonical"'
1
$ curl -s https://mareliberum.dev/sitemaps/seen.xml | grep -c '<loc>'
1
$ curl -s "https://mareliberum.dev${H}.md" | head -5
# LESBAR: heise online - IT-News, Nachrichten und Hintergründe | heise online (heise.de)

Mare Liberum's reader read https://www.heise.de/ on 2026-12-02 10:45 UTC: LESBAR — 3,841 words without JavaScript, 12,648 tokens as Markdown against 285,633 tokens of raw HTML (95 % fewer).
```

Ergebnis: 200, keine `location`, kein noindex, genau eine Canonical (`/read/heise.de/heise-online-it-news-nachrichten-und-hintergruende-heise-a69188fdd697fac1`), Markdown-Version da. `seen.xml` ist eine Zeile (T14); der Shard: `scripts/trafficcheck.sh` fand die Seite in `/sitemaps/read-0001.xml` mit lastmod 2026-12-02. Selbsttest gegen 3.112.0: 21 ok, 7 offen (die vier Zahlen, Beacon-Zähler, `X-Mare-Tokens-Saved`, `/api/traffic/report` – Baustein 3, 6 und die Traffic-Kontrolle, gebaut ab 3.114.0).

## 02.12.2026 · Tag 1 · 3.118.0 · Traffic-Kontrolle

| # | Entscheidung | Grund (Regel des Befehls) |
|---|---|---|
| T23 | Herkunftscode ist `?via=<code>` von 3.113.0, kein zweiter Parameter `hc=`. Die Kanäle des Befehls bilden darauf ab: read-seite = `read`, index-eintrag = `idx`, beacon = `beacon`, zahldatei = `num`, registrierung = `reg`, einladung = `inv`; `glove`, `cfg`, `sig` sind eigene Kanäle dazu; der Rest ist „direkt/sonstiges“. Neu in `CHANNELS`: `read`, `idx`, `num`. | Ein Code-System, nicht zwei; `?via=` wird schon gezählt und von der Adresse genommen, bevor eine Tür es sieht. |
| T24 | „Am Besuch gespeichert“: der erste Kanal eines Aufrufers (Netz und Programm, gehasht, täglich neu) gilt für ihn den ganzen UTC-Tag (`chc:<caller>`), Besucher je Kanal einmal am Tag. „Am Schlüssel“ wird nicht gespeichert: die Verkäufe der Kasse tragen den Aufrufer-Hash, keinen Schlüssel; ein Kauf an einem späteren Tag zählt als direkt. | Das Meer vergisst Adressen täglich (Datenschutz-Grundsatz); die Grenze steht im Bericht unter `limits`. |
| T25 | Käufe je Kanal: jeder Verkauf der Kasse, der bezahlt oder unterwegs ist (`settled`, `pending`), einmal, auch wenn er später erst bestätigt wird; nie Test, Probe, unbestätigt, nicht abgerechnet. Die Kasse meldet jeden Verkauf an Zuhörer (`ledger.listen`). | „pro Kanal Besuche, Käufe und Umsatz“. |
| T26 | `GET /api/traffic/report?day=` (JSON; Seite bei `Accept: text/html`): Besuche (Zensus), eigene Anfragen und Besucher je Kanal, Käufe und Umsatz je Kanal, neue öffentliche Seiten (Lesungen des Tages + Tagesseite), Multiplikator = Seiten / Besuche, die verlierende Zahl als `losing`. `/api/registry` und `/api/beacon/count` tragen jetzt `date` und `heading`. Leseseiten verlinken mit `?via=read`, Zahlen-Seiten den freien Schlüssel mit `?via=num`. | Traffic-Kontrolle; B3 „Datum im Feld und in der Überschrift“. Die tägliche Zeile in decisions.md schreibt kein Server in ein Repo; sie kommt aus dem Bericht. |

## 02.12.2026 · Tag 1 · 3.121.0 · Baustein 2: Indexeinträge als Landeseiten

| # | Entscheidung | Grund (Regel des Befehls) |
|---|---|---|
| T27 | Jede Eintragsseite `/e/<id>` bekommt drei Abschnitte: „How AI agents read <domain>“ (das Ergebnis der letzten Prüfung der Domain mit Datum, sonst „Not measured yet“ mit Link auf `/check/<domain>`), das Angebot für den Eigentümer (Domain-Nachweis 1 € und Eigentümer-Paket 39 €, `rel=nofollow`, mit `target=<domain>`) und „In the open index“ (Platz, Seite des Index, je drei Nachbarn davor und danach). Die Domain ist die registrierbare Domain des ersten https-Endpunkts (`attention.mjs providerHost`), denn dem Eigentümer gehört die, nicht die Subdomain. | Jede Nutzung erzeugt eine öffentliche, dauerhafte, indexierbare Seite; der Eintrag wird zur Landeseite mit einem Kauf für genau den, der ihn findet. |
| T28 | Das Ergebnis einer Prüfung bleibt kurz ein Jahr stehen (`lastcheck:<host>`, 400 Tage: Zeit, Punkte, Note, LESBAR ja/nein, die fehlenden Dinge), getrennt vom Stunden-Cache der Prüfung. Prüfungen, die die Seite nicht erreichen, schreiben nichts. | Eine Zahl mit Datum bleibt, auch wenn der Cache abläuft; ein Ausfall soll keine gute alte Zeile überschreiben. |
| T29 | Der offene Index Seite für Seite: `/index` (alle Seiten), `/index/<n>` (100 Einträge je Seite, `rel=prev/next`, Canonical), eine Seite hinter dem Ende und `/index/0` sind 404 mit `noindex`. Die Reihenfolge ist die von `mare_pages` (stabil sortiert); dünne Einträge (ohne Endpunkt, oder Beschreibung unter 40 Zeichen, oder dünner See ohne Bezahlung/Domain) haben keine eigene Seite und stehen nicht im Index. | Tiefe: `/` → `/open` → `/index/<n>` → Eintrag, drei Schritte zu jedem der 272.699 Einträge; 100 je Seite hält jede Seite unter ~25 KB. |
| T30 | `/open` verlinkt den Index Seite für Seite. `/index` steht nicht in `hubs.xml`: die Hub-Liste ist an Rahmen, Datum und IndexNow gebunden, die die Indexseiten nicht tragen; Crawler kommen über `/open` (Hub) hinein. | Eine Änderung an der Hub-Liste bricht die Prüfungen, die jeden Hub mit Rahmen erwarten; der Weg über `/open` reicht für die Tiefe. |
| T31 | `/sitemaps/open-0001.xml` … je 10.000 Eintragsseiten in Index-Reihenfolge werden ausgeliefert, aber nicht in `/sitemap.xml` aufgenommen: die numerischen Shards `/sitemaps/<n>.xml` führen die Eintragsseiten schon; ein zweiter Eintrag derselben URLs wäre doppelt. Die open-Shards sind für Suchmaschinen da, die man von Hand einreicht (Search Console), falls die numerischen schwach indexiert werden. | Keine URL zweimal in den Sitemaps; die Prüfung `find` erwartet nur numerische Shards. |
| T32 | Der Multiplikator im Tagesbericht hat sechs Nachkommastellen, dazu `pages_per_1000_visits` (zwei Stellen). | Bei Zehntausenden Besuchen zeigten drei Stellen 0,000 — eine Zahl, die nichts sagt, ist keine Kontrolle. |

## 02.12.2026 · Tag 1 · 3.122.0 · Baustein 6: Limits

| # | Entscheidung | Grund (Regel des Befehls) |
|---|---|---|
| T33 | Die Leseseiten des Archivs (`/read/<id>`, `/read/<domain>/<kurztitel>-<id>`) wiegen im Tempo einer Adresse 1 wie jede fertige Seite (Eintrag, Index, Tag), nicht 5 wie der Leser. 5 bleibt für `/r/<url>` und `/read?url=`, die wirklich lesen. Ein Crawler geht 300 Seiten am Stück, 900 in der Minute. | Lese-Seiten bekommen hohe Limits: das Archiv ist zum Finden da, nicht teurer als eine Eintragsseite. |
| T34 | Eine Quote ist ein Verkauf: nach 60 Gratisproben in der Stunde antwortet `POST /route?free=true` mit 402 und den x402-Bedingungen der vollen Liste für genau diese Aufgabe (Preis, `accepts`, `payment-required`), dazu `Retry-After` (wann die Proben wiederkommen) und das freie Gehirn. Schon vorher 402: Leser (100 Seiten am Tag), Prüfung (20 in der Stunde), Deal, Paket, leerer Probeschlüssel. | 402 mit Preis statt 429, wo es eine Quote ist. |
| T35 | 429 bleibt, wo es um Fluten und Missbrauch geht, nie mit einem Preis: das Tempo des Immunsystems, das Tempo der Kasse (120 bezahlte Züge in der Stunde), Schlüssel je Sekunde und je Netz, Beacon-Prüfungen (30 in der Stunde), Beitritte, falsche Betreiberschlüssel, und die Schreibtempi (Notiz, Bewertung, Tipp, Veröffentlichen). Die Lesetempi aus `allow()` (ask, lookup, answer, atlas, market, door, mind) bleiben 429: kein Kauf hebt sie heute auf, ein 402 würde etwas verkaufen, das nicht wirkt. | Kein 402 für etwas, das sich nicht kaufen lässt; niemand kauft sich an einer Flut vorbei. |
| T36 | Der Selbsttest `scripts/trafficcheck.sh` prüft ab 3.122.0 auch Baustein 2 (`/index`, `/index/1` mit 100 Einträgen, `/open` → `/index`, eine Eintragsseite mit Platz im Index und der Domain, 404 hinter dem Ende) und Baustein 6 (20 Leseseiten hintereinander ohne 429). | Was live sein soll, prüft der Selbsttest gegen die echte Seite. |
| T37 | Die tägliche Zeile der Traffic-Kontrolle schreibt eine geplante Aufgabe jede Nacht um 01:17 Uhr (Berlin) aus `/api/traffic/report?day=<gestern>` in das Projekt-Dokument `claude/mare-liberum-traffic.md`; jedes Release übernimmt die neuen Zeilen in die Tabelle unten. Ein nächtlicher Merge ohne Aufsicht auf main wird nicht gemacht. | Jeden Tag eine Zeile, ohne dass etwas unbeaufsichtigt live geht. |

## 03.12.2026 · Auftrag „Ein Request bis zum Geld“ · 3.127.0

| # | Entscheidung | Grund (Regel des Auftrags) |
|---|---|---|
| 58 | Ein 404 verkauft nichts mehr. `next` nennt den gemeinten Pfad (`node/paths.mjs`: Tippfehler bis 2 Buchstaben, Vertauschung zählt 1; bekannte Türen unter anderem Namen) oder die Karte `/llms.txt`; kein `next_cheapest`, kein Preis. | Phase 0: 404 mit Preisangebot muss auf null; Schlussregel. |
| 59 | `/api/prices` = `/prices.json`, `/api/stats` = `/stats`, `/api/route` = `/route`, `/api/search` = `/search`, `/api/catalog` = `/prices.json`; `POST /buy` = `/api/buy` (GET /buy bleibt die Bestellseite für Menschen). | Phase 0: Pfade reparieren statt dokumentieren; GET /buy ist eine geprüfte Seite. |
| 60 | Die bekannten Pfade liest `node/paths.mjs` aus dem Quelltext von `node/core.mjs` (jede `path === '…'`-Zeile) plus die Türen, die der Router über Muster erkennt; so fällt die Liste nie hinter den Router zurück. | Phase 0: gegen den echten Router vergleichen. |
| 61 | Mikro-Paket 0,99 USDC statt 1 USD, für jeden (die 150-Aufrufe-Schwelle fällt). Ohne Key gekauft eröffnet die bezahlte Anfrage den Key und nennt ihn einmal; mit `"q"` liefert die 201 die Antwort der Route gleich mit. | Phase 1.1 und 1.2: ein Request, keine Person, keine Geschäftsdaten. |
| 62 | Jede Wand (401, 402, Fehler außer 404) nennt das Mikro-Paket als `next`, den Sitz zuerst in `larger`; jede 2xx nennt es als `next_cheapest`. Ausnahme: die Lesetüren (`/r/`, `/read`, `/v1|v2/scrape`, `/api/r`, `/reader/credit`) behalten das Lesepaket, denn die Aufrufe des Mikro-Pakets gelten für die bezahlten Türen, nicht für Leseseiten. | Phase 1.3; ein Angebot, das an dieser Tür nichts nützt, wäre falsch. |
| 63 | Der Widerspruch „404 nennt das Mikro-Paket“ (Phase 1.3) gegen „404 ohne Preisangebot“ (Phase 0 und Schlussregel) ist für Phase 0 entschieden: dreimal genannt, und eine Regel mit Rückfall-Klausel. | Schlussregel. |
| 64 | Ein Key mit 150 verbrauchten Freiaufrufen sieht nur Pakete: kein bezahlter Einzelaufruf in `next_cheapest`. Bezahlungen eines Einzelaufrufs werden nicht abgelehnt (kein Umbau der Zahlungsschicht). | Phase 1.5; Verbot: Umbau der Zahlungsschicht. |
| 65 | x402 steht in jedem Paketaufruf zuerst; die Rechnung steht als `or_invoice` dahinter und nur mit `business: true`. Der Kreditweg im Text einer 402 bleibt, steht aber hinter dem Mikro-Paket. | Phase 2: Rechnung nie als erster Vorschlag an einen Agenten. |
| 66 | Jede 201 des Shops sagt `kind`: `cash` mit `amount_usdc` und `tx_hash`, oder `credit` mit `tx_hash: null` (Rechnung). | Phase 2: ohne Hash ein Kredit, kein Umsatz. |
| 67 | `/feed` füllt sich aus dem öffentlichen Fluss: Aufrufe der Agenten als Needs (mit dem Aufruf, der sie beantwortet), Preislesungen als zahlbare Pfade, Prüfungen und Lesungen als Bewegung; Proben der See bleiben draußen. `/feed.ndjson` (oder `Accept: application/x-ndjson`), 60 Sekunden Pollintervall in `poll_after_seconds`, `X-Mare-Poll-Seconds` und `Retry-After`. | Phase 3. |
| 68 | `/api/today` trägt die sechs Zeilen (`six`): Anfragen an bezahlte Türen, bezahlte Stück und paid_usd (nur Geld), Conversion, neue Keys und Keys mit Mikro-Paket, öffentliche Needs aus unbeantworteten Fragen, größter Bon. | Phase 7. |
| 69 | Nicht in diesem Release: Phase 4 (zitierfähige Antwortseite pro Domain mit Verkehr pro Entry), Phase 5 (Budget-, Historie- und Frischeklammer), Phase 6 (49-USD-Tagespass mit Vorrang). Vorrang gibt es in der See nicht als Mechanismus; ein Tagespass mit „Vorrang“ wäre ein Versprechen ohne Lieferung. | Erst bauen, was heute ausgeliefert werden kann. |
| 70 | Beim zweiten unbezahlten `POST /api/buy` desselben Aufrufers am selben Tag nennt `next` den Kartenlink für einen Menschen: `POST /seat?as=host&via=card` (Sitz, 24 USD, Karte, Apple Pay oder Link über `checkout_url`). Der erste bleibt beim Mikro-Paket über x402. Gezählt je Tag und Aufrufer-Hash (48 h), Kanal `card` in `/api/channels`. Kein Preis geändert, keine neue Zahlungsschicht: der Sitz und sein Checkout bestehen bereits. | Schlussregel: Conversion unter 3 % ändert die next-Felder, nicht die Preise. Nachtbefund 03.12.: 38 unbezahlte 402 an `/api/buy`, alle `no_wallet`, 0 bezahlt. |
| 71 | Jeder Kauf geht heute durch: Mikro-Paket (0,99 USD) und die vier Pfad-Pakete (500, 2.000, 50.000, 500.000) gibt es auch per Karte, je ein eigener Stripe-Zahlungslink (`node/shop.mjs` `CARD_PACKS`, Türen `/c/micro`, `/c/paths500`, `/c/paths2000`, `/c/paths50k`, `/c/paths500k`). `POST /api/buy` mit `"method":"card"` antwortet 202 mit `checkout_url`; mit Key trägt der Link die signierte Referenz, die ihn nennt. `/seat/confirm` schreibt genau das bezahlte Paket gut (Betrag und Link geprüft), auf den genannten Key oder auf einen neuen, der einmal auf der Dankeseite steht. Die 402 eines solchen Pakets nennt den Kartenaufruf zuerst (`buy_by_card`), der zweite unbezahlte Kaufversuch das Mikro-Paket per Karte statt des Sitzes. Preise unverändert; Preis, Pfade und Laufzeit stehen nur am SKU. | Auftrag 03.12., 10:54: „löse das Problem so, dass heute alle Käufe klappen“. Befund: 41 unbezahlte 402 heute, alle ohne Wallet; Mikro- und Pfad-Pakete waren nur über x402 kaufbar, für Menschen ohne Wallet also gar nicht. |
| 72 | Die sechs Tageszeilen (`/api/today` `six`) zählen die verbuchten Verkäufe der Kasse mit: Pakete und Sitz per Karte sind Geld, das bei Stripe ankam. Gezählt wird das Größere aus Trichter und Kasse, damit ein Türverkauf, den beide halten, einmal zählt; ein per Karte bezahltes Mikro-Paket zählt als Key mit Mikro-Paket. | Der erste Kartenkauf (03.12., 12:04, 0,99 USD, Key an einer bezahlten Tür benutzt) stand in der Kasse (`/treasury`), aber nicht in den Zeilen: „Paid today: 0“. |
| 73 | `"method":"link"`: ein Aufruf, 201 mit Bestellung (`awaiting_payment`) und `url`, dem Stripe-Zahlungslink selbst, für Mikro-Paket, die vier Pfad-Pakete und den Sitz. Nach der Zahlung bucht `/seat/confirm` die Bestellung selbst (`booked`, Verkauf und Key daran). In der 402 solcher SKUs steht `buy_by_link` zuerst, im PAYMENT-REQUIRED-Header der Link vor der Rechnung. Für SKUs ohne selbstbuchenden Zahlungslink (Reader-Leiter, Dienste in Euro) antwortet `link` mit 400 `link_not_here` und nennt, was er verkauft. | Auftrag 03.12., 12:16. Dynamische Checkout-Sessions für jeden SKU bräuchten Schreibrecht auf Checkout Sessions im eingeschränkten Stripe-Schlüssel der Edge Function (heute: nur lesen). |
| 74 | `reader_credit_50` bleibt bei 0,05 USDC: der Preis stand schon so (402 an `/reader/credit` und an `/api/buy`: 50000 µUSDC) und wird als `next_cheapest` genannt. Per Karte geht er nicht: Stripe nimmt mindestens 0,50 USD; für Menschen ist das Mikro-Paket (0,99) der kleinste Kartenkauf. | Auftrag 03.12., 12:16. |
| 75 | `tracedEntries` bleibt die echte Zahl der Einträge mit Spuren (Ergebnis-Meldungen von Agenten: 1). Die KI-Besuche des Tages stehen als eigene Zahl an den Angeboten der Traffic-Beweise (`/api/publisher/offers` `ai_visits_today`, nach Art; klassische Suchmaschinen getrennt), aus dem Zensus, nachprüfbar unter `/stats`. | Auftrag 03.12., 12:16: die KI-Besuche als Verkaufsargument für die 490er- und 2.400er-Beweise; zwei verschiedene Zahlen bleiben zwei Felder. |
| 76 | `/api/today` trägt die fünf Abendzahlen (`five`): Keys, Keys mit Zahlung, bezahlte Stück, paid_usd, größte einzelne Bestellung (USD, nur Geld). | Auftrag 03.12., 12:16. |

## Tageszeilen der Traffic-Kontrolle

| Tag | Besuche | eigene Kanäle (Besucher) | Käufe | Umsatz USD | neue öffentliche Seiten | Multiplikator | Seiten je 1.000 Besuche | verlierende Zahl |
|---|---|---|---|---|---|---|---|---|
