# MJD Football Scout Backend

REST API fuer Spielerverwaltung, Authentifizierung, Watchlists, Vergleich und Scouting-Reports.

## Stack
- Node.js + TypeScript + Express
- MongoDB (native driver)
- Zod (Input-Validierung)
- JWT (Access/Refresh Tokens)
- Winston (Logging)

## Kernfunktionen
- Spielerlisten, Statistiken, Highlights, Advanced Search
- Auth mit E-Mail/Passwort und Google Login
- Rollenmodell (`admin`, `user`)
- Geschuetzte Bereiche: Profil, Compare, Reports, Watchlists
- Admin-only Loeschen von Spielern

## Rollen & Zugriff
- `public`: Search, Player-Liste, Stats, Highlights, Advanced
- `authenticated (user/admin)`: Compare, Player-Detail, History, Reports, Watchlists
- `admin`: `DELETE /players/:id`

## Voraussetzungen
- Node.js 26
- MongoDB (lokal oder remote)
- npm

## Installation
```bash
cd server
npm install
```

## Transfermarkt-Suchkatalog

Im Verzeichnis `server/` lädt `npm run transfermarkt:sync` die komprimierte Spielertabelle aus dem [Transfermarkt-Datensatz von dcaribou](https://github.com/dcaribou/transfermarkt-datasets). Eine vorhandene Datei kannst du mit `npm run transfermarkt:sync -- /pfad/zu/players.csv.gz` einlesen. Die API erkennt ausgetauschte Katalogdateien beim nächsten Zugriff.

- Die Datei liegt lokal in `server/data/transfermarkt/players.csv.gz` und wird von Git ignoriert. Für abweichende Pfade `TRANSFERMARKT_FILE` als Umgebungsvariable für den Import und den Server setzen. Der Import prüft die Spalten und IDs, bevor er die bisherige Datei ersetzt.
- Der geprüfte Stand enthält 50.149 Spieler. Die Quelle hat [die Aktualisierung pausiert](https://github.com/dcaribou/transfermarkt-datasets/discussions/383). Die angezeigte Saison stammt aus `last_season`. Verein und Marktwert können veraltet sein. Die Datei enthält keine ELO-Wertung.
- Angemeldete Nutzer sehen ab drei Zeichen bis zu 25 Katalogvorschläge und gespeicherte Spieler. Fehlen direkte Treffer, schlägt der Katalog bei längeren Namen ähnliche Schreibweisen vor. Diese Vorschläge werden nie automatisch mit gespeicherten Spielern verknüpft.
- Bei einer abgesendeten Suche prüft die API MongoDB und Transfermarkt. Ein exakter Name oder ein exakter Nachname im Katalog genügt. Bei fehlenden, teilweisen oder nur ähnlich geschriebenen Treffern fragt der Server zusätzlich [TheSportsDB](https://www.thesportsdb.com/API.php) und bei konfiguriertem Schlüssel API-Football parallel ab. Bei einem Ausfall bleiben die übrigen Treffer verfügbar. Eine erfolglose Suche mit erreichbarem Katalog liefert eine leere Liste.
- TheSportsDB benötigt keinen eigenen Schlüssel. Der Server filtert nach Fußball und speichert Antworten für 15 Minuten im Arbeitsspeicher. Bei gesperrtem API-Football-Konto oder verweigertem Zugriff pausiert der Server Anfragen an diesen Anbieter für 15 Minuten pro Prozess. Anschließend versucht er es bei der nächsten passenden Suche erneut.
- Die Suche verändert keine Profile. Erst „Save“ speichert den gewählten Spieler in der bestehenden Collection `players`. Dafür genügt `{"data":{"transfermarktId":"342229"}}` an `POST /players` mit Anmeldung. Die API liest das Profil aus der Datei. Neue Treffer haben vor dem Speichern keine MongoDB-ID.
- Ein eindeutiger partieller Index schützt die `transfermarktId` beim gleichzeitigen Speichern. Bei älteren Datensätzen ohne Anbieter-ID prüft der Server Name und Geburtstag sowie die Nationalität, soweit vorhanden. Gespeicherte Daten bleiben bei erneuter Suche erhalten.
- Das Docker-Image lädt standardmäßig die Spielertabelle beim Build (`INCLUDE_TRANSFERMARKT=players`). Mit `--build-arg INCLUDE_TRANSFERMARKT=true` kommen Leistungsdaten und Websites hinzu. `false` überspringt den Import beim Build. Fehlt die Datei am Standardpfad, lädt die API die Spielertabelle beim ersten Zugriff für 24 Stunden in den Arbeitsspeicher. Bei einem abweichenden Pfad muss die Datei dort vorliegen. Nutzungsrechte für öffentliche Daten- und Bildanzeige vor Veröffentlichung prüfen.

### Ehemalige Spieler (Legenden)

Die Transfermarkt-Tabelle beginnt mit der Saison 2012/13. Bekannte Spieler, die vorher aufgehört haben, stehen in `src/scraper/legends.json.gz`. Die Datei gehört zum Repository, der Server fragt Wikidata im Betrieb nicht ab. `npm run legends:sync` erneuert sie aus [Wikidata](https://www.wikidata.org/) (CC0) und dauert einige Minuten.

- Aufgenommen werden Fußballer mit Transfermarkt-ID, die vor 1985 geboren sind und in mindestens 25 Wikipedia-Sprachen einen Artikel haben. Bei gleicher Transfermarkt-ID gilt der Eintrag aus der Transfermarkt-Tabelle.
- Marktwert und Elo bleiben leer. Beim Durchschnittsalter zählen Legenden nicht mit.
- Der Server gibt nur Fotos von Wikimedia Commons aus (`src/middleware/licensed-photos.ts`). Für alle anderen Spieler zeigen Website und App die Initialen. Die gespeicherten Adressen bleiben in der Datenbank.
- Fotos stammen von Wikimedia Commons. Urheber und Lizenz stehen in `imageCredit` und müssen im Profil sichtbar bleiben.

### Offizielle Spielerwebsites

Im Verzeichnis `server/` lädt `npm run websites:sync` die [offiziellen Websites aus Wikidata](https://www.wikidata.org/wiki/Property:P856) anhand der [Transfermarkt-Spieler-ID](https://www.wikidata.org/wiki/Property:P2446). Es ist kein Schlüssel erforderlich. Der Import speichert `websites.json` neben `players.csv.gz`. Eine bereits heruntergeladene Wikidata-Antwort lässt sich mit `npm run websites:sync -- /pfad/zu/websites.json` importieren. Beim Docker-Build mit `INCLUDE_TRANSFERMARKT=true` wird der Import mit ausgeführt.

Die Suche berücksichtigt bevorzugte Wikidata-Einträge ohne Enddatum und filtert Anbieterprofile, soziale Netzwerke und uneindeutige Domains. Der Domainname muss zum Spielernamen passen. So können Seiten unter einem Künstlernamen fehlen. Die Erreichbarkeit und aktuelle Inhaberschaft der Domains werden nicht automatisch geprüft. Für Spieler ohne passende Website bleibt das Feld leer. Bei bereits gespeicherten Spielern wird ein bisheriger Transfermarkt-Link beim Lesen ersetzt oder ausgeblendet. Die Datenbank ändert sich erst beim Speichern oder Aktualisieren.

### Leistungsdaten und Auszeichnungen

Im Verzeichnis `server/` nach dem Spielerimport `npm run performance:sync` ausführen. Der Import verarbeitet `competitions`, `games`, `appearances`, `game_lineups` und `transfers` aus demselben Datensatz und ergänzt [Auszeichnungen aus Wikidata](https://www.wikidata.org/wiki/Property:P166) über die [Transfermarkt-ID](https://www.wikidata.org/wiki/Property:P2446). Ist Wikidata nicht erreichbar, verwendet er eine vorhandene `awards.json`. Mit `npm run performance:sync -- --offline` lässt sich der Index aus den lokal vorhandenen Dateien neu berechnen. Die API selbst benötigt nur `players.csv.gz` und `performance.jsonl.gz` im selben Verzeichnis. Sie prüft die Katalogdateien beim Zugriff auf Änderungen. Der Import ersetzt den Index erst nach erfolgreicher Berechnung.

Der Transfermarkt-Datenstand reicht bis zum 6. Juli 2026. Die letzten erfassten Spielereinsätze sind vom 28. Juni 2026. `performance.asOf` ist der letzte erfasste Einsatz des jeweiligen Spielers. Die Daten decken nur einen Teil der Wettbewerbe und Spielzeiten ab.

- **MJD Elo** ist eine eigene ergebnisbasierte Schätzung. Jeder Spieler startet mit 1.500 Punkten. Wir verarbeiten die Spiele chronologisch. Die Stärke des Gegners ist der mit Einsatzminuten gewichtete Mittelwert der gegnerischen Spieler vor dem Spiel. Beide Seiten müssen mindestens neun Spieler und 810 Minuten aufweisen. Mit dem üblichen Elo-Erwartungswert E auf der 400er-Skala ändert sich die Wertung um `20 × min(Minuten / 90, 1) × (Ergebnis − E)`. Sieg, Remis und Niederlage zählen 1, 0,5 und 0. Das Verfahren hängt stark von der Teamleistung ab.
- Ab fünf gewerteten Spielen und 450 gewerteten Minuten enthält `performance.rawElo` die gerundeten Punkte. Das bestehende Feld `elo` zeigt den gerundeten Erwartungswert gegen 1.500 Punkte auf der Skala 0–100. 50 entspricht einem gleich starken Gegner. Bei unzureichenden Daten bleibt das Feld wie bisher 0 und die Suche zeigt keine Bewertung. Andere Anbieter verwenden eigene Skalen.
- **Attribute** sind sechs beobachtete Leistungswerte ab fünf Einsätzen und 450 Minuten. Tore und Vorlagen pro 90 Minuten werden mit 100 multipliziert und bei 100 begrenzt. Die übrigen Werte sind die durchschnittliche Spielzeit in Prozent von 90 Minuten sowie die Anteile der Einsätze ohne Karte, mit Teamsieg und mit eigenem Tor. Technische Fähigkeiten wie Tempo oder Dribbling lassen sich daraus nicht ableiten.
- **Titel** zählen Einsätze bei einem siegreichen Finale oder für den Meister einer ausgewählten Liga mit vollständigem Hin- und Rückspielplan, eindeutigem ersten Tabellenplatz am letzten Spieltag und maximaler Punktzahl. Die Ergebnisse sind Näherungen und keine offiziellen Medaillenlisten. **Awards** umfassen ausgewählte Wikidata-Ehrungen und die meisten erfassten Ligatore bei ausreichender Spielabdeckung. Pro Wikidata-Ehrung zählen unterschiedliche Datumsangaben, ohne Datum ein Eintrag.
- Bei einem neuen Profil speichert der Server die Daten aus dem Index. Bei vorhandenen Profilen ergänzt er leere Felder in der Antwort. Eine Suche schreibt nichts nach MongoDB.

### Gespeicherte Spieler aktualisieren

Mit `PUT /players/:id` aktualisierst du einen Spieler. `PUT /update-players` ist für Admins und verwendet denselben Abgleich für alle gespeicherten Profile. Der optionale Scheduler führt diesen Sammelabgleich ebenfalls aus.

- Ein Update gleicht verknüpfte Transfermarkt-Profile ausschließlich über ihre ID ab. Lokal bereitgestellte Dateien müssen für neue Daten erneut importiert werden. Der Abgleich kann zwischengespeicherte PlayerElo-Werte übernehmen und verbraucht kein PlayerElo-Kontingent.
- Bei älteren Profilen ohne Transfermarkt-ID prüft die API Name, vollständigen Namen und Titel. Ein passendes Geburtsdatum erlaubt auch Initialen. Ohne Geburtsdatum kann ein eindeutiger vollständiger Name genügen. Bei mehreren gleich guten Treffern bleibt das Profil unverändert. Ohne passenden Katalogeintrag kann die API den Namen an TheSportsDB und weitere konfigurierte Anbieter senden. Bei einem eindeutigen Treffer speichert das Update die verfügbare Anbieter-ID am bestehenden Profil.
- Nur tatsächlich geänderte Felder werden geschrieben. Fehlende Werte lassen bestehende Angaben bestehen. Ein älterer Saisonstand überschreibt keine neueren Vereins- und Marktwertdaten. Nur Änderungen setzen den Zeitstempel neu. Änderungen von Verein, Marktwert und Elo werden im Spielerverlauf erfasst.
- Die Einzelantwort enthält `updateStatus` mit `updated`, `unchanged` oder `unavailable`. Der Sammelabgleich liefert `counts` mit diesen drei Zahlen und `failed` sowie die geänderten Profile in `players`.

### Optionales PlayerElo

Der [kostenlose Tarif](https://playerelo.football/api-access) ist für Tests und Hobbyprojekte vorgesehen und umfasst 500 Anfragen im Monat und zehn pro Minute. Den Schlüssel als `PLAYERELO_API_KEY` ausschließlich auf dem Server konfigurieren und die API neu starten. Die [Spielersuche](https://playerelo.football/docs) erhält bei einer angemeldeten, ausdrücklich abgeschickten Suche mit Katalogtreffern ab drei Zeichen den Suchbegriff. Beim Tippen bleibt die Suche lokal. Ergebnisse werden pro API-Prozess für 24 Stunden zwischengespeichert. Nur eindeutige Treffer mit passendem Namen, Verein und Positionsgruppe werden übernommen. Ausfälle oder ausgeschöpfte Kontingente lassen die lokale Suche verfügbar.

Der externe Wert steht mit Abrufdatum und Anbieter-ID in `playerElo` und bleibt getrennt von MJD Elo. Beim Anlegen eines Spielers übernimmt der Server ihn aus seinem Zwischenspeicher. Nach einem Neustart, auf einem anderen Serverprozess oder nach Ablauf des Caches kann eine erneute Suche erforderlich sein.

## Umgebungsvariablen
Bei `npm run dev:local` liest die API `server/.env.development.local`, bei `npm run dev` standardmäßig `server/.env`. In Produktion werden die Variablen direkt beim Hoster gesetzt. Ohne `MONGOURI` und `JWT_SECRET` startet der Server nicht. Andere fehlende oder ungültige Werte meldet er beim Start als Warnung mit `[config]` im Log. Für Browserzugriffe in Produktion muss `CLIENT_URL` der tatsächlichen Webadresse entsprechen. Für einen abweichenden Katalogpfad muss `TRANSFERMARKT_FILE` auch bei den Importbefehlen in der Shell gesetzt sein.

```env
NODE_ENV=local
PORT=8080
MONGOURI=mongodb://127.0.0.1:27017/PlayersDB
JWT_SECRET=replace-with-a-long-random-secret
CLIENT_URL=http://localhost:3000
SCRAPERS_ENABLED=false
# Optionale Anbieter für die Spielersuche
API_FOOTBALL_KEY=
PLAYERELO_API_KEY=
# TRANSFERMARKT_FILE=data/transfermarkt/players.csv.gz
# optional: auto-update all players in background
PLAYERS_AUTO_UPDATE_ENABLED=true
PLAYERS_AUTO_UPDATE_INTERVAL_HOURS=12
PLAYERS_AUTO_UPDATE_RUN_ON_STARTUP=false
```

Hinweis: Im Code wird `MONGOURI` verwendet (nicht `MONGO_URI`).

### Scheduler fuer automatische Player-Updates
- Der Backend-Prozess kann `updateAllPlayers` automatisch im Hintergrund ausfuehren.
- Standard-Intervall: alle `12` Stunden.
- Der Job macht nur das Player-Update (keine anderen Aufgaben).
- Steuerung ueber ENV:
  - `PLAYERS_AUTO_UPDATE_ENABLED` (default: `false`)
  - `PLAYERS_AUTO_UPDATE_INTERVAL_HOURS` (default: `12`)
  - `PLAYERS_AUTO_UPDATE_RUN_ON_STARTUP` (default: `false`)

## Scripts
```bash
npm run dev    # tsx watch src/index.ts
npm run build  # esbuild -> dist/index.js
npm start      # node dist/index.js
```

## Lokaler Start
```bash
npm run dev
```
Server laeuft standardmaessig auf `http://localhost:8080`.

## API Uebersicht
### Auth
- `POST /auth/register`
- `POST /auth/login`
- `POST /auth/google-login`
- `POST /auth/refresh`
- `POST /auth/logout`

### Auth Flow (3 Cases: Credentials + Google)
1. Case 1: User registriert mit Credentials und loggt sich spaeter mit Google ein
   Voraussetzung: Google-E-Mail ist verifiziert und gleich wie beim Credentials-Account.
   Ergebnis: `POST /auth/google-login` liefert `200` und verknuepft `googleId` mit dem bestehenden User.
   War die E-Mail des Accounts noch nie bestaetigt, werden Passwort und MFA entfernt und alle Sitzungen beendet (Schutz vor Kontouebernahme).

2. Case 2: Neuer User loggt sich direkt mit Google ein
   Voraussetzung: Google-E-Mail ist verifiziert.
   Ergebnis: `POST /auth/google-login` erstellt einen neuen Google-User und liefert `200`.

3. Case 3: Konfliktfall (E-Mail bereits mit anderem Google-Account verknuepft)
   Voraussetzung: Die E-Mail existiert schon mit einer anderen `googleId`.
   Ergebnis: `POST /auth/google-login` liefert `409` mit:
   `"This email is already linked to another Google account."`

### Players
- `GET /players`
- `GET /players/stats`
- `GET /players/highlights`
- `GET /players/advanced`
- `GET /players/compare` (auth)
- `GET /players/:id` (auth)
- `GET /players/:id/history` (auth)
- `POST /players` (auth)
- `PUT /players/:id` (auth)
- `DELETE /players/:id` (admin)
- `PUT /update-players` (auth)
- `POST /search` (public)
- `GET /search/transfermarkt?name=Mbappe` (authenticated)

### Scouting Reports
- `GET /players/:id/reports` (auth)
- `POST /players/:id/reports` (auth)
- `PUT /reports/:reportId` (auth)
- `DELETE /reports/:reportId` (auth)

### Watchlists (alle auth)
Basis: `/watchlists`
- `GET /`
- `POST /`
- `GET /:id`
- `PUT /:id`
- `DELETE /:id`
- `POST /:id/players`
- `DELETE /:id/players/:playerId`
- `PUT /:id/players/reorder`

## Auth Header
Bei geschuetzten Routen:
```http
Authorization: Bearer <access_token>
```

## Docker
```bash
cd server
docker build -t mjd-football-scout-backend .
docker run --env-file .env -p 8080:8080 mjd-football-scout-backend
```

## Troubleshooting
- `esbuild: command not found`: zuerst `npm install` im `server` ausfuehren.
- `Invalid token type`: es wird ein Refresh Token statt Access Token genutzt.
- CORS Fehler in Production: `CLIENT_URL` korrekt setzen.
