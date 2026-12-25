# OMEGA III · Sprintbericht

Erzeugt von `tools/sprint.mjs` am 2026-12-25 18:44 UTC, Fassung 3.263.0. Was nicht gelesen wurde, steht als „nicht gemessen“ und nie als Null. Eigene Aufrufe und eigene Zahlungen zählen nirgends mit.

## Geld
| | |
|---|---|
| Zahlungen von anderen | 0 |
| Geldeingang von anderen | 0,00 USD |
| offene Forderungen | 72,00 USD, überfällig und nicht zu erwarten |
| feste Kosten im Monat | 10,10 EUR |
| Ziel | 500.000 EUR bis 31.12.2026, es fehlen 500.000 EUR, das sind 80.946 EUR am Tag |
| Gebühr der Karte beim kleinsten Paket | 30,9 %, unter 5 % ab 7,15 EUR je Kauf |

## Nutzung durch andere, sieben Tage
| Schritt | Zahl |
|---|---|
| Programme, die eine Tür öffneten | 2.433 |
| Sitzungen mit einer Aufgabe | 239 |
| davon wiedergekommen | 55 |
| sagten, dass es half | 0 |

## Güte und Türen
| | |
|---|---|
| neue Fragen, vorher nie gestellt | 63 von 100 richtig, 15 falsch behauptet, 22 offen gelassen (3.260.0, docs/omega2/blind/set-7.json) |
| Türen von außen | 33 von 33 hielten (3.262.0) |
| Last | 300 Anfragen in der Sekunde one process on two cores that it shares with the crowd: 230 bedient, 68 abgewiesen |

## Tore
| Tor | Stand | Beleg | Grenze | nächster Schritt |
|---|---|---|---|---|
| MF0 Einheit, Preis, Freigrenze und Zahler je Tür | bestanden | node/tariff.mjs, tools/prices-proof.mjs, node/pricever.mjs | gilt für die sieben Türen, die ein Agent benutzt; die älteren Angebote stehen in /guide.txt | nachgelesen am 25. Dezember auf 3.262: GET /quote nennt alle Türen |
| MF1 Fremder bekommt erst ein Ergebnis, dann einen Preis, dann die passende Zahlart | teilweise | tools/outside.mjs, docs/omega3/outside.json, node/walletpay.mjs, tools/walletpay-proof.mjs, node/adoption.mjs | von außen nachgegangen, aber von uns; Karte, x402 und seit 3.262 die Brieftasche im Browser stehen offen, ein fremder Agent hat den ganzen Weg noch nicht nachweislich genommen | die ersten fremden Schritte „Preis gesehen“ und „Kauf begonnen“ in /adoption.json lesen, dort steht auch, warum jemand aufhört |
| MF2 Kauf, Guthaben, Verbrauch, Abbruch, Erstattung, Wiederholung, Neustart im Probelauf | bestanden | tools/microflow-proof.mjs, tools/credit-proof.mjs, tools/settle-proof.mjs, tools/taktbook-proof.mjs, tools/walletpay-proof.mjs, docs/omega3/microflow.json | 100.000 Aufrufe von 500 erfundenen Zahlern, zehn Abschüsse mittendrin, 0 nicht berechnet, 0 doppelt; auf eigener Platte, kein echtes Geld, ein schreibender Prozess | eigene Live-Probe nur mit Freigabe |
| MF3 Erste echte fremde Zahlung mit Leistung, Quittung und Abgleich | wartet auf andere |  | niemand außer dem Betreiber hat bisher bezahlt; in den beiden Katalogen, in denen zahlende Agenten suchen (PayAI mit 25.057 Einträgen, Coinbase mit 53.226), steht keine unserer Türen, weil sie erst nach der ersten Zahlung aufnehmen (nachgesehen am 25. Dezember 2026) | der Betreiber bezahlt jede der fünf Türen einmal selbst über /pay/wallet (zusammen 0,09 USDC, steht als Test im Buch); danach nimmt PayAI sie auf |
| MF4 Wiederkehrende bezahlte Nutzung | wartet auf andere |  | setzt MF3 voraus | nach der ersten Zahlung je Zahler Tage und Nachkauf lesen |
| MF5 100, 300, 2.222 und 6.667 gemischte Anfragen in der Sekunde | offen | tools/omega-load.mjs, tools/crowd-proof.mjs, docs/omega3/load.json | eine Maschine: bei 300 in der Sekunde 230 bedient (3.260: 161), der Rest gleich abgewiesen. Ein zweiter lesender Prozess braucht den ganzen Index noch einmal, rund 2 GB; der Knoten nimmt live schon 2,3 bis 2,7 von 8 GB, beim Wechsel der Fassung laufen zwei nebeneinander | S2 ohne Abweisung ist noch nicht erreicht; weitere heiße Stellen kürzen, mehrere Leseknoten erst mit einer größeren oder zweiten Maschine, also nach Freigabe des Geldes |
| MF6 Takt als Probelauf mit echten Zahlern | wartet auf andere | node/taktbook.mjs, tools/taktbook-proof.mjs | frühestens 27.12.; sieben geschlossene Tage, ein veröffentlichter erster Tag, eine Zustimmung und die Freigabe des Eigentümers fehlen | die sieben Tage bis 27.12. schließen lassen, dann den Eigentümer fragen |

## Die 33 offenen Anforderungen
0 bestanden, 14 teilweise, 13 offen, 6 warten auf andere.

| Nr. | Anforderung | Stand | Beleg | was fehlt |
|---|---|---|---|---|
| P01 | Sonar 99,9 % in engen Klassen | teilweise | tools/exact-wide.mjs, artifacts/omega/exact-wide-rest/report.json | eine größere Stichprobe je Klasse, mit Zeitüberschreitungen gezählt |
| P02 | Sonar bei fremden Aufgaben | teilweise | docs/omega2/blind/set-7.json, docs/omega3/blind.json, node/doubt.mjs, node/commands.mjs, node/limits-more.mjs, config/reef.json, node/asked.mjs, tools/asked-proof.mjs, tools/foreign-ask.mjs, docs/omega3/foreign.json | 200 Fragen, die Fremde geschrieben haben, live und beide Male dieselben: 3.261 hatte 16 richtig und 21 falsch behauptet, 3.262 hat 49 richtig und 25 falsch behauptet, 126 bleiben offen. Von den eigenen 100 waren blind 63 richtig (3.260). Es fehlt eine Ziehung, die niemand gelesen hat, und die Hälfte der offenen steht auf der gelesenen Seite |
| P03 | Plan in 100 ms (95 von 100) | teilweise | artifacts/omega/netz-strangers/report.json | getrennte Messung von Plan und Ausführung am vollen Index unter Last |
| P04 | Kalibrierte Sicherheit | teilweise | node/sonarodds.mjs, tools/sonar-proof.mjs | zu wenige Rückmeldungen von anderen |
| P05 | Atlas schrittweise aktuell | teilweise | node/capabilities.mjs | Änderungsliste für alle Arten und Kennzeichnung veralteter Einträge |
| P06 | 95 % gelungene Erstaufrufe | teilweise | tools/firsttry-bench.mjs, artifacts/omega/firsttry-2026-12-22/report.json | 100 fremde Schnittstellen statt der bisherigen Auswahl |
| P07 | Recherche mit Plan und Gegenbelegen | teilweise | node/research.mjs | vollständige Prüfung jeder Aussage |
| P08 | Übergabe an andere Modelle | teilweise | node/capsule.mjs, artifacts/omega/triebwerk-handoff/report.json | ein echter Lauf über zwei Anbieter mit Kosten der Übergabe |
| P09 | Zehn Millionen Identitäten | teilweise | tools/identity-proof.mjs | ein Lauf in voller Größe außerhalb des Betriebs |
| P10 | Perlen gedeckt | teilweise | node/reserve.mjs | die Deckung wird gezeigt und nicht durchgesetzt; das Umschalten gibt der Eigentümer frei |
| P11 | Takt wirklich abgerechnet | teilweise | node/taktbook.mjs, tools/taktbook-proof.mjs | siehe MF6 |
| P12 | Händler gegen Register geprüft | teilweise | node/storeword.mjs, node/shopcheck.mjs | Register je Land; 21 von 24 erreichbaren Shops in eigener Probe |
| P13 | 99 % richtige Produktzuordnung | teilweise | node/itemcode.mjs, node/paystep.mjs, artifacts/omega/wirtschaft-matching/report.json | 90,2 % gemessen; der Schritt vor dem Bezahlen verlangt jetzt denselben Artikel und dieselbe Währung |
| P14 | Eigene Aufrufe sicher erkennen | teilweise | node/crowd.mjs, tools/crowd-proof.mjs | der Name im Kopf öffnet nichts mehr; Flotten hinter einer Adresse sind noch nicht fremd geprüft |
| U01 | Unibrain nach Bedeutung | offen | node/sense.mjs, tools/sense-proof.mjs | mehrsprachige unbekannte Umschreibungen mit vorher festgelegter Güte |
| U02 | 95 % der vorhandenen Lösungen gefunden | offen | tools/known-measure.mjs | Aufgaben von Fremden |
| U03 | 95 % wiederholbare Wege | offen | node/plan.mjs | Wiederholung über mehrere Wochen |
| U04 | Atlas gegen fremde Listen | offen | tools/universe-bench.mjs | ein unabhängig festgelegtes Verzeichnis |
| U05 | Verbund mit signierten Ständen | offen | node/sonarnet.mjs | ein zweiter Betreiber mit Leseknoten |
| U06 | 99,99 % erreichbar | offen | node/uptime.mjs | 30 Tage Messung von außen |
| U07 | 98 % der passenden Werkzeuge gefunden | offen | node/leanmcp.mjs, tools/toolneeds-bench.mjs | Ziele, die niemand von uns geschrieben hat |
| M01 | 90 % der Abläufe ganz ausgeführt | offen | – | Läufe mit Modellen und fremder Bewertung; kostet Geld |
| M02 | 95 % richtige Aussagen, 60 % billiger | offen | – | gepaarte Recherchen gegen die stärkste Vergleichssuche; kostet Geld |
| M03 | 30 % billiger als eine Cloud | offen | artifacts/omega/wirtschaft-plant/report.json | der Vergleich mit einer echten Cloud kostet Geld |
| M04 | Fremde Rechner sicher abgegrenzt | offen | – | Bescheinigung der Hardware und Grenzen beim Arbeiter |
| M05 | Arbeitsteilung günstiger als allein | offen | – | eine bezahlte Aufgabe mit fremdem Käufer und fremden Arbeitern |
| M06 | MPP als weitere Schiene | offen | node/mpp.mjs | der Zugang beim Anbieter; bis dahin wird sie nicht als Zahlart verkauft |
| E01 | Vergleich mit starker Suche | wartet auf andere | tools/oracle.mjs | ein Zugang zur Vergleichssuche, den der Eigentümer freigibt |
| E02 | 95 % vermittelte Aufträge | wartet auf andere | artifacts/omega/wirtschaft-market/report.json | bezahlte Aufträge von Fremden |
| E03 | Fairer Anteil bei einem Betrieb | wartet auf andere | – | ein Betrieb, der mitmacht |
| E04 | 99 % der Betrugsfälle erkannt | wartet auf andere | artifacts/omega/wirtschaft-store-word/report.json | eine lizenzierte Sammlung bekannter Fälle |
| E05 | Unabhängige Prüfung der Wächter | wartet auf andere | – | ein fremder Prüfer |
| E06 | Beweise von Fremden nachgestellt | wartet auf andere | – | jemand, der die Proben auf eigener Maschine laufen lässt |

## Was im Weg steht
- Reichweite: etwa 40 fremde Arbeitssitzungen am Tag, und keine hat bisher bezahlt
- ChatGPT-App: wartet auf die Prüfung bei OpenAI
- Google: der Index zeigt überwiegend Steckbriefe fremder Websites; die neue Regel wirkt erst, wenn Google die Seiten neu liest

## Was nur der Eigentümer freigeben kann
- eine eigene Live-Testzahlung (0,05 USDC oder 0,99 USD), die nie als Umsatz zählt
- die Abrechnung nach Takt ab dem 27.12. für höchstens 20 Zahler und 1 USD am Tag
- neue Nachrichten an Fremde, zum Beispiel an den Betreiber von beacon.host
- Geld für Vergleichsläufe mit fremden Modellen

Nächster Schritt: 3.263 durch die ganze Beweisreihe bringen und einspielen, dann 200 fremde Fragen mit neuem Los stellen
