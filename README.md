# Politik-Duell

**Entdecken. Vergleichen. Hinterfragen.** *Wer hat die wirksamere Lösung?*

Ein Zwei-Personen-Webspiel an einem Gerät: Ihr nennt ein konkretes Alltagsproblem, eine Forderung oder eine politische Haltung – das Spiel stellt die Lösungswege aus den Wahlprogrammen kompakt gegenüber, mit wörtlichen Programmzitaten, Seitenlinks und aufklappbarer sachlicher Einordnung. Punkte kommen deterministisch aus dem kuratierten Katalog (Wirksamkeit × Umsetzbarkeit je Ursache) – die KI vergibt keine Punkte. Wer die wirksamere Lösung hat, gewinnt die Runde.

- Grundprinzipien: [CLAUDE.md](CLAUDE.md)
- Spielablauf & Architektur: [docs/konzept.md](docs/konzept.md) · Datenmodell: [docs/datenmodell.md](docs/datenmodell.md)
- Methode für Partner und Prüfende: [docs/methode.md](docs/methode.md)
- Datenkatalog & aktuelle Bestandszahlen: [daten/README.md](daten/README.md#aktueller-bestand) (sowie live in der App unter `#/themen`)
- Vereinsgründung (Satzung, Fahrplan, Übergabe): [docs/verein/README.md](docs/verein/README.md)

## Verfügbare Funktionen (aktueller Stand)

- **Zwei Spielmodi direkt auf der Startseite:**
  - **Parteien-Duell:** Zwei unterschiedliche Parteien und optional ein Bundesland wählen, Anliegen nennen und Lösungswege mit Punkten und Belegen vergleichen; die höhere Summe gewinnt die Runde.
  - **Blind-Duell:** Ihr seht die zwei punktstärksten Lösungswege ohne Parteinamen (Reihenfolge zufällig), tippt je Weg, welche Partei dahintersteckt, und erst dann kommen Parteien und Punkte. Jeder richtige Tipp bringt einen Punkt. Bei Wertfragen und Forderungen gibt es keinen Tipp, nur „aufdecken“.
- **Einzelduelle & freie Dauer:** Jedes einzelne Anliegen ergibt bereits ein vollständiges Duell mit direktem Abschluss („Neues Thema“ oder „Beenden“) – ohne Pflicht zu fünf Runden. Der Punktestand zählt mit (gewonnene Runden bzw. richtige Tipps), der Endbildschirm nennt den Gesamtsieger.
- **Probleme, Forderungen und Haltungen:** Die KI ordnet Eingaben als `problem`, `forderung`, `wert` oder `grenze` ein. Bei Problemen bestätigt die Person vorab die passenden Ursachen (inkl. Symptomgruppen). Bei erkannten Forderungen oder Haltungen bleibt die Rückfrage nach dem Alltagsproblem der Hauptweg; daneben führt ein direkter Knopf unmittelbar zur Forderungs- bzw. Haltungskarte.
- **Kompakte Karten & qualitative Fachdetails:** Jeder Lösungsweg erscheint mobil-first kompakt; Punkte des Wegs mit Rechenweg (wirkt w/3 × umsetzbar u/3), sachliche Einordnung (Wirksamkeit und Umsetzbarkeit in Worten und Stufen, Begründung, Forschungsstand, Studie, Folgen über das Thema hinaus) und parteibezogene Programmbelege (wörtliches Zitat, Link mit Seitenanker, „Fehler melden“) lassen sich getrennt aufklappen. Der Prüfstatus unterscheidet offen zwischen *Quellenprüfung* und *fachlicher Bewertung* (KI-Entwurf vs. menschlich geprüft).
- **Punkte & faire Auswahl:** Lösungswege werden nach bestätigtem Thema, bestätigten Ursachen und Zuständigkeitsebene (Bund vs. gewähltes Bundesland) gefiltert; als Hauptweg erscheint der Weg mit den meisten Punkten, bei Gleichstand entscheidet die Zahl abgedeckter Ursachen und danach ein faires Zufallslos je Duell (`src/logic/auswahl.ts`). Je Ursache zeigt ein Balken die Punkte beider Parteien; „Beste Lösung aller Parteien“ nennt, welche Partei insgesamt am meisten Punkte hätte.
- **Datenschutz, Rechtliches & Betrieb:** Keine Konten, keine IPs, kein Audio (Texteingabe; Diktat über die Gerätetastatur; der frühere Push-to-talk-Knopf wurde im Oktober 2026 entfernt). Aus dem Spiel wird nichts gespeichert – nur freiwillige Themenvorschläge über „Thema vorschlagen“ (`themen_vorschlaege`, ohne KI, max. 180 Tage). Ausdrückliche Einwilligung (Art. 9 DSGVO, ab 16), zweistufiges Rate-Limit, Impressum (`#/impressum`), Datenschutzerklärung (`#/datenschutz`), Methodenseite (`#/methode`), Themenübersicht (`#/themen`), Admin- & Prüfseiten (`#/admin`, `#/pruefen/…`), PWA und Sicherheits-Header (`vercel.json`).
- **Offline-/Demo-Betrieb:** Ohne Supabase-Verbindung läuft die App mit den fiktiven Beispieldaten in `daten/beispiel/` („Mit Beispieldaten spielen“ bzw. `VITE_DATENQUELLE=mock`).

## Geplant / im Aufbau

- **Fachliche Prüfung durch unabhängige Prüfende:** Der Großteil des realen Datenkatalogs liegt derzeit als klar gekennzeichneter **KI-Entwurf** (Testphase / öffentliche Beta) vor und wird schrittweise von unabhängigen Fachleuten geprüft; den tagesaktuellen Stand getrennt nach Abdeckung und Prüfstatus zeigen [daten/README.md#aktueller-bestand](daten/README.md#aktueller-bestand), `npm run daten:bestand` und `#/themen`.
- **Gemeinnütziger Trägerverein & Methodenbeirat:** Gründung von „Politik-Duell e. V.“ zur dauerhaften Absicherung von Neutralität und Betrieb ([docs/verein/](docs/verein/README.md)).
- **Weitere Landesprogramme:** Ausbau über Sachsen-Anhalt, Mecklenburg-Vorpommern und Berlin hinaus.

**Einrichten (Supabase & Deployment):** siehe [supabase/EINRICHTEN.md](supabase/EINRICHTEN.md).

## Datenkatalog & Bewertungslogik

- Alle Parteien, Themen, Ursachen, Instrumente, Maßnahmen und Haltungen liegen offen als JSON in [`daten/`](daten/README.md) – Änderungen per Pull Request mit Quellenpflicht und automatischer Prüfung (`npm run daten:pruefen`).
- **Bestandszahlen (Single Source of Truth):** Konkrete Zahlen zu Themen, Ursachen, Instrumenten, Einzelmaßnahmen, Haltungen, Bundes-/Landesabdeckung und Prüfstatus stehen zentral in [`daten/README.md#aktueller-bestand`](daten/README.md#aktueller-bestand) und lassen sich jederzeit reproduzierbar mit `npm run daten:bestand` ermitteln (sowie live unter `#/themen`).
- **Bewertungslogik (`supabase/functions/_shared/bewertung.ts`):** Im Katalog werden Wirksamkeit und Umsetzbarkeit auf einer 0–3-Skala erfasst (unabhängige Prüfende bilden Mediane). Punkte je Maßnahme = Wirksamkeit × Umsetzbarkeit (0–9); je Ursache zählen die verschiedenen Lösungswege absteigend gewichtet (1, ½, ¼ …, höchstens 9), Rundenpunkte = Summe über die Ursachen; liegen beide Summen höchstens 10 % auseinander, gilt die Runde als gleichauf. Auswertungen: `npm run punkte`, `scripts/gleichauf-auswertung.ts`. Dieselbe Logik berechnet die Punkte im Spiel (App und Edge Function), bestimmt den Hauptweg (`src/logic/auswahl.ts`) und den Rundensieger.

## Entwicklung

```bash
npm install
npm run dev            # Entwicklungsserver
npm run typen          # TypeScript-Prüfung (App, Node, Skripte)
npm run lint           # Linter (oxlint)
npm test               # Vitest-Tests (Auswahl, Spielmodi, Komponenten, Katalog, Datenbank)
npm run build          # Produktions-Build
npm run daten:pruefen  # Datenkatalog prüfen (mit -- --links auch alle Links abrufen)
npm run daten:bestand  # Reproduzierbare Bestandszahlen aus daten/ (mit -- --json als JSON)
npm run seed           # supabase/seed.sql und seed-teile/ aus daten/ erzeugen
npm run pruefliste     # Prüflisten je Thema nach pruefung/ (mit -- <Themen-ID> nur eines)
npm run dashboard      # Dateien zum Einfügen im Supabase-Dashboard neu erzeugen
```

## Struktur

| Pfad | Inhalt |
| --- | --- |
| `daten/` | Kuratierter Datenkatalog: Parteien, Themen, Ursachen, Instrumente, Maßnahmen, Haltungen (`daten/README.md`) |
| `scripts/` | Katalogprüfung, Bestandsauswertung (`bestand.ts`), Seed-, Prüflisten-, Zitat- und Dashboard-Skripte |
| `supabase/migrations/` | Datenbankschema, Row Level Security, Rate-Limit |
| `supabase/seed.sql` | Erzeugte Seed-Daten aus `daten/` (`supabase/seed-teile/` je Thema als Rückfall) |
| `supabase/dashboard/` | Erzeugte Dateien für das Supabase-Dashboard |
| `supabase/functions/` | Edge Functions `analyse` (KI-Einordnung), `pruefung` (Prüfende) und `vorschlag` (Themenvorschläge) |
| `supabase/functions/_shared/` | Gemeinsamer Code: Typen, KI-Prompt & -Prüfung, Moderationsfilter, Bewertungslogik (`bewertung.ts`) |
| `src/logic/` | Auswahl der Lösungswege (`auswahl.ts`), Zufall (`zufall.ts`), Forderungen, Haltungen, Datenstand (`stand.ts`), Offline-Mock (`analyse.ts`) |
| `src/components/` | Bildschirme & Karten: Start, Setup, Runde, Auflösung, BlindDuell, LoesungswegKarte, Punktestand, Ende, Themenstand |
| `src/data/` | Datenquelle (`quelle.ts`), Katalogprüfung (`katalog.ts`), eingebaute Beispieldaten (`mock.ts`), Wortwolke |
| `src/admin/` | Admin-Ansicht (`#/admin`, eigenes Bundle) |
| `src/pruefung/` | Blindbewertung für eingeladene Prüfende (`#/pruefen/…`) |
| `src/rechtliches/` | Impressum, Datenschutzerklärung, Methodenseite (`Methode.tsx`) und Betreiberangaben (`betreiber.ts`) |
| `public/partner/` | Statische Partnerpräsentation unter `politik-duell.de/partner/` (nicht indexiert, eigene CSP in `vercel.json`) |
| `docs/` | Konzept, Methode, Datenmodell, Datenschutz/KI-VO, Vereinsunterlagen, historische Planungsdokumente |
| `vercel.json` | Deployment: Build und Sicherheits-Header |

## Lizenz

- **Quellcode:** [GNU Affero General Public License 3.0 oder später](LICENSE) (AGPL-3.0-or-later). Wer eine veränderte Fassung öffentlich betreibt, muss deren Quellcode ebenfalls offenlegen.
- **Datenkatalog** (`daten/`): [Creative Commons Namensnennung 4.0](daten/LICENSE) (CC BY 4.0). Namensnennung: „Politik-Duell (politik-duell.de)“ mit Link auf die Lizenz.
- **Nicht** von den Lizenzen erfasst: wörtliche Zitate aus Wahlprogrammen und die verlinkten Programme und Studien (Rechte bei den jeweiligen Urheber:innen, Zitate nach § 51 UrhG) sowie Bibliotheken von Dritten (eigene Lizenzen, siehe `package.json`).
