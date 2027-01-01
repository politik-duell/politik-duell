// Modellvergleich für die Einordnung: Genauigkeit, Antwortzeit und Kosten von Medium 3.5, Large 4 und Nano 5 an 30
// festen Fällen (scripts/ki-testset/vergleich.ts). Schickt nur diese erfundenen Sätze, keine Eingaben aus dem Spiel.
//
//   npm run -s ki:vergleich -- vorprobe | 1 | 2           – nur der Plan, KEIN KI-Aufruf
//   MISTRAL_API_KEY=… npm run -s ki:vergleich -- vorprobe --start   – 3 Fälle mit Large und Nano (höchstens 12 Aufrufe)
//   MISTRAL_API_KEY=… npm run -s ki:vergleich -- 1 --start          – Teil 1, danach Teil 2 (je höchstens 90 Aufrufe)
//   npm run -s ki:vergleich -- auswerten                   – Teil 1 und 2 zusammen
//   … [--modelle medium,large] [--budget 2] [--ueberschreiben]   – ersetzt nur die Ergebnisse der gewählten Modelle
//
// Dasselbe Mistral-Konto wie das Spiel: jeder Lauf nur nach Freigabe (docs/plan-themen-pruefung.md), höchstens 100
// Aufrufe je Lauf und 2 US-Dollar (vor jedem Aufruf geprüft, mit dessen Höchstkosten). Die Aufrufe laufen einzeln und
// die Modelle abwechselnd, damit die Zeiten vergleichbar sind. Ergebnisse: .cache/ki-vergleich/ (nicht im Repository).
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { spielbareHaltungen } from '../src/data/katalog.ts'
import { vollstaendigeHaltungen } from '../supabase/functions/_shared/haltung.ts'
import { ordneEin, type FrageKi } from '../supabase/functions/_shared/ki.ts'
import { beurteile, type Fall, pruefeFaelle } from './ki-testset/auswertung.ts'
import { anfragenGrenze } from './ki-testset/grenze.ts'
import {
  type Aufruf, baueAnfrage, hoechstkosten, kosten, type Lauf, leseAntwort, MODELLE, STICHPROBE, unterschiede, VORPROBE, werteAus,
} from './ki-testset/vergleich.ts'
import { pruefeDatenordner } from './katalog-laden.ts'

const URL_CHAT = 'https://api.mistral.ai/v1/chat/completions'
const ORDNER = '.cache/ki-vergleich'
/** Länger als im Spiel (20 s), damit sichtbar wird, wie lange ein zu langsames Modell braucht. */
const ZEITGRENZE = 60_000

function option(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`)
  return i >= 0 ? process.argv[i + 1] : undefined
}
function ende(text: string): never {
  console.error(text)
  process.exit(1)
}

function bericht(laeufe: Lauf[]) {
  const da = Object.keys(MODELLE).filter((m) => laeufe.some((l) => l.modell === m))
  const zahl = (n: number | null, stellen: number, einheit: string) => (n === null ? '–' : `${n.toFixed(stellen)} ${einheit}`)
  for (const m of da) {
    const w = werteAus(m, laeufe)
    console.log(`
${MODELLE[m].name} (${MODELLE[m].id}), ${w.faelle} Fälle
  ganz richtig          ${w.ok}/${w.faelle}
  Typ und Thema richtig ${w.thema}/${w.faelle}
  falsche Ursachen      ${w.falscheUrsachen}
  Fehler / über 20 s    ${w.fehler} / ${w.zuLangsam} Aufrufe
  Zeit je Einordnung    Median ${zahl(w.zeitMedian && w.zeitMedian / 1000, 1, 's')}, längste ${zahl(w.zeitMax && w.zeitMax / 1000, 1, 's')}
  Ausgabe (Median)      ${zahl(w.ausgabeMedian, 0, 'Token')}${w.gedacht ? ', mit Denktext' : ''}
  je 1.000 Einordnungen ${zahl(w.jeTausendOhneCache, 2, '$')} ohne Cache, ${zahl(w.jeTausendMitCache, 2, '$')} wie gemessen
  Kosten dieses Tests   ${w.kostenLauf.toFixed(3)} $`)
  }
  for (const m of da.filter((x) => x !== 'medium' && da.includes('medium'))) {
    const { nurA, nurB } = unterschiede('medium', m, laeufe)
    console.log(`\nNur Medium richtig, ${MODELLE[m].name} nicht: ${nurA.join(', ') || '–'}\nNur ${MODELLE[m].name} richtig, Medium nicht: ${nurB.join(', ') || '–'}`)
  }
  console.log('\n30 Fälle zeigen nur grobe Unterschiede: 2 oder 3 Fälle Abstand sind kein klares Ergebnis.')
}

const teil = process.argv[2]
const datei = (name: string) => `${ORDNER}/${name}.json`
const lese = (name: string) => (JSON.parse(readFileSync(datei(name), 'utf8')) as { laeufe: Lauf[] }).laeufe

if (teil === 'auswerten') {
  const da = ['teil-1', 'teil-2'].filter((n) => existsSync(datei(n)))
  if (!da.length) ende(`Noch keine Ergebnisse in ${ORDNER}/.`)
  if (da.length === 1) console.log(`Achtung: nur ${da[0]} vorhanden.`)
  bericht(da.flatMap(lese))
  process.exit(0)
}
if (teil !== 'vorprobe' && teil !== '1' && teil !== '2') ende('Aufruf: npm run -s ki:vergleich -- vorprobe | 1 | 2 | auswerten [--start]')

const modelle = option('modelle')?.split(',') ?? (teil === 'vorprobe' ? ['large', 'nano'] : Object.keys(MODELLE))
for (const m of modelle) if (!Object.hasOwn(MODELLE, m)) ende(`Unbekanntes Modell „${m}“ – möglich: ${Object.keys(MODELLE).join(', ')}`)
const budget = Number(option('budget') ?? 2)
if (!Number.isFinite(budget) || budget <= 0) ende('--budget braucht eine Zahl größer 0 (US-Dollar)')

const { katalog, fehler } = pruefeDatenordner()
if (fehler.length) ende(`Datenkatalog fehlerhaft (npm run daten:pruefen):\n${fehler.join('\n')}`)
const alle = (JSON.parse(readFileSync(new URL('ki-testset/faelle.json', import.meta.url), 'utf8')) as { faelle: Fall[] }).faelle
const faelle = (teil === 'vorprobe' ? VORPROBE : STICHPROBE[teil]).map((id) => alle.find((f) => f.id === id) ?? ende(`Fall ${id} fehlt in faelle.json`))
const fallFehler = pruefeFaelle(faelle, katalog.themen, katalog.ursachen)
if (fallFehler.length) ende(`Testset fehlerhaft:\n${fallFehler.join('\n')}`)

const geplant = faelle.length * modelle.length * 2
const zaehle = anfragenGrenze(geplant)
const name = teil === 'vorprobe' ? teil : `teil-${teil}`
console.log(`${name}: ${faelle.length} Fälle × ${modelle.map((m) => MODELLE[m].name).join(', ')} – höchstens ${geplant} Aufrufe (Wiederholungen bei Rate-Limit extra, zusammen nie über der Obergrenze), Abbruch bei ${budget} $`)
if (!process.argv.includes('--start')) {
  console.log(`Fälle: ${faelle.map((f) => f.id).join(', ')}\nNur Plan, kein KI-Aufruf. Mit --start ausführen (nur nach Freigabe).`)
  process.exit(0)
}
const key = process.env.MISTRAL_API_KEY
if (!key) ende('MISTRAL_API_KEY fehlt.')
if (existsSync(datei(name)) && !process.argv.includes('--ueberschreiben')) ende(`${datei(name)} gibt es schon – mit --ueberschreiben neu messen.`)

const spielbar = spielbareHaltungen(katalog, true)
const haltungen = vollstaendigeHaltungen(spielbar.haltungen, spielbar.positionen, katalog.parteien).map(({ id, frage }) => ({ id, frage }))

const laeufe: Lauf[] = []
/** Frühere Ergebnisse der Modelle, die dieser Lauf nicht neu misst. */
const bisher = existsSync(datei(name)) ? lese(name).filter((l) => !modelle.includes(l.modell)) : []
let ausgegeben = 0
/** Grund, aus dem der ganze Lauf endet (Budget, Obergrenze, Rate-Limit). */
let abbruch: string | null = null
/** Modelle, deren Anfrage die API ablehnt (z. B. unbekannte ID): nicht weiter fragen. */
const raus = new Set<string>()

/** Ein Aufruf mit Messung. `ordneEin` fängt Fehler in Schritt 2 ab – deshalb hier festhalten, nicht erst außen. */
function frager(schluessel: string, aufrufe: Aufruf[]): FrageKi {
  const m = MODELLE[schluessel]
  return async (system, nachrichten) => {
    const body = JSON.stringify(baueAnfrage(m, system, nachrichten))
    const hoechstens = hoechstkosten(m, body.length)
    for (let versuch = 0; ; versuch++) {
      if (ausgegeben + hoechstens > budget) abbruch = `Budget von ${budget} $ erreicht`
      else {
        try {
          zaehle()
        } catch (e) {
          abbruch = (e as Error).message
        }
      }
      if (abbruch) throw new Error(abbruch)
      const start = performance.now()
      let a: Aufruf = { ms: 0, verbrauch: null, kosten: hoechstens, gedacht: false, abgeschnitten: false }
      let ergebnis: unknown
      try {
        const res = await fetch(URL_CHAT, {
          method: 'POST',
          headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
          body,
          signal: AbortSignal.timeout(ZEITGRENZE),
        })
        if (res.status === 429) {
          if (versuch >= 4) {
            abbruch = 'Rate-Limit oder Kontingent erreicht (429)'
            throw new Error(abbruch)
          }
          await res.body?.cancel()
          await new Promise((r) => setTimeout(r, 2000 * 2 ** versuch))
          continue
        }
        if (!res.ok) {
          a.kosten = 0
          if (res.status < 500) raus.add(schluessel)
          throw new Error(`Mistral ${res.status}: ${(await res.text()).slice(0, 200)}`)
        }
        const { text, ...rest } = leseAntwort(await res.json())
        a = { ...a, ...rest, ms: performance.now() - start }
        if (a.verbrauch) a.kosten = kosten(m, a.verbrauch)
        if (a.abgeschnitten) throw new Error('Antwort abgeschnitten (Tokengrenze)')
        try {
          ergebnis = JSON.parse(text)
        } catch {
          throw new Error(`kein JSON: ${text.slice(0, 120)}`)
        }
      } catch (e) {
        a.fehler = e instanceof Error ? e.message : String(e)
      }
      a.ms ||= performance.now() - start
      if (!abbruch) {
        aufrufe.push(a)
        ausgegeben += a.kosten
      }
      if (a.fehler) throw new Error(a.fehler)
      return ergebnis
    }
  }
}

mkdirSync(ORDNER, { recursive: true })
messung: for (const [i, fall] of faelle.entries()) {
  for (let j = 0; j < modelle.length; j++) {
    // Reihenfolge je Fall verschieben, damit kein Modell immer zuerst dran ist.
    const schluessel = modelle[(i + j) % modelle.length]
    if (raus.has(schluessel)) continue
    const lauf: Lauf = { fall: fall.id, modell: schluessel, aufrufe: [] }
    try {
      const { antwort } = await ordneEin(frager(schluessel, lauf.aufrufe), [{ von: 'spieler', text: fall.text }], { ...katalog, haltungen }, () => 0)
      lauf.urteil = beurteile(fall, antwort)
      lauf.ist = `${antwort.typ} · Thema ${antwort.thema_id ?? '–'} · Ursachen [${antwort.ursachen_ids.join(', ')}]`
    } catch (e) {
      if (!lauf.aufrufe.some((a) => a.fehler) && !abbruch) throw e
    }
    // Ein durch Budget oder Limit abgebrochener Fall sagt nichts über das Modell.
    if (abbruch) break messung
    laeufe.push(lauf)
    writeFileSync(datei(name), JSON.stringify({ datum: new Date().toISOString(), laeufe: [...bisher, ...laeufe] }, null, 1))
    const fehlerText = lauf.aufrufe.find((a) => a.fehler)?.fehler
    console.log(`${lauf.urteil?.ok ? '✓' : '✗'} ${schluessel.padEnd(6)} ${fall.id}: ${lauf.ist ?? 'keine Antwort'}${fehlerText ? ` · Fehler: ${fehlerText}` : ''}`)
  }
}
if (abbruch) console.log(`\nLauf vorzeitig beendet: ${abbruch}. Die Ergebnisse sind unvollständig.`)
for (const m of raus) console.log(`\n${MODELLE[m].name}: Anfrage abgelehnt, nicht weiter getestet.`)
if (laeufe.length) {
  bericht([...bisher, ...laeufe])
  console.log(`\nDieser Lauf ${ausgegeben.toFixed(3)} $ · Einzelergebnisse: ${datei(name)}`)
}
if (abbruch) process.exitCode = 1
