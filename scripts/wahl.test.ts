import { describe, expect, it } from 'vitest'
import type { Katalog } from '../src/data/katalog.ts'
import type { Leitfaden } from './entwurf.ts'
import { nacherfassung, wahlStand, wahlStandText } from './wahl.ts'

const programm = (partei_id: number, ueber: Record<string, unknown> = {}) => ({
  partei_id, land: 'SH', url: `https://p${partei_id}.de/sh.pdf`, stand: '2027-02-01', kein_programm: null, landtagswahl: '2027-04-18', aktuell: true, sha256: 'a'.repeat(64), ...ueber,
})
const eintrag = (thema_id: number, partei_id: number) => ({ thema_id, partei_id, land: 'SH', landtagswahl: '2027-04-18', aktuell: true, geprueft: false, ki_entwurf: true })
const katalog = (ueber: Record<string, unknown> = {}) =>
  ({
    fiktiv: false,
    laender: [{ id: 'SH', name: 'Schleswig-Holstein', letzte_wahl: '2027-04-18' }],
    parteien: [{ id: 1, name: 'Partei Eins', kurzname: 'Eins' }, { id: 2, name: 'Partei Zwei', kurzname: 'Zwei' }],
    landesprogramme: [programm(1), programm(2)],
    themen: [1, 2, 3, 4].map((id) => ({ id, name: `Thema ${id}`, freigabe: { datum: '2026-12-23', art: 'ki' } })),
    // Thema 4 hat nur eine Bundesursache und zählt hier nicht.
    ursachen: [1, 2, 3, 4].map((t) => ({ id: t * 100 + 1, thema_id: t, ebene: t === 4 ? 'bund' : 'land' })),
    abdeckung: [], massnahmen: [], instrumente: [],
    ...ueber,
  }) as unknown as Katalog
const leitfaden = (id: number) =>
  ({ thema_id: id, stand: '2026-12-23', regeln: [{ nr: 1, ursachen: [id * 100 + 1], text: 'Gehört dazu.' }], suchbegriffe: { [id * 100 + 1]: { Ausbau: ['ausbau'] } } }) as unknown as Leitfaden

describe('Stand einer Landtagswahl', () => {
  it('erfasst erst, wenn für alle Parteien ein Programm oder „kein_programm“ feststeht', () => {
    const s = wahlStand(katalog({ landesprogramme: [programm(1)] }), 'SH', leitfaden)
    expect(s).toMatchObject({ schritt: 'programme', ohneProgramm: ['Zwei'], block: [] })
    const kein = wahlStand(katalog({ landesprogramme: [programm(1), programm(2, { url: null, sha256: undefined, kein_programm: 'nicht angetreten' })] }), 'SH', leitfaden)
    expect(kein).toMatchObject({ schritt: 'erfassen', keinProgramm: ['Zwei'], mitProgramm: ['Eins'] })
  })

  it('verlangt die Prüfsumme vor dem Erfassen', () => {
    expect(wahlStand(katalog({ landesprogramme: [programm(1), programm(2, { sha256: undefined })] }), 'SH', leitfaden)).toMatchObject({ schritt: 'sichern', ohnePruefsumme: ['Zwei'] })
  })

  it('nennt den nächsten Block, angefangene Themen zuerst, ohne reine Bundesthemen', () => {
    const s = wahlStand(katalog({ abdeckung: [eintrag(3, 1)] }), 'SH', leitfaden, 2)
    expect(s.block).toEqual([3, 1])
    expect(s.teilweise).toEqual([{ thema: 3, fehlt: ['Zwei'] }])
    expect(wahlStandText(s)).toContain('/thema-erfassen 3 1 --land SH')
  })

  it('stellt Themen ohne Freigabe oder Leitfaden zurück, ohne die übrigen aufzuhalten', () => {
    const k = katalog()
    delete k.themen[0].freigabe
    const s = wahlStand(k, 'SH', (id) => (id === 2 ? undefined : leitfaden(id)))
    expect(s.gesperrt).toEqual([{ thema: 1, grund: 'Freigabe fehlt' }, { thema: 2, grund: 'Leitfaden fehlt' }])
    expect(s.block).toEqual([3])
    const rest = wahlStand({ ...k, abdeckung: [eintrag(3, 1), eintrag(3, 2)] } as unknown as Katalog, 'SH', (id) => (id === 2 ? undefined : leitfaden(id)))
    expect(rest).toMatchObject({ schritt: 'vorbereiten', fertig: [3] })
  })

  it('ist fertig, wenn alle Landesthemen für alle Parteien erfasst sind', () => {
    const s = wahlStand(katalog({ abdeckung: [1, 2, 3].flatMap((t) => [eintrag(t, 1), eintrag(t, 2)]) }), 'SH', leitfaden)
    expect(s).toMatchObject({ schritt: 'fertig', fertig: [1, 2, 3], block: [] })
  })

  it('meldet ein unbekanntes Land', () => {
    expect(() => wahlStand(katalog(), 'XX', leitfaden)).toThrow(/steht nicht unter „laender“/)
  })
})

describe('Nacherfassung', () => {
  it('nimmt alle Richtungen des Leitfadens in einen Nachtrag', () => {
    expect(nacherfassung(leitfaden(2))).toEqual({
      thema_id: 2, nachtrag: { forderung: 'Nacherfassung Leitfaden 2026-12-23', richtungen: { 201: ['Ausbau'] } }, programme: [],
    })
    expect(() => nacherfassung({ ...leitfaden(2), suchbegriffe: undefined } as unknown as Leitfaden)).toThrow(/ohne Suchbegriffe/)
  })
})
