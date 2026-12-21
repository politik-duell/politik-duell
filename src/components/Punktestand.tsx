import { gesamtpunkte, MODUS_LABEL, type RundenErgebnis, type SpielModus, type Spieler } from '../spiel'
import { parteiStil } from './stil'

/**
 * Kopfleiste im laufenden Spiel ohne festes Rundenziel (#161): Spielmodus, laufende Themennummer und der
 * Gesamtstand – im Parteien-Duell gewonnene Runden je Partei, im Blind-Duell richtige Tipps je Person.
 */
export function Punktestand({
  modus = 'parteien',
  spieler,
  runden,
  aktuelleRunde,
}: {
  modus?: SpielModus
  spieler?: [Spieler, Spieler] | null
  runden: RundenErgebnis[]
  aktuelleRunde: number
}) {
  const [pa, pb] = gesamtpunkte(runden)
  const einheit = modus === 'blind' || !spieler ? 'richtig' : 'gewonnen'
  return (
    <header className="punktestand" aria-label="Spielstand">
      <div className="team" style={spieler ? parteiStil(spieler[0].partei.farbe) : undefined}>
        <span className="team-name" title={spieler?.[0].partei.name}>
          <span className="team-buchstabe" aria-label="Spieler:in A">
            A
          </span>
          {spieler?.[0].partei.kurzname}
        </span>
        <Stand anzahl={pa} einheit={einheit} />
      </div>
      <div className="runden-anzeige">
        <strong>Thema {aktuelleRunde}</strong>
        <span className="modus-anzeige">{MODUS_LABEL[modus]}</span>
      </div>
      <div className="team team-rechts" style={spieler ? parteiStil(spieler[1].partei.farbe) : undefined}>
        <Stand anzahl={pb} einheit={einheit} />
        <span className="team-name" title={spieler?.[1].partei.name}>
          {spieler?.[1].partei.kurzname}
          <span className="team-buchstabe" aria-label="Spieler:in B">
            B
          </span>
        </span>
      </div>
    </header>
  )
}

/**
 * Gewonnene Runden (Parteien-Duell) bzw. richtige Tipps (Blind-Duell) – bewusst nicht „Punkte“, damit sie nicht
 * mit den Punkten einer Runde verwechselt werden.
 */
function Stand({ anzahl, einheit }: { anzahl: number; einheit: 'gewonnen' | 'richtig' }) {
  const text =
    einheit === 'gewonnen'
      ? `${anzahl} ${anzahl === 1 ? 'Runde' : 'Runden'} gewonnen`
      : `${anzahl} ${anzahl === 1 ? 'Tipp' : 'Tipps'} richtig`
  return (
    <span className="team-punkte" aria-label={text}>
      <span aria-hidden="true">{anzahl}</span>
      <small className="team-einheit" aria-hidden="true">
        {einheit}
      </small>
    </span>
  )
}
