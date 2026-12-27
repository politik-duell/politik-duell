// Stand der Erfassung für ein Land: Programme, erfasste Themen, Sperren und der nächste Schritt (/wahl-aktualisieren).
// Aufruf: npm run wahl:stand -- <Land> [--block 3]
import { leseLeitfaden } from '../entwurf/erfassung-datei.ts'
import { pruefeDatenordner } from '../katalog-laden.ts'
import { wahlStand, wahlStandText } from '../wahl.ts'

const args = process.argv.slice(2)
const i = args.indexOf('--block')
const block = i >= 0 ? Number(args.splice(i, 2)[1]) : 3
const [land, ...rest] = args
if (!land || rest.length || !Number.isInteger(block) || block < 1) {
  console.error('Aufruf: npm run wahl:stand -- <Land, z. B. SH> [--block 3]')
  process.exit(1)
}
const { katalog, fehler } = pruefeDatenordner()
if (fehler.length) {
  console.error('Datenkatalog fehlerhaft – erst `npm run daten:pruefen` beheben.')
  process.exit(1)
}
try {
  console.log(wahlStandText(wahlStand(katalog, land.toUpperCase(), leseLeitfaden, block)))
} catch (e) {
  console.error(e instanceof Error ? e.message : e)
  process.exit(1)
}
