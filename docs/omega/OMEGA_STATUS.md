# OMEGA · Stand der 27 Organe

Erzeugt von `tools/omega-status.mjs` aus `docs/omega/status/*.json`. „Bewiesen“ heißt: Eine Prüfung im Repository hält es fest und wird bei jeder Änderung wieder gefragt. Es heißt nicht: von Fremden benutzt oder bezahlt.

**142 Anforderungen:** 109 bewiesen, 14 teilweise, 7 da, unbewiesen, 6 fehlt, 6 braucht andere.

| Organ | Stand |
|---|---|
| 01 Unibrain | 5 bewiesen, 2 da, unbewiesen |
| 02 Pathways | 4 bewiesen, 1 da, unbewiesen |
| 03 Sonar | 3 bewiesen, 4 teilweise |
| 04 Briefs und Works | 3 bewiesen, 1 fehlt |
| 05 Minds und Gedächtnis | 5 bewiesen |
| 06 Atlas | 1 bewiesen, 1 teilweise, 2 da, unbewiesen |
| 07 Doors | 4 bewiesen, 1 teilweise |
| 08 Suche | 2 bewiesen, 1 braucht andere |
| 09 Reader | 3 bewiesen |
| 10 Research | 2 bewiesen, 1 teilweise, 1 fehlt |
| 11 Gateway (MCP, A2A, REST) | 9 bewiesen, 1 da, unbewiesen |
| 12 Engine | 6 bewiesen |
| 13 Lean MCP | 4 bewiesen, 1 da, unbewiesen |
| 14 Delta | 5 bewiesen |
| 15 Kapseln | 4 bewiesen, 1 teilweise |
| 16 Stay, Wake, Pull | 5 bewiesen |
| 17 Kraftwerk | 5 bewiesen, 2 fehlt |
| 18 Identität | 6 bewiesen, 1 teilweise |
| 19 Aufträge | 4 bewiesen, 1 fehlt, 1 braucht andere |
| 20 Perlen | 3 bewiesen, 1 teilweise |
| 21 Zahlungen | 6 bewiesen, 1 fehlt |
| 22 Takt | 2 bewiesen, 1 teilweise |
| 23 Fair Share | 3 bewiesen, 1 braucht andere |
| 24 Geprüfter Markt | 3 bewiesen, 1 teilweise, 1 braucht andere |
| 25 Deal Check | 4 bewiesen, 1 teilweise |
| 26 Guard und Immunsystem | 4 bewiesen, 1 teilweise, 1 braucht andere |
| 27 Beweise und Transparenz | 4 bewiesen, 1 braucht andere |

## 01 · Unibrain

| Anforderung | Stand | Beleg | Was fehlt | Gemessen |
|---|---|---|---|---|
| Fünf Treffer-Klassen exact_hit, partial_hit, miss, stale, conflicting (fmt=result) | bewiesen | `node/reuse.mjs:29`, `proof:reuse` |  | 80 von 80 bekannten Fragen mit Wert, p95 rund 5 ms im Prozess; 305 statt 1.553 Tokens (Zeichen/4) gegen die volle Antwort |
| Wissensobjekte mit Id, Quelle, Lesezeit, SHA-256, Lizenz, Gültigkeit | bewiesen | `node/known.mjs:82`, `node/knownread.mjs:24`, `proof:quiet` | Beziehungen und negative Befunde sind keine eigenen Typen | 7.340 Zeilen: 5.208 Antworten und 2.132 Wege; 23 von 23 erreichbaren Einzeladressen gleich dem gehaltenen Wert (2 Zeitüberschreitungen) |
| Widerspruch derselben Tatsache erkennen und beide Werte nennen | bewiesen | `node/known.mjs:193`, `proof:reuse` | zweiter Zeuge nur für Hauptstädte | 4 Widersprüche, z. B. Burundi |
| Veraltet statt gelöscht; frühere Werte bleiben; Falsches zurückhalten | bewiesen | `node/known.mjs:180`, `proof:reuse`, `node/core.mjs pledgeOf onWrong`, `proof:reuse` |  |  |
| Zweite Stimme nach Bedeutung ohne Modell (G-17) | da, unbewiesen | `node/sense.mjs:29`, `proof:sense` | Recall 95 % nicht erreicht; keine Einbettungen | 14 statt 4 von 48 anderen Formulierungen, 0 falsche, 0 von 25 Verwechslern |
| Recall über 95 % für vorhandene Lösungen auf fremden Formulierungen | da, unbewiesen | `config/known/holdout.json`, `tools/known-measure.mjs` | neue Formulierungen: rund zwei Drittel | Erstlauf 83 von 125 und 70 von 104, kein falscher Treffer, 0 von 125 Verwechslern; nach Nachbessern 223 von 229 |
| Sybil-Grenze und Lernen aus stillen Zeichen (G-05) | bewiesen | `node/implied.mjs:21`, `proof:implied` | Wirkung am lebenden Knoten noch nicht gemessen |  |

## 02 · Pathways

| Anforderung | Stand | Beleg | Was fehlt | Gemessen |
|---|---|---|---|---|
| Plan als gerichteter Graph mit Vor- und Nachbedingung, Ausweichschritt, Budget, erlaubten Fähigkeiten | bewiesen | `node/plan.mjs:28`, `proof:plan` | nur lesende Schritte; keine Schleifen |  |
| Zustände trial, verified, deprecated, quarantined aus Läufen | bewiesen | `node/plan.mjs:67`, `proof:plan` | verified erst nach drei Tagen echtem Betrieb |  |
| Rückkehr zur Vorversion ohne Verlust der Geschichte | bewiesen | `node/plan.mjs:79`, `proof:plan` |  |  |
| Ein fremder Agent kann den Weg ausführen lassen (open=1) oder selbst ausführen (/brain/plan/<id>) | bewiesen | `node/planways.mjs:22`, `proof:plan` | von Agenten gelegte Wege ohne Feld haben keinen Plan | 20 von 20 beweglichen Fragen, p50 rund 130 ms, p95 rund 620 ms, live am 22.12. |
| 95 % wiederholt erfolgreiche Ausführung | da, unbewiesen | `node/plan.mjs:77`, `artifacts/omega/wissen-open/report.json` | braucht Laufzeit am lebenden Knoten |  |

## 03 · Sonar

| Anforderung | Stand | Beleg | Was fehlt | Gemessen |
|---|---|---|---|---|
| ≥95 % vollständige richtige Antworten, wo die Quelle eindeutig antwortet | bewiesen | `artifacts/omega/netz-oracle/report.json`, `proof:exact`, `proof:oracle` | gilt nur für die 27 gemessenen Klassen und die dort geschriebenen Formulierungen | 213 von 216 (98,6 %, KI 96,0–99,5 %); erster Holdout 188 von 195 |
| Abdeckung und Enthaltung werden mit Nenner ausgewiesen | bewiesen | `node/oracle.mjs:149`, `proof:oracle` |  | beantwortet 213 von 216, enthalten 3, falsch 0 |
| 99,9 % in eng begrenzten Klassen nach ausreichend großer Stichprobe | teilweise | `tools/exact-wide.mjs`, `artifacts/omega/exact-wide-second-1/report.json`, `artifacts/omega/exact-wide-rest/report.json`, `proof:exactwide` | gemessen ist, ob die Frage zur richtigen Stelle und Zeile führt; ob die Quelle erreichbar ist, gehört nicht dazu, und die Wortlaute sind von eigener Hand | neue Namen und neue Wortlaute beim ersten Lauf: 35.757 von 35.760 Aussagen richtig (mindestens 99,98 %), 3.165 von 38.925 zurückgehalten; nach dem Nachbessern an 61.026 nie benutzten Fragen: 0 falsch, 16 zurückgehalten |
| Fragen von Fremden außerhalb der Klassen (100 Ziele von Hand) | teilweise | `artifacts/omega/netz-strangers/report.json`, `proof:sonarjudge`, `artifacts/omega/sonar-second-2026-12-23/report.json` | der Zuwachs liegt im Zufallsbereich; Nachrichten, Börsenkurse, Stellen bleiben offen (Entfernungen in Luftlinie seit 3.250) | am öffentlichen Server mit 3.250.0: 90 von 95 lösbaren Aufgaben, richtige Stufe bei 98 von 100, p50 0,27 s (22.12. mit 3.249.0: 88 von 95, 97 von 100); seit dem 23.12. liest der Prüfer auch die Antwortzeile |
| p95 Plan ≤100 ms bei warmem Index | teilweise | `artifacts/omega/netz-strangers/report.json`, `node/sonar.mjs` | mit leerem Index im eigenen Prozess gemessen, nicht mit dem Bestand des Servers | p50 7,5 ms, p95 24,8 ms über 371 Ziele |
| Ergebnis als mare.result/1 mit Quelle, Hash, Prüfung | bewiesen | `node/sonarresult.mjs`, `proof:exact` |  |  |
| Kalibrierte Scores auf Holdout-Outcomes, Lernen aus Rückmeldungen | teilweise | `node/sonarodds.mjs`, `proof:sonar` | Trefferbuch je Weg vorhanden, Gewichte der Zielfunktion nicht am Holdout geeicht; es fehlen echte Rückmeldungen |  |

## 04 · Briefs und Works

| Anforderung | Stand | Beleg | Was fehlt | Gemessen |
|---|---|---|---|---|
| Versioniertes Manifest mit Eingaben, Ausgabe, Prüfregeln, Rechten, Lizenz | bewiesen | `node/workflow.mjs:21`, `proof:workflow` |  | 61 Arten |
| Maschinelle Prüfung mit Prüfsumme des Geprüften, getrennt vom Urteil des Lesers | bewiesen | `node/workflow.mjs:31`, `proof:workflow` |  |  |
| Artefakte der Works mit Prüfsumme und Version | bewiesen | `node/works.mjs sumOfWork`, `proof:workflow` | ein Werk hat keine Versionen; eine bessere Fassung ist ein eigenes Werk mit dem alten als Vorgänger |  |
| 90 % vollständige Ausführung ohne Nacharbeit, unabhängig bewertet | fehlt |  | braucht Läufe mit einem Modell und einen unabhängigen Leser |  |

## 05 · Minds und Gedächtnis

| Anforderung | Stand | Beleg | Was fehlt | Gemessen |
|---|---|---|---|---|
| Notizen im Speicher verschlüsselt, Schlüssel nur beim Besitzer | bewiesen | `node/mindseal.mjs:12`, `proof:sense` | Klartext im Arbeitsspeicher während eines Aufrufs |  |
| Mitnehmen und wieder hineinlegen | bewiesen | `node/brain.mjs:407`, `proof:sense` |  |  |
| Löschen aus Speicher, Zwischenspeicher und Datenbank; Sicherungen unlesbar | bewiesen | `node/brain.mjs:416`, `proof:sense` | alte, noch unversiegelte Notizen stehen bis zum nächsten Schreiben offen in der Datenbank |  |
| Trennung der Mandanten | bewiesen | `proof:sense`, `proof:longmemory` |  |  |
| Abruf: 95 % der passenden Notizen | bewiesen | `node/recall.mjs`, `tools/recall-wide.mjs`, `artifacts/omega/recall-wide-rest/report.json`, `artifacts/omega/recall-wide-many/report.json`, `proof:recall` | englische Lexikonabsätze als Notizen; auf der eigenen schweren Liste (andere Sprache, kein gemeinsames Wort) bleiben es 27 von 40 | 10.020 Fragen von Fremden an Gedächtnisse mit rund 44 Notizen: 96,2 % unter den ersten fünf (vorher 95,1 %), 83,3 % an erster Stelle (vorher 78,8 %); 5 % der Fragen wählten vorher, wie die beiden Stimmen addiert werden |

## 06 · Atlas

| Anforderung | Stand | Beleg | Was fehlt | Gemessen |
|---|---|---|---|---|
| Zustände discovered/schema_checked/reachable/task_verified/stale mit Alter | bewiesen | `node/capabilities.mjs:73`, `proof:capabilities` | je Host unter /doors/<host>.json; die Liste der Suche zeigt den Zustand noch nicht je Zeile |  |
| Inkrementelle Aktualisierung über Hash und Änderungsliste | teilweise | `node/capabilities.mjs:80`, `proof:capabilities` | nur für nachgefragte Hosts, einmal am Tag; kein Durchlauf über den Bestand |  |
| ≥95 % Recall im festgelegten Ressourcenuniversum | da, unbewiesen | `node/mem.mjs`, `node/wordix.mjs`, `tools/universe-bench.mjs`, `artifacts/omega/universe-2026-12-23/report.json`, `node/makers.mjs`, `artifacts/omega/makers-2026-12-23/report.json`, `node/tongue.mjs`, `artifacts/omega/tongue-2026-12-23/report.json`, `proof:speed`, `proof:rank`, `proof:makers`, `proof:tongue` | 95 % nicht erreicht; nur MCP-Server, Agenten, Schnittstellen und Shops haben noch keine fremde Liste; ein anderer Server, der dasselbe kann, zählt als Fehltreffer | fremde Liste, 23.12.2026, zurückgehaltene Hälfte: der beschriebene Server unter zehn bei 69,9 % der Sätze (vorher 21,5 %), bei vier Wörtern 47,6 % (vorher 20,8 %), beim Namen 85,7 % (vorher 81,8 %); wer nach einem bekannten Anbieter fragt, bekommt dessen eigenen Eintrag zuerst bei 54 von 60 Fragen (vorher 17); auf Deutsch, Französisch und Spanisch gefragt stehen 37 bis 42 % der ersten zehn Treffer der englischen Frage da (vorher 0 bis 2 %; 40 zurückgehaltene Bedürfnisse in eigenen Worten) |
| Partitionierter Hybridindex, Federation mit signierten Updates | da, unbewiesen | `node/wordix.mjs`, `node/sonarnet.mjs` | nicht angefasst; für 445.000 Einträge kein gemessener Bedarf |  |

## 07 · Doors

| Anforderung | Stand | Beleg | Was fehlt | Gemessen |
|---|---|---|---|---|
| OpenAPI, MCP-Werkzeuge und Agent Cards als mare.capability/1 | bewiesen | `node/capabilities.mjs:35`, `proof:capabilities` |  | eigene Türen: 130 Fähigkeiten, alle schemagültig |
| Brechende Schema-Änderungen erkennen | bewiesen | `node/capabilities.mjs:64`, `proof:capabilities` |  |  |
| Entdeckung ohne Nebenwirkung: nur GET der Beschreibung, initialize und tools/list | bewiesen | `node/capabilities.mjs`, `proof:capabilities` |  |  |
| ≥95 % erfolgreiche Erstaufrufe | teilweise | `tools/firsttry-bench.mjs`, `artifacts/omega/firsttry-2026-12-22/report.json`, `proof:firsttry` | nur die eigenen Türen; an fremden Schnittstellen nicht gemessen | 130 von 130 eigenen Türen beim ersten Aufruf wie beschrieben (Wilson 97,1 bis 100 %), vorher 82 von 142; 14 nicht gefragt |
| Adaptergenerierung mit Prüfung gegen Fixtures | bewiesen | `node/firsttry.mjs adapterOf`, `proof:firsttry` |  | 146 Türen, feindliche darunter, in JavaScript, Python und curl: genau der geplante Aufruf |

## 08 · Suche

| Anforderung | Stand | Beleg | Was fehlt | Gemessen |
|---|---|---|---|---|
| Antwort statt Linkliste in jeder Form (SearXNG answers, Tavily answer, Serper answerBox, MCP, Jina) | bewiesen | `node/websearch.mjs:83`, `proof:searchanswer` | nur wo die Frage einen Wert hat |  |
| Nachdrucke als eine Quellenfamilie, Primärquelle vorn, kein zweiter Zeuge | bewiesen | `node/family.mjs`, `proof:searchanswer` | der gelabelte Bestand ist klein und war beim Bau bekannt; an echten Trefferlisten nicht gemessen | 44 Textpaare in beide Richtungen: Präzision 1,0, Recall 1,0 |
| ≥20 % Fehlerreduktion gegen eine starke Vergleichssuche, Recall@K, nDCG | braucht andere | `tools/oracle.mjs` | braucht einen freigegebenen Zugang zu einer starken Vergleichssuche (Schlüssel, Kosten): Daouda |  |

## 09 · Reader

| Anforderung | Stand | Beleg | Was fehlt | Gemessen |
|---|---|---|---|---|
| Zahlen, Einheiten, Verneinungen und Tabellen bleiben erhalten | bewiesen | `node/lean.mjs:400`, `proof:readmodes` | 12 Seiten von Hand; an echten Seiten nur über 28 Fragen geprüft | 84 von 84 Fakten; vorher wurde 10⁻⁶ zu 10-6, 19,99 € zu 1999 €, ein durchgestrichener Preis galt als gültig |
| Modi structured, focused, evidence_only | bewiesen | `node/readmodes.mjs`, `proof:readmodes` | delta bleibt der Weg der Maschine (x-sea-delta) |  |
| ≥50 % weniger Kontext gegenüber bereinigtem Text, ohne die Antwort zu verlieren | bewiesen | `tools/focus-wide.mjs`, `artifacts/omega/focus-wide-rest/report.json`, `artifacts/omega/netz-focused-reading/report.json`, `proof:readmodes` | englische Lexikonartikel; Tokens nach der eigenen Schätzung, kein Tokenizer | 10.020 Fragen von Fremden (SQuAD), nie zum Bauen benutzt: 96,3 % behalten die Antwort in ihrem Absatz, 87,2 % weniger Tokens (Median); 5 % der Fragen wählten vorher zwei Zahlen |

## 10 · Research

| Anforderung | Stand | Beleg | Was fehlt | Gemessen |
|---|---|---|---|---|
| Claim → Quelle → Belegtext; falsche Zitate werden gezählt | bewiesen | `node/cites.mjs`, `proof:cites` | regelbasiert: Umschreibungen in eigenen Worten nennt es eher partly als supported | 70 von 72 Urteilen wie von Hand, 0 von 36 falschen Aussagen als belegt durchgelassen |
| Einzelne Belegsätze mit Ort, Prüfsumme und Öffnungsadresse | bewiesen | `node/readmodes.mjs:68`, `proof:readmodes` |  |  |
| Frage in Teilfragen zerlegen, Quellenplan mit Budget und Gegenbelegen | teilweise | `node/research.mjs`, `proof:research` | zerlegt wird nach der Grammatik der Frage, nicht nach ihrem Sinn; ob die Sätze stimmen, prüft niemand | live am 23.12. an drei Fragen: 3 bis 7 Seiten gelesen in 3 bis 14 s, 889 bis 1.980 statt 14.519 bis 41.666 Tokens; Rauschen aus dem ersten Lauf in 3.251.0 behoben |
| ≥95 % korrekte Claims und ≥60 % geringere Gesamtkosten im Recherchebenchmark | fehlt |  | braucht einen Lauf mit und ohne Meer am selben Modell |  |

## 11 · Gateway (MCP, A2A, REST)

| Anforderung | Stand | Beleg | Was fehlt | Gemessen |
|---|---|---|---|---|
| Same task gives the same value, source and certainty over REST, MCP, gateway and A2A | bewiesen | `node/beside.mjs`, `node/oneanswer.mjs`, `proof:entrances` | POST /brain without fmt keeps its old long form, which names ways and not the value | 12 of 13 entrances hold the value, 6 of 13 before (one task, local; artifacts/omega/triebwerk-entrances) |
| One form for every entrance on request (mare.result/1) | bewiesen | `node/oneanswer.mjs`, `proof:entrances` | the strand wissen builds fmt=result at /brain too; oneanswer leaves an answer alone that already is a mare.result/1 |  |
| MCP 2026-07-28, stateless: discover, versions, headers, results, 404 for unknown methods | bewiesen | `node/mcpera.mjs`, `proof:entrances` | checked against the text of the specification, not with a client; /mcp/app does not speak it (reviewed door); subscriptions/listen is not offered |  |
| MCP progress and cancel | bewiesen | `node/mcpera.mjs`, `node/stopping.mjs`, `proof:entrances`, `proof:onlyonce` | stops pages, the web search and the opener of the sonar; a lost connection of an older client goes on on purpose; a non-streamed call of a 2026-07-28 client cannot be cancelled |  |
| A2A 0.3 and 1.0: version header, error codes | bewiesen | `node/mcpera.mjs a2aFront`, `proof:entrances` | no streaming, no tasks, no push: refused with the codes of the specification |  |
| Same price and same limits over every entrance | bewiesen | `proof:entrances` | route price over HTTP, A2A, /.well-known/x402 and /prices.json; free pages over five reading ways, not over /mcp/gateway |  |
| G-19: wrong field, form, method, address or JSON-RPC door is answered | bewiesen | `node/guess.mjs`, `tools/fixtures/guess-cases.mjs`, `proof:guess` | the cases were chosen by the builder; read_as in /missing.json counts real ones from the release on | 82 of 82 answered, 3 of 82 before, 55 of the misses had said 200 (local; artifacts/omega/triebwerk-guess) |
| Idempotency for side effects over all adapters | bewiesen | `node/onlyonce.mjs`, `node/gateway.mjs idempotent`, `proof:onlyonce` | not at /mcp/app (reviewed door); paid doors keep their own book (node/kontor.mjs); at most 500 keyed calls per network a day; at the gateway a replay still counts against its pace | 9 ways in, one effect each; 20 at the same moment are one (local, proof; 9 at the gateway because of its hourly limit) |
| 20 or more real client configurations | bewiesen | `tools/clients-bench.mjs`, `artifacts/omega/clients-mcp-2026-12-22/report.json`, `proof:clients` | four command lines were seen connecting only (they call tools through a model); /mcp/gateway not tried with all of them | 30 of 30 libraries and command lines at /mcp, /mcp/lean, /mcp/sonar and /mcp/app; 26 of them called a tool at each |
| 99.99 % gateway SLO | da, unbewiesen | `node/uptime.mjs`, `proof:uptime` | measured by the node itself from 3.252 on (/uptime); the target can be judged after 30 days |  |

## 12 · Engine

| Anforderung | Stand | Beleg | Was fehlt | Gemessen |
|---|---|---|---|---|
| G-07: beside the own search, not before it | bewiesen | `node/beside.mjs BESIDE_LINE`, `site/mare-first.md`, `node/leanmcp.mjs`, `proof:beside` | whether models follow the words was not tested | the sea adds p50 489 ms beside and 649 ms before an own search of 0.1 s (8 tasks, one run each way, live; artifacts/omega/triebwerk-beside); one model turn less by design, not measured |
| The answer stands alone in under 400 tokens | bewiesen | `node/beside.mjs within`, `node/thinkshort.mjs`, `proof:beside`, `proof:thinkshort` | with a confirmed way or a tool beside it think may take 600 | 12 live answers: 211 to 397 tokens (o200k_base), sum 4,035 against 12,746 of the short sonar answer |
| Lossless steps, measured by one rule, lossy ones apart | bewiesen | `node/engine.mjs:57`, `proof:engine` |  |  |
| A step is skipped when it brings too little (TOON under 20 %, no saving no count) | bewiesen | `node/toon.mjs:23`, `node/press.mjs:224`, `proof:leanmcp` | the cost of the sea itself (CPU, waiting) is not in that decision |  |
| value_receipt for each task, the sea's own cost included | bewiesen | `node/taskbook.mjs`, `GET /value/<number>`, `proof:taskvalue` | informational: nobody compares the quality there, so it is never eligible for a fee; measured only with the price the caller names; tokens are bytes by measured ratios, no usage events of a model; 50 to 90 % on real workflows not measured | 96.9 % fewer tokens on one made-up task of two pages, against pages as Markdown (proof fixture, not a workload) |
| A saving never counted twice along one task | bewiesen | `node/taskbook.mjs`, `node/areas.mjs firstToday`, `proof:taskvalue` | only for calls that carry a task number; the public ledger without one counts as before (once a day per network, subject and lever) |  |

## 13 · Lean MCP

| Anforderung | Stand | Beleg | Was fehlt | Gemessen |
|---|---|---|---|---|
| Few tools instead of all, schemas on demand | bewiesen | `node/leanmcp.mjs`, `proof:leanmcp` |  |  |
| Call right even when the name, the field or the shape is off | bewiesen | `node/guess.mjs toolCall, argsFor`, `proof:guess` |  |  |
| A tool list says how long it may be kept | bewiesen | `node/mcpera.mjs ttlMs, cacheScope`, `proof:entrances` | for clients of 2026-07-28 only |  |
| Recall@K of the tool search measured, 98 % or more | da, unbewiesen | `node/leanmcp.mjs findTools`, `node/toolwords.mjs`, `tools/fixtures/toolneeds.mjs`, `tools/toolneeds-bench.mjs`, `proof:toolneeds` | 98 % is not proven: one author wrote tasks and vocabulary. On 45 older phrases of another author it is 69 %; needs written by strangers are missing | Recall@5 holdout 169 of 169 (Wilson 97.8 to 100 %), before 92 of 169; older phrases 31 of 45 (54 to 80 %), before 24 of 45; found or named at a weak match 44 of 45; artifacts/omega/triebwerk-toolneeds |
| What a tool changes is seen before it is called; a weak match falls back | bewiesen | `node/leanmcp.mjs writesOf, SEARCH.sure`, `proof:toolneeds` | prices are not in the answer of find_tools |  |

## 14 · Delta

| Anforderung | Stand | Beleg | Was fehlt | Gemessen |
|---|---|---|---|---|
| ETag, If-None-Match and 304 | bewiesen | `node/press.mjs:205`, `proof:toll` |  |  |
| Whole page when the base is unknown | bewiesen | `node/delta.mjs deltaOf`, `node/press.mjs`, `proof:delta` |  |  |
| Exact reconstruction from base and difference (deletion, reordering, table) | bewiesen | `node/delta.mjs`, `site/delta.mjs`, `proof:delta` | at /r/ only, not over MCP read_page; no Merkle tree for very large pages | 209 of 209 real pairs of versions to the byte, and 1,000 random changes |
| Versions survive a restart | bewiesen | `node/versiondisk.mjs`, `serve.mjs`, `proof:delta` | needs MARE_STATE; 7 days, 64 MB, sealed; the restart was played with new objects in one process, not with the server |  |
| 95 to 99.9 % fewer bytes on mostly unchanged pages | bewiesen | `tools/delta-bench.mjs`, `artifacts/omega/triebwerk-delta/report.json`, `proof:delta` | versions one after the other of documents and Wikipedia wikitext, not web pages through the reader; the worst tenth of the pairs saves 89 % or less | 98.8 % fewer bytes on 206 pairs with at least 80 % of the lines the same (median 98.5 %) |

## 15 · Kapseln

| Anforderung | Stand | Beleg | Was fehlt | Gemessen |
|---|---|---|---|---|
| G-16: the thread of a session kept without being asked for | bewiesen | `node/thread.mjs`, `proof:thread` | needs a key or an Mcp-Session-Id; clients of MCP 2026-07-28 send no session id, so without a key they get none. Kept for 24 h, off by word, header, DNT, Sec-GPC |  |
| Sealed, expiry, one-time reading, delete by the holder | bewiesen | `node/capsule.mjs`, `proof:capsule` |  |  |
| Withdraw one receiver without ending the capsule | bewiesen | `node/capsulework.mjs`, `proof:capsulework` | what was read has been read; a fork a receiver made stays |  |
| Fork and merge, version conflict | bewiesen | `node/capsulework.mjs merge3`, `proof:capsulework` | over HTTP only; writes are kept apart inside one process, two nodes on one store would not be | 12 at the same moment: one wins, 11 get 409; 1,000 random pairs, no line lost where the merge says it fits |
| 95 % successful continuation, 80 to 95 % less restart context | teilweise | `artifacts/omega/triebwerk-handoff/report.json`, `node/capsule.mjs` | one model, one run per arm, four jobs of our own; asked was what is known, not whether the work was finished well | 39 of 40 questions right from the handoff, 40 of 40 from the whole record; 95.5 % less to read, 18.7 % fewer tokens for the whole run |

## 16 · Stay, Wake, Pull

| Anforderung | Stand | Beleg | Was fehlt | Gemessen |
|---|---|---|---|---|
| Tasks live here, looked at without a model, again after a restart | bewiesen | `node/stay.mjs`, `proof:stay` |  |  |
| No find lost, none twice after its confirmation, a lost answer comes again | bewiesen | `node/wake.mjs`, `proof:wake (a thousand random steps)` |  |  |
| Callback: proven owner, signature, public hosts only, silent after five failures | bewiesen | `node/wake.mjs:20`, `proof:wake` |  |  |
| Happens without an extra step | bewiesen | `node/earlier.mjs`, `proof:earlier` | no answer of a stranger has been handed in later yet; given up when that is still so at the end of January |  |
| 99.9 % delivery in the window, p95 event to wake | bewiesen | `tools/wake-bench.mjs`, `artifacts/omega/wake-2026-12-22/report.json`, `proof:waketime` | a staged clock and web, state in memory; the disk is proven in proof:disk; no task of a stranger yet | 11,632 of 11,632 changes in the window (Wilson 99.97 to 100 %), 43 restarts, 6,213 failed looks; event to ready p95: 29 min at 30 min, 58 at 1 h, 171 at 3 h, 341 at 6 h; 95.8 % fewer model calls than looking oneself |

## 17 · Kraftwerk

| Anforderung | Stand | Beleg | Was fehlt | Gemessen |
|---|---|---|---|---|
| kein ungedecktes Prägen, höchstens der Anteil des Verbrannten | bewiesen | `node/kraftwerk.mjs coin`, `node/pearl.mjs POTS`, `proof:plantlife` |  | 61,6 % des Verbrannten geprägt, Decke 90 % (564 Aufrufe, 214 Abstürze) |
| Lease, Timeout, Wiederholung, Ausfall eines Arbeiters | bewiesen | `node/kraftwerk.mjs tries/lazy`, `proof:plantlife` |  | 58 Sterbestellen, jede versucht |
| keine doppelte Auszahlung, gefälschte Ergebnisse fallen auf | bewiesen | `proof:plantlife`, `proof:kraftwerk` |  | 0 doppelt in 214 Aufträgen |
| Budget vor Vergabe zurückgelegt | bewiesen | `node/kraftwerk.mjs kw:ownopen`, `proof:plantlife` |  |  |
| private Inhalte nur an zugelassene Arbeiter, sonst ablehnen | bewiesen | `node/kraftwerk.mjs`, `proof:plantlife (a private text goes to nobody)` | eine Zulassung für private Inhalte gibt es nicht: sie werden abgelehnt |  |
| mindestens 30 % billiger als eine vergleichbare Cloud | fehlt | `artifacts/omega/wirtschaft-plant/report.json` | kein Vergleichslauf in einer Cloud gemacht |  |
| Hardware-Attestierung, Container mit Grenzen beim Arbeiter | fehlt |  | der Arbeiter läuft auf fremdem Rechner; geprüft wird das Ergebnis, nicht die Hardware |  |

## 18 · Identität

| Anforderung | Stand | Beleg | Was fehlt | Gemessen |
|---|---|---|---|---|
| portable, signierte Identität über mindestens drei Laufzeiten | bewiesen | `node/identity.mjs`, `proof:identity` | drei Unterzeichner auf einer Maschine, noch kein fremder Agent | node:crypto, WebCrypto, openssl: ein Agent |
| Schlüsselwechsel, Ablauf, Widerruf, Wiederherstellung | bewiesen | `node/identity.mjs bind/rotate/recovery/revoke/end`, `proof:identity` |  | Widerruf wirkt beim nächsten Aufruf |
| principal, agent, runtime, session, task getrennt | bewiesen | `node/identity.mjs claims`, `proof:identity` |  |  |
| Selbstauskunft, Schlüsselnachweis und bestätigte Arbeit getrennt | bewiesen | `node/identity.mjs identityDoc`, `proof:identity` |  |  |
| eingetretene, aktive und qualifizierte Residenten getrennt ausweisen | bewiesen | `node/residentcount.mjs`, `/identity/numbers.json`, `proof:identity` | echte Zahlen erst nach dem Ausliefern |  |
| Unterbudgets für Organisationen | bewiesen | `node/kontor.mjs`, `node/identity.mjs`, `proof:kontor` | ein Unterschlüssel schneidet keinen weiteren; noch kein fremder Betrieb nutzt es | 400 gleichzeitige Aufrufe überschreiten die Tagesgrenze nicht |
| große Bestände bis zehn Millionen | teilweise | `proof:identity` | 20.000 geprüft, nicht zehn Millionen | 20.000 ohne Kollision, Prüfung 0,31 ms Median |

## 19 · Aufträge

| Anforderung | Stand | Beleg | Was fehlt | Gemessen |
|---|---|---|---|---|
| finanziert vor Arbeit, Lieferung, Prüfung, Abrechnung als Zustände | bewiesen | `node/markt.mjs STEPS`, `proof:marktlife` |  | 1.974 Aufträge, 3.744 Schritte, 210 Abstürze |
| doppelt, verspätet, strittig, zurückgegeben | bewiesen | `node/markt.mjs marktDecline/Accept/Object`, `proof:marktlife` |  | 80 Sterbestellen |
| Teilaufträge mit gemeinsamem Budget und Grenze der Tiefe | bewiesen | `node/markt.mjs marktPart`, `node/pearl.mjs pearlCarve`, `proof:marktlife` |  |  |
| unabhängige Prüfer, keine Selbstprüfung über eine zweite Adresse | bewiesen | `node/markt.mjs oneHouse`, `proof:marktlife` |  |  |
| 95 % erfolgreiche Vermittlung bei finanzierten Aufträgen | braucht andere | `artifacts/omega/wirtschaft-market/report.json` | braucht echte fremde Aufträge |  |
| Arbeitsteilung netto günstiger als Eigenausführung | fehlt |  | nicht gemessen |  |

## 20 · Perlen

| Anforderung | Stand | Beleg | Was fehlt | Gemessen |
|---|---|---|---|---|
| Invariante zu jedem Zeitpunkt, auch nach Absturz an jeder Schreibstelle | bewiesen | `node/pearl.mjs heal/apply/save`, `proof:pearlbook` |  | 4.519 Änderungen, 119 Abstürze, 72 Neustarts, 0 Brüche; vorher rissen 10 von 11 Arten |
| kein doppeltes Prägen, Verbrennen, Auszahlen; Wiederholung und falsche Herkunft | bewiesen | `proof:pearlbook`, `proof:pearl`, `proof:payout` |  |  |
| unabhängiger Abgleich mit Verbindlichkeiten und Einnahmen | bewiesen | `node/pearlaudit.mjs`, `/perlen/abgleich.json`, `proof:pearlbook` | externe Einnahmen kommen aus der eigenen Rücklage, nicht aus einem Kontoauszug |  |
| keine ungedeckten auszahlbaren Ansprüche | teilweise | `node/reserve.mjs`, `/perlen/abgleich.json claims` | die Auszahlung hängt nicht an der Deckung (MARE_RESERVE=show); an den Schaltern wurde nichts geändert |  |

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

## 22 · Takt

| Anforderung | Stand | Beleg | Was fehlt | Gemessen |
|---|---|---|---|---|
| Konto der Lichtminuten je Zahler und Monat, zehn am Tag frei (rund 300 im Monat), Deckel am Tag und im Monat | bewiesen | `node/taktbook.mjs`, `node/takt.mjs`, `proof:taktbook`, `proof:takt` |  |  |
| Schattenbetrieb und Probelauf vor der ersten Abbuchung, Eintritt nur mit ausdrücklichem Ja | bewiesen | `node/taktbook.mjs`, `proof:taktbook` |  |  |
| Echte Abbuchung ab dem 27.12.2026 | teilweise | `node/taktbook.mjs`, `node/pricever.mjs`, `proof:taktbook`, `proof:prices` | frühestens nach sieben geschlossenen Tagen mit übereinstimmenden Büchern und einem veröffentlichten ersten Tag (MARE_TAKT_FROM); ohne ihn wird niemandem etwas berechnet |  |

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
| Gründe je Urteil mit Quelle, Datum, Gültigkeit und Unsicherheit | bewiesen | `node/storeword.mjs`, `/brain/market/word`, `proof:storeword` |  | 5.000 Zufallsakten, kein Urteil ohne Grund |
| fehlende Daten nicht als Betrug ausgeben | bewiesen | `node/storeword.mjs not_looked_at`, `proof:storeword` |  |  |
| Berichtigung durch den Eigentümer, nicht käuflich | bewiesen | `/brain/market/correction`, `proof:storeword` |  |  |
| Betreiber und Register | teilweise | `node/storeword.mjs operator/register` | nur die eigene Angabe des Ladens; kein Register angebunden |  |
| 99 % Trefferquote bei bekannten Betrugsfällen | braucht andere | `artifacts/omega/wirtschaft-store-word/report.json` | braucht einen rechtmäßigen, beschrifteten Testbestand |  |

## 25 · Deal Check

| Anforderung | Stand | Beleg | Was fehlt | Gemessen |
|---|---|---|---|---|
| mindestens 99 % richtige Produktzuordnung | teilweise | `node/itemcode.mjs`, `tools/matching-bench.mjs`, `artifacts/omega/wirtschaft-matching/report.json` | Ziel verfehlt | Genauigkeit 80,9 -> 90,2 % (86,5-93,0), Trefferquote 25,8 -> 47,0 % auf der zurückgehaltenen Hälfte (2.294 Paare) |
| nachvollziehbare Gesamtkosten | bewiesen | `node/totalcost.mjs`, `/deal?…&country=DE&total=1`, `proof:goods` | Einfuhrabgaben nicht in der Summe; wie viele echte Seiten ihren Versand nennen, ist nicht gemessen | 20.000 Summen auf den Cent |
| Währung, Varianten, Versand, Duplikate | bewiesen | `proof:goods`, `proof:deal`, `proof:sameitem` |  |  |
| Provision offen und ohne Einfluss auf die Reihenfolge | bewiesen | `node/commission.mjs`, `node/elsewhere.mjs`, `proof:commission`, `proof:elsewhere` |  | mit und ohne Provision dieselben Angebote in derselben Reihenfolge, dieselbe Wahl, dieselben Punkte; jeder Verweis mit Provision ist gekennzeichnet; in der Reihe vom 22.12. (3.250.0) gehalten |
| Preis und Bestand direkt vor dem Kauf nochmals prüfen | bewiesen | `node/paystep.mjs`, `proof:paystep` | was der Verkäufer an seiner Kasse aufschlägt, sieht erst der Käufer | /deal?url=…&was=19.99 EUR liest die Seite neu und beginnt mit go, ask oder stop |

## 26 · Guard und Immunsystem

| Anforderung | Stand | Beleg | Was fehlt | Gemessen |
|---|---|---|---|---|
| Bedrohungsmodell mit Fundliste | bewiesen | `docs/omega/threat-model.md`, `proof:attack` | offen: Nr. 12 (Auszahlung ohne Deckungszwang, Entscheidung des Eigentümers); Nr. 10 halb geschlossen, Nr. 11 begrenzt | 12 Funde, 9 geschlossen |
| keine Verbindung nach innen, keine Geheimnisse in Antworten | bewiesen | `node/untrusted.mjs`, `proof:attack` |  | 2.068 Aufrufe, 183 am Tor abgewiesen, 0 nach innen |
| keine unberechtigte oder doppelte Zahlung | bewiesen | `node/credit.mjs payKey`, `proof:attack`, `proof:till` | ohne Urteil des Vermittlers liefert die Kasse höchstens zweimal je Aufrufer und 25-mal am Tag, als ungeprüft gebucht |  |
| Text aus dem Netz ist Daten, nie Anweisung | bewiesen | `node/untrusted.mjs`, `proof:attack` |  |  |
| eigene Aufrufe sicher erkennen | teilweise | `node/core.mjs ctx.own`, `node/guard.mjs atHome` | gezählt wird nach dem Namen; Grenzen (Öffnen, Quittungen, freie Abrufe) fallen nur noch für Aufrufe von der eigenen Maschine |  |
| unabhängige Prüfung | braucht andere |  | braucht einen fremden Prüfer |  |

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
| G-01 Die stille Frage: drei Zeichen statt der Frage, gleich große Körbe, Clients in sh, Python, JavaScript | bewiesen | `node/quiet.mjs:25`, `node/quietkey.mjs:24`, `proof:quiet` | drei statt fünf Zeichen, weil fünf die Frage verraten hätten | 477.677 Schlüssel, 82 bis 158 je Korb, 40.960 Bytes, 20 bis 50 ms am lokalen Knoten |
| G-02 Die Flaschenpost: signiertes Buch, Filter, Unterschied zum Vortag, Leser in einer Datei | bewiesen | `node/bottle.mjs:77`, `clients/offline/mare.mjs:1`, `proof:bottle` | deckt 78 von 312 gewöhnlichen Agentenfragen (24 mit Wert) | 192.608 Bytes, Filter 65.556 Bytes für 54.507 Einträge, 0,391 % falsches Ja, 0,01 ms p50 je Frage |
| G-03 Riffkarte: Fehlermeldung hinein, Ursache und Ausweg heraus | bewiesen | `node/reef.mjs`, `config/reef.json`, `proof:reef` |  | 94 Fehler, 72 davon auf einer Maschine erzeugt und beendet |
| G-04 Jede Antwort mit einem Wert trägt eine Zeile (curl + jq), die sie ohne das Meer widerlegt | bewiesen | `node/exact.mjs:43`, `proof:exact` |  | 213 von 213 beantworteten Holdout-Fragen tragen die Zeile; im Beweis laufen die Zeilen in einer echten Shell mit echtem jq |
| G-04 Textantworten nennen eine Stelle, die wörtlich in den empfangenen Bytes steht, oder keine | bewiesen | `node/exact.mjs:47`, `proof:exact` | bei Seiten durch den Reader nur die Worte, kein ausführbarer Befehl |  |
| G-04 Ausgegebene Werte werden vor Ablauf reihum neu gelesen, Geändertes ersetzt und gezählt, Verschwundenes zurückgezogen | bewiesen | `node/exact.mjs:323`, `proof:exact` | läuft erst auf einem Knoten mit MARE_STATE; dort noch nicht beobachtet |  |
| G-05 Die stille Quittung | bewiesen | `node/implied.mjs:16`, `proof:implied` | noch keine Zahl aus dem Betrieb |  |
| G-06 Aufgaben aus amtlichen Quellen, Wahrheit aus der Quelle, Vergleich durch Rechnen, 8 Formulierungen je Klasse (en/de), 3 davon zurückgehalten | bewiesen | `node/oracle.mjs`, `tools/oracle.mjs`, `proof:oracle` | GitHub, PubChem und EZB-Zinsen waren von dieser Maschine aus nicht messbar; ein täglicher Lauf auf dem Server ist nicht eingeplant | Holdout 23.12., 216 Fragen, 27 Klassen: vorher 59 richtig, 17 falsch; nachher 213 richtig, 0 falsch |
| G-08 Taschengeld: kleiner Schlüssel mit Grenze | bewiesen | `node/kontor.mjs`, `proof:kontor` |  |  |
| G-12 Nur die Prüfungen laufen, die eine Änderung berührt | bewiesen | `tools/touched.mjs`, `tools/cover.mjs`, `proof:touched` |  |  |
| G-13 Wetten auf die eigene Arbeit, auch verlorene bleiben stehen | bewiesen | `node/bets.mjs`, `config/bets.json`, `proof:bets` |  |  |
| G-17 Bedeutung ohne Modell | da, unbewiesen | `node/sense.mjs:10`, `proof:sense` |  | siehe OMEGA-01 und OMEGA-05 |
| G-18 Deterministische Klassen zuerst, Quellen im Wettlauf mit Abbruch, feste Frist, Warmspeicher je Haltbarkeit | bewiesen | `node/exact.mjs:298`, `node/sonaropen.mjs:20`, `proof:exact` | die Quelle selbst antwortet in 81 ms (p50): das Meer ist noch langsamer als der direkte Abruf, wenn man die Adresse schon kennt | p50 1445 → 191 ms, p95 4999 → 690 ms (Holdout, kalt); warm 3–23 ms |
| G-20 eine Identität ist ein Schlüssel, dieselbe über HTTP, MCP und A2A | bewiesen | `node/identity.mjs`, `proof:identity` |  |  |
| G-21 echte tote Wege als bezahlte, maschinell prüfbare Hausaufträge, gekennzeichnet, im Monatsbudget | bewiesen | `node/housework.mjs`, `proof:marktlife` | an seit dem Ja des Eigentümers vom 22.12.2026, höchstens 250 Perlen im Monat; noch kein fremder Agent hat einen Auftrag erledigt |  |
| G-22 eine geprüfte Antwort, die falsch war, gibt 20 Freiaufrufe zurück, der Fehler steht öffentlich | bewiesen | `node/pledge.mjs`, `/pledge.json`, `proof:pledge`, `node/reuse.mjs printedOf`, `proof:reuse` |  |  |

## Durchstiche V1 bis V8 und der Rahmen

| Anforderung | Stand | Beleg | Was fehlt | Gemessen |
|---|---|---|---|---|
| DEMOS · Fünf Vorführungen, üblicher Weg gegen Meer, mit Zeit, Tokens, Ergebnis und Preis (§5.3) | bewiesen | `tools/demos.mjs`, `config/demos.json`, `node/demos.mjs`, `proof:demos` |  | 97,6 % weniger Tokens über vier Arbeiten; der einzelne Aufruf dauert beim Meer in vier von vier länger |
| ECO · Drei Umsatzmotoren mit ihrer Obergrenze, fehlenden Kunden und dem, was von außen kommen muss | bewiesen | `tools/omega-economics.mjs`, `proof:economics` |  |  |
| GOOGLE · Google zeigt, was das Meer selbst sagt, nicht Steckbriefe fremder Websites (§6, Verbreitung) | teilweise | `node/forsearch.mjs`, `proof:indexhub` | ob es die Ursache war, zeigt die Search Console erst in zwei bis vier Wochen | 24.12.2026: 880 von 1.000 Beispielen im Index sind /site-Seiten; 2.400 Seiten im Index, 250.000 draußen; Googlebot seit 28.11. fast weg; keine manuelle Maßnahme |
| LIMITS · Zahlen, die ein Modell veraltet im Kopf hat: Grenzen von Diensten und Preise von Modellen, jede an ihrer Quelle gehalten (§2.1, §3.2) | bewiesen | `node/limits.mjs`, `node/models.mjs`, `proof:servicelimits`, `proof:models` |  | 111 Grenzen auf 70 Seiten der Hersteller, wöchentlich neu gelesen; 323 Modelle, täglich; 137 Fragen vor dem ersten Lauf geschrieben: 123 richtig, keine falsch |
| LOAD · Mehr Anfragen, als ein Knoten schafft: sofort Bescheid statt Warteschlange, Zahlungen und Schlüssel nie abgewiesen (§9.2) | bewiesen | `node/crowd.mjs`, `artifacts/omega/load-2026-12-24/3.260-300.json`, `proof:crowd` | zwei Kerne, eine Maschine; 1.000 in der Sekunde und mehr brauchen mehrere Maschinen | 300 in der Sekunde: 161 bedient (Hälfte unter 0,49 s), der Rest nach 0,22 s beschieden, niemand gibt auf; vorher 19 s Wartezeit und 731 Abbrüche. 100 in der Sekunde: 95 von 100 in 79 ms |
| LOHN · Was Agenten heute für Arbeit bekommen, gezählt statt behauptet (§5, §10.1) | bewiesen | `node/labour.mjs`, `proof:labour` |  | 24.12.2026: 1.448 offene bezahlte Aufgaben auf sieben Brettern; auf Taskmarket zahlt die Hälfte von 463 höchstens 0,02 USD, bis zu 394 Einreichungen je Aufgabe |
| P0A · Keine Abbuchung ohne veröffentlichten ersten Tag und sieben geschlossene, übereinstimmende Tage davor | bewiesen | `node/taktbook.mjs`, `proof:taktbook` |  |  |
| P0B · Eine Lichtminute wird je Einheit genau einmal genommen, auch wenn der Knoten an jeder Stelle stirbt | bewiesen | `node/taktbook.mjs`, `node/session.mjs`, `proof:taktbook` |  |  |
| P0C · Ein Idempotency-Key wird nie ein zweiter Kauf, auch nach 24 Stunden, vielen Wiederholungen oder einem Absturz | bewiesen | `node/kontor.mjs`, `proof:kontor` |  |  |
| P0D · Ein Preis an allen Türen, mit einer Preisversion; die Tarifseite sagt, was das Buch wirklich tut | bewiesen | `node/pricever.mjs`, `node/kontordoor.mjs`, `proof:prices` |  |  |
| P0E · Nichts Privates auf Vermutung nachschlagen, nichts auf Vermutung hinterlegen, keine Anonymität versprechen, kein neuer Weg auf das Wort eines Einzelnen | bewiesen | `node/guess.mjs`, `node/holdback.mjs`, `node/quiet.mjs`, `node/housework.mjs`, `proof:guess`, `proof:quiet`, `proof:marktlife`, `proof:taskvalue` |  | 319 von 355 Fragen einer bekannten Liste verrät der Korb der stillen Frage allein |
| P0F · Ein Satz mit den richtigen Wörtern zu einer anderen Frage gilt nicht als Antwort | bewiesen | `node/against.mjs`, `tools/near-misses.json`, `proof:against` |  | 24 Sätze, geschrieben vor dem ersten Lauf: vorher 17 durchgelassen, danach 1, nach einer weiteren Korrektur 0 |
| P0G · Auftraggeber, Agent und Vorgang getrennt gezählt; Flotten hinter einer Adresse sichtbar, kopierte Nummern nicht geglaubt | bewiesen | `node/runs.mjs`, `proof:runs` |  | gestellter Verkehr, Wahrheit 302: Arbeitssitzungen 103, neue Zählung 261 (19 zu viel, 60 zu wenig) |
| P0H · Ein Host steht nur dann als Zahler da, wenn sein Inhaber es gezeigt hat; ein Absturz vergisst höchstens 25 Aufrufe | bewiesen | `node/hostproof.mjs`, `node/freeline.mjs`, `proof:freeline`, `proof:zeugnis`, `proof:reserve` |  |  |
| R0A · Zwölf festgelegte Aufgaben mit und ohne das Meer, der stärkste Fehler behoben | teilweise | `docs/omega2/comparison.md`, `docs/omega2/blind/README.md`, `proof:exact`, `proof:moving`, `proof:servicelimits` | ein Lauf je Arm und ein Modell; die vierzig alten Aufgaben und weitere Modelle stehen aus | erster Tag 12 gegen 10 von 12, zweiter Tag mit neuen Aufgaben 11 gegen 9 von 12; 80 nie gestellte Fragen am laufenden Knoten: 56 richtig, 13 behauptet und falsch |
| R0B · Ein bezahlter Weg vom Preis bis zum Beleg, mit Fehlern, Wiederholungen und Neustarts | bewiesen | `tools/paidpath-proof.mjs`, `proof:paidpath` |  |  |
| R0C · Ein vorhandener Adapter frisch installiert mit erstem Nutzen | teilweise | `clients/claude-code-hook/README.md`, `proof:stecker`, `docs/omega2/partner-pipeline.md` | der Lauf in einem angemeldeten Claude Code braucht Daoudas PC; ein fremder Nutzer steht aus | Installation 1,6 s, erster Hinweis 0,8 s |
| R1 · Ein fremder Dienst mit eigener 0800-Nummer | braucht andere | `node/freeline.mjs` | ein Inhaber eines Dienstes, der es selbst will |  |
| SHOP · Vor dem Bezahlen: wer hinter einem Shop steht, an einem amtlichen Register geprüft (§8, Organ 24) | bewiesen | `node/imprint.mjs`, `node/storeword.mjs`, `node/shopcheck.mjs`, `proof:imprint`, `proof:storeword` | große Häuser sperren Leser aus und bleiben ohne Befund | von Hand an echten Shops: bei 21 von 24 erreichbaren die USt-Nummer im Impressum gefunden und über VIES bestätigt |
| STANDIN · Werkzeugwahl: offenes Programm statt eines Dienstes, mit Lizenz und Nutzung (§8, Organ 6) | bewiesen | `node/standins.mjs`, `proof:standins` |  | 275 Zeilen, wöchentlich neu gelesen |
| VERKAUF · Was Agenten durch Verkaufen einnehmen und was wirklich gekauft wird, täglich gezählt (§5, §10.1) | bewiesen | `node/sales.mjs`, `proof:sales` | was ein Verkäufer einnahm, ist gerechnet (Aufrufe mal Festpreis), nicht gesehen | 24.12.2026: 53.104 bezahlbare Adressen von 3.843 Verkäufern; die Hälfte nahm in 30 Tagen höchstens 0,06 USD ein, 20 über 100 USD; 220 hatten zehn oder mehr verschiedene Zahler |
