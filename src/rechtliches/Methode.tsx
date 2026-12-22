import { useEffect, useState } from 'react'
import { supabase } from '../data/quelle'
import { BETREIBER } from './betreiber'
import { UMSETZBARKEIT, WIRKSAMKEIT } from './massstab'

// „So bewerten wir“ (#/methode): offene Methode und Fehlermeldung.
// Die Skalen hier müssen zu den Bewertungen in der Datenbank passen – wer
// Maßnahmen bewertet, richtet sich nach dieser Seite.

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
        Politik-Duell – <strong>Entdecken. Vergleichen. Hinterfragen.</strong> Das Spiel fragt nicht, welche Partei
        sympathischer ist, sondern wer liefert: welche Partei für ein
        konkretes Alltagsproblem die wirksamste und umsetzbare Lösung anbietet. Alle Parteien werden nach denselben
        Kriterien bewertet. Das Ergebnis steht vorher nicht fest: Liefert eine Partei nachweislich die beste Lösung, gewinnt sie – egal welche.
      </p>

      <h2>1. Vom Problem zu den Ursachen</h2>
      <p>
        Jedes Thema (z. B. Miete) hat Ursachen, die wir mit einer Quelle belegen (z. B. „zu wenig Neubau“). Nennst du ein
        Problem, schlägt eine KI ein Thema und die passenden Ursachen vor. Vor jeder Wertung siehst du die Ursachen des
        Themas und bestätigst, was auf dich zutrifft – gewertet wird nur das. Passt nichts davon, wird die Runde nicht
        gewertet, und wir sehen uns an, welche Ursache fehlt. Die KI vergibt keine Punkte, nennt keine Quellen und
        bewertet keine Parteien.
      </p>
      <p>
        Die Ursachen legen wir fest, bevor wir in die Wahlprogramme schauen. Sie beschreiben, was schiefläuft, nicht wie
        es zu beheben ist – so können Lösungen aus ganz unterschiedlichen Richtungen Punkte bekommen. Wir stützen uns auf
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
        Alltagsproblem dahinter; eine Haltung benennt es als Wertfrage, über die man verschieden denken kann. Beides gibt
        keine Punkte. Wurde eine bekannte Forderung oder Haltung erkannt, kannst du sie auf Wunsch auch direkt
        anschauen: als Forderungskarte (welche Programme diesen Weg vorschlagen und was die Forschung dazu sagt) oder als
        Haltungskarte (wo die Parteien zu einer Wertfrage stehen, zu der alle sieben Programme ausgewertet sind – mit
        Wortlaut und Seite im Programm, ohne Richtig oder Falsch – und welche Ziele dabei gegeneinander stehen). Auf Äußerungen, die einer Gruppe die Menschenwürde oder gleiche Rechte absprechen, zu Gewalt
        aufrufen oder Personen beleidigen, geht das Spiel nicht ein (Art. 1 und 3 Grundgesetz) – gleich, aus welcher
        Richtung sie kommen. Gespeichert wird davon nichts. Ein pauschales Urteil über eine Gruppe ist noch
        kein solcher Fall: Dann fragt das Spiel, was du selbst erlebt hast. Die Wahlprogramme der Parteien werden davon
        nicht berührt – sie werden zitiert und nach denselben Kriterien bewertet wie alle anderen.
      </p>

      <h2>2. Maßnahmen aus den Wahlprogrammen</h2>
      <p>
        Für jede Partei erfassen wir die Maßnahmen aus ihrem Wahlprogramm zur Bundestagswahl 2025, die an diesen
        Ursachen ansetzen – mit wörtlichem Zitat, Seitenangabe, Stand des Programms und, wo vorhanden, einer Studie zur
        Wirkung. Jede Bewertung hat eine kurze Begründung, die in der Auflösung angezeigt wird. Ins Spiel kommt ein
        Thema für eine Partei erst, wenn alle Einträge dazu geprüft sind.
      </p>
      <p>
        <strong>In der Beta</strong> zählen auch vorläufige Bewertungen, die eine KI nach dieser Methode ohne
        Parteinamen erstellt hat und die Menschen noch nicht geprüft haben. Sie sind an jedem Ergebnis als „vorläufig“
        gekennzeichnet; bei jeder Maßnahme steht in der Rechnung, ob der KI-Entwurf ohne oder mit Kenntnis der Partei
        entstanden ist. Geprüft wird zuerst, was im Spiel am häufigsten vorkommt.
      </p>
      <p>
        <strong>Was als Maßnahme zählt:</strong> eine Zusage, etwas zu tun. Ein Ziel oder Leitbild ohne Handlung
        („gute Kitas für alle“) und ein bloßer Prüfauftrag zählen nicht; dann zeigen wir, dass das Programm das Ziel
        nennt, aber keine Maßnahme. Wie bestimmt eine Zusage ist, fließt in die Umsetzbarkeit ein. Wie lang ein Programm
        ist, rechnen wir nicht heraus: Wir durchsuchen jedes gleich gründlich und ordnen gleiche Lösungswege überall
        denselben Ursachen zu.
      </p>
      <p>
        <strong>Wer bewertet?</strong> Mindestens zwei, besser drei unabhängige Prüfende mit Fachwissen, die wir
        persönlich einladen. Jede Person bewertet die Maßnahmen eines Themas für sich: ohne Parteinamen, in gemischter
        Reihenfolge und ohne die Bewertungen der anderen zu sehen. Unseren Entwurf mit Begründung sehen sie erst,
        nachdem sie selbst bewertet haben. Je Maßnahme zählt der Median der Einzelwerte, getrennt für Wirksamkeit und
        Umsetzbarkeit; die Punkte ergeben sich erst daraus. Liegen die Einschätzungen weit auseinander, klären wir den
        Maßstab, bevor wir die Werte übernehmen. Schlagen mehrere Programme denselben Lösungsweg vor, wird er einmal
        bewertet – die Bewertung gilt dann für alle Parteien und Länder gleich. Zitat, Seite und Zuordnung zu den
        Ursachen prüfen wir zusätzlich selbst.
      </p>
      <Pruefende />
      <p>
        Wer als unabhängige Prüferin oder unabhängiger Prüfer mitmachen möchte, ist herzlich eingeladen (Kontakt im
        Impressum).
      </p>

      <h2>3. Zwei Kriterien, je 0 bis 3 Punkte</h2>
      <h3>Wirksamkeit: Wie stark hilft die Maßnahme den Betroffenen?</h3>
      <p>
        Jedes Thema hat ein Ziel aus Sicht der Menschen, die das Problem haben – bei Miete etwa: eine passende Wohnung
        finden und die Miete dauerhaft bezahlen können. Wir bewerten, wie stark eine Maßnahme über die Ursache, an der
        sie ansetzt, zu diesem Ziel beiträgt.
      </p>
      <Skala stufen={WIRKSAMKEIT} />
      <p>
        Die höchste Stufe setzt voraus, dass die Wirkung belegt ist – durch übereinstimmende Studien oder Erfahrungen
        anderswo. Kommt die Forschung zu unterschiedlichen Ergebnissen, vergeben wir höchstens 2 und nennen in der
        Begründung beide Seiten. Gemessen wird die erwartete Verbesserung für die Betroffenen, nicht, ob eine Zielzahl
        aus einer Studie genau erreicht wird.
      </p>
      <p>
        Lehnt eine Maßnahme ein Mittel nur ab oder nimmt es zurück, zählt, was sie selbst zum Ziel beiträgt. Ist das
        abgelehnte Mittel nicht selbst Teil des Problems, ist die Wirksamkeit 0 – auch wenn es nur schwach wirkt. Was
        eine Partei stattdessen vorschlägt, bewerten wir als eigene Maßnahme.
      </p>
      <p>
        Fordert ein Programm nur, was bei seiner Veröffentlichung schon vollständig galt, vergeben wir höchstens 1: Für
        die Betroffenen verbessert sich nichts zusätzlich. Das gilt nicht, wenn die Maßnahme das Bestehende erweitert,
        verschärft oder sichert – etwa weil es sonst ausläuft. Was erst danach beschlossen wurde, zählt voll.
      </p>
      <h3>Umsetzbarkeit: Ist sie rechtlich, finanziell und zeitlich realistisch?</h3>
      <Skala stufen={UMSETZBARKEIT} />
      <p>
        Maßstab ist die Regierung der Ebene, aus deren Programm die Maßnahme stammt. Verspricht ein Bundesprogramm etwas,
        wofür die Länder zuständig sind (etwa in der Schule), gibt es 2, wenn der Bund mit Geld, einem Programm oder einer
        Vereinbarung beitragen kann, und 1, wenn nur die Länder es über ihr eigenes Recht regeln können.
      </p>
      <p>
        <strong>Für alle gleich:</strong> Jede Maßnahme zählt für alle mit derselben Bewertung – eine Auf- oder Abwertung
        je nach Lebenslage (etwa für Mieter:innen) gibt es vorerst nicht. Wen eine Maßnahme belegt be- oder entlastet,
        steht bei jedem Lösungsweg unter „Fachliche Einordnung“ bei den Folgen, ohne Punkte.
      </p>

      <h2>4. Punkte in der Runde</h2>
      <ul>
        <li>
          <strong>Zwei Modi, freie Dauer:</strong> Im <em>Parteien-Duell</em> wählt ihr zwei Parteien; die mit der
          höheren Punktzahl gewinnt die Runde. Im <em>Blind-Duell</em> seht ihr die zwei Lösungswege mit den meisten
          Punkten zuerst ohne Parteinamen – in zufälliger Reihenfolge als Weg A und Weg B. Ihr tippt, welche Partei
          dahintersteckt; jeder richtige Tipp bringt einen Punkt, bei gemeinsamen Wegen zählt jede Partei, die den Weg
          im Programm hat. Danach seht ihr Parteien und Punkte. Ihr spielt ein einzelnes Thema oder so viele ihr wollt;
          am Ende zählt, wer öfter vorne lag.
        </li>
        <li>
          Jede Maßnahme bekommt Wirksamkeit × Umsetzbarkeit, also 0 bis 9 Punkte. So bringt eine Maßnahme ohne Wirkung
          keine Punkte, auch wenn sie leicht umzusetzen wäre – und eine wirksame, die sich nicht umsetzen lässt, ebenso
          wenig.
        </li>
        <li>
          Geht eine Partei eine Ursache auf mehreren Wegen an, zählt der beste Weg voll, der zweite zur Hälfte, der
          dritte zu einem Viertel und so weiter – zusammen höchstens 9 Punkte. Beispiel: 6 + 4 × ½ + 2 × ¼ = 8,5. Mehrere
          Maßnahmen zum selben Lösungsweg zählen nur einmal.
        </li>
        <li>
          Warum so? Gute Politik besteht oft aus mehreren Instrumenten, die verschiedene Hebel eines Problems bewegen –
          das soll zählen. Weitere Instrumente für dasselbe Problem überschneiden sich aber oft, und wer nur mehr
          aufschreibt, soll nicht allein deshalb gewinnen. Deshalb zählt jeder weitere Weg weniger, und eine sehr gute
          Einzelmaßnahme bleibt konkurrenzfähig. Die Gründe und die Forschung dazu stehen im Methodenpapier.
        </li>
        <li>
          Die Rundenpunkte sind die Summe über alle Ursachen, die du bestätigt hast (höchstens drei). Parteien setzen oft an verschiedenen Ursachen
          an; so können sehr unterschiedliche Programme ähnlich viele Punkte erreichen.
        </li>
        <li>
          Manche Folgen haben mehrere Ursachen zugleich – „Ich finde keine bezahlbare Wohnung“ etwa zu wenig Neubau, teure
          Neuvermietung und wegfallende Sozialwohnungen. Beschreibst du so eine Folge, zählen alle diese Ursachen (nicht nur
          drei); du kannst einzelne abwählen. Welche Ursachen zu einer Folge gehören, steht fest im Katalog.
        </li>
        <li>
          Die höhere Summe gewinnt die Runde. Liegt die niedrigere höchstens 10 % darunter, sind beide gleichauf, und
          die Runde zählt für beide: So knapp sagt der Abstand nicht, welche Lösung besser ist.
        </li>
        <li>
          Je Partei zeigen wir zuerst den Lösungsweg mit den meisten Punkten zu deinen Ursachen, die weiteren auf
          Wunsch. Haben zwei Wege gleich viele Punkte und decken gleich viele Ursachen ab, entscheidet ein faires
          Zufallslos, welcher oben steht. Schlagen mehrere Parteien denselben Lösungsweg vor, machen wir das sichtbar.
        </li>
        <li>
          Wählt ihr ein Bundesland für die Partie, zählt für beide Parteien bei Ursachen, für die vor allem die Länder zuständig sind (etwa Lehrkräfte oder
          Schulgebäude), das Wahlprogramm der Partei zur letzten Landtagswahl, sonst das Bundesprogramm. Je Partei und
          Ursache zählt immer genau ein Programm. Ist eine Partei in eurem Land nicht angetreten, wird die Runde nicht
          gewertet. Das Bundesland wird nicht gespeichert.
        </li>
        <li>
          Finden wir im Programm keine Maßnahme zu den Ursachen, gibt es 0 Punkte. Das heißt nur: Im Wahlprogramm mit
          dem angegebenen Stand steht dazu nichts – nicht, dass die Partei sich nie dazu geäußert hätte. Steht zum
          ganzen Thema nichts im Programm, halten wir fest, was wir durchsucht haben.
        </li>
        <li>
          Haben wir das Programm einer Partei zu einem Thema noch nicht vollständig ausgewertet und geprüft – auch wenn
          es nur nach einer später ergänzten Ursache noch nicht durchsucht ist –, zeigen wir „noch nicht erfasst“. Dann
          wird die Runde nicht gewertet: Fehlende Daten sollen keiner Partei eine Runde
          kosten. Bei der besten Lösung aller Parteien vergleichen wir nur Parteien, für die das Thema erfasst ist.
        </li>
        <li>
          Zu Themen, die wir noch nicht bewertet haben, gibt es höchstens eine ungeprüfte Einschätzung, ohne Punkte und
          ohne Links. Die Runde zählt dann nicht: Ihr nennt ein anderes Problem oder schlagt das Thema vor.
        </li>
      </ul>

      <h2>5. Folgen über das Thema hinaus</h2>
      <p>
        Die Punkte messen nur, wie gut eine Maßnahme bei deinem Problem hilft. Viele Maßnahmen wirken aber auch
        anderswo: Sie kosten den Staat Geld oder bringen welches ein, belasten oder entlasten andere, verändern den
        Ausstoß von Treibhausgasen. Wie stark solche Folgen zählen sollen, ist eine politische Abwägung – die
        überlassen wir dir. Deshalb zeigen wir sie unter „Einordnung“, rechnen sie aber nicht in die Punkte ein.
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

      <h2>6. Was die Punkte bedeuten – und was nicht</h2>
      <p>
        Die Punkte sind eine Einschätzung nach dieser Methode, bezogen auf einzelne Alltagsprobleme. Sie sind kein
        Gesamturteil über eine Partei und keine Wahlempfehlung. Ein Spiel deckt nur die Probleme ab, die ihr genannt habt.
      </p>

      <h2>7. Offen und korrigierbar</h2>
      <p>
        Alle Bewertungen, Begründungen und Belege stehen im <a href={BETREIBER.quellcode}>öffentlichen Quellcode</a>.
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
