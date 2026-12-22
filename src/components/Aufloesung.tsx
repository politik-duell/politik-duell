import { useDaten, useLandName } from '../data/kontext'
import type { ParteiAuswahl } from '../logic/auswahl'
import { MAX_JE_URSACHE, punkteText, type ParteiErgebnis } from '../logic/bewertung'
import { forderungskarte } from '../logic/forderung'
import { haltungskarte } from '../logic/haltung'
import { abdeckungHinweis } from '../logic/ohneTreffer'
import { gleicherSatz, kurzfassungIstEingabe, type BlindTipp, type RundenErgebnis, type Spieler } from '../spiel'
import {
  KI_ENTWURF,
  KI_HINWEIS,
  MassnahmeBelege,
  NICHT_BLIND,
  VORLAEUFIG,
} from './belege'
import { BlindDuell } from './BlindDuell'
import { ForderungsKarte } from './ForderungsKarte'
import { HaltungsKarte } from './HaltungsKarte'
import { KiMarke } from './KiText'
import { KI_ERZEUGT } from './kiKennzeichnung'
import { Kreuzfeld } from './Kreuz'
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

/** Kopf einer Seite im Duell: Partei, Spieler:in, Punktesumme und Kreuz bei der Rundensiegerin. */
function DuellKopf({
  seite,
  ergebnis,
  spielerName,
  gewinnt,
  seiteKey,
}: {
  seite: ParteiAuswahl
  ergebnis: ParteiErgebnis
  spielerName: string
  gewinnt: boolean
  seiteKey: 'a' | 'b'
}) {
  const landName = useLandName()
  const hinweis = abdeckungHinweis(seite, landName)
  return (
    <div
      className={`duell-partei duell-${seiteKey}${gewinnt ? ' gewinnt' : ''}`}
      style={{ ...parteiStil(seite.partei.farbe), ['--kreuz-verzoegerung' as string]: '0.9s' }}
    >
      <span className="duell-spieler">{spielerName}</span>
      <h3 title={seite.partei.name}>{seite.partei.kurzname}</h3>
      <span className="duell-summe">
        {ergebnis.abdeckung ? (
          <>
            {punkteText(ergebnis.punkte)}
            <span className="sr-only"> Punkte</span>
          </>
        ) : (
          <span aria-label="keine Wertung">–</span>
        )}
      </span>
      <Kreuzfeld />
      {gewinnt && <span className="sr-only">Runde gewonnen</span>}
      {hinweis?.badge && (
        <span className="duell-marke">
          <span className="badge-ungeprueft">{hinweis.badge}</span>
        </span>
      )}
    </div>
  )
}

/** Eine Hälfte des Balkens: wächst von der Mittellinie nach außen; Länge = Punkte zu dieser Ursache (höchstens 9). */
function Halbbalken({ farbe, punkte, vorne }: { farbe: string; punkte: number | null; vorne: boolean }) {
  return (
    <span className={`duell-halb${vorne ? ' vorne' : ''}${punkte === null ? ' offen' : ''}`} style={parteiStil(farbe)}>
      <span className="duell-fuellung" style={{ ['--anteil' as string]: (punkte ?? 0) / MAX_JE_URSACHE }} />
      <span className="duell-wert">{punkte === null ? '–' : punkteText(punkte)}</span>
    </span>
  )
}

/** Text unter dem Duell: wer die Runde gewinnt – oder warum es keine Wertung gibt. */
function rundensiegerText(runde: RundenErgebnis, spieler: [Spieler, Spieler], landName: (id: string) => string): string {
  const [ea, eb] = runde.ergebnisse!
  if (runde.status === 'unvollstaendig') {
    const ohne = runde.ergebnisse!.filter((e) => !e.abdeckung)
    const keinLandesprogramm = ohne.filter((e) => e.fehlt?.grund === 'kein_landesprogramm')
    return keinLandesprogramm.length
      ? `Keine Wertung: kein aktuelles Landeswahlprogramm von ${keinLandesprogramm
          .map((e) => `${e.partei.kurzname} in ${landName(e.fehlt?.land ?? '')}`)
          .join(' und ')}.`
      : `Keine Wertung: Für ${ohne.map((e) => e.partei.kurzname).join(' und ')} noch nicht erfasst.`
  }
  if (runde.punkte[0] === 1 && runde.punkte[1] === 1)
    return ea.punkte === eb.punkte
      ? 'Gleichstand – die Runde zählt für beide.'
      : 'Fast gleich (höchstens 10 % Abstand) – die Runde zählt für beide.'
  if (runde.punkte[0] === 1) return `Runde für ${spieler[0].partei.kurzname}!`
  if (runde.punkte[1] === 1) return `Runde für ${spieler[1].partei.kurzname}!`
  return 'Niemand gewinnt die Runde – beide haben dazu nichts im Programm.'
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
          <LoesungswegKarte weg={seite.hauptweg} label={wegLabel} ursachenGesamt={ursachenGesamt} ohneKiMarke />
          {seite.weitereWege.length > 0 && (
            <details className="weitere-wege">
              <summary>
                Weitere passende Vorschläge ({seite.weitereWege.length})
              </summary>
              <div className="weitere-wege-liste">
                {seite.weitereWege.map((w) => (
                  <LoesungswegKarte key={w.schluessel} weg={w} ursachenGesamt={ursachenGesamt} ohneKiMarke />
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
          {/* Bei vollständig durchsuchtem Programm sagt der Link mit Stand dasselbe wie der lange Satz. */}
          {hinweis && seite.abdeckungStatus !== 'vollstaendig' && <p className="vergleich-teilhinweis">{hinweis.lang}</p>}
          {hinweis?.erklaerung && <p className="vergleich-teilhinweis">{hinweis.erklaerung}</p>}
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
 * Duell beider Parteien nach der Ursachenbestätigung: Punktesumme und Rundensieger oben, darunter je Ursache ein
 * Balken von der Mitte nach links (A) und rechts (B) – aufklappbar mit Befund und Quelle –, dann die Lösungswege
 * als kompakte Karten mit Punkten und Belegen.
 */
function ParteienVergleich({ runde, spieler }: { runde: RundenErgebnis; spieler: [Spieler, Spieler] }) {
  const { ursachen } = useDaten()
  const landName = useLandName()
  const auswahl = runde.auswahl!
  const [seiteA, seiteB] = auswahl.seiten
  const [ea, eb] = runde.ergebnisse!
  const gruppe = runde.symptom !== undefined ? runde.thema?.symptome?.find((g) => g.nr === runde.symptom) : undefined
  const ursachenIds = runde.ursachen_ids ?? []
  const ursache = (id: number) => ursachen.find((u) => u.id === id)
  const landZaehlt = ursachenIds.some((id) => ursache(id)?.ebene === 'land')
  const seitenText = (s: Spieler) => [s.name, landZaehlt && s.land ? landName(s.land) : null].filter(Boolean).join(' · ')
  const beideMitWeg = Boolean(seiteA.hauptweg && seiteB.hauptweg)
  const punkteVon = (e: ParteiErgebnis, id: number) =>
    e.abdeckung ? (e.ursachen.find((u) => u.ursache_id === id)?.punkte ?? 0) : null
  // Genau eine Seite gewinnt? Dann trägt das Urteil ihre Farbe.
  const sieger = runde.punkte[0] + runde.punkte[1] === 1 ? spieler[runde.punkte[0] === 1 ? 0 : 1] : null
  // Die Symptomgruppe steht einmal über den Zeilen statt in jeder Zeile.
  const gruppeIds = gruppe ? ursachenIds.filter((id) => gruppe.ursachen_ids.includes(id)) : []

  return (
    <section className="duell" aria-label="Duell der Lösungswege">
      <div className="duell-kopf">
        <DuellKopf seite={seiteA} ergebnis={ea} spielerName={seitenText(spieler[0])} gewinnt={runde.punkte[0] === 1} seiteKey="a" />
        <DuellKopf seite={seiteB} ergebnis={eb} spielerName={seitenText(spieler[1])} gewinnt={runde.punkte[1] === 1} seiteKey="b" />
        <p
          className={`rundensieger${sieger ? ' rundensieger-partei' : ''}`}
          style={sieger ? parteiStil(sieger.partei.farbe) : undefined}
        >
          {rundensiegerText(runde, spieler, landName)}
          {runde.status === 'unvollstaendig' && (
            <span className="rundensieger-zusatz">Fehlende Daten kosten keine Partei eine Runde.</span>
          )}
        </p>
      </div>

      {gruppe && gruppeIds.length > 0 && (
        <p className="duell-gruppe">
          Ursachen hinter „{gruppe.alltag}“
        </p>
      )}
      {ursachenIds.length > 0 && (
        <ul className="duell-zeilen" aria-label="Punkte je Ursache">
          {ursachenIds.map((id, i) => {
            const u = ursache(id)
            const pa = punkteVon(ea, id)
            const pb = punkteVon(eb, id)
            return (
              <li key={id} style={{ ['--zeile' as string]: i }}>
                <details className="duell-zeile">
                  <summary>
                    <span className="duell-ursache">
                      <span>
                        {u?.alltag ?? u?.beschreibung ?? 'Ursache'}
                        {runde.ursachen_belege?.[id] && (
                          <small className="duell-beleg">Deine Worte: „{runde.ursachen_belege[id]}“</small>
                        )}
                      </span>
                    </span>
                    <span className="duell-balken" aria-hidden="true">
                      <Halbbalken farbe={seiteA.partei.farbe} punkte={pa} vorne={(pa ?? 0) > 0 && (pa ?? 0) >= (pb ?? 0)} />
                      <Halbbalken farbe={seiteB.partei.farbe} punkte={pb} vorne={(pb ?? 0) > 0 && (pb ?? 0) >= (pa ?? 0)} />
                    </span>
                    <span className="sr-only">
                      {seiteA.partei.kurzname}: {pa === null ? 'keine Wertung' : punkteText(pa)}, {seiteB.partei.kurzname}:{' '}
                      {pb === null ? 'keine Wertung' : punkteText(pb)} von {MAX_JE_URSACHE} Punkten
                    </span>
                  </summary>
                  {u && (
                    <p className="duell-befund duell-details">
                      {u.beschreibung}{' '}
                      <a href={u.quelle_url} target="_blank" rel="noopener noreferrer">
                        Quelle
                      </a>
                    </p>
                  )}
                </details>
              </li>
            )
          })}
        </ul>
      )}
      <div className="vergleich-spalten">
        <ParteiSpalte
          seite={seiteA}
          wegLabel={beideMitWeg && seiteA.weitereWege.length ? `${seiteA.partei.kurzname} · bester Weg` : seiteA.partei.kurzname}
          ursachenGesamt={ursachenIds.length}
        />
        <ParteiSpalte
          seite={seiteB}
          wegLabel={beideMitWeg && seiteB.weitereWege.length ? `${seiteB.partei.kurzname} · bester Weg` : seiteB.partei.kurzname}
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
      <BesteLoesung runde={runde} spieler={spieler} />
    </section>
  )
}

/**
 * „Beste Lösung aller Parteien“: wer zu diesem Problem insgesamt die meisten Punkte hätte (alle Parteien, für die das
 * Thema erfasst ist), dazu die Lösungswege der übrigen Parteien nach Punkten.
 */
function BesteLoesung({ runde, spieler }: { runde: RundenErgebnis; spieler: [Spieler, Spieler] }) {
  const wege = runde.auswahl?.weitereParteienWege ?? []
  const ursachenGesamt = runde.ursachen_ids?.length ?? 0
  const abweichend = spieler[0].land !== spieler[1].land

  return (
    <details className="beste duell-beste weitere-parteien">
      <summary>
        <span className="beste-titel">Beste Lösung aller Parteien</span>
        <span className="beste-kurz">
          {runde.beste.length === 0
            ? 'keine'
            : `${runde.beste.map((b) => b.partei.kurzname).join(', ')} · ${punkteText(runde.beste[0].punkte)} Punkte`}
        </span>
      </summary>
      {runde.beste.length === 0 ? (
        <p>
          {runde.unvollstaendigeAndere.length === 0
            ? 'Keine Partei hat dazu eine Maßnahme im Programm.'
            : 'Unter den bisher erfassten Parteien hat keine eine Maßnahme dazu.'}
        </p>
      ) : (
        runde.beste.map((b) => (
          <div key={b.partei.id} className="beste-zeile" style={parteiStil(b.partei.farbe)}>
            <strong title={b.partei.name}>{b.partei.kurzname}</strong> mit {punkteText(b.punkte)} Punkten
            {b.treffer.map((t) => (
              <p key={t.massnahme.id} className="beste-massnahme">
                {t.massnahme.beschreibung} <MassnahmeBelege massnahme={t.massnahme} />
              </p>
            ))}
          </div>
        ))
      )}
      {wege.length > 0 && (
        <>
          <p className="beste-hinweis">Lösungswege der übrigen Parteien, nach Punkten:</p>
          <div className="weitere-parteien-liste">
            {wege.map((weg) => (
              <LoesungswegKarte
                key={weg.schluessel}
                weg={weg}
                label={weg.beitraege.map((b) => b.partei.kurzname).join(' · ')}
                farbe={weg.beitraege.length === 1 ? weg.beitraege[0].partei.farbe : undefined}
                ursachenGesamt={ursachenGesamt}
                zeigeParteiBeiBelegen
                ohneKiMarke
              />
            ))}
          </div>
        </>
      )}
      {runde.unvollstaendigeAndere.length > 0 && (
        <p className="beste-hinweis">
          Ohne Wertung und daher nicht verglichen (noch nicht erfasst
          {spieler.some((s) => s.land) ? ' oder ohne aktuelles Landeswahlprogramm' : ''}):{' '}
          {runde.unvollstaendigeAndere.map((u) => u.partei.kurzname).join(', ')}.
        </p>
      )}
      {abweichend && (
        <p className="beste-hinweis">
          Ihr habt verschiedene Bundesländer gewählt. Damit keine Seite den Vergleich bestimmt, ist er nur mit den
          Bundeswahlprogrammen gerechnet.
        </p>
      )}
    </details>
  )
}

/**
 * Eine Fußnote statt mehrerer Hinweiskästen: Prüfstand der Bewertung, Zählweise und Methode. Wie ein einzelner
 * Entwurf entstanden ist, steht bei jedem Lösungsweg unter „Fachliche Einordnung“.
 */
function Fussnote({ kiEntwurf }: { kiEntwurf: boolean }) {
  return (
    <div className="aufloesung-fuss" role="note">
      <p>
        {kiEntwurf ? (
          <>
            <span className="fuss-marke" aria-hidden="true" />
            {KI_HINWEIS}.{' '}
          </>
        ) : (
          'Bewertet nach offener Methode, kein Urteil über Parteien. '
        )}
        <a href="#/methode">So bewerten wir · Fehler melden</a>
      </p>
      <details className="duell-legende">
        <summary>Wie wird gezählt?</summary>
        Jede Maßnahme bekommt Wirksamkeit (0–3) × Umsetzbarkeit (0–3), also 0 bis {MAX_JE_URSACHE} Punkte. Je Ursache
        zählt der beste Lösungsweg voll, jeder weitere halb so stark – höchstens {MAX_JE_URSACHE} Punkte. Die Runde ist
        die Summe über alle Ursachen; liegen beide höchstens 10 % auseinander, zählt sie für beide.
      </details>
    </div>
  )
}

export function Aufloesung({
  runde,
  spieler,
  land = null,
  onBlindAufloesen,
  onThema,
  onNeuesThema,
  onBeenden,
}: {
  runde: RundenErgebnis
  spieler: [Spieler, Spieler] | null
  /** Optionales Bundesland im Blind-Duell. */
  land?: string | null
  /** Blind-Duell: Parteien aufdecken – mit den Tipps beider Personen oder ohne („Ohne Tipps auflösen“). */
  onBlindAufloesen?: (tipps?: [BlindTipp, BlindTipp]) => void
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
  // Parteien-Duell mit Wertung: Methode und Prüfstand stehen in der Fußnote unter dem Duell.
  const mitFussnote =
    !istBlind && art === 'problem' && runde.status !== 'ungeprueft' && Boolean(runde.auswahl && runde.ergebnisse)
  const eigeneUeberschrift = runde.eingaben?.length === 1 ? runde.eingaben[0] : null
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
      {/* Eine Aussage als Überschrift: bei einer einzigen Eingabe deine Worte, nach Nachfragen die Kurzfassung der KI
          (gekennzeichnet) mit den Eingaben zum Aufklappen. */}
      {art === 'problem' && eigeneUeberschrift ? (
        <p className={`problem-zitat${eigeneUeberschrift.length > 110 ? ' problem-zitat-lang' : ''}`}>
          <span className="problem-zitat-text">{eigeneUeberschrift}</span>
        </p>
      ) : (
        <>
          {art === 'problem' && !zusammenfassungDoppelt && !eigeneWorte && (
            <blockquote className="problem-zitat" {...KI_ERZEUGT}>
              <KiMarke />
              <span className="problem-zitat-text">{runde.zusammenfassung}</span>
            </blockquote>
          )}
          {runde.eingaben?.length ? (
            <details className="deine-eingabe">
              <summary>{runde.eingaben.length > 1 ? `Deine Eingaben (${runde.eingaben.length})` : 'Deine Eingabe'}</summary>
              {runde.eingaben.map((t, i) => (
                <p key={i} className="blase blase-spieler">
                  {t}
                </p>
              ))}
            </details>
          ) : null}
        </>
      )}
      <p className="meta">{metaText}</p>

      {istBlind ? (
        <BlindDuell
          runde={runde}
          land={land}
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
      ) : runde.status === 'ungeprueft' || !runde.auswahl || !runde.ergebnisse ? (
        <section className="ungeprueft">
          <span className="badge-ungeprueft">ungeprüft – keine Wertung</span>
          <p>Zu diesem Problem liegen noch keine geprüften Daten vor. Deshalb gibt es keine Punkte und keine Links.</p>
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

          <Fussnote
            kiEntwurf={
              runde.auswahl.seiten.some((s) => s.ki_entwurf) ||
              runde.ergebnisse.some((e) => e.ki_entwurf) ||
              runde.beste.some((b) => b.ki_entwurf)
            }
          />

          {runde.forderung && (
            <ForderungsKarte
              instrumentId={runde.forderung.instrument_id}
              laender={laender}
              titel="Deine Forderung"
            />
          )}
        </>
      )}

      {!mitFussnote && (runde.auswahl || runde.blindAuswahl || forderungInfo || haltungInfo) && (
        <p className="hinweis methode-link">
          Einschätzung nach offener Methode, kein Urteil über Parteien.{' '}
          <a href="#/methode">So bewerten wir · Fehler melden</a>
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
