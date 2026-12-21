import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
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
import type { Massnahme, Partei } from '../data/types'
import type { Loesungsweg } from '../logic/auswahl'
import { erstelleRundenErgebnis, type Spieler } from '../spiel'
import { Aufloesung } from './Aufloesung'
import {
  bewertungPruefStatus,
  ENTWURF_BLIND,
  ENTWURF_NICHT_BLIND,
  KEINE_EINSCHAETZUNG,
  KI_ENTWURF,
  NICHT_BLIND,
  quellenPruefStatus,
  UMSETZBARKEIT_TEXT,
  umsetzbarkeitText,
  WIRKSAMKEIT_TEXT,
  wirksamkeitText,
} from './belege'
import { LoesungswegKarte } from './LoesungswegKarte'

const PARTEI_A: Partei = {
  id: 1,
  name: 'Alpha Partei',
  kurzname: 'Alpha',
  farbe: '#cc2233',
  programm_url: 'https://example.org/alpha/programm.pdf',
  programm_stand: '2025-01-15',
}

const PARTEI_B: Partei = {
  id: 2,
  name: 'Beta Bewegung',
  kurzname: 'Beta',
  farbe: '#1166aa',
  programm_url: 'https://example.org/beta/programm.pdf',
  programm_stand: '2025-01-20',
}

const beispielMassnahme = (ueber: Partial<Massnahme> = {}): Massnahme => ({
  id: 501,
  thema_id: 2,
  partei_id: PARTEI_A.id,
  beschreibung: 'Mietpreisbremse dauerhaft verlängern und Schlupflöcher schließen',
  ursachen_ids: [202],
  instrument_id: 90,
  wirksamkeit: 2,
  umsetzbarkeit: 3,
  begruendung: 'Begrenzt rasche Anstiege bei Neuvermietungen, schafft aber selbst keine neuen Wohnungen.',
  zitat: 'Wir verlängern die Mietpreisbremse dauerhaft und schließen bestehende Ausnahmen.',
  beleg_programm_url: 'https://example.org/alpha/programm.pdf#page=14',
  beleg_studie_url: 'https://example.org/studie/mietpreisbremse',
  evidenz: 'belegt',
  stand: '2026-09-30',
  geprueft: true,
  ...ueber,
})

const beispielWeg = (ueber: Partial<Loesungsweg> = {}): Loesungsweg => {
  const m = beispielMassnahme()
  return {
    schluessel: 'i90',
    id: 90,
    art: 'instrument',
    thema_id: 2,
    ebene: 'bund',
    land: null,
    titel: 'Mietpreisbremse verlängern und Ausnahmen streichen',
    ursachen_ids: [202],
    abdeckung_anzahl: 1,
    punkte: 6,
    wirksamkeitGezaehlt: 2,
    punkteJeUrsache: { 202: 6 },
    punkteSumme: 6,
    beitraege: [{ partei: PARTEI_A, massnahmen: [m], ursachen_ids: [202] }],
    einordnung: {
      wirksamkeit: 2,
      umsetzbarkeit: 3,
      begruendung: 'Begrenzt rasche Anstiege bei Neuvermietungen, schafft aber selbst keine neuen Wohnungen.',
      evidenz: 'belegt',
      beleg_studie_url: 'https://example.org/studie/mietpreisbremse',
      nebenwirkungen: [
        {
          bereich: 'wirtschaft',
          richtung: 'nachteil',
          text: 'Kann Investitionen in den freien Neubau bremsen, wenn Ausnahmen entfallen.',
          quelle_url: 'https://example.org/studie/nebenwirkung',
          belegstufe: 'B',
        },
      ],
      geprueft: true,
      ki_entwurf: false,
      nicht_blind: false,
    },
    ...ueber,
  }
}

function renderMitDaten(element: React.ReactElement, daten: Daten = MOCK_DATEN): string {
  return renderToStaticMarkup(<DatenKontext.Provider value={daten}>{element}</DatenKontext.Provider>)
}

// ---------------------------------------------------------------------------
// 1. Qualitative Einschätzungen (rein sprachlich, ohne Ziffern/Formeln/Balken)
// ---------------------------------------------------------------------------

describe('Qualitative Wirksamkeit & Umsetzbarkeit (#163)', () => {
  it('bildet alle Stufen exakt auf die Begriffe aus docs/methode.md ab – ohne Ziffern', () => {
    expect(WIRKSAMKEIT_TEXT).toEqual({
      0: 'hilft nicht',
      1: 'hilft kaum',
      2: 'hilft spürbar',
      3: 'hilft stark',
    })
    expect(UMSETZBARKEIT_TEXT).toEqual({
      0: 'derzeit nicht umsetzbar',
      1: 'nur mit großen Hürden',
      2: 'umsetzbar mit Aufwand',
      3: 'in einer Wahlperiode realistisch',
    })

    for (const wert of [0, 1, 2, 3] as const) {
      expect(wirksamkeitText(wert)).not.toMatch(/[0-9×*/]/)
      expect(umsetzbarkeitText(wert)).not.toMatch(/[0-9×*/]/)
    }
  })

  it('kennzeichnet fehlende Einschätzungen klar und ehrlich', () => {
    expect(wirksamkeitText(null)).toBe(KEINE_EINSCHAETZUNG)
    expect(wirksamkeitText(undefined)).toBe(KEINE_EINSCHAETZUNG)
    expect(umsetzbarkeitText(null)).toBe(KEINE_EINSCHAETZUNG)
    expect(umsetzbarkeitText(undefined)).toBe(KEINE_EINSCHAETZUNG)

    const wegOhneBewertung = beispielWeg({
      einordnung: {
        wirksamkeit: null,
        umsetzbarkeit: null,
        begruendung: null,
        evidenz: null,
        beleg_studie_url: null,
        nebenwirkungen: null,
        geprueft: false,
        ki_entwurf: false,
        nicht_blind: false,
      },
    })

    const html = renderMitDaten(<LoesungswegKarte weg={wegOhneBewertung} label="Weg 1 · Alpha" />)
    expect(html).toContain('Wirksamkeit')
    expect(html).toContain('Umsetzbarkeit')
    expect(html).toContain(KEINE_EINSCHAETZUNG)
    expect(html).toContain('weg-wert-fehlt')
    expect(html).toContain('Keine fachliche Begründung hinterlegt.')
    // Ohne Bewertungsstufe keine Ziffer daneben; Balken gibt es nur im Duell.
    expect(html).not.toContain('weg-stufe')
    expect(html).not.toContain('duell-balken')
  })
})

// ---------------------------------------------------------------------------
// 2. Mobile-First-Kompaktansicht & gestufte Fachdetails
// ---------------------------------------------------------------------------

describe('Kompakte Karte & gestufte Fachdetails (#163)', () => {
  it('zeigt standardmäßig nur die kompakte Kurzbeschreibung mit zugeklappten Details', () => {
    const html = renderMitDaten(
      <LoesungswegKarte weg={beispielWeg()} label="Weg 1 · Alpha" farbe={PARTEI_A.farbe} ursachenGesamt={2} />,
    )

    // Kurzbeschreibung sofort sichtbar.
    expect(html).toContain('Weg 1 · Alpha')
    expect(html).toContain('Mietpreisbremse verlängern und Ausnahmen streichen')

    // Beide Detailbereiche existieren als standardmäßig zugeklappte <details>.
    expect(html).toContain('<details class="weg-details weg-einordnung"><summary>Fachliche Einordnung</summary>')
    expect(html).toContain('<details class="weg-details weg-belege"><summary>Programmzitat &amp; Belege</summary>')
    expect(html).not.toMatch(/<details[^>]*\bopen\b/)

    // Sachliche Einordnung enthält getrennte qualitative Einschätzungen, Begründung, Evidenz, Studie, Folgen & Ursachenabdeckung.
    expect(html).toContain('<dt>Wirksamkeit</dt>')
    expect(html).toContain('hilft spürbar')
    expect(html).toContain('<dt>Umsetzbarkeit</dt>')
    expect(html).toContain('in einer Wahlperiode realistisch')
    expect(html).toContain('Wirkung in der Forschung belegt')
    expect(html).toContain('Unabhängige Studie')
    expect(html).toContain('Folgen über das Thema hinaus')
    expect(html).toContain('Greift 1 von 2 bestätigten Ursachen auf.')

    // Parteibezogene Belege enthalten Ausgestaltung, Originalzitat, Programmlink und Fehler-melden-Link.
    expect(html).toContain('Ausgestaltung im Programm:')
    expect(html).toContain('Mietpreisbremse dauerhaft verlängern und Schlupflöcher schließen')
    expect(html).toContain('<blockquote class="beleg-zitat">„Wir verlängern die Mietpreisbremse dauerhaft und schließen bestehende Ausnahmen.“</blockquote>')
    expect(html).toContain('Programm, S. 14')
    expect(html).toContain('Fehler melden')
    expect(html).toContain('mailto:')
  })

  it('hält „Weitere passende Vorschläge“ in Aufloesung separat aufklappbar', () => {
    const zusatzDaten: Daten = {
      ...MOCK_DATEN,
      massnahmen: [
        ...MOCK_DATEN.massnahmen,
        {
          ...MOCK_DATEN.massnahmen.find((m) => m.thema_id === 2 && m.partei_id === 1)!,
          id: 9801,
          instrument_id: null,
          beschreibung: 'Kommunale Wohnungsbaugesellschaften stärken',
          ursachen_ids: [202],
          zitat: 'Wir stärken kommunale Wohnungsbaugesellschaften für dauerhaft bezahlbare Mieten.',
          beleg_programm_url: 'https://example.org/mock/alpha/wahlprogramm.pdf#page=18',
        },
      ],
    }
    const spieler: [Spieler, Spieler] = [
      { name: 'Spieler:in A', partei: zusatzDaten.parteien[0], land: null },
      { name: 'Spieler:in B', partei: zusatzDaten.parteien[1], land: null },
    ]
    const runde = erstelleRundenErgebnis(
      {
        typ: 'problem',
        nachfrage: null,
        thema_id: 2,
        ursachen_ids: [202],
        zusammenfassung: 'Mieten steigen zu schnell.',
        stichwort: 'Miete',
        einschaetzung: null,
        rueckmeldung: null,
      },
      1,
      spieler,
      zusatzDaten,
      { auswahlOptionen: { seed: 'weitere-163' } },
    )

    const html = renderMitDaten(
      <Aufloesung
        runde={runde}
        spieler={spieler}
        onNeuesThema={() => {}}
        onBeenden={() => {}}
      />,
      zusatzDaten,
    )

    expect(html).toContain('Weitere passende Vorschläge (1)')
    expect(html).toContain('Fachliche Einordnung')
    expect(html).toContain('Beste Lösung aller Parteien')
  })
})

// ---------------------------------------------------------------------------
// 3. Blindmodus-Vorbereitung: strikte Leak-Freiheit vor der Auflösung
// ---------------------------------------------------------------------------

describe('Blindmodus-Trennung in LoesungswegKarte (#163)', () => {
  it('versteckt im verdeckten Modus strikt alle parteibezogenen Details, öffnet aber die sachliche Einordnung', () => {
    const weg = beispielWeg({
      beitraege: [
        { partei: PARTEI_A, massnahmen: [beispielMassnahme()], ursachen_ids: [202] },
        {
          partei: PARTEI_B,
          massnahmen: [
            beispielMassnahme({
              id: 502,
              partei_id: PARTEI_B.id,
              beschreibung: 'Mietpreisbremse verschärfen und dauerhaft im BGB verankern',
              zitat: 'Die Beta Bewegung verankert die Mietpreisbremse dauerhaft im BGB.',
              beleg_programm_url: 'https://example.org/beta/programm.pdf#page=27',
            }),
          ],
          ursachen_ids: [202],
        },
      ],
    })

    // Selbst wenn versehentlich eine Parteifarbe übergeben wird, ignoriert `verdeckt` sie.
    const htmlVerdeckt = renderMitDaten(
      <LoesungswegKarte weg={weg} label="Weg A" farbe={PARTEI_A.farbe} verdeckt ursachenGesamt={2} />,
    )

    // Neutrale Kurzbeschreibung und sachliche Einordnung sind vorhanden.
    expect(htmlVerdeckt).toContain('Weg A')
    expect(htmlVerdeckt).toContain('Mietpreisbremse verlängern und Ausnahmen streichen')
    expect(htmlVerdeckt).toContain('Fachliche Einordnung')
    expect(htmlVerdeckt).toContain('hilft spürbar')
    expect(htmlVerdeckt).toContain('in einer Wahlperiode realistisch')
    expect(htmlVerdeckt).toContain('Unabhängige Studie')
    expect(htmlVerdeckt).toContain('Folgen über das Thema hinaus')

    // Null Leak: keine Parteinamen, keine Parteifarben, keine Programmlinks, keine Zitate, keine Fehler-Links.
    expect(htmlVerdeckt).not.toContain('Alpha')
    expect(htmlVerdeckt).not.toContain('Beta')
    expect(htmlVerdeckt).not.toContain('--partei')
    expect(htmlVerdeckt).not.toContain(PARTEI_A.farbe)
    expect(htmlVerdeckt).not.toContain(PARTEI_B.farbe)
    expect(htmlVerdeckt).not.toContain('alpha/programm.pdf')
    expect(htmlVerdeckt).not.toContain('beta/programm.pdf')
    expect(htmlVerdeckt).not.toContain('beleg-zitat')
    expect(htmlVerdeckt).not.toContain('weg-belege')
    expect(htmlVerdeckt).not.toContain('Fehler melden')
    expect(htmlVerdeckt).not.toContain('Schlupflöcher schließen')

    // Nach der Auflösung (`verdeckt={false}`) erscheinen alle beteiligten Parteien samt Zitaten und Belegen.
    const htmlOffen = renderMitDaten(<LoesungswegKarte weg={weg} label="Weg A" verdeckt={false} zeigeParteiBeiBelegen />)
    expect(htmlOffen).toContain('Programmzitat &amp; Belege')
    expect(htmlOffen).toContain('Alpha')
    expect(htmlOffen).toContain('Beta')
    expect(htmlOffen).toContain('Programm, S. 14')
    expect(htmlOffen).toContain('Programm, S. 27')
    expect(htmlOffen).toContain('Die Beta Bewegung verankert die Mietpreisbremse dauerhaft im BGB.')
    expect(htmlOffen).toContain('Fehler melden')
  })
})

// ---------------------------------------------------------------------------
// 4. Ehrlicher Prüfstatus: Quellenprüfung vs. fachliche Bewertung
// ---------------------------------------------------------------------------

describe('Ehrliche Kennzeichnung von Quellenprüfung und fachlicher Bewertung (#163)', () => {
  it('unterscheidet KI-Entwurf (blind & nicht blind), menschlich geprüft und Prüfung offen', () => {
    expect(bewertungPruefStatus({ geprueft: false, ki_entwurf: true, nicht_blind: false })).toEqual({
      label: KI_ENTWURF,
      text: ENTWURF_BLIND,
      vorlaeufig: true,
    })
    expect(bewertungPruefStatus({ geprueft: false, ki_entwurf: true, nicht_blind: true })).toEqual({
      label: NICHT_BLIND,
      text: ENTWURF_NICHT_BLIND,
      vorlaeufig: true,
    })
    expect(bewertungPruefStatus({ geprueft: true, ki_entwurf: false, nicht_blind: false }).label).toBe('Menschlich geprüft')
    expect(bewertungPruefStatus({ geprueft: false, ki_entwurf: false, nicht_blind: false }).label).toBe('Prüfung offen')

    expect(quellenPruefStatus({ geprueft: true, ki_entwurf: false }).label).toBe('Quelle geprüft')
    expect(quellenPruefStatus({ geprueft: false, ki_entwurf: true }).label).toBe(KI_ENTWURF)
    // Suggeriert niemals „geprüft“, wenn `geprueft: false` ist (z. B. Beispieldaten).
    const offen = quellenPruefStatus({ geprueft: false })
    expect(offen.label).toBe('Prüfung offen')
    expect(offen.vorlaeufig).toBe(true)
    expect(offen.label).not.toMatch(/Quelle geprüft|Menschlich geprüft/)
  })

  it('weist in der Karte Fachliche Bewertung und Quellenprüfung getrennt aus und nutzt vorhandene KI-Entwurf-Hinweise', () => {
    const mKi = beispielMassnahme({ geprueft: false, ki_entwurf: true, entwurf_herkunft: 'blind' })
    const wegKi = beispielWeg({
      beitraege: [{ partei: PARTEI_A, massnahmen: [mKi], ursachen_ids: [202] }],
      einordnung: {
        ...beispielWeg().einordnung,
        geprueft: false,
        ki_entwurf: true,
        nicht_blind: false,
      },
    })

    const html = renderMitDaten(<LoesungswegKarte weg={wegKi} label="Weg 1 · Alpha" />)
    expect(html).toContain('Fachliche Bewertung:')
    expect(html).toContain('Quellenprüfung:')
    expect(html).toContain(KI_ENTWURF)
    expect(html).toContain(ENTWURF_BLIND)
    expect(html).not.toContain('Menschlich geprüft')
    expect(html).not.toContain('Quelle geprüft')
  })
})

// ---------------------------------------------------------------------------
// 5. Lange Texte, Tastaturbedienung & schmaler Bildschirm
// ---------------------------------------------------------------------------

describe('Lange Texte, Tastaturbedienung und schmaler Bildschirm (#163)', () => {
  it('rendert sehr lange Texte und lange Einzelwörter sauber ohne fehlerhaftes HTML', () => {
    const langWort = 'Wohnungsbauförderungsbeschleunigungsgesetzgebungsverfahrenserleichterung'
    const langTitel = `${langWort} für dauerhaft bezahlbaren Wohnraum in angespannten Ballungsräumen und ländlichen Regionen mit sozialer Bindung`
    const langZitat = 'Wir schaffen die Voraussetzungen für schnelleres Bauen. '.repeat(12).trim()
    const mLang = beispielMassnahme({
      beschreibung: `${langTitel} – ergänzt um kommunale Vorkaufsrechte und zinsgünstige KfW-Kredite`,
      zitat: langZitat,
    })
    const wegLang = beispielWeg({
      titel: langTitel,
      beitraege: [{ partei: PARTEI_A, massnahmen: [mLang], ursachen_ids: [202] }],
    })

    const html = renderMitDaten(<LoesungswegKarte weg={wegLang} label="Weg 1 · Alpha" farbe={PARTEI_A.farbe} />)
    expect(html).toContain(langWort)
    expect(html).toContain(langZitat)
    // Externe Links behalten rel="noopener noreferrer".
    const externeLinks = html.match(/<a\b[^>]*href="https:\/\/[^"]+"[^>]*>/g) ?? []
    expect(externeLinks.length).toBeGreaterThan(0)
    for (const link of externeLinks) {
      expect(link).toContain('rel="noopener noreferrer"')
      expect(link).toContain('target="_blank"')
    }
  })

  it('verwendet tastaturbedienbare native <details>/<summary> ohne verschachtelte interaktive Elemente', () => {
    const html = renderMitDaten(<LoesungswegKarte weg={beispielWeg()} label="Weg 1 · Alpha" farbe={PARTEI_A.farbe} />)
    const summaries = [...html.matchAll(/<summary>([\s\S]*?)<\/summary>/g)]
    // Punkte (Rechnung auf Tippen), Fachliche Einordnung, Belege.
    expect(summaries).toHaveLength(3)
    for (const [, inhalt] of summaries) {
      expect(inhalt).not.toMatch(/<(a|button|input|select|textarea)\b/i)
    }
  })

  it('nutzt „Belege & Programm“ ohne irreführenden Zitat-Titel, wenn im Datensatz kein wörtliches Zitat vorliegt', () => {
    const mOhneZitat = beispielMassnahme({ zitat: undefined })
    const wegOhneZitat = beispielWeg({
      beitraege: [{ partei: PARTEI_A, massnahmen: [mOhneZitat], ursachen_ids: [202] }],
    })

    const html = renderMitDaten(<LoesungswegKarte weg={wegOhneZitat} label="Weg 1 · Alpha" farbe={PARTEI_A.farbe} />)
    expect(html).toContain('<summary>Belege &amp; Programm</summary>')
    expect(html).not.toContain('Programmzitat &amp; Belege')
    expect(html).not.toContain('beleg-zitat')
    expect(html).toContain('Programm, S. 14')
  })

  it('rendert echte Katalogdaten (daten/themen/02-miete.json) kompakt mit Punkten und Rechnung', () => {
    const [parteienDatei] = alsDateien(import.meta.glob('../../daten/parteien.json', { eager: true, import: 'default' }))
    const mieteDateien = alsDateien(import.meta.glob('../../daten/themen/02-miete.json', { eager: true, import: 'default' }))
    const katalog = ladeKatalog(parteienDatei, mieteDateien)

    const mieteDaten: Daten = {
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

    const spieler: [Spieler, Spieler] = [
      { name: 'Spieler:in A', partei: mieteDaten.parteien.find((p) => p.id === 11)!, land: null },
      { name: 'Spieler:in B', partei: mieteDaten.parteien.find((p) => p.id === 12)!, land: null },
    ]
    const runde = erstelleRundenErgebnis(
      {
        typ: 'problem',
        nachfrage: null,
        thema_id: 2,
        ursachen_ids: [201, 202],
        zusammenfassung: 'Mieten steigen und es gibt zu wenig Neubau.',
        stichwort: 'Miete',
        einschaetzung: null,
        rueckmeldung: null,
      },
      1,
      spieler,
      mieteDaten,
      { auswahlOptionen: { seed: 'miete-163' } },
    )

    const html = renderMitDaten(
      <Aufloesung
        runde={runde}
        spieler={spieler}
        onNeuesThema={() => {}}
        onBeenden={() => {}}
      />,
      mieteDaten,
    )

    // Kompakte Karten und beide aufklappbaren Detailstufen sind vorhanden.
    expect(html).toContain('loesungsweg-karte')
    expect(html).toContain('weg-kurzbeschreibung')
    expect(html).toContain('Fachliche Einordnung')
    expect(html).toContain('Programmzitat &amp; Belege')
    expect(html).toContain('Fachliche Bewertung:')
    expect(html).toContain('Quellenprüfung:')
    // In 02-miete.json sind die Maßnahmen noch KI-Entwürfe -> ehrlich gekennzeichnet, niemals „Menschlich geprüft“.
    expect(html).toContain(KI_ENTWURF)
    expect(html).not.toContain('Menschlich geprüft')
    expect(html).not.toContain('Quelle geprüft')
    // Punkte im Kopf, Balken je Ursache und Rechnung an den Wegen.
    expect(html).toContain('duell-summe')
    expect(html).toContain('duell-balken')
    expect(html).toMatch(/wirkt \d\/3 × umsetzbar \d\/3/)
  })
})

it('zeigt eine Studien-URL mit Parteinamen erst nach der Auflösung', () => {
  const weg = beispielWeg()
  // Wie beim Jugendstrafrecht (Instrument 7641) ist bereits der Link selbst verräterisch.
  const url = 'https://example.org/stellungnahme-zur-forderung-durch-cdu-generalsekretaer'
  weg.einordnung.beleg_studie_url = url
  const vorher = renderMitDaten(<LoesungswegKarte weg={weg} verdeckt />)
  expect(vorher).not.toContain('cdu')
  expect(vorher).toContain('Studienlink nach der Auflösung')
  expect(renderMitDaten(<LoesungswegKarte weg={weg} />)).toContain(url)
})
