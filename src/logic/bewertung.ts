// Gemeinsame Punktelogik: dieselbe Datei nutzt die Edge Function `analyse`.
export * from '../../supabase/functions/_shared/bewertung.ts'

/** Punkte zum Anzeigen: deutsches Komma, höchstens eine Nachkommastelle (8,5). */
export const punkteText = (n: number) => n.toLocaleString('de-DE', { maximumFractionDigits: 1 })

/** Punkte in Worten: „1 Punkt“, „6 Punkte“, „8,5 Punkte“. */
export const punkteWort = (n: number) => `${punkteText(n)} ${n === 1 ? 'Punkt' : 'Punkte'}`
