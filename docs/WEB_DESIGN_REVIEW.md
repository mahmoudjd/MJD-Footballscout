# MJD Scout · Prüfung der Webapp gegen Entwurf 2

Auf dem Branch `codex/web-design-v2-completion` wurden Lücken in der V2-Umsetzung der Webapp geschlossen. Der [Vorlagenkatalog](web-design-v2/vorlagen.html) enthält 54 Ansichten für 20 Seitenrouten. Dazu gehören auch Reiter, Dialoge, Rollen und Fehlerzustände. Die [Zuordnung der Vorlagen](../DESIGN_IMPLEMENTATION.md#route--template-mapping) und der [Feature-Plan](WEB_FEATURE_PLAN.md) ergänzen diesen Bericht.

## Befunde und Änderungen

| Bereich | Befund | Umsetzung |
| --- | --- | --- |
| Startseite für Gäste und Anmeldung | Das gemeinsame Einzelbild wich von beiden Vorlagen ab. | Die Gastseite zeigt zwei versetzte Bilder. Die Anmeldung zeigt das dritte Motiv auf großen Bildschirmen. Alle drei stammen aus der V2-Vorlage und dienen nur der Dekoration. |
| Kopfzeile und Suche | Das Desktop-Suchfeld war ein Link. | Eingabe mit Enter oder Suchsymbol, ⌘K und Strg+K. Auf kleinen Bildschirmen öffnet der Kurzbefehl die Suchseite. Lokale Treffer erscheinen beim Tippen. Die externe Suche bleibt eine ausdrückliche Aktion. |
| Spieler und Ranglisten | Lange Namen und feste Spalten verdrängten wichtige Aktionen. Eine namensbasierte Suche fehlte im Verzeichnis. | Die verfügbare Tabellenbreite bestimmt die sichtbaren Spalten. Textsuche nach Spieler, Verein und Land, Sortierung und Position stehen direkt über der Tabelle. Weitere Filter lassen sich ausklappen. |
| Angemeldete Startseite | Radar-Pfeile waren teils wirkungslos. Lesezeichen, Spielfeld und Recruitment-Überblick fehlten. | Pfeile reagieren auf den verfügbaren Platz. Radar und Rangliste öffnen die Watchlist-Auswahl. Das erste Team der API liefert Formation und Besetzung. Besetzte Positionen öffnen das jeweilige Profil. Die Recruitment-Zahlen folgen derselben Berechnung wie die Pipeline. |
| Spielerprofile | Kleine Bilder und leere Flächen bei fehlenden Fotos. | Größeres quadratisches Profilbild, einheitliche Initialen bei fehlenden oder nicht ladbaren Fotos und einheitliches Marktwertformat. |
| Vergleich | Die schmale Ergebnisspalte ließ zu wenig Platz. Der direkte Vergleich zweier Spieler fehlte. | Auswahl und Ergebnis haben eigene Reiter. Zwei Spieler erhalten gemeinsame Skalen für ELO, Alter und Marktwert. Bei unbekannter oder unterschiedlicher Währung entfallen die Wertbalken. Die Rangliste nutzt die vorhandene API. |
| Watchlists | Alle Verknüpfungen führten zur ersten Liste. Die Sortieraktionen waren auf kleinen Bildschirmen zu breit. | Die Startseite öffnet die konkrete Liste über `?list=…`. Die Tabelle reserviert Platz für alle drei Aktionen. |
| Kaderplanung | Das Spielfeld war auf kleinen Geräten abgeschnitten. Eine zweite Hauptregion war verschachtelt. | Das Spielfeld nutzt die verfügbare Breite und ausreichend Höhe. Jede Position bleibt anwählbar. Das Layout enthält eine Hauptregion. |
| Recruitment | Sieben Spalten erzwangen einen horizontalen Bereich von mindestens 133 rem. Die Werkzeuge standen weit unter der Pipeline. | Phasen umbrechen lassen und Pipeline, Vorlagen, Ersatzplanung, gespeicherte Suchen und Fit Score über Reiter öffnen. Der Pipeline-Entwurf bleibt beim Wechsel erhalten. |
| Gastzugriff | Vergleich, Watchlists, Recruitment und Kader hatten je zwei Hauptüberschriften. | Die Anmeldeaufforderung ist dort eine Unterüberschrift. Eigenständige Anmeldeaufforderungen behalten ihre Hauptüberschrift. |

## Bewusste Abweichungen

- Die Radar-Fotos bleiben wie zuletzt im Projekt festgelegt bei 200 × 200 Pixeln. Anzahl und Inhalte kommen aus der API. Es werden keine Beispielspieler in die App geladen.
- Erstellen und Bearbeiten von Watchlists sowie das Anlegen eines Teams bleiben in den bestehenden Arbeitsbereichen. Es gibt keine zusätzlichen Seitenrouten.
- Lange Reiterleisten, Radar und die Cookie-Tabelle können innerhalb ihres Bereichs horizontal scrollen. Die Seite selbst bleibt innerhalb des Fensters.
- Texte der Oberfläche bleiben englisch. Backend, Authentifizierung, native App und Datenbank wurden nicht geändert.

## Prüfprotokoll

| Prüfung | Ergebnis |
| --- | --- |
| Chrome mit Playwright bei 320, 390, 768, 1024 und 1440 px | 20 Seitenrouten plus die zweite Startseitenvariante und die 404-Ansicht. Alle 110 Kombinationen hatten eine Hauptüberschrift und keinen horizontalen Seitenüberlauf. |
| Bedienung | ⌘K und Vereinssuche, Namensfilter ohne Akzent, Zurücksetzen, Lesezeichenmenü, Radar-Pfeil, Auswahl und Direktvergleich, konkrete Watchlist, fünf Recruitment-Reiter und drei Hilfebereiche geprüft. |
| Unteransichten | Sechs Spielerreiter und drei Kontoreiter bei 320 px geöffnet. Anmeldeaufforderungen der vier Arbeitsbereiche nachgeprüft. Admin-Löschdialog geöffnet und abgebrochen. Leere Listen und unterschiedliche Währungen geprüft. |
| Formationen | 4-3-3, 4-2-3-1, 4-4-2 und 3-5-2 mit den Positionsdaten des Servers bei 320, 768 und 1440 px. Je elf belegte Positionsfelder ohne Überschneidungen. |
| Code | `npm run typecheck`, `npm run lint`, Prettier für die geänderten Quelldateien und `git diff --check` bestanden. |
| Produktionsbuild | `SKIP_ENV_VALIDATION=1 npm run build -- --webpack` erfolgreich. Der Standardbuild mit Turbopack scheitert in der Testumgebung beim Binden eines lokalen Ports für die CSS-Verarbeitung mit `EPERM`. |

## Was noch offen ist

Die lokale Spieler-API lieferte eine leere Liste. Für gefüllte Ansichten und Rollen hat der Browser simulierte Sitzungen und API-Antworten genutzt. Die Mobilprüfung simuliert Fenstergrößen in Desktop-Chrome. Der Durchlauf deckt keine pixelgenaue Abnahme aller 54 Zustände auf echten Geräten ab.

Vor der Freigabe mit einem Testkonto und regulären Daten insbesondere echte Spielerfotos, Speichern und Wiederöffnen einer Watchlist, externe Suche, MFA und E-Mail-Flows prüfen. Den Standardbuild mit verfügbarer Portbindung und den vorgesehenen Umgebungsvariablen in CI bestätigen.
