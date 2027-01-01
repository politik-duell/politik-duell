import { readFileSync } from 'node:fs'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { frageMistral, MISTRAL_STANDARDMODELL } from '../supabase/functions/_shared/mistral.ts'
import type { Fall } from './ki-testset/auswertung.ts'
import { STANDARD } from './ki-testset/grenze.ts'
import {
  AUSWAHL, type Aufruf, baueAnfrage, hoechstkosten, kosten, type Lauf, leseAntwort, median, MODELLE, STICHPROBE, unterschiede, VORPROBE, werteAus,
} from './ki-testset/vergleich.ts'

const aufruf = (ms: number, extra: Partial<Aufruf> = {}): Aufruf => ({
  ms, verbrauch: { eingabe: 1000, cache: 0, ausgabe: 100 }, kosten: 0.01, gedacht: false, abgeschnitten: false, ...extra,
})
const urteil = (ok: boolean) => ({ typ: true, thema: ok, ursachen: null, ok })

describe('KI-Modellvergleich', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('die Stichprobe hat 30 verschiedene Fälle und bleibt je Teil unter der Obergrenze', () => {
    const { faelle } = JSON.parse(readFileSync(new URL('ki-testset/faelle.json', import.meta.url), 'utf8')) as { faelle: Fall[] }
    const ids = Object.values(STICHPROBE).flat()
    expect(new Set(ids).size).toBe(30)
    const typen = [...ids, ...VORPROBE].map((id) => faelle.find((f) => f.id === id)?.typ)
    expect(typen).not.toContain(undefined)
    expect(typen.slice(0, 30).filter((t) => t === 'problem')).toHaveLength(24)
    expect(typen.slice(0, 30).filter((t) => t === 'forderung')).toHaveLength(3)
    for (const teil of Object.values(STICHPROBE)) expect(teil.length * AUSWAHL.length * 2).toBeLessThanOrEqual(STANDARD)
  })

  it('fragt Small genau wie das Spiel', async () => {
    const holen = vi.fn(async (_url: string, _init: RequestInit) => new Response('{"choices":[{"message":{"content":"{}"}}]}'))
    vi.stubGlobal('fetch', holen)
    await frageMistral('System', [{ role: 'user', content: 'Hallo' }], { key: 'x' })
    expect(MODELLE.small.id).toBe(MISTRAL_STANDARDMODELL)
    expect(baueAnfrage(MODELLE.small, 'System', [{ role: 'user', content: 'Hallo' }])).toEqual(JSON.parse(String(holen.mock.calls[0][1].body)))
  })

  it('schaltet das Denken nur beim Standardmodell ab', async () => {
    const holen = vi.fn(async (_url: string, _init: RequestInit) => new Response('{"choices":[{"message":{"content":"{}"}}]}'))
    vi.stubGlobal('fetch', holen)
    await frageMistral('System', [], { key: 'x', modell: MODELLE.medium.id })
    expect(JSON.parse(String(holen.mock.calls[0][1].body))).toEqual(baueAnfrage(MODELLE.medium, 'System', []))
  })

  it('lässt die Temperatur nur bei Nano weg', () => {
    expect(baueAnfrage(MODELLE.nano, 'S', [])).not.toHaveProperty('temperature')
    expect(baueAnfrage(MODELLE.large, 'S', [])).toMatchObject({ temperature: 0.1, reasoning_effort: 'low' })
  })

  it('liest Text und Denkteile', () => {
    expect(leseAntwort({ choices: [{ finish_reason: 'stop', message: { content: '{"a":1}' } }] })).toEqual({
      text: '{"a":1}', gedacht: false, abgeschnitten: false, verbrauch: null,
    })
    const denkend = leseAntwort({
      choices: [{ finish_reason: 'length', message: { content: [{ type: 'thinking', thinking: [{ type: 'text', text: 'hm' }] }, { type: 'text', text: '{}' }] } }],
      usage: { prompt_tokens: 100, completion_tokens: 20, prompt_tokens_details: { cached_tokens: 64 } },
    })
    expect(denkend).toEqual({ text: '{}', gedacht: true, abgeschnitten: true, verbrauch: { eingabe: 100, cache: 64, ausgabe: 20 } })
  })

  it('rechnet Kosten mit und ohne Cache', () => {
    const v = { eingabe: 1_000_000, cache: 500_000, ausgabe: 1_000_000 }
    expect(kosten(MODELLE.large, v)).toBeCloseTo(0.35 + 0.035 + 2.1)
    expect(kosten(MODELLE.large, v, false)).toBeCloseTo(2.8)
    expect(hoechstkosten(MODELLE.medium, 30_000)).toBeCloseTo(0.0225 + 0.00525)
  })

  it('wertet je Modell aus; fehlerhafte Läufe zählen als falsch, aber nicht bei Zeit und Kosten', () => {
    const laeufe: Lauf[] = [
      { fall: 'a', modell: 'medium', aufrufe: [aufruf(1000), aufruf(1000)], urteil: urteil(true) },
      { fall: 'b', modell: 'medium', aufrufe: [aufruf(4000)], urteil: urteil(false) },
      { fall: 'a', modell: 'nano', aufrufe: [aufruf(60_000, { verbrauch: null, fehler: 'Zeit' })] },
      { fall: 'b', modell: 'nano', aufrufe: [aufruf(500)], urteil: urteil(true) },
    ]
    expect(werteAus('medium', laeufe)).toMatchObject({ faelle: 2, ok: 1, fehler: 0, zeitMedian: 3000, zeitMax: 4000 })
    expect(werteAus('nano', laeufe)).toMatchObject({ faelle: 2, ok: 1, fehler: 1, zuLangsam: 1, zeitMedian: 500 })
    expect(unterschiede('medium', 'nano', laeufe)).toEqual({ nurA: ['a'], nurB: ['b'] })
    expect(median([])).toBeNull()
  })
})
