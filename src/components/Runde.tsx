import { useEffect, useRef, useState } from 'react'
import { useDaten } from '../data/kontext'
import { analysiere, AnalyseFehler, waehlbareLaender, type Daten } from '../data/quelle'
import type { AnalyseAntwort, Nachricht, Seite } from '../data/types'
import { forderungskarte } from '../logic/forderung'
import { haltungskarte } from '../logic/haltung'
import { zufallsBeispiel, type BeispielArt } from '../logic/zufall'
import {
  erstelleBlindRundenErgebnis,
  erstelleForderungsErgebnis,
  erstelleHaltungsErgebnis,
  erstelleRundenErgebnis,
  mitKarte,
  type Karte,
  type RundenErgebnis,
  type SpielModus,
  type Spieler,
} from '../spiel'
import { VorschlagFormular } from './ThemaVorschlag'
import { KiBlase } from './KiText'
import { UrsachenAuswahl } from './UrsachenAuswahl'

/** Fester Satz zu einer Haltung, wenn die KI keine eigene Rückmeldung liefert. */
const WERT_ANTWORT =
  'Das ist eine persönliche Haltung – darüber kann man verschieden denken. ' +
  'Magst du erzählen, wo dir das im Alltag begegnet?'

/**
 * Grenze (Abwertung, Gewalt, Beleidigung): ohne Belehrung, ohne Wiedergabe, ohne Karte – nur die Einladung
 * zu einem Alltagsproblem. Das Thema bleibt offen.
 */
const GRENZE_ANTWORT = 'Darauf geht das Spiel nicht ein. Magst du ein Problem aus deinem Alltag nennen?'

/** Nach einem Pauschalurteil ohne Alltagsproblem: das Urteil nicht als „Forderung“ bestätigen. */
const PAUSCHAL_ANTWORT = 'Verglichen werden hier Lösungen für konkrete Alltagsprobleme. Magst du eins nennen?'

/**
 * Fester Satz zu einer Forderung ohne Alltagsproblem nach zwei Nachfragen (neues Problem möglich) –
 * wenn die KI keine eigene Rückmeldung liefert.
 */
function forderungAntwort(themaName: string | null): string {
  return (
    'Deine Forderung haben wir verstanden' +
    (themaName ? ` – sie gehört zum Thema „${themaName}“` : '') +
    '. Verglichen werden hier Lösungen für konkrete Alltagsprobleme. Magst du eins nennen?'
  )
}

/**
 * Nach „Nichts davon passt“: sagen, dass das Thema da ist, nur dieser Teil noch fehlt, und zu einem neuen Problem einladen.
 * Gespeichert wird nichts; wer möchte, schlägt das Fehlende ausdrücklich vor (Formular darunter).
 */
function passtNichtAntwort(themaName: string | null): string {
  return (
    (themaName
      ? `Danke – das Thema „${themaName}“ gibt es, aber genau dieses Problem ist dort noch nicht erfasst.`
      : 'Danke – genau dieses Problem ist noch nicht erfasst.') +
    ' Magst du ein anderes nennen? Oder schlag vor, was fehlt.'
  )
}

/**
 * Problem ohne passendes Thema im Katalog: Das Spiel lädt zu einem anderen Problem oder einem Themenvorschlag ein.
 * Gespeichert wird nichts.
 */
const UNBEKANNT_ANTWORT =
  'Dazu haben wir noch keine Daten im Katalog. Magst du ein anderes Problem nennen? Oder schlag vor, was fehlt.'

/** Dasselbe, wenn die KI verwandte Themen nennt: Die Person kann eins antippen und dessen Ursachen ansehen. */
const VERWANDT_ANTWORT =
  'Genau dieses Problem haben wir noch nicht im Katalog. Vielleicht passt eins dieser Themen? Sonst nenn ein anderes Problem oder schlag vor, was fehlt.'

/**
 * Schalter „nur Alltagsprobleme“ fürs Zufallsbeispiel: gilt für alle Themen bis zum Neuladen. Bewusst nicht im
 * Browser gespeichert – sonst bräuchte es einen Eintrag in der Datenschutzerklärung (§ 25 TDDDG).
 */
let nurProblemeGewaehlt = false
const liesNurProbleme = () => nurProblemeGewaehlt
const merkeNurProbleme = (an: boolean) => {
  nurProblemeGewaehlt = an
}

/** Was das Zufallsbeispiel in der Eingabe ist – damit klar ist, was das Spiel damit macht. */
const BEISPIEL_TEXT: Record<BeispielArt, string> = {
  problem: 'Beispiel-Problem aus der Datenbank (zeigt Lösungswege)',
  forderung: 'Beispiel-Forderung aus der Datenbank (Nachfrage und direkter Abschluss möglich)',
  wert: 'Beispiel-Haltung aus der Datenbank (Nachfrage und direkter Abschluss möglich)',
}

/** Erkannte Forderung mit gültiger Forderungskarte für den direkten Abschluss (#161). */
export interface DirektForderung {
  instrument_id: number
  thema_id: number
}

export type AnalyseDirektSchritt =
  | { aktion: 'direkt_forderung'; forderung: DirektForderung }
  | { aktion: 'direkt_haltung'; haltung_id: number }
  | { aktion: 'weiter'; forderung: DirektForderung | null; haltung_id: number | null }

/**
 * Entscheidet nach einer KI-Analyse, ob eine erkannte Forderung (`instrument_id`) oder Haltung (`haltung_id`)
 * unmittelbar in die passende Auflösung führt (nach ausgeschöpfter Rückfrage ohne Alltagsproblem) oder ob die
 * Rückfrage nach dem konkreten Alltagsproblem der Hauptweg bleibt – mit sekundärem Knopf „Direkt … anschauen“ (#161).
 */
export function entscheideDirektAbschluss(
  analyse: AnalyseAntwort,
  daten: Daten,
  laender: (string | null)[],
  bisher: { forderung: DirektForderung | null; haltung: number | null; imGespraech: boolean },
): AnalyseDirektSchritt {
  if (analyse.typ === 'forderung') {
    const karte = analyse.instrument_id != null ? forderungskarte(daten, analyse.instrument_id, laender) : null
    const erkannt: DirektForderung | null = karte
      ? { instrument_id: analyse.instrument_id!, thema_id: analyse.thema_id ?? karte.instrument.thema_id }
      : bisher.imGespraech
        ? bisher.forderung
        : null
    if (erkannt && !analyse.nachfrage) {
      return { aktion: 'direkt_forderung', forderung: erkannt }
    }
    return { aktion: 'weiter', forderung: erkannt, haltung_id: null }
  }
  if (analyse.typ === 'wert') {
    const haltungId =
      analyse.haltung_id != null && haltungskarte(daten, analyse.haltung_id) ? analyse.haltung_id : null
    if (!analyse.nachfrage && haltungId !== null && bisher.haltung === haltungId) {
      return { aktion: 'direkt_haltung', haltung_id: haltungId }
    }
    if (!analyse.nachfrage && haltungId === null && bisher.imGespraech && bisher.haltung !== null) {
      return { aktion: 'direkt_haltung', haltung_id: bisher.haltung }
    }
    return { aktion: 'weiter', forderung: null, haltung_id: haltungId }
  }
  if (analyse.typ === 'grenze') {
    return { aktion: 'weiter', forderung: null, haltung_id: null }
  }
  return { aktion: 'weiter', forderung: bisher.forderung, haltung_id: null }
}

/** Zwei sich kreuzende Pfeile (Zufallswiedergabe) – eigenes Symbol. */
function ShuffleSymbol() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" className="symbol">
      <path
        d="M3 6h3.5c2 0 3.2 1 4.3 2.7l2.4 3.6c1.1 1.7 2.3 2.7 4.3 2.7H20M3 18h3.5c1.5 0 2.5-.6 3.4-1.6M13.6 7.6c.9-1 1.9-1.6 3.4-1.6H20M17.5 3.5 20 6l-2.5 2.5M17.5 15.5 20 18l-2.5 2.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

const spielerTexte = (v: Nachricht[]) => v.filter((n) => n.von === 'spieler').map((n) => n.text)

export function Runde({
  nr,
  modus = 'parteien',
  spieler,
  land = null,
  onLandChange,
  startThemaId = null,
  onErgebnis,
}: {
  nr: number
  modus?: SpielModus
  spieler: [Spieler, Spieler] | null
  /** Optionales Bundesland im Blind-Duell (wird beim Weiterspielen beibehalten). */
  land?: string | null
  onLandChange?: (land: string | null) => void
  /** Optionales Start-Thema (z. B. nach Klick auf ein verwandtes Alltagsthema einer Haltungskarte). */
  startThemaId?: number | null
  onErgebnis: (r: RundenErgebnis) => void
}) {
  // Nach einem Neustart gehört selbst eine neue erste Runde nicht mehr zu dieser Anfrage.
  const aktiv = useRef(true)
  useEffect(() => {
    aktiv.current = true
    return () => { aktiv.current = false }
  }, [])

  const [verlauf, setVerlauf] = useState<Nachricht[]>([])
  /**
   * Gespräch des letzten Versuchs, der noch nicht abgeschlossen wurde (Haltung, Forderung, Grenze): bleibt oben stehen,
   * damit man sieht, was man eingegeben hat – bis zur nächsten Eingabe. Geht nicht an die KI.
   */
  const [vorher, setVorher] = useState<Nachricht[]>([])
  const [hinweis, setHinweis] = useState<string | null>(null)
  /**
   * Nachfrage der KI mit Ursachen zum Antippen: Zuerst gibt es nur die Auswahl (ein Weg). Wer lieber schreibt, blendet
   * Nachfrage und Eingabefeld ein – dann ohne Auswahl, bis man zurückgeht oder absendet.
   */
  const [selbstSchreiben, setSelbstSchreiben] = useState(false)
  /** Kurze, ungeprüfte Einschätzung der KI zu einem Problem ohne Thema im Katalog (ohne Punkte und Links). */
  const [einschaetzung, setEinschaetzung] = useState<string | null>(null)
  /** Kein Thema passt: verwandte Themen zum Antippen – ohne Vorauswahl, gewertet wird erst nach bestätigten Ursachen. */
  const [verwandt, setVerwandt] = useState<number[]>([])
  /** Stammt `hinweis` von der KI (Rückmeldung) oder ist es ein fester Satz des Spiels? */
  const [hinweisVonKi, setHinweisVonKi] = useState(false)
  const [eingabe, setEingabe] = useState('')
  const [denkt, setDenkt] = useState(false)
  const [fehler, setFehler] = useState<string | null>(null)
  /** Nach „Nichts davon passt“: Formular „Thema vorschlagen“ gleich offen zeigen. */
  const [vorschlagen, setVorschlagen] = useState(false)
  /**
   * Stand vor „Nichts davon passt“, damit man zur Auswahl zurückkann (bis zur nächsten Eingabe). Nur im Speicher
   * der Seite, geht nirgendwohin.
   */
  const [vorPasstNicht, setVorPasstNicht] = useState<{
    verlauf: Nachricht[]
    vorher: Nachricht[]
    angebot: NonNullable<typeof angebot>
    zusammenfassung: string | null
    hinweis: string | null
    hinweisVonKi: boolean
  } | null>(null)
  /**
   * Bestätigung (docs/plan-zuordnung.md): das Thema, dessen Ursachen gerade zum Antippen stehen – mit den von der KI
   * vorgeschlagenen Ursachen, wenn sie sicher war.
   */
  const [angebot, setAngebot] = useState<{
    thema_id: number
    vorauswahl: number[]
    /** Symptomgruppe, deren Ursachen vorausgewählt sind (docs/plan-symptome.md). */
    symptom?: number
    /** Eine Ursache passt nur teilweise: was abweicht. */
    abweichung?: string
  } | null>(() => (startThemaId !== null ? { thema_id: startThemaId, vorauswahl: [] } : null))
  /**
   * Neutrale Zusammenfassung der KI zu einem geschilderten Problem – für die Anzeige nach einer Auswahl.
   * Bei einer Forderung bleibt sie leer: Dann steht das Thema mit den gewählten Ursachen als Problem da.
   */
  const [zusammenfassung, setZusammenfassung] = useState<string | null>(null)
  /**
   * Erkannte Forderung mit gültiger Forderungskarte: bietet den sekundären Knopf „Direkt diese Forderung anschauen“
   * und erscheint zusätzlich in der Auflösung, wenn danach ein Alltagsproblem bestätigt wird.
   */
  const [forderung, setForderung] = useState<DirektForderung | null>(null)
  /** Erkannte Haltung mit gültiger Haltungskarte: bietet den sekundären Knopf „Direkt diese Haltung anschauen“. */
  const [haltung, setHaltung] = useState<number | null>(null)
  /** Karten dieses Themas für den Endbildschirm („Worüber ihr gesprochen habt“). */
  const [karten, setKarten] = useState<Karte[]>([])
  /** Art des Zufallsbeispiels, das gerade in der Eingabe steht (bis man es ändert oder absendet). */
  const [beispiel, setBeispiel] = useState<BeispielArt | null>(null)
  const daten = useDaten()

  const istBlind = modus === 'blind' || !spieler
  const aktivesLand = spieler ? spieler[0].land : land
  const seiten: [Seite, Seite] = spieler
    ? (spieler.map(({ land: l }) => ({ land: l })) as [Seite, Seite])
    : [{ land: aktivesLand }, { land: aktivesLand }]
  const laender = seiten.map((s) => s.land)
  const parteiIds: [number, number] | null = spieler ? [spieler[0].partei.id, spieler[1].partei.id] : null
  const laenderOptionen = istBlind ? waehlbareLaender(daten) : []
  const [nurProbleme, setNurProbleme] = useState(liesNurProbleme)
  const beispielOptionen = { parteiIds, laender, mitHaltung: haltung === null, nurProbleme }

  function baueProblemErgebnis(
    analyse: AnalyseAntwort,
    extra: { forderung?: RundenErgebnis['forderung']; karten?: Karte[] },
  ): RundenErgebnis {
    if (istBlind || !spieler) {
      return erstelleBlindRundenErgebnis(analyse, nr, aktivesLand, daten, extra)
    }
    return erstelleRundenErgebnis(analyse, nr, spieler, daten, extra)
  }

  function wuerfeln() {
    const b = zufallsBeispiel(daten, beispielOptionen, eingabe.trim() || null)
    if (!b) return
    setEingabe(b.text)
    setBeispiel(b.art)
  }

  /** Sekundärer Direktweg: erkannte Forderung unmittelbar als vollständiges Einzelduell in der Auflösung öffnen. */
  function forderungAbschliessen() {
    if (!forderung || denkt) return
    const eingaben = spielerTexte(verlauf.length ? verlauf : vorher)
    onErgebnis(
      erstelleForderungsErgebnis(forderung.instrument_id, nr, spieler, daten, {
        themaId: forderung.thema_id,
        eingaben,
        karten,
        land: aktivesLand,
        modus: istBlind ? 'blind' : 'parteien',
      }),
    )
  }

  /** Sekundärer Direktweg: erkannte Haltung unmittelbar als vollständiges Einzelduell in der Auflösung öffnen. */
  function haltungAbschliessen() {
    if (haltung === null || denkt) return
    const eingaben = spielerTexte(verlauf.length ? verlauf : vorher)
    onErgebnis(
      erstelleHaltungsErgebnis(haltung, nr, daten, {
        eingaben,
        karten,
        modus: istBlind ? 'blind' : 'parteien',
      }),
    )
  }

  async function absenden(e: { preventDefault(): void }) {
    e.preventDefault()
    const text = eingabe.trim()
    if (!text || denkt) return
    const neu: Nachricht[] = [...verlauf, { von: 'spieler', text }]
    const vorherAlt = vorher
    const forderungAlt = forderung
    const haltungAlt = haltung
    const imGespraech = verlauf.length > 0
    setVerlauf(neu)
    setVorher([])
    setEingabe('')
    setBeispiel(null)
    setHinweis(null)
    setHinweisVonKi(false)
    setEinschaetzung(null)
    setVerwandt([])
    setSelbstSchreiben(false)
    setVorPasstNicht(null)
    setFehler(null)
    setAngebot(null)
    setVorschlagen(false)
    setDenkt(true)
    let analyse: AnalyseAntwort
    try {
      analyse = await analysiere(daten, {
        verlauf: neu,
        seiten,
        ...(parteiIds ? { parteien: parteiIds } : {}),
      })
    } catch (err) {
      // Eingabe zurückgeben, damit sie erneut gesendet werden kann.
      setVerlauf(verlauf)
      setVorher(vorherAlt)
      setEingabe(text)
      setFehler(err instanceof AnalyseFehler ? err.message : 'Die Einordnung hat gerade nicht geklappt.')
      return
    } finally {
      setDenkt(false)
    }

    if (!aktiv.current) return
    const schritt = entscheideDirektAbschluss(analyse, daten, laender, {
      forderung: forderungAlt,
      haltung: haltungAlt,
      imGespraech,
    })

    let rundenKarten = karten
    if (schritt.aktion === 'direkt_forderung') {
      rundenKarten = mitKarte(rundenKarten, { art: 'forderung', instrument_id: schritt.forderung.instrument_id })
      setKarten(rundenKarten)
      onErgebnis(
        erstelleForderungsErgebnis(schritt.forderung.instrument_id, nr, spieler, daten, {
          themaId: schritt.forderung.thema_id,
          zusammenfassung: analyse.zusammenfassung || undefined,
          eingaben: spielerTexte(neu),
          karten: rundenKarten,
          land: aktivesLand,
          modus: istBlind ? 'blind' : 'parteien',
        }),
      )
      return
    }
    if (schritt.aktion === 'direkt_haltung') {
      rundenKarten = mitKarte(rundenKarten, { art: 'haltung', haltung_id: schritt.haltung_id })
      setKarten(rundenKarten)
      onErgebnis(
        erstelleHaltungsErgebnis(schritt.haltung_id, nr, daten, {
          zusammenfassung: analyse.zusammenfassung || undefined,
          eingaben: spielerTexte(neu),
          karten: rundenKarten,
          modus: istBlind ? 'blind' : 'parteien',
        }),
      )
      return
    }

    setForderung(schritt.forderung)
    setHaltung(schritt.haltung_id)
    if (schritt.forderung) {
      rundenKarten = mitKarte(rundenKarten, { art: 'forderung', instrument_id: schritt.forderung.instrument_id })
    }
    if (schritt.haltung_id !== null) {
      rundenKarten = mitKarte(rundenKarten, { art: 'haltung', haltung_id: schritt.haltung_id })
    }

    if (analyse.typ === 'grenze') {
      // Die Eingabe bleibt zum Nachlesen stehen (die Antwort gibt sie nicht wieder).
      setVerlauf([])
      setVorher(neu)
      setZusammenfassung(null)
      setHinweis(GRENZE_ANTWORT)
      setKarten(rundenKarten)
      return
    }

    // Nachfrage bei einer Forderung, einer Haltung oder wenn keine Ursache erkennbar ist – mit erkanntem Thema
    // zusätzlich dessen Ursachen zum Antippen (nicht bei Pauschalurteilen über Gruppen).
    if (analyse.nachfrage) {
      setVerlauf([...neu, { von: 'ki', text: analyse.nachfrage }])
      setAngebot(
        analyse.pauschal || analyse.thema_id === null
          ? null
          : {
              thema_id: analyse.thema_id,
              vorauswahl: [],
              ...(analyse.abweichung ? { abweichung: analyse.abweichung } : {}),
            },
      )
      setZusammenfassung(analyse.typ === 'problem' ? analyse.zusammenfassung || null : null)
    } else if (analyse.typ === 'wert' || analyse.typ === 'forderung') {
      // Rückfrage nach dem konkreten Alltagsproblem bleibt der Hauptweg; bekannte Haltungen bieten daneben den
      // direkten Abschluss über „Direkt diese Haltung anschauen“.
      const thema = daten.themen.find((t) => t.id === analyse.thema_id)?.name ?? null
      setVerlauf([])
      setVorher(neu)
      setZusammenfassung(null)
      setHinweis(
        analyse.rueckmeldung ||
          (analyse.typ === 'wert' ? WERT_ANTWORT : analyse.pauschal ? PAUSCHAL_ANTWORT : forderungAntwort(thema)),
      )
      setHinweisVonKi(Boolean(analyse.rueckmeldung))
    } else if (analyse.typ === 'problem' && analyse.thema_id !== null && analyse.ursachen_ids.length > 0) {
      // Bestätigung: die Ursachen der KI vorausgewählt (sie war sicher).
      setAngebot({ thema_id: analyse.thema_id, vorauswahl: analyse.ursachen_ids, symptom: analyse.symptom })
      setZusammenfassung(analyse.zusammenfassung || null)
    } else if (!daten.themen.some((t) => t.id === analyse.thema_id)) {
      // Thema nicht im Katalog: das Spiel lädt zu einem anderen Problem oder einem Themenvorschlag ein.
      setVerlauf([])
      setVorher(neu)
      setZusammenfassung(null)
      setEinschaetzung(analyse.einschaetzung || null)
      const nahe = (analyse.thema_kandidaten ?? []).filter((id) => daten.themen.some((t) => t.id === id))
      setVerwandt(nahe)
      setHinweis(nahe.length ? VERWANDT_ANTWORT : UNBEKANNT_ANTWORT)
      setHinweisVonKi(false)
      setVorschlagen(true)
    } else {
      onErgebnis({
        ...baueProblemErgebnis(analyse, {
          ...(schritt.forderung ? { forderung: schritt.forderung } : {}),
          karten: rundenKarten,
        }),
        eingaben: spielerTexte(neu),
      })
    }
    setKarten(rundenKarten)
  }

  /**
   * „Nichts davon passt“: ohne Anfrage an den Server – gespeichert wird nichts. Danach kann ein
   * neues Problem genannt oder das Fehlende ausdrücklich vorgeschlagen werden.
   */
  function passtNicht(themaId: number) {
    if (denkt) return
    const gespraech = verlauf.length ? verlauf : vorher
    setFehler(null)
    const name = daten.themen.find((t) => t.id === themaId)?.name
    if (angebot) setVorPasstNicht({ verlauf, vorher, angebot, zusammenfassung, hinweis, hinweisVonKi })
    setVerlauf([])
    setVorher(gespraech)
    setAngebot(null)
    setZusammenfassung(null)
    setHinweis(passtNichtAntwort(name ?? null))
    setVorschlagen(true)
    setHinweisVonKi(false)
  }

  /** Zurück zur Auswahl vor „Nichts davon passt“ – ohne neue Anfrage. */
  function zurueckZurAuswahl() {
    if (!vorPasstNicht || denkt) return
    setVerlauf(vorPasstNicht.verlauf)
    setVorher(vorPasstNicht.vorher)
    setAngebot(vorPasstNicht.angebot)
    setZusammenfassung(vorPasstNicht.zusammenfassung)
    setHinweis(vorPasstNicht.hinweis)
    setHinweisVonKi(vorPasstNicht.hinweisVonKi)
    setVorschlagen(false)
    setVorPasstNicht(null)
  }

  /**
   * Angetippte Ursachen prüfen: ohne KI und ohne Speichern (die Edge Function prüft nur die Auswahl). `symptom`: die vorgeschlagene
   * Symptomgruppe – ihre Ursachen zählen nicht zur Höchstzahl.
   */
  async function auswaehlen(themaId: number, ursachenIds: number[], symptom?: number) {
    if (denkt) return
    setFehler(null)
    setDenkt(true)
    let analyse: AnalyseAntwort
    try {
      analyse = await analysiere(daten, {
        verlauf: [],
        seiten,
        ...(parteiIds ? { parteien: parteiIds } : {}),
        auswahl: { thema_id: themaId, ursachen_ids: ursachenIds, ...(symptom !== undefined ? { symptom } : {}) },
      })
    } catch (err) {
      setFehler(err instanceof AnalyseFehler ? err.message : 'Die Auswahl hat gerade nicht geklappt.')
      return
    } finally {
      setDenkt(false)
    }
    // Angetippt nach einer Nachfrage: das bisherige Gespräch; nach einer Haltung: die Haltung davor.
    const eingaben = spielerTexte(verlauf.length ? verlauf : vorher)
    // Die Kurzfassung der KI nur, wenn die Person ihren Vorschlag unverändert bestätigt hat – sonst die bestätigten
    // Sätze, damit Kurzfassung und bestätigte Ursachen einander nicht widersprechen (Hautarzt/Hausarzt).
    const vorschlag = angebot?.thema_id === themaId ? angebot.vorauswahl : []
    const unveraendert =
      vorschlag.length > 0 && vorschlag.length === ursachenIds.length && ursachenIds.every((id) => vorschlag.includes(id))
    onErgebnis({
      ...baueProblemErgebnis(
        { ...analyse, zusammenfassung: (unveraendert && zusammenfassung) || analyse.zusammenfassung },
        { ...(forderung ? { forderung } : {}), karten },
      ),
      ...(eingaben.length ? { eingaben } : {}),
    })
  }

  const angebotThema = angebot ? (daten.themen.find((t) => t.id === angebot.thema_id) ?? null) : null
  const verwandteThemen = verwandt.flatMap((id) => daten.themen.find((t) => t.id === id) ?? [])
  const haltungInfo = haltung !== null ? haltungskarte(daten, haltung) : null
  /**
   * Nur antippen, nicht tippen: Stehen die Ursachen zur Auswahl und wartet keine Rückfrage der KI auf Antwort, ist das
   * Eingabefeld ausgeblendet. „Nichts davon passt“ bringt es zurück.
   */
  const mitNachfrage = !!angebotThema && verlauf.at(-1)?.von === 'ki'
  const nurAuswahl = !!angebotThema && (!mitNachfrage || !selbstSchreiben)
  /** Die Nachfrage steht nur da, wenn man selbst schreibt – neben der Auswahl wäre sie eine zweite Aufforderung. */
  const sichtbarerVerlauf = mitNachfrage && !selbstSchreiben ? verlauf.slice(0, -1) : verlauf
  const angebotGruppe = angebot?.symptom !== undefined ? angebotThema?.symptome?.find((g) => g.nr === angebot.symptom) : undefined

  return (
    <main className="seite runde">
      <h2>Welches Alltagsproblem nervt dich?</h2>

      {istBlind && laenderOptionen.length > 0 && (
        <div className="blind-land-wahl">
          <label htmlFor="blind-land">Bundesland (optional, für Landesthemen)</label>
          <select
            id="blind-land"
            value={land ?? ''}
            onChange={(e) => onLandChange?.(e.target.value || null)}
            disabled={denkt}
          >
            <option value="">Nur Bundesprogramme</option>
            {laenderOptionen.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
          </select>
        </div>
      )}

      <div className="verlauf" aria-live="polite">
        {vorher.map((n, i) =>
          n.von === 'ki' ? (
            <KiBlase key={`v${i}`} erzeugt>
              {n.text}
            </KiBlase>
          ) : (
            <p key={`v${i}`} className={`blase blase-${n.von}`}>
              {n.text}
            </p>
          ),
        )}
        {einschaetzung && (
          <KiBlase erzeugt>
            <strong>Vorläufige Einschätzung (ungeprüft):</strong> {einschaetzung}
          </KiBlase>
        )}
        {hinweis && <KiBlase erzeugt={hinweisVonKi}>{hinweis}</KiBlase>}
        {sichtbarerVerlauf.map((n, i) =>
          n.von === 'ki' ? (
            <KiBlase key={i} erzeugt>
              {n.text}
            </KiBlase>
          ) : (
            <p key={i} className={`blase blase-${n.von}`}>
              {n.text}
            </p>
          ),
        )}
        {denkt && (
          <KiBlase erzeugt={false} className="denkt">
            Ich ordne das ein …
          </KiBlase>
        )}
        {fehler && (
          <p className="blase blase-fehler" role="alert">
            {fehler}
          </p>
        )}
      </div>

      {vorPasstNicht && (
        <button type="button" className="knopf-link zurueck-auswahl" onClick={zurueckZurAuswahl} disabled={denkt}>
          ← Zurück zur Auswahl
        </button>
      )}

      {verwandteThemen.length > 0 && !angebot && (
        <div className="haltung-themen haltung-themen-box">
          <h3>Verwandte Themen</h3>
          <ul className="haltung-themen-liste">
            {verwandteThemen.map((t) => (
              <li key={t.id}>
                <button
                  type="button"
                  className="ursache-chip"
                  disabled={denkt}
                  onClick={() => {
                    setAngebot({ thema_id: t.id, vorauswahl: [] })
                    setVerwandt([])
                    setEinschaetzung(null)
                    setHinweis(null)
                    setVorschlagen(false)
                  }}
                >
                  {t.name}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {vorschlagen && <VorschlagFormular offen />}

      {haltungInfo && !angebot && haltungInfo.themen.length > 0 && (
        <div className="haltung-themen haltung-themen-box">
          <h3>Welches Alltagsproblem hängt für dich damit zusammen?</h3>
          <ul className="haltung-themen-liste">
            {haltungInfo.themen.map((t) => (
              <li key={t.id}>
                <button
                  type="button"
                  className="ursache-chip"
                  disabled={denkt}
                  onClick={() => {
                    // Ein Tipp füllt das Eingabefeld nicht vor, sondern zeigt die Ursachen des Themas zum Antippen (A2).
                    setAngebot({ thema_id: t.id, vorauswahl: [] })
                    setZusammenfassung(null)
                  }}
                >
                  {t.name}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {angebot && angebotThema && mitNachfrage && selbstSchreiben && (
        <button type="button" className="knopf-link zurueck-auswahl" onClick={() => setSelbstSchreiben(false)} disabled={denkt}>
          ← Zurück zur Auswahl
        </button>
      )}

      {angebot && angebotThema && nurAuswahl && (
        <UrsachenAuswahl
          key={`${angebotThema.id}-${verlauf.length}-${angebot.vorauswahl.join(',')}`}
          thema={angebotThema}
          ursachen={daten.ursachen}
          vorauswahl={angebot.vorauswahl}
          gruppe={angebotGruppe}
          abweichung={angebot.abweichung}
          gesperrt={denkt}
          onWaehlen={(ids) =>
            auswaehlen(angebotThema.id, ids, angebotGruppe && ids.some((id) => angebotGruppe.ursachen_ids.includes(id)) ? angebotGruppe.nr : undefined)
          }
          onPasstNicht={() => passtNicht(angebotThema.id)}
        />
      )}
      {angebot && angebotThema && mitNachfrage && !selbstSchreiben && (
        <button type="button" className="knopf-link selbst-schreiben" onClick={() => setSelbstSchreiben(true)} disabled={denkt}>
          Lieber mit eigenen Worten antworten
        </button>
      )}

      {forderung && (
        <div className="forderung-knopf direkt-abschluss">
          <button type="button" className="knopf knopf-zweit" onClick={forderungAbschliessen} disabled={denkt}>
            Direkt diese Forderung anschauen
          </button>
        </div>
      )}

      {haltungInfo && (
        <div className="forderung-knopf direkt-abschluss">
          <button type="button" className="knopf knopf-zweit" onClick={haltungAbschliessen} disabled={denkt}>
            Direkt diese Haltung anschauen
          </button>
        </div>
      )}

      {!nurAuswahl && (
        <form className="eingabe" onSubmit={absenden}>
          <label htmlFor="problem" className="sr-only">
            Dein Problem
          </label>
          <textarea
            id="problem"
            rows={3}
            maxLength={500}
            placeholder="z. B. „Ich warte seit drei Monaten auf einen Termin beim Facharzt.“"
            value={eingabe}
            onChange={(e) => {
              setEingabe(e.target.value)
              setBeispiel(null)
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) absenden(e)
            }}
            disabled={denkt}
          />
          {beispiel && (
            <p className="meta" aria-live="polite">
              {BEISPIEL_TEXT[beispiel]} – mit „Senden“ einspielen oder vorher anpassen.
            </p>
          )}
          <div className="eingabe-knoepfe">
            {zufallsBeispiel(daten, beispielOptionen) && (
              <button
                type="button"
                className="knopf knopf-zweit"
                onClick={wuerfeln}
                disabled={denkt}
                title="Zufälliges Problem, Forderung oder Haltung, die das Spiel schon kennt"
              >
                <ShuffleSymbol />
                Zufallsbeispiel
              </button>
            )}
            <button className="knopf knopf-senden" type="submit" disabled={denkt || !eingabe.trim()}>
              Senden
            </button>
          </div>
          {zufallsBeispiel(daten, beispielOptionen) && (
            <label className="meta nur-probleme">
              <input
                type="checkbox"
                checked={nurProbleme}
                onChange={(e) => {
                  setNurProbleme(e.target.checked)
                  merkeNurProbleme(e.target.checked)
                }}
              />{' '}
              Beispiele nur mit Alltagsproblemen
            </label>
          )}
        </form>
      )}
      {!vorschlagen && !nurAuswahl && <VorschlagFormular anlass="Dein Thema fehlt im Spiel?" />}
    </main>
  )
}
