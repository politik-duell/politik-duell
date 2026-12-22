// Phase A (Ursachen festlegen, /thema-anlegen): schaltet die technische Programmsperre ein und aus.
// Solange .cache/phase-a besteht, sperrt der Hook .claude/hooks/sperre.mjs Lesezugriffe auf .cache/
// und die Werkzeuge, die Wahlprogramme lesen; der Sitzungsstart lädt keine Programme.
// Der Start verlangt den Nachweis, dass der Hook läuft (er legt ihn an, wenn er diesen Befehl sieht) – ohne Node im
// Pfad des Hooks oder in einem Werkzeug ohne Hooks bliebe die Sperre sonst unbemerkt wirkungslos.
// Aufruf: npm run phase-a -- start "<Thema>" [--ohne-sperre]   |   npm run phase-a -- ende   |   npm run phase-a
import { existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'

const marker = new URL('../.cache/phase-a', import.meta.url)
const nachweis = new URL('../.cache/sperre-nachweis', import.meta.url)
/** Zwischen Hook und Befehl liegt höchstens eine Rückfrage zur Erlaubnis. */
const NACHWEIS_HOECHSTALTER_MS = 10 * 60 * 1000
const ohneSperre = process.argv.includes('--ohne-sperre')
const [befehl, ...thema] = process.argv.slice(2).filter((a) => a !== '--ohne-sperre')
if (befehl === 'start') {
  const hookLaeuft = existsSync(nachweis) && Date.now() - statSync(nachweis).mtimeMs < NACHWEIS_HOECHSTALTER_MS
  rmSync(nachweis, { force: true })
  if (!hookLaeuft && !ohneSperre) {
    console.error(
      'Phase A nicht gestartet: Der Hook .claude/hooks/sperre.mjs hat diesen Aufruf nicht gesehen, die Programmsperre wäre wirkungslos.\n' +
        'Häufige Gründe: „node“ fehlt im Pfad des Werkzeugs, Hooks sind abgeschaltet, das Werkzeug kennt keine Hooks oder der Befehl lief im eigenen Terminal.\n' +
        'Nur auf Entscheidung der Betreiberin ohne technische Sperre: npm run phase-a -- start "<Thema>" --ohne-sperre',
    )
    process.exit(1)
  }
  mkdirSync(new URL('.', marker), { recursive: true })
  writeFileSync(marker, `${new Date().toISOString()} ${thema.join(' ')}${hookLaeuft ? '' : ' (ohne Sperre)'}\n`)
  console.log(
    hookLaeuft
      ? 'Phase A aktiv: Programme, .cache/ und Dateien mit Programmstellen sind gesperrt (gilt auch für Agenten). Ende mit npm run phase-a -- ende'
      : 'Phase A aktiv OHNE technische Sperre – im Pull Request nennen. Ende mit npm run phase-a -- ende',
  )
} else if (befehl === 'ende') {
  if (existsSync(marker)) rmSync(marker)
  console.log('Phase A beendet: Programmsperre aufgehoben.')
} else if (!befehl) {
  console.log(existsSync(marker) ? `Phase A aktiv seit ${readFileSync(marker, 'utf8').trim()}` : 'Phase A nicht aktiv.')
} else {
  console.error('Aufruf: npm run phase-a -- start "<Thema>" | ende')
  process.exit(1)
}
