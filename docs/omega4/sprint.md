# OMEGA IV · Sprintbericht

Erzeugt von `tools/sprint4.mjs` am 2026-12-25 12:16 UTC, Fassung 3.262.0. Was nicht gelesen wurde, steht als „nicht gemessen“. Eigene Aufrufe zählen nirgends mit.

## Das Ziel
| | |
|---|---|
| Echte fremde Arbeitssitzungen heute | 13 |
| Ziel am Tag | 100.000 |
| gestern | 43 |
| bester Tag | 263 am 2026-12-12 |
| dafür nötig bis Mitternacht in Berlin | 2,59 Sitzungen in der Sekunde |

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
| verbunden und nie gefragt | 2.351 Programme, 222 Sitzungen in 7 Tagen | `why.mjs`: Ein fehlgeschlagener Befehl fragt von selbst | Sitzungen im Kanal `ci` |
| Nach einem Neustart zählte derselbe Aufrufer noch einmal (zu unseren Gunsten) | 3 bis 10 Neustarts am Tag | Geheimnis des Tages übersteht den Neustart | `tools/adoption-proof.mjs` |

## Heute auf der Tafel
| | |
|---|---|
| Sitzungen, nach UTC und nach Berliner Uhr | nicht gemessen und nicht gemessen |
| Aufgaben, davon mit brauchbarer Antwort | nicht gemessen |
| Antworten an Agenten, 95 von 100 da in | nicht gemessen |
| Fragen fremder Leute, nie vorher gestellt | 49 richtig, 18 falsch, 133 offen von 200 (3.262.0) |
| Zahlungen von anderen | 0 |

## Weitergegebene Ergebnisse (Versuch)
Noch nicht live. Nach 14 Tagen ohne eine Sitzung über einen Link wird nichts dazugebaut.

## Last
Noch nicht gemessen.

## Was im Weg steht
- Die ChatGPT-App ist weiter in Prüfung bei OpenAI.
- npm und Moltbook brauchen ein Konto von Daouda.
- In die Kataloge von Coinbase und PayAI kommt nur, wer eine erste Zahlung bekam.

## Was nur Daouda entscheiden kann
- Die fünf Testzahlungen über zusammen 0,09 USDC, als eigene gekennzeichnet (`/pay/wallet`).
- Takt ab 27. Dezember: höchstens 20 Zahler und 1 USD am Tag.
- Ein npm-Konto, dann läuft `why.mjs` als `npx`-Befehl.

Nächster Schritt: 3.263 live stellen, dann eine Stunde Last auf der eigenen Prüfmaschine fahren.
