import type { Daten } from './data/quelle'
import type { AnalyseAntwort, Partei, Seite, Thema } from './data/types'
import {
  waehleBlindDuell,
  waehleParteienDuell,
  type AuswahlDaten,
  type AuswahlOptionen,
  type BlindDuellAuswahl,
  type FehlendeAbdeckung,
  type ParteienDuellAuswahl,
} from './logic/auswahl'
import { besteParteien, bewertePartei, rundenpunkte, werteRunde, type Ebenen, type ParteiErgebnis } from './logic/bewertung'
import { forderungskarte } from './logic/forderung'
import { haltungskarte } from './logic/haltung'

/** Spielmodus: Parteien-Duell (offen mit Parteiwahl) oder Blind-Duell (Wege erst ohne Parteien, #165). */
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

/** Standardbezeichnungen der beiden Spielenden am selben Gerät (im Blind-Duell ohne Parteiwahl). */
export const STANDARD_SPIELER_NAMEN: readonly [string, string] = ['Spieler:in A', 'Spieler:in B']

/** Gesamter Sitzungszustand einer Partie (nur im Speicher, Art. 9 DSGVO). */
export interface SpielZustand {
  phase: SpielPhase
  modus: SpielModus
  spieler: [Spieler, Spieler] | null
  /** Optionales Bundesland im Blind-Duell (bei Parteien-Duell an `spieler` hinterlegt). */
  land?: string | null
  runden: RundenErgebnis[]
}

/** Frischer Anfangszustand ohne Eingaben, Parteien oder Entscheidungen. */
export function anfangsZustand(phase: SpielPhase = 'start', modus: SpielModus = 'parteien'): SpielZustand {
  return { phase, modus, spieler: null, runden: [] }
}

/** Startet ein Spiel im gewählten Modus: Parteien-Duell über die Parteiwahl, Blind-Duell direkt ins Statement-Feld. */
export function spielStarten(modus: SpielModus): SpielZustand {
  return anfangsZustand(modus === 'blind' ? 'runde' : 'setup', modus)
}

/** Aktives Bundesland der Partie (im Parteien-Duell von Spieler:in A/B, im Blind-Duell aus dem Modus-Zustand). */
export function aktivesLand(zustand: Pick<SpielZustand, 'spieler' | 'land'>): string | null {
  return zustand.land ?? zustand.spieler?.[0].land ?? null
}

/** Aktualisiert das optionale Bundesland im Blind-Duell (bleibt beim Weiterspielen erhalten). */
export function landAktualisieren(zustand: SpielZustand, land: string | null): SpielZustand {
  return { ...zustand, land }
}

/** Schließt ein einzelnes Anliegen (Problem, Forderung oder Haltung) mit direktem Übergang in die Auflösung ab. */
export function rundeAbschliessen(zustand: SpielZustand, ergebnis: RundenErgebnis): SpielZustand {
  if (zustand.phase !== 'runde') return zustand
  const runde = zustand.modus === 'blind' ? { ...ergebnis, land: aktivesLand(zustand) } : ergebnis
  return { ...zustand, runden: [...zustand.runden, runde], phase: 'aufloesung' }
}

/**
 * Tipp einer Person im Blind-Duell: welche Partei hinter Weg A und Weg B steckt (Partei-ID oder null = kein Tipp).
 * Bei nur einem gezogenen Weg zählt nur der erste Eintrag.
 */
export type BlindTipp = [number | null, number | null]

/** Richtige Tipps einer Person: Ein Tipp stimmt, wenn die Partei den Weg im Programm hat (auch bei gemeinsamen Wegen). */
export function tippTreffer(runde: Pick<RundenErgebnis, 'blindAuswahl'>, tipp: BlindTipp | null | undefined): number {
  const wege = runde.blindAuswahl?.duellWege ?? []
  if (!tipp) return 0
  return wege.reduce(
    (summe, weg, i) => summe + (tipp[i] !== null && weg.beitraege.some((b) => b.partei.id === tipp[i]) ? 1 : 0),
    0,
  )
}

/**
 * Punkte der beiden Wege im Blind-Duell (Summe über die bestätigten Ursachen) und welcher Weg vorne liegt –
 * nach derselben Regel wie im Parteien-Duell (höchstens 10 % Abstand = gleichauf). Bei nur einem Weg: kein Vergleich.
 */
export function blindWegWertung(runde: Pick<RundenErgebnis, 'blindAuswahl'>): {
  punkte: number[]
  vorne: [boolean, boolean]
} | null {
  const wege = runde.blindAuswahl?.duellWege ?? []
  if (wege.length === 0) return null
  const punkte = wege.map((w) => w.punkteSumme)
  if (wege.length < 2) return { punkte, vorne: [false, false] }
  const [a, b] = rundenpunkte(punkte[0], punkte[1])
  return { punkte, vorne: [a === 1, b === 1] }
}

/**
 * Deckt im Blind-Duell die Parteien hinter den Wegen auf und wertet die Tipps beider Personen aus:
 * je richtigem Tipp ein Punkt. Ohne Tipps (Haltung, Forderung oder „Ohne Tipps auflösen“) gibt es keine Punkte.
 */
export function blindAufloesen(zustand: SpielZustand, tipps?: [BlindTipp, BlindTipp]): SpielZustand {
  if (!zustand.runden.length) return zustand
  return {
    ...zustand,
    runden: zustand.runden.map((r, i) => {
      if (i !== zustand.runden.length - 1 || r.modus !== 'blind' || r.blindAufgeloest) return r
      if (!tipps || (r.art ?? 'problem') !== 'problem') return { ...r, blindAufgeloest: true }
      return {
        ...r,
        blindAufgeloest: true,
        tipps,
        punkte: [tippTreffer(r, tipps[0]), tippTreffer(r, tipps[1])],
      }
    }),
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
export function spielZuruecksetzen(ziel: SpielPhase = 'setup', modus: SpielModus = 'parteien'): SpielZustand {
  return anfangsZustand(ziel, modus)
}

export interface RundenErgebnis {
  /** Bundesland beim Abschluss im Blind-Duell. Ein späterer Wechsel ändert den Rückblick nicht. */
  land?: string | null
  nr: number
  /** Spielmodus der Runde; fehlt er bei älteren Testdaten, gilt `parteien`. */
  modus?: SpielModus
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
  /** Auswahl der Lösungswege für beide Parteien (nach Punkten), Gemeinsamkeiten und andere Parteien (#164). */
  auswahl: ParteienDuellAuswahl | null
  /** Auswahl der Lösungswege aus dem gesamten Parteienkatalog im Blind-Duell (#165). */
  blindAuswahl?: BlindDuellAuswahl | null
  /** Im Blind-Duell: false vor der Auflösung (strikt ohne Parteien), true nach den Tipps oder „Ohne Tipps auflösen“. */
  blindAufgeloest?: boolean
  /** Andere Parteien mit unvollständigen Programmdaten zu den bestätigten Ursachen (transparente Anzeige). */
  unvollstaendigeAndere: { partei: Partei; fehlend: FehlendeAbdeckung[] }[]
  /** Wertung beider Parteien im Parteien-Duell (Punkte je Ursache, Treffer, Abdeckung); sonst null. */
  ergebnisse: [ParteiErgebnis, ParteiErgebnis] | null
  /**
   * Spielpunkte dieser Runde für A und B: im Parteien-Duell 1 für die Partei mit der wirksameren Lösung
   * (gleichauf: beide), im Blind-Duell je richtigem Tipp ein Punkt. Ohne Wertung [0, 0].
   */
  punkte: [number, number]
  /** Parteien mit der insgesamt besten Lösung (alle Parteien, für die das Thema erfasst ist) – nur Parteien-Duell. */
  beste: ParteiErgebnis[]
  /** Tipps von Spieler:in A und B im Blind-Duell (nach der Auflösung). */
  tipps?: [BlindTipp, BlindTipp]
}

/** Ausschnitt aus `Daten`, den `erstelleRundenErgebnis` benötigt (passt direkt zu `Daten`). */
export interface RundenDaten extends AuswahlDaten {
  themen: Thema[]
}

/** Zuständigkeiten für die Wertung (wie `ebenenFuer` in data/quelle.ts, hier ohne vollständige `Daten`). */
const ebenenFuer = (d: RundenDaten, land: string | null): Ebenen => ({
  land,
  ursachen: d.ursachen,
  landesprogramme: d.landesprogramme,
})

/** Felder ohne Wertung (ungeprüft, Forderung, Haltung, Blind-Duell vor den Tipps). */
const OHNE_WERTUNG = { ergebnisse: null, punkte: [0, 0] as [number, number], beste: [] as ParteiErgebnis[] }

/**
 * Bundesland für den Überblick über andere Parteien („Weitere Lösungswege / Andere Parteien“): nur, wenn beide Seiten
 * dasselbe gewählt haben – sonst nur mit Bundesprogrammen, damit keine Seite den Vergleich bestimmt.
 */
export function vergleichsSeite([a, b]: [Spieler, Spieler]): Seite {
  return { land: a.land === b.land ? a.land : null }
}

/**
 * Erstellt das Runden-Ergebnis im Parteien-Duell: Punkte beider Parteien aus der kuratierten Datenbank
 * (bewertung.ts – dieselbe Rechnung wie in der Edge Function), Rundensieger, beste Lösung aller Parteien und die
 * Lösungswege für die Anzeige (#164). Jede Partei wird mit dem Bundesland ihrer Seite gewertet.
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
      ...OHNE_WERTUNG,
    }
  }

  const ergebnisse = spieler.map((s) =>
    bewertePartei(s.partei, thema.id, analyse.ursachen_ids, null, daten.massnahmen, daten.abdeckung, ebenenFuer(daten, s.land)),
  ) as [ParteiErgebnis, ParteiErgebnis]
  const wertung = werteRunde(ergebnisse[0], ergebnisse[1])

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

  // Gewertet wird nur, wenn beide Programme erfasst sind – fehlende Daten kosten keine Partei einen Punkt.
  const status = wertung.status === 'gewertet' ? 'vollstaendig' : 'unvollstaendig'
  const andereParteiIds = daten.parteien
    .map((p) => p.id)
    .filter((id) => id !== spieler[0].partei.id && id !== spieler[1].partei.id)
  const { land } = vergleichsSeite(spieler)
  const beste = besteParteien(
    daten.parteien,
    thema.id,
    analyse.ursachen_ids,
    null,
    daten.massnahmen,
    daten.abdeckung,
    ebenenFuer(daten, land),
  )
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
    ergebnisse,
    punkte: wertung.punkte,
    beste,
  }
}

/**
 * Erstellt das Runden-Ergebnis im Blind-Duell (#165): zieht die zwei Lösungswege mit den meisten Punkten aus dem
 * gesamten Parteienkatalog (in zufälliger Reihenfolge als Weg A und B) und startet strikt verdeckt
 * (`blindAufgeloest: false`), sobald mindestens ein passender Weg vorliegt. Punkte gibt es erst für die Tipps.
 */
export function erstelleBlindRundenErgebnis(
  analyse: AnalyseAntwort,
  nr: number,
  land: string | null,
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

  if (!thema) {
    return {
      nr,
      modus: 'blind',
      art: 'problem',
      thema: null,
      status: 'ungeprueft',
      ...(forderung ? { forderung } : {}),
      ...(karten.length ? { karten } : {}),
      zusammenfassung: analyse.zusammenfassung,
      einschaetzung: analyse.einschaetzung ?? null,
      auswahl: null,
      blindAuswahl: null,
      blindAufgeloest: true,
      unvollstaendigeAndere: [],
      ...OHNE_WERTUNG,
    }
  }

  const blindAuswahl = waehleBlindDuell(
    daten,
    {
      themaId: thema.id,
      ursachenIds: analyse.ursachen_ids,
      land,
    },
    optionen?.auswahlOptionen,
  )

  const status: RundenErgebnis['status'] =
    blindAuswahl.unvollstaendigeParteien.length === 0 ? 'vollstaendig' : 'unvollstaendig'

  return {
    nr,
    modus: 'blind',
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
    auswahl: null,
    blindAuswahl,
    blindAufgeloest: blindAuswahl.duellWege.length === 0,
    unvollstaendigeAndere: blindAuswahl.unvollstaendigeParteien,
    ...OHNE_WERTUNG,
  }
}

/**
 * Erstellt ein eigenständiges Einzelduell-Ergebnis für eine erkannte Forderung (`instrument_id`),
 * das direkt in der Auflösung mit Forderungskarte (im Blind-Duell erst nach „Parteien aufdecken“), ohne Punkte,
 * „Neues Thema“ und „Beenden“ abgeschlossen werden kann (#161, #165).
 */
export function erstelleForderungsErgebnis(
  instrumentId: number,
  nr: number,
  spieler: [Spieler, Spieler] | null,
  daten: Daten,
  optionen?: {
    themaId?: number | null
    zusammenfassung?: string
    eingaben?: string[]
    karten?: Karte[]
    land?: string | null
    modus?: SpielModus
  },
): RundenErgebnis {
  const modus = optionen?.modus ?? (spieler ? 'parteien' : 'blind')
  const laender = spieler ? spieler.map((s) => s.land) : [optionen?.land ?? null]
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
    ...(modus === 'blind' ? { modus: 'blind' as const, blindAufgeloest: !karte } : {}),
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
    ...OHNE_WERTUNG,
  }
}

/**
 * Erstellt ein eigenständiges Einzelduell-Ergebnis für eine erkannte Haltung (`haltung_id`),
 * das direkt in der Auflösung mit Haltungskarte (im Blind-Duell zunächst mit parteineutralen Argumenten
 * aus `zielkonflikte`), ohne Punkte, „Neues Thema“ und „Beenden“ abgeschlossen werden kann (#161, #165).
 */
export function erstelleHaltungsErgebnis(
  haltungId: number,
  nr: number,
  daten: Daten,
  optionen?: {
    zusammenfassung?: string
    eingaben?: string[]
    karten?: Karte[]
    modus?: SpielModus
  },
): RundenErgebnis {
  const modus = optionen?.modus ?? 'parteien'
  const karte = haltungskarte(daten, haltungId)
  const status: RundenErgebnis['status'] = karte ? 'vollstaendig' : 'unvollstaendig'
  const karten = karte
    ? mitKarte(optionen?.karten ?? [], { art: 'haltung', haltung_id: haltungId })
    : (optionen?.karten ?? [])

  return {
    nr,
    ...(modus === 'blind' ? { modus: 'blind' as const, blindAufgeloest: !karte } : {}),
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
    ...OHNE_WERTUNG,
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
 * Text zum Teilen: die besprochenen Themen und eine Einladung – ohne Parteien, Punkte, Tipps,
 * Haltungen (Art. 9 DSGVO) oder Eingaben, damit er sich nicht als Parteien-Punktestand verbreiten lässt.
 * Funktioniert für 1 Thema ebenso wie für > 5.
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
    'Welche Partei hat dafür die wirksamste Lösung – mit Beleg? Spielt es selbst.' +
    (kiHinweis ? ` (Testphase – ${kiHinweis}.)` : '')
  )
}

/** Gesamtstand: Summe der Spielpunkte aller Runden für A und B (offene Spieldauer, #161). */
export function gesamtpunkte(runden: RundenErgebnis[]): [number, number] {
  return runden.reduce<[number, number]>((s, r) => [s[0] + (r.punkte?.[0] ?? 0), s[1] + (r.punkte?.[1] ?? 0)], [0, 0])
}

/** Runden, die in den Gesamtstand eingehen (Parteien-Duell: gewertet; Blind-Duell: mit Tipps aufgelöst). */
export const gewerteteRunden = (runden: RundenErgebnis[]): RundenErgebnis[] =>
  runden.filter((r) => (r.modus === 'blind' ? Boolean(r.tipps) : r.ergebnisse !== null && r.status === 'vollstaendig'))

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
