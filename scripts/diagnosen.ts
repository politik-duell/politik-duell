// Diagnosen je Ursache aus docs/perspektiven-ursachen.md für Phase A: nur die Tabellen eines Themas mit der Spalte
// „Diagnose …“, ohne Parteinamen. Das übrige Dokument nennt Programmstellen und ist in Phase A gesperrt.
import { ohneParteinamen } from './entwurf.ts'

export function diagnosenTabellen(markdown: string, themaId: number, parteien: { name: string; kurzname?: string }[] = []): string[] {
  const zeilen = markdown.split('\n')
  const start = zeilen.findIndex((z) => /^#{2,3} /.test(z) && z.includes(`(${themaId})`))
  if (start < 0) return []
  const tiefe = zeilen[start].match(/^#+/)![0].length
  const ende = zeilen.findIndex((z, i) => i > start && /^#{2,3} /.test(z) && z.match(/^#+/)![0].length <= tiefe)
  const tabellen: string[][] = []
  let offen: string[] | null = null
  for (const z of zeilen.slice(start + 1, ende < 0 ? undefined : ende)) {
    if (!z.startsWith('|')) offen = null
    else if (offen) offen.push(z)
    else tabellen.push((offen = [z]))
  }
  const namen = parteien.flatMap((p) => [p.name, p.kurzname ?? '']).filter(Boolean)
  return tabellen.filter((t) => t[0].includes('Diagnose')).map((t) => ohneParteinamen(t.join('\n'), namen))
}
