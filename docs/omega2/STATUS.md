# OMEGA II · Abschlussboard

Erzeugt von `tools/omega2-status.mjs`, nie von Hand. Gelesen am 2026-12-24 22:43 UTC vom laufenden Knoten (3.260.0). Dieselben Zeilen für Programme: `docs/omega2/status.json`.

„erreicht“ heißt: Die gemessene Zahl trifft das Ziel. „Abstand“: gemessen und darunter. „unknown“: nicht gemessen, oder die Quelle antwortete nicht. „blocked_external“: Jemand anderes muss handeln. Eigene Proben und eigene Käufe stehen nirgends als fremd.

| Dimension | Heute gemessen | Ziel | Stand | Beleg oder wer handeln muss |
|---|---|---|---|---|
| Anforderungen aus OMEGA I | 109 von 142 durch eine Prüfung gehalten, 14 teilweise, 7 da und unbewiesen, 6 fehlen, 6 brauchen andere | alle Abnahmen der 27 Organe | Abstand | `docs/omega/OMEGA_STATUS.md` |
| Güte, Tokens, Zeit | 189 von 240 blinden Fragen richtig, 15 behauptet und falsch (3.260.0, live), mittlere Antwort in 1.056 ms; zwölf Aufgaben je ein Lauf: 12 statt 10 richtig, 209.000 statt 223.000 Tokens | die Tore aus §3: besser als die eigene Suche, belegt mit mehreren Läufen und Modellen | Abstand | `docs/omega2/blind/README.md`, `docs/omega2/comparison.md` |
| Fremde Arbeitssitzungen | 40 am letzten vollen Tag (1,7 in der Stunde), 302 in sieben Tagen | 1 Mio. in der Stunde (Nachfrageziel) | Abstand | <https://mareliberum.dev/sessions>, <https://mareliberum.dev/open.json> |
| Agenten, Auftraggeber, Einbauten | 2.398 Host-Programme öffneten in sieben Tagen eine Tür, 284 davon brachten eine Aufgabe, 1 meldeten, dass es half; mit Guthaben arbeitende Auftraggeber gestern: 0 | je Kanal bis zur fremden Aufgabe, Rückkehr und Zahlung | Abstand | <https://mareliberum.dev/adoption>, <https://mareliberum.dev/installs> |
| Rückkehr, Weitergabe, Wachstum | 55 von 284 Sitzungen kamen in sieben Tagen wieder (19 %), 0 durch einen anderen Agenten; die letzten 6 vollen Tage zu den 6 davor: 0,48 | ein Faktor, der über 1 bleibt | Abstand | <https://mareliberum.dev/adoption>, <https://mareliberum.dev/open.json> |
| Fremde Zahlungen und Erstattungen | 0 fremde Zahlungen, also auch nichts zu erstatten; eine eigene Probe über 0,99 USD zählt nicht | ein Weg, auf dem Fremde wirklich zahlen | Abstand | <https://mareliberum.dev/treasury> |
| Geldeingang, Umsatz, Marge | Geldeingang von Fremden 0,00 USD, Umsatz 0,00 USD, Kosten 10,10 EUR im Monat für den Server | 500.000 EUR bis zum 31.12.2026 | Abstand | <https://mareliberum.dev/treasury>, <https://mareliberum.dev/open.json> |
| Deckung und offene Lücken | 0,00 Perlen im Umlauf, also keine offene Verbindlichkeit; ihr Buch geht auf; 0 von 8 kritischen Befunden (P0) offen; auf Kredit geliefert und nicht bezahlt: 72 USD (Forderung, kein Geld) | keine neuen ungedeckten Ansprüche, keine kritische Lücke | erreicht | <https://mareliberum.dev/pearls>, <https://mareliberum.dev/treasury>, `docs/omega/status/omega2.json`, `docs/omega/threat-model.md` |
| Last, Zeit, Fehler, Kosten | S1 (OMEGA II: 100 Aufrufe in der Sekunde): 100 Anfragen in der Sekunde über 40 s, 95 von 100 in 79 ms, 0 Fehler (3.260.0, eigene Maschine); erreichbar seit 2026-12-23: 100,00 % | S4 und S5: 100 bis 278 Aufgaben in der Sekunde und mehr, auf mehreren Maschinen | Abstand | `artifacts/omega/load-2026-12-24/3.260-100.json`, <https://mareliberum.dev/uptime> |
| Wege nach draußen | 5 live, 2 gesendet und ohne Antwort, 1 vorbereitet, 0 bezahlt | fremde Einbauten, die arbeiten | blocked_external | `docs/omega2/partner-pipeline.md`, wartet auf: OpenAI (App in Prüfung), neun Partnerprogramme (Antwort), Daouda (npm-Konto, Moltbook-Zugang, Ja zu beacon.host) |

**1 von 10 erreicht.** Solange hier eine Zeile offen ist, ist der Auftrag nicht erledigt.
