-- AUTOMATISCH ERZEUGT aus daten/ (npm run seed) – nicht von Hand bearbeiten.
-- Teil von supabase/seed.sql: Thema 50 „Post, Bankfiliale und Bargeld“ – Instrumente, Maßnahmen, Prüfeinheiten, Abdeckung.
-- Nach 0-gemeinsam.sql ausführen. Mehrfach ausführbar, gespielte Runden bleiben erhalten.

begin;

delete from public.massnahmen where thema_id = 50;
delete from public.abdeckung where thema_id = 50;
delete from public.pruef_einheiten where thema_id = 50;

-- Lösungswege für die Forderungskarte (ohne Punkte). Upsert, damit gespeicherte Forderungen ihren Verweis behalten.
insert into public.instrumente (id, thema_id, name, begruendung, evidenz, beleg_studie_url, ebene, entspricht, ki_entwurf, entwurf_herkunft, nebenwirkungen) values
  (11768, 50, 'Öffentliche Stellen zur Annahme von Bargeld verpflichten (Bund)', 'Schließt Lücken bei Behörden, wo Barzahlung teils nicht möglich ist; für Läden ändert sich kaum etwas. Dänemarks Notenbank erwartet von einer Annahmepflicht mehr Barzahlung, gemessen ist das nicht. EU-Recht und Zuständigkeit der Länder setzen Grenzen.', 'gemischt', 'https://www.nationalbanken.dk/en/news-and-knowledge/publications-and-speeches/analysis/2023/the-role-of-cash-in-a-society-with-low-usage-of-cash', 'bund', null, true, 'blind', null),
  (11769, 50, 'Allgemeines Eintreten für den Erhalt des Bargelds ohne konkrete Regelung (Bund)', 'Stützt die Wahlfreiheit beim Bezahlen, nennt aber keine Pflicht zur Annahme und kein anderes Mittel. Eine Wirkung auf Läden oder Behörden, die Bargeld ablehnen, ist daher kaum absehbar.', 'offen', null, 'bund', null, true, 'blind', null),
  (11770, 50, 'Digitalen Euro nur als Ergänzung zum Bargeld einführen (Bund)', 'Die Zusage, Bargeld nicht zu ersetzen, schützt es am Rand, verpflichtet aber niemanden zur Annahme. Eine EZB-Auswertung sieht Bargeld als engsten Ersatz, misst eine Verdrängung aber nicht. Entschieden wird auf EU-Ebene.', 'offen', 'https://www.ecb.europa.eu/press/research-publications/resbull/2025/html/ecb.rb251219~ecc26e145b.en.html', 'bund', null, true, 'blind', null),
  (11771, 50, 'Drei-Säulen-System und eigene Sicherungsverbünde der Banken erhalten (Bund)', 'Kann regional verankerte Institute stützen, sichert aber keine Filiale: Auch Sparkassen und Genossenschaftsbanken bauen Zweigstellen ab. Ein Effekt auf das Filialnetz ist kaum untersucht. Die Regeln werden überwiegend in der EU entschieden.', 'offen', null, 'bund', null, true, 'blind', null)
on conflict (id) do update set thema_id = excluded.thema_id, name = excluded.name, begruendung = excluded.begruendung,
  evidenz = excluded.evidenz, beleg_studie_url = excluded.beleg_studie_url, ebene = excluded.ebene,
  entspricht = excluded.entspricht, ki_entwurf = excluded.ki_entwurf, entwurf_herkunft = excluded.entwurf_herkunft,
  nebenwirkungen = excluded.nebenwirkungen;

delete from public.instrumente where thema_id = 50 and id not in (11768, 11769, 11770, 11771);

insert into public.massnahmen (id, thema_id, partei_id, land, beschreibung, ursachen_ids, instrument_id, wirksamkeit, umsetzbarkeit,
  rollen_modifikator, begruendung, beleg_programm_url, beleg_studie_url, evidenz, stand, geprueft, ki_entwurf, entwurf_herkunft, nebenwirkungen) values
  (11772, 50, 11, null, 'Belastung der Banken bei Regulierungsänderungen begrenzen, Wettbewerbsfähigkeit sichern und das Drei-Säulen-System erhalten', '{5004}', 11771, 1, 1, null, 'Kann regional verankerte Institute stützen, sichert aber keine Filiale: Auch Sparkassen und Genossenschaftsbanken bauen Zweigstellen ab. Ein Effekt auf das Filialnetz ist kaum untersucht. Die Regeln werden überwiegend in der EU entschieden.', 'https://www.cdu.de/app/uploads/2025/01/km_btw_2025_wahlprogramm_langfassung_ansicht.pdf#page=78', null, 'offen', '2026-12-28', false, true, 'blind', null),
  (11773, 50, 11, null, 'Erhalt des Bargelds unterstützen, damit jeder selbst entscheiden kann, wie er im Alltag bezahlt', '{5006}', 11769, 1, 2, null, 'Stützt die Wahlfreiheit beim Bezahlen, nennt aber keine Pflicht zur Annahme und kein anderes Mittel. Eine Wirkung auf Läden oder Behörden, die Bargeld ablehnen, ist daher kaum absehbar.', 'https://www.cdu.de/app/uploads/2025/01/km_btw_2025_wahlprogramm_langfassung_ansicht.pdf#page=79', null, 'offen', '2026-12-28', false, true, 'blind', null),
  (11774, 50, 13, null, 'Kleine Banken und Finanzmarktakteure von kleinteiliger Bürokratie entlasten.', '{5004}', null, 1, 2, null, 'Kann Kostendruck kleiner Institute etwas senken, verpflichtet aber nicht zu Filialen. Eine Studie mit deutschen Bankdaten findet keinen größenabhängigen Kosteneffekt der Regulierung. Viele Vorgaben stammen aus EU-Recht, national bleibt Spielraum.', 'https://cms.gruene.de/uploads/assets/20250318_Regierungsprogramm_DIGITAL_DINA5.pdf#page=21', 'https://www.diw.de/de/diw_01.c.888698.de/publikationen/vierteljahrshefte/2023_03_6/proportionalitaet_in_der_bankenregulierung__brauchen_wir_eine_small_banking_box__eine_empirische_analyse.html', 'gemischt', '2026-12-28', false, true, 'blind', null),
  (11775, 50, 14, null, 'Erhalt des Bargelds, breite Akzeptanz von Kartenzahlungen neben dem Bargeld', '{5006}', 11769, 1, 2, null, 'Stützt die Wahlfreiheit beim Bezahlen, nennt aber keine Pflicht zur Annahme und kein anderes Mittel. Eine Wirkung auf Läden oder Behörden, die Bargeld ablehnen, ist daher kaum absehbar.', 'https://www.fdp.de/sites/default/files/2024-12/fdp-wahlprogramm_2025.pdf#page=17', null, 'offen', '2026-12-28', false, true, 'blind', null),
  (11776, 50, 14, null, 'Digitaler Euro nur als Ergänzung zum Bargeld, ohne Nutzungszwang', '{5006}', 11770, 1, 1, null, 'Die Zusage, Bargeld nicht zu ersetzen, schützt es am Rand, verpflichtet aber niemanden zur Annahme. Eine EZB-Auswertung sieht Bargeld als engsten Ersatz, misst eine Verdrängung aber nicht. Entschieden wird auf EU-Ebene.', 'https://www.fdp.de/sites/default/files/2024-12/fdp-wahlprogramm_2025.pdf#page=17', 'https://www.ecb.europa.eu/press/research-publications/resbull/2025/html/ecb.rb251219~ecc26e145b.en.html', 'offen', '2026-12-28', false, true, 'blind', null),
  (11777, 50, 15, null, 'Bargeld als unbeschränktes gesetzliches Zahlungsmittel im Grundgesetz verankern', '{5006}', null, 1, 1, null, 'Stärkt Bargeld symbolisch und gegenüber dem Staat; gesetzliches Zahlungsmittel ist es nach EU-Recht schon seit 2002, Läden könnten es weiter vorab ausschließen. Nötig ist eine Grundgesetzänderung, für Währungsfragen ist die EU zuständig.', 'https://www.afd.de/wp-content/uploads/2025/02/AfD_Bundestagswahlprogramm2025_web.pdf#page=68', null, 'offen', '2026-12-28', false, true, 'blind', null),
  (11778, 50, 15, null, 'Staatliche Stellen müssen Bargeld weiterhin annehmen', '{5006}', 11768, 2, 2, null, 'Schließt Lücken bei Behörden, wo Barzahlung teils nicht möglich ist; für Läden ändert sich kaum etwas. Dänemarks Notenbank erwartet von einer Annahmepflicht mehr Barzahlung, gemessen ist das nicht. EU-Recht und Zuständigkeit der Länder setzen Grenzen.', 'https://www.afd.de/wp-content/uploads/2025/02/AfD_Bundestagswahlprogramm2025_web.pdf#page=68', 'https://www.nationalbanken.dk/en/news-and-knowledge/publications-and-speeches/analysis/2023/the-role-of-cash-in-a-society-with-low-usage-of-cash', 'gemischt', '2026-12-28', false, true, 'blind', null),
  (11779, 50, 15, null, 'Gegen einen von der EZB herausgegebenen Digitalen Euro, der Bargeld verdrängen könnte', '{5006}', null, 1, 1, null, 'Könnte einer Verdrängung des Bargelds vorbeugen; ob ein digitaler Euro sie auslöst, ist nicht geklärt. Dass Läden oder Behörden Bargeld heute ablehnen, ändert sich nicht. Deutschland kann darüber nicht allein entscheiden.', 'https://www.afd.de/wp-content/uploads/2025/02/AfD_Bundestagswahlprogramm2025_web.pdf#page=69', 'https://www.ecb.europa.eu/press/research-publications/resbull/2025/html/ecb.rb251219~ecc26e145b.en.html', 'offen', '2026-12-28', false, true, 'blind', null),
  (11780, 50, 15, null, 'Regional verankerte Sparkassen und Genossenschaftsbanken durch begrenzte Haftung und eigene Sicherungsverbünde erhalten', '{5004}', 11771, 1, 1, null, 'Kann regional verankerte Institute stützen, sichert aber keine Filiale: Auch Sparkassen und Genossenschaftsbanken bauen Zweigstellen ab. Ein Effekt auf das Filialnetz ist kaum untersucht. Die Regeln werden überwiegend in der EU entschieden.', 'https://www.afd.de/wp-content/uploads/2025/02/AfD_Bundestagswahlprogramm2025_web.pdf#page=66', null, 'offen', '2026-12-28', false, true, 'blind', null),
  (11781, 50, 16, null, 'Soziale Zentren in allen Gemeinden mit Bank- und Postdienstleistungen sowie Internetzugang', '{5003,5004}', null, 2, 1, null, 'Bringt Post- und Bankdienste gebündelt in die Orte. Britische Banking Hubs ersetzen Filialen teilweise, haben aber Lücken bei Angebot und Abdeckung. Zentren in allen Gemeinden brauchen viel Geld und Personal, die Finanzierung ist offen.', 'https://www.die-linke.de/fileadmin/user_upload/Wahlprogramm_Langfassung_Linke-BTW25_01.pdf#page=46', 'https://www.which.co.uk/news/article/could-community-hubs-replace-bank-branches-a0AIJ0L5YdWn', 'gemischt', '2026-12-28', false, true, 'blind', null),
  (11782, 50, 16, null, 'Einführung eines digitalen Euro, der Bargeld nicht ersetzen soll', '{5006}', 11770, 1, 1, null, 'Die Zusage, Bargeld nicht zu ersetzen, schützt es am Rand, verpflichtet aber niemanden zur Annahme. Eine EZB-Auswertung sieht Bargeld als engsten Ersatz, misst eine Verdrängung aber nicht. Entschieden wird auf EU-Ebene.', 'https://www.die-linke.de/fileadmin/user_upload/Wahlprogramm_Langfassung_Linke-BTW25_01.pdf#page=14', 'https://www.ecb.europa.eu/press/research-publications/resbull/2025/html/ecb.rb251219~ecc26e145b.en.html', 'offen', '2026-12-28', false, true, 'blind', null),
  (11783, 50, 17, null, 'Ein Gesetz soll Behörden und öffentlich beauftragte Dienstleister verpflichten, Bargeld diskriminierungsfrei anzunehmen.', '{5006}', 11768, 2, 2, null, 'Schließt Lücken bei Behörden, wo Barzahlung teils nicht möglich ist; für Läden ändert sich kaum etwas. Dänemarks Notenbank erwartet von einer Annahmepflicht mehr Barzahlung, gemessen ist das nicht. EU-Recht und Zuständigkeit der Länder setzen Grenzen.', 'https://bsw-vg.de/wp-content/themes/bsw/assets/downloads/BSW%20Wahlprogramm%202025.pdf#page=44', 'https://www.nationalbanken.dk/en/news-and-knowledge/publications-and-speeches/analysis/2023/the-role-of-cash-in-a-society-with-low-usage-of-cash', 'gemischt', '2026-12-28', false, true, 'blind', null),
  (11784, 50, 17, null, 'Das Bargeld soll erhalten und Einschränkungen seiner Nutzung sollen zurückgenommen werden.', '{5006}', null, 1, 1, null, 'Erleichtert Barzahlung dort, wo sie rechtlich begrenzt ist, etwa bei hohen Beträgen. Dass Läden oder Behörden Bargeld im Alltag ablehnen, bleibt unberührt. Die EU-weite Obergrenze ab 2027 kann Deutschland nicht allein aufheben.', 'https://bsw-vg.de/wp-content/themes/bsw/assets/downloads/BSW%20Wahlprogramm%202025.pdf#page=44', null, 'offen', '2026-12-28', false, true, 'blind', null);

select setval(pg_get_serial_sequence('public.massnahmen', 'id'), (select max(id) from public.massnahmen));

-- Was Prüfende je Thema bewerten (auch ungeprüfte Einträge): Instrumente und Maßnahmen ohne Instrument.
insert into public.pruef_einheiten (id, thema_id) values
  (11768, 50),
  (11769, 50),
  (11770, 50),
  (11771, 50),
  (11774, 50),
  (11777, 50),
  (11779, 50),
  (11781, 50),
  (11784, 50);

insert into public.abdeckung (thema_id, partei_id, land, art, begruendung, stand, ki_entwurf, durchsucht_fuer) values
  (50, 11, null, 'massnahmen', null, '2026-12-28', true, '{5001,5002,5003,5004,5005,5006}'),
  (50, 12, null, 'keine', 'Kapitel „Staat, der besser funktioniert“ (S. 37–39) und „Starke Kommunen … Daseinsvorsorge vor Ort“ (S. 52–53) gelesen; nichts zu Briefzustellung, Postfilialen, Bankfilialen, Geldautomaten oder Bargeldannahme.', '2026-12-28', true, '{5001,5002,5003,5004,5005,5006}'),
  (50, 13, null, 'massnahmen', null, '2026-12-28', true, '{5001,5002,5003,5004,5005,5006}'),
  (50, 14, null, 'massnahmen', null, '2026-12-28', true, '{5001,5002,5003,5004,5005,5006}'),
  (50, 15, null, 'massnahmen', null, '2026-12-28', true, '{5001,5002,5003,5004,5005,5006}'),
  (50, 16, null, 'massnahmen', null, '2026-12-28', true, '{5001,5002,5003,5004,5005,5006}'),
  (50, 17, null, 'massnahmen', null, '2026-12-28', true, '{5001,5002,5003,5004,5005,5006}');

commit;
