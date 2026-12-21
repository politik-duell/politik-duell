import { describe, expect, it } from 'vitest'
import type { Katalog } from '../src/data/katalog.ts'
import { ermittleBestand, formatiereBestandMarkdown } from './bestand.ts'
import { pruefeDatenordner } from './katalog-laden.ts'

function beispielKatalog(): Katalog {
  return {
    fiktiv: false,
    laender: [{ id: 'BE', name: 'Berlin', letzte_wahl: '2026-09-20' }],
    landesprogramme: [
      { partei_id: 11, land: 'BE', landtagswahl: '2026-09-20', url: 'https://a.example/be.pdf', stand: '2026-06-01', kein_programm: null, aktuell: true },
      { partei_id: 12, land: 'BE', landtagswahl: '2026-09-20', url: 'https://b.example/be.pdf', stand: '2026-06-01', kein_programm: null, aktuell: true },
      // Ältere Wahlperiode: darf nicht als aktuell gezählt werden
      { partei_id: 11, land: 'BE', landtagswahl: '2021-09-26', url: 'https://a.example/be-alt.pdf', stand: '2021-06-01', kein_programm: null, aktuell: false },
    ],
    parteien: [
      { id: 11, name: 'Partei A', kurzname: 'A', farbe: '#111111', programm_url: 'https://a.example/btw.pdf', programm_stand: '2025-01-01' },
      { id: 12, name: 'Partei B', kurzname: 'B', farbe: '#222222', programm_url: 'https://b.example/btw.pdf', programm_stand: '2025-01-01' },
    ],
    themen: [
      {
        id: 1,
        name: 'Wohnen',
        beschreibung: 'Mieten und Neubau',
        ziel: 'Bezahlbare Wohnungen',
        freigabe: { datum: '2026-10-02', quellen_bestaetigt: [101, 102] },
        symptome: [{ nr: 1, alltag: 'Keine bezahlbare Wohnung', ursachen_ids: [101, 102] }],
      },
      {
        id: 2,
        name: 'Verkehr',
        beschreibung: 'Bus und Bahn',
        ziel: 'Verlässlicher Nahverkehr',
        freigabe: { datum: '2026-10-05', quellen_bestaetigt: [], art: 'ki' },
        symptome: [{ nr: 1, alltag: 'Züge fallen aus', ursachen_ids: [201], ki_entwurf: true }],
      },
    ],
    ursachen: [
      { id: 101, thema_id: 1, beschreibung: 'Zu wenig Neubau', quelle_url: 'https://q.example/1', ebene: 'bund' },
      { id: 102, thema_id: 1, beschreibung: 'Fehlende Sozialwohnungen', quelle_url: 'https://q.example/2', ebene: 'land' },
      { id: 201, thema_id: 2, beschreibung: 'Marodes Schienennetz', quelle_url: 'https://q.example/3', ebene: 'bund' },
    ],
    instrumente: [
      {
        id: 1001,
        thema_id: 1,
        name: 'Neubau fördern',
        wirksamkeit: 2,
        umsetzbarkeit: 3,
        begruendung: 'Begründung',
        evidenz: 'belegt',
        bewertungen: 2,
        nebenwirkungen: { geprueft: '2026-10-10', hinweise: [] },
      },
      {
        id: 1002,
        thema_id: 1,
        name: 'Landeswohnungsbau ausbauen',
        wirksamkeit: 2,
        umsetzbarkeit: 2,
        begruendung: 'Begründung Land',
        evidenz: 'gemischt',
        bewertungen: 0,
        nebenwirkungen: { geprueft: '2026-10-12', hinweise: [], ki_entwurf: true },
      },
    ],
    massnahmen: [
      // Thema 1, Bund: beide Parteien geprüft -> öffentlich spielbar
      {
        id: 2001,
        thema_id: 1,
        partei_id: 11,
        land: null,
        instrument_id: 1001,
        beschreibung: 'A fördert Neubau',
        ursachen_ids: [101],
        wirksamkeit: 2,
        umsetzbarkeit: 3,
        begruendung: 'Begründung',
        beleg_programm_url: 'https://a.example/btw.pdf#page=1',
        stand: '2026-10-10',
        geprueft: true,
      },
      {
        id: 2002,
        thema_id: 1,
        partei_id: 12,
        land: null,
        beschreibung: 'B senkt Grunderwerbsteuer',
        ursachen_ids: [101],
        wirksamkeit: 1,
        umsetzbarkeit: 3,
        begruendung: 'Einzelmaßnahme geprüft',
        beleg_programm_url: 'https://b.example/btw.pdf#page=2',
        stand: '2026-10-10',
        geprueft: true,
        bewertungen: 2,
        nebenwirkungen: { geprueft: '2026-10-10', hinweise: [] },
      },
      // Thema 1, Land BE: Partei A als KI-Entwurf, Partei B ohne Maßnahmen (KI-Entwurf)
      {
        id: 2003,
        thema_id: 1,
        partei_id: 11,
        land: 'BE',
        landtagswahl: '2026-09-20',
        instrument_id: 1002,
        beschreibung: 'A baut Landeswohnungen',
        ursachen_ids: [102],
        wirksamkeit: 2,
        umsetzbarkeit: 2,
        begruendung: 'Begründung Land',
        beleg_programm_url: 'https://a.example/be.pdf#page=3',
        stand: '2026-10-11',
        geprueft: false,
        ki_entwurf: true,
      },
      // Frühere Wahlperiode: darf nicht in aktuellen Zahlen stehen
      {
        id: 2004,
        thema_id: 1,
        partei_id: 11,
        land: 'BE',
        landtagswahl: '2021-09-26',
        beschreibung: 'Alte Landesmaßnahme',
        ursachen_ids: [102],
        wirksamkeit: 1,
        umsetzbarkeit: 1,
        begruendung: 'Alt',
        beleg_programm_url: 'https://a.example/be-alt.pdf#page=1',
        stand: '2021-07-01',
        geprueft: true,
      },
      // Thema 2, Bund: Partei A als KI-Entwurf, Partei B als unvollständiger Entwurf (weder geprüft noch ki_entwurf)
      {
        id: 2005,
        thema_id: 2,
        partei_id: 11,
        land: null,
        beschreibung: 'A saniert Schienen',
        ursachen_ids: [201],
        wirksamkeit: 3,
        umsetzbarkeit: 2,
        begruendung: 'KI-Entwurf',
        beleg_programm_url: 'https://a.example/btw.pdf#page=5',
        stand: '2026-10-12',
        geprueft: false,
        ki_entwurf: true,
      },
      {
        id: 2006,
        thema_id: 2,
        partei_id: 12,
        land: null,
        beschreibung: 'B plant Schienen',
        ursachen_ids: [201],
        wirksamkeit: 1,
        umsetzbarkeit: 2,
        begruendung: 'Handentwurf ungeprüft',
        beleg_programm_url: 'https://b.example/btw.pdf#page=5',
        stand: '2026-10-12',
        geprueft: false,
      },
    ],
    stillgelegt: [],
    abdeckung: [
      { thema_id: 1, partei_id: 11, land: null, art: 'massnahmen', begruendung: null, stand: '2026-10-10', geprueft: true, ki_entwurf: false, aktuell: true },
      { thema_id: 1, partei_id: 12, land: null, art: 'massnahmen', begruendung: null, stand: '2026-10-10', geprueft: true, ki_entwurf: false, aktuell: true },
      { thema_id: 1, partei_id: 11, land: 'BE', landtagswahl: '2026-09-20', art: 'massnahmen', begruendung: null, stand: '2026-10-11', geprueft: false, ki_entwurf: true, aktuell: true },
      { thema_id: 1, partei_id: 12, land: 'BE', landtagswahl: '2026-09-20', art: 'keine', begruendung: 'Nichts gefunden', stand: '2026-10-11', geprueft: false, ki_entwurf: true, aktuell: true },
      { thema_id: 1, partei_id: 11, land: 'BE', landtagswahl: '2021-09-26', art: 'massnahmen', begruendung: null, stand: '2021-07-01', geprueft: true, ki_entwurf: false, aktuell: false },
      { thema_id: 2, partei_id: 11, land: null, art: 'massnahmen', begruendung: null, stand: '2026-10-12', geprueft: false, ki_entwurf: true, aktuell: true },
      { thema_id: 2, partei_id: 12, land: null, art: 'massnahmen', begruendung: null, stand: '2026-10-12', geprueft: false, ki_entwurf: false, aktuell: true },
    ],
    haltungen: [
      // Haltung 1: vollständig geprüft & öffentlich spielbar
      {
        id: 1,
        frage: 'Tempolimit?',
        beschreibung: 'Streitfrage',
        verwandte_themen: [2],
        freigabe: { datum: '2026-10-08' },
        zielkonflikte: [
          { haltung_id: 1, seite: 'ja', text: 'Sicherheit', quelle_url: 'https://q.example/j' },
          { haltung_id: 1, seite: 'nein', text: 'Freiheit', quelle_url: 'https://q.example/n' },
        ],
        positionen: [
          { haltung_id: 1, partei_id: 11, land: null, position: 'ja', kurzfassung: 'Dafür', zitat: 'Ja', beleg_programm_url: 'https://a.example/btw.pdf#page=1', begruendung: null, stand: '2026-10-09', geprueft: true },
          { haltung_id: 1, partei_id: 12, land: null, position: 'nein', kurzfassung: 'Dagegen', zitat: 'Nein', beleg_programm_url: 'https://b.example/btw.pdf#page=1', begruendung: null, stand: '2026-10-09', geprueft: true },
        ],
      },
      // Haltung 2: vollständig als KI-Entwurf (nur Testphase spielbar)
      {
        id: 2,
        frage: 'Wehrpflicht?',
        beschreibung: 'Streitfrage',
        verwandte_themen: [],
        freigabe: { datum: '2026-10-09', art: 'ki' },
        zielkonflikte: [
          { haltung_id: 2, seite: 'ja', text: 'Verteidigung', quelle_url: 'https://q.example/j2' },
          { haltung_id: 2, seite: 'nein', text: 'Selbstbestimmung', quelle_url: 'https://q.example/n2' },
        ],
        positionen: [
          { haltung_id: 2, partei_id: 11, land: null, position: 'ja', kurzfassung: 'Dafür', zitat: 'Ja', beleg_programm_url: 'https://a.example/btw.pdf#page=2', begruendung: null, stand: '2026-10-13', geprueft: false, ki_entwurf: true },
          { haltung_id: 2, partei_id: 12, land: null, position: 'keine_aussage', kurzfassung: null, zitat: null, beleg_programm_url: null, begruendung: 'Nichts gefunden', stand: '2026-10-13', geprueft: false, ki_entwurf: true },
        ],
      },
      // Haltung 3: nur Phase A, noch keine Positionen
      {
        id: 3,
        frage: 'Schuldenbremse?',
        beschreibung: 'Streitfrage',
        verwandte_themen: [],
        freigabe: { datum: '2026-10-10', art: 'ki' },
        zielkonflikte: [
          { haltung_id: 3, seite: 'ja', text: 'Stabilität', quelle_url: 'https://q.example/j3' },
          { haltung_id: 3, seite: 'nein', text: 'Investitionen', quelle_url: 'https://q.example/n3' },
        ],
        positionen: [],
      },
    ],
    haltungenStillgelegt: [],
  }
}

describe('ermittleBestand', () => {
  it('trennt Abdeckung und Prüfstatus sauber nach Bund, Ländern, öffentlich und Testphase', () => {
    const b = ermittleBestand(beispielKatalog())

    expect(b.letzterStand).toBe('2026-10-13')
    expect(b.parteien).toBe(2)
    expect(b.laender).toBe(1)
    expect(b.landesprogrammeAktuell).toBe(2)

    // Themen & Ursachen
    expect(b.themen).toMatchObject({
      gesamt: 2,
      freigabeMensch: 1,
      freigabeKi: 1,
      ohneFreigabe: 0,
      mitLandesursachen: 1,
      bundVollstaendigErfasst: 2,
      bundOeffentlichVollstaendig: 1,
      bundTestphaseVollstaendig: 1, // Thema 2 hat einen unvollständigen Entwurf ohne ki_entwurf
      symptomeGesamt: 2,
      symptomeGeprueft: 1,
      symptomeKiEntwurf: 1,
    })
    expect(b.ursachen).toEqual({ gesamt: 3, bund: 2, land: 1 })

    // Abdeckung Bund vs. Land (ältere Wahlperiode getrennt)
    expect(b.abdeckung.fruehereWahlperioden).toBe(1)
    expect(b.abdeckung.bund).toEqual({
      moeglich: 4,
      erfasst: 4,
      mitMassnahmen: 4,
      keineMassnahme: 0,
      geprueft: 2,
      oeffentlichSpielbar: 2,
      testphaseKiEntwurf: 1,
      unvollstaendigerEntwurf: 1,
    })
    expect(b.abdeckung.land).toEqual({
      moeglich: 2,
      erfasst: 2,
      mitMassnahmen: 1,
      keineMassnahme: 1,
      geprueft: 0,
      oeffentlichSpielbar: 0,
      testphaseKiEntwurf: 2,
      unvollstaendigerEntwurf: 0,
    })
    expect(b.abdeckung.jeLand[0]).toMatchObject({
      id: 'BE',
      themenVollstaendigErfasst: 1,
      themenOeffentlichVollstaendig: 0,
      themenTestphaseVollstaendig: 1,
      massnahmenGesamt: 1,
      massnahmenMitInstrument: 1,
      einzelmassnahmen: 0,
    })

    // Instrumente & Maßnahmen
    expect(b.instrumente).toEqual({
      gesamt: 2,
      bund: 1,
      land: 1,
      unbenutzt: 0,
      fachlichGeprueft: 1,
      oeffentlichSpielbar: 1,
      testphaseKiEntwurf: 1,
    })
    expect(b.massnahmen).toMatchObject({
      gesamt: 5,
      bund: 4,
      land: 1,
      mitInstrument: 2,
      einzelmassnahmen: 3,
      einzelmassnahmenBund: 3,
      einzelmassnahmenLand: 0,
      einzelmassnahmenFachlichGeprueft: 1,
      einzelmassnahmenOeffentlichSpielbar: 1,
      einzelmassnahmenTestphaseKiEntwurf: 1,
      geprueft: 2,
      fachlichGeprueft: 2,
      oeffentlichSpielbar: 2,
      testphaseKiEntwurf: 2,
      fruehereWahlperioden: 1,
    })
    expect(b.pruefeinheiten).toEqual({
      gesamt: 5,
      mitNebenwirkungen: 3,
      nebenwirkungenInstrumente: 2,
      nebenwirkungenEinzelmassnahmen: 1,
      nebenwirkungenGeprueft: 2,
      nebenwirkungenKiEntwurf: 1,
    })

    // Haltungen
    expect(b.haltungen).toEqual({
      gesamt: 3,
      freigabeMensch: 1,
      freigabeKi: 2,
      ohneFreigabe: 0,
      zielkonflikte: 6,
      positionenMoeglich: 6,
      positionenErfasst: 4,
      positionenGeprueft: 2,
      positionenOeffentlichSpielbar: 2,
      positionenTestphaseKiEntwurf: 2,
      vollstaendigErfasst: 2,
      teilweiseErfasst: 0,
      ohnePositionen: 1,
      oeffentlichSpielbar: 1,
      testphaseSpielbar: 2,
    })
  })

  it('liefert für den realen Datenkatalog reproduzierbare und in sich konsistente Zahlen', () => {
    const { katalog, fehler } = pruefeDatenordner()
    expect(fehler).toEqual([])

    const a = ermittleBestand(katalog)
    const b = ermittleBestand(katalog)
    expect(a).toEqual(b)

    expect(a.fiktiv).toBe(false)
    expect(a.themen.gesamt).toBeGreaterThan(0)
    expect(a.ursachen.gesamt).toBe(a.ursachen.bund + a.ursachen.land)
    expect(a.massnahmen.gesamt).toBe(a.massnahmen.bund + a.massnahmen.land)
    expect(a.massnahmen.gesamt).toBe(a.massnahmen.mitInstrument + a.massnahmen.einzelmassnahmen)
    expect(a.massnahmen.einzelmassnahmen).toBe(a.massnahmen.einzelmassnahmenBund + a.massnahmen.einzelmassnahmenLand)
    expect(a.instrumente.gesamt).toBe(a.instrumente.bund + a.instrumente.land + a.instrumente.unbenutzt)
    expect(a.abdeckung.bund.erfasst).toBe(a.abdeckung.bund.mitMassnahmen + a.abdeckung.bund.keineMassnahme)
    expect(a.abdeckung.land.erfasst).toBe(a.abdeckung.land.mitMassnahmen + a.abdeckung.land.keineMassnahme)
    expect(a.haltungen.gesamt).toBe(a.haltungen.vollstaendigErfasst + a.haltungen.teilweiseErfasst + a.haltungen.ohnePositionen)
    expect(a.abdeckung.bund.oeffentlichSpielbar).toBeLessThanOrEqual(a.abdeckung.bund.geprueft)
    expect(a.haltungen.oeffentlichSpielbar).toBeLessThanOrEqual(a.haltungen.testphaseSpielbar)

    const md = formatiereBestandMarkdown(a)
    expect(md).toContain('Kernbestand (erfasst vs. Prüfstatus)')
    expect(md).toContain('Abdeckung (Bund vs. Länder)')
    expect(md).toContain('Öffentlich spielbar')
    expect(md).toContain('Testphase / Beta (KI-Entwurf)')
  })
})

it('unterscheidet erfasste Programme von vollständig durchsuchten Themen', () => {
  const k = beispielKatalog()
  const eintrag = k.abdeckung.find((a) => !a.land && a.thema_id === 1)!
  eintrag.durchsucht_fuer = [101]
  const b = ermittleBestand(k)
  expect(b.abdeckung.bund.erfasst).toBe(4)
  expect(b.themen.bundVollstaendigErfasst).toBe(1)
  expect(b.themen.bundOeffentlichVollstaendig).toBe(0)
  expect(b.themen.bundTestphaseVollstaendig).toBe(0)
  expect(b.abdeckung.jeLand[0].themenVollstaendigErfasst).toBe(1)
})

it('zählt einzelne Positionen ohne vollständige Haltungskarte nicht als spielbar', () => {
  const k = beispielKatalog()
  k.haltungen[0].positionen.pop()
  k.haltungen[1].positionen.pop()
  const { haltungen } = ermittleBestand(k)
  expect(haltungen.positionenErfasst).toBe(2)
  expect(haltungen.positionenGeprueft).toBe(1)
  expect(haltungen.positionenOeffentlichSpielbar).toBe(0)
  expect(haltungen.positionenTestphaseKiEntwurf).toBe(0)
})
