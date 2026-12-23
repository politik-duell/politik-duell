// Legt je Thema die Arbeitsdatei einer Nacherfassung an (/wahl-aktualisieren, Schritt 3): .cache/entwurf/<ID>/erfassung.json
// Aufruf: npm run wahl:nacherfassung -- <Themen-ID> [<Themen-ID> …]
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { leseLeitfaden } from '../entwurf/erfassung-datei.ts'
import { nacherfassung } from '../wahl.ts'

const ids = process.argv.slice(2).map(Number)
if (!ids.length || ids.some((x) => !Number.isInteger(x) || x < 1)) {
  console.error('Aufruf: npm run wahl:nacherfassung -- <Themen-ID> [<Themen-ID> …]')
  process.exit(1)
}
try {
  // Erst alles prüfen, dann schreiben.
  const dateien = ids.map((id) => {
    const ordner = `.cache/entwurf/${id}`
    const l = leseLeitfaden(id)
    if (!l) throw new Error(`Thema ${id}: kein Leitfaden (daten/leitfaeden/${id}.json)`)
    if (existsSync(ordner)) throw new Error(`${ordner} gibt es schon – erst umbenennen (mv ${ordner} ${ordner}-<Datum>)`)
    return { ordner, inhalt: nacherfassung(l) }
  })
  for (const { ordner, inhalt } of dateien) {
    mkdirSync(ordner, { recursive: true })
    writeFileSync(`${ordner}/erfassung.json`, `${JSON.stringify(inhalt, null, 2)}\n`, 'utf8')
  }
  console.log(`Angelegt: ${dateien.map((d) => `${d.ordner}/erfassung.json`).join(' ')}`)
} catch (e) {
  console.error(e instanceof Error ? e.message : e)
  process.exit(1)
}
