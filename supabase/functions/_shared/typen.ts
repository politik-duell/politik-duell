// Typen spiegeln das Datenmodell aus docs/konzept.md und docs/datenmodell.md (supabase/migrations).
// Diese Datei wird von der App und von der Edge Function `analyse` genutzt,
// darf also nur reines TypeScript ohne Browser- oder Deno-APIs enthalten.

export const ROLLEN_IDS = [
  'mieter',
  'eigentuemer',
  'angestellt',
  'selbststaendig',
  'rentner',
  'arbeitslos',
  'studierend',
  'vermoegend',
] as const

export type Rolle = (typeof ROLLEN_IDS)[number]

export interface Partei {
  id: number
  name: string
  kurzname: string
  farbe: string
  programm_url: string
  programm_stand: string // ISO-Datum
}

/** Bundesland, für das Landtagswahlprogramme erfasst werden. */
export interface Land {
  /** Kürzel wie „ST“ (Sachsen-Anhalt). */
  id: string
  name: string
  /** Datum der letzten Landtagswahl: Aktuell sind nur Programme zu dieser Wahl (laufende Wahlperiode). */
  letzte_wahl: string
}

/**
 * Wahlprogramm einer Partei zur letzten Landtagswahl eines Landes. Ohne `url`
 * gibt es nachweislich keins (z. B. nicht angetreten) – dann steht in
 * `kein_programm`, warum.
 */
export interface Landesprogramm {
  partei_id: number
  land: string
  url: string | null
  /** Beschlussdatum des Programms. */
  stand: string | null
  kein_programm: string | null
}

/** Wer vor allem zuständig ist: Bei `land` zählt das Landesprogramm, wenn ein Bundesland gewählt ist. */
export type Ebene = 'bund' | 'land'

/** Wie gut die Wirkung einer Maßnahme in der Forschung belegt ist. */
export type Evidenz = 'belegt' | 'gemischt' | 'offen'

/** Bereiche der Folgen nach § 44 GGO, ergänzt um Verteilung und Grundrechte (docs/plan-nebenwirkungen.md). */
export const NEBENWIRKUNG_BEREICHE = ['haushalt', 'wirtschaft', 'aufwand', 'umwelt', 'verteilung', 'grundrechte'] as const
export const NEBENWIRKUNG_RICHTUNGEN = ['vorteil', 'nachteil', 'gemischt'] as const

/** Belegte Folge einer Maßnahme über das Thema hinaus – ohne Punkte. */
export interface Nebenwirkung {
  bereich: (typeof NEBENWIRKUNG_BEREICHE)[number]
  richtung: (typeof NEBENWIRKUNG_RICHTUNGEN)[number]
  text: string
  quelle_url: string
  /** Wie bei Ursachen: A amtlich, B Befragung/begutachtete Studie, C Einschätzung – C nur mit zweiter Quelle. */
  belegstufe: 'A' | 'B' | 'C'
  zweite_quelle_url?: string
}

export interface Thema {
  id: number
  name: string
  beschreibung: string
  /** Ziel aus Sicht der Betroffenen – Maßstab für die Wirksamkeit (nur im Repo, nicht in der Datenbank). */
  ziel?: string
  /** Nur Mock: Schlagwörter, mit denen die Mock-Analyse Themen erkennt. */
  schlagwoerter?: string[]
  /** Folgen, die mehrere Ursachen gemeinsam haben (docs/plan-symptome.md). Fehlt: keine. */
  symptome?: Symptomgruppe[]
}

/**
 * Eine Folge, die mehrere Ursachen eines Themas gemeinsam haben („Ich finde keine bezahlbare Wohnung“). Nennt eine
 * Person nur diese Folge, keinen der Gründe, zählen alle Ursachen der Gruppe (docs/plan-symptome.md).
 */
export interface Symptomgruppe {
  /** Nummer innerhalb des Themas (1, 2 …). */
  nr: number
  /** Die Folge in der Sprache der Betroffenen, Ich-Form, ohne Zahlen. */
  alltag: string
  /** Mindestens zwei Ursachen desselben Themas. */
  ursachen_ids: number[]
  /** Von einer KI entworfen, noch nicht von Menschen geprüft: zählt nur in der Testphase. */
  ki_entwurf?: boolean
}

export interface Ursache {
  id: number
  thema_id: number
  beschreibung: string
  quelle_url: string
  /** Fehlt sie (ältere Daten), gilt `bund`. */
  ebene?: Ebene
  /**
   * Dieselbe Ursache in der Sprache der Betroffenen („Ich zahle …“): Nur diese Fassung steht in der
   * Auswahl zum Antippen. Gewertet und belegt wird weiter an `beschreibung`. Fehlt sie, zeigt die App `beschreibung`.
   */
  alltag?: string | null
  /**
   * Für welche Lage die Ursache gilt, wenn sie eine bestimmte voraussetzt („Hausarztpraxen, nicht Fachärzte“,
   * „laufender Mietvertrag“). Schildert jemand dasselbe Symptom in einer anderen Lage, passt sie nur teilweise.
   */
  gilt_fuer?: string | null
  /** Nur Mock: Schlagwörter, mit denen die Mock-Analyse Ursachen erkennt. */
  schlagwoerter?: string[]
}

/**
 * Lösungsweg, den mehrere Programme vorschlagen (daten/README.md → „Instrumente“). Die App zeigt daran in der
 * Forderungskarte, welche Parteien ihn haben und was die Forschung sagt – ohne Punkte. Wirksamkeit und
 * Umsetzbarkeit stehen nur im Datenkatalog und an den Maßnahmen.
 */
export interface InstrumentEintrag {
  id: number
  thema_id: number
  name: string
  begruendung: string | null
  /** Forschungsstand: wie gut die Wirkung belegt ist. */
  evidenz: Evidenz | null
  /** Studie zum Forschungsstand, falls vorhanden. */
  beleg_studie_url?: string | null
  /** Instrumente gelten für eine Ebene: Bundes- oder Landesprogramme. */
  ebene: Ebene
  /** Der gleiche Lösungsweg auf der anderen Ebene (Bund ↔ Land). */
  entspricht?: number | null
  /** Nur Entwurf, noch nicht von Menschen geprüft (nur in der geschlossenen Testphase). */
  ki_entwurf?: boolean
  /** Nur bei Entwürfen: Herkunft der Entwurfswerte, wie bei Maßnahmen. */
  entwurf_herkunft?: 'blind' | 'nicht_blind' | null
  /** Folgen über das Thema hinaus, wie bei Maßnahmen. */
  nebenwirkungen?: Nebenwirkung[] | null
  /** Nur Mock: Schlagwörter, mit denen die Mock-Analyse Forderungen diesem Instrument zuordnet. */
  schlagwoerter?: string[]
}

/**
 * Haltung (docs/plan-haltungen.md, Teil B): eine Wertfrage, über die man verschieden denken kann, als neutrale
 * Ja/Nein-Frage. Die Haltungskarte zeigt dazu die Positionen der Parteien mit Zitat und die Zielkonflikte –
 * ohne Punkte und ohne Einordnung als richtig oder falsch.
 */
export interface HaltungEintrag {
  id: number
  frage: string
  beschreibung: string
  /** Themen, deren Alltagsprobleme mit der Haltung zusammenhängen (zum Antippen auf der Karte). */
  verwandte_themen: number[]
  /** Nur Mock: Schlagwörter, mit denen die Mock-Analyse eine Haltung dieser Frage zuordnet. */
  schlagwoerter?: string[]
}

/**
 * Position einer Partei zu einer Haltung: `ja`/`nein` (klar dafür bzw. dagegen), `teils` (nur ein Teil oder
 * unter Bedingungen – die Kurzfassung sagt, welcher), `keine_aussage` (Programm durchsucht, nichts gefunden).
 */
export type Positionswert = 'ja' | 'nein' | 'teils' | 'keine_aussage'

export interface HaltungPosition {
  haltung_id: number
  partei_id: number
  /** Kürzel des Landes bei Landesprogrammen; null/fehlend = Bundesprogramm (zunächst nur Bund). */
  land?: string | null
  position: Positionswert
  /** Neutrale Kurzfassung in eigenen Worten (höchstens 25 Wörter); fehlt bei `keine_aussage`. */
  kurzfassung: string | null
  /** Wörtliches Zitat aus dem Programm – bei Haltungen der eigentliche Beleg; fehlt bei `keine_aussage`. */
  zitat: string | null
  beleg_programm_url: string | null
  /** Nur bei `keine_aussage`: was durchsucht wurde. */
  begruendung: string | null
  stand: string
  /** Nur Entwurf, noch nicht von Menschen geprüft (nur in der geschlossenen Testphase). */
  ki_entwurf?: boolean
}

/** Ein Ziel, das bei einer Haltung gegen ein anderes steht – je Seite der Frage mindestens einer, mit Quelle. */
export interface Zielkonflikt {
  haltung_id: number
  /** Welche Seite der Frage das Ziel nennt. */
  seite: 'ja' | 'nein'
  text: string
  quelle_url: string
}

export interface RollenModifikator {
  wert: number
  begruendung: string
  /** Beleg, dass der Weg für diese Rolle deutlich anders wirkt (Pflicht bei /rollen-erfassen). */
  quelle_url?: string
  /** Von einer KI vorgeschlagen (/rollen-erfassen), noch nicht von Menschen geprüft. */
  ki_entwurf?: boolean
}

export interface Massnahme {
  id: number
  thema_id: number
  partei_id: number
  /** Kürzel des Landes bei Maßnahmen aus einem Landesprogramm; null/fehlend = Bundesprogramm. */
  land?: string | null
  beschreibung: string
  ursachen_ids: number[]
  /** Gleicher Lösungsweg wie in anderen Programmen (siehe `Instrument`); null/fehlend = einzelne Maßnahme. */
  instrument_id?: number | null
  wirksamkeit: 0 | 1 | 2 | 3
  umsetzbarkeit: 0 | 1 | 2 | 3
  rollen_modifikator?: Partial<Record<Rolle, RollenModifikator>>
  begruendung: string
  /** Wörtliches Zitat aus dem Programm (nur im Repo, zur Prüfung; nicht in der Datenbank). */
  zitat?: string
  beleg_programm_url: string
  beleg_studie_url?: string
  evidenz?: Evidenz | null
  stand: string
  geprueft: boolean
  /** Gehört zu einem Eintrag, der nur als KI-Entwurf vorliegt (nur in der geschlossenen Testphase sichtbar). */
  ki_entwurf?: boolean
  /**
   * Nur bei KI-Entwürfen: Stammen die Entwurfswerte aus der Bewertung ohne Parteinamen (`blind`) oder
   * wurden sie mit Kenntnis der Partei vergeben oder geändert (`nicht_blind`)? null = vor dem 1. 10. 2026
   * entstanden, nicht blind.
   */
  entwurf_herkunft?: 'blind' | 'nicht_blind' | null
  /**
   * Folgen über das Thema hinaus (vom Instrument, sonst von der Maßnahme); ändern keine Punkte.
   * Leere Liste = geprüft, nichts Wesentliches belegt; null/fehlend = noch nicht geprüft.
   */
  nebenwirkungen?: Nebenwirkung[] | null
}

/**
 * Ist ein Thema für eine Partei vollständig erfasst? Fehlt der Eintrag, ist das
 * Programm dazu noch nicht (fertig) ausgewertet – dann wird nicht gewertet.
 */
export interface AbdeckungEintrag {
  thema_id: number
  partei_id: number
  /** Kürzel des Landes bei Landesprogrammen; null/fehlend = Bundesprogramm. */
  land?: string | null
  /** `massnahmen`: alle Maßnahmen zum Thema erfasst; `keine`: Programm enthält nachweislich nichts dazu. */
  art: 'massnahmen' | 'keine'
  /** Nur bei `keine`: was durchsucht wurde. */
  begruendung: string | null
  stand: string
  /** Eintrag nur als KI-Entwurf, noch nicht von Menschen geprüft (nur in der geschlossenen Testphase). */
  ki_entwurf?: boolean
  /**
   * Ursachen, für die das Programm durchsucht wurde. Fehlt eine Ursache, gilt sie für die
   * Partei als „noch nicht erfasst“ (etwa nach einer nachträglich ergänzten Ursache).
   * null/fehlend = ältere Einträge: für alle Ursachen des Themas durchsucht.
   */
  durchsucht_fuer?: number[] | null
}

/** Antwortformat der Edge Function `analyse` (siehe docs/konzept.md → KI-Schnittstelle). */
export interface AnalyseAntwort {
  /**
   * `grenze`: Abwertung einer Gruppe, Gewaltaufruf oder Beleidigung (docs/methode.md → „Grenze“). Keine Karte,
   * keine Nachfrage, kein gespeicherter Inhalt – die App lädt nur zu einem Alltagsproblem ein.
   */
  typ: 'problem' | 'forderung' | 'wert' | 'grenze'
  nachfrage: string | null
  /**
   * Bei `problem` mit Ursachen: das gewertete Thema. Bei einer Nachfrage (Forderung oder Problem ohne
   * erkennbare Ursache) und bei einer Forderung ohne Problem: das erkannte Thema, ohne Wertung – die App
   * bietet dann dessen Ursachen zum Antippen an bzw. nennt das Thema.
   */
  thema_id: number | null
  /**
   * Nur bei einer Nachfrage zu einem Problem, wenn die KI beim Thema unsicher war oder mehrere Probleme erkannt
   * hat: bis zu zwei weitere Themen, die in Frage kommen (docs/plan-zuordnung.md). Passt zu einem Problem kein
   * Thema: bis zu drei verwandte Themen zum Antippen (docs/plan-abdeckung.md). Sonst fehlend.
   */
  thema_kandidaten?: number[]
  /** Antwort auf „Nichts davon passt“: Thema ohne Ursachen, ohne Wertung („noch nicht erfasst“). */
  passt_nicht?: boolean
  /**
   * Bei `problem` höchstens MAX_AUSWAHL, jede durch Wörter aus der Schilderung gestützt (siehe `ursachen_belege`) –
   * zuzüglich aller Ursachen der Symptomgruppe `symptom`.
   */
  ursachen_ids: number[]
  /**
   * Nur bei Ursachen aus der KI: Die Person nennt die Folge der Symptomgruppe mit dieser Nummer, aber keinen der
   * Gründe – deren Ursachen sind in `ursachen_ids` enthalten (docs/plan-symptome.md).
   */
  symptom?: number
  /**
   * Nur bei einer Nachfrage mit Thema: Eine Ursache passt nur teilweise (etwa Hautarzt statt Hausarzt). Kurzer,
   * neutraler Satz der KI, was abweicht – die App zeigt ihn über der Auswahl, ohne Vorauswahl.
   */
  abweichung?: string
  /**
   * Bei `problem` mit Ursachen aus der KI: je Ursache die Wörter aus der Schilderung, die sie nennen (wörtlich,
   * geprüft). Die App zeigt sie neben der Ursache („Deine Worte: …“). Nur in der Antwort, nie gespeichert.
   * Fehlt bei angetippten Ursachen.
   */
  ursachen_belege?: Record<number, string>
  /** Pauschales Urteil über eine Gruppe: nur nachfragen, keine Ursachenauswahl. */
  pauschal?: boolean
  /**
   * Bei einer Haltung und bei einer Forderung ohne weitere Nachfrage: kurze Antwort der KI, die die
   * Äußerung neutral aufgreift und zu einem Alltagsproblem einlädt. Fehlt sie, zeigt die App einen festen Satz.
   */
  rueckmeldung?: string | null
  /**
   * Nur bei einer Forderung mit erkanntem Thema: der Lösungsweg (Instrument), dem sie eindeutig entspricht.
   * Die App zeigt dann die Forderungskarte („Zeig mir, wer das fordert“) – ohne Punkte. Sonst null/fehlend.
   */
  instrument_id?: number | null
  /**
   * Nur bei einer Haltung (`wert`): die Wertfrage aus dem Katalog, die die Äußerung berührt – nur aus den
   * vollständig erfassten Haltungen (alle Parteien). Die App zeigt dann die Haltungskarte. Sonst null/fehlend.
   */
  haltung_id?: number | null
  zusammenfassung: string
  /**
   * Nur bei Problemen ohne Thema in der Datenbank: vorläufige, neutrale
   * Einschätzung möglicher Ursachen – „ungeprüft – keine Wertung“, ohne Parteien und Links.
   */
  einschaetzung?: string | null
  /** 1–3 neutrale Wörter für die Wortwolke (erst nach Admin-Freigabe sichtbar). */
  stichwort?: string
}

/**
 * Bundesland einer Seite (A oder B). Jede Partei wird mit den Angaben ihrer Seite gewertet – gleich, wer das Problem
 * nennt. Eine Rolle gibt es vorerst nicht (Rollen ausgesetzt, docs/methode.md).
 */
export interface Seite {
  /** Bundesland (Kürzel) – nur zur Wertung, wird nicht gespeichert. */
  land: string | null
}

/** Anfrage der App an die Edge Function `analyse`. */
export interface AnalyseAnfrage {
  /** Zufällige Sitzungs-ID (nur für das Rate-Limit, keine Zuordnung zu Personen). */
  sitzung: string
  verlauf: Nachricht[]
  /** Bundesland der Seiten A und B (in der Reihenfolge von `parteien`). */
  seiten: [Seite, Seite]
  /** Zugang zur geschlossenen Testphase (Token aus dem Einladungslink) – dann zählen auch KI-Entwürfe. */
  zugang?: string | null
  /** IDs der beiden gewählten Parteien (A, B) im Parteien-Duell; im Blind-Duell optional. */
  parteien?: [number, number] | null
  /**
   * Von der Person angetippte Ursachen eines Themas (statt einer Schilderung). Dann fragt die
   * Edge Function keine KI, sondern wertet und speichert die Runde mit diesen Ursachen.
   */
  auswahl?: UrsachenAuswahl | null
}

/** Höchstens so viele Ursachen dürfen angetippt werden (docs/plan-haltungen.md, A2). */
export const MAX_AUSWAHL = 3

/**
 * Ursachen, die nicht zur Symptomgruppe gehören, zählen zu MAX_AUSWAHL; die der Gruppe nicht – sonst könnte eine
 * Person, die nur die Folge nennt, nicht alle ihre Ursachen werten lassen (docs/plan-symptome.md).
 */
export function auswahlErlaubt(ids: number[], gruppe: Pick<Symptomgruppe, 'ursachen_ids'> | undefined): boolean {
  return ids.filter((id) => !gruppe?.ursachen_ids.includes(id)).length <= MAX_AUSWAHL
}

export interface UrsachenAuswahl {
  thema_id: number
  /** Leer genau dann, wenn `passt_nicht`. */
  ursachen_ids: number[]
  /**
   * „Nichts davon passt“ in der Bestätigung (docs/plan-zuordnung.md): Runde ohne Wertung. Die App schickt das
   * nicht mehr an die Edge Function (gespeichert wird nichts); die Funktion versteht es weiterhin.
   */
  passt_nicht?: boolean
  /**
   * Die Symptomgruppe, deren Ursachen vorausgewählt waren: Ihre Ursachen zählen nicht zu MAX_AUSWAHL
   * (docs/plan-symptome.md).
   */
  symptom?: number
}

export interface Nachricht {
  von: 'spieler' | 'ki'
  text: string
}
