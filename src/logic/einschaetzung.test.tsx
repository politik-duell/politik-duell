import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { Aufloesung } from '../components/Aufloesung'
import { aktivePerson, EigeneEinschaetzung, istWahlVerdeckt } from '../components/EigeneEinschaetzung'
import { Ende } from '../components/Ende'
import { Punktestand } from '../components/Punktestand'
import {
  alsDateien,
  ladeKatalog,
  spielbareAbdeckung,
  spielbareInstrumente,
  spielbareLandesprogramme,
  spielbareMassnahmen,
} from '../data/katalog'
import { DatenKontext } from '../data/kontext'
import { MOCK_DATEN, type Daten } from '../data/quelle'
import type { AnalyseAntwort, Massnahme } from '../data/types'
import {
  einschaetzungOptionen,
  einschaetzungText,
  erstelleRundenErgebnis,
  parteiOptionen,
  teilenText,
  type RundenEinschaetzung,
  type RundenErgebnis,
  type Spieler,
} from '../spiel'
import { abdeckungHinweis } from './ohneTreffer'

const spielerPaar = (daten: Daten, idA = 1, idB = 2, land: string | null = null): [Spieler, Spieler] => [
  { name: 'Spieler:in A', partei: daten.parteien.find((p) => p.id === idA)!, land },
  { name: 'Spieler:in B', partei: daten.parteien.find((p) => p.id === idB)!, land },
]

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

function renderMitDaten(daten: Daten, element: React.ReactElement): string {
  return renderToStaticMarkup(<DatenKontext.Provider value={daten}>{element}</DatenKontext.Provider>)
}

// ---------------------------------------------------------------------------
// 1. Invarianz gegen interne Punktwerte (wirksamkeit / umsetzbarkeit)
// ---------------------------------------------------------------------------

describe('Invarianz gegen interne Punktwerte (#162)', () => {
  it('Änderung interner wirksamkeit-/umsetzbarkeit-Werte verändert weder Auswahl, Reihenfolge noch Vorauswahl', () => {
    const spieler = spielerPaar(MOCK_DATEN, 1, 2)
    const analyse = beispielAnalyse({ thema_id: 2, ursachen_ids: [201, 202] })

    const original = erstelleRundenErgebnis(analyse, 1, spieler, MOCK_DATEN, {
      auswahlOptionen: { seed: 'invarianz-mock' },
    })

    // Partei 1 künstlich auf 0/0 setzen, Partei 2 auf 3/3 (und umgekehrt).
    const extremDatenA: Daten = {
      ...MOCK_DATEN,
      massnahmen: MOCK_DATEN.massnahmen.map((m) => ({
        ...m,
        wirksamkeit: (m.partei_id === 1 ? 0 : 3) as Massnahme['wirksamkeit'],
        umsetzbarkeit: (m.partei_id === 1 ? 0 : 3) as Massnahme['umsetzbarkeit'],
      })),
    }
    const extremDatenB: Daten = {
      ...MOCK_DATEN,
      massnahmen: MOCK_DATEN.massnahmen.map((m) => ({
        ...m,
        wirksamkeit: (m.partei_id === 1 ? 3 : 0) as Massnahme['wirksamkeit'],
        umsetzbarkeit: (m.partei_id === 1 ? 3 : 0) as Massnahme['umsetzbarkeit'],
      })),
    }

    const ergebnisA = erstelleRundenErgebnis(analyse, 1, spieler, extremDatenA, {
      auswahlOptionen: { seed: 'invarianz-mock' },
    })
    const ergebnisB = erstelleRundenErgebnis(analyse, 1, spieler, extremDatenB, {
      auswahlOptionen: { seed: 'invarianz-mock' },
    })

    // Identische Vorauswahl (nämlich keine: [null, null]) und identische Reihenfolgen.
    expect(original.eigeneEinschaetzung).toEqual([null, null])
    expect(ergebnisA.eigeneEinschaetzung).toEqual([null, null])
    expect(ergebnisB.eigeneEinschaetzung).toEqual([null, null])

    const signatur = (r: RundenErgebnis) => ({
      status: r.status,
      aWege: r.auswahl?.seiten[0].wege.map((w) => w.schluessel),
      bWege: r.auswahl?.seiten[1].wege.map((w) => w.schluessel),
      gemeinsam: r.auswahl?.gemeinsameWege.map((w) => w.schluessel),
      andere: r.auswahl?.weitereParteienWege.map((w) => w.schluessel),
    })

    expect(signatur(ergebnisA)).toEqual(signatur(original))
    expect(signatur(ergebnisB)).toEqual(signatur(original))

    // Die kompakte Vergleichs-Oberfläche (außerhalb der zugeklappten „Fachlichen Einordnung“) ist byte-identisch –
    // interne Punktwerte erzeugen weder Vorauswahl, Reihenfolge noch Empfehlung.
    const htmlA = renderMitDaten(
      extremDatenA,
      <Aufloesung
        runde={ergebnisA}
        spieler={spieler}
        onEinschaetzung={() => {}}
        onNeuesThema={() => {}}
        onBeenden={() => {}}
      />,
    )
    const htmlB = renderMitDaten(
      extremDatenB,
      <Aufloesung
        runde={ergebnisB}
        spieler={spieler}
        onEinschaetzung={() => {}}
        onNeuesThema={() => {}}
        onBeenden={() => {}}
      />,
    )
    // Die Fachliche Einordnung ist standardmäßig zugeklappt (kein `open`-Attribut).
    expect(htmlA).not.toMatch(/<details class="weg-details weg-einordnung"[^>]*open/)
    expect(htmlB).not.toMatch(/<details class="weg-details weg-einordnung"[^>]*open/)
    const ohneEinordnung = (html: string) =>
      html.replace(/<details class="weg-details weg-einordnung">[\s\S]*?<\/details>/g, '<details class="weg-details weg-einordnung"></details>')
    expect(ohneEinordnung(htmlA)).toBe(ohneEinordnung(htmlB))
    // Innerhalb der zugeklappten Einordnung stehen rein sprachliche Einschätzungen (ohne Ziffern/Punkte).
    expect(htmlA).toContain('hilft nicht')
    expect(htmlA).toContain('hilft stark')
    expect(htmlB).toContain('hilft nicht')
    expect(htmlB).toContain('hilft stark')
  })

  it('bleibt auch auf echten Katalogdaten (daten/themen/02-miete.json) vollständig punktunabhängig', () => {
    const [parteienDatei] = alsDateien(import.meta.glob('../../daten/parteien.json', { eager: true, import: 'default' }))
    const mieteDateien = alsDateien(import.meta.glob('../../daten/themen/02-miete.json', { eager: true, import: 'default' }))
    const katalog = ladeKatalog(parteienDatei, mieteDateien)

    const mieteDaten: Daten = {
      quelle: 'mock',
      testphase: false,
      beta: false,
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

    const spieler = spielerPaar(mieteDaten, 11, 12) // CDU/CSU vs. SPD
    const analyse = beispielAnalyse({ thema_id: 2, ursachen_ids: [201, 202] })

    const vorher = erstelleRundenErgebnis(analyse, 1, spieler, mieteDaten, {
      auswahlOptionen: { seed: 'miete-162' },
    })
    const invertiert = erstelleRundenErgebnis(
      analyse,
      1,
      spieler,
      {
        ...mieteDaten,
        massnahmen: mieteDaten.massnahmen.map((m) => ({
          ...m,
          wirksamkeit: (3 - m.wirksamkeit) as Massnahme['wirksamkeit'],
          umsetzbarkeit: (3 - m.umsetzbarkeit) as Massnahme['umsetzbarkeit'],
        })),
      },
      { auswahlOptionen: { seed: 'miete-162' } },
    )

    expect(invertiert.auswahl?.seiten[0].wege.map((w) => w.schluessel)).toEqual(
      vorher.auswahl?.seiten[0].wege.map((w) => w.schluessel),
    )
    expect(invertiert.auswahl?.seiten[1].wege.map((w) => w.schluessel)).toEqual(
      vorher.auswahl?.seiten[1].wege.map((w) => w.schluessel),
    )
    expect(invertiert.auswahl?.weitereParteienWege.map((w) => w.schluessel)).toEqual(
      vorher.auswahl?.weitereParteienWege.map((w) => w.schluessel),
    )
    expect(invertiert.eigeneEinschaetzung).toEqual([null, null])
  })
})

// ---------------------------------------------------------------------------
// 2. Punkte-, Balken-, Sieger- und Gleichstandsfreiheit in allen Ansichten
// ---------------------------------------------------------------------------

const sichtbarerText = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()

describe('Punkte- und siegerfreie Oberfläche (#162)', () => {
  it('Kopfleiste (Punktestand) zeigt Modus, Parteien und Themennummer ohne Rundenziel oder Punkte', () => {
    const spieler = spielerPaar(MOCK_DATEN, 1, 2)
    const html = renderMitDaten(MOCK_DATEN, <Punktestand modus="parteien" spieler={spieler} aktuelleRunde={2} />)
    const text = sichtbarerText(html)

    expect(text).toContain(spieler[0].partei.kurzname)
    expect(text).toContain(spieler[1].partei.kurzname)
    expect(text).toContain('Thema 2')
    expect(text).toContain('Parteien-Duell')
    expect(text).not.toMatch(/von 5|gewonnen|Punkte/i)
    expect(html).not.toMatch(/team-punkte|team-einheit/i)
  })

  it('Auflösung zeigt beide Lösungswege sofort offen, ohne Punkte, Balken, Siegerkreuze oder 10-%-Gleichstände', () => {
    const spieler = spielerPaar(MOCK_DATEN, 1, 2)
    const runde = erstelleRundenErgebnis(beispielAnalyse(), 1, spieler, MOCK_DATEN, {
      forderung: { instrument_id: 90, thema_id: 2 },
      auswahlOptionen: { seed: 'aufloesung-1' },
    })

    const html = renderMitDaten(
      MOCK_DATEN,
      <Aufloesung
        runde={runde}
        spieler={spieler}
        onEinschaetzung={() => {}}
        onNeuesThema={() => {}}
        onBeenden={() => {}}
      />,
    )

    // Beide Parteien und die Ersatz-Sektion „Weitere Lösungswege / Andere Parteien“ sind sichtbar.
    expect(html).toContain(spieler[0].partei.kurzname)
    expect(html).toContain(spieler[1].partei.kurzname)
    expect(html).toContain('Weitere Lösungswege / Andere Parteien')
    expect(html).toContain('Welcher Weg überzeugt euch?')
    // Forderungskarte bleibt erhalten.
    expect(html).toContain('Deine Forderung')
    // Beide Abschluss-Knöpfe („Neues Thema“ und „Beenden“) sind auch ohne abgegebene Einschätzung aktiv.
    expect(html).toContain('<button type="button" class="knopf">Neues Thema</button>')
    expect(html).toContain('<button type="button" class="knopf knopf-zweit">Beenden</button>')

    // Keinerlei Punkte, Halbbalken, Siegerkreuze, Formeln, 10-%-Gleichstand oder alte „Beste Lösung“.
    expect(html).not.toMatch(
      /Wird ausgezählt|Punkte|duell-balken|duell-fuellung|duell-summe|kreuzfeld|Runde für|Gleichstand|10 %|Beste Lösung aller Parteien|Wie wird gezählt|\/3/i,
    )
  })

  it('Zusammenfassung (Ende) zeigt Themen, Lösungswege, eigene Einschätzungen und Karten ohne Punkte oder Sieger', () => {
    const spieler = spielerPaar(MOCK_DATEN, 1, 2)
    const runde: RundenErgebnis = {
      ...erstelleRundenErgebnis(beispielAnalyse(), 1, spieler, MOCK_DATEN, {
        karten: [
          { art: 'haltung', haltung_id: 1 },
          { art: 'forderung', instrument_id: 90 },
        ],
        auswahlOptionen: { seed: 'ende-1' },
      }),
      eigeneEinschaetzung: ['a', 'beide'],
    }

    const html = renderMitDaten(MOCK_DATEN, <Ende spieler={spieler} runden={[runde]} onNeu={() => {}} />)

    expect(html).toContain('Ihr habt über Miete gesprochen.')
    expect(html).toContain('Eure Einschätzung:')
    expect(html).toContain(`Weg 1 (${spieler[0].partei.kurzname})`)
    expect(html).toContain('Beide überzeugen')
    // Haltungs- und Forderungskarten bleiben im Abschnitt „Worüber ihr gesprochen habt“ erhalten.
    expect(html).toContain('Worüber ihr gesprochen habt')
    expect(html).toContain('Haltung')
    expect(html).toContain('Forderung')

    // Keine Punkte, keine gewonnenen Runden, kein Sieger, keine Kreuze, keine „Beste Lösung insgesamt“.
    expect(html).not.toMatch(
      /gewonnene Runden|\d+ : \d+|\bP\.|Punkte|wirksamere Lösung|Gleichstand|kreuz-klein|Runde gewonnen|Beste Lösung insgesamt/i,
    )

    // Teilen-Text enthält keine Punkte, keine Parteien, keinen Sieger und keine persönliche Einschätzung.
    const text = teilenText([runde], null)
    expect(text).toContain('Miete')
    expect(text).not.toContain(spieler[0].partei.kurzname)
    expect(text).not.toContain(spieler[1].partei.kurzname)
    expect(text).not.toMatch(/Beide überzeugen|Punkte|Sieger|wirksamste|\d+ : \d+/i)
  })
})

// ---------------------------------------------------------------------------
// 3. Unabhängige Zwei-Personen-Einschätzung & verdeckte erste Wahl
// ---------------------------------------------------------------------------

describe('EigeneEinschaetzung (Zwei Personen unabhängig, erste Wahl verdeckt)', () => {
  const optionen = { a: 'Weg 1 (Alpha)', b: 'Weg 2 (Beta)' }

  it('bietet alle fünf Optionen ohne Vorauswahl an und passt sich bei nur einem Weg an', () => {
    expect(einschaetzungOptionen(optionen).map((o) => o.wert)).toEqual(['a', 'b', 'beide', 'keiner', 'unsicher'])
    expect(einschaetzungOptionen({ a: 'Weg von Alpha' }).map((o) => o.wert)).toEqual(['a', 'keiner', 'unsicher'])
    expect(einschaetzungOptionen({})).toEqual([])
    expect(einschaetzungText('beide', optionen)).toBe('Beide überzeugen')
    expect(einschaetzungText('keiner', optionen)).toBe('Keiner überzeugt')
    expect(einschaetzungText('unsicher', optionen)).toBe('Unsicher')
  })

  it('zeigt im Anfangszustand keine Vorauswahl', () => {
    const html = renderToStaticMarkup(
      <EigeneEinschaetzung
        spielerNamen={['Spieler:in A', 'Spieler:in B']}
        optionen={optionen}
        wert={[null, null]}
        onChange={() => {}}
      />,
    )
    expect(html).toContain('Spieler:in A: Was überzeugt dich?')
    expect(html).not.toContain('aria-pressed="true"')
    expect(html).toContain('Weg 1 (Alpha)')
    expect(html).toContain('Weg 2 (Beta)')
    expect(html).toContain('Beide überzeugen')
    expect(html).toContain('Keiner überzeugt')
    expect(html).toContain('Unsicher')
  })

  it('hält die erste Wahl strikt verdeckt, bis die zweite Person gewählt hat', () => {
    const wahlen: RundenEinschaetzung[] = [
      ['a', null],
      ['b', null],
      ['beide', null],
      ['keiner', null],
      ['unsicher', null],
    ]

    const htmls = wahlen.map((wert) => {
      expect(istWahlVerdeckt(wert, 0)).toBe(true)
      expect(istWahlVerdeckt(wert, 1)).toBe(false)
      expect(aktivePerson(wert)).toBe(1)
      return renderToStaticMarkup(
        <EigeneEinschaetzung
          spielerNamen={['Spieler:in A', 'Spieler:in B']}
          optionen={optionen}
          wert={wert}
          onChange={() => {}}
        />,
      )
    })

    // Unabhängig davon, was Spieler:in A gewählt hat, ist das HTML für Spieler:in B byte-identisch (Null-Leak!).
    for (const html of htmls) {
      expect(html).toBe(htmls[0])
      expect(html).toContain('Verdeckt gespeichert')
      expect(html).toContain('Spieler:in A hat gewählt.')
      expect(html).toContain('Spieler:in B: Was überzeugt dich?')
      expect(html).not.toContain('aria-pressed="true"')
    }

    // Symmetrisch, wenn Spieler:in B zuerst wählt.
    expect(istWahlVerdeckt([null, 'keiner'], 1)).toBe(true)
    expect(aktivePerson([null, 'keiner'])).toBe(0)
    const htmlB1 = renderToStaticMarkup(
      <EigeneEinschaetzung spielerNamen={['Spieler:in A', 'Spieler:in B']} optionen={optionen} wert={[null, 'a']} onChange={() => {}} />,
    )
    const htmlB2 = renderToStaticMarkup(
      <EigeneEinschaetzung spielerNamen={['Spieler:in A', 'Spieler:in B']} optionen={optionen} wert={[null, 'unsicher']} onChange={() => {}} />,
    )
    expect(htmlB1).toBe(htmlB2)
    expect(htmlB1).toContain('Spieler:in B hat gewählt.')
    expect(htmlB1).toContain('Spieler:in A: Was überzeugt dich?')
  })

  it('deckt beide Einschätzungen auf, sobald beide gewählt haben', () => {
    expect(aktivePerson(['a', 'unsicher'])).toBeNull()
    expect(istWahlVerdeckt(['a', 'unsicher'], 0)).toBe(false)
    expect(istWahlVerdeckt(['a', 'unsicher'], 1)).toBe(false)

    const unterschiedlich = renderToStaticMarkup(
      <EigeneEinschaetzung
        spielerNamen={['Spieler:in A', 'Spieler:in B']}
        optionen={optionen}
        wert={['a', 'unsicher']}
        onChange={() => {}}
      />,
    )
    expect(unterschiedlich).toContain('Weg 1 (Alpha)')
    expect(unterschiedlich).toContain('Unsicher')
    expect(unterschiedlich).toContain('Ihr seht das unterschiedlich')

    const einig = renderToStaticMarkup(
      <EigeneEinschaetzung
        spielerNamen={['Spieler:in A', 'Spieler:in B']}
        optionen={optionen}
        wert={['beide', 'beide']}
        onChange={() => {}}
      />,
    )
    expect(einig).toContain('Beide überzeugen')
    expect(einig).toContain('Ihr seid euch hier einig.')
  })
})

// ---------------------------------------------------------------------------
// 4. Fehlende Daten werden keiner Partei als Niederlage ausgelegt
// ---------------------------------------------------------------------------

describe('Transparenter Umgang mit fehlenden Daten (#162)', () => {
  it('erklärt fehlende Erfassung und fehlendes Landesprogramm neutral ohne Sieger oder Niederlage', () => {
    // Partei 1 bei Thema 2 als noch nicht erfasst entfernen.
    const ohneAlpha: Daten = {
      ...MOCK_DATEN,
      abdeckung: MOCK_DATEN.abdeckung.filter((a) => !(a.partei_id === 1 && a.thema_id === 2)),
    }
    const spieler = spielerPaar(ohneAlpha, 1, 2)
    const runde = erstelleRundenErgebnis(beispielAnalyse({ thema_id: 2, ursachen_ids: [201] }), 1, spieler, ohneAlpha, {
      auswahlOptionen: { seed: 'fehlt-1' },
    })

    expect(runde.status).toBe('unvollstaendig')
    const hinweisA = abdeckungHinweis(runde.auswahl!.seiten[0])
    expect(hinweisA?.badge).toBe('noch nicht erfasst')
    expect(hinweisA?.lang).toContain('nicht gegen die Partei ausgelegt')
    expect(parteiOptionen(runde.auswahl)).toEqual({ b: `Weg von ${spieler[1].partei.kurzname}` })

    const html = renderMitDaten(
      ohneAlpha,
      <Aufloesung
        runde={runde}
        spieler={spieler}
        onEinschaetzung={() => {}}
        onNeuesThema={() => {}}
        onBeenden={() => {}}
      />,
    )
    expect(html).toContain('noch nicht erfasst')
    expect(html).toContain('Fehlende Daten werden keiner Partei als Nachteil ausgelegt.')
    expect(html).not.toMatch(/Runde für|gewonnen|Sieger|Niederlage|Punkte/i)
  })

  it('erklärt ein fehlendes Landeswahlprogramm transparent ohne Sieger oder Niederlage', () => {
    const mitLand: Daten = {
      ...MOCK_DATEN,
      ursachen: MOCK_DATEN.ursachen.map((u) => (u.id === 201 ? { ...u, ebene: 'land' as const } : u)),
      laender: [{ id: 'ST', name: 'Sachsen-Anhalt', letzte_wahl: '2026-09-06' }],
      landesprogramme: [
        { partei_id: 1, land: 'ST', url: 'https://example.org/a-st.pdf', stand: '2026-03-01', kein_programm: null },
        { partei_id: 2, land: 'ST', url: null, stand: null, kein_programm: 'Nicht zur Landtagswahl angetreten.' },
      ],
      abdeckung: [
        ...MOCK_DATEN.abdeckung,
        { thema_id: 2, partei_id: 1, land: 'ST', art: 'massnahmen', begruendung: null, stand: '2026-03-01' },
      ],
      massnahmen: [
        ...MOCK_DATEN.massnahmen,
        {
          ...MOCK_DATEN.massnahmen.find((m) => m.thema_id === 2 && m.partei_id === 1)!,
          id: 9901,
          land: 'ST',
          ursachen_ids: [201],
          beschreibung: 'Landesprogramm-Maßnahme für bezahlbaren Wohnraum in Sachsen-Anhalt',
        },
      ],
    }
    const spieler = spielerPaar(mitLand, 1, 2, 'ST')
    const runde = erstelleRundenErgebnis(beispielAnalyse({ thema_id: 2, ursachen_ids: [201] }), 1, spieler, mitLand, {
      auswahlOptionen: { seed: 'land-fehlt' },
    })

    expect(runde.status).toBe('unvollstaendig')
    const hinweisB = abdeckungHinweis(runde.auswahl!.seiten[1], () => 'Sachsen-Anhalt')
    expect(hinweisB?.badge).toBe('kein Landesprogramm')
    expect(hinweisB?.lang).toContain('Nicht zur Landtagswahl angetreten.')
    expect(hinweisB?.lang).toContain('nicht gegen die Partei ausgelegt')

    const html = renderMitDaten(
      mitLand,
      <Aufloesung
        runde={runde}
        spieler={spieler}
        onEinschaetzung={() => {}}
        onNeuesThema={() => {}}
        onBeenden={() => {}}
      />,
    )
    expect(html).toContain('kein Landesprogramm')
    expect(html).toContain('Nicht zur Landtagswahl angetreten.')
    expect(html).not.toMatch(/Runde für|gewonnen|Sieger|Punkte/i)
  })
})

it('hält eine einzelne Wahl auch in der Zusammenfassung verdeckt', () => {
  const spieler = spielerPaar(MOCK_DATEN, 1, 2)
  const runde = erstelleRundenErgebnis(beispielAnalyse(), 1, spieler, MOCK_DATEN)
  function ende(eigeneEinschaetzung: RundenEinschaetzung) {
    return renderMitDaten(MOCK_DATEN, <Ende spieler={spieler} runden={[{ ...runde, eigeneEinschaetzung }]} onNeu={() => {}} />)
  }
  expect(ende(['a', null])).toBe(ende(['b', null]))
  expect(ende([null, 'beide'])).toBe(ende([null, 'keiner']))
  expect(ende(['a', 'b'])).toContain('Eure Einschätzung')
})
