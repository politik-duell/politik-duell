import type { AnalyseAntwort, Partei, Seite, Thema } from './data/types'
import {
  waehleBlindDuell,
  waehleParteienDuell,
  type AuswahlDaten,
  type AuswahlOptionen,
  type FehlendeAbdeckung,
  type ParteienDuellAuswahl,
} from './logic/auswahl'

export const RUNDEN_GESAMT = 5

export interface Spieler {
  name: string
  partei: Partei
  /**
   * Bundesland (Kürzel) – bei Ursachen in Länderzuständigkeit zählt dann das Landesprogramm. Wird einmal je Partie
   * gewählt und ist für beide Seiten gleich.
   */
  land: string | null
}

/** Eigene Einschätzung einer Person zu den gegenübergestellten Lösungswegen (ohne Punkte oder Automatik). */
export type EinschaetzungWahl = 'a' | 'b' | 'beide' | 'keiner' | 'unsicher'

/** Unabhängige Einschätzungen von Spieler:in A und Spieler:in B zu einer Runde (jeweils optional). */
export type RundenEinschaetzung = [EinschaetzungWahl | null, EinschaetzungWahl | null]

export interface EinschaetzungOptionen {
  a?: string
  b?: string
}

export interface EinschaetzungOption {
  wert: EinschaetzungWahl
  label: string
}

export interface RundenErgebnis {
  nr: number
  zusammenfassung: string
  /** Was die Person in dieser Runde eingegeben hat (Wortlaut, nur zur Anzeige – nicht im Teilen-Text). */
  eingaben?: string[]
  /** Vorläufige Einschätzung bei ungeprüften Themen (ohne Links). */
  einschaetzung: string | null
  thema: Thema | null
  /** Zugeordnete Ursachen (Reihenfolge der Analyse); leer bei ungeprüften Themen. */
  ursachen_ids?: number[]
  /** Wörter aus der Schilderung, die eine Ursache stützen (nur bei Zuordnung durch die KI, nur zur Anzeige). */
  ursachen_belege?: Record<number, string>
  /** Bestätigte Symptomgruppe: Ihre Ursachen zählen alle, weil die Person nur die Folge nannte. */
  symptom?: number
  /**
   * vollstaendig: beide Parteien haben vollständige Programmdaten zu den bestätigten Ursachen ·
   * unvollstaendig: Thema bekannt, aber für mindestens eine der beiden fehlen Programmdaten (keine Niederlage) ·
   * ungeprueft: Thema unbekannt.
   */
  status: 'vollstaendig' | 'unvollstaendig' | 'ungeprueft'
  /**
   * Die Runde begann mit einer Forderung, die einem Lösungsweg entspricht: Die Auflösung zeigt dazu die
   * Forderungskarte („Deine Forderung: …“) zusätzlich zum Vergleich der Lösungswege.
   */
  forderung?: { instrument_id: number; thema_id: number }
  /** Haltungs- und Forderungskarten, die in dieser Runde erschienen sind (Endbildschirm „Worüber ihr gesprochen habt“). */
  karten?: Karte[]
  /** Punktefreie, faire Auswahl der Lösungswege für beide Parteien, Gemeinsamkeiten und andere Parteien (#164). */
  auswahl: ParteienDuellAuswahl | null
  /** Andere Parteien mit unvollständigen Programmdaten zu den bestätigten Ursachen (transparente Anzeige). */
  unvollstaendigeAndere: { partei: Partei; fehlend: FehlendeAbdeckung[] }[]
  /** Unabhängige eigene Einschätzung von Spieler:in A und Spieler:in B (optional, nicht blockierend). */
  eigeneEinschaetzung: RundenEinschaetzung
}

/** Ausschnitt aus `Daten`, den `erstelleRundenErgebnis` benötigt (passt direkt zu `Daten`). */
export interface RundenDaten extends AuswahlDaten {
  themen: Thema[]
}

/**
 * Bundesland für den Überblick über andere Parteien („Weitere Lösungswege / Andere Parteien“): nur, wenn beide Seiten
 * dasselbe gewählt haben – sonst nur mit Bundesprogrammen, damit keine Seite den Vergleich bestimmt.
 */
export function vergleichsSeite([a, b]: [Spieler, Spieler]): Seite {
  return { land: a.land === b.land ? a.land : null }
}

/**
 * Erstellt das Runden-Ergebnis vollständig punkte- und siegerfrei auf Basis der fairen Auswahlregel (#164).
 * Interne `wirksamkeit`-/`umsetzbarkeit`-Werte beeinflussen weder Vorauswahl noch Reihenfolge oder Empfehlungen.
 */
export function erstelleRundenErgebnis(
  analyse: AnalyseAntwort,
  nr: number,
  spieler: [Spieler, Spieler],
  daten: RundenDaten,
  optionen?: {
    forderung?: RundenErgebnis['forderung']
    karten?: Karte[]
    auswahlOptionen?: AuswahlOptionen
  },
): RundenErgebnis {
  const thema = daten.themen.find((t) => t.id === analyse.thema_id) ?? null
  const forderung = optionen?.forderung
  const karten = optionen?.karten ?? []

  // Ohne Thema in der Datenbank: ungeprüft.
  if (!thema) {
    return {
      nr,
      thema: null,
      status: 'ungeprueft',
      ...(forderung ? { forderung } : {}),
      ...(karten.length ? { karten } : {}),
      zusammenfassung: analyse.zusammenfassung,
      einschaetzung: analyse.einschaetzung ?? null,
      auswahl: null,
      unvollstaendigeAndere: [],
      eigeneEinschaetzung: [null, null],
    }
  }

  const auswahl = waehleParteienDuell(
    daten,
    {
      parteiIds: [spieler[0].partei.id, spieler[1].partei.id],
      themaId: thema.id,
      ursachenIds: analyse.ursachen_ids,
      land: [spieler[0].land, spieler[1].land],
    },
    optionen?.auswahlOptionen,
  )

  const status = auswahl.seiten.every((s) => s.abdeckungStatus === 'vollstaendig') ? 'vollstaendig' : 'unvollstaendig'
  const andereParteiIds = daten.parteien
    .map((p) => p.id)
    .filter((id) => id !== spieler[0].partei.id && id !== spieler[1].partei.id)
  const { land } = vergleichsSeite(spieler)
  const unvollstaendigeAndere = andereParteiIds.length
    ? waehleBlindDuell(
        daten,
        { themaId: thema.id, ursachenIds: analyse.ursachen_ids, land, parteiIds: andereParteiIds },
        { festeReihenfolge: true },
      ).unvollstaendigeParteien
    : []

  return {
    nr,
    thema,
    status,
    ...(forderung ? { forderung } : {}),
    ...(karten.length ? { karten } : {}),
    ursachen_ids: analyse.ursachen_ids,
    ...(analyse.ursachen_belege ? { ursachen_belege: analyse.ursachen_belege } : {}),
    ...(analyse.symptom !== undefined ? { symptom: analyse.symptom } : {}),
    zusammenfassung: analyse.zusammenfassung,
    einschaetzung: null,
    auswahl,
    unvollstaendigeAndere,
    eigeneEinschaetzung: [null, null],
  }
}

/**
 * Baut die wählbaren Optionen für die eigene Einschätzung – ohne Vorauswahl und ohne Empfehlung.
 * Wenn beide Seiten einen Lösungsweg haben: Weg 1 / Weg 2 / Beide überzeugen / Keiner überzeugt / Unsicher.
 * Wenn nur eine Seite einen Lösungsweg hat: dieser Weg / Überzeugt mich nicht / Unsicher.
 */
export function einschaetzungOptionen(optionen: EinschaetzungOptionen): EinschaetzungOption[] {
  const { a, b } = optionen
  if (a && b) {
    return [
      { wert: 'a', label: a },
      { wert: 'b', label: b },
      { wert: 'beide', label: 'Beide überzeugen' },
      { wert: 'keiner', label: 'Keiner überzeugt' },
      { wert: 'unsicher', label: 'Unsicher' },
    ]
  }
  if (a) {
    return [
      { wert: 'a', label: a },
      { wert: 'keiner', label: 'Überzeugt mich nicht' },
      { wert: 'unsicher', label: 'Unsicher' },
    ]
  }
  if (b) {
    return [
      { wert: 'b', label: b },
      { wert: 'keiner', label: 'Überzeugt mich nicht' },
      { wert: 'unsicher', label: 'Unsicher' },
    ]
  }
  return []
}

/** Lesbare Bezeichnung einer getroffenen Einschätzung (für Auflösung und Zusammenfassung). */
export function einschaetzungText(wahl: EinschaetzungWahl, optionen: EinschaetzungOptionen): string {
  const gefunden = einschaetzungOptionen(optionen).find((o) => o.wert === wahl)
  if (gefunden) return gefunden.label
  switch (wahl) {
    case 'a':
      return optionen.a ?? 'Weg 1'
    case 'b':
      return optionen.b ?? 'Weg 2'
    case 'beide':
      return 'Beide überzeugen'
    case 'keiner':
      return 'Keiner überzeugt'
    case 'unsicher':
      return 'Unsicher'
  }
}

/** Beschriftungen der beiden Seiten für die eigene Einschätzung im Parteien-Duell. */
export function parteiOptionen(auswahl: ParteienDuellAuswahl | null): EinschaetzungOptionen {
  if (!auswahl) return {}
  const [a, b] = auswahl.seiten
  if (a.hauptweg && b.hauptweg) {
    return {
      a: `Weg 1 (${a.partei.kurzname})`,
      b: `Weg 2 (${b.partei.kurzname})`,
    }
  }
  return {
    ...(a.hauptweg ? { a: `Weg von ${a.partei.kurzname}` } : {}),
    ...(b.hauptweg ? { b: `Weg von ${b.partei.kurzname}` } : {}),
  }
}

/**
 * Karte, die in einer Runde erschien: Haltungskarte (Wertfrage) oder Forderungskarte (Lösungsweg; die
 * Landesprogramme kommen aus den Bundesländern beider Seiten).
 */
export type Karte = { art: 'haltung'; haltung_id: number } | { art: 'forderung'; instrument_id: number }

const kartenSchluessel = (k: Karte) => (k.art === 'haltung' ? `h${k.haltung_id}` : `f${k.instrument_id}`)

/** Alle Karten der Partie in der Reihenfolge, in der sie erschienen – jede nur einmal. */
export function gespraechsKarten(runden: RundenErgebnis[]): Karte[] {
  const gesehen = new Map<string, Karte>()
  for (const k of runden.flatMap((r) => r.karten ?? [])) if (!gesehen.has(kartenSchluessel(k))) gesehen.set(kartenSchluessel(k), k)
  return [...gesehen.values()]
}

/** Fügt eine Karte hinzu, wenn sie noch nicht in der Liste steht. */
export const mitKarte = (karten: Karte[], k: Karte): Karte[] =>
  karten.some((x) => kartenSchluessel(x) === kartenSchluessel(k)) ? karten : [...karten, k]

/** Themen der bekannten Runden, je Thema einmal – für Endbildschirm und Teilen-Text. */
export const besprocheneThemen = (runden: RundenErgebnis[]): string[] => [
  ...new Set(runden.filter((r) => r.status !== 'ungeprueft' && r.thema).map((r) => r.thema!.name)),
]

/**
 * Text zum Teilen: die besprochenen Themen und eine Einladung – ohne Parteien, Punkte, Sieger,
 * eigene Einschätzungen (Art. 9 DSGVO) oder Eingaben.
 */
export function teilenText(runden: RundenErgebnis[], kiHinweis: string | null): string {
  const themen = besprocheneThemen(runden)
  const anzahl = runden.length === 1 ? 'ein Alltagsproblem' : `${runden.length} Alltagsprobleme`
  return (
    `Wir haben im Politik-Duell ${anzahl} verglichen${themen.length ? `: ${themen.join(', ')}` : ''}. ` +
    'Welcher Lösungsweg überzeugt euch – mit Beleg? Spielt es selbst.' +
    (kiHinweis ? ` (Testphase – ${kiHinweis}.)` : '')
  )
}

/** Für Textvergleiche: Leerraum zusammenfassen, Satzzeichen am Ende weglassen. */
const vergleichsText = (s: string) => s.trim().replace(/\s+/g, ' ').replace(/[.!?…]+$/, '')

/**
 * Ist die „Kurzfassung“ in Wahrheit die eigene Eingabe? Liefert die KI keine Kurzfassung, nimmt die Edge Function
 * den (gekürzten) letzten Text der Person. Dann darf er nicht als KI-Zitat erscheinen.
 */
export function kurzfassungIstEingabe(r: Pick<RundenErgebnis, 'zusammenfassung' | 'eingaben'>): boolean {
  const z = vergleichsText(r.zusammenfassung)
  return z.length > 0 && (r.eingaben ?? []).some((t) => vergleichsText(t).startsWith(z))
}

/** Gleicher Satz, abgesehen von Leerraum und Satzzeichen am Ende? */
export const gleicherSatz = (a: string, b: string) => vergleichsText(a) === vergleichsText(b)
