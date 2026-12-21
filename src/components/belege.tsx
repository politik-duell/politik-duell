import type { Massnahme } from '../data/types'

function seitenText(url: string, land: boolean) {
  const seite = /#page=(\d+)/.exec(url)?.[1]
  const name = land ? 'Landesprogramm' : 'Programm'
  return seite ? `${name}, S. ${seite}` : name
}

export const KI_HINWEIS = 'Vorläufige KI-Bewertung – noch nicht von Menschen geprüft'
/** Bewertung, die eine KI ohne Parteinamen entworfen hat und die noch kein Mensch geprüft hat (nur Testphase). */
export const KI_ENTWURF = 'KI-Entwurf'
/** KI-Entwurf, dessen Werte mit Kenntnis der Partei vergeben oder geändert wurden (oder vor der Blindbewertung entstanden). */
export const NICHT_BLIND = 'KI-Entwurf, nicht blind'
/**
 * Kurzes Kennzeichen an Ergebnissen, die (teilweise) auf ungeprüften KI-Entwürfen beruhen. Wie der Entwurf
 * entstanden ist (blind oder nicht), steht bei jeder Maßnahme in der Rechnung (`ENTWURF_BLIND`, `ENTWURF_NICHT_BLIND`).
 */
export const VORLAEUFIG = 'vorläufig'
/** Kurzer Hinweis unter einem vorläufigen Ergebnis – Einzelheiten stehen bei den Maßnahmen. */
export const VORLAEUFIG_ERKLAERUNG =
  'Eine KI hat die Maßnahmen nach der offenen Methode bewertet; Menschen prüfen die Werte noch. Zitat und Seite im ' +
  'Programm lassen sich über die Links prüfen.'
/** Herkunft eines KI-Entwurfs für die Rechnung einer Maßnahme (`blind` oder alles andere). */
export const ENTWURF_BLIND = 'KI-Entwurf ohne Kenntnis der Partei, noch nicht von Menschen geprüft'
export const ENTWURF_NICHT_BLIND =
  'KI-Entwurf mit Kenntnis der Partei oder vor der Blindbewertung entstanden, noch nicht von Menschen geprüft'
/** Erklärung beider Kennzeichen – überall, wo sie erscheinen, im selben Wortlaut. */
export const KI_ENTWURF_ERKLAERUNG =
  '„KI-Entwurf“ heißt: Eine KI hat die Maßnahme nach der offenen Methode bewertet, ohne die Partei zu kennen; ' +
  'Menschen haben die Werte noch nicht geprüft.'
export const NICHT_BLIND_ERKLAERUNG =
  '„Nicht blind“ heißt: Diese Werte wurden mit Kenntnis der Partei vergeben oder geändert, nicht ohne Parteinamen.'

export type BewertungsStufe = Massnahme['wirksamkeit']

/** Anzeige, wenn keine qualitative Einschätzung in den Daten vorliegt. */
export const KEINE_EINSCHAETZUNG = 'keine Einschätzung vorliegend'

/** Wirksamkeit in Worten entlang docs/methode.md (Stufe 0–3; die Ziffer steht daneben und in der Rechnung). */
export const WIRKSAMKEIT_TEXT: Record<BewertungsStufe, string> = {
  0: 'hilft nicht',
  1: 'hilft kaum',
  2: 'hilft spürbar',
  3: 'hilft stark',
}

/** Umsetzbarkeit in Worten entlang docs/methode.md (Stufe 0–3; die Ziffer steht daneben und in der Rechnung). */
export const UMSETZBARKEIT_TEXT: Record<BewertungsStufe, string> = {
  0: 'derzeit nicht umsetzbar',
  1: 'nur mit großen Hürden',
  2: 'umsetzbar mit Aufwand',
  3: 'in einer Wahlperiode realistisch',
}

export function hatBewertungsStufe(wert: BewertungsStufe | null | undefined): wert is BewertungsStufe {
  return wert === 0 || wert === 1 || wert === 2 || wert === 3
}

export function wirksamkeitText(wert: BewertungsStufe | null | undefined): string {
  return hatBewertungsStufe(wert) ? WIRKSAMKEIT_TEXT[wert] : KEINE_EINSCHAETZUNG
}

export function umsetzbarkeitText(wert: BewertungsStufe | null | undefined): string {
  return hatBewertungsStufe(wert) ? UMSETZBARKEIT_TEXT[wert] : KEINE_EINSCHAETZUNG
}

export interface PruefStatusInfo {
  /** Kurze, ehrliche Kennzeichnung (z. B. „KI-Entwurf“, „Menschlich geprüft“, „Prüfung offen“). */
  label: string
  /** Kurze Erläuterung ohne einen Prüfstand zu suggerieren, den die Daten nicht belegen. */
  text: string
  /** true, wenn noch nicht abschließend von Menschen geprüft. */
  vorlaeufig: boolean
}

/**
 * Prüfstatus der fachlichen Bewertung (Wirksamkeit, Umsetzbarkeit, Begründung) – parteineutral.
 * Klar getrennt von der Quellenprüfung (Zitat & Programmseite).
 */
export function bewertungPruefStatus(info: {
  geprueft?: boolean
  ki_entwurf?: boolean
  nicht_blind?: boolean
}): PruefStatusInfo {
  if (info.ki_entwurf) {
    return {
      label: info.nicht_blind ? NICHT_BLIND : KI_ENTWURF,
      text: info.nicht_blind ? ENTWURF_NICHT_BLIND : ENTWURF_BLIND,
      vorlaeufig: true,
    }
  }
  if (info.geprueft) {
    return {
      label: 'Menschlich geprüft',
      text: 'Fachliche Einordnung von unabhängigen Prüfenden nach offener Methode geprüft.',
      vorlaeufig: false,
    }
  }
  return {
    label: 'Prüfung offen',
    text: 'Für diese fachliche Bewertung ist noch keine menschliche Prüfung hinterlegt.',
    vorlaeufig: true,
  }
}

/**
 * Prüfstatus der Quellenprüfung (Zitat & Programmseite) für eine einzelne Maßnahme.
 * Klar getrennt von der fachlichen Bewertung.
 */
export function quellenPruefStatus(massnahme: Pick<Massnahme, 'geprueft' | 'ki_entwurf'>): PruefStatusInfo {
  if (massnahme.geprueft && !massnahme.ki_entwurf) {
    return {
      label: 'Quelle geprüft',
      text: 'Zitat und Programmseite wurden geprüft und lassen sich über den Programmlink nachlesen.',
      vorlaeufig: false,
    }
  }
  if (massnahme.ki_entwurf) {
    return {
      label: KI_ENTWURF,
      text: 'Programmstelle als KI-Entwurf erfasst – noch nicht abschließend von Menschen geprüft. Bitte über den Programmlink selbst prüfen.',
      vorlaeufig: true,
    }
  }
  return {
    label: 'Prüfung offen',
    text: 'Quellenprüfung noch nicht als abgeschlossen markiert – bitte über den Programmlink selbst prüfen.',
    vorlaeufig: true,
  }
}

export function MassnahmeBelege({ massnahme }: { massnahme: Massnahme }) {
  return (
    <span className="belege">
      <a href={massnahme.beleg_programm_url} target="_blank" rel="noopener noreferrer">
        {seitenText(massnahme.beleg_programm_url, !!massnahme.land)}
      </a>
      {massnahme.beleg_studie_url && (
        <>
          {' · '}
          <a href={massnahme.beleg_studie_url} target="_blank" rel="noopener noreferrer">
            Studie
          </a>
        </>
      )}
    </span>
  )
}

/** Link ins Programm mit Seitenangabe („Programm, S. 12“) – etwa für Positionen in der Haltungskarte. */
export function ProgrammLink({ url, land = false }: { url: string; land?: boolean }) {
  return (
    <span className="belege">
      <a href={url} target="_blank" rel="noopener noreferrer">
        {seitenText(url, land)}
      </a>
    </span>
  )
}

/** Link auf eine unabhängige Studie – parteineutral, auch vor der Auflösung im Blind-Duell nutzbar. */
export function StudienLink({ url, label = 'Unabhängige Studie', verdeckt = false }: {
  url: string
  label?: string
  verdeckt?: boolean
}) {
  // Auch eine unabhängige Quelle kann im Link eine Partei nennen (z. B. Instrument 7641).
  if (verdeckt && /\b(cdu|csu|spd|afd|fdp|bsw|gr[üu]e?nen?|linke|volt)\b/i.test(url)) {
    return <span>Studienlink nach der Auflösung</span>
  }
  return (
    <span className="belege">
      <a href={url} target="_blank" rel="noopener noreferrer">
        {label}
      </a>
    </span>
  )
}
