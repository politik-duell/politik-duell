import { useState } from 'react'
import { useDaten, useLandName } from '../data/kontext'
import { forderungskarte } from '../logic/forderung'
import { haltungskarte } from '../logic/haltung'
import { punkteText, punkteWort } from '../logic/bewertung'
import { abdeckungHinweis } from '../logic/ohneTreffer'
import {
  besprocheneThemen,
  blindWegWertung,
  gesamtpunkte,
  gespraechsKarten,
  gewerteteRunden,
  kurzfassungIstEingabe,
  MODUS_LABEL,
  STANDARD_SPIELER_NAMEN,
  teilenText,
  tippTreffer,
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
import { Kreuz } from './Kreuz'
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
  const blind = modus === 'blind' || !spieler
  const [pa, pb] = gesamtpunkte(runden)
  const gewertet = gewerteteRunden(runden).length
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
        {spieler && !blind ? (
          <>
            <p className="endstand">
              <span style={parteiStil(spieler[0].partei.farbe)}>{spieler[0].partei.kurzname}</span> {pa} : {pb}{' '}
              <span style={parteiStil(spieler[1].partei.farbe)}>{spieler[1].partei.kurzname}</span>
            </p>
            <p className="endstand-einheit">gewonnene Runden</p>
            <p className="sieger">
              {gewertet === 0
                ? 'Keine Runde wurde gewertet.'
                : pa === pb
                  ? `Gleichstand – bei ${gewertet === 1 ? 'eurem Problem' : 'euren Problemen'} lagen beide Parteien gleichauf.`
                  : `Bei ${gewertet === 1 ? 'eurem Problem' : 'euren Problemen'} hatte ${(pa > pb ? spieler[0] : spieler[1]).partei.kurzname} öfter die wirksamere Lösung.`}
            </p>
          </>
        ) : (
          <>
            <p className="endstand-einheit">
              {MODUS_LABEL[modus]}
              {land && !verschiedeneLaender ? ` · ${landName(land)}` : ''}
            </p>
            <p className="endstand">
              A {pa} : {pb} B
            </p>
            <p className="endstand-einheit">richtige Tipps</p>
            <p className="sieger">
              {gewertet === 0
                ? 'Ihr habt diesmal nicht getippt.'
                : pa === pb
                  ? 'Gleichstand – ihr habt gleich oft richtig getippt.'
                  : `${STANDARD_SPIELER_NAMEN[pa > pb ? 0 : 1]} hat öfter richtig erkannt, wer hinter einem Weg steckt.`}
            </p>
          </>
        )}
        <p className="ende-frage">Was hat euch überrascht? Und welches Problem seht ihr beide gleich?</p>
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
            const wegWertung = blindWegWertung(r)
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
                      <span className="badge-ungeprueft">keine Wertung – Daten unvollständig</span>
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
                    {r.auswahl.seiten.map((s, i) => {
                      const hinweis = abdeckungHinweis(s, landName)
                      const e = r.ergebnisse?.[i]
                      return (
                        <div key={s.partei.id} className="zf-partei" style={parteiStil(s.partei.farbe)}>
                          <span>
                            <strong>{s.partei.kurzname}</strong>: {e?.abdeckung ? `${punkteText(e.punkte)} P.` : '–'}{' '}
                            {r.punkte[i] === 1 && (
                              <>
                                <Kreuz className="kreuz-klein" />
                                <span className="sr-only">Runde gewonnen</span>
                              </>
                            )}
                          </span>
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
                            {blindWegLabel(i, r.blindAuswahl!.duellWege.length)} · {punkteWort(weg.punkteSumme)}
                            {wegWertung?.vorne[i] && r.blindAuswahl!.duellWege.length > 1 && (
                              <>
                                {' '}
                                <Kreuz className="kreuz-klein" />
                                <span className="sr-only">wirksamerer Weg</span>
                              </>
                            )}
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
                {r.beste.length > 0 && (
                  <p className="zf-beste">
                    Beste Lösung aller Parteien: {r.beste.map((b) => b.partei.kurzname).join(', ')} ·{' '}
                    {punkteText(r.beste[0].punkte)} Punkte
                  </p>
                )}
                {r.tipps && (
                  <p className="zf-beste">
                    Eure Tipps: {STANDARD_SPIELER_NAMEN[0]} {tippTreffer(r, r.tipps[0])} richtig ·{' '}
                    {STANDARD_SPIELER_NAMEN[1]} {tippTreffer(r, r.tipps[1])} richtig
                  </p>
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
        Der Stand gilt nur für{' '}
        {runden.length === 1 ? 'das besprochene Anliegen' : `die ${runden.length} besprochenen Anliegen`} und ist keine
        Wahlempfehlung. <a href="#/methode">So bewerten wir · Fehler melden</a>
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
