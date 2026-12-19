# MJD Scout · Entwurf 02

[Startseite](index.html) · [Alle 54 Ansichten](vorlagen.html) · [Desktop](preview/desktop.png) · [Mobil](preview/mobile.png) · [Profil](preview/profile.png) · [Vergleich](preview/comparison.png)

Zum Ausprobieren `index.html` lokal im Browser öffnen. Den Ordner mit allen HTML-Dateien und `assets` zusammenlassen. Schriftarten, Symbole, Fotos und Testdaten sind enthalten. Die App bleibt englischsprachig. Das Verzeichnis und diese Dokumentation sind auf Deutsch.

## Die wichtigsten Änderungen

| Bereich | Gestaltung und Bedienung |
| --- | --- |
| [Discover](index.html) | Sechs fiktive Spieler in einer Bildreihe. Mit den beiden Pfeilen, per Wischen oder durch horizontales Scrollen weitere Spieler ansehen. Ein Klick aufs Bild öffnet das Profil. Das Lesezeichen öffnet die Listenauswahl. |
| [Gastzugang](guest.html) | Zwei versetzte Fotos und kurze Wege zur Spielersuche und zur Datenbank. Die Kennzahlen und Ranglisten folgen unter dem Einstieg. |
| Navigation | Auf dem Desktop stehen die Arbeitsbereiche in der Kopfzeile. Die Suche ist mit Cmd bzw. Strg + K erreichbar. Bei wenig Platz öffnet das Suchsymbol die Suchseite. Bis 1080 px sind weitere Ziele unter „More“ erreichbar. |
| [Spieler](players.html) und [Suche](search.html) | Die Tabelle nutzt die gesamte Inhaltsbreite. Suche, Position und Sortierung stehen direkt darüber. Die separate Suche zeigt beim Tippen Vorschläge. |
| [Spielerprofil](player.html) | Die sechs vorgestellten Spieler haben ein großes Aktionsfoto. Für die anderen Profile stehen Porträts bereit. Name, Team, Position und Kennzahlen bleiben beim Wechsel zwischen sechs Reitern sichtbar. |
| [Vergleich](results.html) | Bei zwei Spielern zeigen gegenüberliegende Balken die Werte. Beide Seiten nutzen je Zeile dieselbe Skala von 0 bis 100 ELO, 40 Jahren beziehungsweise 100 Millionen Euro. Bei mehr Spielern stehen die Spitzenwerte und die Tabelle im Vordergrund. |
| [Kaderplanung](shadow-team.html) | Die 4-3-3-Aufstellung auf der Startseite führt über die Porträts ins Profil. „Squad builder“ öffnet die Positionsauswahl mit Alternativen. |
| [Watchlists](watchlists.html) und [Recruitment](recruitment.html) | In den Listen stehen Reihenfolge und Bearbeitung im Vordergrund. Die Kandidaten sind nach Phasen gruppiert, die Werkzeuge über die Reiter erreichbar. |
| [Konto](profile.html), [Login](login.html), [Hilfe](help.html) und [Rechtliches](privacy.html) | Getrennte Kontobereiche, Bild neben dem Anmeldeformular auf großen Bildschirmen, einspaltige Textansichten und gemeinsame Kopfzeile. |

## Gestaltung

- Weißer Hintergrund, dunkle Schrift `#141A19`, grüne Akzente `#007851` und `#006C49`. Die Fotos bestimmen den Farbeindruck der Startseite. Ein Verlauf hinter den Bildunterschriften unterstützt die Lesbarkeit.
- Barlow Condensed für Titel, Spielernamen auf Fotos und große Zahlen. Archivo für Navigation, Tabellen, Eingabefelder und längere Texte.
- Neues schildförmiges MJD-Zeichen mit Spielfeldmotiv als SVG. Die Wortmarke „MJD Scout“ ist ein Entwurf. Der vollständige Produktname bleibt im Seitentitel.
- Maximale Inhaltsbreite 1330 px. Drei Spieler im breiten Fenster, zwei auf kleineren Tablets und ein Spieler mit angeschnittener nächster Karte auf dem Smartphone. Die Reihe läuft nur auf Benutzereingabe weiter.
- Gemeinsame [Stile](assets/design.css) und [Interaktionslogik](assets/ui.js). Der Link „Alle Vorlagen“ in der Fußzeile dient der Entwurfsprüfung.

## Umfang und Prüfung

Die Zuordnung der 20 Routen und Unteransichten sowie die Befunde zum bestehenden Code stehen in der [ursprünglichen Bestandsaufnahme](../web-design/README.md). Die Dateinamen sind in beiden Varianten gleich. [Zur ersten Variante](../web-design/index.html).

Geprüft in Chrome mit Playwright bei 320, 360, 390, 430, 640, 768, 834, 1024, 1100, 1280, 1440 und 1920 px Breite. Alle 55 HTML-Dateien einschließlich Verzeichnis wurden auf Seitenüberlauf, Hauptüberschrift und leere Link- und Schaltflächenbezeichnungen geprüft. Lokale Links wurden mit dem Dateisystem abgeglichen. Der Durchlauf umfasste außerdem Bildwechsel, Lesezeichen, Spielerprofil, Ranglistenwechsel, Filter, Seitenwechsel, Direktvergleich, Watchlists, Aufstellung, mobiles Menü, Bestätigungsdialog und Suche. Die Mobilprüfung simuliert Fensterbreiten auf dem Desktop.

Die HTML-Dateien sind lokale Entwürfe. Konten, Anmeldung, externe Suche, Speichern, Benachrichtigungen und Löschungen sind simuliert. Bitte keine echten Zugangsdaten eintragen. Angaben wie Bewertungen, Karriereverläufe und Berichte sind Beispiele. Für die 16 fiktiven Spieler sind ergänzende Daten teilweise identisch. Eingaben bleiben beim Seitenwechsel nicht durchgehend erhalten. Die übernommene Anbieterkennzeichnung enthält die im Projekt hinterlegten realen Kontaktdaten. Vor einer Veröffentlichung prüfen.

## Material

[Barlow Condensed](assets/Barlow-OFL.txt) und [Archivo](assets/Archivo-OFL.txt) sind lokal eingebunden. Die [Heroicons](assets/Heroicons-LICENSE.txt) stammen aus dem Projekt, ebenso die Grafik für die Google-Anmeldung. Die [Porträts](assets/roster.png) stammen aus dem ersten Entwurf. Der ursprüngliche Prompt steht in der dortigen Dokumentation.

Das integrierte ImageGen-Werkzeug hat die [sechs Aktionsfotos](assets/players.png) anhand des Porträtrasters erstellt. Der Browser zeigt die einzelnen Ausschnitte per CSS.

<details>
<summary>Vollständiger Bildprompt</summary>

Create a new premium sports editorial PHOTOGRAPHY contact sheet in landscape 3:2 format, exactly 3 columns and 2 rows. Six precisely equal square photos abutting edge to edge, zero gaps or borders. Use the reference of 16 headshots for face identity only. Each of the six new photos shows one professional adult male footballer, different identity, vivid real photographic action portrait, captured mid-run on field, dramatic directional stadium lighting, light sweat, textured jerseys, subtle film grain, magazine cover quality, photoreal. Consistent composition for each tile: center the head near x=55%, y=34% of its tile; top of hair has 9% breathing room. Fairly large head approximately 42 percent of tile height. Crop at torso, arms in motion. Each background is a different rich colored out-of-focus stadium crowd with atmospheric light, no visible pitch, no graphics, no text, no writing or numbers, no brand logos. Professional patterned sports kit with minimal trim.
Top left: BLACK FRENCH player matching the 3rd man first row of the reference (short twists), looking left in action in CRIMSON RED JERSEY with fine white trim. Stunning hazy DEEP RED stadium and red flare smoke background.
Top middle: white German, blonde wavy hair (2nd man first row of reference), in rich COBALT BLUE jersey, looking right three-quarter with wind in his hair. Cool hazy sky BLUE stadium background, dramatic sunlight.
Top right: brown Brazilian man with short black curls (first man top left of reference), celebrating looking up to the left mouth open, in WHITE jersey with black fine trim in dusky emerald GREEN stadium with green flare haze.
Bottom left: dark-haired man in white of first row fourth column of reference, in black and blue stripes facing right, moody indigo stadium.
Bottom middle: black man with blonde tipped locs second row fourth column, yellow jersey, looking to left, glowing golden stadium.
Bottom right: Korean player second row first column, dark emerald jersey looking right, teal stadium.
CRITICAL exact 3 columns by 2 rows all tiles the same size, NO gutters. Six photos total.

</details>
