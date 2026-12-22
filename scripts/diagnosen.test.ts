import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { diagnosenTabellen } from './diagnosen'
import { alltagLuecken } from './entwurf'
import { pruefeDatenordner } from './katalog-laden'

const { katalog } = pruefeDatenordner()

describe('Phase A: Diagnosen und Alltagssätze', () => {
  it('gibt nur die Diagnosetabelle des Themas aus, ohne Parteinamen und Programmstellen', () => {
    const md = '## A (1)\n| Ursache | Diagnose aus der Debatte |\n| --- | --- |\n| 101 | zu wenig Plätze (eher SPD) |\n\nErgebnis: SPD S. 4\n\n| Partei | Punkte |\n| --- | --- |\n| SPD | 3 |\n\n## B (2)\n| Ursache | Diagnose |\n| --- | --- |\n| 201 | x |\n'
    const t = diagnosenTabellen(md, 1, katalog.parteien)
    expect(t).toHaveLength(1)
    expect(t[0]).toContain('zu wenig Plätze')
    expect(t[0]).not.toMatch(/SPD|201/)
    expect(diagnosenTabellen(md, 3)).toEqual([])
  })

  it('findet zu jedem Thema des Katalogs Diagnosen ohne Parteinamen', () => {
    const md = readFileSync(new URL('../docs/perspektiven-ursachen.md', import.meta.url), 'utf8')
    for (const t of katalog.themen) {
      const text = diagnosenTabellen(md, t.id, katalog.parteien).join('\n')
      expect(text, t.name).toMatch(/Diagnose/)
      expect(text, t.name).not.toMatch(/\b(SPD|AfD|CDU|CSU|FDP|BSW)\b/)
    }
  })

  it('verlangt Alltagssätze nur in Themen, die noch nicht erfasst sind', () => {
    expect(alltagLuecken(katalog)).toEqual([])
    const [u] = katalog.ursachen
    const ohne = { ...katalog, ursachen: [{ ...u, alltag: undefined }] }
    expect(alltagLuecken(ohne)).toEqual([])
    expect(alltagLuecken({ ...ohne, abdeckung: [] })).toHaveLength(1)
  })
})
