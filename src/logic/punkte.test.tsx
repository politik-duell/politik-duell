import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { Aufloesung } from '../components/Aufloesung'
import { Ende } from '../components/Ende'
import { Punktestand } from '../components/Punktestand'
import { DatenKontext } from '../data/kontext'
import { ebenenFuer, MOCK_DATEN, type Daten } from '../data/quelle'
import type { AnalyseAntwort } from '../data/types'
import { bewertePartei, werteRunde } from './bewertung'
import { abdeckungHinweis } from './ohneTreffer'
import { erstelleRundenErgebnis, gesamtpunkte, gewerteteRunden, type RundenErgebnis, type Spieler } from '../spiel'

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

const aufloesung = (daten: Daten, runde: RundenErgebnis, spieler: [Spieler, Spieler]) =>
  renderMitDaten(daten, <Aufloesung runde={runde} spieler={spieler} onNeuesThema={() => {}} onBeenden={() => {}} />)

describe('Punkte im Parteien-Duell', () => {
  it('rechnet die Runde wie die Edge Function (bewertung.ts) und vergibt den Rundenpunkt', () => {
    const spieler = spielerPaar(MOCK_DATEN)
    const runde = erstelleRundenErgebnis(beispielAnalyse(), 1, spieler, MOCK_DATEN, { auswahlOptionen: { seed: 'p-1' } })
    const erwartet = spieler.map((s) =>
      bewertePartei(s.partei, 2, [201, 202], null, MOCK_DATEN.massnahmen, MOCK_DATEN.abdeckung, ebenenFuer(MOCK_DATEN, null)),
    )
    expect(runde.ergebnisse!.map((e) => e.punkte)).toEqual(erwartet.map((e) => e.punkte))
    expect(runde.punkte).toEqual(werteRunde(erwartet[0], erwartet[1]).punkte)
    expect(runde.status).toBe('vollstaendig')
    expect(runde.beste.length).toBeGreaterThan(0)
  })

  it('zeigt Punktesumme, Kreuz bei der Siegerin, Balken je Ursache und die Rechnung an den Wegen', () => {
    const spieler = spielerPaar(MOCK_DATEN)
    const runde = erstelleRundenErgebnis(beispielAnalyse(), 1, spieler, MOCK_DATEN, { auswahlOptionen: { seed: 'p-2' } })
    const html = aufloesung(MOCK_DATEN, runde, spieler)

    expect(html.match(/class="duell-summe"/g)).toHaveLength(2)
    expect(html.match(/class="duell-zeile"/g)).toHaveLength(2)
    expect(html).toContain('duell-balken')
    expect(html).toContain('Wie wird gezählt?')
    expect(html).toContain('Beste Lösung aller Parteien')
    expect(html).toMatch(/wirkt \d\/3 × umsetzbar \d\/3/)
    if (runde.punkte[0] === 1 && runde.punkte[1] === 0) expect(html).toContain(`Runde für ${spieler[0].partei.kurzname}!`)
    if (runde.punkte[1] === 1 && runde.punkte[0] === 0) expect(html).toContain(`Runde für ${spieler[1].partei.kurzname}!`)
    expect(html.match(/duell-partei duell-[ab] gewinnt/g)?.length ?? 0).toBe(runde.punkte[0] + runde.punkte[1])
    // Keine eigene Einschätzung mehr.
    expect(html).not.toMatch(/überzeugt|Eure Einschätzung/i)
  })

  it('zeigt je Partei zuerst den Weg mit den meisten Punkten', () => {
    const spieler = spielerPaar(MOCK_DATEN)
    const runde = erstelleRundenErgebnis(beispielAnalyse(), 1, spieler, MOCK_DATEN, { auswahlOptionen: { seed: 'p-3' } })
    for (const seite of runde.auswahl!.seiten) {
      if (!seite.hauptweg) continue
      for (const w of seite.weitereWege) expect(w.punkteSumme).toBeLessThanOrEqual(seite.hauptweg.punkteSumme)
    }
  })
})

describe('Fehlende Daten kosten keine Partei eine Runde', () => {
  it('wertet nicht, wenn das Thema für eine Partei noch nicht erfasst ist', () => {
    const ohneAlpha: Daten = {
      ...MOCK_DATEN,
      abdeckung: MOCK_DATEN.abdeckung.filter((a) => !(a.partei_id === 1 && a.thema_id === 2)),
    }
    const spieler = spielerPaar(ohneAlpha, 1, 2)
    const runde = erstelleRundenErgebnis(beispielAnalyse({ ursachen_ids: [201] }), 1, spieler, ohneAlpha, {
      auswahlOptionen: { seed: 'fehlt-1' },
    })

    expect(runde.status).toBe('unvollstaendig')
    expect(runde.punkte).toEqual([0, 0])
    expect(abdeckungHinweis(runde.auswahl!.seiten[0])?.badge).toBe('noch nicht erfasst')

    const html = aufloesung(ohneAlpha, runde, spieler)
    expect(html).toContain('noch nicht erfasst')
    expect(html).toContain(`Keine Wertung: Für ${spieler[0].partei.kurzname} noch nicht erfasst.`)
    expect(html).toContain('Fehlende Daten kosten keine Partei eine Runde.')
    expect(html).not.toMatch(/Runde für/)
    expect(gewerteteRunden([runde])).toEqual([])
  })

  it('wertet nicht, wenn eine Partei im gewählten Land kein aktuelles Landesprogramm hat', () => {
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
    const runde = erstelleRundenErgebnis(beispielAnalyse({ ursachen_ids: [201] }), 1, spieler, mitLand, {
      auswahlOptionen: { seed: 'land-fehlt' },
    })

    expect(runde.status).toBe('unvollstaendig')
    expect(runde.punkte).toEqual([0, 0])
    const html = aufloesung(mitLand, runde, spieler)
    expect(html).toContain('kein Landesprogramm')
    expect(html).toContain('Keine Wertung: kein aktuelles Landeswahlprogramm von')
  })
})

describe('Gesamtstand bei offener Spieldauer', () => {
  it('zählt gewonnene Runden in Kopfleiste und Endbildschirm und nennt den Gesamtsieger', () => {
    const spieler = spielerPaar(MOCK_DATEN)
    const runden = [1, 2, 3].map((nr) =>
      erstelleRundenErgebnis(beispielAnalyse(), nr, spieler, MOCK_DATEN, { auswahlOptionen: { seed: `g-${nr}` } }),
    )
    const [pa, pb] = gesamtpunkte(runden)
    expect(pa + pb).toBeGreaterThan(0)

    const kopf = renderMitDaten(
      MOCK_DATEN,
      <Punktestand modus="parteien" spieler={spieler} runden={runden} aktuelleRunde={3} />,
    )
    expect(kopf).toContain(`aria-label="${pa} ${pa === 1 ? 'Runde' : 'Runden'} gewonnen"`)

    const ende = renderMitDaten(MOCK_DATEN, <Ende spieler={spieler} runden={runden} onNeu={() => {}} />)
    const text = ende.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')
    expect(text).toContain(`${spieler[0].partei.kurzname} ${pa} : ${pb} ${spieler[1].partei.kurzname}`)
    expect(text).toContain('gewonnene Runden')
    if (pa === pb) expect(text).toContain('Gleichstand')
    else expect(text).toContain(`hatte ${(pa > pb ? spieler[0] : spieler[1]).partei.kurzname} öfter die wirksamere Lösung`)
    expect(text).toContain('Beste Lösung aller Parteien')
  })
})

describe('Schlanke Auswertung', () => {
  it('zeigt eine Überschrift, das Urteil im Kopf des Bogens und nur einen Hinweis zur Methode', () => {
    const spieler = spielerPaar(MOCK_DATEN)
    const basis = erstelleRundenErgebnis(beispielAnalyse(), 1, spieler, MOCK_DATEN, { auswahlOptionen: { seed: 'p-2' } })
    const runde = { ...basis, eingaben: ['Meine Miete frisst mein halbes Gehalt.'] }
    const html = aufloesung(MOCK_DATEN, runde, spieler)

    // Eigene Worte als Überschrift, keine zweite Fassung der KI und keine Eingabe-Blase daneben.
    expect(html).toContain('Meine Miete frisst mein halbes Gehalt.')
    expect(html).not.toContain(runde.zusammenfassung)
    expect(html).not.toContain('Deine Eingabe')
    // Urteil steht im Kopf, vor den Ursachen-Zeilen.
    const kopf = html.slice(html.indexOf('class="duell-kopf"'), html.indexOf('class="duell-zeilen"'))
    expect(kopf).toMatch(/class="rundensieger/)
    // Keine Sonderkästen mehr, Methode und Zählweise nur einmal in der Fußnote.
    expect(html).not.toContain('Was heißt das für euch?')
    expect(html.match(/So bewerten wir/g)).toHaveLength(1)
    expect(html.match(/Wie wird gezählt\?/g)).toHaveLength(1)
    expect(html).toContain('aufloesung-fuss')
    // Beste Lösung gehört zum Bogen.
    const bogen = html.slice(html.indexOf('class="duell"'), html.indexOf('aufloesung-fuss'))
    expect(bogen).toContain('Beste Lösung aller Parteien')
  })

  it('zeigt nach Nachfragen die gekennzeichnete Kurzfassung der KI und die Eingaben zum Aufklappen', () => {
    const spieler = spielerPaar(MOCK_DATEN)
    const basis = erstelleRundenErgebnis(beispielAnalyse(), 1, spieler, MOCK_DATEN, { auswahlOptionen: { seed: 'p-2' } })
    const runde = { ...basis, eingaben: ['Wohnen ist zu teuer.', 'Die Miete steigt jedes Jahr.'] }
    const html = aufloesung(MOCK_DATEN, runde, spieler)
    expect(html).toContain(runde.zusammenfassung)
    expect(html).toMatch(/<details class="deine-eingabe"><summary>Deine Eingaben \(2\)<\/summary>/)
  })
})
