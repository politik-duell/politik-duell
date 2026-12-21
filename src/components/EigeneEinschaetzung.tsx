import { useState } from 'react'
import {
  einschaetzungOptionen,
  einschaetzungText,
  type EinschaetzungOptionen,
  type EinschaetzungWahl,
  type RundenEinschaetzung,
} from '../spiel'

export interface EigeneEinschaetzungProps {
  /** Namen bzw. Bezeichnungen der beiden Spielenden (Standard: Spieler:in A / Spieler:in B). */
  spielerNamen: readonly [string, string]
  /** Beschriftungen für die wählbaren Optionen (leer, wenn nichts zur Wahl steht). */
  optionen: EinschaetzungOptionen
  /** Aktueller Stand der unabhängigen Einschätzungen (`[wahlA, wahlB]`). */
  wert: RundenEinschaetzung
  /** Wird bei jeder Auswahl oder beim Zurücksetzen aufgerufen. */
  onChange: (neu: RundenEinschaetzung) => void
  /** Optionale Überschrift (Standard: „Welcher Weg überzeugt euch?“). */
  titel?: string
  /** Optionaler Hinweistext unter der Überschrift. */
  hinweis?: string
  /** Optionale Frage je Person (Standard: „<Name>: Was überzeugt dich?“). */
  frageText?: (name: string) => string
  /** Ob nach beiden Wahlen ein Zurücksetzen angeboten wird (Standard: true; im Blind-Duell nach Auflösung false). */
  erlaubeReset?: boolean
  /** Optional im Blind-Duell vor der Auflösung: direkt auflösen, ohne dass beide abstimmen müssen. */
  onDirektAufloesen?: () => void
}

/** Ermittelt, wer gerade an der Reihe ist (null, sobald beide gewählt haben). */
export function aktivePerson(wert: RundenEinschaetzung, startPerson: 0 | 1 = 0): 0 | 1 | null {
  if (wert[0] !== null && wert[1] !== null) return null
  if (wert[0] === null && wert[1] === null) return startPerson
  return wert[0] === null ? 0 : 1
}

/** Ist die Wahl von Person `index` noch verdeckt (sie hat gewählt, die andere Person noch nicht)? */
export function istWahlVerdeckt(wert: RundenEinschaetzung, index: 0 | 1): boolean {
  return wert[index] !== null && wert[index === 0 ? 1 : 0] === null
}

/**
 * Unabhängige Zwei-Personen-Einschätzung direkt an einem Gerät (#162, #165):
 * - Keine Vorauswahl, keine Empfehlung, keine Punkte.
 * - Die erste abgegebene Wahl bleibt strikt verdeckt, bis die zweite Person gewählt hat.
 * - Vollständig freiwillig: blockiert weder „Neues Thema“ noch „Beenden“.
 */
export function EigeneEinschaetzung({
  spielerNamen,
  optionen,
  wert,
  onChange,
  titel = 'Welcher Weg überzeugt euch?',
  hinweis = 'Eure eigene Einschätzung – freiwillig und unabhängig. Die erste Wahl bleibt verdeckt, bis beide gewählt haben.',
  frageText = (name) => `${name}: Was überzeugt dich?`,
  erlaubeReset = true,
  onDirektAufloesen,
}: EigeneEinschaetzungProps) {
  const [startPerson, setStartPerson] = useState<0 | 1>(0)
  const liste = einschaetzungOptionen(optionen)
  if (!liste.length) return null

  const beideFertig = wert[0] !== null && wert[1] !== null
  const dran = aktivePerson(wert, startPerson)
  const andere: 0 | 1 | null = dran === null ? null : dran === 0 ? 1 : 0

  function waehlen(index: 0 | 1, wahl: EinschaetzungWahl) {
    const neu: RundenEinschaetzung = index === 0 ? [wahl, wert[1]] : [wert[0], wahl]
    onChange(neu)
  }

  function personZuruecksetzen(index: 0 | 1) {
    const neu: RundenEinschaetzung = index === 0 ? [null, wert[1]] : [wert[0], null]
    setStartPerson(index)
    onChange(neu)
  }

  return (
    <section className="einschaetzung-box" aria-label="Eigene Einschätzung">
      <div className="einschaetzung-kopf">
        <h3>{titel}</h3>
        <p className="einschaetzung-hinweis">{hinweis}</p>
      </div>

      {beideFertig ? (
        <div className="einschaetzung-ergebnis" aria-live="polite">
          <div className="einschaetzung-karten">
            {([0, 1] as const).map((i) => (
              <div key={i} className="einschaetzung-karte">
                <span className="einschaetzung-person">{spielerNamen[i]}</span>
                <strong className="einschaetzung-wahl">{einschaetzungText(wert[i]!, optionen)}</strong>
              </div>
            ))}
          </div>
          <p className="einschaetzung-impuls">
            {wert[0] === wert[1]
              ? 'Ihr seid euch hier einig.'
              : 'Ihr seht das unterschiedlich – ein guter Anlass zum Weiterreden.'}
          </p>
          {erlaubeReset && (
            <button
              type="button"
              className="knopf-link einschaetzung-reset"
              onClick={() => {
                setStartPerson(0)
                onChange([null, null])
              }}
            >
              Einschätzung neu abgeben
            </button>
          )}
        </div>
      ) : (
        dran !== null &&
        andere !== null && (
          <div className="einschaetzung-eingabe">
            <div className="einschaetzung-status" aria-live="polite">
              {istWahlVerdeckt(wert, andere) ? (
                <p className="einschaetzung-verdeckt">
                  <span className="einschaetzung-badge">Verdeckt gespeichert</span>{' '}
                  {spielerNamen[andere]} hat gewählt.{' '}
                  <button
                    type="button"
                    className="knopf-link"
                    onClick={() => personZuruecksetzen(andere)}
                  >
                    Wahl von {spielerNamen[andere]} zurücksetzen
                  </button>
                </p>
              ) : (
                <p className="einschaetzung-wechsel">
                  <span>Zuerst wählt {spielerNamen[dran]}.</span>{' '}
                  <button
                    type="button"
                    className="knopf-link"
                    onClick={() => setStartPerson(andere)}
                  >
                    Oder {spielerNamen[andere]} beginnt
                  </button>
                </p>
              )}
            </div>

            <fieldset key={dran} className="einschaetzung-optionen">
              <legend>{frageText(spielerNamen[dran])}</legend>
              <div className="einschaetzung-knoepfe">
                {liste.map((opt) => (
                  <button
                    key={opt.wert}
                    type="button"
                    className="ursache-chip einschaetzung-option"
                    aria-pressed={false}
                    onClick={() => waehlen(dran, opt.wert)}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </fieldset>

            {onDirektAufloesen && (
              <button type="button" className="knopf-link blind-direkt-aufloesen" onClick={onDirektAufloesen}>
                Direkt auflösen (ohne Einschätzung)
              </button>
            )}
          </div>
        )
      )}
    </section>
  )
}
