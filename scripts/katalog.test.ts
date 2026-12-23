import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { pruefeDatenordner } from './katalog-laden'
import { seedSql } from './seed-sql'
import { pruefEinheiten, pruefeKatalog, spielbareAbdeckung, spielbareInstrumente, spielbareLandesprogramme, spielbareMassnahmen, type Datei } from '../src/data/katalog'

// Kleiner, gültiger Katalog mit echten (nicht fiktiven) Regeln als Ausgangspunkt.
const parteien = (fiktiv = false): Datei => ({
  pfad: 'parteien.json',
  inhalt: {
    fiktiv,
    parteien: [
      { id: 1, name: 'Partei Eins', kurzname: 'Eins', farbe: '#112233', programm_url: 'https://eins.de/programm.pdf', programm_stand: '2026-01-01', programm_sha256: 'a'.repeat(64) },
      { id: 2, name: 'Partei Zwei', kurzname: 'Zwei', farbe: '#445566', programm_url: 'https://zwei.de/programm.pdf', programm_stand: '2026-02-01', programm_sha256: 'b'.repeat(64) },
    ],
  },
})

const ZWEITE_SUCHE = { belege_geprueft: '2026-03-06', zweite_suche: 'Begriffe Praxis, Hausarzt erneut gesucht, Kapitel 3 gelesen, Treffermatrix 0' }

const massnahme = (ueber: Record<string, unknown> = {}) => ({
  id: 1,
  beschreibung: 'Mehr Praxen',
  ursachen_ids: [11],
  wirksamkeit: 3,
  umsetzbarkeit: 2,
  begruendung: 'Setzt an der Ursache an.',
  zitat: 'Wir schaffen mehr Praxen.',
  beleg_programm_url: 'https://eins.de/programm.pdf#page=4',
  stand: '2026-03-01',
  evidenz: 'belegt',
  beleg_studie_url: 'https://studie.de/praxen',
  geprueft: true,
  pruefung: { belege_geprueft: '2026-03-06' },
  bewertung: { anzahl: 2, median_w: 3, median_u: 2, spannweite: 1, datum: '2026-03-05', entwurf: [2, 2] },
  ...ueber,
})

const thema = (ueber: Record<string, unknown> = {}): Datei => ({
  pfad: 'themen/01-arzt.json',
  inhalt: {
    id: 1,
    name: 'Arzttermine',
    beschreibung: 'Lange Wartezeiten.',
    ziel: 'Termine in angemessener Zeit.',
    ursachen: [{ id: 11, beschreibung: 'Zu wenige Praxen', quelle_url: 'https://studie.de/aerzte', ebene: 'bund' }],
    abdeckung: [
      { partei_id: 1, massnahmen: [massnahme()] },
      { partei_id: 2, keine_massnahme: { begruendung: 'Programm durchsucht, nichts gefunden.', stand: '2026-03-01', geprueft: true, pruefung: ZWEITE_SUCHE } },
    ],
    ...ueber,
  },
})

const fehlerVon = (t: Datei, p = parteien()) => pruefeKatalog(p, [t]).fehler.join('\n')

describe('Datenkatalog: Prüfregeln', () => {
  it('akzeptiert einen vollständigen, belegten Katalog', () => {
    const { katalog, fehler, warnungen } = pruefeKatalog(parteien(), [thema()])
    expect(fehler).toEqual([])
    expect(warnungen).toEqual([])
    expect(katalog.massnahmen[0]).toMatchObject({ id: 1, thema_id: 1, partei_id: 1 })
    expect(katalog.ursachen[0]).toMatchObject({ id: 11, thema_id: 1 })
    expect(katalog.abdeckung).toEqual([
      { thema_id: 1, partei_id: 1, land: null, art: 'massnahmen', begruendung: null, stand: '2026-03-01', geprueft: true, ki_entwurf: false, aktuell: true },
      { thema_id: 1, partei_id: 2, land: null, art: 'keine', begruendung: 'Programm durchsucht, nichts gefunden.', stand: '2026-03-01', geprueft: true, ki_entwurf: false, aktuell: true },
    ])
  })

  it('behandelt fehlende Parteien in der Abdeckung als „noch nicht erfasst“', () => {
    const { katalog, fehler, warnungen } = pruefeKatalog(parteien(), [thema({ abdeckung: [{ partei_id: 1, massnahmen: [massnahme()] }] })])
    expect(fehler).toEqual([])
    expect(warnungen.join('\n')).toMatch(/noch nicht erfasst für „Zwei“ \(2\)/)
    expect(spielbareAbdeckung(katalog).map((a) => a.partei_id)).toEqual([1])
  })

  it('erlaubt ein Thema nur mit Ursachen (Schritt 1 des Ablaufs)', () => {
    const inhalt = { ...(thema().inhalt as Record<string, unknown>) }
    delete inhalt.abdeckung
    const { katalog, fehler, warnungen } = pruefeKatalog(parteien(), [{ pfad: 'themen/01-arzt.json', inhalt }])
    expect(fehler).toEqual([])
    expect(katalog.ursachen).toHaveLength(1)
    expect(katalog.abdeckung).toEqual([])
    expect(warnungen.join('\n')).toMatch(/noch nicht erfasst für „Eins“ \(1\), „Zwei“ \(2\)/)
    expect(warnungen.join('\n')).not.toMatch(/von keiner Partei adressiert/)
    expect(fehlerVon({ pfad: 'x.json', inhalt: { ...inhalt, abdeckung: {} } })).toMatch(/„abdeckung“ muss eine Liste sein/)
  })

  it('verlangt genau eines von massnahmen oder keine_massnahme', () => {
    const doppelt = { partei_id: 2, massnahmen: [massnahme({ id: 2 })], keine_massnahme: { begruendung: 'x', stand: '2026-03-01', geprueft: true, pruefung: ZWEITE_SUCHE } }
    expect(fehlerVon(thema({ abdeckung: [{ partei_id: 1, massnahmen: [massnahme()] }, doppelt] }))).toMatch(/genau eines/)
    expect(fehlerVon(thema({ abdeckung: [{ partei_id: 1, massnahmen: [] }, { partei_id: 2 }] }))).toMatch(/mindestens eine Maßnahme/)
  })

  it('verlangt bei echten Daten ein Ziel je Thema', () => {
    const t = thema(); delete (t.inhalt as Record<string, unknown>).ziel
    expect(fehlerVon(t)).toMatch(/„ziel“ fehlt/)
    expect(fehlerVon(t, parteien(true))).not.toMatch(/ziel/)
  })

  it('erlaubt einen Vermerk für nachträglich ergänzte Ursachen', () => {
    const u = { id: 11, beschreibung: 'Zu wenige Praxen', quelle_url: 'https://studie.de/aerzte', ebene: 'bund' }
    expect(fehlerVon(thema({ ursachen: [{ ...u, nachtraeglich: '2026-09-28: ergänzt, weil …' }] }))).toBe('')
    expect(fehlerVon(thema({ ursachen: [{ ...u, nachtraeglich: '' }] }))).toMatch(/„nachtraeglich“ fehlt oder ist leer/)
  })

  it('verlangt bei echten Daten ein wörtliches Zitat, bei fiktiven nicht', () => {
    const ohneZitat = { ...massnahme() } as Record<string, unknown>
    delete ohneZitat.zitat
    const t = thema({ abdeckung: [{ partei_id: 1, massnahmen: [ohneZitat] }, { partei_id: 2, keine_massnahme: { begruendung: 'x', stand: '2026-03-01', geprueft: true, pruefung: ZWEITE_SUCHE } }] })
    expect(fehlerVon(t)).toMatch(/„zitat“ fehlt/)
    expect(fehlerVon(t, parteien(true))).not.toMatch(/zitat/)
    expect(pruefeKatalog(parteien(), [thema()]).katalog.massnahmen[0].zitat).toBe('Wir schaffen mehr Praxen.')
  })

  it('erlaubt gleichen Namen und Kurznamen, aber keine Doppelung zwischen Parteien', () => {
    const p = parteien()
    const liste = (p.inhalt as { parteien: Record<string, unknown>[] }).parteien
    liste[0] = { ...liste[0], name: 'SPD', kurzname: 'SPD' }
    expect(pruefeKatalog(p, [thema()]).fehler.join('\n')).not.toMatch(/doppelt/)
    liste[1] = { ...liste[1], kurzname: 'SPD' }
    expect(pruefeKatalog(p, [thema()]).fehler.join('\n')).toMatch(/„SPD“ ist doppelt/)
  })

  it('verlangt einen Beleg mit Seitenanker im Programm genau dieser Partei', () => {
    const ohneAnker = thema({ abdeckung: [{ partei_id: 1, massnahmen: [massnahme({ beleg_programm_url: 'https://eins.de/programm.pdf' })] }, { partei_id: 2, keine_massnahme: { begruendung: 'x', stand: '2026-03-01', geprueft: true, pruefung: ZWEITE_SUCHE } }] })
    expect(fehlerVon(ohneAnker)).toMatch(/Seitenanker/)
    const fremd = thema({ abdeckung: [{ partei_id: 1, massnahmen: [massnahme({ beleg_programm_url: 'https://zwei.de/programm.pdf#page=3' })] }, { partei_id: 2, keine_massnahme: { begruendung: 'x', stand: '2026-03-01', geprueft: true, pruefung: ZWEITE_SUCHE } }] })
    expect(fehlerVon(fremd)).toMatch(/nicht auf das Programm der Partei/)
  })

  it('lehnt Werte außerhalb 0–3, fremde Ursachen und unbekannte Rollen ab', () => {
    const mit = (m: Record<string, unknown>) =>
      fehlerVon(thema({ abdeckung: [{ partei_id: 1, massnahmen: [massnahme(m)] }, { partei_id: 2, keine_massnahme: { begruendung: 'x', stand: '2026-03-01', geprueft: true, pruefung: ZWEITE_SUCHE } }] }))
    expect(mit({ wirksamkeit: 4 })).toMatch(/„wirksamkeit“ muss eine ganze Zahl von 0 bis 3/)
    expect(mit({ umsetzbarkeit: 1.5 })).toMatch(/„umsetzbarkeit“/)
    expect(mit({ ursachen_ids: [99] })).toMatch(/Ursache 99 gehört nicht zum Thema/)
    expect(mit({ rollen_modifikator: { pilot: { wert: 1, begruendung: 'x' } } })).toMatch(/unbekannte Rolle/)
    expect(mit({ rollen_modifikator: { mieter: { wert: 1 } } })).toMatch(/„begruendung“ fehlt/)
    expect(mit({ rollen_modifikator: { mieter: { wert: 3, begruendung: 'x' } } })).toMatch(/von -2 bis 2/)
    expect(mit({ wirkung: 3 })).toMatch(/unbekanntes Feld „wirkung“/)
  })

  it('bei echten Daten „geprueft“ erst ab zwei Bewertungen; Mediane passen zu den Werten', () => {
    const mit = (m: Record<string, unknown>, p = parteien()) =>
      fehlerVon(thema({ abdeckung: [{ partei_id: 1, massnahmen: [massnahme(m)] }, { partei_id: 2, keine_massnahme: { begruendung: 'x', stand: '2026-03-01', geprueft: true, pruefung: ZWEITE_SUCHE } }] }), p)
    const bw = { anzahl: 2, median_w: 3, median_u: 2, spannweite: 1, datum: '2026-03-05', entwurf: [2, 2] }
    expect(mit({ bewertung: undefined })).toMatch(/erst ab zwei unabhängigen Bewertungen/)
    expect(mit({ bewertung: { ...bw, anzahl: 1 } })).toMatch(/erst ab zwei unabhängigen Bewertungen/)
    expect(mit({ bewertung: undefined, geprueft: false })).toBe('')
    expect(mit({ bewertung: undefined }, parteien(true))).toBe('')
    expect(mit({ wirksamkeit: 2 })).toMatch(/weichen von den Medianen der Prüfung ab/)
    expect(mit({ bewertung: { ...bw, median_w: 2.5 } })).toMatch(/„median_w“ muss eine ganze Zahl/)
    expect(mit({ bewertung: { ...bw, entwurf: [2] } })).toMatch(/„entwurf“/)
    expect(mit({ bewertung: { ...bw, namen: ['Erika'] } })).toMatch(/unbekanntes Feld „namen“/)
  })

  it('verlangt Quellen für Ursachen und verbietet Platzhalter-Links bei echten Daten', () => {
    expect(fehlerVon(thema({ ursachen: [{ id: 11, beschreibung: 'Zu wenige Praxen' }] }))).toMatch(/„quelle_url“ fehlt/)
    const platzhalter = thema({ ursachen: [{ id: 11, beschreibung: 'x', quelle_url: 'https://example.org/studie' }] })
    expect(fehlerVon(platzhalter)).toMatch(/Platzhalter-Link/)
    expect(fehlerVon(platzhalter, parteien(true))).not.toMatch(/Platzhalter-Link/)
  })

  it('verlangt eine Neuprüfung, wenn der Eintrag älter als das Programm ist', () => {
    const alt = thema({ abdeckung: [{ partei_id: 1, massnahmen: [massnahme({ stand: '2025-12-01' })] }, { partei_id: 2, keine_massnahme: { begruendung: 'x', stand: '2026-01-15', geprueft: true, pruefung: ZWEITE_SUCHE } }] })
    const f = fehlerVon(alt)
    expect(f).toMatch(/2025-12-01 liegt vor dem Programmstand 2026-01-01/)
    expect(f).toMatch(/2026-01-15 liegt vor dem Programmstand 2026-02-01/)
  })

  it('erkennt doppelte IDs über Dateien hinweg', () => {
    const zweites = thema({ name: 'Anderes' })
    const f = pruefeKatalog(parteien(), [thema(), zweites]).fehler.join('\n')
    expect(f).toMatch(/Themen-ID 1 ist doppelt/)
    expect(f).toMatch(/Ursachen-ID 11 ist doppelt/)
    expect(f).toMatch(/Maßnahmen-ID 1 ist schon vergeben/)
  })

  it('übernimmt bei echten Daten nur vollständig geprüfte Einträge je Thema und Partei', () => {
    // Partei 1: eine Maßnahme geprüft, eine nicht → ganzer Eintrag gilt als „noch nicht erfasst“.
    const t = thema({ abdeckung: [{ partei_id: 1, massnahmen: [massnahme(), massnahme({ id: 2, geprueft: false })] }, { partei_id: 2, keine_massnahme: { begruendung: 'x', stand: '2026-03-01', geprueft: true, pruefung: ZWEITE_SUCHE } }] })
    const echt = pruefeKatalog(parteien(), [t])
    expect(echt.fehler).toEqual([])
    expect(echt.warnungen).toHaveLength(1)
    expect(spielbareMassnahmen(echt.katalog)).toEqual([])
    expect(spielbareAbdeckung(echt.katalog)).toEqual([
      { thema_id: 1, partei_id: 2, land: null, art: 'keine', begruendung: 'x', stand: '2026-03-01' },
    ])

    // Sind alle Maßnahmen geprüft, zählt der Eintrag.
    const fertig = thema({ abdeckung: [{ partei_id: 1, massnahmen: [massnahme(), massnahme({ id: 2 })] }, { partei_id: 2, keine_massnahme: { begruendung: 'x', stand: '2026-03-01', geprueft: false } }] })
    const k = pruefeKatalog(parteien(), [fertig]).katalog
    expect(spielbareMassnahmen(k).map((m) => m.id)).toEqual([1, 2])
    expect(spielbareAbdeckung(k).map((a) => a.partei_id)).toEqual([1])

    const fiktiv = pruefeKatalog(parteien(true), [t])
    expect(fiktiv.warnungen).toEqual([])
    expect(spielbareMassnahmen(fiktiv.katalog).map((m) => m.id)).toEqual([1, 2])
  })
})

describe('Datenkatalog: Länder und Stand der Forschung', () => {
  // Partei 1 hat ein Programm zur letzten Wahl in ST, Partei 2 ist dort nicht angetreten.
  const mitLaendern = (ueber: Record<string, unknown>[] = []): Datei => {
    const p = parteien()
    const inhalt = p.inhalt as { parteien: Record<string, unknown>[] } & Record<string, unknown>
    inhalt.laender = [{ id: 'ST', name: 'Sachsen-Anhalt', letzte_wahl: '2026-09-06' }]
    inhalt.parteien[0].landesprogramme = [
      { land: 'ST', landtagswahl: '2026-09-06', url: 'https://eins.de/st.pdf', stand: '2026-04-01', sha256: 'c'.repeat(64) },
      ...ueber,
    ]
    inhalt.parteien[1].landesprogramme = [{ land: 'ST', landtagswahl: '2026-09-06', kein_programm: 'nicht angetreten' }]
    return p
  }
  const landUrsachen = [
    { id: 11, beschreibung: 'Zu wenige Praxen', quelle_url: 'https://studie.de/aerzte', ebene: 'bund' },
    { id: 12, beschreibung: 'Zu wenige Lehrkräfte', quelle_url: 'https://studie.de/schule', ebene: 'land' },
  ]
  const landMassnahme = (ueber: Record<string, unknown> = {}) =>
    massnahme({ id: 5, ursachen_ids: [12], beleg_programm_url: 'https://eins.de/st.pdf#page=7', stand: '2026-05-01', ...ueber })
  const mitLandEintrag = (m: Record<string, unknown> = landMassnahme()) =>
    thema({ ursachen: landUrsachen, abdeckung: [...(thema().inhalt as { abdeckung: unknown[] }).abdeckung, { partei_id: 1, land: 'ST', landtagswahl: '2026-09-06', massnahmen: [m] }] })

  it('liest Länder und Landesprogramme; nur aktuelle zählen', () => {
    const { katalog, fehler } = pruefeKatalog(mitLaendern(), [mitLandEintrag()])
    expect(fehler).toEqual([])
    expect(katalog.laender).toEqual([{ id: 'ST', name: 'Sachsen-Anhalt', letzte_wahl: '2026-09-06' }])
    expect(spielbareLandesprogramme(katalog)).toEqual([
      { partei_id: 1, land: 'ST', url: 'https://eins.de/st.pdf', stand: '2026-04-01', kein_programm: null },
      { partei_id: 2, land: 'ST', url: null, stand: null, kein_programm: 'nicht angetreten' },
    ])
    expect(spielbareMassnahmen(katalog).map((m) => [m.id, m.land])).toEqual([[1, null], [5, 'ST']])
    expect(spielbareAbdeckung(katalog).filter((a) => a.land).map((a) => a.partei_id)).toEqual([1])
  })

  it('zählt ein Land erst, wenn für alle Parteien ein Programm oder „kein_programm“ eingetragen ist', () => {
    const p = mitLaendern()
    delete (p.inhalt as { parteien: Record<string, unknown>[] }).parteien[1].landesprogramme
    const { katalog, fehler, warnungen } = pruefeKatalog(p, [mitLandEintrag()])
    expect(fehler).toEqual([])
    expect(warnungen.join('\n')).toMatch(/Sachsen-Anhalt zählt noch nicht im Spiel/)
    expect(spielbareLandesprogramme(katalog)).toEqual([])
    expect(spielbareAbdeckung(katalog, true).filter((a) => a.land)).toEqual([])
    expect(spielbareMassnahmen(katalog, true).map((m) => m.id)).toEqual([1])
    // Die Prüfung bleibt möglich, bevor das Land zählt.
    expect(pruefEinheiten(katalog).map((e) => e.id)).toContain(5)
  })

  it('zählt ein Landesthema erst, wenn es für alle Parteien mit Programm erfasst ist', () => {
    const p = mitLaendern()
    ;(p.inhalt as { parteien: Record<string, unknown>[] }).parteien[1].landesprogramme = [
      { land: 'ST', landtagswahl: '2026-09-06', url: 'https://zwei.de/st.pdf', stand: '2026-04-01', sha256: 'e'.repeat(64) },
    ]
    const t = mitLandEintrag()
    const { katalog, fehler, warnungen } = pruefeKatalog(p, [t])
    expect(fehler).toEqual([])
    expect(warnungen.join('\n')).toMatch(/Sachsen-Anhalt, Thema \d+: zählt noch nicht im Spiel/)
    expect(spielbareLandesprogramme(katalog)).toHaveLength(2)
    expect(spielbareAbdeckung(katalog, true).filter((a) => a.land)).toEqual([])
    expect(spielbareMassnahmen(katalog, true).map((m) => m.id)).toEqual([1])
  })

  it('verwirft Landesprogramme früherer Wahlperioden mit Warnung', () => {
    const p = mitLaendern()
    const inhalt = p.inhalt as { laender: Record<string, unknown>[] }
    inhalt.laender[0].letzte_wahl = '2031-06-01'
    const { katalog, fehler, warnungen } = pruefeKatalog(p, [mitLandEintrag()])
    expect(fehler).toEqual([])
    expect(warnungen.join('\n')).toMatch(/kein Programm zur letzten Wahl in Sachsen-Anhalt \(2031-06-01\)/)
    expect(spielbareLandesprogramme(katalog)).toEqual([])
    expect(spielbareMassnahmen(katalog).map((m) => m.id)).toEqual([1])
    expect(pruefEinheiten(katalog).map((e) => e.id)).toEqual([1])
  })

  it('behält Programme früherer Wahlperioden neben dem neuen, nur das neue zählt', () => {
    const p = mitLaendern([{ land: 'ST', landtagswahl: '2031-06-01', url: 'https://eins.de/st-2031.pdf', stand: '2031-03-01', sha256: 'd'.repeat(64) }])
    const inhalt = p.inhalt as { laender: Record<string, unknown>[]; parteien: Record<string, unknown>[] }
    inhalt.laender[0].letzte_wahl = '2031-06-01'
    inhalt.parteien[1].landesprogramme = [{ land: 'ST', landtagswahl: '2031-06-01', kein_programm: 'nicht angetreten' }]
    const t = mitLandEintrag()
    ;(t.inhalt as { abdeckung: unknown[] }).abdeckung.push({
      partei_id: 1, land: 'ST', landtagswahl: '2031-06-01',
      massnahmen: [landMassnahme({ id: 6, beleg_programm_url: 'https://eins.de/st-2031.pdf#page=3', stand: '2031-04-01' })],
    })
    const { katalog, fehler, warnungen } = pruefeKatalog(p, [t])
    expect(fehler).toEqual([])
    expect(warnungen).toEqual([])
    expect(katalog.massnahmen.map((m) => [m.id, m.landtagswahl])).toEqual([[1, undefined], [5, '2026-09-06'], [6, '2031-06-01']])
    expect(spielbareMassnahmen(katalog).map((m) => m.id)).toEqual([1, 6])
    expect(spielbareMassnahmen(katalog)[1]).not.toHaveProperty('landtagswahl')
    expect(spielbareLandesprogramme(katalog).map((l) => l.url)).toEqual(['https://eins.de/st-2031.pdf', null])
    // Doppelt nur bei gleicher Wahl; ohne „landtagswahl“ ist der Landeseintrag unvollständig.
    ;(t.inhalt as { abdeckung: Record<string, unknown>[] }).abdeckung[3].landtagswahl = '2026-09-06'
    expect(fehlerVon(t, p)).toMatch(/Partei 1 \(ST, Wahl 2026-09-06\) ist mehrfach eingetragen/)
    delete (t.inhalt as { abdeckung: Record<string, unknown>[] }).abdeckung[3].landtagswahl
    expect(fehlerVon(t, p)).toMatch(/„landtagswahl“ muss ein Datum/)
  })

  it('prüft Landeseinträge: Programm, Beleg und Ebene der Ursache', () => {
    expect(fehlerVon(mitLandEintrag(landMassnahme({ beleg_programm_url: 'https://eins.de/programm.pdf#page=7' })), mitLaendern()))
      .toMatch(/nicht auf das Programm der Partei \(https:\/\/eins.de\/st.pdf\)/)
    expect(fehlerVon(mitLandEintrag(landMassnahme({ ursachen_ids: [11] })), mitLaendern())).toMatch(/Ursache 11 liegt beim Bund/)
    expect(fehlerVon(mitLandEintrag(landMassnahme({ stand: '2026-03-01' })), mitLaendern())).toMatch(/vor dem Programmstand 2026-04-01/)
    const ohneProgramm = thema({ ursachen: landUrsachen, abdeckung: [{ partei_id: 2, land: 'ST', landtagswahl: '2026-09-06', keine_massnahme: { begruendung: 'x', stand: '2026-05-01', geprueft: true, pruefung: ZWEITE_SUCHE } }] })
    expect(fehlerVon(ohneProgramm, mitLaendern())).toMatch(/hat in „ST“ kein Programm/)
    const unbekannt = thema({ ursachen: landUrsachen, abdeckung: [{ partei_id: 1, land: 'BY', landtagswahl: '2026-09-06', keine_massnahme: { begruendung: 'x', stand: '2026-05-01', geprueft: true, pruefung: ZWEITE_SUCHE } }] })
    expect(fehlerVon(unbekannt, mitLaendern())).toMatch(/kein Landesprogramm „BY“/)
    expect(fehlerVon(mitLandEintrag(), mitLaendern([{ land: 'ST', landtagswahl: '2026-09-06', kein_programm: 'x' }]))).toMatch(/„ST“ zur Wahl 2026-09-06 ist für diese Partei doppelt/)
    expect(fehlerVon(mitLandEintrag(), mitLaendern([{ land: 'XX', landtagswahl: '2026-09-06', kein_programm: 'x' }]))).toMatch(/unbekanntes Land „XX“/)
  })

  it('hält die ausgewertete Fassung mit Prüfsumme fest', () => {
    const p = mitLaendern()
    const inhalt = p.inhalt as { parteien: Record<string, unknown>[] }
    delete inhalt.parteien[0].programm_sha256
    ;(inhalt.parteien[0].landesprogramme as Record<string, unknown>[])[0].sha256 = 'XYZ'
    const { fehler, warnungen } = pruefeKatalog(p, [thema()])
    expect(warnungen.join('\n')).toMatch(/ohne „programm_sha256“/)
    expect(fehler.join('\n')).toMatch(/„sha256“ muss eine SHA-256-Prüfsumme sein/)
  })

  it('verlangt bei echten Daten eine Ebene je Ursache', () => {
    const ohne = thema({ ursachen: [{ id: 11, beschreibung: 'x', quelle_url: 'https://studie.de/aerzte' }] })
    expect(fehlerVon(ohne)).toMatch(/„ebene“ muss „bund“ oder „land“ sein/)
    expect(fehlerVon(ohne, parteien(true))).not.toMatch(/ebene/)
  })

  it('erlaubt Wirksamkeit 3 nur mit belegter Wirkung', () => {
    const mit = (m: Record<string, unknown>) =>
      fehlerVon(thema({ abdeckung: [{ partei_id: 1, massnahmen: [massnahme(m)] }, { partei_id: 2, keine_massnahme: { begruendung: 'x', stand: '2026-03-01', geprueft: true, pruefung: ZWEITE_SUCHE } }] }))
    expect(mit({ evidenz: 'gemischt' })).toMatch(/„wirksamkeit“ 3 nur mit „evidenz“: „belegt“/)
    expect(mit({ evidenz: 'unklar' })).toMatch(/„evidenz“ muss/)
    expect(mit({ evidenz: undefined })).toMatch(/„evidenz“ fehlt/)
    expect(mit({ evidenz: 'gemischt', wirksamkeit: 2, bewertung: { anzahl: 2, median_w: 2, median_u: 2, spannweite: 1, datum: '2026-03-05', entwurf: [2, 2] } })).toBe('')
  })
})

describe('Datenkatalog: KI-Entwürfe für die Testphase', () => {
  const eintraege = (eins: Record<string, unknown>[], zwei: Record<string, unknown> = { begruendung: 'x', stand: '2026-03-01', geprueft: false, ki_entwurf: true }) =>
    thema({ abdeckung: [{ partei_id: 1, massnahmen: eins }, { partei_id: 2, keine_massnahme: zwei }] })
  const ki = (ueber: Record<string, unknown> = {}) => massnahme({ geprueft: false, bewertung: undefined, ki_entwurf: true, ...ueber })

  it('zählt KI-Entwürfe nur mit Testphase, gekennzeichnet', () => {
    const { katalog, fehler } = pruefeKatalog(parteien(), [eintraege([ki(), massnahme({ id: 2 })])])
    expect(fehler).toEqual([])
    // Öffentlich: nichts (Partei 1 hat einen KI-Entwurf, Partei 2 ist nur KI-Entwurf).
    expect(spielbareAbdeckung(katalog)).toEqual([])
    expect(spielbareMassnahmen(katalog)).toEqual([])
    // Mit Testphase: beide Einträge, als KI-Entwurf gekennzeichnet – auch die schon geprüfte Maßnahme im selben Eintrag.
    expect(spielbareAbdeckung(katalog, true).map((a) => [a.partei_id, a.ki_entwurf])).toEqual([[1, true], [2, true]])
    expect(spielbareMassnahmen(katalog, true).map((m) => [m.id, m.ki_entwurf])).toEqual([[1, true], [2, true]])
  })

  it('zählt einen Eintrag nicht, wenn ein Teil weder geprüft noch KI-Entwurf ist', () => {
    const { katalog } = pruefeKatalog(parteien(), [eintraege([ki(), massnahme({ id: 2, geprueft: false, bewertung: undefined })])])
    expect(spielbareAbdeckung(katalog, true).map((a) => a.partei_id)).toEqual([2])
  })

  it('geprüfte Einträge bleiben öffentlich, ohne Kennzeichnung', () => {
    const { katalog } = pruefeKatalog(parteien(), [eintraege([massnahme()], { begruendung: 'x', stand: '2026-03-01', geprueft: true })])
    expect(spielbareAbdeckung(katalog, true).map((a) => a.ki_entwurf)).toEqual([false, false])
    expect(spielbareAbdeckung(katalog).map((a) => a.ki_entwurf)).toEqual([undefined, undefined])
  })

  it('verlangt auch bei KI-Entwürfen den Forschungsstand', () => {
    expect(fehlerVon(eintraege([ki({ evidenz: undefined })]))).toMatch(/„evidenz“ fehlt/)
    expect(fehlerVon(eintraege([ki({ ki_entwurf: 'ja' })]))).toMatch(/„ki_entwurf“ muss true oder false sein/)
  })
})

describe('Datenkatalog: Instrumente und IDs', () => {
  const instrument = (ueber: Record<string, unknown> = {}) => ({
    id: 90, name: 'Mehr Praxen', wirksamkeit: 2, umsetzbarkeit: 2, begruendung: 'Setzt an der Ursache an.', evidenz: 'gemischt', ...ueber,
  })
  // Maßnahme mit Instrument: ohne eigene Bewertung.
  const mitInstrument = (ueber: Record<string, unknown> = {}) => {
    const m: Record<string, unknown> = massnahme({ instrument: 90, geprueft: false, ki_entwurf: true, ...ueber })
    for (const f of ['wirksamkeit', 'umsetzbarkeit', 'begruendung', 'evidenz', 'beleg_studie_url', 'bewertung']) if (!(f in ueber)) delete m[f]
    return m
  }
  const mitInstrumenten = (eins: Record<string, unknown>[], instrumente: Record<string, unknown>[] = [instrument()]) =>
    thema({
      instrumente,
      abdeckung: [
        { partei_id: 1, massnahmen: eins },
        { partei_id: 2, massnahmen: [mitInstrument({ id: 2, beleg_programm_url: 'https://zwei.de/programm.pdf#page=9' })] },
      ],
    })

  describe('Nebenwirkungen', () => {
    const hinweis = (ueber: Record<string, unknown> = {}) => ({
      bereich: 'haushalt', richtung: 'nachteil', text: 'Kostet den Haushalt Geld.', quelle_url: 'https://destatis.de/x', belegstufe: 'A', ...ueber,
    })
    const mit = (nebenwirkungen: unknown) => fehlerVon(mitInstrumenten([mitInstrument()], [instrument({ nebenwirkungen })]))

    it('übernimmt geprüfte Hinweise am Instrument, auch eine leere Liste', () => {
      const { katalog, fehler } = pruefeKatalog(parteien(), [mitInstrumenten([mitInstrument()], [instrument({
        nebenwirkungen: { geprueft: '2026-10-21', hinweise: [hinweis(), hinweis({ bereich: 'umwelt', richtung: 'vorteil' })], ki_entwurf: true },
      })])])
      expect(fehler).toEqual([])
      expect(katalog.instrumente[0].nebenwirkungen?.hinweise.map((h) => h.bereich)).toEqual(['haushalt', 'umwelt'])
      expect(mit({ geprueft: '2026-10-21', hinweise: [] })).toBe('')
    })

    it('prüft Bereich, Richtung, Anzahl und Belegstufe', () => {
      expect(mit({ geprueft: '2026-10-21', hinweise: [hinweis({ bereich: 'moral' })] })).toMatch(/„bereich“ muss/)
      expect(mit({ geprueft: '2026-10-21', hinweise: [hinweis({ richtung: 'schlecht' })] })).toMatch(/„richtung“ muss/)
      expect(mit({ geprueft: '2026-10-21', hinweise: [hinweis(), hinweis()] })).toMatch(/doppelt/)
      const vier = ['haushalt', 'wirtschaft', 'aufwand', 'umwelt'].map((bereich) => hinweis({ bereich }))
      expect(mit({ geprueft: '2026-10-21', hinweise: vier })).toMatch(/höchstens 3 Hinweise/)
      expect(mit({ geprueft: '2026-10-21', hinweise: [hinweis({ belegstufe: 'C' })] })).toMatch(/„zweite_quelle_url“ fehlt/)
      expect(mit({ hinweise: [] })).toMatch(/„geprueft“ muss ein Datum/)
    })

    it('lehnt Parteiquellen und Parteinamen ab', () => {
      expect(mit({ geprueft: '2026-10-21', hinweise: [hinweis({ quelle_url: 'https://www.eins.de/positionen' })] })).toMatch(/Parteiquelle/)
      expect(mit({ geprueft: '2026-10-21', hinweise: [hinweis({ text: 'Partei Zwei rechnet mit Kosten.' })] })).toMatch(/nennt eine Partei/)
    })

    it('kommt bei Maßnahmen mit Instrument vom Instrument', () => {
      const nw = { geprueft: '2026-10-21', hinweise: [] }
      expect(fehlerVon(mitInstrumenten([mitInstrument({ nebenwirkungen: nw })]))).toMatch(/„nebenwirkungen“ kommt aus dem Instrument/)
    })
  })

  it('übernimmt Bewertung und Begründung aus dem Instrument', () => {
    const { katalog, fehler, warnungen } = pruefeKatalog(parteien(), [mitInstrumenten([mitInstrument()])])
    expect(fehler).toEqual([])
    expect(warnungen.join('\n')).not.toMatch(/Instrument/)
    expect(katalog.massnahmen.map((m) => [m.id, m.instrument_id, m.wirksamkeit, m.umsetzbarkeit, m.evidenz])).toEqual([
      [1, 90, 2, 2, 'gemischt'],
      [2, 90, 2, 2, 'gemischt'],
    ])
    const spiel = spielbareMassnahmen(katalog, true)
    expect(spiel.map((m) => [m.id, m.begruendung, m.ki_entwurf])).toEqual([[1, 'Setzt an der Ursache an.', true], [2, 'Setzt an der Ursache an.', true]])
    // Das Instrument bleibt an der Maßnahme: Die Forderungskarte zeigt darüber, wer es vorschlägt.
    expect(spiel.map((m) => m.instrument_id)).toEqual([90, 90])
    expect(spiel[0]).not.toHaveProperty('bewertungen')
  })

  it('bewertet ein Instrument als eine Prüfeinheit, Maßnahmen ohne Instrument einzeln', () => {
    const t = mitInstrumenten([mitInstrument(), massnahme({ id: 3, geprueft: false, ki_entwurf: true, bewertung: undefined })])
    const einheiten = pruefEinheiten(pruefeKatalog(parteien(), [t]).katalog)
    expect(einheiten.map((e) => [e.id, e.instrument, e.beschreibung, e.massnahmen.map((m) => m.id)])).toEqual([
      [3, false, 'Mehr Praxen', [3]],
      [90, true, 'Mehr Praxen', [1, 2]],
    ])
  })

  it('prüft Verweise, doppelte Angaben, Ebene und Nummernkreis', () => {
    expect(fehlerVon(mitInstrumenten([mitInstrument({ instrument: 91 })]))).toMatch(/Instrument 91 steht nicht unter „instrumente“/)
    expect(fehlerVon(mitInstrumenten([mitInstrument({ wirksamkeit: 3 })]))).toMatch(/„wirksamkeit“ kommt aus dem Instrument/)
    expect(fehlerVon(mitInstrumenten([mitInstrument()], [instrument({ evidenz: undefined })]))).toMatch(/„evidenz“ fehlt/)
    expect(fehlerVon(mitInstrumenten([mitInstrument()], [instrument({ id: 2 })]))).toMatch(/Maßnahmen-ID 2 ist schon vergeben \(.*instrumente\[0\]\)/)
    const t = mitInstrumenten([mitInstrument(), massnahme({ id: 3, geprueft: false, ki_entwurf: true, bewertung: undefined })], [instrument(), instrument({ id: 91 })])
    expect(pruefeKatalog(parteien(), [t]).warnungen.join('\n')).toMatch(/Instrument 91 wird von keiner Maßnahme genutzt/)
  })

  it('gilt nur für eine Ebene', () => {
    const p = parteien()
    const inhalt = p.inhalt as { parteien: Record<string, unknown>[] } & Record<string, unknown>
    inhalt.laender = [{ id: 'ST', name: 'Sachsen-Anhalt', letzte_wahl: '2026-09-06' }]
    inhalt.parteien[0].landesprogramme = [{ land: 'ST', landtagswahl: '2026-09-06', url: 'https://eins.de/st.pdf', stand: '2026-04-01' }]
    const t = mitInstrumenten([mitInstrument()])
    const td = t.inhalt as Record<string, unknown>
    td.ursachen = [...(td.ursachen as unknown[]), { id: 12, beschreibung: 'Zu wenige Lehrkräfte', quelle_url: 'https://studie.de/schule', ebene: 'land' }]
    ;(td.abdeckung as unknown[]).push({
      partei_id: 1, land: 'ST', landtagswahl: '2026-09-06',
      massnahmen: [mitInstrument({ id: 5, ursachen_ids: [12], beleg_programm_url: 'https://eins.de/st.pdf#page=2', stand: '2026-05-01' })],
    })
    expect(fehlerVon(t, p)).toMatch(/Instrument 90 wird schon für Maßnahmen der Bundesebene genutzt/)
  })

  it('zählt als geprüft erst mit zwei Bewertungen des Instruments', () => {
    const bewertung = { anzahl: 2, median_w: 2, median_u: 2, spannweite: 0, datum: '2026-03-05', entwurf: [2, 2] }
    expect(fehlerVon(mitInstrumenten([mitInstrument({ geprueft: true })]))).toMatch(/erst, wenn Instrument 90 zwei unabhängige Bewertungen hat/)
    expect(fehlerVon(mitInstrumenten([mitInstrument({ geprueft: true })], [instrument({ bewertung })]))).toBe('')
    expect(fehlerVon(mitInstrumenten([mitInstrument()], [instrument({ bewertung: { ...bewertung, median_w: 3 } })]))).toMatch(/weichen von den Medianen/)
  })

  it('vergibt stillgelegte IDs nicht neu', () => {
    const ids = (stillgelegt: unknown[]): Datei => ({ pfad: 'ids.json', inhalt: { stillgelegt } })
    expect(pruefeKatalog(parteien(), [thema()], ids([{ id: 7, grund: 'Doppelt erfasst' }])).fehler).toEqual([])
    expect(pruefeKatalog(parteien(), [thema()], ids([{ id: 1, grund: 'Doppelt erfasst' }])).fehler.join('\n')).toMatch(/ID 1 ist stillgelegt/)
    expect(pruefeKatalog(parteien(), [thema()], ids([{ id: 7 }])).fehler.join('\n')).toMatch(/„grund“ fehlt/)
  })
})

describe('Datenkatalog im Repo (daten/)', () => {
  const { katalog, fehler } = pruefeDatenordner()

  it('ist fehlerfrei', () => {
    expect(fehler).toEqual([])
  })

  it('hat höchstens einen Eintrag je Thema, Partei und Programm', () => {
    const paare = katalog.abdeckung.map((a) => `${a.thema_id}/${a.partei_id}/${a.land ?? ''}/${a.landtagswahl ?? ''}`)
    expect(new Set(paare).size).toBe(paare.length)
  })

  it('belegt alle Ursachen mit echten Quellen (keine Platzhalter)', () => {
    const platzhalter = katalog.ursachen.filter((u) => new URL(u.quelle_url).hostname.startsWith('example.'))
    expect(platzhalter.map((u) => u.id)).toEqual([])
  })

  it('supabase/seed.sql ist aktuell (sonst: npm run seed)', () => {
    const datei = readFileSync(new URL('../supabase/seed.sql', import.meta.url), 'utf8')
    expect(datei).toBe(seedSql(katalog))
  })

  it('seed.sql enthält alle Prüfeinheiten für die Edge Function `pruefung`', () => {
    // Einmal einlesen statt je ID den ganzen Seed durchsuchen (lief sonst in die Zeitüberschreitung).
    const paare = new Set(seedSql(katalog).match(/\(\d+, \d+\)/g))
    const einheiten = pruefEinheiten(katalog)
    expect(einheiten.length).toBeGreaterThan(0)
    expect(einheiten.map((e) => `(${e.id}, ${e.thema_id})`).filter((x) => !paare.has(x))).toEqual([])
  })
})

describe('Datenkatalog: Instrumente für die Forderungskarte', () => {
  // Bund (Instrument 90, Maßnahmen 1 und 2) und Land ST (Instrument 91, Maßnahme 5); Partei 1 hat ein ST-Programm.
  const instr = (ueber: Record<string, unknown> = {}) => ({
    id: 90, name: 'Mehr Praxen', wirksamkeit: 2, umsetzbarkeit: 2, begruendung: 'Setzt an der Ursache an.', evidenz: 'gemischt', ...ueber,
  })
  const mitInstr = (ueber: Record<string, unknown> = {}) => {
    const m: Record<string, unknown> = massnahme({ instrument: 90, geprueft: false, ki_entwurf: true, ...ueber })
    for (const f of ['wirksamkeit', 'umsetzbarkeit', 'begruendung', 'evidenz', 'beleg_studie_url', 'bewertung']) if (!(f in ueber)) delete m[f]
    return m
  }
  const land = (): Datei => {
    const p = parteien()
    const inhalt = p.inhalt as { parteien: Record<string, unknown>[] } & Record<string, unknown>
    inhalt.laender = [{ id: 'ST', name: 'Sachsen-Anhalt', letzte_wahl: '2026-09-06' }]
    inhalt.parteien[0].landesprogramme = [
      { land: 'ST', landtagswahl: '2026-09-06', url: 'https://eins.de/st.pdf', stand: '2026-04-01', sha256: 'c'.repeat(64) },
    ]
    inhalt.parteien[1].landesprogramme = [{ land: 'ST', landtagswahl: '2026-09-06', kein_programm: 'nicht angetreten' }]
    return p
  }
  const paar = (bund: Record<string, unknown> = {}, land2: Record<string, unknown> = {}) =>
    thema({
      ursachen: [
        { id: 11, beschreibung: 'Zu wenige Praxen', quelle_url: 'https://studie.de/aerzte', ebene: 'bund' },
        { id: 12, beschreibung: 'Zu wenige Lehrkräfte', quelle_url: 'https://studie.de/schule', ebene: 'land' },
      ],
      instrumente: [instr({ entspricht: 91, ...bund }), instr({ id: 91, name: 'Mehr Praxen im Land', entspricht: 90, ...land2 })],
      abdeckung: [
        { partei_id: 1, massnahmen: [mitInstr()] },
        { partei_id: 2, massnahmen: [mitInstr({ id: 2, beleg_programm_url: 'https://zwei.de/programm.pdf#page=9' })] },
        {
          partei_id: 1, land: 'ST', landtagswahl: '2026-09-06',
          massnahmen: [mitInstr({ id: 5, instrument: 91, ursachen_ids: [12], beleg_programm_url: 'https://eins.de/st.pdf#page=2', stand: '2026-05-01' })],
        },
      ],
    })

  it('verbindet Bund und Land über „entspricht“', () => {
    const { katalog, fehler } = pruefeKatalog(land(), [paar()])
    expect(fehler).toEqual([])
    expect(katalog.instrumente.map((i) => [i.id, i.entspricht])).toEqual([[90, 91], [91, 90]])
  })

  it('verlangt ein Gegenstück, das existiert, zurückverweist und die andere Ebene meint', () => {
    expect(fehlerVon(paar({ entspricht: 99 }), land())).toMatch(/„entspricht“: Instrument 99 gibt es nicht/)
    expect(fehlerVon(paar({}, { entspricht: undefined }), land())).toMatch(/verweist nicht auf dieses Instrument zurück/)
    expect(fehlerVon(paar({ entspricht: 90 }), land())).toMatch(/Instrument 90 verweist nicht auf dieses Instrument zurück|gilt für dieselbe Ebene/)
    // Beide Instrumente für die Bundesebene: kein Gegenstück.
    const gleich = thema({
      instrumente: [instr({ entspricht: 91 }), instr({ id: 91, name: 'Mehr Praxen, anders', entspricht: 90 })],
      abdeckung: [
        { partei_id: 1, massnahmen: [mitInstr(), mitInstr({ id: 5, instrument: 91 })] },
        { partei_id: 2, massnahmen: [mitInstr({ id: 2, beleg_programm_url: 'https://zwei.de/programm.pdf#page=9' })] },
      ],
    })
    expect(fehlerVon(gleich)).toMatch(/gilt für dieselbe Ebene/)
  })

  it('führt nur Instrumente mit spielbaren Maßnahmen und ohne Punkte', () => {
    const { katalog } = pruefeKatalog(land(), [paar()])
    // Öffentlich zählt nichts, solange keine Maßnahme geprüft ist.
    expect(spielbareInstrumente(katalog)).toEqual([])
    const mitEntwurf = spielbareInstrumente(katalog, true)
    expect(mitEntwurf.map((i) => [i.id, i.ebene, i.entspricht, i.ki_entwurf])).toEqual([
      [90, 'bund', 91, true],
      [91, 'land', 90, true],
    ])
    expect(mitEntwurf[0]).toMatchObject({ name: 'Mehr Praxen', begruendung: 'Setzt an der Ursache an.', evidenz: 'gemischt' })
    expect(mitEntwurf[0]).not.toHaveProperty('wirksamkeit')
    expect(mitEntwurf[0]).not.toHaveProperty('umsetzbarkeit')
  })

  it('entfernt den Verweis auf ein Gegenstück, das nicht spielbar ist', () => {
    const t = paar()
    const abdeckung = (t.inhalt as { abdeckung: Record<string, unknown>[] }).abdeckung
    // Landeseintrag einer früheren Wahlperiode: bleibt im Katalog, zählt aber nicht mehr.
    abdeckung[2].landtagswahl = '2021-06-06'
    ;(abdeckung[2].massnahmen as Record<string, unknown>[])[0].beleg_programm_url = 'https://eins.de/st-2021.pdf#page=2'
    const p = land()
    const inhalt = p.inhalt as { parteien: { landesprogramme: Record<string, unknown>[] }[] }
    inhalt.parteien[0].landesprogramme.push({ land: 'ST', landtagswahl: '2021-06-06', url: 'https://eins.de/st-2021.pdf', stand: '2021-04-01', sha256: 'd'.repeat(64) })
    const { katalog, fehler } = pruefeKatalog(p, [t])
    expect(fehler).toEqual([])
    expect(spielbareInstrumente(katalog, true).map((i) => [i.id, i.entspricht])).toEqual([[90, null]])
  })

  it('kennzeichnet ein Instrument erst mit einer geprüften Maßnahme als geprüft', () => {
    const geprueft = thema({
      instrumente: [instr({ bewertung: { anzahl: 2, median_w: 2, median_u: 2, spannweite: 0, datum: '2026-03-05', entwurf: [2, 2] } })],
      abdeckung: [
        { partei_id: 1, massnahmen: [mitInstr({ geprueft: true, ki_entwurf: undefined, pruefung: { belege_geprueft: '2026-03-06' } })] },
        { partei_id: 2, massnahmen: [mitInstr({ id: 2, beleg_programm_url: 'https://zwei.de/programm.pdf#page=9' })] },
      ],
    })
    const { katalog, fehler } = pruefeKatalog(parteien(), [geprueft])
    expect(fehler).toEqual([])
    expect(spielbareInstrumente(katalog).map((i) => i.id)).toEqual([90])
    expect(spielbareInstrumente(katalog, true).map((i) => i.ki_entwurf)).toEqual([false])
  })
})
