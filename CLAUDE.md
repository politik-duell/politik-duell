# Projekt: „Politik-Duell“

Leitfrage: **Entdecken. Vergleichen. Hinterfragen.** *Welcher Weg überzeugt dich?*

Ein Zwei-Personen-Webspiel an einem Gerät: Spielende nennen reale Alltagsprobleme, Forderungen oder Haltungen – das Spiel stellt die Lösungswege aus den Wahlprogrammen kompakt und belegt gegenüber, offen im **Parteien-Duell** oder anonymisiert im **Blind-Duell**, ohne Punkte, Ranglisten oder automatische Sieger.

## Grundprinzipien (nicht verhandelbar)

1. **Neutrale Methode, kein vorgegebenes Ergebnis.** Alle Parteien werden nach denselben Kriterien eingeordnet. Es gibt in der Oberfläche keine Punkte, keine Balken, keine Ranglisten und keine automatischen Sieger – die Spielenden bilden sich selbst ein Urteil.
2. **Die KI trifft keine politischen Wertungen und wählt keine Lösungswege aus.** Sie führt nur das Gespräch und schlägt Themen, Ursachen, bekannte Forderungen oder Haltungen aus dem Katalog vor; verglichen wird nur, was die Person bestätigt hat. Lösungswege, Belege und qualitative Einordnungen kommen deterministisch aus der kuratierten Datenbank (`src/logic/auswahl.ts`, punktefrei). (KI-gestützte Entwürfe für Maßnahmen und Einordnungen im Datenkatalog sind erlaubt, klar gekennzeichnet und erscheinen in der Alpha-/Beta-Phase auch ungeprüft – öffentlich mit deutlichem Hinweis am Ergebnis bei aktivem `einstellungen.ki_entwuerfe_oeffentlich`, sonst nur mit Zugangslink zur geschlossenen Testphase. Im regulären Betrieb zählen sie erst nach menschlicher Prüfung, `docs/methode.md` → „KI-Entwürfe“.)
3. **Die KI erfindet niemals Quellen oder Links.** Alle Belege stammen ausschließlich aus der Datenbank.
4. **Forderung ≠ Problem.** Nennt eine Person eine Forderung („weniger X“), fragt die KI als Hauptweg nach dem konkreten Alltagsproblem dahinter. Wurde eine bekannte Forderung (`instrument_id`) oder Haltung (`haltung_id`) erkannt, erlaubt ein sekundärer Knopf den direkten Blick auf die jeweilige Karte.
5. **Datenschutz:** Politische Meinungen sind besondere Daten (Art. 9 DSGVO). Keine Konten, keine IPs, kein Audio – und nichts aus den Eingaben im Spiel speichern (weder Wortlaut noch Kurzfassung, Thema oder Ergebnis). Gespeichert wird nur, was jemand ausdrücklich über „Thema vorschlagen“ abschickt: ohne KI, nur der Text in `themen_vorschlaege` – nur Admins, ohne Verbindung zum Spiel, gelöscht nach 180 Tagen (`docs/datenmodell.md`).

## Kurzfassung

- **Parteien & Datenbestand:** CDU/CSU, SPD, Grüne, FDP, AfD, Linke, BSW (Bundestagswahlprogramme 2025; für Ursachen in Länderzuständigkeit Landtagswahlprogramme der laufenden Wahlperiode, derzeit BE, MV, ST). Aktuelle Bestandszahlen getrennt nach Abdeckung und Prüfstatus stehen zentral in `daten/README.md#aktueller-bestand` (`npm run daten:bestand`) sowie live unter `#/themen`.
- **Spielmodi & Dauer:** Direkte Wahl auf der Startseite zwischen **Parteien-Duell** (zwei Parteien + optionales Bundesland) und **Blind-Duell** (ohne Parteiwahl direkt ins Statement-Feld; strikt leak-freie Gegenüberstellung zweier Lösungswege bzw. neutraler Haltungsargumente vor der Aufdeckung). **Einzelduelle & freie Dauer:** Jedes einzelne Anliegen ergibt ein vollständiges Duell mit direktem Abschluss („Neues Thema“ oder „Beenden“) – ohne 5-Runden-Pflicht.
- **Ablauf & Einordnung:** Die KI ordnet eine Äußerung als `problem` | `forderung` | `wert` | `grenze` ein. Bei `problem` bestätigt die Person die Ursachen (höchstens 3 einzeln, oder eine kuratierte **Symptomgruppe** komplett; immer „Nichts davon passt“). Die Auswahl der Lösungswege (`src/logic/auswahl.ts`) filtert nach Thema, Ursachen und Zuständigkeitsebene, bündelt gleiche Wege über `instrument`, sortiert ausschließlich nach Anzahl abgedeckter Ursachen und lost bei Gleichstand fair pro Duell aus. Karten zeigen den Weg kompakt; sachliche Einordnung (rein sprachliche Wirksamkeit/Umsetzbarkeit ohne Ziffern/Balken, Begründung, Forschung, Studie, Folgen) und Programmbelege (Zitat, Link, Prüfstatus getrennt in Quellenprüfung vs. fachliche Bewertung) sind getrennt aufklappbar. Beide Personen geben am selben Gerät nacheinander verdeckt ihre eigene Einschätzung ab (freiwillig). Fehlende Erfassung oder fehlendes Landesprogramm wird transparent erklärt, ohne Nachteil für eine Partei.
- **Interne Bewertungslogik:** Die numerische 0–3-Skala und die Punkteberechnungen in `supabase/functions/_shared/bewertung.ts` (`wirksamkeit × umsetzbarkeit`, abnehmendes Gewicht `1, ½, ¼ …`, `gleichauf`) bleiben ausschließlich **intern für Qualitätssicherung, Prüfenden-Mediane und Datenanalysen** erhalten. Sie werden im Spiel nicht angezeigt und beeinflussen weder Auswahl noch Reihenfolge der Lösungswege.
- **Technik:** React + Vite + TypeScript (PWA, Vercel); Supabase Frankfurt (Postgres mit RLS, Edge Functions); KI nur aus der Edge Function `analyse`, striktes JSON, Temperatur 0,1 (`parteien` optional für das Blind-Duell). Frontend liest nur und schreibt nur Themenvorschläge über `vorschlag`.
- **Daten:** kuratiert als JSON in `daten/` → Pull Request mit Quellenpflicht und automatischer Prüfung (`npm run daten:pruefen`, `npm run daten:bestand`) → `npm run seed` erzeugt `supabase/seed.sql`. Erfassung über die Skills in `.claude/skills/` (Übersicht: `.claude/skills/README.md`).
- **Branding:** Name „Politik-Duell“ (nicht „Wer liefert?“), Leitfrage *„Entdecken. Vergleichen. Hinterfragen. Welcher Weg überzeugt dich?“*; eigenständige Anmutung ohne „Wer wird Millionär“-Nachbildung; Tonalität neutral, freundlich, einladend zum Gespräch, keine Seitenhiebe auf Parteien. Domain `politik-duell.de`; Supabase-Projekt heißt technisch `wer-liefert`.

## Arbeitsweise (Kontext sparen)

- Kommandoausgaben kurz halten: `npm run -s …`, `npm test -- --reporter=dot`, bei langen Ausgaben nur Ende oder Treffer (`| tail -20`, `grep`).
- Große Dateien nur in Ausschnitten lesen (Zeilenbereich, Grep zuerst); erzeugte Dateien (`supabase/seed.sql`, `supabase/seed-teile/`, `dist/`) gar nicht – Quelle ist `daten/`.
- Breite Suchen über viele Dateien an einen Subagenten (Explore) geben; im Hauptkontext nur das Ergebnis.
- Antworten knapp: Ergebnis zuerst, keine Wiederholung von Plan oder Diff, keine Zusammenfassung dessen, was gerade zu sehen war.

## Wo steht was

- `docs/konzept.md` – Spielablauf (Parteien-Duell & Blind-Duell), punktefreie Auswahl, interne QA-Bewertungslogik, KI-Schnittstelle, Branding, Stand & offene Punkte
- `docs/datenmodell.md` – Schema, Views und Rechte (Stand der Migrationen)
- `docs/methode.md` – Methode, qualitative Einordnung, faire Auswahl, interne QA-Skala, Bund und Länder, „Grenze“, Prüfverfahren
- `daten/README.md` – Zentrale Bestandszahlen (`#aktueller-bestand`), Datenformat, Erfassung und Prüfung
- `docs/plan-neuausrichtung.md` & `docs/pilot-miete-auswahl.md` – Neuausrichtung (#161–#167) und Pilotprüfung der Lösungsweg-Auswahl
- `docs/plan-*.md` – weitere fachliche und historische Planungsdokumente (überholte Teile sind oben markiert)
- `docs/datenschutz-folgenabschaetzung.md`, `docs/verarbeitungsverzeichnis.md`, `docs/ki-verordnung.md` – DSFA, Verarbeitungsverzeichnis, Einordnung nach EU-KI-Verordnung (bei Änderungen an Datenflüssen oder an der Rolle der KI mit anpassen); `docs/rechtsrahmen.md` – übrige Regelungen (MStV, Urheberrecht, Gemeinnützigkeit, politische Werbung …) und offene Aufgaben
- `docs/verein/` – Trägerverein, Lizenzen (Code AGPL-3.0-or-later, Daten CC BY 4.0)
