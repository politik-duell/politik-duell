import { useState } from 'react'
import { useDaten } from '../data/kontext'
import type { Loesungsweg } from '../logic/auswahl'
import { punkteWort } from '../logic/bewertung'
import { EVIDENZ_TEXT, forderungskarte } from '../logic/forderung'
import { haltungskarte } from '../logic/haltung'
import { blindWegWertung, STANDARD_SPIELER_NAMEN, tippTreffer, type BlindTipp, type RundenErgebnis } from '../spiel'
import { KI_HINWEIS, StudienLink, VORLAEUFIG_ERKLAERUNG } from './belege'
import { Folgen } from './Folgen'
import { ForderungsKarte } from './ForderungsKarte'
import { HaltungsKarte } from './HaltungsKarte'
import { Kreuzfeld } from './Kreuz'
import { LoesungswegKarte } from './LoesungswegKarte'
import { parteiStil } from './stil'
import { VorschlagFormular } from './ThemaVorschlag'

/** Bestätigte Ursachen (parteineutral – im Blind-Duell vor und nach der Auflösung sichtbar). */
function BestaetigteUrsachen({ runde }: { runde: RundenErgebnis }) {
  const { ursachen } = useDaten()
  const ursachenIds = runde.ursachen_ids ?? []
  if (ursachenIds.length === 0) return null
  const gruppe = runde.symptom !== undefined ? runde.thema?.symptome?.find((g) => g.nr === runde.symptom) : undefined
  const ursache = (id: number) => ursachen.find((u) => u.id === id)

  return (
    <div className="vergleich-ursachen">
      <p className="vergleich-ursachen-titel">
        {ursachenIds.length === 1 ? 'Bestätigte Ursache' : 'Bestätigte Ursachen'}
      </p>
      <ul className="vergleich-ursachen-liste">
        {ursachenIds.map((id) => {
          const u = ursache(id)
          return (
            <li key={id}>
              <span className="vergleich-ursache-text">{u?.alltag ?? u?.beschreibung ?? 'Ursache'}</span>
              {runde.ursachen_belege?.[id] ? (
                <small className="duell-beleg">Deine Worte: „{runde.ursachen_belege[id]}“</small>
              ) : gruppe?.ursachen_ids.includes(id) ? (
                <small className="duell-beleg">Trägt bei zu: „{gruppe.alltag}“</small>
              ) : (
                u?.alltag && <small className="duell-beleg">Von dir bestätigt</small>
              )}
              {u?.alltag && (
                <p className="duell-befund">
                  {u.beschreibung}{' '}
                  <a href={u.quelle_url} target="_blank" rel="noopener noreferrer">
                    Quelle
                  </a>
                </p>
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}

/**
 * Tipps vor der Auflösung: Beide Personen tippen, welche Partei hinter Weg A und Weg B steckt. Je richtigem Tipp
 * gibt es einen Punkt – bei gemeinsamen Wegen zählt jede Partei, die den Weg im Programm hat.
 */
function BlindTipps({
  wege,
  onAufloesen,
}: {
  wege: Loesungsweg[]
  onAufloesen: (tipps?: [BlindTipp, BlindTipp]) => void
}) {
  const { parteien } = useDaten()
  const [tipps, setTipps] = useState<[BlindTipp, BlindTipp]>([
    [null, null],
    [null, null],
  ])
  const setze = (person: 0 | 1, weg: number, parteiId: number | null) =>
    setTipps((alt) => {
      const neu: [BlindTipp, BlindTipp] = [[...alt[0]], [...alt[1]]]
      neu[person][weg] = parteiId
      return neu
    })
  const irgendeinTipp = tipps.some((t) => t.some((x) => x !== null))

  return (
    <section className="blind-tipps" aria-label="Tipps vor der Auflösung">
      <h3>Wer steckt dahinter?</h3>
      <p className="hinweis">
        Tippt beide, welche Partei {wege.length > 1 ? 'hinter Weg A und Weg B' : 'hinter diesem Weg'} steht. Jeder
        richtige Tipp bringt einen Punkt – danach seht ihr Parteien und Punkte.
      </p>
      {STANDARD_SPIELER_NAMEN.map((name, person) => (
        <fieldset key={name} className="blind-tipp-person">
          <legend>{name}</legend>
          {wege.map((weg, w) => (
            <label key={weg.schluessel} className="blind-tipp-feld">
              <span>{blindWegLabel(w, wege.length)}</span>
              <select
                value={tipps[person][w] ?? ''}
                onChange={(e) => setze(person as 0 | 1, w, e.target.value ? Number(e.target.value) : null)}
              >
                <option value="">– kein Tipp –</option>
                {parteien.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.kurzname}
                  </option>
                ))}
              </select>
            </label>
          ))}
        </fieldset>
      ))}
      <div className="knopf-reihe">
        <button type="button" className="knopf" onClick={() => onAufloesen(tipps)} disabled={!irgendeinTipp}>
          Auflösen
        </button>
        <button type="button" className="knopf knopf-zweit" onClick={() => onAufloesen()}>
          Ohne Tipps auflösen
        </button>
      </div>
    </section>
  )
}

/** Nach der Auflösung: die Tipps beider Personen mit richtig/falsch und Punkten. */
function TippErgebnis({ runde }: { runde: RundenErgebnis }) {
  const { parteien } = useDaten()
  const wege = runde.blindAuswahl?.duellWege ?? []
  if (!runde.tipps) {
    return (
      <p className="hinweis blind-ohne-wahl" role="note">
        Ohne Tipps aufgelöst – diese Runde bringt keine Punkte.
      </p>
    )
  }
  const parteiName = (id: number) => parteien.find((p) => p.id === id)?.kurzname ?? '?'
  return (
    <section className="blind-tipps blind-tipps-ergebnis" aria-label="Eure Tipps">
      <h3>Eure Tipps</h3>
      <ul>
        {STANDARD_SPIELER_NAMEN.map((name, person) => {
          const tipp = runde.tipps![person]
          const treffer = tippTreffer(runde, tipp)
          return (
            <li key={name}>
              <strong>{name}:</strong>{' '}
              {wege.map((weg, w) => {
                const id = tipp[w]
                const richtig = id !== null && weg.beitraege.some((b) => b.partei.id === id)
                return (
                  <span key={weg.schluessel} className={id === null ? 'tipp-leer' : richtig ? 'tipp-richtig' : 'tipp-falsch'}>
                    {w > 0 && ' · '}
                    {blindWegLabel(w, wege.length)}: {id === null ? 'kein Tipp' : parteiName(id)}{' '}
                    {id !== null && (richtig ? '✓' : '✗')}
                    <span className="sr-only">{id === null ? '' : richtig ? ' richtig' : ' falsch'}</span>
                  </span>
                )
              })}{' '}
              → <strong>{treffer === 1 ? '1 Punkt' : `${treffer} Punkte`}</strong>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

/** Beschriftung eines gezogenen Blind-Duell-Wegs („Weg A“ / „Weg B“ oder „Lösungsweg“ bei Einzeltreffer). */
export function blindWegLabel(index: number, gesamt: number): string {
  if (gesamt <= 1) return 'Lösungsweg'
  return index === 0 ? 'Weg A' : 'Weg B'
}

/** Aufgedeckte Spalte eines Blind-Duell-Wegs mit allen belegten Parteien, Ausgestaltungen und Quellen. */
function BlindWegAufgeloest({
  weg,
  wegLabel,
  ursachenGesamt,
  vorne,
  vergleich,
}: {
  weg: Loesungsweg
  wegLabel: string
  ursachenGesamt: number
  /** Dieser Weg hat mehr Punkte (oder liegt gleichauf). */
  vorne: boolean
  /** Es gibt zwei Wege zum Vergleichen. */
  vergleich: boolean
}) {
  return (
    <div className={`vergleich-spalte blind-aufgeloest-spalte${vorne ? ' gewinnt' : ''}`}>
      <div className="blind-parteien-kopf">
        <span className="duell-massnahme-partei">{wegLabel}</span>
        <p className="blind-weg-summe">
          <strong>{punkteWort(weg.punkteSumme)}</strong>
          {vergleich && <Kreuzfeld />}
          {vorne && <span className="sr-only"> – liegt vorne</span>}
        </p>
        <div className="blind-partei-liste" aria-label={`Belegte Parteien hinter ${wegLabel}`}>
          {weg.beitraege.map((b) => (
            <span
              key={b.partei.id}
              className="blind-partei-chip"
              style={parteiStil(b.partei.farbe)}
              title={b.partei.name}
            >
              {b.partei.kurzname}
            </span>
          ))}
        </div>
        {weg.beitraege.length > 1 && (
          <p className="blind-mehrere-hinweis">
            Gemeinsamer Ansatz von {weg.beitraege.length} Parteien – etwaige Unterschiede in der Ausgestaltung und alle
            Belege stehen unten.
          </p>
        )}
      </div>
      <LoesungswegKarte
        weg={weg}
        farbe={weg.beitraege.length === 1 ? weg.beitraege[0].partei.farbe : undefined}
        verdeckt={false}
        zeigeParteiBeiBelegen
        ursachenGesamt={ursachenGesamt}
      />
    </div>
  )
}

/** Blind-Duell für ein bestätigtes Alltagsproblem: erst strikt verdeckt mit Tipps, dann Auflösung mit Parteien und Punkten. */
function BlindProblemAnsicht({
  runde,
  land,
  onAufloesen,
}: {
  runde: RundenErgebnis
  land: string | null
  onAufloesen: (tipps?: [BlindTipp, BlindTipp]) => void
}) {
  const auswahl = runde.blindAuswahl
  if (!auswahl) {
    return (
      <section className="ungeprueft">
        <span className="badge-ungeprueft">ungeprüft – Thema noch nicht im Katalog</span>
        <p>Zu diesem Problem liegen noch keine geprüften Daten vor. Deshalb zeigen wir dazu keine Lösungswege und keine Links.</p>
        {runde.einschaetzung && (
          <p className="einschaetzung">
            <strong>Vorläufige Einschätzung (ungeprüft):</strong> {runde.einschaetzung}
          </p>
        )}
        <VorschlagFormular anlass="Soll das Spiel dieses Thema kennen?" />
      </section>
    )
  }

  const aufgeloest = Boolean(runde.blindAufgeloest)
  const { duellWege, weitereWege, unvollstaendigeParteien } = auswahl
  const ursachenIds = runde.ursachen_ids ?? []
  const einzeln = duellWege.length === 1
  const wertung = blindWegWertung(runde)

  if (duellWege.length === 0) {
    return (
      <>
        <section className="duell" aria-label="Blind-Duell">
          <div className="blind-kopf">
            <span>Blind-Duell</span>
          </div>
          <BestaetigteUrsachen runde={runde} />
          <div className="blind-leer">
            <p className="duell-keine">
              Zu diesen bestätigten Ursachen liegt im Katalog derzeit kein passender Lösungsweg vor.
            </p>
            {unvollstaendigeParteien.length > 0 && (
              <p className="beste-hinweis">
                Noch nicht vollständig erfasst{land ? ' (oder ohne aktuelles Landeswahlprogramm)' : ''}:{' '}
                {unvollstaendigeParteien.map((u) => u.partei.kurzname).join(', ')}. Fehlende Daten werden keiner Partei
                als Nachteil ausgelegt.
              </p>
            )}
          </div>
        </section>
      </>
    )
  }

  if (!aufgeloest) {
    return (
      <>
        <section className="duell" aria-label="Blind-Duell: Lösungswege vergleichen">
          <div className="blind-kopf">
            <span>{einzeln ? 'Ein passender Lösungsweg – noch ohne Parteien' : 'Zwei Lösungswege – noch ohne Parteien'}</span>
          </div>
          <BestaetigteUrsachen runde={runde} />
          {einzeln && (
            <p className="blind-einzel-hinweis" role="note">
              Im Katalog liegt zu diesen Ursachen derzeit nur ein passender Lösungsweg vor. Wir zeigen ihn transparent
              einzeln – ohne künstlichen Gegensatz.
            </p>
          )}
          <div className={`vergleich-spalten${einzeln ? ' vergleich-spalten-einzeln' : ''}`}>
            {duellWege.map((weg, i) => (
              <div key={weg.schluessel} className="vergleich-spalte">
                <LoesungswegKarte
                  weg={weg}
                  label={blindWegLabel(i, duellWege.length)}
                  verdeckt
                  ohnePunkte
                  ursachenGesamt={ursachenIds.length}
                />
              </div>
            ))}
          </div>
        </section>

        <BlindTipps wege={duellWege} onAufloesen={onAufloesen} />

        {duellWege.some((w) => w.einordnung.ki_entwurf) && (
          <details className="ki-hinweis" role="note">
            <summary>
              <strong>{KI_HINWEIS}</strong>
            </summary>
            {VORLAEUFIG_ERKLAERUNG} Wie der Entwurf entstanden ist, steht bei jedem Lösungsweg unter „Fachliche
            Einordnung“.
          </details>
        )}
      </>
    )
  }

  return (
    <>
      <TippErgebnis runde={runde} />

      <section className="duell" aria-label="Auflösung im Blind-Duell">
        <div className="blind-kopf blind-kopf-aufgeloest">
          <span>Auflösung: Parteien und Punkte hinter {einzeln ? 'diesem Weg' : 'Weg A und Weg B'}</span>
        </div>
        <BestaetigteUrsachen runde={runde} />
        {einzeln && (
          <p className="blind-einzel-hinweis" role="note">
            Im Katalog lag zu diesen Ursachen genau ein passender Lösungsweg vor.
          </p>
        )}
        <div className={`vergleich-spalten${einzeln ? ' vergleich-spalten-einzeln' : ''}`}>
          {duellWege.map((weg, i) => (
            <BlindWegAufgeloest
              key={weg.schluessel}
              weg={weg}
              wegLabel={blindWegLabel(i, duellWege.length)}
              ursachenGesamt={ursachenIds.length}
              vorne={Boolean(wertung?.vorne[i])}
              vergleich={!einzeln}
            />
          ))}
        </div>
        {!einzeln && wertung && (
          <p className="rundensieger">
            {wertung.vorne[0] && wertung.vorne[1]
              ? wertung.punkte[0] === wertung.punkte[1]
                ? 'Gleichstand – beide Wege sind gleich stark.'
                : 'Fast gleich – höchstens 10 % Abstand.'
              : wertung.vorne[0]
                ? 'Weg A ist der wirksamere Weg.'
                : wertung.vorne[1]
                  ? 'Weg B ist der wirksamere Weg.'
                  : 'Keiner der beiden Wege bringt Punkte.'}
          </p>
        )}
      </section>

      {duellWege.some((w) => w.einordnung.ki_entwurf) && (
        <details className="ki-hinweis" role="note">
          <summary>
            <strong>{KI_HINWEIS}</strong>
          </summary>
          {VORLAEUFIG_ERKLAERUNG} Wie der Entwurf entstanden ist, steht bei jedem Lösungsweg unter „Fachliche
          Einordnung“.
        </details>
      )}

      {(weitereWege.length > 0 || unvollstaendigeParteien.length > 0) && (
        <details className="beste weitere-parteien">
          <summary>
            <span className="beste-titel">Weitere Lösungswege aus dem Katalog</span>
            <span className="beste-kurz">
              {weitereWege.length === 0
                ? 'keine weiteren im Katalog'
                : weitereWege.length === 1
                  ? '1 weiterer Vorschlag'
                  : `${weitereWege.length} weitere Vorschläge`}
            </span>
          </summary>
          {weitereWege.length > 0 ? (
            <div className="weitere-parteien-liste">
              {weitereWege.map((weg) => (
                <LoesungswegKarte
                  key={weg.schluessel}
                  weg={weg}
                  label={weg.beitraege.map((b) => b.partei.kurzname).join(' · ')}
                  farbe={weg.beitraege.length === 1 ? weg.beitraege[0].partei.farbe : undefined}
                  ursachenGesamt={ursachenIds.length}
                  zeigeParteiBeiBelegen
                />
              ))}
            </div>
          ) : (
            <p>Über die oben gezeigten Wege hinaus liegen zu diesen Ursachen keine weiteren Vorschläge im Katalog vor.</p>
          )}
          {unvollstaendigeParteien.length > 0 && (
            <p className="beste-hinweis">
              Noch nicht vollständig erfasst{land ? ' (oder ohne aktuelles Landeswahlprogramm)' : ''}:{' '}
              {unvollstaendigeParteien.map((u) => u.partei.kurzname).join(', ')}. Fehlende Daten werden keiner Partei
              als Nachteil ausgelegt.
            </p>
          )}
        </details>
      )}

      {runde.forderung && (
        <ForderungsKarte
          instrumentId={runde.forderung.instrument_id}
          laender={[land]}
          titel="Deine Forderung"
        />
      )}
    </>
  )
}

/**
 * Blind-Duell für eine reine Haltung (#165):
 * - Vor der Auflösung: kuratierte Streitfrage + parteineutrale Argumente („Ja“ vs. „Nein“ aus `zielkonflikte`)
 *   samt Fachquellen und ein Knopf zum Aufdecken (Haltungen bringen keine Punkte).
 * - Nach der Auflösung: vollständige Haltungskarte (alle Parteipositionen mit Zitaten)
 *   sowie verwandte Alltagsthemen zum Weitergehen.
 */
function BlindHaltungAnsicht({
  runde,
  onAufloesen,
  onThema,
}: {
  runde: RundenErgebnis
  onAufloesen: () => void
  onThema?: (themaId: number) => void
}) {
  const daten = useDaten()
  const karte = runde.haltung ? haltungskarte(daten, runde.haltung.haltung_id) : null
  if (!karte) {
    return (
      <section className="ungeprueft">
        <span className="badge-ungeprueft">Daten unvollständig</span>
        <p>
          Zu dieser Haltung sind noch nicht alle Parteien vollständig erfasst. Deshalb zeigen wir keine unvollständige
          Übersicht – fehlende Daten werden keiner Partei als Nachteil ausgelegt.
        </p>
        <VorschlagFormular anlass="Soll das Spiel diese Haltung vollständig erfassen?" />
      </section>
    )
  }

  const aufgeloest = Boolean(runde.blindAufgeloest)
  const jaArgumente = karte.zielkonflikte.filter((z) => z.seite === 'ja')
  const neinArgumente = karte.zielkonflikte.filter((z) => z.seite === 'nein')

  if (!aufgeloest) {
    return (
      <>
        <section className="haltungskarte blind-haltung" aria-label="Streitfrage im Blind-Duell">
          <span className="duell-massnahme-partei">Streitfrage · noch ohne Parteien</span>
          <h3>{karte.haltung.frage}</h3>
          <p className="meta">{karte.haltung.beschreibung}</p>

          <div className="blind-argumente">
            <div className="blind-argument-spalte">
              <h4>Argumente für „Ja“</h4>
              <ul>
                {jaArgumente.map((z, i) => (
                  <li key={i}>
                    {z.text}{' '}
                    <span className="belege">
                      <a href={z.quelle_url} target="_blank" rel="noopener noreferrer">
                        Quelle
                      </a>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="blind-argument-spalte">
              <h4>Argumente für „Nein“</h4>
              <ul>
                {neinArgumente.map((z, i) => (
                  <li key={i}>
                    {z.text}{' '}
                    <span className="belege">
                      <a href={z.quelle_url} target="_blank" rel="noopener noreferrer">
                        Quelle
                      </a>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <p className="meta">
            Parteineutrale Argumente und Fachquellen zu beiden Seiten. Redet kurz darüber – dann deckt die
            Parteipositionen samt Programmzitaten auf. Haltungen bringen keine Punkte.
          </p>
        </section>

        <div className="knopf-reihe">
          <button type="button" className="knopf" onClick={onAufloesen}>
            Parteipositionen aufdecken
          </button>
        </div>
      </>
    )
  }

  return (
    <>
      <HaltungsKarte haltungId={karte.haltung.id} onThema={onThema} />
    </>
  )
}

/**
 * Blind-Duell für eine direkt geöffnete Forderung (`art === 'forderung'`):
 * - Vor der Auflösung: neutraler Lösungsweg + fachliche Einordnung ohne Parteien + Knopf zum Aufdecken (ohne Punkte).
 * - Nach der Auflösung: vollständige Forderungskarte mit allen belegten Parteien.
 */
function BlindForderungAnsicht({
  runde,
  land,
  onAufloesen,
}: {
  runde: RundenErgebnis
  land: string | null
  onAufloesen: () => void
}) {
  const daten = useDaten()
  const laender = [land]
  const karte = runde.forderung ? forderungskarte(daten, runde.forderung.instrument_id, laender) : null
  if (!karte || !runde.forderung) {
    return (
      <section className="ungeprueft">
        <span className="badge-ungeprueft">Daten fehlen</span>
        <p>
          Zu dieser Forderung liegen noch keine vollständigen Katalogdaten vor. Fehlende Daten werden keiner Partei als
          Nachteil ausgelegt.
        </p>
        <VorschlagFormular anlass="Soll das Spiel diese Forderung kennen?" />
      </section>
    )
  }

  const aufgeloest = Boolean(runde.blindAufgeloest)
  const { instrument } = karte

  if (!aufgeloest) {
    return (
      <>
        <section className="forderungskarte blind-forderung" aria-label="Forderung im Blind-Duell">
          <span className="duell-massnahme-partei">Forderung · noch ohne Parteien</span>
          <p className="forderung-name">{instrument.name}</p>
          <p className="blind-einzel-hinweis">
            Diese Forderung entspricht einem einzelnen Lösungsweg – wir zeigen ihn zuerst ohne Parteien.
          </p>
          {(instrument.evidenz || instrument.begruendung || instrument.beleg_studie_url || instrument.nebenwirkungen?.length) && (
            <details className="weg-details weg-einordnung">
              <summary>Fachliche Einordnung</summary>
              <div className="weg-details-inhalt">
                {instrument.evidenz && (
                  <p className="weg-evidenz">
                    <strong>Forschungsstand:</strong> {EVIDENZ_TEXT[instrument.evidenz]}
                  </p>
                )}
                {instrument.begruendung && <p className="massnahme-begruendung weg-begruendung">{instrument.begruendung}</p>}
                {instrument.beleg_studie_url && <StudienLink url={instrument.beleg_studie_url} verdeckt />}
                <Folgen hinweise={instrument.nebenwirkungen} />
              </div>
            </details>
          )}
        </section>

        <div className="knopf-reihe">
          <button type="button" className="knopf" onClick={onAufloesen}>
            Parteien aufdecken
          </button>
        </div>
      </>
    )
  }

  return (
    <>
      <ForderungsKarte instrumentId={runde.forderung.instrument_id} laender={laender} titel="Deine Forderung" />
      {runde.status === 'unvollstaendig' && (
        <p className="hinweis hinweis-daten" role="note">
          Für mindestens eine Partei liegen zu dieser Forderung noch nicht alle Programmdaten vor. Fehlende Daten werden
          keiner Partei als Nachteil ausgelegt.
        </p>
      )}
    </>
  )
}

export function BlindDuell({
  runde,
  land = null,
  onAufloesen,
  onThema,
}: {
  runde: RundenErgebnis
  land?: string | null
  /** Parteien aufdecken – im Problem-Duell mit den Tipps beider Personen, sonst ohne. */
  onAufloesen: (tipps?: [BlindTipp, BlindTipp]) => void
  onThema?: (themaId: number) => void
}) {
  const art = runde.art ?? 'problem'
  if (art === 'haltung') {
    return (
      <BlindHaltungAnsicht
        runde={runde}
        onAufloesen={() => onAufloesen()}
        onThema={onThema}
      />
    )
  }
  if (art === 'forderung') {
    return (
      <BlindForderungAnsicht
        runde={runde}
        land={land}
        onAufloesen={() => onAufloesen()}
      />
    )
  }
  return (
    <BlindProblemAnsicht
      runde={runde}
      land={land}
      onAufloesen={onAufloesen}
    />
  )
}
