import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { pruefeAnfrage } from '../../supabase/functions/_shared/ki.ts'
import {
  alsDateien,
  ladeKatalog,
  spielbareAbdeckung,
  spielbareInstrumente,
  spielbareLandesprogramme,
  spielbareMassnahmen,
} from '../data/katalog'
import { DatenKontext } from '../data/kontext'
import { analyseAnfrageBody, BLIND_PARTEIEN_FALLBACK, MOCK_DATEN, type Daten } from '../data/quelle'
import type { AnalyseAntwort, Massnahme, Partei } from '../data/types'
import {
  aktivesLand,
  blindAufloesen,
  blindOptionen,
  einschaetzungAktualisieren,
  einschaetzungOptionen,
  erstelleBlindRundenErgebnis,
  erstelleForderungsErgebnis,
  erstelleHaltungsErgebnis,
  erstelleRundenErgebnis,
  haltungOptionen,
  landAktualisieren,
  naechstesThema,
  rundeAbschliessen,
  spielBeenden,
  spielStarten,
  spielZuruecksetzen,
  teilenText,
  type RundenEinschaetzung,
  type SpielZustand,
  type Spieler,
} from '../spiel'
import { Aufloesung } from './Aufloesung'
import { Ende } from './Ende'
import { Punktestand } from './Punktestand'
import { Runde } from './Runde'
import { Start } from './Start'

function renderMitDaten(element: React.ReactElement, daten: Daten = MOCK_DATEN): string {
  return renderToStaticMarkup(<DatenKontext.Provider value={daten}>{element}</DatenKontext.Provider>)
}

const beispielAnalyse = (ueber: Partial<AnalyseAntwort> = {}): AnalyseAntwort => ({
  typ: 'problem',
  nachfrage: null,
  thema_id: 2,
  ursachen_ids: [201, 202],
  zusammenfassung: 'Mieten steigen stark und es gibt zu wenige bezahlbare Wohnungen.',
  stichwort: 'Miete',
  einschaetzung: null,
  rueckmeldung: null,
  ...ueber,
})

/** Prüft streng, dass im gesamten gerenderten HTML (Text + Attribute) keinerlei Partei-Hinweis vorkommt. */
function erwarteOhneParteiLeaks(html: string, parteien: readonly Partei[], programUrls: readonly string[] = []) {
  expect(html).not.toContain('--partei')
  expect(html).not.toContain('weg-belege')
  expect(html).not.toContain('beleg-zitat')
  expect(html).not.toContain('fehler-link')
  expect(html).not.toContain('mailto:')
  expect(html).not.toContain('Programmzitat &amp; Belege')
  expect(html).not.toContain('Belege &amp; Programm')
  expect(html).not.toContain('Wortlaut im Programm')
  expect(html).not.toContain('Weitere Lösungswege aus dem Katalog')
  expect(html).not.toContain('aria-label="Forderungskarte"')
  expect(html).not.toContain('fund-liste')
  expect(html).not.toContain('position-liste')

  for (const p of parteien) {
    expect(html).not.toContain(p.name)
    expect(html).not.toContain(p.kurzname)
    for (const teil of p.kurzname.split('/')) {
      if (teil.trim().length >= 3) expect(html).not.toContain(teil.trim())
    }
    expect(html.toLowerCase()).not.toContain(p.farbe.toLowerCase())
    expect(html).not.toContain(p.programm_url)
  }
  for (const url of programUrls) {
    expect(html).not.toContain(url)
  }
}

function ladeMieteDaten(): Daten {
  const [parteienDatei] = alsDateien(import.meta.glob('../../daten/parteien.json', { eager: true, import: 'default' }))
  const mieteDateien = alsDateien(import.meta.glob('../../daten/themen/02-miete.json', { eager: true, import: 'default' }))
  const katalog = ladeKatalog(parteienDatei, mieteDateien)
  return {
    quelle: 'mock',
    testphase: false,
    beta: true,
    themen: katalog.themen,
    ursachen: katalog.ursachen,
    parteien: katalog.parteien,
    massnahmen: spielbareMassnahmen(katalog, true),
    abdeckung: spielbareAbdeckung(katalog, true),
    laender: [],
    landesprogramme: spielbareLandesprogramme(katalog),
    instrumente: spielbareInstrumente(katalog, true),
    haltungen: [],
    haltungPositionen: [],
    zielkonflikte: [],
  }
}

// ---------------------------------------------------------------------------
// 1. Direkte Moduswahl auf der Startseite & Durchlauf beider Modi
// ---------------------------------------------------------------------------

describe('Moduswahl und Spielablauf für beide Modi (#165)', () => {
  it('bietet auf der Startseite Parteien-Duell und Blind-Duell direkt an', () => {
    const htmlGesperrt = renderMitDaten(
      <Start
        bereit
        einverstanden={false}
        onEinverstanden={() => {}}
        ladeFehler={null}
        onBeispieldaten={() => {}}
        onStart={() => {}}
      />,
    )
    expect(htmlGesperrt).toContain('Parteien-Duell')
    expect(htmlGesperrt).toContain('Blind-Duell')
    expect(htmlGesperrt.match(/disabled=""/g)?.length).toBeGreaterThanOrEqual(2)

    const htmlBereit = renderMitDaten(
      <Start
        bereit
        einverstanden
        onEinverstanden={() => {}}
        ladeFehler={null}
        onBeispieldaten={() => {}}
        onStart={() => {}}
      />,
    )
    expect(htmlBereit).toContain('Parteien-Duell')
    expect(htmlBereit).toContain('Blind-Duell')
    expect(htmlBereit).not.toContain('disabled=""')
  })

  it('startet Parteien-Duell über Setup und Blind-Duell ohne Parteiwahl direkt ins Statement-Feld inkl. Bundesland-Wähler', () => {
    const startParteien = spielStarten('parteien')
    expect(startParteien).toEqual({ phase: 'setup', modus: 'parteien', spieler: null, runden: [] })

    let zustand: SpielZustand = spielStarten('blind')
    expect(zustand).toEqual({ phase: 'runde', modus: 'blind', spieler: null, runden: [] })

    // Optionales Bundesland im Blind-Duell setzen.
    zustand = landAktualisieren(zustand, 'ST')
    expect(aktivesLand(zustand)).toBe('ST')

    // Kopfleiste zeigt Blind-Duell ohne Parteien.
    const kopfHtml = renderMitDaten(<Punktestand modus={zustand.modus} spieler={zustand.spieler} aktuelleRunde={1} />)
    expect(kopfHtml).toContain('Blind-Duell')
    expect(kopfHtml).toContain('Thema 1')
    erwarteOhneParteiLeaks(kopfHtml, MOCK_DATEN.parteien)

    const datenMitLand: Daten = {
      ...MOCK_DATEN,
      laender: [{ id: 'ST', name: 'Sachsen-Anhalt', letzte_wahl: '2026-09-06' }],
      abdeckung: [
        ...MOCK_DATEN.abdeckung,
        { thema_id: 2, partei_id: 1, land: 'ST', art: 'massnahmen', begruendung: null, stand: '2026-03-01' },
      ],
    }

    // Runde im Blind-Duell zeigt Statement-Feld und dezenten Bundesland-Wähler – ohne Parteien.
    const rundeHtml = renderMitDaten(
      <Runde nr={1} modus="blind" spieler={null} land="ST" onLandChange={() => {}} onErgebnis={() => {}} />,
      datenMitLand,
    )
    expect(rundeHtml).toContain('Welches Alltagsproblem nervt dich?')
    expect(rundeHtml).toContain('Bundesland (optional, für Landesthemen)')
    expect(rundeHtml).toContain('Sachsen-Anhalt')
    expect(rundeHtml).toContain('Zufallsbeispiel')
    erwarteOhneParteiLeaks(rundeHtml, datenMitLand.parteien)

    // Thema 1 abschließen, abstimmen, nächstes Thema starten -> Modus & Bundesland bleiben erhalten.
    const r1 = erstelleBlindRundenErgebnis(beispielAnalyse(), 1, aktivesLand(zustand), datenMitLand, {
      auswahlOptionen: { seed: 'flow-blind-1' },
    })
    zustand = rundeAbschliessen(zustand, r1)
    expect(zustand.phase).toBe('aufloesung')
    expect(zustand.runden[0].blindAufgeloest).toBe(false)

    zustand = einschaetzungAktualisieren(zustand, ['a', null])
    expect(zustand.runden[0].blindAufgeloest).toBe(false)

    zustand = einschaetzungAktualisieren(zustand, ['a', 'b'])
    expect(zustand.runden[0].blindAufgeloest).toBe(true)

    zustand = naechstesThema(zustand)
    expect(zustand.phase).toBe('runde')
    expect(zustand.modus).toBe('blind')
    expect(zustand.spieler).toBeNull()
    expect(aktivesLand(zustand)).toBe('ST')

    // Thema 2 abschließen und in die Zusammenfassung gehen.
    const r2 = erstelleBlindRundenErgebnis(beispielAnalyse({ thema_id: 1, ursachen_ids: [101] }), 2, aktivesLand(zustand), datenMitLand, {
      auswahlOptionen: { seed: 'flow-blind-2' },
    })
    zustand = rundeAbschliessen(zustand, r2)
    zustand = einschaetzungAktualisieren(zustand, ['beide', 'beide'])
    zustand = spielBeenden(zustand)
    expect(zustand.phase).toBe('ende')
    expect(zustand.runden).toHaveLength(2)

    const endeHtml = renderMitDaten(
      <Ende modus={zustand.modus} spieler={zustand.spieler} land={aktivesLand(zustand)} runden={zustand.runden} onNeu={() => {}} />,
      datenMitLand,
    )
    expect(endeHtml).toContain('Blind-Duell')
    expect(endeHtml).toContain('Sachsen-Anhalt')
    expect(endeHtml).toContain('Alle Themen (2)')
    expect(endeHtml).toContain('Weg A')
    expect(endeHtml).toContain('Weg B')
    expect(endeHtml).toContain('Beide überzeugen')

    // Teilen-Text ohne Parteien, ohne Punkte und ohne persönliche Einschätzungen.
    const teilen = teilenText(zustand.runden, null)
    expect(teilen).toContain('2 Alltagsprobleme verglichen')
    for (const p of MOCK_DATEN.parteien) expect(teilen).not.toContain(p.kurzname)
    expect(teilen).not.toMatch(/Weg A|Weg B|Beide überzeugen|Punkte/i)

    // Neustart setzt Modus, Bundesland und Runden vollständig zurück.
    const reset = spielZuruecksetzen('start')
    expect(reset).toEqual({ phase: 'start', modus: 'parteien', spieler: null, runden: [] })
    expect(aktivesLand(reset)).toBeNull()
  })

  it('lässt auch das klassische Parteien-Duell vom Start bis zum nächsten Thema unverändert laufen', () => {
    const spieler: [Spieler, Spieler] = [
      { name: 'Spieler:in A', partei: MOCK_DATEN.parteien[0], land: null },
      { name: 'Spieler:in B', partei: MOCK_DATEN.parteien[1], land: null },
    ]
    let zustand: SpielZustand = { ...spielStarten('parteien'), spieler, phase: 'runde' }
    const r1 = erstelleRundenErgebnis(beispielAnalyse(), 1, spieler, MOCK_DATEN, { auswahlOptionen: { seed: 'partei-1' } })
    zustand = rundeAbschliessen(zustand, r1)
    const html = renderMitDaten(
      <Aufloesung runde={zustand.runden[0]} spieler={spieler} onEinschaetzung={() => {}} onNeuesThema={() => {}} onBeenden={() => {}} />,
    )
    expect(html).toContain(spieler[0].partei.kurzname)
    expect(html).toContain(spieler[1].partei.kurzname)
    expect(html).toContain('Neues Thema')

    zustand = naechstesThema(zustand)
    expect(zustand.phase).toBe('runde')
    expect(zustand.modus).toBe('parteien')
    expect(zustand.spieler).toEqual(spieler)
  })

  it('sendet im Blind-Duell einen neutralen Fallback für `parteien` an die Edge Function `analyse`', () => {
    const sitzungId = '0b5c1f3e-8d2a-4e7b-9c1d-2a3b4c5d6e7f'
    const body = analyseAnfrageBody(
      {
        verlauf: [{ von: 'spieler', text: 'Die Miete wird jedes Jahr teurer.' }],
        seiten: [{ land: 'ST' }, { land: 'ST' }],
      },
      sitzungId,
    )
    expect(body.parteien).toEqual(BLIND_PARTEIEN_FALLBACK)
    expect(body.parteien![0]).not.toBe(body.parteien![1])
    // Kompatibel sowohl mit aktuellem als auch mit älterem `pruefeAnfrage`.
    expect(pruefeAnfrage(body).parteien).toEqual(BLIND_PARTEIEN_FALLBACK)
  })
})

// ---------------------------------------------------------------------------
// 2. Strikte Leak-Freiheit, verdeckte Abstimmung & vollständige Auflösung
// ---------------------------------------------------------------------------

describe('Blind-Duell bei Problemen: Leak-Freiheit, verdeckte Wahl & Auflösung (#165)', () => {
  it('verrät vor der Auflösung keinerlei Partei-Merkmale und erlaubt nur neutrale Fachdetails (Mock & 02-miete.json)', () => {
    const mieteDaten = ladeMieteDaten()
    const analyse = beispielAnalyse({ thema_id: 2, ursachen_ids: [201, 202] })
    const runde = erstelleBlindRundenErgebnis(analyse, 1, null, mieteDaten, {
      forderung: { instrument_id: mieteDaten.instrumente[0].id, thema_id: 2 },
      auswahlOptionen: { seed: 'miete-blind-165' },
    })

    expect(runde.modus).toBe('blind')
    expect(runde.blindAufgeloest).toBe(false)
    expect(runde.blindAuswahl?.duellWege).toHaveLength(2)
    expect(runde.blindAuswahl!.duellWege[0].schluessel).not.toBe(runde.blindAuswahl!.duellWege[1].schluessel)

    const htmlVorher = renderMitDaten(
      <Aufloesung
        runde={runde}
        spieler={null}
        onEinschaetzung={() => {}}
        onBlindAufloesen={() => {}}
        onNeuesThema={() => {}}
        onBeenden={() => {}}
      />,
      mieteDaten,
    )

    // Weg A, Weg B und neutrale Fachdetails sind da.
    expect(htmlVorher).toContain('Weg A')
    expect(htmlVorher).toContain('Weg B')
    expect(htmlVorher).toContain('Fachliche Einordnung')
    expect(htmlVorher).toContain('Wirksamkeit')
    expect(htmlVorher).toContain('Umsetzbarkeit')
    expect(htmlVorher).toContain('Beide überzeugen')
    expect(htmlVorher).toContain('Keiner überzeugt')
    expect(htmlVorher).toContain('Unsicher')

    // Null Leak: kein Parteiname, keine Farbe, kein Programmlink, kein Zitat, keine Forderungskarte, keine weiteren Parteien!
    const alleProgrammUrls = mieteDaten.massnahmen.map((m) => m.beleg_programm_url)
    erwarteOhneParteiLeaks(htmlVorher, mieteDaten.parteien, alleProgrammUrls)

    // Erste Wahl bleibt strikt verdeckt: HTML für Person B ist byte-identisch, egal was Person A gewählt hat!
    const wahlenA: RundenEinschaetzung[] = [
      ['a', null],
      ['b', null],
      ['beide', null],
      ['keiner', null],
      ['unsicher', null],
    ]
    const htmlsNachA = wahlenA.map((eigeneEinschaetzung) =>
      renderMitDaten(
        <Aufloesung
          runde={{ ...runde, eigeneEinschaetzung }}
          spieler={null}
          onEinschaetzung={() => {}}
          onBlindAufloesen={() => {}}
          onNeuesThema={() => {}}
          onBeenden={() => {}}
        />,
        mieteDaten,
      ),
    )
    for (const h of htmlsNachA) {
      expect(h).toBe(htmlsNachA[0])
      expect(h).toContain('Verdeckt gespeichert')
      expect(h).toContain('Spieler:in B: Was überzeugt dich?')
      erwarteOhneParteiLeaks(h, mieteDaten.parteien, alleProgrammUrls)
    }

    // Nach der zweiten Wahl: Auflösung zeigt beide Entscheidungen + ALLE belegten Parteien, Zitate, Quellen und weitere Wege!
    const zustandAufgeloest = einschaetzungAktualisieren(
      rundeAbschliessen(spielStarten('blind'), runde),
      ['a', 'beide'],
    )
    const aufgeloesteRunde = zustandAufgeloest.runden[0]
    expect(aufgeloesteRunde.blindAufgeloest).toBe(true)

    const htmlNachher = renderMitDaten(
      <Aufloesung
        runde={aufgeloesteRunde}
        spieler={null}
        onEinschaetzung={() => {}}
        onBlindAufloesen={() => {}}
        onNeuesThema={() => {}}
        onBeenden={() => {}}
      />,
      mieteDaten,
    )

    expect(htmlNachher).toContain('Eure Entscheidungen')
    expect(htmlNachher).toContain('Weg A')
    expect(htmlNachher).toContain('Beide überzeugen')
    expect(htmlNachher).not.toContain('Einschätzung neu abgeben')
    // Alle Parteien hinter Weg A und Weg B erscheinen mit Namen, Farbe, Ausgestaltung, Beleg-Link und Fehler-melden.
    for (const weg of aufgeloesteRunde.blindAuswahl!.duellWege) {
      for (const b of weg.beitraege) {
        expect(htmlNachher).toContain(b.partei.kurzname)
        expect(htmlNachher).toContain(b.partei.farbe)
        for (const m of b.massnahmen) {
          expect(htmlNachher).toContain(m.beleg_programm_url)
        }
      }
    }
    expect(htmlNachher).toContain('Programmzitat &amp; Belege')
    expect(htmlNachher).toContain('Fehler melden')
    expect(htmlNachher).toContain('Weitere Lösungswege aus dem Katalog')
    expect(htmlNachher).toContain('Deine Forderung')
  })

  it('bleibt bei der Ziehung von Weg A und Weg B vollständig unabhängig von wirksamkeit und umsetzbarkeit', () => {
    const mieteDaten = ladeMieteDaten()
    const analyse = beispielAnalyse({ thema_id: 2, ursachen_ids: [201, 202] })
    const original = erstelleBlindRundenErgebnis(analyse, 1, null, mieteDaten, {
      auswahlOptionen: { seed: 'invarianz-blind' },
    })
    const invertiert = erstelleBlindRundenErgebnis(
      analyse,
      1,
      null,
      {
        ...mieteDaten,
        massnahmen: mieteDaten.massnahmen.map((m) => ({
          ...m,
          wirksamkeit: (3 - m.wirksamkeit) as Massnahme['wirksamkeit'],
          umsetzbarkeit: (3 - m.umsetzbarkeit) as Massnahme['umsetzbarkeit'],
        })),
      },
      { auswahlOptionen: { seed: 'invarianz-blind' } },
    )
    expect(invertiert.blindAuswahl?.duellWege.map((w) => w.schluessel)).toEqual(
      original.blindAuswahl?.duellWege.map((w) => w.schluessel),
    )
  })

  it('unterstützt die direkte Auflösung ohne vorherige Einschätzung', () => {
    const runde = erstelleBlindRundenErgebnis(beispielAnalyse(), 1, null, MOCK_DATEN, {
      auswahlOptionen: { seed: 'direkt-aufloesen' },
    })
    let zustand = rundeAbschliessen(spielStarten('blind'), runde)
    expect(zustand.runden[0].blindAufgeloest).toBe(false)

    zustand = blindAufloesen(zustand)
    expect(zustand.runden[0].blindAufgeloest).toBe(true)

    const html = renderMitDaten(
      <Aufloesung
        runde={zustand.runden[0]}
        spieler={null}
        onEinschaetzung={() => {}}
        onBlindAufloesen={() => {}}
        onNeuesThema={() => {}}
        onBeenden={() => {}}
      />,
    )
    expect(html).toContain('Direkt aufgelöst (ohne vorherige Einschätzung).')
    expect(html).toContain(zustand.runden[0].blindAuswahl!.duellWege[0].beitraege[0].partei.kurzname)
  })
})

// ---------------------------------------------------------------------------
// 3. Ein einzelner Lösungsweg im Katalog (kein künstlicher Gegensatz) & 0 Wege
// ---------------------------------------------------------------------------

describe('Blind-Duell bei genau einem oder keinem passenden Lösungsweg (#165)', () => {
  it('zeigt einen einzelnen Weg transparent ohne künstlichen Gegensatz – erst verdeckt, dann mit allen Parteien', () => {
    // Daten auf genau ein gemeinsames Instrument (90) mit zwei Parteien eingrenzen.
    const nurEinWegDaten: Daten = {
      ...MOCK_DATEN,
      massnahmen: MOCK_DATEN.massnahmen.filter((m) => m.thema_id === 2 && m.instrument_id === 90),
    }
    const runde = erstelleBlindRundenErgebnis(beispielAnalyse({ thema_id: 2, ursachen_ids: [202] }), 1, null, nurEinWegDaten, {
      auswahlOptionen: { seed: 'ein-weg' },
    })

    expect(runde.blindAuswahl?.duellWege).toHaveLength(1)
    expect(runde.blindAufgeloest).toBe(false)
    expect(einschaetzungOptionen(blindOptionen(runde.blindAuswahl)).map((o) => o.label)).toEqual([
      'Dieser Weg überzeugt mich',
      'Überzeugt mich nicht',
      'Unsicher',
    ])

    const htmlVorher = renderMitDaten(
      <Aufloesung
        runde={runde}
        spieler={null}
        onEinschaetzung={() => {}}
        onBlindAufloesen={() => {}}
        onNeuesThema={() => {}}
        onBeenden={() => {}}
      />,
      nurEinWegDaten,
    )
    expect(htmlVorher).toContain('ohne künstlichen Gegensatz')
    expect(htmlVorher).toContain('Dieser Weg überzeugt mich')
    expect(htmlVorher).not.toContain('Weg B')
    erwarteOhneParteiLeaks(htmlVorher, nurEinWegDaten.parteien)

    // Nach beiden Wahlen: beide Parteien hinter dem gemeinsamen Instrument werden aufgedeckt.
    const aufgeloest = einschaetzungAktualisieren(rundeAbschliessen(spielStarten('blind'), runde), ['a', 'keiner']).runden[0]
    const htmlNachher = renderMitDaten(
      <Aufloesung
        runde={aufgeloest}
        spieler={null}
        onEinschaetzung={() => {}}
        onBlindAufloesen={() => {}}
        onNeuesThema={() => {}}
        onBeenden={() => {}}
      />,
      nurEinWegDaten,
    )
    expect(htmlNachher).toContain('Dieser Weg überzeugt mich')
    expect(htmlNachher).toContain('Überzeugt mich nicht')
    for (const b of aufgeloest.blindAuswahl!.duellWege[0].beitraege) {
      expect(htmlNachher).toContain(b.partei.kurzname)
    }
  })

  it('behandelt 0 passende Lösungswege im Katalog transparent ohne Absturz', () => {
    const leerDaten: Daten = {
      ...MOCK_DATEN,
      massnahmen: [],
    }
    const runde = erstelleBlindRundenErgebnis(beispielAnalyse({ thema_id: 2, ursachen_ids: [201] }), 1, null, leerDaten)
    expect(runde.blindAuswahl?.duellWege).toEqual([])
    expect(runde.blindAufgeloest).toBe(true)

    const html = renderMitDaten(
      <Aufloesung
        runde={runde}
        spieler={null}
        onEinschaetzung={() => {}}
        onBlindAufloesen={() => {}}
        onNeuesThema={() => {}}
        onBeenden={() => {}}
      />,
      leerDaten,
    )
    expect(html).toContain('kein passender Lösungsweg vor')
    expect(html).toContain('Neues Thema')
    expect(html).toContain('Beenden')
  })
})

// ---------------------------------------------------------------------------
// 4. Blind-Duell bei reinen Haltungen & direkten Forderungen
// ---------------------------------------------------------------------------

describe('Blind-Duell bei reinen Haltungen und direkten Forderungen (#165)', () => {
  it('zeigt bei reinen Haltungen erst Streitfrage & parteineutrale Ja/Nein-Argumente, danach alle Parteipositionen & verwandte Themen', () => {
    expect(einschaetzungOptionen(haltungOptionen()).map((o) => o.label)).toEqual([
      'Ja',
      'Nein',
      'Beides nachvollziehbar',
      'Unsicher',
    ])

    const runde = erstelleHaltungsErgebnis(1, 1, MOCK_DATEN, {
      eingaben: ['Ich bin für ein Tempolimit auf Autobahnen.'],
      modus: 'blind',
    })
    expect(runde.modus).toBe('blind')
    expect(runde.art).toBe('haltung')
    expect(runde.blindAufgeloest).toBe(false)

    const htmlVorher = renderMitDaten(
      <Aufloesung
        runde={runde}
        spieler={null}
        onEinschaetzung={() => {}}
        onBlindAufloesen={() => {}}
        onThema={() => {}}
        onNeuesThema={() => {}}
        onBeenden={() => {}}
      />,
    )

    // Streitfrage, beide parteineutralen Argumentseiten mit Quellen und alle 4 Abstimmungsoptionen sind vorhanden.
    expect(htmlVorher).toContain('Soll es ein generelles Tempolimit auf Autobahnen geben?')
    expect(htmlVorher).toContain('Argumente für „Ja“')
    expect(htmlVorher).toContain('Argumente für „Nein“')
    expect(htmlVorher).toContain('Quelle')
    expect(htmlVorher).toContain('>Ja<')
    expect(htmlVorher).toContain('>Nein<')
    expect(htmlVorher).toContain('Beides nachvollziehbar')
    expect(htmlVorher).toContain('Unsicher')
    expect(htmlVorher).not.toContain('Keiner überzeugt')

    // Null Leak: keine Parteinamen, keine Parteifarben, keine Programmzitate, keine position-liste!
    expect(htmlVorher).not.toContain('position-liste')
    expect(htmlVorher).not.toContain('Wortlaut im Programm')
    erwarteOhneParteiLeaks(htmlVorher, MOCK_DATEN.parteien)

    // Erste Stimme bleibt verdeckt (byte-identisch für Person B über alle 4 Optionen).
    const haltungWahlen: RundenEinschaetzung[] = [
      ['a', null],
      ['b', null],
      ['beide', null],
      ['unsicher', null],
    ]
    const htmlsNachA = haltungWahlen.map((eigeneEinschaetzung) =>
      renderMitDaten(
        <Aufloesung
          runde={{ ...runde, eigeneEinschaetzung }}
          spieler={null}
          onEinschaetzung={() => {}}
          onBlindAufloesen={() => {}}
          onThema={() => {}}
          onNeuesThema={() => {}}
          onBeenden={() => {}}
        />,
      ),
    )
    for (const h of htmlsNachA) {
      expect(h).toBe(htmlsNachA[0])
      expect(h).toContain('Verdeckt gespeichert')
      erwarteOhneParteiLeaks(h, MOCK_DATEN.parteien)
    }

    // Nach zweiter Stimme: alle Parteipositionen (Ja/Teils/Nein/Keine Aussage) samt Zitaten + verwandte Themen!
    const aufgeloest = einschaetzungAktualisieren(rundeAbschliessen(spielStarten('blind'), runde), ['a', 'beide']).runden[0]
    expect(aufgeloest.blindAufgeloest).toBe(true)

    const htmlNachher = renderMitDaten(
      <Aufloesung
        runde={aufgeloest}
        spieler={null}
        onEinschaetzung={() => {}}
        onBlindAufloesen={() => {}}
        onThema={() => {}}
        onNeuesThema={() => {}}
        onBeenden={() => {}}
      />,
    )
    expect(htmlNachher).toContain('Eure Abstimmung')
    expect(htmlNachher).toContain('Beides nachvollziehbar')
    expect(htmlNachher).toContain('position-liste')
    expect(htmlNachher).toContain('Wortlaut im Programm')
    for (const p of MOCK_DATEN.parteien) expect(htmlNachher).toContain(p.kurzname)
    // Verwandte Alltagsthemen als Buttons zum Weitergehen.
    expect(htmlNachher).toContain('Welches Alltagsproblem hängt für dich damit zusammen?')

    // Endbildschirm zeigt Abstimmung korrekt und Teilen-Text enthält keine Haltung (Art. 9 DSGVO).
    const endeHtml = renderMitDaten(<Ende modus="blind" spieler={null} runden={[aufgeloest]} onNeu={() => {}} />)
    expect(endeHtml).toContain('Beides nachvollziehbar')
    expect(teilenText([aufgeloest], null)).not.toMatch(/Tempolimit|Beides nachvollziehbar/i)
  })

  it('zeigt eine direkt geöffnete Forderung im Blind-Duell erst neutral ohne Parteien und deckt sie nach Abstimmung auf', () => {
    const runde = erstelleForderungsErgebnis(90, 1, null, MOCK_DATEN, {
      themaId: 2,
      eingaben: ['Mietpreisbremse verschärfen'],
      modus: 'blind',
    })
    expect(runde.modus).toBe('blind')
    expect(runde.art).toBe('forderung')
    expect(runde.blindAufgeloest).toBe(false)

    const htmlVorher = renderMitDaten(
      <Aufloesung
        runde={runde}
        spieler={null}
        onEinschaetzung={() => {}}
        onBlindAufloesen={() => {}}
        onNeuesThema={() => {}}
        onBeenden={() => {}}
      />,
    )
    expect(htmlVorher).toContain('Forderung · noch ohne Parteien')
    expect(htmlVorher).toContain('Überzeugt mich')
    expect(htmlVorher).toContain('Überzeugt mich nicht')
    expect(htmlVorher).not.toContain('fund-liste')
    erwarteOhneParteiLeaks(htmlVorher, MOCK_DATEN.parteien)

    const aufgeloest = einschaetzungAktualisieren(rundeAbschliessen(spielStarten('blind'), runde), ['a', 'keiner']).runden[0]
    expect(aufgeloest.blindAufgeloest).toBe(true)

    const htmlNachher = renderMitDaten(
      <Aufloesung
        runde={aufgeloest}
        spieler={null}
        onEinschaetzung={() => {}}
        onBlindAufloesen={() => {}}
        onNeuesThema={() => {}}
        onBeenden={() => {}}
      />,
    )
    expect(htmlNachher).toContain('fund-liste')
    expect(htmlNachher).toContain('Deine Forderung')
    for (const p of MOCK_DATEN.parteien) expect(htmlNachher).toContain(p.kurzname)
  })
})

it('verwirft eine einzelne verdeckte Stimme bei direkter Auflösung, egal wer beginnt', () => {
  const runde = erstelleBlindRundenErgebnis(beispielAnalyse(), 1, null, MOCK_DATEN)
  const start = rundeAbschliessen(spielStarten('blind'), runde)
  for (const wahl of [['a', null], [null, 'b']] as RundenEinschaetzung[]) {
    const direkt = blindAufloesen(einschaetzungAktualisieren(start, wahl))
    expect(direkt.runden[0].blindAufgeloest).toBe(true)
    expect(direkt.runden[0].eigeneEinschaetzung).toEqual([null, null])
  }
  const beide = einschaetzungAktualisieren(start, ['a', 'b'])
  expect(blindAufloesen(beide).runden[0].eigeneEinschaetzung).toEqual(['a', 'b'])
})

it('erhält bei einem Landeswechsel die ursprünglichen Programme der Forderung im Rückblick', () => {
  const daten: Daten = {
    ...MOCK_DATEN,
    laender: [{ id: 'ST', name: 'Sachsen-Anhalt', letzte_wahl: '2026-09-06' }],
    instrumente: MOCK_DATEN.instrumente.map((i) => i.id === 90 ? { ...i, ebene: 'land' } : i),
  }
  const forderung = erstelleForderungsErgebnis(90, 1, null, daten, { land: 'ST' })
  const erste = rundeAbschliessen(landAktualisieren(spielStarten('blind'), 'ST'), forderung)
  const zweite = landAktualisieren(naechstesThema(erste), null)
  const ende = rundeAbschliessen(zweite, erstelleBlindRundenErgebnis(beispielAnalyse(), 2, null, daten))
  const html = renderMitDaten(<Ende modus="blind" spieler={null} runden={ende.runden} onNeu={() => {}} />, daten)
  expect(html).toContain('Landeswahlprogramme Sachsen-Anhalt')
})
