// Ablage von Protokollen unter daten/protokolle/. Das Repository ist öffentlich: Aufträge und Rohantworten
// nennen absolute Pfade und damit den Benutzernamen des Rechners (und manchmal mehr, z. B. Cloud-Ordner).
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const PROJEKT = fileURLToPath(new URL('../', import.meta.url))
const maskiert = (t: string) => t.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')
/** Hier beginnt ein neues Wort, obwohl ein Buchstabe davorsteht: nach \n, \r, \t im JSON-Text und nach Terminal-Farbcodes. */
const NACH_STEUERZEICHEN = '(?<=\\\\[nrt]|(?:\\u001b|\\\\u001b)\\[[\\d;]*m)'
/** Nicht mitten in einer Webadresse oder einem anderen Pfad. */
const ANFANG = `(?:(?<![\\p{L}\\p{N}_.%-])|${NACH_STEUERZEICHEN})`
/** Nicht in einer Webadresse – lokale Server (http://localhost/@fs/Users/…) zählen nicht als solche. */
const NICHT_IM_WEB = '(?<!https?:\\/\\/(?!localhost|127\\.|\\[::1\\])[^\\s"\'`<>()\\[\\],;|\\\\\\u001b]*)'
/** Andere Schreibweisen davor, die denselben Ordner meinen: ../../.., /private, /System/Volumes/Data. */
const VORSATZ = '(?:(?:\\.\\.\\/)*\\.\\.)?(?:\\/System\\/Volumes\\/Data|\\/private)?'
/** Nach dem Trenner folgt kein Dateiname mehr („cd /Users/jo/duell/ && ls“). */
const OHNE_NAMEN = '(?=$|[\\s"\'`<>()\\[\\],;:&|\\u001b]|\\\\(?:["nrt]|u001b))'
/** Hier endet der Ordnername wirklich („duell“, nicht „duell-alt“ oder „duell.git“). */
const ENDE = '(?![\\p{L}\\p{N}_-]|\\.[\\p{L}\\p{N}])'

/** Ersetzt einen Ordner in allen Schreibweisen: `mitTrenner` für „Ordner/“, `allein` für den Ordner selbst. */
function ersetzeOrdner(text: string, ordner: string, mitTrenner: string, allein: string): string {
  const basis = ordner.replace(/[\\/]+$/, '')
  if (!basis || /^[a-z]:$/i.test(basis)) return text
  const schraeg = basis.replace(/\\/g, '/')
  const formen = new Map([[schraeg, '/'], [encodeURI(schraeg), '/']])
  if (/^[a-z]:/i.test(basis)) {
    formen.set(`/${schraeg[0]}${schraeg.slice(2)}`, '/') // Git Bash: /c/Users/…
    formen.set(schraeg.replaceAll('/', '\\'), '\\')
    formen.set(schraeg.replaceAll('/', '\\\\'), '\\\\') // in JSON-Text
  }
  // Kurze Ordner wie „/app“ stecken auch in fremden Pfaden (src/app/…): nur am Wortanfang ersetzen.
  const eindeutig = schraeg.replace(/^[a-z]:/i, '').split('/').filter(Boolean).length > 1
  for (const [form, trenner] of formen) {
    const ordnerMuster = `(?:file:\\/\\/\\/?)?${eindeutig ? VORSATZ : ''}${maskiert(form)}`
    const ersetze = (muster: string, neu: string) => { text = text.replace(new RegExp(muster, 'giu'), () => neu) }
    const amAnfang = `${ANFANG}${ordnerMuster}`
    ersetze(`${amAnfang}${maskiert(trenner)}${OHNE_NAMEN}`, mitTrenner || `.${trenner}`)
    ersetze(`${amAnfang}${maskiert(trenner)}`, mitTrenner)
    ersetze(`${amAnfang}${ENDE}`, allein)
    if (!eindeutig) continue
    // Mitten im Wort (-I/Users/…, vscode://file/Users/…): lieber zu viel ersetzen als den Benutzernamen veröffentlichen.
    const imWort = `(?=${ordnerMuster})${NICHT_IM_WEB}${ordnerMuster}`
    ersetze(`${imWort}${maskiert(trenner)}`, mitTrenner || `.${trenner}`)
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
    ? text.replace(new RegExp(`(?:(?<![\\p{L}\\p{N}_-])|${NACH_STEUERZEICHEN})${verkettet}(?![\\p{L}\\p{N}_])`, 'giu'), () => '~')
    : text
}

/** Projektordner, zu dem eine Arbeitsdatei gehört (alles vor `.cache/`) – kann ein anderer Arbeitsbaum sein. */
export const wurzelDerArbeitsdatei = (pfad: string): string | undefined => /^(.+?)[\\/]\.cache[\\/]/.exec(pfad)?.[1]

/** Bereinigt Text aus der Arbeitsdatei `von` für das öffentliche Repository. */
export function fuerArchiv(text: string, von: string): string {
  const fremd = wurzelDerArbeitsdatei(resolve(von))
  return ohneLokalenPfad(text, fremd ? [PROJEKT, fremd] : [PROJEKT], homedir())
}

/** Legt eine Textdatei ohne lokale Pfade im Archiv ab. */
export function archiviereDatei(von: string, nach: string): void {
  mkdirSync(dirname(nach), { recursive: true })
  writeFileSync(nach, fuerArchiv(readFileSync(von, 'utf8'), von))
}
