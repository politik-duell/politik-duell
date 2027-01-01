// Modellvergleich (npm run ki:vergleich): Stichprobe, Preise, Anfrage, Antwort und Auswertung. Ohne Netz – testbar.
import type { ChatNachricht } from '../../supabase/functions/_shared/mistral.ts'
import type { Fall, Urteil } from './auswertung.ts'

export interface Modell {
  /** API-ID bei Mistral. */
  id: string
  name: string
  /** US-Dollar je 1 Mio. Token, Stand 31. 12. 2026 (docs.mistral.ai/inference/pricing). */
  preis: { eingabe: number; cache: number; ausgabe: number }
  maxTokens: number
  /** Lehnt das Modell unsere Temperatur 0,1 ab, bleibt das Feld weg. */
  ohneTemperatur?: boolean
  /** Zusätzliche Felder der Anfrage. */
  extra?: Record<string, unknown>
}

/** Denkende Modelle brauchen mehr Platz: Mit den 700 Token des Spiels bräche die Antwort womöglich im Denktext ab. */
const MAX_TOKENS_DENKEN = 4000

export const MODELLE: Record<string, Modell> = {
  // Bis Januar 2027 im Spiel, endet am 30. 4. 2027. Der Preis steht nicht mehr in der Preisliste (nur Suchtreffer), ein Cache-Preis ist unbekannt: voll gerechnet.
  medium: { id: 'mistral-medium-latest', name: 'Medium 3.5', preis: { eingabe: 1.5, cache: 1.5, ausgabe: 7.5 }, maxTokens: 700 },
  // Wie im Spiel: Denken abgeschaltet, deshalb dieselbe Tokengrenze wie im Spiel. Kein Cache-Preis in der Preisliste: voll gerechnet.
  small: {
    id: 'mistral-small-2603', name: 'Small 4', preis: { eingabe: 0.15, cache: 0.15, ausgabe: 0.6 },
    maxTokens: 700, extra: { reasoning_effort: 'none' },
  },
  // Denkt immer; „low“ ist die niedrigste Stufe. Vorprobe 1. 1. 2027: 26–37 s je Einordnung, für das Spiel zu langsam –
  // deshalb nur noch mit --modelle.
  large: {
    id: 'mistral-large-4-0', name: 'Large 4', preis: { eingabe: 0.7, cache: 0.07, ausgabe: 2.1 },
    maxTokens: MAX_TOKENS_DENKEN, extra: { reasoning_effort: 'low' },
  },
  // Die API lehnt temperature 0,1 ab (Vorprobe 1. 1. 2027): Die Denkstufe steuert sie. „low“ wie bei Large 4.
  nano: {
    id: 'mistral-5-nano', name: 'Nano 5', preis: { eingabe: 0.105, cache: 0.0125, ausgabe: 0.3 },
    maxTokens: MAX_TOKENS_DENKEN, ohneTemperatur: true, extra: { reasoning_effort: 'low' },
  },
}

/** Modelle für Teil 1 und 2 ohne --modelle. */
export const AUSWAHL = ['medium', 'small', 'nano']

/** 24 Alltagsprobleme (viele mit leicht verwechselbaren Themen), 3 Forderungen, 3 Wertfragen – in zwei Teilen zu höchstens 100 Aufrufen. */
export const STICHPROBE: Record<'1' | '2', string[]> = {
  '1': [
    'arzt-facharzt', 'miete-suche', 'neu-eigenbedarf', 'thema-netto-abgaben', 'armut-alleinerziehend', 'sym-tanken-nur-folge',
    'neu-kuendigung-elternzeit', 'pflege-eigenanteil', 'therapieplatz', 'abwanderung-versorgung', 'bahn-land', 'neu-klasse-voll',
    'forderung-steuern', 'thema-heizungsgesetz', 'wert-gerechtigkeit',
  ],
  '2': [
    'tp-arzt-land', 'miete-erhoehung', 'neu-barrierefreie-wohnung', 'thema-kalte-progression', 'thema-tanken-tafel', 'neu-homeoffice',
    'neu-elterngeld', 'pflege-angehoerige', 'neu-hebamme', 'neu-bankfiliale', 'neu-schulbus-voll', 'strom-netzentgelte',
    'forderung-land', 'tp-windrad-forderung', 'tp-wehrpflicht',
  ],
}
export const VORPROBE = ['arzt-facharzt', 'thema-netto-abgaben', 'wert-gerechtigkeit']

/** Dieselbe Anfrage wie `frageMistral` im Spiel, dazu Tokengrenze und Zusatzfelder des Modells. */
export function baueAnfrage(m: Modell, system: string, nachrichten: ChatNachricht[]) {
  return {
    model: m.id,
    ...(m.ohneTemperatur ? {} : { temperature: 0.1 }),
    max_tokens: m.maxTokens,
    response_format: { type: 'json_object' },
    messages: [{ role: 'system', content: system }, ...nachrichten],
    ...m.extra,
  }
}

export interface Verbrauch {
  eingabe: number
  /** Davon aus dem Cache. */
  cache: number
  /** Einschließlich Denktext. */
  ausgabe: number
}

export interface Antwort {
  text: string
  gedacht: boolean
  abgeschnitten: boolean
  verbrauch: Verbrauch | null
}

/** Antwort der API: `content` ist Text oder (bei denkenden Modellen) eine Liste aus Denk- und Textteilen. */
export function leseAntwort(roh: unknown): Antwort {
  const daten = roh as {
    choices?: { finish_reason?: string; message?: { content?: string | { type?: string; text?: string }[] | null } }[]
    usage?: { prompt_tokens?: number; completion_tokens?: number; prompt_tokens_details?: { cached_tokens?: number } | null }
  }
  const wahl = daten.choices?.[0]
  const inhalt = wahl?.message?.content ?? ''
  const teile = Array.isArray(inhalt) ? inhalt : [{ type: 'text', text: inhalt }]
  const u = daten.usage
  return {
    text: teile.filter((t) => t.type === 'text').map((t) => t.text ?? '').join(''),
    gedacht: teile.some((t) => t.type === 'thinking'),
    abgeschnitten: wahl?.finish_reason === 'length',
    verbrauch: u && typeof u.prompt_tokens === 'number' && typeof u.completion_tokens === 'number'
      ? { eingabe: u.prompt_tokens, cache: u.prompt_tokens_details?.cached_tokens ?? 0, ausgabe: u.completion_tokens }
      : null,
  }
}

export function kosten(m: Modell, v: Verbrauch, mitCache = true): number {
  const cache = mitCache ? v.cache : 0
  return ((v.eingabe - cache) * m.preis.eingabe + cache * m.preis.cache + v.ausgabe * m.preis.ausgabe) / 1e6
}

/** Vorsichtige Obergrenze vor dem Aufruf: 2 Zeichen je Token (gemessen rund 3,5) und die volle Ausgabe. */
export function hoechstkosten(m: Modell, zeichen: number): number {
  return kosten(m, { eingabe: Math.ceil(zeichen / 2), cache: 0, ausgabe: m.maxTokens })
}

export interface Aufruf {
  ms: number
  verbrauch: Verbrauch | null
  /** Tatsächliche Kosten; ohne Angabe zum Verbrauch (z. B. Zeitüberschreitung) die Obergrenze. */
  kosten: number
  gedacht: boolean
  abgeschnitten: boolean
  fehler?: string
}

export interface Lauf {
  fall: Fall['id']
  modell: string
  aufrufe: Aufruf[]
  /** Fehlt, wenn schon Schritt 1 keine brauchbare Antwort gab. */
  urteil?: Urteil
  ist?: string
}

/** Zeitgrenze je Aufruf im Spiel (`frageMistral`): Längere Antworten kämen dort nicht an. */
export const ZEITGRENZE_SPIEL = 20_000

const summe = (zahlen: number[]) => zahlen.reduce((s, n) => s + n, 0)
export function median(zahlen: number[]): number | null {
  if (!zahlen.length) return null
  const s = [...zahlen].sort((a, b) => a - b)
  const m = s.length >> 1
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2
}

export function werteAus(schluessel: string, laeufe: Lauf[]) {
  const m = MODELLE[schluessel]
  const eigene = laeufe.filter((l) => l.modell === schluessel)
  const aufrufe = eigene.flatMap((l) => l.aufrufe)
  // Zeit und Kosten je Einordnung nur aus Läufen ohne Fehler: Ein Abbruch ist weder schnell noch billig.
  const saubere = eigene.filter((l) => l.aufrufe.length && l.aufrufe.every((a) => !a.fehler && a.verbrauch))
  const zeiten = saubere.map((l) => summe(l.aufrufe.map((a) => a.ms)))
  const jeTausend = (mitCache: boolean) =>
    saubere.length ? (1000 * summe(saubere.flatMap((l) => l.aufrufe.map((a) => kosten(m, a.verbrauch!, mitCache))))) / saubere.length : null
  const urteile = eigene.flatMap((l) => (l.urteil ? [l.urteil] : []))
  return {
    faelle: eigene.length,
    ok: urteile.filter((u) => u.ok).length,
    thema: urteile.filter((u) => u.typ && u.thema).length,
    falscheUrsachen: urteile.filter((u) => u.ursachen === 'zu_viel' || u.ursachen === 'falsch').length,
    fehler: aufrufe.filter((a) => a.fehler).length,
    zuLangsam: aufrufe.filter((a) => a.ms > ZEITGRENZE_SPIEL).length,
    zeitMedian: median(zeiten),
    zeitMax: zeiten.length ? Math.max(...zeiten) : null,
    ausgabeMedian: median(saubere.map((l) => summe(l.aufrufe.map((a) => a.verbrauch!.ausgabe)))),
    gedacht: aufrufe.some((a) => a.gedacht),
    kostenLauf: summe(aufrufe.map((a) => a.kosten)),
    jeTausendMitCache: jeTausend(true),
    jeTausendOhneCache: jeTausend(false),
  }
}

/** Fälle, die nur eines der beiden Modelle ganz richtig hat – nur Fälle, die beide bearbeitet haben. */
export function unterschiede(a: string, b: string, laeufe: Lauf[]): { nurA: string[]; nurB: string[] } {
  const ok = (modell: string) => new Map(laeufe.filter((l) => l.modell === modell).map((l) => [l.fall, l.urteil?.ok ?? false]))
  const [okA, okB] = [ok(a), ok(b)]
  const beide = [...okA.keys()].filter((f) => okB.has(f))
  return { nurA: beide.filter((f) => okA.get(f) && !okB.get(f)), nurB: beide.filter((f) => !okA.get(f) && okB.get(f)) }
}
