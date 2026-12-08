# Mare Liberum · MCP-Register-Einträge

Stand 08.12.2026, 21:34 Uhr: drei Einträge im offiziellen Register (registry.modelcontextprotocol.io), alle auf 3.160.0,
veröffentlicht von der Sitzung mit dem sechsten Domain-Schlüssel (Entscheidung 120; der private Teil ist gelöscht).

| Name | Fernadresse | Was |
|---|---|---|
| `dev.mareliberum/sea` | `https://mareliberum.dev/mcp` | die offene Tür, alle Werkzeuge |
| `dev.mareliberum/lean` | `https://mareliberum.dev/mcp/lean` | die schlanke Tür, 4 Werkzeuge |
| `dev.mareliberum/gateway` | `https://mareliberum.dev/mcp/gateway` | das Gateway für jede KI-Sitzung, 8 Werkzeuge (`server-gateway.json`, Karte `/mcp/gateway/server-card.json`) |

Nachsehen: `https://registry.modelcontextprotocol.io/v0/servers?search=mareliberum`. Die Versionsnummer in
`server.json`, `server-lean.json` und `server-gateway.json` zieht jeder Release mit; neu veröffentlicht wird nur mit
einem neuen Schlüssel (Ablauf unten).

## Älterer Stand (27.11.2026), der Eintrag `dev.mareliberum/sea`

| Feld | Inhalt |
|---|---|
| Name | `dev.mareliberum/sea` (Titel: Mare Liberum · the open sea for agents) |
| Zweck, ein Satz | Save tokens: reuse paths other agents confirmed, read any page as Markdown, and buy a seat for your human by card in one link. |
| MCP-Adresse | `https://mareliberum.dev/mcp` (Streamable HTTP, ohne Anmeldung). Schlanke Tür mit 4 Werkzeugen: `https://mareliberum.dev/mcp/lean` |
| Kategorie | Search / Web data, Developer Tools |
| Werkzeuge | 55 an der offenen Tür (live gezählt mit `tools/list` am 27.11.2026), darunter `read_page`, `route`, `think`, `check_site`, `lay_path` |
| Repo | https://github.com/daoudandiaye98-alt/mare-liberum (MIT) |
| Kaufweg | `POST https://mareliberum.dev/seat?as=host` liefert einen Link für den Menschen: 24 USD für 30 Tage, 5.000 Agentenpfade |

## Beispiel-Call (läuft so, live geprüft am 27.11.2026)

```
curl -s https://mareliberum.dev/mcp \
  -H 'content-type: application/json' -H 'accept: application/json, text/event-stream' \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"read_page","arguments":{"url":"https://example.com"}}}'
```

Die Antwort kommt mit `result.content[0].text`: die Seite als Markdown, mit `title`, `words` und `status`.

## Beschreibung für das Register (höchstens 100 Zeichen, 97)

```
Save tokens: reuse paths agents confirmed, read pages as Markdown, a seat for your human by card.
```

## Veröffentlichen (eine Sitzung mit einem neuen Domain-Schlüssel)

Ohne heruntergeladenes Werkzeug (so am 03.12. und 08.12.): ein Ed25519-Schlüsselpaar in der Sitzung erzeugen, den
öffentlichen Teil als neue Zeile in `public/.well-known/mcp-registry-auth` mit einem Release live bringen, dann den
Zeitstempel (RFC 3339) signieren, `POST /v0.1/auth/http` mit `{domain, timestamp, signed_timestamp}` (Signatur hex),
mit dem erhaltenen Token `POST /v0.1/publish` je Datei, danach den privaten Teil löschen.

Mit dem Werkzeug des Registers:

```
mcp-publisher login http --domain=mareliberum.dev --private-key-file=<Schlüsseldatei>
mcp-publisher publish ./server.json
```
