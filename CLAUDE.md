# Projekt: „Politik-Duell“

Leitzeile: **Entdecken. Vergleichen. Hinterfragen.** *Wer hat die wirksamere Lösung?*

Ein Zwei-Personen-Webspiel an einem Gerät: Spielende nennen reale Alltagsprobleme, das Spiel prüft, welche Partei dafür die **wirksamste und umsetzbare** Lösung bietet – mit Punkten und Beleg-Link nach jeder Runde, offen im **Parteien-Duell** oder verdeckt im **Blind-Duell**.

## Grundprinzipien (nicht verhandelbar)

1. **Neutrale Methode, kein vorgegebenes Ergebnis.** Alle Parteien werden nach denselben Kriterien bewertet. Bietet eine Partei nachweislich die beste Lösung, gewinnt sie – egal welche.
2. **Die KI vergibt keine Punkte.** Sie führt nur das Gespräch und schlägt Themen/Ursachen vor; gewertet wird nur, was die Person bestätigt hat. Punkte kommen deterministisch aus der kuratierten Datenbank. (KI-gestützte Entwürfe für Maßnahmen und Bewertungen im Datenkatalog sind erlaubt, sind gekennzeichnet und zählen in der Alpha-/Beta-Phase auch ungeprüft – öffentlich, mit deutlichem Hinweis am Ergebnis; Schalter `einstellungen.ki_entwuerfe_oeffentlich`, vorher nur mit Zugangslink zur geschlossenen Testphase. Spätestens zum regulären Betrieb zählen sie erst nach menschlicher Prüfung, `docs/methode.md` → „KI-Entwürfe“.)
3. **Die KI erfindet niemals Quellen oder Links.** Alle Belege stammen ausschließlich aus der Datenbank.
4. **Forderung ≠ Problem.** Nennt eine Person eine Forderung („weniger X“), fragt die KI als Hauptweg nach dem konkreten Alltagsproblem dahinter. Wurde eine bekannte Forderung (`instrument_id`) oder Haltung (`haltung_id`) erkannt, erlaubt ein sekundärer Knopf den direkten Blick auf die jeweilige Karte (ohne Punkte).
5. **Datenschutz:** Politische Meinungen sind besondere Daten (Art. 9 DSGVO). Keine Konten, keine IPs, kein Audio – und nichts aus den Eingaben im Spiel speichern (weder Wortlaut noch Kurzfassung, Thema oder Ergebnis). Gespeichert wird nur, was jemand ausdrücklich über „Thema vorschlagen“ abschickt: ohne KI, nur der Text in `themen_vorschlaege` – nur Admins, ohne Verbindung zum Spiel, gelöscht nach 180 Tagen (`docs/datenmodell.md`).

## Kurzfassung

- **Parteien & Datenbestand:** CDU/CSU, SPD, Grüne, FDP, AfD, Linke, BSW. Grundlage: Wahlprogramme zur Bundestagswahl 2025 (wo vorhanden ergänzt um neuere Grundsatzprogramme); für Ursachen in Länderzuständigkeit Landtagswahlprogramme der laufenden Wahlperiode (derzeit BE, MV, ST). Bestandszahlen getrennt nach Abdeckung und Prüfstatus: `daten/README.md#aktueller-bestand` (`npm run daten:bestand`), live unter `#/themen`.
- **Spielmodi & Dauer:** Auf der Startseite wählbar. **Parteien-Duell:** zwei Parteien (+ optional Bundesland), je Runde gewinnt die Partei mit mehr Punkten. **Blind-Duell:** ohne Parteiwahl; gezeigt werden die zwei Lösungswege mit den meisten Punkten ohne Parteinamen (zufällig als Weg A/B), beide Personen tippen, welche Partei dahintersteckt (je richtigem Tipp 1 Punkt), danach Auflösung mit Parteien und Punkten. **Freie Dauer:** Jedes Anliegen ist ein vollständiges Duell („Neues Thema“ oder „Beenden“), keine 5-Runden-Pflicht; laufender Stand in der Kopfleiste, Gesamtsieger beim Beenden.
- **Runde:** Die KI ordnet eine Äußerung als `problem` | `forderung` | `wert` | `grenze` ein. Nur `problem` mit Thema und Ursachen wird gewertet – nach Bestätigung durch die Person (Vorauswahl nur, wenn die KI sicher ist; immer „Nichts davon passt“, kein Wechsel zu einem anderen Thema, `docs/plan-zuordnung.md`); `forderung` kann die Forderungskarte, `wert` die Haltungskarte zeigen (beide ohne Punkte); `grenze` ohne Wiedergabe.
- **Punkte:** je Maßnahme `wirksamkeit × umsetzbarkeit` (je 0–3; Rollen-Modifikatoren sind vorerst ausgesetzt, `docs/methode.md`); je Ursache mehrere Lösungswege mit abnehmendem Gewicht (1, ½, ¼ …, höchstens 9); Rundenpunkte = Summe über die zugeordneten Ursachen (höchstens 3 einzeln; eine **Symptomgruppe** – Folge mehrerer Ursachen, kuratiert in `daten/` – zählt ganz, `docs/plan-symptome.md`); höchstens 10 % Abstand = gleichauf. Ist ein Thema für eine der Parteien **nicht erfasst** (Tabelle `abdeckung`), wird die Runde nicht gewertet. Unbekanntes Thema: kurze, ungeprüfte Einschätzung ohne Punkte und Links; die Runde zählt nicht und läuft weiter (anderes Problem oder „Thema vorschlagen“). Rechnung: `supabase/functions/_shared/bewertung.ts` (gleich in App und Edge Function).
- **Anzeige:** Kopf mit Punktesumme und Kreuz bei der Rundensiegerin, Balken je Ursache, darunter die Lösungswege als kompakte Karten (`src/logic/auswahl.ts`: gleiche Wege über `instrument` gebündelt, Hauptweg = meiste Punkte, bei Gleichstand faires Los) mit Punkten, Rechnung, sachlicher Einordnung und Programmbelegen auf Wunsch; „Beste Lösung aller Parteien“ aufklappbar.
- **Technik:** React + Vite + TypeScript (PWA, Vercel); Supabase Frankfurt (Postgres mit RLS, Edge Functions); KI nur aus der Edge Function `analyse`, striktes JSON, Temperatur 0,1 (`parteien` optional für das Blind-Duell). Frontend liest nur, schreibt über die Edge Function.
- **Daten:** kuratiert als JSON in `daten/` → Pull Request mit Quellenpflicht und automatischer Prüfung (`npm run daten:pruefen`, `npm run daten:bestand`) → `npm run seed` erzeugt `supabase/seed.sql`. Erfassung über die Skills in `.claude/skills/` (Übersicht: `.claude/skills/README.md`).
- **Branding:** Name „Politik-Duell“ (nicht „Wer liefert?“), Leitzeile „Entdecken. Vergleichen. Hinterfragen.“; Quizshow-Anmutung, aber nichts von „Wer wird Millionär“ nachbilden; Tonalität neutral, freundlich, leicht spielerisch, keine Seitenhiebe auf Parteien. Domain politik-duell.de; Supabase-Projekt heißt technisch `wer-liefert`.

## Arbeitsweise (Kontext sparen)

- Kommandoausgaben kurz halten: `npm run -s …`, `npm test -- --reporter=dot`, bei langen Ausgaben nur Ende oder Treffer (`| tail -20`, `grep`).
- Große Dateien nur in Ausschnitten lesen (Zeilenbereich, Grep zuerst); erzeugte Dateien (`supabase/seed.sql`, `supabase/seed-teile/`, `dist/`) gar nicht – Quelle ist `daten/`.
- Breite Suchen über viele Dateien an einen Subagenten (Explore) geben; im Hauptkontext nur das Ergebnis.
- Antworten knapp: Ergebnis zuerst, keine Wiederholung von Plan oder Diff, keine Zusammenfassung dessen, was gerade zu sehen war.

## Wo steht was

- `docs/konzept.md` – Spielablauf im Detail, Bewertungslogik, Datenmodell-Entwurf, KI-Schnittstelle, Moderation, Branding, Meilensteine, offene Punkte
- `docs/datenmodell.md` – Schema, Views und Rechte (Stand der Migrationen)
- `docs/methode.md` – Methode, Lösungswege je Ursache, Bund und Länder, „Grenze“
- `daten/README.md` – Bestandszahlen (`#aktueller-bestand`), Datenformat und Prüfung; `docs/plan-*.md` – Pläne (Haltungen, Prüfung, Sicherungen)
- `docs/plan-neuausrichtung.md` & `docs/pilot-miete-auswahl.md` – Neuausrichtung (#161–#167, punktefreie Teile zurückgenommen) und Pilotprüfung der Lösungsweg-Auswahl
- `docs/datenschutz-folgenabschaetzung.md`, `docs/verarbeitungsverzeichnis.md`, `docs/ki-verordnung.md` – DSFA, Verarbeitungsverzeichnis, Einordnung nach EU-KI-Verordnung (bei Änderungen an Datenflüssen oder an der Rolle der KI mit anpassen); `docs/rechtsrahmen.md` – übrige Regelungen (MStV, Urheberrecht, Gemeinnützigkeit, politische Werbung …) und offene Aufgaben
- `docs/verein/` – Trägerverein, Lizenzen (Code AGPL-3.0-or-later, Daten CC BY 4.0)
