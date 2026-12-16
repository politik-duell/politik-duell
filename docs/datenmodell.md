# Datenmodell

Stand: Migrationen bis `20261103000000_keine_eingaben_speichern.sql` (`supabase/migrations/`).
Die kuratierten Daten liegen als JSON in `daten/`; `npm run seed` erzeugt daraus die `seed.sql`.

## ER-Diagramm

```mermaid
erDiagram
    parteien ||--o{ massnahmen : "hat"
    instrumente |o--o{ massnahmen : "instrument_id"
    themen ||--o{ instrumente : "gehört zu"
    instrumente |o--o| instrumente : "entspricht (Bund ↔ Land)"
    haltungen ||--o{ haltung_positionen : "hat"
    parteien ||--o{ haltung_positionen : "vertritt"
    haltungen ||--o{ haltung_zielkonflikte : "hat"
    themen ||--o{ massnahmen : "gehört zu"
    themen ||--o{ ursachen : "hat"
    themen ||--o{ abdeckung : "ist erfasst für"
    parteien ||--o{ abdeckung : "ist erfasst für"
    parteien ||--o{ landesprogramme : "hat"
    laender ||--o{ landesprogramme : "gilt in"
    laender |o--o{ massnahmen : "land (null = Bund)"
    laender |o--o{ abdeckung : "land (null = Bund)"
    themen ||--o{ pruef_einheiten : "gehört zu"
    pruef_einladungen ||--o{ pruef_bewertungen : "gibt ab"

    parteien {
        smallint id PK
        text name
        text kurzname
        text farbe
        text programm_url
        date programm_stand
    }
    themen {
        smallint id PK
        text name
        text beschreibung
        jsonb symptome "Symptomgruppen: nr, alltag, ursachen_ids, ki_entwurf"
    }
    ursachen {
        smallint id PK
        smallint thema_id FK
        text beschreibung
        text quelle_url
        text ebene "bund | land"
        text alltag "Satz zum Antippen"
        text gilt_fuer "vorausgesetzte Lage, sonst null"
    }
    massnahmen {
        serial id PK
        smallint thema_id FK
        smallint partei_id FK
        text land FK "null = Bundesprogramm"
        text beschreibung
        smallint_arr ursachen_ids "Verweis auf ursachen.id"
        integer instrument_id FK "gleicher Lösungsweg wie in anderen Programmen"
        smallint wirksamkeit "0-3"
        smallint umsetzbarkeit "0-3"
        jsonb rollen_modifikator
        text begruendung
        text beleg_programm_url
        text beleg_studie_url
        text evidenz "belegt | gemischt | offen"
        date stand
        boolean geprueft
        boolean ki_entwurf
        jsonb nebenwirkungen "Folgen über das Thema hinaus, ohne Punkte; null = ungeprüft"
    }
    instrumente {
        integer id PK "Nummernkreis wie Maßnahmen"
        smallint thema_id FK
        text name
        text begruendung
        text evidenz "belegt | gemischt | offen"
        text beleg_studie_url
        text ebene "bund | land"
        integer entspricht FK "gleicher Lösungsweg auf der anderen Ebene"
        boolean ki_entwurf
        text entwurf_herkunft "blind | nicht_blind"
        jsonb nebenwirkungen "wie bei massnahmen"
    }
    abdeckung {
        smallint thema_id FK
        smallint partei_id FK
        text land FK "null = Bund"
        text art "massnahmen | keine"
        text begruendung
        date stand
        boolean ki_entwurf
        integer_array durchsucht_fuer "null = alle Ursachen"
    }
    laender {
        text id PK "z. B. ST"
        text name
        date letzte_wahl
    }
    landesprogramme {
        smallint partei_id PK
        text land PK
        text url
        date stand
        text kein_programm
    }
    haltungen {
        smallint id PK "eigener Nummernkreis"
        text frage "neutrale Ja/Nein-Frage"
        text beschreibung
        smallint_arr verwandte_themen "Verweis auf themen.id"
    }
    haltung_positionen {
        smallint haltung_id FK
        smallint partei_id FK
        text land FK "null = Bund (zunächst nur Bund)"
        text position "ja | nein | teils | keine_aussage"
        text kurzfassung
        text zitat "wörtlich, bei Haltungen der Beleg"
        text beleg_programm_url
        text begruendung "nur bei keine_aussage"
        date stand
        boolean ki_entwurf
    }
    haltung_zielkonflikte {
        int id PK
        smallint haltung_id FK
        text seite "ja | nein"
        text text
        text quelle_url
    }
    themen_vorschlaege {
        bigint id PK
        timestamptz created_at
        text text "Wortlaut des Vorschlags, nur Admins, max. 180 Tage"
        boolean erledigt
    }
    rate_limit {
        uuid sitzung PK
        timestamptz fenster_start
        int anzahl
    }
    pruef_einladungen {
        uuid id PK
        text token_hash
        text name
        smallint_arr themen
        boolean gesperrt
        timestamptz einwilligung_am
    }
    pruef_bewertungen {
        uuid einladung_id PK
        int massnahme_id PK
        smallint thema_id
        smallint wirksamkeit
        smallint umsetzbarkeit
        boolean abgesendet
    }
    pruef_einheiten {
        int id PK
        smallint thema_id FK
    }
    testphase_zugaenge {
        uuid id PK
        text token_hash
        text name
        boolean gesperrt
    }
    admins {
        uuid user_id PK
    }
```

`massnahmen.ursachen_ids` ist ein Array und daher keine echte Fremdschlüsselbeziehung.
`massnahmen.wirksamkeit` und `massnahmen.umsetzbarkeit` speichern die vier Stufen intern als `0–3` (für Prüfenden-Mediane und interne Qualitätsanalysen); in der Spieloberfläche erscheinen sie ausschließlich rein sprachlich (`hilft nicht` … `hilft stark` bzw. `derzeit nicht umsetzbar` … `in einer Wahlperiode realistisch`), ohne Punkte oder Balken.
`instrumente` enthält bewusst keine Wirksamkeit und Umsetzbarkeit: Die Forderungskarte zeigt Forschungsstand und Begründung; im Vergleich bündelt `instrument_id` gleiche Lösungswege mehrerer Parteien (`src/logic/auswahl.ts`). Ein Instrument gilt für eine Ebene; `entspricht` verbindet das Bundes- mit dem Landes-Instrument desselben Lösungswegs.
`pruef_bewertungen.massnahme_id` verweist auf IDs aus `daten/`, nicht zwingend auf `massnahmen`.
`haltungen.verwandte_themen` ist ein Array und daher keine echte Fremdschlüsselbeziehung. Haltungen haben keine Punkte; anders als bei Maßnahmen steht das Zitat in der Datenbank, weil bei Haltungen der Wortlaut der eigentliche Beleg ist. Die View `haltungen_vollstaendig (haltung_id, geprueft)` nennt die Haltungen, zu denen jede Partei eine Position im Bundesprogramm hat („Alle sieben oder keine“); sie läuft mit den Rechten der Abfragenden, öffentlich zählen also nur geprüfte Positionen. Die Edge Function sieht mit der Service-Rolle auch Entwürfe und nimmt nur Zeilen mit `geprueft`, solange Entwürfe nicht zählen (ohne Zugang zur Testphase und ohne `einstellungen.ki_entwuerfe_oeffentlich`). Die App nutzt dieselbe Regel (`supabase/functions/_shared/haltung.ts`).
Eingaben aus dem Spiel werden nicht gespeichert (Migration `20261103000000_keine_eingaben_speichern.sql`): Die früheren Tabellen `runden`, `review_warteschlange`, `review_eingaben` und die Views `luecken`, `kennzahlen_woche` sind samt Inhalt entfernt. Gespeichert wird nur, was jemand ausdrücklich über „Thema vorschlagen“ abschickt: `themen_vorschlaege` – nur der Text und der Zeitpunkt, ohne Sitzung, Parteien oder Verbindung zu einem Spiel; geschrieben ohne KI von der Edge Function `vorschlag` (Wortfilter: Kontaktdaten, Namen, Beleidigungen und Hetze werden abgelehnt), gelesen nur von Admins (Reiter „Vorschläge“, `npm run vorschlaege`), Admins ändern nur `erledigt`; gelöscht nach 180 Tagen (Trigger bei jedem neuen Vorschlag, mit pg_cron zusätzlich täglich).

Aktuelle Bestandszahlen zu allen Tabellen (getrennt nach Abdeckung und Prüfstatus) stehen zentral in [`daten/README.md`](../daten/README.md#aktueller-bestand) (`npm run daten:bestand`) sowie live in der App unter `#/themen`.

## Gruppen

| Gruppe | Tabellen | Zugriff |
|---|---|---|
| Stammdaten | `parteien`, `themen`, `laender`, `landesprogramme` | lesbar |
| Kern | `ursachen`, `massnahmen`, `abdeckung`, `instrumente`, `haltungen`, `haltung_positionen`, `haltung_zielkonflikte` | lesbar; KI-Entwürfe nur, wenn `ki_entwuerfe_oeffentlich()` an ist, sonst über `testphase_daten` mit Zugang |
| Spieldaten | `rate_limit` | nur Edge Functions |
| Vorschläge | `themen_vorschlaege` | schreiben nur Edge Function `vorschlag`; lesen, abhaken, löschen nur Admins |
| Betrieb | `admins`, `pruef_*`, `testphase_zugaenge` | anon gesperrt; Admins und Edge Functions |
| Einstellungen | `einstellungen` (eine Zeile: `ki_entwuerfe_oeffentlich`, Alpha/Beta) | lesbar; ändern nur Admins |

## Bund oder Land?

- `massnahmen.land IS NULL` → Bundesprogramm; sonst Landtagswahlprogramm dieses Landes.
- `abdeckung.land` gilt genauso.
- `ursachen.ebene` sagt, wer für die Ursache zuständig ist. Das ist etwas anderes als die Herkunft der Maßnahme.

```sql
select id, partei_id,
       case when land is null then 'Bund' else 'Land: ' || land end as ebene,
       beschreibung
from massnahmen
order by land nulls first, partei_id;
```

## Ablauf eines Vergleichs im Spiel

1. Die KI ordnet das Anliegen einem Thema und Ursachen (oder einer bekannten Forderung bzw. Haltung) zu; bei Problemen bestätigt die Person die Ursachen vor jedem Vergleich.
2. `abdeckung` (und `durchsucht_fuer`) prüfen: Fehlt ein Eintrag für eine Partei auf der zuständigen Ebene (gewähltes Bundesland bei `ursachen.ebene = 'land'`, sonst Bund) oder ein aktuelles Landesprogramm, weist die App das transparent als „noch nicht erfasst“ bzw. „kein aktuelles Landesprogramm“ aus.
3. Passende Maßnahmen werden über `instrument_id` zu gemeinsamen Lösungswegen gebündelt (Einzelmaßnahmen bleiben eigenständig) und **punktefrei** nach Anzahl der abgedeckten bestätigten Ursachen sortiert; bei Gleichstand entscheidet ein faires Zufallslos je Duell (`src/logic/auswahl.ts`). Im Parteien-Duell werden die Wege der beiden gewählten Parteien gegenübergestellt, im Blind-Duell zwei unterschiedliche Lösungswege aus dem gesamten Katalog zunächst ohne Parteibezug.
4. Die Oberfläche zeigt keine Punkte, Balken oder automatischen Sieger; beide Personen geben verdeckt ihre eigene Einschätzung ab. Das Ergebnis wird nicht gespeichert.

> **Interne Bewertungslogik:** Die numerischen Berechnungen in `supabase/functions/_shared/bewertung.ts` (`wirksamkeit × umsetzbarkeit`, abnehmendes Gewicht `1, ½, ¼ …`, `gleichauf`) bleiben ausschließlich intern für Qualitätssicherung, Prüfenden-Auswertung und Datenanalysen erhalten und greifen nicht in Auswahl oder Anzeige im Spiel ein.
