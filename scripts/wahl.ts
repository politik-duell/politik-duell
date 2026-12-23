// Stand einer Landtagswahl-Erfassung für /wahl-aktualisieren: Was fehlt für ein Land noch, und was ist der nächste
// Block? Alles aus dem Katalog berechnet – kein Merkzettel, der veraltet, und kein Lesen der Themendateien.
import { fehlendeLandesabdeckung, fehlendeLandesprogramme, type Katalog } from '../src/data/katalog.ts'
import { leitfadenLuecken, pruefeLeitfaden, type Erfassung, type Leitfaden } from './entwurf.ts'

export type WahlSchritt = 'programme' | 'sichern' | 'vorbereiten' | 'erfassen' | 'fertig'

export interface WahlStand {
  land: string
  name: string
  wahl: string
  /** Kurznamen der Parteien ohne Programm und ohne „kein_programm“. */
  ohneProgramm: string[]
  /** Parteien, deren Programm keine Prüfsumme hat (npm run programm:sichern). */
  ohnePruefsumme: string[]
  mitProgramm: string[]
  keinProgramm: string[]
  /** Themen mit Landesursachen, für alle Parteien mit Programm erfasst. */
  fertig: number[]
  /** Schon bei einem Teil der Parteien erfasst. */
  teilweise: { thema: number; fehlt: string[] }[]
  /** Noch nicht oder nur teilweise erfasst und bereit: Freigabe und vollständiger Leitfaden. */
  bereit: number[]
  gesperrt: { thema: number; grund: string }[]
  schritt: WahlSchritt
  /** Themen des nächsten Erfassungslaufs. */
  block: number[]
}

export function wahlStand(k: Katalog, landId: string, leitfaden: (themaId: number) => Leitfaden | undefined, blockgroesse = 3): WahlStand {
  const land = k.laender.find((l) => l.id === landId)
  if (!land) throw new Error(`Land „${landId}“ steht nicht unter „laender“ in daten/parteien.json – erst mit Name und Wahltag eintragen`)
  const kurz = (id: number) => k.parteien.find((p) => p.id === id)?.kurzname ?? String(id)
  const programme = k.landesprogramme.filter((l) => l.aktuell && l.land === landId)
  const ohneProgramm = fehlendeLandesprogramme(k, landId).map((p) => p.kurzname)
  const ohnePruefsumme = programme.filter((l) => l.url && !l.sha256).map((l) => kurz(l.partei_id))

  const fertig: number[] = []
  const teilweise: WahlStand['teilweise'] = []
  const bereit: number[] = []
  const gesperrt: WahlStand['gesperrt'] = []
  const mitProgramm = programme.filter((l) => l.url).map((l) => kurz(l.partei_id))
  for (const t of k.themen) {
    const ursachen = k.ursachen.filter((u) => u.thema_id === t.id && u.ebene === 'land').map((u) => u.id)
    if (!ursachen.length) continue
    const fehlt = fehlendeLandesabdeckung(k, landId, t.id).map((p) => p.kurzname)
    if (mitProgramm.length && !fehlt.length) {
      fertig.push(t.id)
      continue
    }
    if (fehlt.length && fehlt.length < mitProgramm.length) teilweise.push({ thema: t.id, fehlt })
    const l = leitfaden(t.id)
    const grund = !t.freigabe ? 'Freigabe fehlt' : !l ? 'Leitfaden fehlt' : [...pruefeLeitfaden(k, l), ...leitfadenLuecken(k, l, ursachen).fehler].length ? 'Leitfaden unvollständig' : ''
    if (grund) gesperrt.push({ thema: t.id, grund })
    else bereit.push(t.id)
  }

  // Erst wenn alle Parteien feststehen, wird erfasst: gleiche Suchbegriffe, gleiches Modell und eine gemeinsame
  // Bewertung ohne Parteinamen für alle. Angefangene Themen gehen vor.
  const angefangen = new Set(teilweise.map((x) => x.thema))
  const reihenfolge = [...bereit.filter((id) => angefangen.has(id)), ...bereit.filter((id) => !angefangen.has(id))]
  const schritt: WahlSchritt = ohneProgramm.length
    ? 'programme'
    : ohnePruefsumme.length
      ? 'sichern'
      : bereit.length
        ? 'erfassen'
        : gesperrt.length
          ? 'vorbereiten'
          : 'fertig'
  return {
    land: land.id,
    name: land.name,
    wahl: land.letzte_wahl,
    ohneProgramm,
    ohnePruefsumme,
    mitProgramm,
    keinProgramm: programme.filter((l) => l.kein_programm).map((l) => kurz(l.partei_id)),
    fertig,
    teilweise,
    bereit,
    gesperrt,
    schritt,
    block: schritt === 'erfassen' ? reihenfolge.slice(0, blockgroesse) : [],
  }
}

const liste = (x: (string | number)[]) => (x.length ? x.join(', ') : 'keine')

export function wahlStandText(s: WahlStand): string {
  const gesamt = s.fertig.length + s.bereit.length + s.gesperrt.length
  const naechster: Record<WahlSchritt, string> = {
    programme: `Programme eintragen: ${liste(s.ohneProgramm)} (Skill, Schritt 1). Erfasst wird erst, wenn alle Parteien feststehen.`,
    sichern: `npm run programm:sichern für: ${liste(s.ohnePruefsumme)} (Skill, Schritt 1)`,
    vorbereiten: `Leitfaden oder Freigabe ergänzen: ${s.gesperrt.map((g) => `${g.thema} (${g.grund})`).join(', ')} (Skill, Schritt 2)`,
    erfassen: `/thema-erfassen ${s.block.join(' ')} --land ${s.land} (Skill, Schritt 4)`,
    fertig: `Alle Landesthemen erfasst – ${s.name} zählt im Spiel. Abschluss (Skill, Schritt 5)`,
  }
  return [
    `${s.name} (${s.land}), Wahl ${s.wahl}`,
    `Programme: ${liste(s.mitProgramm)} · kein Programm: ${liste(s.keinProgramm)} · offen: ${liste(s.ohneProgramm)}`,
    `Landesthemen: ${s.fertig.length} von ${gesamt} erfasst · bereit: ${liste(s.bereit)}`,
    ...(s.gesperrt.length ? [`Gesperrt: ${s.gesperrt.map((g) => `${g.thema} (${g.grund})`).join(', ')}`] : []),
    ...s.teilweise.map((t) => `Teilweise: Thema ${t.thema} – fehlt: ${t.fehlt.join(', ')}`),
    `Nächster Schritt: ${naechster[s.schritt]}`,
  ].join('\n')
}

/**
 * Arbeitsdatei einer Nacherfassung: ein Nachtrag über alle Richtungen des Leitfadens. Schon erfasste Programme werden
 * damit noch einmal nach denselben Begriffen durchsucht; Vorhandenes bleibt, neue Fundstellen kommen dazu.
 */
export function nacherfassung(l: Leitfaden): Pick<Erfassung, 'thema_id' | 'nachtrag' | 'programme'> {
  const richtungen = Object.fromEntries(Object.entries(l.suchbegriffe ?? {}).map(([u, r]) => [u, Object.keys(r)]))
  if (!Object.keys(richtungen).length) throw new Error(`Thema ${l.thema_id}: Leitfaden ohne Suchbegriffe – nichts nachzuerfassen`)
  return { thema_id: l.thema_id, nachtrag: { forderung: `Nacherfassung Leitfaden ${l.stand}`, richtungen }, programme: [] }
}
