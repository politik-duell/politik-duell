import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import indexHtml from '../../index.html?raw'
import manifestRaw from '../../public/manifest.webmanifest?raw'
import partnerHtml from '../../public/partner/index.html?raw'
import { DatenKontext } from '../data/kontext'
import { MOCK_DATEN } from '../data/quelle'
import { Methode } from '../rechtliches/Methode'
import { Rechtliches } from '../rechtliches/Rechtliches'
import { teilenText, type RundenErgebnis } from '../spiel'
import { MockHinweis } from './MockHinweis'
import { Start } from './Start'
import { Testphasesperre } from './Testphasesperre'
import { Themenstand } from './Themenstand'

/** Streift HTML-Tags und fasst Leerraum für saubere Textprüfungen zusammen. */
const alsText = (html: string) =>
  html
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

describe('Startseite und neuer dreizeiliger Einstieg (#166)', () => {
  it('zeigt den vereinbarten dreizeiligen Einstieg auf Startseite und Sperrseite – ohne alten Slogan', () => {
    const startHtml = renderToStaticMarkup(
      <Start
        bereit
        einverstanden
        onEinverstanden={() => {}}
        ladeFehler={null}
        onBeispieldaten={() => {}}
        onStart={() => {}}
      />,
    )
    const sperreHtml = renderToStaticMarkup(<Testphasesperre />)

    for (const html of [startHtml, sperreHtml]) {
      expect(html).toContain('<h1 class="titel">Politik-Duell</h1>')
      expect(html).toContain('<p class="slogan">Entdecken. Vergleichen. Hinterfragen.</p>')
      expect(html).toContain('<p class="leitfrage">Welcher Weg überzeugt dich?</p>')
      expect(html).not.toMatch(/Versprechen kann jeder/i)
    }
  })

  it('erklärt Parteien-Duell und Blind-Duell jeweils in einem kurzen Satz und verdeutlicht die freie Dauer', () => {
    const html = renderToStaticMarkup(
      <Start
        bereit
        einverstanden
        onEinverstanden={() => {}}
        ladeFehler={null}
        onBeispieldaten={() => {}}
        onStart={() => {}}
      />,
    )
    const text = alsText(html)

    // Freie Dauer und Punktefreiheit klar kommuniziert
    expect(text).toContain('ein einzelnes Thema oder so viele ihr wollt')
    expect(text).toContain('ohne Punkte und ohne Pflichtrunden')

    // Beide Modi mit je einem kurzen, verständlichen Satz erklärt
    expect(text).toContain('Parteien-Duell')
    expect(text).toContain('Ihr wählt zwei Parteien und vergleicht ihre Lösungswege direkt mit Belegen.')
    expect(text).toContain('Blind-Duell')
    expect(text).toContain('Ihr vergleicht erst Lösungswege ohne Parteinamen und deckt nach eurer Wahl auf.')

    // Keine Altlasten zu fünf Pflichtrunden oder Punktesieg
    expect(text).not.toMatch(/fünf Runden|5 Runden|Gewinnt|Sieger|Punktestand|wirksamste/i)
  })
})

describe('Hilfetexte, Methodenseite, Datenschutz und Teilen-Text (#166)', () => {
  it('stellt die Methodenseite vollständig auf qualitative Einordnung, faire Auswahl, zwei Modi und freie Dauer um', () => {
    const text = alsText(renderToStaticMarkup(<Methode />))

    expect(text).toContain('Entdecken. Vergleichen. Hinterfragen.')
    expect(text).toContain('Welcher Weg überzeugt dich?')
    expect(text).toContain('Parteien-Duell')
    expect(text).toContain('Blind-Duell')
    expect(text).toContain('ein einzelnes Thema oder so viele ihr wollt')
    expect(text).toContain('bis zu zwei unterschiedliche Lösungswege')
    expect(text).toContain('verdeckt abstimmen oder direkt auflösen')
    expect(text).toContain('Eine einzelne Stimme bleibt auch im Rückblick verdeckt')
    expect(text).toContain('hilft nicht')
    expect(text).toContain('hilft stark')
    expect(text).toContain('in einer Wahlperiode realistisch')

    // Keine widersprüchlichen Aussagen zu Punktesystem, Multiplikationsformel, 10-%-Gleichstand oder 5 Pflichtrunden
    expect(text).not.toMatch(
      /Versprechen kann jeder|0 bis 3 Punkte|0 bis 9 Punkte|Wirksamkeit × Umsetzbarkeit|Rundenpunkte|gewinnt die Runde|10 %|fünf genannten Probleme|wer liefert|beste Lösung, gewinnt/i,
    )
  })

  it('bereinigt Datenschutz, Themenstand, MockHinweis und Teilen-Text von Punkte- und Rundenziel-Resten', () => {
    const datenschutzText = alsText(renderToStaticMarkup(<Rechtliches seite="datenschutz" onZurueck={() => {}} />))
    const themenstandText = alsText(
      renderToStaticMarkup(
        <DatenKontext.Provider value={MOCK_DATEN}>
          <Themenstand daten={MOCK_DATEN} ladeFehler={null} onZurueck={() => {}} />
        </DatenKontext.Provider>,
      ),
    )
    const mockText = alsText(renderToStaticMarkup(<MockHinweis />))
    const beispielRunde: RundenErgebnis = {
      nr: 1,
      art: 'problem',
      status: 'vollstaendig',
      thema: MOCK_DATEN.themen[0],
      ursachen_ids: [MOCK_DATEN.ursachen[0].id],
      zusammenfassung: 'Mieten steigen',
      einschaetzung: null,
      auswahl: null,
      unvollstaendigeAndere: [],
      eigeneEinschaetzung: [null, null],
    }
    const geteilt = teilenText([beispielRunde], null)

    expect(datenschutzText).not.toMatch(/Die Punkte vergibt|Die Punkte stammen|Punkte landen|Nachvollziehbarkeit der Punkte/i)
    expect(themenstandText).not.toMatch(/bringen Punkte|Wertung mit Punkten|Nur Probleme werden mit Punkten gewertet/i)
    expect(mockText).not.toMatch(/Punkte/i)
    expect(geteilt).not.toMatch(/Versprechen kann jeder|fünf Runden|5 Runden|Punkte|Sieger|gewonnen/i)
  })
})

describe('Metadaten und Partnerseite (#166)', () => {
  it('aktualisiert index.html und public/manifest.webmanifest auf den neuen Slogan', () => {
    const manifest = JSON.parse(manifestRaw) as { description: string }

    expect(indexHtml).toContain('Entdecken. Vergleichen. Hinterfragen.')
    expect(indexHtml).toContain('Welcher Weg überzeugt dich?')
    expect(indexHtml).not.toMatch(/Versprechen kann jeder|wer sie wirklich löst/i)

    expect(manifest.description).toBe('Entdecken. Vergleichen. Hinterfragen. Welcher Weg überzeugt dich?')
    expect(manifest.description).not.toMatch(/Versprechen kann jeder/i)
  })

  it('bereinigt public/partner/index.html von altem Slogan, fünf Pflichtrunden, Punkten und Gesamtsieger', () => {
    expect(partnerHtml).toContain('Entdecken. Vergleichen. Hinterfragen.')
    expect(partnerHtml).toContain('Welcher Weg überzeugt dich?')
    expect(partnerHtml).toContain('Parteien-Duell')
    expect(partnerHtml).toContain('Blind-Duell')
    expect(partnerHtml).toContain('freie Dauer')

    expect(partnerHtml).not.toMatch(
      /Versprechen kann jeder|fünf Runden|Runde 5 von 5|Gesamtsieger|6 Punkte|2 Punkte|0–9|Punkte je Maßnahme|Punkte für Wirkung|Keine Punkte von der KI|Gewinnt eine Partei|wirksamste und umsetzbare Lösung/i,
    )
  })
})
