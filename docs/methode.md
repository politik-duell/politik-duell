# Politik-Duell – Methodenpapier

Stand: 21. 12. 2026

**Entdecken. Vergleichen. Hinterfragen.** *Wer hat die wirksamere Lösung?* Das Politik-Duell vergleicht Parteien daran, ob ihre Wahlprogramme für reale Alltagsprobleme wirksame und umsetzbare Lösungen anbieten – nach denselben Regeln für alle, mit Punkten aus einer offenen Methode und wörtlichem Beleg für jede Bewertung.

## Worum es geht

Das Politik-Duell ist ein Spiel für zwei Personen an einem Gerät – wahlweise im **Parteien-Duell** (beide wählen vorab je eine Partei) oder im **Blind-Duell** (ohne Parteiwahl: erst tippen, welche Partei hinter einem Lösungsweg steckt, dann Parteien und Punkte aufdecken). Es gibt keine Pflicht zu fünf Runden: Jedes einzelne Anliegen – etwa „Ich finde keinen Facharzttermin“ oder „Meine Miete frisst mein halbes Gehalt“ – ergibt bereits ein vollständiges Duell mit direktem Abschluss. Das Spiel zeigt, welche Partei dafür die wirksamere und umsetzbare Lösung im Programm hat. Zu jeder Bewertung gibt es die aufklappbare Begründung und den wörtlichen Beleg mit Link auf die Seite im Wahlprogramm.

Das Ziel: Politik an konkreten Lösungswegen für Alltagsprobleme vergleichen, nicht an Schlagworten, Sympathie oder Lautstärke. Das Spiel ist keine Wahlempfehlung und kein Gesamturteil über eine Partei: Es misst nur die Probleme, die die Spielenden genannt haben, an den Programmen.

## Grundprinzipien

Fünf Regeln gelten ohne Ausnahme:

1. **Neutrale Methode, kein vorgegebenes Ergebnis.** Alle Parteien werden nach denselben Kriterien bewertet. Bietet eine Partei nachweislich die beste Lösung, gewinnt sie – egal welche.
2. **Die KI vergibt keine Punkte und wählt keine Lösungswege aus.** Sie führt nur das Gespräch und schlägt vor, zu welchem Thema, welchen Ursachen oder welcher bekannten Forderung bzw. Haltung eine Äußerung gehört. Gewertet wird nur, was die Person bestätigt hat. Punkte, Lösungswege und Belege kommen deterministisch aus der kuratierten Datenbank (`src/logic/bewertung.ts`, `src/logic/auswahl.ts`).
3. **Jede Bewertung hat einen Beleg.** Quellen und Links stammen nur aus der Datenbank, die KI erfindet keine. Jede Maßnahme ist mit wörtlichem Zitat und Seitenangabe im Wahlprogramm belegt.
4. **Forderung ist nicht gleich Problem.** Sagt jemand „weniger X“, fragt das Spiel als Hauptweg nach dem konkreten Alltagsproblem dahinter. Wurde eine bekannte Forderung oder Haltung erkannt, führt ein sekundärer Knopf auf Wunsch direkt zur jeweiligen Karte.
5. **Datenschutz.** Politische Meinungen sind besonders geschützte Daten (Art. 9 DSGVO). Es gibt keine Konten, keine IP-Adressen und kein Audio. Aus den Eingaben im Spiel wird **nichts gespeichert** – weder Wortlaut noch Kurzfassung, Thema, Parteien, Punkte oder Tipps (Migration `20261103000000_keine_eingaben_speichern.sql`). Gespeichert wird nur, was jemand freiwillig und ausdrücklich über „Thema vorschlagen“ abschickt (ohne KI, nur der Text in `themen_vorschlaege`, nur Admins, gelöscht nach höchstens 180 Tagen).

## Datengrundlage

Grundlage sind die Wahlprogramme zur Bundestagswahl 2025 von sieben Parteien. Neuere Grundsatzprogramme gibt es bisher nicht (Stand September 2026); kommt eines hinzu, werden alle älteren Einträge der Partei neu geprüft.

**Landesprogramme:** Für Ursachen, für die vor allem die Länder zuständig sind – etwa Lehrkräfte oder Schulgebäude –, zählt das Wahlprogramm der Partei zur Landtagswahl, sofern es aus der **laufenden Wahlperiode** des Landtags stammt. Spielende können dafür optional ihr Bundesland wählen. Mehr dazu unter „Bund und Länder“. Erfasst sind zunächst die Programme zu den Landtagswahlen 2026 in Sachsen-Anhalt, Mecklenburg-Vorpommern und Berlin; ein Land steht im Spiel zur Wahl, sobald dafür spielbare Einträge vorliegen.

| Partei | Wahlprogramm | Beschluss |
| --- | --- | --- |
| CDU/CSU | [Politikwechsel für Deutschland](https://www.cdu.de/app/uploads/2025/01/km_btw_2025_wahlprogramm_langfassung_ansicht.pdf) | 17. 12. 2024 |
| SPD | [Mehr für Dich. Besser für Deutschland.](https://www.spd.de/fileadmin/Dokumente/Beschluesse/Programm/2025_SPD_Regierungsprogramm.pdf) | 11. 1. 2025 |
| Bündnis 90/Die Grünen | [Zusammen wachsen](https://cms.gruene.de/uploads/assets/20250318_Regierungsprogramm_DIGITAL_DINA5.pdf) | 26. 1. 2025 |
| FDP | [Alles lässt sich ändern](https://www.fdp.de/sites/default/files/2024-12/fdp-wahlprogramm_2025.pdf) | 9. 2. 2025 |
| AfD | [Zeit für Deutschland](https://www.afd.de/wp-content/uploads/2025/02/AfD_Bundestagswahlprogramm2025_web.pdf) | 12. 1. 2025 |
| Die Linke | [Alle wollen regieren. Wir wollen verändern.](https://www.die-linke.de/fileadmin/user_upload/Wahlprogramm_Langfassung_Linke-BTW25_01.pdf) | 18. 1. 2025 |
| BSW | [Unser Land verdient mehr!](https://bsw-vg.de/wp-content/themes/bsw/assets/downloads/BSW%20Wahlprogramm%202025.pdf) | 12. 1. 2025 |

### Themen: was Menschen selbst nennen

Welche Themen ins Spiel kommen, richtet sich nach den meistgenannten Problemen in Umfragen (u. a. vor den Landtagswahlen 2026 in Sachsen-Anhalt, Mecklenburg-Vorpommern und Berlin sowie bundesweiten Erhebungen) und häufigen Themenvorschlägen – nicht nach den Schwerpunkten einzelner Parteien. Nach den ersten 18 Ausgangsthemen wurde der Katalog schrittweise ausgebaut; die vollständige, reproduzierbare Bestandsübersicht (Themen, Ursachen, Instrumente, Maßnahmen, Haltungen sowie getrennter Prüfstatus) steht zentral in [`daten/README.md#aktueller-bestand`](../daten/README.md#aktueller-bestand) (`npm run daten:bestand`) sowie live unter `#/themen`.

### Ursachen: festgelegt, bevor jemand in die Programme schaut

Jedes Thema hat ein **Ziel aus Sicht der Betroffenen** (Miete: „Mieterinnen und Mieter finden eine passende Wohnung und können sich die Miete dauerhaft leisten.“) und eine Liste von **Ursachen**, warum das Problem besteht. Jede Ursache braucht eine unabhängige Quelle, etwa Statistisches Bundesamt, Sachverständigenräte, IAB, DIW oder BKA. Parteiquellen sind ausgeschlossen, Lobbyverbände nie als einzige Quelle.

Die Ursachen werden in einem eigenen Schritt festgelegt, **bevor** Maßnahmen aus den Programmen erfasst werden. So kann niemand die Ursachen passend zu einem Programm zuschneiden.

Die Ursachenliste entscheidet mit, welche Lösungswege überhaupt zum Problem passen. Sie ist deshalb die empfindlichste Stelle der Methode. Vier Regeln sollen verhindern, dass sie einseitig wird:

1. **Lösungsoffen formulieren.** Eine Ursache beschreibt, *was* schiefläuft, nicht, *wie* es zu beheben ist. „Zahl der Neuankommenden und Kapazitäten vor Ort passen nicht zusammen“ lässt Lösungen auf beiden Seiten zu (weniger Zugang oder mehr Kapazität); „zu wenige Unterkünfte“ ließe nur eine zu.
2. **Quellen aus unterschiedlichen Richtungen.** Für jedes Thema werden Institute und Gremien unterschiedlicher Ausrichtung herangezogen, etwa arbeitgebernahe und gewerkschaftsnahe Forschung, und amtliche Statistik. Gemeinsame Studien solcher Institute sind besonders geeignet.
3. **Perspektivenprüfung.** Vor der Erfassung von Maßnahmen wird geprüft, ob die in der öffentlichen und fachlichen Debatte vertretenen Problemdiagnosen in mindestens einer belegten Ursache vorkommen. Grundlage sind Fachquellen, nicht die Wahlprogramme. Eine Diagnose, die sich nicht unabhängig belegen lässt, wird nicht aufgenommen – gleich, wer sie vertritt. Die Prüfung wird mit Ergebnis und verworfenen Kandidaten festgehalten ([`docs/perspektiven-ursachen.md`](perspektiven-ursachen.md)).

4. **In alle Richtungen suchen.** Beim Erfassen der Maßnahmen bekommt jede Lösungsrichtung, die die Perspektivenprüfung nennt, eigene Suchbegriffe – dieselben für alle Parteien. Wer nur nach den Stichwörtern einer Richtung sucht, findet nur deren Maßnahmen, und die übrigen Parteien gehen leer aus, obwohl ihr Programm etwas dazu enthält. Die Treffer jedes Begriffs werden in allen Programmen gezählt; hat ein Programm viele Treffer, aber keine Maßnahme, wird nachgelesen. Findet sich zu einer genannten Richtung keine Maßnahme, wird das ausdrücklich festgehalten.

**Welche Quellen zählen.** Amtliche Statistik und begutachtete Studien immer. Forschungsinstitute auch, wenn sie einer Seite nahestehen – dann wird die Ausrichtung genannt. Stiftungen, Thinktanks, Verbände und Ministerien zählen nur mit eigenen Daten; die Ursache braucht dann eine zweite Quelle. Parteien, Fraktionen und parteinahe Stiftungen zählen nie.

**Belegstufen.** A – amtliche Messung; B – repräsentative Befragung oder begutachtete Studie; C – Einschätzung, Prognose oder Verbandsangabe. A oder B reicht allein, C nur zusammen mit einer zweiten Quelle aus A oder B. Das gilt gleich für aufgenommene und für verworfene Diagnosen.

**Das Ziel ist der Maßstab.** Gemessen wird an ihm, nicht an einzelnen Ursachen. Es wird deshalb wie die Ursachen darauf geprüft, dass es keinen Lösungsweg vorgibt, und von der Betreiberin mit Datum freigegeben, bevor Maßnahmen erfasst werden.

**Nachträgliche Ursachen** sind die Ausnahme und folgen einem festen Verfahren: Fachquelle, Recherche ohne Zugriff auf die Programme, Freigabe durch eine zweite Person, Neusuche in allen Programmen; bis dahin gilt die Ursache für alle Parteien als „noch nicht erfasst“. In der Beta genügt statt der zweiten Person die KI-Freigabe (Entscheidung der Betreiberin, 27. 12. 2026); die Ursache bleibt als nachträglich gekennzeichnet, die menschliche Freigabe folgt vor dem regulären Betrieb. Sind mehr als ein Drittel der Ursachen eines Themas nachträglich, wird das ganze Thema neu geprüft.

Mehr Ursachen bedeuten nicht mehr Punkte: Die KI ordnet einem Problem nur die Ursachen zu, die dazu passen.

**Symptomgruppen.** Mehrere Ursachen führen oft zur selben Folge, die Betroffene erleben – „Ich finde keine bezahlbare Wohnung“ hat mehrere Gründe: zu wenig Neubau, teure Neuvermietung, hohe Baukosten, wachsende Nachfrage, wegfallende Sozialwohnungen. Welche davon die eigene ist, kann niemand wissen. Solche Folgen stehen je Thema als **Symptomgruppe** im Katalog: ein Alltagssatz und die Ursachen, die nachweislich zu ihm beitragen – festgelegt aus den Ursachen und ihren Quellen, nicht von der KI im Einzelfall. Beschreibt jemand diese Folge, zählen alle Ursachen der Gruppe (siehe „Punkte in der Runde“); wirksam hilft dann, wer bei möglichst vielen davon gute Lösungen hat. Gewichte je Ursache sind vorgesehen, aber erst, wenn eine Quelle eine Hauptursache belegt; bis dahin zählen alle gleich. Begründung: [`docs/plan-symptome.md`](plan-symptome.md).

**Geltungsbereich.** Setzt eine Ursache eine bestimmte Lage voraus („Hausarztpraxen, nicht Fach- oder Zahnarztpraxen“, „laufender Mietvertrag“), steht das bei der Ursache (`gilt_fuer`). Schildert jemand dasselbe Erlebnis in einer anderen Lage, passt sie nur teilweise – dann wählt das Spiel nichts vor und sagt, was abweicht.

### Maßnahmen: für jede Partei, mit Zitat

Für jede Partei und jedes Thema gibt es genau einen von zwei Einträgen:

- **Maßnahmen**, die an einer der Ursachen ansetzen, jeweils mit wörtlichem Zitat und Seitenanker im Programm (z. B. `…wahlprogramm.pdf#page=17`), oder
- **„keine Maßnahme“**, mit Angabe, welche Kapitel durchsucht wurden.

**Was als Maßnahme zählt:** jede Zusage, etwas zu tun. Ziele oder Leitbilder ohne Handlung („gute Kitas für alle“) und bloße Prüfaufträge zählen nicht; angezeigt wird dann, dass das Programm das Ziel nennt, aber keine Maßnahme. Wie unbestimmt eine Zusage ist, wirkt nur über die Umsetzbarkeit. Die Länge eines Programms wird nicht herausgerechnet: Gleich gründliche Suche (dieselben Begriffe für jede Lösungsrichtung, gezählt in allen Programmen) und eine ohne Parteinamen entschiedene Zuordnung zu den Ursachen sorgen dafür, dass ausführliche Programme nicht allein durch ihre Länge mehr Punkte holen.

**Leitfaden je Thema.** Was zu welcher Ursache gehört, wird zusammen mit den Ursachen festgelegt, bevor jemand in die Programme schaut: als Regeln zur Abgrenzung, die beim Erfassen und Bewerten für alle Programme gleich gelten (`daten/leitfaeden/`). Ein Maßstab wird so einmal entschieden, nicht für jedes Programm neu.

**Wer über die Zuordnung entscheidet.** Eine Maßnahme kann bei mehreren Ursachen Punkte holen – die Zuordnung entscheidet also mit über das Ergebnis. Deshalb schlägt die Erfassung (die das Programm kennt) die Ursachen nur vor; Grenzfälle markiert sie als offen. Entschieden wird bei der Bewertung ohne Parteinamen, mit Blick auf alle Maßnahmen zugleich. Was dort nicht bestätigt wird, zählt nicht.

**Breite Lösungsrichtungen gebündelt.** Manche Richtungen umfassen viele gleichartige Einzelzusagen – „die Erwärmung begrenzen“ etwa die ganze Klimapolitik eines Programms. Weil je Instrument nur eine Maßnahme zählt (siehe [„Mehrere Lösungswege je Ursache“](#mehrere-lösungswege-je-ursache)), bringt jede weitere gleichartige Einzelzusage nichts, kostet aber Erfassung und Prüfung. Für solche Richtungen nennt der Leitfaden eine offene Liste von Instrumenten (etwa CO₂-Bepreisung, Ausbau erneuerbarer Energien, Verkehr), die alle Richtungen der Debatte abdeckt, auch Rücknahmen. Jedes Programm bekommt je Instrument höchstens eine Maßnahme, belegt mit der konkretesten Stelle (Zusage, Zahl, Frist). Bündeln heißt nicht auswählen: Welche Stelle am meisten hilft, entscheidet die Bewertung, nicht die Erfassung.

Alle Daten liegen offen als Dateien im Quellcode ([`daten/`](../daten/README.md)). Änderungen sind nachvollziehbar und brauchen immer eine Quelle; eine automatische Prüfung kontrolliert Pflichtfelder, Wertebereiche und dass jeder Beleg ins Programm der richtigen Partei zeigt.

## Bewertung

Jede Maßnahme bekommt zwei Werte von 0 bis 3. Ihre Punkte sind das Produkt, also 0 bis 9:

> Punkte = Wirksamkeit × Umsetzbarkeit

Das Produkt ist Absicht: Eine Maßnahme ohne Wirkung bringt keine Punkte, auch wenn sie leicht umzusetzen wäre – und eine wirksame, die sich nicht umsetzen lässt, ebenso wenig.

| Wert | Wirksamkeit: Wie stark hilft sie den Betroffenen? | Umsetzbarkeit: Ist sie realistisch? |
| --- | --- | --- |
| 0 | hilft nicht: setzt an keiner der erfassten Ursachen an | rechtlich oder finanziell derzeit nicht umsetzbar (z. B. verfassungs- oder EU-rechtswidrig) |
| 1 | hilft kaum: berührt eine Ursache nur am Rand oder lindert nur Folgen | nur mit großen Hürden (z. B. Verfassungsänderung, ungeklärte Finanzierung) |
| 2 | hilft spürbar: setzt an einer Ursache an, deutliche Verbesserung zu erwarten | umsetzbar mit Aufwand oder in mehreren Jahren |
| 3 | hilft stark: setzt direkt an einer Hauptursache an, Wirkung gut belegt | rechtlich möglich, finanziert, in einer Wahlperiode realistisch |

Wirksamkeit misst den Beitrag zum Ziel der Betroffenen; Vor- und Nachteile für andere Gruppen zählen hier nicht (sie stehen ohne Punkte unter „Folgen über das Thema hinaus“). Umsetzbarkeit fragt, ob die Regierung der Ebene, aus deren Programm die Maßnahme stammt – Bund oder Land –, sie in einer Wahlperiode rechtlich und finanziell umsetzen könnte. Ob sie politisch mehrheitsfähig ist, spielt keine Rolle. Zu jeder Bewertung gehört eine Begründung in ein bis zwei neutralen Sätzen: was dafür, was dagegen spricht.

**Was schon gilt.** Fordert ein Programm nur, was bei seiner Veröffentlichung bereits vollständig galt oder abgeschafft war, ist die Wirksamkeit höchstens 1, denn für die Betroffenen verbessert sich nichts zusätzlich. Erweitert, verschärft oder sichert die Maßnahme das Bestehende – etwa weil es sonst ausläuft, neu finanziert werden muss oder abgeschafft werden könnte –, gilt der normale Maßstab. Wurde ein Vorschlag erst nach Veröffentlichung des Programms umgesetzt, zählt er voll: Niemand verliert Punkte, weil eine Forderung inzwischen erfüllt ist.

**Stand der Forschung.** Zu jeder Maßnahme wird festgehalten, wie gut ihre Wirkung belegt ist: *belegt* (übereinstimmende Studien oder Erfahrungen anderswo), *gemischt* (Studien kommen zu unterschiedlichen Ergebnissen) oder *offen* (kaum untersucht). Wirksamkeit 3 setzt *belegt* voraus und misst die erwartete Verbesserung für die Betroffenen, nicht, ob eine Zielzahl aus der Quelle genau erreicht wird. Ist die Wirkung umstritten, zeigt das Spiel das an („Wirkung in der Forschung umstritten“) und nennt in der Begründung beide Seiten.

**Verschiedene Wege, ähnliche Punkte.** Für die meisten Probleme gibt es nicht die eine richtige Lösung. Parteien setzen oft an verschiedenen Ursachen an – die eine beim Angebot, die andere bei den Kosten. Weil jede Ursache für sich zählt, können sehr unterschiedliche Programme ähnlich viele Punkte erreichen. Ein Gleichstand ist dann kein Mangel, sondern ein Ergebnis: Beide haben einen tragfähigen Weg.

**Rollen (vorerst ausgesetzt, 25. 10. 2026).** Bis auf Weiteres gibt es keine Rollenwahl: Jede Maßnahme zählt für alle mit demselben Grundwert. Gründe: Modifikatoren lagen nur bei wenigen Maßnahmen vor, das belegte Nachtragen (`/rollen-erfassen`) kostet viel und bringt wenig, und je Rolle verschiedene Punkte wären die angreifbarste Stelle der Methode. Bestehende `rollen_modifikator` bleiben in den Daten und werden geprüft, aber nicht gezählt; die KI erfährt keine Rolle. Wer belegt be- oder entlastet wird, steht bei jedem Lösungsweg unter „Folgen über das Thema hinaus“ (Bereich Verteilung, ohne Punkte). Das Bundesland gilt für die ganze Partie und damit für beide Parteien gleich: Wer gegeneinander spielt, sitzt in der Regel im selben Land, und beide Parteien werden an den Programmen desselben Landes gemessen; der Vergleich aller Parteien („Beste Lösung aller Parteien“) nutzt es ebenso.

**Gleicher Vorschlag, gleiche Bewertung.** Schlagen mehrere Programme denselben Lösungsweg vor – etwa ein Handyverbot an Schulen –, wird er einmal bewertet und begründet (als *Instrument* im Datenkatalog). Die Bewertung gilt dann für jede Partei, jedes Land und jede spätere Wahlperiode, in der er vorkommt; nur Beschreibung, Zitat und Beleg sind je Programm eigene. Im Spiel macht das gemeinsame Instrument Übereinstimmungen sichtbar. Unterscheidet sich ein Vorschlag in einem bewertungsrelevanten Punkt – etwa ein Schulbauprogramm mit Betrag statt ohne –, gilt er als eigener Lösungsweg (Pilotprüfung: [`docs/pilot-miete-auswahl.md`](pilot-miete-auswahl.md)).

### Folgen über das Thema hinaus

Die Punkte messen nur den Beitrag zum Ziel der Betroffenen. Was eine Maßnahme darüber hinaus bewirkt – Kosten für den Staat, Lasten für andere, Folgen für Umwelt und Klima –, zeigt das Spiel als belegte Hinweise in der aufklappbaren Einordnung, **ohne Punkte**: Wie stark solche Folgen zählen sollen, ist genau die politische Abwägung, die das Spiel den Spielenden überlässt.

- **Sechs Bereiche**, nach der Gesetzesfolgenabschätzung der Bundesministerien (§ 44 GGO): öffentliche Haushalte; Wirtschaft, Preise und Verbraucher; Bürokratie und Aufwand; Umwelt, Klima und langfristige Folgen. Ergänzt um zwei Bereiche, die EU-Folgenabschätzung, UN-Nachhaltigkeitsziele und OECD übereinstimmend nennen: Verteilung und soziale Gerechtigkeit; Grundrechte, Gleichbehandlung und Gesundheit.
- **Beide Richtungen:** Jeder Lösungsweg wird in allen sechs Bereichen nach Vor- und nach Nachteilen durchsucht; die Suchanfragen stehen im Protokoll.
- **Nur Wesentliches, nur belegt:** höchstens drei Hinweise je Lösungsweg, je Bereich einer, jeder mit unabhängiger Quelle (Anforderungen wie bei Ursachen) und wörtlichem Beleg im Protokoll. Parteiquellen zählen nie.
- **Am Lösungsweg, ohne Parteinamen:** Hinweise stehen am Instrument und gelten für jede Partei, die es vorschlägt; recherchiert wird ohne Kenntnis der Partei.
- **Geprüft heißt geprüft:** „Keine wesentlichen Folgen belegt“ erscheint nur nach der Prüfung aller Bereiche; ungeprüfte Lösungswege zeigen nichts.

Ablauf und Begründung: [`docs/plan-nebenwirkungen.md`](plan-nebenwirkungen.md).

### Punkte in der Runde

1. Pro Ursache zählen die verschiedenen Lösungswege einer Partei mit abnehmendem Gewicht: der beste voll, der zweite zur Hälfte, der dritte zu einem Viertel und so weiter, zusammen höchstens 9 Punkte – so viel wie eine einzelne Maßnahme mit Bestwerten. Mehrere Maßnahmen zum selben Lösungsweg (Instrument) zählen nur einmal. Begründung und Beispiel im nächsten Abschnitt.
2. Die Rundenpunkte sind die Summe über alle Ursachen, die die Person für ihr Problem bestätigt hat. Höchstens drei einzelne – nicht alle Ursachen des Themas, sonst gewänne bei vagen Problemen, wer zum Thema die meisten Maßnahmen hat. Ausnahme **Symptomgruppe**: Beschreibt die Person eine Folge, die mehrere Ursachen gemeinsam haben, oder erkennt die KI eine Ursache, die zu einer solchen Gruppe gehört, sind alle Ursachen der Gruppe vorausgewählt und zählen nicht zu den drei; die Person kann einzelne abwählen. Ob jemand die Folge oder einen ihrer Gründe schildert, entscheidet die KI nicht verlässlich – deshalb zählt immer die ganze Gruppe. Nennt die KI zugleich eine Ursache außerhalb der Gruppe, kommt die Gruppe nur dazu, wenn mindestens ein Wort der Schilderung zu ihr passt und nicht auch zur anderen Ursache (`docs/plan-symptome.md` → „Beleg für die Gruppe“). Beide Parteien werden an denselben Ursachen gemessen; mehr Ursachen erhöhen die Zahlen, nicht den Vorteil einer Seite. Setzt eine Maßnahme an mehreren der bestätigten Ursachen an, zählt sie bei jeder davon; die Auflösung weist darauf hin.
   **Zuordnung und Bestätigung** (Begründung: `docs/plan-zuordnung.md`): Die KI ordnet in zwei Schritten zu – erst das Thema, dann nur unter dessen Ursachen; je Ursache nennt sie die Wörter der Schilderung, die sie stützen. Vor jeder Wertung sieht die Person die Ursachen des Themas in der Sprache der Betroffenen:
   - Ist die Zuordnung sicher, sind die Ursachen der KI vorausgewählt („So habe ich dich verstanden“); die Person bestätigt („Weiter (n gewählt)“) oder ändert die Auswahl.
   - Ist sie unsicher, ist nichts vorausgewählt („Was davon trifft bei dir zu?“). Unsicher heißt: Die KI ist beim Thema unsicher, ein anderes Thema kommt in Frage, die Schilderung nennt mehrere Probleme aus verschiedenen Themen, die KI ist bei den Ursachen unsicher, oder die nächstliegende Ursache passt nur teilweise (andere Lage als ihr Geltungsbereich, etwa Zahnarzt statt Hausarzt) – dann steht über der Auswahl, was abweicht. Ein Beleg, der kein Wort mit seiner Ursache teilt, verwirft diese Ursache, außer die Schilderung enthält ein Wort, das im Thema nur zu ihr passt; bleibt keine übrig, ist die Zuordnung unsicher. Eine erkannte Symptomgruppe gilt trotz unsicherer Ursachen; nur ein unsicheres Thema verhindert sie.
   - In der Auflösung steht als Überschrift je Ursache der bestätigte Alltagssatz; der Befund mit Quelle steht im aufgeklappten Detail. Die Kurzfassung der KI erscheint nur, wenn die Person ihren Vorschlag unverändert bestätigt hat – sonst die bestätigten Sätze.
   - Immer gibt es „Nichts davon passt“; zu einem anderen Thema wechseln lässt sich nicht, damit niemand zu einem Thema springt, das gar nicht zur Schilderung passt. Dann wird die Runde nicht gewertet, das Spiel sagt, dass dieser Teil des Themas noch nicht erfasst ist, und verweist auf „Thema vorschlagen“ – gespeichert wird nur, was jemand dort ausdrücklich abschickt (Grundprinzip 5).

   Ist keine Ursache erkennbar, fragt das Spiel zusätzlich nach, woran es konkret hakt (zusammen mit Nachfragen zu Forderungen höchstens zweimal); man kann antippen oder weiterschreiben. Bleibt es unklar, wird die Runde nicht gewertet. Bei pauschalen Urteilen über Gruppen gibt es keine Auswahl, nur die Nachfrage nach dem Erlebten.
3. Die höhere Summe bekommt den Spielpunkt. Liegt die niedrigere höchstens 10 % unter der höheren, sind beide **gleichauf** und bekommen den Punkt – wie bei Gleichstand. Bewertungen sind Einschätzungen (siehe „Grenzen der Methode“); ein so knapper Abstand trägt kein Urteil darüber, welche Lösung besser ist, und das Spiel ruft dann keinen Sieger aus. Die Schwelle ist gesetzt wie die Gewichte ½, ¼ …: Über alle Themen und Parteipaare macht sie 5 % der Siege zu „gleichauf“ (Gleichstände insgesamt 17 % statt 12 %) und trifft alle Parteien ähnlich (`scripts/gleichauf-auswertung.ts`, Stand 25. 10. 2026; `docs/plan-duell-regeln.md`).
4. Es gibt keine feste Rundenzahl: Jedes Anliegen ist ein eigenes Duell, danach geht es mit „Neues Thema“ weiter oder mit „Beenden“ zum Endstand. Gesamtsieger ist, wer mehr Runden gewonnen hat. Zusätzlich zeigt jede Runde, welche aller sieben Parteien die beste Lösung hätte – mit allen, die gleichauf damit liegen.

### Mehrere Lösungswege je Ursache

> Punkte je Ursache = beste Maßnahme + ½ × zweitbeste + ¼ × drittbeste + …, höchstens 9

Gezählt werden **Lösungswege**, nicht Textstellen: Je Instrument (gleicher Lösungsweg, siehe „Gleicher Vorschlag, gleiche Bewertung“) zählt nur die beste Maßnahme der Partei; eine Maßnahme ohne Instrument gilt als eigener Weg. Die Wege werden nach ihren Punkten geordnet und mit 1, ½, ¼, ⅛ … gewichtet. Die Summe wird auf eine Nachkommastelle gerundet und bei 9 gedeckelt. Die Auflösung zeigt die Rechnung.

**Beispiel.** Partei A setzt bei einer Ursache mit drei verschiedenen Instrumenten an (6, 4 und 2 Punkte): 6 + 4 × ½ + 2 × ¼ = **8,5**. Partei B hat eine einzige Maßnahme mit Bestwerten: **9**. Partei C hat vier schwache Wege mit je 4 Punkten: 4 + 2 + 1 + 0,5 = **7,5**. Ein durchdachter Mix wird also belohnt, eine sehr gute Einzelmaßnahme bleibt konkurrenzfähig, und Menge allein schlägt Qualität nicht.

**Warum nicht nur die beste Maßnahme?** Bis zum 5. Oktober 2026 zählte je Ursache nur die beste Maßnahme. Das bewertete eine Partei, die ein Problem auf mehreren Wegen angeht, genauso wie eine mit einer einzigen Idee – obwohl beide Programme die Möglichkeit hatten, mehr zu nennen. In den erfassten Bundesprogrammen hat eine Partei bei fast der Hälfte der Ursachen, zu denen sie etwas vorschlägt, mehr als einen Lösungsweg (Stand Oktober 2026).

**Warum nicht einfach alles addieren?** Dann gewänne, wer mehr Einzelforderungen aufschreibt, nicht wer besser ansetzt: Bei bis zu neun Lösungswegen für eine Ursache wären 81 Punkte möglich, eine einzelne Ursache entschiede die ganze Runde, und lange Programme hätten einen Vorteil nur durch ihre Länge.

**Was die Forschung dazu sagt:**

- **Mehrere Instrumente sind oft nötig.** Nach der Tinbergen-Regel braucht jedes eigenständige Ziel ein eigenes Instrument (Tinbergen 1952). Hat ein Problem mehrere Hebel, deckt ein einzelnes Instrument meist nur einen Teil ab.
- **Gute Politik ist ein Mix.** Die Forschung zu Policy-Mixes bewertet Bündel von Instrumenten unter anderem danach, wie umfassend sie die relevanten Ursachen eines Problems abdecken und wie stimmig sie zusammenwirken (Rogge & Reichardt 2016; Howlett & Rayner 2007; OECD 2007). Das spricht dafür, weitere Wege zu belohnen.
- **Instrumente addieren sich nicht einfach.** Mehrere Instrumente für dasselbe Ziel überschneiden sich oft oder heben sich teilweise auf (Fankhauser, Hepburn & Park 2010). Bekanntes Beispiel ist der „Wasserbetteffekt“ im EU-Emissionshandel: Zusätzliche nationale Maßnahmen in den erfassten Sektoren senkten die Emissionen dort insgesamt nicht, solange die Obergrenze des Handels feststand – die frei gewordenen Zertifikate wurden anderswo genutzt; erst die Marktstabilitätsreserve hat das zeitweise geändert (Perino 2018). Deshalb zählt jeder weitere Weg weniger als der vorige.
- **Bewertungsverfahren addieren nur Unabhängiges.** In der Entscheidungstheorie setzt eine einfache Summe voraus, dass sich die Teile nicht gegenseitig beeinflussen (Keeney & Raiffa 1976). Maßnahmen zur selben Ursache erfüllen das am wenigsten; ein abnehmendes Gewicht bildet diesen Zusammenhang vorsichtig ab, ohne jede Wechselwirkung einzeln bewerten zu müssen.
- **Viel Text heißt Wichtigkeit, nicht Qualität.** Die vergleichende Programmforschung (Manifesto Project) misst mit dem Textanteil eines Themas, wie wichtig es einer Partei ist – nicht, wie gut ihre Lösung ist. Der Deckel verhindert, dass Ausführlichkeit allein Punkte bringt.

**Was gesetzt ist.** Die Gewichte ½, ¼ … und der Deckel bei 9 folgen keiner Naturkonstante. Gewählt wurden sie, weil sie einfach nachzurechnen sind, weitere Wege spürbar, aber immer schwächer belohnen und jede Ursache gleich viel wert lassen. Sie gelten für alle Parteien gleich und können nach Prüfung durch den Methodenbeirat geändert werden.

**Literatur**

- Fankhauser, S., Hepburn, C. & Park, J. (2010): Combining multiple climate policy instruments: how not to do it. *Climate Change Economics* 1(3), 209–225.
- Howlett, M. & Rayner, J. (2007): Design principles for policy mixes: cohesion and coherence in 'new governance arrangements'. *Policy and Society* 26(4), 1–18.
- Keeney, R. L. & Raiffa, H. (1976): *Decisions with Multiple Objectives: Preferences and Value Tradeoffs.* New York: Wiley.
- OECD (2007): *Instrument Mixes for Environmental Policy.* Paris: OECD Publishing.
- Perino, G. (2018): New EU ETS Phase 4 rules temporarily puncture waterbed. *Nature Climate Change* 8, 262–264.
- Rogge, K. S. & Reichardt, K. (2016): Policy mixes for sustainability transitions: an extended concept and framework for analysis. *Research Policy* 45(8), 1620–1635.
- Tinbergen, J. (1952): *On the Theory of Economic Policy.* Amsterdam: North-Holland.
- Manifesto Project (WZB): https://manifesto-project.wzb.eu

### Spielmodi, Auswahl und Tipps

1. **Zwei Spielmodi, freie Dauer:**
   - **Parteien-Duell:** Beide Personen wählen vorab zwei unterschiedliche Parteien (und optional ein Bundesland). Je Anliegen zeigt das Spiel beide Seiten mit Punkten je Ursache, den Rundensieger und die beste Lösung aller Parteien. Der Punktestand zählt gewonnene Runden.
   - **Blind-Duell:** Start ohne Parteiwahl (mit optionalem Bundesland). Das Spiel zeigt die zwei Lösungswege mit den meisten Punkten aus allen Parteien – ohne Parteinamen, Parteifarben, Logos, Programmlinks und Punkte, in zufälliger Reihenfolge als Weg A und Weg B; aufklappbar sind vorab nur die neutralen Fachdetails. Beide Personen tippen je Weg, welche Partei dahintersteckt (die Liste nennt immer alle Parteien). Erst danach zeigt das Spiel Parteien, Zitate und Punkte. Ein Tipp ist richtig, wenn die Partei den Weg im Programm hat; jeder richtige Tipp zählt einen Punkt. Wer ohne Tipps auflöst, bekommt in dieser Runde keine Punkte. Der Punktestand zählt richtige Tipps.
   - **Haltungen und Forderungen** bekommen in beiden Modi keine Punkte; im Blind-Duell werden die Parteipositionen nur aufgedeckt.
   - **Einzelduelle ohne Rundenpflicht:** Jedes Anliegen ergibt ein vollständiges Duell mit direktem Abschluss („Neues Thema“ oder „Beenden“). Der Endbildschirm zeigt den Gesamtsieger und alle Runden mit Belegen.
2. **Auswahl der Lösungswege (`src/logic/auswahl.ts`):**
   - Filterung nach bestätigtem Thema, bestätigten Ursachen und Zuständigkeitsebene (gewähltes Bundesland bei `ebene: "land"`, sonst Bund). Maßnahmen mit demselben Instrument werden zu einem Lösungsweg gebündelt; die einzelnen Beschreibungen und Belege bleiben erhalten.
   - Sortierung zuerst nach den **Punkten des Wegs** (Summe über die bestätigten Ursachen), dann nach der Anzahl abgedeckter Ursachen; bei Gleichstand entscheidet ein faires Zufallslos je Duell (injizierbarer Zufallsgenerator/Seed für deterministische Tests). Der erste Weg ist der Hauptweg einer Partei; alle übrigen bleiben unter „Weitere passende Vorschläge“ erreichbar.
   - Bei einem gemeinsamen Instrument zählt im Blind-Duell jede bestätigte Ursache aus den passenden Beiträgen aller Parteien genau einmal. Im Parteien-Duell zählen für jede Seite nur die eigenen Beiträge.
3. **Kompakte Karten & getrennter Prüfstatus:** Jeder Lösungsweg erscheint mobil-first kompakt mit seinen Punkten; der Rechenweg (Wirksamkeit × Umsetzbarkeit), die *sachliche Einordnung* und die *parteibezogenen Belege* sind getrennt aufklappbar. Der Prüfstatus trennt zwischen **Quellenprüfung** (Zitat und Programmseite geprüft) und **fachlicher Bewertung** (KI-Entwurf vs. von Menschen geprüft).

### Bund und Länder

Jede Ursache ist der Ebene zugeordnet, die vor allem dafür zuständig ist: **Bund** (z. B. Asylverfahren, Bürgergeld) oder **Land** (z. B. Lehrkräfte, Schulgebäude). Welche Ebene eine Ursache hat, wird zusammen mit den Ursachen festgelegt.

| Ursache | Bundesland gewählt | Bundesland nicht gewählt |
| --- | --- | --- |
| Ebene Bund | Bundesprogramm | Bundesprogramm |
| Ebene Land | Landesprogramm der Partei in diesem Land | Bundesprogramm |

Es zählt immer genau ein Programm je Partei und Ursache. So hat keine Partei mehr Chancen, nur weil sie in mehr Ländern aktuelle Programme hat. Als aktuell gilt ein Landesprogramm, solange die Wahlperiode läuft, für die es beschlossen wurde. Ein Land steht erst zur Wahl, wenn für alle Parteien das Landesprogramm eingetragen oder begründet ist, dass es keines gibt; ein Thema zählt dort erst, wenn es für alle Parteien mit Programm erfasst ist. Ist eine Partei in dem gewählten Land nicht angetreten oder hat sie dort kein Programm der laufenden Wahlperiode, erklärt das Spiel das transparent („kein aktuelles Landesprogramm“), ohne es als Nachteil auszulegen. Das gewählte Bundesland wird nicht gespeichert.

### Sonderfälle

| Lage in der Datenbank | Anzeige im Spiel | Punkte |
| --- | --- | --- |
| Maßnahme zu den Ursachen vorhanden, geprüft (oder in Testphase/Beta als KI-Entwurf) | Kompakter Lösungsweg; Punkte; sachliche Einordnung (Wirksamkeit/Umsetzbarkeit, Begründung, Forschung, Folgen) und Programmbelege getrennt aufklappbar | nach Bewertung |
| Maßnahmen zum Thema, aber keine zu diesen Ursachen | „Vorschläge zum Thema, aber keiner zu diesen Ursachen“ mit kurzer Erklärung (mit Programmstand und Link) | 0 |
| Programm enthält nichts zum Thema, geprüft (bzw. KI-Entwurf) | „Das Programm enthält keine Maßnahme zu diesem Thema“ + Begründung, was durchsucht wurde | 0 |
| Thema für diese Partei noch nicht vollständig geprüft (und nicht als KI-Entwurf freigeschaltet), oder Programm nach einer später ergänzten Ursache noch nicht durchsucht | „noch nicht erfasst“ – transparent erklärt | Runde wird nicht gewertet |
| Ursache auf Landesebene, Partei hat im gewählten Land kein aktuelles Programm | „kein aktuelles Landesprogramm“ – transparent erklärt | Runde wird nicht gewertet |
| Thema gar nicht in der Datenbank | vorläufige, klar als ungeprüft gekennzeichnete Einschätzung ohne Katalogbelege – anderes Problem nennen oder „Thema vorschlagen“ | keine |
| Spieler:in nennt eine Forderung, die eindeutig einem erfassten Lösungsweg entspricht | Rückfrage nach dem Alltagsproblem als Hauptweg; daneben ein sekundärer Knopf „Direkt diese Forderung anschauen“ zur **Forderungskarte** (welche Parteien den Lösungsweg im Programm haben, Belege, Forschungsstand und Begründung; im Blind-Duell vor der Auflösung ohne Parteibezug) | keine |
| Spieler:in nennt einen Wert oder eine Haltung | respektvoll als persönliche Haltung benannt; neues Problem möglich | keine |
| Spieler:in nennt eine Haltung, die eindeutig eine erfasste Wertfrage berührt (alle Parteien erfasst) | Sekundärer Knopf „Direkt diese Haltung anschauen“: im **Parteien-Duell** die **Haltungskarte** (Position aller sieben Parteien mit Kurzfassung, aufklappbarem Wortlaut, Seite, Zielkonflikten und verwandten Alltagsthemen); im **Blind-Duell** zuerst die parteineutralen „Ja“- und „Nein“-Argumente aus `zielkonflikte`, dann „Parteipositionen aufdecken“ | keine |
| Haltung zu einer Wertfrage, für die noch nicht alle Parteien erfasst sind | keine Karte, nur der Satz zur persönlichen Haltung | keine |
| Spieler:in bleibt nach zwei Nachfragen bei einer Forderung | Forderung wird als verstanden benannt (mit Forderungskarte, sofern erkannt); sie wird nicht zum Problem umgedeutet | keine |
| Spieler:in spricht einer Gruppe die Menschenwürde oder gleiche Rechte ab, ruft zu Gewalt auf oder beleidigt Personen | „Darauf geht das Spiel nicht ein. Magst du ein Problem aus deinem Alltag nennen?“ – ohne Belehrung, ohne Wiedergabe, ohne Karte; neues Anliegen möglich. Gespeichert wird davon nichts | keine |

0 Punkte heißt nur: Im Wahlprogramm mit dem angegebenen Stand steht dazu nichts – nicht, dass sich die Partei nie dazu geäußert hätte. Fehlende Daten kosten keine Partei einen Punkt.

### Grenze

Das Spiel nimmt jede Äußerung ernst, auch zugespitzte. Eine Grenze gibt es nur für Äußerungen, die

- einer Gruppe von Menschen (etwa wegen Herkunft, Religion, Geschlecht, Behinderung oder sexueller Orientierung) die Menschenwürde oder gleiche Rechte absprechen,
- zu Gewalt aufrufen oder
- Personen beleidigen.

Darauf geht das Spiel nicht ein: keine Nachfrage, keine Forderungs- oder Haltungskarte, kein Vergleich. Die Antwort belehrt nicht und gibt die Äußerung nicht wieder, sondern lädt zu einem Problem aus dem Alltag ein. Gespeichert wird davon nichts – wie bei allen Eingaben im Spiel (`docs/datenmodell.md`).

- **Begründung:** Art. 1 GG (Menschenwürde) und Art. 3 GG (Gleichheit). Über Lösungen für Alltagsprobleme lässt sich streiten; ob Menschen gleiche Würde und gleiche Rechte haben, ist im Spiel nicht verhandelbar.
- **Für alle Richtungen gleich.** Es zählt, was gesagt wird, nicht gegen wen oder aus welcher politischen Richtung.
- **Programme werden nicht gefiltert.** Die Grenze gilt für Eingaben von Spielenden. Positionen der Parteien in ihren Programmen werden zitiert und nach denselben Kriterien eingeordnet wie alle anderen, nicht gefiltert.
- **Abgrenzung zum Pauschalurteil.** Ein pauschales Urteil über eine Gruppe („Die … sind alle kriminell“) ist noch kein Grenzfall. Dahinter steckt oft eine Erfahrung oder eine Sorge; deshalb fragt das Spiel nach dem Erlebten – ohne das Urteil zu wiederholen und ohne Ursachen zum Antippen. Im Zweifel wählt die KI diese Nachfrage, nicht die Grenze.

### Forderungen und Haltungen

Nicht jede Äußerung ist ein Alltagsproblem. Wer eine Forderung oder eine Haltung nennt, soll sich nicht abgewiesen fühlen – das Spiel ordnet beides ein, **mit Belegen aus den Programmen, aber ohne Punkte**, mit direktem Abschluss, neben der Rückfrage nach dem konkreten Alltagsproblem dahinter.

- **Forderung oder Haltung?** Eine Forderung nennt einen *Lösungsweg* (wie man etwas erreichen will). Ob ein Mittel wirkt, lässt sich untersuchen – die Forderungskarte zeigt deshalb, wer den Lösungsweg im Programm hat, und den Forschungsstand. Eine Haltung betrifft eine *Wertfrage* (was man überhaupt will). Darüber entscheiden keine Studien – die Haltungskarte zeigt nur, wo die Parteien stehen und welche Ziele gegeneinander stehen.
- **Haltungen im Katalog** sind neutrale Ja/Nein-Fragen, über die vernünftige Menschen verschieden urteilen (etwa „Soll es ein generelles Tempolimit auf Autobahnen geben?“). Aufgenommen wird eine Frage nur, wenn sie in mindestens drei der sieben Bundesprogramme mit erkennbarer Position vorkommt (in der Beta genügen zwei; die Karte sagt dann, dass sich die übrigen Programme nicht erkennbar äußern), keine Tatsachenfrage ist und nicht die Würde oder Gleichberechtigung einer Gruppe zur Abstimmung stellt (siehe „Grenze“). Frage und Beschreibung sind so formuliert, dass sich beide Seiten darin wiederfinden; das prüfen zwei Personen mit unterschiedlicher politischer Haltung.
- **Zwei Phasen wie bei Themen.** Erst werden Frage, Beschreibung und Zielkonflikte festgelegt – ohne Blick in die Programme – und von der Betreiberin freigegeben; erst dann werden die Positionen erfasst. So lässt sich die Frage nicht passend zu den Fundstellen zuschneiden.
- **Zielkonflikte beidseitig.** Jede Haltung nennt zwei bis vier Ziele, mindestens eines je Seite der Frage, jedes mit unabhängiger Quelle (gleiche Anforderungen wie an Ursachen). Die Sätze beschreiben, welche Ziele gegeneinander stehen – sie entscheiden den Konflikt nicht. Im **Blind-Duell** bilden diese parteineutralen „Ja“- und „Nein“-Argumente die Grundlage vor der Aufdeckung.
- **Positionen nur mit Beleg.** Je Partei steht „Ja“ (klar dafür), „Nein“ (klar dagegen), „Teils“ (nur ein Teil oder unter Bedingungen – die Kurzfassung sagt, welcher) oder „Keine Aussage im Programm“ (durchsucht, nichts gefunden – mit Angabe, was durchsucht wurde). Dazu eine Kurzfassung in neutralen eigenen Worten (höchstens 25 Wörter, ohne Parteinamen), das **wörtliche Zitat** zum Aufklappen und der Link auf die Seite im Programm. Bei Haltungen ist der Wortlaut der eigentliche Beleg; eine verkürzte Kurzfassung würde schnell als Unterstellung gelesen. Feinere Skalen gibt es nicht, weil sie wie eine Bewertung wirken würden.
- **Prüfung.** Die Belege prüft die Betreiberin; die Einordnung „Ja“, „Nein“ oder „Teils“ bestätigen zusätzlich mindestens zwei Prüfende, die die Partei nicht sehen (nur das Zitat). Positionen können mit KI-Hilfe entworfen werden; sie sind dann gekennzeichnet und erscheinen vor der Prüfung nur in der Testphase bzw. öffentlichen Beta.
- **Alle sieben oder keine.** Eine Haltungskarte erscheint nur, wenn die Positionen aller sieben Bundesprogramme erfasst und (im regulären Betrieb) geprüft sind. Eine unvollständige Karte würde einzelne Parteien sichtbarer machen als andere. Die KI bekommt nur vollständige Haltungen zur Auswahl.
- **Gleiche Darstellung.** Feste Reihenfolge der Parteien wie im übrigen Spiel, gleiche Farben, keine Ampelfarben für Positionen, keine Hervorhebung einer „richtigen“ Position – und auch keine Hervorhebung der gewählten Parteien.
- **Brücke zum Alltag & direkter Abschluss.** Die Karte bietet verwandte Alltagsthemen zum Weitergehen an und erlaubt zugleich den direkten Abschluss („Neues Thema“ oder „Beenden“).
- **Datenschutz.** Wie bei allen Eingaben im Spiel wird auch bei Forderungen und Haltungen **nichts gespeichert**; im Teilen-Text erscheinen Haltungen nicht.

## Rolle der KI

Die KI ist Übersetzerin, nicht Schiedsrichterin. Sie macht aus einem frei formulierten Satz eine Zuordnung zu Thema, Ursachen, Forderung oder Haltung – mehr nicht.

| Die KI … | Die KI … nicht |
| --- | --- |
| erkennt, ob ein Problem, eine Forderung, eine Haltung oder ein Grenzfall genannt wurde | vergibt Punkte oder bestimmt Sieger |
| gibt eine Forderung neutral wieder und stellt höchstens zwei Nachfragen nach dem Alltagsproblem | wählt Lösungswege aus oder nennt Quellen/Links |
| schlägt für das Problem (oder die Forderung) ein Thema und – in einem zweiten Aufruf nur mit dessen Ursachen und Symptomgruppen – die Ursachen vor, nennt teilweise passende mit einem Satz zur Abweichung; verglichen wird erst, was die Person bestätigt; ordnet eine Forderung – in einem zweiten, kurzen Aufruf nur mit den Lösungswegen dieses Themas – einem davon zu, wenn sie ihm eindeutig entspricht (sonst keinem) | bewertet Parteien oder äußert sich zu ihnen |
| fasst das Problem in einem neutralen Satz zusammen | belehrt oder kommentiert Meinungen |
| greift eine Haltung oder Forderung in eigenen Worten auf und lädt zu einem Alltagsproblem ein | stimmt Haltungen zu oder widerspricht ihnen |
| ordnet eine Haltung einer erfassten Wertfrage zu, wenn sie diese eindeutig berührt (sonst keiner) – nur Nummer und Frage, nicht die Positionen | formuliert oder behauptet Positionen von Parteien |
| erkennt Abwertung von Gruppen, Gewaltaufrufe und Beleidigungen (Grenze) – im Zweifel fragt sie lieber nach | gibt solche Äußerungen wieder oder kommentiert sie |

Technisch abgesichert: Verglichen wird nur, was die Person bestätigt hat. Die KI antwortet in einem festen Format, die Antwort wird geprüft (nur IDs aus dem Katalog, keine Links), Parteinamen in KI-Texten werden entfernt. Punkte, Auswahl und Einordnung stammen ausschließlich aus der kuratierten Datenbank.

## Prüfverfahren

Im regulären Betrieb zählt eine Einordnung erst, wenn mindestens zwei unabhängige Prüfende sie bestätigt haben und alle Belege kontrolliert sind. Bis dahin zeigt das Spiel „noch nicht erfasst“.

```mermaid
flowchart TD
    U["1 · Ursachen festlegen<br/><small>vor dem Blick in die Programme, mit unabhängigen Quellen</small>"]
    M["2 · Maßnahmen erfassen<br/><small>je Partei: Zitat mit Seite oder „keine Maßnahme“</small>"]
    E["3 · Entwurf einordnen<br/><small>ohne Parteinamen, mit kurzer Begründung</small>"]
    B["4 · Blind prüfen<br/><small>mind. 2 Prüfende, getrennt; es zählt der Median</small>"]
    S{"Spannweite ≥ 2?"}
    K["Maßstab klären<br/><small>oder nachfragen</small>"]
    L["5 · Belege prüfen<br/><small>Link, Seite, wörtliches Zitat, Zuordnung zu Ursachen</small>"]
    G["6 · Im regulären Spiel<br/><small>erst wenn alle Einträge der Partei geprüft sind</small>"]
    U --> M --> E --> B --> S
    S -- ja --> K -- neu prüfen --> B
    S -- nein --> L --> G
    G -. "neues Programm oder Fehlermeldung: neu prüfen" .-> M
```

- **Blind prüfen:** Die Prüfenden sehen keine Parteinamen, die Maßnahmen kommen in gemischter Reihenfolge, und niemand sieht die Werte der anderen. Den Entwurf mit Begründung sehen sie erst nach ihrer eigenen Einschätzung.
- **Einmal je Lösungsweg:** Ein Instrument (derselbe Lösungsweg in mehreren Programmen) prüfen die Fachleute einmal, mit den Formulierungen aus allen Programmen vor Augen; das Ergebnis gilt für alle.
- **Median statt Mittelwert:** Je Maßnahme bzw. Instrument zählt der Median auf der 0–3-Skala, getrennt für Wirksamkeit und Umsetzbarkeit. Einzelne Ausreißer verschieben das Ergebnis so kaum.
- **Streit wird geklärt, nicht gemittelt:** Liegen zwei Einschätzungen zwei oder mehr Stufen auseinander, wird der Maßstab geklärt, bevor Werte übernommen werden.
- **KI-Entwürfe:** Die Schritte 2 und 3 (Maßnahmen erfassen, Entwurf einordnen) können mit Hilfe einer KI erstellt werden. Solche Entwürfe sind im Datenkatalog als KI-Entwurf gekennzeichnet (`ki_entwurf`) und zählen im regulären Betrieb erst nach der menschlichen Prüfung. **In der Alpha-/Beta-Phase** (Entscheidung der Betreiberin vom 25. 10. 2026) erscheinen sie auch ungeprüft – zuerst nur mit persönlichem Zugangslink zur geschlossenen Testphase, mit dem Schalter `einstellungen.ki_entwuerfe_oeffentlich` (Migration `20261025000000_ki_entwuerfe_oeffentlich.sql`) auch öffentlich. Sie sind am Ergebnis, in der Zusammenfassung und im Teilen-Text deutlich gekennzeichnet; in den Details unterscheidet die App ehrlich zwischen **Quellenprüfung** (Zitat und Programmseite) und **fachlicher Bewertung** (KI-Entwurf vs. menschlich geprüft). Neue Entwürfe entstehen seit 30. 9. 2026 in festen, getrennten Schritten: Die Ursachen recherchiert eine KI ohne Zugriff auf die Programme; jedes Programm wird getrennt mit denselben Suchbegriffen durchsucht; die Entwurfseinordnung vergibt eine KI, die nur die Maßnahmen ohne Parteinamen in gemischter Reihenfolge sieht (Ablauf: [`daten/README.md` → „Mit KI-Agenten“](../daten/README.md#mit-ki-agenten)). **Schneller Aufbau in der Testphase:** Für die Testphase dürfen auch Ziel, Ursachen und Haltungsfragen per KI-Freigabe (`freigabe.art: "ki"`) festgelegt werden – weiterhin vor dem Blick in die Programme und technisch gesperrt, aber ohne menschliche Bestätigung der Quellen. Im regulären Betrieb zählt erst, was nach menschlicher Freigabe und Prüfung `geprueft` ist. Die Prüfung beginnt bei den Themen, die im Spiel am häufigsten genannt werden.
- **Technisch gesicherte Neutralität beim Entwurf:** Während die Ursachen festgelegt werden, sind die Programme gesperrt (auch für Agenten); Partei-, Fraktions- und Stiftungsserver sind für die KI nie abrufbar. Die Liste für die Einordnung enthält keine Parteinamen, Personen oder Länder; verdächtige Restwörter werden gemeldet. Die einordnende KI entscheidet ohne Parteinamen, an welchen Ursachen eine Maßnahme ansetzt; die Regeln dafür stehen vorher fest. Ursachen oder Ziel und Maßnahmen desselben Themas dürfen sich nicht im selben Schritt ändern. Werte, die jemand mit Kenntnis der Partei vergeben oder geändert hat, sind als „nicht blind“ gekennzeichnet.
- **Nachweis der Prüfung:** Als geprüft gilt ein Eintrag nur mit Datum der Belegprüfung, bei „keine Maßnahme“ zusätzlich mit einer dokumentierten zweiten Suche. Die Ergebnisse der Prüfenden liegen ohne Namen im Quellcode; jede übernommene Einordnung wird automatisch dagegen abgeglichen.
- **Zitate automatisch geprüft:** Ein Programm lädt die Wahlprogramme herunter und prüft, ob jedes wörtliche Zitat auf der Seite steht, auf die der Beleg zeigt (`npm run zitate:pruefen`, auch automatisch bei jeder Datenänderung und wöchentlich). Das fängt vor allem ungenaue oder erfundene Zitate ab.
- **Namen nur mit Einwilligung:** Prüfende werden öffentlich nur genannt, wenn sie zustimmen; sonst heißt es „von n unabhängigen Prüfenden“.
- **Korrigierbar:** Fehler kann jede Person melden, mit Link auf die Stelle im Programm. Parteien können ihre Einträge jederzeit prüfen und eine Stellungnahme schicken.

## Grenzen der Methode

Die Methode ist so fair wie möglich, aber nicht fehlerfrei. Wir benennen ihre Grenzen offen:

- **Programme sind nicht Politik.** Eingeordnet wird, was im Wahlprogramm steht, nicht was eine Partei im Parlament oder in einer Regierung tatsächlich getan hat.
- **Einordnen bleibt Urteil.** Wirksamkeit und Umsetzbarkeit sind fachliche Einschätzungen. Blinde Prüfung, Median und offene Begründungen machen sie nachvollziehbar, aber nicht objektiv. Deshalb zeigt das Spiel zu jeder Punktzahl die Begründung und den Beleg, und knappe Abstände gelten als gleichauf.
- **Die Ursachenliste prägt den Vergleich.** Welche Ursachen ein Thema hat, entscheidet mit, welche Maßnahmen zugeordnet werden. Deshalb werden sie vorab mit unabhängigen Quellen festgelegt, auf verschiedene Perspektiven geprüft und nur in begründeten Ausnahmen ergänzt.
- **Lange Programme haben mehr Fundstellen.** Wir rechnen die Programmlänge nicht heraus, sondern sichern gleich gründliche Suche, gleiche Zuordnung und eine faire Zufallsauswahl bei gleicher Ursachenabdeckung.
- **Belegte Wirkung bevorzugt Erprobtes.** Instrumente, die es schon gibt, sind besser untersucht als neue Ideen. Die Regel „*hilft stark* nur mit belegter Wirkung“ kann neue Vorschläge daher vorsichtiger einstufen. Wir nehmen das in Kauf, weil die Alternative wäre, Versprechen ungeprüft zu glauben.
- **Das Bundesland verändert das Bild.** Bei Landesthemen kann dieselbe Partei in zwei Ländern andere Wege vorschlagen. Das ist gewollt: Landesparteien haben eigene Programme.
- **Folgen für andere werden nicht verrechnet.** Eine Maßnahme kann beim Problem helfen und zugleich teuer sein oder anderen schaden. Das Spiel zeigt solche Folgen belegt an, verrechnet sie aber nicht – sonst müsste es selbst entscheiden, wie viel etwa Klimaschutz gegen Kosten zählt. Auch die Auswahl der sechs Bereiche ist eine Entscheidung; deshalb folgt sie der Gesetzesfolgenabschätzung der Bundesministerien.
- **Ein Spiel ist ein Ausschnitt.** Ob ein einzelnes Thema oder mehrere: Das Spiel beleuchtet konkrete Anliegen und ist kein Gesamturteil über eine Partei – und keine Wahlempfehlung.
- **Auswahl und Formulierung der Haltungen sind selbst Entscheidungen.** Welche Wertfragen das Spiel kennt und wie sie gestellt sind, prägt, was sichtbar wird. Deshalb gelten feste Aufnahmekriterien, Frage und Zielkonflikte werden vor dem Blick in die Programme festgelegt und von zwei Personen mit unterschiedlicher Haltung geprüft.
- **Wo die Grenze verläuft, ist eine Abwägung.** Ob eine Äußerung abwertet oder „nur“ pauschal urteilt, entscheidet im Einzelfall die KI nach festen Regeln. Sie kann sich irren – in beide Richtungen. Deshalb ist die Grenze eng gefasst, im Zweifel wird nachgefragt, und ein Grenzfall kostet niemanden etwas: Man nennt einfach ein anderes Anliegen.
- **Die KI kann falsch zuordnen.** Deshalb zeigt das Spiel vor jedem Vergleich, welchem Thema und welchen Ursachen das Problem zugeordnet wurde, damit Spielende es prüfen und ändern können.

## Stand und Mitmachen

- **Verfügbar:** Die App läuft mit **Parteien-Duell** und **Blind-Duell**, Einzelduellen ohne Rundenpflicht mit Gesamtsieger, Punkten je Ursache, Tipps im Blind-Duell, kompakten Lösungsweg-Karten mit aufklappbarer Einordnung, Forderungs- und Haltungskarten, Wortwolke und Datenschutz ohne Speicherung von Spieleingaben.
- **Aktuelle Bestandszahlen & Prüfstatus:** Konkrete Zahlen zu Themen, Ursachen, Instrumenten, Einzelmaßnahmen, Haltungen sowie die getrennte Ausweisung von *erfasst*, *fachlich geprüft*, *öffentlich spielbar* und *Testphase / Beta (KI-Entwurf)* für Bund und Länder stehen zentral in [`daten/README.md#aktueller-bestand`](../daten/README.md#aktueller-bestand) (reproduzierbar per `npm run daten:bestand`) sowie live in der App unter `#/themen`.
- **Geplant / im Aufbau:** Schrittweise fachliche Prüfung der als KI-Entwurf erfassten Themen und Haltungen durch unabhängige Prüfende, Aufbau weiterer Landesprogramme sowie Gründung des gemeinnützigen Trägervereins „Politik-Duell e. V.“ ([`docs/verein/`](verein/README.md)).

Wir suchen:

- **Prüfende mit Fachwissen** zu einem der Themen, z. B. Wohnen, Gesundheit, Energie, Rente. Aufwand: etwa 20–30 Minuten je Thema, in der App, ohne Konto.
- **Partnerorganisationen**, die die Methode fachlich begleiten, das Spiel in ihren Netzwerken bekannt machen oder es in der politischen Bildung einsetzen.
- **Hinweise auf Fehler** in Maßnahmen, Zitaten oder Ursachen, immer mit Link auf die Quelle.

**Kontakt:** Arne Baron · politik-duell@posteo.de (weitere Angaben im Impressum unter `#/impressum`).
