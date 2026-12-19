# Entwicklungsauftrag für MJD Scout

Implementiere in `web-app/` die beiden hoch priorisierten Funktionen aus [WEB_FEATURE_PLAN.md](WEB_FEATURE_PLAN.md). Ein Scout soll in verschiedenen gefilterten Ansichten Spieler auswählen, direkt vergleichen und anschließend an derselben Stelle der Spielerliste weiterarbeiten können. Liefere den funktionierenden Code, Tests und einen kurzen Prüfbericht.

## 1. Spieler direkt aus der Liste vergleichen

- Biete angemeldeten Nutzern auf `/players` pro Spieler ein mit dem Spielernamen beschriftetes Auswahlfeld an. Nutze die MongoDB-ID `_id`. Die Tabelle wird auch auf anderen Seiten verwendet. Aktiviere die Auswahl gezielt im Spielerverzeichnis.
- Zeige ab der ersten Auswahl eine kompakte Leiste mit Namen, Anzahl, einzelnem Entfernen, „Clear“ und „Compare“. Aktiviere „Compare“ ab zwei Spielern. Begrenze diese Auswahl auf vier und erkläre die Grenze, wenn sie erreicht ist. Bereits gewählte Spieler müssen weiter abwählbar sein.
- Bewahre die Reihenfolge beim Wechsel von Filter, Sortierung und Seite sowie nach einem Profilbesuch. Halte die Auswahl je Konto und Browsersitzung getrennt. Leere sie bei Abmeldung oder Kontowechsel. Entferne gelöschte IDs erst nach erfolgreichem Laden der vollständigen Spielerliste. Ein Filterwechsel oder Ladefehler darf die Auswahl nicht leeren.
- Öffne den vorhandenen Vergleich mit `/compare?ids=id1,id2`. Zwei Spieler öffnen den Direktvergleich, drei oder vier die Rangliste. Erhalte die manuelle Auswahl und „Compare all“. Die Aktion darf keine Spieler speichern und keine externen Datenanbieter aufrufen.

## 2. Gefilterte Ansicht wiederherstellen und teilen

- Synchronisiere die bestehenden Filter, Sortierung, Sortierrichtung, Seite und Seitengröße von `/players` mit der URL. Verwende eine gemeinsame, getestete Funktion zum Einlesen und Schreiben. Lasse Standardwerte weg. Erlaube die vorhandenen Seitengrößen 5, 10 und 25. Behandle ungültige Werte, Sonderzeichen und leere Ergebnisse zuverlässig.
- Behalte die verzögerte Textsuche bei. Ersetze den Verlaufseintrag beim Tippen. Browser-Zurück, Vorwärts und Neuladen müssen die Ansicht reproduzieren. Setze bei einer neuen Filtereingabe die Seite auf 1. Beim Wiederherstellen aus der URL darf dieser Reset nicht greifen. Begrenze die Seite auf den gültigen Bereich erst, wenn die Daten vorliegen.
- „Copy filtered view“ kopiert ausschließlich die freigegebenen Ansichtsparameter. Schließe Vergleichsauswahl, Watchlist-IDs, Notizen und Sitzungsdaten aus. Zeige Erfolg oder Fehler verständlich an. „Reset“ stellt die Standardansicht wieder her und lässt die Vergleichsauswahl bestehen.

## Umsetzung und Abnahme

Lies die geltenden Projektanweisungen und die für die installierte Next.js-Version relevante lokale Dokumentation. Prüfe zuerst `PlayersPageView.tsx`, `PlayersTable.tsx`, `PlayerTableRow.tsx`, `usePlayerFilters.ts`, `player-filtering.ts`, `ComparePageView.tsx` und `compare-config.ts`. Nutze das bestehende V2-Design, englische UI-Texte und die vorhandene Vergleichs-API. Behalte Watchlist-, Profil- und Admin-Aktionen bei. Vermeide zusätzliche Backend-Abfragen pro Tabellenzeile.

Teste den vollständigen Ablauf mit einem angemeldeten Testkonto. Wähle Spieler A auf Seite 2, ändere den Filter, wähle Spieler B und öffne den Direktvergleich. Nach „Zurück“ müssen beide Spieler ausgewählt und die zuletzt angezeigten Filter, Sortierung und Seite wiederhergestellt sein. Öffne den kopierten Link in einer frischen Sitzung und prüfe, dass bei gleichen Daten dieselbe Liste ohne persönliche Auswahl erscheint.

Ergänze automatisierte Tests für URL-Parameter, doppelte und gelöschte IDs, die Auswahlgrenze und den Kontowechsel. Prüfe außerdem die Tastaturbedienung sowie 320, 390 und 1440 Pixel Breite. Die Auswahlleiste darf weder die untere Navigation noch die letzte Tabellenzeile verdecken. Führe Typecheck, Lint, die relevanten Tests und den Produktionsbuild aus. Nenne abschließend die geänderten Dateien und die tatsächlich bestandenen oder noch offenen Prüfungen.
