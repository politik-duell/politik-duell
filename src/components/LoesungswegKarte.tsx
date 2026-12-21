import { useLandName } from '../data/kontext'
import type { Massnahme } from '../data/types'
import type { Loesungsweg } from '../logic/auswahl'
import { punkteWort } from '../logic/bewertung'
import { EVIDENZ_TEXT } from '../logic/forderung'
import { BETREIBER } from '../rechtliches/betreiber'
import { gleicherSatz } from '../spiel'
import {
  bewertungPruefStatus,
  hatBewertungsStufe,
  KI_ENTWURF,
  KI_HINWEIS,
  ProgrammLink,
  quellenPruefStatus,
  StudienLink,
  umsetzbarkeitText,
  wirksamkeitText,
} from './belege'
import { Folgen } from './Folgen'
import { parteiStil } from './stil'

/** E-Mail mit Maßnahme im Betreff – „Fehler melden“ direkt am Beleg, ohne Angaben zur Person. */
export const fehlerLink = (m: Massnahme) =>
  `mailto:${BETREIBER.email}?subject=${encodeURIComponent(`Politik-Duell – Fehler bei Maßnahme ${m.id}`)}&body=${encodeURIComponent(
    `Maßnahme ${m.id}: ${m.beschreibung}\n\nWas stimmt nicht? (Bitte mit Link auf die Stelle im Programm oder die Quelle.)\n`,
  )}`

export interface LoesungswegKarteProps {
  weg: Loesungsweg
  /** Optionale Kopfzeile über der Kurzbeschreibung (z. B. „Weg 1 · CDU/CSU“ oder „Weg A“). */
  label?: string
  /** Parteifarbe für den Akzentrand; wird bei `verdeckt` ignoriert, um Leaks im Blind-Duell auszuschließen. */
  farbe?: string
  /** Gesamtzahl bestätigter Ursachen (für neutralen Hinweis in der fachlichen Einordnung). */
  ursachenGesamt?: number
  /**
   * Blindmodus vor der Auflösung: blendet alle parteibezogenen Details (Parteinamen, Farben,
   * Programmzitate, Programmlinks, parteispezifische Ausgestaltungen, „Fehler melden“) vollständig aus dem DOM aus.
   */
  verdeckt?: boolean
  /**
   * Zeigt bei den parteibezogenen Belegen je Beitrag Name und Farbakzent der Partei an
   * (z. B. nach Auflösung im Blind-Duell oder unter „Weitere Lösungswege / Andere Parteien“).
   * Standard: automatisch true, sobald mehr als eine Partei hinter dem Weg steht.
   */
  zeigeParteiBeiBelegen?: boolean
  /**
   * Punkte und Bewertungsstufen ausblenden – im Blind-Duell, bis beide getippt haben, damit die Punkte erst mit
   * der Auflösung kommen.
   */
  ohnePunkte?: boolean
  /**
   * Kein „KI-Entwurf“-Abzeichen im Kopf – wenn die Auflösung den Prüfstand schon einmal für alle Wege nennt.
   * Der Prüfstatus in „Fachliche Einordnung“ bleibt.
   */
  ohneKiMarke?: boolean
}

/**
 * Punkte eines Lösungswegs mit aufklappbarer Rechnung: Wirksamkeit × Umsetzbarkeit je Ursache, bei mehreren
 * bestätigten Ursachen zusätzlich die Summe.
 */
export function WegPunkte({ weg, ursachenGesamt = 0 }: { weg: Loesungsweg; ursachenGesamt?: number }) {
  const mehrere = weg.abdeckung_anzahl > 1
  return (
    <details className="weg-punkte">
      <summary>
        <strong className="weg-punkte-zahl">{punkteWort(mehrere ? weg.punkteSumme : weg.punkte)}</strong>
        {mehrere && <span className="weg-punkte-zusatz"> aus {weg.abdeckung_anzahl} Ursachen</span>}
        <span className="sr-only"> – Rechnung zeigen</span>
      </summary>
      <p className="duell-rechnung">
        wirkt {weg.wirksamkeitGezaehlt}/3 × umsetzbar {weg.einordnung.umsetzbarkeit ?? 0}/3 ={' '}
        <strong>{weg.punkte}</strong>
        {mehrere
          ? ` je Ursache · ${Object.values(weg.punkteJeUrsache).join(' + ')} = ${weg.punkteSumme}`
          : ursachenGesamt > 1
            ? ` · greift 1 von ${ursachenGesamt} Ursachen auf`
            : ''}
      </p>
    </details>
  )
}

/**
 * Mobile-First-Kompaktkarte für einen Lösungsweg (#163):
 * - Zeigt zunächst nur die gut lesbare Kurzbeschreibung (`instrument.name` bzw. `massnahme.beschreibung`) und die
 *   Punkte (Rechnung auf Tippen), sodass zwei Vorschläge auf dem Smartphone unmittelbar vergleichbar sind.
 * - Öffnet auf Wunsch getrennt:
 *   1. „Fachliche Einordnung“ (parteineutral, jederzeit – im Blind-Duell bereits vor der Entscheidung):
 *      Wirksamkeit & Umsetzbarkeit in Worten (die Ziffern stehen in der Rechnung), Begründung, Forschungsstand,
 *      unabhängige Studie, Folgen/Grenzen über das Thema hinaus und ehrlicher Prüfstatus der fachlichen Bewertung.
 *   2. „Belege & Programm“ / „Programmzitat & Belege“ (im Parteien-Duell sofort, im Blind-Duell strikt erst nach
 *      der Auflösung): parteispezifische Ausgestaltung, wörtliches Zitat (sofern im Datensatz), Programmlink,
 *      ehrliche Quellenprüfung und „Fehler melden“.
 */
export function LoesungswegKarte({
  weg,
  label,
  farbe,
  ursachenGesamt = 0,
  verdeckt = false,
  zeigeParteiBeiBelegen,
  ohnePunkte = false,
  ohneKiMarke = false,
}: LoesungswegKarteProps) {
  const landName = useLandName()
  const { einordnung } = weg
  const hatWirksamkeit = hatBewertungsStufe(einordnung.wirksamkeit)
  const hatUmsetzbarkeit = hatBewertungsStufe(einordnung.umsetzbarkeit)
  const bewertungStatus = bewertungPruefStatus(einordnung)
  const mitParteiKopf = !verdeckt && (zeigeParteiBeiBelegen ?? weg.beitraege.length > 1)
  const hatZitat = !verdeckt && weg.beitraege.some((b) => b.massnahmen.some((m) => Boolean(m.zitat?.trim())))
  const akzentStil = !verdeckt && farbe ? parteiStil(farbe) : undefined
  const kartenKlasse = [
    'loesungsweg-karte',
    !verdeckt && farbe ? 'loesungsweg-karte-partei' : '',
    verdeckt ? 'loesungsweg-karte-verdeckt' : '',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <article className={kartenKlasse} style={akzentStil}>
      {(label || (einordnung.ki_entwurf && !ohneKiMarke)) && (
        <div className="weg-kopf">
          {label && <span className="duell-massnahme-partei">{label}</span>}
          {einordnung.ki_entwurf && !ohneKiMarke && (
            <span className="badge-ungeprueft weg-status-badge" title={KI_HINWEIS}>
              {KI_ENTWURF}
            </span>
          )}
        </div>
      )}

      <p className="weg-kurzbeschreibung">{weg.titel}</p>
      {!ohnePunkte && <WegPunkte weg={weg} ursachenGesamt={ursachenGesamt} />}

      <div className="weg-details-gruppe">
        <details className="weg-details weg-einordnung">
          <summary>Fachliche Einordnung</summary>
          <div className="weg-details-inhalt">
            {!ohnePunkte && (
            <dl className="weg-einschaetzungen">
              <div className="weg-einschaetzung-zeile">
                <dt>Wirksamkeit</dt>
                <dd className={hatWirksamkeit ? 'weg-wert' : 'weg-wert weg-wert-fehlt'}>
                  {wirksamkeitText(einordnung.wirksamkeit)}
                  {hatWirksamkeit && <span className="weg-stufe"> ({einordnung.wirksamkeit}/3)</span>}
                </dd>
              </div>
              <div className="weg-einschaetzung-zeile">
                <dt>Umsetzbarkeit</dt>
                <dd className={hatUmsetzbarkeit ? 'weg-wert' : 'weg-wert weg-wert-fehlt'}>
                  {umsetzbarkeitText(einordnung.umsetzbarkeit)}
                  {hatUmsetzbarkeit && <span className="weg-stufe"> ({einordnung.umsetzbarkeit}/3)</span>}
                </dd>
              </div>
            </dl>
            )}

            {einordnung.begruendung ? (
              <p className="massnahme-begruendung weg-begruendung">{einordnung.begruendung}</p>
            ) : (
              <p className="weg-leer">Keine fachliche Begründung hinterlegt.</p>
            )}

            {(einordnung.evidenz || einordnung.beleg_studie_url) && (
              <p className="weg-evidenz">
                {einordnung.evidenz && (
                  <>
                    <strong>Forschungsstand:</strong> {EVIDENZ_TEXT[einordnung.evidenz]}
                  </>
                )}
                {einordnung.evidenz && einordnung.beleg_studie_url && ' · '}
                {einordnung.beleg_studie_url && <StudienLink url={einordnung.beleg_studie_url} verdeckt={verdeckt} />}
              </p>
            )}

            <Folgen hinweise={einordnung.nebenwirkungen} />

            {ursachenGesamt > 1 && (
              <p className="massnahme-rolle">
                Greift {weg.abdeckung_anzahl} von {ursachenGesamt} bestätigten Ursachen auf.
              </p>
            )}

            <div className="weg-pruefstatus">
              <div className="weg-pruefstatus-kopf">
                <span className="weg-pruefstatus-art">Fachliche Bewertung:</span>{' '}
                <span className={bewertungStatus.vorlaeufig ? 'badge-ungeprueft' : 'badge-geprueft'}>
                  {bewertungStatus.label}
                </span>
              </div>
              <p className="weg-pruefstatus-text">{bewertungStatus.text}</p>
            </div>
          </div>
        </details>

        {!verdeckt && weg.beitraege.length > 0 && (
          <details className="weg-details weg-belege">
            <summary>{hatZitat ? 'Programmzitat & Belege' : 'Belege & Programm'}</summary>
            <div className="weg-details-inhalt">
              {weg.beitraege.map((beitrag) => (
                <div
                  key={beitrag.partei.id}
                  className={mitParteiKopf ? 'weg-beitrag weg-beitrag-partei' : 'weg-beitrag'}
                  style={mitParteiKopf ? parteiStil(beitrag.partei.farbe) : undefined}
                >
                  {mitParteiKopf && (
                    <p className="weg-beitrag-partei-name">
                      <strong title={beitrag.partei.name}>{beitrag.partei.kurzname}</strong>
                    </p>
                  )}
                  {beitrag.massnahmen.map((m) => {
                    const zeigeAusgestaltung =
                      mitParteiKopf || beitrag.massnahmen.length > 1 || !gleicherSatz(weg.titel, m.beschreibung)
                    const quellenStatus = quellenPruefStatus(m)
                    const eigeneStudie =
                      m.beleg_studie_url && m.beleg_studie_url !== einordnung.beleg_studie_url ? m.beleg_studie_url : null
                    return (
                      <div key={m.id} className="weg-beleg-eintrag">
                        {zeigeAusgestaltung && (
                          <p className="weg-ausgestaltung">
                            <span className="weg-ausgestaltung-label">Ausgestaltung im Programm:</span> {m.beschreibung}
                          </p>
                        )}
                        {m.land && <p className="massnahme-rolle">Aus dem Landeswahlprogramm {landName(m.land)}</p>}
                        {m.zitat?.trim() && <blockquote className="beleg-zitat">„{m.zitat.trim()}“</blockquote>}
                        <div className="weg-beleg-aktionen">
                          <ProgrammLink url={m.beleg_programm_url} land={Boolean(m.land)} />
                          {eigeneStudie && <StudienLink url={eigeneStudie} label="Studie" />}
                          <a className="fehler-link" href={fehlerLink(m)}>
                            Fehler melden
                          </a>
                        </div>
                        <div className="weg-pruefstatus">
                          <div className="weg-pruefstatus-kopf">
                            <span className="weg-pruefstatus-art">Quellenprüfung:</span>{' '}
                            <span className={quellenStatus.vorlaeufig ? 'badge-ungeprueft' : 'badge-geprueft'}>
                              {quellenStatus.label}
                            </span>
                          </div>
                          <p className="weg-pruefstatus-text">{quellenStatus.text}</p>
                        </div>
                      </div>
                    )
                  })}
                </div>
              ))}
            </div>
          </details>
        )}
      </div>
    </article>
  )
}
