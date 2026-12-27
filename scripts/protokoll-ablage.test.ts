import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { bereiteArchivVor, fuerArchiv, ohneLokalenPfad, restlicheNamen, wurzelDerArbeitsdatei } from './protokoll-ablage'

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
  it('kennt verkettete Ordnernamen auch mitten im Wort und nach jedem Steuercode', () => {
    const faelle: [string, string][] = [
      ['\u001b[35m\u001b[K-Users-jo-duell/a', '\u001b[35m\u001b[K~-duell/a'],
      ['claude--Users-jo-duell', 'claude-~-duell'],
      ['\\033[32m-Users-jo-duell', '\\033[32m~-duell'],
      ['\u001b[K/Users/jo/duell/a', '\u001b[Ka'],
      ['-Users-jonas-duell', '-Users-jonas-duell'],
    ]
    for (const [vorher, nachher] of faelle) expect(ohneLokalenPfad(vorher, MAC, '/Users/jo')).toBe(nachher)
  })
  it('hält Server im Heimnetz und /@fs/ nicht für Webadressen', () => {
    for (const s of ['http://192.168.178.20:5173/@fs', 'http://0.0.0.0:5173', 'http://10.0.0.2', 'http://172.20.0.1:80', 'http://mac.local:5173', 'http://mac:5173', 'http://[fe80::1]:5173', 'https://x.example.com/@fs']) {
      expect(ohneLokalenPfad(`${s}/Users/jo/x`, MAC, '/Users/jo')).toBe(`${s}~/x`)
    }
    for (const t of ['http://172.40.0.1/Users/jo/x', 'https://10.example.com/Users/jo/x', 'https://localhost.example.com/Users/jo/x']) {
      expect(ohneLokalenPfad(t, MAC, '/Users/jo')).toBe(t)
    }
  })
  it('kennt kodierte und doppelt maskierte Pfade', () => {
    expect(ohneLokalenPfad('%2FUsers%2Fjo%2Fx %2fUsers%2fjo%2fduell%2fa ?d=%2FUsers%2Fjo%2Fduell', MAC, '/Users/jo')).toBe('~%2Fx a ?d=.')
    expect(ohneLokalenPfad('https://x.de/?d=%2FUsers%2Fjo%2Fx', MAC, '/Users/jo')).toBe('https://x.de/?d=~%2Fx')
    expect(ohneLokalenPfad('c%3A/Users/jo/x C%3A%5CUsers%5Cjo%5Cx C%3A%2FUsers%2Fjo%2Fx', WIN, 'C:\\Users\\jo')).toBe('~/x ~%5Cx ~%2Fx')
    const doppelt = JSON.stringify({ t: JSON.stringify({ p: `${WIN}a`, h: 'C:\\Users\\jo\\x' }) })
    expect(JSON.parse(JSON.parse(ohneLokalenPfad(doppelt, WIN, 'C:\\Users\\jo')).t)).toEqual({ p: 'a', h: '~/x' })
  })
  it('macht aus einem Punkt vor dem Pfad keinen Elternordner', () => {
    expect(ohneLokalenPfad('./Users/jo/duell/a ./Users/jo/x .../Users/jo/duell/b', MAC, '/Users/jo')).toBe('a ~/x b')
  })
  it('lässt Webadressen mit Klammern und Kommas ganz, Pfade daneben nicht', () => {
    for (const t of ['https://x.de/a_(b)/Users/jo/x', 'https://x.de/a,b/Users/jo/x', 'https://x.de/a[1]/Users/jo/x', 'ftp://x.de/a/Users/jo/x', 'www.x.de/a/Users/jo/x']) {
      expect(ohneLokalenPfad(t, MAC, '/Users/jo')).toBe(t)
    }
    const daneben = 'https://x.de,/Users/jo/a [t](https://x.de)/Users/jo/b https://x.de(/Users/jo/c) https://x.de;file:///Users/jo/d'
    expect(ohneLokalenPfad(daneben, MAC, '/Users/jo')).toBe('https://x.de,~/a [t](https://x.de)~/b https://x.de(~/c) https://x.de;~/d')
  })
  it('lässt den Projektordner vor Klammern und Satzzeichen nicht verschwinden', () => {
    expect(ohneLokalenPfad('{/Users/jo/duell/} /Users/jo/duell/! /Users/jo/duell/? /Users/jo/duell/=', MAC)).toBe('{./} ./! ./? ./=')
  })
})

describe('restlicheNamen', () => {
  it('findet den Benutzernamen in unbekannten Schreibweisen', () => {
    for (const t of ['..\\..\\Users\\jo\\x', '%252FUsers%252Fjo%252Fx', '\\/Users\\/jo\\/x', '/users/JO/x', 'Konto: jo', 'drwx jo staff', 'https://x.de/Users/jo']) {
      expect(restlicheNamen(t, '/Users/jo'), t).toHaveLength(1)
    }
    expect(restlicheNamen('xMaxMusterx maxmuster', '/Users/maxmuster')).toHaveLength(2)
    expect(restlicheNamen('C--Users-max-muster', 'C:\\Users\\max.muster')).toHaveLength(1)
  })
  it('stört sich nicht an gewöhnlichen Wörtern', () => {
    expect(restlicheNamen('Major Jo Jonas, /Users/jonas, ~/x', '/Users/jo')).toEqual([])
    expect(restlicheNamen('root und runner', '/home/runner')).toEqual([])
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
      const ablegen = bereiteArchivVor([{ von, nach }])
      expect(existsSync(nach)).toBe(false)
      ablegen()
      expect(JSON.parse(readFileSync(nach, 'utf8'))).toEqual({ a: join('daten', 'x.json'), b: '~/ablage-test.txt' })
    } finally {
      rmSync(ordner, { recursive: true, force: true })
    }
  })
  it('legt nichts ab, wenn in einer der Dateien der Benutzername übrig bleibt', () => {
    const ordner = mkdtempSync(join(tmpdir(), 'ablage-'))
    try {
      const [gut, schlecht, archiv] = ['gut.txt', 'schlecht.txt', 'archiv'].map((d) => join(ordner, d))
      writeFileSync(gut, '/Users/jo/x')
      writeFileSync(schlecht, 'Konto: jo')
      const dateien = [gut, schlecht].map((von, i) => ({ von, nach: join(archiv, `${i}.txt`) }))
      expect(() => bereiteArchivVor(dateien, '/Users/jo')).toThrow(/schlecht\.txt.*Benutzername[^]*Konto: jo/)
      expect(existsSync(archiv)).toBe(false)
      bereiteArchivVor([{ ...dateien[1], text: 'Konto: ~' }], '/Users/jo')()
      expect(readFileSync(dateien[1].nach, 'utf8')).toBe('Konto: ~')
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
