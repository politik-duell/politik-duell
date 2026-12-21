import type { AbdeckungEintrag, Ursache } from '../data/types.ts'

/** Ohne Landeswahl zählen Bundesprogramme auch für Landesursachen. Ein Land deckt nur seine Ebene ab. */
export function vollstaendigDurchsucht(
  eintrag: AbdeckungEintrag,
  ursachen: readonly Pick<Ursache, 'id' | 'thema_id' | 'ebene'>[],
): boolean {
  const gesucht = eintrag.durchsucht_fuer
  if (!gesucht) return true
  return ursachen.every((u) =>
    u.thema_id !== eintrag.thema_id || (eintrag.land != null && u.ebene !== 'land') || gesucht.includes(u.id),
  )
}
