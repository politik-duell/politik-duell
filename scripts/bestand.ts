// Ermittelt reproduzierbare Bestandszahlen direkt aus `daten/` – getrennt nach
// Abdeckung und Prüfstatus (erfasst, fachlich geprüft, öffentlich spielbar,
// Testphase/KI-Entwurf) sowie nach Bund und Ländern.
//
// Aufruf:
//   npm run daten:bestand              – übersichtliche Markdown-Ausgabe
//   npm run daten:bestand -- --json    – strukturierte JSON-Ausgabe
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  pruefEinheiten,
  spielbareAbdeckung,
  spielbareHaltungen,
  spielbareInstrumente,
  spielbareLandesprogramme,
  spielbareMassnahmen,
  type Katalog,
} from '../src/data/katalog.ts'
import { vollstaendigDurchsucht } from '../src/logic/abdeckung.ts'
import { vollstaendigeHaltungen } from '../supabase/functions/_shared/haltung.ts'
import { pruefeDatenordner } from './katalog-laden.ts'

export interface AbdeckungZahlen {
  moeglich: number
  erfasst: number
  mitMassnahmen: number
  keineMassnahme: number
  geprueft: number
  oeffentlichSpielbar: number
  testphaseKiEntwurf: number
  unvollstaendigerEntwurf: number
}

export interface LandBestand {
  id: string
  name: string
  letzteWahl: string
  programmeAktuell: number
  keinProgramm: number
  themenErfasst: number
  themenVollstaendigErfasst: number
  themenOeffentlichVollstaendig: number
  themenTestphaseVollstaendig: number
  abdeckung: AbdeckungZahlen
  massnahmenGesamt: number
  massnahmenMitInstrument: number
  einzelmassnahmen: number
  massnahmenOeffentlichSpielbar: number
  massnahmenTestphaseKiEntwurf: number
}

export interface Bestand {
  fiktiv: boolean
  letzterStand: string | null
  parteien: number
  bundesprogramme: number
  laender: number
  landesprogrammeAktuell: number
  landesprogrammeKeinProgramm: number
  themen: {
    gesamt: number
    freigabeMensch: number
    freigabeKi: number
    ohneFreigabe: number
    mitLandesursachen: number
    bundVollstaendigErfasst: number
    bundOeffentlichVollstaendig: number
    bundTestphaseVollstaendig: number
    symptomeGesamt: number
    symptomeGeprueft: number
    symptomeKiEntwurf: number
  }
  ursachen: {
    gesamt: number
    bund: number
    land: number
  }
  abdeckung: {
    bund: AbdeckungZahlen
    land: AbdeckungZahlen
    fruehereWahlperioden: number
    jeLand: LandBestand[]
  }
  instrumente: {
    gesamt: number
    bund: number
    land: number
    unbenutzt: number
    fachlichGeprueft: number
    oeffentlichSpielbar: number
    testphaseKiEntwurf: number
  }
  massnahmen: {
    gesamt: number
    bund: number
    land: number
    mitInstrument: number
    einzelmassnahmen: number
    einzelmassnahmenBund: number
    einzelmassnahmenLand: number
    einzelmassnahmenFachlichGeprueft: number
    einzelmassnahmenOeffentlichSpielbar: number
    einzelmassnahmenTestphaseKiEntwurf: number
    geprueft: number
    fachlichGeprueft: number
    oeffentlichSpielbar: number
    oeffentlichSpielbarBund: number
    oeffentlichSpielbarLand: number
    testphaseKiEntwurf: number
    testphaseKiEntwurfBund: number
    testphaseKiEntwurfLand: number
    fruehereWahlperioden: number
  }
  pruefeinheiten: {
    gesamt: number
    mitNebenwirkungen: number
    nebenwirkungenInstrumente: number
    nebenwirkungenEinzelmassnahmen: number
    nebenwirkungenGeprueft: number
    nebenwirkungenKiEntwurf: number
  }
  haltungen: {
    gesamt: number
    freigabeMensch: number
    freigabeKi: number
    ohneFreigabe: number
    zielkonflikte: number
    positionenMoeglich: number
    positionenErfasst: number
    positionenGeprueft: number
    positionenOeffentlichSpielbar: number
    positionenTestphaseKiEntwurf: number
    vollstaendigErfasst: number
    teilweiseErfasst: number
    ohnePositionen: number
    oeffentlichSpielbar: number
    testphaseSpielbar: number
  }
}

const programmSchluessel = (x: { thema_id: number; partei_id: number; land?: string | null; landtagswahl?: string }) =>
  `${x.thema_id}/${x.partei_id}/${x.land ?? ''}/${x.landtagswahl ?? ''}`

function zaehleAbdeckung(
  eintraege: Katalog['abdeckung'],
  oeffentlich: ReturnType<typeof spielbareAbdeckung>,
  testphase: ReturnType<typeof spielbareAbdeckung>,
  moeglich: number,
): AbdeckungZahlen {
  const oeffKeys = new Set(oeffentlich.map((a) => `${a.thema_id}/${a.partei_id}/${a.land ?? ''}`))
  const kiKeys = new Set(testphase.filter((a) => a.ki_entwurf).map((a) => `${a.thema_id}/${a.partei_id}/${a.land ?? ''}`))
  let mitMassnahmen = 0
  let keineMassnahme = 0
  let geprueft = 0
  let unvollstaendigerEntwurf = 0
  for (const a of eintraege) {
    if (a.art === 'massnahmen') mitMassnahmen++
    else keineMassnahme++
    if (a.geprueft) geprueft++
    const k = `${a.thema_id}/${a.partei_id}/${a.land ?? ''}`
    if (!oeffKeys.has(k) && !kiKeys.has(k)) unvollstaendigerEntwurf++
  }
  return {
    moeglich,
    erfasst: eintraege.length,
    mitMassnahmen,
    keineMassnahme,
    geprueft,
    oeffentlichSpielbar: oeffentlich.length,
    testphaseKiEntwurf: kiKeys.size,
    unvollstaendigerEntwurf,
  }
}

/** Ermittelt alle Bestandszahlen deterministisch aus einem geprüften Katalog. */
export function ermittleBestand(k: Katalog): Bestand {
  const aktuelleAbdeckung = k.abdeckung.filter((a) => a.aktuell)
  const aktuelleKeys = new Set(aktuelleAbdeckung.map(programmSchluessel))
  const aktuelleMassnahmen = k.massnahmen.filter((m) => aktuelleKeys.has(programmSchluessel(m)))

  const oeffAbdeckung = spielbareAbdeckung(k, false)
  const testAbdeckung = spielbareAbdeckung(k, true)
  const oeffMassnahmen = spielbareMassnahmen(k, false)
  const testMassnahmen = spielbareMassnahmen(k, true)
  const oeffInstrumente = spielbareInstrumente(k, false)
  const testInstrumente = spielbareInstrumente(k, true)
  const oeffHaltungen = spielbareHaltungen(k, false)
  const testHaltungen = spielbareHaltungen(k, true)

  const parteien = k.parteien.length
  const landesprogramme = spielbareLandesprogramme(k)
  const landesprogrammeMitUrl = landesprogramme.filter((lp) => lp.url)
  const landesprogrammeOhne = landesprogramme.filter((lp) => lp.kein_programm)

  // Themen & Ursachen
  const landesThemenIds = new Set(k.ursachen.filter((u) => u.ebene === 'land').map((u) => u.thema_id))
  const bundAbdeckung = aktuelleAbdeckung.filter((a) => !a.land)
  const landAbdeckung = aktuelleAbdeckung.filter((a) => !!a.land)
  const oeffBundAbdeckung = oeffAbdeckung.filter((a) => !a.land)
  const testBundAbdeckung = testAbdeckung.filter((a) => !a.land)
  const oeffLandAbdeckung = oeffAbdeckung.filter((a) => !!a.land)
  const testLandAbdeckung = testAbdeckung.filter((a) => !!a.land)

  const zaehleVollstaendigeThemen = (themenIds: number[], liste: ReturnType<typeof spielbareAbdeckung>, ziel: number) => {
    if (!ziel) return 0
    const vollstaendig = liste.filter((a) => vollstaendigDurchsucht(a, k.ursachen))
    return themenIds.filter((tid) => {
      const ids = vollstaendig.filter((a) => a.thema_id === tid).map((a) => a.partei_id)
      return new Set(ids).size >= ziel
    }).length
  }

  const alleThemenIds = k.themen.map((t) => t.id)
  const landesThemenListe = [...landesThemenIds]

  let symptomeGesamt = 0
  let symptomeGeprueft = 0
  let symptomeKiEntwurf = 0
  for (const t of k.themen) {
    for (const s of t.symptome ?? []) {
      symptomeGesamt++
      if (s.ki_entwurf) symptomeKiEntwurf++
      else symptomeGeprueft++
    }
  }

  // Länder im Detail
  const jeLand: LandBestand[] = k.laender.map((l) => {
    const progs = landesprogramme.filter((lp) => lp.land === l.id)
    const mitUrl = progs.filter((lp) => lp.url).length
    const keinProg = progs.filter((lp) => lp.kein_programm).length
    const landAb = landAbdeckung.filter((a) => a.land === l.id)
    const oeffAb = oeffLandAbdeckung.filter((a) => a.land === l.id)
    const testAb = testLandAbdeckung.filter((a) => a.land === l.id)
    const landMn = aktuelleMassnahmen.filter((m) => m.land === l.id)
    const oeffMn = oeffMassnahmen.filter((m) => m.land === l.id)
    const testMnKi = testMassnahmen.filter((m) => m.land === l.id && m.ki_entwurf)
    const moeglich = landesThemenListe.length * mitUrl
    return {
      id: l.id,
      name: l.name,
      letzteWahl: l.letzte_wahl,
      programmeAktuell: mitUrl,
      keinProgramm: keinProg,
      themenErfasst: new Set(landAb.map((a) => a.thema_id)).size,
      themenVollstaendigErfasst: zaehleVollstaendigeThemen(landesThemenListe, landAb, mitUrl),
      themenOeffentlichVollstaendig: zaehleVollstaendigeThemen(landesThemenListe, oeffAb, mitUrl),
      themenTestphaseVollstaendig: zaehleVollstaendigeThemen(landesThemenListe, testAb, mitUrl),
      abdeckung: zaehleAbdeckung(landAb, oeffAb, testAb, moeglich),
      massnahmenGesamt: landMn.length,
      massnahmenMitInstrument: landMn.filter((m) => m.instrument_id !== undefined).length,
      einzelmassnahmen: landMn.filter((m) => m.instrument_id === undefined).length,
      massnahmenOeffentlichSpielbar: oeffMn.length,
      massnahmenTestphaseKiEntwurf: testMnKi.length,
    }
  })

  // Instrumente (Ebene anhand aktueller Maßnahmen)
  const instrumentEbene = new Map<number, 'bund' | 'land'>()
  for (const m of aktuelleMassnahmen) {
    if (m.instrument_id !== undefined && !instrumentEbene.has(m.instrument_id)) {
      instrumentEbene.set(m.instrument_id, m.land ? 'land' : 'bund')
    }
  }
  let instBund = 0
  let instLand = 0
  let instUnbenutzt = 0
  let instFachlichGeprueft = 0
  let nwInstrumente = 0
  let nwGeprueft = 0
  let nwKi = 0
  for (const i of k.instrumente) {
    const eb = instrumentEbene.get(i.id)
    if (eb === 'bund') instBund++
    else if (eb === 'land') instLand++
    else instUnbenutzt++
    if (i.bewertungen >= 2) instFachlichGeprueft++
    if (i.nebenwirkungen) {
      nwInstrumente++
      if (i.nebenwirkungen.ki_entwurf) nwKi++
      else nwGeprueft++
    }
  }

  // Maßnahmen & Nebenwirkungen an Einzelmaßnahmen
  const instrumentMap = new Map(k.instrumente.map((i) => [i.id, i]))
  const mnBund = aktuelleMassnahmen.filter((m) => !m.land)
  const mnLand = aktuelleMassnahmen.filter((m) => !!m.land)
  const einzel = aktuelleMassnahmen.filter((m) => m.instrument_id === undefined)
  let nwEinzel = 0
  for (const m of einzel) {
    if (m.nebenwirkungen) {
      nwEinzel++
      if (m.nebenwirkungen.ki_entwurf) nwKi++
      else nwGeprueft++
    }
  }
  const mnFachlichGeprueft = aktuelleMassnahmen.filter((m) =>
    m.instrument_id !== undefined ? (instrumentMap.get(m.instrument_id)?.bewertungen ?? 0) >= 2 : (m.bewertungen ?? 0) >= 2,
  ).length

  // Haltungen
  // Im Spiel erscheint eine Karte erst, wenn zu jeder Partei eine Position vorliegt.
  const spielbareIds = (daten: typeof oeffHaltungen) =>
    new Set(vollstaendigeHaltungen(daten.haltungen, daten.positionen, k.parteien).map((h) => h.id))
  const oeffKarten = spielbareIds(oeffHaltungen)
  const testKarten = spielbareIds(testHaltungen)
  const allePositionen = k.haltungen.flatMap((h) => h.positionen)
  let vollstaendigErfasstHaltungen = 0
  let teilweiseErfasstHaltungen = 0
  let ohnePositionenHaltungen = 0
  for (const h of k.haltungen) {
    const anz = new Set(h.positionen.map((p) => p.partei_id)).size
    if (parteien > 0 && anz >= parteien) vollstaendigErfasstHaltungen++
    else if (anz > 0) teilweiseErfasstHaltungen++
    else ohnePositionenHaltungen++
  }

  // Stand der Programmeinträge und Freigaben, unabhängig von später ergänzten Ursachen.
  const datenStempel = [
    ...aktuelleAbdeckung.map((a) => a.stand),
    ...aktuelleMassnahmen.map((m) => m.stand),
    ...allePositionen.map((p) => p.stand),
    ...k.themen.map((t) => t.freigabe?.datum ?? ''),
    ...k.haltungen.map((h) => h.freigabe?.datum ?? ''),
  ].filter(Boolean)
  const letzterStand = datenStempel.length ? datenStempel.reduce((a, b) => (a > b ? a : b)) : null

  return {
    fiktiv: k.fiktiv,
    letzterStand,
    parteien,
    bundesprogramme: k.parteien.filter((p) => !!p.programm_url).length,
    laender: k.laender.length,
    landesprogrammeAktuell: landesprogrammeMitUrl.length,
    landesprogrammeKeinProgramm: landesprogrammeOhne.length,
    themen: {
      gesamt: k.themen.length,
      freigabeMensch: k.themen.filter((t) => t.freigabe && t.freigabe.art !== 'ki').length,
      freigabeKi: k.themen.filter((t) => t.freigabe?.art === 'ki').length,
      ohneFreigabe: k.themen.filter((t) => !t.freigabe).length,
      mitLandesursachen: landesThemenListe.length,
      bundVollstaendigErfasst: zaehleVollstaendigeThemen(alleThemenIds, bundAbdeckung, parteien),
      bundOeffentlichVollstaendig: zaehleVollstaendigeThemen(alleThemenIds, oeffBundAbdeckung, parteien),
      bundTestphaseVollstaendig: zaehleVollstaendigeThemen(alleThemenIds, testBundAbdeckung, parteien),
      symptomeGesamt,
      symptomeGeprueft,
      symptomeKiEntwurf,
    },
    ursachen: {
      gesamt: k.ursachen.length,
      bund: k.ursachen.filter((u) => (u.ebene ?? 'bund') === 'bund').length,
      land: k.ursachen.filter((u) => u.ebene === 'land').length,
    },
    abdeckung: {
      bund: zaehleAbdeckung(bundAbdeckung, oeffBundAbdeckung, testBundAbdeckung, k.themen.length * parteien),
      land: zaehleAbdeckung(landAbdeckung, oeffLandAbdeckung, testLandAbdeckung, landesThemenListe.length * landesprogrammeMitUrl.length),
      fruehereWahlperioden: k.abdeckung.length - aktuelleAbdeckung.length,
      jeLand,
    },
    instrumente: {
      gesamt: k.instrumente.length,
      bund: instBund,
      land: instLand,
      unbenutzt: instUnbenutzt,
      fachlichGeprueft: instFachlichGeprueft,
      oeffentlichSpielbar: oeffInstrumente.length,
      testphaseKiEntwurf: testInstrumente.filter((i) => i.ki_entwurf).length,
    },
    massnahmen: {
      gesamt: aktuelleMassnahmen.length,
      bund: mnBund.length,
      land: mnLand.length,
      mitInstrument: aktuelleMassnahmen.length - einzel.length,
      einzelmassnahmen: einzel.length,
      einzelmassnahmenBund: einzel.filter((m) => !m.land).length,
      einzelmassnahmenLand: einzel.filter((m) => !!m.land).length,
      einzelmassnahmenFachlichGeprueft: einzel.filter((m) => (m.bewertungen ?? 0) >= 2).length,
      einzelmassnahmenOeffentlichSpielbar: oeffMassnahmen.filter((m) => m.instrument_id === undefined).length,
      einzelmassnahmenTestphaseKiEntwurf: testMassnahmen.filter((m) => m.instrument_id === undefined && m.ki_entwurf).length,
      geprueft: aktuelleMassnahmen.filter((m) => m.geprueft).length,
      fachlichGeprueft: mnFachlichGeprueft,
      oeffentlichSpielbar: oeffMassnahmen.length,
      oeffentlichSpielbarBund: oeffMassnahmen.filter((m) => !m.land).length,
      oeffentlichSpielbarLand: oeffMassnahmen.filter((m) => !!m.land).length,
      testphaseKiEntwurf: testMassnahmen.filter((m) => m.ki_entwurf).length,
      testphaseKiEntwurfBund: testMassnahmen.filter((m) => !m.land && m.ki_entwurf).length,
      testphaseKiEntwurfLand: testMassnahmen.filter((m) => !!m.land && m.ki_entwurf).length,
      fruehereWahlperioden: k.massnahmen.length - aktuelleMassnahmen.length,
    },
    pruefeinheiten: {
      gesamt: pruefEinheiten(k).length,
      mitNebenwirkungen: nwInstrumente + nwEinzel,
      nebenwirkungenInstrumente: nwInstrumente,
      nebenwirkungenEinzelmassnahmen: nwEinzel,
      nebenwirkungenGeprueft: nwGeprueft,
      nebenwirkungenKiEntwurf: nwKi,
    },
    haltungen: {
      gesamt: k.haltungen.length,
      freigabeMensch: k.haltungen.filter((h) => h.freigabe && h.freigabe.art !== 'ki').length,
      freigabeKi: k.haltungen.filter((h) => h.freigabe?.art === 'ki').length,
      ohneFreigabe: k.haltungen.filter((h) => !h.freigabe).length,
      zielkonflikte: k.haltungen.reduce((sum, h) => sum + h.zielkonflikte.length, 0),
      positionenMoeglich: k.haltungen.length * parteien,
      positionenErfasst: allePositionen.length,
      positionenGeprueft: allePositionen.filter((p) => p.geprueft).length,
      positionenOeffentlichSpielbar: oeffHaltungen.positionen.filter((p) => oeffKarten.has(p.haltung_id)).length,
      positionenTestphaseKiEntwurf: testHaltungen.positionen.filter((p) => p.ki_entwurf && testKarten.has(p.haltung_id)).length,
      vollstaendigErfasst: vollstaendigErfasstHaltungen,
      teilweiseErfasst: teilweiseErfasstHaltungen,
      ohnePositionen: ohnePositionenHaltungen,
      oeffentlichSpielbar: oeffKarten.size,
      testphaseSpielbar: testKarten.size,
    },
  }
}

const z = (n: number) => n.toLocaleString('de-DE')

/** Formatiert den Bestand als kompakte Markdown-Übersicht für Konsole und Dokumentation. */
export function formatiereBestandMarkdown(b: Bestand): string {
  const zeilen: string[] = [
    `# Bestandsübersicht Datenkatalog${b.fiktiv ? ' (FIKTIVE DATEN)' : ''}`,
    '',
    `- Jüngster Stand der Programmeinträge und Freigaben: ${b.letzterStand ?? 'unbekannt'}`,
    `- Parteien & Programme: ${z(b.parteien)} Parteien (${z(b.bundesprogramme)} Bundesprogramme), ${z(b.laender)} Bundesländer (${z(b.landesprogrammeAktuell)} aktuelle Landesprogramme${b.landesprogrammeKeinProgramm ? `, ${z(b.landesprogrammeKeinProgramm)} ohne Programm` : ''})`,
    '',
    '## 1. Kernbestand (erfasst vs. Prüfstatus)',
    '',
    '| Bereich | Erfasst | Fachlich geprüft | Öffentlich spielbar | Testphase / Beta (KI-Entwurf) |',
    '| --- | ---: | ---: | ---: | ---: |',
    `| Themen (alle Bundesprogramme) | ${z(b.themen.gesamt)} (${z(b.themen.bundVollstaendigErfasst)} vollst.) | ${z(b.themen.bundOeffentlichVollstaendig)} | ${z(b.themen.bundOeffentlichVollstaendig)} | ${z(b.themen.bundTestphaseVollstaendig - b.themen.bundOeffentlichVollstaendig)} |`,
    `| Ursachen (Bund / Land) | ${z(b.ursachen.gesamt)} (${z(b.ursachen.bund)} / ${z(b.ursachen.land)}) | – | – | – |`,
    `| Instrumente (Bund / Land) | ${z(b.instrumente.gesamt)} (${z(b.instrumente.bund)} / ${z(b.instrumente.land)}) | ${z(b.instrumente.fachlichGeprueft)} | ${z(b.instrumente.oeffentlichSpielbar)} | ${z(b.instrumente.testphaseKiEntwurf)} |`,
    `| Einzelmaßnahmen (Bund / Land) | ${z(b.massnahmen.einzelmassnahmen)} (${z(b.massnahmen.einzelmassnahmenBund)} / ${z(b.massnahmen.einzelmassnahmenLand)}) | ${z(b.massnahmen.einzelmassnahmenFachlichGeprueft)} | ${z(b.massnahmen.einzelmassnahmenOeffentlichSpielbar)} | ${z(b.massnahmen.einzelmassnahmenTestphaseKiEntwurf)} |`,
    `| Maßnahmen gesamt (Bund / Land) | ${z(b.massnahmen.gesamt)} (${z(b.massnahmen.bund)} / ${z(b.massnahmen.land)}) | ${z(b.massnahmen.fachlichGeprueft)} | ${z(b.massnahmen.oeffentlichSpielbar)} | ${z(b.massnahmen.testphaseKiEntwurf)} |`,
    `| – davon über Instrument gebündelt | ${z(b.massnahmen.mitInstrument)} | – | – | – |`,
    `| Prüfeinheiten (Instrumente + Einzelmaßnahmen) | ${z(b.pruefeinheiten.gesamt)} | – | – | – |`,
    `| Haltungen (alle Parteien erfasst / ohne Pos.) | ${z(b.haltungen.gesamt)} (${z(b.haltungen.vollstaendigErfasst)} vollst., ${z(b.haltungen.ohnePositionen)} ohne Pos.) | ${z(b.haltungen.oeffentlichSpielbar)} | ${z(b.haltungen.oeffentlichSpielbar)} | ${z(b.haltungen.testphaseSpielbar - b.haltungen.oeffentlichSpielbar)} |`,
    `| Haltungspositionen (Bund) | ${z(b.haltungen.positionenErfasst)} / ${z(b.haltungen.positionenMoeglich)} | ${z(b.haltungen.positionenGeprueft)} | ${z(b.haltungen.positionenOeffentlichSpielbar)} | ${z(b.haltungen.positionenTestphaseKiEntwurf)} |`,
    '',
    '## 2. Abdeckung (Bund vs. Länder)',
    '',
    '| Ebene | Erfasst / möglich | Mit Maßnahmen / keine | Geprüft | Öffentlich spielbar | Testphase / Beta (KI-Entwurf) |',
    '| --- | ---: | ---: | ---: | ---: | ---: |',
    `| Bund (alle ${z(b.themen.gesamt)} Themen × ${z(b.parteien)} Parteien) | ${z(b.abdeckung.bund.erfasst)} / ${z(b.abdeckung.bund.moeglich)} | ${z(b.abdeckung.bund.mitMassnahmen)} / ${z(b.abdeckung.bund.keineMassnahme)} | ${z(b.abdeckung.bund.geprueft)} | ${z(b.abdeckung.bund.oeffentlichSpielbar)} | ${z(b.abdeckung.bund.testphaseKiEntwurf)} |`,
    `| Länder gesamt (${z(b.themen.mitLandesursachen)} Themen mit Landesursachen) | ${z(b.abdeckung.land.erfasst)} / ${z(b.abdeckung.land.moeglich)} | ${z(b.abdeckung.land.mitMassnahmen)} / ${z(b.abdeckung.land.keineMassnahme)} | ${z(b.abdeckung.land.geprueft)} | ${z(b.abdeckung.land.oeffentlichSpielbar)} | ${z(b.abdeckung.land.testphaseKiEntwurf)} |`,
    ...b.abdeckung.jeLand.map(
      (l) =>
        `| – ${l.name} (${l.id}, Wahl ${l.letzteWahl}, ${z(l.programmeAktuell)} Programme) | ${z(l.abdeckung.erfasst)} / ${z(l.abdeckung.moeglich)} (${z(l.themenVollstaendigErfasst)}/${z(b.themen.mitLandesursachen)} Themen vollst.) | ${z(l.abdeckung.mitMassnahmen)} / ${z(l.abdeckung.keineMassnahme)} | ${z(l.abdeckung.geprueft)} | ${z(l.abdeckung.oeffentlichSpielbar)} | ${z(l.abdeckung.testphaseKiEntwurf)} |`,
    ),
    '',
    '## 3. Freigaben, Symptomgruppen & Nebenwirkungen',
    '',
    `- Themen-Freigabe (Phase A): ${z(b.themen.freigabeMensch)} durch Betreiberin, ${z(b.themen.freigabeKi)} KI-Freigabe, ${z(b.themen.ohneFreigabe)} ohne Freigabe-Feld (Altbestand vor 2. 10. 2026)`,
    `- Haltungen-Freigabe (Phase A): ${z(b.haltungen.freigabeMensch)} durch Betreiberin, ${z(b.haltungen.freigabeKi)} KI-Freigabe, ${z(b.haltungen.ohneFreigabe)} ohne Freigabe-Feld; ${z(b.haltungen.zielkonflikte)} Zielkonflikte`,
    `- Symptomgruppen: ${z(b.themen.symptomeGesamt)} gesamt (${z(b.themen.symptomeGeprueft)} gegengelesen, ${z(b.themen.symptomeKiEntwurf)} KI-Entwurf)`,
    `- Nebenwirkungen an Prüfeinheiten: ${z(b.pruefeinheiten.mitNebenwirkungen)} erfasst (${z(b.pruefeinheiten.nebenwirkungenInstrumente)} Instrumente, ${z(b.pruefeinheiten.nebenwirkungenEinzelmassnahmen)} Einzelmaßnahmen; ${z(b.pruefeinheiten.nebenwirkungenGeprueft)} geprüft, ${z(b.pruefeinheiten.nebenwirkungenKiEntwurf)} KI-Entwurf)`,
  ]
  return zeilen.join('\n')
}

if (process.argv[1] && resolve(fileURLToPath(import.meta.url)) === resolve(process.argv[1])) {
  const { katalog, fehler } = pruefeDatenordner()
  if (fehler.length) {
    for (const f of fehler) console.error(`Fehler: ${f}`)
    process.exit(1)
  }
  const bestand = ermittleBestand(katalog)
  if (process.argv.includes('--json')) console.log(JSON.stringify(bestand, null, 2))
  else console.log(formatiereBestandMarkdown(bestand))
}
