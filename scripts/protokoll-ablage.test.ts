import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { archiviereDatei, fuerArchiv, ohneLokalenPfad, wurzelDerArbeitsdatei } from './protokoll-ablage'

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
  it('findet den Benutzerordner auch mitten im Wort und hinter Vorsätzen', () => {
    const faelle: [string, string][] = [
      ['../../../Users/jo/x', '~/x'],
      ['/private/Users/jo/x', '~/x'],
      ['/System/Volumes/Data/Users/jo/x', '~/x'],
      ['-I/Users/jo/x', '-I~/x'],
      ['-I/Users/jo/duell/a', '-I./a'],
      ['vscode://file/Users/jo/duell/a', 'vscode://file./a'],
      ['http://localhost:5173/@fs/Users/jo/x', 'http://localhost:5173/@fs~/x'],
      ['https://x.de /Users/jo/x', 'https://x.de ~/x'],
    ]
    for (const [vorher, nachher] of faelle) expect(ohneLokalenPfad(vorher, MAC, '/Users/jo')).toBe(nachher)
    for (const t of ['https://x.de/a/Users/jo/x', 'https://x.de/private/Users/jo', '-I/Users/jonas/x']) {
      expect(ohneLokalenPfad(t, MAC, '/Users/jo')).toBe(t)
    }
    expect(ohneLokalenPfad('../app/a src/app/b', '/app')).toBe('../app/a src/app/b')
  })
  it('erkennt Pfade nach Zeilenumbruch und Farbcode, auch in JSON', () => {
    const t = 'ls\n-Users-jo-duell\n\u001b[32m/Users/jo/x\u001b[0m \u001b[1;32m/Users/jo/duell/a \u001b[32m-Users-jo-duell'
    const sauber = 'ls\n~-duell\n\u001b[32m~/x\u001b[0m \u001b[1;32ma \u001b[32m~-duell'
    expect(ohneLokalenPfad(t, MAC, '/Users/jo')).toBe(sauber)
    expect(JSON.parse(ohneLokalenPfad(JSON.stringify(t), MAC, '/Users/jo'))).toBe(sauber)
  })
  it('lässt vom Projektordner mit Schrägstrich am Ende „./“ übrig', () => {
    expect(ohneLokalenPfad('cd /Users/jo/duell/ && ls /Users/jo/duell/', MAC)).toBe('cd ./ && ls ./')
    expect(JSON.parse(ohneLokalenPfad(JSON.stringify({ pfad: MAC, t: `${MAC}\nb` }), MAC))).toEqual({ pfad: './', t: './\nb' })
    expect(JSON.parse(ohneLokalenPfad(JSON.stringify({ pfad: WIN }), WIN))).toEqual({ pfad: '.\\' })
  })
})

describe('Archivieren', () => {
  const projekt = fileURLToPath(new URL('../', import.meta.url))
  it('schreibt die Datei ohne Projekt- und Benutzerordner', () => {
    const ordner = mkdtempSync(join(tmpdir(), 'ablage-'))
    try {
      const von = join(ordner, 'roh.json')
      const nach = join(ordner, 'neu', 'archiv.json')
      writeFileSync(von, JSON.stringify({ a: join(projekt, 'daten', 'x.json'), b: join(homedir(), 'ablage-test.txt') }))
      archiviereDatei(von, nach)
      expect(JSON.parse(readFileSync(nach, 'utf8'))).toEqual({ a: join('daten', 'x.json'), b: '~/ablage-test.txt' })
    } finally {
      rmSync(ordner, { recursive: true, force: true })
    }
  })
  it('bereinigt auch den fremden Arbeitsbaum der Arbeitsdatei', () => {
    expect(fuerArchiv('/srv/wt/duell/daten/a.json', '/srv/wt/duell/.cache/entwurf/a.json')).toBe('daten/a.json')
  })
})

describe('wurzelDerArbeitsdatei', () => {
  it('findet den Projektordner vor .cache', () => {
    expect(wurzelDerArbeitsdatei('/Users/jo/duell/.cache/entwurf/14/erfassung.json')).toBe('/Users/jo/duell')
    expect(wurzelDerArbeitsdatei('/tmp/erfassung.json')).toBeUndefined()
  })
})
