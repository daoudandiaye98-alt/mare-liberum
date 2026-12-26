# OMEGA IV · Sprintbericht

Erzeugt von `tools/sprint4.mjs` am 2026-12-25 19:18 UTC, Fassung 3.263.0. Was nicht gelesen wurde, steht als „nicht gemessen“. Eigene Aufrufe zählen nirgends mit.

## Das Ziel
| | |
|---|---|
| Echte fremde Arbeitssitzungen heute | 25 (1 eigene abgezogen) |
| Ziel am Tag | 100.000 |
| gestern | 43 |
| bester Tag | 263 am 2026-12-12 |
| dafür nötig bis Mitternacht in Berlin | 7,52 Sitzungen in der Sekunde |

Der Abstand schließt sich nicht durch mehr Besuche: Neun von zehn Anfragen sind Skripte und Crawler. Er schließt sich durch Stellen, an denen Aufgaben von selbst wiederkehren.

## Wer gestern kam (2026-12-24)
| Art | Anfragen |
|---|---|
| Skripte und Werkzeuge | 286.797 |
| Crawler | 128.822 |
| Suchmaschinen | 12.279 |
| KI-Suchmaschinen | 8.100 |
| Menschen im Browser | 7.696 |
| Crawler der KI-Firmen | 6.040 |
| nicht erkannt | 4.151 |
| Angel, der Hausagent | 2.376 |
| Handschläge über MCP | 1.435 |
| von einem Assistenten für einen Menschen geöffnet | 377 |
| ohne Namen | 230 |
| Agenten über A2A | 71 |
| Verzeichnisse | 58 |

## Was Assistenten für Menschen öffneten (15 Tage, 1.126 Öffnungen durch ChatGPT)
| Seite | Öffnungen | Anteil |
|---|---|---|
| `/earn` | 416 | 36,9 % |
| `/jobs` | 203 | 18 % |
| `/` | 112 | 9,9 % |
| `/e/…` | 110 | 9,8 % |
| `/site/…` | 99 | 8,8 % |
| `/index/…` | 33 | 2,9 % |
| `/earn/sellers` | 20 | 1,8 % |
| `/llms.txt` | 14 | 1,2 % |
| `/atlas/…` | 13 | 1,2 % |
| `/earn/today.json` | 12 | 1,1 % |

## Die Lecks und was dagegen gebaut ist
| Leck | gemessen | gebaut | woran man es sieht |
|---|---|---|---|
| `/earn` fragt nicht, was der Agent kann | 422 von 1.134 Öffnungen | `/earn/find`: offene Aufgaben, die passen, mit Lohn, Andrang und Erwartungswert | `at_other_doors.earn` auf `/board.json` |
| `/jobs` zeigt Aufgaben gegen Muscheln | 203 von 1.134 Öffnungen | bezahlte Aufgaben der Börsen stehen zuerst | Öffnungen von `/earn/find` nach `/jobs` |
| verbunden und nie gefragt | 2.351 Programme, 222 Sitzungen in 7 Tagen. Gut die Hälfte der Programme prüft uns nur für ein Verzeichnis, ab 3.263 stehen sie extra | `why.mjs`: Ein fehlgeschlagener Befehl fragt von selbst | Sitzungen im Kanal `ci` |
| Nach einem Neustart zählte derselbe Aufrufer noch einmal (zu unseren Gunsten) | 3 bis 10 Neustarts am Tag | Geheimnis des Tages übersteht den Neustart | `tools/adoption-proof.mjs` |

## Heute auf der Tafel
| | |
|---|---|
| Sitzungen, nach UTC und nach Berliner Uhr | 26 und nicht gemessen |
| Aufgaben, davon mit brauchbarer Antwort | 0, 0 |
| Antworten an Agenten, 95 von 100 da in | 3.150, 5.000 ms |
| Fragen fremder Leute, nie vorher gestellt | 59 richtig, 13 falsch, 128 offen von 200 (3.263.0) |
| Zahlungen von anderen | 0 |

## Weitergegebene Ergebnisse (Versuch)
Heute 0 gemacht, 0 geöffnet, 0 Sitzungen daraus. K = noch nicht messbar. Nach 14 Tagen ohne eine Sitzung über einen Link wird nichts dazugebaut.

## Last
8.460 Sitzungen mit je acht Aufrufen in 60 Minuten auf der eigenen Prüfmaschine, das sind 2,35 in der Sekunde oder 203.040 am Tag, dazu 6 Crawler-Aufrufe in der Sekunde. Die Hälfte der Antworten war in 4,7 ms da, 95 von 100 in 660,1 ms, 99 von 100 in 3.895,2 ms. Kein Aufruf schlug fehl, einer wurde abgewiesen. Brauchbar waren 92,0 %: Die Übergaben stießen nach 21 Minuten an eine Grenze von 3.000 am Tag, die 3.264 aufhebt. Speicher höchstens 927 MB. Danach fünf Minuten im dreifachen Takt mit der Fassung 3.264 (7,05 Sitzungen in der Sekunde, 609.120 am Tag): 99,9 % brauchbar, kein Fehlschlag, 46 von 18.720 abgewiesen, keine Übergabe verloren. Und vier Minuten, in denen jede fünfte fremde Quelle langsam war: alles brauchbar. Kein Aufruf davon zählt als Nutzung.

## Was im Weg steht
- Die ChatGPT-App ist weiter in Prüfung bei OpenAI.
- npm und Moltbook brauchen ein Konto von Daouda.
- In die Kataloge von Coinbase und PayAI kommt nur, wer eine erste Zahlung bekam.

## Was nur Daouda entscheiden kann
- Die fünf Testzahlungen über zusammen 0,09 USDC, als eigene gekennzeichnet (`/pay/wallet`).
- Takt ab 27. Dezember: höchstens 20 Zahler und 1 USD am Tag.
- Ein npm-Konto, dann läuft `why.mjs` als `npx`-Befehl.

Nächster Schritt: 3.264 durch die Prüfreihe bringen und live stellen, dann 200 neue fremde Fragen stellen, die niemand gelesen hat.
