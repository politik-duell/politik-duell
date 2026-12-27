// Ablage von Protokollen unter daten/protokolle/. Das Repository ist öffentlich: Aufträge und Rohantworten
// nennen absolute Pfade und damit den Benutzernamen des Rechners (und manchmal mehr, z. B. Cloud-Ordner).
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const PROJEKT = fileURLToPath(new URL('../', import.meta.url))
const maskiert = (t: string) => t.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')
/** Hier beginnt ein neues Wort, obwohl ein Buchstabe davorsteht: nach \n, \r, \t im JSON-Text und nach Terminal-Steuercodes. */
const NACH_STEUERZEICHEN = '(?<=\\\\[nrt]|(?:\\u001b|\\\\(?:u001b|x1b|033|e))\\[[\\d;?]*[a-z])'
/** Nicht mitten in einer Webadresse oder einem anderen Pfad. */
const ANFANG = `(?:(?<![\\p{L}\\p{N}_.%-])|${NACH_STEUERZEICHEN})`
/** Server auf dem eigenen Rechner oder im Heimnetz: Namen ohne Punkt, .local u. Ä., private und IPv6-Adressen. */
const LOKALER_SERVER = '(?:[\\w-]+|(?:[\\w-]+\\.)+(?:local|localhost|lan|internal)|(?:0|10|127|169\\.254|192\\.168|172\\.(?:1[6-9]|2\\d|3[01]))\\.[\\d.]+|\\[[\\da-f:.]+\\])(?=[:/])'
/**
 * Nicht in einer Webadresse. Lokale Server und Vites /@fs/ (http://localhost/@fs/Users/…) zählen nicht als solche.
 * Klammern gehören nur paarweise zur Adresse, Komma und Semikolon nur, wenn danach kein neuer Pfad beginnt.
 */
const NICHT_IM_WEB = `(?<!(?:(?:https?|ftps?|wss?):\\/\\/(?!${LOKALER_SERVER})|(?<![\\p{L}\\p{N}_.-])www\\.)(?:(?!\\/@fs\\/)[^\\s"'\`<>()\\[\\],;|\\\\\\u001b]|\\([^\\s"'\`<>()]*\\)|\\[[^\\s"'\`<>\\[\\]]*\\]|[,;](?![/.~-]|file:|[a-z]:))*)`
/** Andere Schreibweisen davor, die denselben Ordner meinen: ./, ../../.., /private, /System/Volumes/Data. */
const VORSATZ = '(?:(?:\\.\\.\\/)*\\.{1,3})?(?:\\/System\\/Volumes\\/Data|\\/private)?'
/** Nach dem Trenner folgt kein Dateiname mehr („cd /Users/jo/duell/ && ls“). */
const OHNE_NAMEN = '(?=$|[\\s"\'`<>()\\[\\]{},;:&|!?=\\u001b]|\\\\(?:["nrt]|u001b))'
/** Hier endet der Ordnername wirklich („duell“, nicht „duell-alt“ oder „duell.git“). */
const ENDE = '(?![\\p{L}\\p{N}_-]|\\.[\\p{L}\\p{N}])'

/** Ersetzt einen Ordner in allen Schreibweisen: `mitTrenner` für „Ordner/“, `allein` für den Ordner selbst. */
function ersetzeOrdner(text: string, ordner: string, mitTrenner: string, allein: string): string {
  const basis = ordner.replace(/[\\/]+$/, '')
  if (!basis || /^[a-z]:$/i.test(basis)) return text
  const schraeg = basis.replace(/\\/g, '/')
  const formen = new Map([[schraeg, '/'], [encodeURI(schraeg), '/'], [encodeURIComponent(schraeg), '%2F']])
  if (/^[a-z]:/i.test(basis)) {
    formen.set(`/${schraeg[0]}${schraeg.slice(2)}`, '/') // Git Bash: /c/Users/…
    formen.set(schraeg.replaceAll('/', '\\'), '\\')
    formen.set(schraeg.replaceAll('/', '\\\\'), '\\\\') // in JSON-Text
    formen.set(schraeg.replaceAll('/', '\\\\\\\\'), '\\\\\\\\') // JSON-Text in JSON-Text
    formen.set(encodeURI(schraeg).replace(':', '%3A'), '/')
    formen.set(encodeURIComponent(basis), '%5C')
  }
  // Kurze Ordner wie „/app“ stecken auch in fremden Pfaden (src/app/…): nur am Wortanfang ersetzen.
  const eindeutig = schraeg.replace(/^[a-z]:/i, '').split('/').filter(Boolean).length > 1
  for (const [form, trenner] of formen) {
    const ordnerMuster = `(?:file:\\/\\/\\/?)?${eindeutig ? VORSATZ : ''}${maskiert(form)}`
    // Ein vollständig kodierter Pfad (?datei=%2FUsers%2F…) ist auch in einer Webadresse ein lokaler.
    const ausserhalbWeb = eindeutig && trenner.startsWith('%') ? '' : NICHT_IM_WEB
    const neuMitTrenner = mitTrenner.replace('/', () => (trenner.startsWith('%') ? trenner : '/'))
    const ersetze = (muster: string, neu: string) => { text = text.replace(new RegExp(muster, 'giu'), () => neu) }
    // Das Muster steht zuerst als Vorausschau da, damit die teure Rückschau nur an möglichen Treffern läuft.
    const amAnfang = `${ANFANG}(?=${ordnerMuster})${ausserhalbWeb}${ordnerMuster}`
    ersetze(`${amAnfang}${maskiert(trenner)}${OHNE_NAMEN}`, neuMitTrenner || `.${trenner}`)
    ersetze(`${amAnfang}${maskiert(trenner)}`, neuMitTrenner)
    ersetze(`${amAnfang}${ENDE}`, allein)
    if (!eindeutig) continue
    // Mitten im Wort (-I/Users/…, vscode://file/Users/…): lieber zu viel ersetzen als den Benutzernamen veröffentlichen.
    const imWort = `(?=${ordnerMuster})${ausserhalbWeb}${ordnerMuster}`
    ersetze(`${imWort}${maskiert(trenner)}`, neuMitTrenner || `.${trenner}`)
    ersetze(`${imWort}${ENDE}`, allein)
  }
  return text
}

/** Macht Pfade unter den Projektordnern relativ und kürzt den Benutzerordner auf „~“. */
export function ohneLokalenPfad(text: string, wurzeln: string | string[], heim?: string): string {
  // Längere zuerst: Ein Arbeitsbaum kann im Projektordner liegen.
  for (const w of [wurzeln].flat().sort((a, b) => b.length - a.length)) text = ersetzeOrdner(text, w, '', '.')
  if (!heim) return text
  text = ersetzeOrdner(text, heim, '~/', '~')
  // Claude Code benennt Projektordner nach dem Pfad: ~/.claude/projects/-Users-jo-duell
  const verkettet = heim.replace(/[\\/]+$/, '').replace(/[^A-Za-z0-9]/g, '-')
  return /[A-Za-z0-9]-+[A-Za-z0-9]/.test(verkettet)
    ? text.replace(new RegExp(`(?=${verkettet})${NICHT_IM_WEB}${verkettet}(?![\\p{L}\\p{N}_])`, 'giu'), () => '~')
    : text
}

/** Projektordner, zu dem eine Arbeitsdatei gehört (alles vor `.cache/`) – kann ein anderer Arbeitsbaum sein. */
export const wurzelDerArbeitsdatei = (pfad: string): string | undefined => /^(.+?)[\\/]\.cache[\\/]/.exec(pfad)?.[1]

/** Namen, die auf vielen Rechnern gleich sind und niemanden verraten. */
const ALLGEMEINER_NAME = /^(?:root|runner|user|admin|ubuntu|node)$/i

/**
 * Sperre hinter der Bereinigung: Textstellen, in denen der Benutzername trotzdem noch steht – in welcher Schreibweise auch immer.
 * Kurze Namen (unter acht Zeichen) stecken in gewöhnlichen Wörtern: Sie zählen nur als eigenes Wort in genau dieser
 * Schreibweise oder direkt hinter „Users“/„home“.
 */
export function restlicheNamen(text: string, heim: string): string[] {
  const name = heim.split(/[\\/]/).filter(Boolean).at(-1) ?? ''
  if (!name || ALLGEMEINER_NAME.test(name)) return []
  const formen = [...new Set([name, encodeURIComponent(name), name.replace(/[^A-Za-z0-9]/g, '-')])].map(maskiert).join('|')
  const trenner = '(?:[^\\p{L}\\p{N}\\s]|%(?:25)*[\\da-f]{2}|u00[\\da-f]{2})+'
  const muster = name.length >= 8
    ? [new RegExp(formen, 'giu')]
    : [
        new RegExp(`(?:(?<![\\p{L}\\p{N}])|(?<=%[\\dA-Fa-f]{2})|${NACH_STEUERZEICHEN})(?:${formen})(?![\\p{L}\\p{N}])`, 'gu'),
        new RegExp(`(?<=(?:users|home)${trenner})(?:${formen})(?![\\p{L}\\p{N}])`, 'giu'),
      ]
  const stellen = new Set(muster.flatMap((m) => [...text.matchAll(m)].map((t) => t.index)))
  return [...stellen].sort((a, b) => a - b).map((i) => text.slice(Math.max(0, i - 40), i + name.length + 20).replace(/\s+/g, ' '))
}

/** Bereinigt Text aus der Arbeitsdatei `von` für das öffentliche Repository; bricht ab, wenn der Benutzername übrig bleibt. */
export function fuerArchiv(text: string, von: string, heim = homedir()): string {
  const fremd = wurzelDerArbeitsdatei(resolve(von))
  const sauber = ohneLokalenPfad(text, fremd ? [PROJEKT, fremd] : [PROJEKT], heim)
  const rest = restlicheNamen(sauber, heim)
  if (rest.length) {
    const mehr = rest.length > 3 ? `\n    … und ${rest.length - 3} weitere` : ''
    throw new Error(`${von}: Benutzername steht nach der Bereinigung noch im Text:\n    ${rest.slice(0, 3).join('\n    ')}${mehr}`)
  }
  return sauber
}

/** Eine Datei fürs Archiv; mit `text` wird dieser abgelegt statt des Inhalts von `von`. */
export type Ablage = { von: string; nach: string; text?: string }

/**
 * Bereinigt und prüft alle Dateien, ohne etwas zu schreiben; erst die zurückgegebene Funktion legt sie ab.
 * So bricht die Sperre ab, bevor Katalog oder Archiv halb geändert sind.
 */
export function bereiteArchivVor(dateien: Ablage[], heim = homedir()): () => void {
  const fehler: string[] = []
  const fertig: { nach: string; text: string }[] = []
  for (const { von, nach, text } of dateien) {
    try {
      fertig.push({ nach, text: fuerArchiv(text ?? readFileSync(von, 'utf8'), von, heim) })
    } catch (e) {
      fehler.push(e instanceof Error ? e.message : String(e))
    }
  }
  if (fehler.length) throw new Error(`Nichts archiviert – Stellen in den Arbeitsdateien von Hand ersetzen und neu starten:\n  ${fehler.join('\n  ')}`)
  return () => {
    for (const { nach, text } of fertig) {
      mkdirSync(dirname(nach), { recursive: true })
      writeFileSync(nach, text)
    }
  }
}
