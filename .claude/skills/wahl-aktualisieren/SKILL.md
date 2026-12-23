---
name: wahl-aktualisieren
description: Nimmt die Wahlprogramme einer Landtagswahl in den Datenkatalog des Politik-Duells auf – Programme aller sieben Parteien nach gleichen Regeln beschaffen und sichern, Leitfäden prüfen, Themen mit Landesursachen in Blöcken mit /thema-erfassen erfassen, abschließen. Je Aufruf ein Block, der Stand kommt aus den Daten. Aufruf mit Land und beim ersten Mal Wahltag, z. B. /wahl-aktualisieren SH 2027-04-18, danach /wahl-aktualisieren SH.
argument-hint: <Land> [<Wahltag JJJJ-MM-TT>] [--block N]
disable-model-invocation: true
---

# Landtagswahl aufnehmen

Aufruf: **$ARGUMENTS**

Themen, Ursachen und Haltungen bleiben, wie sie sind; dazu kommen nur Landesprogramme und ihre Maßnahmen. Du bist die **Koordination** wie in [`/thema-erfassen`](../thema-erfassen/SKILL.md): keine Programme lesen, keine Werte, keine Zuordnungen, keine inhaltlichen Rückfragen.

Das Land zählt im Spiel erst, wenn alle Parteien erfasst sind (`daten/README.md` → „Neue Wahlperiode“). Zwischenstände dürfen deshalb gemergt werden.

**Immer zuerst:**

```bash
npm run -s wahl:stand '--' <Land>
```

Die Ausgabe nennt Programme, erfasste Themen, Sperren und den **nächsten Schritt**. Genau diesen einen Schritt erledigen (Erfassung: einen Block), committen, melden, was als Nächstes kommt, und stoppen: „Weiter mit `/clear`, dann `/wahl-aktualisieren <Land>`“. Kein eigener Merkzettel.

**Nicht mit diesem Skill:**
- **Bundestagswahl:** Es gibt nur einen Programmplatz je Partei. Abbrechen und auf `daten/README.md` → „Neue Wahlperiode“ verweisen.
- **Land, das schon im Katalog ist** (neue Wahl): geht nur in einem eigenen Zweig, der erst nach der Wahl und vollständig gemergt wird – `letzte_wahl` auf den neuen Wahltag setzen, neue Einträge neben die alten. Auf `main` pausierte das Land sonst für alle Parteien. Vorher nachfragen.

## 1. Programme

Land unbekannt: unter `laender` in `daten/parteien.json` eintragen (`id`, `name`, `letzte_wahl` = Wahltag, auch wenn er noch bevorsteht). Den Wahltag mit einer amtlichen Quelle belegen (Landesregierung, Landeswahlleitung, Bundeswahlleiterin).

Für **alle sieben Parteien dieselben Regeln** – je Partei die Seite des Landesverbands öffnen (Übersichtsseite, nicht das Programm lesen):

- Nur die **beschlossene Langfassung** als PDF von der Seite der Partei. Kein Entwurf, Leitantrag, Kurzprogramm, keine Leichte Sprache, keine Kopie von Dritten.
- `stand` = Tag des Beschlusses, belegt durch das Programm oder eine Meldung der Partei. Nicht zu finden: nachfragen, nicht schätzen.
- `kein_programm` nur, wenn es feststeht: nicht zugelassen oder nicht angetreten (Landeswahlausschuss) oder am Wahltag kein Programm veröffentlicht. **„Noch nicht beschlossen“ ist kein `kein_programm`** – die Partei bleibt offen.
- Nur als Webseite oder nicht erreichbar: die Betreiberin nach einer PDF-Kopie fragen, keine eigene Fassung herstellen.

Einträge unter `landesprogramme` (Format: `daten/README.md` → „`parteien.json`“), dann je Programm `npm run -s programm:sichern '--' <url>` (lokale Kopie: `'--datei' <pfad>`) und `npm run -s daten:pruefen`. Commit „<Land>: Landesprogramme zur Wahl <Datum>“; im Pull Request eine Tabelle: Partei, Link, Beschluss, Beleg bzw. Grund für `kein_programm`.

Fehlt noch eine Partei, hier **stoppen** und nennen, welche. Erfasst wird erst, wenn alle feststehen: So gelten für alle dieselben Suchbegriffe, dasselbe Modell und eine gemeinsame Bewertung ohne Parteinamen.

Wird ein Programm nach dem Erfassen geändert (Prüfsumme passt nicht mehr): melden, nicht still ersetzen.

## 2. Gesperrte Themen

`Freigabe fehlt` oder `Leitfaden fehlt/unvollständig`: nach `/thema-erfassen`, Schritt 1, unter Phase-A-Sperre ergänzen. Regeln und Suchbegriffe schreibt ein Agent `ursachen-recherche` je Thema, nicht die Koordination; Urteil nach dem Prüfmuster ([README](../README.md)). Vor einer neuen Freigabe die Quellen der Ursachen erneut öffnen; trägt eine nicht mehr, der Betreiberin vorlegen. Eigener Commit, **bevor** Aufträge entstehen.

Bereite Themen warten nicht auf gesperrte. Fertig ist das Land aber erst, wenn auch diese erfasst sind.

## 3. Zurückgestellte Nacherfassung

Steht in `daten/README.md` → „Neue Wahlperiode“ unter „Zurückgestellt“ etwas, kommt es **vor** dem ersten Erfassungsblock – dann kennt die Bewertung des neuen Landes die dabei gefundenen Lösungswege schon, und das neue Land wird nicht doppelt durchsucht.

Vorher den Aufwand nennen (Themen × erfasste Programme × rund 75.000 Tokens) und **einmal** nachfragen: jetzt, nur ein Teil oder weiter zurückstellen.

```bash
npm run -s wahl:nacherfassung '--' <Themen-IDs>
```

Legt je Thema einen Nachtrag über alle Suchrichtungen an. Danach `/thema-erfassen`, Schritte 1–6, mit diesen Arbeitsdateien, höchstens drei Themen je Block, ohne `--land` und `--bund` (alle schon erfassten Programme aller Parteien; das neue Land wird übersprungen). Vorhandenes bleibt, neue Fundstellen kommen dazu. Erledigte Themen unter „Zurückgestellt“ streichen.

## 4. Themen erfassen

Den von `wahl:stand` genannten Block nach [`/thema-erfassen`](../thema-erfassen/SKILL.md) erfassen, Schritte 1–6, mit `'--land' <Land>` bei `vorab` und `auftraege` und mit `'--sammel'` (ein Agent liest das Programm einmal für alle Themen des Blocks). Liegt von früher ein Ordner `.cache/entwurf/<ID>/` vor, umbenennen.

- **`NICHT GELADEN`:** Der Schritt endet trotzdem mit „erledigt“. Hier **nicht** mit den übrigen weiterarbeiten wie in `/thema-erfassen`: erst das Programm beschaffen (`'--lokal' <ordner>`), sonst zählt das Thema für keine Partei und die Bewertung liefe zweimal.
- **Erster Block misst:** Tokens der Erfassungs-Agenten (`subagent_tokens`) je Programm und Thema in den Pull Request. Liegt der Wert über 75.000 (Einzelaufträge, `docs/token-verbrauch-erfassung.md`), die übrigen Blöcke ohne `--sammel` oder mit kleinerem `--block`. Das Modell nie innerhalb eines Landes wechseln.
- Neue Ursachen oder Suchbegriffe, die erst beim Lesen auffallen, ändern nichts am laufenden Land; im Pull Request notieren.

Commit je Block; ein Pull Request je Land, nach jedem Block ergänzt.

## 5. Abschluss

`wahl:stand` meldet „fertig“:

1. `npm run -s daten:pruefen` meldet für das Land kein „zählt noch nicht“; die Ausgabe von `npm run -s daten:bestand` in `daten/README.md` → „Aktueller Bestand“ übernehmen.
2. Bilanz im Pull Request: je Partei Zahl der Maßnahmen, „keine Maßnahme“ und verworfene Fundstellen über alle Blöcke (aus `pr-daten.md`). Weicht eine Partei bei den verworfenen deutlich ab, als offenen Punkt nennen – nicht nachbessern.
3. Das Land in den Aufzählungen ergänzen (`CLAUDE.md`, „Parteien & Datenbestand“).

**Am Wahltag** ist nichts umzustellen, `letzte_wahl` steht schon. Danach einmal prüfen, ob eine Partei doch nicht zugelassen war, und den Eintrag dann berichtigen.
