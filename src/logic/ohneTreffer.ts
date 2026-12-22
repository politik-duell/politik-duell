import type { ParteiAuswahl } from './auswahl'
import type { GenutztesProgramm, ParteiErgebnis } from './bewertung'

const datum = (iso: string) =>
  new Date(iso).toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' })

/** „Das Wahlprogramm (Stand …)“ bzw. „Das Landeswahlprogramm Sachsen-Anhalt (Stand …)“. */
function programmText(land: string | null, stand: string, landName: (id: string) => string) {
  return land ? `Das Landeswahlprogramm ${landName(land)} (Stand ${datum(stand)})` : `Das Wahlprogramm (Stand ${datum(stand)})`
}

/**
 * Vorschläge zum Thema, aber keine zu den gewerteten Ursachen: Ohne Erklärung klingt das, als hätte die Partei zum
 * geschilderten Problem nichts vorgeschlagen (#178). `erklaerung` zeigt die App auch, wo `lang` entfällt.
 */
function andereUrsachen(wer: string, verb: string) {
  return {
    kurz: 'Vorschläge zum Thema, aber keiner zu diesen Ursachen',
    lang: `${wer} ${verb} keine Maßnahme zu diesen Ursachen.`,
    erklaerung: 'Das Programm hat Vorschläge zu diesem Thema, sie setzen aber an anderen Ursachen an. Punkte gibt es nur für die Ursachen dieser Runde.',
  }
}

/**
 * Warum eine Partei in dieser Runde keine Maßnahme hat – Fälle, die sich für
 * Spieler:innen und für die Fairness deutlich unterscheiden. Immer als
 * überprüfbare Aussage über Programm und Stand, nie als „Partei hat nichts“.
 * Interne Fassung für `ParteiErgebnis` (Qualitätssicherung/Tests).
 */
export function ohneTreffer(
  e: ParteiErgebnis,
  landName: (id: string) => string = (id) => id,
): { kurz: string; lang: string; badge?: string; erklaerung?: string } | null {
  if (e.treffer.length > 0) return null
  if (!e.abdeckung) {
    const land = e.fehlt?.land ?? null
    if (e.fehlt?.grund === 'kein_landesprogramm' && land) {
      return {
        badge: 'kein Landesprogramm',
        kurz: 'kein aktuelles Landesprogramm',
        lang:
          `Für ${landName(land)} gibt es kein Wahlprogramm der laufenden Wahlperiode` +
          `${e.fehlt.begruendung ? ` (${e.fehlt.begruendung})` : ''}. Deshalb gibt es in dieser Runde keine Wertung.`,
      }
    }
    return {
      badge: 'noch nicht erfasst',
      kurz: 'noch nicht erfasst',
      lang: land
        ? `Das Landeswahlprogramm ${landName(land)} ist zu diesem Thema noch nicht ausgewertet. Deshalb gibt es in dieser Runde keine Wertung.`
        : `Das Wahlprogramm (Stand ${datum(e.partei.programm_stand)}) ist zu diesem Thema noch nicht ausgewertet. Deshalb gibt es in dieser Runde keine Wertung.`,
    }
  }
  const programme: GenutztesProgramm[] = e.programme.length
    ? e.programme
    : [{ land: null, url: e.partei.programm_url, stand: e.partei.programm_stand, abdeckung: e.abdeckung }]
  const saetze = programme.map((p) => programmText(p.land, p.stand, landName))
  const wer = saetze.map((t, i) => (i > 0 ? t.replace(/^Das /, 'das ') : t)).join(' und ')
  const verb = saetze.length > 1 ? 'enthalten' : 'enthält'
  if (e.abdeckung.art === 'keine') {
    return { kurz: 'nichts zum Thema im Programm', lang: `${wer} ${verb} keine Maßnahme zu diesem Thema.` }
  }
  return {
    ...andereUrsachen(wer, verb),
  }
}

/**
 * Transparenter Hinweis für eine Seite aus der fairen Auswahl (`ParteiAuswahl`):
 * erklärt fehlende Erfassung, fehlendes Landesprogramm oder fehlende Maßnahmen im durchsuchten Programm,
 * ohne einer Partei fehlende Daten als Niederlage auszulegen.
 */
export function abdeckungHinweis(
  seite: ParteiAuswahl,
  landName: (id: string) => string = (id) => id,
): { kurz: string; lang: string; badge?: string; erklaerung?: string } | null {
  if (seite.abdeckungStatus === 'kein_landesprogramm') {
    const fehlt = seite.fehlend.find((f) => f.grund === 'kein_landesprogramm') ?? seite.fehlend[0]
    const land = fehlt?.land ?? null
    return {
      badge: 'kein Landesprogramm',
      kurz: 'kein aktuelles Landesprogramm',
      lang: land
        ? `Für ${landName(land)} gibt es kein Wahlprogramm der laufenden Wahlperiode${fehlt?.begruendung ? ` (${fehlt.begruendung})` : ''}. Fehlende Programmdaten werden nicht gegen die Partei ausgelegt.`
        : 'Es liegt kein aktuelles Landeswahlprogramm vor. Fehlende Programmdaten werden nicht gegen die Partei ausgelegt.',
    }
  }

  if (seite.abdeckungStatus === 'nicht_erfasst') {
    const fehlt = seite.fehlend[0]
    const land = fehlt?.land ?? null
    return {
      badge: 'noch nicht erfasst',
      kurz: 'noch nicht erfasst',
      lang: land
        ? `Das Landeswahlprogramm ${landName(land)} ist zu diesem Thema noch nicht ausgewertet. Fehlende Daten werden nicht gegen die Partei ausgelegt.`
        : `Das Wahlprogramm (Stand ${datum(seite.partei.programm_stand)}) ist zu diesem Thema noch nicht ausgewertet. Fehlende Daten werden nicht gegen die Partei ausgelegt.`,
    }
  }

  if (seite.abdeckungStatus === 'teilweise') {
    const keinLand = seite.fehlend.find((f) => f.grund === 'kein_landesprogramm')
    if (keinLand?.land) {
      return {
        badge: 'teilweise erfasst',
        kurz: `kein aktuelles Landesprogramm für ${landName(keinLand.land)}`,
        lang: `Für einen Teil der bestätigten Ursachen liegt in ${landName(keinLand.land)} kein aktuelles Landeswahlprogramm vor${keinLand.begruendung ? ` (${keinLand.begruendung})` : ''}. Fehlende Programmdaten werden nicht gegen die Partei ausgelegt.`,
      }
    }
    const fehlt = seite.fehlend[0]
    const land = fehlt?.land ?? null
    return {
      badge: 'teilweise erfasst',
      kurz: 'für einzelne Ursachen noch nicht erfasst',
      lang: land
        ? `Das Landeswahlprogramm ${landName(land)} ist für einen Teil der bestätigten Ursachen noch nicht ausgewertet. Fehlende Daten werden nicht gegen die Partei ausgelegt.`
        : 'Für einen Teil der bestätigten Ursachen ist das Programm noch nicht ausgewertet. Fehlende Daten werden nicht gegen die Partei ausgelegt.',
    }
  }

  if (seite.wege.length > 0) return null

  const programme = seite.programme.length
    ? seite.programme
    : [{ land: null, url: seite.partei.programm_url, stand: seite.partei.programm_stand }]
  const saetze = programme.map((p) => programmText(p.land, p.stand, landName))
  const wer = saetze.map((t, i) => (i > 0 ? t.replace(/^Das /, 'das ') : t)).join(' und ')
  const verb = saetze.length > 1 ? 'enthalten' : 'enthält'
  if (seite.keineMassnahmeZumThema) {
    return { kurz: 'nichts zum Thema im Programm', lang: `${wer} ${verb} keine Maßnahme zu diesem Thema.` }
  }
  return {
    ...andereUrsachen(wer, verb),
  }
}
