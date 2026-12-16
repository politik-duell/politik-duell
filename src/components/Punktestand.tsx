import { MODUS_LABEL, type SpielModus, type Spieler } from '../spiel'
import { parteiStil } from './stil'

/**
 * Kopfleiste im laufenden Spiel ohne Rundenziel (#161): zeigt Spielmodus, ggf. gewählte Parteien
 * und die laufende Themennummer – ohne „von 5“ und ohne Punktestand.
 */
export function Punktestand({
  modus = 'parteien',
  spieler,
  aktuelleRunde,
}: {
  modus?: SpielModus
  spieler?: [Spieler, Spieler] | null
  aktuelleRunde: number
}) {
  const modusName = MODUS_LABEL[modus]
  return (
    <header
      className={`punktestand${spieler ? '' : ' punktestand-ohne-parteien'}`}
      aria-label={spieler ? 'Spielmodus, gewählte Parteien und aktuelles Thema' : 'Spielmodus und aktuelles Thema'}
    >
      {spieler && (
        <div className="team" style={parteiStil(spieler[0].partei.farbe)}>
          <span className="team-name" title={spieler[0].partei.name}>
            <span className="team-buchstabe" aria-label="Spieler:in A">
              A
            </span>
            {spieler[0].partei.kurzname}
          </span>
        </div>
      )}
      <div className="runden-anzeige">
        <strong>Thema {aktuelleRunde}</strong>
        <span className="modus-anzeige">{modusName}</span>
      </div>
      {spieler && (
        <div className="team team-rechts" style={parteiStil(spieler[1].partei.farbe)}>
          <span className="team-name" title={spieler[1].partei.name}>
            {spieler[1].partei.kurzname}
            <span className="team-buchstabe" aria-label="Spieler:in B">
              B
            </span>
          </span>
        </div>
      )}
    </header>
  )
}
