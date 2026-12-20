# Konzept: Spielablauf, Auswahl, Technik

Stand: 16. 12. 2026 (nach Umsetzung der Neuausrichtung [#161–#167](plan-neuausrichtung.md)). Die Grundprinzipien stehen in [`CLAUDE.md`](../CLAUDE.md) und gehen allem hier vor; das Datenbankschema steht in [`datenmodell.md`](datenmodell.md), Methode und Begründungen in [`methode.md`](methode.md), aktuelle Bestandszahlen zentral in [`daten/README.md`](../daten/README.md#aktueller-bestand) sowie live unter `#/themen`.

## Spielablauf

1. **Startbildschirm (`src/components/Start.tsx`):** Dreizeiliger Einstieg (*Politik-Duell · Entdecken. Vergleichen. Hinterfragen. · Welcher Weg überzeugt dich?*), knappe Erklärung beider Spielmodi und der freien Dauer („ein einzelnes Thema oder so viele ihr wollt“), Datenschutzhinweis mit ausdrücklicher Einwilligung (Art. 9 DSGVO, ab 16) sowie langsam bewegte Wortwolke der vollständig erfassten Themen (keine Eingaben von Spielenden). Direkte Wahl des Spielmodus:
   - **Parteien-Duell:** Weiter über [`src/components/Setup.tsx`](../src/components/Setup.tsx) – Spieler:in A und B wählen je eine Partei (nicht dieselbe) und optional gemeinsam ein Bundesland („Wo spielt ihr?“). Die Rollenwahl ist seit 25. 10. 2026 ausgesetzt (`docs/methode.md` → „Rollen“).
   - **Blind-Duell:** Sprung **ohne Parteiwahl direkt in das Statement-Feld** (`src/components/Runde.tsx`), mit dezentem optionalem Bundesland-Wähler für Landesthemen.
2. **Eingabe (freie Dauer, keine 5-Runden-Pflicht):** Jedes einzelne Anliegen ergibt bereits ein vollständiges Duell mit direktem Abschluss. Die Kopfleiste zeigt Modus, ggf. Parteien und die laufende Themennummer – ohne Rundenziel („von 5“) und ohne Punktestand. Eingabe ausschließlich per Textfeld (Diktieren über die Gerätetastatur; der frühere Push-to-talk-Knopf wurde im Oktober 2026 entfernt).
3. **Einordnung durch die KI (`problem` | `forderung` | `wert` | `grenze`):**
   - `forderung` → Hauptweg bleibt die Nachfrage nach dem konkreten Alltagsproblem dahinter (max. 2 Nachfragen), mit neutraler Wiedergabe der Forderung und – sofern das Thema erkennbar ist – bis zu drei Ursachen zum Antippen (nicht bei Pauschalurteilen über Gruppen). Sobald eine bekannte Forderung (`instrument_id`) erkannt wurde, erscheint direkt daneben ein sekundärer Knopf **„Direkt diese Forderung anschauen“**, der unmittelbar zur **Forderungskarte** (im Blind-Duell zunächst leak-frei) bzw. zum direkten Abschluss führt; ebenso wenn nach Rückfrage kein Alltagsproblem genannt wird.
   - `wert` → respektvoll als persönliche Haltung benennen. Wurde eine bekannte Wertfrage (`haltung_id`, vollständig erfasst für alle sieben Parteien) erkannt, führt ein direkter Knopf unmittelbar zur Haltungsansicht: im **Parteien-Duell** die **Haltungskarte** (Positionen aller sieben Parteien mit aufklappbarem wörtlichem Zitat, Beleg-Link, Zielkonflikten und verwandten Alltagsthemen – ohne Punkte oder Hervorhebung der gewählten Parteien), im **Blind-Duell** zunächst nur die kuratierte Streitfrage mit den **parteineutralen „Ja“- und „Nein“-Argumenten** (`zielkonflikte`) samt Fachquellen, danach verdeckte Abstimmung beider Personen (*Ja / Nein / Beides nachvollziehbar / Unsicher*) und anschließende Aufdeckung aller Parteipositionen.
   - `grenze` → Abwertung einer Gruppe (Menschenwürde, gleiche Rechte), Gewaltaufruf oder Beleidigung: „Darauf geht das Spiel nicht ein. Magst du ein Problem aus deinem Alltag nennen?“ – ohne Belehrung, ohne Wiedergabe, ohne Karte; neues Anliegen möglich. Ein Pauschalurteil über eine Gruppe ist **kein** `grenze`-Fall (dort Nachfrage nach dem Erlebten), im Zweifel Nachfrage (`docs/methode.md` → „Grenze“).
   - Die eigene Eingabe bleibt im laufenden Tab sichtbar, wird aber nicht gespeichert und erscheint nicht im Teilen-Text.
   - `problem` → Zuordnung in zwei Schritten (erst Thema, dann nur dessen Ursachen), dann **Bestätigung** vor jedem Vergleich: Die Ursachen des Themas stehen in der Sprache der Betroffenen zum Antippen, höchstens drei – außer bei einer kuratierten **Symptomgruppe** (`docs/plan-symptome.md`), bei der alle zugehörigen Ursachen vorausgewählt sind und einzeln abgewählt werden können. Passt die nächstliegende Ursache nur teilweise (anderer Geltungsbereich `gilt_fuer`), ist nichts vorausgewählt, und über der Auswahl steht, was abweicht. Ist die KI sicher, sind ihre Ursachen vorausgewählt („So habe ich dich verstanden“ · „Stimmt so“), sonst nichts („Was davon trifft bei dir zu?“; Nachfrage und Eingabefeld erscheinen erst über „Lieber mit eigenen Worten antworten“). Immer dabei: „Nichts davon passt“ (kein Wechsel zu einem anderen Thema). Passt kein Thema: kurze, klar als ungeprüft gekennzeichnete Einschätzung ohne Katalogbelege; man nennt ein anderes Problem oder nutzt „Thema vorschlagen“.
4. **Auflösung & Vergleich (`src/components/Aufloesung.tsx`, `src/components/BlindDuell.tsx`, `src/components/LoesungswegKarte.tsx`):**
   - **Kompakte Karten & gestufte Fachdetails:** Pro Seite steht zunächst nur die gut lesbare Kurzbeschreibung (`instrument.name` bzw. `massnahme.beschreibung`). Auf Wunsch lassen sich zwei Detailbereiche getrennt aufklappen:
     1. *Sachliche Einordnung zum Weg* (rein sprachliche Wirksamkeit und Umsetzbarkeit ohne Ziffern/Balken, Begründung, Forschungsstand/Evidenz, unabhängige Studie, Folgen über das Thema hinaus).
     2. *Parteibezogene Belege* (wörtliches Programmzitat, Link auf Programmseite mit Seitenanker, parteispezifische Abweichung, „Fehler melden“ mit Maßnahmenbezug) sowie eine ehrliche Trennung des Prüfstatus (*Quellenprüfung* vs. *fachliche Bewertung*: KI-Entwurf vs. menschlich geprüft).
   - **Im Parteien-Duell:** Beide gewählten Parteien erscheinen sofort offen mit ihrem gewählten Hauptweg; weitere passende Vorschläge derselben Partei lassen sich aufklappen, gemeinsame Lösungswege (`instrument`) werden sichtbar gemacht. Direkt darunter geben **Person A und Person B nacheinander verdeckt ihre eigene Einschätzung ab** (*Weg 1 / Weg 2 / Beide überzeugen / Keiner überzeugt / Unsicher*, `src/components/EigeneEinschaetzung.tsx`), ohne das Weitergehen zu blockieren. Darunter liegt das wertungsfreie Aufklapp-Feld **„Weitere Lösungswege / Andere Parteien“** in fester Katalogreihenfolge (ohne Punkte oder Rangfolge).
   - **Im Blind-Duell:** Aus dem gesamten Parteienkatalog werden nach derselben fairen Regel bis zu zwei unterschiedliche Lösungswege als **Weg A** und **Weg B** gezogen (bei insgesamt nur einem passenden Weg wird dieser transparent einzeln gezeigt). Vor der Aufdeckung gilt strikte Leak-Freiheit: keine Parteinamen, keine Parteifarben, keine Logos, keine Programmlinks/Zitate und keine verräterischen Attribute – aufklappbar sind vorab nur die neutralen Fachdetails. Nach der verdeckten Einschätzung beider Personen deckt die Auflösung beide Entscheidungen nebeneinander sowie **alle belegten Parteien** hinter Weg A und Weg B samt Programmzitaten und weiteren Katalogwegen auf. Mit „Direkt auflösen“ könnt ihr die Abstimmung überspringen. Eine einzelne Stimme wird dabei verworfen. Bei einem Wechsel des Bundeslands gelten im Rückblick die Programme des jeweiligen Themas.
   - **Transparente Lücken:** Fehlende Erfassung („noch nicht erfasst“) oder fehlendes Landesprogramm wird offen erklärt und keiner Partei als Niederlage ausgelegt.
5. **Direkter Abschluss oder Weiterspielen (`src/components/Ende.tsx`):** Nach jedem einzelnen Thema sind **„Neues Thema“** (behält Modus, ggf. Parteien und Bundesland bei) und **„Beenden“** gleichwertig erreichbar – nach einem Thema ebenso wie nach mehr als fünf Themen. Der Abschluss zeigt alle besprochenen Themen, Belege, ggf. abgegebene eigene Einschätzungen, Haltungs-/Forderungskarten und eine Gesprächsfrage – ohne Punktestand oder Gesamtsieger. Der **Teilen-Text** (`teilenText` in `src/spiel.ts`) nennt nur die besprochenen Themen, verzichtet auf Parteien, Punkte, Sieger und Eingaben und schließt mit der Leitfrage *„Entdecken. Vergleichen. Hinterfragen. Welcher Weg überzeugt dich?“*. Ein Neustart bzw. Rückweg zur Startseite setzt alle Eingaben und Entscheidungen vollständig zurück.

## Auswahl im Spiel & interne Bewertungslogik

### Punktefreie, faire Auswahl im Spiel (`src/logic/auswahl.ts`)

Auswahl und Reihenfolge der gezeigten Lösungswege sind im Spiel **vollständig unabhängig** von `wirksamkeit`, `umsetzbarkeit`, `rollen_modifikator` oder internen Punktzahlen (dokumentiert und am Thema Miete pilotiert in [`docs/pilot-miete-auswahl.md`](pilot-miete-auswahl.md)):

1. Filterung nach bestätigtem Thema, bestätigten Ursachen und Zuständigkeitsebene (gewähltes Bundesland bei `ebene: "land"`, sonst Bund; berücksichtigt `abdeckung` und `durchsucht_fuer`).
2. Bündelung gleicher Lösungswege über `instrument` bei vollständigem Erhalt parteispezifischer Beschreibungen, Zitate und Quellenlinks; Maßnahmen mit abweichender Ausgestaltung oder anderer Ebene bleiben eigenständige Einzelmaßnahmen.
3. Primäre Sortierung ausschließlich nach **Anzahl der abgedeckten bestätigten Ursachen** (fachliche Passung zum geschilderten Anliegen).
4. **Tie-Breaker bei Gleichstand:** Kanonische Vorsortierung nach ID, dann gleichverteilte Zufallsauswahl je Duell über einen injizierbaren Zufallsgenerator/Seed (`src/logic/zufall.ts`, deterministisch in Unit-Tests).
5. Alle übrigen passenden Wege bleiben unter „Weitere passende Vorschläge“ erreichbar.

### Qualitative Einordnung in der Oberfläche

Jeder Lösungsweg hat im Katalog zwei getrennte Einschätzungen:
- **Wirksamkeit:** `hilft nicht` · `hilft kaum` · `hilft spürbar` · `hilft stark` (bzw. *keine Einschätzung vorliegend*).
- **Umsetzbarkeit:** `derzeit nicht umsetzbar` · `nur mit großen Hürden` · `umsetzbar mit Aufwand` · `in einer Wahlperiode realistisch` (bzw. *keine Einschätzung vorliegend*).

Im Spiel erscheinen ausschließlich diese sprachlichen Stufen (aufklappbar in der sachlichen Einordnung), ergänzt um Begründung, Forschungsstand (`belegt` / `gemischt` / `offen`), unabhängige Studie und belegte Folgen über das Thema hinaus (6 Bereiche nach § 44 GGO + Verteilung & Grundrechte).

### Interne Bewertungslogik für Qualitätssicherung und Analyse (`supabase/functions/_shared/bewertung.ts`)

Im Datenkatalog und in der Prüfseite (`#/pruefen/…`) werden die vier Stufen weiterhin als ganze Zahlen `0–3` gespeichert, damit unabhängige Prüfende je Kriterium den Median bilden und Spannweiten erkennen können. Die bestehenden Rechenfunktionen in `supabase/functions/_shared/bewertung.ts` (Produkt `wirksamkeit × umsetzbarkeit`, abnehmendes Gewicht `1, ½, ¼ …` bis maximal 9 je Ursache, `gleichauf` bei ≤ 10 % Abstand) bleiben **ausschließlich intern für Qualitätssicherung, Konsistenzprüfungen und Methodenanalysen** (`npm run punkte`, `scripts/gleichauf-auswertung.ts`) erhalten. Sie werden in der Spieloberfläche nicht angezeigt und beeinflussen weder Auswahl noch Reihenfolge der Lösungswege.

## Tech-Stack

- **Frontend:** React + Vite + TypeScript, mobil-first, als PWA. Hosting: Vercel.
- **Backend:** Supabase, Region Frankfurt (Postgres mit RLS, Edge Functions).
- **KI:** API-Aufruf ausschließlich aus der Edge Function `analyse` (API-Key nie im Frontend), Mistral (`mistral-medium-latest`), striktes JSON, Temperatur 0,1, zweistufiges Rate-Limit.
- **Eingabe:** nur Texteingabe; Diktieren über die Tastatur des Geräts. (Der frühere Push-to-talk-Knopf mit Web Speech API wurde im Oktober 2026 entfernt.)
- **Wortwolke:** d3-cloud, sanfte Bewegung. Zeigt angelegte Themen mit belegten Ursachen, die für alle sieben Parteien im Bundesprogramm erfasst sind (`src/data/wortwolke.ts`), Größe nach Zahl der Ursachen – keine Eingaben von Spielenden.

## Datenmodell

Das aktuelle Schema mit ER-Diagramm, Tabellen, Views und Zugriffsrechten (Stand Migration `20261103000000_keine_eingaben_speichern.sql`) steht in [`docs/datenmodell.md`](datenmodell.md). Aus den Eingaben im Spiel wird nichts gespeichert; lediglich freiwillige Themenvorschläge landen ohne KI und ohne Spielbezug in `themen_vorschlaege` (nur Admins, max. 180 Tage).

## KI-Schnittstelle

Die Edge Function `analyse` erhält: Gesprächsverlauf der Runde, optional `parteien` (im Blind-Duell optional; bis zum nächsten Edge-Function-Deploy sendet das Frontend einen neutralen Fallback mit) und optional das Bundesland (`seiten`) – oder eine bestätigte Auswahl (`auswahl: { thema_id, ursachen_ids }`, bzw. `passt_nicht: true` mit leerer Liste), dann ohne KI-Aufruf.

Die KI wird in zwei Schritten gefragt (`ordneEin` in `supabase/functions/_shared/ki.ts`): **Schritt 1** mit allen Themen (ID, Name, Beschreibung) und den vollständig erfassten Haltungen (Kennung „H&lt;id&gt;“ + Frage) – Typ, Thema, `thema_sicher`, `thema_kandidaten`, `mehrere_probleme`; **Schritt 2** nur bei einem Problem mit Thema, nur mit dessen Ursachen (ID, Kurztext, Alltagssatz) – `ursachen_ids`, `ursachen_belege`, `sicher`. Bei einer `forderung` mit Thema prüft ein kurzer Aufruf nur mit den Instrumenten des Themas, ob sie eindeutig einem Lösungsweg (`instrument_id`) entspricht. Gespeichert wird keine Runde.

```json
{
  "typ": "problem | forderung | wert | grenze",
  "nachfrage": "string[] | null (drei Fassungen; die Edge Function zeigt eine zufällig)",
  "thema_id": "number | null",
  "ursachen_ids": [1, 2],
  "thema_kandidaten": "number[] (nur bei einer Nachfrage zu einem Problem: weitere in Frage kommende Themen)",
  "passt_nicht": "true (nur als Antwort auf „Nichts davon passt“)",
  "instrument_id": "number | null (nur bei forderung mit Thema)",
  "haltung_id": "number | null (nur bei wert; im Prompt als „H<id>“, nur vollständig erfasste Haltungen)",
  "pauschal": "boolean (Pauschalurteil über eine Gruppe: keine Ursachenauswahl)",
  "rueckmeldung": "string[] | null (drei Fassungen; bei wert und abschließender forderung neutraler Aufgriff)",
  "zusammenfassung": "kurzer neutraler Satz zum Problem"
}
```

Systemprompt-Regeln: neutral, respektvoll, keine Belehrung, keine eigenen Bewertungen von Parteien, keine Links, Deutsch, kurze Sätze. Temperatur 0,1 für stabile Zuordnung; sprachliche Abwechslung entsteht über drei Fassungen.

**Zuordnung messen:** `MISTRAL_API_KEY=… npm run ki:testset` prüft die festen Fälle aus `scripts/ki-testset/faelle.json` gegen das aktuelle Arbeitsverzeichnis (nicht Teil der CI, verursacht echte KI-Aufrufe).

## Moderation

Die Wortwolke zeigt ausschließlich kuratierte Themen aus dem Katalog, keine Nutzereingaben. Freiwillige Themenvorschläge durchlaufen vor dem Speichern einen Wortfilter (Beleidigungen, Hetze, Namen von Privatpersonen, Kontaktdaten, Links) und sind nur in der Admin-Ansicht (`#/admin`, Supabase Auth, Tabelle `admins`) sichtbar.

## Branding

- **Name:** „Politik-Duell“ („Wer liefert?“ wird wegen Markennähe nicht mehr als Projektname verwendet).
- **Leitfrage / Claim:** *„Entdecken. Vergleichen. Hinterfragen. Welcher Weg überzeugt dich?“* (löste im Dezember 2026 den früheren Slogan *„Versprechen kann jeder.“* ab).
- **Infrastruktur:** GitHub-Organisation & Repo `politik-duell/politik-duell`, Vercel-Projekt `politik-duell`, Domain `politik-duell.de` (Weiterleitung von `politikduell.de`), Kontakt `politik-duell@posteo.de`. Nur das Supabase-Projekt heißt technisch weiterhin `wer-liefert`.
- **Anmutung & Tonalität:** eigenständiges Logo und Design (ohne „Wer wird Millionär“-Nachbildung), sachlich, freundlich, einladend zum Gespräch, keine Seitenhiebe auf Parteien, keine Sieger-/Ranglisten-Optik.

## Stand: Verfügbar vs. geplant

### Umgesetzt und verfügbar

- **Grundsystem (Meilensteine 1–5):** React/Vite/TS-PWA, Supabase-Anbindung (RLS, Edge Functions `analyse`, `pruefung`, `vorschlag`), Wortwolke, Datenschutz/Impressum/Methodenseite/Themenübersicht (`#/themen`), Rate-Limit, Verzicht auf Speicherung von Spieleingaben (`20261103000000_keine_eingaben_speichern.sql`).
- **Neuausrichtung (#161–#167, Dezember 2026, [`docs/plan-neuausrichtung.md`](plan-neuausrichtung.md)):**
  - Punktefreie, faire Auswahl der Lösungswege (`src/logic/auswahl.ts`) & Pilotprüfung Miete (`docs/pilot-miete-auswahl.md`).
  - Entfernung aller Punkte, Balken, automatischen Sieger und 10-%-Gleichstände aus Oberfläche und Teilen-Text; verdeckte Zwei-Personen-Einschätzung am selben Gerät (`src/components/EigeneEinschaetzung.tsx`).
  - Einzelduelle & offene Dauer ohne 5-Runden-Pflicht; direkter Zugang zu erkannten Forderungen und Haltungen.
  - Kompakte Mobile-First-Karten mit getrennt aufklappbarer rein sprachlicher Einordnung und Programmbelegen (`src/components/LoesungswegKarte.tsx`).
  - **Blind-Duell** als zweiter Modus neben dem **Parteien-Duell** (`src/components/BlindDuell.tsx`).
  - Umstellung von Startseite, Spieltexten, Metadaten, Methodenseite und Partnerpräsentation auf *„Entdecken. Vergleichen. Hinterfragen. Welcher Weg überzeugt dich?“*.
  - Reproduzierbare Bestandsauswertung (`npm run daten:bestand`) und zentrale Führung der Zahlen in [`daten/README.md`](../daten/README.md#aktueller-bestand).

### Geplant / offen

- **Fachliche Prüfung durch unabhängige Prüfende:** Ablauf und Prüf-App (`#/pruefen/…`, Median je Kriterium, Belegprüfung) sind umgesetzt; offen ist die schrittweise Prüfung der als KI-Entwurf erfassten Themen und Haltungen durch Fachleute (aktueller Prüfstatus: [`daten/README.md#aktueller-bestand`](../daten/README.md#aktueller-bestand) und `#/themen`).
- **Trägerschaft:** Gründung des gemeinnützigen Vereins „Politik-Duell e. V.“ (politische Bildung, Methodenbeirat, Neutralität in der Satzung; Unterlagen in `docs/verein/`). Lizenz steht fest: Code AGPL-3.0-or-later (`LICENSE`), Daten CC BY 4.0 (`daten/LICENSE`). Offen: sieben Gründungsmitglieder finden; bis dahin betreibt Arne Baron das Projekt als Einzelperson.
- **Weitere Landesprogramme:** Nach Sachsen-Anhalt, Mecklenburg-Vorpommern und Berlin schrittweise Erweiterung um weitere Bundesländer.
- **Markenlage & rechtliche Aufgaben vor dem regulären Start:** Offene Aufgaben in [`docs/rechtsrahmen.md`](rechtsrahmen.md) und [`docs/datenschutz-folgenabschaetzung.md`](datenschutz-folgenabschaetzung.md) (u. a. Markenrecherche, AVVs, DSB, ggf. Modus für unter 16-Jährige in Schulen).

> **Hinweis zu früheren Regeln:** Die im Oktober 2026 umgesetzten Duell-Regeln in [`docs/plan-duell-regeln.md`](plan-duell-regeln.md) (u. a. 10-%-Gleichstand, Punktestand im Spiel und Verwerfung des Blindmodus) sind durch die Neuausrichtung in [`docs/plan-neuausrichtung.md`](plan-neuausrichtung.md) überholt; erhalten geblieben sind daraus insbesondere das gemeinsame Bundesland je Partie, das punktefreie Teilen nur mit Themen sowie die Gesprächshaltung auf Augenhöhe.
