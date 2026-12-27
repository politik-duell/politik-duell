## Daten aus den Arbeitsdateien (npm run entwurf:bericht)

**Modelle**:

- Modell der Erfassung: haiku
- Modell der Bewertung: opus

**Übersicht je Programm** (erfasst → eingetragen; Rückfragen):

| Partei | Bund |
| --- | --- |
| CDU/CSU | 10 → 5 |

**Ohne Maßnahme zu einer Ursache:** keine

**Nicht durchsucht:** keins

<details><summary>Meldungen der Erfassungs-Agenten (neue Bündel, Synonyme, Stand im PDF)</summary>

```
CDU-CSU-Bund: neues Bündel 4201 „Pendlerpauschale erhöhen“ (S. 14)
CDU-CSU-Bund: neues Bündel 4203 „Erbschaftsteuer für Familienunternehmen verschonen“ (S. 16)
```

</details>

<details><summary>Treffer je Programm und Ursache (Summe aller Begriffe; je Richtung in treffer.txt)</summary>

```
Programm        4201  4202  4203  4204
CDU-CSU-Bund       3     0     2     0
```

</details>

**Offene Hinweise von entwurf:treffer** (erledigte haben `nicht_erfasst` mit Seiten): keine

Ursachen ohne Maßnahme mit gelesenen Fundstellen (nicht_erfasst): keine

**Vergleich nach Rückfragen** (`entwurf:zusammenfuehren`): keine Rückfrage, kein früherer Stand

<details><summary>Ohne Bündel an Ursachen mit Bündeln (2, nur zur Information – je Instrument zählt eine Maßnahme)</summary>

```
CDU/CSU (Bund): S. 14 „Pendlerpauschale erhöhen, um Pendelnde im ländlichen Raum zu entlasten“ ohne Bündel (Ursache 4201 hat Bündel)
CDU/CSU (Bund): S. 16 „Familienunternehmen in der Erbfolge nicht in der Substanz belasten“ ohne Bündel (Ursache 4203 hat Bündel)
```

</details>

**Blindliste:** 10 Kennungen, Prüfsumme `c66c6d52763c0b89fa1d5a814b4f6e677bb913c60be619ace26540b69654c95a`. Entfallene Kennungen: keine.

**Verdächtige Reste:** keine

**Zuordnung** (`entwurf:bewertung-pruefen`):

```
Zuordnung: CDU/CSU (Bund): 10 Maßnahmen, 10 Zuordnungen (davon 9 offen); nicht bestätigt 5 (M08 4201, M02 4201, M06 4201, M07 4201, M05 4203); offene bestätigt 4; verworfen 5
```

**Hinweise zur Bewertung:** keine

**Punkte** (`npm run punkte`):

```
Steuern und Abgaben – Punkte je Ursache und für alle zusammen („–“ = noch nicht erfasst)

Bund     4201 4202 4203 4204   alle
CDU/CSU     9  4.5    3    –      –
SPD         4    1  8.5    –      –
Grüne     4.5  5.6    6    –      –
FDP         9    9    0    –      –
AfD         9  6.5    0    –      –
Linke       5  5.4  6.3    –      –
BSW       3.5  4.6  8.5    –      –

BE       4201 4202 4203 4204   alle
CDU/CSU     9  4.5    3    –      –
SPD         4    1  8.5    –      –
Grüne     4.5  5.6    6    –      –
FDP         9    9    0    –      –
AfD         9  6.5    0    –      –
Linke       5  5.4  6.3    –      –
BSW       3.5  4.6  8.5    –      –

MV       4201 4202 4203 4204   alle
CDU/CSU     9  4.5    3    –      –
SPD         4    1  8.5    –      –
Grüne     4.5  5.6    6    –      –
FDP         9    9    0    –      –
AfD         9  6.5    0    –      –
Linke       5  5.4  6.3    –      –
BSW       3.5  4.6  8.5    –      –

ST       4201 4202 4203 4204   alle
CDU/CSU     9  4.5    3    –      –
SPD         4    1  8.5    –      –
Grüne     4.5  5.6    6    –      –
FDP         9    9    0    –      –
AfD         9  6.5    0    –      –
Linke       5  5.4  6.3    –      –
BSW       3.5  4.6  8.5    –      –
```

<details><summary>Schwierige Einstufungen (Text der Bewertung unter dem JSON, wörtlich)</summary>

```
Vorgeschlagene Ursachen: M10 → 4203 bestätigt (betrifft die Vermögensteuer unmittelbar, verändert die Einnahmenstruktur aber nicht, daher Wirksamkeit 0).

Offene Ursachen:
- M01, M04, M09 → 4203 zugeordnet: Sie verändern das Gewicht einzelner Steuern (Umsatz-, Gewinn-, Erbschaftsteuer). Maßstab wie bei Instrument 10770: Wer das Übergewicht von Lohn- und Umsatzsteuer verstärkt, wird zugeordnet und erhält Wirksamkeit 0.
- M03 → 4201 zugeordnet: Nicht nur Kindergeld, sondern auch ein nominaler Freibetrag der Einkommensteuer wird angehoben; das wirkt der kalten Progression bei Eltern am Rand entgegen.

Ohne Ursache:
- M02: Steuerbefreiung einer Lohnart; weder Tarif noch Grundfreibetrag werden an Löhne und Preise angepasst.
- M05: Ein Freibetrag für Kapitalerträge ändert die Verteilung der Steuereinnahmen (4203) nicht erkennbar. HINWEIS: Inhaltlich passt 4204 (nominale Freibeträge für Kapitalerträge, Regel 4); diese Ursache stand nicht zur Auswahl. Bitte die Erfassung prüfen. Falls 4204 ergänzt wird, Vorschlag: Wirksamkeit 1, Umsetzbarkeit 3, Forschungsstand offen.
- M06: Steuerbefreiung für eine Gruppe nach dem Rentenalter, keine Tarifanpassung.
- M07: Zuschlag auf die Einkommensteuer; seine Abschaffung senkt die Belastung hoher Einkommen, passt den Tarif aber nicht an Preise und Löhne an.
- M08: Abzug von Fahrtkosten, keine Tarifanpassung.
M02, M06, M07 und M08 sind nach demselben Maßstab entschieden: Entlastung bei der Einkommensteuer allein genügt für 4201 nicht.

Schwierige Einstufungen:
- M04: 0 oder 1. Höhere Löhne sind in Simulationen plausibel (die Quelle ist ein Zeitungsbericht über die ifo-Studie, die ifo-Seite selbst war nicht abrufbar; simuliert wurde eine allgemeine Senkung der Körperschaftsteuer mit schnelleren Abschreibungen). An der Einnahmenstruktur selbst wirkt die Maßnahme aber in die Gegenrichtung, daher 0.
- M01: 0 oder 1. Der Anteil der Umsatzsteuer sinkt nur minimal; die ZEW-Quelle bezieht sich auf die frühere befristete Ermäßigung. Die Senkung gilt seit 2026, also erst nach Veröffentlichung des Programms, und zählt deshalb nach normalem Maßstab.
- M03 gegenüber M08: Beide erhöhen nominale Beträge. Der Kinderfreibetrag steht wie der Grundfreibetrag für das steuerfreie Existenzminimum und ist in Regel 1 als naher Grenzfall angelegt, die Pendlerpauschale nicht.
```

</details>

<details><summary>Rückfragen und Korrekturen (protokoll/rueckfragen.md, wörtlich)</summary>

```
| Programm | Anlass | Ergebnis |
| --- | --- | --- |
| CDU-CSU-Bund | Filter: nur Zitate aus vorher unlesbarem Fettdruck, ohne schon Erfasstes | siehe Pull Request |
```

</details>

Kosten je Agent (protokoll/kosten.md): keine

