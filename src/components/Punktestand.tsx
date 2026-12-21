import { RUNDEN_GESAMT, type Spieler } from '../spiel'
import { parteiStil } from './stil'

/** Kopfleiste im laufenden Spiel: zeigt beide gewählten Parteien und die aktuelle Runde – ohne Punkte oder Siege. */
export function Punktestand({
  spieler,
  aktuelleRunde,
}: {
  spieler: [Spieler, Spieler]
  aktuelleRunde: number
}) {
  return (
    <header className="punktestand" aria-label="Gewählte Parteien und aktuelle Runde">
      <div className="team" style={parteiStil(spieler[0].partei.farbe)}>
        <span className="team-name" title={spieler[0].partei.name}>
          <span className="team-buchstabe" aria-label="Spieler:in A">
            A
          </span>
          {spieler[0].partei.kurzname}
        </span>
      </div>
      <div className="runden-anzeige">
        <strong>Runde {aktuelleRunde}</strong>
        von {RUNDEN_GESAMT}
      </div>
      <div className="team team-rechts" style={parteiStil(spieler[1].partei.farbe)}>
        <span className="team-name" title={spieler[1].partei.name}>
          {spieler[1].partei.kurzname}
          <span className="team-buchstabe" aria-label="Spieler:in B">
            B
          </span>
        </span>
      </div>
    </header>
  )
}
