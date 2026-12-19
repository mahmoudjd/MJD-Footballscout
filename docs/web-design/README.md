# MJD Football Scout · Webdesign

Stand 19. Dezember 2026 · [Alle 54 Vorlagen](vorlagen.html) · [Dashboard](index.html) · [Öffentliche Startseite](guest.html) · [Desktopbild](preview/desktop.png) · [Mobilbild](preview/mobile.png)

## In zwei Minuten ausprobieren

Den gesamten Ordner zusammenlassen und **vorlagen.html** im Browser öffnen. HTML, CSS, JavaScript, Schrift, Icons und Bilder liegen lokal vor. Ein Entwicklungsserver ist nicht erforderlich. Der Link „Alle Vorlagen“ führt aus jeder Ansicht zurück zum Verzeichnis.

1. Im [Dashboard](index.html) „Young talents“ wählen und auf einen Namen klicken. Über „Attributes“ und „Career“ denselben Spieler weiterverfolgen.
2. Unter [Players](players.html) die Filter öffnen und „Min ELO“ auf 90 setzen. Zwei Spieler bleiben sichtbar. Die globale Suche öffnet die Datenbank mit dem Suchbegriff, „Search“ zeigt den separaten Importablauf.
3. Im [Vergleich](compare.html) zwei oder mehr Spieler auswählen, „Compare selected“ und anschließend „Edit selection“ öffnen.
4. Eine [Watchlist](watchlists.html) wechseln und die Reihenfolge mit den Pfeilen ändern. Im [Squad Builder](shadow-team.html) einen Spieler auf dem Feld auswählen. Die Kandidatenliste zeigt die gewählte Position.
5. In [Recruitment](recruitment.html) eine Karte öffnen. Danach „Replacements“ und „Fit score“ vergleichen. Die Formularaktionen dienen zur Ansicht.
6. Im [Kontobereich](danger.html) die Sicherheitsabfrage öffnen. Mit Escape abbrechen. Auf dem Smartphone sind weitere Bereiche unter „More“ erreichbar.

**Rahmen des Prototyps.** Die 20 Seitenrouten stammen aus `web-app/src/app`. Für die Entwurfsprüfung haben auch Reiter und wichtige Zustände eigene Dateien. Die produktive Routenstruktur, Next.js-Komponenten, die native App und die Datenhaltung bleiben unverändert. Die Vorlagen enthalten keine Backend-Anbindung. Navigation und Auswahllogik laufen lokal. Anmeldung, Google, E-Mails, Websuche, Änderungen und Löschungen sind simuliert. Bitte nur Beispieldaten eingeben. Ein Seitenwechsel kann Eingaben und Sortierungen zurücksetzen.

## Entwurfsentscheidung

Wiederkehrende Nutzer sollen beim Öffnen sofort einen Spieler prüfen können. Die angemeldete Ansicht kombiniert einen konkreten Spieler, Datenbankwerte, Ranglisten und persönliche Listen. Die öffentliche Variante erklärt kurz den Einstieg. Die Trennung nach Anmeldestatus, die neue gestreifte MJD-Bildmarke, die globale Suche, der Spotlight-Bereich, die Trendlinien und das Radardiagramm sind Vorschläge. Der Link zum Vorlagenverzeichnis gehört nur zum Entwurf. Die App-Sprache bleibt Englisch, das Impressum Deutsch.

Die 16 Spieler, Vereine in den Beispielprofilen, Bewertungen, Daten, Trends, Listen und Nutzerangaben sind Demoinhalte. Der Beispieldatensatz ist ein Ausschnitt. Die Zahl 12.846 illustriert eine größere Datenbank. Profilkopf und Kerndaten wechseln je nach Auswahl. Karriere, Attribute, Berichte, ähnliche Spieler, Verlauf und Alternativen demonstrieren beispielhaft das Layout und sind nicht individuell berechnet. Für die Vergleichspunkte erhält jeder Spitzenwert einen Punkt, bei Gleichstand jeder betreffende Spieler. Das jüngste Update wird über die Reihenfolge der Beispieldaten simuliert. In der App bleibt der Server die Quelle für das Ranking.

## Befunde am bestehenden Code

Grundlage sind die Webkomponenten und die [Web Interface Guidelines](https://raw.githubusercontent.com/vercel-labs/web-interface-guidelines/main/command.md). Die Browserprüfung bezieht sich auf die neuen HTML-Vorlagen. Die Stellenangaben beziehen sich auf `web-app/src/` zum Prüfzeitpunkt. Die ältere [Kritik vom Juli](../design-critique-2026-07.md) beschreibt teils frühere Farben und Komponenten.

| Priorität | Fundstelle | Beobachtung und Entwurf |
| --- | --- | --- |
| Hoch | `features/home/components/HomePageView.tsx:20` und `components/common/image-background.tsx:6` | Beide Ebenen setzen 650 px Mindesthöhe. Erst darunter folgen die Daten. Gästen einen kurzen Einstieg und Scouts eine eigene Übersicht zeigen. |
| Hoch | `components/common/image-background.tsx:9` | Der Alternativtext nennt ein Stadion. Das Bild zeigt einen Spieler im Vordergrund. Im Entwurf ist das Foto dekorativ, die Identität steht als Text daneben. |
| Hoch | `components/layout/header/header.tsx:93` | Zwischen 768 und 1279 px entfallen die sichtbaren Beschriftungen inaktiver Hauptziele. Im Entwurf bleiben die Namen lesbar. Die Desktop-Seitenleiste macht auch Recruitment direkt erreichbar. |
| Hoch | `features/players/components/PlayersTable.tsx:42` und `:146` | Ab 1024 px erscheint eine mindestens 1180 px breite Tabelle. Davor braucht jede Spielerkarte viel Höhe. Ein Zeilenlayout priorisiert Name, ELO und Aktion nach verfügbarer Breite. |
| Hoch | `features/recruitment/components/RecruitmentWorkspacePageView.tsx:524` und `:586` | Die sieben Phasen erfordern seitliches Scrollen. Zusätzliche Werkzeuge folgen erst unter der Pipeline. Die Phasen brechen jetzt um, die Werkzeuge stehen direkt über dem Inhalt. |
| Hoch | `app/layout.tsx:41` und `components/layout/legal-layout.tsx:23` | Auf Rechtstextseiten wird ein zweites main-Element verschachtelt. Die Vorlagen verwenden einen Hauptbereich und darin einen Artikel. |
| Mittel | `app/globals.css:3`, `:76` und `:97` | Farbnamen wie emerald stehen für Navy. Verläufe und Raster liegen unter jeder Arbeitsansicht. Die Vorlage benennt Farben nach ihrer Aufgabe und nutzt einen ruhigen Hintergrund. |
| Mittel | `components/ui/panel.tsx:26` und `features/players/components/PlayersTable.tsx:56` | Große Radien, Schatten, Verläufe und zusätzliche Innenkarten konkurrieren mit den Daten. Im Entwurf trennen feine Linien die Zeilen innerhalb einer Fläche. |
| Mittel | `features/profile/components/PlayerProfilePageView.tsx:81` und `:253` | Vier separate Statistikflächen und sechs Reiter belegen viel Platz. Ein gemeinsamer Kopf hält die Identität beim Reiterwechsel sichtbar. Die aktive Auswahl scrollt auf schmalen Geräten in Sichtweite. |
| Mittel | `features/shadow-team/components/ShadowTeamPageView.tsx:282` und `:482` | Teamerstellung, Kennzahlen, Abdeckung und Aufstellung teilen eine lange Seite. Der Entwurf trennt die Erstellung ab und stellt Feld und Positionsdetails nebeneinander. |
| Mittel | `features/watchlists/components/WatchlistsPageView.tsx:251` und `:355` | Erstellen, Bearbeiten und Priorisieren konkurrieren um Platz. Separate Formulare lassen mehr Platz für die Reihenfolge der Spieler. |
| Mittel | `features/account/components/AccountProfilePageView.tsx:378` und `:447` | Große dekorative Profilfläche vor den Kontofunktionen. Der Entwurf zeigt direkt die drei Aufgabenbereiche. Kritische Aktionen behalten einen eigenen Bestätigungsschritt. |
| Mittel | `features/help/components/HelpPageView.tsx:95` und `features/help/content/help-content.ts:30` | Die Hilfe nennt vier Schritte und enthält sechs Einträge. Der Entwurf zeigt die sechs Einstiege ohne fest eingetragene Anzahl. |
| Mittel | `app/delete-account/page.tsx:20` und `features/account/components/AccountProfilePageView.tsx:942` | Der öffentliche Text spricht von Löschen, die Kontoseite von Deaktivieren. Vor Freigabe den tatsächlichen Ablauf prüfen und die Begriffe und Navigationspfade abstimmen. Die Vorlagen übernehmen die bestehenden Rechtstexte ohne rechtliche Bewertung. |

Bewährte Elemente bleiben erhalten. Dazu gehören die Schrift Archivo, die dunkle Markenfarbe mit Limettenakzent, der Sprunglink zum Inhalt, die mobile Hauptnavigation mit fünf Zielen, die Reiter im Profil und die Bestätigung kritischer Aktionen. Es gibt keine automatische Bewegung.

## Gestaltung und Bausteine

| Rolle | Festlegung |
| --- | --- |
| Navigation und primäre Aktion | `#111622` mit Weiß. Der aktive Eintrag erhält `#D3FC51` mit dunkler Schrift. |
| Leseflächen | Hintergrund `#F5F6F9`, Karten Weiß, Kanten `#E3E6EC`. |
| Text | `#131927` auf Weiß hat 17,56∶1 Kontrast. `#626D80` erreicht 5,23∶1 auf Weiß und 4,84∶1 auf dem Seitenhintergrund. Dunkle Schrift auf Limette erreicht 14,89∶1. Für reine Vollfarben berechnet. |
| Typografie | Archivo variabel. Seitentitel 27–36 px, Abschnittstitel 17–19 px, Tabellen 13–14 px, Feldwerte mobil 16 px. Zahlen mit gleicher Ziffernbreite. |
| Abstände | Seitenrand mobil 15 px, Desktop bis 52 px. Zwischenräume 16–22 px, Karten 13–23 px Innenabstand. Radien 9 px für Aktionen, 14–16 px für Karten. |
| Navigation | Ab 1081 px Seitenleiste. Darunter untere Navigation mit zusätzlichem Sicherheitsabstand und Menü. Unter 641 px entfällt die globale Suchleiste. Die Suchseite bleibt direkt erreichbar. |
| Datendichte | Bis 830 px steht die rechte Spalte unter dem Hauptinhalt. Tabellen reagieren auf die Breite ihrer Karte. Auf schmalen Geräten sind zusätzliche Daten über das Profil abrufbar. Reiter und die Cookie-Tabelle dürfen intern horizontal scrollen. |
| Interaktion | Textlinks navigieren, Schaltflächen ändern Auswahlen oder öffnen Dialoge. Sichtbarer Tastaturfokus, native Dialoge, Escape, Statusmeldungen und reduzierte Bewegung. Status wird zusätzlich als Text angegeben. |

[design.css](assets/design.css) enthält die gemeinsamen Stile. [ui.js](assets/ui.js) enthält Testdaten, SVG-Symbole, Navigation und lokale Interaktionen. Der Seiteninhalt liegt jeweils im HTML. Jede Vorlage kann zusammen mit dem Ordner `assets` geöffnet werden. Für alle Verlinkungen den gesamten Ordner mitnehmen.

## Routen und Unteransichten

| Route | Vorlagen |
| --- | --- |
| `/` | [Gast](guest.html) · [Dashboard](index.html) |
| `/search` | [Spielersuche](search.html) · [Suchlimit](limit.html) |
| `/players` | [Datenbank](players.html) · [Administration](admin.html) · [Keine Treffer](empty.html) |
| `/players/[playerId]` | [Übersicht](player.html) · [Attribute](attributes.html) · [Karriere](career.html) · [Ähnliche Spieler](similar.html) · [Scoutingbericht](scouting.html) · [Verlauf](history.html) · [Fehlendes Profil](player-not-found.html) |
| `/compare` | [Auswahl](compare.html) · [Ergebnisse](results.html) |
| `/watchlists` | [Listen](watchlists.html) · [Anlegen](watchlist-new.html) · [Bearbeiten](watchlist-edit.html) |
| `/shadow-team` | [Aufstellung](shadow-team.html) · [Neuer Kader](squad-new.html) |
| `/recruitment` | [Pipeline](recruitment.html) · [Kandidat](candidate.html) · [Vorlagen](templates.html) · [Nachfolge](replacements.html) · [Suchaufträge](alerts.html) · [Passung](fit.html) |
| `/help` | [Einstieg](help.html) · [FAQ](help-faq.html) · [Neuigkeiten](help-news.html) |
| `/profile` | [Profil](profile.html) · [Sicherheit](security.html) · [MFA einrichten](mfa-setup.html) · [MFA verwalten](mfa-active.html) · [Deaktivierung](danger.html) |
| `/login` | [Anmelden](login.html) · [Zweiter Faktor](mfa.html) |
| `/signup` | [Registrierung](signup.html) · [Postfach prüfen](registered.html) |
| `/forgot-password` | [Anfordern](forgot-password.html) · [Versand](reset-sent.html) |
| `/reset-password` | [Neues Passwort](reset-password.html) · [Link abgelaufen](expired.html) |
| `/verify-email` | [Erfolg](verify-email.html) · [Fehler](unverified.html) |
| `/privacy` | [Datenschutz](privacy.html) |
| `/terms` | [Nutzungsbedingungen](terms.html) |
| `/cookies` | [Cookies](cookies.html) |
| `/impressum` | [Impressum](impressum.html) |
| `/delete-account` | [Kontolöschung](delete-account.html) |
| Übergreifende Zustände | [Laden](loading.html) · [Fehler](error.html) · [404](not-found.html) · [Anmeldung nötig](login-required.html) |

Die Vorlagen zeigen zentrale Zustände und Interaktionen. Wiederkehrende leere Listen, Ladefehler und Dialoge sind als gemeinsame Muster abgedeckt. Es gibt keine separate Datei für jede Kombination aus Berechtigung, Filter, Datenlage und API-Fehler. Die API-Route von NextAuth hat keine eigene Benutzeroberfläche.

## Prüfung und Übernahme

- Alle 20 vorhandenen `page.tsx`-Routen zugeordnet und alle 54 Vorlagen im Verzeichnis verlinkt.
- Im lokalen Chrome mit Playwright 55 HTML-Dateien einschließlich Verzeichnis bei 320, 360, 390, 430, 640, 768, 834, 1024, 1100, 1280, 1440 und 1920 px Breite geladen. Geprüft wurden Seitenüberlauf, sichtbarer Überlauf von Layoutblöcken, eine Hauptüberschrift je Seite und leere Link- oder Schaltflächennamen. Lokale Linkziele wurden auf Existenz geprüft.
- Behoben wurden überlaufende Werkzeugleisten, zu enge Reiter, abgeschnittene Filtertexte und ein überbreites Spielfeld. Ausgewählte Ansichten zusätzlich anhand von Screenshots geprüft.
- Durchgeklickt wurden Ranglistenwechsel, Profilwechsel mit Reitern, Suche, Filter, Seitenwechsel, Vergleich, Watchlist-Reihenfolge, Positionsauswahl, Sicherheitsdialog und mobiles Menü. Die Tests liefen in einem Desktopbrowser mit veränderten Fensterbreiten. Echte Mobilgeräte, Safari, Firefox, Screenreader und der produktive Datenfluss bleiben für die Übernahme zu prüfen.
- Zuerst gemeinsame Farben, Navigation und Bausteine in der Webapp umsetzen. Dann die Wege Suche → Profil → Vergleich und Watchlist → Kader → Recruitment übernehmen. Danach Kontoseiten, Hilfe und Rechtstexte anschließen. Bestehende Regeln für Anmeldung, Rollen, Formulare und Bestätigungen beibehalten. Den neuen Verlauf der Datenbank nur mit echten historischen Werten anzeigen. Ohne passende Daten die Trendgrafiken weglassen.
- Vor der Freigabe lange Namen, fehlende Fotos, Tastaturbedienung, 200 % Zoom, Touch-Ziele, echte Berechtigungen und Fehlermeldungen testen. Abbildungen und Beispielwerte durch freigegebene Inhalte ersetzen. Die Rechtsseiten enthalten die bereits im Projekt hinterlegten Kontaktdaten. Vor einer externen Weitergabe prüfen.

## Quellen und Bildmaterial

Die Hilfe, Kurzführungen und Rechtstexte sind Momentaufnahmen aus der Webapp. Der Google-Schriftzug stammt aus `web-app/public/google-logo.png`. Für [Archivo](assets/Archivo-OFL.txt) und [Heroicons](assets/Heroicons-LICENSE.txt) liegen die Lizenztexte bei. Die MJD-Bildmarke ist ein SVG-Entwurf in `assets/ui.js`.

Das integrierte ImageGen-Werkzeug erzeugte zwei lokale Bilder. Der zweite Auftrag nutzte den ersten Spieler des Rasters als Referenz.

<details>
<summary>Bilddateien und vollständige Prompts</summary>

[assets/roster.png](assets/roster.png)

A square contact sheet of exactly 16 realistic professional men's soccer player roster portraits, exactly 4 rows x 4 columns of perfectly equal square tiles edge to edge, no gaps, no borders. Plain uniform light cool gray backdrop. Consistent straight-on team media day photography of 16 different fictional adult football players, ethnically diverse, varied unique haircuts. Each head centered horizontally and fills 70 percent of its square height, shoulders in different colored pro soccer jerseys with no logos. First top left is a 21 year old brown skinned Brazilian winger with dark curly cropped hair in a rich yellow jersey. Others wear blue, red, white, and green. Realistic studio lighting, crisp detail. Absolutely no text anywhere, no numbers, no graphics, no brands.

[assets/winger.png](assets/winger.png)

Make a NEW wide cinematic sports editorial photograph based on only the FIRST man in the top left of this reference roster. Show JUST this fictional adult 21 year old Brazilian athlete. Wearing a vibrant sunflower yellow pro football jersey with very fine green collar trim and a subtle abstract tonal pattern, no logos or lettering. Single half length football player running mid-action, in three-quarter profile facing towards LEFT, looking left intently, sweat and a beautiful silver stadium rim light on cropped curls. Spectacular night time atmosphere with out of focus stadium rows, floodlights, film grain, tiny airborne particles. Strong contrast. Landscape 2:1 crop. Place his head entirely inside frame at x=68% y=33%, head height 45%, with space above hair, arms & shirt trailing to right. Left 35% very dark plain midnight navy stadium blur for copy. No graphics, no grid, no words, no other people.

</details>
