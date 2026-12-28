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
- [ ] 4 Neue Themen
- [ ] 5 Neue Haltungen und Forderungen – Block 1 erledigt (Haltungen 38–52, 27. 12. 2026)
- [ ] 6 Nachmessen

### Trefferquote

| Datum | Eingaben mit Ergebnis | nach Häufigkeit gewichtet | Probleme | Forderungen | Haltungen |
| --- | --- | --- | --- | --- | --- |
| 27. 12. 2026 (Ausgang) | 137 von 311 (44 %) | 52 % | 41 % | 70 % | 38 % |
| 27. 12. 2026 (Haltungen 17, 22, 23, 36, 38–52) | 156 von 311 (50 %) | 57 % | 41 % | 70 % | 80 % |
| 28. 12. 2026 (Themen 47–59, 61, 62) | 233 von 311 (75 %) | 80 % | 73 % | 78 % | 80 % |
| 28. 12. 2026 (Themen 47–66) | 258 von 311 (83 %) | 86 % | 85 % | 78 % | 80 % |

**Grenzen der Messung:** Eingaben, Häufigkeit (1–3) und Zuordnung stammen von der KI (`docs/abdeckung/eingaben.json`); der Katalog war ihr beim Schreiben in Umrissen schon bekannt. Ob die Spiel-KI jede Eingabe wirklich so zuordnet, zeigt erst die Stichprobe mit `ki:testset`.

### Lückenliste (Häufigkeit in Klammern)

- **Neue Themen:** Familie (10) · Verbraucherschutz (8) · Lärm und Luft (6) · Post und Bank (6) · Tiere und Landwirtschaft (6) · Natur und Wasser (5) · Demokratie und Medien (5) · Selbstständige (4) · Ganztag (4) · Müll (4) · Wohnungslosigkeit (3) · Überschuldung (3) · Geburtshilfe (3) · Datenschutz (3) · Justiz (2)
- **Fehlende Ursachen in vorhandenen Themen:** Thema 2 (12) · Thema 5 (10) · Thema 1 (7) · Thema 4 (7) · Thema 26 (6) · Thema 7 (6) · Thema 40 (5) · Thema 15 (5) · Thema 42 (4) · Thema 38 (4) · Thema 6 (4) · Thema 46 (3) · Thema 41 (3) · Thema 11 (2) · Thema 28 (2) · Thema 10 (2) · Thema 14 (2) · Thema 12 (2) · Thema 3 (2) · Thema 30 (2) · Thema 9 (2) · Thema 21 (2) · Thema 24 (2) · Thema 37 (2) · Thema 39 (1) · Thema 20 (1) · Thema 31 (1) · Thema 25 (1) · Thema 43 (1) · Thema 32 (1) · Thema 29 (1)
- **Fehlende Haltungen:** Böllerverbot (2) · Organspende als Problem geschildert (1) · Klimaziele (1) · Staat und Wirtschaft (1) · China (1) · Grundeinkommen (1) · Sonntagsöffnung (1) · Kopftuch (1) · Atomwaffen (1) · Gemeinsames-Lernen (1) · Chatkontrolle (1)
- **Forderungen ohne Lösungsweg:** Thema 8 (3) · Thema 2 (2) · Thema 6 (2) · Demokratie und Medien (2) · Thema 33 (1) · Thema 40 (1) · Thema 30 (1) · Tiere und Landwirtschaft (1) · Müll (1)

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
