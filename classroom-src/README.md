# Mein Classroom (Neubau, Version 3)

TypeScript + Svelte 5 + Vite. Der fertige Build liegt in `../classroom/` und wird von GitHub Pages ausgeliefert.

| Befehl | Zweck |
|---|---|
| `npm ci` | Abhängigkeiten installieren |
| `npm run dev` | lokal entwickeln |
| `npm run all` | Typen prüfen, Tests, bauen (vor jedem Hochladen) |

## Aufbau
- `src/lib/sync.svelte.ts` Speichern und Abgleich (lokal → Server, Drei-Wege-Zusammenführung)
- `src/lib/merge.ts` Vergleichen und Zusammenführen
- `src/lib/model.svelte.ts` Zustand und seine Aufteilung in Dokumente
- `src/lib/room.svelte.ts` Leinwand · `src/lib/agenda.svelte.ts` Verbindung zur Agenda-App
- `src/widgets/registry.ts` Verzeichnis aller Werkzeuge. Neues Werkzeug = Eintrag + `.svelte`-Datei
- `src/ui/` Oberfläche und Fenster · `src/data/` Zitate, Übungen, Hintergründe

## Datenbank (Supabase-Projekt «LL Live»)
Tabelle `cs.docs`, ein Dokument pro Zeile. Frühere Stände in `cs.hist`. Zugriff nur über `cs2_pull`, `cs2_push`, `cs2_hist`, `cs2_trash`.

| Kennung | Inhalt |
|---|---|
| `s:ID` | Fach `{id,pos,name,icon,color,bgAsset}` |
| `c:ID` | Kapitel `{id,pos,name,s}` (s = Fach) |
| `l:ID` | Lektion `{id,pos,title,date,classId,lp21,goal,notes,widgets,slides,c}` (c = Kapitel) |
| `k:ID`, `r:ID`, `p:KLASSE` | Klasse, Raum, Sitzpläne |
| `a:…`, `g`, `abs`, `prefs` | Fachbild, Werkzeuge auf allen Slides, Absenzen von Hand, Einstellungen |

**Slides von Claude einfügen lassen:** Zeile in `cs.docs` mit `rev = nextval('cs.docs_rev')` schreiben, danach `realtime.send('{}','cs-docs','cs2:'||owner,true)`. Offene Geräte übernehmen die Lektion sofort. Bestehende Zeilen vorher nach `cs.hist` kopieren.

Der alte Classroom liegt als Archiv in `../classroom-alt/`, nutzt weiterhin `cs.kv` und bleibt davon unberührt. `../classroom-neu/` leitet nur noch hierher weiter.

## LL Live und Webseite

- «Mitmachen»: `src/widgets/Live.svelte` bettet `../live/#tafel/RAUM/AKTIVITÄT` ein (Ansicht ohne Steuerung). `#tafel/RAUM/neu/TYP`, `…/edit` und `…/personen` zeigen nur den Dialog. LL Live meldet Zustand und Speichern per `postMessage` (gleiche Adresse). Classroom und LL Live teilen sich die Anmeldung (`cs-web-auth`).
- «Webseite»: Regeln für Einbett-Adressen in `src/lib/weburl.ts`.
- `supabase/functions/cs-embed`: prüft vorab, ob eine Seite das Einbetten erlaubt. Aufgeschaltet, nur mit Lehrer-Login. Ein- und ausschalten: `probe` in `public/config.js`.
