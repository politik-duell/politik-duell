import { useId, useState } from 'react'
import type { SpielModus } from '../spiel'
import { ErklaerVideoDialog } from './ErklaerVideoDialog'
import { Kreuzfeld } from './Kreuz'
import { Logo } from './Logo'

/** Kleine Bilder für die drei Schritte, in Stimmblau wie das Logo. */
function SchrittBild({ art }: { art: 'partei' | 'problem' | 'beleg' }) {
  return (
    <svg className="schritt-bild" viewBox="0 0 40 40" aria-hidden="true">
      {art === 'partei' && (
        <>
          <circle cx="20" cy="20" r="14" />
          <path d="M12 12l16 16M28 12L12 28" />
        </>
      )}
      {art === 'problem' && <path d="M8 10h24a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H18l-7 6v-6H8a3 3 0 0 1-3-3V13a3 3 0 0 1 3-3z" />}
      {art === 'beleg' && (
        <>
          <rect x="4" y="9" width="14" height="22" rx="2" />
          <path d="M8 16h6M8 21h6M8 26h4" />
          <rect x="22" y="9" width="14" height="22" rx="2" />
          <path d="M26 16h6M26 21h6M26 26h4" />
        </>
      )}
    </svg>
  )
}

export function Start({
  bereit,
  einverstanden,
  onEinverstanden,
  ladeFehler,
  onBeispieldaten,
  onStart,
}: {
  bereit: boolean
  einverstanden: boolean
  onEinverstanden: (ja: boolean) => void
  ladeFehler: string | null
  onBeispieldaten: () => void
  onStart: (modus: SpielModus) => void
}) {
  const id = useId()
  const [videoOffen, setVideoOffen] = useState(false)
  return (
    <main className="start">
      <div className="start-inhalt stimmzettel">
        <div className="start-kopf">
          <div className="start-kopf-text">
            <h1 className="titel">Politik-Duell</h1>
            <p className="slogan">Entdecken. Vergleichen. Hinterfragen.</p>
            <p className="leitfrage">Wer hat die wirksamere Lösung?</p>
          </div>
          <Logo groesse={72} />
        </div>
        {/* So geht's in drei Bildern – für alle gleich, ohne „schon gesehen“ im Browser zu speichern (§ 25 TDDDG). */}
        <ol className="schritte" aria-label="So geht’s">
          <li>
            <SchrittBild art="partei" />
            <span>
              <strong>Modus wählen</strong>
              <small>Parteien oder blind</small>
            </span>
          </li>
          <li>
            <SchrittBild art="problem" />
            <span>
              <strong>Problem nennen</strong>
              <small>aus deinem Alltag</small>
            </span>
          </li>
          <li>
            <SchrittBild art="beleg" />
            <span>
              <strong>Punkte vergleichen</strong>
              <small>mit Beleg nach jeder Runde</small>
            </span>
          </li>
        </ol>
        <p className="erklaerung">
          Zu zweit am selben Gerät: Spielt ein einzelnes Thema oder so viele ihr wollt. Jede Runde bekommt die Partei
          mit der wirksameren und umsetzbaren Lösung – am Ende zählt, wer öfter vorne lag.
        </p>
        <div className="start-aktionen">
          <button type="button" className="start-video-knopf" onClick={() => setVideoOffen(true)}>
            <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true">
              <path d="M6.5 4.5l9 5.5-9 5.5z" />
            </svg>
            <span>In 22 Sek. erklärt</span>
          </button>
          <a className="start-themen-link" href="#/themen">
            Welche Themen das Spiel schon kennt
          </a>
        </div>
        {ladeFehler ? (
          <div className="ladefehler" role="alert">
            <p>Die Spieldaten konnten nicht geladen werden ({ladeFehler}).</p>
            <button className="knopf knopf-gross" onClick={onBeispieldaten}>
              Mit Beispieldaten spielen
            </button>
          </div>
        ) : (
          <>
            {/* Ausdrückliche Einwilligung (Art. 9 DSGVO): Eingaben können politische Meinungen erkennen lassen. */}
            <label className="einwilligung" htmlFor={id}>
              <input
                id={id}
                type="checkbox"
                checked={einverstanden}
                onChange={(e) => onEinverstanden(e.target.checked)}
              />
              <span className="einwilligung-text">
                Ich bin einverstanden, dass eine KI meine Eingaben wie in der{' '}
                <a href="#/datenschutz">Datenschutzerklärung</a> beschrieben einordnet. Mir ist klar, dass sie
                politische Meinungen erkennen lassen können. Ich bin mindestens 16 Jahre alt.
              </span>
              <Kreuzfeld />
            </label>
            {!bereit && (
              <p className="meta start-laden" aria-live="polite">
                Lade Spieldaten …
              </p>
            )}
            <div className="modus-wahl" role="group" aria-label="Spielmodus wählen">
              <button
                type="button"
                className="knopf knopf-modus"
                onClick={() => onStart('parteien')}
                disabled={!bereit || !einverstanden}
              >
                <span className="modus-titel">Parteien-Duell</span>
                <span className="modus-kurz">Ihr wählt zwei Parteien – wessen Lösung mehr Punkte holt, gewinnt die Runde.</span>
              </button>
              <button
                type="button"
                className="knopf knopf-zweit knopf-modus"
                onClick={() => onStart('blind')}
                disabled={!bereit || !einverstanden}
              >
                <span className="modus-titel">Blind-Duell</span>
                <span className="modus-kurz">Zwei Lösungswege ohne Parteinamen: Tippt, wer dahintersteckt – dann kommen Parteien und Punkte.</span>
              </button>
            </div>
          </>
        )}
        <details className="datenschutz">
          <summary>
            <strong>Datenschutz:</strong> keine Konten, keine Cookies, deine Eingaben werden nicht gespeichert.
          </summary>
          Keine IP-Adressen, kein Audio. Deine Eingaben ordnet eine KI (Mistral, EU) ein; wir speichern sie nicht – weder
          im Wortlaut noch als Kurzfassung oder Ergebnis. Gespeichert wird nur, was du ausdrücklich als Thema vorschlägst.
          Die Wortwolke im Hintergrund zeigt die Themen, die das Spiel schon kennt – keine Eingaben.{' '}
          <a href="#/datenschutz">Datenschutzerklärung</a>
        </details>
      </div>
      <ErklaerVideoDialog offen={videoOffen} onSchliessen={() => setVideoOffen(false)} />
    </main>
  )
}
