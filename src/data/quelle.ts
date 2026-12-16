import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { antwortAusAuswahl } from '../../supabase/functions/_shared/ki.ts'
import { analysiereAsync } from '../logic/analyse'
import type { Ebenen } from '../logic/bewertung'
import { vollstaendigeHaltungen } from '../../supabase/functions/_shared/haltung.ts'
import {
  ABDECKUNG,
  HALTUNG_POSITIONEN,
  HALTUNGEN,
  INSTRUMENTE,
  LAENDER,
  LANDESPROGRAMME,
  MASSNAHMEN,
  PARTEIEN,
  THEMEN,
  URSACHEN,
  ZIELKONFLIKTE,
} from './mock'
import type {
  AbdeckungEintrag,
  AnalyseAnfrage,
  AnalyseAntwort,
  HaltungEintrag,
  HaltungPosition,
  InstrumentEintrag,
  Land,
  Landesprogramm,
  Massnahme,
  Partei,
  Thema,
  Ursache,
  Zielkonflikt,
} from './types'

// Datenquelle der App: Supabase (Standard, wenn konfiguriert) oder die
// eingebauten Beispieldaten (VITE_DATENQUELLE=mock, z. B. für Offline-Demos).

export interface Daten {
  quelle: 'supabase' | 'mock'
  parteien: Partei[]
  themen: Thema[]
  ursachen: Ursache[]
  massnahmen: Massnahme[]
  /** Welche Themen je Partei erfasst sind – fehlt ein Eintrag, wird nicht gewertet. */
  abdeckung: AbdeckungEintrag[]
  /** Länder mit erfassten Landesprogrammen und die Programme der laufenden Wahlperiode. */
  laender: Land[]
  landesprogramme: Landesprogramm[]
  /** Lösungswege, die mehrere Programme vorschlagen – Grundlage der Forderungskarte (ohne Punkte). */
  instrumente: InstrumentEintrag[]
  /**
   * Wertfragen für die Haltungskarte mit den Positionen der Parteien (Zitat, Beleg) und den Zielkonflikten –
   * ohne Punkte. Eine Karte gibt es nur, wenn alle Parteien eine Position haben (`vollstaendigeHaltungen`).
   */
  haltungen: HaltungEintrag[]
  haltungPositionen: HaltungPosition[]
  zielkonflikte: Zielkonflikt[]
  /** Geschlossene Testphase: KI-Entwürfe sind geladen und zählen (mit Hinweis am Ergebnis). */
  testphase?: boolean
  /**
   * Beta (CLAUDE.md Grundprinzip 2): KI-Entwürfe sind für alle freigegeben (`einstellungen.ki_entwuerfe_oeffentlich`)
   * und zählen ohne Zugangslink – mit Hinweis am Ergebnis.
   */
  beta?: boolean
}

const URL = import.meta.env.VITE_SUPABASE_URL as string | undefined
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined
const NUR_MOCK = import.meta.env.VITE_DATENQUELLE === 'mock'

export const supabase: SupabaseClient | null =
  !NUR_MOCK && URL && KEY ? createClient(URL, KEY, { auth: { persistSession: false } }) : null

export const MOCK_DATEN: Daten = {
  quelle: 'mock',
  parteien: PARTEIEN,
  themen: THEMEN,
  ursachen: URSACHEN,
  massnahmen: MASSNAHMEN,
  abdeckung: ABDECKUNG,
  laender: LAENDER,
  landesprogramme: LANDESPROGRAMME,
  instrumente: INSTRUMENTE,
  haltungen: HALTUNGEN,
  haltungPositionen: HALTUNG_POSITIONEN,
  zielkonflikte: ZIELKONFLIKTE,
}

/**
 * Fiktive Beispieldaten? Eingebaute Daten immer; aus Supabase, solange dort noch
 * die fiktiven Parteien (Platzhalter-Links) stehen – etwa bevor der echte Seed läuft.
 */
export const sindBeispieldaten = (d: Daten) =>
  d.quelle === 'mock' || d.parteien.some((p) => /^https:\/\/example\.(org|com|net)\//.test(p.programm_url))

/** Zeilen je Abruf: PostgREST liefert höchstens so viele (Supabase-Standard `max_rows`), der Rest fehlte sonst still. */
export const SEITE = 1000

/**
 * Alle Zeilen einer Abfrage, seitenweise geholt. `abfrage` muss eindeutig sortieren, sonst können Zeilen zwischen
 * zwei Seiten doppelt vorkommen oder fehlen.
 */
export async function alleZeilen<T>(
  abfrage: (von: number, bis: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>,
): Promise<{ data: T[] | null; error: { message: string } | null }> {
  const zeilen: T[] = []
  for (let von = 0; ; von += SEITE) {
    const { data, error } = await abfrage(von, von + SEITE - 1)
    if (error) return { data: null, error }
    zeilen.push(...(data ?? []))
    if (!data || data.length < SEITE) return { data: zeilen, error: null }
  }
}

export async function ladeDaten(): Promise<Daten> {
  if (!supabase) return MOCK_DATEN
  const [p, t, u, m, a, l, lp, ins, h, hp, zk] = await Promise.all([
    supabase.from('parteien').select('*').order('id'),
    supabase.from('themen').select('*').order('id'),
    alleZeilen((von, bis) => supabase!.from('ursachen').select('*').order('id').range(von, bis)),
    alleZeilen((von, bis) => supabase!.from('massnahmen').select('*').order('id').range(von, bis)),
    alleZeilen((von, bis) =>
      supabase!
        .from('abdeckung')
        .select('*')
        .order('thema_id')
        .order('partei_id')
        .order('land', { nullsFirst: true })
        .range(von, bis),
    ),
    supabase.from('laender').select('*').order('name'),
    supabase.from('landesprogramme').select('*'),
    alleZeilen((von, bis) => supabase!.from('instrumente').select('*').order('id').range(von, bis)),
    supabase.from('haltungen').select('*').order('id'),
    supabase.from('haltung_positionen').select('*').order('partei_id'),
    supabase.from('haltung_zielkonflikte').select('haltung_id, seite, text, quelle_url').order('id'),
  ])
  const fehler = p.error ?? t.error ?? u.error ?? m.error
  if (fehler) throw new Error(fehler.message)
  // Ohne Abdeckung ließe sich „nichts im Programm“ nicht von „noch nicht erfasst“ unterscheiden.
  if (a.error) throw new Error(`Tabelle „abdeckung“ fehlt – Migration 20260928000000_abdeckung.sql ausführen (${a.error.message})`)
  if (!p.data?.length) throw new Error('Die Datenbank enthält noch keine Parteien.')
  const massnahmen = m.data as Massnahme[]
  const abdeckung = a.data as AbdeckungEintrag[]
  return {
    quelle: 'supabase',
    beta: massnahmen.some((x) => x.ki_entwurf) || abdeckung.some((x) => x.ki_entwurf),
    parteien: p.data as Partei[],
    themen: t.data as Thema[],
    ursachen: u.data as Ursache[],
    massnahmen,
    abdeckung,
    // Fehlen die Tabellen (Migration 20261001000000_laender.sql noch nicht ausgeführt),
    // gibt es keine Bundesland-Auswahl – gewertet wird dann nur mit Bundesprogrammen.
    laender: l.error ? [] : (l.data as Land[]),
    landesprogramme: lp.error ? [] : (lp.data as Landesprogramm[]),
    // Fehlt die Tabelle (Migration 20261007000000_instrumente.sql noch nicht ausgeführt), gibt es keine Forderungskarte.
    instrumente: ins.error ? [] : (ins.data as InstrumentEintrag[]),
    // Fehlen die Tabellen (Migration 20261009000000_haltungen.sql noch nicht ausgeführt), gibt es keine Haltungskarte.
    haltungen: h.error || hp.error || zk.error ? [] : (h.data as HaltungEintrag[]),
    haltungPositionen: h.error || hp.error || zk.error ? [] : (hp.data as HaltungPosition[]),
    zielkonflikte: h.error || hp.error || zk.error ? [] : (zk.data as Zielkonflikt[]),
  }
}

// ---------------------------------------------------------------------------
// Geschlossene Testphase: Wer einen Zugangslink (#/testphase/<token>) hat, sieht
// zusätzlich KI-Entwürfe. Der Token bleibt in diesem Browser gespeichert, bis
// „Testphase verlassen“ gewählt wird; die Datenbank kennt nur seinen Hash.
// ---------------------------------------------------------------------------

const ZUGANG_SCHLUESSEL = 'pd-testphase'
const TOKEN_MUSTER = /^[A-Za-z0-9_-]{43}$/

export function gespeicherterZugang(): string | null {
  try {
    const t = localStorage.getItem(ZUGANG_SCHLUESSEL)
    return t && TOKEN_MUSTER.test(t) ? t : null
  } catch {
    return null
  }
}

export function speichereZugang(token: string | null) {
  try {
    if (token && TOKEN_MUSTER.test(token)) localStorage.setItem(ZUGANG_SCHLUESSEL, token)
    else localStorage.removeItem(ZUGANG_SCHLUESSEL)
  } catch {
    // Ohne Speicher gilt der Zugang nur bis zum Neuladen – nichts zu tun.
  }
}

export class ZugangUngueltig extends Error {}

/** Lädt die KI-Entwürfe dazu. Wirft ZugangUngueltig bei unbekanntem oder gesperrtem Zugang. */
export async function mitTestphase(daten: Daten, token: string): Promise<Daten> {
  if (!supabase || daten.quelle !== 'supabase') return daten
  const { data, error } = await supabase.rpc('testphase_daten', { p_token: token })
  if (error) throw new Error(error.message)
  if (!data) throw new ZugangUngueltig('Dieser Zugang zur Testphase ist nicht (mehr) gültig.')
  const { massnahmen, abdeckung, instrumente, haltung_positionen } = data as {
    massnahmen: Massnahme[]
    abdeckung: AbdeckungEintrag[]
    /** Fehlt bei einer Datenbank ohne Migration 20261007000000_instrumente.sql. */
    instrumente?: InstrumentEintrag[]
    /** Fehlt bei einer Datenbank ohne Migration 20261009000000_haltungen.sql. */
    haltung_positionen?: HaltungPosition[]
  }
  // In der Beta sind die Entwürfe schon geladen – nur ergänzen, was noch fehlt.
  const mIds = new Set(daten.massnahmen.map((x) => x.id))
  const iIds = new Set(daten.instrumente.map((x) => x.id))
  const aSchluessel = (x: AbdeckungEintrag) => `${x.thema_id}|${x.partei_id}|${x.land ?? ''}`
  const aDa = new Set(daten.abdeckung.map(aSchluessel))
  const pSchluessel = (x: HaltungPosition) => `${x.haltung_id}|${x.partei_id}`
  const pDa = new Set(daten.haltungPositionen.map(pSchluessel))
  return {
    ...daten,
    massnahmen: [...daten.massnahmen, ...massnahmen.filter((x) => !mIds.has(x.id))].sort((a, b) => a.id - b.id),
    abdeckung: [...daten.abdeckung, ...abdeckung.filter((x) => !aDa.has(aSchluessel(x)))],
    instrumente: [...daten.instrumente, ...(instrumente ?? []).filter((x) => !iIds.has(x.id))].sort((a, b) => a.id - b.id),
    haltungPositionen: [...daten.haltungPositionen, ...(haltung_positionen ?? []).filter((x) => !pDa.has(pSchluessel(x)))],
    testphase: true,
  }
}

/** Haltungen mit vollständiger Karte (alle Parteien erfasst) – nur sie zeigt die App, nur ihnen ordnet die KI zu. */
export const kartenHaltungen = (d: Daten): HaltungEintrag[] => vollstaendigeHaltungen(d.haltungen, d.haltungPositionen, d.parteien)

/** Länder, für die schon Landesprogramme ausgewertet sind – nur sie stehen zur Wahl. */
export const waehlbareLaender = (d: Daten): Land[] =>
  d.laender.filter((l) => d.abdeckung.some((a) => a.land === l.id))

/** Zuständigkeiten für die Wertung (siehe bewertePartei). */
export const ebenenFuer = (d: Daten, land: string | null): Ebenen => ({
  land,
  ursachen: d.ursachen,
  landesprogramme: d.landesprogramme,
})

/** Zufällige Sitzungs-ID nur für das Rate-Limit – ohne Bezug zu einer Person. */
let sitzungImSpeicher: string | null = null
function sitzung(): string {
  try {
    const vorhanden = sessionStorage.getItem('wl-sitzung')
    if (vorhanden) return vorhanden
    const neu = crypto.randomUUID()
    sessionStorage.setItem('wl-sitzung', neu)
    return neu
  } catch {
    sitzungImSpeicher ??= crypto.randomUUID()
    return sitzungImSpeicher
  }
}

export class AnalyseFehler extends Error {}

/**
 * Neutraler Fallback für `parteien` im Request-Body der Edge Function `analyse` (Blind-Duell):
 * `analyse` nutzt `parteien` für die Einordnung nicht, aber ältere, noch nicht neu ausgerollte
 * Edge-Function-Fassungen verlangen zwei unterschiedliche ganze Zahlen.
 */
export const BLIND_PARTEIEN_FALLBACK: [number, number] = [1, 2]

/** Baut den Request-Body für die Edge Function `analyse` inkl. neutralem Fallback im Blind-Duell. */
export function analyseAnfrageBody(
  anfrage: Omit<AnalyseAnfrage, 'sitzung'>,
  sitzungId: string,
  zugang: string | null = null,
): AnalyseAnfrage {
  return {
    ...anfrage,
    parteien: anfrage.parteien ?? BLIND_PARTEIEN_FALLBACK,
    sitzung: sitzungId,
    ...(zugang ? { zugang } : {}),
  }
}

export async function analysiere(
  daten: Daten,
  anfrage: Omit<AnalyseAnfrage, 'sitzung'>,
): Promise<AnalyseAntwort> {
  if (daten.quelle === 'mock' || !supabase) {
    if (anfrage.auswahl) return antwortAusAuswahl(anfrage.auswahl, daten.themen, daten.ursachen)
    return analysiereAsync(anfrage.verlauf, daten.themen, daten.ursachen, {
      instrumente: daten.instrumente,
      massnahmen: daten.massnahmen,
      land: anfrage.seiten.map((s) => s.land),
      haltungen: kartenHaltungen(daten),
    })
  }
  const zugang = daten.testphase ? gespeicherterZugang() : null
  const { data, error } = await supabase.functions.invoke<AnalyseAntwort>('analyse', {
    body: analyseAnfrageBody(anfrage, sitzung(), zugang),
  })
  if (error) {
    // Fehlertext der Funktion anzeigen, wenn vorhanden.
    let text = 'Die Einordnung hat gerade nicht geklappt. Bitte versuch es noch einmal.'
    const antwort = (error as { context?: Response }).context
    try {
      const body = await antwort?.json()
      if (body?.fehler) text = body.fehler
    } catch {
      // Antwort ohne JSON – Standardtext behalten.
    }
    // Fehlercode anhängen, damit sich die Ursache ohne Browser-Konsole eingrenzen lässt.
    const code = antwort instanceof Response ? antwort.status : 'Netzwerk'
    throw new AnalyseFehler(`${text} (Fehlercode ${code})`)
  }
  if (!data) throw new AnalyseFehler('Leere Antwort von der Einordnung.')
  return data
}

export class VorschlagFehler extends Error {}

/** Gibt es eine Datenbank, an die Themenvorschläge gehen können? (Beispieldaten ohne Supabase: nein.) */
export const vorschlagMoeglich = (): boolean => supabase !== null

/**
 * Themenvorschlag ohne KI (Edge Function `vorschlag`): Nur der Text geht an die Datenbank – ohne Bezug zum Spiel,
 * zu Parteien oder Eingaben. Die Sitzungs-ID dient nur dem Rate-Limit und wird nicht mit dem Text gespeichert.
 */
export async function schlageThemaVor(text: string): Promise<void> {
  if (!supabase) throw new VorschlagFehler('Vorschläge gehen nur in der Online-Version des Spiels.')
  const { error } = await supabase.functions.invoke('vorschlag', { body: { text, sitzung: sitzung() } })
  if (!error) return
  let meldung = 'Das hat gerade nicht geklappt. Bitte versuch es noch einmal.'
  try {
    const body = await (error as { context?: Response }).context?.json()
    if (body?.fehler) meldung = body.fehler
  } catch {
    // Antwort ohne JSON – Standardtext behalten.
  }
  throw new VorschlagFehler(meldung)
}
