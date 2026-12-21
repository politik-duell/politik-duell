import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { Aufloesung } from '../components/Aufloesung'
import { Ende } from '../components/Ende'
import { Punktestand } from '../components/Punktestand'
import { entscheideDirektAbschluss } from '../components/Runde'
import { DatenKontext } from '../data/kontext'
import { MOCK_DATEN, type Daten } from '../data/quelle'
import type { AnalyseAntwort } from '../data/types'
import {
  anfangsZustand,
  gesamtpunkte,
  erstelleForderungsErgebnis,
  erstelleHaltungsErgebnis,
  erstelleRundenErgebnis,
  naechstesThema,
  rundeAbschliessen,
  spielBeenden,
  spielZuruecksetzen,
  teilenText,
  type SpielZustand,
  type Spieler,
} from '../spiel'

const spielerPaar = (daten: Daten, idA = 1, idB = 2, land: string | null = null): [Spieler, Spieler] => [
  { name: 'Spieler:in A', partei: daten.parteien.find((p) => p.id === idA)!, land },
  { name: 'Spieler:in B', partei: daten.parteien.find((p) => p.id === idB)!, land },
]

const problemAnalyse = (themaId = 2, ursachenIds = [201, 202], titel = 'Miete'): AnalyseAntwort => ({
  typ: 'problem',
  nachfrage: null,
  thema_id: themaId,
  ursachen_ids: ursachenIds,
  zusammenfassung: `Alltagsproblem zu ${titel}`,
  stichwort: titel,
  einschaetzung: null,
  rueckmeldung: null,
})

function renderMitDaten(daten: Daten, element: React.ReactElement): string {
  return renderToStaticMarkup(<DatenKontext.Provider value={daten}>{element}</DatenKontext.Provider>)
}

const sichtbarerText = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()

// ---------------------------------------------------------------------------
// 1. Einzelduell (ein einzelnes Thema ergibt ein vollständiges Duell)
// ---------------------------------------------------------------------------

describe('Einzelduelle und offene Spieldauer (#161)', () => {
  it('ermöglicht ein vollständiges Einzelduell mit direktem Abschluss nach nur einem Thema', () => {
    const spieler = spielerPaar(MOCK_DATEN, 1, 2, 'ST')
    let zustand: SpielZustand = { ...anfangsZustand('runde', 'parteien'), spieler }

    const erstes = erstelleRundenErgebnis(problemAnalyse(2, [201, 202], 'Miete'), 1, spieler, MOCK_DATEN, {
      auswahlOptionen: { seed: 'einzel-1' },
    })
    zustand = rundeAbschliessen(zustand, erstes)
    expect(zustand.phase).toBe('aufloesung')
    expect(zustand.runden).toHaveLength(1)

    // Die Runde ist gewertet: Punkte aus der Datenbank, eine Seite (oder beide bei Gleichauf) bekommt den Rundenpunkt.
    expect(zustand.runden[0].ergebnisse).not.toBeNull()
    expect(gesamtpunkte(zustand.runden)).toEqual(zustand.runden[0].punkte)

    // Auflösung bietet gleichwertig „Neues Thema“ und „Beenden“ – kein Rundenziel.
    const aufloesungHtml = renderMitDaten(
      MOCK_DATEN,
      <Aufloesung
        runde={zustand.runden[0]}
        spieler={spieler}
        onNeuesThema={() => {}}
        onBeenden={() => {}}
      />,
    )
    expect(aufloesungHtml).toContain('Neues Thema')
    expect(aufloesungHtml).toContain('Beenden')
    expect(aufloesungHtml).not.toMatch(/Nächste Runde|von 5/i)

    // Direktes Beenden nach nur 1 Thema führt in die vollständige Zusammenfassung.
    zustand = spielBeenden(zustand)
    expect(zustand.phase).toBe('ende')
    const endeHtml = renderMitDaten(MOCK_DATEN, <Ende spieler={spieler} runden={zustand.runden} onNeu={() => {}} />)
    expect(endeHtml).toContain('Euer Thema')
    expect(endeHtml).toContain('Thema 1')
    expect(endeHtml).toContain('Ihr habt über Miete gesprochen.')
    expect(endeHtml).toContain('das besprochene Anliegen')
    expect(endeHtml).toContain('gewonnene Runden')
    expect(endeHtml).not.toMatch(/von 5|Runde 1/i)

    const text = teilenText(zustand.runden, null)
    expect(text).toContain('ein Alltagsproblem verglichen: Miete')
    expect(text).not.toMatch(/von 5|5 Runden/i)
  })

  it('erlaubt freiwilliges Weiterspielen über mehr als fünf Themen ohne erzwungenes Ende und behält Modus, Parteien und Bundesland bei', () => {
    const spieler = spielerPaar(MOCK_DATEN, 1, 2, 'ST')
    let zustand: SpielZustand = { ...anfangsZustand('runde', 'parteien'), spieler }

    // 7 Themen hintereinander spielen (über die frühere Grenze von 5 hinaus).
    for (let nr = 1; nr <= 7; nr++) {
      const runde = erstelleRundenErgebnis(problemAnalyse(2, [201], `Thema ${nr}`), nr, spieler, MOCK_DATEN, {
        auswahlOptionen: { seed: `lang-${nr}` },
      })
      zustand = rundeAbschliessen(zustand, runde)
      expect(zustand.phase).toBe('aufloesung')
      expect(zustand.runden).toHaveLength(nr)

      if (nr < 7) {
        zustand = naechstesThema(zustand)
        expect(zustand.phase).toBe('runde')
        // Modus, gewählte Parteien und Bundesland bleiben beim Weiterspielen erhalten.
        expect(zustand.modus).toBe('parteien')
        expect(zustand.spieler).toEqual(spieler)
        expect(zustand.spieler?.[0].land).toBe('ST')
        expect(zustand.spieler?.[1].land).toBe('ST')
      }
    }

    // Auch nach dem 7. Thema gibt es kein erzwungenes Ende: „Neues Thema“ und „Beenden“ stehen beide bereit.
    expect(zustand.phase).toBe('aufloesung')
    expect(zustand.runden).toHaveLength(7)

    // Kopfleiste zeigt Themennummer 7, Modus und den laufenden Stand – ohne „von 5“.
    const kopfHtml = renderMitDaten(
      MOCK_DATEN,
      <Punktestand modus={zustand.modus} spieler={zustand.spieler} runden={zustand.runden} aktuelleRunde={7} />,
    )
    const kopfText = sichtbarerText(kopfHtml)
    expect(kopfText).toContain('Thema 7')
    expect(kopfText).toContain('Parteien-Duell')
    const [pa, pb] = gesamtpunkte(zustand.runden)
    expect(kopfHtml).toContain(`aria-label="${pa} ${pa === 1 ? 'Runde' : 'Runden'} gewonnen"`)
    expect(kopfHtml).toContain(`aria-label="${pb} ${pb === 1 ? 'Runde' : 'Runden'} gewonnen"`)
    expect(kopfText).not.toMatch(/von 5/i)

    // Auch ohne Parteien (Vorbereitung Blind-Duell) zeigt die Kopfleiste Modus und Themennummer ohne Rundenziel.
    const blindKopfHtml = renderMitDaten(
      MOCK_DATEN,
      <Punktestand modus="blind" spieler={null} runden={[]} aktuelleRunde={6} />,
    )
    const blindKopfText = sichtbarerText(blindKopfHtml)
    expect(blindKopfText).toContain('Thema 6')
    expect(blindKopfText).toContain('Blind-Duell')
    expect(blindKopfText).not.toMatch(/von 5/i)
    expect(blindKopfHtml).toContain('aria-label="0 Tipps richtig"')

    // Zusammenfassung & Teilen funktionieren für 7 Themen.
    zustand = spielBeenden(zustand)
    const endeHtml = renderMitDaten(MOCK_DATEN, <Ende spieler={spieler} runden={zustand.runden} onNeu={() => {}} />)
    expect(endeHtml).toContain('Alle Themen (7)')
    expect(endeHtml).toContain('Thema 7')
    expect(endeHtml).toContain('die 7 besprochenen Anliegen')
    expect(teilenText(zustand.runden, null)).toContain('7 Alltagsprobleme verglichen')
  })

  it('setzt beim Neustart bzw. Rückweg zur Startseite alle Eingaben, Parteien und Entscheidungen vollständig zurück', () => {
    const spieler = spielerPaar(MOCK_DATEN, 1, 2, 'ST')
    let zustand: SpielZustand = { ...anfangsZustand('runde', 'parteien'), spieler }
    zustand = rundeAbschliessen(
      zustand,
      erstelleRundenErgebnis(problemAnalyse(2, [201]), 1, spieler, MOCK_DATEN, {
        auswahlOptionen: { seed: 'reset-1' },
      }),
    )
    zustand = spielBeenden(zustand)

    const neuSetup = spielZuruecksetzen('setup')
    expect(neuSetup).toEqual({ phase: 'setup', modus: 'parteien', spieler: null, runden: [] })

    const neuStart = spielZuruecksetzen('start')
    expect(neuStart).toEqual({ phase: 'start', modus: 'parteien', spieler: null, runden: [] })
  })
})

// ---------------------------------------------------------------------------
// 2. Direkter Abschluss für Forderungen und Haltungen (bei Erhalt der Rückfrage)
// ---------------------------------------------------------------------------

describe('Forderungen & Haltungen mit direktem Abschluss (#161)', () => {
  it('behält bei bekannter Forderung die Rückfrage als Hauptweg und führt nach ausgeschöpfter Rückfrage direkt in die Auflösung', () => {
    const forderungMitNachfrage: AnalyseAntwort = {
      typ: 'forderung',
      nachfrage: 'Was läuft in deinem Alltag konkret schief?',
      thema_id: 2,
      ursachen_ids: [],
      instrument_id: 90,
      zusammenfassung: 'Forderung: Mietpreisbremse verschärfen',
    }
    const ersterSchritt = entscheideDirektAbschluss(forderungMitNachfrage, MOCK_DATEN, [null, null], {
      forderung: null,
      haltung: null,
      imGespraech: false,
    })
    // Rückfrage bleibt Hauptweg, aber die erkannte Forderung steht für den sekundären Knopf bereit.
    expect(ersterSchritt).toEqual({
      aktion: 'weiter',
      forderung: { instrument_id: 90, thema_id: 2 },
      haltung_id: null,
    })

    // Wenn nach der Rückfrage weiterhin kein Alltagsproblem genannt wird (nachfrage: null):
    // unmittelbarer Übergang in die Forderungs-Auflösung (auch wenn instrument_id aus dem Verlauf stammt).
    const forderungOhneNachfrage: AnalyseAntwort = {
      typ: 'forderung',
      nachfrage: null,
      thema_id: 2,
      ursachen_ids: [],
      instrument_id: null,
      zusammenfassung: 'Forderung: Einfach Mieten begrenzen',
    }
    const zweiterSchritt = entscheideDirektAbschluss(forderungOhneNachfrage, MOCK_DATEN, [null, null], {
      forderung: { instrument_id: 90, thema_id: 2 },
      haltung: null,
      imGespraech: true,
    })
    expect(zweiterSchritt).toEqual({
      aktion: 'direkt_forderung',
      forderung: { instrument_id: 90, thema_id: 2 },
    })

    // Auflösung und Zusammenfassung für das eigenständige Forderungs-Duell.
    const spieler = spielerPaar(MOCK_DATEN, 1, 2)
    const runde = erstelleForderungsErgebnis(90, 1, spieler, MOCK_DATEN, {
      themaId: 2,
      eingaben: ['Mietpreisbremse verschärfen'],
    })
    expect(runde.art).toBe('forderung')
    expect(runde.forderung).toEqual({ instrument_id: 90, thema_id: 2 })
    expect(runde.thema?.name).toBe('Miete')

    const html = renderMitDaten(
      MOCK_DATEN,
      <Aufloesung
        runde={runde}
        spieler={spieler}
        onNeuesThema={() => {}}
        onBeenden={() => {}}
      />,
    )
    expect(html).toContain('Forderung · Thema: Miete')
    expect(html).toContain('Deine Forderung')
    expect(html).toContain('Neues Thema')
    expect(html).toContain('Beenden')
    expect(html).not.toContain('Thema noch nicht im Katalog')

    const endeHtml = renderMitDaten(MOCK_DATEN, <Ende spieler={spieler} runden={[runde]} onNeu={() => {}} />)
    expect(endeHtml).toContain('Forderung · Miete')
    expect(endeHtml).toContain('Worüber ihr gesprochen habt')
    expect(endeHtml).not.toContain('Thema noch nicht im Katalog')
    expect(teilenText([runde], null)).toContain('ein Thema verglichen: Miete')
  })

  it('behält bei bekannter Haltung die Rückfrage als Hauptweg und ermöglicht den direkten Haltungs-Abschluss (ohne Haltung im Teilen-Text)', () => {
    const haltungAntwort: AnalyseAntwort = {
      typ: 'wert',
      nachfrage: null,
      thema_id: null,
      ursachen_ids: [],
      haltung_id: 1,
      zusammenfassung: 'Persönliche Haltung: Tempolimit',
    }
    // Erster Treffer: Rückfrage nach Alltagsproblem bleibt Hauptweg, Haltung steht für „Direkt diese Haltung anschauen“ bereit.
    const ersterSchritt = entscheideDirektAbschluss(haltungAntwort, MOCK_DATEN, [null, null], {
      forderung: null,
      haltung: null,
      imGespraech: false,
    })
    expect(ersterSchritt).toEqual({ aktion: 'weiter', forderung: null, haltung_id: 1 })

    // Bleibt die Person nach der Rückfrage bei derselben Haltung ohne Alltagsproblem: direkter Abschluss.
    const zweiterSchritt = entscheideDirektAbschluss(haltungAntwort, MOCK_DATEN, [null, null], {
      forderung: null,
      haltung: 1,
      imGespraech: false,
    })
    expect(zweiterSchritt).toEqual({ aktion: 'direkt_haltung', haltung_id: 1 })

    const spieler = spielerPaar(MOCK_DATEN, 1, 2)
    const runde = erstelleHaltungsErgebnis(1, 1, MOCK_DATEN, {
      eingaben: ['Ich finde, ein Tempolimit auf Autobahnen ist richtig.'],
    })
    expect(runde.art).toBe('haltung')
    expect(runde.status).toBe('vollstaendig')
    expect(runde.haltung).toEqual({ haltung_id: 1 })

    const html = renderMitDaten(
      MOCK_DATEN,
      <Aufloesung
        runde={runde}
        spieler={spieler}
        onNeuesThema={() => {}}
        onBeenden={() => {}}
      />,
    )
    expect(html).toContain('Soll es ein generelles Tempolimit auf Autobahnen geben?')
    expect(html).toContain('Neues Thema')
    expect(html).toContain('Beenden')
    expect(html).not.toContain('Thema noch nicht im Katalog')

    const endeHtml = renderMitDaten(MOCK_DATEN, <Ende spieler={spieler} runden={[runde]} onNeu={() => {}} />)
    expect(endeHtml).toContain('Thema 1')
    expect(endeHtml).toContain('Haltung')
    expect(endeHtml).toContain('Soll es ein generelles Tempolimit auf Autobahnen geben?')
    expect(endeHtml).not.toContain('Thema noch nicht im Katalog')

    // Datenschutz (Art. 9 DSGVO): die konkrete Haltung erscheint niemals im Teilen-Text.
    const text = teilenText([runde], null)
    expect(text).toBe(
      'Wir haben im Politik-Duell ein Thema verglichen. Welche Partei hat dafür die wirksamste Lösung – mit Beleg? Spielt es selbst.',
    )
    expect(text).not.toMatch(/Tempolimit/i)
  })
})

// ---------------------------------------------------------------------------
// 3. Fehlende oder unvollständige Daten bei Problem, Forderung und Haltung
// ---------------------------------------------------------------------------

describe('Fehlende Daten im Einzelduell (#161)', () => {
  it('zeigt fehlende Abdeckung bei einer Forderung transparent ohne Nachteil für eine Partei', () => {
    const ohneAlpha: Daten = {
      ...MOCK_DATEN,
      abdeckung: MOCK_DATEN.abdeckung.filter((a) => !(a.partei_id === 1 && a.thema_id === 2)),
      massnahmen: MOCK_DATEN.massnahmen.filter((m) => !(m.partei_id === 1 && m.instrument_id === 90)),
    }
    const spieler = spielerPaar(ohneAlpha, 1, 2)
    const runde = erstelleForderungsErgebnis(90, 1, spieler, ohneAlpha)
    expect(runde.status).toBe('unvollstaendig')

    const html = renderMitDaten(
      ohneAlpha,
      <Aufloesung
        runde={runde}
        spieler={spieler}
        onNeuesThema={() => {}}
        onBeenden={() => {}}
      />,
    )
    expect(html).toContain('noch nicht erfasst')
    expect(html).toContain('Fehlende Daten werden keiner Partei als Nachteil ausgelegt.')
    expect(html).toContain('Neues Thema')
    expect(html).toContain('Beenden')
  })

  it('behandelt unvollständig erfasste Haltungen („Alle oder keine“) und unbekannte Forderungen sachlich', () => {
    const spieler = spielerPaar(MOCK_DATEN, 1, 2)

    // Haltung 3 in MOCK_DATEN ist nur für zwei Parteien erfasst → keine Karte, transparente Erklärung.
    const haltungUnvollstaendig = erstelleHaltungsErgebnis(3, 1, MOCK_DATEN)
    expect(haltungUnvollstaendig.status).toBe('unvollstaendig')

    const haltungHtml = renderMitDaten(
      MOCK_DATEN,
      <Aufloesung
        runde={haltungUnvollstaendig}
        spieler={spieler}
        onNeuesThema={() => {}}
        onBeenden={() => {}}
      />,
    )
    expect(haltungHtml).toContain('noch nicht alle Parteien vollständig erfasst')
    expect(haltungHtml).toContain('keiner Partei als Nachteil ausgelegt')
    expect(haltungHtml).toContain('Neues Thema')
    expect(haltungHtml).toContain('Beenden')

    // Unbekanntes Instrument bei Forderung → transparente Meldung statt Absturz.
    const forderungUnbekannt = erstelleForderungsErgebnis(99999, 2, spieler, MOCK_DATEN)
    expect(forderungUnbekannt.status).toBe('ungeprueft')

    const forderungHtml = renderMitDaten(
      MOCK_DATEN,
      <Aufloesung
        runde={forderungUnbekannt}
        spieler={spieler}
        onNeuesThema={() => {}}
        onBeenden={() => {}}
      />,
    )
    expect(forderungHtml).toContain('Daten fehlen')
    expect(forderungHtml).toContain('Neues Thema')
    expect(forderungHtml).toContain('Beenden')
  })
})

it('ignoriert verspätete Analyseergebnisse nach einem Neustart oder Abschluss', () => {
  const spieler = spielerPaar(MOCK_DATEN, 1, 2)
  const ergebnis = erstelleRundenErgebnis(problemAnalyse(2, [201]), 1, spieler, MOCK_DATEN)
  const start = spielZuruecksetzen('start')
  expect(rundeAbschliessen(start, ergebnis)).toBe(start)
  const fertig = rundeAbschliessen({ ...anfangsZustand('runde'), spieler }, ergebnis)
  expect(rundeAbschliessen(fertig, ergebnis)).toBe(fertig)
})
