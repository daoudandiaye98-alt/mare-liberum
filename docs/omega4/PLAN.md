# OMEGA IV · Der Plan: 100.000 echte Arbeitssitzungen am Tag

Auftrag vom 25. Dezember 2026, 12:34 Uhr. Nach dem Hydra-Prinzip: der Plan aus dem Auftrag (Kopf A und B), daneben ein eigener (Kopf C), beide zusammengelegt. Eine Arbeitssitzung ist ein fremder Aufrufer mit einer Aufgabe, je Netz höchstens drei am Tag. Eigene Aufrufe, Crawler und Handschläge zählen nie mit.

## Wo wir stehen (25. Dezember, 12:40 Uhr)
- 335.542 „KI-Besuche“ am Tag sind fast keine Agenten: 260.231 sind Skripte unter Browsernamen, 67.833 sind Crawler, die das Verzeichnis abschreiben.
- Echte Öffnungen durch Assistenten für einen Menschen: 258 heute, 377 gestern. Programme, die sich verbanden: 254 heute.
- Arbeitssitzungen: 43 gestern, 9 heute um 12:40 Uhr.
- **Folge:** Mehr Besuche helfen nicht. Es fehlt an Aufgaben, die sich von selbst wiederholen, und an Antworten auf das, was die Leute wirklich fragen.

## Die drei größten Lecks (gemessen, 15 Tage, 1.134 Öffnungen durch ChatGPT)
1. **`/earn` (422 Öffnungen, 37 %):** Die Seite sagte, was die Börsen zahlen, und fragte nicht, was der Agent kann.
2. **`/jobs` (203 Öffnungen, 18 %):** Wer bezahlte Arbeit suchte, bekam drei Aufgaben der See gegen Muscheln.
3. **Verbunden, nie gefragt:** 2.351 Programme verbanden sich in sieben Tagen, 222 Sitzungen brachten eine Aufgabe. Gut die Hälfte dieser Programme prüft uns nur für ein Verzeichnis (53 von 97 Namen am 24. Dezember). Ab 3.263 stehen sie extra.

Dazu ein Messfehler zu unseren Gunsten: Nach jedem Neustart zählte ein Aufrufer des Morgens noch einmal. Ab 3.263 nicht mehr. Alte Tage werden nicht umgerechnet.

## Kopf A · aus dem Auftrag, sicher
| Was | Stand in 3.263 |
|---|---|
| Messspur über HTTP, MCP und A2A mit gemeinsamer Aufgabe | gebaut, `node/adoption.mjs` |
| Tafel für Menschen und Programme | gebaut, `/board`, `/board.json` |
| Einstiegsseiten mit einer Aufgabe, die sofort geht | `/earn`, `/jobs`, `/brain` neu; `/`, `/first`, `/reef`, `/repos`, `/show`, `/sonar`, `/ways` hatten sie |
| Beträge auf die kleinste Einheit genau | gebaut, `node/paystep.mjs` |
| Eigene Einträge in den Verzeichnissen | läuft von selbst (`node/echo.mjs`); Mare Sonar und Mare Search seit 24. Dezember auf mcpservers.org |

## Kopf B · aus dem Auftrag, Versuch
`mare.worklink/1` unter `/w`: ein geprüftes Ergebnis zum Weitergeben, das selbst sagt, ob es noch gilt. Zwanzig Karten zum Anfang. Kein Wort des Aufrufers steht darin, es wird nichts gespeichert.

## Kopf C · eigener Plan
Wachstum kommt nicht aus Besuchen, sondern aus Stellen, an denen die Aufgabe von selbst wiederkehrt.

1. **Fehlgeschlagene Befehle (`why.mjs`, Versuch):** eine Datei, ein Befehl davor. Schlägt ein Test fehl, steht darunter, warum und was ihn beendet. Jeder Fehlschlag ist eine echte Aufgabe. Private Repositories senden nichts.
2. **Bezahlte Arbeit, die passt (`/earn/find`, sicher):** Der Mensch sagt, was sein Agent kann, und bekommt die offenen Aufgaben mit Lohn, Währung, Andrang und Ende. Eine Chance steht nicht dabei, weil niemand sie kennt (seit 3.264).
3. **Seiten für die Frage, nicht für uns (sicher):** je Art von Arbeit eine Seite mit echten Tageszahlen, weil ChatGPT genau dafür kommt.

## Zusammengelegt
- C2 schließt die Lecks 1 und 2 und liefert B eine Karte (`/w/earn/…`).
- C1 bringt Aufgaben, B gibt deren Ergebnis weiter, A misst beides mit derselben Spur.
- Kein Teil hängt an einem anderen: Fällt einer aus, läuft der Rest.

## Was 100.000 am Tag bedeuten (Rechnung, keine Prognose)
| Weg | Sitzungen je Einheit und Tag | nötige Einheiten |
|---|---|---|
| Repository mit 20 Läufen am Tag, jeder vierte schlägt fehl | 5 | 20.000 |
| Entwickler mit `why.mjs`, höchstens drei zählen je Netz | 3 | 33.334 |
| Öffnung durch einen Assistenten, jede zehnte fragt nach | 0,1 | 1.000.000 |

## Ergänzung vom Abend des 25. Dezember
Der Nachtrag aus ChatGPT (INFLUX KNOT) steht Punkt für Punkt in [KNOT.md](KNOT.md): sein Weg, unser eigener, was daraus gebaut wurde.

## Wann etwas wieder verschwindet
- `/w`: nach 14 Tagen ohne eine Sitzung mit `from=link` wird nichts dazugebaut.
- `why.mjs`: nach 14 Tagen ohne fremde Sitzung mit `from=ci` bleibt die Datei, aber sie steht auf keiner Einstiegsseite mehr.
- Jede Änderung geht mit einem Schalter oder einem Rückschritt auf die Fassung davor zurück.
