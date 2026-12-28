---
name: thema-anlegen
description: Phase A für ein oder mehrere neue Themen des Politik-Duells – Ziel, Ursachen mit unabhängigen Quellen, Ebene, Perspektivenprüfung, Leitfaden und Suchbegriffe, ohne Blick in Wahlprogramme. Endet mit KI-Freigabe (Testphase) und einem eigenen Commit; mit --erfassen geht es direkt mit /thema-erfassen weiter. Aufruf z. B. /thema-anlegen Kita-Betreuung oder /thema-anlegen Pflege; Rente --erfassen.
argument-hint: <Thema>[; <Thema> …] [--erfassen] | <Thema> --neu <ID> | --ergaenzen <ID> "<Lage>"
disable-model-invocation: true
---

# Neues Thema anlegen (Phase A: Ursachen)

Aufruf: **$ARGUMENTS** (mehrere Themen durch „;“ getrennt).

Diese Phase legt fest, *warum* ein Problem besteht – bevor jemand in Wahlprogramme schaut. Sie endet mit einer **KI-Freigabe** für die geschlossene Testphase (`"freigabe": { "datum": "…", "art": "ki" }`) und einem eigenen Commit. Eine menschliche Prüfung ist dafür nicht nötig; sie ersetzt die KI-Freigabe später (Datum und `quellen_bestaetigt`, ohne `art`). Maßstab: `docs/methode.md` („Ursachen“, „Belegstufen“).

## Sperre: keine Wahlprogramme

**Als Erstes:** `npm run phase-a -- start "<Themen>"`. Dann sperrt ein Hook Programme, `.cache/` und alle Dateien mit Programmstellen (auch für Agenten): erfasste Themen- und Haltungsdateien, `docs/perspektiven-ursachen.md`, `docs/haltungen.md`. Meldet der Start, dass der Hook nicht läuft: stoppen und die Betreiberin fragen, nicht selbst `--ohne-sperre` setzen. Vorhandene Themen nur über `npm run -s themen:ueberblick` (`-- --kurz`: eine Zeile je Thema; `-- --nur <IDs>`: einzelne Themen mit Ursachen). Erlaubt ist `npm run -s quelle:text -- <url> [--suche "Wort"]` für unabhängige PDFs. **Zum Schluss:** `npm run phase-a -- ende`.

## Schritte

1. **Aufnahme** – entfällt für Themen aus einer Tabelle von `/liste-einordnen` (dort schon geprüft). Sonst `npm run -s themen:ueberblick -- --kurz`; bei möglicher Überschneidung die betroffenen Themen mit `-- --nur <IDs>`. Abbrechen (mit einem Satz Begründung), wenn sich das Thema stark mit einem vorhandenen überschneidet oder eine Wertfrage ist (dann `/haltung-anlegen` vorschlagen). Aufnahmegrund in einem Satz (Umfrage, Review-Warteschlange oder „auf Wunsch der Betreiberin“).
2. **Recherche:** je Thema ein Agent `ursachen-recherche`, alle gleichzeitig, mit Thema, Aufnahmegrund, Ausgabe von `themen:ueberblick -- --kurz`, den Ursachen naheliegender Themen (`-- --nur <IDs>`, falls in Schritt 1 gefunden) und Datum.
3. **Vorschlag prüfen** nach dem Prüfmuster (`.claude/skills/README.md`): du urteilst kurz „passt“ oder „passt nicht“ – keine eigene Nachrecherche, keine eigenen Formulierungen. Maßstab:
   - Ursachen lösungsoffen, sauber voneinander getrennt, keine Ursache, die eine Lösung schon vorwegnimmt; Diagnosen aus mehreren Perspektiven.
   - Ziel und Ursachen lösungsoffen; Belegstufe A/B je allein, C nur mit zweiter Quelle aus A/B; keine Partei-, Fraktions- oder Stiftungsquellen; Ebene begründet; Lösungsrichtungen je Ursache vorhanden (auch gegenläufige).
   - Leitfaden-Vorschlag vorhanden: je Ursache eine Regel und Suchbegriffe für jede Lösungsrichtung der Perspektivenprüfung.
   - `alltag` je Ursache in Ich-Form, ohne Zahl und Lösungsweg, untereinander klar verschieden, trägt die ganze `beschreibung`. `symptome` nur, wenn **jede** Ursache der Gruppe die Folge selbst nach sich zieht (`daten/README.md` → `symptome`); im Zweifel keine Gruppe.
   - **Nur Ursachen mit im Original geöffneter Quelle.** Was der Agent nicht öffnen konnte, kommt unter „Verworfen: nicht gelesen“. Hängt eine wichtige Diagnose an genau einem PDF, ein Versuch mit `quelle:text --suche`; sonst verwerfen.
   - **Passt nicht:** eine gebündelte Rückfrage mit allen Punkten an denselben Agenten (SendMessage). Nach seiner Antwort ein zweites, letztes Urteil: Was dann noch nicht passt, kommt unter „Verworfen“ (mit Grund).
4. **Dateien** je Thema:
   - `daten/themen/NN-name.json`: nächste freie Themen-ID, Ursachen-IDs = Themen-ID × 100 + Nr.; `id`, `name`, `beschreibung`, `ziel`, `schlagwoerter`, `ursachen` (je `id`, `beschreibung`, `alltag`, ggf. `gilt_fuer`, `quelle_url`, `ebene`, `schlagwoerter`), ggf. `symptome`, `freigabe: { "datum": "<heute>", "art": "ki" }`. Eine Gruppe heißt dort `{ "nr": 1, "alltag": "…", "ursachen_ids": [4601, 4603], "ki_entwurf": true }` (Nummern des Agenten durch IDs ersetzt, `grund` entfällt); ohne Gruppe das Feld weglassen. Keine `instrumente`, keine `abdeckung`. Vorhandene Themendateien sind gesperrt, sie enthalten Maßnahmen.
   - `daten/leitfaeden/<ID>.json` (Format `Leitfaden` in `scripts/entwurf.ts`, Beispiel `18.json`): der Leitfaden-Vorschlag des Agenten **unverändert im Inhalt** – nur die Ursachen-Nummern durch IDs ersetzen (Nr. n → Themen-ID × 100 + n, in `regeln[].ursachen`, den Schlüsseln von `suchbegriffe`, `buendel`, `hebel` und in `gekoppelt`), Regeln fortlaufend nummerieren (`nr`), dazu `thema_id`, `stand` (heute) und `herkunft` („Perspektivenprüfung <Datum>“). Fehlt etwas, fragt die Rückfrage aus Schritt 3 danach – du schreibst keine Regeln und Suchbegriffe selbst.
   - Nach Schritt 6, wenn die Sperre aufgehoben ist: `docs/perspektiven-ursachen.md`, Abschnitt `## <Thema> (<ID>)` mit „Stand: <Datum> · KI-Entwurf, KI-Freigabe für die Testphase“, Aufnahmegrund, Ziel, Tabelle (Ursache | Ebene | Quelle mit Belegstufe | Diagnose aus der Debatte), „Verworfen:“ und je Ursache das tragende Zitat mit Zahl (bei mehreren Themen Verworfenes und Zitate in `docs/ursachen-berichte/<ID>.md`, im Abschnitt verlinkt; keine lokalen Pfade), dazu je Symptomgruppe ein Satz Begründung (oder „Symptomgruppen: keine“). Kurz halten.
   Weitere Dokumente (README-Hinweise, Methodenliste) nicht anfassen.
5. **Prüfen:** `npm run daten:pruefen` – ohne Fehler. `daten:pruefen` verlangt für ein noch nicht erfasstes Thema je Ursache einen Alltagssatz, eine Regel und Suchbegriffe und nennt Begriffe, die bei mehreren Ursachen stehen (Warnung: Regeln prüfen, nötigenfalls gemeinsame Regel oder `gekoppelt`). Lücken jetzt schließen – nach der Erfassung kosten sie eine Rückfrage an jedes Programm. Allein aufgerufen (ohne `--erfassen`, nicht aus `/liste-ausfuehren`) danach `npm run seed` und `npm test -- --reporter=dot` (der Pull Request endet hier); sonst laufen Seed und Tests einmal am Ende der Erfassung.
6. **Abschließen:** erst der **eigene Commit** nur mit Phase A („Thema <Name>: Ursachen (KI-Freigabe)“: Themendateien und Leitfäden, ggf. Seed), dann `npm run phase-a -- ende`, dann der Abschnitt in `docs/perspektiven-ursachen.md` als zweiter Commit. Die Ursachen danach nicht mehr ändern. Der erste Commit belegt, dass die Ursachen feststanden, bevor Maßnahmen dazukamen – ohne ihn lehnt die Prüfung Phase A und Maßnahmen im selben Pull Request ab.
7. **Weiter:**
   - Mit `--erfassen`: Lies `.claude/skills/thema-erfassen/SKILL.md` und folge ihm für alle neuen IDs im selben Zweig und Pull Request.
   - Aus `/liste-ausfuehren` aufgerufen: nur committen – Push und Pull Request macht die Liste.
   - Sonst: pushen; Pull Request „Neue Themen: <Namen> (Ursachen, KI-Freigabe)“ mit Tabelle der Ursachen (Ebene, Quelle als Link, Belegstufe), Verworfenem und dem Satz „Weiter mit `/thema-erfassen <IDs>`“.

## Neuanlage eines vorhandenen Themas (`--neu <ID>`)

Für Themen ohne geprüfte Einträge, deren Ursachen neu hergeleitet werden. Voraussetzung: keine `instrumente` und keine `abdeckung` mehr (vorher stillgelegt, IDs in `daten/ids.json`), sonst abbrechen.
- Schritt 1 entfällt. Der Agent bekommt `npm run -s themen:ueberblick '--' '--kurz' '--ohne' <ID>` und nur Name und Beschreibung des Themas – nicht die bisherigen Ursachen.
- Danach Abgleich je bisheriger Ursache: *bestätigt* (ID bleibt, Text und Quelle neu), *zusammengelegt/verworfen* (ID entfällt, nie wiederverwenden), neue Ursachen ab höchster ID + 1. Eine bisherige Diagnose, die die Recherche nicht fand, nur mit Beleg nach den Belegstufen übernehmen.
- Die vorhandene Themendatei überarbeiten (ohne `nachtraeglich`), neue `freigabe` mit `art: "ki"`. In `docs/perspektiven-ursachen.md` „Neuanlage <Datum>“ über dem alten Stand mit Abgleichtabelle.

## Ursachen ergänzen (`--ergaenzen <ID> "<Lage>"`)

Für eine Lage, die zu einem vorhandenen Thema gehört, dort aber in keiner Ursache vorkommt. Regeln: `docs/methode.md` → „Nachträgliche Ursachen“ (in der Beta genügt die KI-Freigabe).
- **Vorher rechnen:** Wäre danach mehr als ein Drittel der Ursachen nachträglich oder hätte das Thema mehr als acht, stattdessen ein eigenes Thema anlegen oder das ganze Thema neu prüfen.
- Sperre, Recherche und Prüfung wie oben. Der Agent bekommt Name, Ziel und die vorhandenen Ursachen (`-- --nur <ID>`) und nur die Lage, keine Vermutung zu Programmen.
- Neue Ursache mit der nächsten freien ID (auch in `daten/ids.json` nachsehen) und `nachtraeglich` an die Themendatei anhängen, ohne die Datei zu lesen (kleines Skript); vorhandene Ursachen bleiben unverändert. Im Leitfaden eine Regel und Suchbegriffe je Lösungsrichtung ergänzen.
- Eigener Commit, Sperre beenden, Abschnitt in `docs/perspektiven-ursachen.md`.
- **Im selben Pull Request erfassen:** Arbeitsdatei mit `nachtrag` und `"neue_ursachen": [<ID>]`, dann `/thema-erfassen` – alle Programme werden für die neue Ursache durchsucht. Bis dahin gilt sie für alle Parteien als „nicht erfasst“.
