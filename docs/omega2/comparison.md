# Zwölf Aufgaben, mit und ohne das Meer (23. Dezember 2026)

Zwei Agenten desselben Modells (Claude Haiku) bekamen dieselben zwölf Aufgaben, die vorher festgelegt waren: einer nur mit seiner eigenen Suche, einer mit derselben Suche und dem Meer daneben (`/brain?fmt=beside`, live 3.255.0). Die Wahrheit stand vorher aus den Quellen selbst fest. Je Arm ein Lauf: Das zeigt Fehler und beweist keinen Vorsprung.

| | eigene Suche | mit dem Meer daneben |
|---|---|---|
| beantwortet | 11 von 12 | 12 von 12 |
| richtig | 10 | 12 |
| Aufrufe ins Netz | 25 | 29 |
| Zeit für alle zwölf | 132 s | 103 s |
| mittlere Aufgabe | 5,4 s | 8,2 s |
| Tokens des ganzen Laufs | 223.000 | 209.000 |

- **Gewonnen durch das Meer:** der Kurs USD/JPY von heute. Die eigene Suche fand nur den vom 18. Dezember und rechnete ihn aus.
- **Gewonnen ohne sein Zutun:** die Version von vite mit ihrem Tag. Beide mussten selbst suchen, der eine Agent fand sie, der andere gab nach fünf Aufrufen und 56 Sekunden auf. Daran hängt auch der Vorsprung in der Gesamtzeit.
- **Verloren:** Fünfmal hatte das Meer nichts und einmal etwas Falsches (das Paket `date` statt `vite`). In diesen Fällen kostete es nur Zeit; darum ist die mittlere Aufgabe langsamer.
- **Nicht gemessen:** andere Modelle, mehrere Läufe, die alten vierzig Aufgaben.

## Was danach geändert wurde (3.256)

| Aufgabe | vorher | jetzt |
|---|---|---|
| Version und Tag eines Pakets | Paket `and` oder `date`, als geprüft bezeichnet | richtiges Paket, Tag aus deps.dev |
| PostgreSQL `40P01` | nichts in der Zeit | Name aus der Liste, aus der PostgreSQL gebaut wird, und was zu tun ist |
| neueste Node.js 24 mit Datum | ein Blogtext | Version und Tag |
| Ist GitHub in Betrieb? | nichts oder ein fremdes Projekt | die Statusseite selbst |
| Feiertage im Januar 2027 nach Ländern | eine Trefferliste | Tag, Name und Länder |
| Was kostet Tavily? | Treffer zu „open source licences“ | Suche nach dem, was gefragt war |
| Server, der PDF liest | Startbefehl ohne Herkunft | mit der Adresse des Quelltexts |

Festgehalten in `tools/exact-proof.mjs` und `tools/against-proof.mjs`.

# Zwölf neue Aufgaben (24. Dezember 2026, 3.258.0 live)

Andere Aufgaben als am Tag davor, Wahrheit vorher aus den Quellen festgehalten (`artifacts/omega/duel-2026-12-24/`). Wieder zwei Agenten desselben Modells (Claude Haiku), ein Lauf je Arm. Beide hatten diesmal nur die Suche und durften keine Seiten öffnen.

| | eigene Suche | mit dem Meer zuerst |
|---|---|---|
| richtig und aktuell | 9 von 12 | 11 von 12 |
| veraltet oder falsch | 3 (fastapi drei Wochen alt, Kurs vom September, Log4j 2.17.0 statt 2.15.0) | 1 (Kurs vom 18. statt vom 23. Dezember) |
| Aufrufe ins Netz | 12 | 20 |
| Zeit für den ganzen Lauf | 58 s | 108 s |
| Tokens des ganzen Laufs | 172.000 | 164.000 |

- **Gewonnen durch das Meer:** Paketversion mit Tag, Cloudflares eigene Statusseite, die Voreinstellung von nginx aus dem Handbuch. Je ein Aufruf.
- **Verloren an Zeit:** Bei sieben von zwölf hatte das Meer in den Worten des Agenten nichts, und die Suche kam danach dran statt daneben. Darum fast die doppelte Zeit. Eine Anweisung „erst das Meer, dann die Suche“ kostet mehr als „beide zugleich“.
- **Warum es nichts hatte:** Zusatzwörter. „EUR CHF“ wird beantwortet, „ECB reference rate EUR CHF latest“ nicht; „PostgreSQL error 57014“ ja, „PostgreSQL error code 57014 name reason“ nein. Dazu drei fehlende Klassen: bewegliche Feiertage, HTTP-Kopfzeilen, erste behobene Version zu einer CVE. Das ist die Arbeit für 3.260.

## Was danach geändert wurde (3.260, live seit 24. Dezember, 23:28 Uhr)

| Aufgabe | vorher | jetzt |
|---|---|---|
| Grenze eines Dienstes („AWS Lambda max timeout“) | die alten 900 Sekunden aus Blogtexten | 1.800 Sekunden, von der Seite des Herstellers |
| Preis eines Modells | nichts oder veraltet | Preis, Fenster und Tag, täglich gelesen |
| beweglicher Feiertag | nichts | Tag, Datum und Länder |
| erste behobene Version einer CVE | eine Beschreibung ohne Version | alle Zweige mit ihrer Version |
| „ist dieser Shop echt?“ | nichts | Firma, Register, USt-Nummer, Alter der Domain |
| offene Alternative zu einem Dienst | eine Trefferliste | drei Programme mit Lizenz und Nutzung |

Sechster Fragensatz, nie zuvor gestellt: 26 von 40 in den ersten Minuten nach dem Start, 30 von 40 zehn Minuten später. Was in den ersten Sekunden fehlte, steht seit 3.261 bereit.
