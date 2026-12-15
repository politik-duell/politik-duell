import type { Nebenwirkung, Partei } from '../data/types'
import type { ParteiAuswahl } from './auswahl'
import type { ParteiErgebnis } from './bewertung'

/** Was die Lösungswege beider Parteien für die Spielenden selbst heißen – für alle Parteien gleich, ohne Punkte. */
export interface FuerEuch {
  /** Belegte Folgen für die Verteilung (wer gewinnt, wer verliert) aus `nebenwirkungen`. */
  verteilung: { partei: Partei; hinweis: Nebenwirkung }[]
}

/**
 * „Was heißt das für euch?“ (docs/plan-duell-regeln.md, Abschnitt 4): belegte Verteilungsfolgen der gezählten
 * Maßnahmen beider Parteien, je Partei ohne Doppelungen. Ändert keine Punkte. Rollen sind vorerst ausgesetzt
 * (docs/methode.md).
 */
export function fuerEuch(ergebnisse: ParteiErgebnis[]): FuerEuch {
  const gesehen = new Set<string>()
  const verteilung = ergebnisse.flatMap((e) =>
    e.treffer.flatMap((t) =>
      (t.massnahme.nebenwirkungen ?? []).flatMap((hinweis) => {
        const schluessel = `${e.partei.id}|${hinweis.text}`
        if (hinweis.bereich !== 'verteilung' || gesehen.has(schluessel)) return []
        gesehen.add(schluessel)
        return [{ partei: e.partei, hinweis }]
      }),
    ),
  )
  return { verteilung }
}

/** Belegte Verteilungsfolgen aus der fairen Auswahl (`ParteiAuswahl[]`), je Partei ohne Doppelungen. */
export function fuerEuchAusAuswahl(seiten: readonly ParteiAuswahl[]): FuerEuch {
  const gesehen = new Set<string>()
  const verteilung: { partei: Partei; hinweis: Nebenwirkung }[] = []
  for (const seite of seiten) {
    for (const weg of seite.wege) {
      const nebenwirkungen = [
        ...(weg.einordnung.nebenwirkungen ?? []),
        ...weg.beitraege.flatMap((b) => b.massnahmen.flatMap((m) => m.nebenwirkungen ?? [])),
      ]
      for (const hinweis of nebenwirkungen) {
        const schluessel = `${seite.partei.id}|${hinweis.text}`
        if (hinweis.bereich !== 'verteilung' || gesehen.has(schluessel)) continue
        gesehen.add(schluessel)
        verteilung.push({ partei: seite.partei, hinweis })
      }
    }
  }
  return { verteilung }
}
