# Plan: Neuausrichtung Politik-Duell (#161–#167)

Stand: 16. 12. 2026 · Status: umgesetzt (PR 1–7 für [#161](https://github.com/politik-duell/politik-duell/issues/161)–[#167](https://github.com/politik-duell/politik-duell/issues/167); aktuelle Regeln in [`docs/konzept.md`](konzept.md) und [`docs/methode.md`](methode.md), Bestandszahlen in [`daten/README.md`](../daten/README.md#aktueller-bestand)).

> **Nachtrag 21. 12. 2026 – Punkte wieder eingeführt:** Nach einer Testrunde hat die Betreiberin die punktefreien Teile zurückgenommen. Ohne Punkte war nicht erkennbar, wer gewonnen hat und welcher Weg umsetzbar ist. **Zurückgenommen:** „Keine Punkte, Balken, Rundensieger“ und die eigene Einschätzung (PR 2, #162) – es gelten wieder Punkte je Ursache, Rundensieger mit 10-%-Gleichauf, „beste Lösung aller Parteien“ und ein Gesamtsieger (bei offener Dauer: gewonnene Runden). Der Hauptweg ist der Weg mit den meisten Punkten. **Beibehalten:** Einzelduelle mit offener Dauer, Blind-Duell (jetzt mit Tipps: erst raten, wer dahintersteckt, dann Parteien und Punkte; je richtiger Tipp ein Punkt), kompakte Karten mit Details auf Wunsch, faire Bündelung und Zufallslos bei Gleichstand, aktualisierte Doku und Startseite („Entdecken. Vergleichen. Hinterfragen.“). Aktuelle Regeln: [`docs/methode.md`](methode.md).

Dieser Plan fasst die Entscheidungen für die sieben Issues ([#161](https://github.com/politik-duell/politik-duell/issues/161)–[#167](https://github.com/politik-duell/politik-duell/issues/167)) zusammen und gliedert die Umsetzung in sieben aufeinander aufbauende Einzel-PRs.

## Kernprinzipien über alle 7 PRs hinweg

- **Zwei-Personen-Spiel an einem Gerät bleibt erhalten**, aber ohne Pflicht zu fünf Runden: Jedes einzelne Anliegen (Problem, Forderung oder Haltung) ergibt bereits ein vollständiges Duell mit direktem Abschluss.
- **Keine Punkte, Balken, Ranglisten, Rundensieger oder 10-%-Gleichstände in der Oberfläche** oder beim Teilen. Die bestehenden Berechnungen in [`supabase/functions/_shared/bewertung.ts`](../supabase/functions/_shared/bewertung.ts) bleiben ausschließlich intern für Analyse und Qualitätssicherung erhalten und beeinflussen weder Auswahl noch Reihenfolge der Lösungswege.

## Abhängigkeiten & PR-Reihenfolge

```mermaid
flowchart TD
  PR1["PR 1: #164 Faire Auswahl der Lösungswege & Pilot Miete"] --> PR2["PR 2: #162 Eigene Einschätzung statt Punkte & Sieger"]
  PR2 --> PR3["PR 3: #161 Einzelduelle & offene Dauer statt 5-Runden-Pflicht"]
  PR1 --> PR4["PR 4: #163 Kompakte Karten & qualitative Fachdetails"]
  PR2 --> PR4
  PR3 --> PR5["PR 5: #165 Blind-Duell als zweiter Spielmodus"]
  PR4 --> PR5
  PR5 --> PR6["PR 6: #166 Startseite & Spieltexte umstellen"]
  PR6 --> PR7["PR 7: #167 Dokumentation & reproduzierbare Bestandszahlen"]
```

---

## Die 7 Arbeitspakete im Detail

### PR 1 — Issue #164: Vorhandene Instrumente für eine faire Auswahl der Lösungswege nutzen

**Festgelegte Designentscheidungen:**
- **Bündelung über `instrument` beibehalten:** Maßnahmen mit identischer Bewertung nutzen weiterhin das bestehende Feld `instrument` im Katalog ([`src/data/katalog.ts`](../src/data/katalog.ts)); Maßnahmen mit abweichender Ausgestaltung oder anderer Zuständigkeitsebene (Bund vs. Land) bleiben eigenständige Einzelmaßnahmen mit eigener Bewertung.
- **Pilotprüfung an „Miete“:** In [`daten/themen/02-miete.json`](../daten/themen/02-miete.json) systematisch prüfen, ob noch echt identische Einzelmaßnahmen einem gemeinsamen `instrument` zugeordnet werden sollten und wo Unterschiede in Ausgestaltung/Zuständigkeit eine getrennte Darstellung erfordern; daraus Aufwandsschätzung für die übrigen 44 Themen ableiten.
- **Punktefreie Auswahlregel:**
  1. Filterung nach bestätigtem Thema, bestätigten Ursachen und Zuständigkeitsebene (gewähltes Bundesland bei `ebene: "land"`, sonst Bund).
  2. Primäre Sortierung ausschließlich nach **Anzahl der abgedeckten bestätigten Ursachen** (fachliche Passung zum geschilderten Anliegen, ohne Rückgriff auf `wirksamkeit` oder `umsetzbarkeit`).
  3. **Tie-Breaker bei Gleichstand:** Faire Zufallsauswahl je Duell über einen injizierbaren Zufallsgenerator/Seed (100 % deterministisch in Unit-Tests).
  4. Alle übrigen passenden Wege bleiben unter „Weitere passende Vorschläge“ erreichbar; gemeinsame Wege (`instrument`) machen Gemeinsamkeiten sichtbar und erhalten zugleich parteispezifische Beschreibungen und Belege.

**Betroffene Dateien & Tests:**
- Neu: Auswahlmodul `src/logic/auswahl.ts` + `src/logic/auswahl.test.ts` (Tests für identische Wege, Einzelmaßnahmen, unvollständige Abdeckung, Bund/Land-Zuständigkeit und Punkt-Unabhängigkeit).
- Pilot-Abgleich & Kurznotiz zu [`daten/themen/02-miete.json`](../daten/themen/02-miete.json).

---

### PR 2 — Issue #162: Punkte und automatische Sieger durch die eigene Einschätzung ersetzen

**Festgelegte Designentscheidungen:**
- **Oberfläche komplett punkte- und siegerfrei:** In Vergleich/Auflösung ([`src/components/Aufloesung.tsx`](../src/components/Aufloesung.tsx)), Kopfleiste ([`src/components/Punktestand.tsx`](../src/components/Punktestand.tsx)), Zusammenfassung ([`src/components/Ende.tsx`](../src/components/Ende.tsx)) und Teilen-Text ([`src/spiel.ts`](../src/spiel.ts)) entfallen sämtliche Punktzahlen, Halbbalken, Siegerkreuze, „gewonnene Runden“-Zähler und 10-%-Gleichstands-Meldungen.
- **Ablauf im Parteien-Duell:** Da die Parteien vorab in [`src/components/Setup.tsx`](../src/components/Setup.tsx) gewählt wurden, zeigt die Auflösung nach der Ursachenbestätigung sofort offen die Lösungswege und Einwertungen beider Parteien. Direkt darunter können **Spieler:in A und Spieler:in B unabhängig ihre eigene Einschätzung** abgeben (*Weg 1 / Weg 2 / Beide überzeugen / Keiner überzeugt / Unsicher* – die erste Wahl bleibt verdeckt, bis die zweite Person gewählt hat), **ohne** das Weitergehen („Neues Thema“ / „Beenden“) zu blockieren.
- **Ersatz für „Beste Lösung aller Parteien“:** Wird ersetzt durch ein wertungsfreies Aufklapp-Feld **„Weitere Lösungswege / Andere Parteien“** (in fester Katalog-Reihenfolge bzw. nach Instrument gebündelt, ohne Punkte oder Rangfolge).
- **Fehlende Daten & Karten:** Haltungs- und Forderungskarten bleiben erhalten; fehlende Erfassung oder fehlendes Landesprogramm wird transparent erklärt, ohne einer Partei als Niederlage ausgelegt zu werden.

**Betroffene Dateien & Tests:**
- [`src/spiel.ts`](../src/spiel.ts), [`src/components/Aufloesung.tsx`](../src/components/Aufloesung.tsx), [`src/components/Ende.tsx`](../src/components/Ende.tsx), [`src/components/Punktestand.tsx`](../src/components/Punktestand.tsx), neue Komponente für die Zwei-Personen-Einschätzung.
- Invarianz-Tests: Eine Änderung interner `wirksamkeit`-/`umsetzbarkeit`-Werte verändert weder Vorauswahl noch Reihenfolge oder Empfehlungen.

---

### PR 3 — Issue #161: Einzelduelle ermöglichen und die feste Fünf-Runden-Partie ablösen

**Festgelegte Designentscheidungen:**
- **Jedes Anliegen ein vollständiges Duell:** `RUNDEN_GESAMT = 5` entfällt. Nach jedem einzelnen Anliegen ist die Auflösung und von dort sowohl **„Neues Thema“** als auch **„Beenden“** (Abschluss/Zusammenfassung) gleichwertig erreichbar – auch nach einem einzigen Thema oder nach mehr als fünf Themen.
- **Forderungen & Haltungen mit direktem Abschluss:** Die KI-Rückfrage nach dem konkreten Alltagsproblem dahinter bleibt in [`src/components/Runde.tsx`](../src/components/Runde.tsx) der Hauptweg. Sobald jedoch eine bekannte Forderung (`instrument_id`) oder Haltung (`haltung_id`) erkannt wurde, erscheint direkt daneben ein sekundärer Knopf **„Direkt diese Forderung/Haltung anschauen“**, der unmittelbar in die passende Auflösung führt (ebenso wenn nach Rückfrage kein Alltagsproblem genannt wird).
- **Zustand beim Weiterspielen vs. Beenden:**
  - „Neues Thema“ behält Spielmodus, gewählte Parteien und Bundesland bei.
  - „Beenden“ führt in die Zusammenfassung der bisherigen Themen/Einschätzungen; ein Neustart bzw. Rückweg zur Startseite setzt alle Eingaben und Entscheidungen vollständig zurück.
- **Kopfleiste ohne Rundenziel:** Zeigt Modus, ggf. Parteien und die laufende Themennummer ohne „von 5“ und ohne Punktestand.

**Betroffene Dateien & Tests:**
- [`src/App.tsx`](../src/App.tsx), [`src/spiel.ts`](../src/spiel.ts), [`src/components/Runde.tsx`](../src/components/Runde.tsx), [`src/components/Aufloesung.tsx`](../src/components/Aufloesung.tsx), [`src/components/Ende.tsx`](../src/components/Ende.tsx), [`src/components/Punktestand.tsx`](../src/components/Punktestand.tsx) + Tests für Einzelduell, freiwilliges Weiterspielen (> 5 Themen), Forderungs-/Haltungs-Abschluss und fehlende Daten.

---

### PR 4 — Issue #163: Lösungswege kompakt zeigen und fachliche Details auf Wunsch öffnen

**Festgelegte Designentscheidungen:**
- **Mobile-First-Kompaktansicht:** Pro Seite steht zunächst nur eine gut lesbare Kurzbeschreibung (`instrument.name` bzw. `massnahme.beschreibung`), sodass zwei Vorschläge auf dem Smartphone sofort nebeneinander/untereinander vergleichbar sind. Weitere passende Vorschläge derselben Seite lassen sich separat aufklappen.
- **Rein sprachliche qualitative Einschätzungen (auf Wunsch aufklappbar):** Getrennte Ausweisung ohne Ziffern (`0–3`), Multiplikationsformel oder Balken, exakt entlang der Begriffe aus [`docs/methode.md`](methode.md):
  - *Wirksamkeit:* `hilft nicht` · `hilft kaum` · `hilft spürbar` · `hilft stark` (bzw. *keine Einschätzung vorliegend*).
  - *Umsetzbarkeit:* `derzeit nicht umsetzbar` · `nur mit großen Hürden` · `umsetzbar mit Aufwand` · `in einer Wahlperiode realistisch` (bzw. *keine Einschätzung vorliegend*).
- **Gestufte Fachdetails & Vorbereitung auf Blindmodus:**
  - *Sachliche Einordnung zum Weg* (qualitative Wirksamkeit & Umsetzbarkeit, Begründung, Forschungsstand/Evidenz, unabhängige Studie, Folgen/Grenzen über das Thema hinaus): jederzeit aufklappbar – im Blind-Duell bereits **vor** der Entscheidung.
  - *Parteibezogene Belege* (wörtliches Programmzitat, Link auf Programmseite, parteispezifische Abweichung, „Fehler melden“ mit Maßnahmenbezug): im Parteien-Duell sofort aufklappbar, im Blind-Duell strikt erst **nach** der Auflösung.
- **Prüfstatus ehrlich kennzeichnen:** Bestehende Hinweise wie `KI-Entwurf` ([`src/components/belege.tsx`](../src/components/belege.tsx)) beibehalten und klar zwischen **Quellenprüfung** (Zitat & Programmseite geprüft) und **fachlicher Bewertung** (KI-Entwurf vs. menschlich geprüft) unterscheiden.

**Betroffene Dateien & Tests:**
- Neue wiederverwendbare Kartenkomponente `src/components/LoesungswegKarte.tsx`, Anpassung von [`src/components/Aufloesung.tsx`](../src/components/Aufloesung.tsx), [`src/components/belege.tsx`](../src/components/belege.tsx) und [`src/index.css`](../src/index.css) + Tests für lange Texte, Tastaturbedienung (`<details>`/Buttons/Fokus) und fehlende Einschätzungen.

---

### PR 5 — Issue #165: Blind-Duell als zweiten Modus neben dem Parteien-Duell anbieten

**Festgelegte Designentscheidungen:**
- **Direkte Moduswahl auf der Startseite ([`src/components/Start.tsx`](../src/components/Start.tsx)):**
  - **„Parteien-Duell“** → führt wie bisher über [`src/components/Setup.tsx`](../src/components/Setup.tsx) (Parteiwahl + optionales Bundesland) ins Spiel.
  - **„Blind-Duell“** → springt **ohne Parteiwahl direkt in das Statement-Feld** ([`src/components/Runde.tsx`](../src/components/Runde.tsx)), mit einem dezenten optionalen Bundesland-Wähler für Landesthemen.
- **Ablauf im Blind-Duell bei Problemen / Forderungen:**
  1. Statement eingeben & Ursachen bestätigen.
  2. Zwei passende, unterschiedliche Lösungswege aus dem gesamten Parteienkatalog werden nach der fairen Regel aus #164 als **Weg A** und **Weg B** gezogen. *(Liegt im Katalog insgesamt nur **ein** passender Weg vor, wird dieser transparent einzeln gezeigt, ohne künstlichen Gegensatz.)*
  3. **Strikte Leak-Freiheit vor der Auflösung:** Keine Parteinamen, keine Parteifarben (`parteiStil`), keine Logos, keine Programmlinks/Zitate und keine verräterischen `aria-label`- oder `title`-Attribute; aufklappbar sind vorab nur die neutralen Fachdetails aus #163.
  4. **Verdeckte Zwei-Personen-Entscheidung am selben Gerät:** Person A wählt (*Weg A / Weg B / Beide / Keiner / Unsicher*) → Auswahl wird sofort verdeckt → Person B wählt unabhängig.
  5. **Auflösung:** Zeigt beide Entscheidungen nebeneinander sowie **alle belegten Parteien** hinter Weg A und Weg B (inkl. etwaiger Ausgestaltungsunterschiede, Programmzitate und Quellenlinks) plus Zugriff auf weitere Lösungswege aus dem Katalog.
- **Ablauf im Blind-Duell bei reinen Haltungen:**
  - Vor der Auflösung erscheint die kuratierte Streitfrage aus `daten/haltungen/` mit den **parteineutralen Argumenten („Ja“ vs. „Nein“ aus `zielkonflikte`)** und deren Fachquellen.
  - Beide Personen stimmen nacheinander verdeckt ab (*Ja / Nein / Beides nachvollziehbar / Unsicher*).
  - Die Auflösung deckt alle Parteipositionen (*Ja / Teils / Nein / Keine Aussage*) samt Programmzitaten auf und bietet verwandte Alltagsthemen zum Weitergehen an.

**Technischer Hinweis zur Edge Function `analyse`:**
In [`supabase/functions/_shared/ki.ts`](../supabase/functions/_shared/ki.ts) verlangt `pruefeAnfrage` aktuell noch zwei unterschiedliche `parteien`-IDs im Request-Body, obwohl `analyse` sie für die Einordnung gar nicht nutzt. `parteien` wird im Schema optional gemacht, und das Frontend sendet bis zum nächsten Edge-Function-Deploy einen neutralen Fallback mit, sodass das Blind-Duell auch gegen eine noch nicht neu ausgerollte Edge Function sofort fehlerfrei funktioniert.

---

### PR 6 — Issue #166: Startseite und Spieltexte auf „Entdecken. Vergleichen. Hinterfragen.“ umstellen

**Festgelegte Designentscheidungen:**
- **Dreizeiliger Einstieg auf [`src/components/Start.tsx`](../src/components/Start.tsx)** (mobil sauber umbrechend und gut lesbar):
  - `Politik-Duell`
  - `Entdecken. Vergleichen. Hinterfragen.`
  - `Welcher Weg überzeugt dich?`
- **Beide Modi in je einem kurzen Satz erklären** und die freie Dauer („ein Thema oder so viele ihr wollt“) direkt deutlich machen.
- **Vollständiger Text- und Metadaten-Sweep:** Alle Reste von *„Versprechen kann jeder.“*, „fünf Runden“ und „Punktesieg / Gewinnt, wessen Partei…“ in Hilfetexten, Teilen-Text ([`src/spiel.ts`](../src/spiel.ts)), [`index.html`](../index.html), [`public/manifest.webmanifest`](../public/manifest.webmanifest), Methodenseite ([`src/rechtliches/Methode.tsx`](../src/rechtliches/Methode.tsx)) und Partnerunterlagen (`public/partner/`) bereinigen.

---

### PR 7 — Issue #167: Veraltete Dokumentation und Bestandszahlen aktualisieren

**Festgelegte Designentscheidungen:**
- **Reproduzierbares Bestands-Skript (`npm run daten:bestand`):** Neues Skript `scripts/bestand.ts`, das aus `daten/` reproduzierbar Themen, Ursachen, Instrumente, Einzelmaßnahmen und Haltungen auswertet und **Abdeckung sowie Prüfstatus getrennt** ausweist (*erfasst* vs. *fachlich geprüft* vs. *öffentlich spielbar* vs. *Testphase/KI-Entwurf*, Bund vs. Länder).
- **Single Source of Truth für Zahlen:** Konkrete Bestandszahlen mit Datumsstand werden nur noch zentral an **einer** Stelle in [`daten/README.md`](../daten/README.md) geführt (ohne harten CI-Zwang bei jedem Daten-PR); [`README.md`](../README.md), [`docs/konzept.md`](konzept.md), [`docs/methode.md`](methode.md), [`docs/datenmodell.md`](datenmodell.md) und [`CLAUDE.md`](../CLAUDE.md) verweisen darauf sowie auf `#/themen`.
- **Konzept- & Methoden-Abgleich:**
  - Verfügbare Funktionen (Parteien-Duell, Blind-Duell, Einzelduelle, eigene Einschätzung, qualitative Einordnung, neue Leitfrage) klar von geplanten Änderungen trennen.
  - Die interne Punkte-/Bewertungslogik ausdrücklich als **interne Logik für Qualitätssicherung und Analyse** erklären.
  - Überholte historische Planungsdokumente (`docs/plan-*.md`, insbesondere [`docs/plan-duell-regeln.md`](plan-duell-regeln.md)) mit Hinweis auf die aktuellen Regeln kennzeichnen.
  - Platzhalter, veraltete Beispiele, Partnerunterlagen und Links prüfen (fehlende Kontaktangaben niemals erfinden).

---

## Qualitätssicherung je PR

Vor jedem einzelnen PR werden ausgeführt:
1. `npm run typen` (TypeScript über App, Node und Skripte)
2. `npm run lint` (`oxlint`)
3. `npm run daten:pruefen` (Katalog-Integrität)
4. `npm test -- --reporter=dot` (alle bestehenden + neuen Vitest-Tests)
5. `npm run build` (Produktions-Build)
