import { useEffect, useMemo, useState } from 'react'
import { Aufloesung } from './components/Aufloesung'
import { Ende } from './components/Ende'
import { Fusszeile } from './components/Fusszeile'
import { Kopfzeile } from './components/Kopfzeile'
import { MockHinweis } from './components/MockHinweis'
import { BetaHinweis, TestphaseHinweis } from './components/TestphaseHinweis'
import { Testphasesperre } from './components/Testphasesperre'
import { Wortwolke } from './components/Wortwolke'
import { Themenstand } from './components/Themenstand'
import { Punktestand } from './components/Punktestand'
import { Runde } from './components/Runde'
import { Setup } from './components/Setup'
import { Start } from './components/Start'
import { DatenKontext } from './data/kontext'
import {
  gespeicherterZugang,
  ladeDaten,
  mitTestphase,
  MOCK_DATEN,
  sindBeispieldaten,
  speichereZugang,
  ZugangUngueltig,
  type Daten,
} from './data/quelle'
import { themenWoerter } from './data/wortwolke'
import { useHash, zurueck } from './navigation'
import {
  aktivesLand,
  anfangsZustand,
  blindAufloesen,
  einschaetzungAktualisieren,
  landAktualisieren,
  naechstesThema,
  rundeAbschliessen,
  spielBeenden,
  spielStarten,
  spielZuruecksetzen,
  type SpielModus,
  type SpielPhase,
  type SpielZustand,
} from './spiel'

export default function App() {
  const [zustand, setZustand] = useState<SpielZustand>(() => anfangsZustand())
  const { phase, modus, spieler, runden } = zustand
  const [startThemaId, setStartThemaId] = useState<number | null>(null)
  const [daten, setDaten] = useState<Daten | null>(null)
  const [ladeFehler, setLadeFehler] = useState<string | null>(null)
  const [zugangsHinweis, setZugangsHinweis] = useState<string | null>(null)
  // Nur für diese Sitzung im Speicher, damit der Weg zurück zur Startseite nicht erneut fragt.
  const [einverstanden, setEinverstanden] = useState(false)
  // Themenübersicht (#/themen): liegt über dem Spiel, damit eine laufende Partie erhalten bleibt.
  const themenSeite = useHash().startsWith('#/themen')
  // Erst nach dem Laden – bis dahin bleibt die Wortwolke leer.
  const woerter = useMemo(() => (daten ? themenWoerter(daten) : []), [daten])

  useEffect(() => {
    ladeDaten()
      .then(async (d) => {
        const zugang = gespeicherterZugang()
        if (!zugang) return d
        try {
          return await mitTestphase(d, zugang)
        } catch (e) {
          // Gesperrter oder unbekannter Zugang: normal weiterspielen, nur mit geprüften Daten.
          if (e instanceof ZugangUngueltig) speichereZugang(null)
          setZugangsHinweis(e instanceof Error ? e.message : String(e))
          return d
        }
      })
      .then(setDaten)
      .catch((e: unknown) => setLadeFehler(e instanceof Error ? e.message : String(e)))
  }, [])

  const aktuelleNr = runden.length + 1
  const spielBereit = spieler !== null || modus === 'blind'
  const land = aktivesLand(zustand)

  function neuesSpiel(ziel: SpielPhase = 'setup', zielModus: SpielModus = 'parteien') {
    setStartThemaId(null)
    setZustand(spielZuruecksetzen(ziel, zielModus))
    scrollTo({ top: 0 })
  }

  // Geschlossene Testphase: ohne gültigen Zugangslink kein Spiel. Offen, sobald die Beta freigegeben ist
  // (`einstellungen.ki_entwuerfe_oeffentlich` – dann sind KI-Entwürfe auch ohne Zugang lesbar).
  if (daten?.quelle === 'supabase' && !daten.testphase && !daten.beta) {
    return (
      <div className="app">
        {zugangsHinweis && (
          <div className="mock-hinweis" role="alert">
            {zugangsHinweis}
          </div>
        )}
        <Testphasesperre />
      </div>
    )
  }

  return (
    <DatenKontext.Provider value={daten ?? MOCK_DATEN}>
      {themenSeite && (
        <div className="app">
          {daten && sindBeispieldaten(daten) && <MockHinweis />}
          {daten?.testphase ? <TestphaseHinweis /> : daten?.beta && <BetaHinweis />}
          <Themenstand daten={daten} ladeFehler={ladeFehler} onZurueck={zurueck} />
          <Fusszeile />
        </div>
      )}
      <div className="app" hidden={themenSeite}>
        {/* Startseite: ganze Fläche; im Spiel nur links und rechts neben der Spalte. */}
        <Wortwolke woerter={woerter} nurRaender={phase !== 'start'} />
        {sindBeispieldaten(daten ?? MOCK_DATEN) && <MockHinweis />}
        {daten?.testphase ? <TestphaseHinweis /> : daten?.beta && <BetaHinweis />}
        {zugangsHinweis && (
          <div className="mock-hinweis" role="alert">
            {zugangsHinweis} Es werden nur geprüfte Daten gezeigt.
          </div>
        )}
        {phase !== 'start' && (
          <Kopfzeile
            spielLaeuft={phase === 'runde' || phase === 'aufloesung'}
            onStartseite={() => neuesSpiel('start')}
            onNeuesSpiel={() => neuesSpiel(modus === 'blind' ? 'start' : 'setup')}
          />
        )}
        {phase === 'start' && (
          <Start
            bereit={daten !== null}
            einverstanden={einverstanden}
            onEinverstanden={setEinverstanden}
            ladeFehler={ladeFehler}
            onBeispieldaten={() => {
              setLadeFehler(null)
              setDaten(MOCK_DATEN)
            }}
            onStart={(gewaehlterModus) => {
              setStartThemaId(null)
              setZustand(spielStarten(gewaehlterModus))
              scrollTo({ top: 0 })
            }}
          />
        )}
        {phase === 'setup' && (
          <Setup
            onFertig={(s) => {
              setZustand((alt) => ({ ...alt, modus: 'parteien', spieler: s, phase: 'runde' }))
              scrollTo({ top: 0 })
            }}
          />
        )}
        {spielBereit && (phase === 'runde' || phase === 'aufloesung') && (
          <Punktestand
            modus={modus}
            spieler={spieler}
            aktuelleRunde={phase === 'aufloesung' ? runden.length : aktuelleNr}
          />
        )}
        {phase === 'runde' && spielBereit && (
          <Runde
            key={`${aktuelleNr}-${startThemaId ?? 'frei'}`}
            nr={aktuelleNr}
            modus={modus}
            spieler={spieler}
            land={land}
            onLandChange={(l) => setZustand((alt) => landAktualisieren(alt, l))}
            startThemaId={startThemaId}
            onErgebnis={(r) => {
              setStartThemaId(null)
              setZustand((alt) => rundeAbschliessen(alt, r))
              scrollTo({ top: 0 })
            }}
          />
        )}
        {phase === 'aufloesung' && spielBereit && runden.length > 0 && (
          <Aufloesung
            runde={runden[runden.length - 1]}
            spieler={spieler}
            land={land}
            onEinschaetzung={(neu) => setZustand((alt) => einschaetzungAktualisieren(alt, neu))}
            onBlindAufloesen={() => setZustand(blindAufloesen)}
            onThema={(themaId) => {
              setStartThemaId(themaId)
              setZustand(naechstesThema)
              scrollTo({ top: 0 })
            }}
            onNeuesThema={() => {
              setStartThemaId(null)
              setZustand(naechstesThema)
              scrollTo({ top: 0 })
            }}
            onBeenden={() => {
              setStartThemaId(null)
              setZustand(spielBeenden)
              scrollTo({ top: 0 })
            }}
          />
        )}
        {phase === 'ende' && spielBereit && (
          <Ende
            modus={modus}
            spieler={spieler}
            land={land}
            runden={runden}
            onNeu={() => neuesSpiel(modus === 'blind' ? 'start' : 'setup')}
          />
        )}
        <Fusszeile />
      </div>
    </DatenKontext.Provider>
  )
}
