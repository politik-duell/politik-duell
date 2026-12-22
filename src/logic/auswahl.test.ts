import { describe, expect, it } from 'vitest'
import {
  alsDateien,
  ladeKatalog,
  spielbareAbdeckung,
  spielbareInstrumente,
  spielbareLandesprogramme,
  spielbareMassnahmen,
} from '../data/katalog'
import type { AbdeckungEintrag, InstrumentEintrag, Landesprogramm, Massnahme, Partei, Ursache } from '../data/types'
import {
  erzeugeZufall,
  passendeLoesungswege,
  waehleBlindDuell,
  waehleFuerPartei,
  waehleParteienDuell,
  type AuswahlDaten,
} from './auswahl'

// ---------------------------------------------------------------------------
// Synthetische Testdaten für präzise Randfall-Prüfungen
// ---------------------------------------------------------------------------

const PARTEIEN: Partei[] = [
  { id: 1, name: 'Partei Alpha', kurzname: 'Alpha', farbe: '#111111', programm_url: 'https://example.org/a.pdf', programm_stand: '2026-01-01' },
  { id: 2, name: 'Partei Beta', kurzname: 'Beta', farbe: '#222222', programm_url: 'https://example.org/b.pdf', programm_stand: '2026-01-01' },
  { id: 3, name: 'Partei Gamma', kurzname: 'Gamma', farbe: '#333333', programm_url: 'https://example.org/g.pdf', programm_stand: '2026-01-01' },
]

const URSACHEN: Pick<Ursache, 'id' | 'thema_id' | 'ebene'>[] = [
  { id: 201, thema_id: 2, ebene: 'bund' },
  { id: 202, thema_id: 2, ebene: 'bund' },
  { id: 206, thema_id: 2, ebene: 'land' },
  { id: 301, thema_id: 3, ebene: 'bund' },
]

const INSTRUMENTE: InstrumentEintrag[] = [
  {
    id: 900,
    thema_id: 2,
    name: 'Gemeinsamer Neubau-Impuls (Bund)',
    begruendung: 'Gemeinsame fachliche Einordnung zum Bund-Instrument.',
    evidenz: 'belegt',
    beleg_studie_url: 'https://example.org/studie-900',
    ebene: 'bund',
  },
  {
    id: 901,
    thema_id: 2,
    name: 'Sozialbindung im Land entfristen',
    begruendung: 'Gemeinsame fachliche Einordnung zum Land-Instrument.',
    evidenz: 'gemischt',
    ebene: 'land',
  },
]

const LANDESPROGRAMME: Landesprogramm[] = [
  { partei_id: 1, land: 'BE', url: 'https://example.org/a-be.pdf', stand: '2026-03-01', kein_programm: null },
  { partei_id: 2, land: 'BE', url: 'https://example.org/b-be.pdf', stand: '2026-03-01', kein_programm: null },
  { partei_id: 3, land: 'BE', url: null, stand: null, kein_programm: 'Nicht zur Abgeordnetenhauswahl angetreten.' },
  { partei_id: 1, land: 'ST', url: 'https://example.org/a-st.pdf', stand: '2026-03-01', kein_programm: null },
]

const ABDECKUNG: AbdeckungEintrag[] = [
  { thema_id: 2, partei_id: 1, land: null, art: 'massnahmen', begruendung: null, stand: '2026-04-01' },
  { thema_id: 2, partei_id: 2, land: null, art: 'massnahmen', begruendung: null, stand: '2026-04-01' },
  { thema_id: 2, partei_id: 3, land: null, art: 'keine', begruendung: 'Programm durchsucht, nichts zum Thema.', stand: '2026-04-01' },
  { thema_id: 2, partei_id: 1, land: 'BE', art: 'massnahmen', begruendung: null, stand: '2026-04-01' },
  { thema_id: 2, partei_id: 2, land: 'BE', art: 'massnahmen', begruendung: null, stand: '2026-04-01' },
  { thema_id: 2, partei_id: 1, land: 'ST', art: 'massnahmen', begruendung: null, stand: '2026-04-01' },
]

const massnahme = (ueber: Partial<Massnahme> & Pick<Massnahme, 'id' | 'partei_id' | 'beschreibung' | 'ursachen_ids'>): Massnahme => ({
  thema_id: 2,
  land: null,
  wirksamkeit: 2,
  umsetzbarkeit: 2,
  begruendung: 'Neutrale Begründung.',
  beleg_programm_url: `https://example.org/p${ueber.partei_id}.pdf#page=${ueber.id}`,
  evidenz: 'gemischt',
  stand: '2026-04-01',
  geprueft: true,
  ...ueber,
})

const BASIS_MASSNAHMEN: Massnahme[] = [
  // Gemeinsames Bund-Instrument 900: Alpha deckt 201 + 206, Beta nur 201 (je eigene Beschreibung & Beleg)
  massnahme({
    id: 1001,
    partei_id: 1,
    instrument_id: 900,
    beschreibung: 'Alpha: Neubau-Impuls mit Fokus auf Genossenschaften',
    ursachen_ids: [201, 206],
    wirksamkeit: 1,
    umsetzbarkeit: 1,
    zitat: 'Zitat Alpha zum Neubau-Impuls.',
  }),
  massnahme({
    id: 1002,
    partei_id: 2,
    instrument_id: 900,
    beschreibung: 'Beta: Neubau-Impuls mit steuerlichen Anreizen',
    ursachen_ids: [201],
    wirksamkeit: 1,
    umsetzbarkeit: 1,
    zitat: 'Zitat Beta zum Neubau-Impuls.',
  }),
  // Eigenständige Einzelmaßnahmen mit unterschiedlichen Ausgestaltungen/Bewertungen
  massnahme({
    id: 1003,
    partei_id: 1,
    beschreibung: 'Alpha: Befristete Mietpreisbremse verschärfen',
    ursachen_ids: [202],
    wirksamkeit: 3,
    umsetzbarkeit: 3,
    evidenz: 'belegt',
    begruendung: 'Eigene Begründung Alpha-Einzelmaßnahme.',
  }),
  massnahme({
    id: 1004,
    partei_id: 2,
    beschreibung: 'Beta: Unbefristete Mietpreisbremse (abweichende Ausgestaltung)',
    ursachen_ids: [202],
    wirksamkeit: 2,
    umsetzbarkeit: 2,
    begruendung: 'Eigene Begründung Beta-Einzelmaßnahme.',
  }),
  massnahme({
    id: 1005,
    partei_id: 1,
    beschreibung: 'Alpha: Großpaket deckt zwei Bundesursachen gleichzeitig',
    ursachen_ids: [201, 202],
    wirksamkeit: 0,
    umsetzbarkeit: 0,
  }),
  // Landesebene (Ursache 206): Berlin gemeinsames Instrument 901 + Sachsen-Anhalt Einzelmaßnahme
  massnahme({
    id: 2001,
    partei_id: 1,
    land: 'BE',
    instrument_id: 901,
    beschreibung: 'Alpha Berlin: Sozialbindung dauerhaft festschreiben',
    ursachen_ids: [206],
    beleg_programm_url: 'https://example.org/a-be.pdf#page=10',
  }),
  massnahme({
    id: 2002,
    partei_id: 2,
    land: 'BE',
    instrument_id: 901,
    beschreibung: 'Beta Berlin: Keine auslaufenden Bindungen mehr',
    ursachen_ids: [206],
    beleg_programm_url: 'https://example.org/b-be.pdf#page=12',
  }),
  massnahme({
    id: 2003,
    partei_id: 1,
    land: 'ST',
    beschreibung: 'Alpha Sachsen-Anhalt: Landeswohnungsgesellschaft gründen',
    ursachen_ids: [206],
    beleg_programm_url: 'https://example.org/a-st.pdf#page=4',
  }),
]

const basisDaten = (ueber: Partial<AuswahlDaten> = {}): AuswahlDaten => ({
  parteien: PARTEIEN,
  ursachen: URSACHEN,
  massnahmen: BASIS_MASSNAHMEN,
  abdeckung: ABDECKUNG,
  landesprogramme: LANDESPROGRAMME,
  instrumente: INSTRUMENTE,
  ...ueber,
})

// ---------------------------------------------------------------------------
// 1. Identische Wege (instrument) & Einzelmaßnahmen
// ---------------------------------------------------------------------------

describe('identische Wege (instrument) und Einzelmaßnahmen', () => {
  it('bündelt Maßnahmen mit gleichem Instrument zu einem Lösungsweg und erhält alle parteispezifischen Beschreibungen und Belege', () => {
    const wege = passendeLoesungswege(
      basisDaten(),
      { themaId: 2, ursachenIds: [201], land: null },
      { festeReihenfolge: true },
    )
    const gemeinsam = wege.find((w) => w.id === 900)!
    expect(gemeinsam).toBeDefined()
    expect(gemeinsam.art).toBe('instrument')
    expect(gemeinsam.schluessel).toBe('i900')
    expect(gemeinsam.titel).toBe('Gemeinsamer Neubau-Impuls (Bund)')
    expect(gemeinsam.abdeckung_anzahl).toBe(1)
    expect(gemeinsam.einordnung.begruendung).toBe('Gemeinsame fachliche Einordnung zum Bund-Instrument.')
    expect(gemeinsam.einordnung.beleg_studie_url).toBe('https://example.org/studie-900')
    expect(gemeinsam.beitraege).toHaveLength(2)
    expect(gemeinsam.beitraege.map((b) => b.partei.id)).toEqual([1, 2])
    expect(gemeinsam.beitraege[0].massnahmen[0]).toMatchObject({
      id: 1001,
      beschreibung: 'Alpha: Neubau-Impuls mit Fokus auf Genossenschaften',
      zitat: 'Zitat Alpha zum Neubau-Impuls.',
      beleg_programm_url: 'https://example.org/p1.pdf#page=1001',
    })
    expect(gemeinsam.beitraege[1].massnahmen[0]).toMatchObject({
      id: 1002,
      beschreibung: 'Beta: Neubau-Impuls mit steuerlichen Anreizen',
      zitat: 'Zitat Beta zum Neubau-Impuls.',
      beleg_programm_url: 'https://example.org/p2.pdf#page=1002',
    })
  })

  it('filtert innerhalb eines Instruments je Maßnahme nach passenden Ursachen', () => {
    // Ursache 206 (ohne Bundesland → Bund): nur Alpha (M1001) deckt 206 ab, Beta (M1002) nur 201.
    const nur206 = passendeLoesungswege(basisDaten(), { themaId: 2, ursachenIds: [206], land: null }, { festeReihenfolge: true })
    expect(nur206).toHaveLength(1)
    expect(nur206[0].id).toBe(900)
    expect(nur206[0].beitraege.map((b) => b.partei.id)).toEqual([1])

    // Beide Ursachen [201, 206]: beide Parteien enthalten, mit jeweils eigenen abgedeckten Ursachen.
    const beide = passendeLoesungswege(basisDaten(), { themaId: 2, ursachenIds: [201, 206], land: null }, { festeReihenfolge: true })
    const inst = beide.find((w) => w.id === 900)!
    expect(inst.ursachen_ids).toEqual([201, 206])
    expect(inst.abdeckung_anzahl).toBe(2)
    expect(inst.beitraege[0].ursachen_ids).toEqual([201, 206])
    expect(inst.beitraege[1].ursachen_ids).toEqual([201])
  })

  it('hält eigenständige Einzelmaßnahmen mit eigener Bewertung getrennt', () => {
    const wege = passendeLoesungswege(
      basisDaten(),
      { themaId: 2, ursachenIds: [202], land: null },
      { festeReihenfolge: true },
    )
    const einzeln = wege.filter((w) => w.art === 'einzelmassnahme')
    expect(einzeln.map((w) => w.id)).toEqual([1003, 1004, 1005])
    expect(einzeln[0]).toMatchObject({
      schluessel: 'm1003',
      titel: 'Alpha: Befristete Mietpreisbremse verschärfen',
      einordnung: { wirksamkeit: 3, umsetzbarkeit: 3, begruendung: 'Eigene Begründung Alpha-Einzelmaßnahme.' },
    })
    expect(einzeln[1]).toMatchObject({
      schluessel: 'm1004',
      titel: 'Beta: Unbefristete Mietpreisbremse (abweichende Ausgestaltung)',
      einordnung: { wirksamkeit: 2, umsetzbarkeit: 2, begruendung: 'Eigene Begründung Beta-Einzelmaßnahme.' },
    })
  })

  it('macht im Parteien-Duell gemeinsame Wege beider Parteien sichtbar und wählt den Hauptweg nach Punkten', () => {
    const duell = waehleParteienDuell(
      basisDaten(),
      { parteiIds: [1, 2], themaId: 2, ursachenIds: [201, 202], land: null },
      { seed: 'duell-1' },
    )
    expect(duell.gemeinsameWege.map((w) => w.id)).toEqual([900])
    expect(duell.gemeinsameWege[0].beitraege.map((b) => b.partei.id)).toEqual([1, 2])
    // Alpha hat 3 passende Wege: M1003 (3×3 = 9 Punkte) als Hauptweg, dann I900 (1 Punkt) und M1005 (0×0, 2 Ursachen).
    expect(duell.seiten[0].hauptweg?.id).toBe(1003)
    expect(duell.seiten[0].hauptweg?.punkteSumme).toBe(9)
    expect(duell.seiten[0].weitereWege.map((w) => w.id)).toEqual([900, 1005])
    // Gamma hat keine Maßnahme zum Thema → weitereParteienWege leer
    expect(duell.weitereParteienWege).toEqual([])
  })
})

// ---------------------------------------------------------------------------
// 2. Unvollständige Abdeckung
// ---------------------------------------------------------------------------

describe('unvollständige Abdeckung', () => {
  it('meldet „nicht_erfasst“ und ignoriert Maßnahmen ohne Abdeckungseintrag', () => {
    const ohneAlpha = basisDaten({
      abdeckung: ABDECKUNG.filter((a) => !(a.partei_id === 1 && a.land === null)),
    })
    const res = waehleFuerPartei(ohneAlpha, { parteiId: 1, themaId: 2, ursachenIds: [201], land: null }, { seed: 1 })
    expect(res.abdeckungStatus).toBe('nicht_erfasst')
    expect(res.hauptweg).toBeNull()
    expect(res.wege).toEqual([])
    expect(res.fehlend).toEqual([{ grund: 'nicht_erfasst', land: null, ursachen_ids: [201] }])
  })

  it('unterscheidet „kein_landesprogramm“ transparent von „nicht_erfasst“', () => {
    // Gamma (3) hat für Berlin ausdrücklich kein Landesprogramm.
    const gammaBe = waehleFuerPartei(basisDaten(), { parteiId: 3, themaId: 2, ursachenIds: [206], land: 'BE' }, { seed: 1 })
    expect(gammaBe.abdeckungStatus).toBe('kein_landesprogramm')
    expect(gammaBe.wege).toEqual([])
    expect(gammaBe.fehlend).toEqual([
      { grund: 'kein_landesprogramm', land: 'BE', ursachen_ids: [206], begruendung: 'Nicht zur Abgeordnetenhauswahl angetreten.' },
    ])

    // Beta (2) hat für Sachsen-Anhalt keinen Eintrag in landesprogramme → nicht_erfasst.
    const betaSt = waehleFuerPartei(basisDaten(), { parteiId: 2, themaId: 2, ursachenIds: [206], land: 'ST' }, { seed: 1 })
    expect(betaSt.abdeckungStatus).toBe('nicht_erfasst')
    expect(betaSt.fehlend).toEqual([{ grund: 'nicht_erfasst', land: 'ST', ursachen_ids: [206] }])
  })

  it('behandelt teilweise Abdeckung (Bund erfasst, Land fehlt) und unvollständiges durchsucht_fuer transparent', () => {
    // Beta mit [201 (Bund, erfasst), 206 (Land ST, nicht erfasst)]
    const gemischt = waehleFuerPartei(basisDaten(), { parteiId: 2, themaId: 2, ursachenIds: [201, 206], land: 'ST' }, { seed: 1 })
    expect(gemischt.abdeckungStatus).toBe('teilweise')
    expect(gemischt.wege.map((w) => w.id)).toEqual([900])
    expect(gemischt.fehlend).toEqual([{ grund: 'nicht_erfasst', land: 'ST', ursachen_ids: [206] }])

    // durchsucht_fuer deckt nur 201 ab, 202 wurde noch nicht durchsucht:
    const teilDurchsucht = basisDaten({
      abdeckung: ABDECKUNG.map((a) => (a.partei_id === 1 && a.land === null ? { ...a, durchsucht_fuer: [201] } : a)),
    })
    const res = waehleFuerPartei(teilDurchsucht, { parteiId: 1, themaId: 2, ursachenIds: [201, 202], land: null }, { festeReihenfolge: true })
    expect(res.abdeckungStatus).toBe('teilweise')
    expect(res.fehlend).toEqual([{ grund: 'nicht_erfasst', land: null, ursachen_ids: [202] }])
    // M1003 (nur 202) fällt heraus; M1005 (201, 202) darf nur noch 201 zählen!
    expect(res.wege.map((w) => [w.id, w.ursachen_ids])).toEqual([
      [900, [201]],
      [1005, [201]],
    ])
  })

  it('kennzeichnet „keine Maßnahme zum Thema“ ohne fehlende Abdeckung', () => {
    const gamma = waehleFuerPartei(basisDaten(), { parteiId: 3, themaId: 2, ursachenIds: [201], land: null }, { seed: 1 })
    expect(gamma.abdeckungStatus).toBe('vollstaendig')
    expect(gamma.keineMassnahmeZumThema).toBe(true)
    expect(gamma.hauptweg).toBeNull()
    expect(gamma.fehlend).toEqual([])
  })
})

// ---------------------------------------------------------------------------
// 3. Unterschiedliche Zuständigkeiten (Bund vs. Land)
// ---------------------------------------------------------------------------

describe('Bund- und Land-Zuständigkeit', () => {
  it('nutzt für Landesursachen das gewählte Bundesland und schließt Bund- sowie andere Landesmaßnahmen aus', () => {
    const berlin = passendeLoesungswege(basisDaten(), { themaId: 2, ursachenIds: [206], land: 'BE' }, { festeReihenfolge: true })
    expect(berlin.map((w) => [w.id, w.ebene, w.land])).toEqual([[901, 'land', 'BE']])
    expect(berlin[0].beitraege.map((b) => b.partei.id)).toEqual([1, 2])

    const st = passendeLoesungswege(basisDaten(), { themaId: 2, ursachenIds: [206], land: 'ST' }, { festeReihenfolge: true })
    expect(st.map((w) => [w.id, w.ebene, w.land])).toEqual([[2003, 'land', 'ST']])

    // Ohne Bundesland zählt für 206 das Bundesprogramm (M1001 → I900).
    const bund = passendeLoesungswege(basisDaten(), { themaId: 2, ursachenIds: [206], land: null }, { festeReihenfolge: true })
    expect(bund.map((w) => [w.id, w.ebene, w.land])).toEqual([[900, 'bund', null]])
  })

  it('zählt bei gemischten Bund- und Land-Ursachen mit gewähltem Bundesland keine Land-Ursache doppelt im Bundesprogramm', () => {
    // M1001 (Bund, I900) trägt ursachen_ids [201, 206]. Mit land: 'BE' ist für 206 Berlin zuständig → I900 darf nur [201] (1 Ursache) zählen.
    const mitBerlin = passendeLoesungswege(basisDaten(), { themaId: 2, ursachenIds: [201, 206], land: 'BE' }, { festeReihenfolge: true })
    const bundWeg = mitBerlin.find((w) => w.id === 900)!
    const landWeg = mitBerlin.find((w) => w.id === 901)!
    expect(bundWeg.ursachen_ids).toEqual([201])
    expect(bundWeg.abdeckung_anzahl).toBe(1)
    expect(landWeg.ursachen_ids).toEqual([206])
    expect(landWeg.abdeckung_anzahl).toBe(1)

    // Ohne Bundesland zählt M1001 für beide Ursachen [201, 206] → abdeckung_anzahl = 2.
    const ohneLand = passendeLoesungswege(basisDaten(), { themaId: 2, ursachenIds: [201, 206], land: null }, { festeReihenfolge: true })
    expect(ohneLand.find((w) => w.id === 900)?.abdeckung_anzahl).toBe(2)
  })
})

// ---------------------------------------------------------------------------
// 4. Sortierung nach Punkten & fairer Tie-Breaker
// ---------------------------------------------------------------------------

describe('Sortierung nach Punkten und fairer Tie-Breaker', () => {
  it('sortiert primär nach Punktesumme – mehr Ursachen helfen einem Weg mit 0×0 nicht', () => {
    // M1005 hat wirksamkeit=0, umsetzbarkeit=0, deckt aber [201, 202]; M1003 hat 3×3 und deckt nur [202].
    const res = waehleFuerPartei(basisDaten(), { parteiId: 1, themaId: 2, ursachenIds: [201, 202], land: null }, { seed: 'test-prim' })
    expect(res.hauptweg?.id).toBe(1003)
    expect(res.hauptweg?.punkte).toBe(9)
    expect(res.weitereWege.map((w) => [w.id, w.punkteSumme])).toEqual([
      [900, 1],
      [1005, 0],
    ])
  })

  it('rechnet Punkte wie bewertung.ts (Wirksamkeit × Umsetzbarkeit je Ursache) und dreht mit den Bewertungen die Reihenfolge', () => {
    const anfrage = { themaId: 2, ursachenIds: [201, 202], land: null }
    const original = passendeLoesungswege(basisDaten(), anfrage, { seed: 'punkte-42' })
    expect(original.map((w) => [w.schluessel, w.punkteSumme])).toEqual([
      ['m1003', 9],
      ['m1004', 4],
      ['i900', 1],
      ['m1005', 0],
    ])
    const invertiert = passendeLoesungswege(
      basisDaten({
        massnahmen: BASIS_MASSNAHMEN.map((m) => ({
          ...m,
          wirksamkeit: (3 - m.wirksamkeit) as Massnahme['wirksamkeit'],
          umsetzbarkeit: (3 - m.umsetzbarkeit) as Massnahme['umsetzbarkeit'],
        })),
      }),
      anfrage,
      { seed: 'punkte-42' },
    )
    // M1005: 3 × 3 = 9 je Ursache, 2 Ursachen = 18.
    const m1005 = invertiert.find((w) => w.schluessel === 'm1005')!
    expect(m1005.wirksamkeitGezaehlt).toBe(3)
    expect(m1005.punkteJeUrsache).toEqual({ 201: 9, 202: 9 })
    expect(invertiert.map((w) => [w.schluessel, w.punkteSumme])).toEqual([
      ['m1005', 18],
      ['i900', 4],
      ['m1004', 1],
      ['m1003', 0],
    ])
  })

  it('liefert bei gleichem Seed 100 % deterministische Ergebnisse unabhängig von der Eingangsreihenfolge', () => {
    const anfrage = { themaId: 2, ursachenIds: [202], land: null }
    const vorwaerts = passendeLoesungswege(basisDaten(), anfrage, { seed: 'stabil-7' })
    const rueckwaerts = passendeLoesungswege(
      basisDaten({ massnahmen: [...BASIS_MASSNAHMEN].reverse() }),
      anfrage,
      { seed: 'stabil-7' },
    )
    expect(rueckwaerts.map((w) => w.schluessel)).toEqual(vorwaerts.map((w) => w.schluessel))
  })

  it('verteilt Lösungswege mit gleichen Punkten über verschiedene Seeds fair (keine ID- oder Parteibevorzugung)', () => {
    // Mit überall 2 × 2 liegen bei Ursache 202 drei Wege gleichauf (je 4 Punkte, je 1 Ursache): m1003, m1004, m1005.
    const gleich = basisDaten({ massnahmen: BASIS_MASSNAHMEN.map((m) => ({ ...m, wirksamkeit: 2, umsetzbarkeit: 2 })) })
    const zaehler = new Map<string, number>()
    const durchlaeufe = 600
    for (let s = 0; s < durchlaeufe; s++) {
      const erster = passendeLoesungswege(gleich, { themaId: 2, ursachenIds: [202], land: null }, { seed: `duell-${s}` })[0]
      zaehler.set(erster.schluessel, (zaehler.get(erster.schluessel) ?? 0) + 1)
    }
    expect([...zaehler.keys()].sort()).toEqual(['m1003', 'm1004', 'm1005'])
    // Erwartungswert je Weg: 200; jeder sollte deutlich im fairen Bereich liegen.
    for (const anzahl of zaehler.values()) {
      expect(anzahl).toBeGreaterThan(140)
      expect(anzahl).toBeLessThan(260)
    }
  })

  it('akzeptiert einen direkt injizierten Zufallsgenerator und ignoriert doppelte oder fremde Ursachen', () => {
    const wege = passendeLoesungswege(
      basisDaten(),
      { themaId: 2, ursachenIds: [201, 201, 301], land: null },
      { zufall: () => 0 },
    )
    // Ursache 301 gehört zu Thema 3, doppeltes 201 zählt nur einmal → abdeckung_anzahl = 1.
    expect(wege.every((w) => w.abdeckung_anzahl === 1)).toBe(true)
    expect(wege.every((w) => w.ursachen_ids.every((id) => id === 201))).toBe(true)

    const gen = erzeugeZufall(12345)
    for (let i = 0; i < 20; i++) {
      const v = gen()
      expect(v).toBeGreaterThanOrEqual(0)
      expect(v).toBeLessThan(1)
    }
  })
})

// ---------------------------------------------------------------------------
// 5. Blind-Duell
// ---------------------------------------------------------------------------

describe('waehleBlindDuell', () => {
  it('zieht zwei unterschiedliche Lösungswege aus dem Gesamtkatalog und hält weitere Wege bereit', () => {
    const blind = waehleBlindDuell(basisDaten(), { themaId: 2, ursachenIds: [202], land: null }, { seed: 'blind-1' })
    expect(blind.duellWege).toHaveLength(2)
    expect(blind.duellWege[0].schluessel).not.toBe(blind.duellWege[1].schluessel)
    expect(blind.weitereWege).toHaveLength(1)
    expect(blind.alleWege).toHaveLength(3)
    expect(blind.unvollstaendigeParteien).toEqual([])
  })

  it('zeigt bei insgesamt nur einem passenden Weg genau diesen einen (kein künstlicher Gegensatz)', () => {
    // Berlin + Ursache 206: beide erfassten Parteien teilen sich dasselbe Instrument 901 → genau 1 Weg!
    const blind = waehleBlindDuell(basisDaten(), { themaId: 2, ursachenIds: [206], land: 'BE' }, { seed: 'blind-be' })
    expect(blind.duellWege).toHaveLength(1)
    expect(blind.duellWege[0].id).toBe(901)
    expect(blind.duellWege[0].beitraege.map((b) => b.partei.id)).toEqual([1, 2])
    expect(blind.weitereWege).toEqual([])
    // Gamma hat kein Berliner Landesprogramm → transparent in unvollstaendigeParteien.
    expect(blind.unvollstaendigeParteien.map((u) => u.partei.id)).toEqual([3])
  })

  it('liefert leere Listen, wenn keine Maßnahme passt', () => {
    const blind = waehleBlindDuell(basisDaten(), { themaId: 2, ursachenIds: [], land: null }, { seed: 'leer' })
    expect(blind.duellWege).toEqual([])
    expect(blind.weitereWege).toEqual([])
  })
})

// ---------------------------------------------------------------------------
// 6. Pilot-Integrationstest gegen echte Katalogdaten (daten/themen/02-miete.json)
// ---------------------------------------------------------------------------

describe('Pilot Miete (echte Daten aus daten/themen/02-miete.json)', () => {
  const [parteienDatei] = alsDateien(import.meta.glob('../../daten/parteien.json', { eager: true, import: 'default' }))
  const mieteDateien = alsDateien(import.meta.glob('../../daten/themen/02-miete.json', { eager: true, import: 'default' }))
  const katalog = ladeKatalog(parteienDatei, mieteDateien)

  const mieteDaten: AuswahlDaten = {
    parteien: katalog.parteien,
    ursachen: katalog.ursachen,
    massnahmen: spielbareMassnahmen(katalog, true),
    abdeckung: spielbareAbdeckung(katalog, true),
    landesprogramme: spielbareLandesprogramme(katalog),
    instrumente: spielbareInstrumente(katalog, true),
  }

  it('bündelt gemeinsame Miete-Wege (z. B. I6638 Mietendeckel, I6642 Wohnungsbau) und erhält Einzelmaßnahmen (M2012)', () => {
    const wege202 = passendeLoesungswege(mieteDaten, { themaId: 2, ursachenIds: [202], land: null }, { festeReihenfolge: true })
    // Bundesweiter Mietendeckel (I6638): Linke (16) und BSW (17) gemeinsam gebündelt
    const mietendeckel = wege202.find((w) => w.id === 6638)!
    expect(mietendeckel.art).toBe('instrument')
    expect(mietendeckel.titel).toBe('Bundesweiter Mietendeckel')
    expect(mietendeckel.beitraege.map((b) => b.partei.id)).toEqual([16, 17])
    expect(mietendeckel.beitraege[0].massnahmen[0].beschreibung).not.toBe(mietendeckel.beitraege[1].massnahmen[0].beschreibung)

    // Mietpreisbremse verlängern und ausweiten (I10987): SPD (M2011) und Grüne (M2021) gemeinsam (#186)
    const mietpreisbremse = wege202.find((w) => w.id === 10987)!
    expect(mietpreisbremse.art).toBe('instrument')
    expect(mietpreisbremse.beitraege.map((b) => b.partei.id)).toEqual([12, 13])
    expect(wege202.some((w) => w.id === 2011 || w.id === 2021)).toBe(false)

    // Kappungsgrenze 6 % in drei Jahren (M2012, SPD) bleibt eine Einzelmaßnahme
    const wege204 = passendeLoesungswege(mieteDaten, { themaId: 2, ursachenIds: [204], land: null }, { festeReihenfolge: true })
    expect(wege204.find((w) => w.id === 2012)?.art).toBe('einzelmassnahme')
  })

  it('trennt Bund und Länder bei Ursache 206 (Sozialwohnungen) sauber für Bund, BE, ST und MV', () => {
    const bund = passendeLoesungswege(mieteDaten, { themaId: 2, ursachenIds: [206], land: null }, { festeReihenfolge: true })
    expect(bund.every((w) => w.ebene === 'bund' && w.land === null)).toBe(true)
    expect(bund.some((w) => w.id === 6642)).toBe(true)

    const berlin = passendeLoesungswege(mieteDaten, { themaId: 2, ursachenIds: [206], land: 'BE' }, { festeReihenfolge: true })
    expect(berlin.every((w) => w.ebene === 'land' && w.land === 'BE')).toBe(true)
    // Fehlbelegungsabgabe in Berlin (I6649): CDU (11), FDP (14), AfD (15)
    const fehlbelegung = berlin.find((w) => w.id === 6649)!
    expect(fehlbelegung.beitraege.map((b) => b.partei.id)).toEqual([11, 14, 15])
    // Einzelmaßnahme Ankauf/Bindungsverlängerung (M6672, Linke Berlin) bleibt erhalten
    expect(berlin.find((w) => w.id === 6672)?.art).toBe('einzelmassnahme')

    // Sachsen-Anhalt: FDP (14) hat keine_massnahme → vollständig erfasst, kein Hauptweg
    const fdpSt = waehleFuerPartei(mieteDaten, { parteiId: 14, themaId: 2, ursachenIds: [206], land: 'ST' }, { seed: 'st' })
    expect(fdpSt.abdeckungStatus).toBe('vollstaendig')
    expect(fdpSt.keineMassnahmeZumThema).toBe(true)
    expect(fdpSt.hauptweg).toBeNull()
  })

  it('zieht im echten Miete-Katalog die zwei Wege mit den meisten Punkten – in zufälliger Reihenfolge', () => {
    const anfrage = { themaId: 2, ursachenIds: [201, 203, 205], land: null }
    const vorher = waehleBlindDuell(mieteDaten, anfrage, { seed: 'miete-pilot' })
    const nochmal = waehleBlindDuell(mieteDaten, anfrage, { seed: 'miete-pilot' })
    expect(vorher.duellWege).toHaveLength(2)
    expect(nochmal.alleWege.map((w) => w.schluessel)).toEqual(vorher.alleWege.map((w) => w.schluessel))
    const schwaechsterImDuell = Math.min(...vorher.duellWege.map((w) => w.punkteSumme))
    expect(vorher.weitereWege.every((w) => w.punkteSumme <= schwaechsterImDuell)).toBe(true)
    // Weg A ist nicht immer der stärkere: Bei 9 gegen 4 Punkten steht über viele Seeds mal der eine, mal der andere vorne.
    const ersterWeg = new Set<string>()
    for (let s = 0; s < 40; s++) {
      const d = waehleBlindDuell(basisDaten(), { themaId: 2, ursachenIds: [202], land: null }, { seed: `pos-${s}` })
      expect(d.duellWege.map((w) => w.schluessel).sort()).toEqual(['m1003', 'm1004'])
      ersterWeg.add(d.duellWege[0].schluessel)
    }
    expect(ersterWeg.size).toBe(2)
  })
})

describe('Grenzen der bestätigten Auswahl', () => {
  it('ignoriert unbekannte IDs auch bei der Prüfung der Programmabdeckung', () => {
    const anfrage = { themaId: 2, ursachenIds: [206, 999], land: 'BE', parteiId: 1 }
    const seite = waehleFuerPartei(basisDaten(), anfrage)
    expect(seite.programme.map((p) => p.land)).toEqual(['BE'])
  })

  it('zeigt bei verschiedenen Ländern keinen gemeinsamen Weg aus nicht gewählten Bundesprogrammen', () => {
    const daten = basisDaten({
      massnahmen: BASIS_MASSNAHMEN.map((m) => m.id === 1002 ? { ...m, ursachen_ids: [201, 206] } : m),
    })
    const anfrage = { themaId: 2, land: ['ST', 'BE'], parteiIds: [1, 2] } as const
    const duell = waehleParteienDuell(daten, { ...anfrage, ursachenIds: [206] })
    expect(duell.gemeinsameWege).toEqual([])
    const gemischt = waehleParteienDuell(daten, { ...anfrage, ursachenIds: [201, 206] })
    expect(gemischt.gemeinsameWege.map((w) => w.ursachen_ids)).toEqual([[201]])
  })
})
