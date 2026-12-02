# Impcraft · Waren (impcraft-goods)

Waren und Vorräte für **Foundry VTT V14** und **dnd5e 6.1+**: Speisen, Getränke und später weitere Händlerwaren, auf Deutsch und Englisch.

## Inhalt

| Kompendium | Inhalt |
|---|---|
| Taverne (Deutsch) / Tavern (English) | 8 Säfte, 8 Biere, 8 Hauptspeisen, 6 Eintöpfe |
| Kräuterhändler (Deutsch) / Herbalist (English) | je 6 Tees, Salben, Tinkturen, Umschläge, Räucherwerk |

Jedes Kompendium gibt es einmal pro Sprache. Nimm einfach das, das zu deiner Runde passt.

## Aufbau der Items

- **Typ:** Verbrauchsgut, Unterart Nahrung, mit 1 Anwendung (wird beim Verbrauchen entfernt)
- **Aktivität:** „Trinken“ bzw. „Essen“. Items mit Effekt legen ihn beim Benutzen direkt auf den Charakter, der isst oder trinkt. Abschaltbar in den Moduleinstellungen, dann geht es wie in dnd5e üblich über „Anwenden“ im Chat
- **Seltenheit:** bleibt leer, denn Tavernenwaren sind nicht magisch
- **Qualitätsstufe:** ärmlich, bescheiden, komfortabel, wohlhabend oder aristokratisch; steht in der Beschreibung und als Flag `flags.impcraft-goods.quality`
- **Weitere Flags:** `key`, `category`, `vessel`, `alcohol` (Stärke: `light` / `medium` / `strong`, für eine spätere Rausch-Anbindung vorbereitet)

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
