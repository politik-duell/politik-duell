import { describe, expect, it } from 'vitest'
import { MOCK_DATEN, type Daten } from '../data/quelle'
import { fortschritt, fuerBeideErfasst, haltungStand, instrumentStand, statistik, suchTreffer, themenStand } from './stand'

describe('Datenstand (#/themen)', () => {
  it('zählt Themen, Ursachen und Maßnahmen', () => {
    const s = statistik(MOCK_DATEN)
    expect(s.themen).toBe(MOCK_DATEN.themen.length)
    expect(s.ursachen).toBe(MOCK_DATEN.ursachen.length)
    expect(s.massnahmen + s.massnahmenEntwurf).toBe(MOCK_DATEN.massnahmen.length)
    expect(s.paare).toBe(MOCK_DATEN.parteien.length * MOCK_DATEN.themen.length)
    expect(s.erfasst).toBeLessThanOrEqual(s.paare)
  })

  it('unterscheidet ausgewertet, nichts im Programm und noch nicht erfasst', () => {
    const [p1, p2, p3] = MOCK_DATEN.parteien
    const t = MOCK_DATEN.themen[0]
    const eintrag = { thema_id: t.id, begruendung: null, stand: '2026-09-01' }
    const daten: Daten = {
      ...MOCK_DATEN,
      parteien: [p1, p2, p3],
      themen: [t],
      abdeckung: [
        { ...eintrag, partei_id: p1.id, art: 'massnahmen' },
        { ...eintrag, partei_id: p2.id, art: 'keine', ki_entwurf: true },
        // Landesprogramm zählt nicht als Bundesprogramm
        { ...eintrag, partei_id: p3.id, art: 'massnahmen', land: 'ST' },
      ],
      massnahmen: [
        { ...MOCK_DATEN.massnahmen[0], thema_id: t.id, ki_entwurf: false },
        { ...MOCK_DATEN.massnahmen[0], id: 99999, thema_id: t.id, ki_entwurf: true },
      ],
    }
    const [stand] = themenStand(daten)
    expect(stand.zaehlung).toEqual({ massnahmen: 1, keine: 1, offen: 1 })
    expect(stand.parteien.map((p) => p.ki_entwurf)).toEqual([false, true, false])
    expect([stand.massnahmen, stand.massnahmenEntwurf]).toEqual([1, 1])
    expect(statistik(daten)).toMatchObject({ erfasst: 2, paare: 3, massnahmen: 1, massnahmenEntwurf: 1 })
    expect(fuerBeideErfasst(daten, t.id, [p1.id, p2.id])).toBe(true)
    expect(fuerBeideErfasst(daten, t.id, [p1.id, p3.id])).toBe(false)
  })

  it('zählt Lösungswege und Haltungen ohne Parteinamen und ohne Positionsverteilung', () => {
    const [p1, p2] = MOCK_DATEN.parteien
    const t = MOCK_DATEN.themen[0]
    const m = MOCK_DATEN.massnahmen[0]
    const position = { kurzfassung: 'x', zitat: 'x', beleg_programm_url: 'https://x', begruendung: null, stand: '2026-10-01' }
    const daten: Daten = {
      ...MOCK_DATEN,
      parteien: [p1, p2],
      themen: [t],
      instrumente: [
        { id: 1, thema_id: t.id, name: 'Weg A', begruendung: null, evidenz: null, ebene: 'bund' },
        { id: 2, thema_id: t.id, name: 'Weg B', begruendung: null, evidenz: null, ebene: 'bund', ki_entwurf: true },
      ],
      massnahmen: [
        { ...m, id: 1, thema_id: t.id, partei_id: p1.id, instrument_id: 1, ki_entwurf: false },
        { ...m, id: 2, thema_id: t.id, partei_id: p2.id, instrument_id: 1, ki_entwurf: false },
        { ...m, id: 3, thema_id: t.id, partei_id: p2.id, instrument_id: 2, ki_entwurf: true },
        { ...m, id: 4, thema_id: t.id, partei_id: p2.id, instrument_id: null, ki_entwurf: false },
      ],
      haltungen: [
        { id: 1, frage: 'Frage 1?', beschreibung: '', verwandte_themen: [t.id] },
        { id: 2, frage: 'Frage 2?', beschreibung: '', verwandte_themen: [] },
      ],
      haltungPositionen: [
        { ...position, haltung_id: 1, partei_id: p1.id, position: 'ja' },
        { ...position, haltung_id: 1, partei_id: p2.id, position: 'nein', ki_entwurf: true },
        { ...position, haltung_id: 2, partei_id: p1.id, position: 'ja' },
        { ...position, haltung_id: 2, partei_id: p2.id, position: 'ja', land: 'ST' },
      ],
      zielkonflikte: [
        { haltung_id: 1, seite: 'ja', text: 'A', quelle_url: 'https://a' },
        { haltung_id: 1, seite: 'nein', text: 'B', quelle_url: 'https://b' },
        { haltung_id: 99, seite: 'nein', text: 'C', quelle_url: 'https://c' },
      ],
    }
    expect(statistik(daten)).toMatchObject({
      instrumente: 1,
      instrumenteEntwurf: 1,
      massnahmenMitInstrument: 2,
      massnahmenMitInstrumentEntwurf: 1,
      haltungen: 2,
      haltungenVollstaendig: 1,
      positionen: 2,
      positionenEntwurf: 1,
      positionenMoeglich: 4,
      zielkonflikte: 2,
    })
    const [wege] = instrumentStand(daten)
    expect(wege.instrumente.map((i) => [i.massnahmen, i.parteien])).toEqual([
      [2, 2],
      [1, 1],
    ])
    expect(wege.mehrere).toBe(1)
    const h = haltungStand(daten)
    expect(h.map((x) => [x.positionen, x.positionenEntwurf, x.vollstaendig])).toEqual([
      [1, 1, true],
      [1, 0, false],
    ])
    expect(h[0].zielkonflikte).toEqual({ ja: 1, nein: 1 })
    expect(h.every((x) => !('ja' in x) && !('verteilung' in x))).toBe(true)
  })

  it('zeigt den Fortschritt: vollständig, teilweise, nicht begonnen', () => {
    const [p1, p2] = MOCK_DATEN.parteien
    const [t1, t2, t3] = MOCK_DATEN.themen
    const m = MOCK_DATEN.massnahmen[0]
    const eintrag = { begruendung: null, stand: '2026-09-01', art: 'massnahmen' as const }
    const position = { kurzfassung: 'x', zitat: 'x', beleg_programm_url: 'https://x', begruendung: null, stand: '2026-10-01', position: 'ja' as const }
    const weg = { begruendung: null, evidenz: null, ebene: 'bund' as const }
    const daten: Daten = {
      ...MOCK_DATEN,
      parteien: [p1, p2],
      themen: [t1, t2, t3],
      abdeckung: [
        { ...eintrag, thema_id: t1.id, partei_id: p1.id },
        { ...eintrag, thema_id: t1.id, partei_id: p2.id },
        { ...eintrag, thema_id: t2.id, partei_id: p1.id },
      ],
      instrumente: [
        { ...weg, id: 1, thema_id: t1.id, name: 'A' },
        { ...weg, id: 2, thema_id: t2.id, name: 'B' },
        { ...weg, id: 3, thema_id: t3.id, name: 'C' },
      ],
      massnahmen: [
        { ...m, id: 1, thema_id: t1.id, partei_id: p1.id, instrument_id: 1 },
        { ...m, id: 2, thema_id: t2.id, partei_id: p1.id, instrument_id: 2 },
      ],
      haltungen: [
        { id: 1, frage: 'Frage 1?', beschreibung: '', verwandte_themen: [] },
        { id: 2, frage: 'Frage 2?', beschreibung: '', verwandte_themen: [] },
      ],
      haltungPositionen: [
        { ...position, haltung_id: 1, partei_id: p1.id },
        { ...position, haltung_id: 1, partei_id: p2.id },
      ],
    }
    expect(fortschritt(daten)).toEqual({
      themen: { gesamt: 3, vollstaendig: 1, begonnen: 1 },
      forderungen: { gesamt: 3, vollstaendig: 1, begonnen: 1 },
      haltungen: { gesamt: 2, vollstaendig: 1, begonnen: 0 },
    })
  })
})

it('kennzeichnet eine noch nicht gesuchte Ursache trotz vorhandener Bundesprogramme als begonnen', () => {
  const thema = MOCK_DATEN.themen.find((t) => t.id === 2)!
  const daten: Daten = {
    ...MOCK_DATEN,
    themen: [thema],
    abdeckung: MOCK_DATEN.parteien.map((p) => ({
      partei_id: p.id, thema_id: thema.id, art: 'massnahmen', stand: '2026-10-01', begruendung: null, durchsucht_fuer: [201],
    })),
  }
  expect(fortschritt(daten).themen).toEqual({ gesamt: 1, vollstaendig: 0, begonnen: 1 })
})

describe('Suche in der Übersicht', () => {
  const text = 'Müll, Verpackung und Verschwendung – Geräte lassen sich nicht reparieren'
  it('findet Wortteile, unabhängig von Groß- und Kleinschreibung, Umlauten und Reihenfolge', () => {
    for (const b of ['müll', 'MUELL', 'verpack', ' reparieren  müll ']) expect(suchTreffer(text, b)).toBe(true)
  })
  it('verlangt jedes Wort', () => {
    expect(suchTreffer(text, 'müll rente')).toBe(false)
  })
})
