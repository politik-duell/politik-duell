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
  parteiOptionen,
  teilenText,
  type Karte,
  type RundenErgebnis,
  type Spieler,
} from '../spiel'
import { AuswahlBelege, KI_HINWEIS, VORLAEUFIG } from './Aufloesung'
import { ForderungsKarte } from './ForderungsKarte'
import { HaltungsKarte } from './HaltungsKarte'
import { KiMarke } from './KiText'
import { KI_ERZEUGT } from './kiKennzeichnung'
import { Logo } from './Logo'
import { parteiStil } from './stil'

export function Ende({
  spieler,
  runden,
  onNeu,
}: {
  spieler: [Spieler, Spieler]
  runden: RundenErgebnis[]
  onNeu: () => void
}) {
  const daten = useDaten()
  const landName = useLandName()
  const [geteilt, setGeteilt] = useState<string | null>(null)
  const laender = spieler.map((s) => s.land)
  const hatKiEntwurf = (r: RundenErgebnis) =>
    Boolean(
      r.auswahl?.seiten.some((s) => s.ki_entwurf) ||
        (r.art === 'forderung' && r.forderung && forderungskarte(daten, r.forderung.instrument_id, laender)?.ki_entwurf) ||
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
        <p className="endstand endstand-vergleich">
          <span style={parteiStil(spieler[0].partei.farbe)}>{spieler[0].partei.kurzname}</span>
          {' & '}
          <span style={parteiStil(spieler[1].partei.farbe)}>{spieler[1].partei.kurzname}</span>
        </p>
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
            const optionen = parteiOptionen(r.auswahl)
            const [wahlA, wahlB] = r.eigeneEinschaetzung
            const hatEinschaetzung = wahlA !== null || wahlB !== null
            const forderungInfo =
              art === 'forderung' && r.forderung ? forderungskarte(daten, r.forderung.instrument_id, laender) : null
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
                {r.auswahl && r.auswahl.gemeinsameWege.length > 0 && (
                  <p className="zf-gemeinsam">
                    Gemeinsamer Ansatz: {r.auswahl.gemeinsameWege.map((w) => w.titel).join(', ')}
                  </p>
                )}
                {hatEinschaetzung && (
                  <div className="zf-einschaetzung">
                    <span className="zf-einschaetzung-titel">Eure Einschätzung:</span>{' '}
                    <span>
                      {spieler[0].name}:{' '}
                      <strong>{wahlA ? einschaetzungText(wahlA, optionen) : 'keine Angabe'}</strong>
                    </span>
                    {' · '}
                    <span>
                      {spieler[1].name}:{' '}
                      <strong>{wahlB ? einschaetzungText(wahlB, optionen) : 'keine Angabe'}</strong>
                    </span>
                  </div>
                )}
              </li>
            )
          })}
        </ol>
      </section>

      <Gespraechskarten karten={gespraechsKarten(runden)} laender={laender} />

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
function Gespraechskarten({ karten, laender }: { karten: Karte[]; laender: (string | null)[] }) {
  const daten = useDaten()
  // Nur Karten, die es (noch) gibt – etwa nach einem Wechsel der Daten.
  const zeigbar = karten.filter((k) =>
    k.art === 'haltung' ? haltungskarte(daten, k.haltung_id) : forderungskarte(daten, k.instrument_id, laender),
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
              <span className="karten-art">Forderung</span> {forderungskarte(daten, k.instrument_id, laender)!.instrument.name}
            </summary>
            <ForderungsKarte instrumentId={k.instrument_id} laender={laender} />
          </details>
        ),
      )}
    </section>
  )
}
