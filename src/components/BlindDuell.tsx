import { useDaten } from '../data/kontext'
import type { Loesungsweg } from '../logic/auswahl'
import { EVIDENZ_TEXT, forderungskarte } from '../logic/forderung'
import { haltungskarte } from '../logic/haltung'
import {
  blindForderungOptionen,
  blindOptionen,
  einschaetzungText,
  haltungOptionen,
  STANDARD_SPIELER_NAMEN,
  type EinschaetzungOptionen,
  type RundenEinschaetzung,
  type RundenErgebnis,
} from '../spiel'
import { KI_HINWEIS, StudienLink, VORLAEUFIG_ERKLAERUNG } from './belege'
import { EigeneEinschaetzung } from './EigeneEinschaetzung'
import { Folgen } from './Folgen'
import { ForderungsKarte } from './ForderungsKarte'
import { HaltungsKarte } from './HaltungsKarte'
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

/** Zeigt nach der Auflösung die getroffenen Entscheidungen nebeneinander (oder den Hinweis bei Direkt-Auflösung). */
function BlindEntscheidungen({
  wert,
  optionen,
  titel,
  onChange,
}: {
  wert: RundenEinschaetzung
  optionen: EinschaetzungOptionen
  titel: string
  onChange: (neu: RundenEinschaetzung) => void
}) {
  const [wahlA, wahlB] = wert
  if (wahlA !== null && wahlB !== null) {
    return (
      <EigeneEinschaetzung
        spielerNamen={STANDARD_SPIELER_NAMEN}
        optionen={optionen}
        wert={wert}
        onChange={onChange}
        titel={titel}
        hinweis="Eure unabhängigen Entscheidungen vor der Auflösung:"
        erlaubeReset={false}
      />
    )
  }
  if (wahlA !== null || wahlB !== null) {
    const person = wahlA !== null ? STANDARD_SPIELER_NAMEN[0] : STANDARD_SPIELER_NAMEN[1]
    const wahl = (wahlA ?? wahlB)!
    return (
      <p className="hinweis blind-ohne-wahl" role="note">
        Direkt aufgelöst · {person}: <strong>{einschaetzungText(wahl, optionen)}</strong>.
      </p>
    )
  }
  return (
    <p className="hinweis blind-ohne-wahl" role="note">
      Direkt aufgelöst (ohne vorherige Einschätzung).
    </p>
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
}: {
  weg: Loesungsweg
  wegLabel: string
  ursachenGesamt: number
}) {
  return (
    <div className="vergleich-spalte blind-aufgeloest-spalte">
      <div className="blind-parteien-kopf">
        <span className="duell-massnahme-partei">{wegLabel}</span>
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

/** Blind-Duell für ein bestätigtes Alltagsproblem: erst strikt verdeckt, dann Auflösung mit allen Parteien. */
function BlindProblemAnsicht({
  runde,
  land,
  onEinschaetzung,
  onAufloesen,
}: {
  runde: RundenErgebnis
  land: string | null
  onEinschaetzung: (neu: RundenEinschaetzung) => void
  onAufloesen: () => void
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
  const optionen = blindOptionen(auswahl)
  const einzeln = duellWege.length === 1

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
                  ursachenGesamt={ursachenIds.length}
                />
              </div>
            ))}
          </div>
        </section>

        <EigeneEinschaetzung
          spielerNamen={STANDARD_SPIELER_NAMEN}
          optionen={optionen}
          wert={runde.eigeneEinschaetzung}
          onChange={onEinschaetzung}
          titel={einzeln ? 'Überzeugt euch dieser Weg?' : 'Welcher Weg überzeugt euch?'}
          hinweis="Entscheidet unabhängig, bevor die Parteien sichtbar werden. Die erste Wahl bleibt verdeckt – nach der zweiten Wahl wird automatisch aufgelöst."
          onDirektAufloesen={onAufloesen}
        />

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
      <BlindEntscheidungen
        wert={runde.eigeneEinschaetzung}
        optionen={optionen}
        titel="Eure Entscheidungen"
        onChange={onEinschaetzung}
      />

      <section className="duell" aria-label="Auflösung im Blind-Duell">
        <div className="blind-kopf blind-kopf-aufgeloest">
          <span>Auflösung: Belegte Parteien hinter {einzeln ? 'diesem Weg' : 'Weg A und Weg B'}</span>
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
            />
          ))}
        </div>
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
 *   samt Fachquellen + verdeckte Zwei-Personen-Abstimmung (Ja / Nein / Beides nachvollziehbar / Unsicher).
 * - Nach der Auflösung: beide Entscheidungen + vollständige Haltungskarte (alle Parteipositionen mit Zitaten)
 *   sowie verwandte Alltagsthemen zum Weitergehen.
 */
function BlindHaltungAnsicht({
  runde,
  onEinschaetzung,
  onAufloesen,
  onThema,
}: {
  runde: RundenErgebnis
  onEinschaetzung: (neu: RundenEinschaetzung) => void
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
  const optionen = haltungOptionen()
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
            Parteineutrale Argumente und Fachquellen zu beiden Seiten. Nach eurer Abstimmung werden alle
            Parteipositionen samt Programmzitaten aufgedeckt.
          </p>
        </section>

        <EigeneEinschaetzung
          spielerNamen={STANDARD_SPIELER_NAMEN}
          optionen={optionen}
          wert={runde.eigeneEinschaetzung}
          onChange={onEinschaetzung}
          titel="Wie steht ihr zu dieser Frage?"
          hinweis="Stimmt nacheinander verdeckt ab. Sobald beide gewählt haben, werden alle Parteipositionen aufgedeckt."
          frageText={(name) => `${name}: Wie stehst du zu dieser Frage?`}
          onDirektAufloesen={onAufloesen}
        />
      </>
    )
  }

  return (
    <>
      <BlindEntscheidungen
        wert={runde.eigeneEinschaetzung}
        optionen={optionen}
        titel="Eure Abstimmung"
        onChange={onEinschaetzung}
      />
      <HaltungsKarte haltungId={karte.haltung.id} onThema={onThema} />
    </>
  )
}

/**
 * Blind-Duell für eine direkt geöffnete Forderung (`art === 'forderung'`):
 * - Vor der Auflösung: neutraler Lösungsweg + fachliche Einordnung ohne Parteien + verdeckte Einschätzung.
 * - Nach der Auflösung: Entscheidungen + vollständige Forderungskarte mit allen belegten Parteien.
 */
function BlindForderungAnsicht({
  runde,
  land,
  onEinschaetzung,
  onAufloesen,
}: {
  runde: RundenErgebnis
  land: string | null
  onEinschaetzung: (neu: RundenEinschaetzung) => void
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
  const optionen = blindForderungOptionen()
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
                {instrument.beleg_studie_url && <StudienLink url={instrument.beleg_studie_url} />}
                <Folgen hinweise={instrument.nebenwirkungen} />
              </div>
            </details>
          )}
        </section>

        <EigeneEinschaetzung
          spielerNamen={STANDARD_SPIELER_NAMEN}
          optionen={optionen}
          wert={runde.eigeneEinschaetzung}
          onChange={onEinschaetzung}
          titel="Überzeugt euch diese Forderung?"
          hinweis="Entscheidet zuerst unabhängig ohne Parteinamen. Nach der zweiten Wahl seht ihr, welche Parteien diesen Weg im Programm haben."
          onDirektAufloesen={onAufloesen}
        />
      </>
    )
  }

  return (
    <>
      <BlindEntscheidungen
        wert={runde.eigeneEinschaetzung}
        optionen={optionen}
        titel="Eure Entscheidungen"
        onChange={onEinschaetzung}
      />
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
  onEinschaetzung,
  onAufloesen,
  onThema,
}: {
  runde: RundenErgebnis
  land?: string | null
  onEinschaetzung: (neu: RundenEinschaetzung) => void
  onAufloesen: () => void
  onThema?: (themaId: number) => void
}) {
  const art = runde.art ?? 'problem'
  if (art === 'haltung') {
    return (
      <BlindHaltungAnsicht
        runde={runde}
        onEinschaetzung={onEinschaetzung}
        onAufloesen={onAufloesen}
        onThema={onThema}
      />
    )
  }
  if (art === 'forderung') {
    return (
      <BlindForderungAnsicht
        runde={runde}
        land={land}
        onEinschaetzung={onEinschaetzung}
        onAufloesen={onAufloesen}
      />
    )
  }
  return (
    <BlindProblemAnsicht
      runde={runde}
      land={land}
      onEinschaetzung={onEinschaetzung}
      onAufloesen={onAufloesen}
    />
  )
}
