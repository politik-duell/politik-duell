import { useState } from 'react'
import { useDaten, useLandName } from '../data/kontext'
import { forderungskarte } from '../logic/forderung'
import { haltungskarte } from '../logic/haltung'
import { abdeckungHinweis } from '../logic/ohneTreffer'
import {
  besprocheneThemen,
  einschaetzungText,
  gespraechsKarten,
  kurzfassungIstEingabe,
  MODUS_LABEL,
  rundeOptionen,
  STANDARD_SPIELER_NAMEN,
  teilenText,
  type Karte,
  type RundenErgebnis,
  type SpielModus,
  type Spieler,
} from '../spiel'
import { AuswahlBelege, KI_HINWEIS, MassnahmeBelege, VORLAEUFIG } from './Aufloesung'
import { blindWegLabel } from './BlindDuell'
import { ForderungsKarte } from './ForderungsKarte'
import { HaltungsKarte } from './HaltungsKarte'
import { KiMarke } from './KiText'
import { KI_ERZEUGT } from './kiKennzeichnung'
import { Logo } from './Logo'
import { parteiStil } from './stil'

export function Ende({
  modus = 'parteien',
  spieler,
  land = null,
  runden,
  onNeu,
}: {
  modus?: SpielModus
  spieler: [Spieler, Spieler] | null
  land?: string | null
  runden: RundenErgebnis[]
  onNeu: () => void
}) {
  const daten = useDaten()
  const landName = useLandName()
  const [geteilt, setGeteilt] = useState<string | null>(null)
  const laenderFuer = (r: RundenErgebnis) =>
    spieler ? spieler.map((s) => s.land) : [r.land === undefined ? land : r.land]
  const verschiedeneLaender = new Set(runden.flatMap(laenderFuer)).size > 1
  const laenderJeForderung = (id: number) => runden
    .filter((r) => r.karten?.some((k) => k.art === 'forderung' && k.instrument_id === id))
    .flatMap(laenderFuer)
  const spielerNamen = spieler ? ([spieler[0].name, spieler[1].name] as const) : STANDARD_SPIELER_NAMEN
  const hatKiEntwurf = (r: RundenErgebnis) =>
    Boolean(
      r.auswahl?.seiten.some((s) => s.ki_entwurf) ||
        r.blindAuswahl?.duellWege.some((w) => w.einordnung.ki_entwurf) ||
        (r.art === 'forderung' && r.forderung && forderungskarte(daten, r.forderung.instrument_id, laenderFuer(r))?.ki_entwurf) ||
        (r.art === 'haltung' && r.haltung && haltungskarte(daten, r.haltung.haltung_id)?.ki_entwurf),
    )
  const mitKi = runden.some(hatKiEntwurf)
  const themen = besprocheneThemen(runden)

  async function teilen() {
    const text = teilenText(runden, mitKi ? KI_HINWEIS : null)
    if (navigator.share) {
      try {
        await navigator.share({ title: 'Politik-Duell', text, url: location.href })
        return
      } catch (e) {
        // Abbruch durch Nutzer:in – nichts weiter tun. Sonst: Zwischenablage.
        if (e instanceof DOMException && e.name === 'AbortError') return
      }
    }
    try {
      await navigator.clipboard.writeText(`${text} ${location.href}`)
      setGeteilt('In die Zwischenablage kopiert.')
    } catch {
      setGeteilt(text)
    }
  }

  return (
    <main className="seite ende">
      <div className="ende-kopf">
        <Logo groesse={72} />
        <h2 className="sr-only">Zusammenfassung</h2>
        {themen.length > 0 && <p className="ende-themen">Ihr habt über {themen.join(', ')} gesprochen.</p>}
        {spieler ? (
          <p className="endstand endstand-vergleich">
            <span style={parteiStil(spieler[0].partei.farbe)}>{spieler[0].partei.kurzname}</span>
            {' & '}
            <span style={parteiStil(spieler[1].partei.farbe)}>{spieler[1].partei.kurzname}</span>
          </p>
        ) : (
          <p className="endstand endstand-vergleich">
            {MODUS_LABEL[modus]}
            {land && !verschiedeneLaender ? ` · ${landName(land)}` : ''}
          </p>
        )}
        <p className="ende-frage">Was hat euch überrascht? Wo wart ihr euch einig – und wo nicht?</p>
        {mitKi && (
          <p className="ki-hinweis" role="note">
            <strong>Vorläufig:</strong> Ein Teil der Daten ist ein KI-Entwurf, den Menschen noch prüfen. Einzelheiten
            stehen bei den jeweiligen Lösungswegen.
          </p>
        )}
      </div>

      <section>
        <h3>{runden.length === 1 ? 'Euer Thema' : `Alle Themen (${runden.length})`}</h3>
        <ol className="zusammenfassung">
          {runden.map((r) => {
            const art = r.art ?? 'problem'
            const optionen = rundeOptionen(r)
            const [wahlA, wahlB] = r.eigeneEinschaetzung
            const beideGewaehlt = wahlA !== null && wahlB !== null
            const forderungInfo =
              art === 'forderung' && r.forderung ? forderungskarte(daten, r.forderung.instrument_id, laenderFuer(r)) : null
            const haltungInfo = art === 'haltung' && r.haltung ? haltungskarte(daten, r.haltung.haltung_id) : null
            const ki = hatKiEntwurf(r)
            return (
              <li key={r.nr}>
                <p className="zf-kopf">
                  <strong>Thema {r.nr}</strong>:{' '}
                  {art === 'forderung' ? (
                    <>Forderung{r.thema ? ` · ${r.thema.name}` : ''}</>
                  ) : art === 'haltung' ? (
                    'Haltung'
                  ) : r.thema ? (
                    r.thema.name
                  ) : (
                    <span className="badge-ungeprueft">ungeprüft – Thema noch nicht im Katalog</span>
                  )}
                  {verschiedeneLaender && r.land && ` · ${landName(r.land)}`}
                  {ki && (
                    <>
                      {' '}
                      <span className="badge-ungeprueft" title={KI_HINWEIS}>
                        {VORLAEUFIG}
                      </span>
                    </>
                  )}
                  {r.status === 'unvollstaendig' && (
                    <>
                      {' '}
                      <span className="badge-ungeprueft">Daten unvollständig</span>
                    </>
                  )}
                </p>
                {art === 'forderung' ? (
                  <p className="zf-problem">{forderungInfo?.instrument.name ?? r.zusammenfassung}</p>
                ) : art === 'haltung' ? (
                  <p className="zf-problem">{haltungInfo?.haltung.frage ?? r.zusammenfassung}</p>
                ) : kurzfassungIstEingabe(r) ? (
                  <p className="zf-problem">Deine Eingabe: „{r.zusammenfassung}“</p>
                ) : (
                  <p className="zf-problem" {...KI_ERZEUGT}>
                    <KiMarke />„{r.zusammenfassung}“
                  </p>
                )}
                {r.auswahl && (
                  <div className="zf-parteien">
                    {r.auswahl.seiten.map((s) => {
                      const hinweis = abdeckungHinweis(s, landName)
                      return (
                        <div key={s.partei.id} className="zf-partei" style={parteiStil(s.partei.farbe)}>
                          <strong>{s.partei.kurzname}</strong>
                          {s.hauptweg ? (
                            <>
                              <p className="zf-weg">{s.hauptweg.titel}</p>
                              <AuswahlBelege seite={s} />
                              {hinweis && <small className="zf-leer">{hinweis.kurz}</small>}
                            </>
                          ) : (
                            <small className="zf-leer">{hinweis?.kurz ?? 'keine passende Maßnahme im Programm'}</small>
                          )}
                        </div>
                      )
                    })}
                  </div>
                )}
                {r.blindAuswahl && r.blindAuswahl.duellWege.length > 0 && (
                  <div className={`zf-parteien zf-blind-wege${r.blindAuswahl.duellWege.length === 1 ? ' zf-blind-einzeln' : ''}`}>
                    {r.blindAuswahl.duellWege.map((weg, i) => {
                      const massnahmen = weg.beitraege.flatMap((b) => b.massnahmen)
                      const einmal = massnahmen.filter(
                        (m, idx, alle) =>
                          alle.findIndex(
                            (x) =>
                              x.beleg_programm_url === m.beleg_programm_url &&
                              (x.beleg_studie_url ?? null) === (m.beleg_studie_url ?? null),
                          ) === idx,
                      )
                      return (
                        <div key={weg.schluessel} className="zf-blind-weg">
                          <span className="duell-massnahme-partei">
                            {blindWegLabel(i, r.blindAuswahl!.duellWege.length)}
                          </span>
                          <div className="blind-partei-liste">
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
                          <p className="zf-weg">{weg.titel}</p>
                          {einmal.length > 0 && (
                            <ul className="belege-liste">
                              {einmal.map((m) => (
                                <li key={m.id}>
                                  <MassnahmeBelege massnahme={m} />
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      )
                    })}
                  </div>
                )}
                {r.auswahl && r.auswahl.gemeinsameWege.length > 0 && (
                  <p className="zf-gemeinsam">
                    Gemeinsamer Ansatz: {r.auswahl.gemeinsameWege.map((w) => w.titel).join(', ')}
                  </p>
                )}
                {beideGewaehlt && (
                  <div className="zf-einschaetzung">
                    <span className="zf-einschaetzung-titel">Eure Einschätzung:</span>{' '}
                    <span>
                      {spielerNamen[0]}:{' '}
                      <strong>{einschaetzungText(wahlA, optionen)}</strong>
                    </span>
                    {' · '}
                    <span>
                      {spielerNamen[1]}:{' '}
                      <strong>{einschaetzungText(wahlB, optionen)}</strong>
                    </span>
                  </div>
                )}
              </li>
            )
          })}
        </ol>
      </section>

      <Gespraechskarten karten={gespraechsKarten(runden)} laenderJeForderung={laenderJeForderung} />

      <div className="knopf-reihe">
        <button className="knopf" onClick={teilen}>
          Teilen
        </button>
        <button className="knopf knopf-zweit" onClick={onNeu}>
          Neues Spiel
        </button>
      </div>
      {geteilt && <p className="hinweis">{geteilt}</p>}
      <p className="hinweis methode-link">
        Diese Übersicht gilt nur für{' '}
        {runden.length === 1 ? 'das besprochene Anliegen' : `die ${runden.length} besprochenen Anliegen`} und ist keine
        Wahlempfehlung. <a href="#/methode">Zur Methode · Fehler melden</a>
      </p>
    </main>
  )
}

/**
 * „Worüber ihr gesprochen habt“ (docs/plan-haltungen.md, B5): alle Haltungs- und Forderungskarten der Partie,
 * aufklappbar – als Gesprächsanlass nach dem Spiel. Nicht im Teilen-Text: Haltungen lassen
 * politische Meinungen erkennen (Art. 9 DSGVO).
 */
function Gespraechskarten({ karten, laenderJeForderung }: { karten: Karte[]; laenderJeForderung: (id: number) => (string | null)[] }) {
  const daten = useDaten()
  // Nur Karten, die es (noch) gibt – etwa nach einem Wechsel der Daten.
  const zeigbar = karten.filter((k) =>
    k.art === 'haltung' ? haltungskarte(daten, k.haltung_id) : forderungskarte(daten, k.instrument_id, laenderJeForderung(k.instrument_id)),
  )
  if (!zeigbar.length) return null
  return (
    <section className="gespraechskarten">
      <h3>Worüber ihr gesprochen habt</h3>
      <p className="hinweis">Haltungen und Forderungen aus eurer Partie – zum Weiterreden.</p>
      {zeigbar.map((k) =>
        k.art === 'haltung' ? (
          <details key={`h${k.haltung_id}`} className="gespraechskarte">
            <summary>
              <span className="karten-art">Haltung</span> {haltungskarte(daten, k.haltung_id)!.haltung.frage}
            </summary>
            <HaltungsKarte haltungId={k.haltung_id} />
          </details>
        ) : (
          <details key={`f${k.instrument_id}`} className="gespraechskarte">
            <summary>
              <span className="karten-art">Forderung</span> {forderungskarte(daten, k.instrument_id, laenderJeForderung(k.instrument_id))!.instrument.name}
            </summary>
            <ForderungsKarte instrumentId={k.instrument_id} laender={laenderJeForderung(k.instrument_id)} />
          </details>
        ),
      )}
    </section>
  )
}
