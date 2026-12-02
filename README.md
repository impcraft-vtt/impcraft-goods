# Impcraft · Waren (impcraft-goods)

Waren und Vorräte für **Foundry VTT V14** und **dnd5e 6.1+**: Speisen, Getränke und später weitere Händlerwaren, auf Deutsch und Englisch.

## Inhalt

| Kompendium | Inhalt |
|---|---|
| Taverne (Deutsch) / Tavern (English) | 78 Waren: Frühstück, Vorspeisen, Suppen, Hauptspeisen, Eintöpfe, Nachspeisen, Abendbrot, Reiseproviant, Säfte, Biere, Weine, Brände (je 6–8) |
| Kräuterhändler (Deutsch) / Herbalist (English) | je 6 Tees, Salben, Tinkturen, Umschläge, Räucherwerk |
| Schneiderei (Deutsch) / Tailor (English) | je 6 Gewänder, Mäntel, Kopfbedeckungen, Handschuhe & Gürtel, Schuhwerk, Taschen |
| Bogenmacher (Deutsch) / Bowyer (English) | je 5 Bögen, Armbrüste, Pfeile, Bolzen, Köcher |
| Buchhandlung (Deutsch) / Bookseller (English) | 9 Fachbücher, 5 Lesebücher, 5 Karten, 5 Schreibwaren |
| Alchemist (Deutsch) / Alchemist (English) | 7 Wurfphiolen, 6 Elixiere und Öle, 6 Alltagschemie, 6 Laborbedarf |
| Waffen- und Rüstungshändler (Deutsch) / Arms and Armor (English) | 9 Klingen, 6 Äxte/Hämmer/Speere, 7 Rüstungen, 3 Schilde |
| Gemischtwaren (Deutsch) / General Store (English) | Ergänzungen zur dnd5e-Ausrüstung: 3 Proviant, 4 Reiseausrüstung, 2 Alltag, 4 Kurioses |
| Schmiede (Deutsch) / Smithy (English) | Auftragsarbeiten: 7 Waffen, 5 Rüstungen und Schilde, 2 Meisterwerkzeuge (Flag `commission`) |
| Magieladen (Deutsch) / Magic Shop (English) | eigene Zaubergegenstände: 5 gewöhnlich, 9 ungewöhnlich, 3 selten |

Jedes Kompendium gibt es einmal pro Sprache. Nimm einfach das, das zu deiner Runde passt.

## Aufbau der Items

- **Typ:** Verbrauchsgut, Unterart Nahrung, mit 1 Anwendung (wird beim Verbrauchen entfernt)
- **Aktivität:** „Trinken“ bzw. „Essen“. Items mit Effekt legen ihn beim Benutzen direkt auf den Charakter, der isst oder trinkt. Abschaltbar in den Moduleinstellungen, dann geht es wie in dnd5e üblich über „Anwenden“ im Chat
- **Seltenheit:** bleibt leer, denn Tavernenwaren sind nicht magisch
- **Qualitätsstufe:** ärmlich, bescheiden, komfortabel, wohlhabend oder aristokratisch; steht in der Beschreibung und als Flag `flags.impcraft-goods.quality`
- **Weitere Flags:** `key`, `category`, `vessel`, `alcohol` (Stärke: `light` / `medium` / `strong`, für eine spätere Rausch-Anbindung vorbereitet)

## Effekte

Alle Effekte rechnet Foundry selbst aus (Boni, Abzüge, weniger Schaden). Es gibt keine reinen Hinweis-Effekte.
- **Speisen, Getränke, Kräuterwaren:** wirken beim Benutzen sofort auf den Charakter, mit Laufzeit. Der gleiche Effekt erneuert sich statt zu stapeln.
- **Waffen und Munition:** echte dnd5e-Waffen auf Basis der Grundwaffen (Kurzbogen, Langbogen, Armbrüste) mit Waffenmeisterschaft. Besonderheiten stehen in der Beschreibung und sind eingebaut: größere Reichweite, halbes Gewicht, +1 Schaden bei den Meisterwaffen. Stumpfmunition ersetzt den Waffenschaden durch Wuchtschaden, Brandmunition gibt +1 Feuerschaden, Silbermunition ist versilbert. Köcher sind Behälter mit Platz für 20 bzw. 40 Geschosse.
- **Fachbücher und Karten:** „Nachschlagen“ bzw. „Studieren“ dauert 10 Minuten und gibt danach 1 Stunde lang +2 oder Vorteil auf eine Fertigkeit oder ein Werkzeug. Das Buch bleibt erhalten.
- **Wurfphiolen:** Rettungswurf gegen SG 8 + Geschicklichkeitsmodifikator + Übungsbonus (Regeln 2024). Schaden und Zustand gehen wie in dnd5e üblich über die Chat-Karte auf das Ziel.
- **Silberöl:** Verzauberungs-Aktivität; die Waffe auf die Chat-Karte ziehen, sie gilt dann 1 Stunde lang als versilbert.
- **Kleidung:** wirkt, solange sie angezogen ist. Pro Platz (Körper, Mantel, Kopf, Hände, Gürtel, Füße) kann nur ein Stück getragen werden; zieht man ein zweites an, wird das erste ausgezogen.

## Animationen (optional)

Ist **Sequencer** zusammen mit **JB2A** (Patreon oder Free) aktiv, spielt das Modul passende Animationen ab: fliegende Phiolen mit Spritzer, Explosion, Eis oder Giftdampf, Heilwirkung bei Heilwaren, Schimmer bei Elixieren und Silberöl, Pfeile und Bolzen (Brandmunition als Feuerpfeil). Patreon-Animationen werden bevorzugt, sonst nimmt das Modul eine ähnliche aus JB2A Free. Ohne diese Module passiert nichts. Ist DAS · Animations oder Automated Animations aktiv, überlässt das Modul diesen die Waffenangriffe, damit Pfeile nicht doppelt fliegen. Abschaltbar in den Moduleinstellungen.

## Rast-Module

Speisen, Getränke und Tees nutzen die eingebauten dnd5e-Eigenschaften **durstlöschend** (`hydrating`) und **nährend** (`nutritious`). Rest Recovery for 5e erkennt sie darüber ohne weitere Einstellungen.

## Entwicklung

Die Inhalte stehen zweisprachig in `src/*.json`. Das Build-Skript erzeugt daraus die Kompendien:

```bash
npm install
npm run build
```

IDs werden aus dem Item-Schlüssel abgeleitet und bleiben deshalb bei jedem Build gleich, Verweise (UUIDs) brechen also nicht.

---

*Icons: eigene, KI-generierte Illustrationen (Magnific).*
