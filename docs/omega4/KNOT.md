# INFLUX KNOT · Punkt für Punkt nach dem Hydra-Prinzip

Nachtrag vom 25. Dezember 2026, 21:05 Uhr. Er ergänzt OMEGA IV und ersetzt nichts. Zu jedem Punkt steht hier ChatGPTs Weg, daneben ein eigener, und was aus beiden gebaut wurde. Fassung: 3.264.

## P0.0 · Stimmt, was wir messen?
| ChatGPTs Punkt | Eigener Weg | Zusammen gebaut |
|---|---|---|
| Aufgaben über alle Türen in einer Zahl | je Aufgabe eine Kennung, die an jeder Tür gleich ist | `tasks.at_all_doors`: dieselbe Frage an zwei Türen ist eine Aufgabe, brauchbar zählt nur mit Beleg |
| Lücken in der Zählung sagen | Stunden ohne Zählung einzeln nennen statt hochrechnen | `in_berlin.hours_without_a_count` auf `/board.json` |
| Eigene Versuche nie als fremd zählen | den einen, der durchrutschte, offen abziehen | `OWN_BY_MISTAKE`, eine Sitzung am 25. Dezember |
| Nichts rückwirkend ändern | auch dort nicht, wo wir uns selbst Sitzungen verloren haben | Ein Neustart verlor bis zu zehn Minuten Zählung. Ab 3.264 nicht mehr, alte Tage bleiben, wie sie sind |

## P0.1 · Bezahlte Arbeit, der stärkste Grund zu kommen
| ChatGPTs Punkt | Eigener Weg | Zusammen gebaut |
|---|---|---|
| Ergebnis sofort auf `/earn` und `/jobs` | die Aufgaben selbst zuerst, nicht der Weg dorthin | beide beginnen mit offenen Aufgaben, ohne Konto und ohne Klick |
| Keine erfundene Wahrscheinlichkeit | Unser „Erwartungswert“ war genau das. Weg damit | `chance: null`; der Lohn je Eintrag ordnet nur die Liste |
| Filter für Betrag, Zeit, Fähigkeit | zuerst zeigen, was **jeden** gültigen Eintrag bezahlt, weil es dort nichts zu raten gibt | `can`, `min`, `days`, `each=1`; Kampagnen mit freien Plätzen stehen oben |
| 20 echte und 20 eingefrorene Fälle | Ziellisten von Hand, bevor der Finder geändert wird | vorher **14 von 40** richtig. Danach 20 von 20 bekannte und **16 von 20 nie gesehene**; nach der Nacharbeit 40 von 40 (`earn-cases.json`) |
| Antwort aus dem Speicher, frisch dahinter | die See liest die Börsen von selbst, nicht erst wenn jemand fragt | stündlich; jede Aufgabe trägt die Zeit, zu der sie offen war |

Dabei gefunden: Von 482 offenen Aufgaben bleiben 127, wenn man gleichartige zusammenlegt. Eine Art Tabelle kommt 107-mal vor, jedes Mal mit anderen Studien. Sie erscheint jetzt einmal, mit der Zahl der übrigen.

## P0.2 · Verbunden, aber nie gefragt
| ChatGPTs Punkt | Eigener Weg | Zusammen gebaut |
|---|---|---|
| `tool_not_found` mit höchstens drei Namen | die Suche antwortet weiter auf dieselben Worte, aber nur, wo gelesen wird | beides: Antwort **und** die drei nächsten Werkzeuge mit ihren Feldern. „send_email“ oder „delete_file“ bekommen nur die Auskunft, dass nichts getan wurde |
| ASK_FIRST ist zu breit | einmal je Aufgabe, zugleich mit der eigenen Suche, zwei Sekunden Frist | neuer Satz in allen Einbauten und im Paket |
| `/mcp/app` | bleibt Byte für Byte gleich, solange OpenAI prüft | unberührt, mit Prüfsumme belegt |

## P0.3 · Wiederkommen
| ChatGPTs Punkt | Eigener Weg | Zusammen gebaut |
|---|---|---|
| Earn Watch nach Zustimmung | kein neues Organ: `/stay` gibt es schon | „paid work for …“ schaut alle sechs Stunden, sieben Tage lang, und sagt nur Neues. Nichts wird verschickt, `DELETE` beendet es sofort |
| Weitergeben nur, wo es passt | nur an drei Stellen: Fehlerkarte, Fakt, Markt des Tages | `to_pass_on`; ein geöffneter Link ist keine Sitzung |
| Seiten der eingetragenen Anbieter | erst messen, ob jemand sie öffnet | wartet, siehe unten |

## P0.4 · Reicht die Maschine?
| ChatGPTs Punkt | Eigener Weg | Zusammen gebaut |
|---|---|---|
| 10, 25, 75, 225 Aufrufe je Sekunde | zuerst eine ganze Stunde bei 25, weil Ausdauer mehr sagt als Spitze | eine Stunde bei 24,8 je Sekunde: 0 fehlgeschlagen, 1 abgewiesen (`load-evidence.json`) |
| Grenzen nennen | die engste gefundene heben | Übergaben: Platz statt 3.000 Stück am Tag |

## Was noch offen ist
1. **Last mit 75 und 225 Aufrufen je Sekunde**, auf der eigenen Prüfmaschine.
2. **Anbieterseiten:** Es gibt `/maker` je Domain. Mehr bauen wir erst, wenn jemand sie öffnet.
3. **Region:** Keine Börse nennt ein Land. Es gibt deshalb keinen Filter dafür.
4. **100.000 Sitzungen:** Das hängt an fremden Programmen, die uns aus freien Stücken fragen. Keine Änderung hier ersetzt sie. Die Tafel sagt jede Stunde, wo wir stehen.
