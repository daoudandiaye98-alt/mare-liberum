# OMEGA III, zweiter Kopf: der eigene Plan und was aus beiden wurde

Stand 25. Dezember 2026. Der Auftrag (Revision B) nennt für jeden Punkt einen Weg. Hier steht daneben der eigene, aus Sicht eines Agenten, der das Meer selbst benutzt, und was am Ende gebaut wurde.
Kein neues Organ: alles sitzt in vorhandenen Teilen. „Belegt“ heißt: ein Beweis im Ordner `tools`, der ohne die Regel rot wird.

| Punkt | Weg des Auftrags | eigener Weg | gebaut | belegt durch |
|---|---|---|---|---|
| L0.1 Startseite zeigt 0 Fäden | letzten Stand mit Alter zeigen | eine Zahl, die noch nicht gelesen ist, darf gar nicht erst eine Zahl sein: `null` bis in die Seite | beides: unbekannt bleibt leer, ein alter Stand trägt sein Alter | `coldstart` |
| L0.2 Schritt vor dem Bezahlen | jedes Feld prüfen | umgekehrt fragen: was müsste gleich sein, damit man bezahlt? Alles andere ist ein Nein | nur gleicher Artikel, gleiche Währung, gleicher Preis und frisch gelesen führt zu „ja“ | `paystep` |
| L0.3 Vorrang bei Andrang | Rang nur aus geprüftem Zusammenhang | feste Plätze je Klasse: Bezahlen und Gesundheit können nicht verhungern, auch wenn der Rang falsch wäre | beides | `crowd` |
| L0.4 Geld nach einem Absturz | Buch und Ausgang nachspielen | die Buchung sagt vor der Leistung, dass sie begonnen hat; ein zweiter Schreiber wird ausgesperrt | beides, mit Abschüssen mitten in 20.000 Aufrufen | `microflow` |
| L1.1 drei Einstiege | drei Produkte beschreiben | zuerst sagen, wann ein Aufruf sich nicht lohnt. Wer die Antwort kennt, verliert hier Zeit | beides auf `/first` und in der kurzen Anleitung, je eine echte Frage zum Ausprobieren | `entries`, `prices` |
| Bauende | Fehlermeldung → Quelle → eine Zeile | die Zeile gehört in das Feld, das ein Programm liest, nicht in den Text darunter | 170 Fehler, jeder ausprobiert oder auf der Seite des Herstellers nachgelesen; dazu 32.911 Zeilen für das Terminal | `reef`, `commands` |
| Forschung | mehrere unabhängige Quellen | was ein Modell falsch gelernt hat, ist das, was sich mit dem Jahr ändert: Gebühren, Schwellen, Fristen | eigene Tabelle, jede Zahl auf der Seite dessen, der sie festlegt; sie fällt heraus, sobald die Seite etwas anderes sagt | `servicelimits` |
| falsche Antworten | Fehler je Klasse messen und beheben | neun Gründe, eine Zeile nicht für die Antwort zu halten; lieber keine als eine falsche | 14 von 15 falschen aus Satz 7 zurückgehalten, von 200 richtigen eine verloren | `doubt`, Fragensatz 7 |
| L1.2 Prüfung von außen | unabhängiger Läufer | ein Skript, das nur liest und das jeder ausführen kann | `tools/outside.mjs`, 29 Türen | `docs/omega3/outside.json` |
| §4.1 Ereigniskette | Kette bis zur Zahlung | dazu der Grund, warum jemand aufhört: ohne ihn weiß man, wo, aber nicht, was zu tun ist | brauchbares Ergebnis, Preis gesehen, Kauf begonnen, bezahlt, geliefert, und fünf Gründe für das Ende | `adoption` |
| MF0 ein Preis | eine Tabelle | die Tabelle liest jede Zahl aus dem Teil, der sie abbucht | `GET /quote`, und die Anleitung daraus: 3.300 statt 137.000 Zeichen | `prices` |
| Rechnung für Unbekannte | nur mit Prüfung | ein Vorgeschmack sofort, der Rest mit der Zahlung; so entsteht keine Schuld | 100 Aufrufe auf Vertrauen, sonst erst zahlen | `shop`, `credit` |
| §5.6 Tagesbild | alle Felder täglich | was niemand gemessen hat, heißt `null` und nie 0 | `tools/sprint.mjs` schreibt es, `docs/omega3/SPRINT.md` zeigt es | `sprint` |

## Was der eigene Plan nicht kann

- Er ersetzt keine Nachfrage. In den sieben Tagen bis zum 25. Dezember brachten 217 fremde Sitzungen eine Aufgabe, keine davon hat bezahlt.
- 500.000 EUR bis zum 31. Dezember sind bei diesem Stand 72.286 EUR am Tag. Das trägt kein Mikropreis bei dieser Reichweite; die Rechnung steht in `sprint.json` und ist keine Vorhersage.
- Mehr als ein lesender Prozess (S3 und höher) ist noch nicht gebaut. Bis dahin endet eine Maschine bei rund 160 bedienten Anfragen in der Sekunde, das ist das Dreitausendfache der heutigen Nachfrage.
