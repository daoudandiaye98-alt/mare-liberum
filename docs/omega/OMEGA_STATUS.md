# OMEGA · Stand der 27 Organe

Erzeugt von `tools/omega-status.mjs` aus `docs/omega/status/*.json`. „Bewiesen“ heißt: Eine Prüfung im Repository hält es fest und wird bei jeder Änderung wieder gefragt. Es heißt nicht: von Fremden benutzt oder bezahlt.

**20 Anforderungen:** 16 bewiesen, 1 teilweise, 1 fehlt, 2 braucht andere.

| Organ | Stand |
|---|---|
| 01 Unibrain | keine Zeile |
| 02 Pathways | keine Zeile |
| 03 Sonar | keine Zeile |
| 04 Briefs und Works | keine Zeile |
| 05 Minds und Gedächtnis | keine Zeile |
| 06 Atlas | keine Zeile |
| 07 Doors | keine Zeile |
| 08 Suche | keine Zeile |
| 09 Reader | keine Zeile |
| 10 Research | keine Zeile |
| 11 Gateway (MCP, A2A, REST) | keine Zeile |
| 12 Engine | keine Zeile |
| 13 Lean MCP | keine Zeile |
| 14 Delta | keine Zeile |
| 15 Kapseln | keine Zeile |
| 16 Stay, Wake, Pull | keine Zeile |
| 17 Kraftwerk | keine Zeile |
| 18 Identität | keine Zeile |
| 19 Aufträge | keine Zeile |
| 20 Perlen | keine Zeile |
| 21 Zahlungen | 7 bewiesen, 1 fehlt |
| 22 Takt | 2 bewiesen, 1 teilweise |
| 23 Fair Share | 3 bewiesen, 1 braucht andere |
| 24 Geprüfter Markt | keine Zeile |
| 25 Deal Check | keine Zeile |
| 26 Guard und Immunsystem | keine Zeile |
| 27 Beweise und Transparenz | 4 bewiesen, 1 braucht andere |

## 01 · Unibrain

| Anforderung | Stand | Beleg | Was fehlt | Gemessen |
|---|---|---|---|---|


## 02 · Pathways

| Anforderung | Stand | Beleg | Was fehlt | Gemessen |
|---|---|---|---|---|


## 03 · Sonar

| Anforderung | Stand | Beleg | Was fehlt | Gemessen |
|---|---|---|---|---|


## 04 · Briefs und Works

| Anforderung | Stand | Beleg | Was fehlt | Gemessen |
|---|---|---|---|---|


## 05 · Minds und Gedächtnis

| Anforderung | Stand | Beleg | Was fehlt | Gemessen |
|---|---|---|---|---|


## 06 · Atlas

| Anforderung | Stand | Beleg | Was fehlt | Gemessen |
|---|---|---|---|---|


## 07 · Doors

| Anforderung | Stand | Beleg | Was fehlt | Gemessen |
|---|---|---|---|---|


## 08 · Suche

| Anforderung | Stand | Beleg | Was fehlt | Gemessen |
|---|---|---|---|---|


## 09 · Reader

| Anforderung | Stand | Beleg | Was fehlt | Gemessen |
|---|---|---|---|---|


## 10 · Research

| Anforderung | Stand | Beleg | Was fehlt | Gemessen |
|---|---|---|---|---|


## 11 · Gateway (MCP, A2A, REST)

| Anforderung | Stand | Beleg | Was fehlt | Gemessen |
|---|---|---|---|---|


## 12 · Engine

| Anforderung | Stand | Beleg | Was fehlt | Gemessen |
|---|---|---|---|---|


## 13 · Lean MCP

| Anforderung | Stand | Beleg | Was fehlt | Gemessen |
|---|---|---|---|---|


## 14 · Delta

| Anforderung | Stand | Beleg | Was fehlt | Gemessen |
|---|---|---|---|---|


## 15 · Kapseln

| Anforderung | Stand | Beleg | Was fehlt | Gemessen |
|---|---|---|---|---|


## 16 · Stay, Wake, Pull

| Anforderung | Stand | Beleg | Was fehlt | Gemessen |
|---|---|---|---|---|


## 17 · Kraftwerk

| Anforderung | Stand | Beleg | Was fehlt | Gemessen |
|---|---|---|---|---|


## 18 · Identität

| Anforderung | Stand | Beleg | Was fehlt | Gemessen |
|---|---|---|---|---|


## 19 · Aufträge

| Anforderung | Stand | Beleg | Was fehlt | Gemessen |
|---|---|---|---|---|


## 20 · Perlen

| Anforderung | Stand | Beleg | Was fehlt | Gemessen |
|---|---|---|---|---|


## 21 · Zahlungen

| Anforderung | Stand | Beleg | Was fehlt | Gemessen |
|---|---|---|---|---|
| Ein Preis vor der Arbeit (Quote) mit Obergrenze und Ablauf | bewiesen | `node/kontor.mjs:129`, `node/kontordoor.mjs`, `proof:kontor` |  |  |
| Mandate: Grenze je Aufruf, Tag, Monat und insgesamt, nur für gewählte Türen, sofort widerrufbar | bewiesen | `node/kontor.mjs:35`, `proof:kontor` |  | 50 Schlüssel, 400 Aufrufe zugleich, keine Grenze überschritten (lokal, Probe kontor) |
| Kein doppeltes Abbuchen bei Wiederholung (Idempotency-Key), auch wenn beide Aufrufe zugleich kommen | bewiesen | `node/kontor.mjs:109`, `proof:kontor` |  | 20 gleiche Aufrufe zugleich, eine Abbuchung (Probe kontor) |
| Fehlgeschlagene Leistung geht ins Guthaben und in die Grenze zurück | bewiesen | `node/kontor.mjs`, `proof:kontor`, `proof:session` |  |  |
| Ausfall des Zahlungsprüfers ist kein offenes Tor: unbestätigte Zahlungen sind begrenzt (2 je Aufrufer, 25 am Tag) | bewiesen | `node/pay.mjs`, `node/kontor.mjs:136`, `proof:kontor` |  |  |
| Kartenzahlung (Stripe) und x402 (USDC auf Base) von der Bestellung bis zur Freischaltung | bewiesen | `node/checkout.mjs`, `node/pay.mjs`, `proof:shop`, `proof:till`, `proof:kasse` |  | 0 fremde Zahlungen bis 22.12.2026 |
| MPP als weitere Schiene | fehlt |  | Kein Anbieterzugang; die Kasse nimmt neue Schienen an derselben Stelle auf. Erst bauen, wenn ein Käufer danach fragt |  |
| Bremse vor der Umsatzgrenze der Kleinunternehmer-Regel | bewiesen | `node/brake.mjs`, `proof:brake` |  |  |

## 22 · Takt

| Anforderung | Stand | Beleg | Was fehlt | Gemessen |
|---|---|---|---|---|
| Konto der Lichtminuten je Zahler und Monat, erste 300 frei, Deckel am Tag | bewiesen | `node/taktbook.mjs`, `node/takt.mjs`, `proof:taktbook`, `proof:takt` |  |  |
| Schattenbetrieb und Probelauf vor der ersten Abbuchung, Eintritt nur mit ausdrücklichem Ja | bewiesen | `node/taktbook.mjs`, `proof:taktbook` |  |  |
| Echte Abbuchung ab dem 27.12.2026 | teilweise | `node/taktbook.mjs` | Schalter MARE_TAKT=live bleibt aus, bis der Probelauf bis zum 27.12. ohne Abweichung war |  |

## 23 · Fair Share

| Anforderung | Stand | Beleg | Was fehlt | Gemessen |
|---|---|---|---|---|
| Vergleich mit und ohne Meer im eigenen Haus des Kunden, ausgelost, mit eigener Rechnung | bewiesen | `node/halves.mjs`, `node/halvesdoor.mjs`, `proof:halves` |  | Untergrenze in 4.800 nachgestellten Vergleichen höchstens in 4,3 % zu hoch (Probe halves) |
| Nettoersparnis nach Abzug aller Kosten des Meeres; schlechtere Antworten sind keine Ersparnis | bewiesen | `node/omega.mjs:122`, `proof:halves`, `proof:omega` |  |  |
| Anteil nur nach ausdrücklichem Ja, 10 bis 20 % der Untergrenze, mit Deckel des Kunden, nie doppelt und nie neben einem Tarif | bewiesen | `node/halves.mjs`, `proof:halves`, `proof:fair` |  |  |
| Ein abgeschlossener Vergleich bei einem fremden Betrieb | braucht andere |  | Braucht einen Betrieb, der mitmacht |  |

## 24 · Geprüfter Markt

| Anforderung | Stand | Beleg | Was fehlt | Gemessen |
|---|---|---|---|---|


## 25 · Deal Check

| Anforderung | Stand | Beleg | Was fehlt | Gemessen |
|---|---|---|---|---|


## 26 · Guard und Immunsystem

| Anforderung | Stand | Beleg | Was fehlt | Gemessen |
|---|---|---|---|---|


## 27 · Beweise und Transparenz

| Anforderung | Stand | Beleg | Was fehlt | Gemessen |
|---|---|---|---|---|
| Jede Regel hat eine Prüfung mit Gegenprobe; die ganze Reihe steht vor jedem Release | bewiesen | `tools/prove.mjs`, `tools/omega-kit.mjs`, `proof:touched` |  |  |
| Einheitlicher Bericht je Messung mit Grenzen, Unsicherheit und Entscheidung | bewiesen | `tools/omega-bench.mjs`, `artifacts/omega/agents-2026-12-15-all/report.json`, `proof:economics` |  | 38 gegen 33 von 40 Aufgaben gelöst; bei 40 Aufgaben noch kein sicherer Unterschied (Entscheidung: unproven) |
| Rechner: Geldeingang, Umsatz, Erstattung, Offenes, Gebühren, Steuer, Kosten und Rest getrennt; rechnet auch rückwärts | bewiesen | `tools/omega-economics.mjs`, `proof:economics` |  |  |
| Öffentliche Zahlen ohne eigene Aufrufe, Crawler und Tests | bewiesen | `tools/worksessions-proof.mjs`, `proof:worksessions`, `proof:onward` |  |  |
| Unabhängige Prüfung durch Fremde | braucht andere |  | Alle Werkzeuge und Datensätze sind offen; niemand Fremdes hat sie bisher nachgerechnet |  |

## Eigener Plan „Gegenkurs“

| Anforderung | Stand | Beleg | Was fehlt | Gemessen |
|---|---|---|---|---|
| G-03 Riffkarte: Fehlermeldung hinein, Ursache und Ausweg heraus | bewiesen | `node/reef.mjs`, `config/reef.json`, `proof:reef` |  | 94 Fehler, 72 davon auf einer Maschine erzeugt und beendet |
| G-08 Taschengeld: kleiner Schlüssel mit Grenze | bewiesen | `node/kontor.mjs`, `proof:kontor` |  |  |
| G-11 Umsatzbremse | bewiesen | `node/brake.mjs`, `proof:brake` |  |  |
| G-12 Nur die Prüfungen laufen, die eine Änderung berührt | bewiesen | `tools/touched.mjs`, `tools/cover.mjs`, `proof:touched` |  |  |
| G-13 Wetten auf die eigene Arbeit, auch verlorene bleiben stehen | bewiesen | `node/bets.mjs`, `config/bets.json`, `proof:bets` |  |  |

## Durchstiche V1 bis V8 und der Rahmen

| Anforderung | Stand | Beleg | Was fehlt | Gemessen |
|---|---|---|---|---|

