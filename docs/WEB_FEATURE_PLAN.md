# MJD Scout · Feature-Plan für die Webapp

Die folgenden Erweiterungen sind Vorschläge. Der [Design-Review](WEB_DESIGN_REVIEW.md) dokumentiert die bereits umgesetzten Änderungen.

Der [Entwicklungsauftrag für die ersten beiden Funktionen](WEB_NEXT_FEATURE_PROMPT.md) enthält den gemeinsamen Ablauf und die Abnahmetests.

## 1. Spieler direkt aus der Liste vergleichen

**Priorität hoch · zuerst umsetzen · Webapp**

Beim Durchsehen der Datenbank soll ein Scout Spieler markieren und direkt vergleichen können. Heute muss er die Auswahl im Vergleich neu zusammenstellen. Die vorhandene Route `/compare?ids=…` kann die Auswahl bereits übernehmen.

- In der Spielerliste eine Aktion „Select for comparison“ anbieten. Die Auswahl an den Spieler-IDs festmachen und beim Filtern oder Blättern behalten.
- Ab der ersten Auswahl eine kompakte Leiste mit Anzahl, Entfernen und „Clear“ einblenden. Auf Mobilgeräten bleibt die untere Navigation vollständig bedienbar.
- Ab zwei Spielern „Compare“ aktivieren. Für die erste Version maximal vier Spieler über die Leiste übergeben. Die bestehende Funktion für den Vergleich aller Spieler bleibt verfügbar.
- Die Auswahl nur für die aktuelle Sitzung des angemeldeten Benutzers halten. Bei Kontowechsel oder Abmeldung löschen.

**Abnahme** Ein Spieler auf Seite eins und ein zweiter nach einem Filterwechsel öffnen denselben Direktvergleich wie die manuelle Auswahl. Drei oder vier Spieler öffnen die Rangliste. Doppelte IDs, gelöschte Spieler und die Rückkehr zur Liste sind getestet. Die Leiste ist mit Tastatur und bei 320 px bedienbar.

## 2. Suchansicht wiederherstellen und teilen

**Priorität hoch · zusammen mit der Vergleichsleiste testen · Webapp**

Die aktuelle Liste soll beim Zurückkehren vom Profil dieselbe Sortierung und Seite zeigen. Für wiederkehrende Suchaufträge gibt es bereits [gespeicherte Recruitment-Suchen](RECRUITMENT_WORKSPACE.md).

- Filter, Sortierung und Seite über eine gemeinsame Funktion in URL-Parameter umwandeln und beim Öffnen validieren. Standardwerte weglassen.
- Beim Tippen den aktuellen Verlaufseintrag ersetzen. Eine Aktion „Copy filtered view“ übernimmt die URL ohne private Notizen, Watchlist-IDs oder ausgewählte Vergleichsspieler.
- „Reset“ löscht die Filterparameter. Ein kleineres Ergebnis setzt die Seite auf einen gültigen Wert zurück.

**Abnahme** Dieselbe URL liefert bei gleichem Datenbestand dieselben sichtbaren Spieler. Browser-Zurück, Neuladen, ungültige Zahlen und Sonderzeichen sind abgedeckt. Geteilte Links ändern keine Zugriffsrechte.

## 3. Neue Treffer pro Suchauftrag anzeigen

**Priorität mittel · Webapp und Server**

Die bestehende Benachrichtigung vergleicht Trefferzahlen. Verlässt ein Spieler die Trefferliste und kommt ein anderer dazu, bleibt die Zahl gleich. Der neue Spieler kann unbemerkt bleiben.

- Zu jeder gespeicherten Suche die zuletzt bestätigte Menge an Spieler-IDs hinterlegen. Bei großen Ergebnissen die Differenz serverseitig berechnen.
- Neue und weggefallene Treffer getrennt anzeigen. Ein Klick öffnet den Spieler. Erst „Mark as reviewed“ aktualisiert den bestätigten Stand.
- Beim ersten Laden bestehender Suchaufträge eine Ausgangsmenge bilden. Nach Änderungen der Kriterien den Vergleich neu beginnen. Fehlgeschlagene oder unvollständige Abfragen dürfen die Ausgangsmenge nicht überschreiben.

**Abnahme** Aus A und B werden B und C. Die App kennzeichnet C als neu und A als weggefallen. Nach Bestätigung und Neuladen erscheinen beide Hinweise nicht erneut. Ein zweites Konto hat keinen Zugriff auf die Suche.

## 4. Entwicklung zweier Spieler vergleichen

**Priorität mittel · abhängig von der Datenqualität der Historie**

Den Direktvergleich um einen gemeinsamen Zeitraum für ELO und Marktwert ergänzen. Zuerst prüfen, wie viele Spieler mindestens zwei datierte Messpunkte im gewünschten Zeitraum besitzen.

- Messungen mit Datum und Quelle anzeigen. Fehlende Messungen als Lücken darstellen. Für Marktwerte nur dieselbe bekannte Währung auf einer gemeinsamen Skala verwenden.
- Den Zeitraum zunächst auf 90 oder 365 Tage begrenzen. Neben dem Diagramm eine lesbare Tabelle mit Startwert, Endwert und Differenz anbieten.

**Abnahme** Unregelmäßige Zeitabstände, ein einzelner Datenpunkt, unterschiedliche Währungen und fehlende Werte führen zu verständlichen Hinweisen. Der aktuelle Direktvergleich funktioniert auch ohne Historie.

## 5. Gemeinsame Entscheidungen im Scouting-Team

**Priorität später · Produktentscheidung und Serverarbeit erforderlich**

Die vorhandene Zuständigkeit ist ein Textfeld. Für gemeinsame Freigaben braucht es ein Teammodell mit Mitgliedschaften und Rollen.

- Zuerst festlegen, wer Kandidaten sehen, Berichte verfassen und Freigaben erteilen darf. Bestehende persönliche Listen bleiben standardmäßig privat.
- Entscheidungen mit Begründung, Zeitpunkt und verantwortlicher Person protokollieren. Bei gleichzeitiger Bearbeitung Konflikte sichtbar machen.

**Abnahme** Zwei Mitglieder können einen Kandidaten besprechen und eine Entscheidung nachvollziehen. Außenstehende und ausgeschlossene Mitglieder erhalten auch über direkte API-Aufrufe keinen Zugriff.

## Empfohlene Reihenfolge

Zuerst die Vergleichsleiste und das Wiederherstellen der Suche zusammen ausliefern. Als Erfolgskriterium im Nutzungstest dient der Weg von zwei verschiedenen Suchergebnissen zum Vergleich und zurück, ohne einen Namen erneut einzugeben. Danach die Trefferänderungen umsetzen. Vor den letzten beiden Features die Datenqualität beziehungsweise das Rollenmodell klären.
