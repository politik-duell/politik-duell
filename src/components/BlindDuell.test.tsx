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
import type { AnalyseAntwort, Partei } from '../data/types'
import {
  aktivesLand,
  blindAufloesen,
  blindWegWertung,
  erstelleBlindRundenErgebnis,
  erstelleForderungsErgebnis,
  erstelleHaltungsErgebnis,
  erstelleRundenErgebnis,
  gesamtpunkte,
  landAktualisieren,
  naechstesThema,
  rundeAbschliessen,
  spielBeenden,
  spielStarten,
  spielZuruecksetzen,
  teilenText,
  tippTreffer,
  type BlindTipp,
  type RundenErgebnis,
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

/**
 * Tipp-Auswahl entfernen: Sie listet alle Parteien in fester Reihenfolge – gleich für jeden Weg, verrät also nichts.
 * (Geprüft in „listet in der Tipp-Auswahl alle Parteien gleich“.)
 */
const ohneTippAuswahl = (html: string) => html.replace(/<section class="blind-tipps"[\s\S]*?<\/section>/g, '')

/** Richtige Tipps für eine Runde: je Weg die erste Partei dahinter. */
const richtigeTipps = (runde: RundenErgebnis): BlindTipp =>
  [0, 1].map((i) => runde.blindAuswahl?.duellWege[i]?.beitraege[0].partei.id ?? null) as BlindTipp

/** Prüft streng, dass im gesamten gerenderten HTML (Text + Attribute) keinerlei Partei-Hinweis vorkommt. */
function erwarteOhneParteiLeaks(roh: string, parteien: readonly Partei[], programUrls: readonly string[] = []) {
  const html = ohneTippAuswahl(roh)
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
    const kopfHtml = renderMitDaten(<Punktestand modus={zustand.modus} spieler={zustand.spieler} runden={zustand.runden} aktuelleRunde={1} />)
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

    // Thema 1 abschließen, tippen, nächstes Thema starten -> Modus & Bundesland bleiben erhalten.
    const r1 = erstelleBlindRundenErgebnis(beispielAnalyse(), 1, aktivesLand(zustand), datenMitLand, {
      auswahlOptionen: { seed: 'flow-blind-1' },
    })
    zustand = rundeAbschliessen(zustand, r1)
    expect(zustand.phase).toBe('aufloesung')
    expect(zustand.runden[0].blindAufgeloest).toBe(false)

    // A tippt richtig, B tippt nicht.
    zustand = blindAufloesen(zustand, [richtigeTipps(r1), [null, null]])
    expect(zustand.runden[0].blindAufgeloest).toBe(true)
    expect(zustand.runden[0].punkte[0]).toBe(r1.blindAuswahl!.duellWege.length)
    expect(zustand.runden[0].punkte[1]).toBe(0)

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
    zustand = blindAufloesen(zustand, [richtigeTipps(r2), richtigeTipps(r2)])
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
    expect(endeHtml).toContain('richtige Tipps')
    const [pa, pb] = gesamtpunkte(zustand.runden)
    expect(endeHtml).toContain(`A ${pa} : ${pb} B`)

    // Teilen-Text ohne Parteien, ohne Punkte und ohne Tipps.
    const teilen = teilenText(zustand.runden, null)
    expect(teilen).toContain('2 Alltagsprobleme verglichen')
    for (const p of MOCK_DATEN.parteien) expect(teilen).not.toContain(p.kurzname)
    expect(teilen).not.toMatch(/Weg A|Weg B|Tipp|Punkte/i)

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
      <Aufloesung runde={zustand.runden[0]} spieler={spieler} onNeuesThema={() => {}} onBeenden={() => {}} />,
    )
    expect(html).toContain(spieler[0].partei.kurzname)
    // Punkte und Rundensieger sind zurück.
    expect(html).toContain('duell-summe')
    expect(html).toMatch(/Runde für|Gleichstand|Fast gleich|Niemand gewinnt|Keine Wertung/)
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

describe('Blind-Duell bei Problemen: Leak-Freiheit, Tipps & Auflösung mit Punkten (#165)', () => {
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
    expect(htmlVorher).toContain('Wer steckt dahinter?')
    expect(htmlVorher).toContain('Ohne Tipps auflösen')
    // Punkte und Bewertungsstufen kommen erst mit der Auflösung.
    expect(htmlVorher).not.toContain('weg-punkte')
    expect(htmlVorher).not.toContain('weg-einschaetzungen')

    // Null Leak: kein Parteiname, keine Farbe, kein Programmlink, kein Zitat, keine Forderungskarte, keine weiteren Parteien!
    const alleProgrammUrls = mieteDaten.massnahmen.map((m) => m.beleg_programm_url)
    erwarteOhneParteiLeaks(htmlVorher, mieteDaten.parteien, alleProgrammUrls)

    // Nach den Tipps: Auflösung zeigt Tipps, Punkte beider Wege und ALLE belegten Parteien, Zitate, Quellen und weitere Wege!
    const zustandAufgeloest = blindAufloesen(rundeAbschliessen(spielStarten('blind'), runde), [
      richtigeTipps(runde),
      [null, null],
    ])
    const aufgeloesteRunde = zustandAufgeloest.runden[0]
    expect(aufgeloesteRunde.blindAufgeloest).toBe(true)
    expect(aufgeloesteRunde.punkte).toEqual([2, 0])

    const htmlNachher = renderMitDaten(
      <Aufloesung
        runde={aufgeloesteRunde}
        spieler={null}
        onBlindAufloesen={() => {}}
        onNeuesThema={() => {}}
        onBeenden={() => {}}
      />,
      mieteDaten,
    )

    expect(htmlNachher).toContain('Eure Tipps')
    expect(htmlNachher).toContain('Weg A')
    expect(htmlNachher).toContain('weg-punkte')
    expect(htmlNachher).toContain('blind-weg-summe')
    expect(htmlNachher).toMatch(/Weg [AB] ist der wirksamere Weg|Gleichstand|Fast gleich/)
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

  it('zieht als Weg A und Weg B die zwei Wege mit den meisten Punkten und wertet sie wie im Parteien-Duell', () => {
    const mieteDaten = ladeMieteDaten()
    const analyse = beispielAnalyse({ thema_id: 2, ursachen_ids: [201, 202] })
    const runde = erstelleBlindRundenErgebnis(analyse, 1, null, mieteDaten, {
      auswahlOptionen: { seed: 'punkte-blind' },
    })
    const { duellWege, weitereWege } = runde.blindAuswahl!
    const schwaecher = Math.min(...duellWege.map((w) => w.punkteSumme))
    expect(weitereWege.every((w) => w.punkteSumme <= schwaecher)).toBe(true)
    const wertung = blindWegWertung(runde)!
    expect(wertung.punkte).toEqual(duellWege.map((w) => w.punkteSumme))
    expect(wertung.vorne.some(Boolean)).toBe(duellWege.some((w) => w.punkteSumme > 0))
  })

  it('unterstützt die direkte Auflösung ohne Tipps – dann ohne Punkte', () => {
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
        onBlindAufloesen={() => {}}
        onNeuesThema={() => {}}
        onBeenden={() => {}}
      />,
    )
    expect(zustand.runden[0].punkte).toEqual([0, 0])
    expect(html).toContain('Ohne Tipps aufgelöst – diese Runde bringt keine Punkte.')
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

    const htmlVorher = renderMitDaten(
      <Aufloesung
        runde={runde}
        spieler={null}
        onBlindAufloesen={() => {}}
        onNeuesThema={() => {}}
        onBeenden={() => {}}
      />,
      nurEinWegDaten,
    )
    expect(htmlVorher).toContain('ohne künstlichen Gegensatz')
    expect(htmlVorher).toContain('hinter diesem Weg')
    expect(htmlVorher).not.toContain('Weg B')
    erwarteOhneParteiLeaks(htmlVorher, nurEinWegDaten.parteien)

    // Nach den Tipps: beide Parteien hinter dem gemeinsamen Instrument werden aufgedeckt; jede zählt als richtiger Tipp.
    const [p1, p2] = runde.blindAuswahl!.duellWege[0].beitraege.map((b) => b.partei.id)
    const aufgeloest = blindAufloesen(rundeAbschliessen(spielStarten('blind'), runde), [
      [p1, null],
      [p2 ?? p1, null],
    ]).runden[0]
    expect(aufgeloest.punkte).toEqual([1, 1])
    const htmlNachher = renderMitDaten(
      <Aufloesung
        runde={aufgeloest}
        spieler={null}
        onBlindAufloesen={() => {}}
        onNeuesThema={() => {}}
        onBeenden={() => {}}
      />,
      nurEinWegDaten,
    )
    expect(htmlNachher).toContain('Eure Tipps')
    expect(htmlNachher).not.toContain('ist der wirksamere Weg')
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
        onBlindAufloesen={() => {}}
        onThema={() => {}}
        onNeuesThema={() => {}}
        onBeenden={() => {}}
      />,
    )

    // Streitfrage, beide parteineutralen Argumentseiten mit Quellen und ein Knopf zum Aufdecken – keine Abstimmung.
    expect(htmlVorher).toContain('Soll es ein generelles Tempolimit auf Autobahnen geben?')
    expect(htmlVorher).toContain('Argumente für „Ja“')
    expect(htmlVorher).toContain('Argumente für „Nein“')
    expect(htmlVorher).toContain('Quelle')
    expect(htmlVorher).toContain('Parteipositionen aufdecken')
    expect(htmlVorher).not.toContain('Beides nachvollziehbar')

    // Null Leak: keine Parteinamen, keine Parteifarben, keine Programmzitate, keine position-liste!
    expect(htmlVorher).not.toContain('position-liste')
    expect(htmlVorher).not.toContain('Wortlaut im Programm')
    erwarteOhneParteiLeaks(htmlVorher, MOCK_DATEN.parteien)

    // Aufdecken: alle Parteipositionen (Ja/Teils/Nein/Keine Aussage) samt Zitaten + verwandte Themen – ohne Punkte.
    const aufgeloest = blindAufloesen(rundeAbschliessen(spielStarten('blind'), runde)).runden[0]
    expect(aufgeloest.blindAufgeloest).toBe(true)
    expect(aufgeloest.punkte).toEqual([0, 0])

    const htmlNachher = renderMitDaten(
      <Aufloesung
        runde={aufgeloest}
        spieler={null}
        onBlindAufloesen={() => {}}
        onThema={() => {}}
        onNeuesThema={() => {}}
        onBeenden={() => {}}
      />,
    )
    expect(htmlNachher).toContain('position-liste')
    expect(htmlNachher).toContain('Wortlaut im Programm')
    for (const p of MOCK_DATEN.parteien) expect(htmlNachher).toContain(p.kurzname)
    // Verwandte Alltagsthemen als Buttons zum Weitergehen.
    expect(htmlNachher).toContain('Welches Alltagsproblem hängt für dich damit zusammen?')

    // Endbildschirm nennt die Haltung, der Teilen-Text nicht (Art. 9 DSGVO).
    const endeHtml = renderMitDaten(<Ende modus="blind" spieler={null} runden={[aufgeloest]} onNeu={() => {}} />)
    expect(endeHtml).toContain('Soll es ein generelles Tempolimit auf Autobahnen geben?')
    expect(teilenText([aufgeloest], null)).not.toMatch(/Tempolimit/i)
  })

  it('zeigt eine direkt geöffnete Forderung im Blind-Duell erst neutral ohne Parteien und deckt sie auf Knopfdruck auf', () => {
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
        onBlindAufloesen={() => {}}
        onNeuesThema={() => {}}
        onBeenden={() => {}}
      />,
    )
    expect(htmlVorher).toContain('Forderung · noch ohne Parteien')
    expect(htmlVorher).toContain('Parteien aufdecken')
    expect(htmlVorher).not.toContain('fund-liste')
    erwarteOhneParteiLeaks(htmlVorher, MOCK_DATEN.parteien)

    const aufgeloest = blindAufloesen(rundeAbschliessen(spielStarten('blind'), runde)).runden[0]
    expect(aufgeloest.blindAufgeloest).toBe(true)
    expect(aufgeloest.punkte).toEqual([0, 0])

    const htmlNachher = renderMitDaten(
      <Aufloesung
        runde={aufgeloest}
        spieler={null}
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

it('wertet Tipps: ein Punkt je richtiger Partei, falsche oder fehlende Tipps zählen nicht', () => {
  const runde = erstelleBlindRundenErgebnis(beispielAnalyse(), 1, null, MOCK_DATEN, { auswahlOptionen: { seed: 'tipps' } })
  const wege = runde.blindAuswahl!.duellWege
  expect(wege).toHaveLength(2)
  const falsch = (i: number) => MOCK_DATEN.parteien.find((p) => !wege[i].beitraege.some((b) => b.partei.id === p.id))?.id ?? null
  const richtig = richtigeTipps(runde)
  expect(tippTreffer(runde, richtig)).toBe(2)
  expect(tippTreffer(runde, [richtig[0], falsch(1)])).toBe(1)
  expect(tippTreffer(runde, [null, null])).toBe(0)

  const start = rundeAbschliessen(spielStarten('blind'), runde)
  const aufgeloest = blindAufloesen(start, [richtig, [falsch(0), richtig[1]]])
  expect(aufgeloest.runden[0].punkte).toEqual([2, 1])
  expect(aufgeloest.runden[0].tipps).toEqual([richtig, [falsch(0), richtig[1]]])
  // Ein zweites Aufdecken ändert nichts mehr.
  expect(blindAufloesen(aufgeloest, [[null, null], [null, null]])).toEqual(aufgeloest)
})

it('listet in der Tipp-Auswahl alle Parteien gleich – unabhängig vom gezogenen Weg', () => {
  const tippAuswahl = (seed: string) => {
    const runde = erstelleBlindRundenErgebnis(beispielAnalyse(), 1, null, MOCK_DATEN, { auswahlOptionen: { seed } })
    const html = renderMitDaten(
      <Aufloesung runde={runde} spieler={null} onBlindAufloesen={() => {}} onNeuesThema={() => {}} onBeenden={() => {}} />,
    )
    return html.match(/<section class="blind-tipps"[\s\S]*?<\/section>/)![0]
  }
  const a = tippAuswahl('liste-1')
  expect(tippAuswahl('liste-2')).toBe(a)
  for (const p of MOCK_DATEN.parteien) expect(a).toContain(`>${p.kurzname}</option>`)
  expect(a).not.toContain('--partei')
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
