# Plan: Abdeckung – möglichst jede Eingabe führt zu einem Ergebnis

## Anlass

Das Spiel geht in der Beta an Tester und Early Adopter. Sie sollen zu Problemen, Forderungen und Haltungen ein relevantes, neutrales Ergebnis bekommen statt „noch keine Daten“. Der Katalog bleibt dabei KI-Entwurf mit Hinweis; menschliche Prüfungen sind jetzt nicht Teil der Arbeit.

**Ziel:** Mindestens 9 von 10 typischen Eingaben führen zu einer Wertung oder Karte. (Eingaben der Art `grenze` zählen nicht mit.)

**Ausgangslage (27. 12. 2026):** 46 Themen, 196 Ursachen, für alle sieben Bundesprogramme erfasst; die 29 Landesthemen auch für BE, MV, ST. 27 von 37 Haltungen haben Positionen aller Parteien. Lücken liegen nicht in der Erfassung, sondern in fehlenden Themen, Ursachen und Haltungen. Die Testfälle in `scripts/ki-testset/` zeigen sie kaum: `varianten.json` ist aus dem Katalog abgeleitet.

**Entscheidungen der Betreiberin (27. 12. 2026):**
- Nachträgliche Ursachen: in der Beta genügt die KI-Freigabe; menschliche Freigabe vor dem regulären Betrieb.
- Haltungskarte in der Beta schon ab 2 erkennbaren Positionen, mit Hinweis auf die übrigen Programme.
- Kein passendes Thema: 2–3 verwandte Themen zum Antippen, nichts vorausgewählt.

## Stand

- [x] 0 Plan im Repository (27. 12. 2026)
- [x] 1 Lücken messen – Abgleich von Hand; Stichprobe mit der Spiel-KI steht aus (Freigabe nötig)
- [x] 2 Spiel: Rest besser auffangen (verwandte Themen, Haltungen 17, 22, 23, 36) – Deploy der Edge Function und Seed stehen aus (Freigabe nötig)
- [ ] 3 Löcher in vorhandenen Themen
- [ ] 4 Neue Themen – Themen 47–81 in allen Programmen erfasst (31. 12. 2026); Folgen über das Thema hinaus offen (`/nebenwirkungen-erfassen`)
- [ ] 5 Neue Haltungen und Forderungen – Block 1 (Haltungen 38–52) und Block 2 (53–62, ohne 57) erledigt; Forderungen nachgetragen (28. 12. 2026)
- [ ] 6 Nachmessen – Messliste und vier frische Proben; Ziel bei frischen Eingaben noch nicht erreicht

### Trefferquote

| Datum | Eingaben mit Ergebnis | nach Häufigkeit gewichtet | Probleme | Forderungen | Haltungen |
| --- | --- | --- | --- | --- | --- |
| 27. 12. 2026 (Ausgang) | 137 von 311 (44 %) | 52 % | 41 % | 70 % | 38 % |
| 27. 12. 2026 (Haltungen 17, 22, 23, 36, 38–52) | 156 von 311 (50 %) | 57 % | 41 % | 70 % | 80 % |
| 28. 12. 2026 (Themen 47–59, 61, 62) | 233 von 311 (75 %) | 80 % | 73 % | 78 % | 80 % |
| 28. 12. 2026 (Themen 47–66) | 258 von 311 (83 %) | 86 % | 85 % | 78 % | 80 % |
| 28. 12. 2026 (Themen 47–70) | 276 von 311 (89 %) | 91 % | 92 % | 78 % | 80 % |
| 28. 12. 2026 (Haltungen 53–62) | 285 von 311 (92 %) | 93 % | 92 % | 80 % | 98 % |
| 28. 12. 2026 (Forderungen nachgetragen) | 286 von 311 (92 %) | 93 % | 92 % | 82 % | 98 % |
| 28. 12. 2026 (Themen 71–73) | 290 von 311 (93 %) | 94 % | 94 % | 82 % | 98 % |
| 31. 12. 2026 (Themen 74–77) | 292 von 311 (94 %) | 95 % | 95 % | 82 % | 98 % |
| 31. 12. 2026 (Themen 78–81) | 293 von 311 (94 %) | 95 % | 96 % | 82 % | 98 % |

**Frische Probe (28. 12. 2026):** 25 von 30 neu geschriebenen Eingaben mit Ergebnis (83 %, `docs/abdeckung/frisch-2026-12-28.json`). Die Messliste überschätzt die Abdeckung also vermutlich, weil der Katalog an ihr entlang gewachsen ist; 30 Eingaben sind aber wenig. Ohne Ergebnis: Kündigung nach der Elternzeit, kein Ausbildungsplatz, Versicherung zahlt nicht, Sprachhürden im Amt, Spritpreisdeckel.

**Zweite frische Probe (28. 12. 2026, nach den Themen 71–73):** 33 von 40 Eingaben mit Ergebnis (83 %; Probleme 22 von 28, Forderungen 6 von 7, Haltungen 5 von 5; `docs/abdeckung/frisch-2026-12-28-b.json`), gespeichert vor dem Abgleich. Ohne Ergebnis: Strafe wegen vergessenem Ticket, Schulden nach dem Studium, Lärm durch Nachbarn, Belastung von Soldatenfamilien, zunehmende Allergien, lange Wartezeit auf Handwerker, Hundeführerschein. **Maßgeblich für das Ziel „9 von 10“ sind die frischen Proben (zusammen 58 von 70, 83 %), nicht die Messliste.**

**Dritte frische Probe (31. 12. 2026, nach den Themen 74–77):** 35 von 40 Eingaben mit Ergebnis (88 %, `docs/abdeckung/frisch-2026-12-31.json`), gespeichert vor dem Abgleich. **Die Zahl ist zu günstig:** 22 der 40 Eingaben nennen ein Anliegen, das schon in der Messliste oder einer früheren Probe steht (`wiederholt`), eine davon wortgleich. Von den 18 wirklich neuen haben 15 ein Ergebnis (83 %, sehr kleine Zahl). Ohne Ergebnis: kein Wohnheimplatz, volle Tierheime, Spritpreisdeckel, Deutsch lernen als Pflicht, Adoption durch gleichgeschlechtliche Paare. **Folge:** Selbst geschriebene Proben sind erschöpft; die nächste Probe braucht eine unabhängige Quelle für die Anliegen.

**Vierte Probe, unabhängige Themenquelle (31. 12. 2026):** 23 von 40 Anliegen mit Ergebnis (58 %, `docs/abdeckung/petitionen-2026-12-31.json`), gezogen per Zufall aus Titeln öffentlicher Petitionen, gespeichert vor dem Abgleich. Petitionen sind örtlicher und spezieller als typische Eingaben, die Zahl ist also eher eine Untergrenze. Bei 8 der 17 Fehlstellen gibt es ein verwandtes Thema, aber keine passende Ursache. Die übrigen: Handys im Bundestag, ausländischer Führerschein, neue Gaskraftwerke, freie Schulen, Roaming außerhalb der EU, Prüfungen im Studium, Kinderkrankentage, Absatzkrise im Weinbau, Vertragsstrafen auf Parkplätzen.

**Themenblock 4 (aus allen vier Proben):** Studium (Platz, Wohnheim, Prüfungen, Schulden) · Kita- und Schulwege, Schließungen, freie Schulen · Strafgebühren (vergessenes Ticket, Parkplatz) · Haustiere und Tierheime.

Erledigt am 31. 12. 2026 als Themen 78–81 mit 381 Maßnahmen. Aus der Petitionsprobe haben damit drei weitere Anliegen ein Ergebnis (Schulbus gestrichen, freie Schule, Kindergarten schließt), zusammen 26 von 40. Das ist keine neue Messung, weil die Themen nach dieser Probe ausgesucht wurden. Weiter ohne Ergebnis: Vertragsstrafe auf dem Supermarktparkplatz (Ursache 8005 vorhanden, aber in keinem Programm eine Maßnahme) und geänderte Prüfungsordnung (kein Beleg). Ebenfalls ohne Maßnahme: vergessenes oder falsches Ticket (8001), feste Bußgelder bei wenig Einkommen (8003), Futterkosten (8102), Haustier in der Mietwohnung (8107). Unüberlegt angeschaffte Hunde und Katzen sind nicht erfasst (keine lesbare unabhängige Quelle).

**Pause (Entscheidung der Betreiberin, 31. 12. 2026):** vorerst keine weiteren Themen und kein Test mit der Spiel-KI. Das Ziel ist bei unabhängigen Eingaben nicht erreicht.

**Grenzen der Messung:** Eingaben, Häufigkeit (1–3) und Zuordnung stammen von der KI (`docs/abdeckung/eingaben.json`); der Katalog war ihr beim Schreiben in Umrissen schon bekannt. Ob die Spiel-KI jede Eingabe wirklich so zuordnet, zeigt erst die Stichprobe mit `ki:testset`.

### Lückenliste (Stand 31. 12. 2026, 18 Eingaben der Messliste ohne Ergebnis)

- **Ursache oder Thema fehlt:** Anmeldung von Solaranlagen (kein ausreichender Beleg) · Belastung durch Krisennachrichten
- **Ursache da, aber in keinem Programm eine Maßnahme:** Paketzustellung · Brieflaufzeiten · Tierarztkosten · abgelehnter Pflegegrad · Videoüberwachung · Balkonkraftwerk zur Miete · Baulärm; außerdem in den Themen 74–76: Versicherung zahlt nicht, Kreditablehnung nach Wirtschaftslage, hellhörige Wohnung, Kündigung im Kleinbetrieb, Klagefrist, Kündigungsschutz als Einstellungsbremse
- **Fehlende Haltungen:** Grundeinkommen (zurückgestellt, nur ein Programm äußert sich) · Organspende (als Problem geschildert)
- **Forderungen ohne gemeinsamen Lösungsweg**, in allen Programmen gesucht (28. 12. 2026): Wohnungskonzerne enteignen (nur ein Programm) · kostenloser Nahverkehr für alle (vier Vorschläge, unterschiedlich bewertet, daher einzeln) · Bahn in staatlicher Hand (einzelne, verschiedene Wege) · Verbot der Massentierhaltung (Bestandsobergrenze passt zu keiner erfassten Ursache) · Social Media ab 16 und Spritpreisdeckel (keine Forderung danach gefunden)
- **Forderung mit nahem Lösungsweg, nicht als Treffer gezählt:** Grenzkontrollen („Asylsuchende an den Binnengrenzen zurückweisen“ und „Dauerhafte Binnengrenzkontrollen und Zurückweisungen ablehnen“)
- **Forderung ohne passende Ursache:** Rauchverbot auf Spielplätzen

## Arbeitspakete (nacheinander, je Paket eigener Zweig und Pull Request)

### 0. Plan ins Repository
- Diesen Plan als `docs/plan-abdeckung.md` ablegen, mit Statusliste zum Abhaken je Paket. Er ist der gemeinsame Merkzettel; am Ende jedes Pakets Stand und Trefferquote eintragen.

### 1. Lücken messen
- Rund 300 typische Eingaben schreiben, **bevor** der Katalog danebenliegt: alle Lebensbereiche, alle politischen Lager, Alltagssprache; Mischung aus Problem, Forderung und Haltung. Keine echten Eingaben von Testern.
- Danach jede Eingabe gegen `npm run -s themen:ueberblick` (mit Ursachen) und die Haltungen abgleichen: *Treffer*, *Thema da, Ursache fehlt*, *Thema fehlt*, *Haltung fehlt*, *Forderung ohne Lösungsweg*, *Grenze*.
- Ergebnis: `docs/abdeckung/eingaben.json` (Messliste, bleibt für alle Messungen gleich) und in `docs/plan-abdeckung.md` Trefferquote und Lückenliste, sortiert nach geschätzter Häufigkeit.
- Stichprobe mit der Spiel-KI über `npm run ki:testset`: höchstens 100 Aufrufe je Lauf, **nur nach Freigabe der Betreiberin** (dasselbe Mistral-Konto wie das Spiel).
- **Halt:** Die Betreiberin wählt anhand der Liste die Reihenfolge für die Pakete 3–5.

### 2. Spiel: Rest besser auffangen
Unabhängig von den Daten, wirkt sofort für alle Tester.
- **Verwandte Themen:** `supabase/functions/_shared/ki.ts` – `thema_kandidaten` auch bei `thema_id: null` (bis zu 3, nur mit erkennbarem Bezug, sonst leer); gegen den Katalog bereinigen und über `typen.ts` ausgeben. In `src/components/Runde.tsx` beim Zweig `UNBEKANNT_ANTWORT` als Knöpfe zeigen; Antippen öffnet die vorhandene Bestätigung (`setAngebot` mit leerer `vorauswahl`). „Thema vorschlagen“ bleibt. Nach „Nichts davon passt“ weiterhin kein Themenwechsel (`docs/plan-zuordnung.md`).
- **Haltungen ab 2:** Schwelle in `scripts/haltung/eintragen.ts` von 3 auf 2; Hinweis „Nur n von 7 Programmen äußern sich dazu“ in `src/components/HaltungsKarte.tsx` (Blind-Duell mitprüfen). Eintragen: 17, 22, 23 und **eine** der doppelten Fragen 6/36 (Vorschlag: 36, positiv gefragt). Zurückgestellt bleiben 3, 28 (unter 2 Positionen) sowie 27, 29, 30 (Zitate tragen die Frage nicht).
- Texte anpassen: `docs/konzept.md`, `docs/methode.md`, `docs/haltungen.md`, `docs/plan-haltungen.md` (B1), Skill `haltung-erfassen`.
- Vor dem Deploy der Edge Function: Freigabe der Betreiberin.

### 3. Löcher in vorhandenen Themen
- `docs/methode.md` → „Nachträgliche Ursachen“: KI-Freigabe in der Beta zulassen. Unverändert: Fachquelle, Recherche ohne Programme, Neusuche in allen Programmen, Kennzeichnung `nachtraeglich`.
- Die Regel „mehr als ein Drittel nachträglich → ganzes Thema neu prüfen“ bleibt. Bei kleinen Themen greift sie schnell (Thema 26: 3 Ursachen, schon 2 neue sind 40 %); dann alle Ursachen des Themas in derselben Recherche mitprüfen oder ein eigenes Thema anlegen.
- `/thema-anlegen` hat dafür keinen Ablauf (nur neue Themen und `--neu`): um „Ursachen ergänzen“ erweitern, mit Agent `ursachen-recherche`, Leitfaden und Suchbegriffen.
- Phase A und Neusuche zusammen ausliefern: Bis dahin gilt die neue Ursache für alle Parteien als „nicht erfasst“.
- Sicher dabei: 26 (Wohnen, digitale Angebote, Teilhabeleistungen) und 43 (KI-Entscheidungen); weitere nach Paket 1.

### 4. Neue Themen
- Blöcke zu 3–4 Themen: `/thema-anlegen <A>; <B>; <C> --erfassen` (Sammelauftrag je Programm, inklusive Folgen). Bei Landesursachen gleich BE, MV und ST mit erfassen.
- Kandidaten aus der groben Stichwortsuche, von Paket 1 zu bestätigen: Müll und Verpackung · Lärm · Natur, Wasser und Luft · Tierhaltung und Lage der Landwirte · Verbraucherärger (Abos, Reparatur, Post, Bankfilialen) · Familie (Elterngeld, Trennung, Unterhalt) · Geburtshilfe · Ganztag · Selbstständigkeit · Weiterbildung · Wohnungslosigkeit · Datenschutz · Lobbyismus und Mitbestimmung.

### 5. Neue Haltungen und Forderungen
- Haltungen in einem Lauf mit höchstens 15 Fragen: `/haltung-anlegen`, dann `/haltung-erfassen`. Kandidaten: Cannabis, Verbrenner-Aus, Rundfunkbeitrag, Wahlalter 16, Volksentscheide, Sterbehilfe, Organspende, Doppelpass, Entwicklungshilfe, Nahost, Geschlechtseintrag, Vorratsdatenspeicherung.
- Forderungen ohne Lösungsweg aus Paket 1 über `/forderung-erfassen`, möglichst im selben Lauf wie Paket 4.

### 6. Nachmessen und wiederholen
- Nach jedem Datenblock die Messliste neu abgleichen. Dazu je Block etwa 30 frische Eingaben, damit wir nicht nur auf die eigene Liste hin arbeiten.
- Neue Themen dürfen alte Zuordnungen nicht verschlechtern: feste Fälle in `scripts/ki-testset/faelle.json` ergänzen, Stichprobe nach Freigabe.
- `npm run vorschlaege`: Themenvorschläge der Tester in die Lückenliste übernehmen (braucht den Service-Schlüssel der Betreiberin).
- Weiter mit 3–5, bis das Ziel erreicht ist.

## Aufwand (nach Messungen im Repository)
- Bundesthema rund 0,6 Mio. Tokens, Haltung rund 0,12 Mio.
- Thema mit Landesursachen: allein die Erfassung rund 2 Mio. (28 statt 7 Programme).
- Dazu kommen je Thema die Folgen (`/nebenwirkungen-erfassen`), hier nicht eingerechnet.

## Nicht Teil dieses Plans
Menschliche Prüfung, weitere Bundesländer, Rollen, die zurückgestellte Nacherfassung der neun Themen (erst zur nächsten Landtagswahl) und der Programmkatalog.

## Prüfung
- **Daten (3–5):** `npm run -s daten:pruefen`, `zitate:pruefen`, `daten:bestand`, `npm run seed`, `npm test -- --reporter=dot`.
- **Code (2):** neue Tests in `supabase/functions/_shared/ki.test.ts` (Kandidaten bei `thema_id: null`, ungültige IDs fallen weg) und für Schwelle und Hinweis der Haltungskarte; `npm run -s typen`, `lint`, `build`.
- **Im Spiel:** `npm run dev`, beide Modi: unbekanntes Problem → verwandtes Thema antippen → Ursachen bestätigen → Wertung; Haltung mit 2 Positionen zeigt den Hinweis; „Nichts davon passt“ bleibt unverändert.
- **Gesamt:** Trefferquote der Messliste vor und nach jedem Block in `docs/plan-abdeckung.md`.
