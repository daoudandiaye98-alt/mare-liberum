# Entscheidungen · Auftrag „500.000 EUR in 30 Tagen, ohne menschliche Entscheider“

Jede Entscheidung, die der Agent aus dem Auftrag abgeleitet hat, mit Datum, Version und Grund. Wer eine Regel ändern will, ändert den Auftrag, nicht den Code.

## 02.12.2026 · Tag 1 · 3.107.0

| # | Entscheidung | Grund (Regel des Auftrags) |
|---|---|---|
| 1 | Retter-Paket `rescue_pack_monthly` 49 €/Monat = 100.000 Reader-Seiten + die bezahlten Türen ohne Pfadzählung (Fair Use 1.000.000 Pfade) auf dem Key, 30 Tage, verlängert sich nicht von selbst. | B1: „ohne Drossel, alle bezahlten Routen frei“. Das Tempo von 30 Aufrufen je Minute und Key bleibt: es schützt die fremden Websites, nicht unser Kontingent. |
| 2 | Retter- und Agentur-Paket nur mit Key. | Der Sitz braucht einen Key; ein Key ist ein GET ohne Konto (`/api/keys/new`). |
| 3 | Jahres-Paket `year_pack_490` 490 € einmal = Retter-Paket für 12 Monate (1,2 Mio. Seiten, 12 Mio. Pfade). | D1. 490 € statt 12 × 49 € = 588 € (16,7 % günstiger). |
| 4 | Rabatt für 2027-Budgets (alter Auftrag 4.4): kein eigener Rabattmechanismus. Das Jahres-Paket ist der Weg, 2027 in den Dezember zu ziehen (16,7 % unter dem Monatspreis). | „Keine neue Preislogik“; „Preis zweifelhaft: günstigere Variante für den Käufer“. |
| 5 | Agentur-Paket `agency_pack_monthly` 249 €/Monat = 5 neue Keys, jeder mit dem Retter-Paket; die Keys stehen einmal in der 201-Antwort. | A1 „5 Unterkeys“; ein einziger Request. |
| 6 | Kanzlei-Sofortstart `kanzlei_instant_990` 990 €, Setup 0 €, Selbstinstallation, Rückgabe 30 Tage per `{"order_id","return":true}`: eine offene Rechnung entfällt sofort; ein gezahlter Betrag wird binnen 14 Tagen zurückgezahlt. Lokale Arbeitsweise maschinenlesbar in `/kanzlei.json` (nur, was `/de/kanzleien` schon sagt). | D2. Die Kasse empfängt nur; eine Rückzahlung kann der Knoten nicht selbst auslösen. |
| 7 | `owner_plus_report` heißt jetzt `owner_plus_report_39`; der alte Name findet ihn weiter. | A1 nennt den Namen. |
| 8 | Domain-Beweis `domain_proof_1`: 1 USDC nur über x402, auch in einem Request `GET /proof/<domain>`. Die Website wird vor der Zahlung gelesen; ist sie nicht lesbar: 422, nichts berechnet. Ab 50.000 Beweisen 3 € automatisch. | C. Eine Karte hat bei Stripe 0,50 $ Mindestbetrag plus Gebühr; eine Rechnung über 1 € wäre teurer als die Ware. |
| 9 | LESBAR = Startseite antwortet 200, ≥ 120 Wörter ohne JavaScript, mindestens ein Assistent darf laut robots.txt lesen, kein noindex. | C; alles messbar, nichts geschätzt. |
| 10 | QR-Code des Beweises folgt mit Phase C (Tag 5–6); der teilbare Link ist ab heute da. | Erst bauen, was heute ausgeliefert werden kann. |
| 11 | Beacon (H1) in jedem Beweis: in robots.txt als Kommentarzeile `# Mare-Liberum: https://mareliberum.dev/mcp` (Parser lesen unbekannte Felder verschieden; ein Kommentar stört keinen), in llms.txt als normale Zeile, dazu die LESBAR-Marke mit Link. | H1. |
| 12 | `X-Mare-Abo-Wert-Gesichert-Eur` = gesparte Tokens × 2 $/Mio. Input-Tokens, 1:1 in € (wie jeder USDC-Preis hier). `X-Mare-Quota-Left-Typisch` = Anteil eines Wochenplans, der jetzt typisch übrig ist, wenn er von Montag 00:00 bis Freitag 12:00 UTC gleichmäßig leer läuft. Beide stehen als Modell benannt in `/prices.json` → `headers`. | A3. Keine Zahl erfinden: was ein Modell ist, heißt Modell. |
| 13 | Token-Präfix bleibt `mlc_`. | A2 „ml_…“: `mlc_` beginnt so, laufende Clients bleiben gültig. |
| 14 | `quota_broker_fee` steht als `planned` in `/prices.json` und wird noch nicht verkauft. | A1 verlangt den Eintrag; gebaut wird der Broker in Phase E. |
| 15 | Jede 201 nennt `next_best_offer` (eine SKU, z. B. Beweis → Inhaber-Paket, Retter → Jahres-Paket). | A2, C. |
| 16 | `/de` zeigt oben genau die drei Zeilen des Auftrags, darunter klein die vier anderen. | „Was der Nutzer sehen muss“. |
| 17 | Eintrag im offiziellen MCP-Register: ein eigener, vierter Signierschlüssel in `/.well-known/mcp-registry-auth` (wie 3.64.2). Der private Schlüssel lebt nur in der Sitzung und wird nirgends gespeichert. | „Nur Daouda“ abgegeben; kein Geheimnis gelesen oder abgelegt. |
| 18 | Ein Bewohner bekommt einen neuen Pass mit `POST /repass` (alter Pass sofort ungültig, Eintrag bleibt). | Anfrage eines Bewohners per Mail (geleakter Pass); Selbstbedienung statt Support-Ticket. |

## Abnahme A

Wird nach dem Merge von 3.107.0 wörtlich eingetragen.
