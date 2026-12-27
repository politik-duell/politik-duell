import { describe, expect, it } from 'vitest'
import { ohneLokalenPfad, wurzelDerArbeitsdatei } from './protokoll-ablage'

const MAC = '/Users/jo/duell/'
const WIN = 'C:\\Users\\jo\\duell\\'

describe('ohneLokalenPfad', () => {
  it('macht Pfade im Projektordner relativ und lässt anderes stehen', () => {
    expect(ohneLokalenPfad('Liste: /Users/jo/duell/.cache/a.json, https://x.de/Users/jo', MAC, '/Users/jo')).toBe('Liste: .cache/a.json, https://x.de/Users/jo')
    expect(ohneLokalenPfad('Liste: /Users/jo/duell-alt/a.json', '/Users/jo/duell')).toBe('Liste: /Users/jo/duell-alt/a.json')
  })
  it('ersetzt auch den Projektordner selbst', () => {
    expect(ohneLokalenPfad('cd /Users/jo/duell && ls. In /Users/jo/duell.', MAC)).toBe('cd . && ls. In ..')
  })
  it('kürzt den Benutzerordner', () => {
    expect(ohneLokalenPfad('/Users/jo/.claude/projects/-Users-jo-duell/a und /Users/jo', MAC, '/Users/jo')).toBe('~/.claude/projects/~-duell/a und ~')
    expect(ohneLokalenPfad('/Users/jonas/a', MAC, '/Users/jo')).toBe('/Users/jonas/a')
  })
  it('kennt die Schreibweisen von Windows-Pfaden', () => {
    expect(ohneLokalenPfad('C:/Users/jo/duell/a.json C:\\Users\\jo\\duell\\b.json /c/Users/jo/duell/c', WIN)).toBe('a.json b.json c')
    const json = JSON.stringify({ pfad: 'C:\\Users\\jo\\duell\\x\\a.json' })
    expect(JSON.parse(ohneLokalenPfad(json, WIN))).toEqual({ pfad: 'x\\a.json' })
  })
  it('lässt JSON mit Zeilenumbrüchen gültig', () => {
    const json = JSON.stringify({ t: 'a\n/Users/jo/duell/b\ncd /Users/jo/duell\nnpm test' })
    expect(JSON.parse(ohneLokalenPfad(json, MAC))).toEqual({ t: 'a\nb\ncd .\nnpm test' })
  })
  it('beschädigt weder Webadressen noch relative Pfade, löst aber file:// auf', () => {
    const t = 'https://example.org/app/studie.pdf src/app/a.ts'
    expect(ohneLokalenPfad(t, '/app')).toBe(t)
    expect(ohneLokalenPfad('file:///Users/jo/duell/a file:///C:/Users/jo/duell/b', [MAC, WIN])).toBe('a b')
    expect(ohneLokalenPfad('file:///Users/jo/mein%20duell/a', '/Users/jo/mein duell')).toBe('a')
  })
  it('bereinigt mehrere Projektordner, den längeren zuerst', () => {
    expect(ohneLokalenPfad('/Users/jo/duell/wt/a /Users/jo/duell/b', [MAC, '/Users/jo/duell/wt'])).toBe('a b')
  })
})

describe('wurzelDerArbeitsdatei', () => {
  it('findet den Projektordner vor .cache', () => {
    expect(wurzelDerArbeitsdatei('/Users/jo/duell/.cache/entwurf/14/erfassung.json')).toBe('/Users/jo/duell')
    expect(wurzelDerArbeitsdatei('/tmp/erfassung.json')).toBeUndefined()
  })
})
