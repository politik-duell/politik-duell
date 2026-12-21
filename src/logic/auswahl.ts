import type {
  AbdeckungEintrag,
  Ebene,
  Evidenz,
  InstrumentEintrag,
  Landesprogramm,
  Massnahme,
  Nebenwirkung,
  Partei,
  Ursache,
} from '../data/types'
import { findeAbdeckung, massnahmenPunkte, programmFuer, type Ebenen, type GenutztesProgramm } from './bewertung'

// ---------------------------------------------------------------------------
// Auswahl der Lösungswege (#164).
//
// Nutzt die vorhandene Bündelung über `instrument_id` im Katalog und erhält
// Einzelmaßnahmen mit eigener Bewertung. Die Reihenfolge folgt den Punkten
// (Wirksamkeit × Umsetzbarkeit je bestätigter Ursache, wie in bewertung.ts);
// erst bei gleichen Punkten und gleicher Ursachenzahl entscheidet ein fairer Zufall.
// ---------------------------------------------------------------------------

/** Ausschnitt aus `Daten`, der für die Auswahl benötigt wird (passt direkt zu `Daten`). */
export interface AuswahlDaten {
  parteien: Partei[]
  ursachen: Pick<Ursache, 'id' | 'thema_id' | 'ebene'>[]
  massnahmen: Massnahme[]
  abdeckung: AbdeckungEintrag[]
  landesprogramme: Landesprogramm[]
  instrumente: InstrumentEintrag[]
}

/** Fachliches Anliegen nach Bestätigung durch die Spielenden. */
export interface AuswahlAnfrage {
  themaId: number
  /** Bestätigte Ursachen-IDs zum Thema. */
  ursachenIds: number[]
  /** Gewähltes Bundesland (Kürzel wie „BE“) oder null (dann zählen überall die Bundesprogramme). */
  land: string | null
  /** Optional: Auswahl auf bestimmte Parteien eingrenzen (fehlend = alle, leere Liste = keine). */
  parteiIds?: readonly number[]
}

export interface ParteiAuswahlAnfrage {
  parteiId: number
  themaId: number
  ursachenIds: number[]
  land: string | null
}

export interface ParteienDuellAnfrage {
  parteiIds: readonly [number, number]
  themaId: number
  ursachenIds: number[]
  /** Bundesland für die Runde (oder getrennt je Seite, falls abweichend). */
  land: string | null | readonly [string | null, string | null]
}

export interface AuswahlOptionen {
  /** Injizierbarer Zufallsgenerator im Bereich [0, 1) für den Tie-Breaker bei Gleichstand. */
  zufall?: () => number
  /** Deterministischer Seed für den Tie-Breaker (wird ignoriert, wenn `zufall` direkt übergeben wird). */
  seed?: number | string
  /**
   * Keine zufällige Mischung bei Gleichstand, sondern feste kanonische Katalog-Reihenfolge (nach ID).
   * Gedacht für wertungsfreie Übersichten wie „Weitere Lösungswege / Andere Parteien“.
   */
  festeReihenfolge?: boolean
}

/** Beitrag einer einzelnen Partei zu einem Lösungsweg – Beschreibung und Belege bleiben unverändert erhalten. */
export interface ParteiBeitrag {
  partei: Partei
  /** Passende Maßnahmen dieser Partei zu diesem Weg (aufsteigend nach Maßnahmen-ID). */
  massnahmen: Massnahme[]
  /** Bestätigte Ursachen, die diese Partei mit diesem Weg (auf der zuständigen Ebene) abdeckt. */
  ursachen_ids: number[]
}

/** Parteineutrale fachliche Einordnung eines Lösungswegs (für aufklappbare Details & Blind-Duell). */
export interface WegEinordnung {
  wirksamkeit: Massnahme['wirksamkeit'] | null
  umsetzbarkeit: Massnahme['umsetzbarkeit'] | null
  begruendung: string | null
  evidenz: Evidenz | null
  beleg_studie_url: string | null
  nebenwirkungen: Nebenwirkung[] | null
  /** true, wenn alle enthaltenen Maßnahmen menschlich geprüft sind (und kein KI-Entwurf vorliegt). */
  geprueft: boolean
  ki_entwurf: boolean
  nicht_blind: boolean
}

/**
 * Ein wählbarer Lösungsweg: entweder ein über `instrument_id` gebündelter gemeinsamer Weg
 * mehrerer Programme oder eine eigenständige Einzelmaßnahme ohne Instrument.
 */
export interface Loesungsweg {
  /** Stabiler Schlüssel: `i<instrument_id>` oder `m<massnahme_id>`. */
  schluessel: string
  /** ID des Instruments bzw. der Einzelmaßnahme (beide teilen sich einen Nummernkreis). */
  id: number
  art: 'instrument' | 'einzelmassnahme'
  thema_id: number
  ebene: Ebene
  /** Kürzel des Landes bei Landesmaßnahmen, sonst null. */
  land: string | null
  /** Neutrale Kurzbezeichnung (`instrument.name` bzw. `massnahme.beschreibung`). */
  titel: string
  /** Bestätigte Ursachen, die dieser Weg abdeckt (Vereinigung über alle enthaltenen Beiträge). */
  ursachen_ids: number[]
  /** Anzahl der abgedeckten bestätigten Ursachen (zweites Sortierkriterium nach den Punkten). */
  abdeckung_anzahl: number
  /** Punkte der besten Maßnahme dieses Wegs: Wirksamkeit × Umsetzbarkeit, 0–9 (wie `massnahmenPunkte`). */
  punkte: number
  /** Gezählte Wirksamkeit der besten Maßnahme (0–3; bei gemischter oder offener Evidenz höchstens 2). */
  wirksamkeitGezaehlt: number
  /** Punkte je abgedeckter Ursache (beste Maßnahme des Wegs zu dieser Ursache). */
  punkteJeUrsache: Record<number, number>
  /** Summe über die abgedeckten Ursachen – erstes Sortierkriterium und Wertung im Blind-Duell. */
  punkteSumme: number
  /** Parteispezifische Beiträge in fester Partei-ID-Reihenfolge (im Blind-Duell erst nach Auflösung zeigen). */
  beitraege: ParteiBeitrag[]
  /** Zugehöriges Instrument aus dem Katalog, falls `art === 'instrument'`. */
  instrument?: InstrumentEintrag
  /** Parteineutrale Einordnung zum Weg (Werte der besten Maßnahme des Wegs). */
  einordnung: WegEinordnung
}

/** Transparente Angabe, warum für bestimmte bestätigte Ursachen kein Programm gewertet werden konnte. */
export interface FehlendeAbdeckung {
  grund: 'nicht_erfasst' | 'kein_landesprogramm'
  land: string | null
  /** Bestätigte Ursachen, für die diese Abdeckung fehlt. */
  ursachen_ids: number[]
  begruendung?: string
}

export type AbdeckungStatus = 'vollstaendig' | 'teilweise' | 'nicht_erfasst' | 'kein_landesprogramm'

/** Ergebnis der fairen Auswahl für eine einzelne Partei (Parteien-Duell). */
export interface ParteiAuswahl {
  partei: Partei
  abdeckungStatus: AbdeckungStatus
  /** Genutzte, für die jeweiligen Ursachen erfasste Programme. */
  programme: GenutztesProgramm[]
  /** Fehlende Programme bzw. nicht durchsuchte Ursachen (leer bei `vollstaendig`). */
  fehlend: FehlendeAbdeckung[]
  /** Erster passender Lösungsweg nach der fairen Auswahlregel (null, wenn keiner passt). */
  hauptweg: Loesungsweg | null
  /** Alle weiteren passenden Lösungswege derselben Partei („Weitere passende Vorschläge“). */
  weitereWege: Loesungsweg[]
  /** Alle passenden Lösungswege in Auswahlreihenfolge (`hauptweg ? [hauptweg, ...weitereWege] : []`). */
  wege: Loesungsweg[]
  /** true, wenn alle genutzten Programme ausdrücklich `art: 'keine'` melden (nichts zum Thema). */
  keineMassnahmeZumThema: boolean
  ki_entwurf: boolean
  nicht_blind: boolean
}

/** Ergebnis der fairen Auswahl für ein Parteien-Duell mit zwei gewählten Parteien. */
export interface ParteienDuellAuswahl {
  seiten: [ParteiAuswahl, ParteiAuswahl]
  /**
   * Gemeinsame Wege (`instrument`), die beide gewählten Parteien für die bestätigten Ursachen vorschlagen –
   * jeweils mit beiden parteispezifischen Beiträgen (Beschreibungen und Belege bleiben erhalten).
   */
  gemeinsameWege: Loesungsweg[]
  /**
   * Passende Lösungswege aller übrigen Parteien, nach Punkten sortiert (bei Gleichstand feste Katalogreihenfolge),
   * für das Aufklapp-Feld „Weitere Lösungswege / Andere Parteien“.
   */
  weitereParteienWege: Loesungsweg[]
}

/** Ergebnis der fairen Auswahl für ein Blind-Duell über den gesamten Parteienkatalog. */
export interface BlindDuellAuswahl {
  /**
   * Bis zu zwei unterschiedliche Lösungswege (`[Weg A, Weg B]`). Gibt es insgesamt nur einen passenden Weg,
   * enthält die Liste genau diesen einen Weg (ohne künstlichen Gegensatz); gibt es keinen, ist sie leer.
   */
  duellWege: Loesungsweg[]
  /** Alle übrigen passenden Lösungswege aus dem Katalog („Weitere passende Vorschläge“). */
  weitereWege: Loesungsweg[]
  /** Alle passenden Lösungswege in der gezogenen Reihenfolge (`[...duellWege, ...weitereWege]`). */
  alleWege: Loesungsweg[]
  /** Parteien, für die mindestens eine benötigte Programm-Abdeckung fehlt. */
  unvollstaendigeParteien: { partei: Partei; fehlend: FehlendeAbdeckung[] }[]
}

/** FNV-1a (32-Bit) zum deterministischen Hashen beliebiger String-Seeds. */
function hashText(text: string): number {
  let h = 0x811c9dc5
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return h >>> 0
}

/**
 * Erzeugt einen deterministischen Zufallsgenerator (Mulberry32) im Bereich [0, 1).
 * Gleicher Seed liefert immer dieselbe Folge – für 100 % reproduzierbare Unit-Tests und faire Duell-Seeds.
 */
export function erzeugeZufall(seed: number | string): () => number {
  let zustand = typeof seed === 'number' && Number.isInteger(seed) ? seed >>> 0 : hashText(String(seed))
  return () => {
    zustand = (zustand + 0x6d2b79f5) >>> 0
    let t = Math.imul(zustand ^ (zustand >>> 15), 1 | zustand)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function loeseZufall(optionen?: AuswahlOptionen): () => number {
  if (optionen?.zufall) return optionen.zufall
  if (optionen?.seed !== undefined) return erzeugeZufall(optionen.seed)
  return Math.random
}

/** Fisher-Yates-Mischung auf einer Kopie – jede Permutation ist bei fairem `zufall` gleich wahrscheinlich. */
function mische<T>(liste: readonly T[], zufall: () => number): T[] {
  const kopie = [...liste]
  for (let i = kopie.length - 1; i > 0; i--) {
    const wert = zufall()
    // Begrenzen auf [0, i], falls ein injizierter Test-Generator exakt 1 oder < 0 liefert.
    const j = Math.min(i, Math.max(0, Math.floor(wert * (i + 1))))
    const tmp = kopie[i]
    kopie[i] = kopie[j]
    kopie[j] = tmp
  }
  return kopie
}

interface ParteiAbdeckungPruefung {
  status: AbdeckungStatus
  programme: GenutztesProgramm[]
  fehlend: FehlendeAbdeckung[]
  /** Je Ebene (`null` = Bund, sonst Landeskürzel) die bestätigten Ursachen, für die das Programm erfasst ist. */
  erfassteUrsachenJeLand: Map<string | null, Set<number>>
}

/** Bereinigt Ursachen-IDs: eindeutig, in Eingabereihenfolge, nur bekannte Ursachen des Themas. */
function normalisiereUrsachen(daten: AuswahlDaten, themaId: number, ursachenIds: readonly number[]): number[] {
  const nachId = new Map(daten.ursachen.map((u) => [u.id, u]))
  const gesehen = new Set<number>()
  const ergebnis: number[] = []
  for (const id of ursachenIds) {
    if (gesehen.has(id)) continue
    const u = nachId.get(id)
    if (u?.thema_id !== themaId) continue
    gesehen.add(id)
    ergebnis.push(id)
  }
  return ergebnis
}

/** Prüft für eine Partei, welche benötigten Programme (Bund / gewähltes Land) für die bestätigten Ursachen erfasst sind. */
function pruefeParteiAbdeckung(
  daten: AuswahlDaten,
  partei: Partei,
  themaId: number,
  ursachenIds: readonly number[],
  land: string | null,
): ParteiAbdeckungPruefung {
  const ebenen: Ebenen = { land, ursachen: daten.ursachen, landesprogramme: daten.landesprogramme }
  const ursachenJeLand = new Map<string | null, number[]>()
  if (ursachenIds.length === 0) {
    ursachenJeLand.set(null, [])
  } else {
    for (const id of ursachenIds) {
      const zielLand = programmFuer(id, ebenen)
      const gruppe = ursachenJeLand.get(zielLand)
      if (gruppe) gruppe.push(id)
      else ursachenJeLand.set(zielLand, [id])
    }
  }

  const programme: GenutztesProgramm[] = []
  const fehlend: FehlendeAbdeckung[] = []
  const erfassteUrsachenJeLand = new Map<string | null, Set<number>>()

  for (const [zielLand, gruppeIds] of ursachenJeLand) {
    let url = partei.programm_url
    let stand = partei.programm_stand
    if (zielLand !== null) {
      const lp = daten.landesprogramme.find((p) => p.partei_id === partei.id && p.land === zielLand)
      if (!lp) {
        fehlend.push({ grund: 'nicht_erfasst', land: zielLand, ursachen_ids: gruppeIds })
        continue
      }
      if (!lp.url || !lp.stand) {
        fehlend.push({
          grund: 'kein_landesprogramm',
          land: zielLand,
          ursachen_ids: gruppeIds,
          ...(lp.kein_programm ? { begruendung: lp.kein_programm } : {}),
        })
        continue
      }
      url = lp.url
      stand = lp.stand
    }

    const a = findeAbdeckung(daten.abdeckung, partei.id, themaId, zielLand)
    if (!a) {
      fehlend.push({ grund: 'nicht_erfasst', land: zielLand, ursachen_ids: gruppeIds })
      continue
    }

    if (a.durchsucht_fuer) {
      const durchsucht = new Set(a.durchsucht_fuer)
      const erfasst = gruppeIds.filter((id) => durchsucht.has(id))
      const offen = gruppeIds.filter((id) => !durchsucht.has(id))
      if (offen.length > 0) {
        fehlend.push({ grund: 'nicht_erfasst', land: zielLand, ursachen_ids: offen })
      }
      if (erfasst.length > 0 || gruppeIds.length === 0) {
        programme.push({ land: zielLand, url, stand, abdeckung: a })
        erfassteUrsachenJeLand.set(zielLand, new Set(erfasst))
      }
    } else {
      programme.push({ land: zielLand, url, stand, abdeckung: a })
      erfassteUrsachenJeLand.set(zielLand, new Set(gruppeIds))
    }
  }

  let status: AbdeckungStatus
  if (fehlend.length === 0) {
    status = 'vollstaendig'
  } else if (programme.length > 0) {
    status = 'teilweise'
  } else if (fehlend.every((f) => f.grund === 'kein_landesprogramm')) {
    status = 'kein_landesprogramm'
  } else {
    status = 'nicht_erfasst'
  }

  return { status, programme, fehlend, erfassteUrsachenJeLand }
}

/** Baut alle passenden Lösungswege (gebündelt über `instrument_id`, Einzelmaßnahmen separat), noch unsortiert. */
function sammleLoesungswege(
  daten: AuswahlDaten,
  themaId: number,
  ursachenIds: readonly number[],
  parteien: readonly Partei[],
  pruefungen: ReadonlyMap<number, ParteiAbdeckungPruefung>,
): Loesungsweg[] {
  if (ursachenIds.length === 0) return []

  const ursachenRang = new Map(ursachenIds.map((id, i) => [id, i]))
  const parteiNachId = new Map(parteien.map((p) => [p.id, p]))
  const instrumentNachId = new Map(daten.instrumente.map((i) => [i.id, i]))

  interface RohWeg {
    schluessel: string
    id: number
    art: 'instrument' | 'einzelmassnahme'
    land: string | null
    /** Je Partei die passenden Maßnahmen samt abgedeckten Ursachen. */
    jePartei: Map<number, { massnahmen: Massnahme[]; ursachen: Set<number> }>
  }

  const wege = new Map<string, RohWeg>()

  for (const m of daten.massnahmen) {
    if (m.thema_id !== themaId || !parteiNachId.has(m.partei_id)) continue
    const pruefung = pruefungen.get(m.partei_id)
    if (!pruefung) continue

    const mLand = m.land ?? null
    const erlaubteUrsachen = pruefung.erfassteUrsachenJeLand.get(mLand)
    if (!erlaubteUrsachen || erlaubteUrsachen.size === 0) continue

    const trefferUrsachen = m.ursachen_ids.filter((id) => erlaubteUrsachen.has(id))
    if (trefferUrsachen.length === 0) continue

    const istInstrument = m.instrument_id != null
    const id = istInstrument ? m.instrument_id! : m.id
    const schluessel = istInstrument ? `i${id}` : `m${id}`

    let weg = wege.get(schluessel)
    if (!weg) {
      weg = { schluessel, id, art: istInstrument ? 'instrument' : 'einzelmassnahme', land: mLand, jePartei: new Map() }
      wege.set(schluessel, weg)
    }

    let beitrag = weg.jePartei.get(m.partei_id)
    if (!beitrag) {
      beitrag = { massnahmen: [], ursachen: new Set() }
      weg.jePartei.set(m.partei_id, beitrag)
    }
    beitrag.massnahmen.push(m)
    for (const uId of trefferUrsachen) beitrag.ursachen.add(uId)
  }

  const sortiereUrsachen = (ids: Iterable<number>) => [...ids].sort((a, b) => (ursachenRang.get(a) ?? 0) - (ursachenRang.get(b) ?? 0))

  const ergebnis: Loesungsweg[] = []
  for (const weg of wege.values()) {
    const beitraege: ParteiBeitrag[] = [...weg.jePartei.entries()]
      .sort(([a], [b]) => a - b)
      .map(([parteiId, b]) => ({
        partei: parteiNachId.get(parteiId)!,
        massnahmen: [...b.massnahmen].sort((a, b) => a.id - b.id),
        ursachen_ids: sortiereUrsachen(b.ursachen),
      }))

    const alleMassnahmen = beitraege.flatMap((b) => b.massnahmen)
    // Einordnung und Punkte kommen von der besten Maßnahme des Wegs (bei Gleichstand die kleinste ID).
    const erste = [...alleMassnahmen].sort(
      (a, b) => massnahmenPunkte(b, null).punkte - massnahmenPunkte(a, null).punkte || a.id - b.id,
    )[0]
    const instrument = weg.art === 'instrument' ? instrumentNachId.get(weg.id) : undefined
    const gesamtUrsachen = sortiereUrsachen(new Set(beitraege.flatMap((b) => b.ursachen_ids)))
    const punkteJeUrsache: Record<number, number> = {}
    for (const uId of gesamtUrsachen) {
      punkteJeUrsache[uId] = Math.max(
        0,
        ...alleMassnahmen.filter((m) => m.ursachen_ids.includes(uId)).map((m) => massnahmenPunkte(m, null).punkte),
      )
    }
    const punkteSumme = gesamtUrsachen.reduce((summe, uId) => summe + punkteJeUrsache[uId], 0)

    const ki_entwurf = Boolean(instrument?.ki_entwurf) || alleMassnahmen.some((m) => Boolean(m.ki_entwurf))
    const nicht_blind =
      (Boolean(instrument?.ki_entwurf) && instrument?.entwurf_herkunft !== 'blind') ||
      alleMassnahmen.some((m) => Boolean(m.ki_entwurf) && m.entwurf_herkunft !== 'blind')
    const geprueft = !ki_entwurf && alleMassnahmen.length > 0 && alleMassnahmen.every((m) => Boolean(m.geprueft))
    const istStufe = (v: unknown): v is Massnahme['wirksamkeit'] => v === 0 || v === 1 || v === 2 || v === 3
    const rohBegruendung = instrument?.begruendung ?? erste.begruendung

    ergebnis.push({
      schluessel: weg.schluessel,
      id: weg.id,
      art: weg.art,
      thema_id: themaId,
      ebene: weg.land !== null ? 'land' : 'bund',
      land: weg.land,
      titel: instrument?.name ?? erste.beschreibung,
      ursachen_ids: gesamtUrsachen,
      abdeckung_anzahl: gesamtUrsachen.length,
      punkte: massnahmenPunkte(erste, null).punkte,
      wirksamkeitGezaehlt: massnahmenPunkte(erste, null).wirksamkeit,
      punkteJeUrsache,
      punkteSumme,
      beitraege,
      ...(instrument ? { instrument } : {}),
      einordnung: {
        wirksamkeit: istStufe(erste.wirksamkeit) ? erste.wirksamkeit : null,
        umsetzbarkeit: istStufe(erste.umsetzbarkeit) ? erste.umsetzbarkeit : null,
        begruendung: rohBegruendung?.trim() ? rohBegruendung.trim() : null,
        evidenz: instrument?.evidenz ?? erste.evidenz ?? null,
        beleg_studie_url: instrument?.beleg_studie_url ?? erste.beleg_studie_url ?? null,
        nebenwirkungen: instrument?.nebenwirkungen ?? erste.nebenwirkungen ?? null,
        geprueft,
        ki_entwurf,
        nicht_blind,
      },
    })
  }

  return ergebnis
}

/**
 * Sortiert Lösungswege nach Punkten:
 * 1. Absteigend nach Punktesumme über die bestätigten Ursachen (`punkteSumme`).
 * 2. Dann nach Anzahl abgedeckter bestätigter Ursachen (`abdeckung_anzahl`).
 * 3. Bei Gleichstand in beidem: faire Zufallsmischung per Fisher-Yates (oder feste ID-Reihenfolge bei `festeReihenfolge`).
 * Vor dem Mischen wird kanonisch nach ID sortiert, damit die Eingangsreihenfolge aus DB/JSON keinen Einfluss hat.
 */
function sortiereLoesungswege(wege: readonly Loesungsweg[], optionen?: AuswahlOptionen): Loesungsweg[] {
  const kanonisch = [...wege].sort((a, b) => a.id - b.id || a.schluessel.localeCompare(b.schluessel))
  const stufe = (w: Loesungsweg) => `${w.punkteSumme}|${w.abdeckung_anzahl}`
  const gruppen = new Map<string, Loesungsweg[]>()
  for (const w of kanonisch) {
    const liste = gruppen.get(stufe(w))
    if (liste) liste.push(w)
    else gruppen.set(stufe(w), [w])
  }

  const stufen = [...gruppen.keys()].sort((a, b) => {
    const [pa, ua] = a.split('|').map(Number)
    const [pb, ub] = b.split('|').map(Number)
    return pb - pa || ub - ua
  })
  if (optionen?.festeReihenfolge) {
    return stufen.flatMap((k) => gruppen.get(k)!)
  }

  const zufall = loeseZufall(optionen)
  return stufen.flatMap((k) => {
    const gruppe = gruppen.get(k)!
    return gruppe.length > 1 ? mische(gruppe, zufall) : gruppe
  })
}

/**
 * Kernfunktion der Auswahlregel: filtert nach Thema, bestätigten Ursachen, Zuständigkeitsebene
 * und erfasster Abdeckung, bündelt gleiche Wege über `instrument` und sortiert nach Punkten, Ursachen-Abdeckung
 * und fairem Tie-Breaker.
 */
export function passendeLoesungswege(
  daten: AuswahlDaten,
  anfrage: AuswahlAnfrage,
  optionen?: AuswahlOptionen,
): Loesungsweg[] {
  const ursachenIds = normalisiereUrsachen(daten, anfrage.themaId, anfrage.ursachenIds)
  if (ursachenIds.length === 0) return []

  const erlaubteParteien = anfrage.parteiIds ? new Set(anfrage.parteiIds) : null
  const parteien = daten.parteien
    .filter((p) => !erlaubteParteien || erlaubteParteien.has(p.id))
    .sort((a, b) => a.id - b.id)

  const pruefungen = new Map<number, ParteiAbdeckungPruefung>()
  for (const p of parteien) {
    pruefungen.set(p.id, pruefeParteiAbdeckung(daten, p, anfrage.themaId, ursachenIds, anfrage.land))
  }

  const wege = sammleLoesungswege(daten, anfrage.themaId, ursachenIds, parteien, pruefungen)
  return sortiereLoesungswege(wege, optionen)
}

/**
 * Faire Auswahl der Lösungswege für eine einzelne Partei (Parteien-Duell):
 * liefert Hauptweg, alle weiteren passenden Wege sowie den transparenten Abdeckungsstatus.
 */
export function waehleFuerPartei(
  daten: AuswahlDaten,
  anfrage: ParteiAuswahlAnfrage,
  optionen?: AuswahlOptionen,
): ParteiAuswahl {
  const partei = daten.parteien.find((p) => p.id === anfrage.parteiId)
  if (!partei) {
    throw new Error(`Unbekannte Partei-ID ${anfrage.parteiId}`)
  }

  const ursachenIds = normalisiereUrsachen(daten, anfrage.themaId, anfrage.ursachenIds)
  const pruefung = pruefeParteiAbdeckung(daten, partei, anfrage.themaId, ursachenIds, anfrage.land)
  const pruefungen = new Map<number, ParteiAbdeckungPruefung>([[partei.id, pruefung]])
  const wege = sortiereLoesungswege(
    sammleLoesungswege(daten, anfrage.themaId, ursachenIds, [partei], pruefungen),
    optionen,
  )

  const keineMassnahmeZumThema =
    pruefung.programme.length > 0 && pruefung.programme.every((p) => p.abdeckung.art === 'keine')
  const ki_entwurf =
    pruefung.programme.some((p) => Boolean(p.abdeckung.ki_entwurf)) || wege.some((w) => w.einordnung.ki_entwurf)
  const nicht_blind = wege.some((w) => w.einordnung.nicht_blind)

  return {
    partei,
    abdeckungStatus: pruefung.status,
    programme: pruefung.programme,
    fehlend: pruefung.fehlend,
    hauptweg: wege[0] ?? null,
    weitereWege: wege.slice(1),
    wege,
    keineMassnahmeZumThema,
    ki_entwurf,
    nicht_blind,
  }
}

/**
 * Faire Auswahl für ein Parteien-Duell zwischen zwei gewählten Parteien:
 * - Jede Seite erhält ihren Hauptweg (der Weg mit den meisten Punkten) + „Weitere passende Vorschläge“.
 * - Gemeinsame Wege (`instrument`) beider Parteien werden gebündelt sichtbar gemacht (inkl. beider Belege).
 * - Passende Wege der übrigen Parteien stehen nach Punkten sortiert unter `weitereParteienWege` bereit.
 */
export function waehleParteienDuell(
  daten: AuswahlDaten,
  anfrage: ParteienDuellAnfrage,
  optionen?: AuswahlOptionen,
): ParteienDuellAuswahl {
  const [parteiAId, parteiBId] = anfrage.parteiIds
  const [landA, landB]: [string | null, string | null] = Array.isArray(anfrage.land)
    ? [anfrage.land[0], anfrage.land[1]]
    : [anfrage.land, anfrage.land]

  // Ein gemeinsamer RNG-Strom für das gesamte Duell, damit ein einziger Seed reproduzierbar wirkt.
  const seitenOptionen: AuswahlOptionen = optionen?.festeReihenfolge
    ? { festeReihenfolge: true }
    : { zufall: loeseZufall(optionen) }

  const seiteA = waehleFuerPartei(
    daten,
    { parteiId: parteiAId, themaId: anfrage.themaId, ursachenIds: anfrage.ursachenIds, land: landA },
    seitenOptionen,
  )
  const seiteB = waehleFuerPartei(
    daten,
    { parteiId: parteiBId, themaId: anfrage.themaId, ursachenIds: anfrage.ursachenIds, land: landB },
    seitenOptionen,
  )

  // Gemeinsame Instrumente beider Seiten (bei gleichem Bundesland bzw. gleicher Ebene je Weg).
  const gemeinsameLand = landA === landB ? landA : null
  // Bei verschiedenen Ländern sind nur Bundesursachen auf beiden Seiten vergleichbar.
  // Der Überblick über andere Parteien bleibt dann wie bisher auf Bundesprogramme beschränkt.
  const gemeinsameUrsachen = landA === landB
    ? anfrage.ursachenIds
    : anfrage.ursachenIds.filter((id) => daten.ursachen.find((u) => u.id === id)?.ebene !== 'land')
  const duellWegeGebuendelt = passendeLoesungswege(
    daten,
    { themaId: anfrage.themaId, ursachenIds: gemeinsameUrsachen, land: gemeinsameLand, parteiIds: [parteiAId, parteiBId] },
    { festeReihenfolge: true },
  )
  const gemeinsameWege = duellWegeGebuendelt.filter(
    (w) => w.art === 'instrument' && w.beitraege.length >= 2,
  )

  const andereParteiIds = daten.parteien
    .map((p) => p.id)
    .filter((id) => id !== parteiAId && id !== parteiBId)

  const weitereParteienWege = andereParteiIds.length
    ? passendeLoesungswege(
        daten,
        { themaId: anfrage.themaId, ursachenIds: anfrage.ursachenIds, land: gemeinsameLand, parteiIds: andereParteiIds },
        { festeReihenfolge: true },
      )
    : []

  return {
    seiten: [seiteA, seiteB],
    gemeinsameWege,
    weitereParteienWege,
  }
}

/**
 * Faire Auswahl für ein Blind-Duell über den gesamten Parteienkatalog:
 * nimmt die zwei Lösungswege mit den meisten Punkten (`duellWege`) in zufälliger Reihenfolge als Weg A und Weg B – damit
 * die Position nicht verrät, welcher Weg vorne liegt – und stellt alle
 * übrigen passenden Wege unter `weitereWege` bereit. Gemeinsame Wege (`instrument`) bündeln alle Parteien dahinter.
 */
export function waehleBlindDuell(
  daten: AuswahlDaten,
  anfrage: AuswahlAnfrage,
  optionen?: AuswahlOptionen,
): BlindDuellAuswahl {
  const ursachenIds = normalisiereUrsachen(daten, anfrage.themaId, anfrage.ursachenIds)
  const erlaubteParteien = anfrage.parteiIds ? new Set(anfrage.parteiIds) : null
  const parteien = daten.parteien
    .filter((p) => !erlaubteParteien || erlaubteParteien.has(p.id))
    .sort((a, b) => a.id - b.id)

  const pruefungen = new Map<number, ParteiAbdeckungPruefung>()
  const unvollstaendigeParteien: { partei: Partei; fehlend: FehlendeAbdeckung[] }[] = []

  for (const p of parteien) {
    const pruefung = pruefeParteiAbdeckung(daten, p, anfrage.themaId, ursachenIds, anfrage.land)
    pruefungen.set(p.id, pruefung)
    if (pruefung.fehlend.length > 0) {
      unvollstaendigeParteien.push({ partei: p, fehlend: pruefung.fehlend })
    }
  }

  const zufall = optionen?.festeReihenfolge ? null : loeseZufall(optionen)
  const sortiert = sortiereLoesungswege(
    sammleLoesungswege(daten, anfrage.themaId, ursachenIds, parteien, pruefungen),
    zufall ? { zufall } : { festeReihenfolge: true },
  )
  // Die beiden besten Wege; welcher „Weg A“ heißt, entscheidet der Zufall – nicht die Punkte.
  const besteZwei = sortiert.slice(0, 2)
  const duellWege = zufall && besteZwei.length === 2 ? mische(besteZwei, zufall) : besteZwei
  const weitereWege = sortiert.slice(2)

  return {
    duellWege,
    weitereWege,
    alleWege: [...duellWege, ...weitereWege],
    unvollstaendigeParteien,
  }
}
