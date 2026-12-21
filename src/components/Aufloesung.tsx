import { useDaten, useLandName } from '../data/kontext'
import type { ParteiAuswahl } from '../logic/auswahl'
import { forderungskarte } from '../logic/forderung'
import { fuerEuchAusAuswahl } from '../logic/fuerEuch'
import { haltungskarte } from '../logic/haltung'
import { abdeckungHinweis } from '../logic/ohneTreffer'
import {
  gleicherSatz,
  kurzfassungIstEingabe,
  parteiOptionen,
  type RundenEinschaetzung,
  type RundenErgebnis,
  type Spieler,
} from '../spiel'
import {
  KI_ENTWURF,
  KI_HINWEIS,
  MassnahmeBelege,
  NICHT_BLIND,
  VORLAEUFIG,
  VORLAEUFIG_ERKLAERUNG,
} from './belege'
import { BlindDuell } from './BlindDuell'
import { EigeneEinschaetzung } from './EigeneEinschaetzung'
import { ForderungsKarte } from './ForderungsKarte'
import { HaltungsKarte } from './HaltungsKarte'
import { KiMarke } from './KiText'
import { KI_ERZEUGT } from './kiKennzeichnung'
import { LoesungswegKarte } from './LoesungswegKarte'
import { parteiStil } from './stil'
import { VorschlagFormular } from './ThemaVorschlag'

// Gemeinsame Bausteine liegen in belege.tsx (auch die Forderungskarte nutzt sie); hier weiter exportiert.
export { KI_ENTWURF, KI_HINWEIS, MassnahmeBelege, NICHT_BLIND, VORLAEUFIG }

/** Belege aller gefundenen Maßnahmen einer Seite, dedupliziert nach Programm- und Studienlink. */
export function AuswahlBelege({ seite }: { seite: ParteiAuswahl }) {
  const massnahmen = seite.wege.flatMap((w) => w.beitraege.flatMap((b) => b.massnahmen))
  const einmal = massnahmen.filter(
    (m, i, alle) =>
      alle.findIndex(
        (x) => x.beleg_programm_url === m.beleg_programm_url && (x.beleg_studie_url ?? null) === (m.beleg_studie_url ?? null),
      ) === i,
  )
  if (!einmal.length) return null
  return (
    <ul className="belege-liste">
      {einmal.map((m) => (
        <li key={m.id}>
          <MassnahmeBelege massnahme={m} />
        </li>
      ))}
    </ul>
  )
}

/** Links zu den Programmen der Partei (Bund, ggf. Länder) – zum schnellen Selbstprüfen, wo nichts gefunden wurde. */
function ProgrammLinks({ seite, mitStand = false }: { seite: ParteiAuswahl; mitStand?: boolean }) {
  const landName = useLandName()
  const programme = seite.programme.length
    ? seite.programme
    : [{ land: null, url: seite.partei.programm_url, stand: seite.partei.programm_stand }]
  return (
    <span className="belege">
      {programme.map((p, i) => (
        <span key={p.land ?? 'bund'}>
          {i > 0 && ' · '}
          <a href={p.url} target="_blank" rel="noopener noreferrer">
            {p.land ? `Landeswahlprogramm ${landName(p.land)}` : 'Wahlprogramm'}
            {mitStand && p.stand ? ` (Stand ${standText(p.stand)})` : ''}
          </a>
        </span>
      ))}
    </span>
  )
}

const standText = (iso: string) =>
  new Date(iso).toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' })

/** Kopf einer Seite im Vergleich: Partei, Spieler:in und ggf. transparente Status-Hinweise (ohne Punkte oder Sieger). */
function VergleichKopf({
  seite,
  spielerName,
  seiteKey,
}: {
  seite: ParteiAuswahl
  spielerName: string
  seiteKey: 'a' | 'b'
}) {
  const landName = useLandName()
  const hinweis = abdeckungHinweis(seite, landName)
  return (
    <div className={`duell-partei duell-partei-offen duell-${seiteKey}`} style={parteiStil(seite.partei.farbe)}>
      <span className="duell-spieler">{spielerName}</span>
      <h3 title={seite.partei.name}>{seite.partei.kurzname}</h3>
      {(hinweis?.badge || seite.ki_entwurf) && (
        <span className="duell-marke">
          {hinweis?.badge && <span className="badge-ungeprueft">{hinweis.badge}</span>}
          {seite.ki_entwurf && (
            <span className="badge-ungeprueft" title={KI_HINWEIS}>
              {VORLAEUFIG}
            </span>
          )}
        </span>
      )}
    </div>
  )
}

/** Spalte einer Partei im direkten Vergleich: kompakter Hauptweg, optionale weitere Vorschläge und transparente Hinweise. */
function ParteiSpalte({
  seite,
  wegLabel,
  ursachenGesamt,
}: {
  seite: ParteiAuswahl
  wegLabel: string
  ursachenGesamt: number
}) {
  const landName = useLandName()
  const hinweis = abdeckungHinweis(seite, landName)
  const durchsuchtBegruendung = seite.programme
    .map((p) => p.abdeckung.begruendung)
    .filter((b): b is string => Boolean(b))

  return (
    <div className="duell-massnahme vergleich-spalte" style={parteiStil(seite.partei.farbe)}>
      {seite.hauptweg ? (
        <>
          <LoesungswegKarte weg={seite.hauptweg} label={wegLabel} ursachenGesamt={ursachenGesamt} />
          {seite.weitereWege.length > 0 && (
            <details className="weitere-wege">
              <summary>
                Weitere passende Vorschläge ({seite.weitereWege.length})
              </summary>
              <div className="weitere-wege-liste">
                {seite.weitereWege.map((w) => (
                  <LoesungswegKarte key={w.schluessel} weg={w} ursachenGesamt={ursachenGesamt} />
                ))}
              </div>
            </details>
          )}
          {hinweis && (
            <p className="vergleich-teilhinweis">
              <strong>{hinweis.kurz}:</strong> {hinweis.lang}
            </p>
          )}
        </>
      ) : (
        <>
          <span className="duell-massnahme-partei">{wegLabel}</span>
          <p className="duell-keine">{hinweis?.kurz ?? 'Keine passende Maßnahme im Programm.'}</p>
          {hinweis && <p className="vergleich-teilhinweis">{hinweis.lang}</p>}
          {durchsuchtBegruendung.map((b, i) => (
            <p key={i} className="keine-begruendung">
              Durchsucht: {b}
            </p>
          ))}
          <ProgrammLinks seite={seite} mitStand={seite.abdeckungStatus === 'vollstaendig'} />
        </>
      )}
    </div>
  )
}

/**
 * Offener, punktefreier Vergleich beider Parteien nach der Ursachenbestätigung (#162).
 * Keine Punktzahlen, keine Balken, keine Siegerkreuze, keine 10-%-Gleichstände.
 */
function ParteienVergleich({ runde, spieler }: { runde: RundenErgebnis; spieler: [Spieler, Spieler] }) {
  const { ursachen } = useDaten()
  const landName = useLandName()
  const auswahl = runde.auswahl!
  const [seiteA, seiteB] = auswahl.seiten
  const gruppe = runde.symptom !== undefined ? runde.thema?.symptome?.find((g) => g.nr === runde.symptom) : undefined
  const ursachenIds = runde.ursachen_ids ?? []
  const ursache = (id: number) => ursachen.find((u) => u.id === id)
  const landZaehlt = ursachenIds.some((id) => ursache(id)?.ebene === 'land')
  const seitenText = (s: Spieler) => [s.name, landZaehlt && s.land ? landName(s.land) : null].filter(Boolean).join(' · ')
  const beideMitWeg = Boolean(seiteA.hauptweg && seiteB.hauptweg)

  return (
    <section className="duell" aria-label="Vergleich der Lösungswege">
      <div className="duell-kopf">
        <VergleichKopf seite={seiteA} spielerName={seitenText(spieler[0])} seiteKey="a" />
        <VergleichKopf seite={seiteB} spielerName={seitenText(spieler[1])} seiteKey="b" />
      </div>

      {ursachenIds.length > 0 && (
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
      )}

      <div className="vergleich-spalten">
        <ParteiSpalte
          seite={seiteA}
          wegLabel={beideMitWeg ? `Weg 1 · ${seiteA.partei.kurzname}` : seiteA.partei.kurzname}
          ursachenGesamt={ursachenIds.length}
        />
        <ParteiSpalte
          seite={seiteB}
          wegLabel={beideMitWeg ? `Weg 2 · ${seiteB.partei.kurzname}` : seiteB.partei.kurzname}
          ursachenGesamt={ursachenIds.length}
        />
      </div>

      {auswahl.gemeinsameWege.length > 0 && (
        <div className="gemeinsame-wege">
          <p className="gemeinsame-wege-titel">
            {auswahl.gemeinsameWege.length === 1
              ? 'Gemeinsamer Lösungsweg beider Parteien'
              : 'Gemeinsame Lösungswege beider Parteien'}
          </p>
          <ul>
            {auswahl.gemeinsameWege.map((w) => (
              <li key={w.schluessel}>{w.titel}</li>
            ))}
          </ul>
          <p className="gemeinsame-wege-hinweis">
            Beide Parteien setzen hier am selben Ansatz an – die jeweiligen Ausgestaltungen und Belege stehen oben bei
            jeder Partei.
          </p>
        </div>
      )}
    </section>
  )
}

/**
 * „Was heißt das für euch?“: wen die Lösungswege beider Parteien belegt be- oder entlasten.
 * Für alle Parteien gleich, als Hintergrund für die eigene Einschätzung.
 */
function FuerEuch({ seiten }: { seiten: readonly ParteiAuswahl[] }) {
  const { verteilung } = fuerEuchAusAuswahl(seiten)
  if (!verteilung.length) return null
  return (
    <section className="fuer-euch">
      <h3>Was heißt das für euch?</h3>
      <div className="fuer-euch-seite">
        <p className="fuer-euch-wer">Wen es trifft</p>
        <ul>
          {verteilung.map(({ partei, hinweis }) => (
            <li key={`${partei.id}-${hinweis.text}`} style={parteiStil(partei.farbe)}>
              <strong>{partei.kurzname}</strong>: {hinweis.text}{' '}
              <a href={hinweis.quelle_url} target="_blank" rel="noopener noreferrer">
                Quelle
              </a>
            </li>
          ))}
        </ul>
      </div>
      <p className="fuer-euch-leer">Belegte Verteilungsfolgen aus den Programmen – als Hintergrund für eure Einschätzung.</p>
    </section>
  )
}

/**
 * Wertungsfreies Aufklapp-Feld „Weitere Lösungswege / Andere Parteien“ in fester Katalog-Reihenfolge,
 * nach Instrument gebündelt, ohne Punkte oder Rangfolge (ersetzt „Beste Lösung aller Parteien“).
 */
function WeitereParteien({
  runde,
  spieler,
}: {
  runde: RundenErgebnis
  spieler: [Spieler, Spieler]
}) {
  const wege = runde.auswahl?.weitereParteienWege ?? []
  const ursachenGesamt = runde.ursachen_ids?.length ?? 0
  const abweichend = spieler[0].land !== spieler[1].land

  return (
    <details className="beste weitere-parteien">
      <summary>
        <span className="beste-titel">Weitere Lösungswege / Andere Parteien</span>
        <span className="beste-kurz">
          {wege.length === 0
            ? 'keine weiteren im Katalog'
            : wege.length === 1
              ? '1 weiterer Vorschlag'
              : `${wege.length} weitere Vorschläge`}
        </span>
      </summary>
      {wege.length === 0 ? (
        <p>
          {runde.unvollstaendigeAndere.length === 0
            ? 'Die übrigen Parteien haben zu diesen Ursachen keine Maßnahme im Programm.'
            : 'Unter den bisher erfassten übrigen Parteien hat keine eine Maßnahme dazu.'}
        </p>
      ) : (
        <div className="weitere-parteien-liste">
          {wege.map((weg) => (
            <LoesungswegKarte
              key={weg.schluessel}
              weg={weg}
              label={weg.beitraege.map((b) => b.partei.kurzname).join(' · ')}
              farbe={weg.beitraege.length === 1 ? weg.beitraege[0].partei.farbe : undefined}
              ursachenGesamt={ursachenGesamt}
              zeigeParteiBeiBelegen
            />
          ))}
        </div>
      )}
      {runde.unvollstaendigeAndere.length > 0 && (
        <p className="beste-hinweis">
          Noch nicht vollständig erfasst
          {spieler.some((s) => s.land) ? ' (oder ohne aktuelles Landeswahlprogramm)' : ''}:{' '}
          {runde.unvollstaendigeAndere.map((u) => u.partei.kurzname).join(', ')}.
        </p>
      )}
      {abweichend && (
        <p className="beste-hinweis">
          Ihr habt verschiedene Bundesländer gewählt. Damit keine Seite den Überblick bestimmt, zeigt dieser Abschnitt
          nur die Bundeswahlprogramme.
        </p>
      )}
    </details>
  )
}

export function Aufloesung({
  runde,
  spieler,
  land = null,
  onEinschaetzung,
  onBlindAufloesen,
  onThema,
  onNeuesThema,
  onBeenden,
}: {
  runde: RundenErgebnis
  spieler: [Spieler, Spieler] | null
  /** Optionales Bundesland im Blind-Duell. */
  land?: string | null
  onEinschaetzung: (neu: RundenEinschaetzung) => void
  onBlindAufloesen?: () => void
  /** Klick auf ein verwandtes Alltagsthema einer Haltungskarte: startet direkt das nächste Thema. */
  onThema?: (themaId: number) => void
  onNeuesThema: () => void
  onBeenden: () => void
}) {
  const daten = useDaten()
  const { ursachen } = daten
  const art = runde.art ?? 'problem'
  const istBlind = runde.modus === 'blind' || !spieler
  const laender = spieler ? spieler.map((s) => s.land) : [land]
  const forderungInfo =
    art === 'forderung' && runde.forderung ? forderungskarte(daten, runde.forderung.instrument_id, laender) : null
  const haltungInfo = art === 'haltung' && runde.haltung ? haltungskarte(daten, runde.haltung.haltung_id) : null
  // Kurzfassung der KI gleich dem Ursachensatz darunter? Dann nicht zweimal zeigen (Überschrift entfällt).
  const zusammenfassungDoppelt =
    !!runde.eingaben?.length &&
    (runde.ursachen_ids ?? []).some((id) => {
      const alltag = ursachen.find((u) => u.id === id)?.alltag
      return !!alltag && gleicherSatz(alltag, runde.zusammenfassung)
    })
  // Keine Kurzfassung der KI, nur die eigenen Worte: dann als „Deine Eingabe“, nicht als KI-Zitat.
  const eigeneWorte = kurzfassungIstEingabe(runde)
  const optionen = parteiOptionen(runde.auswahl)
  const kopfTitel = art === 'forderung' ? 'Deine Forderung' : art === 'haltung' ? 'Deine Haltung' : 'Das Problem'
  const metaText =
    art === 'forderung'
      ? runde.thema
        ? `Forderung · Thema: ${runde.thema.name}`
        : 'Forderung'
      : art === 'haltung'
        ? 'Haltung'
        : runde.thema
          ? `Thema: ${runde.thema.name}`
          : 'Thema nicht in der Datenbank'

  return (
    <main className="seite aufloesung">
      <h2 className="sr-only">{kopfTitel}</h2>
      {/* Die eigene Eingabe im Wortlaut über der Kurzfassung – nicht, wenn beide gleich lauten. */}
      {runde.eingaben?.length ? (
        <div className="deine-eingabe">
          <span className="deine-eingabe-label">{runde.eingaben.length > 1 ? 'Deine Eingaben' : 'Deine Eingabe'}</span>
          {runde.eingaben.map((t, i) => (
            <p key={i} className="blase blase-spieler">
              {t}
            </p>
          ))}
        </div>
      ) : null}
      {art === 'problem' && !zusammenfassungDoppelt && !eigeneWorte && (
        <blockquote className="problem-zitat" {...KI_ERZEUGT}>
          <KiMarke />
          <span className="problem-zitat-text">{runde.zusammenfassung}</span>
        </blockquote>
      )}
      <p className="meta">{metaText}</p>

      {istBlind ? (
        <BlindDuell
          runde={runde}
          land={land}
          onEinschaetzung={onEinschaetzung}
          onAufloesen={onBlindAufloesen ?? (() => {})}
          onThema={onThema}
        />
      ) : art === 'forderung' ? (
        forderungInfo && runde.forderung ? (
          <>
            <ForderungsKarte
              instrumentId={runde.forderung.instrument_id}
              laender={laender}
              titel="Deine Forderung"
            />
            {runde.status === 'unvollstaendig' && (
              <p className="hinweis hinweis-daten" role="note">
                Für mindestens eine Partei liegen zu dieser Forderung noch nicht alle Programmdaten vor. Fehlende Daten
                werden keiner Partei als Nachteil ausgelegt.
              </p>
            )}
          </>
        ) : (
          <section className="ungeprueft">
            <span className="badge-ungeprueft">Daten fehlen</span>
            <p>
              Zu dieser Forderung liegen noch keine vollständigen Katalogdaten vor. Fehlende Daten werden keiner Partei
              als Nachteil ausgelegt.
            </p>
            <VorschlagFormular anlass="Soll das Spiel diese Forderung kennen?" />
          </section>
        )
      ) : art === 'haltung' ? (
        haltungInfo && runde.haltung ? (
          <HaltungsKarte haltungId={runde.haltung.haltung_id} onThema={onThema} />
        ) : (
          <section className="ungeprueft">
            <span className="badge-ungeprueft">Daten unvollständig</span>
            <p>
              Zu dieser Haltung sind noch nicht alle Parteien vollständig erfasst. Deshalb zeigen wir keine unvollständige
              Übersicht – fehlende Daten werden keiner Partei als Nachteil ausgelegt.
            </p>
            <VorschlagFormular anlass="Soll das Spiel diese Haltung vollständig erfassen?" />
          </section>
        )
      ) : runde.status === 'ungeprueft' || !runde.auswahl ? (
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
      ) : (
        <>
          <ParteienVergleich runde={runde} spieler={spieler} />

          {runde.status === 'unvollstaendig' && (
            <p className="hinweis hinweis-daten" role="note">
              Für mindestens eine Seite liegen zu diesem Thema noch nicht alle Programmdaten vor. Fehlende Daten werden
              keiner Partei als Nachteil ausgelegt.
            </p>
          )}

          <EigeneEinschaetzung
            spielerNamen={[spieler[0].name, spieler[1].name]}
            optionen={optionen}
            wert={runde.eigeneEinschaetzung}
            onChange={onEinschaetzung}
          />

          {runde.auswahl.seiten.some((s) => s.ki_entwurf) && (
            <details className="ki-hinweis" role="note">
              <summary>
                <strong>{KI_HINWEIS}</strong>
              </summary>
              {VORLAEUFIG_ERKLAERUNG} Wie der Entwurf entstanden ist, steht bei jedem Lösungsweg unter „Fachliche
              Einordnung“.
            </details>
          )}

          <FuerEuch seiten={runde.auswahl.seiten} />
          <WeitereParteien runde={runde} spieler={spieler} />

          {runde.forderung && (
            <ForderungsKarte
              instrumentId={runde.forderung.instrument_id}
              laender={laender}
              titel="Deine Forderung"
            />
          )}
        </>
      )}

      {(runde.auswahl || runde.blindAuswahl || forderungInfo || haltungInfo) && (
        <p className="hinweis methode-link">
          Sachliche Übersicht nach offener Methode, kein Urteil über Parteien.{' '}
          <a href="#/methode">Zur Methode · Fehler melden</a>
        </p>
      )}
      <div className="knopf-reihe aufloesung-aktionen">
        <button type="button" className="knopf" onClick={onNeuesThema}>
          Neues Thema
        </button>
        <button type="button" className="knopf knopf-zweit" onClick={onBeenden}>
          Beenden
        </button>
      </div>
    </main>
  )
}
