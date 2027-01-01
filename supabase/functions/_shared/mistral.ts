// Aufruf von Mistral – gemeinsam für die Edge Function `analyse` und das Testset (npm run ki:testset),
// damit beide mit denselben Einstellungen fragen.

const MISTRAL_URL = 'https://api.mistral.ai/v1/chat/completions'
/** Small 4, feste Version statt „latest“: Ein neues Modell soll erst nach einem Test ins Spiel (npm run ki:vergleich). */
export const MISTRAL_STANDARDMODELL = 'mistral-small-2603'

export interface ChatNachricht {
  role: 'system' | 'user' | 'assistant'
  content: string
}

export async function frageMistral(
  system: string,
  nachrichten: ChatNachricht[],
  zugang: { key: string; modell?: string | null },
  maxTokens = 700,
): Promise<unknown> {
  const modell = zugang.modell || MISTRAL_STANDARDMODELL
  const res = await fetch(MISTRAL_URL, {
    method: 'POST',
    headers: { Authorization: `Bearer ${zugang.key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: modell,
      temperature: 0.1,
      max_tokens: maxTokens,
      response_format: { type: 'json_object' },
      messages: [{ role: 'system', content: system }, ...nachrichten],
      // Ohne Denktext: schneller, und `content` bleibt reiner Text. Nur beim Standardmodell – andere lehnen „none“ teils ab.
      ...(modell === MISTRAL_STANDARDMODELL ? { reasoning_effort: 'none' } : {}),
    }),
    signal: AbortSignal.timeout(20_000),
  })
  if (!res.ok) throw new Error(`Mistral ${res.status}: ${(await res.text()).slice(0, 200)}`)
  const daten = (await res.json()) as { choices?: { message?: { content?: string } }[] }
  return JSON.parse(daten.choices?.[0]?.message?.content ?? '{}')
}
