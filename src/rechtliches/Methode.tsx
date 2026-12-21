import { useEffect, useState } from 'react'
import { UMSETZBARKEIT_TEXT, WIRKSAMKEIT_TEXT, type BewertungsStufe } from '../components/belege'
import { supabase } from '../data/quelle'
import { BETREIBER } from './betreiber'
import { UMSETZBARKEIT, WIRKSAMKEIT } from './massstab'

// „So bewerten wir“ (#/methode): offene Methode und Fehlermeldung.
// Die Skalen hier passen zu den Bewertungen in der Datenbank – im Spiel werden sie
// rein sprachlich angezeigt, ohne Punkte, Balken oder automatische Sieger.

/** Nummerierte Skala für die interne Prüfseite (`src/pruefung/Pruefseite.tsx`). */
export function Skala({ stufen }: { stufen: string[] }) {
  return (
    <dl className="skala">
      {stufen.map((text, wert) => (
        <div key={wert}>
          <dt>{wert}</dt>
          <dd>{text}</dd>
        </div>
      ))}
    </dl>
  )
}

const STUFEN: readonly BewertungsStufe[] = [0, 1, 2, 3]

/** Rein sprachliche Darstellung der Bewertungsstufen auf der Methodenseite – ohne Ziffernpunkte. */
function SprachSkala({ titel, erklaerung }: { titel: Record<BewertungsStufe, string>; erklaerung: string[] }) {
  return (
    <dl className="skala-sprachlich">
      {STUFEN.map((stufe) => (
        <div key={stufe}>
          <dt>{titel[stufe]}</dt>
          <dd>{erklaerung[stufe]}</dd>
        </div>
      ))}
    </dl>
  )
}

interface PruefendeJeThema {
  thema_id: number
  thema: string
  anzahl: number
  namen: string[]
}

/** „bewertet von A, B und einer weiteren Person“ – Namen nur mit Einwilligung der Person. */
function bewertetVon({ anzahl, namen }: PruefendeJeThema): string {
  const rest = anzahl - namen.length
  if (namen.length === 0) return anzahl === 1 ? 'einer unabhängigen Person' : `${anzahl} unabhängigen Prüfenden`
  const teile = [...namen, ...(rest > 0 ? [rest === 1 ? 'einer weiteren Person' : `${rest} weiteren Personen`] : [])]
  return teile.length === 1 ? teile[0] : `${teile.slice(0, -1).join(', ')} und ${teile[teile.length - 1]}`
}

/** Wer welche Themen bewertet hat (aus Supabase; ohne Verbindung oder ohne Einträge unsichtbar). */
function Pruefende() {
  const [liste, setListe] = useState<PruefendeJeThema[]>([])
  useEffect(() => {
    let aktiv = true
    void supabase
      ?.rpc('pruefende_oeffentlich')
      .then(({ data }) => aktiv && Array.isArray(data) && setListe(data as PruefendeJeThema[]))
    return () => {
      aktiv = false
    }
  }, [])
  if (!liste.length) return null
  return (
    <ul>
      {liste.map((e) => (
        <li key={e.thema_id}>
          {e.thema}: bewertet von {bewertetVon(e)}
        </li>
      ))}
    </ul>
  )
}

export function Methode() {
  return (
    <article>
      <h1>So bewerten wir</h1>
      <p>
        Politik-Duell – <strong>Entdecken. Vergleichen. Hinterfragen.</strong> Welcher Weg überzeugt dich? Das Spiel
        stellt für konkrete Alltagsprobleme gegenüber, welche Lösungswege die Parteien in ihren Wahlprogrammen
        vorschlagen – mit wörtlichen Belegen und sachlicher Einordnung. Alle Parteien werden nach denselben Kriterien
        betrachtet. Es gibt keine Punkte, keine Ranglisten und keine automatischen Sieger: Am Ende bildet ihr euch
        selbst ein Urteil.
      </p>

      <h2>1. Vom Problem zu den Ursachen</h2>
      <p>
        Jedes Thema (z. B. Miete) hat Ursachen, die wir mit einer Quelle belegen (z. B. „zu wenig Neubau“). Nennst du ein
        Problem, schlägt eine KI ein Thema und die passenden Ursachen vor. Vor jedem Vergleich siehst du die Ursachen
        des Themas und bestätigst, was auf dich zutrifft – verglichen wird nur das. Passt nichts davon, bleibt das
        Thema ohne Vergleich, und du kannst das fehlende Problem vorschlagen. Die KI wählt keine Lösungswege aus, nennt
        keine Quellen und bewertet keine Parteien.
      </p>
      <p>
        Die Ursachen legen wir fest, bevor wir in die Wahlprogramme schauen. Sie beschreiben, was schiefläuft, nicht wie
        es zu beheben ist – so werden Lösungswege aus ganz unterschiedlichen Richtungen sichtbar. Wir stützen uns auf
        Quellen unterschiedlicher Ausrichtung und prüfen, ob die Problemdiagnosen aus der Fachdebatte vorkommen. Eine
        Diagnose, die sich nicht unabhängig belegen lässt, nehmen wir nicht auf – gleich, wer sie vertritt.
      </p>
      <p>
        <strong>Welche Quellen zählen?</strong> Amtliche Statistik und begutachtete Studien immer. Forschungsinstitute
        auch, wenn sie einer Seite nahestehen – dann nennen wir die Ausrichtung. Stiftungen, Thinktanks, Verbände und
        Ministerien zählen nur mit eigenen Daten, und die Ursache braucht dann eine zweite Quelle. Parteien, Fraktionen
        und parteinahe Stiftungen zählen nie.
      </p>
      <p>
        <strong>Wie gut muss eine Ursache belegt sein?</strong> Es gibt drei Stufen: A – amtliche Messung; B –
        repräsentative Befragung oder begutachtete Studie; C – Einschätzung, Prognose oder Verbandsangabe. A oder B
        reicht allein, C nur zusammen mit einer zweiten Quelle aus A oder B. Das gilt gleich für Diagnosen, die wir
        aufnehmen, und für solche, die wir verwerfen.
      </p>
      <p>
        <strong>Das Ziel ist der Maßstab.</strong> Wie die Ursachen prüfen wir auch das Ziel eines Themas darauf, dass
        es keinen Lösungsweg vorgibt. Bevor wir Maßnahmen erfassen, benennen wir die gegenläufigen Lösungswege aus der
        Debatte und suchen in jedem Programm nach allen gleich gründlich – mit denselben Suchbegriffen für alle Parteien.
      </p>
      <p>
        <strong>Später ergänzte Ursachen</strong> sind die Ausnahme. Sie brauchen eine Fachquelle, werden ohne Blick in
        die Programme recherchiert und von einer zweiten Person freigegeben; danach werden alle Programme neu
        durchsucht. Bis dahin gilt die Ursache für alle Parteien als „noch nicht erfasst“. Kommt bei einem Thema mehr
        als ein Drittel der Ursachen nachträglich hinzu, prüfen wir das ganze Thema neu.
      </p>

      <p>
        <strong>Nicht jede Äußerung ist ein Problem.</strong> Nennst du eine Forderung, fragt das Spiel nach dem
        Alltagsproblem dahinter; eine Haltung benennt es als Wertfrage, über die man verschieden denken kann. Wurde eine
        bekannte Forderung oder Haltung erkannt, kannst du sie auf Wunsch auch direkt anschauen: als Forderungskarte
        (welche Programme diesen Weg vorschlagen und was die Forschung dazu sagt) oder als Haltungskarte (wo die
        Parteien dazu stehen und welche Ziele gegeneinander stehen – mit Wortlaut und Seite im Programm, ohne Richtig
        oder Falsch). Auf Äußerungen, die einer Gruppe die Menschenwürde oder gleiche Rechte absprechen, zu Gewalt
        aufrufen oder Personen beleidigen, geht das Spiel nicht ein (Art. 1 und 3 Grundgesetz) – gleich, aus welcher
        Richtung sie kommen. Gespeichert wird davon nichts. Ein pauschales Urteil über eine Gruppe ist noch kein solcher
        Fall: Dann fragt das Spiel, was du selbst erlebt hast. Die Wahlprogramme der Parteien werden davon nicht berührt
        – sie werden zitiert und nach denselben Kriterien eingeordnet wie alle anderen.
      </p>

      <h2>2. Maßnahmen aus den Wahlprogrammen</h2>
      <p>
        Für jede Partei erfassen wir die Maßnahmen aus ihrem Wahlprogramm zur Bundestagswahl 2025, die an diesen
        Ursachen ansetzen – mit wörtlichem Zitat, Seitenangabe, Stand des Programms und, wo vorhanden, einer Studie zur
        Wirkung. Jede fachliche Einordnung hat eine kurze Begründung, die du in der Ansicht aufklappen kannst. Ins
        reguläre Spiel kommt ein Thema für eine Partei erst, wenn alle Einträge dazu geprüft sind.
      </p>
      <p>
        <strong>In der Beta</strong> erscheinen auch vorläufige Einschätzungen, die eine KI nach dieser Methode ohne
        Parteinamen erstellt hat und die Menschen noch nicht geprüft haben. Sie sind klar als „vorläufig“ bzw.
        „KI-Entwurf“ gekennzeichnet; in den Details trennen wir dabei ehrlich zwischen der <em>Quellenprüfung</em>{' '}
        (Zitat und Programmseite) und der <em>fachlichen Bewertung</em> (KI-Entwurf vs. von Menschen geprüft). Geprüft
        wird zuerst, was im Spiel am häufigsten vorkommt.
      </p>
      <p>
        <strong>Was als Maßnahme zählt:</strong> eine Zusage, etwas zu tun. Ein Ziel oder Leitbild ohne Handlung
        („gute Kitas für alle“) und ein bloßer Prüfauftrag zählen nicht; dann zeigen wir, dass das Programm das Ziel
        nennt, aber keine konkrete Maßnahme. Wie bestimmt eine Zusage ist, fließt in die Umsetzbarkeit ein. Wie lang ein
        Programm ist, verzerrt den Vergleich nicht: Wir durchsuchen jedes gleich gründlich und ordnen gleiche
        Lösungswege überall denselben Ursachen zu.
      </p>
      <p>
        <strong>Wer bewertet?</strong> Mindestens zwei, besser drei unabhängige Prüfende mit Fachwissen, die wir
        persönlich einladen. Jede Person schätzt die Maßnahmen eines Themas für sich ein: ohne Parteinamen, in
        gemischter Reihenfolge und ohne die Einschätzungen der anderen zu sehen. Unseren Entwurf mit Begründung sehen
        sie erst, nachdem sie selbst eingeschätzt haben. Je Maßnahme zählt der Median der Einzelwerte, getrennt für
        Wirksamkeit und Umsetzbarkeit. Liegen die Einschätzungen weit auseinander, klären wir den Maßstab, bevor wir
        die Werte übernehmen. Schlagen mehrere Programme denselben Lösungsweg vor, wird er einmal eingeordnet – die
        fachliche Einschätzung gilt dann für alle Parteien und Länder gleich. Zitat, Seite und Zuordnung zu den Ursachen
        prüfen wir zusätzlich selbst.
      </p>
      <Pruefende />
      <p>
        Wer als unabhängige Prüferin oder unabhängiger Prüfer mitmachen möchte, ist herzlich eingeladen (Kontakt im
        Impressum).
      </p>

      <h2>3. Zwei qualitative Kriterien: Wirksamkeit und Umsetzbarkeit</h2>
      <p>
        Jeden Lösungsweg ordnen wir getrennt nach zwei Kriterien ein. Im Spiel zeigen wir diese Einordnung rein
        sprachlich und auf Wunsch aufklappbar – ohne Ziffern, ohne Formel und ohne Balken. (Für den Median der
        Prüfenden und interne Qualitätsanalysen bilden die vier Stufen im Hintergrund eine Skala; sie beeinflusst im
        Spiel weder Auswahl noch Reihenfolge der Lösungswege.)
      </p>
      <h3>Wirksamkeit: Wie stark hilft der Lösungsweg den Betroffenen?</h3>
      <p>
        Jedes Thema hat ein Ziel aus Sicht der Menschen, die das Problem haben – bei Miete etwa: eine passende Wohnung
        finden und die Miete dauerhaft bezahlen können. Wir schätzen ein, wie stark eine Maßnahme über die Ursache, an
        der sie ansetzt, zu diesem Ziel beiträgt.
      </p>
      <SprachSkala titel={WIRKSAMKEIT_TEXT} erklaerung={WIRKSAMKEIT} />
      <p>
        Die höchste Stufe (<em>hilft stark</em>) setzt voraus, dass die Wirkung belegt ist – durch übereinstimmende
        Studien oder Erfahrungen anderswo. Kommt die Forschung zu unterschiedlichen Ergebnissen, vergeben wir höchstens{' '}
        <em>hilft spürbar</em> und nennen in der Begründung beide Seiten. Betrachtet wird die erwartete Verbesserung für
        die Betroffenen, nicht, ob eine Zielzahl aus einer Studie genau erreicht wird.
      </p>
      <p>
        Lehnt eine Maßnahme ein Mittel nur ab oder nimmt es zurück, zählt, was sie selbst zum Ziel beiträgt. Ist das
        abgelehnte Mittel nicht selbst Teil des Problems, lautet die Einschätzung <em>hilft nicht</em> – auch wenn das
        abgelehnte Mittel nur schwach wirkt. Was eine Partei stattdessen vorschlägt, ordnen wir als eigene Maßnahme ein.
      </p>
      <h3>Umsetzbarkeit: Ist der Weg rechtlich, finanziell und zeitlich realistisch?</h3>
      <SprachSkala titel={UMSETZBARKEIT_TEXT} erklaerung={UMSETZBARKEIT} />
      <p>
        Maßstab ist die Regierung der Ebene, aus deren Programm die Maßnahme stammt. Verspricht ein Bundesprogramm etwas,
        wofür die Länder zuständig sind (etwa in der Schule), lautet die Einschätzung <em>umsetzbar mit Aufwand</em>,
        wenn der Bund mit Geld, einem Programm oder einer Vereinbarung beitragen kann, und{' '}
        <em>nur mit großen Hürden</em>, wenn nur die Länder es über ihr eigenes Recht regeln können.
      </p>
      <p>
        <strong>Für alle gleich:</strong> Jede Maßnahme erhält eine einheitliche sachliche Einordnung – eine Auf- oder
        Abwertung je nach Lebenslage (etwa für Mieter:innen) gibt es vorerst nicht. Wen eine Maßnahme belegt be- oder
        entlastet, zeigt die Ansicht unter „Was heißt das für euch?“.
      </p>

      <h2>4. Spielmodi, faire Auswahl und eigene Einschätzung</h2>
      <ul>
        <li>
          <strong>Zwei Modi, freie Dauer:</strong> Im <em>Parteien-Duell</em> wählt ihr vorab zwei Parteien und
          vergleicht ihre Lösungswege direkt mit Belegen. Im <em>Blind-Duell</em> startet ihr ohne Parteiwahl: Ihr
          seht bis zu zwei unterschiedliche Lösungswege ohne Parteinamen. Ihr könnt verdeckt abstimmen oder direkt
          auflösen. Ihr spielt ein einzelnes Thema oder so viele ihr wollt.
        </li>
        <li>
          <strong>Punktefreie, faire Auswahl:</strong> Gefiltert wird nach bestätigtem Thema, bestätigten Ursachen und
          Zuständigkeitsebene (gewähltes Bundesland bei Landesthemen, sonst Bund). Zuerst gezeigt wird der Lösungsweg,
          der die meisten eurer bestätigten Ursachen abdeckt. Bei Gleichstand entscheidet ein faires Zufallslos je Duell
          – unabhängig von Wirksamkeit oder Umsetzbarkeit. Alle weiteren passenden Vorschläge bleiben unter „Weitere
          passende Vorschläge“ erreichbar.
        </li>
        <li>
          <strong>Gemeinsame Lösungswege sichtbar machen:</strong> Schlagen mehrere Parteien denselben Lösungsweg vor,
          bündeln wir ihre Vorschläge. Im Blind-Duell zählt jede bestätigte Ursache, die mindestens einer dieser
          Vorschläge aufgreift, genau einmal. Welche Ausgestaltung die einzelne Partei vorsieht, zeigen wir mit
          Zitaten und Quellen nach der Auflösung.
        </li>
        <li>
          <strong>Eigene Einschätzung statt automatischer Sieger:</strong> Es gibt keine Punktzahlen, keine Balken,
          keine Rundensieger und keine Gleichstandsregeln. Beide Personen wählen am selben Gerät nacheinander verdeckt,
          welcher Weg sie überzeugt. Erst wenn beide gewählt haben, seht ihr die beiden Stimmen. Eine einzelne Stimme
          bleibt auch im Rückblick verdeckt. Ihr könnt jederzeit ohne Einschätzung weiterspielen oder aufhören.
        </li>
        <li>
          <strong>Mehrere Ursachen und Symptomgruppen:</strong> Du kannst bis zu drei Ursachen bestätigen. Manche
          Folgen haben mehrere Ursachen zugleich – „Ich finde keine bezahlbare Wohnung“ etwa zu wenig Neubau, teure
          Neuvermietung und wegfallende Sozialwohnungen. Beschreibst du so eine Folge, sind alle zugehörigen Ursachen
          vorausgewählt; du kannst einzelne abwählen.
        </li>
        <li>
          <strong>Bund und Länder:</strong> Wählt ihr ein Bundesland, zählt bei Ursachen in Länderzuständigkeit (etwa
          Lehrkräfte oder Schulgebäude) das Landtagswahlprogramm, sonst das Bundesprogramm. Ist eine Partei in eurem
          Land nicht angetreten, erklären wir das transparent – es wird niemandem als Niederlage ausgelegt. Das
          Bundesland wird nicht gespeichert.
        </li>
        <li>
          <strong>Lücken und fehlende Daten transparent erklären:</strong> Finden wir im Programm keine passende
          Maßnahme zu den bestätigten Ursachen, sagen wir das offen – das heißt nur, dass im ausgewerteten Wahlprogramm
          mit dem angegebenen Stand nichts dazu steht. Ist ein Thema für eine Partei noch nicht vollständig erfasst,
          zeigen wir „noch nicht erfasst“. Auch weitere Parteien aus dem Katalog lassen sich in fester Reihenfolge
          aufklappen – ohne Rangfolge.
        </li>
        <li>
          <strong>Unbekannte Themen:</strong> Zu Themen außerhalb des Katalogs gibt es höchstens eine kurz
          gekennzeichnete, ungeprüfte Einschätzung ohne Katalogbelege. Ihr könnt direkt ein anderes Problem nennen oder
          das Thema vorschlagen.
        </li>
      </ul>

      <h2>5. Folgen über das Thema hinaus</h2>
      <p>
        Wirksamkeit und Umsetzbarkeit betrachten nur, wie gut eine Maßnahme bei deinem Problem hilft. Viele Maßnahmen
        wirken aber auch anderswo: Sie kosten den Staat Geld oder bringen welches ein, belasten oder entlasten andere,
        verändern den Ausstoß von Treibhausgasen. Wie stark solche Folgen zählen sollen, ist eine politische Abwägung –
        die überlassen wir dir. Deshalb zeigen wir sie aufklappbar in der sachlichen Einordnung, verrechnen sie aber
        nicht zu einer Gesamtnote.
      </p>
      <p>
        Welche Folgen wir betrachten, haben nicht wir erfunden: Grundlage ist die Liste, nach der die
        Bundesministerien die Folgen jedes Gesetzentwurfs darstellen müssen (§ 44 der Gemeinsamen Geschäftsordnung
        der Bundesministerien). Ergänzt haben wir zwei Bereiche, die Folgenabschätzungen der EU, die
        Nachhaltigkeitsziele der Vereinten Nationen und die OECD ebenfalls nennen. So ergeben sich sechs Bereiche:
        Staatshaushalt; Wirtschaft und Preise; Bürokratie; Umwelt und Klima; Verteilung (wer gewinnt, wer zahlt);
        Grundrechte und Gesundheit.
      </p>
      <ul>
        <li>Jeder Lösungsweg wird in allen sechs Bereichen geprüft – nach Vorteilen ebenso wie nach Nachteilen.</li>
        <li>
          Wir nennen höchstens drei Folgen, nur wesentliche, jede mit einer unabhängigen Quelle. Quellen von Parteien,
          Fraktionen oder parteinahen Stiftungen zählen nicht.
        </li>
        <li>
          Die Hinweise gehören zum Lösungsweg, nicht zur Partei: Schlagen mehrere Programme dasselbe vor, steht dort
          dasselbe. Recherchiert wird ohne zu wissen, welche Partei den Weg vorschlägt.
        </li>
        <li>
          Ist nichts Wesentliches belegt, sagen wir das. Steht unter einer Maßnahme gar nichts dazu, haben wir sie
          noch nicht geprüft.
        </li>
      </ul>

      <h2>6. Was das Spiel leistet – und was nicht</h2>
      <p>
        Die gezeigten Lösungswege und fachlichen Einschätzungen beziehen sich immer nur auf die konkret besprochenen
        Alltagsprobleme. Sie sind kein Gesamturteil über eine Partei und keine Wahlempfehlung – welche Wege und
        Abwägungen dich überzeugen, entscheidest du selbst.
      </p>

      <h2>7. Offen und korrigierbar</h2>
      <p>
        Alle Einschätzungen, Begründungen und Belege stehen im <a href={BETREIBER.quellcode}>öffentlichen Quellcode</a>.
        Änderungen sind dort nachvollziehbar und brauchen immer eine Quelle.
      </p>

      <h2 id="fehler">8. Fehler melden</h2>
      <p>
        Ist eine Maßnahme falsch wiedergegeben, fehlt etwas oder ist ein Beleg veraltet? Bitte melde es mit Link auf die
        Stelle im Programm:
      </p>
      <ul>
        <li>
          per E-Mail: <a href={`mailto:${BETREIBER.email}?subject=Politik-Duell%20%E2%80%93%20Fehler`}>{BETREIBER.email}</a>
        </li>
        <li>
          oder öffentlich auf <a href={`${BETREIBER.quellcode}/issues/new`}>GitHub</a>
        </li>
      </ul>
      <p>
        Wir prüfen jede Meldung und korrigieren belegte Fehler so schnell wie möglich. Parteien können ihre Einträge
        jederzeit prüfen und eine Stellungnahme schicken.
      </p>
    </article>
  )
}
