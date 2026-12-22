# Pilotprüfung „Miete“ & faire Auswahl der Lösungswege (#164)

Stand: 15. 12. 2026 · Umsetzung zu [Issue #164](https://github.com/politik-duell/politik-duell/issues/164) gemäß [`docs/plan-neuausrichtung.md`](plan-neuausrichtung.md).

> **Hinweis (21. 12. 2026):** Abschnitt 1 beschreibt die damals punktefreie Sortierung. Seit dem Wiedereinführen der Punkte sortiert `src/logic/auswahl.ts` zuerst nach Punkten des Wegs (`punkteSumme`), dann nach `abdeckung_anzahl`, dann per fairem Zufallslos; das Blind-Duell zieht die zwei punktstärksten Wege. Filterung, Bündelung und Pilotergebnis (Abschnitte 2–3) gelten unverändert.

## 1. Auswahlregel (`src/logic/auswahl.ts`, Stand vor dem Wiedereinführen der Punkte)

Die Auswahl und Reihenfolge von Lösungswegen greift an keiner Stelle auf `wirksamkeit`, `umsetzbarkeit`, `rollen_modifikator` oder interne Punktzahlen aus [`supabase/functions/_shared/bewertung.ts`](../supabase/functions/_shared/bewertung.ts) zurück.

1. **Filterung nach Anliegen, Ursachen und Zuständigkeitsebene:**
   - Geprüft wird ausschließlich zum bestätigten Thema (`thema_id`) und zu den bestätigten Ursachen (`ursachen_ids`, dedupliziert).
   - Für jede bestätigte Ursache bestimmt `programmFuer` die maßgebliche Ebene: Liegt die Ursache in Länderzuständigkeit (`ebene: "land"`) **und** ist ein Bundesland gewählt, zählt das jeweilige Landeswahlprogramm; in allen anderen Fällen (Bundesursache oder kein Bundesland gewählt) zählt das Bundeswahlprogramm.
   - Maßnahmen einer Partei fließen nur ein, wenn das benötigte Programm in `abdeckung` erfasst ist (bei Landesprogrammen zusätzlich ein aktuelles Programm mit URL/Stand vorliegt) und die jeweilige Ursache durch `durchsucht_fuer` abgedeckt ist. Fehlende Erfassung (`nicht_erfasst`) oder fehlende Landesprogramme (`kein_landesprogramm`) werden transparent getrennt ausgewiesen.
2. **Bündelung über `instrument` bei Erhalt parteispezifischer Belege:**
   - Maßnahmen mit `instrument_id` werden zu einem gemeinsamen `Loesungsweg` (`art: "instrument"`, Titel: `instrument.name`) gebündelt. Dabei bleiben alle parteispezifischen Beiträge (`beitraege`) mit individueller `beschreibung`, `zitat`, `beleg_programm_url` und den jeweils abgedeckten Ursachen erhalten.
   - Maßnahmen ohne `instrument_id` bleiben eigenständige Einzelmaßnahmen (`art: "einzelmassnahme"`, Titel: `massnahme.beschreibung`) mit eigener fachlicher Einordnung.
3. **Primäre Sortierung (fachliche Passung):**
   - Ausschließlich absteigend nach `abdeckung_anzahl` – der Anzahl der vom Lösungsweg abgedeckten bestätigten Ursachen (auf der jeweils zuständigen Ebene).
4. **Fairer Tie-Breaker bei Gleichstand:**
   - Vor dem Mischen wird kanonisch nach stabiler ID sortiert, damit die Datenbank- oder JSON-Reihenfolge keinen Einfluss hat.
   - Innerhalb jeder Ranggruppe mit gleicher `abdeckung_anzahl` wird per Fisher-Yates-Verfahren über einen injizierbaren Zufallsgenerator (`zufall`) bzw. Seed (`seed` → `erzeugeZufall`) gleichverteilt gemischt – im Spiel fair je Duell, in Unit-Tests 100 % deterministisch.
5. **Vollständige Erreichbarkeit für beide Modi:**
   - **Parteien-Duell (`waehleFuerPartei` / `waehleParteienDuell`):** Der erste passende Weg einer Partei bildet den `hauptweg`, alle weiteren passenden Wege bleiben unter `weitereWege` („Weitere passende Vorschläge“) erreichbar. Gemeinsame Wege beider Parteien (`gemeinsameWege` über identische `instrument_id`) werden sichtbar gemacht, ohne parteispezifische Formulierungen oder Belege zu verlieren. Wege der übrigen Parteien stehen über `weitereParteienWege` in fester Katalogreihenfolge (ohne Punkte/Rangliste) bereit.
   - **Blind-Duell (`waehleBlindDuell`):** Aus dem gesamten Parteienkatalog werden nach derselben Regel bis zu zwei unterschiedliche Lösungswege (`duellWege`: `[Weg A, Weg B]`, bei insgesamt nur einem passenden Weg transparent einzeln `[Weg A]`) gezogen; alle übrigen passenden Wege bleiben über `weitereWege` erreichbar. Die neutrale Einordnung (`titel`, `ursachen_ids`, `einordnung`) ist strikt von `beitraege` getrennt.

---

## 2. Pilotprüfung an [`daten/themen/02-miete.json`](../daten/themen/02-miete.json)

### Bestand in „Miete“ (Thema 2)

| Ebene | Maßnahmen gesamt | Über `instrument` gebündelt | Eigenständige Einzelmaßnahmen | Vorhandene Instrumente |
| --- | ---: | ---: | ---: | ---: |
| Bund (7 Parteien) | 38 | 14 (37 %) | 24 (63 %) | 7 (`I6637`–`I6642`, `I7232`) |
| Land (ST, MV, BE – Ursache 206) | 26 | 23 (88 %) | 3 (12 %) | 6 (`I6645`–`I6650`) |
| **Gesamt** | **64** | **37 (58 %)** | **27 (42 %)** | **13** |

### Ergebnis der systematischen Prüfung

Alle 13 vorhandenen Instrumente und alle 27 Einzelmaßnahmen wurden einzeln auf inhaltliche Identität, Ausgestaltungsunterschiede, Bewertung und Zuständigkeitsebene geprüft. **Ergebnis:** In `02-miete.json` sind **keine weiteren Zusammenlegungen nötig** – die 13 bestehenden Instrumente bündeln bereits die echt identischen Lösungswege, während alle 27 Einzelmaßnahmen sachlich begründete Unterschiede in Ausgestaltung, Zuständigkeit, Evidenz oder Umsetzbarkeit aufweisen.

#### Beispiele für sauber gebündelte gemeinsame Wege (`instrument`)
- **Mietpreisbremse ablehnen/auslaufen lassen (`I6637`, Bund):** FDP (`M2034`) und AfD (`M2043`) – identischer Mechanismus (Ursache 201), eigene Belege bleiben erhalten.
- **Bundesweiter Mietendeckel (`I6638`, Bund):** Linke (`M2051`) und BSW (`M2062`) – identischer Ansatz (Ursache 202).
- **Mietenstopp in angespannten Wohnungsmärkten (`I6639`, Bund):** Grüne (`M2022`) und BSW (`M2063`) – gemeinsamer Kern (Ursache 204), parteispezifische Zusätze (Kappungsgrenzen vs. Sanierungskosten) bleiben in den Einzelbeschreibungen erhalten.
- **Bessere steuerliche Abschreibung (`I6640`, Bund):** CDU/CSU (`M2004`) und FDP (`M2031`).
- **Keine neuen kostentreibenden Baustandards & digitale Verfahren (`I6641`, Bund):** CDU/CSU (`M2003`) und SPD (`M2014`).
- **Sozialen/gemeinnützigen Wohnungsbau stärker fördern mit langen Bindungen (`I6642`, Bund):** Grüne (`M2024`, Ursachen 201, 206) und BSW (`M2061`, Ursachen 201, 206, 205) – zeigt zugleich, dass Maßnahmen desselben Instruments leicht unterschiedliche Ursachen abdecken können; die Auswahl filtert deshalb je Maßnahme vor der Bündelung.
- **Landesebene zu Sozialwohnungen (`I6645`–`I6650`):** 23 von 26 Landesmaßnahmen sind bereits sauber in 6 Instrumente gebündelt (Fortführen ohne Ausbau, Ausbauen/Kofinanzieren, unbefristete Sozialbindung, höhere Neubauquote, Fehlbelegungsabgabe, Vermietungsquote im Bestand).

#### Beispiele, warum Einzelmaßnahmen bewusst getrennt bleiben
- **Mietpreisbremse verlängern (`M2011` SPD vs. `M2021` Grüne):** Beide verlängern und verschärfen die Mietpreisbremse, unterscheiden sich aber bewertungsrelevant in der Ausgestaltung: SPD fordert eine **unbefristete** Geltung (verfassungsrechtlich weniger abgesichert, Umsetzbarkeit 2), Grüne eine befristete Verlängerung mit dynamischer 5-Jahres-Grenze (Umsetzbarkeit 3). **Überholt seit 22. 12. 2026 (#186):** Die Neubewertung ohne Parteinamen sieht einen gemeinsamen Weg (`I10987`, Umsetzbarkeit 2): Der eine trägt mehr rechtliches Risiko bei der Dauer, der andere bei den Ausnahmen.
- **Baukosten & Baurecht (`M2001` CDU/CSU, `M2023` Grüne, `M2032` FDP, `M2064` BSW, `M2056` Linke, `M2041` AfD):** Unterschiedliche Hebel und Hürden – u. a. befristete Planungsrechts-Ausnahmen („Bau-Turbo“) + Länder-Bauordnungen (`M2001`), Fokus Bestandsumbau/Aufstockung (`M2023`), Abbau bestehender Standards inkl. EU-Gebäudeenergierecht (`M2032`), vereinfachte Genehmigungen gezielt für sozialen Wohnungsbau (`M2064`), allgemeiner Prüfauftrag (`M2056`) bzw. Abschaffung des GEG (`M2041`).
- **Sozialer Wohnungsbau auf Bundesebene (`M2005` CDU/CSU, `M2013` SPD, `M2053` Linke, `M2042` AfD):** Solide Fortführung + Wohngeld (`M2005`), Eigenkapital über Deutschlandfonds ohne Bindungsaussage (`M2013`), bezifferte 20 Mrd. €/Jahr mit Ausnahme von der Schuldenbremse/Grundgesetzänderung (`M2053`) und Wohngeld *statt* sozialem Wohnungsbau (`M2042`) sind grundlegend verschiedene Ausgestaltungen.
- **Bestandsmieten (`M2012` SPD, `M2052` Linke, `M6643` Grüne):** Kappungsgrenze 6 % in 3 Jahren (`M2012`), bundesweiter 6-Jahres-Ausschluss aller Erhöhungen mit hohen verfassungsrechtlichen Hürden (`M2052`) und Mietwucher-Ahndung nach § 5 WiStG (`M6643`) unterscheiden sich klar von `I6639`.
- **Leerstandsabgabe (`M2055` Linke) vs. Kurzzeitvermietung/Zweckentfremdung (`I7232` SPD/BSW):** Fiskalische Abgabe (10 €/m²) auf Leerstand vs. ordnungsrechtliche Regulierung von Ferienwohnungen/Zweckentfremdung.
- **Landes-Einzelmaßnahmen (`M6656` Linke ST, `M6658` CDU/CSU MV, `M6672` Linke BE):** Gründung einer Landeswohnungsbaugesellschaft (`M6656`), neues Mietwohnungsbauprogramm ohne Sozialbindung (`M6658`, daher nicht identisch mit `I6645`) und Ankauf/Verlängerung auslaufender Bindungen (`M6672`).
- **Bund ↔ Land (`entspricht`):** Kein 1:1-Gegenstück erzwingen: `I6642` (Bund) verknüpft Ausbau *und* lange/dauerhafte Bindungen, während auf Landesebene Ausbau (`I6646`, inkl. Parteien ohne Dauerbindung) und unbefristete Sozialbindung (`I6647`) bewusst getrennte Instrumente sind.

---

## 3. Aufwandsschätzung für die übrigen 44 Themen

Bestandsaufnahme über alle 45 Themen in `daten/themen/` (Stand 15. 12. 2026):

- **Gesamtkatalog (45 Themen):** 4.003 Maßnahmen, davon 3.207 über 814 Instrumente gebündelt (80 %) und 796 Einzelmaßnahmen.
- **Übrige 44 Themen (ohne Miete):** 3.939 Maßnahmen, davon 3.170 über 801 Instrumente gebündelt (**80 %** – deutlich höher als im frühen Thema Miete mit 58 %) und **769 Einzelmaßnahmen** (Median: 16, Durchschnitt: 17,5, Maximum: 56). 27 der übrigen 44 Themen enthalten zusätzlich Landesmaßnahmen.

### Geschätzter Prüfaufwand nach Themengröße

Die Pilotprüfung von „Miete“ (64 Maßnahmen, 27 Einzelmaßnahmen, 13 Instrumente, Bund + 3 Länder) entspricht der oberen Mittelklasse und benötigt rund 35–45 Minuten. Auf dieser Basis ergibt sich für einen systematischen Abgleich der übrigen 44 Themen:

| Größenklasse (Einzelmaßnahmen) | Anzahl Themen | Richtwert je Thema | Geschätzter Gesamtaufwand |
| --- | ---: | ---: | ---: |
| Klein (≤ 10 Einzelmaßnahmen) | 14 | 10–15 Min. | ca. 2,5–3,5 Std. |
| Mittel (11–25 Einzelmaßnahmen) | 20 | 20–30 Min. | ca. 7–10 Std. |
| Groß (> 25 Einzelmaßnahmen) | 10 | 35–50 Min. | ca. 6–8 Std. |
| **Gesamt (44 Themen)** | **44** | | **ca. 15–22 Std. (~2–3 Arbeitstage)** |

### Empfehlung für das weitere Vorgehen

- **Kein Blocker für PR 2–PR 7:** Da bereits 80 % der Maßnahmen in den übrigen 44 Themen über `instrument` gebündelt sind und der Pilot gezeigt hat, dass die bestehende Bündelung für beide Spielmodi sauber trägt, ist keine vorgeschaltete Vollmigration nötig.
- **Schrittweiser Abgleich bei Bedarf:** Sinnvoll ist eine priorisierte Nachschau zuerst bei den großen bzw. geringer gebündelten Themen (u. a. `#45 Klimaschutz` mit 33 Einzelmaßnahmen / 51 % gebündelt, `#20 Freizeitangebote` mit 27 / 64 %, `#4 Schule` mit 53 / 73 %, `#34 Umgang der Polizei mit jungen Menschen` mit 28 / 73 %, `#9 Sicherheit` mit 56 / 86 %, `#24 Abwanderung` mit 49 / 84 %) sowie im Rahmen der regulären menschlichen Fachprüfung der jeweiligen Themen.
