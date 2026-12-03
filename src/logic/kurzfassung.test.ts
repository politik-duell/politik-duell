import { describe, expect, it } from 'vitest'
import { gleicherSatz, kurzfassungIstEingabe } from '../spiel'

describe('kurzfassungIstEingabe', () => {
  it('erkennt die eigene Eingabe als Ersatz für eine fehlende Kurzfassung', () => {
    expect(kurzfassungIstEingabe({ zusammenfassung: 'ich warte auf deutschkurs schon 6 monat', eingaben: ['ich warte auf deutschkurs  schon 6 monat'] })).toBe(true)
  })
  it('erkennt auch die gekürzte Eingabe', () => {
    const lang = 'Termin bei der Ausländerbehörde ist unmöglich, niemand geht ans Telefon und per Mail kommt nie eine Antwort zurück'
    expect(kurzfassungIstEingabe({ zusammenfassung: lang.slice(0, 60), eingaben: [lang] })).toBe(true)
  })
  it('lässt eine echte Kurzfassung der KI als solche stehen', () => {
    expect(
      kurzfassungIstEingabe({
        zusammenfassung: 'Als Kassenpatient bekomme ich beim Facharzt viel später einen Termin als Privatversicherte.',
        eingaben: ['Ich warte seit vier Monaten auf einen Termin beim Hautarzt.'],
      }),
    ).toBe(false)
  })
  it('ohne Eingaben oder mit leerer Kurzfassung: nein', () => {
    expect(kurzfassungIstEingabe({ zusammenfassung: 'Etwas', eingaben: undefined })).toBe(false)
    expect(kurzfassungIstEingabe({ zusammenfassung: '', eingaben: ['Etwas'] })).toBe(false)
  })
})

describe('gleicherSatz', () => {
  it('übersieht Leerraum und den Punkt am Ende', () => {
    expect(gleicherSatz('Ich finde keine Wohnung, weil es zu wenige gibt.', ' Ich finde keine Wohnung, weil es zu wenige gibt')).toBe(true)
    expect(gleicherSatz('Miete steigt', 'Miete sinkt')).toBe(false)
  })
})
