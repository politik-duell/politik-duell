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
  it('zeigt den dreizeiligen Einstieg auf Startseite und Sperrseite – ohne alten Slogan', () => {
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
      expect(html).toContain('<p class="leitfrage">Wer hat die wirksamere Lösung?</p>')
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

    // Freie Dauer und Punkte klar kommuniziert
    expect(text).toContain('ein einzelnes Thema oder so viele ihr wollt')
    expect(text).toContain('wirksameren und umsetzbaren Lösung')

    // Beide Modi mit je einem kurzen, verständlichen Satz erklärt
    expect(text).toContain('Parteien-Duell')
    expect(text).toContain('Ihr wählt zwei Parteien – wessen Lösung mehr Punkte holt, gewinnt die Runde.')
    expect(text).toContain('Blind-Duell')
    expect(text).toContain('Tippt, wer dahintersteckt – dann kommen Parteien und Punkte.')
    expect(text).toContain('In 22 Sek. erklärt')

    // Keine Altlasten zu fünf Pflichtrunden oder zur eigenen Einschätzung
    expect(text).not.toMatch(/fünf Runden|5 Runden|überzeugt|ihr entscheidet/i)
  })
})

describe('Hilfetexte, Methodenseite, Datenschutz und Teilen-Text (#166)', () => {
  it('erklärt auf der Methodenseite Punkte, Rundensieg, zwei Modi mit Tipps und freie Dauer', () => {
    const text = alsText(renderToStaticMarkup(<Methode />))

    expect(text).toContain('Entdecken. Vergleichen. Hinterfragen.')
    expect(text).toContain('Parteien-Duell')
    expect(text).toContain('Blind-Duell')
    expect(text).toContain('ein einzelnes Thema oder so viele ihr wollt')
    expect(text).toContain('jeder richtige Tipp bringt einen Punkt')
    expect(text).toContain('Wirksamkeit × Umsetzbarkeit')
    expect(text).toContain('Die höhere Summe gewinnt die Runde')
    expect(text).toContain('10 %')
    expect(text).toContain('den Lösungsweg mit den meisten Punkten')

    // Keine Reste von fünf Pflichtrunden, eigener Einschätzung oder altem Slogan
    expect(text).not.toMatch(/Versprechen kann jeder|fünf genannten Probleme|Welcher Weg überzeugt|eigene Einschätzung/i)
  })

  it('nennt Punkte in Datenschutz, Themenstand und MockHinweis und hält den Teilen-Text ohne Punktestand', () => {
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
      ergebnisse: null,
      punkte: [1, 0],
      beste: [],
    }
    const geteilt = teilenText([beispielRunde], null)

    expect(datenschutzText).toContain('Die Punkte vergibt nicht die KI')
    expect(datenschutzText).not.toMatch(/eigene Einschätzung/i)
    expect(themenstandText).toContain('Wertung mit Punkten')
    expect(mockText).toContain('Punkte')
    // Teilen-Text: ohne Parteien und Punktestand, damit er sich nicht als Parteien-Ergebnis verbreitet.
    expect(geteilt).not.toMatch(/Versprechen kann jeder|fünf Runden|5 Runden|Punkte|Sieger|gewonnen|\d : \d/i)
  })
})

describe('Metadaten und Partnerseite (#166)', () => {
  it('aktualisiert index.html und public/manifest.webmanifest auf den neuen Slogan', () => {
    const manifest = JSON.parse(manifestRaw) as { description: string }

    expect(indexHtml).toContain('Entdecken. Vergleichen. Hinterfragen.')
    expect(indexHtml).toContain('Wer hat die wirksamere Lösung?')
    expect(indexHtml).not.toMatch(/Versprechen kann jeder|wer sie wirklich löst|Welcher Weg überzeugt/i)

    expect(manifest.description).toBe('Entdecken. Vergleichen. Hinterfragen. Wer hat die wirksamere Lösung?')
    expect(manifest.description).not.toMatch(/Versprechen kann jeder/i)
  })

  it('zeigt auf der Partnerseite neuen Slogan, beide Modi, freie Dauer und die Punkte', () => {
    expect(partnerHtml).toContain('Entdecken. Vergleichen. Hinterfragen.')
    expect(partnerHtml).toContain('Parteien-Duell')
    expect(partnerHtml).toContain('Blind-Duell')
    expect(partnerHtml).toContain('freie Dauer')
    expect(partnerHtml).toContain('Punkte für Wirkung, nicht für Versprechen')
    expect(partnerHtml).toContain('Gesamtsieger')

    expect(partnerHtml).not.toMatch(/Versprechen kann jeder|fünf Runden|Runde 5 von 5|Welcher Weg überzeugt|Keine Punkte, keine Sieger/i)
  })
})
