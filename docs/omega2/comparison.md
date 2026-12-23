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
