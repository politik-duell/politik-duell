import type { Daten } from './data/quelle'
import type { AnalyseAntwort, Partei, Seite, Thema } from './data/types'
import {
  waehleBlindDuell,
  waehleParteienDuell,
  type AuswahlDaten,
  type AuswahlOptionen,
  type FehlendeAbdeckung,
  type ParteienDuellAuswahl,
} from './logic/auswahl'
import { forderungskarte } from './logic/forderung'
import { haltungskarte } from './logic/haltung'

/** Spielmodus – aktuell Parteien-Duell; Blind-Duell folgt in #165. */
export type SpielModus = 'parteien' | 'blind'

export const MODUS_LABEL: Record<SpielModus, string> = {
  parteien: 'Parteien-Duell',
  blind: 'Blind-Duell',
}

/** Phasen eines Spiels ohne festes Rundenziel (#161). */
export type SpielPhase = 'start' | 'setup' | 'runde' | 'aufloesung' | 'ende'

/** Art des abgeschlossenen Einzelduells: Alltagsproblem, bekannte Forderung oder bekannte Haltung. */
export type AnliegenArt = 'problem' | 'forderung' | 'haltung'

export interface Spieler {
  name: string
  partei: Partei
  /**
   * Bundesland (Kürzel) – bei Ursachen in Länderzuständigkeit zählt dann das Landesprogramm. Wird einmal je Partie
   * gewählt und ist für beide Seiten gleich.
   */
  land: string | null
}

/** Gesamter Sitzungszustand einer Partie (nur im Speicher, Art. 9 DSGVO). */
export interface SpielZustand {
  phase: SpielPhase
  modus: SpielModus
  spieler: [Spieler, Spieler] | null
  runden: RundenErgebnis[]
}

/** Frischer Anfangszustand ohne Eingaben, Parteien oder Entscheidungen. */
export function anfangsZustand(phase: SpielPhase = 'start', modus: SpielModus = 'parteien'): SpielZustand {
  return { phase, modus, spieler: null, runden: [] }
}

/** Schließt ein einzelnes Anliegen (Problem, Forderung oder Haltung) mit direktem Übergang in die Auflösung ab. */
export function rundeAbschliessen(zustand: SpielZustand, ergebnis: RundenErgebnis): SpielZustand {
  if (zustand.phase !== 'runde') return zustand
  return { ...zustand, runden: [...zustand.runden, ergebnis], phase: 'aufloesung' }
}

/** Speichert die freiwillige Zwei-Personen-Einschätzung für das zuletzt aufgelöste Thema. */
export function einschaetzungAktualisieren(zustand: SpielZustand, neu: RundenEinschaetzung): SpielZustand {
  if (!zustand.runden.length) return zustand
  return {
    ...zustand,
    runden: zustand.runden.map((r, i) => (i === zustand.runden.length - 1 ? { ...r, eigeneEinschaetzung: neu } : r)),
  }
}

/** Nach einer Auflösung freiwillig ein weiteres Thema starten: Modus, gewählte Parteien und Bundesland bleiben erhalten. */
export function naechstesThema(zustand: SpielZustand): SpielZustand {
  return { ...zustand, phase: 'runde' }
}

/** Nach einer Auflösung in die Zusammenfassung aller bisherigen Themen wechseln (ab dem ersten Thema möglich). */
export function spielBeenden(zustand: SpielZustand): SpielZustand {
  return { ...zustand, phase: 'ende' }
}

/** Neustart oder Rückweg zur Startseite: setzt Parteien, Bundesland, Eingaben und Entscheidungen vollständig zurück. */
export function spielZuruecksetzen(ziel: SpielPhase = 'setup'): SpielZustand {
  return anfangsZustand(ziel)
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
  /** Art des abgeschlossenen Anliegens; fehlt sie bei älteren Testdaten, gilt `problem`. */
  art?: AnliegenArt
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
   * vollstaendig: alle gezeigten Programmdaten vollständig erfasst ·
   * unvollstaendig: Anliegen bekannt, aber für mindestens eine Partei fehlen Programmdaten (keine Niederlage) ·
   * ungeprueft: Thema oder Anliegen nicht im Katalog.
   */
  status: 'vollstaendig' | 'unvollstaendig' | 'ungeprueft'
  /**
   * Forderung, die einem bekannten Lösungsweg entspricht: bei `art === 'forderung'` der Hauptinhalt der Auflösung,
   * bei `art === 'problem'` zusätzliche Forderungskarte („Deine Forderung: …“) unter dem Vergleich.
   */
  forderung?: { instrument_id: number; thema_id: number }
  /** Erkannte Wertfrage bei direktem Haltungs-Abschluss (`art === 'haltung'`). */
  haltung?: { haltung_id: number }
  /** Haltungs- und Forderungskarten, die in diesem Thema erschienen sind (Endbildschirm „Worüber ihr gesprochen habt“). */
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
      art: 'problem',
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
    art: 'problem',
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
 * Erstellt ein eigenständiges Einzelduell-Ergebnis für eine erkannte Forderung (`instrument_id`),
 * das direkt in der Auflösung mit Forderungskarte, „Neues Thema“ und „Beenden“ abgeschlossen werden kann (#161).
 */
export function erstelleForderungsErgebnis(
  instrumentId: number,
  nr: number,
  spieler: [Spieler, Spieler],
  daten: Daten,
  optionen?: {
    themaId?: number | null
    zusammenfassung?: string
    eingaben?: string[]
    karten?: Karte[]
  },
): RundenErgebnis {
  const laender = spieler.map((s) => s.land)
  const karte = forderungskarte(daten, instrumentId, laender)
  const themaId = optionen?.themaId ?? karte?.instrument.thema_id ?? null
  const thema = themaId !== null ? (daten.themen.find((t) => t.id === themaId) ?? null) : null
  const unvollstaendig = karte
    ? karte.bloecke.some((b) => b.parteien.some((p) => p.fund === 'offen' || p.fund === 'kein_programm'))
    : false
  const status: RundenErgebnis['status'] = !karte ? 'ungeprueft' : unvollstaendig ? 'unvollstaendig' : 'vollstaendig'
  const karten = karte
    ? mitKarte(optionen?.karten ?? [], { art: 'forderung', instrument_id: instrumentId })
    : (optionen?.karten ?? [])

  return {
    nr,
    art: 'forderung',
    thema,
    status,
    ...(karte ? { forderung: { instrument_id: instrumentId, thema_id: thema?.id ?? karte.instrument.thema_id } } : {}),
    ...(karten.length ? { karten } : {}),
    ...(optionen?.eingaben?.length ? { eingaben: optionen.eingaben } : {}),
    zusammenfassung: optionen?.zusammenfassung || karte?.instrument.name || 'Forderung',
    einschaetzung: null,
    auswahl: null,
    unvollstaendigeAndere: [],
    eigeneEinschaetzung: [null, null],
  }
}

/**
 * Erstellt ein eigenständiges Einzelduell-Ergebnis für eine erkannte Haltung (`haltung_id`),
 * das direkt in der Auflösung mit Haltungskarte, „Neues Thema“ und „Beenden“ abgeschlossen werden kann (#161).
 */
export function erstelleHaltungsErgebnis(
  haltungId: number,
  nr: number,
  daten: Daten,
  optionen?: {
    zusammenfassung?: string
    eingaben?: string[]
    karten?: Karte[]
  },
): RundenErgebnis {
  const karte = haltungskarte(daten, haltungId)
  const status: RundenErgebnis['status'] = karte ? 'vollstaendig' : 'unvollstaendig'
  const karten = karte
    ? mitKarte(optionen?.karten ?? [], { art: 'haltung', haltung_id: haltungId })
    : (optionen?.karten ?? [])

  return {
    nr,
    art: 'haltung',
    thema: null,
    status,
    haltung: { haltung_id: haltungId },
    ...(karten.length ? { karten } : {}),
    ...(optionen?.eingaben?.length ? { eingaben: optionen.eingaben } : {}),
    zusammenfassung: optionen?.zusammenfassung || karte?.haltung.frage || 'Haltung',
    einschaetzung: null,
    auswahl: null,
    unvollstaendigeAndere: [],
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
 * eigene Einschätzungen, Haltungen (Art. 9 DSGVO) oder Eingaben. Funktioniert für 1 Thema ebenso wie für > 5.
 */
export function teilenText(runden: RundenErgebnis[], kiHinweis: string | null): string {
  const themen = besprocheneThemen(runden)
  const mitForderungOderHaltung = runden.some((r) => r.art === 'forderung' || r.art === 'haltung')
  const anzahl =
    runden.length === 0
      ? 'Themen'
      : mitForderungOderHaltung
        ? runden.length === 1
          ? 'ein Thema'
          : `${runden.length} Themen`
        : runden.length === 1
          ? 'ein Alltagsproblem'
          : `${runden.length} Alltagsprobleme`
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
